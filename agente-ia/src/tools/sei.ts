/**
 * Tools do SEI (fase 1): consulta, alteração em lote de processos e documentos,
 * criação e edição de documentos.
 *
 * As DESCRIÇÕES são escritas para o modelo: dizem quando usar, quando não
 * usar e o que vem na resposta. O motor cuida de aprovação, anonimização e
 * reidratação; a tool só fala com a aba do SEI (`ctx.sei`).
 *
 * Escritas aceitam LISTAS de alvos: é isso que substitui as Ações em Lote.
 * Um item que falha não impede os outros (são independentes); a resposta
 * diz item a item o que aconteceu.
 */

import { s, type Esquema } from "../motor/esquema";
import { definirTool, type ContextoTool, type DefTool } from "../motor/tools";
import type { PreviaItem } from "../motor/tipos";
import { extrairTextoPdf } from "../painel/pdf";
import { envelopar } from "../seguranca/envelope";
import { resumoDosAchados, varrer, varrerCamposLivres } from "../seguranca/injecao";
import { TOOL_FAVORITOS } from "./favoritos";
import { TOOL_VER_IMAGEM } from "./imagem";
import { historicoInstalado, TOOL_HISTORICO } from "./historico";
import { projetosInstalado, TOOL_PROJETOS } from "./projetos";

import { TOOL_LOTE_BLOCOS } from "./lote-blocos";
import { TOOL_BUSCA_DOCUMENTAL, TOOL_MONITOR_BLOCOS } from "./pesquisa-blocos";
import {
  alimentarIndiceDaCaixa,
  filtrarProcessosDaCaixaMultiTermo,
  TOOL_BUSCA_INTELIGENTE,
} from "./busca-inteligente";

type Args = Record<string, unknown>;

const PROCESSO = s.texto();
const PROCESSOS = s.lista(PROCESSO, { min: 1, max: 500 });
const DOCUMENTOS = s.lista(s.texto({ descricao: "N\u00BA SEI do documento." }), { min: 1, max: 500 });
const NIVEL = s.texto({ enum: ["publico", "restrito"], descricao: "Sigiloso vedado." });

interface ResultadoEscrita {
  alvo: string;
  mudancas: PreviaItem["mudancas"];
  resumo: string;
  aplicado: boolean;
  dados?: Record<string, string>;
}

async function previaBloco(ctx: ContextoTool, op: string, args: Args): Promise<PreviaItem[]> {
  const r = await ctx.sei<ResultadoEscrita>(op, args);
  return [{ alvo: r.alvo, mudancas: r.mudancas, resumo: r.resumo, ...(r.dados?.cargos ? { cargos: r.dados.cargos.split("|").filter(Boolean) } : {}) }];
}

/** Monta uma tool de escrita que repete a mesma operação para cada alvo. */
function escritaEmLote(d: {
  nome: string;
  descricao: string;
  parametros: Esquema;
  op: string;
  alvos: (a: Args) => string[];
  argsOp: (a: Args, alvo: string, ctx: ContextoTool) => Args;
  rotulo: (a: Args) => string;
  efeito?: "escrita" | "irreversivel" | "assinatura";
}): DefTool {
  const rodar = async (a: Args, ctx: ContextoTool, aplicar: boolean) => {
    const saida: Array<ResultadoEscrita | { alvo: string; erro: string; codigo?: string }> = [];
    for (const alvo of d.alvos(a)) {
      if (ctx.sinal.aborted) break;
      try {
        saida.push(await ctx.sei<ResultadoEscrita>(d.op, { ...d.argsOp(a, alvo, ctx), aplicar }));
      } catch (e) {
        const x = e as { message?: string; codigo?: string };
        saida.push({ alvo, erro: x.message ?? String(e), codigo: x.codigo });
      }
    }
    return saida;
  };
  return definirTool({
    nome: d.nome,
    descricao: d.descricao,
    parametros: d.parametros,
    efeito: d.efeito ?? "escrita",
    rotulo: d.rotulo,
    previsualizar: async (a, ctx) =>
      (await rodar(a, ctx, false)).map((r) =>
        "erro" in r
          ? { alvo: r.alvo, mudancas: [], resumo: "", erro: r.erro }
          : { alvo: r.alvo, mudancas: r.mudancas, resumo: r.resumo, ...(r.dados?.cargos ? { cargos: r.dados.cargos.split("|").filter(Boolean) } : {}) },
      ),
    executar: async (a, ctx) => {
      const r = await rodar(a, ctx, true);
      const ok = r.filter((x) => !("erro" in x)).length;
      const pendentes = d.alvos(a).length - r.length;
      return { concluidos: ok, falhas: r.length - ok, ...(pendentes ? { pendentes } : {}), itens: r.map((x) => ("erro" in x ? x : { alvo: x.alvo, ok: true, resumo: x.resumo, ...(x.dados ? { dados: x.dados } : {}) })) };
    },
  });
}

const qtd = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

// ---------------------------------------------------------------- leitura

/** Editor alvo: o informado, ou o único aberto. Confere sigilo pelo núcleo (tela do SEI). */
async function editorAlvo(a: Args, ctx: ContextoTool): Promise<{ numero: string; nivel: string; titulo: string }> {
  const abertos = await ctx.sei<string[]>("editores");
  const numero = a.numero ? String(a.numero) : abertos.length === 1 ? abertos[0] : "";
  if (!numero) {
    throw Object.assign(new Error(abertos.length ? `H\u00E1 ${abertos.length} editores abertos (${abertos.join(", ")}): informe o n\u00FAmero.` : "Nenhum documento aberto no editor do SEI."), { codigo: "SEI_SEM_EDITOR" });
  }
  const meta = await ctx.sei<{ nivel: string; titulo: string }>("documento.ler", { numero, somenteMetadados: true });
  if (meta.nivel === "sigiloso") throw Object.assign(new Error("Documento sigiloso: o agente n\u00E3o atua nele."), { codigo: "SEI_SIGILOSO" });
  return { numero, nivel: meta.nivel, titulo: meta.titulo };
}

