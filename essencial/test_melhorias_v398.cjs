// Provas de regressão para as melhorias seletivas do upstream SEI-Pro v3.9.8 aplicadas na montagem.
// Rede e DOM substituídos por doubles locais; nenhuma requisição real ao SEI.
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = process.argv[2];
if (!root) {
  console.error('Uso: node test_melhorias_v398.cjs <diretorio_montado>');
  process.exit(2);
}

const out = [];
function check(name, cond, detail) {
  out.push({ name, pass: !!cond });
  if (!cond) {
    throw new Error(`FALHA: ${name}${detail !== undefined ? ' -- ' + JSON.stringify(detail) : ''}`);
  }
}

function readRel(rel) {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

function extractFunction(src, fnName) {
  const marker = `function ${fnName}(`;
  const start = src.indexOf(marker);
  if (start < 0) throw new Error(`Funcao ausente: ${fnName}`);
  let brace = src.indexOf('{', start);
  let depth = 0;
  let inStr = null;
  let esc = false;
  for (let i = brace; i < src.length; i++) {
    const ch = src[i];
    if (inStr) {
      if (esc) { esc = false; continue; }
      if (ch === '\\') { esc = true; continue; }
      if (ch === inStr) inStr = null;
      continue;
    }
    if (ch === '/' && src[i + 1] === '/') {
      const nl = src.indexOf('\n', i);
      i = nl < 0 ? src.length : nl;
      continue;
    }
    if (ch === '/' && src[i + 1] === '*') {
      const end = src.indexOf('*/', i + 2);
      i = end < 0 ? src.length : end + 1;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') { inStr = ch; continue; }
    if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) return src.slice(start, i + 1);
    }
  }
  throw new Error(`Chave nao fechada em ${fnName}`);
}

const seiPro = readRel('js/sei-pro.js');
const sfp = readRel('js/sei-functions-pro.js');
const arvore = readRel('js/sei-pro-arvore.js');
const editor = readRel('js/sei-pro-editor.js');
const treeOverlayPath = fs.existsSync(path.join(root, 'essencial/tree.js'))
  ? 'essencial/tree.js'
  : 'essencial/overlay/tree.js';
const treeOverlay = readRel(treeOverlayPath);

