/** Pedido de limpeza: a intenção não identifica por si só o documento gerado.
 * O editor exige confirmação no destino e consome exatamente o pedido atual.
 */
export const CHAVE_PEDIDO = 'spro-modelo-limpo-pedido';
export const VALIDADE_MS = 2 * 60 * 1000;

export interface Pedido {
  idProcedimento: string;
  modelo: string;
  criadoEm: number;
  nonce: string;
}

export function pedidoValido(pedido: unknown, idProcedimento: string | undefined, agora: number): pedido is Pedido {
  if (!pedido || typeof pedido !== 'object') return false;
  const p = pedido as Partial<Pedido>;
  if (typeof p.idProcedimento !== 'string' || typeof p.criadoEm !== 'number' ||
      typeof p.nonce !== 'string' || !p.nonce || typeof p.modelo !== 'string' || !p.modelo) return false;
  if (!idProcedimento || p.idProcedimento !== idProcedimento) return false;
  return agora - p.criadoEm >= 0 && agora - p.criadoEm <= VALIDADE_MS;
}

// A origem municipal é compartilhada entre as abas. Sem a trava real, não há
// garantia de exclusão entre documentos: recusar é melhor que limpar dois.
async function comTrava<T>(fn: () => Promise<T>): Promise<T> {
  if (!globalThis.navigator?.locks) throw new Error('Não foi possível coordenar a limpeza entre abas.');
  return navigator.locks.request(CHAVE_PEDIDO, fn);
}

export async function registrarPedido(pedido: Pedido): Promise<boolean> {
  return comTrava(async () => {
    const atual = (await chrome.storage.local.get(CHAVE_PEDIDO))[CHAVE_PEDIDO] as Pedido | undefined;
    if (atual && pedidoValido(atual, atual.idProcedimento, Date.now())) return false;
    await chrome.storage.local.set({ [CHAVE_PEDIDO]: pedido });
    return true;
  });
}

export async function retirarPedido(pedido: Pedido, exigirValidade = true): Promise<boolean> {
  return comTrava(async () => {
    const atual = (await chrome.storage.local.get(CHAVE_PEDIDO))[CHAVE_PEDIDO] as Pedido | undefined;
    if (!atual || atual.nonce !== pedido.nonce || atual.idProcedimento !== pedido.idProcedimento ||
        atual.criadoEm !== pedido.criadoEm || atual.modelo !== pedido.modelo) return false;
    if (exigirValidade && !pedidoValido(atual, pedido.idProcedimento, Date.now())) return false;
    await chrome.storage.local.remove(CHAVE_PEDIDO);
    return true;
  });
}
