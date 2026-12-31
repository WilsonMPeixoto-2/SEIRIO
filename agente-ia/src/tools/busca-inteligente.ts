/**
 * Busca híbrida inteligente por metadados de processos e documentos.
 *
 * Combina até 5 fontes sem varredura em background:
 * 1. Caixa da unidade ao vivo (cache estritamente intra-turno, respeitando PR #86);
 * 2. Favoritos locais (omitindo sigilosos e `sigiloAConfirmar`);
 * 3. Histórico local de visitas (respeitando `lerOpcaoLegada("historicoproc")`, sem sigilosos);
 * 4. Índice local passivo (`RepositorioIndiceMetadados`, somente fontes confirmadas não sigilosas);
 * 5. Pesquisa ao vivo no órgão (`#frmPesquisaProtocolo`, com resolução de entidades e fallback controlado).
 *
 * Privacidade e segurança:
 * - Resultados brutos da pesquisa do SEI NUNCA são gravados no índice local;
 * - `com_trecho: true` exige `ctx.consentirRestrito(...)`;
 * - Todos os nomes de pessoas vão para `ctx.pessoasVistas(...)` e todos os textos
 *   livres passam por `varrerCamposLivres(...)`.
 */

import { areaChrome, type Area } from "@comum/armazenamento/area";
import { lerOpcaoLegada } from "@comum/opcoes/legadas";
import { escoposDoContexto } from "@favoritos/modelo/escopo";
import type { ContextoAba } from "@favoritos/modelo/tipos";
import { RepositorioFavoritos } from "@favoritos/repositorio";
import { chaveEscopo } from "@historico/modelo/constantes";
import { RepositorioHistorico } from "@historico/repositorio";
import { s } from "../motor/esquema";
import { definirTool, type ContextoTool } from "../motor/tools";
import {
  expandirPadroesMunicipais,
  normalizarBusca,
  type ExpansaoMunicipal,
  type RegraApelidoBusca,
} from "../painel/apelidos-busca";
import type { EntradaBrutaIndice, EntradaIndiceProcesso } from "../painel/indice-metadados";
import { varrerCamposLivres } from "../seguranca/injecao";

const STOPWORDS = new Set([
  "a", "as", "o", "os", "de", "da", "do", "das", "dos", "e", "em", "no", "na", "nos", "nas",
  "para", "por", "com", "sem", "um", "uma", "processo", "processos", "documento", "documentos", "ano",
]);

/** Palavras administrativas comuns que costumam restringir demais a busca textual AND do SEI. */
const TERMOS_GENERICOS_PESQUISA = new Set([
  "cre", "contrato", "contratos", "termo", "convenio", "convenios", "oficio", "memorando", "despacho",
  "escola", "escolas", "creche", "creches", "unidade", "unidades", "setor", "orgao", "prefeitura",
  "secretaria", "sme", "onibus", "transporte", "fretamento", "servico", "servicos", "prestacao",
  "contas", "relatorio", "planilha", "anexo", "pedido", "solicitacao", "nota", "tecnica",
]);

let fonteAreaBusca: () => Area = () => areaChrome(chrome.storage.local, "local");
let opcaoHistoricoBusca: () => Promise<boolean> = () => lerOpcaoLegada("historicoproc").catch(() => true);

/** Para testes unitários: substitui a área de armazenamento de Favoritos/Histórico. */
export function definirAreaBuscaLocal(f: () => Area): void {
  fonteAreaBusca = f;
}

/** Para testes unitários: substitui a flag legada `historicoproc`. */
export function definirOpcaoHistoricoBusca(f: () => Promise<boolean>): void {
  opcaoHistoricoBusca = f;
}

/** Distância Damerau-Levenshtein (alinhamento ótimo de strings, incluindo transposições adjacentes). */
export function distanciaDamerau(a: string, b: string): number {
  if (a === b) return 0;
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const d: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = 0; i <= m; i++) d[i][0] = i;
  for (let j = 0; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const custo = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + custo);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        v = Math.min(v, d[i - 2][j - 2] + 1);
      }
      d[i][j] = v;
    }
  }
  return d[m][n];
}

export interface ConsultaAnalisada {
  bruta: string;
  normalizada: string;
  tokens: string[];
  frases: string[];
  anos: number[];
  padroesMunicipais: ExpansaoMunicipal[];
  apelidosAtivos: RegraApelidoBusca[];
  tokensCobertosPorGrupo: Set<string>;
}

function extrairPalavras(textoNorm: string): string[] {
  return textoNorm.split(/[^a-z0-9./-]+/).filter(Boolean);
}

export function analisarConsulta(
  consulta: string,
  op: { ano?: number; apelidos?: RegraApelidoBusca[] } = {},
): ConsultaAnalisada {
  const bruta = String(consulta ?? "").trim();
  const frases: string[] = [];
  const semAspas = bruta.replace(/"([^"]+)"/g, (_, f: string) => {
    const n = normalizarBusca(f);
    if (n) frases.push(n);
    return " ";
  });
  const norm = normalizarBusca(semAspas);
  const anosSet = new Set<number>();
  if (typeof op.ano === "number" && Number.isFinite(op.ano)) anosSet.add(Math.floor(op.ano));

  const tokens: string[] = [];
  const vistos = new Set<string>();
  for (const bruto of extrairPalavras(norm)) {
    if (/^(20[1-3]\d)$/.test(bruto)) {
      anosSet.add(Number(bruto));
      continue;
    }
    if (STOPWORDS.has(bruto) || bruto.length < 2) continue;
    if (!vistos.has(bruto)) {
      vistos.add(bruto);
      tokens.push(bruto);
    }
  }

  const padroesMunicipais = expandirPadroesMunicipais(bruta);
  const tokensCobertosPorGrupo = new Set<string>();

  for (const p of padroesMunicipais) {
    for (const w of extrairPalavras(normalizarBusca(p.origem))) tokensCobertosPorGrupo.add(w);
    if (p.origem.includes("CRE")) {
      tokensCobertosPorGrupo.add("cre");
      const n = /\d+/.exec(p.origem)?.[0];
      if (n) {
        tokensCobertosPorGrupo.add(`${n}a`);
        tokensCobertosPorGrupo.add(n);
      }
    }
    if (p.origem.startsWith("R.A")) {
      tokensCobertosPorGrupo.add("ra");
      tokensCobertosPorGrupo.add("r.a");
      const n = /\d+/.exec(p.origem)?.[0];
      if (n) {
        tokensCobertosPorGrupo.add(n);
        tokensCobertosPorGrupo.add(`${n}a`);
      }
    }
  }

  const apelidosAtivos: RegraApelidoBusca[] = [];
  const consultaNormCompleta = normalizarBusca(bruta);
  for (const regra of op.apelidos ?? []) {
    const apNorm = normalizarBusca(regra.apelido);
    if (!apNorm) continue;
    const apSemPonto = apNorm.replace(/\./g, "");
    const consSemPonto = consultaNormCompleta.replace(/\./g, "");
    if (consultaNormCompleta.includes(apNorm) || (apSemPonto.length >= 3 && consSemPonto.includes(apSemPonto))) {
      apelidosAtivos.push(regra);
      for (const w of extrairPalavras(apNorm)) tokensCobertosPorGrupo.add(w);
      for (const w of extrairPalavras(apSemPonto)) tokensCobertosPorGrupo.add(w);
    }
  }

  return {
    bruta,
    normalizada: consultaNormCompleta,
    tokens,
    frases,
    anos: [...anosSet],
    padroesMunicipais,
    apelidosAtivos,
    tokensCobertosPorGrupo,
  };
}

