/** Posições de leitura na sessão do navegador. Guarda contagens e números, sem texto ou nomes de signatários. */
export interface PosicaoBloco { estado: string; assinaturas: Record<string, number>; instante: number }

export function diferencaBloco(antes: PosicaoBloco, agora: PosicaoBloco) {
  return {
    desde: new Date(antes.instante).toISOString(), estado_anterior: antes.estado,
    mudou_estado: antes.estado !== agora.estado,
    documentos_com_novas_assinaturas: Object.keys(agora.assinaturas).filter(n => agora.assinaturas[n] > (antes.assinaturas[n] ?? 0)),
    documentos_incluidos: Object.keys(agora.assinaturas).filter(n => !(n in antes.assinaturas)),
    documentos_retirados: Object.keys(antes.assinaturas).filter(n => !(n in agora.assinaturas)),
  };
}

export async function compararNaSessao(escopo: string, numero: string, atual: PosicaoBloco) {
  const chave = "agenteIA_monitorBloco_" + JSON.stringify([escopo,numero]);
  return navigator.locks.request(chave, async () => {
    const anterior = (await chrome.storage.session.get(chave))[chave] as PosicaoBloco | undefined;
    if (anterior && anterior.instante > atual.instante) return { situacao: "Consulta mais recente já registrada." };
    await chrome.storage.session.set({ [chave]: atual });
    return anterior ? diferencaBloco(anterior, atual) : { situacao: "Primeira leitura nesta sessão." };
  });
}
