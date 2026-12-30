/**
 * Blocos de interface do modal de Configuração: seletor de Aparência em 3
 * estados, seção recolhível "Opções avançadas" e rodapé de créditos AGPL-3.0.
 */

import { h } from "./dom";
import { analisarTextoApelidos } from "./apelidos-busca";
import { normalizarTema, rotuloTema, type TemaEfetivo, type TemaPainel } from "./tema";

export interface OpcoesSecaoAparencia {
  valorInicial: TemaPainel;
  efetivoAuto: TemaEfetivo;
  aoMudar: (valor: TemaPainel) => void;
}

export interface ControleAparencia {
  elemento: HTMLElement;
  select: HTMLSelectElement;
  definir: (preferencia: TemaPainel) => void;
  atualizar: (preferencia: TemaPainel, efetivoAuto: TemaEfetivo) => void;
}

function selecionarValor(select: HTMLSelectElement, valor: TemaPainel): void {
  const opcoes = [...select.querySelectorAll("option")];
  for (const opt of opcoes) {
    opt.selected = false;
    opt.removeAttribute("selected");
  }
  const alvo = opcoes.find((opt) => opt.value === valor);
  if (alvo) {
    alvo.selected = true;
    alvo.setAttribute("selected", "");
  }
  try {
    select.value = valor;
  } catch {
    /* linkedom expoe HTMLSelectElement.value apenas como getter */
  }
}

/** Seletor explícito de 3 estados (Automático / Claro / Escuro) nas Configurações. */
export function secaoAparencia(op: OpcoesSecaoAparencia): ControleAparencia {
  const id = "campo-aparencia-painel";
  const optAuto = h("option", { value: "auto" }, rotuloTema("auto", op.efetivoAuto));
  const optClaro = h("option", { value: "claro" }, rotuloTema("claro"));
  const optEscuro = h("option", { value: "escuro" }, rotuloTema("escuro"));
  const select = h("select", { id, "aria-label": "Aparência do painel" }, optAuto, optClaro, optEscuro);
  selecionarValor(select, normalizarTema(op.valorInicial));
  select.addEventListener("change", () => op.aoMudar(normalizarTema(select.value)));

  const elemento = h(
    "div",
    { class: "campo" },
    h("label", { for: id }, "Aparência do painel"),
    select,
    h(
      "div",
      { class: "ajuda" },
      "No modo Automático, acompanha o Estilo Avançado do SEI (quando ativo) ou o tema claro/escuro do navegador. O botão de sol/lua no topo alterna rapidamente sem reiniciar a conversa.",
    ),
  );

  return {
    elemento,
    select,
    definir(preferencia: TemaPainel) {
      selecionarValor(select, normalizarTema(preferencia));
    },
    atualizar(preferencia: TemaPainel, efetivoAuto: TemaEfetivo) {
      optAuto.textContent = rotuloTema("auto", efetivoAuto);
      selecionarValor(select, normalizarTema(preferencia));
    },
  };
}

/**
 * Recipiente recolhido por padrão para opções técnicas (regras, MCP, gasto,
 * rotinas, GitHub e backup), mantendo-as 100% funcionais fora do caminho do
 * ajuste essencial do dia a dia.
 */
export function secaoOpcoesAvancadas(resumo: HTMLElement, ...blocos: Array<Node | null | false>): HTMLDetailsElement {
  return h(
    "details",
    { class: "opcoes-avancadas" },
    h("summary", {}, h("strong", {}, "Opções avançadas"), resumo),
    h("div", { class: "opcoes-avancadas-corpo" }, ...blocos),
  );
}

/** Abre todos os `<details>` ancestrais (incluindo Opções avançadas) para expor um erro de validação. */
export function revelarCampoInvalido(controle: HTMLDetailsElement): void {
  controle.closest("details.opcoes-avancadas")?.setAttribute("open", "");
  controle.closest("details.grupo")?.setAttribute("open", "");
  controle.closest("details.ajustes-modelo")?.setAttribute("open", "");
  controle.open = true;
  if (typeof controle.scrollIntoView === "function") controle.scrollIntoView({ block: "center" });
}

/** Créditos obrigatórios ao projeto original conforme GNU AGPL-3.0. */
export function rodapeCreditosAgpl(): HTMLElement {
  return h(
    "div",
    { class: "creditos-agpl" },
    "SEIRIO Plus — adaptação independente do ",
    h("strong", {}, "SEI Pro Lab"),
    " (Pedro Soares e colaboradores), distribuída sob licença GNU AGPL-3.0.",
  );
}