function limiteFuzzy(comprimento: number): number {
  if (comprimento < 5) return 0; // Review Focus #4: siglas curtas nunca casam por distância de edição.
  if (comprimento <= 7) return 1;
  return 2;
}

function casaTokenEmTexto(
  token: string,
  textoNorm: string,
  palavras: string[],
): { tipo: "exato" | "prefixo" | "aproximado"; palavraAlvo: string; distancia: number } | null {
  if (!textoNorm) return null;
  if (palavras.includes(token) || textoNorm.includes(token)) {
    return { tipo: "exato", palavraAlvo: token, distancia: 0 };
  }
  if (token.length >= 3) {
    const pref = palavras.find((w) => w.startsWith(token));
    if (pref) return { tipo: "prefixo", palavraAlvo: pref, distancia: 0 };
  }
  const lim = limiteFuzzy(token.length);
  if (lim === 0) return null;
  let melhor: { palavraAlvo: string; distancia: number } | null = null;
  for (const w of palavras) {
    if (w.length < 4 || Math.abs(w.length - token.length) > lim) continue;
    const dist = distanciaDamerau(token, w);
    if (dist > 0 && dist <= lim && (!melhor || dist < melhor.distancia)) {
      melhor = { palavraAlvo: w, distancia: dist };
    }
  }
  return melhor ? { tipo: "aproximado", palavraAlvo: melhor.palavraAlvo, distancia: melhor.distancia } : null;
}

export interface RegistroBusca {
  protocolo: string;
  tipo?: string;
  especificacao?: string;
  interessados: string[];
  assuntos: string[];
  marcadores: string[];
  anotacao?: string;
  observacao?: string;
  atribuido?: string;
  unidades: string[];
  grupo?: "recebidos" | "gerados";
  data?: string;
  trecho?: string;
  usuarioNome?: string;
  documentos: Array<{ numero: string; titulo: string }>;
  naCaixa: boolean;
  fontes: Set<string>;
  pesquisaRelaxada?: boolean;
}

function extrairMarcadoresEAnotacao(sinais: unknown): { marcadores: string[]; anotacao?: string } {
  const marcadores: string[] = [];
  let anotacao: string | undefined;
  if (!Array.isArray(sinais)) return { marcadores };
  for (const sItem of sinais) {
    const txt = String(sItem ?? "").trim();
    if (!txt) continue;
    if (/^Marcador\s*\//i.test(txt)) {
      const m = txt.replace(/^Marcador\s*\/\s*/i, "").trim();
      if (m) marcadores.push(m);
    } else if (/^Anota[çc][ãa]o/i.test(txt)) {
      anotacao = txt.replace(/^Anota[çc][ãa]o\s*[:/\-]?\s*/i, "").trim() || txt;
    }
  }
  return { marcadores, ...(anotacao ? { anotacao } : {}) };
}

export function alimentarIndiceDaCaixa(
  processos: Array<Record<string, unknown>>,
): EntradaBrutaIndice[] {
  return processos.map((p) => {
    const { marcadores, anotacao } = extrairMarcadoresEAnotacao(p.sinais);
    return {
      protocolo: String(p.protocolo ?? ""),
      ...(p.sigiloso === true ? { sigiloso: true } : {}),
      ...(p.tipo ? { tipo: String(p.tipo) } : {}),
      ...(p.especificacao ? { especificacao: String(p.especificacao) } : {}),
      ...(p.atribuido ? { atribuido: String(p.atribuido) } : {}),
      ...(p.grupo === "recebidos" || p.grupo === "gerados" ? { grupo: p.grupo } : {}),
      ...(marcadores.length ? { marcadores } : {}),
      ...(anotacao ? { anotacao } : {}),
    };
  });
}

function textoCombinadoDoRegistro(reg: RegistroBusca): {
  forte: string;
  medio: string;
  fraco: string;
  completo: string;
  palavrasForte: string[];
  palavrasMedio: string[];
  palavrasFraco: string[];
} {
  const forte = normalizarBusca([reg.protocolo, reg.especificacao, reg.tipo, ...reg.interessados, ...reg.marcadores].filter(Boolean).join(" "));
  const medio = normalizarBusca([reg.anotacao, reg.observacao, reg.atribuido, ...reg.assuntos, ...reg.unidades, ...reg.documentos.map((d) => `${d.numero} ${d.titulo}`)].filter(Boolean).join(" "));
  const fraco = normalizarBusca(reg.trecho ?? "");
  const completo = [forte, medio, fraco].filter(Boolean).join(" ");
  return {
    forte,
    medio,
    fraco,
    completo,
    palavrasForte: extrairPalavras(forte),
    palavrasMedio: extrairPalavras(medio),
    palavrasFraco: extrairPalavras(fraco),
  };
}

function bateAno(reg: RegistroBusca, ano: number): boolean {
  const s = String(ano);
  if (reg.protocolo.includes(`/${s}-`)) return true;
  if (reg.data && reg.data.includes(s)) return true;
  if (reg.especificacao && reg.especificacao.includes(s)) return true;
  if (reg.observacao && reg.observacao.includes(s)) return true;
  if (reg.anotacao && reg.anotacao.includes(s)) return true;
  if (reg.trecho && reg.trecho.includes(s)) return true;
  return false;
}

export interface ResultadoPontuacao {
  pontuacao: number;
  motivos: string[];
  aproximada: boolean;
  naoConfirmados: string[];
}

