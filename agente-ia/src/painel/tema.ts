/**
 * Tema visual do painel do Assistente (Claro / Escuro / Automático).
 *
 * No modo "auto", acompanha o Estilo Avançado do SEI (`spro_tema` no
 * `chrome.storage.sync`) quando o usuário o ativou com modo explícito; caso
 * contrário, acompanha `prefers-color-scheme` do navegador.
 */

import { CHAVE_TEMA, normalizarConfig } from "@comum/tema/config";

export { CHAVE_TEMA };

export type TemaPainel = "auto" | "claro" | "escuro";
export type TemaEfetivo = "claro" | "escuro";

/** Aceita qualquer valor vindo do storage; valores ausentes ou inválidos caem em "auto". */
export function normalizarTema(valor: unknown): TemaPainel {
  if (valor === "claro" || valor === "escuro" || valor === "auto") return valor;
  return "auto";
}

/** Saneia a lista de IDs de modelos prontos ocultados pelo usuário. */
export function normalizarModelosOcultos(valor: unknown): string[] {
  if (!Array.isArray(valor)) return [];
  const vistos = new Set<string>();
  const saida: string[] = [];
  for (const item of valor) {
    if (typeof item !== "string") continue;
    const limpo = item.trim();
    if (!limpo || vistos.has(limpo)) continue;
    vistos.add(limpo);
    saida.push(limpo);
  }
  return saida;
}

/** Resolve o tema efetivo (claro ou escuro) para renderização no painel. */
export function resolverTemaPainel(preferencia: TemaPainel, temaSeiBruto: unknown, sistemaEscuro: boolean): TemaEfetivo {
  const pref = normalizarTema(preferencia);
  if (pref === "claro") return "claro";
  if (pref === "escuro") return "escuro";
  const sei = normalizarConfig(temaSeiBruto);
  if (sei.ativo && (sei.modo === "claro" || sei.modo === "escuro")) return sei.modo;
  return sistemaEscuro ? "escuro" : "claro";
}

/**
 * Alternância rápida de conforto em 2 estados para o botão do cabeçalho:
 * inverte o esquema atualmente visível e volta a `"auto"` quando o alvo
 * coincide com o padrão atual do SEI/sistema, sem travar a preferência contra
 * futuras trocas automáticas.
 */
export function alternarTemaRapido(atual: TemaPainel, temaSeiBruto: unknown, sistemaEscuro: boolean): TemaPainel {
  const efetivoAtual = resolverTemaPainel(atual, temaSeiBruto, sistemaEscuro);
  const alvo: TemaEfetivo = efetivoAtual === "escuro" ? "claro" : "escuro";
  const padraoAuto = resolverTemaPainel("auto", temaSeiBruto, sistemaEscuro);
  return alvo === padraoAuto ? "auto" : alvo;
}

/** Rótulo legível em português para o seletor de aparência nas configurações. */
export function rotuloTema(tema: TemaPainel, efetivoAuto?: TemaEfetivo): string {
  const pref = normalizarTema(tema);
  if (pref === "claro") return "Claro";
  if (pref === "escuro") return "Escuro";
  if (efetivoAuto) return `Automático (atualmente ${efetivoAuto})`;
  return "Automático";
}

/** Grava `data-tema` e `color-scheme` no documento do painel. */
export function aplicarTemaNoDocumento(doc: Document, efetivo: TemaEfetivo, preferencia?: TemaPainel): void {
  const raiz = doc.documentElement;
  if (!raiz) return;
  raiz.dataset.tema = efetivo;
  if (preferencia !== undefined) raiz.dataset.temaPreferencia = normalizarTema(preferencia);
  raiz.style.colorScheme = efetivo === "escuro" ? "dark" : "light";
}

/** Lê a configuração `spro_tema` do `chrome.storage.sync`, sem nunca lançar. */
export async function lerTemaDoSei(): Promise<unknown> {
  try {
    const sync = typeof chrome !== "undefined" ? chrome.storage?.sync : undefined;
    if (!sync) return null;
    const dados = await sync.get(CHAVE_TEMA);
    return dados?.[CHAVE_TEMA] ?? null;
  } catch {
    return null;
  }
}

/** Mescla uma configuração externa/parcial garantindo `tema` e `modelosOcultos` sempre válidos. */
export function mesclarConfigPainel<T extends { tema: TemaPainel; modelosOcultos: string[] }>(atual: T, parcial?: Partial<T>): T {
  const combinada = parcial ? { ...atual, ...parcial } : { ...atual };
  return {
    ...combinada,
    tema: normalizarTema(combinada.tema),
    modelosOcultos: normalizarModelosOcultos(combinada.modelosOcultos),
  };
}

