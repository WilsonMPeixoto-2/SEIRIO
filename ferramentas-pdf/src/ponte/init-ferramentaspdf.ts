/**
 * Lado do SEI, MUNDO ISOLADO.
 *
 * Este arquivo entra como content script e existe por uma razão só: `chrome.*`
 * não existe no mundo da página. Ele é o carteiro entre a porta da extensão e o
 * código que realmente sabe conversar com o SEI — aquele roda no mundo da
 * página, onde estão a sessão, o DOM da árvore e as funções do SEI Pro.
 *
 *   página da extensão  <--porta chrome.runtime-->  ESTE ARQUIVO
 *                                                        |
 *                                              window.postMessage
 *                                                        |
 *                                         js/sei-pro-ferramentaspdf.js
 *                                            (mundo da página, faz o trabalho)
 *
 * Os dois mundos compartilham o mesmo documento, então `window.postMessage`
 * atravessa entre eles — é o único caminho, já que não compartilham variáveis.
 */

import { CANAL, CHAVE_ABERTURA, ehDoCanal, PRAZOS, type Pedido, type Resposta } from "@/ponte/protocolo";

const MARCA_INTERNA = "seipro-fpdf-interno";

let porta: chrome.runtime.Port | null = null;
let pausado = false;
const pendentes = new Map<string, chrome.runtime.Port>();
let intervalo: ReturnType<typeof setInterval> | null = null;
let ouvinteStorage: ((mudancas: Record<string, chrome.storage.StorageChange>, area: string) => void) | null = null;

function contextoAtivo(): boolean {
  try {
    return typeof chrome !== "undefined" && Boolean(chrome.runtime?.id);
  } catch {
    return false;
  }
}

function encerrarConexao(): void {
  if (!porta) return;
  const anterior = porta;
  porta = null;
  pendentes.clear();
  try {
    anterior.disconnect();
  } catch {
    /* já estava morta */
  }
}

function pararManutencao(): void {
  if (intervalo !== null) {
    clearInterval(intervalo);
    intervalo = null;
  }
}

function desativarPorInvalidacao(): void {
  pararManutencao();
  encerrarConexao();
  if (ouvinteStorage) {
    try {
      chrome.storage.onChanged.removeListener(ouvinteStorage);
    } catch {
      /* contexto já encerrado */
    }
    ouvinteStorage = null;
  }
  window.removeEventListener("message", aoReceberMensagem);
  window.removeEventListener("hashchange", apresentar);
  window.removeEventListener("focus", apresentar);
  document.removeEventListener("visibilitychange", aoMudarVisibilidade);
  window.removeEventListener("pagehide", aoOcultarPagina);
  window.removeEventListener("pageshow", aoMostrarPagina);
}

/**
 * Abre a porta para a página da ferramenta.
 *
 * `trocar` descarta a porta atual antes de abrir outra. É o que acontece quando
 * uma página NOVA avisa que abriu: a porta que temos aponta para a página
 * anterior, que pode já estar fechada. Sem isso, quem fechasse e reabrisse a
 * ferramenta ficava sem conexão para sempre -- e a tela dizia que o SEI não
 * estava respondendo, quando o SEI estava ali o tempo todo.
 */
function conectar(trocar = false): void {
  if (pausado) return;
  if (!contextoAtivo()) {
    desativarPorInvalidacao();
    return;
  }
  if (porta && !trocar) return;
  if (porta && trocar) encerrarConexao();
  try {
    const p = chrome.runtime.connect({ name: CANAL });
    porta = p;

    p.onDisconnect.addListener(() => {
      // Ler `lastError` evita o aviso de erro não tratado quando não há
      // nenhuma página da ferramenta aberta — que é o caso normal.
      try {
        void chrome.runtime.lastError;
      } catch {
        /* contexto invalidado */
      }
      if (porta === p) { porta = null; pendentes.clear(); }
    });

    // Pedido vindo da página: repassa ao mundo da página e devolve a resposta.
    p.onMessage.addListener((m: unknown) => {
      if (pausado || porta !== p || !ehDoCanal(m) || location.origin === "null") return;
      const pedido = m as Pedido;
      if (typeof pedido.id !== "string" || !pedido.id || !Object.prototype.hasOwnProperty.call(PRAZOS, pedido.op) || pendentes.has(pedido.id)) return;
      pendentes.set(pedido.id, p);
      try { window.postMessage({ __marca: MARCA_INTERNA, direcao: "pedido", dados: m }, location.origin); }
      catch { encerrarConexao(); }
    });

    apresentar();
  } catch {
    // Nenhuma página da ferramenta aberta ainda. Tentaremos quando ela avisar.
    porta = null;
  }
}

