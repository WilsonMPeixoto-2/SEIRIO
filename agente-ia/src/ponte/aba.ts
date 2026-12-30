/**
 * Lado do SEI da ponte — content script, MUNDO ISOLADO (`js/init_agente.js`).
 *
 * Diferente das Ferramentas de PDF, aqui não há um segundo arquivo no mundo da
 * página: o `sei-nucleo` só precisa de `fetch` e `DOMParser`, que o mundo
 * isolado tem, e o `fetch` do content script vai ao SEI com os cookies da
 * sessão. Resultado: a sessão, os dados e a conversa ficam invisíveis para os
 * scripts do SEI (e para qualquer script de terceiro que a página carregue).
 *
 * Só a janela de topo participa: frames internos (árvore, visualização) não
 * abrem porta.
 */

import { ouvirMudancasDoChrome } from "@comum/armazenamento/area";
import { comoErroSei, ErroSei } from "@nucleo/sessao/erros";
import type { Pagina } from "@nucleo/sessao/http";
import { Sei, lerContexto } from "@nucleo/sei";
import { alvoParaMostrar, executarOperacao, lerTela, type RespostaFluxo } from "./operacoes";
import { abrirNoVisualizador, marcarAvisoDeFluxo, mostrarCartaoNaCapa, mostrarFaixaNaBarra, recarregarArvore } from "./capa";
import { cartaoDaCapa } from "../fluxos/cartao";
import { CHAVE_FLUXOS, CHAVE_IGNORADOS, comIgnorada, type Fluxo, type Ignorados } from "../fluxos/modelo";
import { abridorDe, CANAL, CHAVE_ABERTURA, ehDoCanal, precisaConectar, type Apresentacao, type MensagemPainel, type Resposta } from "./protocolo";

declare global {
  interface Window {
    __seiProAgente?: boolean;
  }
}

/**
 * Assinatura do que está na tela, só com leituras baratas de DOM: a tela
 * inteira (`lerTela`) custa caro para ficar mandando a cada apresentação.
 */
function contextoDaTela(): string {
  try {
    const p = new URL(location.href).searchParams;
    const vis = document.querySelector<HTMLIFrameElement>("#ifrConteudoVisualizacao, #ifrVisualizacao")?.contentWindow?.location.href ?? "";
    const documento = /[?&]id_documento=(\d+)/.exec(vis)?.[1] ?? "";
    const marcados = document.querySelectorAll("#tblProcessosRecebidos input:checked, #tblProcessosGerados input:checked, #tblProcessosDetalhado input:checked").length;
    return [p.get("acao") ?? "", p.get("id_procedimento") ?? "", documento, marcados].join("|");
  } catch {
    return "";
  }
}

function contextoAtivo(): boolean {
  try {
    return typeof chrome !== "undefined" && Boolean(chrome.runtime?.id);
  } catch {
    return false;
  }
}