// 1. Candidato 1: corte das 7-9 recargas ocultas na abertura do processo, preservando editor legado.
{
  const fnInit = extractFunction(seiPro, 'initSeiPro');
  let chamouInitDados = 0;
  let chamouObserveUrl = 0;
  const attrs = new Set(['data-seipro-processo-capa', 'data-seipro-processo-titulo']);
  const noopJq = () => ({ length: 0, click: () => {}, find: () => noopJq(), eq: () => noopJq() });
  const $ = (sel) => (sel === '#ifrArvore' ? { length: 1 } : noopJq());
  const ctx = {
    $,
    document: { documentElement: { hasAttribute: (a) => attrs.has(a) } },
    window: { location: { href: 'https://prefeitura.sei.rio/sei/controlador.php?acao=procedimento_trabalhar&id_procedimento=1' } },
    sessionStorage: { getItem: () => null },
    isNewSEI: false,
    resolverDivComandosPro: () => {},
    initDadosProcesso: () => { chamouInitDados += 1; },
    initObserveUrlChange: () => { chamouObserveUrl += 1; },
    initReloadModalLink: () => {},
    verifyConfigValue: () => false,
    checkConfigValue: () => false,
  };
  vm.createContext(ctx);
  vm.runInContext(`${fnInit}; initSeiPro();`, ctx);
  check('C1: abertura de processo com modulos modernos NAO chama initDadosProcesso (0 iframes ocultos)', chamouInitDados === 0, { chamouInitDados });
  check('C1: initObserveUrlChange continua rodando', chamouObserveUrl === 1, { chamouObserveUrl });

  // Sem os atributos do modulo processo/, o fallback legado ainda funcionaria
  attrs.clear();
  vm.runInContext('initSeiPro();', ctx);
  check('C1: sem atributos do modulo processo/ o fallback legado permanece seguro', chamouInitDados === 1, { chamouInitDados });

  // Editor legado continua intacto
  check('C1: editor legado mantem getDadosIframeProcessoPro(idProcedimento, "editor")', editor.includes("getDadosIframeProcessoPro(idProcedimento, 'editor')"));
  check('C1: getDadosIframeProcessoPro mantida em sei-functions-pro.js para o editor', sfp.includes('function getDadosIframeProcessoPro('));

  // Arvore sem listLinks e sem POST extra por pasta aberta
  const fnLinksArvore = extractFunction(arvore, 'getLinksArvore')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');
  check('C1: getLinksArvore nao depende de dadosProcessoPro.listLinks', !fnLinksArvore.includes('dadosProcessoPro.listLinks'));
  const fnStylePanel = extractFunction(arvore, 'stylePanelArvore');
  check('C1: stylePanelArvore dispensa initDadosProcessoArvore quando paineis+capa estao ativos', fnStylePanel.includes('!(moduloPaineisPro && moduloCapaTopoPro)'));
  const fnLoadPasta = extractFunction(arvore, 'initLoadPastaArvorePro');
  check('C1: initLoadPastaArvorePro evita POST extra quando menuCedidoPro()', fnLoadPasta.includes('if (!menuCedidoPro()) getLinksArvorePasta(idPasta)'));
  const fnExecArvore = extractFunction(sfp, 'execArvorePro');
  check('C1: execArvorePro evita POST extra quando menuCedidoPro()', fnExecArvore.includes('winArvPasta.menuCedidoPro()'));

  // openCamposDinamicosForm degrada sem dadosProcessoPro.propProcesso
  const fnCampos = extractFunction(sfp, 'openCamposDinamicosForm');
  let alertaCampos = null;
  let dialogOpts = null;
  const ctxCampos = {
    dadosProcessoPro: {},
    siglaUnidadeAtual: 'SMS',
    extractDataFormulario: () => [{ name: 'x', value: '1' }],
    resetDialogBoxPro: () => {},
    alertaBoxPro: (t, _i, m) => { alertaCampos = { t, m }; },
    htmlPro: () => ({ dialog: (o) => { dialogOpts = o; return {}; } }),
    $: () => ({}),
    updateDadosProcesso: () => { throw new Error('nao deve gravar sem dadosProcessoPro'); },
  };
  vm.createContext(ctxCampos);
  vm.runInContext(`${fnCampos}; openCamposDinamicosForm();`, ctxCampos);
  dialogOpts.buttons[0].click();
  check('C1: openCamposDinamicosForm avisa e nao lanca sem dadosProcessoPro', alertaCampos && alertaCampos.t === 'Error', alertaCampos);

  // editDadosArvorePro_ (acompanhamento_especial via reabrirAoEnviarPro) funciona com dadosProcessoPro = {}
  const fnEditArv = extractFunction(sfp, 'editDadosArvorePro_');
  let htmlDialog = '';
  const ctxEdit = {
    dadosProcessoPro: {},
    URL_SPRO: 'chrome-extension://id/',
    window: { location: { href: 'https://prefeitura.sei.rio/sei/controlador.php?acao=procedimento_trabalhar&id_procedimento=55' } },
    getParamsUrlPro: () => ({ id_procedimento: '55' }),
    localStorageRestorePro: () => null,
    verifyConfigValue: () => true,
    moment: () => ({ format: () => '2026-12-14' }),
    argsPro: () => '',
    resetDialogBoxPro: () => {},
    htmlPro: (_el, h) => { htmlDialog = h; return { dialog: () => ({}) }; },
    $: Object.assign(() => ({ attr: () => '', dialog: () => ({}) }), { getScript: () => {}, fn: {} }),
  };
  vm.createContext(ctxEdit);
  vm.runInContext(`${fnEditArv}; editDadosArvorePro_(false, { mode: 'acompanhamento_especial', force: true });`, ctxEdit);
  check('C1: editDadosArvorePro_(acompanhamento_especial) nao quebra com dadosProcessoPro vazio', htmlDialog.includes('configDatesBox_text'));
}