/** Pede ao mundo da página o contexto atual e o envia pela porta. */
function apresentar(): void {
  if (!contextoAtivo()) {
    desativarPorInvalidacao();
    return;
  }
  if (pausado || !porta || location.origin === "null") return;
  window.postMessage({ __marca: MARCA_INTERNA, direcao: "apresentar" }, location.origin);
}

// Respostas e apresentações vindas do mundo da página.
function aoReceberMensagem(ev: MessageEvent): void {
  // Só mensagens deste próprio documento: `postMessage` entre mundos tem a
  // mesma origem, então qualquer outra origem aqui é de terceiro.
  if (pausado || ev.source !== window || ev.origin !== location.origin) return;
  const m = ev.data as { __marca?: string; direcao?: string; dados?: unknown };
  if (m?.__marca !== MARCA_INTERNA) return;

  if (m.direcao === "resposta" && porta && ehDoCanal(m.dados)) {
    const r = m.dados as Resposta;
    if (pendentes.get(r.id) !== porta) return;
    if (!r.progresso) pendentes.delete(r.id);
    try { porta.postMessage(r); } catch { encerrarConexao(); }
    return;
  }

  if (m.direcao === "ola" && porta) {
    try {
      porta.postMessage(m.dados);
    } catch {
      encerrarConexao();
    }
  }
}
window.addEventListener("message", aoReceberMensagem);

// A página avisa que abriu gravando no storage; é o gatilho para conectar.
try {
  if (contextoAtivo()) {
    ouvinteStorage = (mudancas, area) => {
      if (!contextoAtivo()) {
        desativarPorInvalidacao();
        return;
      }
      // Uma página NOVA abriu: trocar a porta, não manter a antiga.
      if (area === "local" && mudancas[CHAVE_ABERTURA]?.newValue) conectar(true);
    };
    chrome.storage.onChanged.addListener(ouvinteStorage);
  }
} catch {
  // Sem storage, resta a tentativa inicial abaixo.
}

// Se a ferramenta já estava aberta quando esta aba do SEI carregou, conecta
// agora: o aviso de abertura veio antes de existir quem o escutasse.
void tentarConectarSeHaPagina();

// O contexto muda quando o usuário abre um processo sem trocar de aba ou alterna entre abas do SEI.
function aoMudarVisibilidade(): void {
  if (!document.hidden) apresentar();
}
window.addEventListener("hashchange", apresentar);
window.addEventListener("focus", apresentar);
document.addEventListener("visibilitychange", aoMudarVisibilidade);

/**
 * Batida de manutenção.
 *
 * Com porta aberta, reapresenta o contexto -- o usuário pode ter aberto um
 * processo desde a última vez. SEM porta, tenta abrir uma: o aviso de abertura
 * pode ter chegado antes desta aba do SEI terminar de carregar, e sem esta
 * tentativa a conexão nunca aconteceria.
 */
function iniciarManutencao(): void {
  if (intervalo !== null || !contextoAtivo()) return;
  intervalo = setInterval(() => {
    if (!contextoAtivo()) {
      desativarPorInvalidacao();
      return;
    }
    if (porta) apresentar();
    else void tentarConectarSeHaPagina();
  }, 5_000);
}

function aoOcultarPagina(): void {
  pausado = true;
  pararManutencao();
  encerrarConexao();
}

function aoMostrarPagina(ev: PageTransitionEvent): void {
  if (!contextoAtivo()) {
    desativarPorInvalidacao();
    return;
  }
  if (!ev.persisted && intervalo !== null) return;
  pausado = false;
  iniciarManutencao();
  if (porta) apresentar();
  else void tentarConectarSeHaPagina();
}

iniciarManutencao();
window.addEventListener("pagehide", aoOcultarPagina);
window.addEventListener("pageshow", aoMostrarPagina);

/** Só tenta conectar se alguma página da ferramenta tiver se anunciado. */
async function tentarConectarSeHaPagina(): Promise<void> {
  if (!contextoAtivo()) {
    desativarPorInvalidacao();
    return;
  }
  try {
    const v = await chrome.storage.local.get(CHAVE_ABERTURA);
    if (v?.[CHAVE_ABERTURA]) conectar();
  } catch {
    if (!contextoAtivo()) desativarPorInvalidacao();
  }
}
