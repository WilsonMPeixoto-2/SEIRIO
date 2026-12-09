/** Conteúdo isolado: monta a ação apenas nas telas suportadas e no editor com pedido. */
import { opcaoLegadaMarcada } from '../../sei-comum/src/opcoes/legadas';
import { contextoDaExtensaoInvalidado, ouvirMudancasDoChrome } from '../../sei-comum/src/armazenamento/area';
import { ehTelaEditor, limparSeHouverPedido } from './editor';
import { ehTelaGerar, montarBotoes, seiAntesDo5 } from './gerar';
const OPCAO = 'modelolimpo';
let desmontar: (() => void) | undefined;
let parar: (() => void) | undefined;
let geracao = 0;
let editorIniciado = false;
function versaoSei(): string | null { try { return sessionStorage.getItem('versaoSei'); } catch { return null; } }
function ocultar() {
  geracao++;
  parar?.(); parar = undefined;
  desmontar?.(); desmontar = undefined;
}
async function iniciar() {
  ocultar();
  const vez = geracao;
  const gerar = ehTelaGerar(document) && !seiAntesDo5(versaoSei());
  const editor = !gerar && ehTelaEditor(document);
  if (!gerar && !editor) return;
  try {
    const itens = await chrome.storage.sync.get('dataValues');
    if (vez !== geracao) return;
    const aplicar = (valor: unknown) => {
      const ativa = opcaoLegadaMarcada(valor, OPCAO);
      if (!ativa) { desmontar?.(); desmontar = undefined; }
      else if (!desmontar && !document.querySelector('[data-spro-modelo-limpo]')) desmontar = montarBotoes(document);
    };
    if (gerar) {
      aplicar(itens.dataValues);
      parar = ouvirMudancasDoChrome((mud, area) => {
        if (vez === geracao && area === 'sync' && mud.dataValues) aplicar(mud.dataValues.newValue);
      });
    } else if (!editorIniciado && opcaoLegadaMarcada(itens.dataValues, OPCAO)) {
      editorIniciado = true;
      await limparSeHouverPedido(document);
    }
  } catch (e) { if (!contextoDaExtensaoInvalidado(e)) console.warn('[SEIRIO] Modelo Limpo não executado:', e instanceof Error ? e.message : 'falha de inicialização'); }
}
window.addEventListener('pagehide', ocultar);
window.addEventListener('pageshow', ev => { if (ev.persisted) void iniciar(); });
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => void iniciar(), { once: true });
else void iniciar();
