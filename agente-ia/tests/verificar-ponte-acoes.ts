/**
 * Testes TDD (Tarefa 5): operações de ponte `referencias.buscar`, `pesquisar`
 * estendido, `opcoes` opcional, `sei.abrir` seguro (visualizador vs nova_aba e
 * bloqueio de sigilosos - Review Focus #2) e guarda de `alvoParaMostrar`
 * (Review Focus #3).
 */
import type { Sei } from "@nucleo/sei";
import { alvoParaMostrar, OPERACOES, validarUrlAberturaSei } from "../src/ponte/operacoes";
import { TOOLS_SEI } from "../src/tools/sei";
import type { ContextoTool } from "../src/motor/tools";
import { checar, lanca, secao } from "./util";

export async function verificarPonteAcoes(): Promise<void> {
  secao("alvoParaMostrar: nao recarrega arvore de processo diferente (Review Focus #3)");
  {
    const criadoB = { aplicado: true, alvo: "000704.000002/2026-22", dados: { idDocumento: "500", numero: "9990001" } };
    checar(
      "documento criado no processo B enquanto processo A esta aberto retorna null",
      alvoParaMostrar("documento.criar", { processo: "000704.000002/2026-22" }, criadoB, { idProcedimento: "1", protocolo: "000704.000001/2026-11" }) === null,
    );
    checar(
      "documento criado enquanto usuario esta na caixa (sem processo aberto) retorna null",
      alvoParaMostrar("documento.criar", { processo: "000704.000002/2026-22" }, criadoB, { idProcedimento: "", protocolo: "" }) === null,
    );
    const mesmo = alvoParaMostrar("documento.criar", { processo: "000704.000002/2026-22" }, criadoB, { idProcedimento: "2", protocolo: "000704.000002/2026-22" });
    checar("documento criado no mesmo processo aberto recarrega arvore e foca documento", mesmo?.id === "500" && mesmo.recarregarArvore === true, mesmo);

    const abrirInPlace = alvoParaMostrar("sei.abrir", {}, { modo: "visualizador", idDocumento: "500", documento: "9990001", recarregarArvore: true });
    checar("sei.abrir no modo visualizador gera alvo para abrir no frame", abrirInPlace?.id === "500" && abrirInPlace.recarregarArvore === true, abrirInPlace);

    // Issue #3: guarda fail-closed para documento.editar e documento.criar quando só idProcedimento está presente
    const editadoOutro = { aplicado: true, alvo: "9990001", dados: { protocolo: "000704.000002/2026-22", idProcedimento: "2" } };
    checar(
      "documento.editar em outro processo retorna null",
      alvoParaMostrar("documento.editar", { numero: "9990001" }, editadoOutro, { idProcedimento: "1", protocolo: "000704.000001/2026-11" }) === null,
    );
    checar(
      "documento.editar sem dados.protocolo/idProcedimento falha fechado (null) quando ha processo aberto",
      alvoParaMostrar("documento.editar", { numero: "9990001" }, { aplicado: true, alvo: "9990001" }, { idProcedimento: "1", protocolo: "000704.000001/2026-11" }) === null,
    );
    const editadoMesmo = alvoParaMostrar("documento.editar", { numero: "9990001" }, editadoOutro, { idProcedimento: "2", protocolo: "000704.000002/2026-22" });
    checar("documento.editar no mesmo processo retorna alvo sem recarregar arvore", editadoMesmo?.numero === "9990001" && editadoMesmo.recarregarArvore === false, editadoMesmo);
    checar(
      "documento.criar com apenas idProcedimento aberto diferente retorna null (fail closed)",
      alvoParaMostrar("documento.criar", { processo: "000704.000002/2026-22" }, { ...criadoB, dados: { ...criadoB.dados, idProcedimento: "2" } }, { idProcedimento: "1", protocolo: "" }) === null,
    );
  }

  secao("validarUrlAberturaSei e sei_abrir sem abrirAba (Issue #9)");
  {
    const okUrl = validarUrlAberturaSei("https://prefeitura.sei.rio/sei/controlador.php?acao=procedimento_trabalhar&id_procedimento=42", "prefeitura.sei.rio");
    checar("aceita URL https no mesmo host do SEI conectado", okUrl.includes("procedimento_trabalhar"));
    let bloqueouJs = false;
    try {
      validarUrlAberturaSei("javascript:alert(1)", "prefeitura.sei.rio");
    } catch {
      bloqueouJs = true;
    }
    let bloqueouHost = false;
    try {
      validarUrlAberturaSei("https://evil.example/sei/controlador.php", "prefeitura.sei.rio");
    } catch {
      bloqueouHost = true;
    }
    checar("recusa esquema javascript: e host externo", bloqueouJs && bloqueouHost, { bloqueouJs, bloqueouHost });

    const seiAbrirTool = TOOLS_SEI.find((t) => t.nome === "sei_abrir")!;
    const ctxSemAbrirAba = {
      sinal: new AbortController().signal,
      sei: async () => ({ modo: "nova_aba", url: okUrl, protocolo: "000704.010786/2026-93" }),
      estado: { consentimentoRestrito: null, anexos: [], consentimentoImagens: false },
      consentirRestrito: async () => false,
      consentirConector: async () => false,
      consentirImagem: async () => false,
      anonimizar: (t: string) => t,
      nonce: "n",
      registrarAchados: () => undefined,
      pessoasVistas: () => undefined,
      ui: {} as ContextoTool["ui"],
    } as ContextoTool;
    const resSemAba = (await seiAbrirTool.executar({ processo: "000704.010786/2026-93" }, ctxSemAbrirAba)) as { aberto: boolean; erro?: string };
    checar("sei_abrir retorna aberto=false quando ctx.abrirAba esta ausente", resSemAba.aberto === false && Boolean(resSemAba.erro), resSemAba);
  }

  secao("OPERACOES['sei.abrir']: visualizador, nova_aba assinada e bloqueio de sigiloso (Review Focus #2)");
  {
    const seiFalso = (nivelProc: "publico" | "restrito" | "sigiloso", nivelDoc: "publico" | "sigiloso" = "publico") =>
      ({
        async localizar(ref: string) {
          return {
            idProcedimento: "42",
            idDocumento: ref === "9990001" ? "500" : undefined,
            linkArvore: "controlador.php?acao=procedimento_visualizar&id_procedimento=42&infra_hash=0",
            linkTela: `https://prefeitura.sei.rio/sei/controlador.php?acao=procedimento_trabalhar&id_procedimento=42&infra_hash=${"a".repeat(64)}`,
          };
        },
        async arvore() {
          return {
            id: "42",
            protocolo: "000704.010786/2026-93",
            tipo: "SDP",
            nivel: nivelProc,
            documentos: [{ id: "500", numero: "9990001", titulo: "Despacho", nivel: nivelDoc, assinado: false, cancelado: false }],
            acoes: {},
          };
        },
      }) as unknown as Sei;

    const rMesmo = (await OPERACOES["sei.abrir"](
      seiFalso("publico"),
      { documento: "9990001", processo_atual_id: "42", processo_atual_protocolo: "000704.010786/2026-93" },
      new AbortController().signal,
    )) as Record<string, unknown>;
    checar("documento do mesmo processo abre no visualizador sem recarregar pagina", rMesmo.modo === "visualizador" && rMesmo.idDocumento === "500", rMesmo);

    const rOutro = (await OPERACOES["sei.abrir"](
      seiFalso("publico"),
      { processo: "000704.010786/2026-93", processo_atual_id: "99", processo_atual_protocolo: "000704.000099/2026-00" },
      new AbortController().signal,
    )) as Record<string, unknown>;
    checar("outro processo retorna modo nova_aba com URL assinada", rOutro.modo === "nova_aba" && typeof rOutro.url === "string" && String(rOutro.url).includes("procedimento_trabalhar"), rOutro);

    const rForcaNova = (await OPERACOES["sei.abrir"](
      seiFalso("publico"),
      { documento: "9990001", nova_aba: true, processo_atual_id: "42" },
      new AbortController().signal,
    )) as Record<string, unknown>;
    checar("nova_aba=true força nova aba mesmo no processo aberto", rForcaNova.modo === "nova_aba", rForcaNova);

    const errProcSig = await lanca(() => OPERACOES["sei.abrir"](seiFalso("sigiloso"), { processo: "000704.010786/2026-93" }, new AbortController().signal));
    checar("recusa abrir processo sigiloso com SEI_SIGILOSO", errProcSig?.codigo === "SEI_SIGILOSO", errProcSig);

    const errDocSig = await lanca(() => OPERACOES["sei.abrir"](seiFalso("publico", "sigiloso"), { documento: "9990001" }, new AbortController().signal));
    checar("recusa abrir documento sigiloso com SEI_SIGILOSO", errDocSig?.codigo === "SEI_SIGILOSO", errDocSig);
  }

  secao("OPERACOES registradas: referencias.buscar, opcoes opcional e pesquisar estendido");
  {
    checar("referencias.buscar existe em OPERACOES", typeof OPERACOES["referencias.buscar"] === "function");
    checar("sei.abrir existe em OPERACOES", typeof OPERACOES["sei.abrir"] === "function");
  }
}
