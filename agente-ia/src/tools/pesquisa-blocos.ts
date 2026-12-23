import { compararNaSessao } from "../painel/monitor-blocos";
import { s } from "../motor/esquema";
import { estadoLeituraSei } from "../motor/resultado-plano";
import { definirTool } from "../motor/tools";
import type { Bloco, ItemDoBloco } from "@nucleo/dominio/blocos";
import type { ResultadoPesquisa } from "@nucleo/dominio/pesquisa";

interface Consulta { texto: string; inicio?: number }
const normalizar = (s: string) => s.trim().normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase();

export const TOOL_BUSCA_DOCUMENTAL = definirTool({
  nome: "documentos_pesquisar_variantes",
  descricao: "Pesquisa documentos por expressões alternativas formuladas a partir do pedido. Combina tipo, período, tramitação na unidade e filtro local de sigla da unidade produtora. Reúne números SEI distintos e prioriza os encontrados por mais expressões. Retorna cobertura e continuação por consulta, incluindo falhas individuais. Se a unidade produtora não vier no resultado, conserva o candidato com unidade_confirmada=false: confirme antes de atribuí-lo à unidade. Cada página de candidatos repete a janela de buscas e pode refletir alterações no SEI. Para decidir mérito ou assinatura, confira os candidatos na árvore e no documento.",
  parametros: s.objeto({
    consultas: s.lista(s.objeto({ texto: s.texto({ min: 1 }), "inicio?": s.inteiro({ min: 0 }) }), { min: 1, max: 6 }),
    "tipo_documento?": s.texto(), "tipo_processo?": s.texto(),
    "data_inicio?": s.texto(), "data_fim?": s.texto(),
    "tramitado_na_unidade?": s.booleano(), "sigla_produtora?": s.texto(),
    "pagina_candidatos?": s.inteiro({ min: 1, descricao: "Página dos candidatos deduplicados na mesma janela de consultas." }),
    "por_consulta?": s.inteiro({ min: 1, max: 25 }),
  }),
  efeito: "leitura",
  rotulo: () => "Cruzar pesquisas de documentos",
  executar: async (a, ctx) => {
    const { consultas, por_consulta, sigla_produtora, pagina_candidatos, ...filtros } = a;
    const cobertura: Array<{ texto: string; inicio: number; total: number | null; examinados: number;
      proximo_inicio: number | null; incompleta: boolean; erro?: string; sem_numero_documento?: number;
      unidade_indeterminada?: number }> = [];
    const candidatos = new Map<string, { numero: string; processo: string; tipo: string; unidade: string;
      data: string; consultas: number[]; unidade_confirmada?: boolean }>();
    const vistas = new Set<string>();
    for (const { texto, inicio = 0 } of consultas as Consulta[]) {
      const expressao = normalizar(texto);
      const chave = JSON.stringify([expressao, inicio]);
      if (!expressao || vistas.has(chave)) continue;
      vistas.add(chave);
      ctx.sinal.throwIfAborted();
      let r: { total: number; resultados: ResultadoPesquisa[] };
      try {
        r = await ctx.sei("pesquisar", {
          ...filtros, em: "documentos", texto, inicio, limite: por_consulta ?? 10,
        });
      } catch (e) {
        ctx.sinal.throwIfAborted();
        cobertura.push({ texto, inicio, total: null, examinados: 0, proximo_inicio: inicio, incompleta: true,
          erro: e instanceof Error ? e.message : String(e) });
        continue;
      }
      const fim = inicio + r.resultados.length;
      const registro = { texto, inicio, total: r.total, examinados: r.resultados.length,
        proximo_inicio: fim < r.total && fim > inicio ? fim : null, incompleta: fim < r.total,
        sem_numero_documento: 0, unidade_indeterminada: 0 };
      const indice = cobertura.push(registro);
      for (const x of r.resultados) {
        if (!x.documento?.numero) { registro.sem_numero_documento++; continue; }
        const unidade = x.unidade?.trim() ?? "";
        const conhecida = Boolean(unidade);
        if (sigla_produtora && conhecida && normalizar(unidade) !== normalizar(String(sigla_produtora))) continue;
        if (sigla_produtora && !conhecida) registro.unidade_indeterminada++;
        const anterior = candidatos.get(x.documento.numero);
        if (anterior) {
          if (!anterior.consultas.includes(indice)) anterior.consultas.push(indice);
          if (!anterior.unidade && conhecida) {
            anterior.unidade = unidade;
            if (sigla_produtora) anterior.unidade_confirmada = true;
          }
        } else {
          candidatos.set(x.documento.numero, { numero: x.documento.numero, processo: x.protocolo,
            tipo: x.documento.tipo, unidade, data: x.data, consultas: [indice],
            ...(sigla_produtora ? { unidade_confirmada: conhecida } : {}) });
        }
      }
    }
    // Janelas distintas da mesma expressão não aumentam artificialmente sua relevância.
    const ordenados = [...candidatos.values()].map(c => ({
      ...c, expressoes_distintas: new Set(c.consultas.map(i => normalizar(cobertura[i - 1].texto))).size,
    })).sort((x,y) => y.expressoes_distintas - x.expressoes_distintas ||
      Number(y.unidade_confirmada === true) - Number(x.unidade_confirmada === true));
    const pagina = Number(pagina_candidatos ?? 1);
    const fim = pagina * 15;
    const falhas = cobertura.filter(c => c.erro !== undefined).length;
    return { estado_leitura: estadoLeituraSei(cobertura.length, falhas, ordenados.length, cobertura.some(c => c.incompleta)),
      cobertura, consultas_com_falha: falhas,
      distintos_nesta_rodada: ordenados.length, pagina_candidatos: pagina,
      proxima_pagina_candidatos: fim < ordenados.length ? pagina + 1 : null, candidatos: ordenados.slice(fim - 15, fim) };
  },
});

