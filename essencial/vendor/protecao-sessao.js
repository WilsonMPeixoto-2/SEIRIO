/**
 * Protecao contra abas de sessoes anteriores ("Hash invalido")
 *
 * PROBLEMA
 * --------
 * Todo link do SEI leva um infra_hash assinado com a sessao em que foi gerado.
 * Se uma aba ou janela aberta ANTES de um novo login (aba do dia anterior,
 * segunda aba do SEI, janela do editor) manda qualquer requisicao com o hash
 * antigo, o SEI responde 302 para o login do SIP com msg="Hash invalido" e a
 * sessao NOVA cai junto. Depois da primeira queda vira efeito domino: cada
 * janela antiga ainda aberta derruba o login seguinte.
 *
 * O QUE ESTE MODULO FAZ
 * ---------------------
 * 1. Marca o inicio de cada sessao. A primeira pagina do SEI carregada logo
 *    apos o login (referrer vindo do SIP) grava o horario em localStorage
 *    (chave CHAVE_INICIO). O localStorage e compartilhado por todas as abas
 *    da mesma origem, entao todas ficam sabendo.
 * 2. Cada pagina (janela de topo) guarda o horario em que foi aberta
 *    (performance.timeOrigin). Se ela foi aberta ANTES do ultimo login, e de
 *    uma sessao anterior: os links dela carregam hash velho.
 * 3. Essas abas recebem um aviso em tela cheia que bloqueia cliques, e os
 *    quadros (iframes) dela param de navegar. O aviso oferece:
 *      - "Abrir SEI atualizado": vai para a raiz do SEI, sem hash, na sessao nova;
 *      - "Fechar janela" (quando a janela foi aberta por script, ex.: editor);
 *      - "Ver conteudo mesmo assim": pede uma segunda confirmacao no proprio
 *        aviso (sem o confirm() do navegador) e entao o esconde, para copiar
 *        um texto nao salvo.
 * 4. O evento "storage" avisa as abas ja abertas no momento em que alguem faz
 *    login em outra aba, sem precisar recarregar nada.
 *
 * Liga/desliga: opcao "protegersessao" nas Configuracoes do SEI Pro (padrao:
 * desligada). O modulo le a configuracao direto de localStorage.configBasePro,
 * no mesmo formato de verifyConfigValue (sei-functions-pro.js): sem valor
 * salvo, ou com erro na leitura, fica desligado.
 *
 * LIMITES
 * -------
 * - A extensao nao le o cookie da sessao (HttpOnly). A "sessao" e identificada
 *   pelo momento do login neste navegador. Login feito em outro navegador nao
 *   e percebido (e nem precisa: la o cookie e outro).
 * - Requisicoes AJAX disparadas por scripts da aba antiga nao sao bloqueadas,
 *   so a navegacao dos quadros e os cliques. Na pratica as quedas observadas
 *   vieram de navegacao de quadro (Iniciador "Outros" no DevTools).
 */
