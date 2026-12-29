import type { Contexto } from "../recursos/tipos";
import { avisarEditor } from "../ui/avisar";
import { modeloDe, somenteLeituraDoModelo } from "./ck5";

// biome-ignore lint/suspicious/noExplicitAny: o CKEditor 5 do SEI nao tem tipos; so os membros usados abaixo importam
type Qualquer = any;

/** Um estilo de tabela do SEI Pro (cada valor e um atributo `style` pronto, exceto `p`/`pCabecalho`, que sao classes). */
export interface EstiloDeTabela {
  table: string;
  trCabecalho: string;
  /** Uma string (todas as linhas de dados) ou um par [impar, par] que alterna. */
  tr: string | [string, string];
  tdCabecalho: string;
  td: string;
  tdPrimeira: string;
  pCabecalho: string;
  p: string;
  /** A primeira linha vira cabecalho (`<thead>` / `headingRows`). */
  cabecalho: boolean;
}

/** `"a:b; c: d"` -> `{a: "b", c: "d"}` (o valor pode ter `:`, p.ex. `url(http://...)`). */
export function estiloParaObjeto(css: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const decl of css.split(";")) {
    const i = decl.indexOf(":");
    if (i <= 0) continue;
    const nome = decl.slice(0, i).trim();
    const valor = decl.slice(i + 1).trim();
    if (nome && valor) out[nome] = valor;
  }
  return out;
}

export interface PlanoDaTabela {
  linhas: Array<{ tr: string; celulas: Array<{ td: string; p: string }> }>;
}

/** O que cada linha/celula recebe (a regra do `setSyleTable` do legado): linha 0 = cabecalho; as de dados alternam; a 1a coluna difere. */
export function planoDaTabela(e: EstiloDeTabela, nLinhas: number, nColunas: number): PlanoDaTabela {
  const linhas: PlanoDaTabela["linhas"] = [];
  for (let i = 0; i < nLinhas; i += 1) {
    const cab = i === 0;
    const tr = cab ? e.trCabecalho : Array.isArray(e.tr) ? (i % 2 === 0 ? e.tr[1] : e.tr[0]) : e.tr;
    const celulas = Array.from({ length: nColunas }, (_, j) => ({
      td: cab ? e.tdCabecalho : j === 0 ? e.tdPrimeira : e.td,
      p: cab ? e.pCabecalho : e.p,
    }));
    linhas.push({ tr, celulas });
  }
  return { linhas };
}

/** As celulas da PROPRIA linha (uma tabela aninhada numa celula tem as suas; nao sao desta). */
const celulasDe = (tr: Element): Element[] => Array.from(tr.children).filter((f) => f.tagName === "TD" || f.tagName === "TH");
/** As linhas da PROPRIA tabela, sem as das tabelas aninhadas. */
const linhasDe = (tabela: Element): Element[] => Array.from(tabela.querySelectorAll("tr")).filter((tr) => tr.closest("table") === tabela);

function span(el: Element, attr: string): number {
  const n = Number.parseInt(el.getAttribute(attr) ?? "1", 10);
  return Number.isFinite(n) && n > 1 ? n : 1;
}

/**
 * Indice logico de coluna de cada celula DOM em cada linha, considerando `rowspan` e `colspan` de linhas
 * anteriores. Sem isso, numa linha cuja 1a coluna e ocupada por `rowspan` de cima, a 2a coluna receberia
 * o estilo da 1a (`tdPrimeira`).
 */
export function colunasPorLinha(linhas: Element[]): number[][] {
  const ocupado: boolean[][] = linhas.map(() => []);
  return linhas.map((tr, r) => {
    let c = 0;
    return celulasDe(tr).map((cel) => {
      while (ocupado[r]?.[c]) c += 1;
      const inicio = c;
      const rs = span(cel, "rowspan");
      const cs = span(cel, "colspan");
      for (let i = r; i < Math.min(linhas.length, r + rs); i += 1) {
        const linhaOcupada = ocupado[i];
        if (!linhaOcupada) continue;
        for (let j = c; j < c + cs; j += 1) linhaOcupada[j] = true;
      }
      c += cs;
      return inicio;
    });
  });
}

/**
 * Aplica o estilo a uma tabela, num unico passo de desfazer. CK4: `style`/`class` no DOM do iframe (como o legado).
 * CK5: pelo model, via GHS direto (`table`, `tr`, `th`/`td`) e o atributo `estilo` dos paragrafos das celulas; o
 * cabecalho e `headingRows` (gravado ANTES das celulas para manter paridade com `th` no downcast do GHS).
 * O elemento de model da tabela e o do `figure.table` (o `<table>` interno do DOM nao tem).
 */
