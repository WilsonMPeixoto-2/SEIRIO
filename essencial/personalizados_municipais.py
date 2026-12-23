"""Adaptação seletiva do SEI Pro: editar um campo no texto fresco do SEI."""
from pathlib import Path
import re


def aplicar_personalizados(out: Path, patch) -> None:
    monolito = 'js/sei-functions-pro.js'
    # O fluxo legado continua idêntico para chamadores que passam um valor já pronto.
    patch(out, monolito, 'function updateDadosProcesso(idElement, value, callback = false) {', r'''function updateDadosProcesso(idElement, value, callback = false, aoFalhar = false) {
    if (typeof value === 'function') {
        var falhar = typeof aoFalhar === 'function' ? aoFalhar : function () {};
        var acao = dadosProcessoPro.propProcesso.action;
        var destino;
        try {
            destino = new URL(acao || '', window.location.href);
            if (idElement !== 'txaObservacoes' || !acao || destino.origin !== window.location.origin
                || !destino.pathname.endsWith('/controlador.php') || !destino.searchParams.has('acao')) {
                throw new Error();
            }
        } catch (_) {
            falhar('Não foi possível identificar o formulário de Observações.');
            return false;
        }
        if ($('#frmCheckerProcessoPro').length === 0) getCheckerProcessoPro();
        var frame = $('#frmCheckerProcessoPro');
        if (frame.length !== 1) {
            falhar('Não foi possível abrir o formulário de Observações.');
            return false;
        }
        var espera = setTimeout(function () {
            frame.off('load.sproPersonalizados');
            falhar('O formulário de Observações não terminou de carregar. Confira o processo antes de tentar novamente.');
        }, 12000);
        frame.off('load.sproPersonalizados').on('load.sproPersonalizados', function () {
            frame.off('load.sproPersonalizados');
            clearTimeout(espera);
            var campo, botao, novo;
            try {
                if (new URL(this.contentWindow.location.href).href !== destino.href
                    || new URL(dadosProcessoPro.propProcesso.action, window.location.href).href !== destino.href) {
                    throw new Error();
                }
                var pagina = $(this).contents();
                campo = pagina.find('#txaObservacoes');
                if (campo.length !== 1 || campo[0].tagName !== 'TEXTAREA' || campo[0].readOnly
                    || campo[0].disabled || !campo[0].form) throw new Error();
                // O SEI repete o botão Salvar no topo e no rodapé. Disparar um só, do formulário confirmado.
                var controles = campo[0].form.querySelectorAll('button[id="btnSalvar"], input[id="sbmSalvar"]');
                botao = Array.from(controles).find(function (b) {
                    return !b.disabled && b.form === campo[0].form;
                });
                if (!botao) throw new Error();
            } catch (_) {
                falhar('O formulário atual de Observações não pôde ser confirmado.');
                return;
            }
            try {
                novo = value(campo[0].value);
                if (typeof novo !== 'string' || (campo[0].maxLength >= 0 && novo.length > campo[0].maxLength)) {
                    throw new Error('A alteração ultrapassa o limite das Observações.');
                }
            } catch (e) {
                falhar(e.message);
                return;
            }
            if (novo !== campo[0].value) {
                campo.val(novo);
                botao.click();
            }
            if (typeof callback === 'function') callback();
        }).attr('src', destino.href);
        return true;
    }''')

    editor = out / 'js/modules/editor/dados-processo.js'
    original = editor.read_text(encoding='utf-8')
    ini = original.index('    window.removeDynamicField = function (this_) {')
    fim = original.index('    if (window.SeiProEditorAdapter', ini)
    atual = r'''    function mesclarCampoPersonalizado(texto, nome, anterior, valor) {
        var normalizar = function (v) {
            return v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ /g, '').toLowerCase().trim();
        };
        if (typeof texto !== 'string' || !/^[a-z][a-z0-9_-]*$/.test(nome)
            || (valor !== null && (typeof valor !== 'string' || !valor.trim() || /[\r\n]/.test(valor)))) {
            throw new Error('Nome ou valor de campo inválido.');
        }
        var partes = texto.split(/(\r\n|\n|\r)/);
        var achados = [];
        for (var i = 0; i < partes.length; i += 2) {
            var linha = /^#([^:]+):(.*)$/.exec(partes[i]);
            if (linha && normalizar(linha[1]) === nome) achados.push({ i: i, valor: linha[2].trim() });
        }
        if (achados.length > 1) throw new Error('Há campos duplicados nas Observações. Confira o texto no SEI.');
        var alvo = achados[0];
        if (anterior === null ? !!alvo : !alvo || alvo.valor !== anterior) {
            throw new Error('As Observações foram atualizadas. Reabra os dados do processo antes de salvar.');
        }
        if (!alvo) {
            if (valor === null) return texto;
            var sep = partes[1] || '\n';
            var novaLinha = '#' + nome + ': ' + valor;
            if (!texto) return novaLinha;
            return /[\r\n]$/.test(texto) ? texto + novaLinha + sep : texto + sep + novaLinha;
        }
        if (valor === null) {
            var pos = alvo.i;
            partes.splice(pos + 1 < partes.length || pos === 0 ? pos : pos - 1, partes.length === 1 ? 1 : 2);
        } else {
            partes[alvo.i] = '#' + nome + ': ' + valor;
        }
        return partes.join('');
    }
    // FIM MERGE PERSONALIZADOS MUNICIPAL

    var gravandoPersonalizado = false;
    function enviarCampoPersonalizado(nome, anterior, valor) {
        var aviso = $('#tabNewDynamicField_alert');
        if (gravandoPersonalizado || checkProcessoSigiloso()) return;
        gravandoPersonalizado = true;
        aviso.show().text('Conferindo o formulário atual do SEI…');
        updateDadosProcesso('txaObservacoes', function (textoAtual) {
            return mesclarCampoPersonalizado(textoAtual, nome, anterior, valor);
        }, function () {
            // Não inferir persistência do clique nativo, nem permitir reenviar pelo diálogo antigo.
            aviso.show().text('Alteração encaminhada ao SEI. Atualize os dados do processo para conferir antes de fazer outra alteração.');
        }, function (motivo) {
            gravandoPersonalizado = false;
            aviso.show().text(motivo);
        });
    }

    window.removeDynamicField = function (this_) {
        var linha = $(this_).closest('tr');
        var nome = linha.attr('data-tag');
        var anterior = linha.find('em').text().trim();
        if (nome) enviarCampoPersonalizado(nome, anterior, null);
    };

    window.editDynamicField = function (this_) {
        var linha = $(this_).closest('tr');
        $('#cke_inputNameDynamicField_textInput').val(linha.attr('data-tag'));
        $('#cke_inputValueDynamicField_textInput').val(linha.find('em').text());
    };

    window.newDynamicField = function () {
        var nome = removeAcentos(String($('#cke_inputNameDynamicField_textInput').val() || '').split(':')[0].replace('#', ''))
            .replace(/ /g, '').toLowerCase().trim();
        var valor = String($('#cke_inputValueDynamicField_textInput').val() || '').trim();
        var reservados = $('#tabReplaceTag_list table').find('b').map(function () {
            return $(this).text().replace(/[^a-zA-Z_]+/g, '').toLowerCase();
        }).get();
        if (!/^[a-z][a-z0-9_-]*$/.test(nome) || !valor || /[\r\n]/.test(valor) || reservados.indexOf(nome) >= 0) {
            $('#tabNewDynamicField_alert').show().text('Informe um nome de campo permitido e um valor em uma só linha.');
            return;
        }
        var anterior = null;
        $('#tabNewDynamicField_result').find('table tbody tr').each(function () {
            var linha = $(this);
            if (linha.attr('data-tag') === nome) anterior = linha.find('em').text().trim();
        });
        enviarCampoPersonalizado(nome, anterior, valor);
    };

'''
    patch(out, 'js/modules/editor/dados-processo.js', original[ini:fim], atual)
    # O leitor legado cortava os valores no segundo ':', prejudicando a comparação do valor anterior.
    conteudo = (out / monolito).read_text(encoding='utf-8')
    a = conteudo.index("        var tagsObs = $html.find('#txaObservacoes').val();")
    b = conteudo.index("        processo.txaTagsObservacoes = arrayTags;", a)
    trecho = conteudo[a:b]
    if trecho.count("substr.split(':')[1].trim()") != 2 or trecho.count("tagsObs.split(':')[1].trim()") != 1 or trecho.count("tagsObsTd.split(':')[1].trim()") != 1:
        raise ValueError('Leitor de Personalizados não corresponde à base municipal esperada')
    patch(out, monolito, trecho, re.sub(r"(substr|tagsObs|tagsObsTd)\.split\(':'\)\[1\]\.trim\(\)", r"\1.slice(\1.indexOf(':') + 1).trim()", trecho))