/** Canal com o painel: porta, apresentação, reconexão e foco. Comum às telas do SEI e à janela do editor. */
function abrirCanal(
  papel: "sei" | "editor",
  documento: string | undefined,
  executar: (op: string, args: Record<string, unknown>, sinal: AbortSignal) => Promise<unknown>,
  aoCairAPorta?: () => void,
): void {
  const emCurso = new Map<string, AbortController>();
  let porta: chrome.runtime.Port | null = null;
  let intervalo: ReturnType<typeof setInterval> | null = null;
  let pararStorage: (() => void) | null = null;
  let ultimoFoco = document.hasFocus() ? Date.now() : 0;

  const desconectar = () => {
    if (!porta) return;
    const antiga = porta;
    porta = null;
    for (const c of emCurso.values()) c.abort();
    emCurso.clear();
    aoCairAPorta?.();
    try {
      antiga.disconnect();
    } catch {
      /* já morta */
    }
  };

  const pararIntervalo = () => {
    if (intervalo !== null) {
      clearInterval(intervalo);
      intervalo = null;
    }
  };

  const desativar = () => {
    pararIntervalo();
    desconectar();
    for (const c of emCurso.values()) c.abort();
    emCurso.clear();
    pararStorage?.();
    pararStorage = null;
    window.removeEventListener("focus", marcarFoco);
    document.removeEventListener("visibilitychange", aoMudarVisibilidade);
    window.removeEventListener("hashchange", apresentar);
    window.removeEventListener("pagehide", aoOcultarPagina);
    window.removeEventListener("pageshow", aoMostrarPagina);
  };

  const apresentar = () => {
    if (!contextoAtivo()) {
      desativar();
      return;
    }
    if (!porta) return;
    const ola: Apresentacao = {
      canal: CANAL,
      tipo: "ola",
      host: location.host,
      visivel: document.visibilityState === "visible",
      foco: ultimoFoco,
      titulo: document.title,
      papel,
      documento,
      contexto: contextoDaTela(),
    };
    try {
      porta.postMessage(ola);
    } catch {
      desconectar();
    }
  };

  const responder = (origem: chrome.runtime.Port, r: Omit<Resposta, "canal" | "tipo">) => {
    if (porta !== origem) return;
    try {
      origem.postMessage({ canal: CANAL, tipo: "resposta", ...r } satisfies Resposta);
    } catch {
      desconectar();
    }
  };

  async function atender(origem: chrome.runtime.Port, m: MensagemPainel): Promise<void> {
    if (porta !== origem || typeof m.id !== "string" || !m.id) return;
    if (m.tipo === "cancelar") {
      emCurso.get(m.id)?.abort();
      return;
    }
    if (m.tipo !== "pedido" || typeof m.op !== "string" || emCurso.has(m.id)) return;
    const ctl = new AbortController();
    emCurso.set(m.id, ctl);
    try {
      const dados = await executar(m.op, m.args ?? {}, ctl.signal);
      if (!ctl.signal.aborted) responder(origem, { id: m.id, ok: true, dados });
    } catch (e) {
      const erro = ctl.signal.aborted ? new ErroSei("CANCELADO", "Opera\u00E7\u00E3o cancelada.") : comoErroSei(e);
      responder(origem, { id: m.id, ok: false, erro: { codigo: erro.codigo, mensagem: erro.message, detalhe: erro.detalhe } });
    } finally {
      if (emCurso.get(m.id) === ctl) emCurso.delete(m.id);
    }
  }

  function conectar(trocar = false): void {
    if (!contextoAtivo()) {
      desativar();
      return;
    }
    if (porta && !trocar) return;
    if (porta) desconectar();
    try {
      const p = chrome.runtime.connect({ name: CANAL });
      porta = p;
      p.onDisconnect.addListener(() => {
        try {
          void chrome.runtime.lastError;
        } catch {
          /* contexto invalidado */
        }
        if (porta !== p) return;
        porta = null;
        for (const c of emCurso.values()) c.abort();
        emCurso.clear();
        aoCairAPorta?.();
      });
      p.onMessage.addListener((m: unknown) => {
        if (ehDoCanal(m)) void atender(p, m as MensagemPainel);
      });
      apresentar();
    } catch {
      porta = null;
      if (!contextoAtivo()) desativar();
    }
  }

  /** Páginas da extensão já servidas por uma conexão desta aba. */
  const servidos = new Set<string>();
  const marcarServido = (valor: unknown) => {
    const quem = abridorDe(valor);
    if (quem) servidos.add(quem);
  };
  const avisoAberto = async () => {
    if (!contextoAtivo()) {
      desativar();
      return undefined;
    }
    try {
      return (await chrome.storage.local.get(CHAVE_ABERTURA))?.[CHAVE_ABERTURA];
    } catch {
      if (!contextoAtivo()) desativar();
      return undefined;
    }
  };
  const atenderAviso = (valor: unknown) => {
    if (!contextoAtivo()) {
      desativar();
      return;
    }
    if (!precisaConectar(valor, Boolean(porta), servidos)) return;
    // Trocar a porta no meio de uma operação a mataria com "a aba foi
    // recarregada": quem chegou agora espera o fim do que está em curso.
    if (porta && emCurso.size) return;
    conectar(Boolean(porta));
    marcarServido(valor);
  };

  // O painel e o Estúdio reescrevem a chave de tempos em tempos, para alcançar
  // abas que carregaram depois deles.
  try {
    pararStorage = ouvirMudancasDoChrome((mud, area) => {
      if (!contextoAtivo()) {
        desativar();
        return;
      }
      if (area === "local" && mud[CHAVE_ABERTURA]) atenderAviso(mud[CHAVE_ABERTURA].newValue);
    });
  } catch {
    /* contexto invalidado */
  }
  const iniciarIntervalo = () => {
    if (intervalo !== null || !contextoAtivo()) return;
    intervalo = setInterval(() => {
      if (!contextoAtivo()) {
        desativar();
        return;
      }
      if (porta) apresentar();
      void avisoAberto().then(atenderAviso);
    }, 5000);
  };

  const marcarFoco = () => {
    ultimoFoco = Date.now();
    apresentar();
  };
  const aoMudarVisibilidade = () => {
    if (document.visibilityState === "visible") marcarFoco();
  };
  const aoOcultarPagina = () => {
    pararIntervalo();
    desconectar();
  };
  const aoMostrarPagina = (ev: PageTransitionEvent) => {
    if (!contextoAtivo()) {
      desativar();
      return;
    }
    if (!ev.persisted && intervalo !== null) return;
    iniciarIntervalo();
    if (porta) apresentar();
    else void avisoAberto().then(atenderAviso);
  };

  void avisoAberto().then(atenderAviso);
  iniciarIntervalo();
  window.addEventListener("focus", marcarFoco);
  document.addEventListener("visibilitychange", aoMudarVisibilidade);
  window.addEventListener("hashchange", apresentar);
  window.addEventListener("pagehide", aoOcultarPagina);
  window.addEventListener("pageshow", aoMostrarPagina);
}

