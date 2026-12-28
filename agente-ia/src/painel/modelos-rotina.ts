/**
 * Modelos prontos e editáveis da rotina administrativa (4ª CRE / GAD).
 *
 * São roteiros estritamente estruturais de apoio à conferência e organização
 * documental: não criam nem presumem normas jurídicas ou contábeis da SME-RJ
 * ou da Prefeitura. Ficam embutidos sem poluir `agenteIA_skills`; só viram
 * skill salva quando o usuário escolhe "Personalizar cópia".
 */

import type { TelaAtual } from "../motor/motor";
import { slugLivre, type SkillUsuario } from "./skills";

export interface ModeloRotina {
  readonly id: string;
  readonly nome: string;
  readonly slugSugerido: string;
  readonly resumo: string;
  readonly contexto: string;
  readonly instrucoes: string;
  readonly pedidoBase: (tela: TelaAtual | null) => string;
}

function protocoloSeguro(tela: TelaAtual | null): string {
  if (!tela || tela.sigiloso) return "";
  return tela.processo?.protocolo?.trim() ?? "";
}

function alvoProcesso(tela: TelaAtual | null): string {
  const proc = protocoloSeguro(tela);
  return proc ? `no processo ${proc}` : "no processo aberto (ou informe o número caso ainda não esteja aberto)";
}

