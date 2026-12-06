/* SEIRIO Login / Acesso Legível 1.3.3. Sem armazenamento ou rede. */
(() => {
  'use strict';
  const form = document.querySelector('form#frmLogin');
  if (!form || form.hasAttribute('data-seirio-login-v12')) return;
  if (!form.querySelector('#pwdSenha, input[name="pwdSenha"]')) return;

  const svgNS = 'http://www.w3.org/2000/svg';
  // Ícones eye e eye-off do Lucide, sob licença ISC.
  const eye = 'M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0';
  const eyeOff = [
    'M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.8 10.8 0 0 1-1.444 2.49',
    'M14.084 14.158a3 3 0 0 1-4.242-4.242',
    'M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143',
    'm2 2 20 20',
  ];

  let passwordField = null;
  let toggle = null;
  let caps = null;
  let timer;

  function render(revealed) {
    if (!toggle) return;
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

  function hide() {
    clearTimeout(timer);
    if (passwordField) passwordField.type = 'password';
    render(false);
  }

  function unwrapMaskedSurrogate(candidate) {
    if (!candidate || candidate.type !== 'text' || !candidate.classList.contains('masked')) return candidate;
    const surrogate = candidate;
    const real = surrogate.previousElementSibling;
    if (!(real instanceof HTMLInputElement) || real.type !== 'password' || real.name !== 'pwdSenha' || getComputedStyle(real).display !== 'none' || surrogate.name) {
      return null;
    }
    // Encerrar o timer nativo de posicionamento de cursor antes da remoção.
    const hadFocus = document.activeElement === surrogate;
    if (hadFocus) {
      // Se o Chrome preencheu apenas o campo real, blur no substituto vazio
      // apagaria esse valor. Preserve-o exclusivamente em memória local.
      const autofilled = !surrogate.value ? real.value : null;
      surrogate.blur();
      if (autofilled !== null) real.value = autofilled;
    }
    for (const a of ['id', 'class', 'placeholder', 'tabindex', 'maxlength', 'minlength', 'required', 'readonly', 'disabled', 'aria-label', 'aria-describedby', 'autofocus']) {
      if (surrogate.hasAttribute(a)) real.setAttribute(a, surrogate.getAttribute(a));
    }
    real.classList.remove('masked');
    real.style.removeProperty('display');
    surrogate.remove();
    if (hadFocus) real.focus();
    return real;
  }

  function bindPasswordField(initial) {
    let field = form.querySelector('#pwdSenha');
    if (!field) return false;
    const isRevealedCurrent = !initial && field === passwordField && field.type === 'text' && field.name === 'pwdSenha';
    if (field.type === 'text' && field.classList.contains('masked')) {
      field = unwrapMaskedSurrogate(field);
      if (!field) return false;
    } else if ((!isRevealedCurrent && field.type !== 'password') || field.name !== 'pwdSenha') {
      return false;
    }
    const fieldContainer = field.closest('.input-group') || field.parentElement;
    const controlsRegion = document.getElementById('divSenha') || fieldContainer;
    if (!fieldContainer || !controlsRegion) return false;

    if (initial) {
      form.setAttribute('data-seirio-login-v12', '');
      // Proteção contra a execução repetida da versão anterior no mesmo DOM.
      window.__seiRioLoginAcessivelV1 = true;
      form.querySelectorAll('[data-seirio-toggle],[data-seirio-preview],[data-seirio-captcha-zoom],.sei-rio-caps').forEach(e => e.remove());
      form.setAttribute('autocomplete', 'on');
      const userField = form.querySelector('#txtUsuario, input[name="txtUsuario"]');
      if (userField) userField.setAttribute('autocomplete', 'username');
    }

    field.setAttribute('autocomplete', 'current-password');
    field.removeAttribute('onpaste');
    fieldContainer.classList.add('sei-rio-password-group');

    if (passwordField !== field) {
      passwordField = field;
      for (const ev of ['keydown', 'keyup']) {
        passwordField.addEventListener(ev, e => {
          if (caps && typeof e.getModifierState === 'function') caps.hidden = !e.getModifierState('CapsLock');
        });
      }
      passwordField.addEventListener('blur', () => { if (caps) caps.hidden = true; });
    }

    if (!toggle) {
      toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.className = 'sei-rio-toggle-senha';
      toggle.setAttribute('data-seirio-toggle', '');
      toggle.addEventListener('click', () => {
        if (!passwordField) return;
        if (passwordField.type === 'text') { hide(); return; }
        clearTimeout(timer);
        passwordField.type = 'text';
        render(true);
        timer = setTimeout(hide, 20000);
      });
    }
    toggle.setAttribute('aria-controls', passwordField.id);
    if (!toggle.isConnected || toggle.parentElement !== fieldContainer) {
      fieldContainer.append(toggle);
    }
    render(passwordField.type === 'text');

    if (!caps) {
      caps = document.createElement('div');
      caps.className = 'sei-rio-caps';
      caps.setAttribute('role', 'status');
      caps.setAttribute('aria-live', 'polite');
      caps.textContent = 'Caps Lock ativado';
      caps.hidden = true;
    }
    if (!caps.isConnected) {
      controlsRegion.insertAdjacentElement('afterend', caps);
    }
    return true;
  }

  if (!bindPasswordField(true)) return;

  form.addEventListener('submit', hide, true);
  // Ações nativas que chamam form.submit() diretamente continuam intactas.
  // Ocultar antes dos cliques de acesso, 2FA ou SSO, sem cancelar eventos.
  form.addEventListener('click', e => {
    if (e.target instanceof Element && e.target.closest('button[type="submit"],input[type="submit"],a[onclick*="acaoLogin"]')) hide();
  }, true);
  window.addEventListener('blur', () => { hide(); if (caps) caps.hidden = true; });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { hide(); if (caps) caps.hidden = true; } });
  form.addEventListener('reset', hide, true);

  function findCaptchaContainer() {
    // Ordem explícita para evitar casar #hdnInfraCaptcha antes do contêiner real.
    return form.querySelector('#divInfraCaptcha')
      || form.querySelector('#divCaptcha')
      || form.querySelector('div[id*="captcha" i], span[id*="captcha" i], p[id*="captcha" i]');
  }

  function findCaptchaImage(captcha) {
    const container = captcha !== undefined ? captcha : findCaptchaContainer();
    return (container && container.querySelector('img'))
      || form.querySelector('img[id*="captcha" i], img[src*="captcha" i]');
  }

  let captchaEnlarged = false;

  function syncCaptchaZoomButton(button, image) {
    if (image && image.classList.contains('sei-rio-captcha-ampliado') !== captchaEnlarged) {
      image.classList.toggle('sei-rio-captcha-ampliado', captchaEnlarged);
    }
    const label = captchaEnlarged ? 'Restaurar desafio' : 'Ampliar desafio';
    if (button.textContent !== label) button.textContent = label;
    if (button.getAttribute('aria-label') !== label) button.setAttribute('aria-label', label);
  }

  function enhanceCaptcha() {
    // Não tenta reconhecer, resolver, substituir ou submeter o desafio.
    const captcha = findCaptchaContainer();
    const field = (captcha && captcha.querySelector('input:not([type="hidden"])'))
      || form.querySelector('#txtInfraCaptcha');
    if (field && !field.classList.contains('sei-rio-captcha-campo')) {
      field.classList.add('sei-rio-captcha-campo');
      field.setAttribute('autocomplete', 'off');
    }
    const image = findCaptchaImage(captcha);
    if (!image) {
      form.querySelector('[data-seirio-captcha-zoom]')?.remove();
      captchaEnlarged = false;
      return;
    }
    let button = form.querySelector('[data-seirio-captcha-zoom]');
    if (!button) {
      button = document.createElement('button');
      button.type = 'button';
      button.className = 'sei-rio-zoom';
      button.setAttribute('data-seirio-captcha-zoom', '');
      button.addEventListener('click', () => {
        const currentImage = findCaptchaImage();
        if (!currentImage) return;
        captchaEnlarged = !currentImage.classList.contains('sei-rio-captcha-ampliado');
        syncCaptchaZoomButton(button, currentImage);
      });
    }
    if (image.nextElementSibling !== button) {
      image.insertAdjacentElement('afterend', button);
    }
    syncCaptchaZoomButton(button, image);
  }
  enhanceCaptcha();
  // O SEI pode inicializar MaskedPassword após document_idle, substituir o campo ou injetar CAPTCHA após tentativas.
  const observer = new MutationObserver((mutationList) => {
    if (!mutationList.some((m) => m.addedNodes.length > 0 || m.removedNodes.length > 0)) return;
    const lateMasked = form.querySelector('#pwdSenha.masked');
    const detached = !passwordField || !passwordField.isConnected || !toggle || !toggle.isConnected || (caps && !caps.isConnected);
    if ((lateMasked && lateMasked.type === 'text') || detached) bindPasswordField(false);
    enhanceCaptcha();
  });
  observer.observe(form, { childList: true, subtree: true });

  window.addEventListener('pagehide', () => {
    hide();
    if (caps) caps.hidden = true;
    observer.disconnect();
  });
  window.addEventListener('pageshow', () => {
    hide();
    if (caps) caps.hidden = true;
    observer.observe(form, { childList: true, subtree: true });
    const lateMasked = form.querySelector('#pwdSenha.masked');
    const detached = !passwordField || !passwordField.isConnected || !toggle || !toggle.isConnected || (caps && !caps.isConnected);
    if ((lateMasked && lateMasked.type === 'text') || detached) {
      bindPasswordField(false);
    }
    enhanceCaptcha();
  });
})();
