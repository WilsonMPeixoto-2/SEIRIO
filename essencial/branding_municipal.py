"""Identidade de apresentação municipal, aplicada somente à montagem atual do Plus.

Os PNGs vêm do SVG do portal em 28/12/2026 (Cairo/librsvg, sobremostragem
640x640 e Lanczos). O conteúdo base64 versionado e os SHA-256 tornam a
montagem independente dessas ferramentas. Nenhuma dependência de runtime.
Os nomes dos arquivos antigos são contratos do manifesto e notificações.
"""
from pathlib import Path
import base64
import hashlib
import struct

BRAND_DIR = Path(__file__).with_name("brand")
BRAND_PNG_SHA = {
    16: "4a2ffbeaeaf1ea00b2b6d8b758b6dd6b04899eaf694d2e7c1c8838e4a4d9921d",
    32: "3abe27c6511be4ea6e107793bc0fa3f72fd06d20a990488bf601db3904a45662",
    48: "a8bcabf7ff7cdab2f4e77c3016170818321800f8007f7828468f5c1ec0063118",
    128: "1f24de3ca2341e4cef9ba0155e69e64f568c6264b33d5ea2246c489b69cd7973",
    256: "e63b071fc6daedad7c114373cf47d6b16cc6667d79e36fa688fd8b9c0aad5024",
}

# Apenas texto visível no legado que não é saída recompilada.
LEGACY_TITLES = {
    "html/options.html": ("Configurações", "Configurações | SEIRIO Plus"),
    "html/ferramentas-pdf.html": ("Ferramentas de PDF | SEI Pro", "Ferramentas de PDF | SEIRIO Plus"),
    "html/escolher-arquivo.html": ("Escolher arquivo - SEI Pro", "Escolher arquivo - SEIRIO Plus"),
}

def aplicar_identidade_municipal(out, patch):
    out = Path(out)
    for tamanho, esperado in BRAND_PNG_SHA.items():
        origem = BRAND_DIR / f"icon-{tamanho}.png.b64"
        png = base64.b64decode(b"".join(origem.read_bytes().split()), validate=True)
        if (hashlib.sha256(png).hexdigest() != esperado
                or png[:8] != b"\x89PNG\r\n\x1a\n"
                or png[12:16] != b"IHDR"
                or struct.unpack(">II", png[16:24]) != (tamanho, tamanho)):
            raise ValueError(f"Marca municipal PNG inválida: {origem.name}")
        # Não mudar endereços referenciados pelo NAMESPACE/manifesto.
        caminhos = [out / "icons" / "lab" / f"icon-{tamanho}.png",
                    out / "icons" / f"icon-{tamanho}.png"]
        for destino in caminhos:
            if destino.is_file():
                destino.write_bytes(png)
    # Opções, PDF e seletor são arquivos herdados da base verificada.
    for caminho, (antigo, novo) in LEGACY_TITLES.items():
        patch(out, caminho, f"<title>{antigo}</title>", f"<title>{novo}</title>")
    for caminho in ("html/options.html", "html/ferramentas-pdf.html"):
        patch(out, caminho, "</head>", '    <link rel="stylesheet" href="../css/seirio-brand.css">\n</head>')

    # A mensagem não identifica erroneamente todas as variantes instaladas
    # como o produto original. Os identificadores IDS_LOJA_SEIPRO ficam intactos.
    patch(out, "js/sei-functions-pro.js",
          r"c\u00F3pias do SEI Pro ativas neste navegador",
          r"extens\u00F5es incompat\u00EDveis ativas neste navegador")
    patch(out, "js/sei-functions-pro.js",
          '"label": "SEI Pro Lab"', '"label": "SEIRIO Plus"')
    # Rótulos do CKEditor/visualização comprovados no ZIP efetivo.
    # Identificadores, seletores, funções e rotuloMenu continuam iguais.
    patch(out, "js/modules/editor/image-background.js",
          r"r\u00F3tulo recuperado pelo SEI Pro)",
          r"r\u00F3tulo recuperado pelo SEIRIO Plus)")
    patch(out, "js/modules/editor/image-editor.js",
          "label: 'Formatar imagem (SEI Pro)'", "label: 'Formatar imagem (SEIRIO Plus)'")
    patch(out, "js/modules/editor/image-editor.js",
          "label: 'Editar imagem (SEI Pro)'", "label: 'Editar imagem (SEIRIO Plus)'")
    patch(out, "js/sei-pro-editor.js",
          "grupo.setAttribute('aria-label', 'Tabela (SEI Pro)');",
          "grupo.setAttribute('aria-label', 'Tabela (SEIRIO Plus)');")
    # CSS próprio sem escopo institucional; os HTML compilados já o referenciam.
    (out / "css" / "seirio-brand.css").write_bytes((BRAND_DIR / "seirio-brand.css").read_bytes())
