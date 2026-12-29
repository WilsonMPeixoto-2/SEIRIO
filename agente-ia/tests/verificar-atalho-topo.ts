/**
 * Testes unitários do atalho de 1 clique "Assistente" na barra superior do SEI.
 */

import { DOMParser as DOMParserLinkedom } from "linkedom";
import { ID_ATALHO_TOPO, instalarAtalhoNoTopo } from "../src/ponte/aba";
import { checar, secao } from "./util";

function parse(html: string): Document {
  return new DOMParserLinkedom().parseFromString(html, "text/html") as unknown as Document;
}

export function verificarAtalhoTopo(): void {
  secao("aba: atalho Assistente na barra superior do SEI");
  {
    const doc = parse(`<!doctype html><html><body>
      <div id="divInfraBarraSistemaPadrao">
        <div id="divInfraBarraSistemaPadraoD" class="navbar-nav">
          <div class="nav-item"><form id="frmProtocoloPesquisaRapida"><input id="txtPesquisaRapida"></form></div>
          <div class="nav-item"><a id="lnkInfraUnidade" href="#">E/4a.CRE/GAD</a></div>
          <div class="nav-item infraAcaoBarraSistema"><a id="lnkControleProcessos" href="#">Controle</a></div>
          <div class="nav-item infraAcaoBarraSistema"><a id="lnkPainelControle" href="#">Painel</a></div>
        </div>
      </div>
      <div id="divInfraAreaTelaE"><ul id="infraMenu"><li><a id="seiProAgenteMenu" href="#">Assistente de IA</a></li></ul></div>
    </body></html>`);

    let cliques = 0;
    const botao = instalarAtalhoNoTopo(doc, () => {
      cliques += 1;
    });
    checar("injeta botao na barra padrao direita do SEI 4/5", botao !== null && botao.id === ID_ATALHO_TOPO && botao.tagName === "BUTTON");
    checar("botao possui rotulo visivel Assistente e icone SVG decorativo", Boolean(botao?.textContent?.includes("Assistente")) && botao?.querySelector('svg[aria-hidden="true"]') !== null);
    checar("preserva seletor de unidade e item do menu lateral", doc.getElementById("lnkInfraUnidade")?.textContent === "E/4a.CRE/GAD" && doc.getElementById("seiProAgenteMenu") !== null);

    const barra = doc.getElementById("divInfraBarraSistemaPadraoD")!;
    const itens = [...barra.children];
    const idxUnidade = itens.findIndex((el) => el.querySelector("#lnkInfraUnidade") !== null);
    const idxAtalho = itens.findIndex((el) => el.querySelector(`#${ID_ATALHO_TOPO}`) !== null || el.id === ID_ATALHO_TOPO);
    const idxControle = itens.findIndex((el) => el.querySelector("#lnkControleProcessos") !== null);
    checar("posiciona atalho apos a unidade e antes dos icones da barra", idxUnidade >= 0 && idxAtalho > idxUnidade && idxAtalho < idxControle, { idxUnidade, idxAtalho, idxControle });

    botao?.dispatchEvent(new doc.defaultView!.Event("click", { bubbles: true, cancelable: true }));
    checar("clique dispara acao de abertura do painel", cliques === 1, cliques);

    const repetido = instalarAtalhoNoTopo(doc, () => {
      cliques += 100;
    });
    checar("chamada repetida e idempotente e nao duplica botao", repetido === botao && doc.querySelectorAll(`#${ID_ATALHO_TOPO}`).length === 1);
    botao?.dispatchEvent(new doc.defaultView!.Event("click", { bubbles: true, cancelable: true }));
    checar("chamada repetida nao registra ouvinte duplicado", cliques === 2, cliques);
  }

  secao("aba: fallback de containers, pagina de login e Firefox");
  {
    const docDireita = parse(`<!doctype html><html><body><div id="divInfraBarraSistemaDireita"><a id="lnkControleProcessos"></a></div></body></html>`);
    const b1 = instalarAtalhoNoTopo(docDireita, () => undefined);
    checar("suporta container alternativo #divInfraBarraSistemaDireita", b1 !== null && docDireita.getElementById(ID_ATALHO_TOPO) === b1);

    const docSei3 = parse(`<!doctype html><html><body><div id="divInfraBarraSistemaD"><a id="lnkInfraUnidade">GAD</a></div></body></html>`);
    const b2 = instalarAtalhoNoTopo(docSei3, () => undefined);
    checar("suporta barra do SEI 3 #divInfraBarraSistemaD", b2 !== null && docSei3.getElementById(ID_ATALHO_TOPO) === b2);

    const docLogin = parse(`<!doctype html><html><body><form id="frmLogin"><input id="txtUsuario"><input id="pwdSenha" type="password"></form></body></html>`);
    const bLogin = instalarAtalhoNoTopo(docLogin, () => undefined);
    checar("nao injeta em tela de login sem barra do SEI", bLogin === null && docLogin.getElementById(ID_ATALHO_TOPO) === null);

    const chromeAntes = (globalThis as { chrome?: unknown }).chrome;
    try {
      (globalThis as { chrome?: unknown }).chrome = {
        runtime: { getURL: (p: string) => `moz-extension://ext-id/${p}` },
      };
      const docFf = parse(`<!doctype html><html><body><div id="divInfraBarraSistemaPadraoD"></div></body></html>`);
      const link = instalarAtalhoNoTopo(docFf);
      checar(
        "no Firefox cria link direto para html/agente.html",
        link !== null && link.tagName === "A" && link.getAttribute("href") === "moz-extension://ext-id/html/agente.html" && link.getAttribute("target") === "seiProAgente",
      );
    } finally {
      (globalThis as { chrome?: unknown }).chrome = chromeAntes;
    }
  }
}
