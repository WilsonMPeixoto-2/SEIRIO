/* SEI.RIO Essencial 1.3 — atalho permanente, somente para ação nativa autorizada. */
(() => {
  'use strict';
  if (window.__seiRioTreeOrderV13) return;
  window.__seiRioTreeOrderV13 = true;
  const ORIGIN = 'https://prefeitura.sei.rio';
  const ID = 'sr-tree-order-panel';
  const ACTION = 'arvore_ordenar';
  const OWNER = 'data-seirio-tree-order-owner';
  const owner = `${Date.now()}-${Math.random()}`;
  const owns = () => document.documentElement.getAttribute(OWNER) === owner;
  let panel, button, hint, watchedViewer, observer;
  const parseUrl = (href) => {
    try {
      const u = new URL(href, document.baseURI);
      if (u.origin !== ORIGIN || u.pathname !== '/sei/controlador.php' || u.searchParams.getAll('acao').length !== 1 || u.searchParams.get('acao') !== ACTION || !/^\d+$/.test(u.searchParams.get('id_procedimento') || '') || !/^([a-f0-9]{64,192})$/i.test(u.searchParams.get('infra_hash') || '')) return null;
      if (u.username || u.password) return null;
      return u;
    } catch { return null; }
  };
  const sameProcess = (u) => {
    if (!u) return false;
    const page = new URL(document.baseURI);
    const root = document.querySelector('#divArvore a[id^="anchor"][target="ifrVisualizacao"]');
    const rootId = root?.id.match(/^anchor(\d+)$/)?.[1];
    const expected = page.searchParams.get('id_procedimento') || rootId;
    return !!expected && u.searchParams.get('id_procedimento') === expected;
  };
  const usable = a => a && !a.hasAttribute('disabled') && a.getAttribute('aria-disabled') !== 'true' && !a.closest('[hidden],[aria-hidden="true"]');
  function viewer() {
    try { return window.parent !== window ? window.parent.document.querySelector('iframe#ifrConteudoVisualizacao,iframe[name="ifrConteudoVisualizacao"]') : null; }
    catch { return null; }
  }
  function visibleNative(v) {
    try {
      for (const a of v?.contentDocument?.querySelectorAll('#divArvoreAcoes a[href]') || []) {
        const u = parseUrl(a.getAttribute('href'));
        if (usable(a) && sameProcess(u) && a.getClientRects().length && v.contentWindow.getComputedStyle(a).visibility !== 'hidden') return {u, a};
      }
    } catch { /* transient cross-frame navigation */ }
    return null;
  }
  function rootAction() {
    // SEI generates Nos[0].acoes as a quoted HTML literal. Read data only;
    // never evaluate script, execute inline handlers, or build a signed URL.
    const assignments = /^\s*Nos\s*\[\s*0\s*\]\s*\.acoes\s*=\s*(?:'((?:\\.|[^'\\\r\n])*)'|"((?:\\.|[^"\\\r\n])*)")\s*;/gm;
    for (const script of document.querySelectorAll('script:not([src])')) {
      const text = script.textContent || '';
      if (!text.includes('.acoes')) continue;
      for (const match of text.matchAll(assignments)) {
        const markup = (match[1] ?? match[2]).replace(/\\(?:u([0-9a-f]{4})|x([0-9a-f]{2})|(['"\\/]))/gi, (_, uni, hex, char) => char ?? String.fromCharCode(parseInt(uni ?? hex, 16)));
        const t = document.createElement('template');
        t.innerHTML = markup;
        for (const a of t.content.querySelectorAll('a[href]')) {
          const u = parseUrl(a.getAttribute('href'));
          if (usable(a) && sameProcess(u)) return u;
        }
      }
    }
    return null;
  }
  function resolve() {
    const v = viewer();
    if (!v) return null;
    const native = visibleNative(v);
    if (native) return {v, ...native};
    const u = rootAction();
    return u ? {v, u} : null;
  }
  function openOrder(event) {
    if (!event.isTrusted || !owns()) return;
    const action = resolve(); // resolve again at click, never use stale URLs
    if (!action) { refresh(); return; }
    // Respect the native target when the matching action is on screen.
    let frame = action.v;
    if (action.a?.getAttribute('target') === 'ifrVisualizacao') {
      try { frame = action.v.contentDocument.querySelector('iframe#ifrVisualizacao,iframe[name="ifrVisualizacao"]') || frame; } catch {}
    }
    // Same fallback as SEI Pro 3.8: navigate the existing viewer, not the tree.
    // Ordering is subsequently performed and saved only by the user in the SEI.
    frame.src = action.u.href;
  }
  function create(tree) {
    const p = document.createElement('div'); p.id = ID; p.setAttribute('role','region'); p.setAttribute('aria-label','Ações da árvore do processo');
    const b = document.createElement('button'); b.id = 'sr-tree-order-button'; b.type = 'button';
    const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
    for (const [k,v] of Object.entries({viewBox:'0 0 24 24',width:'19',height:'19',fill:'none',stroke:'currentColor','stroke-width':'1.8','stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'})) svg.setAttribute(k,v);
    const path = document.createElementNS(svg.namespaceURI,'path'); path.setAttribute('d','M7 4v16m-3-3 3 3 3-3M17 20V4m-3 3 3-3 3 3'); svg.append(path);
    b.append(svg,document.createTextNode('Ordenar documentos')); b.addEventListener('click',openOrder);
    const h = document.createElement('span'); h.id = 'sr-tree-order-hint'; h.setAttribute('role','status'); b.setAttribute('aria-describedby',h.id);
    p.append(b,h); const anchor=tree.closest('form#frmArvore,form[name="frmArvore"]')||tree; anchor.before(p); panel=p; button=b; hint=h;
  }
  function refresh() {
    if (!owns()) {
      observer?.disconnect();
      watchedViewer?.removeEventListener('load',refresh);
      window.removeEventListener('pageshow',schedule);
      window.removeEventListener('focus',schedule);
      panel?.remove();
      return;
    }
    const tree = document.querySelector('#frmArvore #divArvore, form[name="frmArvore"] #divArvore');
    if (!tree) { panel?.remove(); panel=button=hint=null; return; }
    const anchor=tree.closest('form#frmArvore,form[name="frmArvore"]')||tree;
    if (!panel?.isConnected || panel.parentNode !== anchor.parentNode || !(panel.compareDocumentPosition(anchor)&Node.DOCUMENT_POSITION_FOLLOWING)) { panel?.remove(); create(tree); }
    const v=viewer();
    if (v !== watchedViewer) { watchedViewer?.removeEventListener('load',refresh); v?.addEventListener('load',refresh); watchedViewer=v; }
    const enabled=!!resolve();
    if (button.disabled === enabled) button.disabled=!enabled;
    const message=enabled ? 'Alterar a sequência na árvore do processo.' : 'Ordenação não disponibilizada pelo SEI neste processo.';
    if(hint.textContent!==message) hint.textContent=message;
    if(button.title!==message) button.title=message;
  }
  const isTreeContext = () => {
    if (document.querySelector('#frmArvore #divArvore, form[name="frmArvore"] #divArvore')) return true;
    try {
      const acao = new URL(document.baseURI).searchParams.get('acao');
      return acao === 'procedimento_visualizar' || acao === 'arvore_visualizar';
    } catch { return false; }
  };
  if (!isTreeContext()) return;
  let queued=false;
  const schedule=()=>{if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;refresh();});}};
  // O DOM é compartilhado entre mundos isolados. Só uma instância atual possui o painel.
  document.documentElement.setAttribute(OWNER, owner);
  document.querySelectorAll('#'+ID).forEach(el=>el.remove());
  refresh();
  observer = new MutationObserver(schedule);
  observer.observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['href','target','id','hidden','aria-hidden','aria-disabled','disabled',OWNER]});
  // Also cover native rendering of the right-hand action bar without a tree mutation.
  window.addEventListener('pageshow',schedule);
  window.addEventListener('focus',schedule);
})();
