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
import { TOOLS_SEI } from "../src/tools/sei";
import type { ContextoTool } from "../src/motor/tools";
import { checar, secao } from "./util";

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
  }
}