export function estilizarTabela(
  c: Contexto,
  ed: object,
  tabela: Element,
  estilos: EstiloDeTabela,
  extras?: { /** Roda dentro do mesmo passo de desfazer, so no CK4 (DOM do iframe). */ aoFinalCk4?(tabela: Element): void },
): boolean {
  const a = c.adaptador;
  const linhas = linhasDe(tabela);
  const grade = colunasPorLinha(linhas);
  const maxColunas = Math.max(0, ...grade.flat().map((col) => col + 1), ...linhas.map((tr) => celulasDe(tr).length));
  const plano = planoDaTabela(estilos, linhas.length, maxColunas);

  if (a.versao === 5) {
    const e = ed as Qualquer;
    const ghs = e.plugins?.has("GeneralHtmlSupport") ? e.plugins.get("GeneralHtmlSupport") : null;
    const mTabela = modeloDe(e, tabela.closest("figure") ?? tabela);
    if (!ghs || !mTabela) {
      avisarEditor(c.doc, "Não foi possível aplicar o estilo: a tabela não foi reconhecida pelo editor.");
      return false;
    }
    if (somenteLeituraDoModelo(c, mTabela)) {
      a.recusarEscrita();
      return false;
    }
    // o GHS MESCLA estilos (nao substitui, como o `setAttribute("style")` do CK4): tira antes o que a tabela ja tinha
    const limpar = (nome: string, el: Element, modelo: Qualquer) => {
      const antigos = Object.keys(estiloParaObjeto(el.getAttribute("style") ?? ""));
      if (antigos.length && modelo && typeof ghs.removeModelHtmlStyles === "function") ghs.removeModelHtmlStyles(nome, antigos, modelo);
    };
    a.withEdit(ed, () => {
      limpar("table", tabela, mTabela);
      ghs.setModelHtmlStyles("table", estiloParaObjeto(estilos.table), mTabela);
      const cabAntes = Number(mTabela.getAttribute?.("headingRows") ?? 0) || 0;
      if (estilos.cabecalho) {
        e.model.change((w: Qualquer) => w.setAttribute("headingRows", 1, mTabela));
      } else if (cabAntes > 0) {
        e.model.change((w: Qualquer) => w.removeAttribute?.("headingRows", mTabela));
      }
      linhas.forEach((tr, i) => {
        const l = plano.linhas[i];
        if (!l) return;
        const mTr = modeloDe(e, tr);
        limpar("tr", tr, mTr);
        if (mTr) ghs.setModelHtmlStyles("tr", estiloParaObjeto(l.tr), mTr);
        celulasDe(tr).forEach((td, j) => {
          const mTd = modeloDe(e, td);
          if (!mTd) return;
          const col = grade[i]?.[j] ?? j;
          const cel = l.celulas[col] ?? l.celulas[j];
          const tagAnterior = td.tagName === "TH" ? "th" : "td";
          const tagDestino = i === 0 ? (estilos.cabecalho ? "th" : "td") : tagAnterior;
          limpar(tagAnterior, td, mTd);
          if (tagDestino !== tagAnterior) limpar(tagDestino, td, mTd);
          ghs.setModelHtmlStyles(tagDestino, estiloParaObjeto(cel?.td ?? ""), mTd);
          for (const filho of mTd.getChildren())
            if (filho.name === "paragraph") e.model.change((w: Qualquer) => w.setAttribute("estilo", cel?.p, filho));
        });
      });
    });
    return true;
  }

  if (a.somenteLeitura(ed)) {
    a.recusarEscrita();
    return false;
  }
  a.withEdit(ed, () => {
    const doc = tabela.ownerDocument;
    tabela.setAttribute("style", estilos.table);
    linhas.forEach((tr, i) => {
      const l = plano.linhas[i];
      if (!l) return;
      tr.setAttribute("style", l.tr);
      celulasDe(tr).forEach((td, j) => {
        const col = grade[i]?.[j] ?? j;
        const cel = l.celulas[col] ?? l.celulas[j];
        td.setAttribute("style", cel?.td ?? "");
        const classe = cel?.p ?? "";
        const ps = Array.from(td.querySelectorAll("p")).filter((p) => p.closest("td, th") === td);
        if (ps.length) for (const p of ps) p.setAttribute("class", classe);
        else {
          const p = doc.createElement("p");
          p.setAttribute("class", classe);
          p.append(...Array.from(td.childNodes));
          td.append(p);
        }
      });
    });
    const theadExistente = tabela.querySelector("thead");
    if (estilos.cabecalho && linhas[0] && !theadExistente) {
      const thead = doc.createElement("thead");
      thead.append(linhas[0]);
      tabela.prepend(thead);
    } else if (!estilos.cabecalho && theadExistente) {
      let tbody = tabela.querySelector("tbody");
      if (!tbody) {
        tbody = doc.createElement("tbody");
        tabela.append(tbody);
      }
      tbody.prepend(...Array.from(theadExistente.children));
      theadExistente.remove();
    }
    extras?.aoFinalCk4?.(tabela);
  });
  return true;
}
