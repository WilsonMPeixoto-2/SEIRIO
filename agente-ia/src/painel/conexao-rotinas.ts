import { contextoDaExtensaoInvalidado } from "@comum/armazenamento/area";

/** Recebe os avisos de alarme enquanto o painel estiver disponível. */
export function ouvirAlarmesDasRotinas(rodar: () => void, janela: Window = window): () => void {
  let porta: chrome.runtime.Port | undefined;

  const conectar = () => {
    if (porta || !globalThis.chrome?.runtime?.connect) return;
    try {
      const atual = chrome.runtime.connect({ name: "agente-vivo" });
      atual.onDisconnect.addListener(() => {
        void chrome.runtime.lastError;
        if (porta === atual) porta = undefined;
      });
      atual.onMessage.addListener((mensagem: { tipo?: string }) => {
        if (porta === atual && mensagem?.tipo === "rodarRotinas") rodar();
      });
      porta = atual;
    } catch (erro) {
      // A varredura periódica continua disponível quando o painel não tem conexão.
      if (!contextoDaExtensaoInvalidado(erro)) console.warn("[SEI Pro] alarmes das rotinas:", erro);
    }
  };

  const desconectar = () => {
    const anterior = porta;
    porta = undefined;
    try {
      anterior?.disconnect();
    } catch (erro) {
      if (!contextoDaExtensaoInvalidado(erro)) throw erro;
    }
  };
  const restaurar = (evento: PageTransitionEvent) => {
    if (evento.persisted) conectar();
  };
  janela.addEventListener("pagehide", desconectar);
  janela.addEventListener("pageshow", restaurar);
  janela.addEventListener("focus", conectar);
  conectar();
  return () => {
    janela.removeEventListener("pagehide", desconectar);
    janela.removeEventListener("pageshow", restaurar);
    janela.removeEventListener("focus", conectar);
    desconectar();
  };
}
