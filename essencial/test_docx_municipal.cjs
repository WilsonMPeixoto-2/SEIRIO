/* Exercita a exportação DOCX local e fiel do pacote municipal sem consultar o SEI. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const codigo = fs.readFileSync(path.join(process.argv[2], 'js/sei-functions-pro.js'), 'utf8');
const ini = codigo.indexOf('function sanitizarNomeArquivoDocxMunicipal(');
const fim = codigo.indexOf('function setHtmlProtocoloAlterar()', ini);
assert.ok(ini >= 0 && fim > ini, 'o bloco municipal de exportação DOCX não foi instalado em js/sei-functions-pro.js');

// Preserva a exportação HTML original e a barra de ações.
assert.ok(codigo.includes('function downloadDocumentVisualizacao(this_)'), 'downloadDocumentVisualizacao (HTML) deve ser preservado');
assert.ok(codigo.includes('data-spro-click="parent.downloadDocxVisualizacao"'), 'botão DOCX da barra deve ser preservado');
assert.ok(!/docs\.google\.com|googleapis\.com\/upload/i.test(codigo.slice(ini, fim)), 'nenhuma transferência para Google Docs');

const ctx = vm.createContext({
  URL,
  window: { location: { origin: 'https://prefeitura.sei.rio', href: 'https://prefeitura.sei.rio/sei/controlador.php' } },
  console,
  setTimeout,
});
vm.runInContext(codigo.slice(ini, fim), ctx);

// 1. Sanitização de nome de arquivo preservando acentos e removendo caracteres inválidos.
assert.equal(ctx.sanitizarNomeArquivoDocxMunicipal('Despacho nº 10/2026: "Aprovação"*? (SEI 0200015)'), 'Despacho nº 10-2026- -Aprovação--- (SEI 0200015)');
assert.equal(ctx.sanitizarNomeArquivoDocxMunicipal('   ...   '), 'Documento_SEI');
assert.ok(ctx.sanitizarNomeArquivoDocxMunicipal('A'.repeat(220)).length === 160);

// 2. Normalização de cores CSS (incluindo descarte de transparentes).
assert.equal(ctx.corCssParaHexDocxMunicipal('rgb(217, 225, 242)'), '#d9e1f2');
assert.equal(ctx.corCssParaHexDocxMunicipal('rgba(0, 0, 0, 0)'), '');
assert.equal(ctx.corCssParaHexDocxMunicipal('transparent'), '');
assert.equal(ctx.corCssParaHexDocxMunicipal('#369'), '#336699');
assert.equal(ctx.corCssParaHexDocxMunicipal('rgba(255, 0, 16, 0.5)'), '#ff0010');

// 3. Conversão px -> pt.
assert.equal(ctx.pxParaPtDocxMunicipal('16px'), 12);
assert.equal(ctx.pxParaPtDocxMunicipal('0px'), 0);
assert.equal(ctx.pxParaPtDocxMunicipal('auto'), null);

// 4. Formatação de contadores CSS (numeração jurídica/administrativa).
assert.equal(ctx.formatarContadorDocxMunicipal(3, 'decimal'), '3');
assert.equal(ctx.formatarContadorDocxMunicipal(3, 'decimal-leading-zero'), '03');
assert.equal(ctx.formatarContadorDocxMunicipal(1, 'lower-alpha'), 'a');
assert.equal(ctx.formatarContadorDocxMunicipal(27, 'lower-alpha'), 'aa');
assert.equal(ctx.formatarContadorDocxMunicipal(4, 'upper-alpha'), 'D');
assert.equal(ctx.formatarContadorDocxMunicipal(14, 'upper-roman'), 'XIV');
assert.equal(ctx.formatarContadorDocxMunicipal(9, 'lower-roman'), 'ix');
assert.equal(ctx.formatarContadorDocxMunicipal(2026, 'upper-roman'), 'MMXXVI');
assert.equal(ctx.formatarContadorDocxMunicipal(5, 'none'), '');

// 5. Avaliação de ::before content com counter() e counters().
const pilhas = {
  nivel1: [{ valor: 2 }],
  nivel2: [{ valor: 3 }],
  sec: [{ valor: 1 }, { valor: 4 }],
};
const clonar = (v) => JSON.parse(JSON.stringify(v));
const rN2 = ctx.avaliarContentBeforeDocxMunicipal('counter(nivel1) "." counter(nivel2) ". "', pilhas);
assert.deepEqual(clonar(rN2), { texto: '2.3. ', temContador: true, usaListItem: false });
const rRom = ctx.avaliarContentBeforeDocxMunicipal('counter(nivel1, upper-roman) " - "', pilhas);
assert.deepEqual(clonar(rRom), { texto: 'II - ', temContador: true, usaListItem: false });
const rMulti = ctx.avaliarContentBeforeDocxMunicipal('counters(sec, ".") ") "', pilhas);
assert.deepEqual(clonar(rMulti), { texto: '1.4) ', temContador: true, usaListItem: false });
assert.equal(ctx.avaliarContentBeforeDocxMunicipal('none', pilhas), null);
assert.equal(ctx.avaliarContentBeforeDocxMunicipal('"\uF00C"', pilhas), null);

// 6. Trava de mesma origem para imagens embutidas (nunca envia cookies para terceiros).
const base = 'https://prefeitura.sei.rio/sei/controlador.php?acao=documento_visualizar';
const origem = 'https://prefeitura.sei.rio';
assert.equal(
  ctx.urlImagemPermitidaDocxMunicipal('imagens/brasao.png', base, origem),
  'https://prefeitura.sei.rio/sei/imagens/brasao.png',
);
assert.equal(ctx.urlImagemPermitidaDocxMunicipal('data:image/png;base64,AAA=', base, origem), null);
assert.equal(ctx.urlImagemPermitidaDocxMunicipal('https://externo.invalid/pixel.png', base, origem), null);
assert.equal(ctx.urlImagemPermitidaDocxMunicipal('javascript:alert(1)', base, origem), null);
assert.equal(ctx.urlImagemPermitidaDocxMunicipal('https://user:pass@prefeitura.sei.rio/a.png', base, origem), null);

// 7. Transformação de caixa com acentuação Unicode (pt-BR).
const nodoTxt = { nodeType: 3, nodeValue: 'prestação de contas — órgão público (ação)', nextSibling: null };
const fakeEl = { firstChild: nodoTxt };
ctx.transformDirectTextNodes(fakeEl, 'capitalize');
assert.equal(nodoTxt.nodeValue, 'Prestação De Contas — Órgão Público (Ação)');
ctx.transformDirectTextNodes(fakeEl, 'uppercase');
assert.equal(nodoTxt.nodeValue, 'PRESTAÇÃO DE CONTAS — ÓRGÃO PÚBLICO (AÇÃO)');

// 8. Opções A4 / pt-BR / browserLayout / cantSplit.
const op = ctx.opcoesDocxMunicipal(null, 'Ofício 12/2026');
assert.equal(op.lang, 'pt-BR');
assert.equal(op.browserLayout, true);
assert.deepEqual(clonar(op.pageSize), { width: 11906, height: 16838 });
assert.equal(op.table.row.cantSplit, true);
assert.equal(op.title, 'Ofício 12-2026');

console.log('Exportação DOCX municipal: contratos puros, contadores CSS, mesma origem e A4/pt-BR validados.');