/**
 * Abre o painel. Chrome: o service worker chama sidePanel.open (o clique do
 * usuário é o gesto exigido). Firefox (sem service worker): abre a página do
 * painel numa aba.
 */
function abrirPainel(): void {
  chrome.runtime.sendMessage({ tipo: "abrirAgente" }).catch(() => window.open(chrome.runtime.getURL("html/agente.html"), "seiProAgente"));
}

/** O legado (ícone da barra do processo, botão do editor) pede o painel por postMessage. */
function escutarPedidoDeAbertura(): void {
  window.addEventListener("message", (ev: MessageEvent) => {
    const m = ev.data as { __seiProAgente?: string } | null;
    if (m?.__seiProAgente === "abrir" && ev.origin === location.origin) abrirPainel();
  });
}

function iniciar(): void {
  if (window.top !== window || window.__seiProAgente) return;
  if (/[?&]acao=editor_montar\b/.test(location.search)) {
    window.__seiProAgente = true;
    escutarPedidoDeAbertura();
    iniciarEditor();
    return;
  }
  // Só telas do SEI com sessão (tem o cabeçalho com a unidade).
  if (!document.querySelector("#lnkInfraUnidade, #frmProtocoloPesquisaRapida")) return;
  window.__seiProAgente = true;
  escutarPedidoDeAbertura();

  // A tela viva, com cache curto: `outerHTML` da caixa tem centenas de KB.
  let cache: { quando: number; pagina: Pagina } | null = null;
  const paginaViva = (): Pagina => {
    if (!cache || Date.now() - cache.quando > 3000) {
      cache = { quando: Date.now(), pagina: { url: location.href, status: 200, html: document.documentElement.outerHTML, doc: document } };
    }
    return cache.pagina;
  };
  const sei = new Sei(location.href, paginaViva);
  // `tela` só mexe no DOM vivo, e por isso fica fora do despacho de operações do
  // núcleo. `fluxo.avaliar` NÃO: ele busca a árvore completa, então é uma
  // operação do núcleo como as outras.
  abrirCanal("sei", undefined, async (op, args, sinal) => {
    if (op === "tela") return lerTela(document, location.href);
    const identidade = () => {
      const c = lerContexto({ url: location.href, status: 200, html: document.documentElement.outerHTML, doc: document });
      return { host: c.host, login: c.usuario.login.trim().toLowerCase(), unidade: c.unidade.id ? { id: c.unidade.id, sigla: c.unidade.sigla } : null };
    };
    if (op === "sessao.escopo") return identidade();
    const { __escopoAssistente: esperado, ...parametros } = args;
    if (typeof esperado === "string") {
      const c = identidade();
      if (!c.host || !c.login || !c.unidade?.id || JSON.stringify([c.host, c.login, c.unidade.id]) !== esperado) {
        throw new ErroSei("SEI_CONTEXTO_MUDOU", "A unidade ou sess\u00E3o mudou antes da opera\u00E7\u00E3o. Nenhuma a\u00E7\u00E3o foi iniciada.");
      }
    }
    let parametrosComTela = parametros;
    if (op === "sei.abrir") {
      parametrosComTela = {
        ...parametros,
        processo_atual_id: new URL(location.href).searchParams.get("id_procedimento") ?? "",
        processo_atual_protocolo: lerTela(document, location.href).processo?.protocolo ?? "",
      };
    } else if ((op === "opcoes" || op === "referencias.buscar") && !parametros.processo) {
      const tela = lerTela(document, location.href);
      if (!tela.sigiloso && tela.processo?.protocolo) {
        parametrosComTela = { ...parametros, processo_atual_protocolo: tela.processo.protocolo };
      }
    }
    const r = await executarOperacao(sei, op, parametrosComTela, sinal);
    // A tela acompanha a escrita (e `sei.abrir` in-place), mas DEPOIS de responder:
    // o painel não espera o recarregamento da árvore para confirmar.
    void acompanharNaTela(op, parametrosComTela, r);
    return r;
  });
  instalarEntradaNoMenu();
  instalarAtalhoNoTopo();
  window.addEventListener("pageshow", () => {
    if (contextoAtivo()) instalarAtalhoNoTopo();
  });
  vigiarFluxo(sei);
}

