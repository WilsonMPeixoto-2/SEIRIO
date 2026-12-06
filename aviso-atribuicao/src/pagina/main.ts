/**
 * Content script do Aviso de processo atribuido (mundo isolado, document_idle, so no topo).
 * Le a caixa do Controle de Processos que o usuario ja tem aberta e, com a aba oculta em
 * horario comercial, recarrega a propria tela. Nenhuma outra requisicao ao SEI.
 */
import { lerConfigAviso } from "@comum/opcoes/avisoAtribuicao";
import { aoCarregar, type DepsAviso, type MensagemAviso, tentarRecarga } from "./controle";
import { urlDeRecarga } from "./leitura";

function contextoAtivo(): boolean {
  try {
    return typeof chrome !== "undefined" && Boolean(chrome.runtime?.id);
  } catch {
    return false;
  }
}

function pegar(k: string): Promise<unknown> {
  if (!contextoAtivo()) return Promise.resolve(undefined);
  return new Promise((ok) => chrome.storage.local.get(k, (r) => ok(chrome.runtime.lastError ? undefined : r?.[k])));
}
function gravar(k: string, v: unknown): Promise<void> {
  if (!contextoAtivo()) return Promise.resolve();
  return new Promise((ok) =>
    chrome.storage.local.set({ [k]: v }, () => {
      void chrome.runtime.lastError;
      ok();
    }),
  );
}
function configuracao() {
  if (!contextoAtivo()) return Promise.resolve(lerConfigAviso(undefined));
  return new Promise<unknown>((ok) =>
    chrome.storage.sync.get("dataValues", (r) => ok(chrome.runtime.lastError ? undefined : r?.dataValues)),
  ).then(lerConfigAviso);
}
function enviar(msg: MensagemAviso): Promise<unknown> {
  if (!contextoAtivo()) return Promise.resolve(undefined);
  return new Promise((ok) =>
    chrome.runtime.sendMessage(msg, (r) => {
      void chrome.runtime.lastError;
      ok(r);
    }),
  );
}

const deps: DepsAviso = {
  doc: document,
  url: location.href,
  agora: () => Date.now(),
  local: { get: pegar, set: gravar },
  config: configuracao,
  enviar,
  recarregar: () => location.replace(urlDeRecarga(document, location.href)),
  oculto: () => document.hidden,
  esperar: (ms) => new Promise((ok) => setTimeout(ok, ms)),
  sorteio: () => Math.random(),
};

if (window.top === window && /[?&]acao=procedimento_controlar(?:&|$)/.test(location.search)) {
  let intervalo: ReturnType<typeof setInterval> | null = null;
  const pararIntervalo = () => {
    if (intervalo !== null) {
      clearInterval(intervalo);
      intervalo = null;
    }
  };
  const iniciarIntervalo = () => {
    if (intervalo !== null || !contextoAtivo()) return;
    intervalo = setInterval(() => {
      if (!contextoAtivo()) {
        pararIntervalo();
        return;
      }
      void tentarRecarga(deps).catch((e) => console.warn("[SEI Pro] aviso de atribuicao:", e));
    }, 60_000);
  };
  const iniciar = () => {
    void aoCarregar(deps).catch((e) => console.warn("[SEI Pro] aviso de atribuicao:", e));
    iniciarIntervalo();
    window.addEventListener("pagehide", pararIntervalo);
    window.addEventListener("pageshow", (ev) => {
      if (!ev.persisted || !contextoAtivo()) return;
      iniciarIntervalo();
      void aoCarregar(deps).catch((e) => console.warn("[SEI Pro] aviso de atribuicao:", e));
    });
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar, { once: true });
  else iniciar();
}
