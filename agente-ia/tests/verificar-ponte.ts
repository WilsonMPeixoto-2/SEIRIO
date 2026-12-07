/**
 * Quem a aba do SEI precisa servir.
 *
 * `chrome.runtime.onConnect` só dispara no MOMENTO do `connect`: uma página da
 * extensão aberta DEPOIS de a aba já ter conectado não recebe porta nenhuma.
 * Era o caso real do fluxo normal de uso — painel aberto, clico no botão do
 * Estúdio, e o Estúdio dizia "Nenhuma aba do SEI conectada".
 *
 * A aba refaz a conexão quando vê um ABRIDOR novo. O que ela não pode fazer é
 * refazer a cada renovação do mesmo abridor: o painel reescreve o aviso a cada
 * 60 s, e reconectar nessa cadência mataria operação em curso e encheria o SEI
 * de churn.
 */

import { readFileSync } from "node:fs";
import { abridorDe, CANAL, precisaConectar } from "../src/ponte/protocolo";
import { PontePainel } from "../src/ponte/cliente";
import { checar, lanca, secao } from "./util";

export function verificarPonte(): void {
  secao("ponte: quando a aba (re)conecta");
  const servidos = new Set<string>();

  checar("sem aviso nenhum, nao conecta", precisaConectar(undefined, false, servidos) === false);
  checar("aviso novo e sem porta: conecta", precisaConectar({ id: "painel-1", quando: 1 }, false, servidos));

  servidos.add("painel-1");
  checar("mesmo abridor renovando, com porta viva: NAO reconecta", precisaConectar({ id: "painel-1", quando: 2 }, true, servidos) === false);
  checar("abridor NOVO com porta viva: reconecta, para servi-lo", precisaConectar({ id: "estudio-1", quando: 3 }, true, servidos));
  servidos.add("estudio-1");
  checar("depois de servido, o estudio renovando nao reconecta", precisaConectar({ id: "estudio-1", quando: 4 }, true, servidos) === false);
  checar("e o painel renovando tambem nao", precisaConectar({ id: "painel-1", quando: 5 }, true, servidos) === false);
  checar("porta caida e abridor ja servido: conecta de novo", precisaConectar({ id: "painel-1", quando: 6 }, false, servidos));

  secao("ponte: aviso no formato antigo");
  // Durante uma atualizacao, uma aba com o content script NOVO pode ver o aviso
  // gravado por um painel ANTIGO, que era so um numero.
  checar("numero vira abridor", abridorDe(1790202322314) === "1790202322314");
  checar("objeto novo da o id", abridorDe({ id: "painel-1", quando: 9 }) === "painel-1");
  checar("valor vazio nao da abridor", abridorDe(undefined) === null && abridorDe(0) === null);
  const antigos = new Set<string>();
  checar("aviso antigo conecta uma vez", precisaConectar(1790202322314, false, antigos));
  antigos.add("1790202322314");
  checar("e o mesmo numero nao reconecta", precisaConectar(1790202322314, true, antigos) === false);

  secao("ponte/aba: ciclo de vida MV3 (bfcache, invalidacao e corrida de onDisconnect)");
  const aba = readFileSync(new URL("../src/ponte/aba.ts", import.meta.url), "utf8");
  checar("aba verifica contextoAtivo", /function contextoAtivo/.test(aba));
  checar("onDisconnect ignora porta antiga substituida", /if\s*\(\s*porta\s*!==\s*p\s*\)\s*return/.test(aba));
  checar("aba pausa/retoma em pagehide e pageshow", /pagehide/.test(aba) && /pageshow/.test(aba));
}

/** Portas simuladas, sem navegador ou SEI real. */
export async function verificarPontePainel(): Promise<void> {
  secao("ponte/painel: isolamento, cancelamento e desconexão");
  function evento<T extends unknown[]>() {
    const ouvintes: Array<(...args: T) => void> = [];
    return { addListener: (fn: (...args: T) => void) => ouvintes.push(fn), emitir: (...args: T) => ouvintes.forEach((f) => f(...args)) };
  }
  function porta(id: number) {
    const enviados: Array<{ tipo: string; id: string }> = [];
    const p = { name: CANAL, sender: { tab: { id, windowId: 1 } }, onMessage: evento<[unknown]>(), onDisconnect: evento<[]>(), postMessage: (m: { tipo: string; id: string }) => enviados.push(m) };
    return { p, enviados };
  }
  const conectar = evento<[unknown]>();
  const anteriores = { chrome: globalThis.chrome, addEventListener: globalThis.addEventListener, setInterval: globalThis.setInterval };
  Object.assign(globalThis, {
    chrome: { windows: { getCurrent: async () => ({ id: 1 }) }, runtime: { onConnect: conectar }, storage: { local: { set: async () => {}, remove: async () => {} } } },
    addEventListener: () => {}, setInterval: () => 0,
  });
  try {
    const painel = new PontePainel();
    await painel.iniciar();
    const a = porta(1), b = porta(2);
    conectar.emitir(a.p);
    conectar.emitir(b.p);
    painel.fixar(1);
    const ctl = new AbortController();
    ctl.abort();
    checar("pré-cancelamento não envia pedido", (await lanca(() => painel.executar("ler", {}, ctl.signal)))?.codigo === "CANCELADO" && a.enviados.length === 0);
    const promessa = painel.executar("ler", {});
    const id = a.enviados.at(-1)?.id;
    b.p.onMessage.emitir({ canal: CANAL, tipo: "resposta", id, ok: true, dados: "outra aba" });
    a.p.onMessage.emitir({ canal: CANAL, tipo: "resposta", id, ok: true, dados: "aba correta" });
    checar("resposta só é aceita da porta destinatária", (await promessa) === "aba correta");
    const ativo = new AbortController();
    const pendente = lanca(() => painel.executar("ler", {}, ativo.signal));
    ativo.abort();
    checar("cancelamento em voo envia mensagem e encerra pedido", (await pendente)?.codigo === "CANCELADO" && a.enviados.at(-1)?.tipo === "cancelar");
    const cai = lanca(() => painel.executar("ler", {}));
    a.p.onDisconnect.emitir();
    checar("desconexão rejeita pedido pendente", (await cai)?.codigo === "SEI_ABA_FECHADA");
    painel.fixar(2);
    b.p.postMessage = () => { throw new Error("porta fechada"); };
    checar("erro no despacho é tipado e não deixa timeout pendente", (await lanca(() => painel.executar("ler", {})))?.codigo === "SEI_ABA_FECHADA");
  } finally {
    Object.assign(globalThis, anteriores);
  }
}
