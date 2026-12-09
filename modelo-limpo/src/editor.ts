/**
 * Editor do documento recém-gerado (`acao=editor_montar`, CK5). Se a tela "Gerar Documento" deixou um pedido
 * para este processo, limpa cada seção editável a partir do HTML que o SEI copiou e põe o resultado no
 * editor, sem salvar. Sem pedido, o editor fica como o SEI entregou.
 */

import { h } from '../../sei-comum/src/ui/dom';
import { CHAVE_PEDIDO, pedidoValido, retirarPedido, type Pedido } from './pedido';
import { prepararLimpeza, scriptDaConfiguracao, somar } from './preparar';

const MARCA = 'seipro-modelo-limpo';

export function ehTelaEditor(doc: Document): boolean {
  return /[?&]acao=editor_montar\b/.test(doc.location?.href ?? '') && !!scriptDaConfiguracao(doc);
}

export async function limparSeHouverPedido(doc: Document): Promise<void> {
  const texto = scriptDaConfiguracao(doc);
  if (!texto) return;
  const itens = await chrome.storage.local.get(CHAVE_PEDIDO);
  const pedido = itens[CHAVE_PEDIDO] as Pedido | undefined;
  if (!pedido) return;
  let preparo: ReturnType<typeof prepararLimpeza>;
  try {
    preparo = prepararLimpeza(texto, doc.location.href);
  } catch (e) {
    aviso(doc, 'erro', `Não foi possível ler o editor para limpar o modelo: ${e instanceof Error ? e.message : String(e)}`);
    return;
  }
  if (!pedidoValido(pedido, preparo.idProcedimento, Date.now())) return;
  const url = new URL(doc.location.href);
  const documento = url.searchParams.get('id_documento');
  if (!documento || !/^\d+$/.test(documento) || (url.searchParams.has('id_procedimento') && url.searchParams.get('id_procedimento') !== pedido.idProcedimento)) return;
  if (!preparo.secoes.length) {
    aviso(doc, 'erro', 'Nenhuma seção editável neste documento: nada foi limpo.');
    return;
  }
  const secoes = Object.fromEntries(preparo.secoes.map((s) => [s.raiz, s.html]));
  const resposta = await enviarParaPagina(doc, secoes, documento, pedido);
  if (!resposta.ok) {
    aviso(doc, 'erro', `Limpeza não confirmada: ${resposta.erro ?? 'erro desconhecido'}. Confira o rascunho antes de salvar; Ctrl+Z desfaz uma aplicação concluída.`);
    return;
  }
  const r = somar(preparo.secoes.filter((s) => resposta.raizes?.includes(s.raiz)));
  const partes = [
    r.folhasRemovidas ? `${r.folhasRemovidas} folha(s) de estilo externa(s) removida(s)` : '',
    r.classesTrocadas ? `${r.classesTrocadas} parágrafo(s) com estilo do órgão` : '',
    r.negritosRecuperados ? `${r.negritosRecuperados} negrito(s) recuperado(s)` : '',
    r.titulosConvertidos ? `${r.titulosConvertidos} título(s) convertido(s)` : '',
    r.listasComNumeroEscrito ? `${r.listasComNumeroEscrito} lista(s) com número escrito no texto` : '',
  ].filter(Boolean);
  aviso(
    doc,
    'ok',
    `Modelo ${pedido.modelo} limpo${partes.length ? `: ${partes.join(', ')}` : ''}. Revise e salve. Ctrl+Z desfaz a limpeza.`,
  );
}

