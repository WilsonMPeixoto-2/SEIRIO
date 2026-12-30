/**
 * Pesquisa do SEI (menu "Pesquisa", `protocolo_pesquisar`, form `#frmPesquisaProtocolo`).
 *
 * É a mesma pesquisa da tela, com as permissões do usuário: palavras-chave
 * (índice de texto do SEI), especificação, tipo de processo, tipo de
 * documento, número, período. Paginação de 10 em 10 pelo `hdnInicio`.
 *
 * Cada resultado na tela é um trio de linhas em `table.pesquisaResultado`:
 * título (`tr.pesquisaTituloRegistro`: tipo, protocolo e, se documento, o
 * tipo e o nº SEI), trecho (`td.pesquisaSnippet`) e metadados
 * (`td.pesquisaMetatag`: unidade, usuário, data).
 *
 * Substitui no legado: `getTableInfiniteSearch` (só paginava uma pesquisa já
 * feita pelo usuário na tela) e `getTablePesquisaDownload`.
 */

import { consultarReferenciaNaPesquisa, type ReferenciaSei } from "./referencias";
import { Formulario, normalizar } from "../formulario/formulario";
import { parametros } from "../links/links";
import { textoDe } from "../sessao/dom";
import { ErroSei } from "../sessao/erros";
import type { Pagina } from "../sessao/http";
import type { Sei } from "../sei";

export type PapelContatoPesquisa = "interessado" | "remetente" | "destinatario";

export interface CriteriosPesquisa {
  /** Palavras-chave no conteúdo (índice do SEI). Aceita a sintaxe da tela: "e", "ou", "não", aspas. */
  texto?: string;
  /** `processos` (padrão) ou `documentos`. */
  em?: "processos" | "documentos";
  especificacao?: string;
  /** Observação desta unidade (`txtObservacaoPesquisa`). */
  observacao?: string;
  /** Protocolo do processo ou documento (`txtProtocoloPesquisa`). */
  protocolo?: string;
  /** Nome na árvore do documento (`txtNomeArvoreDocumentoPesquisa`). */
  nomeArvore?: string;
  /** Nome (ou id) do tipo de processo. */
  tipoProcesso?: string;
  /** Nome (ou id) do tipo de documento. */
  tipoDocumento?: string;
  numeroDocumento?: string;
  /** Sigla/nome da unidade (resolvida via autocompletar para `hdnIdUnidade`). */
  unidade?: string;
  /** `id_unidade` explícito (`hdnIdUnidade`). */
  unidadeId?: string;
  /** Nome do contato/interessado/remetente/destinatário (`hdnIdContato`). */
  contato?: string;
  /** `id_contato` explícito (`hdnIdContato`). */
  contatoId?: string;
  /** Papéis do contato (`chkSinInteressado`, `chkSinRemetente`, `chkSinDestinatario`). Padrão: os 3. */
  papeisContato?: PapelContatoPesquisa[];
  /** Assunto oficial (`hdnIdAssunto`). */
  assunto?: string;
  /** `id_assunto` explícito (`hdnIdAssunto`). */
  assuntoId?: string;
  /** Nome do assinante (`hdnIdAssinante`). */
  assinante?: string;
  /** `id_contato` do assinante (`hdnIdAssinante`). */
  assinanteId?: string;
  /** Login/sigla do usuário gerador (`hdnIdUsuarioGerador1`). */
  usuarioGerador?: string;
  /** `id_usuario` do usuário gerador (`hdnIdUsuarioGerador1`). */
  usuarioGeradorId?: string;
  /** dd/mm/aaaa */
  dataInicio?: string;
  dataFim?: string;
  /** Tipo de data no filtro (`inclusao` ou `geracao`), quando presente na tela. */
  tipoData?: "inclusao" | "geracao";
  /** Até quantos resultados buscar (padrão 50; a tela devolve 10 por página). */
  limite?: number;
  inicio?: number;
  tramitadoNaUnidade?: boolean;
}