export function pontuarRegistro(
  reg: RegistroBusca,
  consulta: ConsultaAnalisada,
  filtros: {
    marcador?: string;
    anotacao?: string;
    atribuido_a?: string;
    unidade?: string;
    interessado?: string;
    assunto?: string;
    tipo_processo?: string;
    observacao?: string;
    apenas_na_caixa?: boolean;
    pesquisaEnviada?: {
      unidade?: boolean;
      interessado?: boolean;
      assunto?: boolean;
      ano?: boolean;
    };
  } = {},
): ResultadoPontuacao | null {
  if (filtros.apenas_na_caixa && !reg.naCaixa) return null;

  const textos = textoCombinadoDoRegistro(reg);
  const motivos: string[] = [];
  let aproximada = false;
  const naoConfirmados: string[] = [];
  const confirmarDepois = (criterio: string) => {
    aproximada = true;
    naoConfirmados.push(criterio);
  };
  if (reg.pesquisaRelaxada) confirmarDepois("Pesquisa flexibilizada: confira os critérios originais");
  let pontuacao = 0;

  if (filtros.marcador) {
    const f = normalizarBusca(filtros.marcador);
    if (!reg.marcadores.some((m) => normalizarBusca(m).includes(f))) return null;
    pontuacao += 20;
    motivos.push(`marcador "${filtros.marcador}"`);
  }
  if (filtros.anotacao) {
    const f = normalizarBusca(filtros.anotacao);
    if (!normalizarBusca(reg.anotacao ?? "").includes(f)) return null;
    pontuacao += 15;
    motivos.push(`anota\u00E7\u00E3o "${filtros.anotacao}"`);
  }
  if (filtros.atribuido_a) {
    if (filtros.atribuido_a === "-") {
      if (reg.atribuido) return null;
    } else if (!normalizarBusca(reg.atribuido ?? "").includes(normalizarBusca(filtros.atribuido_a))) {
      return null;
    }
    pontuacao += 12;
  }
  if (filtros.tipo_processo) {
    const f = normalizarBusca(filtros.tipo_processo);
    if (!normalizarBusca(reg.tipo ?? "").includes(f)) return null;
    pontuacao += 15;
    motivos.push(`tipo "${filtros.tipo_processo}"`);
  }
  if (filtros.observacao) {
    const f = normalizarBusca(filtros.observacao);
    if (!normalizarBusca(reg.observacao ?? "").includes(f) && !textos.completo.includes(f)) return null;
    pontuacao += 12;
  }
  if (filtros.unidade) {
    const f = normalizarBusca(filtros.unidade);
    const padroesUn = expandirPadroesMunicipais(filtros.unidade);
    const termosUn = [f, ...padroesUn.flatMap((p) => p.termos.map((t) => normalizarBusca(t)))];
    const okUn =
      termosUn.some((t) => t && textos.completo.includes(t)) ||
      padroesUn.some((p) => Boolean(p.padraoCodigo?.test(textos.completo)));
    const bypassUn = reg.fontes.has("pesquisa_sei") && filtros.pesquisaEnviada?.unidade === true;
    if (!okUn && !bypassUn) return null;
    if (!okUn && bypassUn) confirmarDepois("unidade: " + filtros.unidade);
    if (okUn) {
      pontuacao += 18;
      motivos.push(`unidade "${filtros.unidade}"`);
    }
  }
  if (filtros.interessado) {
    const f = normalizarBusca(filtros.interessado);
    const casouInt =
      reg.interessados.some((x) => normalizarBusca(x).includes(f)) ||
      textos.completo.includes(f) ||
      (f.length >= 5 && Boolean(casaTokenEmTexto(f, textos.forte, textos.palavrasForte)));
    const bypassInt = reg.fontes.has("pesquisa_sei") && filtros.pesquisaEnviada?.interessado === true;
    if (!casouInt && !bypassInt) return null;
    if (!casouInt && bypassInt) confirmarDepois("interessado: " + filtros.interessado);
    if (casouInt) {
      pontuacao += 22;
      motivos.push(`interessado "${filtros.interessado}"`);
    }
  }
  if (filtros.assunto) {
    const f = normalizarBusca(filtros.assunto);
    const bypassAss = reg.fontes.has("pesquisa_sei") && filtros.pesquisaEnviada?.assunto === true;
    const confirmouAssunto = reg.assuntos.some((x) => normalizarBusca(x).includes(f)) || textos.completo.includes(f);
    if (!confirmouAssunto && !bypassAss) return null;
    if (!confirmouAssunto) confirmarDepois("assunto: " + filtros.assunto);
    pontuacao += 14;
  }

  for (const ano of consulta.anos) {
    const bypassAno = reg.fontes.has("pesquisa_sei") && filtros.pesquisaEnviada?.ano === true;
    if (bateAno(reg, ano)) {
      pontuacao += 16;
      motivos.push(`ano ${ano}`);
    } else if (!bypassAno) {
      return null;
    } else {
      confirmarDepois("ano " + ano);
    }
  }

  for (const frase of consulta.frases) {
    if (!textos.completo.includes(frase)) return null;
    pontuacao += 28;
    motivos.push(`frase "${frase}"`);
  }

  // Avalia grupos de padrões municipais (R.A primeiro para propagar satisfação à CRE pai) e apelidos personalizados
  const apelidosPorChave = new Map<string, RegraApelidoBusca>();
  for (const ap of consulta.apelidosAtivos) {
    apelidosPorChave.set(normalizarBusca(ap.apelido).replace(/\./g, ""), ap);
  }

  const apelidosJaAvaliados = new Set<RegraApelidoBusca>();
  const cresSatisfeitasPorRa = new Set<string>();
  const padroesOrdenados = [...consulta.padroesMunicipais].sort((x, y) => (y.creAssociada ? 1 : 0) - (x.creAssociada ? 1 : 0));
  for (const p of padroesOrdenados) {
    const chave = normalizarBusca(p.origem).replace(/\./g, "");
    const regraUsuario = apelidosPorChave.get(chave);
    if (regraUsuario) apelidosJaAvaliados.add(regraUsuario);

    const termosTodos = [...p.termos, ...(regraUsuario?.termos ?? [])];
    const matchCodigo = p.padraoCodigo ? p.padraoCodigo.exec(textos.completo)?.[0] : undefined;
    const matchLiteral = p.termos.find((t) => textos.completo.includes(normalizarBusca(t)));
    const matchUsuario = regraUsuario?.termos.find((t) => textos.completo.includes(normalizarBusca(t)));

    if (matchCodigo) {
      pontuacao += 20;
      motivos.push(`padr\u00E3o ${p.origem} \u2192 ${matchCodigo}`);
      if (!matchLiteral || matchLiteral.includes(".")) aproximada = true;
      if (p.creAssociada) cresSatisfeitasPorRa.add(p.creAssociada);
    } else if (matchUsuario) {
      pontuacao += 20;
      motivos.push(`apelido "${regraUsuario!.apelido}" \u2192 "${matchUsuario}"`);
      aproximada = true;
      if (p.creAssociada) cresSatisfeitasPorRa.add(p.creAssociada);
    } else if (matchLiteral) {
      pontuacao += 18;
      motivos.push(`${p.origem} (${matchLiteral})`);
      if (p.creAssociada) cresSatisfeitasPorRa.add(p.creAssociada);
    } else if (cresSatisfeitasPorRa.has(p.origem)) {
      pontuacao += 8;
    } else if (termosTodos.length) {
      // Se o resultado veio da pesquisa ao vivo do SEI, o padrão pode estar no conteúdo do documento
      // (não exposto nos metadados curtos sem trecho): mantenha com menor prioridade em vez de descartar.
      if (reg.fontes.has("pesquisa_sei")) {
        pontuacao += filtros.pesquisaEnviada?.unidade === true ? 6 : 2;
        confirmarDepois(p.origem);
      } else {
        return null;
      }
    }
  }

  for (const ap of consulta.apelidosAtivos) {
    if (apelidosJaAvaliados.has(ap)) continue;
    const encontrado = ap.termos.find((t) => textos.completo.includes(normalizarBusca(t)));
    if (encontrado) {
      pontuacao += 20;
      motivos.push(`apelido "${ap.apelido}" \u2192 "${encontrado}"`);
      aproximada = true;
    } else if (!textos.completo.includes(normalizarBusca(ap.apelido))) {
      if (!reg.fontes.has("pesquisa_sei")) return null;
      confirmarDepois(ap.apelido);
    }
  }

  // Avalia os tokens livres que não pertencem a um grupo de padrão/apelido já avaliado
  const tokensLivres = consulta.tokens.filter((t) => !consulta.tokensCobertosPorGrupo.has(t));
  let casados = 0;
  for (const tok of tokensLivres) {
    const mForte = casaTokenEmTexto(tok, textos.forte, textos.palavrasForte);
    const mMedio = mForte ? null : casaTokenEmTexto(tok, textos.medio, textos.palavrasMedio);
    const mFraco = mForte || mMedio ? null : casaTokenEmTexto(tok, textos.fraco, textos.palavrasFraco);
    const m = mForte ?? mMedio ?? mFraco;
    if (!m) {
      confirmarDepois(tok);
      continue;
    }
    casados++;
    const pesoCampo = mForte ? 18 : mMedio ? 11 : 6;
    const pesoTipo = m.tipo === "exato" ? 1 : m.tipo === "prefixo" ? 0.85 : 0.65;
    pontuacao += Math.round(pesoCampo * pesoTipo);
    if (m.tipo === "aproximado") {
      aproximada = true;
      motivos.push(`${tok} \u2248 ${m.palavraAlvo}`);
    } else {
      motivos.push(tok);
    }
  }

  if (tokensLivres.length > 0) {
    if (casados === 0 && !reg.fontes.has("pesquisa_sei")) return null;
    // Exige cobertura total em consultas locais com até 3 tokens livres (evita ruído),
    // ou maioria (>= ceil(60%)) em consultas mais longas ("pdde qualidade da escola plinio").
    const minimoLocal = tokensLivres.length <= 2 ? tokensLivres.length : Math.ceil(tokensLivres.length * 0.6);
    if (!reg.fontes.has("pesquisa_sei") && casados < minimoLocal) return null;
    if (casados === tokensLivres.length) pontuacao += 25;
  }

  if (pontuacao === 0 && !reg.fontes.has("pesquisa_sei")) return null;
  if (reg.naCaixa) pontuacao += 4;
  return { pontuacao, motivos: [...new Set(motivos)], aproximada, naoConfirmados: [...new Set(naoConfirmados)] };
}

