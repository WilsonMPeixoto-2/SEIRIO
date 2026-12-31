/**
 * Testes TDD (Tarefa 6a): motor de busca híbrida multi-metadados
 * (`busca-inteligente.ts`), Damerau-Levenshtein, Review Focus #1 (caixa
 * parcial), #4 (siglas curtas < 5 chars) e #5 (historicoproc desligado),
 * além de `processos_listar` multi-termo.
 */
import { areaMemoria } from "@comum/armazenamento/area";
import { chaveEscopo } from "@historico/modelo/constantes";
import { RepositorioHistorico } from "@historico/repositorio";
import { RepositorioApelidosBusca } from "../src/painel/apelidos-busca";
import { RepositorioIndiceMetadados } from "../src/painel/indice-metadados";
import {
  analisarConsulta,
  definirAreaBuscaLocal,
  definirOpcaoHistoricoBusca,
  distanciaDamerau,
  TOOL_BUSCA_INTELIGENTE,
} from "../src/tools/busca-inteligente";
import { ErroSei } from "@nucleo/sessao/erros";
import { promptSistema } from "../src/motor/prompt";
import { retornoLeituraSei } from "../src/motor/resultado-plano";
import { TOOLS_SEI } from "../src/tools/sei";
import type { ContextoTool } from "../src/motor/tools";
import { checar, lanca, secao } from "./util";

function criarContextoTeste(
  seiHandler: (op: string, args?: Record<string, unknown>) => Promise<unknown>,
  extra: Partial<ContextoTool> = {},
): { ctx: ContextoTool; pessoas: string[]; consentimentos: string[]; achados: string[] } {
  const pessoas: string[] = [];
  const consentimentos: string[] = [];
  const achados: string[] = [];
  const ctx: ContextoTool = {
    sinal: new AbortController().signal,
    sei: (op, args) => seiHandler(op, args) as Promise<never>,
    estado: { consentimentoRestrito: null, anexos: [], consentimentoImagens: false },
    consentirRestrito: async (d) => {
      consentimentos.push(d);
      return true;
    },
    consentirConector: async () => false,
    consentirImagem: async () => false,
    anonimizar: (t) => t,
    nonce: "nonce-teste",
    registrarAchados: (doc) => achados.push(doc),
    pessoasVistas: (nomes) => pessoas.push(...nomes),
    ui: {
      texto: () => undefined,
      fimDaResposta: () => undefined,
      toolIniciada: () => undefined,
      toolTerminada: () => undefined,
      aprovarPlano: async () => ({ aprovado: true }),
      progressoPlano: () => undefined,
      consentir: async () => true,
      perguntar: async () => "",
      tarefas: () => undefined,
      uso: () => undefined,
      aviso: () => undefined,
    },
    ...extra,
  };
  return { ctx, pessoas, consentimentos, achados };
}

