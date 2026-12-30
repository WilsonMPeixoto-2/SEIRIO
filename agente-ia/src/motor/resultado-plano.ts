export function confirmarResultadoDeBloco(nome: string, resultado: unknown): string | undefined {
  if (![
    "bloco_criar", "bloco_incluir", "bloco_retirar", "bloco_disponibilizar", "bloco_cancelar_disponibilizacao",
    "bloco_retornar", "bloco_concluir", "bloco_reabrir", "bloco_assinar",
  ].includes(nome)) return;
  const r = (resultado ?? {}) as { aplicado?: boolean; alvo?: string; resumo?: string; mudancas?: unknown[];
    dados?: { bloco?: string } };
  const formato = typeof r.alvo === "string" && r.alvo.trim() && typeof r.resumo === "string" && r.resumo.trim()
    && Array.isArray(r.mudancas);
  const confirmacao = nome === "bloco_criar"
    ? r.aplicado === true && /^\d+$/.test(r.dados?.bloco ?? "")
    : r.aplicado === true || (r.aplicado === false && r.mudancas?.length === 0);
  if (!formato || !confirmacao) return "O SEI não confirmou esta etapa. Confira o bloco antes de repetir.";
}

export type EstadoLeituraSei = "concluida" | "sem_resultado" | "parcial" | "indisponivel";

export function estadoLeituraSei(total: number, falhas: number, encontrados: number, incompleta = false): EstadoLeituraSei {
  if (total === 0 || falhas >= total) return "indisponivel";
  if (falhas > 0 || incompleta) return "parcial";
  return encontrados > 0 ? "concluida" : "sem_resultado";
}

export function retornoLeituraSei(tool: string, resultado: unknown): { ok: boolean; detalhe: string } | undefined {
  if (
    tool !== "documentos_pesquisar_variantes" &&
    tool !== "blocos_acompanhar" &&
    tool !== "processos_listar" &&
    tool !== "processos_buscar_inteligente"
  ) {
    return;
  }
  const r = (resultado ?? {}) as { estado_leitura?: EstadoLeituraSei };
  switch (r.estado_leitura) {
    case "concluida": return { ok: true, detalhe: "" };
    case "sem_resultado": return { ok: true, detalhe: "Nenhum resultado nas consultas confirmadas." };
    case "parcial": return { ok: false, detalhe: "Leitura parcial. Confira as falhas ou páginas pendentes." };
    default: return { ok: false, detalhe: "Leitura indisponível. Nenhum resultado pôde ser confirmado." };
  }
}

export function resumoRotinaComLeituras(resultado: string, leiturasSemConfirmacao: string[]): { ok: boolean; resumo: string } {
  const avisos = [...new Set(leiturasSemConfirmacao.filter(Boolean))];
  return avisos.length ? { ok: false, resumo: [avisos.join(" "), resultado].filter(Boolean).join(" ") }
    : { ok: true, resumo: resultado };
}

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