/**
 * Filtro multi-termo compartilhado com `processos_listar` (mantém compatibilidade
 * com filtros simples e adiciona tolerância leve, padrões SME e apelidos).
 */
export function filtrarProcessosDaCaixaMultiTermo(
  processos: Array<Record<string, unknown>>,
  op: { filtro?: string; marcador?: string; anotacao?: string },
  indicePorProtocolo?: Map<string, EntradaIndiceProcesso>,
  apelidos?: RegraApelidoBusca[],
): Array<Record<string, unknown>> {
  const filtroBruto = (op.filtro ?? "").trim();
  const consulta = analisarConsulta(filtroBruto, { apelidos });
  const filtroSomenteStopwords =
    Boolean(filtroBruto) &&
    !consulta.tokens.length &&
    !consulta.frases.length &&
    !consulta.anos.length &&
    !consulta.padroesMunicipais.length &&
    !consulta.apelidosAtivos.length;
  const filtroNorm = normalizarBusca(filtroBruto);

  return processos.filter((p) => {
    if (p.sigiloso === true) {
      if (op.marcador || op.anotacao) return false;
      if (!filtroBruto) return true;
      return normalizarBusca(String(p.protocolo ?? "")).includes(filtroNorm);
    }
    const prot = String(p.protocolo ?? "");
    const idx = indicePorProtocolo?.get(prot);
    const { marcadores, anotacao } = extrairMarcadoresEAnotacao(p.sinais);
    const reg: RegistroBusca = {
      protocolo: prot,
      tipo: p.tipo ? String(p.tipo) : idx?.tipo,
      especificacao: p.especificacao ? String(p.especificacao) : idx?.especificacao,
      interessados: idx?.interessados ?? [],
      assuntos: idx?.assuntos ?? [],
      marcadores: marcadores.length ? marcadores : (idx?.marcadores ?? []),
      anotacao: anotacao ?? idx?.anotacao,
      observacao: idx?.observacao,
      atribuido: p.atribuido ? String(p.atribuido) : idx?.atribuido,
      unidades: idx?.unidades ?? [],
      data: idx?.data,
      documentos: idx?.documentosResumo?.map((d) => ({ numero: d.numero, titulo: d.titulo })) ?? [],
      naCaixa: true,
      fontes: new Set(["caixa"]),
    };
    if (filtroSomenteStopwords) {
      if (op.marcador && !reg.marcadores.some((m) => normalizarBusca(m).includes(normalizarBusca(op.marcador!)))) return false;
      if (op.anotacao && !normalizarBusca(reg.anotacao ?? "").includes(normalizarBusca(op.anotacao!))) return false;
      return textoCombinadoDoRegistro(reg).completo.includes(filtroNorm);
    }
    return pontuarRegistro(reg, consulta, { marcador: op.marcador, anotacao: op.anotacao }) !== null;
  });
}

function ehErroFatalBusca(e: unknown, sinal: AbortSignal): boolean {
  if (sinal.aborted) return true;
  if (e instanceof Error && e.name === "AbortError") return true;
  const codigo = (e as { codigo?: string } | null)?.codigo;
  return codigo === "SEI_CONTEXTO_MUDOU" || codigo === "SEI_SESSAO_EXPIRADA" || codigo === "CANCELADO";
}