export interface ResultadoPesquisa {
  protocolo: string;
  /** `id_procedimento` do link do resultado (a tela o traz assinado; o id sozinho não abre nada, é só chave). */
  idProcedimento?: string;
  tipoProcesso: string;
  /** Presentes quando o resultado é um documento. */
  documento?: { numero: string; tipo: string };
  trecho: string;
  unidade: string;
  /** Nome da unidade (o `title` da sigla). */
  unidadeNome?: string;
  usuario: string;
  /** Nome do usuário (o `title` do login). */
  usuarioNome?: string;
  data: string;
}

export function lerResultados(p: Pagina): { itens: ResultadoPesquisa[]; total: number } {
  // "Exibindo 1 - 10 de 13" nas páginas cheias; a última mostra só "13 resultados" (ou "1 resultado").
  const barra = textoDe(p.doc.querySelector(".pesquisaBarra"));
  const total = Number(((/de\s+([\d.]+)\s*$/.exec(barra) ?? /([\d.]+)\s+resultados?\s*$/i.exec(barra)) ?? [])[1]?.replace(/\./g, "") ?? 0);
  const itens: ResultadoPesquisa[] = [];
  for (const titulo of p.doc.querySelectorAll("table.pesquisaResultado tr.pesquisaTituloRegistro")) {
    const esquerda = titulo.querySelector("td.pesquisaTituloEsquerda");
    const protocoloEl = [...(esquerda?.querySelectorAll("a.protocoloNormal") ?? [])].find((a) => (a.getAttribute("href") ?? "").includes("procedimento_trabalhar"));
    const docEl = titulo.querySelector("td.pesquisaTituloDireita a");
    const snippet = titulo.nextElementSibling;
    const meta = snippet?.nextElementSibling;
    const metatag = (rotulo: string) =>
      textoDe([...(meta?.querySelectorAll("td.pesquisaMetatag") ?? [])].find((td) => textoDe(td).startsWith(rotulo))).replace(/^[^:]+:\s*/, "");
    const tipoDoc = docEl?.getAttribute("title") ?? "";
    const sigla = (rotulo: string): Element | null | undefined =>
      [...(meta?.querySelectorAll("td.pesquisaMetatag") ?? [])].find((td) => textoDe(td).startsWith(rotulo))?.querySelector("a");
    const un = sigla("Unidade");
    const us = sigla("Usu");
    const idProcedimento = parametros(protocoloEl?.getAttribute("href") ?? "").get("id_procedimento") ?? undefined;
    itens.push({
      protocolo: textoDe(protocoloEl),
      ...(idProcedimento ? { idProcedimento } : {}),
      tipoProcesso: protocoloEl?.getAttribute("title") ?? textoDe(esquerda?.querySelector("span")).replace(/\s*N\u00BA\s*$/, ""),
      ...(docEl ? { documento: { numero: textoDe(docEl), tipo: tipoDoc } } : {}),
      trecho: textoDe(snippet?.querySelector("td.pesquisaSnippet")).replace(/\s*\.\.\.\s*$/, ""),
      unidade: metatag("Unidade"),
      ...(un?.getAttribute("title") ? { unidadeNome: un.getAttribute("title") as string } : {}),
      usuario: metatag("Usu"),
      ...(us?.getAttribute("title") ? { usuarioNome: us.getAttribute("title") as string } : {}),
      data: metatag("Inclus") || metatag("Data"),
    });
  }
  return { itens, total: total || itens.length };
}

