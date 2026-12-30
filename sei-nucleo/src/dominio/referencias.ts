/**
 * Descoberta somente leitura de entidades oficiais do SEI (unidades/setores,
 * contatos/interessados, assinantes, assuntos e usuários geradores) via os
 * autocompletares colhidos diretamente das páginas assinadas pelo sistema.
 */

import { acaoNaArvore } from "./arvore";
import { listarCaixa } from "./caixa";
import { linkAutoCompletar, valorCodificadoNoAutoCompletar } from "./lupas";
import { Formulario, normalizar } from "../formulario/formulario";
import { linkDaAcao } from "../links/links";
import { paraLatin1Seguro } from "../sessao/codificacao";
import { decodificarEntidades } from "../sessao/dom";
import { ErroSei } from "../sessao/erros";
import type { Pagina } from "../sessao/http";
import type { Sei } from "../sei";

export type TipoReferenciaSei =
  | "unidades"
  | "unidades_envio"
  | "unidades_bloco"
  | "contatos"
  | "assinantes"
  | "assuntos"
  | "usuarios_geradores";

export interface ReferenciaSei {
  id: string;
  texto: string;
  sigla?: string;
  descricao?: string;
  complemento?: string;
}

export interface ResultadoReferencias {
  itens: ReferenciaSei[];
  origem: string;
}

const STOPWORDS_FALLBACK = new Set([
  "a", "as", "o", "os", "de", "da", "do", "das", "dos", "e", "em", "no", "na", "nos", "nas",
  "para", "por", "com", "sem", "setor", "unidade", "gerencia", "coordenadoria", "escola",
]);

function separarUnidade(texto: string): { sigla?: string; descricao?: string } {
  const m = /^(.+?)\s+-\s+(.+)$/.exec(texto.trim());
  if (!m) return {};
  return { sigla: m[1].trim(), descricao: m[2].trim() };
}

function orgaosSelecionados(pagina: Pagina): string {
  const valores = [...pagina.doc.querySelectorAll("#selOrgaoPesquisa option[selected]")]
    .map((o) => o.getAttribute("value") ?? "")
    .filter((v) => v && v !== "null");
  return valores.join(",");
}

function gerarSubtermosFallback(termo: string): string[] {
  const candidatos: string[] = [];
  const norm = normalizar(termo);
  const mCre = /\b(\d{1,2})\s*[aºª°]?\s*cre\b/i.exec(norm);
  if (mCre) candidatos.push(`${mCre[1]}a.CRE`);
  const tokens = norm
    .split(/[^a-z0-9./]+/)
    .filter((t) => t.length >= 4 && !STOPWORDS_FALLBACK.has(t))
    .sort((a, b) => b.length - a.length);
  for (const tok of tokens) {
    if (!candidatos.some((c) => normalizar(c) === tok)) candidatos.push(tok);
    if (candidatos.length >= 2) break;
  }
  return candidatos.filter((c) => normalizar(c) !== norm).slice(0, 2);
}

function dedupReferencias(itens: ReferenciaSei[]): ReferenciaSei[] {
  const vistos = new Set<string>();
  return itens.filter((i) => !vistos.has(i.id) && vistos.add(i.id));
}

function formatarItens(
  brutos: Array<{ id: string; texto: string; complemento?: string }>,
  ehUnidade: boolean,
): ReferenciaSei[] {
  return dedupReferencias(
    brutos.map((i) => {
      const texto = decodificarEntidades(i.texto).trim();
      const complemento = i.complemento ? decodificarEntidades(i.complemento).trim() : undefined;
      const partes = ehUnidade ? separarUnidade(texto) : {};
      return {
        id: i.id,
        texto,
        ...(partes.sigla ? { sigla: partes.sigla } : {}),
        ...(partes.descricao ? { descricao: partes.descricao } : {}),
        ...(complemento ? { complemento } : {}),
      };
    }),
  );
}

export async function consultarAutoCompletarComExtras(
  sei: Sei,
  link: string,
  termo: string,
  extras: Array<[string, string]>,
  o: { valorCodificado?: boolean; ehUnidade?: boolean; sinal?: AbortSignal; permitirFallback?: boolean } = {},
): Promise<ReferenciaSei[]> {
  const executar = async (q: string): Promise<ReferenciaSei[]> => {
    const valor = o.valorCodificado ? encodeURIComponent(paraLatin1Seguro(q)) : q;
    const brutos = await sei.ajax(link, [["palavras_pesquisa", valor], ...extras], { sinal: o.sinal, utf8: true });
    return formatarItens(brutos, Boolean(o.ehUnidade));
  };

  let itens = await executar(termo);
  if (!itens.length && o.permitirFallback !== false) {
    for (const sub of gerarSubtermosFallback(termo)) {
      if (o.sinal?.aborted) break;
      const achados = await executar(sub);
      if (achados.length) {
        itens = dedupReferencias([...itens, ...achados]);
        break;
      }
    }
  }
  return itens;
}