// 2. Candidato 2: "Marcar como nao visualizado" (link assinado, propria unidade pelo id, sigiloso e erro limpo)
{
  const fnParar = extractFunction(sfp, 'pararLoadingNaoLidoPro');
  const fnNaoLido = extractFunction(sfp, 'getProcessoNaoLido');
  const ajaxReqs = [];
  let classeAplicada = null;
  let desmarcou = 0;
  let parouLoading = 0;
  let alertado = null;

  function criarAjax(handlers) {
    return (opts) => {
      ajaxReqs.push(opts);
      const chain = {
        _fail: null,
        fail(fn) { this._fail = fn; return this; },
        done(fn) {
          const resp = handlers(opts);
          if (resp === null) { if (this._fail) this._fail(); }
          else fn(resp);
          return this;
        },
      };
      return chain;
    };
  }

  const fakeXhr = { responseURL: '' };
  const rowLink = 'controlador.php?acao=procedimento_trabalhar&id_procedimento=77&infra_hash=0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
  const makeTr = (sigiloso) => ({
    find: (sel) => {
      if (sel === 'a.processoSigiloso') return { length: sigiloso ? 1 : 0 };
      if (sel.includes('acao=procedimento_trabalhar')) {
        return {
          eq: () => ({ attr: () => rowLink }),
          attr: (k, v) => { if (k === 'class') classeAplicada = v; return rowLink; },
        };
      }
      if (sel.includes(':checked')) return { trigger: () => { desmarcou += 1; } };
      return { length: 0 };
    },
  });
  let trAtual = makeTr(false);
  let idsFila = ['77'];
  const $ = Object.assign((sel) => {
    if (sel === 'body') return { hasClass: () => true };
    if (typeof sel === 'string' && sel.includes('.iconNaoLido')) {
      return { addClass: () => {}, removeClass: () => { parouLoading += 1; } };
    }
    if (typeof sel === 'string' && sel.includes('#tblProcessosRecebidos')) {
      return { find: () => trAtual };
    }
    if (sel === '#selInfraUnidades' || sel === '#lnkInfraUnidade' || sel === '#selInfraUnidades option:selected') {
      return { val: () => '', text: () => '' };
    }
    return { length: 0, find: () => ({ length: 0 }) };
  }, {
    ajax: criarAjax((opts) => {
      if (opts.url === rowLink) return '<iframe id="ifrArvore" src="controlador.php?acao=procedimento_visualizar&id_procedimento=77&infra_hash=aaa"></iframe>';
      if (opts.url.includes('procedimento_visualizar')) return 'arvore';
      if (opts.url.includes('procedimento_atualizar_andamento')) {
        if (opts.method === 'POST') {
          fakeXhr.responseURL = 'https://prefeitura.sei.rio/sei/controlador.php?acao=procedimento_consultar_historico&acao_origem=procedimento_atualizar_andamento';
          return 'ok';
        }
        return 'formAndamento';
      }
      if (opts.url.includes('procedimento_enviar')) {
        if (opts.method === 'POST') {
          // SEI 5 pode redirecionar para procedimento_controlar&acao_origem=procedimento_enviar
          fakeXhr.responseURL = 'https://prefeitura.sei.rio/sei/controlador.php?acao=procedimento_controlar&acao_origem=procedimento_enviar';
          return 'ok';
        }
        return 'formEnviar';
      }
      return '';
    }),
  });

  const makeForm = (action) => ({
    attr: () => action,
    find: () => ({ each: () => {} }),
  });

  const ctxNaoLido = {
    $,
    XMLHttpRequest: function () { return fakeXhr; },
    window: { location: { href: 'https://prefeitura.sei.rio/sei/controlador.php?acao=procedimento_controlar&infra_unidade_atual=110000834' } },
    parent: { encodeURI_toHex: (s) => encodeURIComponent(s) },
    divComandos: '#divBotoesControleProcessos',
    url_host: 'https://prefeitura.sei.rio/sei/controlador.php',
    idUnidade: null, // força fallback via infra_unidade_atual da URL
    siglaUnidadeAtual: 'SMS',
    elemCheckbox: 'input[type="checkbox"]',
    getElemCheckboxPro: () => 'input[type="checkbox"]',
    getParamsUrlPro: (u) => {
      const m = /infra_unidade_atual=(\d+)/.exec(u);
      return m ? { infra_unidade_atual: m[1] } : {};
    },
    getListIdProtocoloSelected: () => (idsFila.length ? idsFila : false),
    checkProcessoSigilosoId: () => false,
    lerHtmlPro: (h) => ({
      find: (s) => {
        if (s === '#ifrArvore') return { attr: () => 'controlador.php?acao=procedimento_visualizar&id_procedimento=77&infra_hash=aaa' };
        if (s === '#frmAtividadeListar') {
          return makeForm(h === 'formAndamento'
            ? 'controlador.php?acao=procedimento_atualizar_andamento&infra_hash=bbb'
            : 'controlador.php?acao=procedimento_enviar&infra_hash=ccc');
        }
        return { length: 0 };
      },
    }),
    getLinksArvoreAjax: () => [
      { name: 'Enviar Processo', url: 'controlador.php?acao=procedimento_enviar&infra_hash=ccc' },
      { name: 'Atualizar Andamento', url: 'controlador.php?acao=procedimento_atualizar_andamento&infra_hash=bbb' },
    ],
    jmespath: {
      search: (arr, q) => {
        if (q.includes('Enviar Processo')) return arr[0].url;
        if (q.includes('Atualizar Andamento')) return arr[1].url;
        return null;
      },
    },
    escapeComponent: (s) => encodeURIComponent(String(s)),
    initNaoVisualizadoPro: () => {},
    initFaviconNrProcesso: () => {},
    setIconLoadinBtnSEI: () => {},
    alertaBoxPro: (t, _i, m) => { alertado = { t, m }; },
    setTimeout: () => {},
  };
  vm.createContext(ctxNaoLido);
  vm.runInContext(`${fnParar}\n${fnNaoLido}\ngetProcessoNaoLido();`, ctxNaoLido);

  check('C2: usa o link assinado da linha (com infra_hash)', ajaxReqs[0] && ajaxReqs[0].url === rowLink, ajaxReqs[0]);
  const postEnvio = ajaxReqs.find((r) => r.method === 'POST' && r.url.includes('procedimento_enviar'));
  check('C2: envia diretamente para a propria unidade (selUnidades + hdnUnidades)', postEnvio && postEnvio.data.includes('selUnidades=110000834') && postEnvio.data.includes('hdnUnidades=110000834'), postEnvio);
  check('C2: marca linha como processoNaoVisualizado mesmo em redirect procedimento_controlar', classeAplicada === 'processoNaoVisualizado' && desmarcou === 1, { classeAplicada, desmarcou });

  // Processo sigiloso nao dispara $.ajax
  ajaxReqs.length = 0;
  trAtual = makeTr(true);
  vm.runInContext('getProcessoNaoLido();', ctxNaoLido);
  check('C2: processo sigiloso e pulado sem abrir requisicao', ajaxReqs.length === 0, ajaxReqs.length);

  // Sem idUnidade: para loading e alerta sem requisicao
  trAtual = makeTr(false);
  ctxNaoLido.window.location.href = 'https://prefeitura.sei.rio/sei/controlador.php?acao=procedimento_controlar';
  vm.runInContext('getProcessoNaoLido();', ctxNaoLido);
  check('C2: sem infra_unidade_atual para loading e exibe aviso sem requisicao', ajaxReqs.length === 0 && parouLoading > 0 && alertado && alertado.t === 'Error', { parouLoading, alertado });
}

