/**
 * Índice local passivo de metadados de processos (`chrome.storage.local`).
 *
 * Regras de segurança e privacidade:
 * - Estritamente local: chave `agenteIA_indice_metadados`, jamais enviada ao
 *   `chrome.storage.sync` nem a backups em arquivo.
 * - Escopo isolado por `escopoHash` (SHA-256 de host|login|unidade).
 * - Alimentado apenas por fontes que confirmam o nível de acesso ("caixa",
 *   "consulta" ou "arvore"); resultados brutos de pesquisa nunca entram aqui.
 * - Anti-sigiloso estrito: qualquer item com `sigiloso`, `nivel === "sigiloso"`
 *   ou `sigiloAConfirmar` é rejeitado na entrada e expurgado se já existir.
 * - Nunca persiste `trecho` (snippet) nem corpo de documentos; em
 *   `documentosResumo`, guarda no máximo 40 títulos públicos (<= 120 chars).
 */

import { areaChrome, type Area } from "@comum/armazenamento/area";

export const CHAVE_INDICE_METADADOS = "agenteIA_indice_metadados";
export const LIMITE_INDICE_ESCOPO = 1500;
export const LIMITE_DOCS_RESUMO = 40;
export const LIMITE_TITULO_DOC = 120;

export type FonteIndiceConfirmada = "caixa" | "consulta" | "arvore";

export interface DocumentoResumoIndice {
  numero: string;
  titulo: string;
  unidade?: string;
  data?: string;
}

export interface EntradaIndiceProcesso {
  protocolo: string;
  tipo?: string;
  especificacao?: string;
  interessados?: string[];
  assuntos?: string[];
  marcadores?: string[];
  anotacao?: string;
  observacao?: string;
  atribuido?: string;
  unidades?: string[];
  grupo?: "recebidos" | "gerados";
  data?: string;
  documentosResumo?: DocumentoResumoIndice[];
  fontes: FonteIndiceConfirmada[];
  atualizadoEm: number;
}

export interface EntradaBrutaIndice {
  protocolo: string;
  tipo?: string;
  especificacao?: string;
  interessados?: string[];
  assuntos?: string[];
  marcadores?: string[];
  anotacao?: string;
  observacao?: string;
  atribuido?: string;
  unidades?: string[];
  grupo?: "recebidos" | "gerados";
  data?: string;
  documentosResumo?: Array<{
    numero: string;
    titulo: string;
    unidade?: string;
    data?: string;
    nivel?: string;
    sigiloso?: boolean;
  }>;
  nivel?: string;
  sigiloso?: boolean;
  sigiloAConfirmar?: boolean;
  atualizadoEm?: number;
}

type MapaPorEscopo = Record<string, Record<string, EntradaIndiceProcesso>>;

function textoLimpo(v: unknown, max = 300): string | undefined {
  if (typeof v !== "string") return undefined;
  const s = v.replace(/\s+/g, " ").trim();
  return s ? s.slice(0, max) : undefined;
}

function listaLimpa(v: unknown, maxItens = 40, maxChars = 200): string[] | undefined {
  if (!Array.isArray(v)) return undefined;
  const vistos = new Set<string>();
  const out: string[] = [];
  for (const item of v) {
    const s = textoLimpo(item, maxChars);
    if (!s || vistos.has(s)) continue;
    vistos.add(s);
    out.push(s);
    if (out.length >= maxItens) break;
  }
  return out.length ? out : undefined;
}

function limparDocsResumo(docs: EntradaBrutaIndice["documentosResumo"]): DocumentoResumoIndice[] | undefined {
  if (!Array.isArray(docs)) return undefined;
  const vistos = new Set<string>();
  const out: DocumentoResumoIndice[] = [];
  for (const d of docs) {
    if (!d || typeof d !== "object") continue;
    if (d.sigiloso === true || d.nivel === "sigiloso" || d.nivel === "restrito") continue;
    const numero = textoLimpo(d.numero, 40);
    const titulo = textoLimpo(d.titulo, LIMITE_TITULO_DOC);
    if (!numero || !titulo || vistos.has(numero)) continue;
    vistos.add(numero);
    const unidade = textoLimpo(d.unidade, 80);
    const data = textoLimpo(d.data, 30);
    out.push({ numero, titulo, ...(unidade ? { unidade } : {}), ...(data ? { data } : {}) });
    if (out.length >= LIMITE_DOCS_RESUMO) break;
  }
  return out.length ? out : undefined;
}

function ehSigilosoOuIncerto(e: EntradaBrutaIndice): boolean {
  return e.sigiloso === true || e.sigiloAConfirmar === true || String(e.nivel ?? "").toLowerCase() === "sigiloso";
}

function mesclarListas(a?: string[], b?: string[], maxItens = 40): string[] | undefined {
  if (!a?.length && !b?.length) return undefined;
  const vistos = new Set<string>();
  const out: string[] = [];
  for (const x of [...(a ?? []), ...(b ?? [])]) {
    if (!x || vistos.has(x)) continue;
    vistos.add(x);
    out.push(x);
    if (out.length >= maxItens) break;
  }
  return out.length ? out : undefined;
}

function podarLru(mapa: Record<string, EntradaIndiceProcesso>): Record<string, EntradaIndiceProcesso> {
  const pares = Object.entries(mapa);
  if (pares.length <= LIMITE_INDICE_ESCOPO) return mapa;
  pares.sort((a, b) => (b[1].atualizadoEm ?? 0) - (a[1].atualizadoEm ?? 0));
  return Object.fromEntries(pares.slice(0, LIMITE_INDICE_ESCOPO));
}

