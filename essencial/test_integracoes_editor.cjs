// Provas com o bundle real recompilado (`js/editor/pagina.js`) que sera instalado.
// Rede e imagem substituidas por doubles; nenhum SEI ou servico externo.
const fs = require("fs");
const vm = require("vm");

const code = fs.readFileSync(process.argv[2], "utf8");
const out = [];
function check(n, b) {
  out.push({ n, pass: !!b });
  if (!b) throw new Error(n);
}

// DOM minimo em memoria para executar a IIFE real de js/editor/pagina.js sem dependencias externas.
function criarDomMinimo() {
  const todos = [];
  function makeClassList(el) {
    const tokens = () => String(el._attrs.class || "").split(/\s+/).filter(Boolean);
    const save = (list) => {
      el._attrs.class = list.join(" ");
    };
    return {
      add(...cs) {
        const s = new Set(tokens());
        for (const c of cs) if (c) s.add(c);
        save([...s]);
      },
      remove(...cs) {
        const drop = new Set(cs);
        save(tokens().filter((c) => !drop.has(c)));
      },
      contains(c) {
        return tokens().includes(c);
      },
      toggle(c, force) {
        const has = tokens().includes(c);
        const on = force === undefined ? !has : !!force;
        if (on) this.add(c);
        else this.remove(c);
        return on;
      },
    };
  }
  function makeNode(tag) {
    const el = {
      nodeType: 1,
      tagName: String(tag).toUpperCase(),
      _attrs: {},
      children: [],
      childNodes: [],
      parentNode: null,
      parentElement: null,
      handlers: {},
      style: {
        setProperty() {},
        removeProperty() {},
      },
      value: "",
      open: false,
      width: 40,
      height: 20,
      get className() {
        return this._attrs.class || "";
      },
      set className(v) {
        this._attrs.class = String(v);
      },
      get id() {
        return this._attrs.id || "";
      },
      set id(v) {
        this._attrs.id = String(v);
      },
      get textContent() {
        return this.childNodes.map((n) => (typeof n === "string" ? n : n.textContent || "")).join("");
      },
      set textContent(v) {
        this.children = [];
        this.childNodes = v === "" || v == null ? [] : [String(v)];
      },
      setAttribute(k, v) {
        this._attrs[k] = String(v);
        if (k === "value") this.value = String(v);
      },
      getAttribute(k) {
        return Object.prototype.hasOwnProperty.call(this._attrs, k) ? this._attrs[k] : null;
      },
      removeAttribute(k) {
        delete this._attrs[k];
      },
      hasAttribute(k) {
        return Object.prototype.hasOwnProperty.call(this._attrs, k);
      },
      addEventListener(k, fn) {
        (this.handlers[k] ||= []).push(fn);
      },
      removeEventListener(k, fn) {
        this.handlers[k] = (this.handlers[k] || []).filter((f) => f !== fn);
      },
      dispatchEvent(ev) {
        for (const fn of [...(this.handlers[ev.type] || [])]) fn(ev);
        return true;
      },
      append(...items) {
        for (const it of items) {
          if (it == null || it === false) continue;
          if (it && it.nodeType === 11) {
            this.append(...it.childNodes);
            continue;
          }
          if (typeof it === "object") {
            it.parentNode = this;
            it.parentElement = this;
            this.children.push(it);
            this.childNodes.push(it);
          } else {
            this.childNodes.push(String(it));
          }
        }
      },
      prepend(...items) {
        for (let i = items.length - 1; i >= 0; i--) {
          const it = items[i];
          if (it == null || it === false) continue;
          if (typeof it === "object") {
            it.parentNode = this;
            it.parentElement = this;
            this.children.unshift(it);
            this.childNodes.unshift(it);
          } else {
            this.childNodes.unshift(String(it));
          }
        }
      },
      replaceChildren(...items) {
        this.children = [];
        this.childNodes = [];
        this.append(...items);
      },
      remove() {
        if (this.parentNode) {
          this.parentNode.children = this.parentNode.children.filter((x) => x !== this);
          this.parentNode.childNodes = this.parentNode.childNodes.filter((x) => x !== this);
          this.parentNode = null;
          this.parentElement = null;
        }
      },
      focus() {},
      showModal() {
        this.open = true;
        this.setAttribute("open", "");
      },
      close() {
        if (!this.open) return;
        this.open = false;
        this.removeAttribute("open");
        this.dispatchEvent({ type: "close" });
      },
      getContext() {
        return { drawImage() {} };
      },
      toDataURL() {
        return "data:image/png;base64,AAAA";
      },
      matches(sel) {
        return String(sel)
          .split(",")
          .some((part) => {
            const p = part.trim();
            if (!p) return false;
            if (p.startsWith("#")) return this.id === p.slice(1);
            if (p.startsWith(".")) return this.classList.contains(p.slice(1));
            if (p === 'style[data-seipro-editor="base"]') {
              return this.tagName === "STYLE" && this.getAttribute("data-seipro-editor") === "base";
            }
            return this.tagName === p.toUpperCase();
          });
      },
      querySelectorAll(sel) {
        const res = [];
        const walk = (n) => {
          for (const ch of n.children) {
            if (ch.matches(sel)) res.push(ch);
            walk(ch);
          }
        };
        walk(this);
        return res;
      },
      querySelector(sel) {
        return this.querySelectorAll(sel)[0] || null;
      },
      closest(sel) {
        let cur = this;
        while (cur) {
          if (cur.matches(sel)) return cur;
          cur = cur.parentElement;
        }
        return null;
      },
    };
    el.classList = makeClassList(el);
    todos.push(el);
    return el;
  }

  const head = makeNode("head");
  const body = makeNode("body");
  const documentElement = makeNode("html");
  documentElement.append(head, body);

  const editorEl = makeNode("div");
  editorEl.className = "ck-editor__editable ck-editor__editable_inline";
  editorEl.ckeditorInstance = {
    state: "ready",
    focus() {},
    model: {
      change(fn) {
        fn({
          createPositionBefore: () => ({}),
          createPositionAt: () => ({}),
          createText: (t) => t,
          createRange: () => ({}),
          addMarker() {},
          removeMarker() {},
          setSelection() {},
        });
      },
      insertContent() {},
      document: {
        roots: [],
        selection: {
          getFirstPosition: () => ({ root: { rootName: "main" } }),
          getFirstRange: () => null,
        },
      },
    },
    data: {
      get: () => "",
      set() {},
      toModel: (v) => v,
      processor: { toView: (h) => h },
    },
    editing: {
      view: {
        document: { getRoot: () => null },
        domConverter: { mapViewToDom: () => null, mapDomToView: () => null },
      },
      mapper: { toModelElement: () => null },
    },
  };
  body.append(editorEl);

  const doc = {
    head,
    body,
    documentElement,
    currentScript: null,
    createElement: (tag) => {
      const n = makeNode(tag);
      n.ownerDocument = doc;
      return n;
    },
    createElementNS: (_ns, tag) => {
      const n = makeNode(tag);
      n.ownerDocument = doc;
      return n;
    },
    createDocumentFragment() {
      return {
        nodeType: 11,
        childNodes: [],
        append(...items) {
          for (const it of items) if (it != null && it !== false) this.childNodes.push(it);
        },
      };
    },
    querySelector: (sel) => documentElement.querySelector(sel),
    querySelectorAll: (sel) => documentElement.querySelectorAll(sel),
    getElementById: (id) => documentElement.querySelector(`#${id}`),
    addEventListener() {},
    removeEventListener() {},
    _todos: todos,
  };
  head.ownerDocument = doc;
  body.ownerDocument = doc;
  documentElement.ownerDocument = doc;
  editorEl.ownerDocument = doc;
  return doc;
}

