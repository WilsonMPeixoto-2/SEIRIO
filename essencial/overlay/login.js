/* SEI.RIO — Acesso Legível 1.2.0. Sem armazenamento ou rede. */
(() => {
  'use strict';
  const form = document.querySelector('form#frmLogin');
  if (!form || form.hasAttribute('data-seirio-login-v12')) return;
  let passwordField = form.querySelector('#pwdSenha');
  if (!passwordField) return;
  // O MaskedPassword original cria exatamente este par. Reaproveitar o
  // controle real (nome submetido), restaurando o ID usado por validarCampos.
  if (passwordField.type === 'text' && passwordField.classList.contains('masked')) {
    const surrogate = passwordField;
    const real = surrogate.previousElementSibling;
    if (!(real instanceof HTMLInputElement) || real.type !== 'password' || real.name !== 'pwdSenha' || getComputedStyle(real).display !== 'none' || surrogate.name) return;
    // Encerrar o timer nativo de posicionamento de cursor antes da remoção.
    const hadFocus = document.activeElement === surrogate;
    if (hadFocus) {
      // Se o Chrome preencheu apenas o campo real, blur no substituto vazio
      // apagaria esse valor. Preserve-o exclusivamente em memória local.
      const autofilled = !surrogate.value ? real.value : null;
      surrogate.blur();
      if (autofilled !== null) real.value = autofilled;
    }
    for (const a of ['id','class','placeholder','tabindex','maxlength','minlength','required','readonly','disabled','aria-label','aria-describedby','autofocus']) {
      if (surrogate.hasAttribute(a)) real.setAttribute(a, surrogate.getAttribute(a));
    }
    real.classList.remove('masked');
    real.style.removeProperty('display');
    surrogate.remove();
    passwordField = real;
    if (hadFocus) real.focus();
  } else if (passwordField.type !== 'password' || passwordField.name !== 'pwdSenha') return;
  const fieldContainer = passwordField.closest('.input-group') || passwordField.parentElement;
  const controlsRegion = document.getElementById('divSenha') || fieldContainer;
  if (!fieldContainer || !controlsRegion) return;
  form.setAttribute('data-seirio-login-v12','');
  // Proteção contra a execução repetida da versão anterior no mesmo DOM.
  window.__seiRioLoginAcessivelV1 = true;
  form.querySelectorAll('[data-seirio-toggle],[data-seirio-preview],.sei-rio-caps').forEach(e=>e.remove());
  form.setAttribute('autocomplete','on');
  const userField = form.querySelector('#txtUsuario, input[name="txtUsuario"]');
  if (userField) userField.setAttribute('autocomplete','username');
  passwordField.setAttribute('autocomplete','current-password');
  passwordField.removeAttribute('onpaste');
  fieldContainer.classList.add('sei-rio-password-group');
  const toggle = document.createElement('button');
  toggle.type='button'; toggle.className='sei-rio-toggle-senha';
  toggle.setAttribute('data-seirio-toggle','');
  const svgNS='http://www.w3.org/2000/svg';
  function render(revealed) {
    const svg=document.createElementNS(svgNS,'svg');
    for(const [k,v] of Object.entries({viewBox:'0 0 24 24',width:'18',height:'18',fill:'none',stroke:'currentColor','stroke-width':'1.8','stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'})) svg.setAttribute(k,v);
    const path=document.createElementNS(svgNS,'path');path.setAttribute('d','M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z');svg.append(path);
    const c=document.createElementNS(svgNS,'circle');c.setAttribute('cx','12');c.setAttribute('cy','12');c.setAttribute('r','3');svg.append(c);
    if(revealed){const slash=document.createElementNS(svgNS,'path');slash.setAttribute('d','M3 3l18 18');svg.append(slash);}
    toggle.replaceChildren(svg); const label=revealed?'Ocultar senha':'Mostrar senha';
    toggle.setAttribute('aria-label',label);toggle.setAttribute('aria-pressed',String(revealed));toggle.title=label;
  }
  let timer;
  function hide(){clearTimeout(timer);passwordField.type='password';render(false);}
  toggle.addEventListener('click',()=>{if(passwordField.type==='text'){hide();return;}passwordField.type='text';render(true);timer=setTimeout(hide,20000);});
  render(false);fieldContainer.append(toggle);
  const caps=document.createElement('div');caps.className='sei-rio-caps';caps.setAttribute('role','status');caps.setAttribute('aria-live','polite');caps.textContent='Caps Lock ativado';caps.hidden=true;controlsRegion.insertAdjacentElement('afterend',caps);
  for(const ev of ['keydown','keyup']) passwordField.addEventListener(ev,e=>{if(typeof e.getModifierState==='function') caps.hidden=!e.getModifierState('CapsLock');});
  passwordField.addEventListener('blur',()=>{caps.hidden=true;});
  form.addEventListener('submit',hide,true);
  // Acoes nativas que chamam form.submit() diretamente continuam intactas.
  // Ocultar antes dos cliques de acesso, 2FA ou SSO, sem cancelar eventos.
  form.addEventListener('click',e=>{if(e.target.closest('button[type="submit"],input[type="submit"],a[onclick*="acaoLogin"]')) hide();},true);
  window.addEventListener('blur',()=>{hide();caps.hidden=true;});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){hide();caps.hidden=true;}});
  form.addEventListener('reset',hide,true);
  function enhanceCaptcha() {
    // Não tenta reconhecer, resolver, substituir ou submeter o desafio.
    const captcha = form.querySelector('#divInfraCaptcha, #divCaptcha, [id*="captcha" i]');
    if (!captcha) return;
    const field = captcha.querySelector('input:not([type="hidden"])') || form.querySelector('#txtInfraCaptcha');
    if (field && !field.classList.contains('sei-rio-captcha-campo')) {
      field.classList.add('sei-rio-captcha-campo');
      field.setAttribute('autocomplete', 'off');
    }
    const image = captcha.querySelector('img') || form.querySelector('img[id*="captcha" i],img[src*="captcha" i]');
    if (!image || captcha.querySelector('[data-seirio-captcha-zoom]')) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'sei-rio-zoom';
    button.setAttribute('data-seirio-captcha-zoom', '');
    button.textContent = 'Ampliar desafio';
    button.setAttribute('aria-label', 'Ampliar desafio');
    button.addEventListener('click', () => {
      const enlarged = image.classList.toggle('sei-rio-captcha-ampliado');
      button.textContent = enlarged ? 'Restaurar desafio' : 'Ampliar desafio';
      button.setAttribute('aria-label', button.textContent);
    });
    image.insertAdjacentElement('afterend', button);
  }
  enhanceCaptcha();
  // O SEI frequentemente injeta o CAPTCHA depois de tentativas de login.
  const observer = new MutationObserver((mutationList) => {
    if (mutationList.some((m) => m.addedNodes.length > 0)) enhanceCaptcha();
  });
  observer.observe(form, {childList: true, subtree: true});
})();