/**
 * Janela do editor: injeta o script do mundo da página (o CKEditor só existe
 * lá) e repassa `editor.ler` / `editor.escrever` a ele, com um token que só
 * este content script e aquele script conhecem.
 */
function iniciarEditor(): void {
  const MARCA = "seipro-agente-editor";
  const token = crypto.randomUUID();
  const s = document.createElement("script");
  s.src = chrome.runtime.getURL("js/sei-pro-agente-editor.js");
  s.dataset.token = token;
  (document.head ?? document.documentElement).append(s);

  const pendentes = new Map<string, (r: { ok: boolean; dados?: unknown; erro?: string }) => void>();
  window.addEventListener("message", (ev: MessageEvent) => {
    const m = ev.data as { __marca?: string; token?: string; id?: string; resposta?: { ok: boolean; dados?: unknown; erro?: string } };
    if (ev.source !== window || ev.origin !== location.origin || m?.__marca !== MARCA || m.token !== token || !m.resposta || !m.id) return;
    pendentes.get(m.id)?.(m.resposta);
    pendentes.delete(m.id);
  });
  const naPagina = (op: string, args: Record<string, unknown>, sinal: AbortSignal) =>
    new Promise<unknown>((ok, erro) => {
      if (sinal.aborted) {
        erro(new ErroSei("CANCELADO", "Operação cancelada antes do envio ao editor."));
        return;
      }
      const id = crypto.randomUUID();
      const limpar = () => {
        pendentes.delete(id);
        sinal.removeEventListener("abort", abortar);
      };
      const abortar = () => {
        limpar();
        erro(new ErroSei("CANCELADO", "Operação interrompida. Confira o conteúdo do editor antes de repetir."));
      };
      pendentes.set(id, (r) => {
        limpar();
        if (r.ok) ok(r.dados);
        else erro(new ErroSei("SEI_VALIDACAO", r.erro ?? "Falha no editor."));
      });
      sinal.addEventListener("abort", abortar, { once: true });
      if (sinal.aborted) return abortar();
      try {
        window.postMessage({ __marca: MARCA, token, id, op, args }, location.origin !== "null" ? location.origin : "*");
      } catch (e) {
        limpar();
        erro(e);
      }
    });

  // Título do editor: "SEI/ORGAO - 0104018 - Despacho".
  const documento = /\s-\s(\d{6,})\s-\s/.exec(document.title)?.[1];
  abrirCanal("editor", documento, (op, args, sinal) => {
    if (op === "editor.ler") return naPagina("ler", args, sinal);
    if (op === "editor.escrever") return naPagina("escrever", args, sinal);
    return Promise.reject(new ErroSei("ARGUMENTO_INVALIDO", "A janela do editor s\u00F3 atende opera\u00E7\u00F5es do editor."));
  });
}

/**
 * Ícone do Assistente no menu do SEI 4/5, no padrão dos nativos (24×24).
 * A cor vem do link (`currentColor`), que o
 * SEI pinta de #E7E7E7, a mesma dos SVGs nativos. O SEI 3 não tem ícones no menu.
 */
