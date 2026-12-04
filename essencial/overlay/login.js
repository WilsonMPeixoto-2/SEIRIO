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
  toggle.setAttribute('aria-controls', passwordField.id);
  const svgNS = 'http://www.w3.org/2000/svg';
  // Ícones eye e eye-off do Lucide, sob licença ISC.
  const eye = 'M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0';
  const eyeOff = [
    'M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.8 10.8 0 0 1-1.444 2.49',
    'M14.084 14.158a3 3 0 0 1-4.242-4.242',
    'M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143',
    'm2 2 20 20',
  ];
  function render(revealed) {
    const svg = document.createElementNS(svgNS, 'svg');
    for (const [name, value] of Object.entries({
      viewBox: '0 0 24 24', width: '18', height: '18', fill: 'none',
      stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round',
      'stroke-linejoin': 'round', 'aria-hidden': 'true', focusable: 'false',
    })) svg.setAttribute(name, value);
    for (const outline of revealed ? eyeOff : [eye]) {
      const path = document.createElementNS(svgNS, 'path');
      path.setAttribute('d', outline);
      svg.append(path);
    }
    if (!revealed) {
      const pupil = document.createElementNS(svgNS, 'circle');
      pupil.setAttribute('cx', '12');
      pupil.setAttribute('cy', '12');
      pupil.setAttribute('r', '3');
      svg.append(pupil);
    }
    const label = revealed ? 'Ocultar senha' : 'Mostrar senha';
    toggle.replaceChildren(svg);
    toggle.setAttribute('aria-label', label);
    toggle.title = label;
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
