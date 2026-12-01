/* SEI.RIO — Editor Essencial. Local UI only; original editor actions remain native. */
(() => {
  'use strict';
  if (window.__seiRioEditorEssencial) return;
  window.__seiRioEditorEssencial = true;
  // Classes and labels confirmed in SEI-Pro v3.8 dist/js/sei-pro-editor.js.
  const catalog = {
    getCitacaoDocumentoButtom:['ref','Referência','Inserir referência de documento do processo',true],
    getDadosProcessoButtom:['ref','Dados do processo','Inserir dados do processo',true],
    getLinkLegisButtom:['ref','Legislação','Adicionar link de legislação',false],
    getNotaRodapeButtom:['ref','Nota de rodapé','Inserir nota de rodapé',false],
    getRefInternaButtom:['ref','Referência interna','Inserir referência interna',false],
    getSumarioButtom:['ref','Sumário','Inserir sumário',false],
    getLinkSeiLoteButtom:['ref','Links SEI em lote','Converter números de processos e documentos do texto em links',false],
    getProcessoPublicoButton:['ref','Link público','Adicionar link de documento público',false],
    getTinyUrlButtom:['ref','Link curto','Gerar link curto (TinyURL)',false],
    getQrCodeButtom:['ref','Código QR','Gerar código QR',false],
    getQuickTableButtom:['layout','Tabela rápida','Inserir tabela rápida',false],
    getTablestylesButtom:['layout','Estilo da tabela','Adicionar estilo à tabela',false],
    getBatchImgQualityButtom:['layout','Reduzir imagens','Reduzir qualidade das imagens',false],
    getInsertCheckboxButtom:['layout','Caixa de seleção','Inserir caixa de seleção',false],
    getPageBreakButtom:['layout','Quebra de página','Inserir quebra de página',false],
    getSessionBreakButtom:['layout','Quebra de seção','Inserir quebra de seção',false],
    getLatexButtom:['layout','Equação','Inserir equação',false],
    getMinutaWatermarkButton:['layout','Marca-d’água','Adicionar marca-d’água de minuta ou modelo',false],
    pageImageBackgroundButtom:['layout','Configurar página','Configurar imagem de fundo e impressão',false],
    getCopyStyleButtom:['text','Copiar estilo','Copiar formatação',true],
    getAlignButtom:['text','Alinhamento','Escolher alinhamento do texto',true],
    getAlignLeftButtom:['text','À esquerda','Alinhar texto à esquerda',true],
    getAlignCenterButtom:['text','Centralizar','Centralizar texto',true],
    getAlignRightButtom:['text','À direita','Alinhar texto à direita',true],
    getAlignJustifyButtom:['text','Justificar','Justificar texto',true],
    getCapLetterButtom:['text','Iniciais maiúsculas','Primeira letra maiúscula, exceto artigos e preposições',false],
    getFontSizeUpButtom:['text','Aumentar fonte','Aumentar tamanho da fonte',true],
    getFontSizeDownButtom:['text','Diminuir fonte','Diminuir tamanho da fonte',true],
    getReviewButton:['text','Revisão','Ativar revisão de texto',false],
    getCtrReviewButton:['text','Gerenciar revisões','Gerenciar revisões de texto',false],
    getLegisButtom:['text','Enumerar norma','Enumerar norma',false],
    helpLegisButtom:['text','Ajuda de enumeração','Ajuda sobre enumeração de normas',false],
    getDitadoButton:['text','Ditado','Ativar ditado de texto',false],
    getCtrDitadoButton:['text','Configurar ditado','Gerenciar configurações do ditado',false],
    getNewStyleButton:['text','Estilo avançado','Ativar estilo avançado',false],
    getMarkSigiloButton:['text','Marcar sigilo','Adicionar ou remover marca de sigilo no texto',false],
    getBoxSigiloButton:['text','Gerenciar sigilo','Gerenciar marcas de sigilo do documento',false],
    importDocButtom:['layout','Inserir arquivo','Inserir conteúdo externo',false],
    getAutoSaveButtom:['text','Salvamento automático','Configurar salvamento automático',false]
  };
  const native = [
    [/^salvar(?: documento)?$/,'Salvar','Salvar documento','file'],
    [/^assinar(?: documento)?$/,'Assinar','Assinar documento','file'],
    [/^(escolha o estilo|estilo|estilos|texto padrao)$/,'Estilo','Escolher estilo do texto','text'],
    [/^negrito\b/,'Negrito','Aplicar negrito','text'],
    [/^italico\b/,'Itálico','Aplicar itálico','text'],
    [/^sublinh(?:ado|ar)\b/,'Sublinhar','Sublinhar texto','text'],
    [/^desfazer\b/,'Desfazer','Desfazer última alteração','edit'],
    [/^refazer\b/,'Refazer','Refazer última alteração desfeita','edit'],
    [/^inserir tabela\b/,'Tabela','Inserir tabela','insert'],
    [/^(inserir|carregar|enviar) imagem\b/,'Imagem','Inserir imagem','insert'],
    [/^inserir link\b/,'Link','Inserir link no texto','insert'],
    [/^lista numerada\b/,'Numerada','Criar lista numerada','paragraph'],
    [/^(lista com marcadores|lista de marcadores)\b/,'Marcadores','Criar lista com marcadores','paragraph'],
    [/^alinhamento\b/,'Alinhar','Escolher alinhamento do parágrafo','paragraph'],
    [/^zoom\b/,'Zoom','Alterar zoom do editor','file']
  ];
  const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
  const getLabel=b=>b.getAttribute('data-cke-tooltip-text')||b.getAttribute('aria-label')||b.getAttribute('data-spro-tip')||b.querySelector('.ck-button__label,.cke_button_label')?.textContent?.trim()||(originalTitles.has(b)?originalTitles.get(b):b.getAttribute('title'))||'';
  const aiSelector='.getPlataformAIButtom,.iconPro_agenteia,#iconAIActions,#seiProAgenteMenu';
  let mode='essential', query='', original=false, panel, tip, timer, activeTip, scheduled=false;
  const originalTitles=new WeakMap();
  const toolbars=()=>Array.from(document.querySelectorAll('.ck-toolbar__items,.cke_toolbox')).filter(x=>!x.closest('.ck-balloon-panel')&&!x.closest('.ck-dropdown__panel:not(.ck-toolbar__grouped-dropdown .ck-dropdown__panel)'));
  const controls=root=>Array.from(root.querySelectorAll('button.ck-button,a.cke_button')).filter(b=>b.closest('.ck-toolbar__items,.cke_toolbox')===root&&!b.closest('.ck-dropdown__panel:not(.ck-toolbar__grouped-dropdown .ck-dropdown__panel)'));
  function setAttr(el,key,value){if(value==null){if(el.hasAttribute(key))el.removeAttribute(key);}else if(el.getAttribute(key)!==String(value))el.setAttribute(key,String(value));}
  function classify(b){
    const raw=getLabel(b), clean=norm(raw);
    for(const key of Object.keys(catalog)) if(b.classList.contains(key)) return {raw,group:catalog[key][0],label:catalog[key][1],desc:catalog[key][2],essential:catalog[key][3],pro:true};
    for(const [re,label,desc,group] of native) if(re.test(clean)) return {raw,group,label,desc,pro:false,essential:true};
    return {raw,desc:raw,pro:false,essential:true};
  }
  function update(){
    scheduled=false;
    const roots=toolbars();
    if(!roots.length)return;
    // No toolbar changes outside the actual SEI editor, even if a dialog embeds CKEditor.
    if (!document.querySelector('.infra-editor__editor-completo,#frmEditor,#divEditores') && !/[?&]acao=(editor_montar|texto_padrao_interno_(?:alterar|cadastrar)|secao_modelo_alterar)(?:&|$)/.test(location.search))return;
    const main=roots.find(x=>!x.closest('.ck-dropdown__panel,.ck-toolbar__grouped-dropdown'));
    if(!main)return;
    const first=main.closest('.ck-toolbar,.cke_top')||main;
    if(!panel?.isConnected) makePanel(first);
    for(const b of document.querySelectorAll('[data-sr-filtered],[data-sr-label],[data-sr-tip]')){
      if(b.closest('.ck-dropdown__panel:not(.ck-toolbar__grouped-dropdown .ck-dropdown__panel)')){
        for(const key of ['data-sr-filtered','data-sr-label','data-sr-group','data-sr-priority','data-sr-tip'])setAttr(b,key,null);
        if(originalTitles.has(b)){setAttr(b,'title',originalTitles.get(b));originalTitles.delete(b);}
      }
    }
    for(const root of roots){
      setAttr(root,'data-sr-toolbar',original?null:'1');
      for(const b of controls(root)){
        if(b.matches(aiSelector)) continue;
        const info=classify(b);
        const show=original||!info.pro||((mode==='all'||mode===info.group||mode==='essential'&&info.essential)&&(!query||norm(info.desc+' '+info.label).includes(norm(query))));
        setAttr(b,'data-sr-filtered',show?null:'1');
        setAttr(b,'data-sr-label',original?null:info.label);
        setAttr(b,'data-sr-group',original?null:info.group);
        setAttr(b,'data-sr-priority',!original&&info.group==='file'&&['Salvar','Assinar'].includes(info.label)?info.label:null);
        setAttr(b,'data-sr-tip',original?null:info.desc||null);
        if(info.desc&&!original){if(!originalTitles.has(b))originalTitles.set(b,b.getAttribute('title'));setAttr(b,'title',info.desc);}
        else if(originalTitles.has(b)){setAttr(b,'title',originalTitles.get(b));originalTitles.delete(b);}
      }
    }
  }
  function request(){if(!scheduled){scheduled=true;requestAnimationFrame(update);}}
  function makePanel(anchor){
    panel=document.createElement('section');panel.id='sr-editor-panel';panel.setAttribute('aria-label','Organização das ferramentas do editor');
    const left=document.createElement('div');left.className='sr-brand';
    const head=document.createElement('strong');head.textContent='Editor de documentos';
    const sub=document.createElement('span');sub.textContent='Ferramentas por finalidade';left.append(head,sub);
    const group=document.createElement('div');group.className='sr-modes';group.setAttribute('role','group');group.setAttribute('aria-label','Ferramentas complementares');
    const modes=[['essential','Essenciais'],['ref','Referências'],['layout','Página e tabelas'],['text','Revisão e texto'],['all','Todas']];
    for(const [id,label] of modes){const b=document.createElement('button');b.type='button';b.textContent=label;b.dataset.mode=id;b.setAttribute('aria-pressed',String(mode===id));b.title=id==='all'?'Exibir todas as ferramentas complementares':'Exibir ferramentas complementares: '+label;b.addEventListener('click',()=>{mode=id;for(const x of group.children)setAttr(x,'aria-pressed',String(x===b));request();});group.append(b);}
    const search=document.createElement('input');search.type='search';search.placeholder='Buscar ferramentas';search.setAttribute('aria-label','Buscar ferramentas complementares');search.value=query;search.addEventListener('input',()=>{query=search.value;if(query&&mode!=='all'){mode='all';for(const x of group.children)setAttr(x,'aria-pressed',String(x.dataset.mode==='all'));}request();});
    const switcher=document.createElement('button');switcher.type='button';switcher.className='sr-restore';switcher.textContent=original?'Usar barra organizada':'Barra original';switcher.title='Alternar apresentação sem alterar o documento';switcher.addEventListener('click',()=>{original=!original;switcher.textContent=original?'Usar barra organizada':'Barra original';group.hidden=search.hidden=original;hideTip();request();});
    panel.append(left,group,search,switcher);anchor.before(panel);
  }
  function hideTip(){clearTimeout(timer);activeTip=null;if(tip)tip.hidden=true;}
  function showTip(b){hideTip();if(!b?.dataset.srTip)return;activeTip=b;timer=setTimeout(()=>{if(activeTip!==b||!b.isConnected)return;if(!tip){tip=document.createElement('div');tip.id='sr-editor-tip';tip.setAttribute('role','tooltip');document.body.append(tip);}tip.textContent=b.dataset.srTip;tip.hidden=false;const r=b.getBoundingClientRect(), w=tip.offsetWidth;tip.style.left=Math.max(8,Math.min(r.left+(r.width-w)/2,innerWidth-w-8))+'px';tip.style.top=Math.max(4,Math.min(r.bottom+8,innerHeight-tip.offsetHeight-8))+'px';},250);}
  const target=e=>e.target instanceof Element?e.target.closest('[data-sr-tip]'):null;
  document.addEventListener('pointerover',e=>{const b=target(e);if(b&&b!==activeTip)showTip(b);});
  document.addEventListener('pointerout',e=>{const b=target(e);if(b&&(!e.relatedTarget||!b.contains(e.relatedTarget)))hideTip();});
  document.addEventListener('focusin',e=>{const b=target(e);if(b)showTip(b);});
  document.addEventListener('focusout',e=>{if(target(e))hideTip();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')hideTip();});
  window.addEventListener('scroll',hideTip,true);window.addEventListener('resize',hideTip);
  // React to asynchronous addition/rebuild of CKEditor and SEI-Pro buttons, never scan document content on keystrokes.
  const observer=new MutationObserver(records=>{for(const m of records){if(m.type==='attributes'){if(m.target.matches?.('button.ck-button,a.cke_button')&&m.target.closest('.ck-toolbar__items,.cke_toolbox')){request();break;}}else if(m.target instanceof Element && (m.target.closest('.ck-toolbar__items,.cke_toolbox') || Array.from(m.addedNodes).some(n=>n.nodeType===1&&(n.matches('.ck-toolbar__items,.cke_toolbox,.ck-toolbar,.infra-editor__editor-completo')||n.querySelector('.ck-toolbar__items,.cke_toolbox'))))){request();break;}}});
  observer.observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['data-cke-tooltip-text','aria-label']});
  update();
})();
