/**
 * Blocos de interface do modal de Configuração: seletor de Aparência em 3
 * estados, seção recolhível "Opções avançadas" e rodapé de créditos AGPL-3.0.
 */

import { h } from "./dom";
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
