/**
 * Leitura e gravacao do dataValues no chrome.storage.sync. O formato e o do
 * legado: JSON.stringify([...perfis, { configGeral: [...] }]), tudo numa chave so.
 */
import type { ItemConfig } from "./config";

/** Limite do navegador para UM item do storage.sync (8 KB); toda a config vai numa chave so. */
export const LIMITE_ITEM_SYNC = 8192;
/** Chave local exclusiva da maquina para credenciais de bases (nunca sincronizadas na nuvem). */
export const CHAVE_SEGREDOS_PERFIS = "seirio_perfis_segredos_v1";

const CAMPOS_SEGREDO = ["KEY_USER", "API_KEY"] as const;
const CHAVES_PERFIL = ["baseName", "baseTipo", "conexaoTipo", "CLIENT_ID", "API_KEY", "spreadsheetId", "URL_API", "KEY_USER"] as const;

export type Perfil = Record<string, string>;
export type MapaSegredosPerfis = Record<string, Partial<Record<(typeof CAMPOS_SEGREDO)[number], string>>>;
export interface Dados {
  perfis: Perfil[];
  config: ItemConfig[];
}

export function chaveDoPerfil(p: Perfil): string {
  return `${(p.baseName ?? "").trim()}|${(p.baseTipo ?? "").trim()}|${(p.URL_API ?? "").trim()}`;
}

export function urlApiValida(url: string): boolean {
  const limpa = url.trim();
  if (!limpa) return true;
  try {
    const parsed = new URL(limpa);
    if (parsed.protocol === "https:") return true;
    if (parsed.protocol === "http:") {
      const h = parsed.hostname.toLowerCase();
      return h === "localhost" || h === "127.0.0.1" || h === "[::1]";
    }
    return false;
  } catch {
    return false;
  }
}

export function sanitizarPerfil(obj: Record<string, unknown>): Perfil | null {
  if (typeof obj.baseName !== "string" || obj.baseName.trim() === "") return null;
  if (obj.URL_API !== undefined && (typeof obj.URL_API !== "string" || !urlApiValida(obj.URL_API))) return null;
  const limpo: Perfil = {};
  for (const chave of CHAVES_PERFIL) {
    const valor = obj[chave];
    if (valor !== undefined && typeof valor !== "string") return null;
    limpo[chave] = typeof valor === "string" ? valor : "";
  }
  return limpo;
}

export function separarSegredos(dados: Dados): { publico: Dados; segredos: MapaSegredosPerfis; tinhaSegredos: boolean } {
  const segredos: MapaSegredosPerfis = {};
  let tinhaSegredos = false;
  const perfis = dados.perfis.map((p) => {
    const copia: Perfil = { ...p };
    const chave = chaveDoPerfil(p);
    for (const campo of CAMPOS_SEGREDO) {
      const val = typeof p[campo] === "string" ? p[campo] : "";
      if (val !== "") {
        tinhaSegredos = true;
        segredos[chave] = { ...(segredos[chave] ?? {}), [campo]: val };
      }
      if (campo in copia) copia[campo] = "";
    }
    return copia;
  });
  return { publico: { perfis, config: dados.config }, segredos, tinhaSegredos };
}

export function reidratarSegredos(dados: Dados, segredos: MapaSegredosPerfis): Dados {
  const perfis = dados.perfis.map((p) => {
    const chave = chaveDoPerfil(p);
    const salvo = segredos[chave];
    if (!salvo) return { ...p };
    const copia: Perfil = { ...p };
    for (const campo of CAMPOS_SEGREDO) {
      if (!copia[campo] && typeof salvo[campo] === "string" && salvo[campo] !== "") {
        copia[campo] = salvo[campo] as string;
      }
    }
    return copia;
  });
  return { perfis, config: dados.config };
}

export function serializar(d: Dados): string {
  return JSON.stringify([...d.perfis, { configGeral: d.config }]);
}

/** Um item de configGeral so vale como {name: string, value: boolean | string | number}; o resto (null, objeto, sem valor) e descartado. */
function itemValido(i: unknown): i is ItemConfig {
  if (!i || typeof i !== "object") return false;
  const { name, value } = i as Record<string, unknown>;
  return typeof name === "string" && ["boolean", "string", "number"].includes(typeof value);
}

/** Nunca lanca: dado ausente, corrompido ou de outra forma vira "sem nada gravado". */
export function interpretar(texto: string): Dados {
  const vazio: Dados = { perfis: [], config: [] };
  if (!texto) return vazio;
  let lista: unknown;
  try {
    lista = JSON.parse(texto);
  } catch {
    return vazio;
  }
  if (!Array.isArray(lista)) return vazio;
  const objetos = lista.filter((x): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x));
  const perfis = objetos.filter((x) => !!x.baseName) as Perfil[];
  const comConfig = objetos.find((x) => Array.isArray(x.configGeral));
  const itens = Array.isArray(comConfig?.configGeral) ? (comConfig.configGeral as unknown[]) : [];
  return { perfis, config: itens.filter(itemValido) };
}

