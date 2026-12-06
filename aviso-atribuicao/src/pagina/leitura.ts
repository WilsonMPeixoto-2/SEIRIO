import type { ProcessoNaCaixa } from "@nucleo/dominio/caixa";
import { lerCaixaDaPagina } from "@nucleo/dominio/caixa";
import { caixaInteira, filtroAtivoNaCaixa } from "@nucleo/dominio/caixaTela";
import { paginaDe } from "@nucleo/sessao/pagina";

/** Processos da tela atribuidos ao login (sem diferenciar maiusculas), lidos do DOM, sem requisicao. */
export function meusNaTela(doc: Document, url: string, login: string): ProcessoNaCaixa[] {
  const alvo = login.trim().toLowerCase();
  if (!alvo) return [];
  return lerCaixaDaPagina(paginaDe(doc, url)).filter((p) => p.atribuido.trim().toLowerCase() === alvo);
}

/** Atributo que os modulos poem no iframe do modal (`ConfigModal.atributoIframe`, ex.: data-spro-processos-lote-modal). */
const MARCA_MODAL = /^data-spro-.+-modal$/;
/** Checkboxes de selecao da tabela nativa (resumida e detalhada). */
const CHECKS_NATIVOS =
  "#tblProcessosRecebidos input[type=checkbox], #tblProcessosGerados input[type=checkbox], #tblProcessosDetalhado input[type=checkbox]";

function marcado(raiz: ParentNode | null | undefined, seletor: string): boolean {
  return !!raiz && [...raiz.querySelectorAll<HTMLInputElement>(seletor)].some((c) => c.checked);
}

const TIPOS_TEXTO = new Set(["", "text", "search", "email", "url", "tel", "number", "password"]);

function elementoEditavel(el: Element | null | undefined): boolean {
  if (!el) return false;
  const tag = el.tagName.toUpperCase();
  if (tag === "TEXTAREA") return true;
  if (tag === "INPUT") {
    const tipo = (el.getAttribute("type") ?? "").trim().toLowerCase();
    return TIPOS_TEXTO.has(tipo);
  }
  const ce = el.getAttribute("contenteditable");
  return (el as HTMLElement).isContentEditable === true || ce === "" || ce === "true";
}

function temEdicaoAberta(raiz: ParentNode | null | undefined): boolean {
  if (!raiz) return false;
  if (raiz.querySelector("dialog[open], .spro-pi-editor")) return true;
  for (const ta of raiz.querySelectorAll<HTMLTextAreaElement>("textarea")) {
    if (!ta.hidden && ta.style.display !== "none" && ta.value.trim() !== "") return true;
  }
  return false;
}

/**
 * Ha trabalho em curso na tela do Controle? Modal de um modulo do SEI Pro (inclusive minimizado
 * na pastilha: os resultados do lote ainda nao confirmados nao sao gravados), `<dialog>` aberto,
 * dialogo do jQuery UI visivel, editor/rascunho aberto, campo editavel focado ou processo marcado
 * (tabela nativa ou Grade). Com algo assim, a recarga tiraria o usuario do que esta fazendo.
 */
export function telaOcupada(doc: Document): boolean {
  for (const f of doc.querySelectorAll("iframe")) if ([...f.attributes].some((a) => MARCA_MODAL.test(a.name))) return true;
  if (temEdicaoAberta(doc)) return true;
  if (elementoEditavel(doc.activeElement)) return true;
  for (const d of doc.querySelectorAll<HTMLElement>(".ui-dialog")) {
    if (!d.hidden && d.style.display !== "none") return true;
  }
  if (marcado(doc, CHECKS_NATIVOS)) return true;
  // A Grade desenha num shadow root aberto; `.spro-cb` sao as caixas de selecao (as demais sao de configuracao).
  const sombra = doc.querySelector("#spro-grade")?.shadowRoot;
  if (marcado(sombra, "input.spro-cb")) return true;
  if (temEdicaoAberta(sombra)) return true;
  return elementoEditavel((sombra as (ShadowRoot & { activeElement?: Element | null }) | undefined)?.activeElement);
}

/**
 * A leitura dos "atribuidos a mim" esta completa? Vale quando o UNICO filtro ativo e o
 * "atribuidos a mim" (`hdnMeusProcessos` = "M", o valor de `verMeusProcessos('M')` no SEI) e o
 * recorte inteiro esta na tela: entao o conjunto visivel dos meus e o conjunto todo. Confere os
 * demais filtros numa copia da pagina sem o dos meus, sem mexer na tela viva.
 */
export function leituraCompletaDosMeus(doc: Document): boolean {
  const meus = doc.querySelector("#hdnMeusProcessos")?.getAttribute("value")?.trim() ?? "";
  if (!meus || meus === "T" || !caixaInteira(doc)) return false;
  const copia = doc.cloneNode(true) as Document;
  copia.querySelector("#hdnMeusProcessos")?.setAttribute("value", "T");
  // A caixinha do proprio filtro (com o X que o libera) nao e outro filtro.
  const caixinha =
    copia.querySelector("#divFiltroMeusProcessos") ?? copia.querySelector("#ancLiberarMeusProcessos")?.closest(".caixaFiltroControle");
  caixinha?.classList.remove("caixaFiltroControle");
  return filtroAtivoNaCaixa(copia) === null;
}

/** Menu do SEI (4.x/5: ul#infraMenu dentro de #divInfraSidebarMenu; #main-menu em telas antigas). */
const MENU = "#infraMenu, #main-menu, #divInfraSidebarMenu";

function linkDoControle(raiz: ParentNode, base: URL): string | null {
  for (const a of raiz.querySelectorAll("a[href*='acao=procedimento_controlar']")) {
    try {
      const u = new URL(a.getAttribute("href") ?? "", base);
      if (u.origin === base.origin && u.searchParams.get("acao") === "procedimento_controlar") return u.href;
    } catch {
      // href invalido: ignora
    }
  }
  return null;
}

/**
 * Endereco para recarregar o Controle por GET. A tela pode ser resultado de um POST
 * (filtro, marcador, paginacao) e `location.reload()` reenviaria o formulario, abrindo o
 * dialogo de reenvio na aba oculta. Vale o link do menu para o Controle, da mesma origem;
 * sem ele, o primeiro link assim no documento; sem nenhum, o endereco atual.
 */
export function urlDeRecarga(doc: Document, atual: string): string {
  const base = new URL(atual);
  for (const menu of doc.querySelectorAll(MENU)) {
    const u = linkDoControle(menu, base);
    if (u) return u;
  }
  return linkDoControle(doc, base) ?? atual;
}
