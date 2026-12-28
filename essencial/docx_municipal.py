"""Exportação DOCX local e fiel para documentos HTML do SEI.Rio (sem Google Docs)."""
from pathlib import Path


INICIO_DOCX_LEGADO = "function transformDirectTextNodes(el, tt) {"
FIM_DOCX_LEGADO = "function setHtmlProtocoloAlterar() {"

DOCX_MUNICIPAL_JS = r'''function sanitizarNomeArquivoDocxMunicipal(nome) {
    var limpo = String(nome || '')
        .replace(/[\x00-\x1f\x7f]/g, ' ')
        .replace(/[\\/:*?"<>|]/g, '-')
        .replace(/\s+/g, ' ')
        .replace(/^[.\s-]+|[.\s-]+$/g, '');
    if (limpo.length > 160) { limpo = limpo.slice(0, 160).replace(/[.\s-]+$/g, ''); }
    return limpo || 'Documento_SEI';
}
function corCssParaHexDocxMunicipal(cor) {
    if (!cor || typeof cor !== 'string') { return ''; }
    var c = cor.trim().toLowerCase();
    if (!c || c === 'transparent' || c === 'none' || c === 'initial' || c === 'inherit') { return ''; }
    var hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/.exec(c);
    if (hex) {
        var h = hex[1];
        if (h.length === 3) { h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2]; }
        return '#' + h;
    }
    var m = /^rgba?\(\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)(?:\s*,\s*(\d*(?:\.\d+)?))?\s*\)$/.exec(c);
    if (!m) { return ''; }
    if (m[4] !== undefined && parseFloat(m[4]) <= 0) { return ''; }
    var toHex = function(v) {
        var n = Math.max(0, Math.min(255, Math.round(parseFloat(v))));
        return (n < 16 ? '0' : '') + n.toString(16);
    };
    return '#' + toHex(m[1]) + toHex(m[2]) + toHex(m[3]);
}
function pxParaPtDocxMunicipal(valor) {
    if (!valor || typeof valor !== 'string') { return null; }
    var m = /^(-?\d+(?:\.\d+)?)px$/i.exec(valor.trim());
    if (!m) { return null; }
    var px = parseFloat(m[1]);
    if (!isFinite(px)) { return null; }
    return Math.round(px * 0.75 * 10) / 10;
}
function formatarContadorDocxMunicipal(valor, estilo) {
    var n = parseInt(valor, 10);
    if (!isFinite(n)) { n = 0; }
    var tipo = String(estilo || 'decimal').trim().toLowerCase();
    if (tipo === 'none') { return ''; }
    if (tipo === 'decimal-leading-zero') { return (n >= 0 && n < 10 ? '0' : '') + String(n); }
    if (tipo === 'lower-alpha' || tipo === 'lower-latin' || tipo === 'upper-alpha' || tipo === 'upper-latin') {
        if (n <= 0) { return String(n); }
        var s = '';
        var k = n;
        while (k > 0) {
            k -= 1;
            s = String.fromCharCode(97 + (k % 26)) + s;
            k = Math.floor(k / 26);
        }
        return tipo.indexOf('upper') === 0 ? s.toUpperCase() : s;
    }
    if (tipo === 'lower-roman' || tipo === 'upper-roman') {
        if (n <= 0 || n >= 4000) { return String(n); }
        var mapa = [
            [1000, 'm'], [900, 'cm'], [500, 'd'], [400, 'cd'],
            [100, 'c'], [90, 'xc'], [50, 'l'], [40, 'xl'],
            [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']
        ];
        var rom = '';
        var r = n;
        for (var i = 0; i < mapa.length; i++) {
            while (r >= mapa[i][0]) {
                rom += mapa[i][1];
                r -= mapa[i][0];
            }
        }
        return tipo.indexOf('upper') === 0 ? rom.toUpperCase() : rom;
    }
    return String(n);
}
function parseListaContadoresDocxMunicipal(valor, padrao) {
    if (!valor || typeof valor !== 'string') { return []; }
    var limpo = valor.trim();
    if (!limpo || limpo === 'none') { return []; }
    var tokens = limpo.split(/\s+/);
    var saida = [];
    for (var i = 0; i < tokens.length; i++) {
        var nome = tokens[i];
        if (!nome || nome === 'none') { continue; }
        var rev = /^reversed\(([^)]+)\)$/i.exec(nome);
        if (rev) { nome = rev[1]; }
        var num = padrao;
        if (i + 1 < tokens.length && /^-?\d+$/.test(tokens[i + 1])) {
            num = parseInt(tokens[i + 1], 10);
            i += 1;
        }
        saida.push({ nome: nome, valor: num });
    }
    return saida;
}
function avaliarContentBeforeDocxMunicipal(contentStr, pilhas) {
    if (!contentStr || typeof contentStr !== 'string') { return null; }
    var bruto = contentStr.trim();
    if (!bruto || bruto === 'none' || bruto === 'normal') { return null; }
    var re = /"((?:\\.|[^"\\])*)"|'((?:\\.|[^'\\])*)'|counters\(\s*([^,\s)]+)\s*,\s*(?:"((?:\\.|[^"\\])*)"|'((?:\\.|[^'\\])*)')(?:\s*,\s*([^\s)]+))?\s*\)|counter\(\s*([^,\s)]+)(?:\s*,\s*([^\s)]+))?\s*\)/g;
    var desescapar = function(s) {
        return String(s || '')
            .replace(/\\(?:0{0,4}a0|A0)\s?/g, ' ')
            .replace(/\\0{0,5}a\s?/gi, ' ')
            .replace(/\\([\\"'])/g, '$1');
    };
    var partes = [];
    var temContador = false;
    var usaListItem = false;
    var m;
    while ((m = re.exec(bruto)) !== null) {
        if (m[1] !== undefined || m[2] !== undefined) {
            partes.push(desescapar(m[1] !== undefined ? m[1] : m[2]));
        } else if (m[3] !== undefined) {
            temContador = true;
            if (m[3] === 'list-item') { usaListItem = true; }
            var sep = desescapar(m[4] !== undefined ? m[4] : m[5]);
            var lista = (pilhas && pilhas[m[3]] && pilhas[m[3]].length) ? pilhas[m[3]] : [{ valor: 0 }];
            var itens = [];
            for (var j = 0; j < lista.length; j++) {
                itens.push(formatarContadorDocxMunicipal(lista[j].valor, m[6] || 'decimal'));
            }
            partes.push(itens.join(sep));
        } else if (m[7] !== undefined) {
            temContador = true;
            if (m[7] === 'list-item') { usaListItem = true; }
            var p = pilhas && pilhas[m[7]];
            var atual = (p && p.length) ? p[p.length - 1].valor : 0;
            partes.push(formatarContadorDocxMunicipal(atual, m[8] || 'decimal'));
        }
    }
    var texto = partes.join('');
    if (!texto || !texto.trim() || /[\uE000-\uF8FF]/.test(texto)) { return null; }
    return { texto: texto, temContador: temContador, usaListItem: usaListItem };
}
function urlImagemPermitidaDocxMunicipal(src, baseUrl, origemPermitida) {
    if (!src || typeof src !== 'string') { return null; }
    var limpo = src.trim();
    if (!limpo || /^data:/i.test(limpo)) { return null; }
    try {
        var u = new URL(limpo, baseUrl);
        if ((u.protocol !== 'http:' && u.protocol !== 'https:') || u.username || u.password) { return null; }
        if (origemPermitida && u.origin !== origemPermitida) { return null; }
        return u.href;
    } catch (_) {
        return null;
    }
}
function transformDirectTextNodes(el, tt) {
    for (var c = el.firstChild; c; c = c.nextSibling) {
        if (c.nodeType === 3 && c.nodeValue) {
            if (tt === 'uppercase') { c.nodeValue = c.nodeValue.toUpperCase(); }
            else if (tt === 'lowercase') { c.nodeValue = c.nodeValue.toLowerCase(); }
            else {
                try {
                    c.nodeValue = c.nodeValue.replace(/(^|[\s\u00A0([{"\u201C\u2018-])(\p{L})/gu, function(m, a, b) {
                        return a + b.toUpperCase();
                    });
                } catch (_) {
                    c.nodeValue = c.nodeValue.replace(/(^|\s)(\S)/g, function(m, a, b) {
                        return a + b.toUpperCase();
                    });
                }
            }
        }
    }
}
function inlineDocxStyles(origRoot, cloneRoot) {
    // O TurboDocx aplica estilo inline (e browserLayout usa text-indent, margens, bordas e padding).
    // Percorre o DOM original e o clone em paralelo (1-para-1) antes de mutar a arvore clonada.
    var origDoc = origRoot && (origRoot.ownerDocument || (origRoot.nodeType === 9 ? origRoot : null));
    var win = origDoc ? origDoc.defaultView : null;
    if (!win || !win.getComputedStyle) { return { imagens: [] }; }
    var bodyLargura = (origDoc && origDoc.body && origDoc.body.getBoundingClientRect) ? origDoc.body.getBoundingClientRect().width : 0;
    var pilhas = Object.create(null);
    var remover = [];
    var prefixos = [];
    var imagens = [];
    var LADOS = [
        ['top', 'borderTopWidth', 'borderTopStyle', 'borderTopColor'],
        ['right', 'borderRightWidth', 'borderRightStyle', 'borderRightColor'],
        ['bottom', 'borderBottomWidth', 'borderBottomStyle', 'borderBottomColor'],
        ['left', 'borderLeftWidth', 'borderLeftStyle', 'borderLeftColor']
    ];
    var TAGS_IGNORAR = { STYLE: 1, SCRIPT: 1, NOSCRIPT: 1, HEAD: 1, META: 1, LINK: 1, TITLE: 1 };
    var TAGS_BLOCO = { P: 1, DIV: 1, H1: 1, H2: 1, H3: 1, H4: 1, H5: 1, H6: 1, BLOCKQUOTE: 1, LI: 1 };
    var TAGS_TEXTO_ALINHAMENTO = { P: 1, DIV: 1, H1: 1, H2: 1, H3: 1, H4: 1, H5: 1, H6: 1, BLOCKQUOTE: 1, LI: 1, TD: 1, TH: 1, CAPTION: 1, DT: 1, DD: 1 };
    var TAGS_MARGEM_HORIZ = { P: 1, H1: 1, H2: 1, H3: 1, H4: 1, H5: 1, H6: 1, BLOCKQUOTE: 1 };

    var ehElementoExtensao = function(el) {
        if (!el || !el.hasAttribute) { return false; }
        if (el.hasAttribute('data-spro-ver-original') || el.hasAttribute('data-spro-ui') || el.hasAttribute('data-spro-tema-doc')) { return true; }
        var cls = typeof el.className === 'string' ? el.className : '';
        return /(?:^|\s)(?:openNewTab|spro-doc-barra)(?:\s|$)/.test(cls);
    };

    var extrairBordas = function(cs, destino) {
        for (var k = 0; k < LADOS.length; k++) {
            var lado = LADOS[k];
            var st = cs[lado[2]];
            if (!st || st === 'none' || st === 'hidden') { continue; }
            var w = parseFloat(cs[lado[1]]);
            if (!isFinite(w) || w <= 0) { continue; }
            var corHex = corCssParaHexDocxMunicipal(cs[lado[3]]) || '#000000';
            var wFmt = Math.max(0.5, Math.round(w * 10) / 10);
            destino.push('border-' + lado[0] + ':' + wFmt + 'px ' + st + ' ' + corHex);
        }
    };

    var aplicarContadores = function(oe, cs) {
        var dono = oe.parentElement || oe;
        var resets = parseListaContadoresDocxMunicipal(cs.counterReset, 0);
        for (var r = 0; r < resets.length; r++) {
            var rn = resets[r].nome;
            if (!pilhas[rn]) { pilhas[rn] = []; }
            var topo = pilhas[rn].length ? pilhas[rn][pilhas[rn].length - 1] : null;
            if (topo && topo.dono === dono) { topo.valor = resets[r].valor; }
            else { pilhas[rn].push({ valor: resets[r].valor, dono: dono }); }
        }
        var incs = parseListaContadoresDocxMunicipal(cs.counterIncrement, 1);
        for (var j = 0; j < incs.length; j++) {
            var incNome = incs[j].nome;
            if (!pilhas[incNome] || !pilhas[incNome].length) {
                pilhas[incNome] = [{ valor: 0, dono: dono }];
            }
            pilhas[incNome][pilhas[incNome].length - 1].valor += incs[j].valor;
        }
    };

    var liberarEscopo = function(dono) {
        var nomes = Object.keys(pilhas);
        for (var i = 0; i < nomes.length; i++) {
            var lista = pilhas[nomes[i]];
            while (lista.length && lista[lista.length - 1].dono === dono) {
                lista.pop();
            }
        }
    };

    var percorrer = function(oe, ce, fundoHerdado) {
        if (!oe || !ce || oe.nodeType !== 1 || ce.nodeType !== 1) { return; }
        var tag = oe.nodeName.toUpperCase();
        if (TAGS_IGNORAR[tag] || ehElementoExtensao(oe)) {
            if (tag !== 'HEAD') { remover.push(ce); }
            return;
        }
        var cs = win.getComputedStyle(oe);
        if (cs.display === 'none') {
            remover.push(ce);
            return;
        }
        // Limpa marcadores e variaveis de tema escuro no clone
        if (ce.removeAttribute) {
            ce.removeAttribute('data-spro-adaptado');
            ce.removeAttribute('data-spro-original');
        }
        if (ce.style && ce.style.removeProperty) {
            ce.style.removeProperty('--spro-doc-texto');
            ce.style.removeProperty('--spro-doc-fundo');
        }

        aplicarContadores(oe, cs);

        // Materializa numeracao CSS (::before com counter/counters) usada em estilos oficiais do SEI
        if (tag !== 'HTML' && tag !== 'BODY' && tag !== 'TABLE' && tag !== 'TR' && tag !== 'IMG') {
            var beforeCs = null;
            try { beforeCs = win.getComputedStyle(oe, '::before'); } catch (_) { beforeCs = null; }
            if (beforeCs && beforeCs.display !== 'none' && beforeCs.visibility !== 'hidden') {
                var av = avaliarContentBeforeDocxMunicipal(beforeCs.content, pilhas);
                if (av && !(tag === 'LI' && (!av.temContador || av.usaListItem))) {
                    var estBefore = [];
                    var bfw = beforeCs.fontWeight;
                    if (bfw === 'bold' || bfw === 'bolder' || parseInt(bfw, 10) >= 600) { estBefore.push('font-weight:bold'); }
                    if (beforeCs.fontStyle === 'italic') { estBefore.push('font-style:italic'); }
                    var bcol = corCssParaHexDocxMunicipal(beforeCs.color);
                    if (bcol && bcol !== '#000000') { estBefore.push('color:' + bcol); }
                    prefixos.push({ ce: ce, texto: av.texto, estilo: estBefore.join(';') });
                }
            }
        }

        var add = [];
        if (TAGS_TEXTO_ALINHAMENTO[tag]) {
            var ta = cs.textAlign;
            if (ta === 'start') { ta = 'left'; }
            else if (ta === 'end') { ta = 'right'; }
            if (ta === 'left' || ta === 'center' || ta === 'right' || ta === 'justify') { add.push('text-align:' + ta); }
        }
        var fw = cs.fontWeight;
        if (fw === 'bold' || fw === 'bolder' || parseInt(fw, 10) >= 600) { add.push('font-weight:bold'); }
        if (cs.fontStyle === 'italic' || cs.fontStyle === 'oblique') { add.push('font-style:italic'); }
        var tdec = (cs.textDecorationLine || cs.textDecoration || '');
        var decs = [];
        if (tdec.indexOf('underline') !== -1) { decs.push('underline'); }
        if (tdec.indexOf('line-through') !== -1) { decs.push('line-through'); }
        if (decs.length) { add.push('text-decoration:' + decs.join(' ')); }

        var fsPt = pxParaPtDocxMunicipal(cs.fontSize);
        if (fsPt && fsPt > 0 && tag !== 'HTML' && tag !== 'BODY') { add.push('font-size:' + fsPt + 'pt'); }
        var ff = cs.fontFamily;
        if (ff && tag !== 'HTML' && tag !== 'BODY') {
            var familia = ff.replace(/["']/g, '').split(',')[0].trim();
            if (familia) { add.push('font-family:' + familia); }
        }
        var colHex = corCssParaHexDocxMunicipal(cs.color);
        if (colHex && colHex !== '#000000') { add.push('color:' + colHex); }

        var bgHex = corCssParaHexDocxMunicipal(cs.backgroundColor);
        var fundoAtual = bgHex || fundoHerdado || '';
        if (tag === 'TD' || tag === 'TH') {
            var bgCelula = bgHex || (fundoHerdado && fundoHerdado !== '#ffffff' ? fundoHerdado : '');
            if (bgCelula && bgCelula !== '#ffffff') { add.push('background-color:' + bgCelula); }
        } else if (bgHex && bgHex !== '#ffffff' && tag !== 'HTML' && tag !== 'BODY') {
            add.push('background-color:' + bgHex);
        }

        if (TAGS_BLOCO[tag]) {
            var tiPt = pxParaPtDocxMunicipal(cs.textIndent);
            if (tiPt && tiPt > 0) { add.push('text-indent:' + tiPt + 'pt'); }
            var mtPt = pxParaPtDocxMunicipal(cs.marginTop);
            if (mtPt !== null && mtPt >= 0 && tag !== 'DIV') { add.push('margin-top:' + mtPt + 'pt'); }
            var mbPt = pxParaPtDocxMunicipal(cs.marginBottom);
            if (mbPt !== null && mbPt >= 0 && tag !== 'DIV') { add.push('margin-bottom:' + mbPt + 'pt'); }
            if (TAGS_MARGEM_HORIZ[tag]) {
                var mlPt = pxParaPtDocxMunicipal(cs.marginLeft);
                if (mlPt && mlPt > 0) { add.push('margin-left:' + mlPt + 'pt'); }
                var mrPt = pxParaPtDocxMunicipal(cs.marginRight);
                if (mrPt && mrPt > 0) { add.push('margin-right:' + mrPt + 'pt'); }
            }
            var lhPt = pxParaPtDocxMunicipal(cs.lineHeight);
            if (lhPt && fsPt && fsPt > 0) {
                var razao = Math.round((lhPt / fsPt) * 100) / 100;
                if (razao >= 1.0 && razao <= 3.5) { add.push('line-height:' + razao); }
            }
            if (tag !== 'DIV') { extrairBordas(cs, add); }
            if (cs.pageBreakBefore === 'always' || cs.breakBefore === 'page') { add.push('page-break-before:always'); }
            if (cs.pageBreakAfter === 'always' || cs.breakAfter === 'page') { add.push('page-break-after:always'); }
        }

        if (tag === 'OL' || tag === 'UL') {
            var lst = cs.listStyleType;
            if (lst && lst !== 'none') { add.push('list-style-type:' + lst); }
            if (tag === 'OL' && oe.hasAttribute('start') && !ce.hasAttribute('data-start')) {
                ce.setAttribute('data-start', oe.getAttribute('start'));
            }
        }

        if (tag === 'TABLE') {
            if (cs.borderCollapse === 'collapse' || cs.borderCollapse === 'separate') {
                add.push('border-collapse:' + cs.borderCollapse);
            }
            extrairBordas(cs, add);
            if (!ce.getAttribute('width') && !(ce.style && ce.style.width) && bodyLargura > 0 && oe.getBoundingClientRect) {
                var tw = oe.getBoundingClientRect().width;
                if (tw >= bodyLargura * 0.9) { add.push('width:100%'); }
            }
        }

        if (tag === 'TD' || tag === 'TH') {
            extrairBordas(cs, add);
            var va = cs.verticalAlign;
            if (va === 'top' || va === 'middle' || va === 'bottom') { add.push('vertical-align:' + va); }
            var pTop = pxParaPtDocxMunicipal(cs.paddingTop);
            var pRight = pxParaPtDocxMunicipal(cs.paddingRight);
            var pBottom = pxParaPtDocxMunicipal(cs.paddingBottom);
            var pLeft = pxParaPtDocxMunicipal(cs.paddingLeft);
            if (pTop !== null && pTop > 0) { add.push('padding-top:' + pTop + 'pt'); }
            if (pRight !== null && pRight > 0) { add.push('padding-right:' + pRight + 'pt'); }
            if (pBottom !== null && pBottom > 0) { add.push('padding-bottom:' + pBottom + 'pt'); }
            if (pLeft !== null && pLeft > 0) { add.push('padding-left:' + pLeft + 'pt'); }
        }

        if (tag === 'IMG') {
            var rect = oe.getBoundingClientRect ? oe.getBoundingClientRect() : null;
            if (rect && rect.width > 0 && rect.height > 0) {
                if (!ce.getAttribute('width')) { ce.setAttribute('width', String(Math.round(rect.width))); }
                if (!ce.getAttribute('height')) { ce.setAttribute('height', String(Math.round(rect.height))); }
            }
            imagens.push({ ce: ce, src: oe.getAttribute('src') || '', resolvedSrc: oe.currentSrc || oe.src || '' });
        }

        if (add.length && tag !== 'HTML' && tag !== 'BODY') {
            var prev = (ce.getAttribute('style') || '').trim();
            if (prev && prev.charAt(prev.length - 1) !== ';') { prev += ';'; }
            ce.setAttribute('style', prev + add.join(';') + ';');
        }

        var tt = cs.textTransform;
        if (tt === 'uppercase' || tt === 'lowercase' || tt === 'capitalize') {
            transformDirectTextNodes(ce, tt);
        }

        var origFilhos = oe.children;
        var cloneFilhos = ce.children;
        var totalFilhos = Math.min(origFilhos.length, cloneFilhos.length);
        for (var c = 0; c < totalFilhos; c++) {
            percorrer(origFilhos[c], cloneFilhos[c], fundoAtual);
        }
        liberarEscopo(oe);
    };

    percorrer(origRoot, cloneRoot, '');

    for (var r = 0; r < remover.length; r++) {
        var nodo = remover[r];
        if (nodo && nodo.parentNode) { nodo.parentNode.removeChild(nodo); }
    }
    var docClone = cloneRoot.ownerDocument || origDoc;
    for (var p = 0; p < prefixos.length; p++) {
        var item = prefixos[p];
        if (!item.ce || !item.ce.parentNode) { continue; }
        var span = docClone.createElement('span');
        if (item.estilo) { span.setAttribute('style', item.estilo); }
        span.textContent = item.texto;
        item.ce.insertBefore(span, item.ce.firstChild);
    }
    return { imagens: imagens };
}
function opcoesDocxMunicipal(origDoc, titulo) {
    var fonte = 'Arial';
    var tamanhoMeioPt = 24;
    try {
        var win = origDoc && origDoc.defaultView;
        if (win && win.getComputedStyle && origDoc.body) {
            var cs = win.getComputedStyle(origDoc.body);
            if (cs.fontFamily) {
                var fam = cs.fontFamily.replace(/["']/g, '').split(',')[0].trim();
                if (fam) { fonte = fam; }
            }
            var pt = pxParaPtDocxMunicipal(cs.fontSize);
            if (pt && pt >= 8 && pt <= 16) { tamanhoMeioPt = Math.round(pt * 2); }
        }
    } catch (_) { /* usa padrao A4/Arial 12pt */ }
    return {
        title: sanitizarNomeArquivoDocxMunicipal(titulo || 'Documento_SEI'),
        font: fonte,
        fontSize: tamanhoMeioPt,
        orientation: 'portrait',
        pageSize: { width: 11906, height: 16838 },
        margins: { top: 1417, right: 1134, bottom: 1134, left: 1701, header: 720, footer: 720, gutter: 0 },
        lang: 'pt-BR',
        browserLayout: true,
        table: { row: { cantSplit: true } }
    };
}
async function prepararHtmlDocxMunicipal(origDoc, opcoesEntrada) {
    var cfg = opcoesEntrada || {};
    var origHtml = origDoc && origDoc.documentElement;
    if (!origHtml) { throw new Error('Documento HTML indisponivel para exportacao DOCX.'); }
    // Clona em documento inerte (sem browsing context) para impedir que o navegador
    // dispare fetch especulativo de <img src="https://..."> externos durante a clonagem.
    var docInerte = (origDoc.implementation && origDoc.implementation.createHTMLDocument)
        ? origDoc.implementation.createHTMLDocument('')
        : null;
    var htmlEl = docInerte ? docInerte.importNode(origHtml, true) : origHtml.cloneNode(true);
    var origBase = (origDoc.baseURI || (origDoc.location && origDoc.location.href) || window.location.href);
    var origemPermitida = cfg.origemPermitida;
    if (!origemPermitida) {
        try { origemPermitida = new URL(origBase).origin; } catch (_) { origemPermitida = window.location.origin; }
    }

    // Desliga temporariamente o remapeamento de tema escuro durante a leitura de estilos
    // computados (sincrono: sem repintura) para o DOCX sair sempre no papel claro original.
    var tinhaOriginal = origHtml.hasAttribute('data-spro-original');
    var temaAnterior = origHtml.getAttribute('data-spro-tema');
    var temaAtivoAnterior = origHtml.getAttribute('data-spro-tema-ativo');
    var estilosTema = Array.prototype.slice.call(
        origDoc.querySelectorAll('style[data-spro-tema-doc], style[data-spro-tema], link[data-spro-tema]')
    );
    var disabledAntes = estilosTema.map(function(s) { return !!s.disabled; });
    var resultadoInline;
    var opcoesDocx;
    try {
        if (!tinhaOriginal) { origHtml.setAttribute('data-spro-original', '1'); }
        if (temaAnterior !== null) { origHtml.removeAttribute('data-spro-tema'); }
        if (temaAtivoAnterior !== null) { origHtml.removeAttribute('data-spro-tema-ativo'); }
        for (var i = 0; i < estilosTema.length; i++) { estilosTema[i].disabled = true; }
        opcoesDocx = opcoesDocxMunicipal(origDoc, cfg.titulo);
        resultadoInline = inlineDocxStyles(origHtml, htmlEl);
    } finally {
        for (var j = 0; j < estilosTema.length; j++) { estilosTema[j].disabled = disabledAntes[j]; }
        if (temaAtivoAnterior !== null) { origHtml.setAttribute('data-spro-tema-ativo', temaAtivoAnterior); }
        if (temaAnterior !== null) { origHtml.setAttribute('data-spro-tema', temaAnterior); }
        if (!tinhaOriginal) { origHtml.removeAttribute('data-spro-original'); }
    }

    var imagensEmbutidas = 0;
    var imagensIgnoradas = 0;
    var buscar = cfg.fetchFn || fetch;
    var listaImgs = (resultadoInline && resultadoInline.imagens) ? resultadoInline.imagens : [];
    await Promise.all(listaImgs.map(function(entry) {
        var img = entry.ce;
        if (!img || !img.parentNode) { return Promise.resolve(); }
        var srcBruto = entry.src || img.getAttribute('src') || '';
        if (!srcBruto || /^data:/i.test(srcBruto.trim())) { return Promise.resolve(); }
        var urlSegura = urlImagemPermitidaDocxMunicipal(entry.resolvedSrc || srcBruto, origBase, origemPermitida);
        if (!urlSegura) {
            // Nunca envia credenciais para outra origem nem deixa placeholder quebrado no DOCX.
            if (img.parentNode) { img.parentNode.removeChild(img); }
            imagensIgnoradas += 1;
            return Promise.resolve();
        }
        return buscar(urlSegura, { credentials: 'include' })
            .then(function(resp) {
                if (!resp || !resp.ok) { throw new Error('HTTP ' + (resp ? resp.status : '0')); }
                return resp.blob();
            })
            .then(function(blob) {
                return new Promise(function(res) {
                    var reader = new FileReader();
                    reader.onload = function() {
                        img.setAttribute('src', reader.result);
                        imagensEmbutidas += 1;
                        res();
                    };
                    reader.onerror = function() { imagensIgnoradas += 1; res(); };
                    reader.readAsDataURL(blob);
                });
            })
            .catch(function() { imagensIgnoradas += 1; });
    }));

    var cloneBody = htmlEl.querySelector('body') || htmlEl;
    var corpoHtml = cloneBody.innerHTML || '';
    var fullHtml = '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"></head><body>' + corpoHtml + '</body></html>';
    // Evita artefatos de espaco inquebravel no Word/LibreOffice preservando acentos UTF-8.
    fullHtml = fullHtml.replace(/&nbsp;/gi, ' ').replace(/\u00a0/g, ' ');
    return {
        html: fullHtml,
        opcoes: opcoesDocx,
        imagensEmbutidas: imagensEmbutidas,
        imagensIgnoradas: imagensIgnoradas
    };
}
async function downloadDocxVisualizacao(this_) {
    var this_ = $(this_);
    if (this_.attr('data-spro-docx-busy') === '1') { return; }
    this_.attr('data-spro-docx-busy', '1');
    var data = this_.data();
    var ifrVisualizacao = $($ifrVisualizacao).contents();
    var ifrArvore = $('#ifrArvore').contents();
    var ifrArvoreHtml = ifrVisualizacao.find($ifrArvoreHtml).contents();
    var origDoc = ifrArvoreHtml[0];
    if (!origDoc || !origDoc.documentElement) {
        var visAlt = typeof getContentsVisualizacaoPro === 'function' ? getContentsVisualizacaoPro() : null;
        origDoc = visAlt && visAlt[0] ? visAlt[0] : null;
    }

    var doc = ifrArvore.find('#anchor' + data.id_protocolo);
    var nameDoc = doc.text().trim();
    var nr_sei = getNrSei(nameDoc);
    var citacaoDoc = getCitacaoDoc();
    var documento = getNomeSei(nameDoc);
    var nameFile = sanitizarNomeArquivoDocxMunicipal(documento + (nr_sei ? ' (' + citacaoDoc + nr_sei + ')' : ''));

    var icon = this_.find('i');
    var finalizarErro = function(err) {
        if (err) { console.error('SEI Pro: erro ao gerar DOCX', err); }
        icon.attr('class', 'fas fa-file-word');
        this_.removeAttr('data-spro-docx-busy');
    };
    if (!origDoc || !origDoc.documentElement) {
        finalizarErro(new Error('Documento HTML nao encontrado no visualizador.'));
        return;
    }
    icon.attr('class', 'fas fa-spinner fa-spin');

    var preparado;
    try {
        preparado = await prepararHtmlDocxMunicipal(origDoc, { titulo: nameFile });
    } catch (err) {
        finalizarErro(err);
        return;
    }

    var build = function() {
        Promise.resolve(HTMLToDOCX(preparado.html, null, preparado.opcoes))
            .then(function(blob) {
                if (!(blob instanceof Blob)) {
                    blob = new Blob([blob], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
                }
                var downloadLink = document.createElement('a');
                var url = URL.createObjectURL(blob);
                downloadLink.href = url;
                downloadLink.download = nameFile + '.docx';
                document.body.appendChild(downloadLink);
                downloadLink.click();
                document.body.removeChild(downloadLink);
                setTimeout(function() { URL.revokeObjectURL(url); }, 1000);
                icon.attr('class', 'fas fa-thumbs-up');
                this_.removeAttr('data-spro-docx-busy');
                setTimeout(function() { icon.attr('class', 'fas fa-file-word'); }, 1000);
            })
            .catch(finalizarErro);
    };

    // O bundle browser do @turbodocx/html-to-docx referencia o global Buffer (Node)
    // no caminho de imagens; carrega o polyfill antes para evitar "Buffer is not defined".
    var libs = [];
    if (typeof Buffer === 'undefined') { libs.push('js/lib/buffer.min.js'); }
    if (typeof HTMLToDOCX === 'undefined') { libs.push('js/lib/html-to-docx.browser.js'); }
    (function loadNext() {
        if (!libs.length) { build(); return; }
        $.getScript(URL_SPRO + libs.shift())
            .done(loadNext)
            .fail(function(_jq, _st, err) { finalizarErro(err || new Error('Falha ao carregar biblioteca DOCX.')); });
    })();
}
'''


def aplicar_exportacao_docx_fiel(out: Path, patch) -> None:
    arquivo = 'js/sei-functions-pro.js'
    conteudo = (out / arquivo).read_text(encoding='utf-8')
    ini = conteudo.find(INICIO_DOCX_LEGADO)
    fim = conteudo.find(FIM_DOCX_LEGADO, ini if ini >= 0 else 0)
    if ini < 0 or fim <= ini:
        raise ValueError(f'Bloco legado de exportação DOCX não localizado em {arquivo}')
    if conteudo.count(INICIO_DOCX_LEGADO) != 1 or conteudo.count(FIM_DOCX_LEGADO) != 1:
        raise ValueError(f'Âncoras de exportação DOCX ambíguas em {arquivo}')
    antigo = conteudo[ini:fim]
    if 'async function downloadDocxVisualizacao(this_)' not in antigo:
        raise ValueError(f'downloadDocxVisualizacao ausente no bloco esperado em {arquivo}')
    patch(out, arquivo, antigo, DOCX_MUNICIPAL_JS)
