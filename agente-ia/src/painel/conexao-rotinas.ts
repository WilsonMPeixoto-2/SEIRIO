import { contextoDaExtensaoInvalidado } from "@comum/armazenamento/area";

/** Recebe os avisos de alarme enquanto o painel estiver disponível. */
export function ouvirAlarmesDasRotinas(rodar: () => void, janela: Window = window): () => void {
  let porta: chrome.runtime.Port | undefined;
  let reconectarTimer: ReturnType<typeof setTimeout> | undefined;
  let tentativas = 0;
  let fechado = false;

  const cancelarReconexao = () => {
    if (reconectarTimer !== undefined) {
      clearTimeout(reconectarTimer);
      reconectarTimer = undefined;
    }
  };

  const conectar = () => {
    cancelarReconexao();
    if (fechado || porta || !globalThis.chrome?.runtime?.connect) return;
    try {
      const atual = chrome.runtime.connect({ name: "agente-vivo" });
      atual.onDisconnect.addListener(() => {
        void chrome.runtime.lastError;
        if (porta === atual) {
          porta = undefined;
          // O service worker MV3 encerra portas ociosas após ~5 min; reconecta se o painel continuar visível.
          if (!fechado && tentativas < 5 && janela.document?.visibilityState !== "hidden") {
            tentativas += 1;
            const atraso = Math.min(1000 * tentativas, 5000);
            reconectarTimer = setTimeout(() => {
              reconectarTimer = undefined;
              if (!fechado && janela.document?.visibilityState !== "hidden") conectar();
            }, atraso);
          }
        }
      });
      atual.onMessage.addListener((mensagem: { tipo?: string }) => {
        if (porta === atual && mensagem?.tipo === "rodarRotinas") {
          tentativas = 0;
          rodar();
        }
      });
      porta = atual;
    } catch (erro) {
      // A varredura periódica continua disponível quando o painel não tem conexão.
      if (!contextoDaExtensaoInvalidado(erro)) console.warn("[SEI Pro] alarmes das rotinas:", erro);
    }
  };

  const desconectar = () => {
    cancelarReconexao();
    const anterior = porta;
    porta = undefined;
    try {
      anterior?.disconnect();
    } catch (erro) {
      if (!contextoDaExtensaoInvalidado(erro)) throw erro;
    }
  };
  const aoFoco = () => {
    tentativas = 0;
    conectar();
  };
  const restaurar = (evento: PageTransitionEvent) => {
    if (evento.persisted) aoFoco();
  };
  janela.addEventListener("pagehide", desconectar);
  janela.addEventListener("pageshow", restaurar);
  janela.addEventListener("focus", aoFoco);
  conectar();
  return () => {
    fechado = true;
    janela.removeEventListener("pagehide", desconectar);
    janela.removeEventListener("pageshow", restaurar);
    janela.removeEventListener("focus", aoFoco);
    desconectar();
  };
}
