/**
 * Uma aba sincroniza por vez: Web Locks, quando a página tem. O SEI servido
 * por HTTP não tem (não é contexto seguro): aí a função roda direto e quem
 * protege é a comparação de conteúdo do motor (conteúdo igual não é regravado).
 */

import { pedirTrava } from "./locksFirefox";

export type Travar = <T>(nome: string, fn: () => Promise<T>) => Promise<T | null>;
export type TravarEsperando = <T>(nome: string, fn: () => Promise<T>) => Promise<T>;
export type GerenteDeTravas = Pick<LockManager, "request">;

function locksDaPagina(): GerenteDeTravas | null {
  return (globalThis.navigator as (Navigator & { locks?: LockManager }) | undefined)?.locks ?? null;
}

/** Roda `fn` com a trava; devolve null se outra aba já está com ela. `locks: null` = página sem Web Locks. */
export function travarComLocks<T>(nome: string, fn: () => Promise<T>, locks: GerenteDeTravas | null = locksDaPagina()): Promise<T | null> {
  if (!locks) return fn();
  return pedirTrava(
    locks as Parameters<typeof pedirTrava>[0],
    nome,
    { ifAvailable: true },
    async (lock): Promise<T | null> => (lock ? fn() : null),
  );
}

/** A mesma trava, esperando a vez (o "apagar do SEI" nunca pode ser pulado). */
export function travarEsperando<T>(nome: string, fn: () => Promise<T>, locks: GerenteDeTravas | null = locksDaPagina()): Promise<T> {
  if (!locks) return fn();
  return pedirTrava(locks as Parameters<typeof pedirTrava>[0], nome, null, () => fn());
}

/**
 * Filas por escopo em memória, indexadas pelo objeto de armazenamento (`area`),
 * para serializar múltiplas instâncias no mesmo contexto quando Web Locks não
 * estiver disponível (ex.: Node em testes ou páginas HTTP sem contexto seguro).
 */
const filasLocais = new Map<string, Promise<unknown>>();
const escoposFallback = new WeakMap<object, string>();
let proximoEscopoFallback = 0;

function chaveDeTrava(escopo: object, nome: string): string {
  const declarado = (escopo as { escopoTrava?: unknown }).escopoTrava;
  if (typeof declarado === "string" && declarado) return `${declarado}:${nome}`;
  let id = escoposFallback.get(escopo);
  if (!id) {
    id = `obj:${++proximoEscopoFallback}`;
    escoposFallback.set(escopo, id);
  }
  return `${id}:${nome}`;
}

function enfileirarNoContexto<T>(chave: string, fn: () => Promise<T>): Promise<T> {
  const anterior = filasLocais.get(chave) ?? Promise.resolve();
  const atual = anterior.then(fn, fn);
  const limpeza = atual.then(
    () => undefined,
    () => undefined,
  );
  filasLocais.set(chave, limpeza);
  void limpeza.then(() => {
    if (filasLocais.get(chave) === limpeza) filasLocais.delete(chave);
  });
  return atual;
}

/**
 * Coordenador exclusivo de operações read-modify-write sobre uma mesma chave:
 * serializa no contexto atual (entre instâncias compartilhando a mesma `area`)
 * e entre abas/janelas da extensão via Web Locks (`navigator.locks`), garantindo
 * que apenas um escritor leia, valide e grave por vez.
 */
export function coordenarExclusivo<T>(
  escopo: object,
  nome: string,
  fn: () => Promise<T>,
  locks: GerenteDeTravas | null = locksDaPagina(),
): Promise<T> {
  const chave = chaveDeTrava(escopo, nome);
  // Quando um LockManager real/injetado existe, ele já serializa globalmente por `chave`;
  // quando `locks === null` (ambiente sem Web Locks), a fila local por `chave` garante exclusão mútua.
  if (locks) return travarEsperando(chave, fn, locks);
  return enfileirarNoContexto(chave, fn);
}