async function resolverEntidadePesquisa(
  sei: Sei,
  pagina: Pagina,
  tipo: "unidades" | "contatos" | "assinantes" | "assuntos" | "usuarios_geradores",
  termo: string,
  rotulo: string,
  sinal?: AbortSignal,
): Promise<ReferenciaSei> {
  const itens = await consultarReferenciaNaPesquisa(sei, pagina, tipo, termo, { sinal });
  if (!itens.length) {
    throw new ErroSei("ARGUMENTO_INVALIDO", `Nenhuma correspond\u00EAncia encontrada no SEI para ${rotulo} "${termo}".`);
  }
  const alvo = normalizar(termo);
  const exatos = itens.filter(
    (i) =>
      normalizar(i.texto) === alvo ||
      (i.sigla && normalizar(i.sigla) === alvo) ||
      (i.complemento && normalizar(i.complemento) === alvo) ||
      (i.descricao && normalizar(i.descricao) === alvo),
  );
  if (exatos.length === 1) return exatos[0];
  if (itens.length === 1) return itens[0];
  const amostra = itens.slice(0, 10).map((i) => i.texto).join(" | ");
  throw new ErroSei(
    "ARGUMENTO_INVALIDO",
    `${rotulo} "${termo}" \u00E9 amb\u00EDguo (${itens.length} op\u00E7\u00F5es): ${amostra}`,
    amostra,
  );
}