export const TOOL_MONITOR_BLOCOS = definirTool({
  nome: "blocos_acompanhar",
  descricao: "Consulta o estado atual de vários blocos de assinatura, devolução observada e documentos com e sem assinatura visível. Para signatários e detalhes use bloco_conteudo. Um erro de leitura não confirma devolução.",
  parametros: s.objeto({ "comparar?": s.booleano({ descricao: "Comparar com a leitura anterior da mesma unidade e usuário nesta sessão do navegador." }), blocos: s.lista(s.texto({ min: 1 }), { min: 1, max: 30 }) }),
  efeito: "leitura",
  rotulo: () => "Acompanhar assinaturas e devoluções",
  executar: async (a, ctx) => {
    const situacoes = [];
    for (const numero of new Set((a.blocos as string[]).map(n => n.trim()))) {
      ctx.sinal.throwIfAborted();
      try {
        const instante = Date.now();
        const { bloco, itens, escopo } = await ctx.sei<{ bloco: Bloco; itens: ItemDoBloco[]; escopo?: string }>("bloco.conteudo", { bloco: numero, tipo: "assinatura", comparar: a.comparar === true });
        let mudancas;
        if (a.comparar) {
          try {
            const assinaturas = Object.fromEntries(itens.filter(i => i.documento).map(i => [i.documento!, i.assinaturas?.length ?? 0]));
            mudancas = escopo ? await compararNaSessao(escopo, numero, { estado: bloco.estado, assinaturas, instante })
              : { situacao: "Identidade da sessão indisponível para comparação." };
          } catch { mudancas = { situacao: "Histórico desta sessão indisponível." }; }
        }
        const semAssinatura = itens.filter(i => !i.assinaturas?.length).map(i => i.documento);
        situacoes.push({ numero, estado: bloco.estado, devolucao_observada: normalizar(bloco.estado) === "retornado",
          ...(mudancas ? { mudancas } : {}), destinos: bloco.disponibilizado, total: itens.length, com_assinatura_visivel: itens.length - semAssinatura.length,
          sem_assinatura_visivel: semAssinatura });
      } catch (e) {
        ctx.sinal.throwIfAborted();
        situacoes.push({ numero, situacao: "não confirmada", erro: e instanceof Error ? e.message : String(e) });
      }
    }
    const falhas = situacoes.filter(s => s.situacao === "não confirmada").length;
    return { estado_leitura: estadoLeituraSei(situacoes.length, falhas, situacoes.length - falhas),
      consultado_em: new Date().toISOString(), blocos: situacoes };
  },
});