(function () {
    'use strict';

    // So a janela de topo decide e mostra o aviso. Os quadros da mesma aba
    // herdam a situacao da janela de topo.
    if (window.top !== window) return;

    var CHAVE_INICIO = 'seipro_sessaoInicio';
    var NOME_OPCAO = 'protegersessao';
    var ID_AVISO = 'seiproAvisoSessao';

    // Horario em que ESTE documento comecou a carregar.
    var abertaEm = Math.floor(performance.timeOrigin || Date.now());

    function opcaoLigada() {
        try {
            var base = JSON.parse(localStorage.getItem('configBasePro') || '[]');
            var geral = null;
            for (var i = 0; i < base.length; i++) {
                if (base[i] && base[i].configGeral) { geral = base[i].configGeral; break; }
            }
            if (!geral) return false;
            for (var j = 0; j < geral.length; j++) {
                if (geral[j] && geral[j].name === NOME_OPCAO) return geral[j].value === true;
            }
            return false;
        } catch (e) {
            return false;
        }
    }

    // A pagina chegou direto do login? Com a Referrer-Policy padrao
    // (strict-origin-when-cross-origin) o referrer vem so com a origem, ex.:
    // "https://sip.portoalegre.rs.gov.br/". Aceita host comecando com "sip" ou
    // caminho com /sip/ (instalacoes em que o SIP fica no mesmo host).
    function vemDoLogin() {
        var ref = document.referrer || '';
        if (!ref) return false;
        try {
            var u = new URL(ref);
            if (u.origin === location.origin) return /\/sip\//i.test(u.pathname) || /login\.php/i.test(u.pathname);
            return /^sip[.-]/i.test(u.hostname) || /\/sip\//i.test(u.pathname);
        } catch (e) {
            return false;
        }
    }

    function inicioDaSessao() {
        var v = parseInt(localStorage.getItem(CHAVE_INICIO) || '0', 10);
        return isNaN(v) ? 0 : v;
    }

    function raizDoSei() {
        // ".../sei/controlador.php?..." -> ".../sei/"
        var m = location.pathname.match(/^(.*?\/sei\/)/i);
        return location.origin + (m ? m[1] : '/');
    }

    function pararQuadros() {
        var quadros = document.querySelectorAll('iframe');
        for (var i = 0; i < quadros.length; i++) {
            try { quadros[i].contentWindow.stop(); } catch (e) { /* cross-origin */ }
            try { quadros[i].removeAttribute('src'); } catch (e) {}
        }
    }

    function mostrarAviso() {
        if (document.getElementById(ID_AVISO)) return;
        if (!document.body) {
            document.addEventListener('DOMContentLoaded', mostrarAviso, { once: true });
            return;
        }
        pararQuadros();

        var aviso = document.createElement('div');
        aviso.id = ID_AVISO;
        aviso.setAttribute('role', 'alertdialog');
        aviso.setAttribute('aria-modal', 'true');
        aviso.setAttribute('aria-labelledby', 'seiproAvisoSessaoTitulo');
        aviso.style.cssText = [
            'position:fixed', 'inset:0', 'z-index:2147483647',
            'background:rgba(20,24,28,.82)', 'display:flex',
            'align-items:center', 'justify-content:center',
            'font-family:var(--spro-fonte,Arial,Helvetica,sans-serif)'
        ].join(';');

        var caixa = document.createElement('div');
        caixa.style.cssText = [
            'background:var(--spro-fundo,#fff)', 'color:var(--spro-texto,#1b1f24)', 'max-width:460px', 'width:90%',
            'border:1px solid var(--spro-borda,#d8dee4)',
            'border-radius:10px', 'padding:22px 24px', 'box-shadow:0 10px 40px rgba(0,0,0,.4)',
            'font-size:14px', 'line-height:1.45'
        ].join(';');

        var podeFechar = !!window.opener;
        var titulo = document.createElement('div');
        titulo.id = 'seiproAvisoSessaoTitulo';
        titulo.style.cssText = 'font-size:16px;font-weight:bold;margin-bottom:8px';
        titulo.textContent = 'Esta aba \u00E9 de uma sess\u00E3o anterior do SEI';

        var corpo = document.createElement('div');
        corpo.style.cssText = 'margin-bottom:16px';
        corpo.append(
            document.createTextNode('Voc\u00EA entrou no SEI de novo depois que esta aba foi aberta. Os links daqui s\u00E3o da sess\u00E3o antiga, e usar esta aba faria o SEI derrubar o seu login atual ('),
            Object.assign(document.createElement('i'), { textContent: 'Hash inv\u00E1lido' }),
            document.createTextNode(').')
        );

        var acoes = document.createElement('div');
        acoes.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap';
        var btnAbrir = document.createElement('button');
        btnAbrir.type = 'button';
        btnAbrir.setAttribute('data-acao', 'abrir');
        btnAbrir.style.cssText = 'background:var(--spro-destaque,#155f7a);color:var(--spro-destaque-texto,#fff);border:0;border-radius:6px;padding:8px 14px;cursor:pointer;font-size:14px;font-weight:600';
        btnAbrir.textContent = 'Abrir SEI atualizado';
        acoes.appendChild(btnAbrir);

        if (podeFechar) {
            var btnFechar = document.createElement('button');
            btnFechar.type = 'button';
            btnFechar.setAttribute('data-acao', 'fechar');
            btnFechar.style.cssText = 'background:var(--spro-fundo-3,#e9ecef);color:var(--spro-texto,#1b1f24);border:1px solid var(--spro-borda-forte,#cfd4db);border-radius:6px;padding:8px 14px;cursor:pointer;font-size:14px';
            btnFechar.textContent = 'Fechar janela';
            acoes.appendChild(btnFechar);
        }

        var btnVer = document.createElement('button');
        btnVer.type = 'button';
        btnVer.setAttribute('data-acao', 'ver');
        btnVer.style.cssText = 'background:none;color:var(--spro-suave,#4a535e);border:0;padding:8px 4px;cursor:pointer;font-size:13px;text-decoration:underline';
        btnVer.textContent = 'Ver conte\u00FAdo mesmo assim';
        acoes.appendChild(btnVer);

        var confirmarBox = document.createElement('div');
        confirmarBox.setAttribute('data-parte', 'confirmar');
        confirmarBox.hidden = true;
        confirmarBox.style.cssText = 'margin-top:14px;padding:12px;border-radius:6px;background:#fff4e5;color:#5c3b00';
        var avisoConf = document.createElement('div');
        avisoConf.style.cssText = 'margin-bottom:10px';
        avisoConf.textContent = 'S\u00F3 use esta aba para copiar algum texto que n\u00E3o foi salvo. Clicar em links, salvar ou navegar aqui pode derrubar o seu login atual.';
        var acoesConf = document.createElement('div');
        acoesConf.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap';
        var btnMostrar = document.createElement('button');
        btnMostrar.type = 'button';
        btnMostrar.setAttribute('data-acao', 'mostrar');
        btnMostrar.style.cssText = 'background:#8a5300;color:#fff;border:0;border-radius:6px;padding:6px 12px;cursor:pointer;font-size:13px;font-weight:600';
        btnMostrar.textContent = 'Mostrar o conte\u00FAdo';
        var btnVoltar = document.createElement('button');
        btnVoltar.type = 'button';
        btnVoltar.setAttribute('data-acao', 'voltar');
        btnVoltar.style.cssText = 'background:none;color:#5c3b00;border:0;padding:6px 4px;cursor:pointer;font-size:13px;text-decoration:underline';
        btnVoltar.textContent = 'Voltar';
        acoesConf.append(btnMostrar, btnVoltar);
        confirmarBox.append(avisoConf, acoesConf);

        var rodape = document.createElement('div');
        rodape.style.cssText = 'margin-top:12px;font-size:12px;color:var(--spro-suave,#525a65)';
        rodape.textContent = 'SEIRIO Plus: prote\u00E7\u00E3o de sess\u00E3o. Pode ser desligada nas Configura\u00E7\u00F5es.';

        caixa.append(titulo, corpo, acoes, confirmarBox, rodape);

        caixa.addEventListener('click', function (ev) {
            var alvo = ev.target instanceof Element ? ev.target.closest('button[data-acao]') : null;
            if (!alvo) return;
            var acao = alvo.getAttribute('data-acao');
            if (acao === 'abrir') {
                location.replace(raizDoSei());
            } else if (acao === 'fechar') {
                window.close();
            } else if (acao === 'ver') {
                var confirmar = caixa.querySelector('[data-parte="confirmar"]');
                confirmar.hidden = false;
                confirmar.querySelector('button').focus();
            } else if (acao === 'voltar') {
                caixa.querySelector('[data-parte="confirmar"]').hidden = true;
                caixa.querySelector('button[data-acao="ver"]').focus();
            } else if (acao === 'mostrar') {
                aviso.remove();
                document.documentElement.setAttribute('data-seipro-sessao-antiga', '1');
            }
        });

        aviso.addEventListener('keydown', function (ev) {
            if (ev.key !== 'Tab') return;
            var botoes = Array.prototype.slice.call(caixa.querySelectorAll('button')).filter(function (b) {
                return !b.disabled && !b.hidden && !b.closest('[hidden]');
            });
            if (!botoes.length) return;
            var primeiro = botoes[0];
            var ultimo = botoes[botoes.length - 1];
            if (ev.shiftKey) {
                if (document.activeElement === primeiro || !caixa.contains(document.activeElement)) {
                    ev.preventDefault();
                    ultimo.focus();
                }
            } else if (document.activeElement === ultimo || !caixa.contains(document.activeElement)) {
                ev.preventDefault();
                primeiro.focus();
            }
        });

        aviso.appendChild(caixa);
        document.body.appendChild(aviso);
        try { aviso.querySelector('button').focus(); } catch (e) {}
    }

    function verificar() {
        if (!opcaoLigada()) return;
        if (document.documentElement.getAttribute('data-seipro-sessao-antiga') === '1') return;
        var inicio = inicioDaSessao();
        if (inicio && abertaEm < inicio) mostrarAviso();
    }

    // O SEI abre em branco quando se chega na raiz (/sei/), em index.php,
    // inicializar.php ou em acao=principal -- a area de conteudo vem vazia do proprio servidor.
    // Acontece, por exemplo, depois do botao "Abrir SEI atualizado" deste modulo ou de entrar de novo
    // no SEI apos uma queda de sessao. Nesses casos a pagina vai sozinha para o Controle de Processos,
    // pelo link do proprio menu (que ja traz o hash da sessao atual).
    function paginaInicialVazia() {
        var p = location.pathname;
        var acao = new URLSearchParams(location.search).get('acao');
        var ehInicio = /\/sei\/?$/i.test(p) || /\/sei\/(index|inicializar)\.php$/i.test(p) || acao === 'principal';
        if (!ehInicio) return false;
        var dados = document.getElementById('divInfraAreaDados');
        return !!dados && dados.children.length === 0 && !dados.textContent.trim();
    }

    function irParaControleSeVazio() {
        if (!opcaoLigada() || !paginaInicialVazia()) return;
        // Aba de sessao anterior: os links dela tem hash velho, entao fica o aviso.
        var inicio = inicioDaSessao();
        if (inicio && abertaEm < inicio) return;
        try {
            var ultima = parseInt(sessionStorage.getItem('seipro_irControle') || '0', 10) || 0;
            if (Date.now() - ultima < 15000) return; // nunca entra em laco
            sessionStorage.setItem('seipro_irControle', String(Date.now()));
        } catch (e) {}
        var link = document.querySelector('#infraMenu a[href*="acao=procedimento_controlar"]') ||
                   document.querySelector('a[href*="acao=procedimento_controlar"]');
        if (link && link.href) location.replace(link.href);
    }

    // 1. Esta pagina e a primeira depois do login? Marca o inicio da sessao.
    if (opcaoLigada() && vemDoLogin()) {
        // Grava o horario de abertura DESTA pagina (nao Date.now()), para ela mesma
        // nunca se considerar anterior ao login, por mais que demore para carregar.
        try { localStorage.setItem(CHAVE_INICIO, String(abertaEm)); } catch (e) {}
    }

    // 2. Esta pagina ja nasceu velha (ex.: aba restaurada do dia anterior)?
    verificar();

    // 3. Login feito em OUTRA aba depois desta abrir.
    window.addEventListener('storage', function (ev) {
        if (ev.key === CHAVE_INICIO) verificar();
    });

    // 5. Pagina inicial em branco: vai para o Controle de Processos.
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', irParaControleSeVazio, { once: true });
    else irParaControleSeVazio();

    // 4. Aba que ficou em segundo plano: confere de novo ao voltar a ela.
    document.addEventListener('visibilitychange', function () {
        if (document.visibilityState === 'visible') verificar();
    });
})();