function criarOuMesclar(
  mapa: Map<string, RegistroBusca>,
  protocolo: string,
  fonte: string,
  dados: Partial<Omit<RegistroBusca, "protocolo" | "fontes">>,
): void {
  const prot = protocolo.trim();
  if (!prot) return;
  const atual: RegistroBusca = mapa.get(prot) ?? {
    protocolo: prot,
    interessados: [],
    assuntos: [],
    marcadores: [],
    unidades: [],
    documentos: [],
    naCaixa: false,
    fontes: new Set<string>(),
  };
  atual.fontes.add(fonte);
  if (dados.pesquisaRelaxada) atual.pesquisaRelaxada = true;
  if (dados.naCaixa) atual.naCaixa = true;
  if (dados.tipo && !atual.tipo) atual.tipo = dados.tipo;
  if (dados.especificacao && !atual.especificacao) atual.especificacao = dados.especificacao;
  if (dados.anotacao && !atual.anotacao) atual.anotacao = dados.anotacao;
  if (dados.observacao && !atual.observacao) atual.observacao = dados.observacao;
  if (dados.atribuido && !atual.atribuido) atual.atribuido = dados.atribuido;
  if (dados.grupo && !atual.grupo) atual.grupo = dados.grupo;
  if (dados.data && !atual.data) atual.data = dados.data;
  if (dados.trecho && !atual.trecho) atual.trecho = dados.trecho;
  if (dados.usuarioNome && !atual.usuarioNome) atual.usuarioNome = dados.usuarioNome;
  for (const x of dados.interessados ?? []) if (x && !atual.interessados.includes(x)) atual.interessados.push(x);
  for (const x of dados.assuntos ?? []) if (x && !atual.assuntos.includes(x)) atual.assuntos.push(x);
  for (const x of dados.marcadores ?? []) if (x && !atual.marcadores.includes(x)) atual.marcadores.push(x);
  for (const x of dados.unidades ?? []) if (x && !atual.unidades.includes(x)) atual.unidades.push(x);
  for (const d of dados.documentos ?? []) {
    if (d.numero && !atual.documentos.some((e) => e.numero === d.numero)) atual.documentos.push(d);
  }
  mapa.set(prot, atual);
}