function iconeDoMenu(): SVGSVGElement {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  const path = document.createElementNS(ns, "path");
  svg.setAttribute("width", "24");
  svg.setAttribute("height", "24");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.classList.add("iconMenuPro");
  // Inline porque o sei-pro.css não vem em todo host em que este script roda;
  // a margem é a do `div.infraSidebarMenu img` nativo.
  svg.style.flex = "none";
  svg.style.marginRight = "5px";
  path.setAttribute("fill", "currentColor");
  path.setAttribute(
    "d",
    "M12 2.5 14.6 9.4 21.5 12 14.6 14.6 12 21.5 9.4 14.6 2.5 12 9.4 9.4Z",
  );
  svg.append(path);
  return svg;
}

export const ID_ATALHO_TOPO = "seiRioAssistenteTopo";

function urlDoPainel(): string {
  try {
    return typeof chrome !== "undefined" && chrome.runtime?.getURL ? chrome.runtime.getURL("html/agente.html") : "";
  } catch {
    return "";
  }
}

function iconeDoAtalhoTopo(doc: Document): SVGSVGElement {
  const ns = "http://www.w3.org/2000/svg";
  const svg = doc.createElementNS(ns, "svg");
  const path = doc.createElementNS(ns, "path");
  svg.setAttribute("width", "15");
  svg.setAttribute("height", "15");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.style.flex = "none";
  path.setAttribute("fill", "currentColor");
  path.setAttribute("d", "M12 2.5 14.6 9.4 21.5 12 14.6 14.6 12 21.5 9.4 14.6 2.5 12 9.4 9.4Z");
  svg.append(path);
  return svg;
}

/**
 * Atalho de 1 clique na barra superior do SEI ("Assistente").
 * Idempotente: chamadas repetidas devolvem o elemento já inserido sem duplicar.
 */
export function instalarAtalhoNoTopo(doc: Document = document, aoClicar?: () => void): HTMLElement | null {
  const existente = doc.getElementById(ID_ATALHO_TOPO);
  if (existente) return existente;
  const barra = doc.querySelector<HTMLElement>("#divInfraBarraSistemaPadraoD, #divInfraBarraSistemaDireita, #divInfraBarraSistemaD");
  if (!barra) return null;

  const titulo = "Abrir o Assistente de IA do SEIRIO Plus no painel lateral";
  const painel = urlDoPainel();
  let controle: HTMLElement;
  if (painel.startsWith("moz-extension://") && !aoClicar) {
    const a = doc.createElement("a");
    a.href = painel;
    a.target = "seiProAgente";
    a.rel = "noopener";
    controle = a;
  } else {
    const b = doc.createElement("button");
    b.type = "button";
    b.addEventListener("click", (ev) => {
      ev.preventDefault();
      (aoClicar ?? abrirPainel)();
    });
    controle = b;
  }
  controle.id = ID_ATALHO_TOPO;
  controle.className = "sr-assistente-topo";
  controle.title = titulo;
  controle.setAttribute("aria-label", titulo);

  const rotulo = doc.createElement("span");
  rotulo.className = "sr-assistente-topo-rotulo";
  rotulo.textContent = "Assistente";
  controle.append(iconeDoAtalhoTopo(doc), rotulo);

  const alvo: HTMLElement =
    barra.id === "divInfraBarraSistemaPadraoD"
      ? (() => {
          const wrap = doc.createElement("div");
          wrap.className = "nav-item d-flex align-items-center infraAcaoBarraSistema sr-assistente-topo-wrap";
          wrap.append(controle);
          return wrap;
        })()
      : controle;

  const primeiroIcone = [...barra.children].find((el) => el.classList.contains("infraAcaoBarraSistema"));
  if (primeiroIcone) barra.insertBefore(alvo, primeiroIcone);
  else barra.append(alvo);
  return controle;
}

