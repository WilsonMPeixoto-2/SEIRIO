/** Só frases inequívocas de leitura; nunca interpreta pedidos de escrita. */
export function atalhoDeCaixa(texto: string): Record<string, unknown> | null {
  const t = texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim().replace(/[?!\.]+$/, "");
  if (/^(?:(?:quais|que) (?:os )?processos (?:novos )?(?:chegaram|foram recebidos)(?: na (?:minha )?caixa de entrada)?|(?:ver|listar|mostrar|mostre) (?:os )?processos novos recebidos)$/.test(t))
    return { grupo: "recebidos", apenas_novos: true, limite: 20 };
  const p = /^(?:ver|listar|mostrar|mostre|consultar) (?:a )?(?:minha )?caixa de entrada(?: pagina (\d+))?$/.exec(t);
  if (p) {
    const pagina = Number(p[1] || 1);
    if (Number.isSafeInteger(pagina) && pagina > 0) return { grupo: "recebidos", limite: 20, pagina };
  }
  return null;
}
