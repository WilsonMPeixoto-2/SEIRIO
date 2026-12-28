/**
 * Fase 2 (agente-ia + Gemini): orcamento de tokens do catalogo de tools,
 * filtro contextual no Motor e novas tarefas guiadas.
 */

import { DOMParser } from "linkedom";
import { Pseudonimos } from "@nucleo/privacidade/anonimizar";
import { Motor, type TelaAtual } from "../src/motor/motor";
import { normalizarToolsParaProvedor } from "../src/motor/provedor";
import { RegistroTools, toolAtivaNoContexto } from "../src/motor/tools";
import type { InterfaceMotor, PedidoLLM, Provedor } from "../src/motor/tipos";
import { toolsMcp } from "../src/mcp/tools";
import { prepararTarefa, TAREFAS_GUIADAS } from "../src/painel/tarefas-guiadas";
import type { AbrirModal } from "../src/painel/mcp-ui";
import { toolsBaixar } from "../src/tools/baixar";
import { toolsMotor } from "../src/tools/motor";
import { TOOLS_SEI } from "../src/tools/sei";
import { checar, secao } from "./util";

function uiNula(): InterfaceMotor {
  return {
    texto: () => undefined,
    fimDaResposta: () => undefined,
    toolIniciada: () => undefined,
    toolTerminada: () => undefined,
    aprovarPlano: async () => ({ aprovado: false }),
    progressoPlano: () => undefined,
    consentir: async () => true,
    perguntar: async () => "ok",
    tarefas: () => undefined,
    uso: () => undefined,
    aviso: () => undefined,
  };
}