/** O item do menu pede ao service worker que abra o painel do Assistente de IA. */
function instalarEntradaNoMenu(): void {
  // Mesmo lugar em que o legado põe os itens do SEI Pro (`idMenu` em sei-functions-pro.js):
  // a lista de primeiro nível do menu lateral (SEI 4/5) ou da área esquerda (SEI 3).
  const menu = document.querySelector(
    "#divInfraSidebarMenu #infraMenu, #divInfraSidebarMenu #main-menu, #divInfraAreaTelaE #infraMenu, #divInfraAreaTelaE #main-menu, #infraMenu, #main-menu",
  );
  if (!menu || document.getElementById("seiProAgenteMenu")) return;
  const lista = menu.tagName === "UL" ? menu : (menu.querySelector(":scope > ul") ?? menu);
  const li = document.createElement("li");
  const a = document.createElement("a");
  const rotulo = document.createElement("span");
  a.id = "seiProAgenteMenu";
  a.href = "#";
  a.className = "newLinksMenuPro";
  a.title = "Abrir o Assistente de IA no painel lateral";
  rotulo.textContent = "Assistente de IA";
  if (menu.id === "infraMenu") a.append(iconeDoMenu());
  a.append(rotulo);
  // Firefox (manifest v2, sem service worker): o item é um link comum para a
  // página do painel (web_accessible_resource) — o Firefox recusa window.open
  // de endereço da extensão feito pelo content script. Chrome: o service
  // worker abre o painel lateral, e o clique precisa ser o gesto do usuário.
  const painel = chrome.runtime.getURL("html/agente.html");
  if (painel.startsWith("moz-extension://")) {
    a.href = painel;
    a.target = "seiProAgente";
    a.rel = "noopener";
  } else {
    a.addEventListener("click", (ev) => {
      ev.preventDefault();
      abrirPainel();
    });
  }
  li.append(a);
  lista.append(li);
}

/**
 * Depois de o agente escrever: a tela do SEI mostra o que aconteceu.
 *
 * Criar documento pela ponte deixava a árvore velha — o documento existia no
 * SEI e não aparecia até alguém recarregar à mão. Aqui a árvore é relida e o
 * documento novo abre no visualizador, como se a pessoa tivesse clicado nele.
 *
 * Nunca estoura: se a árvore não voltar ou o nó não aparecer, o SEI fica como
 * estava. Uma cortesia de tela não pode virar erro em cima de uma escrita que
 * DEU CERTO.
 */
async function acompanharNaTela(op: string, args: Record<string, unknown>, resultado: unknown): Promise<void> {
  try {
    const processoAtual = {
      idProcedimento: new URL(location.href).searchParams.get("id_procedimento") ?? "",
      protocolo: lerTela(document, location.href).processo?.protocolo ?? "",
    };
    const alvo = alvoParaMostrar(op, args, resultado, processoAtual);
    if (!alvo) return;
    if (alvo.recarregarArvore) await recarregarArvore(document);
    await abrirNoVisualizador(document, alvo);
  } catch {
    /* a escrita no SEI já deu certo; o resto é enfeite */
  }
}

/**
 * O Estúdio de Fluxo dentro da página do SEI: cartão na capa do processo e
 * bolinha no ícone do Agente de IA.
 *
 * Roda AQUI, e não no painel, porque o cartão da capa precisa aparecer para
 * quem está lendo o processo — exigir o painel aberto para ver um aviso que
 * mora na página do SEI não faria sentido.
 *
 * Quem não usa o Estúdio não paga nada: sem fluxo LIGADO no `chrome.storage`,
 * a função sai antes de tocar no SEI.
 */