export function medirEspaco(texto: string): { tamanho: number; estado: "ok" | "perto" | "estoura" } {
  const tamanho = new TextEncoder().encode(texto).length;
  if (tamanho > LIMITE_ITEM_SYNC) return { tamanho, estado: "estoura" };
  if (tamanho > LIMITE_ITEM_SYNC * 0.8) return { tamanho, estado: "perto" };
  return { tamanho, estado: "ok" };
}

export const mensagemEstouro = (tamanho: number): string =>
  `As configurações passaram do espaço que o navegador reserva para sincronizá-las (${tamanho} de ${LIMITE_ITEM_SYNC} bytes). Remova uma base de dados que não use e salve de novo.`;

export interface ApiSync {
  runtime: { lastError?: { message?: string } };
  storage: {
    sync: {
      get(chaves: Record<string, unknown>, cb: (itens: Record<string, unknown>) => void): void;
      set(itens: Record<string, unknown>, cb: () => void): void;
    };
  };
}

export interface Armazem {
  obter(): Promise<string>;
  gravar(texto: string): Promise<void>;
}

/** O erro do navegador (cota, limite de escritas por hora) so aparece em lastError: sem olhar, a pagina dizia "salvo" sem ter salvo. */
export function armazemSync(api: ApiSync): Armazem {
  return {
    obter: () => new Promise((ok) => api.storage.sync.get({ dataValues: "" }, (i) => ok(String(i.dataValues ?? "")))),
    gravar: (texto) =>
      new Promise((ok, falhou) =>
        api.storage.sync.set({ dataValues: texto }, () => {
          const erro = api.runtime.lastError;
          if (erro) falhou(new Error(erro.message ?? "erro desconhecido"));
          else ok();
        }),
      ),
  };
}

export interface ApiLocalSegredos {
  runtime: { lastError?: { message?: string } };
  storage: {
    local: {
      get(chaves: Record<string, unknown>, cb: (itens: Record<string, unknown>) => void): void;
      set(itens: Record<string, unknown>, cb: () => void): void;
    };
  };
}

export interface ArmazemSegredos {
  obter(): Promise<MapaSegredosPerfis>;
  gravar(mapa: MapaSegredosPerfis): Promise<void>;
}

export function armazemSegredosLocal(api: ApiLocalSegredos): ArmazemSegredos {
  return {
    obter: () =>
      new Promise((ok) =>
        api.storage.local.get({ [CHAVE_SEGREDOS_PERFIS]: {} }, (i) => {
          const bruto = i[CHAVE_SEGREDOS_PERFIS];
          if (!bruto || typeof bruto !== "object" || Array.isArray(bruto)) {
            ok({});
            return;
          }
          const limpo: MapaSegredosPerfis = {};
          for (const [k, v] of Object.entries(bruto as Record<string, unknown>)) {
            if (!v || typeof v !== "object" || Array.isArray(v)) continue;
            const entrada: Partial<Record<(typeof CAMPOS_SEGREDO)[number], string>> = {};
            const reg = v as Record<string, unknown>;
            for (const campo of CAMPOS_SEGREDO) {
              if (typeof reg[campo] === "string" && reg[campo] !== "") entrada[campo] = reg[campo] as string;
            }
            if (Object.keys(entrada).length > 0) limpo[k] = entrada;
          }
          ok(limpo);
        }),
      ),
    gravar: (mapa) =>
      new Promise((ok, falhou) =>
        api.storage.local.set({ [CHAVE_SEGREDOS_PERFIS]: mapa }, () => {
          const erro = api.runtime.lastError;
          if (erro) falhou(new Error(erro.message ?? "erro desconhecido"));
          else ok();
        }),
      ),
  };
}

export function prepararImportacao(texto: string): { publicoTexto: string; segredos: MapaSegredosPerfis } {
  let bruto: unknown;
  try {
    bruto = JSON.parse(texto);
  } catch {
    throw new Error("Arquivo invalido");
  }
  if (!Array.isArray(bruto) || bruto.length === 0) throw new Error("Arquivo invalido");
  const perfis: Perfil[] = [];
  let config: ItemConfig[] | null = null;
  for (const item of bruto) {
    if (!item || typeof item !== "object" || Array.isArray(item)) throw new Error("Arquivo invalido");
    const reg = item as Record<string, unknown>;
    if ("configGeral" in reg) {
      if (!Array.isArray(reg.configGeral) || config !== null) throw new Error("Arquivo invalido");
      config = reg.configGeral.filter(itemValido);
      continue;
    }
    const perfil = sanitizarPerfil(reg);
    if (!perfil) throw new Error("Arquivo invalido");
    perfis.push(perfil);
  }
  if (config === null && perfis.length === 0) throw new Error("Arquivo invalido");
  const separado = separarSegredos({ perfis, config: config ?? [] });
  return { publicoTexto: serializar(separado.publico), segredos: separado.segredos };
}

export function normalizarArquivo(texto: string): string {
  return prepararImportacao(texto).publicoTexto;
}

export function baixarTexto(texto: string, nome = "config.json"): void {
  const url = URL.createObjectURL(new Blob([texto], { type: "application/json;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = nome;
  a.style.visibility = "hidden";
  document.body.append(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