type Resposta = { ok: boolean; pronta?: boolean; raizes?: string[]; erro?: string };
function enviarParaPagina(doc: Document, secoes: Record<string, string>, documento: string, pedido: Pedido): Promise<Resposta> {
  const token = crypto.randomUUID();
  const origem = doc.location.origin;
  return new Promise((resolver) => {
    let encerrado = false;
    let confirmando = false;
    const s = doc.createElement('script');
    const postar = (op: string, dados = {}) => { if (origem !== 'null') window.postMessage({ __marca: MARCA, token, op, ...dados }, origem); };
    const limite = setTimeout(() => terminar({ ok: false, erro: 'o editor não respondeu ou o prazo expirou' }), 40_000);
    const sair = () => terminar({ ok: false, erro: 'a página foi encerrada' });
    function terminar(r: Resposta) {
      if (encerrado) return;
      encerrado = true;
      clearTimeout(limite);
      window.removeEventListener('message', ouvir);
      window.removeEventListener('pagehide', sair);
      s.remove();
      postar('cancelar');
      resolver(r);
    }
    async function confirmar() {
      if (confirmando || encerrado) return;
      confirmando = true;
      try {
        const aceitar = window.confirm(`Limpar a formatação do modelo ${pedido.modelo} NESTE documento? Confira o documento aberto. A limpeza só atua se o rascunho continuar igual ao modelo original. Nada é salvo automaticamente.`);
        if (!aceitar) {
          await retirarPedido(pedido, false);
          terminar({ ok: false, erro: 'cancelada pelo usuário' });
          return;
        }
        if (encerrado || !await retirarPedido(pedido) || encerrado) {
          terminar({ ok: false, erro: 'o pedido expirou ou foi utilizado em outra aba' });
          return;
        }
        postar('aplicar');
      } catch (e) { terminar({ ok: false, erro: e instanceof Error ? e.message : String(e) }); }
    }
    function ouvir(ev: MessageEvent) {
      const m = ev.data as { __marca?: string; token?: string; op?: string; resposta?: Resposta };
      if (ev.source !== window || ev.origin !== origem || m?.__marca !== MARCA || m.token !== token || m.op !== 'resposta' || typeof m.resposta?.ok !== 'boolean') return;
      if (m.resposta.ok && m.resposta.pronta) { void confirmar(); return; }
      terminar(m.resposta);
    }
    if (origem === 'null') return terminar({ ok: false, erro: 'origem inválida' });
    window.addEventListener('message', ouvir);
    window.addEventListener('pagehide', sair, { once: true });
    s.src = chrome.runtime.getURL('js/modelo-limpo-pagina.js');
    s.dataset.token = token;
    s.dataset.documento = documento;
    s.dataset.processo = pedido.idProcedimento;
    s.onload = () => { s.remove(); if (!encerrado) postar('preparar', { secoes }); };
    s.onerror = () => terminar({ ok: false, erro: 'não foi possível carregar o script do editor' });
    (doc.head ?? doc.documentElement).append(s);
  });
}

function aviso(doc: Document, tipo: 'ok' | 'erro', texto: string) {
  doc.querySelector('[data-spro-modelo-limpo-aviso]')?.remove();
  const fechar = h('button', { type: 'button', 'aria-label': 'Fechar', title: 'Fechar', onclick: () => caixa.remove() }, '×');
  Object.assign(fechar.style, { border: '0', background: 'transparent', color: 'inherit', fontSize: '18px', lineHeight: '1', cursor: 'pointer', marginLeft: '12px' });
  const caixa = h('div', { role: tipo === 'erro' ? 'alert' : 'status', 'data-spro-modelo-limpo-aviso': '' }, h('span', {}, texto), fechar);
  Object.assign(caixa.style, {
    position: 'fixed',
    right: '16px',
    bottom: '16px',
    zIndex: '100000',
    maxWidth: 'min(520px, calc(100vw - 32px))',
    display: 'flex',
    alignItems: 'flex-start',
    padding: '12px 14px',
    borderRadius: '6px',
    font: '14px/1.4 Arial, sans-serif',
    color: '#fff',
    background: tipo === 'erro' ? '#a4262c' : '#1f6e43',
    boxShadow: '0 4px 16px rgba(0,0,0,.3)',
  });
  doc.body.append(caixa);
  if (tipo === 'ok') setTimeout(() => caixa.remove(), 20_000);
}