export const TOOLS_SEI: DefTool[] = [
  TOOL_FAVORITOS,
  TOOL_LOTE_BLOCOS,
  TOOL_BUSCA_DOCUMENTAL,
  TOOL_BUSCA_INTELIGENTE,
  TOOL_MONITOR_BLOCOS,
  definirTool({
    nome: "bloco_conferir_candidatos",
    descricao: "Confere se documentos podem entrar em bloco de assinatura sem gravar. Retorna elegíveis, processo e motivo das exclusões.",
    parametros: s.objeto({ documentos: DOCUMENTOS }),
    efeito: "leitura",
    rotulo: () => "Conferir documentos elegíveis para o bloco",
    executar: (a, ctx) => ctx.sei("bloco.candidatos", a),
  }),
  ...(historicoInstalado() ? [TOOL_HISTORICO] : []),
  // Só no pacote com o gestor de projetos novo (o Lab): no oficial, o legado do Atividades não tem estes dados.
  ...(projetosInstalado() ? [TOOL_PROJETOS] : []),
  TOOL_VER_IMAGEM,

  definirTool({
    nome: "contexto_tela",
    descricao:
      "L\u00EA a tela atual do SEI (unidade, processo aberto, documento e selecionados). Use se precisar atualizar o contexto de 'este processo'.",
    parametros: s.objeto({}),
    efeito: "leitura",
    rotulo: () => "Ler a tela do SEI",
    executar: (_a, ctx) => ctx.sei("tela"),
  }),

  definirTool({
    nome: "sei_opcoes",
    descricao:
      "Lista op\u00E7\u00F5es do SEI (tipos, hip\u00F3teses, usu\u00E1rios, marcadores, grupos). Funciona sem processo aberto. Use antes de escrever.",
    parametros: s.objeto({
      lista: s.texto({ enum: ["tipos_processo", "tipos_documento", "hipoteses_legais", "usuarios", "marcadores", "grupos_acompanhamento"] }),
      "processo?": PROCESSO,
      "filtro?": s.texto(),
    }),
    efeito: "leitura",
    rotulo: (a) => `Consultar ${String(a.lista).replace(/_/g, " ")}`,
    executar: async (a, ctx) => {
      const itens = await ctx.sei<Array<{ id: string; nome: string }>>("opcoes", a);
      if (a.lista === "usuarios" && Array.isArray(itens)) {
        // Registra apenas o nome completo após " - " (ex.: "wilson.peixoto - Wilson Mendes Peixoto")
        // para proteger nomes completos com [PESSOA_N] mantendo o login localizável e reidratável.
        const nomesCompletos = itens
          .map((i) => {
            const idx = String(i.nome ?? "").indexOf(" - ");
            return idx >= 0 ? String(i.nome).slice(idx + 3).trim() : "";
          })
          .filter(Boolean);
        if (nomesCompletos.length) ctx.pessoasVistas(nomesCompletos);
      }
      return itens;
    },
  }),

  definirTool({
    nome: "sei_buscar_referencias",
    descricao:
      "Busca entidades do SEI via autocompletares oficiais (unidades/setores, contatos, assinantes, assuntos, usu\u00E1rios). Funciona sem processo aberto.",
    parametros: s.objeto({
      tipo: s.texto({ enum: ["unidades", "unidades_envio", "unidades_bloco", "contatos", "assinantes", "assuntos", "usuarios_geradores"] }),
      termo: s.texto(),
      "processo?": PROCESSO,
      "limite?": s.inteiro({ min: 1, max: 30 }),
    }),
    efeito: "leitura",
    rotulo: (a) => `Buscar ${String(a.tipo).replace(/_/g, " ")}: ${a.termo}`,
    executar: async (a, ctx) => {
      const r = await ctx.sei<{ itens: Array<{ id: string; texto: string; sigla?: string; descricao?: string; complemento?: string }>; origem: string }>(
        "referencias.buscar",
        a,
      );
      if (a.tipo === "contatos" || a.tipo === "assinantes" || a.tipo === "usuarios_geradores") {
        ctx.pessoasVistas((r.itens ?? []).map((i) => i.texto));
      }
      const varrido = varrerCamposLivres(r);
      if (varrido.achados.length) ctx.registrarAchados(`referencias:${a.tipo}`, varrido.achados);
      return varrido.valor;
    },
  }),

  definirTool({
    nome: "sei_abrir",
    descricao:
      "Abre processo ou documento n\u00E3o sigiloso no SEI (no visualizador se j\u00E1 aberto, ou em nova aba com link assinado).",
    parametros: s.objeto({
      "processo?": PROCESSO,
      "documento?": s.texto(),
      "nova_aba?": s.booleano(),
    }),
    efeito: "leitura",
    rotulo: (a) => `Abrir ${a.documento ? `documento ${a.documento}` : `processo ${a.processo}`}`,
    executar: async (a, ctx) => {
      const r = await ctx.sei<{ modo: "visualizador" | "nova_aba"; url?: string; protocolo: string; documento?: string }>("sei.abrir", a);
      if (r.modo === "nova_aba") {
        if (!r.url || !ctx.abrirAba) {
          return {
            aberto: false,
            modo: "nova_aba",
            protocolo: r.protocolo,
            ...(r.documento ? { documento: r.documento } : {}),
            erro: "N\u00E3o foi poss\u00EDvel abrir nova aba neste contexto.",
          };
        }
        await ctx.abrirAba(r.url);
        return { aberto: true, modo: "nova_aba", protocolo: r.protocolo, ...(r.documento ? { documento: r.documento } : {}) };
      }
      return { aberto: true, modo: "visualizador", protocolo: r.protocolo, ...(r.documento ? { documento: r.documento } : {}) };
    },
  }),

  definirTool({
    nome: "blocos_listar",
    descricao:
      "Lista blocos de assinatura ou internos da unidade (n\u00FAmero, estado, geradora, destino, grupo e descri\u00E7\u00E3o).",
    parametros: s.objeto({
      "tipo?": s.texto({ enum: ["assinatura", "interno"], descricao: "Padr\u00E3o: assinatura." }),
      "filtro?": s.texto({ descricao: "Filtra por n\u00FAmero, descri\u00E7\u00E3o, estado ou grupo." }),
      "concluidos?": s.booleano({ descricao: "Inclui conclu\u00EDdos." }),
    }),
    efeito: "leitura",
    rotulo: (a) => `Listar blocos de ${a.tipo === "interno" ? "processos" : "assinatura"}`,
    executar: (a, ctx) => ctx.sei("blocos.listar", a),
  }),

  definirTool({
    nome: "bloco_conteudo",
    descricao:
      "Lista itens de um bloco (documentos e signat\u00E1rios em assinatura; processos em interno). Somente leitura.",
    parametros: s.objeto({
      bloco: s.texto({ descricao: "N\u00FAmero do bloco." }),
      "tipo?": s.texto({ enum: ["assinatura", "interno"] }),
    }),
    efeito: "leitura",
    rotulo: (a) => `Conte\u00FAdo do bloco ${a.bloco}`,
    executar: (a, ctx) => ctx.sei("bloco.conteudo", a),
  }),

  definirTool({
    nome: "bloco_incluir",
    descricao: "Inclui documentos em bloco de assinatura (ignora duplicados). Com disponibilizar=true, envia às unidades cadastradas.",
    parametros: s.objeto({
      bloco: s.texto({ descricao: "N\u00FAmero do bloco de assinatura." }),
      documentos: DOCUMENTOS,
      "disponibilizar?": s.booleano({ descricao: "Disponibilizar ap\u00F3s incluir." }),
    }),
    efeito: "escrita",
    rotulo: (a) => `Incluir ${qtd((a.documentos as string[]).length, "documento", "documentos")} no bloco ${a.bloco}`,
    previsualizar: (a, ctx) => previaBloco(ctx, "bloco.incluir", { ...a, aplicar: false }),
    executar: (a, ctx) => ctx.sei("bloco.incluir", { ...a, aplicar: true }),
  }),

  definirTool({
    nome: "bloco_retirar",
    descricao:
      "Retira documentos de um bloco de assinatura (ou processos de um bloco interno). N\u00E3o apaga nada do processo: s\u00F3 tira do bloco.",
    parametros: s.objeto({
      bloco: s.texto({ descricao: "N\u00FAmero do bloco." }),
      itens: s.lista(s.texto(), { descricao: "N\u00BA SEI dos documentos (bloco de assinatura) ou protocolos (bloco interno)." }),
    }),
    efeito: "escrita",
    rotulo: (a) => `Retirar ${qtd((a.itens as string[]).length, "item", "itens")} do bloco ${a.bloco}`,
    previsualizar: (a, ctx) => previaBloco(ctx, "bloco.retirar", { ...a, aplicar: false }),
    executar: (a, ctx) => ctx.sei("bloco.retirar", { ...a, aplicar: true }),
  }),

  definirTool({
    nome: "bloco_criar",
    descricao:
      "Cria bloco de assinatura ou interno na unidade. Unidades de destino valem s\u00F3 para bloco de assinatura.",
    parametros: s.objeto({
      "exigir_descricao_livre?": s.booleano(),
      descricao: s.texto({ descricao: "Descri\u00E7\u00E3o do bloco." }),
      "tipo?": s.texto({ enum: ["assinatura", "interno"] }),
      "unidades?": s.lista(s.texto(), { descricao: "Siglas de destino." }),
      "grupo?": s.texto(),
    }),
    efeito: "escrita",
    rotulo: (a) => `Criar bloco ${a.tipo === "interno" ? "interno" : "de assinatura"}: ${a.descricao}`,
    previsualizar: (a, ctx) => previaBloco(ctx, "bloco.criar", { ...a, aplicar: false }),
    executar: (a, ctx) => ctx.sei("bloco.criar", { ...a, aplicar: true }),
  }),

  definirTool({
    nome: "bloco_disponibilizar",
    descricao:
      "Disponibiliza bloco de assinatura gerado para suas unidades cadastradas. Use bloco_concluir para fechar depois.",
    parametros: s.objeto({ "documentos_previstos?": DOCUMENTOS, "unidades_previstas?": s.lista(s.texto(), { min: 1 }), bloco: s.texto({ descricao: "N\u00FAmero do bloco." }) }),
    efeito: "escrita",
    rotulo: (a) => `Disponibilizar o bloco ${a.bloco}`,
    previsualizar: (a, ctx) => previaBloco(ctx, "bloco.mudar", { ...a, acao: "disponibilizar", aplicar: false }),
    executar: (a, ctx) => ctx.sei("bloco.mudar", { ...a, acao: "disponibilizar", aplicar: true }),
  }),

  definirTool({
    nome: "bloco_cancelar_disponibilizacao",
    descricao: "Cancela a disponibiliza\u00E7\u00E3o de um bloco, trazendo-o de volta para a unidade que o gerou.",
    parametros: s.objeto({ bloco: s.texto({ descricao: "N\u00FAmero do bloco." }) }),
    efeito: "escrita",
    rotulo: (a) => `Cancelar a disponibiliza\u00E7\u00E3o do bloco ${a.bloco}`,
    previsualizar: (a, ctx) => previaBloco(ctx, "bloco.mudar", { ...a, acao: "cancelar", aplicar: false }),
    executar: (a, ctx) => ctx.sei("bloco.mudar", { ...a, acao: "cancelar", aplicar: true }),
  }),

  definirTool({
    nome: "bloco_retornar",
    descricao: "Devolve \u00E0 unidade de origem um bloco que foi disponibilizado para a sua unidade.",
    parametros: s.objeto({ bloco: s.texto({ descricao: "N\u00FAmero do bloco." }) }),
    efeito: "escrita",
    rotulo: (a) => `Retornar o bloco ${a.bloco}`,
    previsualizar: (a, ctx) => previaBloco(ctx, "bloco.mudar", { ...a, acao: "retornar", aplicar: false }),
    executar: (a, ctx) => ctx.sei("bloco.mudar", { ...a, acao: "retornar", aplicar: true }),
  }),

  definirTool({
    nome: "bloco_concluir",
    descricao: "Conclui um bloco (assinatura ou interno). Bloco conclu\u00EDdo sai da lista de trabalho da unidade e pode ser reaberto.",
    parametros: s.objeto({ bloco: s.texto({ descricao: "N\u00FAmero do bloco." }) }),
    efeito: "escrita",
    rotulo: (a) => `Concluir o bloco ${a.bloco}`,
    previsualizar: (a, ctx) => previaBloco(ctx, "bloco.mudar", { ...a, acao: "concluir", aplicar: false }),
    executar: (a, ctx) => ctx.sei("bloco.mudar", { ...a, acao: "concluir", aplicar: true }),
  }),

  definirTool({
    nome: "bloco_reabrir",
    descricao:
      "Reabre bloco conclu\u00EDdo para o estado gerado, permitindo novamente inclus\u00E3o, assinatura e disponibiliza\u00E7\u00E3o.",
    parametros: s.objeto({ bloco: s.texto({ descricao: "N\u00FAmero do bloco." }) }),
    efeito: "escrita",
    rotulo: (a) => `Reabrir o bloco ${a.bloco}`,
    previsualizar: (a, ctx) => previaBloco(ctx, "bloco.mudar", { ...a, acao: "reabrir", aplicar: false }),
    executar: (a, ctx) => ctx.sei("bloco.mudar", { ...a, acao: "reabrir", aplicar: true }),
  }),

  definirTool({
    nome: "bloco_assinar",
    descricao:
      "Assina documentos pendentes de um bloco de assinatura (vazio = todos). Cargo e senha s\u00E3o pedidos no cart\u00E3o; nunca pe\u00E7a senha no chat.",
    parametros: s.objeto({
      bloco: s.texto({ descricao: "N\u00FAmero do bloco de assinatura." }),
      "documentos?": s.lista(s.texto(), { descricao: "N\u00BA SEI (vazio = todos pendentes)." }),
    }),
    efeito: "assinatura",
    rotulo: (a) => `Assinar o bloco ${a.bloco}`,
    previsualizar: (a, ctx) => previaBloco(ctx, "bloco.assinar", { ...a, aplicar: false }),
    executar: (a, ctx) => ctx.sei("bloco.assinar", { ...a, aplicar: true, ...(ctx.assinatura ?? {}) }),
  }),

  definirTool({
    nome: "processos_listar",
    descricao:
      "Lista, filtra (multi-termo, marcador, anota\u00E7\u00E3o), agrupa e conta processos na caixa da unidade. Sigilosos s\u00F3 pelo n\u00FAmero.",
    parametros: s.objeto({
      "filtro?": s.texto(),
      "marcador?": s.texto(),
      "anotacao?": s.texto(),
      "grupo?": s.texto({ enum: ["recebidos", "gerados"] }),
      "atribuido_a?": s.texto(),
      "apenas_novos?": s.booleano(),
      "agrupar_por?": s.texto({ enum: ["tipo", "atribuido", "marcador", "grupo"] }),
      "limite?": s.inteiro({ min: 1, max: 500 }),
      "pagina?": s.inteiro({ min: 1 }),
      "atualizar?": s.booleano(),
    }),
    efeito: "leitura",
    rotulo: () => "Listar processos da unidade",
    executar: async (a, ctx) => {
      let cache = ctx.estado?.cacheCaixa ?? null;
      const escopoHash = ctx.escopoAtual ? await ctx.escopoAtual(ctx.sinal).catch(() => null) : null;
      if (!cache || a.atualizar === true || a.apenas_novos === true) {
        cache = { quando: Date.now(), dados: await ctx.sei("caixa.listar", {}) };
        if (ctx.estado) ctx.estado.cacheCaixa = cache;
        if (escopoHash && ctx.indice) {
          await ctx.indice.registrar(escopoHash, alimentarIndiceDaCaixa(cache.dados.processos), "caixa");
        }
      }
      const norm = (x: unknown) => String(x ?? "").normalize("NFD").replace(/[\u0300-\u036F]/g, "").toLowerCase();
      let lista = cache.dados.processos;
      if (a.grupo) lista = lista.filter((p) => p.grupo === a.grupo);
      if (a.apenas_novos) lista = lista.filter((p) => p.novo);
      if (a.atribuido_a) lista = lista.filter((p) => (a.atribuido_a === "-" ? !p.atribuido : norm(p.atribuido) === norm(a.atribuido_a)));
      if (a.filtro || a.marcador || a.anotacao) {
        const idxLista = escopoHash && ctx.indice ? await ctx.indice.listar(escopoHash).catch(() => []) : [];
        const idxMapa = new Map(idxLista.map((e) => [e.protocolo, e]));
        const apelidos = escopoHash && ctx.apelidos ? await ctx.apelidos.lerRegras(escopoHash).catch(() => []) : [];
        lista = filtrarProcessosDaCaixaMultiTermo(
          lista,
          {
            filtro: a.filtro ? String(a.filtro) : undefined,
            marcador: a.marcador ? String(a.marcador) : undefined,
            anotacao: a.anotacao ? String(a.anotacao) : undefined,
          },
          idxMapa,
          apelidos,
        );
      }
      const completos = cache.dados.completa !== false && cache.dados.total === cache.dados.processos.length;
      const cobertura = { filtro_ativo: cache.dados.filtro ?? null, total_fonte: cache.dados.total, lidos: cache.dados.processos.length,
        consultado_em: new Date(cache.quando).toISOString(),
        estado_leitura: completos ? (lista.length ? "concluida" : "sem_resultado") : "parcial" };
      if (a.agrupar_por) {
        const cont = new Map<string, number>();
        for (const p of lista) {
          const chaves =
            a.agrupar_por === "marcador"
              ? ((p.sinais as string[]) ?? []).filter((x) => x.startsWith("Marcador")).map((x) => x.replace(/^Marcador \/ /, "")) || []
              : [String((a.agrupar_por === "atribuido" ? p.atribuido : a.agrupar_por === "grupo" ? p.grupo : p.tipo) || "(nenhum)")];
          for (const k of chaves.length ? chaves : ["(nenhum)"]) cont.set(k, (cont.get(k) ?? 0) + 1);
        }
        return { ...cobertura, total: lista.length, grupos: [...cont].sort((x, y) => y[1] - x[1]).map(([nome, quantidade]) => ({ nome, quantidade })) };
      }
      const limite = Number(a.limite ?? 100);
      const pagina = Number(a.pagina ?? 1);
      return { ...cobertura, total: lista.length, pagina, paginas: Math.ceil(lista.length / limite), processos: lista.slice((pagina - 1) * limite, pagina * limite) };
    },
  }),

  definirTool({
    nome: "processos_pesquisar",
    descricao:
      "Pesquisa no SEI em todo o \u00F3rg\u00E3o por palavras-chave, tipo, n\u00FAmero ou per\u00EDodo (dd/mm/aaaa). Use com_trecho=true para trechos (pede consentimento se restrito).",
    parametros: s.objeto({
      "texto?": s.texto({ descricao: "Palavras-chave (e, ou, n\u00E3o, aspas)." }),
      "em?": s.texto({ enum: ["processos", "documentos"] }),
      "especificacao?": s.texto(),
      "tipo_processo?": s.texto(),
      "tipo_documento?": s.texto(),
      "numero_documento?": s.texto(),
      "data_inicio?": s.texto(),
      "data_fim?": s.texto(),
      "limite?": s.inteiro({ min: 1, max: 200 }),
      "inicio?": s.inteiro({ min: 0 }),
      "tramitado_na_unidade?": s.booleano(),
      "com_trecho?": s.booleano(),
    }),
    efeito: "leitura",
    rotulo: (a) => `Pesquisar no SEI${a.texto ? `: ${a.texto}` : ""}`,
    executar: async (a, ctx) => {
      const r = await ctx.sei<{ total: number; resultados: Array<Record<string, unknown>> }>("pesquisar", a);
      if (!r || !Array.isArray(r.resultados) || !Number.isFinite(r.total) || r.total < r.resultados.length) throw new Error("O SEI não confirmou o total ou os resultados da consulta.");
      const comTrecho = a.com_trecho === true && (await ctx.consentirRestrito("Trechos de documentos nos resultados da pesquisa"));
      const fim = Number(a.inicio ?? 0) + r.resultados.length;
      const inicio = Number(a.inicio ?? 0);
      const estado_leitura = inicio > 0 || fim < r.total ? "parcial" : r.resultados.length ? "concluida" : "sem_resultado";
      return { estado_leitura, total: r.total, recuperados: r.resultados.length, proximo_inicio: r.resultados.length && fim < r.total ? fim : null, resultados: r.resultados.map(({ trecho, ...x }) => (comTrecho ? { ...x, trecho } : x)) };
    },
  }),

  definirTool({
    nome: "processo_consultar",
    descricao:
      "Consulta metadados do processo (tipo, especifica\u00E7\u00E3o, assuntos, interessados, n\u00EDvel, marcadores e editavel).",
    parametros: s.objeto({ processo: PROCESSO }),
    efeito: "leitura",
    rotulo: (a) => `Consultar ${a.processo}`,
    executar: async (a, ctx) => {
      const p = await ctx.sei<{
        protocolo?: string;
        tipo?: string;
        especificacao?: string;
        interessados: string[];
        assuntos?: string[];
        observacoes?: string;
        observacao?: string;
        nivel?: string;
        marcadores?: Array<{ nome?: string } | string>;
      }>("processo.consultar", a);
      if (ctx.indice && ctx.escopoAtual) {
        const eh = await ctx.escopoAtual(ctx.sinal).catch(() => null);
        if (eh) {
          await ctx.indice.registrar(
            eh,
            [
              {
                protocolo: p.protocolo || String(a.processo),
                tipo: p.tipo,
                especificacao: p.especificacao,
                interessados: p.interessados,
                assuntos: p.assuntos,
                observacao: p.observacoes ?? p.observacao,
                nivel: p.nivel,
                marcadores: (p.marcadores ?? []).map((m) => (typeof m === "string" ? m : String(m?.nome ?? ""))).filter(Boolean),
              },
            ],
            "consulta",
          );
        }
      }
      ctx.pessoasVistas(p.interessados ?? []);
      // Especificação, interessado e anotação são texto livre digitado por
      // gente — inclusive por quem protocola de fora. Mesma marcação do
      // conteúdo dos documentos (ver seguranca/injecao.ts).
      const varrido = varrerCamposLivres(p);
      if (varrido.achados.length) ctx.registrarAchados(String(a.processo), varrido.achados);
      return varrido.valor;
    },
  }),

  definirTool({
    nome: "processo_historico",
    descricao:
      "Lista andamentos do processo (mais recentes primeiro): resumido (padr\u00E3o), completo (unidade) ou total (todas as unidades).",
    parametros: s.objeto({
      processo: PROCESSO,
      "tipo?": s.texto({ enum: ["resumido", "completo", "total"] }),
      "limite?": s.inteiro({ min: 1, max: 1000 }),
      "filtro?": s.texto({ descricao: "Texto na descri\u00E7\u00E3o." }),
    }),
    efeito: "leitura",
    rotulo: (a) => `Hist\u00F3rico de ${a.processo}`,
    executar: async (a, ctx) => {
      const r = await ctx.sei<{ protocolo: string; total: number; andamentos: Array<{ descricao: string }> }>("processo.historico", a);
      if (!a.filtro) return r;
      const f = String(a.filtro).toLowerCase();
      return { ...r, andamentos: r.andamentos.filter((x) => x.descricao.toLowerCase().includes(f)) };
    },
  }),

  definirTool({
    nome: "documentos_listar",
    descricao:
      "Lista a \u00E1rvore completa de documentos do processo (n\u00BA SEI, t\u00EDtulo, formato, n\u00EDvel e assinaturas). Use antes de ler ou alterar.",
    parametros: s.objeto({
      processo: PROCESSO,
      "filtro?": s.texto({ descricao: "Parte do t\u00EDtulo." }),
      "nivel?": s.texto({ enum: ["publico", "restrito"] }),
      "assinado?": s.booleano(),
    }),
    efeito: "leitura",
    rotulo: (a) => `Documentos de ${a.processo}`,
    executar: async (a, ctx) => {
      const r = await ctx.sei<{ protocolo?: string; tipo?: string; nivel?: string; documentos: Array<Record<string, unknown>> }>("processo.arvore", { processo: a.processo });
      if (ctx.indice && ctx.escopoAtual) {
        const eh = await ctx.escopoAtual(ctx.sinal).catch(() => null);
        if (eh) {
          await ctx.indice.registrar(
            eh,
            [
              {
                protocolo: r.protocolo || String(a.processo),
                tipo: r.tipo,
                nivel: r.nivel,
                documentosResumo: (r.documentos ?? []).map((d) => ({
                  numero: String(d.numero ?? ""),
                  titulo: String(d.titulo ?? ""),
                  unidade: d.unidade ? String(d.unidade) : undefined,
                  nivel: d.nivel ? String(d.nivel) : undefined,
                })),
              },
            ],
            "arvore",
          );
        }
      }
      const norm = (x: unknown) => String(x ?? "").normalize("NFD").replace(/[\u0300-\u036F]/g, "").toLowerCase();
      let docs = r.documentos;
      if (a.filtro) docs = docs.filter((d) => norm(d.titulo).includes(norm(a.filtro)));
      if (a.nivel) docs = docs.filter((d) => d.nivel === a.nivel);
      if (a.assinado !== undefined) docs = docs.filter((d) => Boolean(d.assinado) === a.assinado);
      return { ...r, documentos: docs, filtrados: docs.length };
    },
  }),

  definirTool({
    nome: "documento_ler",
    descricao:
      "L\u00EA texto de documentos internos ou PDF com texto (restrito pede consentimento; PDF digitalizado volta marcado). Use inicio para continuar.",
    parametros: s.objeto({
      documentos: s.lista(s.texto(), { min: 1, max: 20, descricao: "N\u00BA SEI." }),
      "inicio?": s.inteiro({ min: 0 }),
      "tamanho?": s.inteiro({ min: 500, max: 60000 }),
    }),
    efeito: "leitura",
    rotulo: (a) => `Ler ${qtd((a.documentos as string[]).length, "documento", "documentos")}`,
    executar: async (a, ctx) => {
      const inicio = Number(a.inicio ?? 0);
      const tamanho = Number(a.tamanho ?? 12000);
      const saida = [];
      for (const numero of a.documentos as string[]) {
        try {
          const meta = await ctx.sei<Record<string, unknown>>("documento.ler", { numero, somenteMetadados: true });
          if (meta.nivel === "restrito" && !(await ctx.consentirRestrito(`Documento ${meta.numero} (${meta.titulo}), processo ${meta.processo}`))) {
            saida.push({ ...meta, erro: "Conte\u00FAdo restrito: o usu\u00E1rio n\u00E3o autorizou o envio ao modelo nesta conversa.", codigo: "CONTEUDO_RESTRITO_NAO_AUTORIZADO" });
            continue;
          }
          const r = await ctx.sei<Record<string, unknown> & { conteudo: { forma: string; texto?: string; base64?: string; tipo?: string; ocultos?: Array<{ texto: string; motivo: string }> } }>("documento.ler", { numero, marcarImagens: true });
          let texto = r.conteudo.texto ?? "";
          if (r.conteudo.forma === "arquivo" && r.conteudo.tipo === "application/pdf" && r.conteudo.base64) texto = await extrairTextoPdf(r.conteudo.base64);
          else if (r.conteudo.forma === "arquivo" && /^image\//i.test(r.conteudo.tipo ?? "")) texto = '[arquivo de imagem; para ver: ver_imagem figura "arquivo"]';
          else if (r.conteudo.forma === "arquivo") texto = `[arquivo ${r.conteudo.tipo}: sem extra\u00E7\u00E3o de texto nesta vers\u00E3o]`;
          else if (r.conteudo.forma === "grande") texto = "[arquivo grande demais para ler]";
          const { conteudo: _c, ...m } = r;
          // O conteúdo do documento é DADO. Aqui ele é varrido (instrução
          // dirigida a IA, marcador de papel, caractere invisível, texto que o
          // HTML escondia), marcado sem ser apagado e posto dentro do envelope
          // da conversa, de onde não consegue se passar por instrução.
          const pedaco = texto.slice(inicio, inicio + tamanho);
          const varrido = varrer(pedaco, { ocultos: r.conteudo.ocultos });
          if (varrido.achados.length) ctx.registrarAchados(String(m.numero ?? numero), varrido.achados);
          saida.push({
            ...m,
            total_caracteres: texto.length,
            inicio,
            texto: envelopar(String(m.numero ?? numero), varrido.texto, ctx.nonce),
            ...(varrido.achados.length ? { integridade: resumoDosAchados(varrido.achados) } : {}),
            ...(inicio + tamanho < texto.length ? { continua_em: inicio + tamanho } : {}),
          });
        } catch (e) {
          const x = e as { message?: string; codigo?: string };
          saida.push({ numero, erro: x.message, codigo: x.codigo });
        }
      }
      return saida;
    },
  }),

  definirTool({
    nome: "editor_ler",
    descricao:
      "L\u00EA o texto atual e a sele\u00E7\u00E3o da janela do editor do SEI aberta agora (inclusive n\u00E3o salvo).",
    parametros: s.objeto({ "numero?": s.texto({ descricao: "N\u00BA SEI (opcional com 1 editor)." }), "secao?": s.texto() }),
    efeito: "leitura",
    rotulo: () => "Ler o editor aberto",
    executar: async (a, ctx) => {
      const alvo = await editorAlvo(a, ctx);
      if (alvo.nivel === "restrito" && !(await ctx.consentirRestrito(`Documento ${alvo.numero} aberto no editor`))) {
        return { erro: "Conte\u00FAdo restrito: o usu\u00E1rio n\u00E3o autorizou o envio ao modelo nesta conversa.", codigo: "CONTEUDO_RESTRITO_NAO_AUTORIZADO" };
      }
      const r = await ctx.sei<{ editor: string; secao: string; html: string; selecao: string }>("editor.ler", { numero: alvo.numero, secao: a.secao });
      const texto = r.html.replace(/<\/(p|div|li|tr|h\d)>/gi, "\n").replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/\n{3,}/g, "\n\n").trim();
      // O documento aberto no editor também é conteúdo: pode ter vindo de fora
      // (cópia de petição, texto colado) com instrução escondida dentro.
      const varrido = varrer(texto);
      if (varrido.achados.length) ctx.registrarAchados(alvo.numero, varrido.achados);
      return {
        numero: alvo.numero,
        secao: r.secao,
        texto: envelopar(alvo.numero, varrido.texto, ctx.nonce),
        html: r.html.slice(0, 20000),
        selecionado: r.selecao,
        ...(varrido.achados.length ? { integridade: resumoDosAchados(varrido.achados) } : {}),
      };
    },
  }),

  definirTool({
    nome: "editor_escrever",
    descricao:
      "Insere HTML (com estilos do SEI) no editor aberto sem salvar: modo cursor, fim ou substituir.",
    parametros: s.objeto({
      html: s.texto({ min: 1 }),
      "modo?": s.texto({ enum: ["cursor", "fim", "substituir"] }),
      "numero?": s.texto(),
      "secao?": s.texto(),
    }),
    efeito: "escrita",
    rotulo: (a) => `Escrever no editor (${a.modo ?? "cursor"})`,
    previsualizar: async (a, ctx) => {
      try {
        const alvo = await editorAlvo(a, ctx);
        const texto = String(a.html).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
        return [{ alvo: alvo.numero, mudancas: [{ campo: `Editor aberto (${a.modo ?? "cursor"}, sem salvar)`, antes: "", depois: texto.slice(0, 500) }], resumo: "" }];
      } catch (e) {
        return [{ alvo: String(a.numero ?? "editor"), mudancas: [], resumo: "", erro: (e as Error).message }];
      }
    },
    executar: async (a, ctx) => {
      const alvo = await editorAlvo(a, ctx);
      const r = await ctx.sei<{ resultado: string }>("editor.escrever", { numero: alvo.numero, html: a.html, modo: a.modo ?? "cursor", secao: a.secao });
      return { numero: alvo.numero, ok: true, resultado: r.resultado, aviso: "O texto est\u00E1 no editor, ainda N\u00C3O salvo. O usu\u00E1rio salva quando quiser." };
    },
  }),

  // ---------------------------------------------------------------- escrita

  escritaEmLote({
    nome: "processo_alterar",
    descricao:
      "Altera metadados de processos abertos (especifica\u00E7\u00E3o, tipo, n\u00EDvel e observa\u00E7\u00F5es). Restrito exige hip\u00F3tese legal.",
    parametros: s.objeto({
      processos: PROCESSOS,
      "especificacao?": s.texto({ max: 100 }),
      "tipo?": s.texto({ descricao: "Ver sei_opcoes." }),
      "nivel?": NIVEL,
      "hipotese?": s.texto({ descricao: "Obrigat\u00F3ria se restrito (ver sei_opcoes)." }),
      "observacoes?": s.texto(),
    }),
    op: "processo.alterar",
    alvos: (a) => a.processos as string[],
    argsOp: (a, alvo) => {
      const { processos: _p, ...alteracao } = a;
      return { processo: alvo, alteracao };
    },
    rotulo: (a) => `Alterar ${qtd((a.processos as string[]).length, "processo", "processos")}`,
  }),

  escritaEmLote({
    nome: "processo_marcador",
    descricao:
      "Aplica, atualiza ou remove (remover=true) marcador da unidade (ver sei_opcoes lista=marcadores). Prazo: 'At\u00E9 DD/MM/AAAA'.",
    parametros: s.objeto({ processos: PROCESSOS, marcador: s.texto(), "texto?": s.texto({ max: 250 }), "remover?": s.booleano() }),
    op: "processo.marcador",
    alvos: (a) => a.processos as string[],
    argsOp: (a, alvo) => ({ processo: alvo, marcador: a.marcador, texto: a.texto, remover: a.remover }),
    rotulo: (a) => `${a.remover ? "Remover" : "Aplicar"} marcador "${a.marcador}" em ${qtd((a.processos as string[]).length, "processo", "processos")}`,
  }),

  escritaEmLote({
    nome: "processo_anotacao",
    descricao: "Define a anota\u00E7\u00E3o da unidade em processos (substitui a atual). Texto vazio remove a anota\u00E7\u00E3o. At\u00E9 500 caracteres.",
    parametros: s.objeto({ processos: PROCESSOS, texto: s.texto({ max: 500 }), "prioridade?": s.booleano() }),
    op: "processo.anotacao",
    alvos: (a) => a.processos as string[],
    argsOp: (a, alvo) => ({ processo: alvo, texto: a.texto, prioridade: a.prioridade }),
    rotulo: (a) => `${a.texto ? "Anotar" : "Remover anota\u00E7\u00E3o de"} ${qtd((a.processos as string[]).length, "processo", "processos")}`,
  }),

  escritaEmLote({
    nome: "processo_andamento",
    descricao: "Registra um andamento ('Atualizar Andamento') no hist\u00F3rico de processos. Fica permanente no hist\u00F3rico.",
    parametros: s.objeto({ processos: PROCESSOS, texto: s.texto({ min: 3, max: 4000 }) }),
    op: "processo.andamento",
    alvos: (a) => a.processos as string[],
    argsOp: (a, alvo) => ({ processo: alvo, texto: a.texto }),
    rotulo: (a) => `Registrar andamento em ${qtd((a.processos as string[]).length, "processo", "processos")}`,
  }),

  escritaEmLote({
    nome: "processo_atribuir",
    descricao: "Atribui processos a um usu\u00E1rio da unidade (sigla, nome ou parte do nome; ver sei_opcoes lista=usuarios). Sem 'usuario', remove a atribui\u00E7\u00E3o.",
    parametros: s.objeto({ processos: PROCESSOS, "usuario?": s.texto() }),
    op: "processo.atribuir",
    alvos: (a) => a.processos as string[],
    argsOp: (a, alvo) => ({ processo: alvo, usuario: a.usuario ?? null }),
    rotulo: (a) => (a.usuario ? `Atribuir ${qtd((a.processos as string[]).length, "processo", "processos")} a ${a.usuario}` : `Remover atribui\u00E7\u00E3o de ${qtd((a.processos as string[]).length, "processo", "processos")}`),
  }),

  escritaEmLote({
    nome: "processo_acompanhamento",
    descricao: "Inclui processos no acompanhamento especial da unidade (ou altera grupo/observa\u00E7\u00E3o se j\u00E1 estiverem).",
    parametros: s.objeto({ processos: PROCESSOS, "grupo?": s.texto(), "observacao?": s.texto({ max: 500 }) }),
    op: "processo.acompanhamento",
    alvos: (a) => a.processos as string[],
    argsOp: (a, alvo) => ({ processo: alvo, grupo: a.grupo, observacao: a.observacao }),
    rotulo: (a) => `Acompanhamento especial em ${qtd((a.processos as string[]).length, "processo", "processos")}`,
  }),

  escritaEmLote({
    nome: "processo_concluir",
    descricao:
      "Conclui processos na unidade (revers\u00EDvel com processo_reabrir). Opcional: reabrir_em (dd/mm/aaaa ou dias).",
    parametros: s.objeto({ processos: PROCESSOS, "reabrir_em?": s.texto({ descricao: "dd/mm/aaaa ou n\u00FAmero de dias." }) }),
    op: "processo.concluir",
    alvos: (a) => a.processos as string[],
    argsOp: (a, alvo) => ({ processo: alvo, reabrir_em: a.reabrir_em }),
    rotulo: (a) => `Concluir ${qtd((a.processos as string[]).length, "processo", "processos")}`,
  }),

  escritaEmLote({
    nome: "processo_reabrir",
    descricao: "Reabre na unidade processos conclu\u00EDdos que tramitaram por ela.",
    parametros: s.objeto({ processos: PROCESSOS }),
    op: "processo.reabrir",
    alvos: (a) => a.processos as string[],
    argsOp: (_a, alvo) => ({ processo: alvo }),
    rotulo: (a) => `Reabrir ${qtd((a.processos as string[]).length, "processo", "processos")}`,
  }),

  escritaEmLote({
    nome: "processo_enviar",
    descricao:
      "Tramita processos para siglas exatas de destino (se amb\u00EDgua, pergunte ao usu\u00E1rio). Irrevers\u00EDvel para a unidade.",
    parametros: s.objeto({
      processos: PROCESSOS,
      unidades: s.lista(s.texto({ descricao: "Sigla da unidade de destino." }), { min: 1, max: 20 }),
      "manter_aberto?": s.booleano(),
      "remover_anotacao?": s.booleano(),
      "enviar_email?": s.booleano(),
      "retorno_em?": s.texto({ descricao: "dd/mm/aaaa ou n\u00FAmero de dias." }),
    }),
    op: "processo.enviar",
    efeito: "irreversivel",
    alvos: (a) => a.processos as string[],
    argsOp: (a, alvo) => ({ processo: alvo, unidades: a.unidades, manter_aberto: a.manter_aberto, remover_anotacao: a.remover_anotacao, enviar_email: a.enviar_email, retorno_em: a.retorno_em }),
    rotulo: (a) => `Enviar ${qtd((a.processos as string[]).length, "processo", "processos")} para ${(a.unidades as string[]).join(", ")}`,
  }),

  escritaEmLote({
    nome: "documento_assinar",
    descricao:
      "Assina documentos (ignora j\u00E1 assinados). Cargo e senha s\u00E3o pedidos no cart\u00E3o de aprova\u00E7\u00E3o; nunca pe\u00E7a senha na conversa.",
    parametros: s.objeto({ documentos: DOCUMENTOS }),
    op: "documento.assinar",
    efeito: "assinatura",
    alvos: (a) => a.documentos as string[],
    argsOp: (_a, alvo, ctx) => ({ numero: alvo, cargo: ctx.assinatura?.cargo, senha: ctx.assinatura?.senha }),
    rotulo: (a) => `Assinar ${qtd((a.documentos as string[]).length, "documento", "documentos")}`,
  }),

  escritaEmLote({
    nome: "documento_excluir",
    descricao:
      "Exclui documentos ainda exclu\u00EDveis no SEI (se j\u00E1 tramitado, use documento_cancelar). Irrevers\u00EDvel.",
    parametros: s.objeto({ documentos: DOCUMENTOS }),
    op: "documento.excluir",
    efeito: "irreversivel",
    alvos: (a) => a.documentos as string[],
    argsOp: (_a, alvo) => ({ numero: alvo }),
    rotulo: (a) => `Excluir ${qtd((a.documentos as string[]).length, "documento", "documentos")}`,
  }),

  escritaEmLote({
    nome: "documento_cancelar",
    descricao:
      "Cancela documentos com motivo quando o SEI n\u00E3o permite mais excluir. Irrevers\u00EDvel.",
    parametros: s.objeto({ documentos: DOCUMENTOS, motivo: s.texto({ min: 3, max: 500 }) }),
    op: "documento.cancelar",
    efeito: "irreversivel",
    alvos: (a) => a.documentos as string[],
    argsOp: (a, alvo) => ({ numero: alvo, motivo: a.motivo }),
    rotulo: (a) => `Cancelar ${qtd((a.documentos as string[]).length, "documento", "documentos")}`,
  }),

  escritaEmLote({
    nome: "documento_cancelar_assinatura",
    descricao:
      "Cancela assinaturas de documentos internos edit\u00E1veis (use antes de documento_editar em assinado). Irrevers\u00EDvel.",
    parametros: s.objeto({ documentos: DOCUMENTOS }),
    op: "documento.cancelarAssinatura",
    efeito: "irreversivel",
    alvos: (a) => a.documentos as string[],
    argsOp: (_a, alvo) => ({ numero: alvo }),
    rotulo: (a) => `Cancelar assinaturas de ${qtd((a.documentos as string[]).length, "documento", "documentos")}`,
  }),

  escritaEmLote({
    nome: "documento_ciencia",
    descricao: "D\u00E1 ci\u00EAncia em documentos (fica no hist\u00F3rico). Para ci\u00EAncia no processo inteiro, informe o protocolo em 'processos'.",
    parametros: s.objeto({ "documentos?": s.lista(s.texto(), { max: 500 }), "processos?": s.lista(PROCESSO, { max: 500 }) }),
    op: "ciencia",
    alvos: (a) => [...((a.documentos as string[]) ?? []), ...((a.processos as string[]) ?? []).map((p) => `P:${p}`)],
    argsOp: (_a, alvo) => (alvo.startsWith("P:") ? { alvo: alvo.slice(2), processo: true } : { alvo }),
    rotulo: (a) => `Dar ci\u00EAncia em ${qtd(((a.documentos as string[]) ?? []).length + ((a.processos as string[]) ?? []).length, "item", "itens")}`,
  }),

  escritaEmLote({
    nome: "documento_alterar",
    descricao:
      "Altera metadados de documentos: descri\u00E7\u00E3o, n\u00EDvel de acesso (publico/restrito; restrito exige hip\u00F3tese legal). \u00C9 o 'alterar sigilo em lote'. N\u00E3o mexe no conte\u00FAdo.",
    parametros: s.objeto({ documentos: DOCUMENTOS, "descricao?": s.texto({ max: 250 }), "nivel?": NIVEL, "hipotese?": s.texto() }),
    op: "documento.alterar",
    alvos: (a) => a.documentos as string[],
    argsOp: (a, alvo) => {
      const { documentos: _d, ...alteracao } = a;
      return { numero: alvo, alteracao };
    },
    rotulo: (a) => `Alterar ${qtd((a.documentos as string[]).length, "documento", "documentos")}${a.nivel ? ` para ${a.nivel}` : ""}`,
  }),

  definirTool({
    nome: "documento_estilos",
    descricao:
      "Lista as classes de estilo válidas do editor neste documento/órgão. Use antes de documento_editar (documento_criar já devolve `estilos`).",
    parametros: s.objeto({ numero: s.texto({ descricao: "Nº SEI do documento." }) }),
    efeito: "leitura",
    rotulo: (a) => `Estilos disponíveis em ${String(a.numero)}`,
    executar: (a, ctx) => ctx.sei("documento.estilos", a),
  }),

  definirTool({
    nome: "documentos_similares",
    descricao:
      "Busca documentos do mesmo tipo no órgão para referência de estrutura (retorna lista; leia com documento_ler). Pergunte ao usuário antes de usar.",
    parametros: s.objeto({
      tipo_documento: s.texto({ descricao: "Tipo do documento." }),
      "tipo_processo?": s.texto(),
      "excluir_processo?": s.texto(),
      "limite?": s.inteiro({ min: 1, max: 20 }),
    }),
    efeito: "leitura",
    rotulo: (a) => `Procurar ${String(a.tipo_documento)} parecidos`,
    executar: (a, ctx) => ctx.sei("documentos.similares", a),
  }),

  definirTool({
    nome: "documento_criar",
    descricao:
      "Cria um ou mais documentos internos em processos abertos (nunca assina). Devolve n\u00BA SEI e `estilos` do editor para uso em documento_editar.",
    parametros: s.objeto({
      itens: s.lista(
        s.objeto({
          processo: PROCESSO,
          tipo: s.texto({ descricao: "Ver sei_opcoes lista=tipos_documento." }),
          "descricao?": s.texto({ max: 250 }),
          "numero?": s.texto(),
          "nome_arvore?": s.texto({ max: 50 }),
          "nivel?": NIVEL,
          "hipotese?": s.texto(),
          "conteudo_html?": s.texto({ descricao: "HTML com classes de documento_estilos; se ainda n\u00E3o consultou, deixe vazio e use documento_editar." }),
          "documento_modelo?": s.texto({ descricao: "N\u00BA SEI modelo." }),
          "texto_padrao?": s.texto(),
        }),
        { min: 1, max: 300 },
      ),
    }),
    efeito: "escrita",
    rotulo: (a) => `Criar ${qtd((a.itens as unknown[]).length, "documento", "documentos")}`,
    previsualizar: async (a, ctx) => {
      const itens = a.itens as Array<Args>;
      const out: PreviaItem[] = [];
      for (const it of itens) {
        try {
          const r = await ctx.sei<ResultadoEscrita>("documento.criar", { processo: it.processo, novo: novoDoc(it), aplicar: false });
          if (it.conteudo_html) r.mudancas.push({ campo: "Conte\u00FAdo", antes: "", depois: String(it.conteudo_html).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").slice(0, 300) });
          out.push({ alvo: r.alvo, mudancas: r.mudancas, resumo: r.resumo });
        } catch (e) {
          out.push({ alvo: String(it.processo), mudancas: [], resumo: "", erro: (e as Error).message });
        }
      }
      return out;
    },
    executar: async (a, ctx) => {
      const itens = a.itens as Array<Args>;
      const saida = [];
      for (const it of itens) {
        if (ctx.sinal.aborted) break;
        try {
          const r = await ctx.sei<ResultadoEscrita>("documento.criar", { processo: it.processo, novo: novoDoc(it), aplicar: true });
          const numero = r.dados?.numero ?? "";
          if (it.conteudo_html && numero) await ctx.sei("documento.editar", { numero, html: it.conteudo_html, aplicar: true });
          saida.push({ processo: it.processo, ok: true, numero, resumo: r.resumo });
        } catch (e) {
          const x = e as { message?: string; codigo?: string };
          saida.push({ processo: it.processo, erro: x.message, codigo: x.codigo });
        }
      }
      const pendentes = itens.length - saida.length;
      return { criados: saida.filter((x) => "ok" in x).length, ...(pendentes ? { pendentes } : {}), itens: saida };
    },
  }),

  escritaEmLote({
    nome: "documento_editar",
    descricao:
      "Substitui ou acrescenta HTML em documentos internos n\u00E3o assinados (recusa assinados e conte\u00FAdo em branco). Envie o texto inteiro com classes de documento_estilos.",
    parametros: s.objeto({
      documentos: DOCUMENTOS,
      conteudo_html: s.texto({ min: 1 }),
      "modo?": s.texto({ enum: ["substituir", "acrescentar"] }),
      "secao?": s.texto({ descricao: "T\u00EDtulo da se\u00E7\u00E3o, se n\u00E3o for o corpo do texto." }),
    }),
    op: "documento.editar",
    alvos: (a) => a.documentos as string[],
    argsOp: (a, alvo) => ({ numero: alvo, html: a.conteudo_html, modo: a.modo, secao: a.secao }),
    rotulo: (a) => `Editar conte\u00FAdo de ${qtd((a.documentos as string[]).length, "documento", "documentos")}`,
  }),
];

function novoDoc(it: Args) {
  return {
    tipo: it.tipo,
    descricao: it.descricao,
    numero: it.numero,
    nomeArvore: it.nome_arvore,
    nivel: it.nivel,
    hipotese: it.hipotese,
    documentoModelo: it.documento_modelo,
    textoPadrao: it.texto_padrao,
  };
}