export interface OpcoesSecaoBuscaLocal {
  contagemInicial: number;
  apelidosIniciais: string;
  aoLimparIndice: () => Promise<number>;
  aoSalvarApelidos: (texto: string) => Promise<{ erros: string[] }>;
}

export interface ControleBuscaLocal {
  elemento: HTMLElement;
  atualizar: (contagem: number, apelidos: string) => void;
}

function rotuloIndice(n: number): string {
  return `${n} ${n === 1 ? "processo indexado" : "processos indexados"} neste navegador (somente n\u00E3o sigilosos, sem texto de documentos).`;
}

/**
 * Controles da busca local passiva e dos apelidos personalizáveis em *Opções avançadas*.
 */
export function secaoBuscaLocal(op: OpcoesSecaoBuscaLocal): ControleBuscaLocal {
  const resumoIndice = h("div", { class: "busca-local-resumo", "aria-live": "polite" }, rotuloIndice(op.contagemInicial));
  const statusIndice = h("div", { class: "ajuda", "aria-live": "polite" });
  const btnLimpar = h(
    "button",
    {
      type: "button",
      class: "plana btn-limpar-indice",
      onclick: async () => {
        btnLimpar.disabled = true;
        try {
          const restante = await op.aoLimparIndice();
          resumoIndice.textContent = rotuloIndice(restante);
          statusIndice.textContent = "\u00CDndice local de busca limpo.";
        } catch {
          statusIndice.textContent = "N\u00E3o foi poss\u00EDvel limpar o \u00EDndice local agora.";
        } finally {
          btnLimpar.disabled = false;
        }
      },
    },
    "Limpar \u00EDndice local de busca",
  );

  const idApelidos = "campo-apelidos-busca";
  const taApelidos = h("textarea", {
    id: idApelidos,
    class: "apelidos-campo",
    rows: "4",
    placeholder: "RA 31 = 04.31., E.M. Pl\u00EDnio Casado, CIEP Elis Regina\ncreches = creche parceira, termo de colabora\u00E7\u00E3o",
  }) as HTMLTextAreaElement;
  taApelidos.value = op.apelidosIniciais;
  const statusApelidos = h("div", { class: "ajuda busca-local-status", "aria-live": "polite" });

  const btnSalvar = h(
    "button",
    {
      type: "button",
      class: "plana btn-salvar-apelidos",
      onclick: async () => {
        const analise = analisarTextoApelidos(taApelidos.value);
        if (analise.erros.length) {
          statusApelidos.className = "ajuda busca-local-erro";
          statusApelidos.textContent = analise.erros[0];
          return;
        }
        btnSalvar.disabled = true;
        try {
          const res = await op.aoSalvarApelidos(taApelidos.value);
          if (res.erros.length) {
            statusApelidos.className = "ajuda busca-local-erro";
            statusApelidos.textContent = res.erros[0];
          } else {
            statusApelidos.className = "ajuda busca-local-status";
            statusApelidos.textContent = `Apelidos de busca salvos (${analise.regras.length} ${analise.regras.length === 1 ? "regra" : "regras"}).`;
          }
        } catch {
          statusApelidos.className = "ajuda busca-local-erro";
          statusApelidos.textContent = "N\u00E3o foi poss\u00EDvel salvar os apelidos agora.";
        } finally {
          btnSalvar.disabled = false;
        }
      },
    },
    "Salvar apelidos",
  );

  const elemento = h(
    "div",
    { class: "busca-local-bloco" },
    h("div", { class: "campo" }, h("label", {}, "\u00CDndice local de busca"), resumoIndice, btnLimpar, statusIndice),
    h(
      "div",
      { class: "campo" },
      h("label", { for: idApelidos }, "Apelidos de busca (opcional)"),
      taApelidos,
      h(
        "div",
        { class: "ajuda" },
        "Uma regra por linha no formato apelido = termo 1, termo 2. Padr\u00F5es da SME (4\u00AA CRE, R.A 31 \u2192 04.31.xxx) j\u00E1 funcionam automaticamente. Guardado apenas neste navegador.",
      ),
      btnSalvar,
      statusApelidos,
    ),
  );

  return {
    elemento,
    atualizar(contagem: number, apelidos: string) {
      resumoIndice.textContent = rotuloIndice(contagem);
      taApelidos.value = apelidos;
    },
  };
}