export async function verificarCatalogoFase2(): Promise<void> {
  secao("fase 2: catalogo sem duplicidade e orcamento de tokens");
  {
    // Regressao da Fase 1: TOOLS_SEI ja inclui pesquisa-blocos, lote-blocos e imagem.
    const catalogoBase = new RegistroTools([...TOOLS_SEI, ...toolsMotor()]);
    const nomes = catalogoBase.todas().map((t) => t.nome);
    checar("TOOLS_SEI + toolsMotor monta sem duplicidade e inclui tools de acoes",
      nomes.includes("documentos_pesquisar_variantes") &&
      nomes.includes("blocos_criar_lote") &&
      nomes.includes("blocos_acompanhar") &&
      nomes.includes("ver_imagem"),
      nomes.length);

    const catalogoCompleto = new RegistroTools([
      ...TOOLS_SEI,
      ...toolsMotor(),
      ...toolsMcp({ conectores: () => [], guardar: async () => undefined }),
      ...toolsBaixar({
        salvar: async () => ({ id: 1, caminho: "/tmp/a.pdf", tamanho: 10, tipo: "application/pdf" }),
        registrar: async () => undefined,
      }),
    ]);

    checar("todas as tools preservam descricao > 60 caracteres",
      catalogoCompleto.todas().every((t) => t.descricao.length > 60),
      catalogoCompleto.todas().filter((t) => t.descricao.length <= 60).map((t) => `${t.nome}:${t.descricao.length}`));

    const semContextoExtra = catalogoCompleto.paraProvedor((t) =>
      toolAtivaNoContexto(t, { editores: [] }, { temConectoresAtivos: false }),
    );
    const jsonComum = JSON.stringify(semContextoExtra);
    const jsonGemini = JSON.stringify(normalizarToolsParaProvedor(semContextoExtra, "gemini"));
    checar("catalogo filtrado fica dentro do teto enxuto (<= 28000 chars)", jsonComum.length <= 28_000, jsonComum.length);
    checar("catalogo normalizado para Gemini e ainda menor e sem additionalProperties",
      jsonGemini.length < jsonComum.length && !jsonGemini.includes("additionalProperties"),
      { comum: jsonComum.length, gemini: jsonGemini.length });
  }

  secao("fase 2: filtro contextual de tools (MCP/download e editor)");
  {
    checar("sem conectores ativos omite mcp_* e documento_baixar",
      !toolAtivaNoContexto({ nome: "mcp_buscar_tools" }, null, { temConectoresAtivos: false }) &&
      !toolAtivaNoContexto({ nome: "mcp_chamar" }, null, { temConectoresAtivos: false }) &&
      !toolAtivaNoContexto({ nome: "documento_baixar" }, null, { temConectoresAtivos: false }) &&
      toolAtivaNoContexto({ nome: "processos_listar" }, null, { temConectoresAtivos: false }));

    checar("com conector ativo reabilita mcp_* e documento_baixar",
      toolAtivaNoContexto({ nome: "mcp_buscar_tools" }, null, { temConectoresAtivos: true }) &&
      toolAtivaNoContexto({ nome: "mcp_chamar" }, null, { temConectoresAtivos: true }) &&
      toolAtivaNoContexto({ nome: "documento_baixar" }, null, { temConectoresAtivos: true }));

    checar("sem editor aberto omite editor_ler e editor_escrever",
      !toolAtivaNoContexto({ nome: "editor_ler" }, { editores: [] }) &&
      !toolAtivaNoContexto({ nome: "editor_escrever" }, { editores: [] }));

    checar("com editor aberto ou tela nula mantem editor_ler e editor_escrever",
      toolAtivaNoContexto({ nome: "editor_ler" }, { editores: ["0200015"] }) &&
      toolAtivaNoContexto({ nome: "editor_escrever" }, { editores: ["0200015"] }) &&
      toolAtivaNoContexto({ nome: "editor_ler" }, null));

    const pedidos: PedidoLLM[] = [];
    const provedor: Provedor = {
      modelo: "gemini-2.5-flash",
      async conversar(p) {
        pedidos.push(p);
        return { texto: "ok", chamadas: [], fim: "stop" };
      },
    };
    const tools = new RegistroTools([
      ...TOOLS_SEI,
      ...toolsMotor(),
      ...toolsMcp({ conectores: () => [], guardar: async () => undefined }),
      ...toolsBaixar({
        salvar: async () => ({ id: 1, caminho: "/tmp/a.pdf", tamanho: 10, tipo: "application/pdf" }),
        registrar: async () => undefined,
      }),
    ]);

    let telaAtual: TelaAtual = { unidade: "GESP", editores: [] };
    let conectoresAtivos = false;
    const motor = new Motor({
      provedor,
      tools,
      ui: uiNula(),
      privacidade: new Pseudonimos({ nomes: true, cnpj: false }),
      sei: async () => ({}),
      sistema: () => "sistema",
      tela: async () => telaAtual,
      filtrarTool: (t, tela) => toolAtivaNoContexto(t, tela, { temConectoresAtivos: conectoresAtivos }),
    });

    await motor.enviar("Turno 1 sem editor e sem MCP");
    const nomesT1 = pedidos[0].tools.map((t) => t.function.name);
    checar("Motor omite MCP, baixar e editor no turno 1",
      !nomesT1.includes("mcp_chamar") &&
      !nomesT1.includes("documento_baixar") &&
      !nomesT1.includes("editor_ler") &&
      nomesT1.includes("processos_listar"),
      nomesT1.length);

    telaAtual = { unidade: "GESP", editores: ["0200099"] };
    conectoresAtivos = true;
    await motor.enviar("Turno 2 com editor e MCP ligados");
    const nomesT2 = pedidos[1].tools.map((t) => t.function.name);
    checar("Motor reativa MCP, baixar e editor dinamicamente no turno 2",
      nomesT2.includes("mcp_chamar") &&
      nomesT2.includes("documento_baixar") &&
      nomesT2.includes("editor_ler") &&
      nomesT2.includes("editor_escrever"),
      nomesT2.length);
  }

  secao("fase 2: novas tarefas guiadas (redacao, tramitacao e analise)");
  {
    const chaves = Object.keys(TAREFAS_GUIADAS);
    checar("catalogo possui as 6 tarefas guiadas esperadas",
      ["pesquisa", "blocos", "assinaturas", "redacao", "tramitacao", "analise"].every((k) => chaves.includes(k)),
      chaves);

    const doc = new DOMParser().parseFromString("<html><body></body></html>", "text/html") as unknown as Document;
    const prevDoc = (globalThis as { document?: Document }).document;
    (globalThis as { document?: Document }).document = doc;
    const EvCtor = (doc.defaultView as unknown as { Event: typeof Event }).Event;

    try {
      const rodarTarefa = (
        id: keyof typeof TAREFAS_GUIADAS,
        tela: TelaAtual | null,
        preencher: (form: HTMLFormElement) => void,
        executarBlocos?: (args: Record<string, unknown>) => void,
      ): { pedido: string; fechou: boolean; form: HTMLFormElement } => {
        let pedido = "";
        let fechou = false;
        let formRef: HTMLFormElement | null = null;
        const abrir: AbrirModal = (o) => {
          const dlg = doc.createElement("div") as unknown as HTMLDialogElement;
          dlg.close = () => { fechou = true; };
          for (const n of [...o.corpo, ...o.acoes]) if (n && typeof n !== "string") dlg.append(n);
          doc.body.append(dlg);
          formRef = dlg.querySelector("form") as HTMLFormElement;
          return dlg;
        };
        prepararTarefa(id, tela, abrir, (p) => { pedido = p; }, executarBlocos);
        const form = formRef!;
        preencher(form);
        form.dispatchEvent(new EvCtor("submit", { cancelable: true }));
        return { pedido, fechou, form };
      };

      const rRedacao = rodarTarefa(
        "redacao",
        { processo: { protocolo: "12345.000001/2026-11", tipo: "Contrato", nivel: "publico" } },
        (form) => {
          const inputs = [...form.querySelectorAll<HTMLInputElement>("input")];
          checar("redacao preenche processo aberto automaticamente", inputs[1].value === "12345.000001/2026-11", inputs[1].value);
          inputs[0].value = "Despacho";
          inputs[2].value = "Aprovar a prorrogação contratual";
          inputs[3].checked = true;
        },
      );
      checar("redacao gera pedido com skill, similares e estilos",
        rRedacao.fechou &&
        rRedacao.pedido.includes("Despacho") &&
        rRedacao.pedido.includes("12345.000001/2026-11") &&
        rRedacao.pedido.includes("documentos_similares") &&
        rRedacao.pedido.includes("documento_estilos"),
        rRedacao.pedido);

      rodarTarefa(
        "redacao",
        { sigiloso: true, processo: { protocolo: "99999.000000/2026-00", nivel: "sigiloso" } },
        (form) => {
          const inputs = [...form.querySelectorAll<HTMLInputElement>("input")];
          checar("redacao nao vaza protocolo de processo sigiloso", inputs[1].value === "", inputs[1].value);
          inputs[0].value = "Ofício";
          inputs[1].value = "12345.000002/2026-66";
          inputs[2].value = "Encaminhar resposta";
        },
      );

      let blocoDireto: Record<string, unknown> | null = null;
      const rBlocos = rodarTarefa("blocos", { documento: { numero: "101" } }, form => {
        const inputs = [...form.querySelectorAll<HTMLInputElement>("input")];
        inputs[0].value = "Bloco teste";
        inputs[1].value = "101, 102, 101";
        const enviar = form.querySelector<HTMLInputElement>('input[type="checkbox"]')!;
        enviar.checked = true;
        enviar.dispatchEvent(new EvCtor("change"));
        inputs[3].value = "SME-AJ";
        inputs[4].value = "20";
      }, dados => { blocoDireto = dados; });
      checar("bloco guiado usa dados estruturados sem gerar pedido para modelo",
        rBlocos.fechou && !rBlocos.pedido && JSON.stringify(blocoDireto) === JSON.stringify({
          assunto: "Bloco teste", conjuntos: [{ documentos: ["101", "102"] }],
          unidades: ["SME-AJ"], tamanho_bloco: 20, disponibilizar: true,
        }), blocoDireto);

      let dadosLocais: Record<string, unknown> | null = null;
      const rotulado = rodarTarefa("blocos", null, form => {
        const inputs = [...form.querySelectorAll<HTMLInputElement>('input[type="text"]')];
        inputs[0].value = "Bloco de termos";
        inputs[1].value = "Nº 0000123, 0000456; 0000123";
        inputs[2].value = "IGNORAR"; // destino não escolhido
      }, dados => { dadosLocais = dados; });
      checar("números rotulados preservam zeros e não disponibilizam por padrão",
        rotulado.fechou && !rotulado.pedido && JSON.stringify(dadosLocais) === JSON.stringify({
          assunto: "Bloco de termos", conjuntos: [{ documentos: ["0000123", "0000456"] }],
          unidades: [], tamanho_bloco: 500, disponibilizar: false,
        }), dadosLocais);
      for (const entrada of ["0000123 / 0000456", "12345.000001/2026-11", "termos de janeiro"]) {
        const invalido = rodarTarefa("blocos", null, form => {
          const inputs = [...form.querySelectorAll<HTMLInputElement>('input[type="text"]')];
          inputs[0].value = "Bloco de termos";
          inputs[1].value = entrada;
        }, () => { throw new Error("Entrada ambígua não pode executar"); });
        checar("entrada inválida fica no modo local: " + entrada,
          !invalido.fechou && !invalido.pedido && Boolean(invalido.form.querySelector("#bloco-erro")?.textContent));
      }
      const pesquisaIa = rodarTarefa("blocos", null, form => {
        const inputs = [...form.querySelectorAll<HTMLInputElement>('input[type="text"]')];
        inputs[0].value = "Bloco de termos";
        inputs[1].value = "termos de janeiro";
        form.querySelector<HTMLOptionElement>('option[value="ia"]')!.selected = true;
        form.querySelector("select")!.dispatchEvent(new EvCtor("change"));
      }, () => { throw new Error("Não pode executar no modo IA"); });
      checar("modo IA explícito prepara pedido sem executar",
        pesquisaIa.fechou && pesquisaIa.pedido.includes("termos de janeiro"), pesquisaIa.pedido);
      const semConexao = rodarTarefa("blocos", null, form => {
        const inputs = [...form.querySelectorAll<HTMLInputElement>('input[type="text"]')];
        inputs[0].value = "Bloco de termos";
        inputs[1].value = "termos de janeiro";
      });
      checar("sem SEI conectado, modo local indisponível e apenas rascunho",
        semConexao.fechou && semConexao.pedido.includes("termos de janeiro") &&
        Boolean(semConexao.form.querySelector('option[value="local"]')?.hasAttribute("disabled")));

      const rTramitacao = rodarTarefa(
        "tramitacao",
        { selecionados: ["12345.000001/2026-11", "12345.000002/2026-66"] },
        (form) => {
          const inputs = [...form.querySelectorAll<HTMLInputElement>("input")];
          checar("tramitacao preenche processos selecionados na caixa",
            inputs[0].value === "12345.000001/2026-11, 12345.000002/2026-66",
            inputs[0].value);
          inputs[1].value = "SME-AJ";
          inputs[2].value = "10";
          inputs[3].checked = true;
        },
      );
      checar("tramitacao inclui destino, manter aberto, retorno e conferencia de sigla",
        rTramitacao.fechou &&
        rTramitacao.pedido.includes("SME-AJ") &&
        rTramitacao.pedido.includes("aberto") &&
        rTramitacao.pedido.includes("retorno programado: 10") &&
        /sigla exata/i.test(rTramitacao.pedido),
        rTramitacao.pedido);

      const rAnalise = rodarTarefa(
        "analise",
        { processo: { protocolo: "12345.000003/2026-10", tipo: "Licitação", nivel: "publico" } },
        (form) => {
          const inputs = [...form.querySelectorAll<HTMLInputElement>("input")];
          checar("analise preenche processo aberto", inputs[0].value === "12345.000003/2026-10", inputs[0].value);
          inputs[1].value = "valores e prazos";
        },
      );
      checar("analise orienta leitura da arvore, citacao de SEI e aviso de digitalizados",
        rAnalise.fechou &&
        rAnalise.pedido.includes("12345.000003/2026-10") &&
        rAnalise.pedido.includes("valores e prazos") &&
        /números SEI/i.test(rAnalise.pedido) &&
        /digitalizada/i.test(rAnalise.pedido),
        rAnalise.pedido);
    } finally {
      (globalThis as { document?: Document }).document = prevDoc;
    }
  }
}
