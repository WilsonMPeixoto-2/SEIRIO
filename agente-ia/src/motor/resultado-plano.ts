/** Uma resposta de escrita pode conter sucessos e erros no mesmo lote. */
export function pendenciaDaEscrita(resultado: unknown): string | undefined {
  if (resultado == null) return "A operação não devolveu um resultado.";
  const r = resultado as { erro?: string; ok?: boolean; executado?: boolean; motivo?: string;
    itens?: Array<{ erro?: string; ok?: boolean }>; falhas?: number; pendentes?: number };
  if (r.erro || r.ok === false || r.executado === false) return r.erro || r.motivo || "Execução sem confirmação.";
  const itens = Array.isArray(r.itens) ? r.itens : [];
  const erros = itens.filter(item => item?.erro || item?.ok === false);
  const falhas = Math.max(erros.length, r.falhas ?? 0);
  if (!falhas && !r.pendentes) return;
  return [
    itens.length && `${itens.length - erros.length} de ${itens.length} itens processados sem erro.`,
    falhas && `${falhas} com falha.`, r.pendentes && `${r.pendentes} sem execução.`, erros[0]?.erro,
  ].filter(Boolean).join(" ");
}

export interface EtapaRealizada {
  estado: "concluida" | "pendente" | "nao_executada";
  rotulo: string;
  detalhe?: string;
}

export function reciboDoPlano(etapas: EtapaRealizada[]): { completo: boolean; texto: string } {
  const feitas = etapas.filter(e => e.estado === "concluida").length;
  const completo = feitas === etapas.length;
  const titulo = completo ? "Plano concluído." : "Plano com pendências.";
  const linhas = etapas.map((e, i) => {
    if (e.estado === "concluida") return `${i + 1}. ${e.detalhe || e.rotulo}`;
    const estado = e.estado === "pendente" ? "Sem confirmação" : "Sem execução";
    return `${i + 1}. ${estado} — ${e.rotulo}${e.detalhe ? ". " + e.detalhe : ""}`;
  });
  return { completo, texto: [`${titulo} Etapas concluídas: ${feitas} de ${etapas.length}.`, ...linhas].join("\n") };
}