export interface FilaPreferencias<T extends { tema: TemaPainel; modelosOcultos: string[] }> {
  /** Enfileira uma alteração otimista de `tema` e/ou `modelosOcultos` em ordem. */
  enfileirar(atualizar: (atual: T) => Partial<Pick<T, "tema" | "modelosOcultos">>): Promise<T>;
  /**
   * Mescla uma escrita vinda do `chrome.storage.onChanged` (ou arquivo) sem
   * deixar ecos atrasados das próprias gravações reverterem preferências mais
   * recentes.
   */
  mesclarExterno(atual: T, externo?: Partial<T>): T;
  /** Quantidade de gravações ainda em andamento ou aguardando na fila. */
  pendentes(): number;
}

function assinaturaPreferencias(cfg: { tema?: unknown; modelosOcultos?: unknown }): string {
  return JSON.stringify([normalizarTema(cfg.tema), normalizarModelosOcultos(cfg.modelosOcultos)]);
}

/**
 * Serializa atualizações de preferências do painel (`tema` / `modelosOcultos`):
 * aplica a mudança otimistamente sobre o estado mais recente antes do `await`,
 * encadeia as gravações em ordem preservando demais campos atuais de `lerAtual()`
 * e impede que ecos das próprias gravações em `chrome.storage.onChanged`
 * sobrescrevam preferências ainda pendentes.
 */
export function criarFilaPreferencias<T extends { tema: TemaPainel; modelosOcultos: string[] }>(
  lerAtual: () => T,
  definirAtual: (nova: T) => void,
  gravar: (nova: T) => Promise<void>,
): FilaPreferencias<T> {
  let cadeia: Promise<unknown> = Promise.resolve();
  let emAberto = 0;
  let alvoPreferencias: Pick<T, "tema" | "modelosOcultos"> | null = null;
  const ecosDesatualizados: string[] = [];

  const registrarEcoDesatualizado = (assinatura: string) => {
    ecosDesatualizados.push(assinatura);
    if (ecosDesatualizados.length > 16) ecosDesatualizados.shift();
  };

  return {
    enfileirar(atualizar) {
      const anterior = lerAtual();
      const prox = mesclarConfigPainel(anterior, atualizar(anterior) as Partial<T>);
      const prefsDaVez: Pick<T, "tema" | "modelosOcultos"> = {
        tema: prox.tema,
        modelosOcultos: [...prox.modelosOcultos],
      };
      if (emAberto > 0 && alvoPreferencias) {
        registrarEcoDesatualizado(assinaturaPreferencias(alvoPreferencias));
      }
      alvoPreferencias = prefsDaVez;
      emAberto += 1;
      definirAtual(prox);

      const tarefa = cadeia.then(async () => {
        const snapshot = mesclarConfigPainel(lerAtual(), prefsDaVez as Partial<T>);
        try {
          await gravar(snapshot);
          return snapshot;
        } finally {
          emAberto -= 1;
          if (emAberto === 0) alvoPreferencias = null;
        }
      });
      cadeia = tarefa.catch(() => undefined);
      return tarefa;
    },
    mesclarExterno(atual, externo) {
      const mesclada = mesclarConfigPainel(atual, externo);
      if (!externo) return mesclada;
      const atualNorm = mesclarConfigPainel(atual);
      const assExterno = assinaturaPreferencias(mesclada);
      const assAtual = assinaturaPreferencias(atualNorm);
      if (emAberto > 0) {
        const idx = ecosDesatualizados.indexOf(assExterno);
        if (idx >= 0) ecosDesatualizados.splice(idx, 1);
        return {
          ...mesclada,
          tema: atualNorm.tema,
          modelosOcultos: [...atualNorm.modelosOcultos],
        };
      }
      if (assExterno === assAtual) {
        ecosDesatualizados.length = 0;
        return mesclada;
      }
      const idx = ecosDesatualizados.indexOf(assExterno);
      if (idx >= 0) {
        ecosDesatualizados.splice(0, idx + 1);
        return {
          ...mesclada,
          tema: atualNorm.tema,
          modelosOcultos: [...atualNorm.modelosOcultos],
        };
      }
      ecosDesatualizados.length = 0;
      return mesclada;
    },
    pendentes: () => emAberto,
  };
}
