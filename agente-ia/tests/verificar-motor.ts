/**
 * Motor com provedor roteirizado: cada rodada do "modelo" é uma função que
 * olha o histórico e devolve texto ou chamadas de tool. Assim o teste cobre o
 * laço inteiro sem rede e sem aleatoriedade.
 */

import { reciboDoPlano, resumoRotinaComLeituras } from "../src/motor/resultado-plano";
import { diferencaBloco } from "../src/painel/monitor-blocos";
import { Pseudonimos } from "@nucleo/privacidade/anonimizar";
import { s, validar } from "../src/motor/esquema";
import { cortarSemPartir, finalSemPartir, Motor, resolverReferencias } from "../src/motor/motor";
import { promptSistema } from "../src/motor/prompt";
import { Acumulador } from "../src/motor/provedor";
import { definirTool, RegistroTools } from "../src/motor/tools";
import type { DecisaoPlano, InterfaceMotor, Mensagem, PlanoPrevisto, Provedor, RespostaLLM } from "../src/motor/tipos";
import { TOOLS_MOTOR } from "../src/tools/motor";
import { TOOLS_SEI } from "../src/tools/sei";
import { checar, secao } from "./util";

type Rodada = (historico: Mensagem[]) => RespostaLLM;

function provedor(rodadas: Rodada[], vistos: Mensagem[][]): Provedor {
  let i = 0;
  return {
    modelo: "teste",
    async conversar(p) {
      vistos.push(p.mensagens);
      const f = rodadas[i++];
      if (!f) return { texto: "fim", chamadas: [], fim: "stop" };
      return f(p.mensagens);
    },
  };
}

const chamada = (nome: string, args: unknown, id = nome) => ({ id, type: "function" as const, function: { name: nome, arguments: JSON.stringify(args) } });

function ui(decisao: Partial<DecisaoPlano> = { aprovado: true }): InterfaceMotor & { planos: PlanoPrevisto[]; avisos: string[] } {
  const planos: PlanoPrevisto[] = [];
  const avisos: string[] = [];
  return {
    planos,
    avisos,
    texto: () => undefined,
    fimDaResposta: () => undefined,
    toolIniciada: () => undefined,
    toolTerminada: () => undefined,
    aprovarPlano: async (p) => (planos.push(p), { aprovado: false, ...decisao }),
    progressoPlano: () => undefined,
    consentir: async () => true,
    perguntar: async () => "sim",
    tarefas: () => undefined,
    uso: () => undefined,
    aviso: (t) => avisos.push(t),
  };
}

/** Uma aba do SEI de mentira: guarda o que foi pedido. */
function seiFalso(log: Array<{ op: string; args: Record<string, unknown> }>) {
  return async (op: string, args: Record<string, unknown>) => {
    log.push({ op, args });
    if (op === "processo.consultar") return { protocolo: args.processo, tipo: "Contrato", interessados: ["Maria Aparecida Souza"], especificacao: "Contrato de Maria Aparecida Souza, CPF 529.982.247-25" };
    if (op === "processo.anotacao") return { alvo: args.processo, mudancas: [{ campo: "Anotação", antes: "", depois: args.texto }], resumo: "ok", aplicado: args.aplicar };
    if (op === "documento.criar") return { alvo: args.processo, mudancas: [], resumo: "criado", aplicado: args.aplicar, dados: { numero: "0200001" } };
    if (op === "documento.assinar") return { alvo: args.numero, mudancas: [{ campo: "Assinatura", antes: "", depois: "assinado" }], resumo: "assinado", aplicado: args.aplicar, dados: { cargos: "Analista|Chefe" } };
    if (op === "documento.editar") return { alvo: args.numero, mudancas: [], resumo: "editado", aplicado: true };
    return {};
  };
}