function vigiarFluxo(sei: Sei): void {
  let ultimo = "";
  let emCurso = false;
  let cartao: ReturnType<typeof cartaoDaCapa> | null = null;
  let protocoloAtual = "";
  let etapaAtual = "";

  let timerPintar: ReturnType<typeof setInterval> | null = null;
  let timerConferir: ReturnType<typeof setInterval> | null = null;
  let pararStorageFluxo: (() => void) | null = null;

  const pararFluxo = () => {
    if (timerPintar !== null) {
      clearInterval(timerPintar);
      timerPintar = null;
    }
    if (timerConferir !== null) {
      clearInterval(timerConferir);
      timerConferir = null;
    }
  };

  const desativarFluxo = () => {
    pararFluxo();
    pararStorageFluxo?.();
    pararStorageFluxo = null;
    window.removeEventListener("pagehide", pararFluxo);
    window.removeEventListener("pageshow", aoVoltarFluxo);
  };

  const ler = async <T,>(chave: string, vazio: T): Promise<T> => {
    if (!contextoAtivo()) {
      desativarFluxo();
      return vazio;
    }
    try {
      return ((await chrome.storage.local.get(chave))?.[chave] as T) ?? vazio;
    } catch {
      if (!contextoAtivo()) desativarFluxo();
      return vazio;
    }
  };

  /** Repõe o que o legado apaga ao redesenhar a capa e a barra (a cada 1,5 s). */
  const pintar = () => {
    if (!contextoAtivo()) {
      desativarFluxo();
      return;
    }
    marcarAvisoDeFluxo(document, cartao !== null);
    // Duas telas, o mesmo cartão: a capa só existe quando o processo abre nela,
    // e abrir pelo número cai num documento — aí quem fala é a faixa da barra.
    const acoesDoCartao = {
      abrirAgente: abrirPainel,
      ignorar: () => {
        void (async () => {
          const mapa = await ler<Ignorados>(CHAVE_IGNORADOS, {});
          await chrome.storage.local.set({ [CHAVE_IGNORADOS]: comIgnorada(mapa, protocoloAtual, etapaAtual) }).catch(() => undefined);
          cartao = null;
          ultimo = "";
          pintar();
        })();
      },
    };
    // A faixa é o lugar que SEMPRE existe; com a capa aberta, o cartão grande
    // já diz tudo e repetir na faixa seria a mesma frase duas vezes na tela.
    const naCapa = mostrarCartaoNaCapa(document, cartao, acoesDoCartao);
    mostrarFaixaNaBarra(document, naCapa ? null : cartao, acoesDoCartao);
  };

  const conferir = async () => {
    if (emCurso) return;
    if (!contextoAtivo()) {
      desativarFluxo();
      return;
    }
    const tela = lerTela(document, location.href);
    const protocolo = tela.processo?.protocolo ?? "";
    const fluxos = await ler<Fluxo[]>(CHAVE_FLUXOS, []);
    const ligados = Array.isArray(fluxos) ? fluxos.filter((f) => f.ativo) : [];
    // A assinatura inclui os fluxos: mexer no Estúdio precisa refazer a conta.
    const chave = `${protocolo}|${tela.sigiloso ? "s" : ""}|${ligados.map((f) => `${f.id}:${f.atualizadoEm}`).join(",")}`;
    if (chave === ultimo) return;
    ultimo = chave;
    if (!protocolo || tela.sigiloso || !ligados.length) {
      cartao = null;
      pintar();
      return;
    }
    emCurso = true;
    try {
      const r = (await executarOperacao(
        sei,
        "fluxo.avaliar",
        { processo: protocolo, tipo: tela.processo?.tipo, fluxos: ligados, ignorados: await ler<Ignorados>(CHAVE_IGNORADOS, {}), unidade: tela.unidade },
        new AbortController().signal,
      )) as RespostaFluxo;
      const s = r.sugestao;
      const fluxo = s ? ligados.find((f) => f.id === s.fluxoId) : undefined;
      const nome = (id: string) => fluxo?.etapas.find((e) => e.id === id)?.nome ?? id;
      cartao =
        s && fluxo
          ? cartaoDaCapa({
              fluxo: fluxo.nome,
              etapa: nome(s.etapaId),
              etapaAnterior: nome(s.etapaAnteriorId),
              anterior: s.anterior,
              cumpridas: s.cumpridas.map((c) => ({ etapa: nome(c.etapaId), numero: c.numero, titulo: c.titulo })),
            })
          : null;
      protocoloAtual = protocolo;
      etapaAtual = s?.etapaId ?? "";
    } catch {
      // Processo sem permissão, sessão caída, rede do órgão: o cartão some, e o
      // SEI segue igual. Nada disto pode estourar na tela de quem só quer ler.
      cartao = null;
    } finally {
      emCurso = false;
      pintar();
    }
  };

  const iniciarFluxo = () => {
    if (!contextoAtivo()) return;
    if (timerPintar === null) timerPintar = setInterval(pintar, 2000);
    if (timerConferir === null) timerConferir = setInterval(() => void conferir(), 5000);
  };

  const aoVoltarFluxo = (ev: PageTransitionEvent) => {
    if (!contextoAtivo()) {
      desativarFluxo();
      return;
    }
    if (!ev.persisted && timerConferir !== null) return;
    iniciarFluxo();
    void conferir();
  };

  void conferir();
  iniciarFluxo();
  window.addEventListener("pagehide", pararFluxo);
  window.addEventListener("pageshow", aoVoltarFluxo);
  try {
    pararStorageFluxo = ouvirMudancasDoChrome((mud, area) => {
      if (!contextoAtivo()) {
        desativarFluxo();
        return;
      }
      if (area === "local" && (mud[CHAVE_FLUXOS] || mud[CHAVE_IGNORADOS])) {
        ultimo = "";
        void conferir();
      }
    });
  } catch {
    /* contexto invalidado */
  }
}

if (typeof window !== "undefined" && typeof document !== "undefined") iniciar();