export const TOOL_BUSCA_INTELIGENTE = definirTool({
  nome: "processos_buscar_inteligente",
  descricao:
    "Busca multi-metadados (caixa, favoritos, hist\u00F3rico, \u00EDndice local e pesquisa no SEI). Aceita linguagem natural, grafia aproximada, ano, setor, escola, marcador e padr\u00F5es SME (4\u00AA CRE, R.A 31). Sem sigilosos.",
  parametros: s.objeto({
    "consulta?": s.texto({ descricao: "Texto livre natural." }),
    "em?": s.texto({ enum: ["processos", "documentos"] }),
    "escopo?": s.texto({ enum: ["caixa", "local", "orgao", "hibrido"] }),
    "interessado?": s.texto(),
    "unidade?": s.texto(),
    "assunto?": s.texto(),
    "assinante?": s.texto(),
    "usuario_gerador?": s.texto(),
    "tipo_processo?": s.texto(),
    "tipo_documento?": s.texto(),
    "marcador?": s.texto(),
    "atribuido_a?": s.texto(),
    "observacao?": s.texto(),
    "ano?": s.inteiro({ min: 2000, max: 2099 }),
    "data_inicio?": s.texto(),
    "data_fim?": s.texto(),
    "tramitado_na_unidade?": s.booleano(),
    "apenas_na_caixa?": s.booleano(),
    "com_trecho?": s.booleano(),
    "limite?": s.inteiro({ min: 1, max: 100 }),
  }),
  efeito: "leitura",
  rotulo: (a) => `Pesquisar processos${a.consulta ? `: ${a.consulta}` : ""}`,
  executar: async (a, ctx: ContextoTool) => {
    const escopoModo = String(a.escopo ?? (a.apenas_na_caixa === true ? "local" : "hibrido"));
    const limite = Math.max(1, Math.min(Number(a.limite ?? 15), 100));
    const mapa = new Map<string, RegistroBusca>();
    const sigilososConhecidos = new Set<string>();

    const escopoHash = ctx.escopoAtual ? await ctx.escopoAtual(ctx.sinal).catch(() => null) : null;
    const regrasApelidos = escopoHash && ctx.apelidos ? await ctx.apelidos.lerRegras(escopoHash).catch(() => []) : [];
    const consulta = analisarConsulta(String(a.consulta ?? ""), {
      ano: typeof a.ano === "number" ? a.ano : undefined,
      apelidos: regrasApelidos,
    });

    const cobertura: Record<string, unknown> = {
      caixa: { consultada: false, completa: true, filtro_ativo: null as string | null, lidos: 0, total: 0 },
      favoritos: { lidos: 0 },
      historico: { lidos: 0, desligado: false },
      indice_local: { lidos: 0 },
      pesquisa_sei: [] as Array<{ criterios: Record<string, unknown>; total: number; recuperados: number }>,
    };

    let caixaCompleta = true;
    let filtroAtivoCaixa: string | null = null;

    // 1. Camada local (Caixa intra-turno PR #86 + Favoritos + Histórico + Índice local)
    if (escopoModo !== "orgao") {
      let cache = ctx.estado?.cacheCaixa ?? null;
      if (!cache) {
        const dados = await ctx.sei<{ total: number; completa?: boolean; filtro?: string | null; processos: Array<Record<string, unknown>> }>("caixa.listar", {});
        cache = { quando: Date.now(), dados };
        if (ctx.estado) ctx.estado.cacheCaixa = cache;
        if (escopoHash && ctx.indice) {
          await ctx.indice.registrar(escopoHash, alimentarIndiceDaCaixa(dados.processos), "caixa");
        }
      }
      caixaCompleta = cache.dados.completa !== false && cache.dados.total === cache.dados.processos.length;
      filtroAtivoCaixa = cache.dados.filtro ?? null;
      cobertura.caixa = {
        consultada: true,
        completa: caixaCompleta,
        filtro_ativo: filtroAtivoCaixa,
        lidos: cache.dados.processos.length,
        total: cache.dados.total,
      };
      for (const p of cache.dados.processos) {
        const prot = String(p.protocolo ?? "");
        if (!prot) continue;
        if (p.sigiloso === true) {
          sigilososConhecidos.add(prot);
          continue;
        }
        const { marcadores, anotacao } = extrairMarcadoresEAnotacao(p.sinais);
        criarOuMesclar(mapa, prot, "caixa", {
          naCaixa: true,
          tipo: p.tipo ? String(p.tipo) : undefined,
          especificacao: p.especificacao ? String(p.especificacao) : undefined,
          atribuido: p.atribuido ? String(p.atribuido) : undefined,
          grupo: p.grupo === "recebidos" || p.grupo === "gerados" ? p.grupo : undefined,
          marcadores,
          anotacao,
        });
      }

      if (escopoModo !== "caixa") {
        // Índice local passivo (somente fontes confirmadas não sigilosas)
        if (escopoHash && ctx.indice) {
          const itensIdx = await ctx.indice.listar(escopoHash).catch(() => []);
          cobertura.indice_local = { lidos: itensIdx.length };
          for (const e of itensIdx) {
            if (sigilososConhecidos.has(e.protocolo)) continue;
            criarOuMesclar(mapa, e.protocolo, "indice_local", {
              tipo: e.tipo,
              especificacao: e.especificacao,
              interessados: e.interessados ?? [],
              assuntos: e.assuntos ?? [],
              marcadores: e.marcadores ?? [],
              anotacao: e.anotacao,
              observacao: e.observacao,
              atribuido: e.atribuido,
              unidades: e.unidades ?? [],
              data: e.data,
              documentos: e.documentosResumo?.map((d) => ({ numero: d.numero, titulo: d.titulo })) ?? [],
            });
          }
        }

        // Favoritos & Histórico locais (melhor esforço sem derrubar se o escopo não estiver disponível)
        const escopoFav = await ctx
          .sei<{ host: string; login: string; unidade: { id: string; sigla: string } | null }>("favoritos.escopo", {})
          .catch(() => null);
        if (escopoFav?.host && escopoFav?.login) {
          const area = fonteAreaBusca();
          try {
            const contexto = {
              host: escopoFav.host,
              login: escopoFav.login,
              nome: "",
              unidade: escopoFav.unidade ? { ...escopoFav.unidade, nome: "" } : null,
              versao: "",
              temaEscuro: false,
            } satisfies ContextoAba;
            const esc = escoposDoContexto(contexto);
            const repos: RepositorioFavoritos[] = [];
            if (esc.unidade) repos.push(new RepositorioFavoritos(area, esc.unidade, () => ({ agora: Date.now(), dispositivo: "agente" })));
            repos.push(new RepositorioFavoritos(area, esc.pessoal, () => ({ agora: Date.now(), dispositivo: "agente" })));
            let lidosFav = 0;
            for (const repo of repos) {
              const { todos, etiquetas } = await repo.instantaneo();
              const porEtiqueta = new Map(etiquetas.map((x) => [x.id, x.nome]));
              for (const f of todos) {
                if (f.removidoEm !== undefined) continue;
                if (f.sigiloso || f.sigiloAConfirmar) {
                  sigilososConhecidos.add(f.protocolo);
                  if (escopoHash && ctx.indice) await ctx.indice.removerProtocolo(escopoHash, f.protocolo);
                  continue;
                }
                lidosFav++;
                criarOuMesclar(mapa, f.protocolo, "favoritos", {
                  tipo: f.tipo,
                  especificacao: f.especificacao || f.titulo,
                  anotacao: f.nota,
                  marcadores: f.etiquetas.map((id) => porEtiqueta.get(id) ?? "").filter(Boolean),
                  documentos: f.documentos?.map((d) => ({ numero: d.numero, titulo: d.titulo })) ?? [],
                });
              }
            }
            cobertura.favoritos = { lidos: lidosFav };
          } catch {
            /* favoritos indisponíveis */
          }

          const histLigado = await opcaoHistoricoBusca().catch(() => true);
          if (!histLigado) {
            cobertura.historico = { lidos: 0, desligado: true };
          } else {
            try {
              const histRepo = new RepositorioHistorico(area, chaveEscopo(escopoFav.host, escopoFav.login));
              const visitas = await histRepo.listar();
              let lidosHist = 0;
              for (const v of visitas) {
                if (v.nivel === "sigiloso") {
                  sigilososConhecidos.add(v.protocolo);
                  if (escopoHash && ctx.indice) await ctx.indice.removerProtocolo(escopoHash, v.protocolo);
                  continue;
                }
                lidosHist++;
                criarOuMesclar(mapa, v.protocolo, "historico", {
                  tipo: v.tipo,
                  especificacao: v.especificacao,
                  interessados: v.interessados ?? [],
                  assuntos: v.assuntos ?? [],
                  unidades: v.unidades.map((u) => u.sigla),
                });
              }
              cobertura.historico = { lidos: lidosHist, desligado: false };
            } catch {
              /* histórico indisponível */
            }
          }
        }
      }
    }

    // 2. Camada ao vivo no órgão (#frmPesquisaProtocolo)
    const entidadesResolvidas: Record<string, { id: string; texto: string }> = {};
    const entidadesAmbiguas: Array<{ campo: string; termo: string; opcoes: string[] }> = [];
    const comTrecho = a.com_trecho === true && (await ctx.consentirRestrito("Trechos de documentos nos resultados da pesquisa"));
    let houveFalhaPesquisa = false;
    let sucessosPesquisa = 0;
    let pesquisaIncompleta = false;
    const pesquisaEnviada: { unidade?: boolean; interessado?: boolean; assunto?: boolean; ano?: boolean } = {};

    if ((escopoModo === "hibrido" || escopoModo === "orgao") && a.apenas_na_caixa !== true) {
      let lookups = 0;
      const resolverEntidade = async (
        campo: string,
        tipoRef: "unidades" | "contatos" | "assuntos" | "assinantes" | "usuarios_geradores",
        termo?: string,
      ): Promise<{ id: string; texto: string } | null> => {
        const t = termo?.trim();
        if (!t || lookups >= 3) return null;
        lookups++;
        try {
          const r = await ctx.sei<{ itens: Array<{ id: string; texto: string; sigla?: string; complemento?: string }> }>("referencias.buscar", {
            tipo: tipoRef,
            termo: t,
            limite: 10,
          });
          const itens = r?.itens ?? [];
          if (!itens.length) return null;
          const alvo = normalizarBusca(t);
          const exatos = itens.filter(
            (i) =>
              normalizarBusca(i.texto) === alvo ||
              (i.sigla && normalizarBusca(i.sigla) === alvo) ||
              (i.complemento && normalizarBusca(i.complemento) === alvo),
          );
          if (exatos.length === 1) {
            entidadesResolvidas[campo] = { id: exatos[0].id, texto: exatos[0].texto };
            return entidadesResolvidas[campo];
          }
          if (itens.length === 1) {
            entidadesResolvidas[campo] = { id: itens[0].id, texto: itens[0].texto };
            return entidadesResolvidas[campo];
          }
          entidadesAmbiguas.push({ campo, termo: t, opcoes: itens.slice(0, 8).map((i) => i.texto) });
          return null;
        } catch (e) {
          if (ehErroFatalBusca(e, ctx.sinal)) throw e;
          houveFalhaPesquisa = true;
          return null;
        }
      };

      const unRes = await resolverEntidade("unidade", "unidades", a.unidade ? String(a.unidade) : undefined);
      const intRes = await resolverEntidade("interessado", "contatos", a.interessado ? String(a.interessado) : undefined);
      const assRes = await resolverEntidade("assunto", "assuntos", a.assunto ? String(a.assunto) : undefined);
      const assinRes = await resolverEntidade("assinante", "assinantes", a.assinante ? String(a.assinante) : undefined);
      const ugRes = await resolverEntidade("usuario_gerador", "usuarios_geradores", a.usuario_gerador ? String(a.usuario_gerador) : undefined);

      pesquisaEnviada.unidade = Boolean(unRes);
      pesquisaEnviada.interessado = Boolean(intRes);
      pesquisaEnviada.assunto = Boolean(assRes);

      const anoUnico = consulta.anos.length === 1 ? consulta.anos[0] : undefined;
      pesquisaEnviada.ano = Boolean(anoUnico);
      const dataInicio = a.data_inicio ? String(a.data_inicio) : anoUnico ? `01/01/${anoUnico}` : undefined;
      const dataFim = a.data_fim ? String(a.data_fim) : anoUnico ? `31/12/${anoUnico}` : undefined;

      const termosPesquisa = consulta.tokens.filter((t) => !consulta.tokensCobertosPorGrupo.has(t));
      const textoLimpo = [...consulta.frases.map((f) => `"${f}"`), ...termosPesquisa].join(" ").trim();

      const criteriosBase: Record<string, unknown> = {
        em: a.em === "documentos" ? "documentos" : "processos",
        ...(textoLimpo ? { texto: textoLimpo } : {}),
        ...(unRes ? { unidade_id: unRes.id } : {}),
        ...(intRes ? { contato_id: intRes.id } : {}),
        ...(assRes ? { assunto_id: assRes.id } : {}),
        ...(assinRes ? { assinante_id: assinRes.id } : {}),
        ...(ugRes ? { usuario_gerador_id: ugRes.id } : {}),
        ...(a.tipo_processo ? { tipo_processo: String(a.tipo_processo) } : {}),
        ...(a.tipo_documento ? { tipo_documento: String(a.tipo_documento) } : {}),
        ...(a.observacao ? { observacao: String(a.observacao) } : {}),
        ...(dataInicio ? { data_inicio: dataInicio } : {}),
        ...(dataFim ? { data_fim: dataFim } : {}),
        ...(a.tramitado_na_unidade === true ? { tramitado_na_unidade: true } : {}),
        limite: Math.min(50, Math.max(limite, 25)),
      };

      const temFiltroPesquisa = Boolean(
        criteriosBase.texto ||
          criteriosBase.unidade_id ||
          criteriosBase.contato_id ||
          criteriosBase.assunto_id ||
          criteriosBase.assinante_id ||
          criteriosBase.usuario_gerador_id ||
          criteriosBase.tipo_processo ||
          criteriosBase.tipo_documento ||
          criteriosBase.observacao ||
          criteriosBase.data_inicio,
      );

      const executarPesquisaSei = async (
        crit: Record<string, unknown>,
        extraRegistro?: Partial<Omit<RegistroBusca, "protocolo" | "fontes">>,
        relaxada = false,
      ) => {
        try {
          const r = await ctx.sei<{ total: number; resultados: Array<Record<string, unknown>> }>("pesquisar", crit);
          if (!r || !Array.isArray(r.resultados) || !Number.isFinite(r.total) || r.total < r.resultados.length) {
            throw new Error("O SEI não confirmou o total ou os resultados da consulta.");
          }
          const lista = r.resultados;
          if (r.total > lista.length) pesquisaIncompleta = true;
          sucessosPesquisa++;
          (cobertura.pesquisa_sei as Array<unknown>).push({
            ...(crit.texto ? { texto: crit.texto } : {}),
            total: r?.total ?? 0,
            recuperados: lista.length,
            ...(relaxada ? { relaxada: true } : {}),
          });
          for (const item of lista) {
            const prot = String(item.protocolo ?? "");
            if (!prot || sigilososConhecidos.has(prot)) continue;
            const docObj = item.documento as { numero?: string; tipo?: string } | undefined;
            criarOuMesclar(mapa, prot, "pesquisa_sei", {
              ...extraRegistro,
              pesquisaRelaxada: relaxada,
              tipo: item.tipoProcesso ? String(item.tipoProcesso) : extraRegistro?.tipo,
              unidades: item.unidade ? [String(item.unidade), ...(extraRegistro?.unidades ?? [])] : extraRegistro?.unidades,
              data: item.data ? String(item.data) : extraRegistro?.data,
              trecho: comTrecho && item.trecho ? String(item.trecho) : undefined,
              usuarioNome: item.usuarioNome ? String(item.usuarioNome) : undefined,
              documentos: docObj?.numero ? [{ numero: docObj.numero, titulo: docObj.tipo ?? "" }] : [],
            });
          }
          return lista.length;
        } catch (e) {
          if (ehErroFatalBusca(e, ctx.sinal)) throw e;
          houveFalhaPesquisa = true;
          (cobertura.pesquisa_sei as Array<unknown>).push({
            ...(crit.texto ? { texto: crit.texto } : {}),
            total: 0,
            recuperados: 0,
            erro: e instanceof Error ? e.message : String(e),
          });
          return 0;
        }
      };

      if (temFiltroPesquisa) {
        const tentadas = new Set<string>();
        if (textoLimpo) tentadas.add(textoLimpo);
        let achados = await executarPesquisaSei(criteriosBase);
        // Fallback controlado (máx. 2 consultas extras, sem repetir texto):
        // (a) múltiplos tokens -> remove termos genéricos ("cre", "contrato", "onibus"...) mantendo o núcleo ("top rio");
        // (b) se ainda 0 e >= 3 tokens -> tenta o par inicial de termos mais específicos;
        // (c) se ainda 0 -> termo específico mais longo;
        // (d) apelido ativo -> primeiro termo expandido;
        // (e) token único >= 5 chars sem contato_id -> busca contato por sufixo (>=4 chars) com Damerau <= 1 ("conlurb" -> "COMLURB").
        if (achados === 0 && !houveFalhaPesquisa) {
          if (termosPesquisa.length > 1) {
            const especificos = termosPesquisa.filter((t) => !TERMOS_GENERICOS_PESQUISA.has(t));
            const candidatos: string[] = [];
            if (especificos.length && especificos.length < termosPesquisa.length) {
              candidatos.push(especificos.join(" "));
            }
            const base = especificos.length ? especificos : termosPesquisa;
            if (base.length >= 2) candidatos.push(base.slice(0, 2).join(" "));
            const maisLongo = [...base].sort((x, y) => y.length - x.length)[0];
            if (maisLongo) candidatos.push(maisLongo);

            let extras = 0;
            for (const cand of candidatos) {
              if (achados > 0 || houveFalhaPesquisa || extras >= 2) break;
              if (!cand) continue;
              // Nunca descarte uma frase que o usuário marcou explicitamente como obrigatória.
              const texto = [...consulta.frases.map(f => `"${f}"`), cand].join(" ");
              if (tentadas.has(texto)) continue;
              tentadas.add(texto);
              extras++;
              achados = await executarPesquisaSei({ ...criteriosBase, texto }, undefined, true);
            }
          } else if (consulta.apelidosAtivos.length && consulta.apelidosAtivos[0]?.termos[0]) {
            await executarPesquisaSei({ ...criteriosBase, texto: [...consulta.frases.map(f => `"${f}"`), consulta.apelidosAtivos[0].termos[0]].join(" ") }, undefined, true);
          } else if (termosPesquisa.length === 1 && !consulta.frases.length && termosPesquisa[0].length >= 5 && !criteriosBase.contato_id && lookups < 3) {
            const tok = termosPesquisa[0];
            const sufixo = tok.slice(Math.min(tok.length - 4, Math.floor(tok.length / 2)));
            lookups++;
            try {
              const rCt = await ctx.sei<{ itens: Array<{ id: string; texto: string }> }>("referencias.buscar", {
                tipo: "contatos",
                termo: sufixo,
                limite: 10,
              });
              const candidato = (rCt?.itens ?? []).find((item) => {
                const palavras = normalizarBusca(item.texto)
                  .split(/[^a-z0-9]+/)
                  .filter((w) => w.length >= 4);
                return palavras.some((w) => distanciaDamerau(tok, w) <= 1);
              });
              if (candidato) {
                entidadesResolvidas.interessado = { id: candidato.id, texto: candidato.texto };
                pesquisaEnviada.interessado = true;
                const { texto: _descartaTexto, ...semTexto } = criteriosBase;
                await executarPesquisaSei({ ...semTexto, contato_id: candidato.id }, { interessados: [candidato.texto] }, true);
              }
            } catch (e) {
              if (ehErroFatalBusca(e, ctx.sinal)) throw e;
            }
          }
        }
      }
    }

    // 3. Ranqueamento, privacidade e higiene contra injeção de prompt
    const ranqueados: Array<{ reg: RegistroBusca; p: ResultadoPontuacao }> = [];
    for (const reg of mapa.values()) {
      if (sigilososConhecidos.has(reg.protocolo)) continue;
      const p = pontuarRegistro(reg, consulta, {
        marcador: a.marcador ? String(a.marcador) : undefined,
        atribuido_a: a.atribuido_a ? String(a.atribuido_a) : undefined,
        unidade: a.unidade ? String(a.unidade) : undefined,
        interessado: a.interessado ? String(a.interessado) : undefined,
        assunto: a.assunto ? String(a.assunto) : undefined,
        tipo_processo: a.tipo_processo ? String(a.tipo_processo) : undefined,
        observacao: a.observacao ? String(a.observacao) : undefined,
        apenas_na_caixa: a.apenas_na_caixa === true,
        pesquisaEnviada,
      });
      if (p) ranqueados.push({ reg, p });
    }

    ranqueados.sort((x, y) => y.p.pontuacao - x.p.pontuacao || (y.reg.naCaixa ? 1 : 0) - (x.reg.naCaixa ? 1 : 0));
    const escolhidos = ranqueados.slice(0, limite);

    const nomesPessoas: string[] = [];
    for (const { reg } of escolhidos) {
      nomesPessoas.push(...reg.interessados);
      if (reg.usuarioNome) nomesPessoas.push(reg.usuarioNome);
    }
    if (nomesPessoas.length) ctx.pessoasVistas(nomesPessoas);

    const resultados = escolhidos.map(({ reg, p }) => {
      const bruto = {
        protocolo: reg.protocolo,
        ...(reg.tipo ? { tipo: reg.tipo } : {}),
        ...(reg.especificacao ? { especificacao: reg.especificacao } : {}),
        ...(reg.interessados.length ? { interessados: reg.interessados } : {}),
        ...(reg.assuntos.length ? { assuntos: reg.assuntos } : {}),
        ...(reg.marcadores.length ? { marcadores: reg.marcadores } : {}),
        ...(reg.anotacao ? { anotacao: reg.anotacao } : {}),
        ...(reg.atribuido ? { atribuido: reg.atribuido } : {}),
        ...(reg.unidades.length ? { unidades: reg.unidades } : {}),
        ...(reg.data ? { data: reg.data } : {}),
        ...(comTrecho && reg.trecho ? { trecho: reg.trecho } : {}),
        na_caixa: reg.naCaixa,
        fontes: [...reg.fontes],
        motivos_correspondencia: p.motivos,
        criterios_nao_confirmados: p.naoConfirmados,
        aproximada: p.aproximada,
      };
      const varrido = varrerCamposLivres(bruto);
      if (varrido.achados.length) ctx.registrarAchados(reg.protocolo, varrido.achados);
      return varrido.valor;
    });

    // Cobertura de cada fonte e truncamento são independentes do êxito da pesquisa.
    const caixaIncompleta = escopoModo !== "orgao" && (!caixaCompleta || Boolean(filtroAtivoCaixa));
    const resultadosLimitados = escolhidos.length < ranqueados.length;
    const coberturaParcial = caixaIncompleta || pesquisaIncompleta || resultadosLimitados || houveFalhaPesquisa || (escopoModo === "hibrido" && sucessosPesquisa === 0);
    cobertura.resultados = { ranqueados: ranqueados.length, exibidos: escolhidos.length, limite };
    const estadoLeitura =
      escopoModo === "orgao" && sucessosPesquisa === 0
        ? "indisponivel"
        : coberturaParcial
          ? "parcial"
          : resultados.length
            ? "concluida"
            : "sem_resultado";

    return {
      estado_leitura: estadoLeitura,
      cobertura,
      ...(Object.keys(entidadesResolvidas).length ? { entidades_resolvidas: entidadesResolvidas } : {}),
      ...(entidadesAmbiguas.length ? { entidades_ambiguas: entidadesAmbiguas } : {}),
      contem_correspondencia_aproximada: escolhidos.some((x) => x.p.aproximada),
      total: ranqueados.length,
      resultados,
    };
  },
});
