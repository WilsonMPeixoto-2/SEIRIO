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
export type NivelResultadoTool = "ok" | "aviso" | "falha";

export function estadoLeituraSei(total: number, falhas: number, encontrados: number, incompleta = false): EstadoLeituraSei {
  if (total === 0 || falhas >= total) return "indisponivel";
  if (falhas > 0 || incompleta) return "parcial";
  return encontrados > 0 ? "concluida" : "sem_resultado";
}

function detalheParcialHumano(r: Record<string, unknown>): string {
  const filtroDireto = typeof r.filtro_ativo === "string" && r.filtro_ativo.trim() ? r.filtro_ativo.trim() : "";
  const cob = r.cobertura as { caixa?: { filtro_ativo?: string | null; completa?: boolean; lidos?: number; total?: number };
    pesquisa_sei?: Array<{ total?: number; recuperados?: number }>; resultados?: { ranqueados?: number; exibidos?: number } } | undefined;
  const partes: string[] = [];
  if (cob?.caixa?.completa === false && typeof cob.caixa.lidos === "number" && typeof cob.caixa.total === "number") {
    partes.push(`Caixa: ${cob.caixa.lidos} de ${cob.caixa.total} registros.`);
  }
  if (cob?.pesquisa_sei?.some(p => typeof p.total === "number" && typeof p.recuperados === "number" && p.recuperados < p.total)) {
    partes.push("Há resultados da pesquisa do órgão ainda não recuperados.");
  }
  if (cob?.resultados && typeof cob.resultados.ranqueados === "number" && typeof cob.resultados.exibidos === "number" && cob.resultados.exibidos < cob.resultados.ranqueados) {
    partes.push(`Exibindo ${cob.resultados.exibidos} de ${cob.resultados.ranqueados} candidatos.`);
  }
  if (r.contem_correspondencia_aproximada === true) partes.push("Há candidatos com critérios a confirmar.");
  const filtro = filtroDireto || (typeof cob?.caixa?.filtro_ativo === "string" ? cob.caixa.filtro_ativo.trim() : "");
  if (filtro) partes.unshift(`Caixa filtrada no SEI: ${filtro}.`);
  if (partes.length) return partes.join(" ");
  if (typeof r.consultas_com_falha === "number" && r.consultas_com_falha === 0) {
    return "Exibindo os primeiros resultados da pesquisa.";
  }
  if (typeof r.lidos === "number" && typeof r.total_fonte === "number" && r.lidos < r.total_fonte) {
    return `Exibindo ${r.lidos} de ${r.total_fonte} processos da caixa.`;
  }
  return "Consulta parcial — parte dos itens não pôde ser confirmada.";
}

export function retornoLeituraSei(tool: string, resultado: unknown): { ok: boolean; nivel: NivelResultadoTool; detalhe: string } | undefined {
  if (
    tool !== "documentos_pesquisar_variantes" &&
    tool !== "blocos_acompanhar" &&
    tool !== "processos_listar" &&
    tool !== "processos_pesquisar" &&
    tool !== "processos_buscar_inteligente"
  ) {
    return;
  }
  const r = (resultado ?? {}) as Record<string, unknown> & { estado_leitura?: EstadoLeituraSei };
  switch (r.estado_leitura) {
    case "concluida": return r.contem_correspondencia_aproximada === true
      ? { ok: false, nivel: "aviso", detalhe: "Há candidatos com critérios a confirmar." }
      : { ok: true, nivel: "ok", detalhe: "" };
    case "sem_resultado": return { ok: true, nivel: "ok", detalhe: "Nenhum resultado encontrado." };
    case "parcial": return { ok: false, nivel: "aviso", detalhe: detalheParcialHumano(r) };
    default: return { ok: false, nivel: "falha", detalhe: "Consulta indisponível no SEI no momento." };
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