export async function pesquisar(sei: Sei, c: CriteriosPesquisa, sinal?: AbortSignal): Promise<{ total: number; resultados: ResultadoPesquisa[] }> {
  const temCriterio = Boolean(
    c.texto ||
      c.especificacao ||
      c.observacao ||
      c.protocolo ||
      c.nomeArvore ||
      c.tipoProcesso ||
      c.tipoDocumento ||
      c.numeroDocumento ||
      c.unidade ||
      c.unidadeId ||
      c.contato ||
      c.contatoId ||
      c.assunto ||
      c.assuntoId ||
      c.assinante ||
      c.assinanteId ||
      c.usuarioGerador ||
      c.usuarioGeradorId ||
      c.dataInicio ||
      c.dataFim,
  );
  if (!temCriterio) {
    throw new ErroSei("ARGUMENTO_INVALIDO", "Informe ao menos um crit\u00E9rio de pesquisa.");
  }
  const limite = Math.max(1, Math.min(c.limite ?? 50, 500));
  const inicio = Math.max(0, Math.floor(c.inicio ?? 0));
  let form = await Formulario.abrir(sei.http, sei.linkMenu("protocolo_pesquisar"), "#frmPesquisaProtocolo", { sinal });

  let unidadeId = c.unidadeId?.trim() ?? "";
  let unidadeTxt = c.unidade?.trim() ?? "";
  if (!unidadeId && unidadeTxt) {
    const r = await resolverEntidadePesquisa(sei, form.pagina, "unidades", unidadeTxt, "Unidade", sinal);
    unidadeId = r.id;
    unidadeTxt = r.texto;
  }

  let contatoId = c.contatoId?.trim() ?? "";
  let contatoTxt = c.contato?.trim() ?? "";
  if (!contatoId && contatoTxt) {
    const r = await resolverEntidadePesquisa(sei, form.pagina, "contatos", contatoTxt, "Contato", sinal);
    contatoId = r.id;
    contatoTxt = r.texto;
  }

  let assuntoId = c.assuntoId?.trim() ?? "";
  let assuntoTxt = c.assunto?.trim() ?? "";
  if (!assuntoId && assuntoTxt) {
    const r = await resolverEntidadePesquisa(sei, form.pagina, "assuntos", assuntoTxt, "Assunto", sinal);
    assuntoId = r.id;
    assuntoTxt = r.texto;
  }

  let assinanteId = c.assinanteId?.trim() ?? "";
  let assinanteTxt = c.assinante?.trim() ?? "";
  if (!assinanteId && assinanteTxt) {
    const r = await resolverEntidadePesquisa(sei, form.pagina, "assinantes", assinanteTxt, "Assinante", sinal);
    assinanteId = r.id;
    assinanteTxt = r.texto;
  }

  let usuarioGeradorId = c.usuarioGeradorId?.trim() ?? "";
  let usuarioGeradorTxt = c.usuarioGerador?.trim() ?? "";
  if (!usuarioGeradorId && usuarioGeradorTxt) {
    const r = await resolverEntidadePesquisa(sei, form.pagina, "usuarios_geradores", usuarioGeradorTxt, "Usu\u00E1rio gerador", sinal);
    usuarioGeradorId = r.id;
    usuarioGeradorTxt = r.complemento || r.texto;
  }

  const emDocumentos = c.em === "documentos";
  const considerarDocs =
    !emDocumentos && Boolean(c.texto || assinanteId || c.tipoDocumento || c.numeroDocumento || c.nomeArvore);

  const campos: Record<string, string | null> = {
    q: c.texto ?? "",
    rdoPesquisarEm: emDocumentos ? "D" : "P",
    txtDescricaoPesquisa: c.especificacao ?? "",
    txtObservacaoPesquisa: c.observacao ?? "",
    txtProtocoloPesquisa: c.protocolo ?? "",
    txtNomeArvoreDocumentoPesquisa: c.nomeArvore ?? "",
    txtNumeroDocumentoPesquisa: c.numeroDocumento ?? "",
    txtDataInicio: c.dataInicio ?? "",
    txtDataFim: c.dataFim ?? "",
    hdnInicio: String(inicio),
    ...(c.tramitadoNaUnidade ? { chkSinTramitacao: "S" } : {}),
  };

  if (unidadeId) {
    campos.hdnIdUnidade = unidadeId;
    if (unidadeTxt) campos.txtUnidade = unidadeTxt;
  }
  if (contatoId) {
    campos.hdnIdContato = contatoId;
    if (contatoTxt) campos.txtContato = contatoTxt;
    const papeis = new Set<PapelContatoPesquisa>(
      c.papeisContato?.length ? c.papeisContato : ["interessado", "remetente", "destinatario"],
    );
    campos.chkSinInteressado = papeis.has("interessado") ? "S" : null;
    campos.chkSinRemetente = papeis.has("remetente") ? "S" : null;
    campos.chkSinDestinatario = papeis.has("destinatario") ? "S" : null;
  }
  if (assuntoId) {
    campos.hdnIdAssunto = assuntoId;
    if (assuntoTxt) campos.txtAssunto = assuntoTxt;
  }
  if (assinanteId) {
    campos.hdnIdAssinante = assinanteId;
    if (assinanteTxt) campos.txtAssinante = assinanteTxt;
  }
  if (usuarioGeradorId) {
    campos.hdnIdUsuarioGerador1 = usuarioGeradorId;
    if (usuarioGeradorTxt) campos.txtUsuarioGerador1 = usuarioGeradorTxt;
  }
  if (emDocumentos || considerarDocs) {
    campos.chkSinDocumentosGerados = "S";
    campos.chkSinDocumentosRecebidos = "S";
    if (considerarDocs) campos.chkSinConsiderarDocumentos = "S";
  }

  form.definir(campos);
  if (c.tipoProcesso) form.escolher("selTipoProcedimentoPesquisa", c.tipoProcesso);
  if (c.tipoDocumento) form.escolher("selSeriePesquisa", c.tipoDocumento);
  if (c.tipoData && form.pagina.doc.querySelector("#selData, select[name='selData']")) {
    const valorData = c.tipoData === "geracao" ? "G" : "I";
    const existe = form.opcoes("selData").some((op) => op.valor === valorData);
    if (existe) form.definir({ selData: valorData });
  }

  let pagina = await form.enviar({ sinal, botao: "sbmPesquisar", aceitarValidacao: true });
  // Com um único resultado o SEI pula direto para o processo: lê título e URL sem abrir a árvore (não marca como lido nem toca em sigiloso).
  if (parametros(pagina.url).get("acao") === "procedimento_trabalhar") {
    if (inicio > 0) return { total: 1, resultados: [] };
    const protocolo = textoDe(pagina.doc.querySelector("title")).replace(/^SEI\s*-\s*/, "");
    const idProcedimento = parametros(pagina.url).get("id_procedimento") ?? undefined;
    return {
      total: 1,
      resultados: [{ protocolo, ...(idProcedimento ? { idProcedimento } : {}), tipoProcesso: "", trecho: "", unidade: "", usuario: "", data: "" }],
    };
  }
  if (parametros(pagina.url).get("acao") !== "protocolo_pesquisar") throw new ErroSei("SEI_RESPOSTA_INESPERADA", "A pesquisa do SEI n\u00E3o respondeu como esperado.");
  let { itens, total } = lerResultados(pagina);
  const todos = [...itens];
  while (inicio + todos.length < total && todos.length < limite && itens.length) {
    form = Formulario.de(pagina, "#frmPesquisaProtocolo", sei.http);
    pagina = await form.definir({ hdnInicio: String(inicio + todos.length) }).enviar({ sinal, aceitarValidacao: true });
    const anteriores = itens;
    ({ itens } = lerResultados(pagina));
    if (itens.length && itens.every((x, i) => x.protocolo === anteriores[i]?.protocolo && x.documento?.numero === anteriores[i]?.documento?.numero)) {
      throw new ErroSei("SEI_RESPOSTA_INESPERADA", "O SEI repetiu a página de pesquisa.");
    }
    todos.push(...itens);
  }
  return { total, resultados: todos.slice(0, limite) };
}