export const MODELOS_ROTINA_GAD: readonly ModeloRotina[] = [
  {
    id: "gad-prestacao-contas",
    nome: "Prestação de Contas (SDP / PDDE)",
    slugSugerido: "prestacao-contas-sdp-pdde",
    resumo: "Levanta peças, valores, datas e pendências aparentes para conferência humana.",
    contexto: "Análise de prestação de contas (SDP, PDDE ou convênios de unidades escolares/creches parceiras).",
    instrucoes: [
      "# Roteiro estrutural editável — Prestação de Contas (SDP / PDDE)",
      "",
      "## O que levantar",
      "- Liste os documentos presentes na árvore com número SEI, tipo e data.",
      "- Identifique peças típicas da prestação encontradas nos autos (demonstrativos, notas fiscais, recibos, extratos bancários, comprovantes, justificativas, termos e pareceres).",
      "- Extraia datas, valores e totais somente quando constarem expressamente nos documentos lidos, citando o número SEI de origem.",
      "- Aponte divergências aritméticas evidentes, páginas digitalizadas ilegíveis, documentos sem assinatura ou lacunas aparentes na sequência documental.",
      "",
      "## Formato da resposta",
      "1. Identificação do processo e unidade escolar/entidade (conforme os autos).",
      "2. Quadro resumido das peças encontradas (nº SEI, tipo, data, assinatura e observação).",
      "3. Conferência de valores e datas citados nos documentos lidos.",
      "4. Pontos de atenção e perguntas para conferência humana.",
      "",
      "## Limites e conferência humana",
      "- Este é um roteiro estrutural editável: não invente critérios jurídicos ou contábeis nem cite normas que não estejam nos autos.",
      "- Toda conclusão de regularidade ou aprovação depende de conferência humana frente às normas vigentes da SME-RJ e da unidade.",
      "- Nunca assine, tramite, aprove ou altere o SEI sem aprovação explícita do servidor.",
    ].join("\n"),
    pedidoBase: (tela) =>
      `Faça o levantamento estruturado de prestação de contas (SDP / PDDE) ${alvoProcesso(tela)}. Liste as peças da árvore com número SEI, destaque valores e datas encontrados apenas nos documentos lidos, aponte documentos sem assinatura, páginas ilegíveis ou possíveis divergências aritméticas e organize pontos para minha conferência frente às normas vigentes. Não assine, não tramite nem altere nada no SEI.`,
  },
  {
    id: "gad-baixa-bens",
    nome: "Baixa de Bens Móveis",
    slugSugerido: "baixa-bens-moveis",
    resumo: "Organiza unidade solicitante, números de tombamento, laudos e pendências visíveis.",
    contexto: "Instrução e conferência de processos de baixa, recolhimento ou gestão patrimonial de bens móveis.",
    instrucoes: [
      "# Roteiro estrutural editável — Baixa de Bens Móveis",
      "",
      "## O que levantar",
      "- Identifique a unidade solicitante, o objeto do pedido e a justificativa apresentada nos autos.",
      "- Liste os bens citados com número de patrimônio/tombamento, descrição, quantidade e estado informado, sempre indicando o número SEI da fonte.",
      "- Verifique quais documentos de apoio constam no processo (relação de bens, termos, laudos, registros fotográficos, despachos anteriores e assinaturas).",
      "- Sinalize inconsistências visíveis entre documentos (por exemplo, tombamentos repetidos ou divergentes, bens sem identificação ou documentos sem assinatura).",
      "",
      "## Formato da resposta",
      "1. Resumo da solicitação e unidade de origem.",
      "2. Tabela dos bens identificados nos documentos lidos (tombamento, descrição, situação informada e nº SEI).",
      "3. Situação documental e assinaturas.",
      "4. Pendências aparentes para conferência humana antes do encaminhamento.",
      "",
      "## Limites e conferência humana",
      "- Este é um roteiro estrutural editável: não invente requisitos patrimoniais nem cite normas ausentes dos autos.",
      "- Valide a completude do processo frente às normas vigentes de gestão patrimonial da SME-RJ e da Prefeitura.",
      "- Nunca assine, tramite ou altere o SEI sem aprovação explícita do servidor.",
    ].join("\n"),
    pedidoBase: (tela) =>
      `Analise a solicitação de baixa de bens móveis ${alvoProcesso(tela)}. Identifique a unidade solicitante, liste em tabela os números de patrimônio/tombamento e descrições encontrados nos documentos (com o nº SEI de origem), aponte documentos sem assinatura ou lacunas visíveis e destaque o que devo conferir frente às normas vigentes. Não assine, não tramite nem altere o SEI.`,
  },
  {
    id: "gad-checklist-documental",
    nome: "Checklist Documental do Processo",
    slugSugerido: "checklist-documental-processo",
    resumo: "Monta linha do tempo dos atos, documentos sem assinatura e últimas tramitações.",
    contexto: "Conferência rápida da instrução processual antes de despachar, devolver ou encaminhar.",
    instrucoes: [
      "# Roteiro estrutural editável — Checklist Documental do Processo",
      "",
      "## O que levantar",
      "- Percorra a árvore processual em ordem cronológica e resuma os atos principais com número SEI.",
      "- Identifique documentos ainda sem assinatura e documentos cancelados ou externos sem texto pesquisável.",
      "- Consulte os últimos andamentos para indicar em que unidades o processo está aberto e há quanto tempo não há movimentação relevante.",
      "- Destaque eventuais menções a anexos ausentes, datas em aberto ou pendências explícitas nos despachos anteriores.",
      "",
      "## Formato da resposta",
      "1. Síntese do objeto e situação atual do processo.",
      "2. Linha do tempo enxuta das peças principais (com nº SEI).",
      "3. Checklist de conferência (assinaturas pendentes, PDFs digitalizados/ilegíveis, pendências citadas nos autos).",
      "4. Próximas verificações sugeridas para decisão humana.",
      "",
      "## Limites e conferência humana",
      "- Este é um roteiro estrutural editável: limite-se ao que constar nos autos e sinalize quando alguma página não puder ser lida.",
      "- Confira sempre a adequação processual frente às normas vigentes da SME-RJ e da unidade.",
      "- Nunca assine, tramite ou altere documentos sem aprovação explícita do servidor.",
    ].join("\n"),
    pedidoBase: (tela) =>
      `Monte um checklist documental ${alvoProcesso(tela)}. Organize a linha do tempo das peças principais com número SEI, liste documentos sem assinatura, informe onde o processo está aberto segundo os andamentos recentes e aponte lacunas aparentes ou páginas ilegíveis para minha conferência frente às normas vigentes. Não altere nada no SEI.`,
  },
  {
    id: "gad-minuta-despacho",
    nome: "Rascunho de Despacho Administrativo",
    slugSugerido: "rascunho-despacho-administrativo",
    resumo: "Propõe minuta objetiva em linguagem formal de serviço público para revisão manual.",
    contexto: "Elaboração de minuta de despacho de encaminhamento, solicitação de diligência ou restituição.",
    instrucoes: [
      "# Roteiro estrutural editável — Rascunho de Despacho Administrativo",
      "",
      "## O que levantar",
      "- Leia as peças essenciais e os últimos despachos do processo para manter coerência com o histórico dos autos.",
      "- Cite apenas números SEI, datas, unidades e fatos efetivamente confirmados na leitura do processo.",
      "- Se faltar informação essencial para o encaminhamento (como unidade de destino ou providência desejada), sinalize com marcador claro `[PREENCHER]` em vez de presumir.",
      "",
      "## Formato da resposta",
      "1. Proposta de texto do despacho em linguagem formal, objetiva e direta de serviço público.",
      "2. Lista curta de campos `[PREENCHER]` ou fatos que exigem conferência antes de incluir no SEI.",
      "",
      "## Limites e conferência humana",
      "- Este é um roteiro estrutural editável: não invente fundamentação legal nem número de norma que não tenha sido fornecido pelo usuário ou lido nos autos.",
      "- O texto é apenas rascunho para revisão humana frente às normas vigentes da SME-RJ e da unidade.",
      "- Nunca crie, grave, assine ou tramite documento no SEI sem minha aprovação explícita.",
    ].join("\n"),
    pedidoBase: (tela) =>
      `Elabore uma proposta de rascunho de Despacho administrativo coerente com os autos ${alvoProcesso(tela)}, em linguagem formal e objetiva de serviço público, citando apenas os números SEI efetivamente lidos e sinalizando com [PREENCHER] o que depender de decisão minha (como destino ou prazo) para conferência frente às normas vigentes. Apresente o rascunho apenas aqui na conversa: não crie, não assine nem tramite nada no SEI.`,
  },
];

