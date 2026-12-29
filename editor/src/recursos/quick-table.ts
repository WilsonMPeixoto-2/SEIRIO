import { esconder, mostrar } from "../util/dom";
import type { Contexto, Recurso } from "./tipos";

/**
 * Tabela rapida (porte de `quick-table.js`): uma grade 5x5 que cresce ate 50x50 conforme o mouse ou o teclado
 * (setas) navegam sobre ela; clique, Enter ou Espaco inserem a tabela abaixo do paragrafo do cursor e Esc ou
 * clique fora fecham a grade. Sem jQuery; os eventos das celulas vao por delegacao na `<table>` (as celulas
 * novas da grade sao clones e nao herdariam handlers proprios).
 */
const LINHAS_INICIAIS = 5;
const COLUNAS_INICIAIS = 5;
const LIMITE = 49; // a grade para de crescer em 50 linhas/colunas

const num = (el: Element | null | undefined, atributo: string): number => Number.parseInt(el?.getAttribute(atributo) ?? "", 10);

function acharGrade(botao: Element | null, doc: Document): HTMLElement | null {
  const noGrupoCk5 = botao?.closest(".spro-grupo-tabela")?.querySelector<HTMLElement>(".divQuickTable");
  if (noGrupoCk5) return noGrupoCk5;
  const noGrupo = botao?.closest(".cke_toolgroup")?.querySelector<HTMLElement>(".divQuickTable");
  if (noGrupo) return noGrupo;
  const naBarra = botao?.closest(".ck-toolbar__items")?.querySelector<HTMLElement>(".divQuickTable");
  if (naBarra) return naBarra;
  for (let ir = botao?.previousElementSibling ?? null; ir; ir = ir.previousElementSibling)
    if (ir.classList.contains("divQuickTable")) return ir as HTMLElement;
  return doc.querySelector<HTMLElement>(".divQuickTable");
}

function celulaNaGrade(tabela: Element, linha: number, coluna: number): HTMLElement | null {
  return tabela.querySelector<HTMLElement>(`td[data-row="${linha}"][data-col="${coluna}"]`);
}