export async function verificarMotor(): Promise<void> {
  secao("esquema");
  const esq = s.objeto({ n: s.inteiro({ min: 1 }), "t?": s.texto({ enum: ["a", "b"] }), l: s.lista(s.texto()) });
  checar("coage numero e lista de um", JSON.stringify(validar(esq, { n: "3", l: "x" }).valor) === JSON.stringify({ n: 3, l: ["x"] }));
  checar("enum invalido e campo desconhecido", validar(esq, { n: 1, l: [], t: "z", w: 1 }).erros.length === 2, validar(esq, { n: 1, l: [], t: "z", w: 1 }).erros);
  checar("obrigatorio", validar(esq, { l: [] }).erros.some((e) => e.includes("args.n")));

  secao("sse");
  const acc = new Acumulador();
  acc.somar({ choices: [{ delta: { content: "Ol" } }] });
  acc.somar({ choices: [{ delta: { content: "á", tool_calls: [{ index: 0, id: "c1", function: { name: "processo_", arguments: '{"proc' } }] } }] });
  acc.somar({ choices: [{ delta: { tool_calls: [{ index: 0, function: { name: "consultar", arguments: 'esso":"1"}' } }] }, finish_reason: "tool_calls" }], usage: { prompt_tokens: 10, completion_tokens: 5, cost: 0.001 } });
  const r = acc.resposta();
  checar("junta texto e tool call fragmentados", r.texto === "Olá" && r.chamadas[0].function.name === "processo_consultar" && r.chamadas[0].function.arguments === '{"processo":"1"}');
  checar("uso e custo", r.uso?.custo === 0.001);

  secao("referencias");
  const res = [{ itens: [{ numero: "0200001" }] }];
  checar("valor inteiro", resolverReferencias<unknown>("$1.itens.0.numero", res) === "0200001");
  checar("interpolacao", resolverReferencias({ t: "Ver {$1.itens.0.numero}." }, res).t === "Ver 0200001.");

  const tools = new RegistroTools([...TOOLS_SEI, ...TOOLS_MOTOR]);

  secao("limite determinístico de buscas por pedido");
  {
    const log: string[] = [];
    const vistos: Mensagem[][] = [];
    const busca = definirTool({
      nome: "processos_pesquisar", descricao: "Pesquisa de teste", efeito: "leitura",
      parametros: s.objeto({ texto: s.texto(), "inicio?": s.inteiro({ min: 0 }) }),
      rotulo: () => "Buscar",
      executar: async (a) => { log.push(String(a.texto)); return { total: 1, resultados: ["teste"] }; },
    });
    const m = new Motor({
      tools: new RegistroTools([busca]), ui: ui(), sistema: () => "", privacidade: new Pseudonimos(), sei: async () => ({}),
      provedor: provedor([
        () => ({ texto: "", fim: "tool_calls", chamadas: [
          chamada("processos_pesquisar", { texto: "Top Rio" }, "b1"),
          chamada("processos_pesquisar", { texto: "Top Rio" }, "b2"),
          chamada("processos_pesquisar", { texto: "PDDE" }, "b3"),
        ] }),
        () => ({ texto: "", fim: "tool_calls", chamadas: [
          chamada("processos_pesquisar", { texto: "COMLURB" }, "b4"),
          chamada("processos_pesquisar", { texto: "outro tema" }, "b5"),
        ] }),
        () => ({ texto: "Resultados parciais.", chamadas: [], fim: "stop" }),
        () => ({ texto: "", fim: "tool_calls", chamadas: [chamada("processos_pesquisar", { texto: "Top Rio" }, "b6")] }),
      ], vistos),
    });
    await m.enviar("Pesquise.");
    checar("repetição idêntica e quarta busca não executam", log.join() === "Top Rio,PDDE,COMLURB", log);
    const respostas = m.mensagens().filter(x => x.role === "tool");
    checar("modelo recebe motivo de bloqueio sem inventar resultado", respostas.some(x => String(x.content).includes("repetida")) && respostas.some(x => String(x.content).includes("limite de buscas")), respostas);
    await m.enviar("Pesquise novamente.");
    checar("novo pedido reinicia o limite", log.join() === "Top Rio,PDDE,COMLURB,Top Rio", log);
  }

  secao("pesquisa parcial exige revisão humana antes de escrita");
  {
    const painel = ui({ aprovado: false });
    const log: Array<{ op: string; args: Record<string, unknown> }> = [];
    const fake = seiFalso(log);
    const m = new Motor({
      tools, ui: painel, sistema: () => "", privacidade: new Pseudonimos(),
      provedor: provedor([() => ({ texto: "", fim: "tool_calls", chamadas: [
        chamada("processos_pesquisar", { texto: "TOP RIO" }, "pesq"),
        chamada("processo_anotacao", { processos: ["000704.000001/2026-01"], texto: "conferir" }, "anotar"),
      ] })], []),
      sei: async (op, args) => op === "pesquisar" ? { total: 200, resultados: [{ protocolo: "000704.000001/2026-01" }] } : fake(op, args),
    });
    await m.enviar("Pesquise e anote.");
    checar("pesquisa parcial sinaliza revisão antes de aprovar o plano", painel.planos[0]?.exigeRevisaoBusca === true && Boolean(painel.planos[0]?.avisos?.length), painel.planos);
    checar("sem aprovação nenhuma escrita é aplicada", !log.some(x => x.args.aplicar === true), log);
  }

  secao("lote de blocos no motor");
  {
    const resultado = resumoRotinaComLeituras("Resposta do modelo", ["Leitura indisponível."]);
    checar("a rotina não registra sucesso se uma leitura não foi confirmada", !resultado.ok &&
      resultado.resumo.startsWith("Leitura indisponível."));
    checar("sem erro de ferramenta, mantém resposta e estado da rotina",
      resumoRotinaComLeituras("Nenhum resultado", []).ok);
  }
  {
    const gravacoes: string[] = [];
    const fechamentos: Array<[boolean,string]> = [];
    const vistos: Mensagem[][] = [];
    let recibo = "";
    const painel = ui({ aprovado: true, aoConcluir: (etapas) => { recibo = reciboDoPlano(etapas).texto; } });
    painel.toolTerminada = (_id, ok, detalhe) => { fechamentos.push([ok, detalhe]); };
    const m = new Motor({
      tools, ui: painel, sistema: () => "", privacidade: new Pseudonimos(),
      provedor: provedor([() => ({ texto: "", fim: "tool_calls", chamadas: [
        chamada("blocos_criar_lote", { assunto: "Termos", conjuntos: [{ documentos: ["101","102"] }],
          unidades: ["SME/CRE"], tamanho_bloco: 1, disponibilizar: true }),
      ] })], vistos),
      sei: async (op, args) => {
        if (op === "bloco.candidatos") return (args.documentos as string[]).map(numero => ({ numero, elegivel: true }));
        if (args.aplicar) gravacoes.push(op);
        if (op === "bloco.mudar" && args.aplicar) return {};
        return { alvo: "bloco 90", resumo: "confirmado", aplicado: args.aplicar,
          mudancas: [{campo: "Estado", antes: "", depois: "Gerado"}], dados: { bloco: "90" } };
      },
    });
    await m.enviar("Prepare os dois blocos.");
    checar("resposta vazia no envio interrompe o segundo bloco", gravacoes.join() === "bloco.criar,bloco.incluir,bloco.mudar" &&
      /Sem confirmação/i.test(recibo) && /2 de 6/.test(recibo), { gravacoes, recibo, fechamentos });
    const saida = vistos.flat().find(x => x.role === "tool");
    checar("o modelo recebe confirmação explícita da falha, não um objeto vazio", !!saida &&
      JSON.parse(String(saida.content)).passos[2].sem_confirmacao === true);
  }
  {
    const eventos: Array<[string, boolean, string]> = [];
    const painel = ui();
    painel.toolTerminada = (id, ok, detalhe) => { eventos.push([id, ok, detalhe]); };
    const m = new Motor({
      tools, ui: painel, sistema: () => "", privacidade: new Pseudonimos(),
      provedor: provedor([() => ({ texto: "", fim: "tool_calls", chamadas: [
        chamada("documentos_pesquisar_variantes", { consultas: [{ texto: "indisponível" }] }, "busca-falhou"),
        chamada("documentos_pesquisar_variantes", { consultas: [{ texto: "sem resultado" }] }, "busca-vazia"),
        chamada("blocos_acompanhar", { blocos: ["7"] }, "bloco-falhou"),
        chamada("blocos_acompanhar", { blocos: ["7","8"] }, "bloco-parcial"),
      ] })], []),
      sei: async (op, args) => {
        if (op === "pesquisar" && args.texto === "sem resultado") return { total: 0, resultados: [] };
        if (op === "bloco.conteudo" && args.bloco === "8") return { bloco:{estado:"Gerado",disponibilizado:[]}, itens:[] };
        throw Error("Leitura indisponível no teste");
      },
    });
    await m.enviar("Confira os dados.");
    const resultado = Object.fromEntries(eventos.map(([id, ok, detalhe]) => [id, {ok, detalhe}]));
    checar("estado da ferramenta separa indisponível, parcial e vazio confirmado",
      resultado["busca-falhou"]?.ok === false && /indisponível/i.test(resultado["busca-falhou"].detalhe) &&
      resultado["busca-vazia"]?.ok === true && /nenhum/i.test(resultado["busca-vazia"].detalhe) &&
      resultado["bloco-falhou"]?.ok === false && /indisponível/i.test(resultado["bloco-falhou"].detalhe) &&
      resultado["bloco-parcial"]?.ok === false && /parcial/i.test(resultado["bloco-parcial"].detalhe), resultado);
  }

  const diferenca = diferencaBloco(
    { estado: "Disponibilizado", instante: 1, assinaturas: { "101": 1, "102": 0 } },
    { estado: "Retornado", instante: 2, assinaturas: { "101": 2, "103": 0 } },
  );
  checar("compara devolução, nova assinatura, inclusão e retirada", diferenca.mudou_estado &&
    diferenca.documentos_com_novas_assinaturas.join() === "101" && diferenca.documentos_incluidos.join() === "103" &&
    diferenca.documentos_retirados.join() === "102");
  for (const falha of [false, true]) {
    const painel = ui();
    const gravados: string[] = [];
    let numero = 70;
    const m = new Motor({
      tools, ui: painel, sistema: () => "", privacidade: new Pseudonimos(),
      provedor: provedor([() => ({ texto: "", fim: "tool_calls", chamadas: [
        chamada("blocos_criar_lote", { assunto: "Termos", conjuntos: [{ documentos: ["101","101","102","103"] }],
          unidades: ["SME/CRE"], tamanho_bloco: 2, disponibilizar: true }),
      ] })], []),
      sei: async (op, args) => {
        if (op === "bloco.candidatos") return (args.documentos as string[]).map(numero => ({ numero, elegivel: true }));
        if (args.aplicar) {
          if (falha && op === "bloco.incluir") throw new Error("inclusão parcial");
          gravados.push([op,args.bloco ?? args.descricao].join("/"));
          if (op === "bloco.criar") numero++;
        }
        return { alvo: "bloco", resumo: "ok", aplicado: args.aplicar, mudancas: [{ campo: "descrição", antes: "", depois: "Termos" }], dados: { bloco: String(numero) } };
      },
    });
    await m.enviar("Prepare o lote.");
    checar("aprovação mostra os seis passos e as listas definitivas", painel.planos[0]?.passos.length === 6 &&
      JSON.stringify(painel.planos[0].passos[1].args.documentos) === '["101","102"]');
    checar(falha ? "interrompe após inclusão parcial" : "dois blocos têm números distintos e envio na ordem aprovada",
      JSON.stringify(gravados) === JSON.stringify(falha ? ["bloco.criar/Termos (1/2)"] :
      ["bloco.criar/Termos (1/2)", "bloco.incluir/71", "bloco.mudar/71", "bloco.criar/Termos (2/2)", "bloco.incluir/72", "bloco.mudar/72"]), gravados);
  }
  // Caminho guiado: nenhuma chamada de LLM, mesmo com escrita aprovada.
  for (const modo of ["aprovar", "recusar", "trocar-unidade"]) {
    const painel = ui({ aprovado: modo !== "recusar" });
    let escopo = "unidade-A", chamadasModelo = 0;
    const gravacoes: string[] = [];
    const aprovar = painel.aprovarPlano;
    painel.aprovarPlano = async (p, sinal) => {
      const r = await aprovar(p, sinal);
      if (modo === "trocar-unidade") escopo = "unidade-B";
      return r;
    };
    const m = new Motor({
      tools, ui: painel, sistema: () => "", privacidade: new Pseudonimos(),
      conexaoSei: () => "mesma-porta", escopoSei: async () => escopo,
      provedor: { modelo: "não usado", conversar: async () => { chamadasModelo++; throw new Error("não usar"); } },
      sei: async (op, args) => {
        if (op === "bloco.candidatos") return (args.documentos as string[]).map(numero => ({ numero, elegivel: true }));
        if (args.aplicar) gravacoes.push(op);
        return { alvo: "bloco", resumo: "ok", aplicado: args.aplicar, mudancas: [{ campo: "descrição", depois: "Teste" }], dados: { bloco: "88" } };
      },
    });
    await m.tarefaLocal("blocos_criar_lote", { assunto: "Teste", conjuntos: [{ documentos: ["101", "102"] }], unidades: ["SME/CRE"], disponibilizar: true });
    checar("fluxo local " + modo + ": modelo não decide nem executa", chamadasModelo === 0 && painel.planos.length === 1 &&
      gravacoes.join(",") === (modo === "aprovar" ? "bloco.criar,bloco.incluir,bloco.mudar" : ""), gravacoes);
  }

  for (const incompleta of [false, true]) {
    const painel = ui();
    let gravacoes = 0;
    const conferencias: string[][] = [];
    const m = new Motor({
      tools, ui: painel, sistema: () => "", privacidade: new Pseudonimos(),
      provedor: provedor([() => ({ texto: "", fim: "tool_calls", chamadas: [
        chamada("blocos_criar_lote", { assunto: "Termos", conjuntos: [{ documentos: ["101","102"] }],
          unidades: ["SME/CRE"], tamanho_bloco: 1, disponibilizar: true }),
      ] })], []),
      sei: async (op, args) => {
        if (op === "bloco.candidatos") {
          conferencias.push(args.documentos as string[]);
          return incompleta ? [{ numero: "101", elegivel: true }] :
            [{ numero: "101", elegivel: true }, { numero: "102", elegivel: false, erro: "cancelado" }];
        }
        if (args.aplicar) gravacoes++;
        return { alvo: "bloco", resumo: "ok", aplicado: args.aplicar, mudancas: [{ campo: "descrição", antes: "", depois: "Termos" }], dados: { bloco: "70" } };
      },
    });
    await m.enviar("Prepare o lote.");
    checar(incompleta ? "conferência incompleta impede todos os cadastros" : "documento inelegível impede cadastros antes da aprovação",
      gravacoes === 0 && painel.planos.length === 0 && conferencias.length === 1 &&
      conferencias[0].join() === "101,102" && painel.avisos.some(a => a.includes("Nenhum bloco foi criado")));
  }
  {
    const vistos: Mensagem[][] = [];
    const m = new Motor({
      tools, ui: ui(), sistema: () => "", privacidade: new Pseudonimos(),
      provedor: provedor([() => ({ texto: "", fim: "tool_calls", chamadas: [
        chamada("documentos_pesquisar_variantes", { consultas: [{texto:"renovação"},{texto:"prorrogação"}], sigla_produtora:"CRE" }),
        chamada("blocos_acompanhar",{blocos:["71","72"]}),
      ] })], vistos),
      sei: async (op, args) => {
        if (op === "pesquisar") return { total:30, resultados:[
          {protocolo:"P", documento:{numero:"101",tipo:"Termo"}, unidade:"CRE", data:"hoje", trecho:"TRECHO_PRIVADO"},
          {protocolo:"Q", documento:{numero:"222",tipo:"Parecer"}, unidade:"OUTRA", data:"hoje"},
        ] };
        if (args.bloco === "72") throw new Error("sessão expirada");
        return { bloco:{estado:"Retornado",disponibilizado:["SME"]}, itens:[{documento:"101",assinaturas:["A"]},{documento:"102"}] };
      },
    });
    await m.enviar("Pesquise e acompanhe.");
    const saidas = vistos.flat().filter(x => x.role === "tool").map(x => JSON.parse(String(x.content)));
    const busca = saidas.find(x => x.cobertura);
    checar("cruza variantes, deduplica, filtra a unidade e informa continuidade", busca?.candidatos.length === 1 &&
      busca.candidatos[0].consultas.length === 2 && busca.cobertura[1].proximo_inicio === 2 && !JSON.stringify(busca).includes("TRECHO_PRIVADO"));
    const posicao = saidas.find(x => x.blocos)?.blocos;
    checar("retorno e assinaturas confirmados, falha individual identificada", posicao?.[0].devolucao_observada && posicao[0].com_assinatura_visivel === 1 && posicao[1].situacao === "não confirmada");
  }

  {
    const vistos: Mensagem[][] = [];
    const m = new Motor({
      tools, ui: ui(), sistema: () => "", privacidade: new Pseudonimos(),
      provedor: provedor([() => ({ texto: "", fim: "tool_calls", chamadas: [
        chamada("documentos_pesquisar_variantes", {
          consultas: [{ texto: "renovação" }, { texto: "prorrogação" }, { texto: "renovação", inicio: 10 }],
          sigla_produtora: "CRE",
        }),
      ] })], vistos),
      sei: async (_op, args) => {
        if (args.texto === "prorrogação") throw new Error("consulta temporariamente indisponível");
        if (args.inicio === 10) return { total: 12, resultados: [
          { protocolo: "P", documento: { numero: "101", tipo: "Termo" }, unidade: "CRE", data: "hoje" },
        ] };
        return { total: 12, resultados: [
          { protocolo: "P", documento: { numero: "101", tipo: "Termo" }, unidade: "CRE", data: "hoje" },
          { protocolo: "Q", documento: { numero: "102", tipo: "Termo" }, unidade: "", data: "" },
          { protocolo: "R", documento: { numero: "103", tipo: "Termo" }, unidade: "OUTRA", data: "hoje" },
          { protocolo: "S", unidade: "", data: "" },
        ] };
      },
    });
    await m.enviar("Pesquise.");
    const busca = vistos.flat().filter(x => x.role === "tool").map(x => JSON.parse(String(x.content))).find(x => x.cobertura);
    checar("falha de variante não apaga resultados anteriores e posteriores", busca?.consultas_com_falha === 1 &&
      busca.cobertura[1].total === null && busca.cobertura[1].incompleta && busca.cobertura[1].proximo_inicio === 0 &&
      busca.cobertura[2].inicio === 10);
    checar("unidade desconhecida não é descartada nem declarada confirmada", busca?.candidatos.length === 2 &&
      busca.candidatos.find((c: any) => c.numero === "102")?.unidade_confirmada === false &&
      busca.cobertura[0].sem_numero_documento === 1);
    checar("janelas da mesma expressão não inflam a relevância", busca?.candidatos.find((c: any) => c.numero === "101")?.expressoes_distintas === 1);
  }

  secao("motor: leitura e anonimizacao na fronteira");
  {
    const vistos: Mensagem[][] = [];
    const log: Array<{ op: string; args: Record<string, unknown> }> = [];
    const priv = new Pseudonimos();
    const m = new Motor({
      provedor: provedor([() => ({ texto: "", chamadas: [chamada("processo_consultar", { processo: "50300.018905/2018-67" })], fim: "tool_calls" })], vistos),
      tools,
      ui: ui(),
      privacidade: priv,
      sei: seiFalso(log),
      sistema: () => "sistema",
    });
    await m.enviar("Veja o processo do CPF 111.444.777-35 e me diga.");
    const tudo = JSON.stringify(vistos);
    checar("mensagem do usuario anonimizada", !tudo.includes("111.444.777-35") && tudo.includes("[CPF_1]"));
    checar("resultado da tool anonimizado (cpf e interessado)", !tudo.includes("529.982.247-25") && !tudo.includes("Maria Aparecida Souza"), tudo.slice(-400));
    checar("protocolo preservado", tudo.includes("50300.018905/2018-67"));
  }

  secao("motor: a previa aprovada acompanha a execucao do passo");
  {
    const recebidas: unknown[] = [];
    const gravar = definirTool({
      nome: "teste_gravar",
      descricao: "Grava algo, para o teste.",
      parametros: s.objeto({ alvo: s.texto() }),
      efeito: "escrita",
      rotulo: () => "Gravar",
      previsualizar: async (a) => [{ alvo: String(a.alvo), resumo: "", mudancas: [{ campo: "Destino", antes: "", depois: `pasta/${String(a.alvo)}` }] }],
      executar: async (_a, ctx) => (recebidas.push(ctx.previa), { aplicado: true }),
    });
    const m = new Motor({
      provedor: provedor([() => ({ texto: "", chamadas: [chamada("teste_gravar", { alvo: "a.pdf" })], fim: "tool_calls" })], []),
      tools: new RegistroTools([gravar]),
      ui: ui({ aprovado: true }),
      privacidade: new Pseudonimos(),
      sei: seiFalso([]),
      sistema: () => "sistema",
    });
    await m.enviar("grave");
    const previa = recebidas[0] as Array<{ mudancas: Array<{ depois: string }> }> | undefined;
    checar("a ferramenta recebe a previa que o usuario viu no cartao", previa?.[0]?.mudancas[0]?.depois === "pasta/a.pdf", recebidas);
  }

  secao("motor: escrita vira plano; recusa volta ao modelo");
  {
    const vistos: Mensagem[][] = [];
    const log: Array<{ op: string; args: Record<string, unknown> }> = [];
    const u = ui({ aprovado: false, motivo: "use outro texto" });
    const m = new Motor({
      provedor: provedor([() => ({ texto: "", chamadas: [chamada("processo_anotacao", { processos: ["1", "2"], texto: "revisar" })], fim: "tool_calls" })], vistos),
      tools,
      ui: u,
      privacidade: new Pseudonimos(),
      sei: seiFalso(log),
      sistema: () => "s",
    });
    await m.enviar("anote");
    checar("um plano com previa dos dois processos", u.planos.length === 1 && u.planos[0].passos[0].previa.length === 2);
    checar("previa nao grava", log.every((l) => l.args.aplicar === false));
    checar("motivo da recusa chega ao modelo", JSON.stringify(vistos[1]).includes("use outro texto"));
  }

  {
    const log: Array<{ op: string; args: Record<string, unknown> }> = [];
    const chamadaAoSei = seiFalso(log);
    const recibos: string[] = [];
    const vistos: Mensagem[][] = [];
    const m = new Motor({
      tools, sistema: () => "", privacidade: new Pseudonimos(),
      ui: ui({ aprovado: true, aoConcluir: etapas => { recibos.push(reciboDoPlano(etapas).texto); } }),
      provedor: provedor([() => ({ texto: "", fim: "tool_calls", chamadas: [
        chamada("plano_propor", { objetivo: "Anotar os processos", passos: [
          { tool: "processo_anotacao", args: { processos: ["1", "2"], texto: "revisar" } },
          { tool: "processo_anotacao", args: { processos: ["3"], texto: "prosseguir" } },
        ] }),
      ] })], vistos),
      sei: async (op, args) => {
        if (args.aplicar && args.processo === "2") throw new Error("Processo indisponível");
        return chamadaAoSei(op, args);
      },
    });
    await m.enviar("Aplique o plano.");
    checar("falha em um item preserva as confirmações do lote e interrompe a próxima escrita",
      recibos.length === 1 && recibos[0].includes("1 de 2 itens") && recibos[0].includes("Sem execução") &&
      log.every(l => !l.args.aplicar || l.args.processo !== "3") && JSON.stringify(vistos[1]).includes("Processo indisponível"));
  }
  secao("motor: plano com referencia e reidratacao");
  {
    const log: Array<{ op: string; args: Record<string, unknown> }> = [];
    const priv = new Pseudonimos();
    priv.registrarPessoas(["Maria Aparecida Souza"]);
    priv.anonimizar("Maria Aparecida Souza"); // cria [PESSOA_1]
    const m = new Motor({
      provedor: provedor(
        [
          () => ({
            texto: "",
            chamadas: [
              chamada("plano_propor", {
                objetivo: "criar e anotar",
                passos: [
                  { tool: "documento_criar", args: { itens: [{ processo: "1", tipo: "Despacho", conteudo_html: "<p>Notifique [PESSOA_1].</p>" }] } },
                  { tool: "processo_anotacao", args: { processos: ["1"], texto: "Despacho {$1.itens.0.numero} criado" } },
                ],
              }),
            ],
            fim: "tool_calls",
          }),
        ],
        [],
      ),
      tools,
      ui: ui({ aprovado: true }),
      privacidade: priv,
      sei: seiFalso(log),
      sistema: () => "s",
    });
    await m.enviar("faça");
    const editar = log.find((l) => l.op === "documento.editar");
    checar("conteudo reidratado ao gravar", String(editar?.args.html).includes("Maria Aparecida Souza"), editar?.args);
    const anot = log.find((l) => l.op === "processo.anotacao" && l.args.aplicar === true);
    checar("referencia ao passo anterior resolvida", anot?.args.texto === "Despacho 0200001 criado", anot?.args);
  }

  secao("motor: argumentos invalidos e sigilo");
  {
    const vistos: Mensagem[][] = [];
    const m = new Motor({
      provedor: provedor([() => ({ texto: "", chamadas: [chamada("processo_anotacao", { texto: "x" })], fim: "tool_calls" })], vistos),
      tools,
      ui: ui(),
      privacidade: new Pseudonimos(),
      sei: seiFalso([]),
      sistema: () => "s",
    });
    await m.enviar("anote");
    checar("erro de argumento volta ao modelo", JSON.stringify(vistos[1]).includes("processos: obrigat"));
    const u = ui();
    let chamouModelo = false;
    const m2 = new Motor({
      provedor: { modelo: "x", conversar: async () => ((chamouModelo = true), { texto: "", chamadas: [], fim: "stop" }) },
      tools,
      ui: u,
      privacidade: new Pseudonimos(),
      sei: seiFalso([]),
      sistema: () => "s",
      tela: async () => ({ sigiloso: true }),
    });
    await m2.enviar("resuma");
    checar("processo sigiloso na tela: nada vai ao modelo", !chamouModelo && u.avisos.some((a) => a.includes("sigiloso")));
  }

  secao("motor: assinatura sem senha no modelo");
  {
    const vistos: Mensagem[][] = [];
    const log: Array<{ op: string; args: Record<string, unknown> }> = [];
    const u = ui({ aprovado: true, assinatura: { cargo: "Chefe", senha: "s3nh4-secreta" } });
    const m = new Motor({
      provedor: provedor([() => ({ texto: "", chamadas: [chamada("documento_assinar", { documentos: ["0104044"] })], fim: "tool_calls" })], vistos),
      tools,
      ui: u,
      privacidade: new Pseudonimos(),
      sei: seiFalso(log),
      sistema: () => "s",
    });
    await m.enviar("assine");
    checar("cargos do SEI chegam ao cartao", JSON.stringify(u.planos[0].passos[0].previa[0].cargos) === '["Analista","Chefe"]');
    const exec = log.find((l) => l.op === "documento.assinar" && l.args.aplicar === true);
    checar("senha chega a operacao na aba", exec?.args.senha === "s3nh4-secreta" && exec?.args.cargo === "Chefe");
    checar("senha nunca vai ao modelo", !JSON.stringify(vistos).includes("s3nh4-secreta"));
  }

  secao("motor: plano sem mudanca nao pede aprovacao");
  {
    const u = ui({ aprovado: true });
    const m = new Motor({
      provedor: provedor([() => ({ texto: "", chamadas: [chamada("processo_anotacao", { processos: ["1"], texto: "" })], fim: "tool_calls" })], []),
      tools,
      ui: u,
      privacidade: new Pseudonimos(),
      sei: async (op, args) => (op === "processo.anotacao" ? { alvo: "1", mudancas: [], resumo: "Nada a alterar", aplicado: false } : seiFalso([])(op, args)),
      sistema: () => "s",
    });
    await m.enviar("tire a anotacao");
    checar("sem cartao quando nada muda", u.planos.length === 0);
  }

  secao("compactacao: conversa longa");
  {
    const vistos: Mensagem[][] = [];
    const gigante = "y".repeat(300_000);
    // 1ª rodada: resposta enorme. 2ª: o começo deve chegar resumido.
    const rodadas: Rodada[] = [
      () => ({ texto: gigante, chamadas: [], fim: "stop", uso: { entrada: 100, saida: 10, custo: 0.01 } }),
      () => ({ texto: "resumo: o usuario pediu X e foi feito Y", chamadas: [], fim: "stop", uso: { entrada: 200, saida: 20, custo: 0.02 } }),
      () => ({ texto: "pronto", chamadas: [], fim: "stop", uso: { entrada: 300, saida: 30, custo: 0.03 } }),
    ];
    const interface_ = ui();
    let ultimoUso = { entrada: 0, saida: 0, custo: 0 };
    interface_.uso = (total) => void (ultimoUso = total);
    const m = new Motor({
      provedor: provedor(rodadas, vistos),
      tools: new RegistroTools([]),
      privacidade: new Pseudonimos({ nomes: false, cnpj: false }),
      sei: async () => ({}),
      sistema: () => "sistema",
      ui: interface_,
    });
    await m.enviar("primeiro pedido");
    await m.enviar("segundo pedido");
    const ultimo = vistos[vistos.length - 1];
    const textoDoHistorico = ultimo.map((x) => (typeof x.content === "string" ? x.content : "")).join("\n");
    checar("o gigante nao vai inteiro de novo", !textoDoHistorico.includes(gigante));
    checar("o comeco virou resumo", textoDoHistorico.includes("Resumo da conversa"), textoDoHistorico.slice(0, 200));
    checar("o usuario e avisado do resumo", interface_.avisos.some((a) => /resumi o come\u00E7o/i.test(a)), interface_.avisos);
    checar("o pedido novo continua ali", textoDoHistorico.includes("segundo pedido"));
    // A chamada que resume também é paga: antes ficava fora do gasto da conversa.
    checar("o resumo entra no gasto da conversa", Math.abs(ultimoUso.custo - 0.06) < 1e-9 && ultimoUso.entrada === 600, ultimoUso);
  }

  secao("delegar: agente auxiliar");
  const delegarTool = [...TOOLS_MOTOR].find((t) => t.nome === "delegar")!;
  checar("e interna: nao escreve no SEI", delegarTool.efeito === "interna");
  const pedidas: string[] = [];
  const ctxComAuxiliar = {
    sinal: new AbortController().signal,
    delegar: async (t: string) => {
      pedidas.push(t);
      return `resposta de ${t}`;
    },
  } as never;
  const r1 = (await delegarTool.executar({ tarefas: ["ler A", "ler B"] }, ctxComAuxiliar)) as { respostas: Array<{ tarefa: string; resultado?: string; erro?: string }> };
  checar("uma resposta por tarefa", r1.respostas.length === 2 && r1.respostas[1].resultado === "resposta de ler B", r1);
  checar("as tarefas vao como escritas", pedidas.join("|") === "ler A|ler B");
  const r2 = (await delegarTool.executar({ tarefas: ["a", "b", "c", "d", "e"] }, ctxComAuxiliar)) as { respostas: unknown[] };
  checar("no maximo 3 por vez", r2.respostas.length === 3);
  const semAuxiliar = (await delegarTool.executar({ tarefas: ["x"] }, { sinal: new AbortController().signal } as never)) as { erro?: string };
  checar("sem auxiliar disponivel, avisa em vez de quebrar", Boolean(semAuxiliar.erro));
  const comFalha = (await delegarTool.executar({ tarefas: ["x"] }, {
    sinal: new AbortController().signal,
    delegar: async () => {
      throw new Error("o auxiliar caiu");
    },
  } as never)) as { respostas: Array<{ erro?: string }> };
  checar("falha do auxiliar volta como erro daquela tarefa", comFalha.respostas[0].erro === "o auxiliar caiu");

  secao("motor: tool externa");
  {
    const externa = definirTool({
      nome: "mcp_chamar",
      descricao: "chama uma ferramenta de conector do usuario, fora do SEI, com o que o modelo mandar",
      parametros: s.objeto({ tool: s.texto() }),
      efeito: "externo",
      rotulo: () => "Conector: buscar",
      executar: async (_a, ctx) => `visto: ${ctx.anonimizar("o CPF 529.982.247-25")}`,
    });
    const vistos: Mensagem[][] = [];
    const painel = ui();
    const m = new Motor({
      provedor: provedor([() => ({ texto: "", chamadas: [chamada("mcp_chamar", { tool: "buscar" })], fim: "tool_calls" })], vistos),
      tools: new RegistroTools([externa]),
      ui: painel,
      privacidade: new Pseudonimos(),
      sei: seiFalso([]),
      sistema: () => "sistema",
    });
    await m.enviar("use o conector");
    checar("tool externa NAO vira plano", painel.planos.length === 0, painel.planos);
    const resultado = m.mensagens().find((x) => x.role === "tool") as { content: string } | undefined;
    checar("executou", Boolean(resultado));
    checar(
      "recebe o anonimizador no contexto",
      Boolean(resultado) && resultado!.content.includes("[CPF_1]") && !resultado!.content.includes("529.982.247-25"),
      resultado?.content,
    );
  }

  secao("motor: consentimento de conector e proprio");
  {
    const tipos: string[] = [];
    const duasVezes = definirTool({
      nome: "mcp_chamar",
      descricao: "chama uma ferramenta de conector do usuario duas vezes, para provar que o consentimento nao e memoizado",
      parametros: s.objeto({}),
      efeito: "externo",
      rotulo: () => "Conector",
      executar: async (_a, ctx) => {
        await ctx.consentirConector("primeiro conector");
        await ctx.consentirConector("segundo conector");
        await ctx.consentirRestrito("documento restrito");
        await ctx.consentirRestrito("outro documento restrito");
        return "ok";
      },
    });
    const painel = { ...ui(), consentir: async (tipo: "restrito" | "conector") => (tipos.push(tipo), true) };
    const m = new Motor({
      provedor: provedor([() => ({ texto: "", chamadas: [chamada("mcp_chamar", {})], fim: "tool_calls" })], []),
      tools: new RegistroTools([duasVezes]),
      ui: painel,
      privacidade: new Pseudonimos(),
      sei: seiFalso([]),
      sistema: () => "sistema",
    });
    await m.enviar("use o conector");
    checar("cada conector pergunta de novo (nao memoiza)", tipos.filter((x) => x === "conector").length === 2, tipos);
    checar("restrito continua perguntando uma vez por conversa", tipos.filter((x) => x === "restrito").length === 1, tipos);
  }
  {
    // Teste de campo (18/11): documento_ler e ver_imagem do mesmo restrito na mesma rodada abriam dois cartões.
    const tipos: string[] = [];
    const leRestrito = definirTool({
      nome: "le_restrito",
      descricao: "le um documento restrito",
      parametros: s.objeto({}),
      efeito: "leitura",
      rotulo: () => "Ler",
      executar: async (_a, ctx) => String(await ctx.consentirRestrito("documento restrito")),
    });
    const painel = { ...ui(), consentir: async (tipo: "restrito" | "conector") => (tipos.push(tipo), await new Promise((r) => setTimeout(r, 5)), true) };
    const m = new Motor({
      provedor: provedor([() => ({ texto: "", chamadas: [chamada("le_restrito", {}), chamada("le_restrito", {})], fim: "tool_calls" })], []),
      tools: new RegistroTools([leRestrito]),
      ui: painel,
      privacidade: new Pseudonimos(),
      sei: seiFalso([]),
      sistema: () => "sistema",
    });
    await m.enviar("leia os dois");
    checar("duas leituras de restrito na mesma rodada: um cartao so", tipos.filter((x) => x === "restrito").length === 1, tipos);
  }

  secao("motor: prompt com conectores");
  {
    const texto = promptSistema(null, new Date(2026, 9, 1), "", [], "", '\n- Conectores do usuário: "Notion"');
    checar("o trecho dos conectores entra no prompt", texto.includes("Conectores do usuário"), texto.slice(-200));
    checar("sem conectores, o prompt nao muda", !promptSistema(null, new Date(2026, 9, 1)).includes("Conectores do usuário"));
  }

  secao("motor: a passada final (aoModelo) vale so para a chamada que a pediu");
  {
    // A passada troca "segredo" por "[x]"; a que lança impede que qualquer coisa do resultado vá ao modelo.
    const trocar = (t: string) => t.replace(/segredo/g, "[x]");
    const lancar = () => {
      throw new Error("falhou");
    };
    const previa = async () => [{ alvo: "a", mudancas: [{ campo: "c", antes: "", depois: "d" }], resumo: "r" }];
    const ferramenta = (nome: string, efeito: "leitura" | "escrita", passada?: (t: string) => string) =>
      definirTool({
        nome,
        descricao: `ferramenta de prova ${nome}: devolve um texto com a palavra segredo e, se for o caso, pede a passada final`,
        parametros: s.objeto({}),
        efeito,
        rotulo: () => nome,
        executar: async (_a, ctx) => {
          if (passada) ctx.aoModelo?.(passada);
          // As leituras rodam em paralelo: a outra roda enquanto esta espera.
          await new Promise((r) => setTimeout(r, 5));
          return { texto: `segredo de ${nome}` };
        },
        ...(efeito === "escrita" ? { previsualizar: previa } : {}),
      });
    const registro = new RegistroTools([
      ferramenta("le_com_passada", "leitura", trocar),
      ferramenta("le_sem_passada", "leitura"),
      ferramenta("le_que_lanca", "leitura", lancar),
      ferramenta("escreve_com_passada", "escrita", trocar),
      ferramenta("escreve_sem_passada", "escrita"),
      ferramenta("escreve_que_lanca", "escrita", lancar),
    ]);
    /** As mensagens de ferramenta que o modelo recebe, por id da chamada, numa rodada com `nomes`. */
    const rodada = async (nomes: string[]): Promise<Map<string, string>> => {
      const m = new Motor({
        provedor: provedor([() => ({ texto: "", chamadas: nomes.map((n) => chamada(n, {})), fim: "tool_calls" })], []),
        tools: registro,
        ui: ui({ aprovado: true }),
        privacidade: new Pseudonimos(),
        sei: seiFalso([]),
        sistema: () => "s",
      });
      await m.enviar("prova");
      return new Map(m.mensagens().flatMap((x) => (x.role === "tool" ? [[x.tool_call_id, x.content] as [string, string]] : [])));
    };
    const puro = (nome: string) => JSON.stringify({ texto: `segredo de ${nome}` });
    const ERRO = "nada dele foi enviado";
    const leituras = await rodada(["le_com_passada", "le_sem_passada", "le_que_lanca"]);
    checar(
      "leituras em paralelo: cada uma com a sua passada (a de uma nao vale para a outra)",
      leituras.get("le_com_passada") === JSON.stringify({ texto: "[x] de le_com_passada" }) && leituras.get("le_sem_passada") === puro("le_sem_passada"),
      [...leituras],
    );
    checar(
      "passada que lanca: so a mensagem de erro vai ao modelo, nada do resultado",
      (leituras.get("le_que_lanca") ?? "").includes(ERRO) && !(leituras.get("le_que_lanca") ?? "").includes("segredo"),
      leituras.get("le_que_lanca"),
    );
    const sozinha = await rodada(["le_sem_passada"]);
    checar("ferramenta sem passada: a saida e identica ao resultado", sozinha.get("le_sem_passada") === puro("le_sem_passada"), sozinha.get("le_sem_passada"));
    const escritas = await rodada(["escreve_com_passada", "escreve_sem_passada"]);
    checar(
      "passos do mesmo plano: a passada de um nao vale para o resultado do outro",
      escritas.get("escreve_com_passada") === JSON.stringify({ texto: "[x] de escreve_com_passada" }) &&
        escritas.get("escreve_sem_passada") === puro("escreve_sem_passada"),
      [...escritas],
    );
    const escritas2 = await rodada(["escreve_que_lanca", "escreve_sem_passada"]);
    checar(
      "passo cuja passada lanca: so ele vira a mensagem de erro; o outro passo do plano chega inteiro",
      (escritas2.get("escreve_que_lanca") ?? "").includes(ERRO) &&
        !(escritas2.get("escreve_que_lanca") ?? "").includes("segredo") &&
        escritas2.get("escreve_sem_passada") === puro("escreve_sem_passada"),
      [...escritas2],
    );
  }

  secao("surrogates utf-16: cortarSemPartir e finalSemPartir");
  {
    const comEmoji = "ab😀cd";
    checar("cortarSemPartir nao parte par substituto no limite", cortarSemPartir(comEmoji, 3) === "ab", cortarSemPartir(comEmoji, 3));
    checar("cortarSemPartir inclui emoji inteiro quando cabe", cortarSemPartir(comEmoji, 4) === "ab😀", cortarSemPartir(comEmoji, 4));
    checar("finalSemPartir nao inicia pela metade baixa do emoji", finalSemPartir(comEmoji, 3) === "cd", finalSemPartir(comEmoji, 3));
    checar("finalSemPartir mantem emoji inteiro quando cabe", finalSemPartir(comEmoji, 4) === "😀cd", finalSemPartir(comEmoji, 4));
  }

  secao("tools: contrato");
  checar("toda escrita tem previa", tools.todas().every((t) => t.efeito === "leitura" || t.efeito === "interna" || typeof t.previsualizar === "function"));
  checar("todo esquema e objeto", tools.todas().every((t) => t.parametros.type === "object"));
  checar("descricoes longas o bastante", tools.todas().every((t) => t.descricao.length > 60), tools.todas().filter((t) => t.descricao.length <= 60).map((t) => t.nome));
}