const IDS_VALIDOS = new Set(MODELOS_ROTINA_GAD.map((m) => m.id));

/** Modelos prontos ainda visíveis (não ocultados pelo usuário). */
export function modelosVisiveis(ocultos: readonly string[] | undefined): ModeloRotina[] {
  const fora = new Set(ocultos ?? []);
  return MODELOS_ROTINA_GAD.filter((m) => !fora.has(m.id));
}

/** Devolve nova lista de IDs ocultados, sem mutar a anterior nem duplicar entradas. */
export function ocultarModelo(ocultos: readonly string[] | undefined, id: string): string[] {
  const atual = [...(ocultos ?? [])];
  if (!IDS_VALIDOS.has(id) || atual.includes(id)) return atual;
  return [...atual, id];
}

/** Restaura todos os modelos prontos removendo ocultações. */
export function restaurarModelos(): string[] {
  return [];
}

/**
 * Monta o pedido editável para a caixa de mensagem.
 * Preserva integralmente qualquer rascunho já digitado pelo usuário.
 */
export function montarPedidoModelo(modelo: ModeloRotina, tela: TelaAtual | null, rascunhoAtual = ""): string {
  const pedido = modelo.pedidoBase(tela).trim();
  const rascunho = rascunhoAtual.trim();
  if (!rascunho) return pedido;
  return `${rascunho}\n\n${pedido}`;
}

/** Prepara uma cópia editável do modelo para salvar como skill própria da unidade. */
export function paraSkillEditavel(
  modelo: ModeloRotina,
  skillsExistentes: readonly SkillUsuario[],
): { nome: string; slug: string; descricao: string; texto: string } {
  return {
    nome: modelo.nome,
    slug: slugLivre(modelo.slugSugerido, [...skillsExistentes]),
    descricao: modelo.resumo,
    texto: modelo.instrucoes,
  };
}
