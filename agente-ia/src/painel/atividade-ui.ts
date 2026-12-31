/**
 * Agrupamento visual calmo das etapas de consulta ao SEI na conversa.
 *
 * Leituras consecutivas ficam recolhidas em um único bloco `<details>` discreto
 * para não poluir a tela com dezenas de pastilhas. Leituras com filtro ativo ou
 * paginação usam estado neutro (`aviso`), nunca vermelho de erro. Falhas reais
 * (`falha`) abrem automaticamente o bloco para manter visibilidade; ações de
 * escrita com botão "Desfazer" (`acao`) ficam sempre visíveis fora do grupo.
 */

import { h, icone } from "./dom";

export type EstadoAtividade = "rodando" | "ok" | "aviso" | "falha";

export interface ItemAtividade {
  tipo: "tool";
  rotulo: string;
  nome?: string;
  estado: EstadoAtividade;
  detalhe?: string;
  acao?: string;
  desfeita?: boolean;
}

export type BlocoConversa<T extends { tipo: string }> =
  | { tipo: "item"; item: T }
  | { tipo: "grupo-atividade"; itens: ItemAtividade[] };

function ehLeituraAgrupavel<T extends { tipo: string }>(item: T): item is T & ItemAtividade {
  return item.tipo === "tool" && !(item as unknown as ItemAtividade).acao;
}

/** Agrupa itens consecutivos de consulta somente leitura preservando a ordem da conversa. */
export function agruparItensConversa<T extends { tipo: string }>(itens: readonly T[]): Array<BlocoConversa<T>> {
  const saida: Array<BlocoConversa<T>> = [];
  let grupoAtual: ItemAtividade[] | null = null;
  for (const item of itens) {
    if (ehLeituraAgrupavel(item)) {
      if (!grupoAtual) {
        grupoAtual = [];
        saida.push({ tipo: "grupo-atividade", itens: grupoAtual });
      }
      grupoAtual.push(item);
    } else {
      grupoAtual = null;
      saida.push({ tipo: "item", item });
    }
  }
  return saida;
}

function estadoDoGrupo(itens: readonly ItemAtividade[]): EstadoAtividade {
  if (itens.some((i) => i.estado === "rodando")) return "rodando";
  if (itens.some((i) => i.estado === "falha")) return "falha";
  if (itens.some((i) => i.estado === "aviso")) return "aviso";
  return "ok";
}

function resumoDoGrupo(itens: readonly ItemAtividade[], estado: EstadoAtividade): string {
  const n = itens.length;
  const etapas = n === 1 ? "1 etapa" : `${n} etapas`;
  if (estado === "rodando") {
    const atual = [...itens].reverse().find((i) => i.estado === "rodando") ?? itens[itens.length - 1];
    return atual ? `Consultando o SEI\u2026 ${atual.rotulo}` : "Consultando o SEI\u2026";
  }
  if (estado === "falha") {
    return n === 1 ? `Falha ao consultar o SEI (${itens[0]?.rotulo ?? "consulta"})` : `Consulta com falha (${etapas})`;
  }
  if (n === 1 && itens[0]) {
    return `Consultou o SEI \u00B7 ${itens[0].rotulo}`;
  }
  return `Consultou o SEI (${etapas})`;
}

/** Renderiza um grupo calmo e recolhível de consultas somente leitura. */
export function renderizarAtividadeGrupo(itens: readonly ItemAtividade[]): HTMLDetailsElement {
  const estado = estadoDoGrupo(itens);
  const lista = h(
    "ul",
    { class: "atividade-lista" },
    ...itens.map((it) =>
      h(
        "li",
        { class: `atividade-item ${it.estado}` },
        h("span", { class: `atividade-ponto ${it.estado}`, "aria-hidden": "true" }),
        h(
          "span",
          { class: "atividade-texto" },
          h("span", { class: "atividade-rotulo" }, it.rotulo),
          it.detalhe ? h("span", { class: "atividade-detalhe" }, ` \u2014 ${it.detalhe}`) : null,
        ),
      ),
    ),
  );
  const details = h(
    "details",
    {
      class: `atividade-grupo ${estado}`,
      ...(estado === "falha" ? { open: true } : {}),
    },
    h(
      "summary",
      { class: "atividade-resumo" },
      h("span", { class: `atividade-ponto ${estado}`, "aria-hidden": "true" }),
      h("span", { class: "atividade-titulo" }, resumoDoGrupo(itens, estado)),
      icone("seta", 14),
    ),
    lista,
  );
  return details;
}