export async function verificarBuscaInteligente(): Promise<void> {
  secao("busca-inteligente: Damerau-Levenshtein, tokens e siglas curtas (Review Focus #4)");
  {
    checar("conlurb vs comlurb tem distancia 1", distanciaDamerau("conlurb", "comlurb") === 1);
    checar("transposicao prestcao vs prestacao tem distancia 1", distanciaDamerau("prestacao", "prestcao") === 1);
    const q = analisarConsulta("pdde qualidade da escola plinio do ano 2025", {});
    checar("remove stopwords e extrai ano 2025", q.anos.includes(2025) && q.tokens.includes("pdde") && q.tokens.includes("qualidade") && !q.tokens.includes("da") && !q.tokens.includes("ano"), q);
  }

  secao("busca-inteligente: caixa parcial (Review Focus #1), historicoproc desligado (#5) e sem indexar pesquisa");
  {
    const area = areaMemoria();
    const indice = new RepositorioIndiceMetadados(area);
    const apelidos = new RepositorioApelidosBusca(area);
    definirAreaBuscaLocal(() => area);

    const histRepo = new RepositorioHistorico(area, chaveEscopo("prefeitura.sei.rio", "wilson.peixoto"));
    await histRepo.registrarVisita({
      id: "101",
      protocolo: "000704.010739/2025-40",
      tipo: "PDDE Qualidade",
      nivel: "publico",
      unidade: { id: "110000001", sigla: "E/4a.CRE/GAD" },
    }, Date.now());
    await histRepo.completar("101", {
      especificacao: "Prestação de Contas PDDE Qualidade 2025 - E.M. Plínio Casado",
      interessados: ["E.M. Plínio Casado"],
      assuntos: ["01.03 - Prestação de Contas"],
    }, Date.now());

    await apelidos.salvarTexto("escopo-1", "RA 31 = 04.31., E.M. Plínio Casado");

    const chamadasSei: Array<{ op: string; args?: Record<string, unknown> }> = [];
    const seiHandler = async (op: string, args?: Record<string, unknown>) => {
      chamadasSei.push({ op, args });
      if (op === "favoritos.escopo") return { host: "prefeitura.sei.rio", login: "wilson.peixoto", unidade: { id: "110000001", sigla: "E/4a.CRE/GAD" } };
      if (op === "caixa.listar") {
        return {
          total: 20,
          completa: false,
          filtro: "Marcador: Pendente",
          processos: [
            { protocolo: "000704.010773/2026-14", grupo: "recebidos", tipo: "PDDE", especificacao: "PDDE 04.31.803", atribuido: "", sinais: ["Marcador / Pendente"] },
            { protocolo: "000704.010739/2025-40", grupo: "recebidos", tipo: "PDDE", especificacao: "Prestacao E.M. Plinio Casado", atribuido: "", sinais: [] },
            { protocolo: "000704.099999/2026-99", grupo: "recebidos", sigiloso: true },
          ],
        };
      }
      if (op === "referencias.buscar") {
        if (args?.tipo === "unidades") return { itens: [{ id: "110000001", texto: "E/4a.CRE/GAD - Gerência", sigla: "E/4a.CRE/GAD" }], origem: "protocolo_pesquisar" };
        if (args?.tipo === "contatos") return { itens: [{ id: "5001", texto: "COMLURB" }], origem: "protocolo_pesquisar" };
        return { itens: [], origem: "protocolo_pesquisar" };
      }
      if (op === "pesquisar") {
        return {
          total: 1,
          resultados: [
            {
              protocolo: "000704.088888/2025-01",
              tipoProcesso: "Limpeza Urbana",
              trecho: "Trecho restrito do contrato COMLURB",
              unidade: "E/4a.CRE/GAD",
              usuario: "maria",
              usuarioNome: "Maria Souza",
              data: "10/03/2025",
            },
          ],
        };
      }
      return {};
    };

    // Caso 1: caixa filtrada (parcial) + historicoproc DESLIGADO (Review Focus #1 e #5)
    definirOpcaoHistoricoBusca(async () => false);
    const t1 = criarContextoTeste(seiHandler, { indice, apelidos, escopoAtual: async () => "escopo-1" });
    const rParcial = (await TOOL_BUSCA_INTELIGENTE.executar(
      { consulta: "pdde R.A 31", escopo: "local" },
      t1.ctx,
    )) as {
      estado_leitura: string;
      cobertura: { caixa: { completa: boolean; filtro_ativo: string | null }; historico: { desligado?: boolean; lidos: number } };
      resultados: Array<{ protocolo: string; motivos_correspondencia: string[]; aproximada: boolean }>;
    };
    checar("caixa filtrada sinaliza estado_leitura='parcial' e filtro_ativo (Review Focus #1)", rParcial.estado_leitura === "parcial" && rParcial.cobertura.caixa.filtro_ativo === "Marcador: Pendente", rParcial.cobertura);
    checar("historicoproc desligado pula RepositorioHistorico (Review Focus #5)", rParcial.cobertura.historico.desligado === true && rParcial.cobertura.historico.lidos === 0, rParcial.cobertura.historico);
    checar("encontra processo via padrao 04.31.803 e via apelido personalizado E.M. Plinio Casado", rParcial.resultados.some((x) => x.protocolo === "000704.010773/2026-14") && rParcial.resultados.some((x) => x.protocolo === "000704.010739/2025-40"), rParcial.resultados);
    checar("nunca inclui processo sigiloso nos resultados", !rParcial.resultados.some((x) => x.protocolo === "000704.099999/2026-99"));

    // Caso 2: busca híbrida no órgão com com_trecho=true pede consentirRestrito e NÃO indexa hit de pesquisa
    definirOpcaoHistoricoBusca(async () => true);
    const t2 = criarContextoTeste(seiHandler, { indice, apelidos, escopoAtual: async () => "escopo-1" });
    const rOrgao = (await TOOL_BUSCA_INTELIGENTE.executar(
      { consulta: "conlurb 4ª CRE", unidade: "4ª CRE", interessado: "COMLURB", com_trecho: true },
      t2.ctx,
    )) as { resultados: Array<{ protocolo: string; trecho?: string }> };
    checar("com_trecho=true exige consentirRestrito", t2.consentimentos.length === 1);
    checar("registra nomes de pessoas de resultados em ctx.pessoasVistas", t2.pessoas.includes("Maria Souza"), t2.pessoas);
    const indexados = await indice.listar("escopo-1");
    checar("resultado bruto da pesquisa NAO entra no indice local (somente caixa/consulta/arvore)", !indexados.some((x) => x.protocolo === "000704.088888/2025-01") && indexados.some((x) => x.protocolo === "000704.010773/2026-14"), indexados.map((x) => x.protocolo));

    // Caso 3: sigla curta (< 5 chars) NAO casa por fuzzy (Review Focus #4)
    const t3 = criarContextoTeste(seiHandler, { indice, apelidos, escopoAtual: async () => "escopo-1" });
    const rSigla = (await TOOL_BUSCA_INTELIGENTE.executar({ consulta: "pddx", escopo: "local" }, t3.ctx)) as { resultados: unknown[] };
    checar("sigla curta < 5 chars ('pddx') nao casa com 'pdde' por distancia de edicao (Review Focus #4)", rSigla.resultados.length === 0, rSigla.resultados);
    checar("busca hibrida com resultado no orgao devolve o item encontrado", rOrgao.resultados.some((x) => x.protocolo === "000704.088888/2025-01"), rOrgao.resultados);

    // Caso 4: processos_listar multi-termo + marcador
    const listar = TOOLS_SEI.find((t) => t.nome === "processos_listar")!;
    const t4 = criarContextoTeste(seiHandler, { indice, apelidos, escopoAtual: async () => "escopo-1" });
    const rListar = (await listar.executar({ filtro: "pdde R.A 31", marcador: "Pendente" }, t4.ctx)) as { processos: Array<{ protocolo: string }> };
    checar("processos_listar aceita filtro multi-termo + marcador", rListar.processos.length === 1 && rListar.processos[0]?.protocolo === "000704.010773/2026-14", rListar.processos);

    // Issue #13: filtro somente com stopwords nao zera processos_listar
    const tStop = criarContextoTeste(seiHandler, { indice, apelidos, escopoAtual: async () => "escopo-1" });
    const rStop = (await listar.executar({ filtro: "de" }, tStop.ctx)) as { processos: Array<{ protocolo: string }> };
    checar("processos_listar com stopword ('de') cai para substring em vez de retornar 0", rStop.processos.length >= 1, rStop.processos);

    // Issue #1: consulta combinada 'pdde 4ª cre R.A 31' encontra processo com codigo 04.31.803 E processo por apelido RA 31 sem repetir '4ª CRE' no titulo
    const tCreRa = criarContextoTeste(seiHandler, { indice, apelidos, escopoAtual: async () => "escopo-1" });
    const rCreRa = (await TOOL_BUSCA_INTELIGENTE.executar({ consulta: "pdde 4ª cre R.A 31", escopo: "local" }, tCreRa.ctx)) as { resultados: Array<{ protocolo: string }> };
    checar("consulta 'pdde 4ª cre R.A 31' casa 04.31.803 e apelido RA 31 sem exigir '4ª CRE' literal", rCreRa.resultados.some((x) => x.protocolo === "000704.010773/2026-14") && rCreRa.resultados.some((x) => x.protocolo === "000704.010739/2025-40"), rCreRa.resultados);

    // Issue #12: normalizarBusca dobra ordinais em filtros estruturados e apelidos customizados (lado esquerdo e direito)
    await apelidos.salvarTexto("escopo-1", "RA 31 = 04.31., E.M. Plínio Casado\nsetor_ord = PDDE 04.31, E/4ª.CRE");
    const tOrd = criarContextoTeste(seiHandler, { indice, apelidos, escopoAtual: async () => "escopo-1" });
    const rOrd = (await TOOL_BUSCA_INTELIGENTE.executar({ consulta: "setor_ord", unidade: "4ª CRE", escopo: "local" }, tOrd.ctx)) as { resultados: Array<{ protocolo: string }> };
    checar("filtro estruturado e apelido com ordinal ('E/4ª.CRE') casam 'E/4a.CRE'", rOrd.resultados.some((x) => x.protocolo === "000704.010739/2025-40"), rOrd.resultados);

    // Issue #5: processo_consultar indexa observacoes (plural) no indice local
    const consultar = TOOLS_SEI.find((t) => t.nome === "processo_consultar")!;
    const tCons = criarContextoTeste(
      async (op) => {
        if (op === "processo.consultar") {
          return { protocolo: "000704.055555/2026-55", tipo: "Convênio", especificacao: "Creche", interessados: [], assuntos: [], observacoes: "Creche Conveniada Esperança", nivel: "publico", marcadores: [] };
        }
        return seiHandler(op);
      },
      { indice, apelidos, escopoAtual: async () => "escopo-1" },
    );
    await consultar.executar({ processo: "000704.055555/2026-55" }, tCons.ctx);
    const idxAposCons = await indice.listar("escopo-1");
    checar("processo_consultar grava p.observacoes no indice local", idxAposCons.some((x) => x.protocolo === "000704.055555/2026-55" && x.observacao === "Creche Conveniada Esperança"), idxAposCons.find((x) => x.protocolo === "000704.055555/2026-55"));

    // Issue #19: protocolo que aparece sigiloso no historico eh expurgado proativamente do indice local
    await indice.registrar("escopo-1", [{ protocolo: "000704.077777/2026-77", especificacao: "Era publico antes" }], "consulta");
    await histRepo.registrarVisita({
      id: "777",
      protocolo: "000704.077777/2026-77",
      tipo: "Restrito",
      nivel: "sigiloso",
      unidade: { id: "110000001", sigla: "E/4a.CRE/GAD" },
    }, Date.now());
    const tPurge = criarContextoTeste(seiHandler, { indice, apelidos, escopoAtual: async () => "escopo-1" });
    await TOOL_BUSCA_INTELIGENTE.executar({ consulta: "publico", escopo: "local" }, tPurge.ctx);
    const idxAposPurge = await indice.listar("escopo-1");
    checar("historico sigiloso expurga protocolo antigo do indice local", !idxAposPurge.some((x) => x.protocolo === "000704.077777/2026-77"));
  }

  secao("busca-inteligente: erros nao engolidos, ambiguidade e fallback conlurb (Issues #4, #10, #11)");
  {
    // Issue #10: retornoLeituraSei reconhece processos_buscar_inteligente
    checar("retornoLeituraSei marca processos_buscar_inteligente parcial como ok=false", retornoLeituraSei("processos_buscar_inteligente", { estado_leitura: "parcial" })?.ok === false);
    checar("retornoLeituraSei marca processos_buscar_inteligente indisponivel como ok=false", retornoLeituraSei("processos_buscar_inteligente", { estado_leitura: "indisponivel" })?.ok === false);

    // Issue #4a: SEI_CONTEXTO_MUDOU e propagado (nao engolido)
    const tFatal = criarContextoTeste(async (op) => {
      if (op === "pesquisar") throw new ErroSei("SEI_CONTEXTO_MUDOU", "Unidade mudou.");
      return {};
    });
    const errFatal = await lanca(() => TOOL_BUSCA_INTELIGENTE.executar({ consulta: "conlurb", escopo: "orgao" }, tFatal.ctx));
    checar("SEI_CONTEXTO_MUDOU durante pesquisa e propagado", errFatal?.codigo === "SEI_CONTEXTO_MUDOU", errFatal);

    // Issue #4b: erro nao fatal em escopo='orgao' devolve estado_leitura='indisponivel' com erro registrado
    const tErro = criarContextoTeste(async (op) => {
      if (op === "pesquisar") throw new Error("Timeout no SEI");
      return {};
    });
    const rErro = (await TOOL_BUSCA_INTELIGENTE.executar({ consulta: "conlurb", escopo: "orgao" }, tErro.ctx)) as {
      estado_leitura: string;
      cobertura: { pesquisa_sei: Array<{ erro?: string }> };
    };
    checar("falha na pesquisa em escopo='orgao' sinaliza indisponivel e registra erro", rErro.estado_leitura === "indisponivel" && Boolean(rErro.cobertura.pesquisa_sei[0]?.erro), rErro);

    // Issue #4c: unidade ambigua nao enviada ao SEI nao pode deixar passar unidade diferente nos resultados
    const tAmb = criarContextoTeste(async (op, args) => {
      if (op === "referencias.buscar" && args?.tipo === "unidades") {
        return {
          itens: [
            { id: "1", texto: "E/4a.CRE/GAD - Gerência", sigla: "E/4a.CRE/GAD" },
            { id: "2", texto: "E/4a.CRE/GAB - Gabinete", sigla: "E/4a.CRE/GAB" },
          ],
          origem: "protocolo_pesquisar",
        };
      }
      if (op === "pesquisar") {
        return {
          total: 2,
          resultados: [
            { protocolo: "000704.011111/2025-11", tipoProcesso: "Limpeza", unidade: "E/9a.CRE/GAD", data: "01/03/2025" },
            { protocolo: "000704.022222/2025-22", tipoProcesso: "Limpeza", unidade: "E/4a.CRE/GAD", data: "01/03/2025" },
          ],
        };
      }
      return {};
    });
    const rAmb = (await TOOL_BUSCA_INTELIGENTE.executar({ consulta: "limpeza", unidade: "4ª CRE", escopo: "orgao" }, tAmb.ctx)) as {
      resultados: Array<{ protocolo: string }>;
      entidades_ambiguas?: unknown[];
    };
    checar("unidade ambigua nao enviada ao SEI continua filtrada localmente", Boolean(rAmb.entidades_ambiguas?.length) && !rAmb.resultados.some((x) => x.protocolo === "000704.011111/2025-11") && rAmb.resultados.some((x) => x.protocolo === "000704.022222/2025-22"), rAmb);

    // Issue #11: fallback de typo unico 'conlurb' no orgao resolve contato COMLURB e repete pesquisa
    const tTypo = criarContextoTeste(async (op, args) => {
      if (op === "pesquisar") {
        if (args?.contato_id === "5001") {
          return { total: 1, resultados: [{ protocolo: "000704.099111/2025-10", tipoProcesso: "Limpeza", unidade: "E/4a.CRE/GAD", data: "12/05/2025" }] };
        }
        return { total: 0, resultados: [] };
      }
      if (op === "referencias.buscar" && args?.tipo === "contatos") {
        return { itens: [{ id: "5001", texto: "COMLURB - Companhia Municipal de Limpeza Urbana" }], origem: "protocolo_pesquisar" };
      }
      return {};
    });
    const rTypo = (await TOOL_BUSCA_INTELIGENTE.executar({ consulta: "conlurb", escopo: "orgao" }, tTypo.ctx)) as {
      resultados: Array<{ protocolo: string }>;
    };
    checar("fallback de typo unico ('conlurb') no orgao encontra contato COMLURB e localiza processo", rTypo.resultados.some((x) => x.protocolo === "000704.099111/2025-10"), rTypo);
  }

  secao("busca-inteligente 1.5.16: fallback multi-palavras (TOP RIO CRE), hibrido com caixa filtrada e retorno calmo");
  {
    // 1. Consulta multi-palavras com termos genericos ("TOP RIO CRE" e "top rio onibus contrato") tenta "top rio" antes de cair em "contrato"/"top"
    const consultasEnviadas: string[] = [];
    const seiTopRio = async (op: string, args?: Record<string, unknown>) => {
      if (op === "caixa.listar") {
        return { total: 500, completa: false, filtro: "visualização detalhada (use a resumida)", processos: [] };
      }
      if (op === "favoritos.escopo") return null;
      if (op === "pesquisar") {
        const q = String(args?.texto ?? "");
        consultasEnviadas.push(q);
        if (q === "top rio" || q === '"top rio"') {
          return {
            total: 2,
            resultados: [
              { protocolo: "000704.088801/2026-11", tipoProcesso: "Acompanhamento de Contrato", unidade: "E/SUBG/CCPAR", data: "10/11/2026" },
            ],
          };
        }
        return { total: 0, resultados: [] };
      }
      return {};
    };

    const tTop1 = criarContextoTeste(seiTopRio);
    const rTop1 = (await TOOL_BUSCA_INTELIGENTE.executar({ consulta: "TOP RIO CRE" }, tTop1.ctx)) as {
      estado_leitura: string;
      cobertura: { caixa: { completa: boolean; filtro_ativo: string | null } };
      resultados: Array<{ protocolo: string; aproximada: boolean }>;
      contem_correspondencia_aproximada: boolean;
    };
    checar(
      "TOP RIO CRE faz fallback para 'top rio' (sem cair em 'top' isolado) e encontra processo na primeira chamada",
      consultasEnviadas.includes("top rio") && rTop1.resultados.some((x) => x.protocolo === "000704.088801/2026-11"),
      { consultasEnviadas, rTop1 },
    );
    checar(
      "busca hibrida com pesquisa SEI bem-sucedida preserva cobertura parcial da caixa e paginacao",
      rTop1.estado_leitura === "parcial" && rTop1.cobertura.caixa.filtro_ativo === "visualização detalhada (use a resumida)",
      rTop1,
    );

    checar("fallback precisa marcar candidato aproximado e não confirmado", rTop1.contem_correspondencia_aproximada && rTop1.resultados.every(x => x.aproximada), rTop1);
    const rPag = await TOOL_BUSCA_INTELIGENTE.executar({ consulta: "top rio", escopo: "orgao" }, criarContextoTeste(seiTopRio).ctx) as {
      estado_leitura: string; total: number; resultados: unknown[];
    };
    checar("total oficial maior que recuperados mantém pesquisa parcial mesmo sem caixa", rPag.estado_leitura === "parcial" && rPag.resultados.length === 1, rPag);
    consultasEnviadas.length = 0;
    const tTop2 = criarContextoTeste(seiTopRio);
    const rTop2 = (await TOOL_BUSCA_INTELIGENTE.executar({ consulta: "top rio ônibus contrato" }, tTop2.ctx)) as {
      estado_leitura: string;
      resultados: Array<{ protocolo: string }>;
    };
    checar(
      "top rio onibus contrato remove genericos e tenta 'top rio' (em vez de 'contrato')",
      consultasEnviadas.includes("top rio") && !consultasEnviadas.includes("contrato") && rTop2.resultados.length === 1,
      { consultasEnviadas, rTop2 },
    );

    // 2. Resultado vindo do SEI para "TOP RIO 4ª CRE" nao e descartado quando unidade do resultado e outra (ex.: E/SUBG)
    consultasEnviadas.length = 0;
    const tTop3 = criarContextoTeste(seiTopRio);
    const rTop3 = (await TOOL_BUSCA_INTELIGENTE.executar({ consulta: "TOP RIO 4ª CRE" }, tTop3.ctx)) as {
      resultados: Array<{ protocolo: string; aproximada: boolean; criterios_nao_confirmados?: string[] }>;
    };
    checar(
      "resultado da pesquisa no orgao para 'TOP RIO 4ª CRE' nao e descartado por falta de '4ª CRE' na sigla da unidade",
      rTop3.resultados.some((x) => x.protocolo === "000704.088801/2026-11"),
      rTop3,
    );
    checar("CRE ausente nos metadados é pista, nunca correspondência confirmada", rTop3.resultados.every(x => x.aproximada && Boolean(x.criterios_nao_confirmados?.length)), rTop3);

    // 3. retornoLeituraSei separa aviso calmo (parcial) de falha real (indisponivel) e remove mensagem alarmista antiga
    const retParcialFiltro = retornoLeituraSei("processos_listar", {
      estado_leitura: "parcial",
      filtro_ativo: "visualização detalhada (use a resumida)",
      lidos: 50,
      total_fonte: 50,
    });
    checar(
      "retornoLeituraSei para caixa filtrada usa nivel='aviso' (nao falha vermelha) e explica filtro sem texto alarmista",
      retParcialFiltro?.nivel === "aviso" &&
        !/Confira as falhas/i.test(retParcialFiltro.detalhe) &&
        /filtro|detalhada/i.test(retParcialFiltro.detalhe),
      retParcialFiltro,
    );
    const retParcialPag = retornoLeituraSei("documentos_pesquisar_variantes", {
      estado_leitura: "parcial",
      consultas_com_falha: 0,
    });
    checar(
      "retornoLeituraSei para paginacao normal sem falha usa nivel='aviso' e texto calmo",
      retParcialPag?.nivel === "aviso" && !/Confira as falhas/i.test(retParcialPag.detalhe),
      retParcialPag,
    );
    const retIndisp = retornoLeituraSei("processos_buscar_inteligente", { estado_leitura: "indisponivel" });
    checar(
      "retornoLeituraSei reserva nivel='falha' para leitura indisponivel",
      retIndisp?.ok === false && retIndisp?.nivel === "falha",
      retIndisp,
    );

    // 4. Prompt orienta o modelo a nao entrar em loop de repeticao de buscas
    const prompt = promptSistema(null, new Date("2026-12-30T12:00:00Z"));
    checar("promptSistema inclui disciplina contra loop de buscas repetidas", /2 ou 3|não repita|ciclo/i.test(prompt), prompt);
  }
}