export class RepositorioIndiceMetadados {
  private fila: Promise<void> = Promise.resolve();

  constructor(private readonly area: Area = areaChrome(chrome.storage.local, "local")) {}

  /** Serializa operações de escrita para evitar corrida ou ressurreição após expurgo/limpeza. */
  private enfileirar<T>(fn: () => Promise<T>): Promise<T> {
    const proxima = this.fila.then(fn, fn);
    this.fila = proxima.then(
      () => undefined,
      () => undefined,
    );
    return proxima;
  }

  private async lerMapa(): Promise<MapaPorEscopo> {
    try {
      const r = await this.area.obter(CHAVE_INDICE_METADADOS);
      const bruto = r?.[CHAVE_INDICE_METADADOS];
      return bruto && typeof bruto === "object" && !Array.isArray(bruto) ? (bruto as MapaPorEscopo) : {};
    } catch {
      return {};
    }
  }

  private async gravarMapa(mapa: MapaPorEscopo): Promise<void> {
    try {
      await this.area.gravar({ [CHAVE_INDICE_METADADOS]: mapa });
    } catch {
      /* Falha de quota ou contexto invalidado nunca derruba a operação principal. */
    }
  }

  async listar(escopoHash: string): Promise<EntradaIndiceProcesso[]> {
    if (!escopoHash) return [];
    await this.fila;
    const mapa = await this.lerMapa();
    const doEscopo = mapa[escopoHash];
    if (!doEscopo || typeof doEscopo !== "object") return [];
    return Object.values(doEscopo).sort((a, b) => (b.atualizadoEm ?? 0) - (a.atualizadoEm ?? 0));
  }

  async contar(escopoHash: string): Promise<number> {
    if (!escopoHash) return 0;
    await this.fila;
    const mapa = await this.lerMapa();
    const doEscopo = mapa[escopoHash];
    return doEscopo && typeof doEscopo === "object" ? Object.keys(doEscopo).length : 0;
  }

  async registrar(escopoHash: string, entradas: EntradaBrutaIndice[], fonte: FonteIndiceConfirmada): Promise<void> {
    if (!escopoHash || !entradas.length) return;
    return this.enfileirar(async () => {
      const mapa = await this.lerMapa();
      const atual: Record<string, EntradaIndiceProcesso> = { ...(mapa[escopoHash] ?? {}) };
      let mudou = false;

      for (const e of entradas) {
        const protocolo = textoLimpo(e.protocolo, 60);
        if (!protocolo) continue;
        if (ehSigilosoOuIncerto(e)) {
          if (protocolo in atual) {
            delete atual[protocolo];
            mudou = true;
          }
          continue;
        }
        const prev = atual[protocolo];
        const fontes = Array.from(new Set<FonteIndiceConfirmada>([...(prev?.fontes ?? []), fonte]));
        const tipo = textoLimpo(e.tipo, 200) ?? prev?.tipo;
        const especificacao = textoLimpo(e.especificacao, 300) ?? prev?.especificacao;
        const interessados = listaLimpa(e.interessados) ?? prev?.interessados;
        const assuntos = listaLimpa(e.assuntos) ?? prev?.assuntos;
        const marcadores = listaLimpa(e.marcadores) ?? prev?.marcadores;
        const anotacao = textoLimpo(e.anotacao, 300) ?? prev?.anotacao;
        const observacao = textoLimpo(e.observacao, 300) ?? prev?.observacao;
        const atribuido = textoLimpo(e.atribuido, 120) ?? prev?.atribuido;
        const unidades = mesclarListas(prev?.unidades, listaLimpa(e.unidades), 20);
        const grupo = e.grupo ?? prev?.grupo;
        const data = textoLimpo(e.data, 30) ?? prev?.data;
        const documentosResumo = limparDocsResumo(e.documentosResumo) ?? prev?.documentosResumo;
        const atualizadoEm = typeof e.atualizadoEm === "number" && Number.isFinite(e.atualizadoEm) ? e.atualizadoEm : Date.now();

        atual[protocolo] = {
          protocolo,
          ...(tipo ? { tipo } : {}),
          ...(especificacao ? { especificacao } : {}),
          ...(interessados ? { interessados } : {}),
          ...(assuntos ? { assuntos } : {}),
          ...(marcadores ? { marcadores } : {}),
          ...(anotacao ? { anotacao } : {}),
          ...(observacao ? { observacao } : {}),
          ...(atribuido ? { atribuido } : {}),
          ...(unidades ? { unidades } : {}),
          ...(grupo ? { grupo } : {}),
          ...(data ? { data } : {}),
          ...(documentosResumo ? { documentosResumo } : {}),
          fontes,
          atualizadoEm,
        };
        mudou = true;
      }

      if (!mudou) return;
      mapa[escopoHash] = podarLru(atual);
      await this.gravarMapa(mapa);
    });
  }

  async removerProtocolo(escopoHash: string, protocolo: string): Promise<void> {
    if (!escopoHash || !protocolo) return;
    return this.enfileirar(async () => {
      const mapa = await this.lerMapa();
      const doEscopo = mapa[escopoHash];
      if (!doEscopo || !(protocolo in doEscopo)) return;
      delete doEscopo[protocolo];
      await this.gravarMapa(mapa);
    });
  }

  async limpar(escopoHash: string): Promise<void> {
    if (!escopoHash) return;
    return this.enfileirar(async () => {
      const mapa = await this.lerMapa();
      if (!(escopoHash in mapa)) return;
      delete mapa[escopoHash];
      await this.gravarMapa(mapa);
    });
  }
}