export const recurso: Recurso = {
  id: "quick-table",
  globais(c: Contexto) {
    const ADAPTADOR = c.adaptador;
    let botaoAberto: HTMLElement | null = null;
    let gradeAberta: HTMLElement | null = null;
    let editorAberto: object | null = null;
    let paragrafoAberto: Element | null = null;
    let aoClicarFora: ((ev: Event) => void) | null = null;
    let aoTeclarDoc: ((ev: Event) => void) | null = null;

    function desligarOuvintesExternos(): void {
      if (aoClicarFora) {
        c.doc.removeEventListener("pointerdown", aoClicarFora, true);
        aoClicarFora = null;
      }
      if (aoTeclarDoc) {
        c.doc.removeEventListener("keydown", aoTeclarDoc, true);
        aoTeclarDoc = null;
      }
    }

    function hideQuickTable(restaurarFoco = false): void {
      const voltarPara = restaurarFoco ? botaoAberto : null;
      desligarOuvintesExternos();
      botaoAberto = null;
      gradeAberta = null;
      editorAberto = null;
      paragrafoAberto = null;
      for (const g of c.doc.querySelectorAll<HTMLElement>(".divQuickTable")) {
        g.replaceChildren();
        esconder(g);
      }
      for (const b of c.doc.querySelectorAll(".getQuickTableButtom")) {
        b.classList.add("cke_button_off");
        b.classList.remove("cke_button_on");
        b.setAttribute("aria-expanded", "false");
      }
      if (voltarPara?.isConnected && typeof voltarPara.focus === "function") voltarPara.focus();
    }

    /** Destaque do trecho (0..linha, 0..coluna), legenda e crescimento/encolhimento da grade. */
    function quickTableOver(celula: Element | null): void {
      if (!celula) return;
      const linha = num(celula, "data-row");
      const coluna = num(celula, "data-col");
      if (Number.isNaN(linha) || Number.isNaN(coluna)) return;
      const tabela = celula.closest("table");
      if (!tabela) return;
      tabela.setAttribute("data-sel-row", String(linha));
      tabela.setAttribute("data-sel-col", String(coluna));
      for (const td of tabela.querySelectorAll("td")) td.classList.remove("td_hover");

      const linhas = () => [...tabela.querySelectorAll("tr")];
      if (linha >= 3 && num(linhas().at(-1)?.querySelector("td"), "data-row") > linha + 1) {
        linhas().at(-1)?.remove();
        tabela.setAttribute("data-row", String(num(tabela, "data-row") - 1));
      }
      if (coluna >= 3 && num(linhas().at(-1)?.lastElementChild, "data-col") > coluna + 1) {
        for (const tr of linhas()) tr.lastElementChild?.remove();
        tabela.setAttribute("data-col", String(num(tabela, "data-col") - 1));
      }
      for (const td of tabela.querySelectorAll("td")) {
        if (num(td, "data-row") <= linha && num(td, "data-col") <= coluna) td.classList.add("td_hover");
      }
      const legenda = celula.closest(".divQuickTable")?.querySelector(".quickTableInfo");
      if (legenda) legenda.textContent = `Tabela ${linha + 1}x${coluna + 1}`;

      if (linha === num(tabela, "data-row") && linha < LIMITE) {
        const nova = linhas().at(-1)?.cloneNode(true) as HTMLElement | undefined;
        if (nova) {
          nova.querySelectorAll("td").forEach((td, i) => {
            td.setAttribute("data-row", String(linha + 1));
            td.setAttribute("data-col", String(i));
            td.classList.remove("td_hover");
          });
          (tabela.querySelector("tbody") ?? tabela).append(nova);
          tabela.setAttribute("data-row", String(linha + 1));
        }
      }
      if (coluna === num(tabela, "data-col") && coluna < LIMITE) {
        for (const tr of linhas()) {
          const nova = tr.lastElementChild?.cloneNode(true) as HTMLElement | undefined;
          if (!nova) continue;
          nova.setAttribute("data-col", String(coluna + 1));
          nova.classList.remove("td_hover");
          tr.append(nova);
        }
        tabela.setAttribute("data-col", String(coluna + 1));
      }
    }

    function moverSelecaoTeclado(tabela: Element, dLinha: number, dColuna: number): void {
      const atualL = num(tabela, "data-sel-row");
      const atualC = num(tabela, "data-sel-col");
      const semSelecao = Number.isNaN(atualL) || Number.isNaN(atualC);
      const proximaL = semSelecao ? 0 : Math.max(0, Math.min(LIMITE, atualL + dLinha));
      const proximaC = semSelecao ? 0 : Math.max(0, Math.min(LIMITE, atualC + dColuna));
      const alvo = celulaNaGrade(tabela, proximaL, proximaC);
      if (alvo) quickTableOver(alvo);
    }

    function montarGrade(): DocumentFragment {
      const doc = c.doc;
      const frag = doc.createDocumentFragment();
      const legenda = doc.createElement("div");
      legenda.className = "quickTableInfo";
      legenda.setAttribute("aria-live", "polite");
      legenda.textContent = "Inserir Tabela";
      const tabela = doc.createElement("table");
      tabela.setAttribute("role", "grid");
      tabela.setAttribute("aria-label", "Selecionar tamanho da tabela");
      tabela.setAttribute("tabindex", "0");
      tabela.setAttribute("data-row", String(LINHAS_INICIAIS - 1));
      tabela.setAttribute("data-col", String(COLUNAS_INICIAIS - 1));
      for (let i = 0; i < LINHAS_INICIAIS; i += 1) {
        const tr = doc.createElement("tr");
        for (let j = 0; j < COLUNAS_INICIAIS; j += 1) {
          const td = doc.createElement("td");
          td.setAttribute("role", "gridcell");
          td.setAttribute("data-row", String(i));
          td.setAttribute("data-col", String(j));
          tr.append(td);
        }
        tabela.append(tr);
      }
      // delegacao: vale para as celulas clonadas ao crescer. O mouseout chama o mesmo handler, como no legado.
      const aoPassar = (ev: Event) => quickTableOver((ev.target as Element | null)?.closest("td") ?? null);
      tabela.addEventListener("mouseover", aoPassar);
      tabela.addEventListener("mouseout", aoPassar);
      tabela.addEventListener("click", (ev) => {
        const td = (ev.target as Element | null)?.closest("td");
        if (td) quickTableClick(td);
      });
      tabela.addEventListener("keydown", (ev: Event) => {
        const k = (ev as KeyboardEvent).key;
        if (k === "ArrowRight") {
          ev.preventDefault();
          moverSelecaoTeclado(tabela, 0, 1);
        } else if (k === "ArrowLeft") {
          ev.preventDefault();
          moverSelecaoTeclado(tabela, 0, -1);
        } else if (k === "ArrowDown") {
          ev.preventDefault();
          moverSelecaoTeclado(tabela, 1, 0);
        } else if (k === "ArrowUp") {
          ev.preventDefault();
          moverSelecaoTeclado(tabela, -1, 0);
        } else if (k === "Enter" || k === " ") {
          ev.preventDefault();
          const l = num(tabela, "data-sel-row");
          const col = num(tabela, "data-sel-col");
          const td = celulaNaGrade(tabela, Number.isNaN(l) ? 0 : l, Number.isNaN(col) ? 0 : col);
          if (td) quickTableClick(td);
        } else if (k === "Escape") {
          ev.preventDefault();
          hideQuickTable(true);
        }
      });
      frag.append(legenda, tabela);
      return frag;
    }

    function getQuickTable(this_: Element | null): void {
      if (!this_) return;
      const grade = acharGrade(this_, c.doc);
      // aberta = "on". No CK5 o botao nasce SEM cke_button_off (so o CK4 o poe), e o legado, que testava "off", gastava o 1o clique fechando.
      if (!this_.classList.contains("cke_button_on")) {
        desligarOuvintesExternos();
        // captura editor e paragrafo ANTES de o foco ir para a grade (no CK5 o foco na barra tira a selecao do texto)
        editorAberto = ADAPTADOR.getInstance(this_);
        paragrafoAberto = editorAberto ? ADAPTADOR.getSelectionParagraph(editorAberto) : null;
        botaoAberto = this_ as HTMLElement;
        gradeAberta = grade;
        if (grade) {
          grade.replaceChildren(montarGrade());
          mostrar(grade);
          grade.querySelector<HTMLElement>("table")?.focus?.({ preventScroll: true });
        }
        this_.classList.remove("cke_button_off");
        this_.classList.add("cke_button_on");
        this_.setAttribute("aria-haspopup", "grid");
        this_.setAttribute("aria-expanded", "true");
        aoClicarFora = (ev: Event) => {
          const alvo = ev.target as Node | null;
          if (alvo && (gradeAberta?.contains(alvo) || botaoAberto?.contains(alvo))) return;
          hideQuickTable(false);
        };
        aoTeclarDoc = (ev: Event) => {
          if ((ev as KeyboardEvent).key === "Escape") {
            ev.preventDefault();
            hideQuickTable(true);
          }
        };
        c.doc.addEventListener("pointerdown", aoClicarFora, true);
        c.doc.addEventListener("keydown", aoTeclarDoc, true);
      } else {
        hideQuickTable(false);
        this_.classList.add("cke_button_off");
        this_.classList.remove("cke_button_on");
      }
    }

    function habilitarBotaoDeEstilo(origem: Element | null): void {
      const escopo = origem?.closest(".spro-grupo-tabela, .ck-toolbar__items, .cke_toolbox, .cke");
      let alvos = escopo ? [...escopo.querySelectorAll(".getTablestylesButtom")] : [];
      if (!alvos.length) alvos = [...c.doc.querySelectorAll(".getTablestylesButtom")];
      for (const a of alvos) a.classList.remove("cke_button_disabled");
    }

    function htmlDaTabela(linha: number, coluna: number): string {
      let html =
        '<table border="1" cellspacing="1" cellpadding="1" style="border-collapse:collapse; border-color:#646464;margin-left:auto; margin-right:auto; width:80%;">';
      html += "  <tbody>";
      for (let i = 0; i <= linha; i += 1) {
        html += "      <tr>";
        for (let j = 0; j <= coluna; j += 1) {
          html += '          <td><p class="Tabela_Texto_Alinhado_Esquerda" ><br></p></td>';
        }
        html += "      </tr>";
      }
      return `${html}  </tbody></table>`;
    }

    /**
     * Cursor na primeira celula da tabela recem-inserida. A tabela e a irma seguinte do paragrafo do cursor (ou o
     * ultimo elemento do corpo, quando entrou no fim). No CK5 a tabela nasce dentro de `<figure class="table">`,
     * entao desembrulhamos `<figure>` antes de procurar a primeira celula. Sem id temporario na celula: o legado
     * o removia DEPOIS da insercao, fora do passo de desfazer (no CK4 o Ctrl+Z so tirava o id e a tabela ficava).
     */
    function posicionarNaPrimeira(ed: object, p: Element | null): void {
      const candidata = p ? p.nextElementSibling : ADAPTADOR.getBodyContainer(ed)?.lastElementChild;
      const tabela = candidata?.tagName === "TABLE" ? candidata : (candidata?.querySelector("table") ?? null);
      const primeira = tabela?.querySelector("td p, th p, td") ?? null;
      if (!primeira) return;
      const doc = primeira.ownerDocument;
      const sel = doc.defaultView?.getSelection?.();
      if (!sel) return;
      const faixa = doc.createRange();
      faixa.setStart(primeira.firstChild ?? primeira, 0);
      faixa.collapse(true);
      sel.removeAllRanges();
      sel.addRange(faixa);
    }

    function quickTableClick(celula: Element | null): void {
      const ed = ADAPTADOR.getInstance(celula) ?? editorAberto;
      const pCapturado = paragrafoAberto?.isConnected ? paragrafoAberto : null;
      if (!ed) {
        hideQuickTable(false);
        return;
      }
      const html = htmlDaTabela(num(celula, "data-row"), num(celula, "data-col"));
      const p = ADAPTADOR.getSelectionParagraph(ed) ?? pCapturado;
      ADAPTADOR.withEdit(ed, () => {
        if (!p) return ADAPTADOR.insertHtml(ed, html);
        const proximo = p.nextElementSibling;
        if (proximo) ADAPTADOR.insertHtmlBefore(ed, proximo, html);
        else ADAPTADOR.appendToBody(ed, html);
      });
      hideQuickTable(false);
      habilitarBotaoDeEstilo(celula);
      posicionarNaPrimeira(ed, p);
    }

    return { getQuickTable, quickTableOver, hideQuickTable, quickTableClick };
  },
};