export function parametrosPesquisaAutoCompletar(
  tipo: "unidades" | "contatos" | "assinantes" | "assuntos" | "usuarios_geradores",
  pagina: Pagina,
): { hdnId: string; extras: Array<[string, string]>; ehUnidade: boolean } {
  switch (tipo) {
    case "unidades":
      return { hdnId: "hdnIdUnidade", extras: [["id_orgao", orgaosSelecionados(pagina)]], ehUnidade: true };
    case "contatos":
      return { hdnId: "hdnIdContato", extras: [["retorno_multiplo", "1"]], ehUnidade: false };
    case "assinantes":
      return {
        hdnId: "hdnIdAssinante",
        extras: [["sin_usuario_interno", "S"], ["sin_usuario_externo", "S"], ["retorno_multiplo", "1"]],
        ehUnidade: false,
      };
    case "assuntos":
      return { hdnId: "hdnIdAssunto", extras: [], ehUnidade: false };
    case "usuarios_geradores":
      return { hdnId: "hdnIdUsuarioGerador1", extras: [["inativos", "1"]], ehUnidade: false };
  }
}

export async function consultarReferenciaNaPesquisa(
  sei: Sei,
  paginaPesquisa: Pagina,
  tipo: "unidades" | "contatos" | "assinantes" | "assuntos" | "usuarios_geradores",
  termo: string,
  o: { sinal?: AbortSignal; permitirFallback?: boolean } = {},
): Promise<ReferenciaSei[]> {
  const cfg = parametrosPesquisaAutoCompletar(tipo, paginaPesquisa);
  const link = linkAutoCompletar(paginaPesquisa.html, cfg.hdnId);
  if (!link) throw new ErroSei("SEI_VERSAO_NAO_SUPORTADA", `Autocompletar n\u00E3o encontrado para ${tipo} (${cfg.hdnId}).`);
  const valorCodificado = valorCodificadoNoAutoCompletar(paginaPesquisa.html, cfg.hdnId);
  return consultarAutoCompletarComExtras(sei, link, termo, cfg.extras, {
    valorCodificado,
    ehUnidade: cfg.ehUnidade,
    sinal: o.sinal,
    permitirFallback: o.permitirFallback,
  });
}

export async function buscarReferencias(
  sei: Sei,
  tipo: TipoReferenciaSei,
  termo: string,
  o: { processo?: string; limite?: number; sinal?: AbortSignal } = {},
): Promise<ResultadoReferencias> {
  const q = termo.trim();
  if (!q) throw new ErroSei("ARGUMENTO_INVALIDO", "Informe um termo de busca para localizar refer\u00EAncias.");
  const limite = Math.max(1, Math.min(o.limite ?? 15, 30));

  if (tipo === "unidades_bloco") {
    const lista = await sei.http.obter(sei.linkMenu("bloco_assinatura_listar"), { sinal: o.sinal, aceitarValidacao: true });
    const linkCad = linkDaAcao(lista.html, "bloco_assinatura_cadastrar");
    if (!linkCad) throw new ErroSei("SEI_ACAO_INDISPONIVEL", "A sua unidade n\u00E3o tem permiss\u00E3o para cadastrar blocos de assinatura.");
    const cad = await sei.http.obter(linkCad, { sinal: o.sinal, aceitarValidacao: true });
    const ajax = /controlador_ajax\.php\?acao_ajax=unidade_auto_completar_outras[^'"]*/.exec(cad.html)?.[0];
    if (!ajax) throw new ErroSei("SEI_VERSAO_NAO_SUPORTADA", "A tela de bloco n\u00E3o trouxe o autocompletar de unidades.");
    const itens = await consultarAutoCompletarComExtras(sei, decodificarEntidades(ajax), q, [], {
      ehUnidade: true,
      sinal: o.sinal,
    });
    return { itens: itens.slice(0, limite), origem: "bloco_assinatura_cadastrar" };
  }

  if (tipo === "unidades_envio") {
    let ref = o.processo?.trim() ?? "";
    if (!ref) {
      const caixa = await listarCaixa(sei, { limite: 20, sinal: o.sinal });
      // Nunca abre processo não lido (`novo === true`) para não alterar seu estado na caixa.
      ref = caixa.processos.find((p) => !p.sigiloso && !p.novo && p.protocolo)?.protocolo ?? "";
    }
    if (ref) {
      const arv = await sei.arvore(ref, { sinal: o.sinal });
      const linkEnvio = acaoNaArvore(arv, "procedimento_enviar");
      if (linkEnvio) {
        const form = await Formulario.abrir(sei.http, linkEnvio, "#frmAtividadeEnvio", { sinal: o.sinal, aceitarValidacao: true });
        const ajax = /controlador_ajax\.php\?acao_ajax=unidade_auto_completar_envio_processo[^'"]*/.exec(form.pagina.html)?.[0];
        if (ajax) {
          const itens = await consultarAutoCompletarComExtras(sei, decodificarEntidades(ajax), q, [], {
            ehUnidade: true,
            sinal: o.sinal,
          });
          return { itens: itens.slice(0, limite), origem: "procedimento_enviar" };
        }
      }
    }
    const formPesq = await Formulario.abrir(sei.http, sei.linkMenu("protocolo_pesquisar"), "#frmPesquisaProtocolo", { sinal: o.sinal });
    const itens = await consultarReferenciaNaPesquisa(sei, formPesq.pagina, "unidades", q, { sinal: o.sinal });
    return { itens: itens.slice(0, limite), origem: "pesquisa_geral" };
  }

  const formPesq = await Formulario.abrir(sei.http, sei.linkMenu("protocolo_pesquisar"), "#frmPesquisaProtocolo", { sinal: o.sinal });
  const itens = await consultarReferenciaNaPesquisa(sei, formPesq.pagina, tipo, q, { sinal: o.sinal });
  return { itens: itens.slice(0, limite), origem: "protocolo_pesquisar" };
}