const doc = criarDomMinimo();
const fetchCalls = [];
const imgCalls = [];
let confirmAllow = true;
let confirmCount = 0;
let shortUrl = "";

class FakeImage {
  constructor() {
    this.crossOrigin = "";
    this.referrerPolicy = "";
    this.width = 40;
    this.height = 20;
    this._src = "";
  }
  get src() {
    return this._src;
  }
  set src(v) {
    this._src = String(v);
    imgCalls.push({ src: this._src, crossOrigin: this.crossOrigin, referrerPolicy: this.referrerPolicy });
    queueMicrotask(() => {
      if (typeof this.onload === "function") this.onload();
    });
  }
}

const sandbox = {
  document: doc,
  URL,
  URLSearchParams,
  console,
  encodeURIComponent,
  encodeURI,
  Image: FakeImage,
  Event: class FakeEvent {
    constructor(type, init = {}) {
      this.type = type;
      this.bubbles = !!init.bubbles;
    }
  },
  CustomEvent: class FakeCustomEvent {
    constructor(type, init = {}) {
      this.type = type;
      this.detail = init.detail;
    }
  },
  setTimeout: () => 0,
  clearTimeout: () => {},
  confirm: () => {
    confirmCount += 1;
    return confirmAllow;
  },
  getSelection: () => "sensitive selected text",
  setInputTinyUrl: (x) => {
    shortUrl = x;
  },
  fetch: async (u, o) => {
    fetchCalls.push({ u, o });
    return { status: 200, text: async () => "https://tinyurl.com/example-test" };
  },
  localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
  sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
  INFRA_EDITOR_CONFIG: { rootsAttributes: { main: { principal: true, somenteLeitura: false } } },
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
doc.defaultView = sandbox;

vm.createContext(sandbox);
vm.runInContext(code, sandbox);

(async () => {
  check("bundle exports TinyURL and LaTeX globals", typeof sandbox.ajaxTinyUrl === "function" && typeof sandbox.openDialogLatex === "function" && typeof sandbox.updatePreviewLatex === "function");

  for (const u of [
    "https://prefeitura.sei.rio/sei/controlador.php?id_procedimento=123",
    "https://sei.rio./foo",
    "https://other.invalid/foo?INFRA_HASH=abc",
    "https://other.invalid/a?id_documento=123",
    "https://user:password@public.invalid/",
    "javascript:alert(1)",
  ]) {
    check(`block ${new URL(u).hostname}`, (await sandbox.ajaxTinyUrl(u, "", "setinput")) === false);
  }
  check("no network, no approval on blocked URLs", fetchCalls.length === 0 && confirmCount === 0);

  confirmAllow = false;
  check(
    "cancel public URL",
    (await sandbox.ajaxTinyUrl("https://public.invalid/foo", "alias", "setinput")) === false && fetchCalls.length === 0,
  );

  confirmAllow = true;
  check(
    "allowed explicit public URL",
    (await sandbox.ajaxTinyUrl("https://public.invalid/foo", "alias", "setinput")) === true &&
      fetchCalls.length === 1 &&
      shortUrl === "https://tinyurl.com/example-test",
  );
  check(
    "no referrer or redirect",
    fetchCalls[0].o &&
      fetchCalls[0].o.referrerPolicy === "no-referrer" &&
      fetchCalls[0].o.redirect === "error" &&
      fetchCalls[0].o.credentials === "omit",
  );

  // LaTeX / CodeCogs: abrir e digitar nunca disparam rede; apenas clique autentico (isTrusted) envia com encodeURIComponent e no-referrer.
  sandbox.openDialogLatex(null);
  const field = doc.querySelector("#MathText");
  const preview = doc.querySelector("#latexPreview");
  const btn = doc.querySelectorAll("button").find((b) => b.textContent.trim() === "Gerar prévia externa");
  check("latex dialog rendered with field, preview and explicit button", !!(field && preview && btn));
  check("open only prefills; no network", field.value === "sensitive selected text" && imgCalls.length === 0);

  field.value = "x+y&z";
  field.dispatchEvent({ type: "input" });
  sandbox.updatePreviewLatex();
  check("input and old global do not send", imgCalls.length === 0);

  btn.dispatchEvent({ type: "click", isTrusted: false });
  check("synthetic click does not send", imgCalls.length === 0);

  btn.dispatchEvent({ type: "click", isTrusted: true });
  await new Promise(setImmediate);
  await new Promise(setImmediate);
  check(
    "explicit preview once, encoded expression, no-referrer, PNG data URI",
    imgCalls.length === 1 &&
      imgCalls[0].src.endsWith("x%2By%26z") &&
      imgCalls[0].crossOrigin === "anonymous" &&
      imgCalls[0].referrerPolicy === "no-referrer" &&
      preview.querySelector("img")?.getAttribute("src") === "data:image/png;base64,AAAA",
  );

  field.value = "new";
  field.dispatchEvent({ type: "input" });
  check("typing invalidates preview", preview.children.length === 0 && imgCalls.length === 1);

  console.log(JSON.stringify(out));
})().catch((e) => {
  console.error(e);
  console.log(JSON.stringify(out));
  process.exitCode = 1;
});
