'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const rootArg = process.argv[2];
const targetPath = rootArg
  ? (fs.existsSync(path.join(rootArg, 'js/protecao-sessao.js'))
      ? path.join(rootArg, 'js/protecao-sessao.js')
      : path.join(rootArg, 'essencial/vendor/protecao-sessao.js'))
  : path.join(__dirname, 'vendor/protecao-sessao.js');

const code = fs.readFileSync(targetPath, 'utf8');

class FakeElement {
  constructor(tag) {
    this.tagName = String(tag).toUpperCase();
    this.children = [];
    this.attrs = {};
    this.listeners = {};
    this.parentNode = null;
    this.hidden = false;
    this.disabled = false;
    this.textContent = '';
    this.id = '';
    this.style = {};
    this.className = '';
  }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'id') this.id = String(v); }
  getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null; }
  appendChild(c) { c.parentNode = this; this.children.push(c); return c; }
  append(...nodes) { for (const n of nodes) if (n instanceof FakeElement) this.appendChild(n); }
  remove() {
    if (this.parentNode) {
      this.parentNode.children = this.parentNode.children.filter((c) => c !== this);
      this.parentNode = null;
    }
  }
  addEventListener(type, fn) { (this.listeners[type] = this.listeners[type] || []).push(fn); }
  dispatchEvent(ev) {
    for (const fn of (this.listeners[ev.type] || [])) fn(ev);
  }
  contains(node) {
    let cur = node;
    while (cur) { if (cur === this) return true; cur = cur.parentNode; }
    return false;
  }
  closest(sel) {
    let cur = this;
    while (cur) {
      if (sel === '[hidden]' && cur.hidden) return cur;
      if (sel === 'button[data-acao]' && cur.tagName === 'BUTTON' && cur.getAttribute('data-acao')) return cur;
      cur = cur.parentNode;
    }
    return null;
  }
  querySelectorAll(sel) {
    const out = [];
    const walk = (node) => {
      for (const c of node.children) {
        if (sel === 'button' && c.tagName === 'BUTTON') out.push(c);
        if (sel === '[data-parte="confirmar"]' && c.getAttribute('data-parte') === 'confirmar') out.push(c);
        if (sel.startsWith('button[data-acao="') && c.tagName === 'BUTTON') {
          const m = /data-acao="([^"]+)"/.exec(sel);
          if (m && c.getAttribute('data-acao') === m[1]) out.push(c);
        }
        walk(c);
      }
    };
    walk(this);
    return out;
  }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  focus() { fakeDocument.activeElement = this; }
}

const docListeners = {};
const winListeners = {};
const fakeRoot = new FakeElement('html');
const fakeBody = new FakeElement('body');
const fakeHead = new FakeElement('head');
const fakeDocument = {
  documentElement: fakeRoot,
  body: fakeBody,
  head: fakeHead,
  readyState: 'complete',
  visibilityState: 'visible',
  activeElement: null,
  referrer: '',
  createElement: (tag) => new FakeElement(tag),
  createTextNode: (t) => ({ textContent: String(t) }),
  getElementById: (id) => {
    const walk = (n) => {
      if (n.id === id) return n;
      for (const c of n.children) { const r = walk(c); if (r) return r; }
      return null;
    };
    return walk(fakeBody) || walk(fakeHead);
  },
  querySelector: () => null,
  querySelectorAll: () => [],
  addEventListener: (t, fn) => { (docListeners[t] = docListeners[t] || []).push(fn); },
};

const store = {
  seipro_sessaoInicio: String(Date.now() + 60000),
  configBasePro: JSON.stringify([{ configGeral: [{ name: 'protegersessao', value: true }] }]),
};
const sandbox = {
  Element: FakeElement,
  document: fakeDocument,
  window: {
    top: null,
    addEventListener: (t, fn) => { (winListeners[t] = winListeners[t] || []).push(fn); },
    close: () => {},
  },
  location: { pathname: '/sei/controlador.php', search: '?acao=procedimento_controlar', href: 'https://sei.rio/sei/controlador.php?acao=procedimento_controlar', replace: () => {} },
  localStorage: {
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); },
  },
  sessionStorage: { getItem: () => null, setItem: () => {} },
  URLSearchParams,
  performance: { timeOrigin: Date.now() },
  Date,
  parseInt,
  console,
};
sandbox.window.top = sandbox.window;
sandbox.self = sandbox.window;

