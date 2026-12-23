"""Mantém a barra municipal e abre a visualização real pela ação explícita."""
from pathlib import Path


def aplicar_nova_aba_documento(out: Path, patch) -> None:
    arquivo = 'js/sei-functions-pro.js'
    patch(out, arquivo, 'function insertIconNewTab() {', r'''function localizarDocumentoParaNovaAbaMunicipal(links, id, base) {
    if (!Array.isArray(links) || !/^\d+$/.test(String(id))) return null;
    for (var i = 0; i < links.length; i++) {
        if (typeof links[i] !== 'string' || !links[i].trim()) continue;
        try {
            var u = new URL(links[i], base);
            if (u.origin !== window.location.origin || u.pathname !== '/sei/controlador.php' || u.username || u.password) continue;
            var acoes = u.searchParams.getAll('acao');
            var ids = u.searchParams.getAll('id_documento');
            if (acoes.length === 1 && acoes[0] === 'documento_visualizar' && ids.length === 1 && ids[0] === String(id)) return u.href;
        } catch (_) { /* Link indisponível: não tentar adivinhar o endereço. */ }
    }
    return null;
}
function vincularNovaAbaDocumentoMunicipal(a, destino) {
    a.addEventListener('click', function (evento) {
        // O SEI 5 pode trocar o target depois de montarmos o botão.
        evento.preventDefault();
        evento.stopPropagation();
        if (evento.isTrusted) window.open(destino, '_blank', 'noopener');
    });
}
function insertIconNewTab() {''')
    patch(out, arquivo,
          """        var listLinks = arrayLinksArvoreAll.filter(function(v){ return (v.indexOf('id_documento='+id_documento) !== -1 && v.indexOf('documento_visualizar') !== -1) });
        if (listLinks.length > 0 && listLinks[0] != '') {""",
          """        var destino = localizarDocumentoParaNovaAbaMunicipal(arrayLinksArvoreAll, id_documento, url_host);
        if (destino) {""")
    patch(out, arquivo,
          """user-select: none;" href="'+url_host.replace('controlador.php','')+listLinks[0]+'" target="_blank">'+""",
          """user-select: none;" data-spro-aba-documento="1" target="_blank" rel="noopener">'+""")
    patch(out, arquivo,
          """                htmlPro(ifrVisualizacao.find('#divArvoreAcoes'), html, 'after');""",
          """                htmlPro(ifrVisualizacao.find('#divArvoreAcoes'), html, 'after');
                var abaDocumento = ifrVisualizacao.find('a[data-spro-aba-documento]')[0];
                if (abaDocumento) {
                    abaDocumento.href = destino;
                    vincularNovaAbaDocumentoMunicipal(abaDocumento, destino);
                }""")
