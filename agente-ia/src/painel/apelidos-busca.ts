/**
 * Apelidos de busca: padrões administrativos determinísticos da SME-RJ
 * (4ª CRE, R.A 31 -> códigos escolares 04.31.xxx) + lista opcional editável
 * pelo usuário em *Opções avançadas* (`chrome.storage.local`).
 *
 * Segurança: regras digitadas pelo usuário são sempre tratadas como texto
 * literal normalizado (zero regex de usuário, sem risco de ReDoS) e jamais
 * vão para `chrome.storage.sync` nem backups.
 */

import { areaChrome, type Area } from "@comum/armazenamento/area";
import { normalizarTexto } from "@comum/texto";

export const CHAVE_APELIDOS_BUSCA = "agenteIA_apelidos_busca";
export const LIMITE_REGRAS_APELIDOS = 100;
export const LIMITE_TERMOS_POR_REGRA = 20;

export interface RegraApelidoBusca {
  apelido: string;
  termos: string[];
}

export interface ExpansaoMunicipal {
  origem: string;
  termos: string[];
  padraoCodigo?: RegExp;
  /** Quando uma R.A é informada junto a uma CRE na consulta, associa a origem da CRE pai. */
  creAssociada?: string;
}

export interface ResultadoAnaliseApelidos {
  regras: RegraApelidoBusca[];
  erros: string[];
}

/** Normaliza acentos, caixa e indicadores ordinais (4ª -> 4a, 31º -> 31o) para busca. */
export function normalizarBusca(texto: string): string {
  return normalizarTexto(texto)
    .replace(/\u00AA/g, "a")
    .replace(/[\u00BA\u00B0]/g, "o");
}

/**
 * Expande padrões administrativos recorrentes da SME-RJ (ex.: "4ª CRE", "R.A 31", "31ª RA").
 * Toda expansão é transparente para ser relatada em `motivos_correspondencia`.
 */
export function expandirPadroesMunicipais(consulta: string): ExpansaoMunicipal[] {
  const norm = normalizarBusca(consulta);
  const saida: ExpansaoMunicipal[] = [];
  if (!norm) return saida;

  let numeroCre: string | null = null;
  let origemCre: string | undefined;
  for (const m of norm.matchAll(/\b(\d{1,2})\s*a?\s*cre\b/g)) {
    const n = String(Number(m[1]));
    numeroCre = n.padStart(2, "0");
    origemCre = `${n}\u00AA CRE`;
    saida.push({
      origem: origemCre,
      termos: [`e/${n}a.cre`, `${n}a cre`, `${n}a.cre`, `e/cre(${numeroCre}.`],
      padraoCodigo: new RegExp(`\\b${numeroCre}\\.\\d{2}\\.\\d{3}\\b`),
    });
  }

  const rasVistas = new Set<string>();
  for (const m of norm.matchAll(/(?:\br\.?\s*a\.?\s*(\d{1,2})\b|\b(\d{1,2})\s*a?\s*r\.?\s*a\.?\b)/g)) {
    const raRaw = m[1] ?? m[2];
    if (!raRaw) continue;
    const ra = String(Number(raRaw)).padStart(2, "0");
    const raSemZero = String(Number(raRaw));
    if (rasVistas.has(ra)) continue;
    rasVistas.add(ra);
    const prefixoCre = numeroCre ?? "\\d{1,2}";
    saida.push({
      origem: `R.A ${raSemZero}`,
      termos: [`ra ${raSemZero}`, `r.a ${raSemZero}`, `${raSemZero}a ra`, ...(numeroCre ? [`${numeroCre}.${ra}.`] : [])],
      padraoCodigo: new RegExp(`\\b${prefixoCre}\\.${ra}\\.\\d{3}\\b`),
      ...(origemCre ? { creAssociada: origemCre } : {}),
    });
  }

  return saida;
}

/**
 * Interpreta o texto livre de apelidos (uma regra por linha: `apelido = termo 1, termo 2`).
 * Linhas vazias ou iniciadas por `#` são ignoradas; caracteres especiais de regex são preservados literalmente.
 */
export function analisarTextoApelidos(texto: string): ResultadoAnaliseApelidos {
  const regras: RegraApelidoBusca[] = [];
  const erros: string[] = [];
  const linhas = String(texto ?? "").split(/\r?\n/);

  for (let i = 0; i < linhas.length; i++) {
    const bruta = linhas[i].trim();
    if (!bruta || bruta.startsWith("#")) continue;
    const pos = bruta.indexOf("=");
    if (pos <= 0) {
      erros.push(`Linha ${i + 1}: use o formato "apelido = termo 1, termo 2".`);
      continue;
    }
    const apelido = bruta.slice(0, pos).trim();
    const direita = bruta.slice(pos + 1).trim();
    const termos = direita
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    if (!apelido || !termos.length) {
      erros.push(`Linha ${i + 1}: informe um apelido e pelo menos uma equival\u00EAncia.`);
      continue;
    }
    if (termos.length > LIMITE_TERMOS_POR_REGRA) {
      erros.push(`Linha ${i + 1}: no m\u00E1ximo ${LIMITE_TERMOS_POR_REGRA} equival\u00EAncias por apelido.`);
      continue;
    }
    regras.push({ apelido, termos });
  }

  if (regras.length > LIMITE_REGRAS_APELIDOS) {
    erros.push(`M\u00E1ximo de ${LIMITE_REGRAS_APELIDOS} regras de apelidos permitido.`);
  }

  return { regras: regras.slice(0, LIMITE_REGRAS_APELIDOS), erros };
}

type MapaApelidos = Record<string, string>;

export class RepositorioApelidosBusca {
  constructor(private readonly area: Area = areaChrome(chrome.storage.local, "local")) {}

  private async lerMapa(): Promise<MapaApelidos> {
    try {
      const r = await this.area.obter(CHAVE_APELIDOS_BUSCA);
      const bruto = r?.[CHAVE_APELIDOS_BUSCA];
      return bruto && typeof bruto === "object" && !Array.isArray(bruto) ? (bruto as MapaApelidos) : {};
    } catch {
      return {};
    }
  }

  async lerTexto(escopoHash: string): Promise<string> {
    if (!escopoHash) return "";
    const mapa = await this.lerMapa();
    return typeof mapa[escopoHash] === "string" ? mapa[escopoHash] : "";
  }

  async lerRegras(escopoHash: string): Promise<RegraApelidoBusca[]> {
    const texto = await this.lerTexto(escopoHash);
    return analisarTextoApelidos(texto).regras;
  }

  async salvarTexto(escopoHash: string, texto: string): Promise<ResultadoAnaliseApelidos> {
    const analise = analisarTextoApelidos(texto);
    if (!escopoHash || analise.erros.length) return analise;
    const mapa = await this.lerMapa();
    const limpo = texto.trim();
    if (limpo) mapa[escopoHash] = limpo;
    else delete mapa[escopoHash];
    await this.area.gravar({ [CHAVE_APELIDOS_BUSCA]: mapa });
    return analise;
  }
}