vm.runInNewContext(code, sandbox);

// 1. Aviso deve estar visivel inicialmente (abertaEm < inicioDaSessao)
const aviso = fakeDocument.getElementById('seiproAvisoSessao');
assert(aviso, 'Aviso de sessao antiga deveria ter sido exibido');

// 2. Focus trap: Tab no ultimo botao visivel volta ao primeiro; Shift+Tab no primeiro vai ao ultimo
const botoesVisiveis = aviso.querySelectorAll('button').filter((b) => !b.hidden && !b.closest('[hidden]'));
assert(botoesVisiveis.length >= 2, 'Esperados ao menos 2 botoes visiveis');
botoesVisiveis[botoesVisiveis.length - 1].focus();
let prevented = false;
aviso.dispatchEvent({ type: 'keydown', key: 'Tab', shiftKey: false, preventDefault: () => { prevented = true; } });
assert.strictEqual(prevented, true, 'Tab no ultimo botao deve acionar preventDefault');
assert.strictEqual(fakeDocument.activeElement, botoesVisiveis[0], 'Tab no ultimo botao deve focar o primeiro');

prevented = false;
aviso.dispatchEvent({ type: 'keydown', key: 'Tab', shiftKey: true, preventDefault: () => { prevented = true; } });
assert.strictEqual(prevented, true, 'Shift+Tab no primeiro botao deve acionar preventDefault');
assert.strictEqual(fakeDocument.activeElement, botoesVisiveis[botoesVisiveis.length - 1], 'Shift+Tab no primeiro botao deve focar o ultimo');

// 3. Clicar em "Mostrar o conteudo" remove aviso e impede rebloqueio em visibilitychange
const caixa = aviso.children[0];
const btnMostrar = caixa.querySelector('button[data-acao="mostrar"]');
assert(btnMostrar, 'Botao mostrar nao encontrado');
const btnVer = caixa.querySelector('button[data-acao="ver"]');
const btnVoltar = caixa.querySelector('button[data-acao="voltar"]');
assert(btnMostrar.closest('[hidden]'), 'Confirmacao inicialmente oculta');
caixa.dispatchEvent({ type: 'click', target: btnVer });
assert(!btnMostrar.closest('[hidden]'), 'Confirmacao deve aparecer ao clicar Ver');
assert.strictEqual(fakeDocument.activeElement, btnMostrar);
caixa.dispatchEvent({ type: 'click', target: btnVoltar });
assert(btnMostrar.closest('[hidden]'), 'Voltar deve esconder a confirmacao');
assert.strictEqual(fakeDocument.activeElement, btnVer);
caixa.dispatchEvent({ type: 'click', target: btnVer });
caixa.dispatchEvent({ type: 'click', target: btnMostrar });
assert.strictEqual(fakeDocument.getElementById('seiproAvisoSessao'), null, 'Aviso deveria ser removido ao clicar em mostrar');
assert.strictEqual(fakeRoot.getAttribute('data-seipro-sessao-antiga'), '1', 'Atributo data-seipro-sessao-antiga deveria ser 1');

for (const fn of (docListeners.visibilitychange || [])) fn();
assert.strictEqual(fakeDocument.getElementById('seiproAvisoSessao'), null, 'visibilitychange nao pode reexibir o aviso apos liberacao');

store.seipro_sessaoInicio = String(Date.now() + 120000);
for (const fn of (winListeners.storage || [])) fn({ key: 'seipro_sessaoInicio' });
assert.strictEqual(fakeDocument.getElementById('seiproAvisoSessao'), null, 'storage nao pode reexibir o aviso apos liberacao');

console.log('OK: protecao-sessao (AUD-02 sem loop de rebloqueio + focus trap)');