// 3. Candidato 4: Certidao na instalacao limpa + urlReload declarado (getDocCertidao, setNewDoc, saveDuplicateArvore)
{
  const fnCert = extractFunction(sfp, 'getDocCertidao');
  const fnSetNew = extractFunction(sfp, 'setNewDoc');
  const fnDup = extractFunction(arvore, 'saveDuplicateArvore');

  // 3a. getDocCertidao em instalacao limpa (getConfigValue -> false) e resposta SEI 5 sem atualizarArvore()
  let reloadedFallback = 0;
  let reloadedSrc = null;
  let editorAberto = null;
  const fakeXhr = { responseURL: 'https://prefeitura.sei.rio/sei/controlador.php?acao=arvore_visualizar&acao_origem=documento_gerar&id_documento=999' };
  const fakeIfrArvore = Object.assign([{ contentWindow: { arrayLinksArvore: [{ name: 'Incluir Documento', url: 'controlador.php?acao=documento_escolher_tipo&infra_hash=abc' }], location: { reload: () => { reloadedFallback += 1; } } } }], {
    contents: () => ({ find: () => ({ eq: () => ({ text: () => 'Oficio 123' }) }) }),
    attr: (k, v) => { if (k === 'src') reloadedSrc = v; },
    length: 1,
  });
  const ajaxStub = (opts) => ({
    done: (fn) => {
      if (opts.method === 'POST' && opts.url === 'formEscolher') fn('listaSeries');
      else if (opts.method === 'POST' && opts.url === 'formCadastro') fn('respostaSemAtualizarArvore');
      else fn('initDoc');
    },
  });
  const $ = Object.assign((sel) => {
    if (sel === '#ifrArvore') return fakeIfrArvore;
    if (sel === '#ifrVisualizacao') {
      return {
        contents: () => ({
          find: () => ({
            contents: () => ({
              find: () => ({
                clone: () => ({
                  0: { outerHTML: '<body>doc</body>' },
                  find: () => ({ closest: () => ({ remove: () => {} }), remove: () => {} }),
                }),
              }),
            }),
          }),
        }),
      };
    }
    return { data: () => 'Certidao', find: () => ({ val: () => '42', attr: () => 'urlDocCertidao' }) };
  }, {
    ajax: ajaxStub,
    each: (arr, cb) => { arr.forEach((v, i) => cb(i, v)); },
  });

  let htmlResultText = "window.open('controlador.php?acao=editor_montar&id_documento=999','janelaEditor_77');";
  const ctxCert = {
    $,
    XMLHttpRequest: function () { return fakeXhr; },
    $ifrVisualizacao: '#ifrVisualizacao',
    $ifrArvoreHtml: '#ifrArvoreHtml',
    parent: {
      linksArvore: [],
      removeAcentos: (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''),
      encodeURI_toHex: (s) => encodeURIComponent(s),
    },
    jmespath: { search: (arr) => arr[0].url },
    checkConfigValue: () => true,
    getConfigValue: () => false, // instalacao limpa!
    escapeRegExp: (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
    escapeComponent: (s) => encodeURIComponent(String(s)),
    alertaBoxPro: () => {},
    preencherHiddenLupasFormPro: () => {},
    sessionStorageStorePro: () => {},
    openWindowEditor: (u) => { editorAberto = u; },
    getFormDocPro: (_h, _u, _v, cb) => { cb('formCadastroHtml'); return true; },
    lerHtmlPro: (h) => {
      if (h === 'initDoc') return { find: () => ({ attr: () => 'formEscolher', find: () => ({ each: () => {} }) }) };
      if (h === 'listaSeries') {
        return {
          find: () => ({
            each: (cb) => { cb.call({ _row: true }, 0); },
          }),
        };
      }
      if (h === 'formCadastroHtml') return { find: () => ({ attr: () => 'formCadastro', find: () => ({ each: () => {} }) }) };
      return { text: () => htmlResultText };
    },
  };
  vm.createContext(ctxCert);
  vm.runInContext(`${fnCert}; getDocCertidao({});`, ctxCert);
  check('C4: getDocCertidao funciona em instalacao limpa (getConfigValue=false -> fallback Certidao)', !!editorAberto && editorAberto.includes('acao_pro=set_certidao'), editorAberto);
  check('C4: getDocCertidao sem atualizarArvore() NAO lanca ReferenceError e recarrega a arvore via reload(true)', reloadedFallback === 1 && reloadedSrc === null, { reloadedFallback, reloadedSrc });

  // 3b. Agora com atualizarArvore('...') na resposta: atualiza ifrArvore.attr('src', urlReload)
  htmlResultText = "atualizarArvore('controlador.php?acao=procedimento_visualizar&id_procedimento=55');\nwindow.open('controlador.php?acao=editor_montar&id_documento=999','janelaEditor_77');";
  vm.runInContext('getDocCertidao({});', ctxCert);
  check('C4: getDocCertidao com atualizarArvore() navega ifrArvore para urlReload', reloadedSrc === 'controlador.php?acao=procedimento_visualizar&id_procedimento=55', reloadedSrc);

  // 3c. setNewDoc e saveDuplicateArvore declaram var urlReload = false
  check('C4: setNewDoc declara var urlReload = false', /var\s+urlReload\s*=\s*false\b/.test(fnSetNew));
  check('C4: saveDuplicateArvore declara var urlReload = false', /var\s+urlReload\s*=\s*false\b/.test(fnDup));

  // 3d. saveDuplicateArvore em runtime sem linkMontarArvoreProcessoDocumento nao lanca ReferenceError e recarrega
  let winReloads = 0;
  const ctxDup = {
    $: Object.assign(() => ({ find: () => ({ attr: () => ({ find: () => ({ attr: () => {} }) }) }) }), {
      ajax: () => ({ done: (fn) => fn('dupResp') }),
      each: (arr, cb) => arr.forEach((v, i) => cb(i, v)),
    }),
    XMLHttpRequest: function () { return fakeXhr; },
    parent: { openWindowEditor: () => {}, encodeURI_toHex: (s) => encodeURIComponent(s), isNumeric: (v) => /^\d+$/.test(String(v)) },
    lerHtmlArvorePro: () => ({ text: () => "window.open('controlador.php?acao=editor_montar&id_documento=999','janelaEditor_77');" }),
    preencherHiddenLupasFormPro: () => {},
    escapeComponent: (s) => encodeURIComponent(String(s)),
    window: { location: { href: '', reload: () => { winReloads += 1; } } },
    containerUpload: '#divArvore',
    id_documento: '1',
    getFormDocPro: () => true,
  };
  // Testa o trecho da resposta do saveDuplicateArvore com htmlDoc sintetico
  ctxDup.lerHtmlArvorePro = (h) => {
    if (h === 'dupResp') return { text: () => "window.open('controlador.php?acao=editor_montar&id_documento=999','janelaEditor_77');" };
    return { find: () => ({ attr: () => 'formDup', find: () => ({ each: () => {} }) }) };
  };
  vm.createContext(ctxDup);
  vm.runInContext(`${fnDup}; saveDuplicateArvore('formHtml', '123', { txtDescricao: 'x', rdoNivelAcesso: '0', selHipoteseLegal: '', txtNumero: '', txaObservacoes: '' }, true);`, ctxDup);
  check('C4: saveDuplicateArvore sem urlReload NAO lanca ReferenceError e recarrega a arvore', winReloads === 1, { winReloads });

  // 3e. Compatibilidade com essencial/overlay/tree.js (protocolo data-seirio-tree-order-owner preservado)
  check('C4: tree.js preserva protocolo data-seirio-tree-order-owner e botao Ordenar documentos',
    treeOverlay.includes("const OWNER = 'data-seirio-tree-order-owner'") &&
    treeOverlay.includes('Ordenar documentos') &&
    treeOverlay.includes("acao === 'procedimento_visualizar' || acao === 'arvore_visualizar'"));
}

// 4. Bonus cirurgico (2599a9d3): enableButtonSavePro fallback seguro de instancia CKEditor
{
  const fnSave = extractFunction(sfp, 'enableButtonSavePro');
  const instA = { name: 'txaEditor_1', commands: {} };
  const instB = { name: 'txaEditor_2', commands: { save: { state: 0 } } };
  let selectorUsado = null;
  const ctxSave = {
    CKEDITOR: { instances: { txaEditor_1: instA, txaEditor_2: instB }, dialog: { getCurrent: () => null } },
    frmEditor: { length: 1 },
    $: Object.assign((sel) => {
      if (sel === '#idEditor') return { val: () => 'inexistente' };
      selectorUsado = sel;
      return { find: () => ({ removeClass: () => ({ addClass: () => ({ removeAttr: () => ({ css: () => {} }) }) }) }) };
    }, { each: (obj, cb) => Object.entries(obj).forEach(([k, v]) => cb(k, v)) }),
  };
  vm.createContext(ctxSave);
  vm.runInContext(`${fnSave}; enableButtonSavePro();`, ctxSave);
  check('Bonus 2599a9d3: enableButtonSavePro encontra instancia com comando save sem TypeError',
    selectorUsado === 'div#cke_txaEditor_2' && instB.commands.save.state === undefined,
    { selectorUsado, state: instB.commands.save.state });
}

console.log(JSON.stringify(out));