// --- Processos de um interessado ----------------------------------------------------------------------------------

export interface CriteriosInteressado {
  /** `id_contato` do interessado (o que a lupa do processo guarda). */
  interessadoId: string;
  /** Só os processos que tramitaram pela unidade do usuário (`chkSinTramitacao`). */
  tramitadoNaUnidade?: boolean;
  /** Só os do mesmo tipo de processo (id ou nome do tipo). */
  tipoProcesso?: string;
  /** Posição do primeiro resultado (a tela devolve de 10 em 10). */
  inicio?: number;
}

export interface PaginaDeProcessos {
  total: number;
  /** Posição do primeiro resultado desta página (0 a partir da primeira). */
  inicio: number;
  processos: ResultadoPesquisa[];
}

/**
 * Processos em que um contato é interessado, pela própria pesquisa do SEI (menu "Pesquisa"): só vêm os que o usuário
 * pode ver. Uma página de 10 por chamada. Substitui no legado `getDadosInteressadosArvore`, que carregava a pesquisa num
 * iframe oculto, preenchia o formulário e lia a tela do resultado. Não busca a árvore de nenhum processo.
 */
export async function pesquisarProcessosDoInteressado(
  sei: Pick<Sei, "http" | "linkMenu">,
  c: CriteriosInteressado,
  sinal?: AbortSignal,
): Promise<PaginaDeProcessos> {
  if (!c.interessadoId) throw new ErroSei("ARGUMENTO_INVALIDO", "Informe o interessado.");
  const inicio = Math.max(0, Math.floor(c.inicio ?? 0));
  const form = await Formulario.abrir(sei.http, sei.linkMenu("protocolo_pesquisar"), "#frmPesquisaProtocolo", { sinal });
  form.definir({
    rdoPesquisarEm: "P",
    hdnIdContato: c.interessadoId,
    chkSinTramitacao: c.tramitadoNaUnidade ? "S" : null,
    hdnInicio: String(inicio),
  });
  if (c.tipoProcesso) form.escolher("selTipoProcedimentoPesquisa", c.tipoProcesso);
  const pagina = await form.enviar({ sinal, botao: "sbmPesquisar", aceitarValidacao: true });
  const acao = parametros(pagina.url).get("acao");
  // Com um único resultado o SEI pula direto para o processo: o título da tela traz o número e a URL, o id. Sem buscar a árvore.
  if (acao === "procedimento_trabalhar") {
    const protocolo = textoDe(pagina.doc.querySelector("title")).replace(/^SEI\s*-\s*/, "");
    const idProcedimento = parametros(pagina.url).get("id_procedimento") ?? undefined;
    return { total: 1, inicio: 0, processos: [{ protocolo, ...(idProcedimento ? { idProcedimento } : {}), tipoProcesso: "", trecho: "", unidade: "", usuario: "", data: "" }] };
  }
  if (acao !== "protocolo_pesquisar") throw new ErroSei("SEI_RESPOSTA_INESPERADA", "A pesquisa do SEI n\u00E3o respondeu como esperado.");
  const { itens, total } = lerResultados(pagina);
  return { total: itens.length ? total : 0, inicio, processos: itens };
}
