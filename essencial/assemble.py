#!/usr/bin/env python3
"""Montagem reproduzível do SEI.RIO Essencial sobre a base municipal verificada.
No network, no credentials, no compilation or execution of downloaded JS.
"""
from pathlib import Path
import argparse, hashlib, json, re, shutil, stat, zipfile
from urllib.parse import quote

if __package__:
    from .branding_municipal import aplicar_identidade_municipal
    from .barra_documento_municipal import aplicar_nova_aba_documento
    from .docx_municipal import aplicar_exportacao_docx_fiel
    from .personalizados_municipais import aplicar_personalizados
else:
    from branding_municipal import aplicar_identidade_municipal
    from barra_documento_municipal import aplicar_nova_aba_documento
    from docx_municipal import aplicar_exportacao_docx_fiel
    from personalizados_municipais import aplicar_personalizados

BASE_SHA='e68d0a72c7753cffdbd446cbcce834383e97bb50fae13807be6f2507708db358'
LEGACY_SHA='402072928b11c6840815286aecec5bf40c0f3eb790ec24ba6aa227870fd12e25'
HOST='https://prefeitura.sei.rio'
STAR='M12 2.5 14.6 9.4 21.5 12 14.6 14.6 12 21.5 9.4 14.6 2.5 12 9.4 9.4Z'
SVG=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#7a8ba0"><path d="{STAR}"/></svg>\n'


VENDOR_DIR = Path(__file__).resolve().parent / 'vendor'
OVERLAY_FILES = ('login.js', 'login.css', 'editor.js', 'editor.css', 'tree.js', 'tree.css', 'ai.css')
UPDATED_LIBRARIES = {
    'purify.min.js': (
        'js/lib/purify.min.js',
        '4393b00a2550753ce7ea2b54034f88d9a0759242af9d28c4315823ee52aaf4f9',
    ),
    'jquery.min.js': (
        'js/lib/jquery-3.4.1.min.js',
        '42c9beb67d11f78edb63796d0d9bfb074d0fc1a20b47ad72fcb7fb0f3dc6a6fe',
    ),
    'jszip.min.js': (
        'js/lib/jszip.min.js',
        '7f839b2d4688b845c105ebf5d2f9803075f91ea0fe72bdaac176c3a04dd3d2c1',
    ),
}
JQUERY_UI_FILES = {
    'jquery-ui.min.js': ('js/lib/jquery-ui.min.js', '99b95259f6d8cdaabf7fee1a93232113a5c42c2a2ee236e480fbfe2503c44763'),
    'jquery-ui.css': ('css/jquery-ui.css', 'f08d29ae5d045deee58feeaf95ca979f898cbd97626e28cb438862fbb9efb722'),
}
JQUERY_UI_ICONS = {
    '444444': '6cc3b993997771d68d08b0daaf7713101afe80c613b903d92df5c7ab56f75412',
    '555555': '1236707e2452dae4dfc909e62c30f719348d863734594441787b4b25bda8e71f',
    '777620': '4c9505f919ef8025219ea75b7c610a859c0cd470a879033d256eb24274c162f3',
    '777777': '26410c2b41a85e74cb6383558ccc823080dcf3eff73cb8582ac35eeab97f3133',
    'cc0000': '849ecb82887c11e620354e80b55fdaa32984b40f8e266061daa8ce8c0412fc42',
    'ffffff': 'd95f988ed1c82b625ba6154e0097326a22c0d3eca95c2c57266159bdfdf268c5',
}
PDF_BUILD_DIRS = ('js/ferramentas-pdf', 'vendor/ferramentas-pdf', 'js/agente', 'js/estudio')
PDF_BUILD_PATHS = PDF_BUILD_DIRS + (
    'js/sei-pro-ferramentaspdf.js', 'js/init_ferramentaspdf.js', 'js/init_agente.js',
    'js/sei-pro-agente-editor.js', 'html/agente.html', 'html/fluxos.html', 'css/agente.css',
)
BUILD_INVENTORY = 'inventario-build.json'
JQUERY_ANTIGO = 'js/lib/jquery-3.4.1.min.js'
JQUERY_NOVO = 'js/lib/jquery-4.1.0.min.js'
JQUERY_MIGRATE = 'js/lib/jquery-migrate-4.0.2.min.js'
NOVAS_BIBLIOTECAS = {
    'jquery-4.1.0.min.js': (
        JQUERY_NOVO, '86346f3e414b3b52466453171abcdda46e9396c1c3ca3a783d07aa2d645c3339',
    ),
    'jquery-migrate-4.0.2.min.js': (
        JQUERY_MIGRATE, '3bf3d2b2fd7dd169fe1897f0e5eb18aff602e6d75b0318ad6dc598d98c07c7b8',
    ),
    'jquery.tablesorter-2.32.0.min.js': (
        'js/lib/jquery.tablesorter.combined.min.js',
        '370c8144fb90f0399c8ddc8c3e023d85b23e3c7b61c25f5fd86278e5b2551f1e',
    ),
    'protecao-sessao.js': (
        'js/protecao-sessao.js', '77f73e204cb34b908684819565894ba6ee47267535f313f3a0f845f5d08ff5d8',
    ),
}
UPSTREAM_3_9_7_LIBS = {
    'upstream-3-9-7/jszip-utils.min.js': (
        'js/lib/jszip-utils.min.js',
        'e4686a0e93c1d5ba5196e0748664bb10990c1fe115caa50fd340af14492c4d5c',
    ),
    'upstream-3-9-7/moment-duration-format.min.js': (
        'js/lib/moment-duration-format.min.js',
        '4a33c3b963d12f150da93c2188071335c23040b6dfe6486ab89b33e5f7a4626b',
    ),
    'upstream-3-9-7/leaflet-geocoder.js': (
        'js/lib/leaflet-geocoder.js',
        'dfd7e8e6d4285a3afab258e0f4b2cad6941b7a9237589929f9c7c5af47f25bca',
    ),
    'upstream-3-9-7/jkanban.min.js': (
        'js/lib/jkanban.min.js',
        '23478c96f6e4f874cb34a36ece39b1b78159ffbee6c7ed581e335b6a67ee30ce',
    ),
    'upstream-3-9-7/crypto-js.min.js': (
        'js/lib/crypto-js.min.js',
        'eab5d90a71736f267af39fdf32caa8c71673fd06703279b01e0f92b0d7be0bfc',
    ),
    'upstream-3-9-7/dropzone.min.js': (
        'js/lib/dropzone.min.js',
        'fc4734a05c8fef24aff435e66dd05ac37e6a6ce3659862c9b8043fa3ebd7d457',
    ),
    'upstream-3-9-7/jmespath.min.js': (
        'js/lib/jmespath.min.js',
        '6be8c5840031c00e36441e4c36c76592f38fa26eefd49ca4a127d8cab611c9e2',
    ),
    'upstream-3-9-7/jquery-visible.min.js': (
        'js/lib/jquery-visible.min.js',
        '5735dc0f41e6575b3c446749ff221fed891988e66b7313e985a0e9c0cfbea52b',
    ),
    'upstream-3-9-7/jquery.maskedinput.min.js': (
        'js/lib/jquery.maskedinput.min.js',
        'fb82877818fa23c8c028053cc5744c5d7947faca82bd50a82b918016499bfb62',
    ),
    'upstream-3-9-7/jquery.toolbar.min.js': (
        'js/lib/jquery.toolbar.min.js',
        'fe36ef8d4bb4cfb52f3038af149b4a16b2276c4158ea6c8da1f9f7857078e8a9',
    ),
    'upstream-3-9-7/filerobot-image-editor.min.js': (
        'js/lib/filerobot-image-editor.min.js',
        'e0159d39a5f1a70cb413a23dffc26aac1b244eb65f7c506b4b21156f82035b1c',
    ),
    'upstream-3-9-7/chosen.jquery.min.js': (
        'js/lib/chosen.jquery.min.js',
        'ab8ece2706fe65f275eba5d363da61495f0701081099f4f9dcd09dbd66502907',
    ),
    'upstream-3-9-7/chosenImage.jquery.js': (
        'js/lib/chosenImage.jquery.js',
        '2728c0d9699470a18716a5751ecf8e1518dd16da27fd0a43ff7697f38ca4b504',
    ),
    'upstream-3-9-7/jquery-preservar-plugins-pro.js': (
        'js/lib/jquery-preservar-plugins-pro.js',
        'f96c99024c4c8a43c5ff4fcd840c3a2d84fdefba5b1f6f1454caf72ef5e2a9ba',
    ),
}
ATUALIZADAS_1_5_12 = {
    'chart-4.6.4.umd.min.js': ('js/lib/chart.min.js', '372b48e7d4d88925b6209150e6089664f6fa8665bddf265d9996498c4d9f1f2f'),
    'dropzone-6.3.5.min.js': ('js/lib/dropzone.min.js', 'dfeb042263220907e9106f00fcc19629246d0d00ac32a4edd3f9c47156df43d8'),
    'dropzone-6.3.5.css': ('css/dropzone.min.css', '641de3e703311234facbaa80f55e008d10bd1d934d263efbcba77cbafa319130'),
}
ATUALIZADAS_1_5_1 = {
    'moment-2.31.0.min.js': (
        'js/lib/moment.min.js',
        'c111ad2e4447c253765e679bb4a40ba91a3e23d80b4b69d603a0fd25164cb9de',
    ),
    'papaparse-5.7.2.min.js': (
        'js/lib/papaparse.js',
        'd2009fd09efaec312e3174c4b6c91ea9b6bf7896cab171de79794d535cb1910a',
    ),
    'leaflet-1.9.4.js': (
        'js/lib/leaflet.js',
        'db49d009c841f5ca34a888c96511ae936fd9f5533e90d8b2c4d57596f4e5641a',
    ),
    'mammoth-1.13.1.browser.min.js': (
        'js/lib/mammoth.browser.min.js',
        '766d130ab1feed41391ca340ac880f04452688d435d696859b9e2f5c8bbbc10e',
    ),
    'html-to-docx-1.25.0.browser.js': (
        'js/lib/html-to-docx.browser.js',
        'd8099557dee306777a170666bf4b208e729f6af8649aea45de695ceebe05c8d9',
    ),
}
LEAFLET_1_9_4_CSS = (
    'leaflet-1.9.4.css',
    '337bfca5cabd03b39815b2700febe2b3b7edf55921c59cd49f88ecb328212303',
)
FA_5_15_4_CSS = (
    'fontawesome-free-5.15.4/fontawesome-5.15.4.min.css',
    '07ab8b67f86a4aa9eac63fc3ddce67dbc2500705b5091410d186c9f1a301ccc6',
)
FA_5_15_4_WEBFONTS = {
    'fontawesome-free-5.15.4/fa-brands-400.woff2': (
        'webfonts/fa-brands-400.woff2',
        '8ea8791754915a898a3100e63e32978a6d1763be6df8e73a39d3a90d691cdeef',
    ),
    'fontawesome-free-5.15.4/fa-regular-400.woff2': (
        'webfonts/fa-regular-400.woff2',
        'e42a88444448ac3d60549cc7c1ff2c8a9cac721034c073d80a14a44e79730cca',
    ),
    'fontawesome-free-5.15.4/fa-solid-900.woff2': (
        'webfonts/fa-solid-900.woff2',
        '9834b82ad26e2a37583d22676a12dd2eb0fe7c80356a2114d0db1aa8b3899537',
    ),
}
DEAD_FILES_1_4_9 = (
    'js/lib/_chosen.jquery.min.js',
    'js/lib/modalLink.js',
    'js/sei-nucleo.js',
    'js/ponte-firefox.js',
    'js/lib/ckeditor/tableselection.js',
    'js/lib/ckeditor/tableselection.css',
    'css/tableselection.css',
    'jsconfig.json',
    'js/modules/editor/README.md',
    'css/_jkanban.min.css',
    'js/sei-pro-db-transition.js',
    'icons/menu/botpro.webm',
    'icons/menu/botpro_idea.webm',
    'icons/icon-256.png',
    'icons/sei_pro.png',
)
DEAD_DIRS_1_4_9 = ('icons/antaq', 'icons/antt', 'icons/cfq', 'icons/conab')
FA_FREE_WOFF2_CSS = '''
.fad {
    font-family: "Font Awesome 5 Free";
    font-weight: 900;
}
/* Aliases de compatibilidade para 15 nomes de glifos do FA 5 Pro mapeados ao FA 5 Free. */
.fa-book-spells:before { content: "\\f02d"; }
.fa-comment-alt-dots:before { content: "\\f4ad"; }
.fa-file-spreadsheet:before { content: "\\f1c3"; }
.fa-folder-download:before { content: "\\f56d"; }
.fa-folder-tree:before { content: "\\f0e8"; }
.fa-font-case:before { content: "\\f031"; }
.fa-house-day:before { content: "\\f185"; }
.fa-house-night:before { content: "\\f186"; }
.fa-layer-plus:before { content: "\\f5fd"; }
.fa-lock-open-alt:before { content: "\\f3c1"; }
.fa-page-break:before { content: "\\f0c4"; }
.fa-pencil:before { content: "\\f303"; }
.fa-pi:before { content: "\\f1ec"; }
.fa-sigma:before { content: "\\f1ec"; }
.fa-user-unlock:before { content: "\\f4fc"; }
@supports (-webkit-appearance:none) {
    @font-face {
        font-family: "Font Awesome 5 Brands";
        font-style: normal;
        font-weight: 400;
        font-display: block;
        src: url("chrome-extension://__MSG_@@extension_id__/webfonts/fa-brands-400.woff2") format("woff2");
    }
    @font-face {
        font-family: "Font Awesome 5 Free";
        font-style: normal;
        font-weight: 400;
        font-display: block;
        src: url("chrome-extension://__MSG_@@extension_id__/webfonts/fa-regular-400.woff2") format("woff2");
    }
    @font-face {
        font-family: "Font Awesome 5 Free";
        font-style: normal;
        font-weight: 900;
        font-display: block;
        src: url("chrome-extension://__MSG_@@extension_id__/webfonts/fa-solid-900.woff2") format("woff2");
    }
    @font-face {
        font-family: "Font Awesome 5 Pro";
        font-style: normal;
        font-weight: 900;
        font-display: block;
        src: url("chrome-extension://__MSG_@@extension_id__/webfonts/fa-solid-900.woff2") format("woff2");
    }
    @font-face {
        font-family: "Font Awesome 5 Pro";
        font-style: normal;
        font-weight: 400;
        font-display: block;
        src: url("chrome-extension://__MSG_@@extension_id__/webfonts/fa-regular-400.woff2") format("woff2");
    }
    @font-face {
        font-family: "Font Awesome 5 Pro";
        font-style: normal;
        font-weight: 300;
        font-display: block;
        src: url("chrome-extension://__MSG_@@extension_id__/webfonts/fa-regular-400.woff2") format("woff2");
    }
    @font-face {
        font-family: "Font Awesome 5 Duotone";
        font-style: normal;
        font-weight: 900;
        font-display: block;
        src: url("chrome-extension://__MSG_@@extension_id__/webfonts/fa-solid-900.woff2") format("woff2");
    }
}
@supports (-moz-appearance:none) {
    @font-face {
        font-family: "Font Awesome 5 Brands";
        font-style: normal;
        font-weight: 400;
        font-display: block;
        src: url("moz-extension://__MSG_@@extension_id__/webfonts/fa-brands-400.woff2") format("woff2");
    }
    @font-face {
        font-family: "Font Awesome 5 Free";
        font-style: normal;
        font-weight: 400;
        font-display: block;
        src: url("moz-extension://__MSG_@@extension_id__/webfonts/fa-regular-400.woff2") format("woff2");
    }
    @font-face {
        font-family: "Font Awesome 5 Free";
        font-style: normal;
        font-weight: 900;
        font-display: block;
        src: url("moz-extension://__MSG_@@extension_id__/webfonts/fa-solid-900.woff2") format("woff2");
    }
    @font-face {
        font-family: "Font Awesome 5 Pro";
        font-style: normal;
        font-weight: 900;
        font-display: block;
        src: url("moz-extension://__MSG_@@extension_id__/webfonts/fa-solid-900.woff2") format("woff2");
    }
    @font-face {
        font-family: "Font Awesome 5 Pro";
        font-style: normal;
        font-weight: 400;
        font-display: block;
        src: url("moz-extension://__MSG_@@extension_id__/webfonts/fa-regular-400.woff2") format("woff2");
    }
    @font-face {
        font-family: "Font Awesome 5 Duotone";
        font-style: normal;
        font-weight: 900;
        font-display: block;
        src: url("moz-extension://__MSG_@@extension_id__/webfonts/fa-solid-900.woff2") format("woff2");
    }
}
'''
LEGACY_PDF = {'js/lib/pdfjs.js', 'js/lib/pdf.worker.min.js'}


def extract_checked(archive, destination, expected):
    data=Path(archive).read_bytes()
    actual=hashlib.sha256(data).hexdigest()
    if actual!=expected: raise ValueError(f'Hash divergente: {archive}: {actual}')
    with zipfile.ZipFile(archive) as z:
        bad=z.testzip()
        if bad: raise ValueError(f'CRC inválido: {bad}')
        for item in z.infolist():
            target=(destination/item.filename).resolve()
            if not target.is_relative_to(destination.resolve()) or stat.S_ISLNK(item.external_attr>>16):
                raise ValueError(f'Entrada insegura no ZIP: {item.filename}')
        z.extractall(destination)


def unique(text, old, new):
    if text.count(old)!=1: raise ValueError(f'Âncora não exclusiva ({text.count(old)}): {old[:120]}')
    return text.replace(old,new,1)


def write(path, text):
    path.write_text(text,encoding='utf-8',newline='\n')


def patch(root, path, old, new):
    p=root/path;write(p,unique(p.read_text(encoding='utf-8'),old,new))


def validate(root, manifest):
    refs=set(manifest.get('icons',{}).values())
    refs.update([manifest['background']['service_worker'],manifest['side_panel']['default_path']])
    if 'options_page' in manifest: refs.add(manifest['options_page'])
    if 'options_ui' in manifest: refs.add(manifest['options_ui']['page'])
    if 'action' in manifest:
        action=manifest['action']
        if action.get('default_popup'): refs.add(action['default_popup'])
        ico=action.get('default_icon',{})
        refs.update(ico.values() if isinstance(ico,dict) else [ico] if ico else [])
    for c in manifest['content_scripts']: refs.update(c.get('js',[])+c.get('css',[]))
    for entry in manifest.get('web_accessible_resources',[]):
        for glob in entry['resources']:
            if '*' in glob:
                if not list(root.glob(glob)): raise ValueError(f'Recurso vazio: {glob}')
            else: refs.add(glob)
    missing=sorted(x for x in refs if not (root/x).is_file())
    if missing: raise ValueError(f'Recursos ausentes: {missing}')
    return len(refs)


def copy_checked_vendor(out, files):
    for name, (destination, expected_sha) in files.items():
        content = (VENDOR_DIR / name).read_bytes()
        if hashlib.sha256(content).hexdigest() != expected_sha:
            raise ValueError(f'Hash divergente na biblioteca {name}')
        (out / destination).write_bytes(content)


def update_libraries(out, final, atualizado=False):
    libs = {k: v for k, v in UPDATED_LIBRARIES.items() if not (atualizado and k == 'jquery.min.js')}
    copy_checked_vendor(out, libs)
    licenses = out / 'licenses' / 'essencial'
    licenses.mkdir(parents=True, exist_ok=True)
    projects = ['dompurify', 'jszip'] if atualizado else ['dompurify', 'jquery', 'jszip']
    if final:
        copy_checked_vendor(out, JQUERY_UI_FILES)
        for color, expected_sha in JQUERY_UI_ICONS.items():
            name = f'ui-icons_{color}_256x240.png'
            copy_checked_vendor(out, {f'jquery-ui-images/{name}': (f'css/images/{name}', expected_sha)})
        projects.append('jquery-ui')
    for project in projects:
        filename = f'{project}-LICENSE.txt'
        shutil.copyfile(VENDOR_DIR / filename, licenses / filename)


def install_pdf_build(out, source):
    source = Path(source)
    for name in PDF_BUILD_PATHS:
        origin = source / name
        destination = out / name
        if origin.is_dir():
            shutil.rmtree(destination)
            shutil.copytree(origin, destination)
        else:
            shutil.copyfile(origin, destination)


def sha256_file(path):
    with Path(path).open('rb') as stream:
        return hashlib.file_digest(stream, 'sha256').hexdigest()


def read_build_inventory(source):
    source = Path(source).resolve()
    inventory = json.loads((source / BUILD_INVENTORY).read_text(encoding='utf-8'))['files']
    paths = {p.relative_to(source).as_posix() for p in source.rglob('*') if p.is_file()}
    paths.remove(BUILD_INVENTORY)
    if not inventory or paths != set(inventory):
        raise ValueError(f'Saídas divergentes do inventário: {sorted(paths ^ set(inventory))}')
    verify_build(source, inventory)
    return inventory


def verify_build(destination, inventory):
    destination = Path(destination).resolve()
    for name, details in inventory.items():
        file = destination / name
        if not file.is_file() or not file.resolve().is_relative_to(destination) or sha256_file(file) != details['sha256']:
            raise ValueError(f'Saída ausente ou diferente da recompilada: {name}')


def install_build(out, source, inventory):
    # Substitui por inteiro as pastas que contêm chunks com nomes dependentes do conteúdo.
    for name in PDF_BUILD_DIRS:
        if not any(path.startswith(f'{name}/') for path in inventory):
            raise ValueError(f'Pasta de compilação ausente: {name}')
        shutil.rmtree(out / name)
    for name in inventory:
        target = out / name
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(Path(source) / name, target)


def remove_legacy_pdf(out, manifest):
    for group in manifest['content_scripts']:
        if 'js' in group:
            group['js'] = [path for path in group['js'] if path not in LEGACY_PDF]
    for group in manifest.get('web_accessible_resources', []):
        group['resources'] = [path for path in group['resources'] if path not in LEGACY_PDF]
    for path in LEGACY_PDF:
        (out / path).unlink()


def add_municipal_features(manifest):
    manifest['optional_permissions'].append('idle')
    manifest['content_scripts'] += [
        {
            'matches': [HOST + '/sei/*controlador.php?acao=procedimento_controlar*'],
            'js': ['js/init_aviso_atribuicao.js'], 'run_at': 'document_idle',
        },
        {
            'matches': [HOST + '/sei/*'], 'js': ['js/init_base_conhecimento.js'],
            'run_at': 'document_start', 'all_frames': True,
        },
        {
            'matches': [HOST + '/sei/*'], 'js': ['js/protecao-sessao.js'],
            'run_at': 'document_start',
        },
    ]
    manifest['web_accessible_resources'].append({
        'matches': [HOST + '/*'], 'resources': ['js/base-conhecimento/pagina.js'],
    })


def _fa_free_inline_css_js(path_expr):
    return (
        f"'@font-face{{font-family:\"Font Awesome 5 Free\";font-style:normal;font-weight:900;font-display:block;src:url('+{path_expr}+'webfonts/fa-solid-900.woff2) format(\"woff2\");}}\\n'+\n"
        f"'@font-face{{font-family:\"Font Awesome 5 Free\";font-style:normal;font-weight:400;font-display:block;src:url('+{path_expr}+'webfonts/fa-regular-400.woff2) format(\"woff2\");}}\\n'+\n"
        f"'@font-face{{font-family:\"Font Awesome 5 Brands\";font-style:normal;font-weight:400;font-display:block;src:url('+{path_expr}+'webfonts/fa-brands-400.woff2) format(\"woff2\");}}\\n'+\n"
        f"'@font-face{{font-family:\"Font Awesome 5 Pro\";font-style:normal;font-weight:900;font-display:block;src:url('+{path_expr}+'webfonts/fa-solid-900.woff2) format(\"woff2\");}}\\n'+\n"
        f"'@font-face{{font-family:\"Font Awesome 5 Pro\";font-style:normal;font-weight:400;font-display:block;src:url('+{path_expr}+'webfonts/fa-regular-400.woff2) format(\"woff2\");}}\\n'+\n"
        f"'@font-face{{font-family:\"Font Awesome 5 Duotone\";font-style:normal;font-weight:900;font-display:block;src:url('+{path_expr}+'webfonts/fa-solid-900.woff2) format(\"woff2\");}}\\n'"
    )


def replace_fontawesome_pro_with_free(out, manifest):
    fa_src_name, fa_src_sha = FA_5_15_4_CSS
    fa_src_bytes = (VENDOR_DIR / fa_src_name).read_bytes()
    if hashlib.sha256(fa_src_bytes).hexdigest() != fa_src_sha:
        raise ValueError(f'Hash divergente na biblioteca {fa_src_name}')
    fa_css = out / 'css/fontawesome.min.css'
    write(fa_css, fa_src_bytes.decode('utf-8').rstrip() + '\n' + FA_FREE_WOFF2_CSS)

    for html_rel in ('html/options.html', 'html/ferramentas-pdf.html'):
        patch(out, html_rel, '../css/fontawesome.pro.min.css', '../css/fontawesome.min.css')

    # Substitui loadFontIcons / insertFontIcon nos 5 scripts legados por FA 5 Free (.woff2).
    patch(
        out, 'js/init.js',
        '    if (target.find(\'link[data-style="seipro-fonticon"]\').length == 0 && target.find(\'style[data-style="seipro-fonticon"]\').length == 0) {\n'
        '        $("<link/>", {\n'
        '            rel: "stylesheet",\n'
        '            type: "text/css",\n'
        '            datastyle: "seipro-fonticon",\n'
        '            href: getUrlExtension("css/fontawesome.pro.min.css") \n'
        '        }).appendTo(target.find(elementTo));\n'
        '        \n'
        '        // O CSS deixa de ser marcacao: vira texto dentro de um <style> construido por DOM\n'
        '        // API. O DOMPurify remove <style> de um fragmento, e afrouxar a config so por causa\n'
        '        // disto enfraqueceria o argumento perante a AMO. De quebra some um defeito antigo --\n'
        '        // faltava um "+" antes do \'</style>\', entao o bloco era injetado SEM tag de\n'
        '        // fechamento e so funcionava porque o parser a fecha sozinha no fim do fragmento.\n'
        '        var cssPro = `\n'
        '    @font-face {\n'
        '       font-family: "Font Awesome 5 Pro";\n'
        '       font-style: normal;\n'
        '       font-weight: 900;\n'
        '       font-display: block;\n'
        '       src: url(${pathExtension}webfonts/pro/fa-solid-900.eot) !important;\n'
        '       src: url(${pathExtension}webfonts/pro/fa-solid-900.eot?#iefix) format("embedded-opentype"),url(${pathExtension}webfonts/pro/fa-solid-900.woff2) format("woff2"),url(${pathExtension}webfonts/pro/fa-solid-900.woff) format("woff"),url(${pathExtension}webfonts/pro/fa-solid-900.ttf) format("truetype"),url(${pathExtension}webfonts/pro/fa-solid-900.svg#fontawesome) format("svg") !important;\n'
        '   }\n'
        '   @font-face {\n'
        '       font-family: "Font Awesome 5 Pro";\n'
        '       font-style: normal;\n'
        '       font-weight: 400;\n'
        '       font-display: block;\n'
        '       src: url(${pathExtension}webfonts/pro/fa-regular-400.eot) !important;\n'
        '       src: url(${pathExtension}webfonts/pro/fa-regular-400.eot?#iefix) format("embedded-opentype"),url(${pathExtension}webfonts/pro/fa-regular-400.woff2) format("woff2"),url(${pathExtension}webfonts/pro/fa-regular-400.woff) format("woff"),url(${pathExtension}webfonts/pro/fa-regular-400.ttf) format("truetype"),url(${pathExtension}webfonts/pro/fa-regular-400.svg#fontawesome) format("svg") !important;\n'
        '   }\n'
        '` + (iconBoxSlim ? `\n'
        '   @font-face {\n'
        '       font-family: "Font Awesome 5 Pro";\n'
        '       font-style: normal;\n'
        '       font-weight: 300;\n'
        '       font-display: block;\n'
        '       src: url(${pathExtension}webfonts/pro/fa-light-300.eot) !important;\n'
        '       src: url(${pathExtension}webfonts/pro/fa-light-300.eot?#iefix) format("embedded-opentype"), url(${pathExtension}webfonts/pro/fa-light-300.woff2) format("woff2"), url(${pathExtension}webfonts/pro/fa-light-300.woff) format("woff"), url(${pathExtension}webfonts/pro/fa-light-300.ttf) format("truetype"), url(${pathExtension}webfonts/pro/fa-light-300.svg#fontawesome) format("svg") !important;\n'
        '   }\n'
        '   @font-face {\n'
        '       font-family: "Font Awesome 5 Duotone";\n'
        '       font-style: normal;\n'
        '       font-weight: 900;\n'
        '       font-display: block;\n'
        '       src: url(${pathExtension}webfonts/pro/fa-duotone-900.eot) !important;\n'
        '       src: url(${pathExtension}webfonts/pro/fa-duotone-900.eot?#iefix) format("embedded-opentype"), url(${pathExtension}webfonts/pro/fa-duotone-900.woff2) format("woff2"), url(${pathExtension}webfonts/pro/fa-duotone-900.woff) format("woff"), url(${pathExtension}webfonts/pro/fa-duotone-900.ttf) format("truetype"), url(${pathExtension}webfonts/pro/fa-duotone-900.svg#fontawesome) format("svg") !important;\n'
        '   }\n'
        '` : \'\');',
        '    if (target.find(\'link[data-style="seipro-fonticon"]\').length == 0 && target.find(\'style[data-style="seipro-fonticon"]\').length == 0) {\n'
        '        $("<link/>", {\n'
        '            rel: "stylesheet",\n'
        '            type: "text/css",\n'
        '            "data-style": "seipro-fonticon",\n'
        '            href: getUrlExtension("css/fontawesome.min.css")\n'
        '        }).appendTo(target.find(elementTo));\n'
        '        var cssPro = ' + _fa_free_inline_css_js('pathExtension') + ';',
    )

    for rel_js, data_idx, append_target in (
        ('js/init_all.js', '1', 'target.find(elementTo)'),
        ('js/init_arvore.js', '2', 'elementTo'),
        ('js/init_visualizacao.js', '3', 'target.find(elementTo)'),
    ):
        p = out / rel_js
        s = p.read_text(encoding='utf-8')
        pat = re.compile(
            r'function loadFontIcons\(elementTo, target = \$\(\'html\'\)\) \{.*?target\.find\(\'head\'\)\.append\(htmlStyleFont\);\s*\}\s*\}',
            re.S,
        )
        if len(pat.findall(s)) != 1:
            raise ValueError(f'Bloco loadFontIcons inesperado em {rel_js}')
        replacement = (
            "function loadFontIcons(elementTo, target = $('html')) {\n"
            "    var pathExtension = pathExtensionSEIPro();\n"
            "    if (target.find('link[data-style=\"seipro-fonticon\"]').length == 0 && target.find('style[data-style=\"seipro-fonticon\"]').length == 0) {\n"
            "        $(\"<link/>\", {\n"
            "            rel: \"stylesheet\",\n"
            "            type: \"text/css\",\n"
            "            \"data-style\": \"seipro-fonticon\",\n"
            "            href: getUrlExtension(\"css/fontawesome.min.css\")\n"
            f"        }}).appendTo({append_target});\n"
            "        var casaEstilo = target.find('head');\n"
            "        if (casaEstilo.length) {\n"
            "            var elEstilo = document.createElement('style');\n"
            "            elEstilo.setAttribute('type', 'text/css');\n"
            "            elEstilo.setAttribute('data-style', 'seipro-fonticon');\n"
            f"            elEstilo.setAttribute('data-index', '{data_idx}');\n"
            "            elEstilo.textContent = " + _fa_free_inline_css_js('pathExtension') + ";\n"
            "            casaEstilo[0].appendChild(elEstilo);\n"
            "        }\n"
            "    }\n"
            "}"
        )
        write(p, pat.sub(lambda _: replacement, s, count=1))

    patch(
        out, 'js/sei-functions-pro.js',
        "        document.querySelectorAll('link[href*=\"fontawesome.pro.min.css\"]').forEach(function (l) { rastros.push(l.getAttribute('href')); });\n"
        "        document.querySelectorAll('style').forEach(function (s) { if (s.textContent.indexOf('/webfonts/') !== -1) rastros.push(s.textContent); });\n"
        "        var reFontes = /(?:chrome|moz)-extension:\\/\\/[^\\/\"'\\s)]+\\/(?=webfonts\\/|css\\/fontawesome\\.pro\\.min\\.css)/g, fonte;",
        "        document.querySelectorAll('link[href*=\"fontawesome.pro.min.css\"],link[href*=\"fontawesome.min.css\"]').forEach(function (l) { rastros.push(l.getAttribute('href')); });\n"
        "        document.querySelectorAll('style').forEach(function (s) { if (s.textContent.indexOf('/webfonts/') !== -1) rastros.push(s.textContent); });\n"
        "        var reFontes = /(?:chrome|moz)-extension:\\/\\/[^\\/\"'\\s)]+\\/(?=webfonts\\/|css\\/fontawesome(?:\\.pro)?\\.min\\.css)/g, fonte;",
    )
    sfp = out / 'js/sei-functions-pro.js'
    sfp_txt = sfp.read_text(encoding='utf-8')
    pat_sfp = re.compile(
        r'    if \( target, target\.find\(\'link\[data-style="seipro-fonticon"\]\'\)\.length == 0 && target\.find\(\'style\[data-style="seipro-fonticon"\]\'\)\.length == 0\) \{.*?estiloPro\(target\.find\(\'head\'\), \'seipro-fonticon\', cssFont, \{ indice: 1 \}\);\s*\}',
        re.S,
    )
    if len(pat_sfp.findall(sfp_txt)) != 1:
        raise ValueError('Bloco insertFontIcon inesperado em js/sei-functions-pro.js')
    sfp_rep = (
        "    if (target && target.find('link[data-style=\"seipro-fonticon\"]').length == 0 && target.find('style[data-style=\"seipro-fonticon\"]').length == 0) {\n"
        "        $(\"<link/>\", {\n"
        "            rel: \"stylesheet\",\n"
        "            type: \"text/css\",\n"
        "            \"data-style\": \"seipro-fonticon\",\n"
        "            href: initUrlExtension(\"css/fontawesome.min.css\")\n"
        "        }).appendTo(target.find(elementTo));\n"
        "        var cssFont = " + _fa_free_inline_css_js('pathExtension') + ";\n"
        "        estiloPro(target.find('head'), 'seipro-fonticon', cssFont, { indice: 1 });\n"
        "    }"
    )
    write(sfp, pat_sfp.sub(lambda _: sfp_rep, sfp_txt, count=1))

    # Remove arquivos Font Awesome Pro e formatos de fonte obsoletos (mantém apenas .woff2 Free 5.15.4).
    (out / 'css/fontawesome.pro.min.css').unlink()
    if (out / 'webfonts/pro').is_dir():
        shutil.rmtree(out / 'webfonts/pro')
    for wf in list((out / 'webfonts').iterdir()):
        if wf.is_file() and wf.suffix != '.woff2':
            wf.unlink()
    copy_checked_vendor(out, FA_5_15_4_WEBFONTS)
    shutil.copyfile(VENDOR_DIR / 'fontawesome-free-LICENSE.txt', out / 'licenses/essencial/fontawesome-free-LICENSE.txt')

    def _keep_fa_asset(path_str):
        if path_str == 'css/fontawesome.pro.min.css':
            return False
        if path_str.startswith('webfonts/pro/'):
            return False
        if path_str.startswith('webfonts/') and not path_str.endswith('.woff2'):
            return False
        return True

    for group in manifest['content_scripts']:
        if 'css' in group:
            group['css'] = [p for p in group['css'] if _keep_fa_asset(p)]
    for group in manifest.get('web_accessible_resources', []):
        group['resources'] = [p for p in group['resources'] if _keep_fa_asset(p)]


def prune_dead_assets(out, manifest):
    removed = set(DEAD_FILES_1_4_9)
    for rel in DEAD_FILES_1_4_9:
        p = out / rel
        if p.is_file():
            p.unlink()
    for rel_dir in DEAD_DIRS_1_4_9:
        d = out / rel_dir
        if d.is_dir():
            shutil.rmtree(d)
    for group in manifest.get('web_accessible_resources', []):
        group['resources'] = [
            p for p in group['resources']
            if p not in removed and not any(p.startswith(d + '/') for d in DEAD_DIRS_1_4_9)
        ]


def narrow_manifest_to_host(manifest, host):
    def _narrow_list(patterns):
        result = []
        seen = set()
        for pat in patterns:
            if '://' not in pat:
                continue
            rest = pat.split('://', 1)[1]
            slash = rest.find('/')
            if slash == -1:
                continue
            pat_host, suffix = rest[:slash], rest[slash:]
            if not (pat_host.startswith('*.') or pat_host == 'prefeitura.sei.rio'):
                continue
            mapped = host + suffix
            if mapped not in seen:
                seen.add(mapped)
                result.append(mapped)
        return result

    for group in manifest['content_scripts']:
        group['matches'] = _narrow_list(group.get('matches', []))
        if 'exclude_matches' in group:
            narrowed_ex = _narrow_list(group['exclude_matches'])
            if narrowed_ex:
                group['exclude_matches'] = narrowed_ex
            else:
                del group['exclude_matches']
    for group in manifest.get('web_accessible_resources', []):
        group['matches'] = [host + '/*']
        group.pop('exclude_matches', None)


def install_updates(out, manifest):
    copy_checked_vendor(out, NOVAS_BIBLIOTECAS)
    copy_checked_vendor(out, UPSTREAM_3_9_7_LIBS)
    copy_checked_vendor(out, ATUALIZADAS_1_5_1)
    copy_checked_vendor(out, ATUALIZADAS_1_5_12)
    # Atualiza Leaflet CSS para 1.9.4 preservando os estilos concatenados do leaflet-control-geocoder.
    lf_name, lf_sha = LEAFLET_1_9_4_CSS
    lf_bytes = (VENDOR_DIR / lf_name).read_bytes()
    if hashlib.sha256(lf_bytes).hexdigest() != lf_sha:
        raise ValueError(f'Hash divergente na biblioteca {lf_name}')
    lf_path = out / 'css/leaflet.css'
    lf_old = lf_path.read_text(encoding='utf-8')
    geo_marker = '\n.leaflet-control-geocoder {'
    if geo_marker not in lf_old:
        raise ValueError('Marcador .leaflet-control-geocoder ausente em css/leaflet.css')
    geo_tail = lf_old[lf_old.index(geo_marker):].lstrip()
    write(lf_path, lf_bytes.decode('utf-8').rstrip() + '\n\n' + geo_tail)
    for project in ('jquery-migrate', 'lucide', 'tablesorter', 'moment', 'papaparse', 'leaflet', 'mammoth', 'html-to-docx', 'chartjs', 'dropzone'):
        filename = f'{project}-LICENSE.txt'
        shutil.copyfile(VENDOR_DIR / filename, out / 'licenses' / 'essencial' / filename)
    shutil.copyfile(VENDOR_DIR / 'jquery4-LICENSE.txt', out / 'licenses' / 'essencial' / 'jquery-LICENSE.txt')
    (out / JQUERY_ANTIGO).unlink()
    for group, key in (('content_scripts', 'js'), ('web_accessible_resources', 'resources')):
        for entry in manifest[group]:
            scripts = entry.get(key, [])
            if JQUERY_ANTIGO in scripts:
                index = scripts.index(JQUERY_ANTIGO)
                replacement_jq = [JQUERY_NOVO, JQUERY_MIGRATE] if group == 'content_scripts' else [
                    JQUERY_NOVO, 'js/lib/jquery-preservar-plugins-pro.js', JQUERY_MIGRATE,
                ]
                scripts[index:index + 1] = replacement_jq
            if 'js/lib/chosen.jquery.min.js' in scripts and 'js/lib/chosenImage.jquery.js' not in scripts:
                cidx = scripts.index('js/lib/chosen.jquery.min.js')
                scripts.insert(cidx + 1, 'js/lib/chosenImage.jquery.js')
    # O SEI 5 usa o jQuery nativo da página. A extensão só instala o seu
    # no mundo da página quando o próprio SEI não oferece uma versão adequada,
    # preservando plugins do jQuery da página (ex.: $.fn.collapse do Bootstrap — upstream 331df0d0).
    patch(out, 'js/init.js',
          f'$.getScript(getUrlExtension("{JQUERY_ANTIGO}"), function () {{\n'
          '        $.getScript(getUrlExtension("js/lib/jquery-ui.min.js"));\n'
          '    });',
          f'$.getScript(getUrlExtension("{JQUERY_NOVO}"), function () {{\n'
          '        $.getScript(getUrlExtension("js/lib/jquery-preservar-plugins-pro.js"), function () {\n'
          f'            $.getScript(getUrlExtension("{JQUERY_MIGRATE}"), function () {{\n'
          '                $.getScript(getUrlExtension("js/lib/jquery-ui.min.js"));\n'
          '            });\n'
          '        });\n'
          '    });')
    # Reidrata credenciais locais de bases (seirio_perfis_segredos_v1 em storage.local) em memória,
    # mantendo chrome.storage.sync e localStorage da página 100% livres de KEY_USER e API_KEY,
    # só espelhando metadados não sensíveis de atividades quando gerenciaratividades está ativo
    # e protegendo storage contra contexto invalidado.
    patch(
        out, 'js/init.js',
        "function cacheConfigPaginaPro(texto) {\n"
        "    try {\n"
        "        var lista = (typeof texto === 'string' && texto != '') ? JSON.parse(texto) : [];\n"
        "        var paraPagina = [];\n"
        "        for (var i = 0; i < lista.length; i++) {\n"
        "            if (typeof lista[i]['configGeral'] !== 'undefined') { paraPagina.push({configGeral: lista[i]['configGeral']}); }\n"
        "            else if (lista[i]['baseTipo'] == 'atividades') { paraPagina.push(lista[i]); }\n"
        "        }\n"
        "        localStorage.setItem('configBasePro', JSON.stringify(paraPagina));\n"
        "    } catch (e) {\n"
        "        localStorage.setItem('configBasePro', '');\n"
        "    }\n"
        "}",
        "function cacheConfigPaginaPro(texto) {\n"
        "    try {\n"
        "        var lista = (typeof texto === 'string' && texto != '') ? JSON.parse(texto) : [];\n"
        "        var paraPagina = [];\n"
        "        var ativLigado = true;\n"
        "        for (var j = 0; j < lista.length; j++) {\n"
        "            var cg = lista[j] && lista[j]['configGeral'];\n"
        "            if (Array.isArray(cg)) {\n"
        "                for (var k = 0; k < cg.length; k++) {\n"
        "                    if (cg[k] && cg[k].name === 'gerenciaratividades') {\n"
        "                        ativLigado = !(cg[k].value === false || cg[k].value === 'false');\n"
        "                        break;\n"
        "                    }\n"
        "                }\n"
        "            }\n"
        "        }\n"
        "        for (var i = 0; i < lista.length; i++) {\n"
        "            if (typeof lista[i]['configGeral'] !== 'undefined') { paraPagina.push({configGeral: lista[i]['configGeral']}); }\n"
        "            else if (ativLigado && lista[i]['baseTipo'] == 'atividades') {\n"
        "                var p = lista[i];\n"
        "                // Nunca gravar KEY_USER nem API_KEY no localStorage da página.\n"
        "                paraPagina.push({\n"
        "                    baseName: p.baseName,\n"
        "                    baseTipo: p.baseTipo,\n"
        "                    conexaoTipo: p.conexaoTipo,\n"
        "                    URL_API: p.URL_API,\n"
        "                    CLIENT_ID: p.CLIENT_ID\n"
        "                });\n"
        "            }\n"
        "        }\n"
        "        localStorage.setItem('configBasePro', JSON.stringify(paraPagina));\n"
        "        if (!ativLigado) {\n"
        "            try { localStorage.removeItem('configBasePro_atividades'); } catch (e) {}\n"
        "        } else {\n"
        "            // Higieniza eventual cache legado que ainda contenha KEY_USER/API_KEY.\n"
        "            try {\n"
        "                var rawAtiv = localStorage.getItem('configBasePro_atividades');\n"
        "                if (rawAtiv) {\n"
        "                    var objAtiv = JSON.parse(rawAtiv);\n"
        "                    if (objAtiv && typeof objAtiv === 'object' && ('KEY_USER' in objAtiv || 'API_KEY' in objAtiv)) {\n"
        "                        delete objAtiv.KEY_USER;\n"
        "                        delete objAtiv.API_KEY;\n"
        "                        localStorage.setItem('configBasePro_atividades', JSON.stringify(objAtiv));\n"
        "                    }\n"
        "                }\n"
        "            } catch (e) {}\n"
        "        }\n"
        "    } catch (e) {\n"
        "        localStorage.setItem('configBasePro', '');\n"
        "    }\n"
        "}",
    )
    patch(
        out, 'js/init.js',
        "function loadDataBaseProStorage(items) { \n"
        "    if (typeof getParamsUrlPro === 'function') {\n"
        "        if ( typeof items.dataValues !== 'undefined' && items.dataValues != '' && typeof getParamsUrlPro(window.location.href).acao_pro === 'undefined') {\n"
        "            //localStorage.setItem('configBasePro', items.dataValues);\n"
        "            \n"
        "            var dataValues = JSON.parse(items.dataValues);\n"
        "            loadScriptDataBasePro(dataValues);\n"
        "        } else {\n"
        "            removeLocalStorageAtividades();\n"
        "        }\n"
        "    }\n"
        "}",
        "function loadDataBaseProStorage(items) {\n"
        "    if (typeof getParamsUrlPro === 'function' && typeof checkConfigValue === 'function') {\n"
        "        if (typeof items.dataValues !== 'undefined' && items.dataValues != '' && typeof getParamsUrlPro(window.location.href).acao_pro === 'undefined') {\n"
        "            try {\n"
        "                var dataValues = JSON.parse(items.dataValues);\n"
        "                loadScriptDataBasePro(dataValues);\n"
        "            } catch (e) {\n"
        "                removeLocalStorageAtividades();\n"
        "            }\n"
        "        } else {\n"
        "            removeLocalStorageAtividades();\n"
        "        }\n"
        "    }\n"
        "}",
    )
    patch(
        out, 'js/init.js',
        "function loadConfigPro() {\n"
        "    var navegador = (typeof browser === \"undefined\") ? chrome : browser;\n"
        "    navegador.storage.sync.get({\n"
        "        dataValues: ''\n"
        "    }, function(items) {  \n"
        "        if (typeof items !== 'undefined') {\n"
        "            cacheConfigPaginaPro(items.dataValues);\n"
        "            loadDataBaseProStorage(items);\n"
        "        }\n"
        "    });\n"
        "}\n"
        "/**\n"
        " * Mudanca feita em OUTRO computador chega aqui pela area `sync`.\n"
        " *\n"
        " * Sem isto, a opcao alterada no outro navegador so passava a valer depois de\n"
        " * um recarregamento manual. A pagina nao e recarregada sozinha (seria\n"
        " * atropelar o trabalho de quem esta no meio de um processo): o cache local e\n"
        " * atualizado, e a proxima leitura ja usa o valor novo.\n"
        " */\n"
        "function ouvirConfigSyncPro() {\n"
        "    var navegador = (typeof browser === \"undefined\") ? chrome : browser;\n"
        "    if (!navegador.storage || !navegador.storage.onChanged) { return; }\n"
        "    navegador.storage.onChanged.addListener(function(mudancas, area) {\n"
        "        if (area !== 'sync' || !mudancas.dataValues) { return; }\n"
        "        cacheConfigPaginaPro(mudancas.dataValues.newValue || '');\n"
        "    });\n"
        "}",
        "function mesclarSegredosLocaisPro(texto, segredos) {\n"
        "    if (!texto || !segredos || typeof segredos !== 'object') return texto || '';\n"
        "    try {\n"
        "        var lista = JSON.parse(texto);\n"
        "        if (!Array.isArray(lista)) return texto;\n"
        "        for (var i = 0; i < lista.length; i++) {\n"
        "            var p = lista[i];\n"
        "            if (!p || typeof p !== 'object' || !p.baseName) continue;\n"
        "            var chave = String(p.baseName || '').trim() + '|' + String(p.baseTipo || '').trim() + '|' + String(p.URL_API || '').trim();\n"
        "            var salvo = segredos[chave];\n"
        "            if (salvo && typeof salvo === 'object') {\n"
        "                if (!p.KEY_USER && typeof salvo.KEY_USER === 'string') p.KEY_USER = salvo.KEY_USER;\n"
        "                if (!p.API_KEY && typeof salvo.API_KEY === 'string') p.API_KEY = salvo.API_KEY;\n"
        "            }\n"
        "        }\n"
        "        return JSON.stringify(lista);\n"
        "    } catch (e) {\n"
        "        return texto;\n"
        "    }\n"
        "}\n"
        "function loadConfigPro() {\n"
        "    var navegador = (typeof browser === \"undefined\") ? chrome : browser;\n"
        "    if (!navegador || !navegador.runtime || !navegador.runtime.id || !navegador.storage) return;\n"
        "    try {\n"
        "        navegador.storage.sync.get({ dataValues: '' }, function(items) {\n"
        "            if ((navegador.runtime && navegador.runtime.lastError) || typeof items === 'undefined') return;\n"
        "            try {\n"
        "                navegador.storage.local.get({ seirio_perfis_segredos_v1: {} }, function(loc) {\n"
        "                    if (navegador.runtime && navegador.runtime.lastError) loc = {};\n"
        "                    var completo = mesclarSegredosLocaisPro(items.dataValues, loc && loc.seirio_perfis_segredos_v1);\n"
        "                    cacheConfigPaginaPro(completo);\n"
        "                    loadDataBaseProStorage({ dataValues: completo });\n"
        "                });\n"
        "            } catch (e) {}\n"
        "        });\n"
        "    } catch (e) {}\n"
        "}\n"
        "function ouvirConfigSyncPro() {\n"
        "    var navegador = (typeof browser === \"undefined\") ? chrome : browser;\n"
        "    if (!navegador || !navegador.runtime || !navegador.runtime.id || !navegador.storage || !navegador.storage.onChanged) { return; }\n"
        "    var aoMudarConfig = function(mudancas, area) {\n"
        "        if (!navegador.runtime || !navegador.runtime.id) {\n"
        "            try { navegador.storage.onChanged.removeListener(aoMudarConfig); } catch (e) {}\n"
        "            return;\n"
        "        }\n"
        "        if ((area === 'sync' && mudancas.dataValues) || (area === 'local' && mudancas.seirio_perfis_segredos_v1)) {\n"
        "            loadConfigPro();\n"
        "        }\n"
        "    };\n"
        "    navegador.storage.onChanged.addListener(aoMudarConfig);\n"
        "}",
    )
    # Corrige atributo data-style em loadStylePro (evita injeção duplicada de css/jquery-ui.css).
    patch(
        out, 'js/init.js',
        "function loadStylePro(url, elementTo) {\n"
        "    if ($('link[data-style=\"seipro-style\"]').length == 0) {\n"
        "        $(\"<link/>\", {\n"
        "            rel: \"stylesheet\",\n"
        "            type: \"text/css\",\n"
        "            href: url\n"
        "        }).appendTo(elementTo);\n"
        "    }",
        "function loadStylePro(url, elementTo) {\n"
        "    if ($('link[data-style=\"seipro-style\"]').length == 0) {\n"
        "        $(\"<link/>\", {\n"
        "            rel: \"stylesheet\",\n"
        "            type: \"text/css\",\n"
        "            \"data-style\": \"seipro-style\",\n"
        "            href: url\n"
        "        }).appendTo(elementTo);\n"
        "    }",
    )
    patch(
        out, 'js/init_all.js',
        "function loadStylePro(url, elementTo) {\n"
        "    if ($('link[data-style=\"seipro-style\"]').length == 0) {\n"
        "        $(\"<link/>\", {\n"
        "            rel: \"stylesheet\",\n"
        "            type: \"text/css\",\n"
        "            datastyle: \"seipro-style\",\n"
        "            href: url\n"
        "        }).appendTo(elementTo);\n"
        "    }\n"
        "}",
        "function loadStylePro(url, elementTo) {\n"
        "    if ($('link[data-style=\"seipro-style\"]').length == 0) {\n"
        "        $(\"<link/>\", {\n"
        "            rel: \"stylesheet\",\n"
        "            type: \"text/css\",\n"
        "            \"data-style\": \"seipro-style\",\n"
        "            href: url\n"
        "        }).appendTo(elementTo);\n"
        "    }\n"
        "}",
    )
    # Upstream a1f1a7ae: chosenImage encadeado após chosen.jquery.min.js no mundo da página (guarda por DOM, não typeof isolado)
    # e Filerobot oficial sem telemetria Scaleflex.
    patch(
        out, 'js/init_all.js',
        '        if (typeof $().chosen === \'undefined\') $.getScript(getUrlExtension("js/lib/chosen.jquery.min.js"));',
        '        if (!window.chosenPedidoPaginaPro) {\n'
        '            window.chosenPedidoPaginaPro = true;\n'
        '            var carregarChosenImagePro = function () {\n'
        '                if (!window.chosenImagePedidoPaginaPro && !document.querySelector(\'script[src*="/js/lib/chosenImage.jquery.js"]\')) {\n'
        '                    window.chosenImagePedidoPaginaPro = true;\n'
        '                    $.getScript(getUrlExtension("js/lib/chosenImage.jquery.js"));\n'
        '                }\n'
        '            };\n'
        '            var scriptChosenEmCurso = document.querySelector(\'script[src*="/js/lib/chosen.jquery.min.js"]\');\n'
        '            if (scriptChosenEmCurso) {\n'
        '                scriptChosenEmCurso.addEventListener(\'load\', carregarChosenImagePro, { once: true });\n'
        '            } else {\n'
        '                $.getScript(getUrlExtension("js/lib/chosen.jquery.min.js"), carregarChosenImagePro);\n'
        '            }\n'
        '        }',
    )
    patch(
        out, 'js/sei-functions-pro.js',
        'function checkLoadFileRobot(callback = false) {\n'
        '    if (typeof window.FilerobotImageEditor === \'undefined\') {\n'
        '        $.getScript(URL_SPRO+"js/lib/filerobot-image-editor.min.js", function(){\n'
        '            if (typeof callback === \'function\') callback();\n'
        '        });\n'
        '    } else {',
        'function checkLoadFileRobot(callback = false) {\n'
        '    if (typeof window.FilerobotImageEditor === \'undefined\') {\n'
        '        // Upstream a1f1a7ae: scriptCharset UTF-8 evita mojibake nas setas do recorte em páginas ISO-8859-1.\n'
        '        $.ajax({ url: URL_SPRO+"js/lib/filerobot-image-editor.min.js", dataType: \'script\', scriptCharset: \'UTF-8\', cache: true }).done(function(){\n'
        '            if (typeof callback === \'function\') callback();\n'
        '        });\n'
        '    } else {',
    )
    patch(
        out, 'js/modules/editor/image-editor.js',
        "                        translations: { 'toolbar.adjust': 'Ajustes' },\n"
        "                        language: 'pt',",
        "                        translations: { 'toolbar.adjust': 'Ajustes' },\n"
        "                        language: 'pt',\n"
        "                        // Upstream a1f1a7ae: desativa requisições a i18n.ultrafast.io e neo.wordplex.io (Scaleflex).\n"
        "                        useBackendTranslations: false,",
    )
    # Upstream 89dcb2f0 (#95): compressão única de imagem (até 2x largura exibida) e marca efêmera apenas na imagem nova/trocada.
    patch(
        out, 'js/sei-pro-editor.js',
        "function qualityImages( src, dst, quality, type) {\n"
        "    var tmp = new Image(),\n"
        "        canvas, context, cW, cH;\n"
        "\n"
        "        type = type || 'image/jpeg';\n"
        "        quality = quality || qualidadeImagens*0.01;\n"
        "\n"
        "        cW = src.naturalWidth;\n"
        "        cH = src.naturalHeight;\n"
        "\n"
        "        tmp.src = src.src;\n"
        "        tmp.onload = function() {\n"
        "            canvas = document.createElement( 'canvas' );\n"
        "\n"
        "            cW /= 2;\n"
        "            cH /= 2;\n"
        "\n"
        "            if ( cW < src.width ) cW = src.width;\n"
        "            if ( cH < src.height ) cH = src.height;\n"
        "\n"
        "            canvas.width = cW;\n"
        "            canvas.height = cH;\n"
        "            context = canvas.getContext( '2d' );\n"
        "            // JPEG nao tem transparencia: sem fundo, a area transparente de um PNG (logotipo, assinatura) saia preta.\n"
        "            if ( type !== 'image/png' ) {\n"
        "                context.fillStyle = '#fff';\n"
        "                context.fillRect( 0, 0, cW, cH );\n"
        "            }\n"
        "            context.drawImage( tmp, 0, 0, cW, cH );\n"
        "\n"
        "            dst.src = canvas.toDataURL( type, quality );\n"
        "\n"
        "            if ( cW <= src.width || cH <= src.height )\n"
        "                return;\n"
        "\n"
        "            tmp.src = dst.src;\n"
        "            setTimeout(() => { removeDataCkeSavedImg() }, 500);\n"
        "        }\n"
        "}",
        "function qualityImages( src, dst, quality, type) {\n"
        "    var tmp = new Image(),\n"
        "        original = src.src;\n"
        "\n"
        "        type = type || 'image/jpeg';\n"
        "        quality = quality || qualidadeImagens*0.01;\n"
        "\n"
        "        // Upstream 89dcb2f0 (#95): codificação única até 2x a largura exibida, preservando a original se não reduzir.\n"
        "        tmp.onload = function() {\n"
        "            var nW = tmp.naturalWidth, nH = tmp.naturalHeight;\n"
        "            if ( !nW || !nH ) return;\n"
        "            var exibida = src.width || nW,\n"
        "                escala = Math.min( 1, ( exibida * 2 ) / nW ),\n"
        "                cW = Math.max( 1, Math.round( nW * escala ) ),\n"
        "                cH = Math.max( 1, Math.round( nH * escala ) ),\n"
        "                canvas = document.createElement( 'canvas' ),\n"
        "                context, saida;\n"
        "\n"
        "            canvas.width = cW;\n"
        "            canvas.height = cH;\n"
        "            context = canvas.getContext( '2d' );\n"
        "            if ( type !== 'image/png' ) {\n"
        "                context.fillStyle = '#fff';\n"
        "                context.fillRect( 0, 0, cW, cH );\n"
        "            }\n"
        "            context.drawImage( tmp, 0, 0, cW, cH );\n"
        "            saida = canvas.toDataURL( type, quality );\n"
        "            if ( saida.length >= original.length ) return;\n"
        "            dst.src = saida;\n"
        "            if ( dst.getAttribute && dst.getAttribute( 'data-cke-saved-src' ) ) dst.setAttribute( 'data-cke-saved-src', saida );\n"
        "        };\n"
        "        tmp.src = original;\n"
        "}",
    )
    patch(
        out, 'js/modules/editor/image-base64.js',
        "        SeiProEditorAdapter.withEdit(editor, function () {\n"
        "            if (selectedImg && selectedImg.setAttribute) {\n"
        "                // Atualiza a imagem selecionada in-place (sem innerHTML). Em CK5\n"
        "                // a mudanca de atributo no editable e reconciliada pelo modelo.\n"
        "                selectedImg.setAttribute('src', spec.src);\n"
        "                for (var name in spec.attrs) {\n"
        "                    if (!spec.attrs.hasOwnProperty(name)) continue;\n"
        "                    var v = spec.attrs[name];\n"
        "                    if (v == null || v === '') continue;\n"
        "                    selectedImg.setAttribute(name, String(v));\n"
        "                }\n"
        "                if (spec.css.length) selectedImg.setAttribute('style', spec.css.join(''));\n"
        "            } else {\n"
        "                SeiProEditorAdapter.insertElement(editor, specToImgHtml(spec));\n"
        "            }\n"
        "        });\n"
        "\n"
        "        // Aplica compressao via helper compartilhado, quando disponivel.\n"
        "        var qualidadeAtual = (typeof qualidadeImagens !== 'undefined') ? qualidadeImagens : 0;\n"
        "        if (qualidadeAtual > 0 && typeof qualityImages === 'function') {\n"
        "            setTimeout(function () {\n"
        "                try {\n"
        "                    SeiProEditorAdapter.findInBody(editor, 'img').each(function () {\n"
        "                        if ($(this).attr('data-cke-quality-applied')) return;\n"
        "                        var qAttr = $(this).attr('quality');\n"
        "                        var q = qAttr ? parseFloat(qAttr) : (qualidadeAtual * 0.01);\n"
        "                        qualityImages(this, this, q);\n"
        "                        $(this).attr('data-cke-quality-applied', '1');\n"
        "                    });\n"
        "                } catch (e) {}\n"
        "            }, 0);\n"
        "        }",
        "        // Upstream 89dcb2f0 (#95): recomprime apenas imagem nova ou trocada, sem degradar imagens antigas salvas.\n"
        "        var MARCA_COMPRIMIR = 'data-cke-spro-comprimir';\n"
        "        var trocada = !selectedImg || selectedImg.getAttribute('src') !== spec.src;\n"
        "        var qualidadeAtual = (typeof qualidadeImagens !== 'undefined') ? qualidadeImagens : 0;\n"
        "        var comprimir = trocada && qualidadeAtual > 0 && typeof qualityImages === 'function';\n"
        "        SeiProEditorAdapter.withEdit(editor, function () {\n"
        "            if (selectedImg && selectedImg.setAttribute) {\n"
        "                selectedImg.setAttribute('src', spec.src);\n"
        "                for (var name in spec.attrs) {\n"
        "                    if (!spec.attrs.hasOwnProperty(name)) continue;\n"
        "                    var v = spec.attrs[name];\n"
        "                    if (v == null || v === '') continue;\n"
        "                    selectedImg.setAttribute(name, String(v));\n"
        "                }\n"
        "                if (spec.css.length) selectedImg.setAttribute('style', spec.css.join(''));\n"
        "                if (comprimir) selectedImg.setAttribute(MARCA_COMPRIMIR, '1');\n"
        "            } else {\n"
        "                var specInserir = comprimir ? { src: spec.src, attrs: Object.assign({}, spec.attrs, { 'data-cke-spro-comprimir': '1' }), css: spec.css } : spec;\n"
        "                SeiProEditorAdapter.insertElement(editor, specToImgHtml(specInserir));\n"
        "            }\n"
        "        });\n"
        "        if (comprimir) {\n"
        "            setTimeout(function () {\n"
        "                try {\n"
        "                    SeiProEditorAdapter.findInBody(editor, 'img').each(function () {\n"
        "                        if (!$(this).attr(MARCA_COMPRIMIR)) return;\n"
        "                        $(this).removeAttr(MARCA_COMPRIMIR);\n"
        "                        var qAttr = $(this).attr('quality');\n"
        "                        var q = qAttr ? parseFloat(qAttr) : (qualidadeAtual * 0.01);\n"
        "                        qualityImages(this, this, q);\n"
        "                    });\n"
        "                } catch (e) {}\n"
        "            }, 0);\n"
        "        }",
    )
    # Upstream b50a76bd & 584095bb: remove modalLink.js redundante no SEI 5 e protege setOnClickExcluirProcBloco().
    patch(
        out, 'js/sei-pro-all.js',
        '    if (typeof isSEI_5 !== \'undefined\' && isSEI_5) $.getScript(URL_SPRO+"js/lib/modalLink.js");',
        '    // Upstream b50a76bd: o SEI 5 já oferece $.modalLink nativo; cópia removida.',
    )
    patch(
        out, 'js/sei-pro-all.js',
        "        table.find('a[onclick*=\"acaoExcluir(\"]').on('click', function(event){\n"
        "            var id_procedimento = $(event.currentTarget).attr('href').split('-')[1];\n"
        "            var listProcessos = sessionStorageRestorePro('dadosSessionProcessoPro');\n"
        "            var objIndexDoc = (!listProcessos) ? -1 : listProcessos.findIndex((obj => obj.listAndamento.id_procedimento == String(id_procedimento)));",
        "        table.find('a[onclick*=\"acaoExcluir(\"]').on('click', function(event){\n"
        "            var href = $(event.currentTarget).attr('href') || '';\n"
        "            var id_procedimento = href.split('-')[1];\n"
        "            if (!id_procedimento) return;\n"
        "            var listProcessos = sessionStorageRestorePro('dadosSessionProcessoPro');\n"
        "            var objIndexDoc = (!Array.isArray(listProcessos)) ? -1 : listProcessos.findIndex((obj => obj && obj.listAndamento && obj.listAndamento.id_procedimento == String(id_procedimento)));",
    )
    # Upstream a1f1a7ae: remove pré-carregamento inútil de jquery-table-edit.min.js em todas as telas.
    patch(
        out, 'js/sei-pro.js',
        '        if (typeof URL_SPRO !== \'undefined\' && typeof SimpleTableCellEdition === \'undefined\') $.getScript((URL_SPRO+"js/lib/jquery-table-edit.min.js"));',
        '        // Upstream a1f1a7ae: SimpleTableCellEditor é carregado sob demanda pelo módulo Atividades.',
    )
    # Upstream e5e2e2ee & cd6608b6 (#91): aviso de filtro paginado (com contraste WCAG AA sólido) e restauração da caixa de filtro.
    patch(
        out, 'js/sei-pro.js',
        "function checkLoadedTableSorter() {\n"
        "    return typeof tableHomePro !== 'undefined' && typeof tableHomePro[0] !== 'undefined' && typeof tableHomePro[0].data('tablesorter') !== 'undefined' && typeof tableHomePro[0].data('tablesorter').$filters !== 'undefined';\n"
        "}\n"
        "function getFilterTableHome(this_, tentativa = 0) {\n"
        "    if (tableHomePro.length > 0 && $('.filterTableProcessos').length > 0) {\n"
        "        if (!checkLoadedTableSorter()) removeAllTags(false, 2);\n"
        "        if ($('#selectGroupTablePro').val() != '') {\n"
        "            $('#selectGroupTablePro').val('').trigger('change').trigger('chosen:updated');\n"
        "        }\n"
        "        var _this = $(this_);\n"
        "        var value = _this.val();",
        "function checkLoadedTableSorter() {\n"
        "    return typeof tableHomePro !== 'undefined' && typeof tableHomePro[0] !== 'undefined' && typeof tableHomePro[0].data('tablesorter') !== 'undefined' && typeof tableHomePro[0].data('tablesorter').$filters !== 'undefined';\n"
        "}\n"
        "function controlePaginadoPro() {\n"
        "    return $('select[id^=\"sel\"][id$=\"PaginacaoSuperior\"]').length > 0;\n"
        "}\n"
        "function avisoFiltroPaginadoPro(filtroAtivo) {\n"
        "    var aviso = $('#avisoFiltroPaginaPro');\n"
        "    if (!filtroAtivo || !controlePaginadoPro()) {\n"
        "        aviso.remove();\n"
        "        return;\n"
        "    }\n"
        "    if (aviso.length) return;\n"
        "    var novoControle = $('.spro-grade-botao').length\n"
        "        ? ' ou use o Novo Controle de Processos (bot\\u00E3o ao lado do t\\u00EDtulo), que filtra todas as p\\u00E1ginas'\n"
        "        : '';\n"
        "    htmlPro($('#newFiltro'),\n"
        "        '<div id=\"avisoFiltroPaginaPro\" role=\"status\" style=\"flex: 0 0 100%; margin: 4px 0; padding: 4px 8px; border-radius: 4px; font-size: 9pt; color: var(--spro-texto, #1b1f24); background: var(--spro-fundo-2, #f1f5f9); border-left: 3px solid var(--spro-acento, #0b5ed7);\">'+\n"
        "        '<i class=\"fas fa-info-circle\" style=\"margin-right: 4px;\"></i>'+\n"
        "        'O filtro vale s\\u00F3 para a p\\u00E1gina da lista que est\\u00E1 na tela. Para filtrar todos os processos, ligue '+\n"
        "        '<b>Remover pagina\\u00E7\\u00E3o</b> nas Configura\\u00E7\\u00F5es do SEIRIO Plus'+novoControle+'.'+\n"
        "        '</div>', 'append');\n"
        "}\n"
        "function valorFiltroHomeRestauradoPro(filtrosTablesorter, guardado, indiceUsuario) {\n"
        "    var decodificar = function(v) {\n"
        "        if (typeof v !== 'string' || v === '') return null;\n"
        "        try { return decodeURIComponent(v); } catch (e) { return v; }\n"
        "    };\n"
        "    var preenchidos = function(lista) {\n"
        "        var saida = [];\n"
        "        $.each(lista || [], function(i, v){ var d = decodificar(v); if (d !== null) saida.push(d); });\n"
        "        return saida.sort().join('\\u0001');\n"
        "    };\n"
        "    var atuais = preenchidos(filtrosTablesorter);\n"
        "    if (atuais === '') return false;\n"
        "    if (guardado && typeof guardado.valor === 'string' && preenchidos(guardado.filtros) === atuais) return guardado.valor;\n"
        "    var usuario = decodificar((filtrosTablesorter || [])[indiceUsuario]);\n"
        "    if (usuario === '\"\"') return 'sem-atribuicao';\n"
        "    if (usuario && /^\\(.*\\)$/.test(usuario)) return usuario.slice(1, -1);\n"
        "    return null;\n"
        "}\n"
        "function getFilterTableHome(this_, tentativa = 0) {\n"
        "    if (tableHomePro.length > 0 && $('.filterTableProcessos').length > 0) {\n"
        "        if (!checkLoadedTableSorter()) removeAllTags(false, 2);\n"
        "        if ($('#selectGroupTablePro').val() != '') {\n"
        "            $('#selectGroupTablePro').val('').trigger('change').trigger('chosen:updated');\n"
        "        }\n"
        "        var _this = $(this_);\n"
        "        var value = _this.val();\n"
        "        var valorSelect = value;",
    )
    patch(
        out, 'js/sei-pro.js',
        "                sessionStorageStorePro('setFiltersTableHome', filters);\n"
        "            }, 100);\n"
        "        } else {\n"
        "            sessionStorageRemovePro('setFiltersTableHome');\n"
        "        }\n"
        "        // console.log('getFilterTableHome', data, filters);",
        "                sessionStorageStorePro('setFiltersTableHome', filters);\n"
        "            }, 100);\n"
        "            sessionStorageStorePro('filtroSelectHomePro', { valor: valorSelect, filtros: filters });\n"
        "        } else {\n"
        "            sessionStorageRemovePro('setFiltersTableHome');\n"
        "            sessionStorageRemovePro('filtroSelectHomePro');\n"
        "        }\n"
        "        avisoFiltroPaginadoPro(filters.length > 0);\n"
        "        // console.log('getFilterTableHome', data, filters);",
    )
    patch(
        out, 'js/sei-pro.js',
        "                if (typeof filterStore !== 'undefined' && filterStore !== null && filterStore.length > 0) {\n"
        "                    var filterUser = filterStore[tableHomePro[0].find('td.spro-anotacao-coluna').length ? 4 : 3];\n"
        "                        filterUser = (typeof filterUser !== 'undefined' && filterUser !== null) ? filterUser.replace('(','').replace(')','') : false;\n"
        "                        filterUser = (filterUser == '\"\"') ? 'sem-atribuicao' : filterUser;\n"
        "                    if (filterUser) {\n"
        "                        $('#filterTableHome').val(filterUser).trigger('chosen:updated');\n"
        "                    }\n"
        "                }",
        "                if (typeof filterStore !== 'undefined' && filterStore !== null && filterStore.length > 0) {\n"
        "                    var valorFiltro = valorFiltroHomeRestauradoPro(filterStore, sessionStorageRestorePro('filtroSelectHomePro'), tableHomePro[0].find('td.spro-anotacao-coluna').length ? 4 : 3);\n"
        "                    if (valorFiltro !== false) {\n"
        "                        var opcaoFiltro = $('#filterTableHome option').filter(function(){ return this.value === valorFiltro; });\n"
        "                        if (valorFiltro !== null && opcaoFiltro.length) $('#filterTableHome').val(valorFiltro).trigger('chosen:updated');\n"
        "                        avisoFiltroPaginadoPro(true);\n"
        "                    }\n"
        "                }",
    )
    # Botão "Painel Lateral" no popup/página de configurações para acesso direto ao Side Panel.
    patch(
        out, 'html/options.html',
        '            <button id="abrirFerramentasPdf" type="button" class="btn btn-terciario" aria-label="Ferramentas de PDF"><i class="fas fa-file-pdf" aria-hidden="true"></i><span class="btn-texto">Ferramentas de PDF</span></button>',
        '            <button id="abrirFerramentasPdf" type="button" class="btn btn-terciario" aria-label="Ferramentas de PDF"><i class="fas fa-file-pdf" aria-hidden="true"></i><span class="btn-texto">Ferramentas de PDF</span></button>\n'
        '            <button id="abrirPainelLateral" type="button" class="btn btn-terciario" aria-label="Painel Lateral"><i class="fas fa-columns" aria-hidden="true"></i><span class="btn-texto">Painel Lateral</span></button>',
    )
    # Contraste WCAG 2.1 AA/1.4.11 nas páginas internas (options.html / ferramentas-pdf.html) nos temas claro e escuro.
    patch(
        out, 'css/seipro-ui.css',
        '  /* controles */\n'
        '  --cinza-icone: #A29D91;\n'
        '  --cinza-trilho: #C9C3B6;',
        '  /* controles (WCAG 1.4.3 / 1.4.11: icone >= 4.5:1, trilho >= 3.0:1) */\n'
        '  --cinza-icone: #6E695E;\n'
        '  --cinza-trilho: #8C867A;',
    )
    patch(
        out, 'css/seipro-ui.css',
        '    --cinza-icone: #6D7A88;\n'
        '    --cinza-trilho: #3A4756;',
        '    --cinza-icone: #8D9AA8;\n'
        '    --cinza-trilho: #5D6E82;',
    )
    patch(
        out, 'html/page.css',
        '.chave input:checked + .trilho::after { transform: translateX(20px); }',
        '.chave input:checked + .trilho::after { transform: translateX(20px); background: var(--sobre-azul); }',
    )
    patch(
        out, 'html/page.css',
        'dialog.aviso-ok p i { color: var(--verde); }',
        'dialog.aviso-ok p i { color: var(--verde-texto); }',
    )
    # Hardening de segurança em init.js e init_db.js: nunca expor chave de IA em localStorage/console
    # nem aceitar alteração de storage por parâmetros de URL ou DOM da página.
    patch(
        out, 'js/init.js',
        "function loadDataBaseApiPlataformAIPro(dataValues, plataform = 'openai' ) { \n"
        "    var perfilSelected = (getOptionsPro('configBaseSelectedPro_'+plataform) && getOptionsPro('configBaseSelectedPro_'+plataform) <= dataValues.length) ? getOptionsPro('configBaseSelectedPro_'+plataform) : 0;\n"
        "    var perfil = (dataValues && dataValues !== null && dataValues.length > 0 && typeof dataValues[perfilSelected] !== 'undefined' &&  typeof dataValues[perfilSelected].hasOwnProperty('KEY_USER')) \n"
        "                    ? dataValues[perfilSelected] \n"
        "                    : false;\n"
        "    if (perfil && checkConfigValue('ferramentasia')) {\n"
        "        localStorage.setItem('configBasePro_'+plataform, JSON.stringify({URL_API: perfil.URL_API, KEY_USER: perfil.KEY_USER}));\n"
        "    } else {\n"
        "        removeLocalStoragePlataformAI(plataform);\n"
        "    }\n"
        "}",
        "function loadDataBaseApiPlataformAIPro(dataValues, plataform = 'openai' ) {\n"
        "    // Chaves de IA permanecem exclusivamente em chrome.storage; nunca são gravadas no localStorage da página.\n"
        "    removeLocalStoragePlataformAI(plataform);\n"
        "}",
    )
    patch(
        out, 'js/init.js',
        "typeof dataValues[perfilSelected].hasOwnProperty('KEY_USER')",
        "Object.prototype.hasOwnProperty.call(dataValues[perfilSelected], 'KEY_USER')",
    )
    patch(
        out, 'js/init.js',
        "localStorage.setItem('configBasePro_atividades', JSON.stringify({URL_API: perfil.URL_API, KEY_USER: perfil.KEY_USER, CLIENT_ID: perfil.CLIENT_ID}));",
        "localStorage.setItem('configBasePro_atividades', JSON.stringify({URL_API: perfil.URL_API, CLIENT_ID: perfil.CLIENT_ID}));",
    )
    patch(
        out, 'js/init_db.js',
        "else if (dataValues[k]['baseTipo'] == 'atividades') { paraPagina.push(dataValues[k]); }",
        "else if (dataValues[k]['baseTipo'] == 'atividades') { var bp = dataValues[k]; paraPagina.push({baseName: bp.baseName, baseTipo: bp.baseTipo, conexaoTipo: bp.conexaoTipo, URL_API: bp.URL_API, CLIENT_ID: bp.CLIENT_ID}); }",
    )
    patch(
        out, 'js/init_db.js',
        "            params[pair[0]] = decodeURIComponent(pair[1]);",
        "            try { params[pair[0]] = decodeURIComponent(pair[1] || ''); } catch (e) { params[pair[0]] = pair[1] || ''; }",
    )
    patch(
        out, 'js/init_db.js',
        "                        console.log({URL_API: newItem.url, KEY_USER: newItem.token});\n",
        "",
    )
    patch(
        out, 'js/init_db.js',
        "function loadScriptProDB() {\n"
        "    observeAcaoPro();\n"
        "    ouvirListasSeiPro();\n"
        "    changeBasePro();",
        "function loadScriptProDB() {\n"
        "    // observeAcaoPro() e changeBasePro() desativadas por segurança (evitam alteração de storage via DOM/URL).\n"
        "    ouvirListasSeiPro();",
    )
    patch(
        out, 'js/init_db.js',
        "        if (ev.source !== window || !ev.data || typeof ev.data.seiProListas !== 'object' || ev.data.seiProListas === null) return;",
        "        if (ev.source !== window || ev.origin !== window.location.origin || !ev.data || typeof ev.data.seiProListas !== 'object' || ev.data.seiProListas === null) return;",
    )
    patch(
        out, 'js/init_db.js',
        "        chrome.storage.local.get({ listasSei: {} }, function (items) {\n"
        "            var listas = (items.listasSei && typeof items.listasSei === 'object') ? items.listasSei : {};\n"
        "            listas[host] = { hipoteses: hipoteses, atualizadoEm: Date.now() };\n"
        "            chrome.storage.local.set({ listasSei: listas });\n"
        "        });",
        "        if (typeof chrome === 'undefined' || !chrome.runtime || !chrome.runtime.id || !chrome.storage || !chrome.storage.local) return;\n"
        "        try {\n"
        "            chrome.storage.local.get({ listasSei: {} }, function (items) {\n"
        "                if ((chrome.runtime && chrome.runtime.lastError) || !items) return;\n"
        "                var listas = (items.listasSei && typeof items.listasSei === 'object') ? items.listasSei : {};\n"
        "                listas[host] = { hipoteses: hipoteses, atualizadoEm: Date.now() };\n"
        "                try {\n"
        "                    chrome.storage.local.set({ listasSei: listas }, function () {\n"
        "                        if (chrome.runtime) void chrome.runtime.lastError;\n"
        "                    });\n"
        "                } catch (e) {}\n"
        "            });\n"
        "        } catch (e) {}",
    )
    # Remove new Function() (MV3 CSP) e impede sobrescrita de String.prototype pelo CSSJSON (upstream d455deb5).
    patch(
        out, 'js/sei-functions-pro.js',
        "function forceOnLoadBodyPage() {\n"
        "    var onload = new Function($('body').attr('onload'));\n"
        "    if (typeof $().resizable !== 'undefined' && !$('.sparkling-modal-frame').length) onload();\n"
        "}",
        "function forceOnLoadBodyPage() {\n"
        "    if (typeof $().resizable !== 'undefined' && !$('.sparkling-modal-frame').length) {\n"
        "        if (document.body && typeof document.body.onload === 'function') document.body.onload.call(document.body);\n"
        "        else if (typeof window.inicializar === 'function') window.inicializar();\n"
        "    }\n"
        "}",
    )
    patch(
        out, 'js/sei-functions-pro.js',
        'e.init=function(){String.prototype.trim=function(){return this.replace(/^\\s+|\\s+$/g,"")},String.prototype.repeat=function(e){return new Array(1+e).join(this)}},e.init();',
        'e.init=function(){},e.init();',
    )
    patch(
        out, 'js/sei-pro.js',
        "function forceOnLoadBody() {\n"
        "    var onload = new Function($('body').attr('onload'));\n"
        "    if (typeof isNewSEI !== 'undefined' && isNewSEI && typeof $.modalLink === 'undefined' && !$('.sparkling-modal-frame').length) {\n"
        "        $.get($('script[src*=\"jquery.modalLink\"]').attr('src'), function(){\n"
        "            onload();\n"
        "        });\n"
        "    } else {\n"
        "        onload();\n"
        "    }\n"
        "}",
        "function forceOnLoadBody() {\n"
        "    var executarOnload = function () {\n"
        "        if (document.body && typeof document.body.onload === 'function') document.body.onload.call(document.body);\n"
        "        else if (typeof window.inicializar === 'function') window.inicializar();\n"
        "    };\n"
        "    if (typeof isNewSEI !== 'undefined' && isNewSEI && typeof $.modalLink === 'undefined' && !$('.sparkling-modal-frame').length) {\n"
        "        $.get($('script[src*=\"jquery.modalLink\"]').attr('src'), function(){\n"
        "            executarOnload();\n"
        "        });\n"
        "    } else {\n"
        "        // Upstream d163b408: impede reabrir o aviso de novidades do login pela segunda vez.\n"
        "        var abrirModalOriginal = window.infraAbrirJanelaModal;\n"
        "        if (typeof abrirModalOriginal === 'function') window.infraAbrirJanelaModal = function(){ return false; };\n"
        "        try {\n"
        "            executarOnload();\n"
        "        } finally {\n"
        "            if (typeof abrirModalOriginal === 'function') window.infraAbrirJanelaModal = abrirModalOriginal;\n"
        "        }\n"
        "    }\n"
        "}",
    )
    patch(
        out, 'js/sei-pro.js',
        "        return '<div style=\"font-size: 9pt; background: #f2f2f2; border-radius: 5px; padding: 6px 8px; margin: 6px 0;\">'+\n"
        "               '   <i class=\"fas fa-folder cinzaColor\" style=\"margin-right: 5px;\"></i>'+v.processo+\n"
        "               '   <span style=\"background: #fff0f0; display: block; margin-top: 4px; padding: 3px 5px; border-radius: 5px; color: #f54040;\">'+v.motivo+'</span>'+\n"
        "               '</div>';",
        "        return '<div style=\"font-size: 9pt; background: var(--spro-fundo-2, #f2f2f2); color: var(--spro-texto, #1b1f24); border-radius: 5px; padding: 6px 8px; margin: 6px 0;\">'+\n"
        "               '   <i class=\"fas fa-folder cinzaColor\" style=\"margin-right: 5px;\"></i>'+v.processo+\n"
        "               '   <span style=\"background: var(--spro-fundo, #fff0f0); display: block; margin-top: 4px; padding: 3px 5px; border-radius: 5px; color: var(--spro-perigo, #b42318);\">'+v.motivo+'</span>'+\n"
        "               '</div>';",
    )
    # Impede que !important do sei-pro.css sobrescreva cores do Estilo Avançado (WCAG AA).
    patch(
        out, 'css/sei-pro.css',
        ".newSEI table.infraTable tr > th.infraTh.tablesorter-header {\n"
        "    background-color: var(--color-primary-default) !important;\n"
        "}\n"
        ".newSEI .tabelaControle th.tablesorter-header:first-child .tablesorter-header-inner {\n"
        "    display: table;\n"
        "}\n"
        ".newSEI table.infraTable tr > th.infraTh.tablesorter-header .tablesorter-header-inner {\n"
        "    color: var(--color-secondary-03) !important;\n"
        "}\n"
        ".newSEI .tabelaControle .infraTrClara.infraTrMarcada .addControlePrazo i,\n"
        ".newSEI .tabelaControle .infraTrClara.infraTrMarcada .addControlePrazo span {\n"
        "    color: var(--pure-0) !important;\n"
        "}",
        "html:not([data-spro-tema-ativo]) .newSEI table.infraTable tr > th.infraTh.tablesorter-header {\n"
        "    background-color: var(--color-primary-default) !important;\n"
        "}\n"
        ".newSEI .tabelaControle th.tablesorter-header:first-child .tablesorter-header-inner {\n"
        "    display: table;\n"
        "}\n"
        "html:not([data-spro-tema-ativo]) .newSEI table.infraTable tr > th.infraTh.tablesorter-header .tablesorter-header-inner {\n"
        "    color: var(--color-secondary-03) !important;\n"
        "}\n"
        "html:not([data-spro-tema-ativo]) .newSEI .tabelaControle .infraTrClara.infraTrMarcada .addControlePrazo i,\n"
        "html:not([data-spro-tema-ativo]) .newSEI .tabelaControle .infraTrClara.infraTrMarcada .addControlePrazo span {\n"
        "    color: var(--pure-0) !important;\n"
        "}",
    )
    patch(
        out, 'css/sei-pro.css',
        ".newSEI .botaoSEI.iconReaberturaPro i,\n"
        ".newSEI .botaoSEI.iconPro_Observe i {\n"
        "    color: var(--color-primary-default) !important;\n"
        "    font-size: 2.5em !important;\n"
        "}",
        ".newSEI .botaoSEI.iconReaberturaPro i,\n"
        ".newSEI .botaoSEI.iconPro_Observe i {\n"
        "    font-size: 2.5em !important;\n"
        "}\n"
        "html:not([data-spro-tema-ativo]) .newSEI .botaoSEI.iconReaberturaPro i,\n"
        "html:not([data-spro-tema-ativo]) .newSEI .botaoSEI.iconPro_Observe i {\n"
        "    color: var(--color-primary-default) !important;\n"
        "}",
    )
    patch(
        out, 'css/sei-pro.css',
        ".linkDialog {\n"
        "\tcursor: pointer !important; \n"
        "\ttext-decoration: underline !important; \n"
        "\tcolor: blue !important;\n"
        "}",
        ".linkDialog {\n"
        "\tcursor: pointer !important; \n"
        "\ttext-decoration: underline !important; \n"
        "}\n"
        "html:not([data-spro-tema-ativo]) .linkDialog {\n"
        "\tcolor: blue !important;\n"
        "}",
    )
    patch(
        out, 'css/sei-pro.css',
        "span.bLink,\n"
        "i.bLink,\n"
        "a.bLink {\n"
        "    color: #00c !important;\n"
        "}",
        "html:not([data-spro-tema-ativo]) span.bLink,\n"
        "html:not([data-spro-tema-ativo]) i.bLink,\n"
        "html:not([data-spro-tema-ativo]) a.bLink {\n"
        "    color: #00c !important;\n"
        "}",
    )
    patch(
        out, 'css/sei-pro.css',
        ".tablesorter-default thead .headerSortUp,\n"
        "table.infraTable tr > th.infraTh.headerSortUp,\n"
        ".tablesorter-default thead .tablesorter-headerAsc,\n"
        "table.infraTable tr > th.infraTh.tablesorter-headerAsc,\n"
        ".tablesorter-default thead .tablesorter-headerSortUp,\n"
        "table.infraTable tr > th.infraTh.tablesorter-headerSortUp {\n"
        "    background-image: url('data:image/gif;base64,R0lGODlhFQAEAIAAACMtMP///yH5BAEAAAEALAAAAAAVAAQAAAINjI8Bya2wnINUMopZAQA7');\n"
        "    background-color: #ddebef !important;\n"
        "    border-radius: 5px;\n"
        "}\n"
        ".tablesorter-default thead .headerSortDown,\n"
        "table.infraTable tr > th.infraTh.headerSortDown,\n"
        ".tablesorter-default thead .tablesorter-headerDesc,\n"
        "table.infraTable tr > th.infraTh.tablesorter-headerDesc,\n"
        ".tablesorter-default thead .tablesorter-headerSortDown,\n"
        "table.infraTable tr > th.infraTh.tablesorter-headerSortDown {\n"
        "    background-image: url('data:image/gif;base64,R0lGODlhFQAEAIAAACMtMP///yH5BAEAAAEALAAAAAAVAAQAAAINjB+gC+jP2ptn0WskLQA7');\n"
        "    background-color: #ddebef !important;\n"
        "    border-radius: 5px;\n"
        "}\n"
        ".newSEI #panelHomePro table.infraTable.tabelaControle.tablesorter-default thead th.infraTh.tablesorter-headerAsc,\n"
        ".newSEI #panelHomePro table.infraTable.tabelaControle.tablesorter-default thead th.infraTh.tablesorter-headerDesc {\n"
        "    background-color: var(--blue-40) !important;\n"
        "}",
        ".tablesorter-default thead .headerSortUp,\n"
        "table.infraTable tr > th.infraTh.headerSortUp,\n"
        ".tablesorter-default thead .tablesorter-headerAsc,\n"
        "table.infraTable tr > th.infraTh.tablesorter-headerAsc,\n"
        ".tablesorter-default thead .tablesorter-headerSortUp,\n"
        "table.infraTable tr > th.infraTh.tablesorter-headerSortUp {\n"
        "    background-image: url('data:image/gif;base64,R0lGODlhFQAEAIAAACMtMP///yH5BAEAAAEALAAAAAAVAAQAAAINjI8Bya2wnINUMopZAQA7');\n"
        "    border-radius: 5px;\n"
        "}\n"
        ".tablesorter-default thead .headerSortDown,\n"
        "table.infraTable tr > th.infraTh.headerSortDown,\n"
        ".tablesorter-default thead .tablesorter-headerDesc,\n"
        "table.infraTable tr > th.infraTh.tablesorter-headerDesc,\n"
        ".tablesorter-default thead .tablesorter-headerSortDown,\n"
        "table.infraTable tr > th.infraTh.tablesorter-headerSortDown {\n"
        "    background-image: url('data:image/gif;base64,R0lGODlhFQAEAIAAACMtMP///yH5BAEAAAEALAAAAAAVAAQAAAINjB+gC+jP2ptn0WskLQA7');\n"
        "    border-radius: 5px;\n"
        "}\n"
        "html:not([data-spro-tema-ativo]) .tablesorter-default thead .headerSortUp,\n"
        "html:not([data-spro-tema-ativo]) table.infraTable tr > th.infraTh.headerSortUp,\n"
        "html:not([data-spro-tema-ativo]) .tablesorter-default thead .tablesorter-headerAsc,\n"
        "html:not([data-spro-tema-ativo]) table.infraTable tr > th.infraTh.tablesorter-headerAsc,\n"
        "html:not([data-spro-tema-ativo]) .tablesorter-default thead .tablesorter-headerSortUp,\n"
        "html:not([data-spro-tema-ativo]) table.infraTable tr > th.infraTh.tablesorter-headerSortUp,\n"
        "html:not([data-spro-tema-ativo]) .tablesorter-default thead .headerSortDown,\n"
        "html:not([data-spro-tema-ativo]) table.infraTable tr > th.infraTh.headerSortDown,\n"
        "html:not([data-spro-tema-ativo]) .tablesorter-default thead .tablesorter-headerDesc,\n"
        "html:not([data-spro-tema-ativo]) table.infraTable tr > th.infraTh.tablesorter-headerDesc,\n"
        "html:not([data-spro-tema-ativo]) .tablesorter-default thead .tablesorter-headerSortDown,\n"
        "html:not([data-spro-tema-ativo]) table.infraTable tr > th.infraTh.tablesorter-headerSortDown {\n"
        "    background-color: #ddebef !important;\n"
        "}\n"
        "html:not([data-spro-tema-ativo]) .newSEI #panelHomePro table.infraTable.tabelaControle.tablesorter-default thead th.infraTh.tablesorter-headerAsc,\n"
        "html:not([data-spro-tema-ativo]) .newSEI #panelHomePro table.infraTable.tabelaControle.tablesorter-default thead th.infraTh.tablesorter-headerDesc {\n"
        "    background-color: var(--blue-40) !important;\n"
        "}",
    )
    patch(
        out, 'css/sei-pro.css',
        ".tabelaControle.tablesorter-default .header,\n"
        ".tabelaControle.tablesorter-default .tablesorter-header,\n"
        ".tabelaControle.tablesorter-default thead .headerSortDown,\n"
        ".tabelaControle.tablesorter-default thead .tablesorter-headerDesc,\n"
        ".tabelaControle.tablesorter-default thead .tablesorter-headerSortDown,\n"
        ".tabelaControle.tablesorter-header.sorter-false,\n"
        ".tableAtividades.tablesorter-default .header,\n"
        ".tableAtividades.tablesorter-default .tablesorter-header,\n"
        ".tableAtividades.tablesorter-default thead .headerSortDown,\n"
        ".tableAtividades.tablesorter-default thead .tablesorter-headerDesc,\n"
        ".tableAtividades.tablesorter-default thead .tablesorter-headerSortDown,\n"
        ".tableAtividades.tablesorter-header.sorter-false {\n"
        "    background-color: #DFDFDC !important;\n"
        "    border: none !important;\n"
        "    border-radius: 0 !important;\n"
        "}",
        ".tabelaControle.tablesorter-default .header,\n"
        ".tabelaControle.tablesorter-default .tablesorter-header,\n"
        ".tabelaControle.tablesorter-default thead .headerSortDown,\n"
        ".tabelaControle.tablesorter-default thead .tablesorter-headerDesc,\n"
        ".tabelaControle.tablesorter-default thead .tablesorter-headerSortDown,\n"
        ".tabelaControle.tablesorter-header.sorter-false,\n"
        ".tableAtividades.tablesorter-default .header,\n"
        ".tableAtividades.tablesorter-default .tablesorter-header,\n"
        ".tableAtividades.tablesorter-default thead .headerSortDown,\n"
        ".tableAtividades.tablesorter-default thead .tablesorter-headerDesc,\n"
        ".tableAtividades.tablesorter-default thead .tablesorter-headerSortDown,\n"
        ".tableAtividades.tablesorter-header.sorter-false {\n"
        "    border: none !important;\n"
        "    border-radius: 0 !important;\n"
        "}\n"
        "html:not([data-spro-tema-ativo]) .tabelaControle.tablesorter-default .header,\n"
        "html:not([data-spro-tema-ativo]) .tabelaControle.tablesorter-default .tablesorter-header,\n"
        "html:not([data-spro-tema-ativo]) .tabelaControle.tablesorter-default thead .headerSortDown,\n"
        "html:not([data-spro-tema-ativo]) .tabelaControle.tablesorter-default thead .tablesorter-headerDesc,\n"
        "html:not([data-spro-tema-ativo]) .tabelaControle.tablesorter-default thead .tablesorter-headerSortDown,\n"
        "html:not([data-spro-tema-ativo]) .tabelaControle.tablesorter-header.sorter-false,\n"
        "html:not([data-spro-tema-ativo]) .tableAtividades.tablesorter-default .header,\n"
        "html:not([data-spro-tema-ativo]) .tableAtividades.tablesorter-default .tablesorter-header,\n"
        "html:not([data-spro-tema-ativo]) .tableAtividades.tablesorter-default thead .headerSortDown,\n"
        "html:not([data-spro-tema-ativo]) .tableAtividades.tablesorter-default thead .tablesorter-headerDesc,\n"
        "html:not([data-spro-tema-ativo]) .tableAtividades.tablesorter-default thead .tablesorter-headerSortDown,\n"
        "html:not([data-spro-tema-ativo]) .tableAtividades.tablesorter-header.sorter-false {\n"
        "    background-color: #DFDFDC !important;\n"
        "}",
    )
    patch(
        out, 'css/sei-pro.css',
        ".tabelaControle .tablesorter-header-inner,\n"
        "#tabelaAtivPanel table.tableAtividades .tablesorter-header-inner,\n"
        "#boxHistory table.tableAtividades .tablesorter-header-inner,\n"
        "#tableAfastamentoPanel table.tableAtividades .tablesorter-header-inner,\n"
        "#tableRelatorioPanel table.tableAtividades .tablesorter-header-inner,\n"
        "#tabsPanelConfig table.tableAtividades .tablesorter-header-inner {\n"
        "    color: #000 !important;\n"
        "    font-weight: bold !important;\n"
        "    text-align: center !important;\n"
        "    padding: 0 20px 0 0;\n"
        "}",
        ".tabelaControle .tablesorter-header-inner,\n"
        "#tabelaAtivPanel table.tableAtividades .tablesorter-header-inner,\n"
        "#boxHistory table.tableAtividades .tablesorter-header-inner,\n"
        "#tableAfastamentoPanel table.tableAtividades .tablesorter-header-inner,\n"
        "#tableRelatorioPanel table.tableAtividades .tablesorter-header-inner,\n"
        "#tabsPanelConfig table.tableAtividades .tablesorter-header-inner {\n"
        "    font-weight: bold !important;\n"
        "    text-align: center !important;\n"
        "    padding: 0 20px 0 0;\n"
        "}\n"
        "html:not([data-spro-tema-ativo]) .tabelaControle .tablesorter-header-inner,\n"
        "html:not([data-spro-tema-ativo]) #tabelaAtivPanel table.tableAtividades .tablesorter-header-inner,\n"
        "html:not([data-spro-tema-ativo]) #boxHistory table.tableAtividades .tablesorter-header-inner,\n"
        "html:not([data-spro-tema-ativo]) #tableAfastamentoPanel table.tableAtividades .tablesorter-header-inner,\n"
        "html:not([data-spro-tema-ativo]) #tableRelatorioPanel table.tableAtividades .tablesorter-header-inner,\n"
        "html:not([data-spro-tema-ativo]) #tabsPanelConfig table.tableAtividades .tablesorter-header-inner {\n"
        "    color: #000 !important;\n"
        "}",
    )
    patch(
        out, 'css/sei-pro.css',
        "table.tabelaControle.tablesorter-default thead .tablesorter-headerDesc,\n"
        "table.tabelaControle.tablesorter-default thead .tablesorter-headerAsc,\n"
        "#frmProcedimentoControlar div.infraAreaTabela .tablesorter-default thead .tablesorter-headerDesc,\n"
        "#frmProcedimentoControlar div.infraAreaTabela .tablesorter-default thead .tablesorter-headerAsc,\n"
        "#tabelaAtivPanel .tableAtividades.tablesorter-default thead .tablesorter-headerDesc,\n"
        "#tabelaAtivPanel .tableAtividades.tablesorter-default thead .tablesorter-headerAsc {\n"
        "    background-color: #ccc !important;\n"
        "}",
        "html:not([data-spro-tema-ativo]) table.tabelaControle.tablesorter-default thead .tablesorter-headerDesc,\n"
        "html:not([data-spro-tema-ativo]) table.tabelaControle.tablesorter-default thead .tablesorter-headerAsc,\n"
        "html:not([data-spro-tema-ativo]) #frmProcedimentoControlar div.infraAreaTabela .tablesorter-default thead .tablesorter-headerDesc,\n"
        "html:not([data-spro-tema-ativo]) #frmProcedimentoControlar div.infraAreaTabela .tablesorter-default thead .tablesorter-headerAsc,\n"
        "html:not([data-spro-tema-ativo]) #tabelaAtivPanel .tableAtividades.tablesorter-default thead .tablesorter-headerDesc,\n"
        "html:not([data-spro-tema-ativo]) #tabelaAtivPanel .tableAtividades.tablesorter-default thead .tablesorter-headerAsc {\n"
        "    background-color: #ccc !important;\n"
        "}",
    )
    patch(
        out, 'css/sei-pro.css',
        "a.newLink.filterIfraTable.newLink_active,\n"
        "a.newLink.filterTableProcessos.newLink_active {\n"
        "    background: #dde3e3 !important;\n"
        "}\n"
        "a.newLink.filterIfraTable.newLink_active i,\n"
        "a.newLink.filterTableProcessos.newLink_active i {\n"
        "    color: #fff !important;\n"
        "}",
        "html:not([data-spro-tema-ativo]) a.newLink.filterIfraTable.newLink_active,\n"
        "html:not([data-spro-tema-ativo]) a.newLink.filterTableProcessos.newLink_active {\n"
        "    background: #dde3e3 !important;\n"
        "}\n"
        "html:not([data-spro-tema-ativo]) a.newLink.filterIfraTable.newLink_active i,\n"
        "html:not([data-spro-tema-ativo]) a.newLink.filterTableProcessos.newLink_active i {\n"
        "    color: #fff !important;\n"
        "}",
    )
    patch(
        out, 'css/sei-pro.css',
        ".chosen-container.chosen-container-multi li.search-choice {\n"
        "    background: #f4f5f5 !important;\n"
        "    border-color: #ccc !important;\n"
        "}",
        "html:not([data-spro-tema-ativo]) .chosen-container.chosen-container-multi li.search-choice {\n"
        "    background: #f4f5f5 !important;\n"
        "    border-color: #ccc !important;\n"
        "}",
    )
    patch(
        out, 'css/sei-pro.css',
        "tr .newLink.followLinkTr:hover i,\n"
        ".txt_cinza,\n"
        "tr .newLink.followLinkTr:hover {\n"
        "    color: #666 !important;\n"
        "}",
        "html:not([data-spro-tema-ativo]) tr .newLink.followLinkTr:hover i,\n"
        "html:not([data-spro-tema-ativo]) .txt_cinza,\n"
        "html:not([data-spro-tema-ativo]) tr .newLink.followLinkTr:hover {\n"
        "    color: #666 !important;\n"
        "}",
    )
    patch(
        out, 'css/sei-pro.css',
        ".chosen-container.chosen-container-multi ul.chosen-choices {\n"
        "    border-radius: 5px !important;\n"
        "    border-color: #cccccc !important;\n"
        "    background: transparent !important;\n"
        "}",
        ".chosen-container.chosen-container-multi ul.chosen-choices {\n"
        "    border-radius: 5px !important;\n"
        "}\n"
        "html:not([data-spro-tema-ativo]) .chosen-container.chosen-container-multi ul.chosen-choices {\n"
        "    border-color: #cccccc !important;\n"
        "    background: transparent !important;\n"
        "}",
    )
    patch(
        out, 'css/sei-pro.css',
        ".chosen-container .chosen-results li.disabled-result {\n"
        "    color: #a2a2a2 !important;\n"
        "}",
        "html:not([data-spro-tema-ativo]) .chosen-container .chosen-results li.disabled-result {\n"
        "    color: #a2a2a2 !important;\n"
        "}",
    )
    patch(
        out, 'css/sei-pro.css',
        ".tableFollow caption.infraCaption,\n"
        ".tableFollow caption.infraCaption a,\n"
        ".tableFollow caption.infraCaption span {\n"
        "    font-size: 1em !important;\n"
        "    color: #666 !important;\n"
        "}\n"
        ".tableFollow th.tituloControle {\n"
        "    background-color: #dfdfdf !important;\n"
        "    font-size: 1.2em;\n"
        "}",
        ".tableFollow caption.infraCaption,\n"
        ".tableFollow caption.infraCaption a,\n"
        ".tableFollow caption.infraCaption span {\n"
        "    font-size: 1em !important;\n"
        "}\n"
        "html:not([data-spro-tema-ativo]) .tableFollow caption.infraCaption,\n"
        "html:not([data-spro-tema-ativo]) .tableFollow caption.infraCaption a,\n"
        "html:not([data-spro-tema-ativo]) .tableFollow caption.infraCaption span {\n"
        "    color: #666 !important;\n"
        "}\n"
        ".tableFollow th.tituloControle {\n"
        "    font-size: 1.2em;\n"
        "}\n"
        "html:not([data-spro-tema-ativo]) .tableFollow th.tituloControle {\n"
        "    background-color: #dfdfdf !important;\n"
        "}",
    )
    patch(
        out, 'css/sei-pro.css',
        ".infraAreaTabela .iconFavoritePro {\n"
        "    color: #999 !important;\n"
        "}",
        "html:not([data-spro-tema-ativo]) .infraAreaTabela .iconFavoritePro {\n"
        "    color: #999 !important;\n"
        "}",
    )
    patch(
        out, 'css/sei-pro.css',
        ".stickDadosArvore .stickNoteDate .dateboxDisplay {\n"
        "    background: #f0d785 !important;\n"
        "    padding: 3px 7px !important;\n"
        "}",
        ".stickDadosArvore .stickNoteDate .dateboxDisplay {\n"
        "    padding: 3px 7px !important;\n"
        "}\n"
        "html:not([data-spro-tema-ativo]) .stickDadosArvore .stickNoteDate .dateboxDisplay {\n"
        "    background: #f0d785 !important;\n"
        "}",
    )
    for name in ('sei-functions-pro.js', 'sei-pro.js', 'sei-pro-arvore.js',
                 'sei-pro-atividades.js', 'sei-pro-projetos.js', 'modules/editor/citacao.js'):
        path = out / 'js' / name
        write(path, path.read_text(encoding='utf-8').replace('$.isArray(', 'Array.isArray('))
    atividades = out / 'js' / 'sei-pro-atividades.js'
    ativ_txt = atividades.read_text(encoding='utf-8')
    if ativ_txt.count('validation: $.isNumeric,') != 7:
        raise ValueError(f"Contagem inesperada de $.isNumeric em sei-pro-atividades.js: {ativ_txt.count('validation: $.isNumeric,')}")
    write(atividades, ativ_txt.replace(
        'validation: $.isNumeric,',
        'validation: function (v) { return (typeof v === "number" || typeof v === "string") && !isNaN(v - parseFloat(v)); },',
    ))
    patch(
        out, 'js/sei-pro-all.js',
        "    $(typeof isNewSEI !== 'undefined' && isNewSEI && localStorage.getItem('seiSlim') ? '#divInfraBarraSistemaPadraoD' : '#divInfraBarraSistemaD').prepend(htmlDarkMode);",
        "    if (!estilo2) $(typeof isNewSEI !== 'undefined' && isNewSEI && localStorage.getItem('seiSlim') ? '#divInfraBarraSistemaPadraoD' : '#divInfraBarraSistemaD').prepend(htmlDarkMode);",
    )
    patch(
        out, 'js/sei-pro-all.js',
        "        if (sessionStorageRestorePro('seiSlim_openBox')) { \n"
        "            openStyleBoxSlimPro();\n"
        "        }\n"
        "        if (getOptionsPro('colorSlimPro')) {\n"
        "            setColorSlimPro(getOptionsPro('colorSlimPro'));\n"
        "        }",
        "        if (!document.documentElement.hasAttribute('data-spro-estilo2')) {\n"
        "            if (sessionStorageRestorePro('seiSlim_openBox')) { \n"
        "                openStyleBoxSlimPro();\n"
        "            }\n"
        "            if (getOptionsPro('colorSlimPro')) {\n"
        "                setColorSlimPro(getOptionsPro('colorSlimPro'));\n"
        "            }\n"
        "        }",
    )
    patch(out, 'js/sei-legis.js', '$.isNumeric(textSearch[0].toString().charAt(0))',
          r'/^\d$/.test(textSearch[0].toString().charAt(0))')
    patch(out, 'js/sei-functions-pro.js', '$.trim(lines[i])', 'String(lines[i] ?? "").trim()')
    # No SEI 5.0.6, o campo Nome na Árvore divide a linha com o Número.
    patch(out, 'js/sei-functions-pro.js', """find('#txtNumero').css('width','46%')""",
          """find('#txtNumero').css('width', ifrVisualizacao.find('#txtNomeArvore').length ? '' : '46%')""")
    for old, new in [
        ("$.trim(num || '')", "String(num || '').trim()"),
        ("$.trim(motivo || '')", "String(motivo || '').trim()"),
        ('$.trim(lerHtmlPro(\'<div>\' + String(texto).replace(/<[^>]*>/g, \' \') + \'</div>\').text())',
         'lerHtmlPro(\'<div>\' + String(texto).replace(/<[^>]*>/g, \' \') + \'</div>\').text().trim()'),
    ]:
        patch(out, 'js/sei-pro.js', old, new)
    # Manutencao seletiva do envio em lote (upstream 3.9.6): preservar o legado municipal.
    patch(out, 'js/sei-pro.js',
          "function getNewTabProcesso() { \n    if (verifyConfigValue('reaberturaprogramada')) initNewBtnHome();\n\n    var iconLabel = localStorage.getItem('iconLabel');\n    var iconBoxSlim = localStorage.getItem('seiSlim');\n    var observerTableControle = new MutationObserver(function(mutations) {\n        var _this = $(mutations[0].target);\n        var _parent = _this.closest('table');\n        if (_parent.find('tr.infraTrMarcada').length > 0) {\n            $(`${divComandos}${infraBarraComandos}`).find('.iconPro_Observe').removeClass('botaoSEI_hide');\n            removeDuplicateValue('#hdnRecebidosItensSelecionados');\n            removeDuplicateValue('#hdnGeradosItensSelecionados');\n        } else {\n            $(`${divComandos}${infraBarraComandos}`).find('.iconPro_Observe').addClass('botaoSEI_hide');\n        }\n    });\n    setTimeout(function(){ \n        $('#tblProcessosRecebidos, #tblProcessosGerados, #tblProcessosDetalhado').find('tbody tr').each(function(){\n            observerTableControle.observe(this, {\n                    attributes: true\n            });\n        });\n        ",
          "// A visibilidade das acoes em lote segue as caixas marcadas de todas as tabelas,\n // e nao a classe visual da linha sob o mouse.\nvar observerBotoesMarcadosPro = null;\nvar timerBotoesMarcadosPro = null;\nvar tabelasBotoesMarcadosPro = '#tblProcessosRecebidos, #tblProcessosGerados, #tblProcessosDetalhado';\nfunction atualizarBotoesMarcadosPro() {\n    var marcados = $(tabelasBotoesMarcadosPro).find('tbody '+getElemCheckboxPro()+':checked').length > 0;\n    var botoes = $(`${divComandos}${infraBarraComandos}`).find('.iconPro_Observe');\n    botoes.toggleClass('botaoSEI_hide', !marcados);\n    if (marcados) {\n        removeDuplicateValue('#hdnRecebidosItensSelecionados');\n        removeDuplicateValue('#hdnGeradosItensSelecionados');\n        removeDuplicateValue('#hdnDetalhadoItensSelecionados');\n    }\n}\nfunction agendarBotoesMarcadosPro() {\n    if (timerBotoesMarcadosPro !== null) return;\n    timerBotoesMarcadosPro = setTimeout(function(){\n        timerBotoesMarcadosPro = null;\n        atualizarBotoesMarcadosPro();\n    }, 0);\n}\nfunction ligarBotoesMarcadosPro() {\n    $(document).off('.sproBotoesMarcados').on('click.sproBotoesMarcados change.sproBotoesMarcados', tabelasBotoesMarcadosPro, agendarBotoesMarcadosPro);\n    if (observerBotoesMarcadosPro) observerBotoesMarcadosPro.disconnect();\n    observerBotoesMarcadosPro = new MutationObserver(agendarBotoesMarcadosPro);\n    $(tabelasBotoesMarcadosPro).each(function(){\n        observerBotoesMarcadosPro.observe(this, {\n            childList: true, subtree: true, attributes: true, attributeFilter: ['class','checked']\n        });\n    });\n    atualizarBotoesMarcadosPro();\n}\nfunction getNewTabProcesso() {\n    if (verifyConfigValue('reaberturaprogramada')) initNewBtnHome();\n\n    var iconLabel = localStorage.getItem('iconLabel');\n    var iconBoxSlim = localStorage.getItem('seiSlim');\n    setTimeout(function(){\n        ")
    patch(out, 'js/sei-pro.js',
          "htmlPro(_this, htmlBtn, 'append');\n        });\n    }, 500);\n}\n",
          "htmlPro(_this, htmlBtn, 'append');\n        });\n        ligarBotoesMarcadosPro();\n    }, 500);\n}\n")
    patch(out, 'js/sei-pro.js',
          "var uploadProcessCargaSeq = 0;\n\nfunction initUploadFilesInProcess() {",
          "var uploadProcessCargaSeq = 0;\nvar uploadProcessArvoreTimer = null;\n\nfunction limparEsperaUploadArvorePro() {\n    if (uploadProcessArvoreTimer !== null) clearTimeout(uploadProcessArvoreTimer);\n    uploadProcessArvoreTimer = null;\n}\nfunction initUploadFilesInProcess() {")
    patch(out, 'js/sei-pro.js',
          "    uploadProcessTentativasArvore = 0;\n    var seqCarga = ++uploadProcessCargaSeq;\n    $('#frmCheckerProcessoPro').attr('src', url).unbind().on('load', function(){\n        iniciarUploadArvoreProcessoPro(load_upload, seqCarga);\n    });",
          "    limparEsperaUploadArvorePro();\n    uploadProcessTentativasArvore = 0;\n    var seqCarga = ++uploadProcessCargaSeq;\n    $('#frmCheckerProcessoPro').off('load.sproUpload').on('load.sproUpload', function(){\n        iniciarUploadArvoreProcessoPro(load_upload, seqCarga);\n    }).attr('src', url);")
    patch(out, 'js/sei-pro.js',
          "    if (seqCarga !== uploadProcessCargaSeq || uploadProcessCargaIniciada === seqCarga) return;\n\n    var ifrArvore = $('#frmCheckerProcessoPro').contents().find('#ifrArvore');\n    var janelaArvore = (ifrArvore.length && ifrArvore[0].contentWindow) ? ifrArvore[0].contentWindow : false;\n\n    if (!janelaArvore || typeof janelaArvore.sendUploadArvore !== 'function') {",
          "    if (seqCarga !== uploadProcessCargaSeq || uploadProcessCargaIniciada === seqCarga || uploadProcessArvoreTimer !== null) return;\n\n    var ifrArvore = $('#frmCheckerProcessoPro').contents().find('#ifrArvore');\n    var janelaArvore = (ifrArvore.length && ifrArvore[0].contentWindow) ? ifrArvore[0].contentWindow : false;\n    // A funcao pode existir antes da lista de acoes da arvore ficar disponivel.\n    var linksLidos = janelaArvore && Array.isArray(janelaArvore.arrayLinksArvore) && janelaArvore.arrayLinksArvore.length > 0;\n\n    if (!janelaArvore || typeof janelaArvore.sendUploadArvore !== 'function' || !linksLidos) {")
    patch(out, 'js/sei-pro.js',
          "        if (uploadProcessTentativasArvore > 40) {\n            $(divComandos+' .iconUpload_new').removeClass('iconLoading');",
          "        if (uploadProcessTentativasArvore > 40) {\n            uploadProcessCargaIniciada = seqCarga;\n            $(divComandos+' .iconUpload_new').removeClass('iconLoading');")
    patch(out, 'js/sei-pro.js',
          "        setTimeout(function(){ iniciarUploadArvoreProcessoPro(load_upload, seqCarga) }, 500);",
          "        uploadProcessArvoreTimer = setTimeout(function(){\n            uploadProcessArvoreTimer = null;\n            iniciarUploadArvoreProcessoPro(load_upload, seqCarga);\n        }, 500);")
    patch(out, 'js/sei-pro.js',
          "function removeUploadFilesInProcess() {\n    uploadProcessArquivos = [];",
          "function removeUploadFilesInProcess() {\n    // Invalida tambem uma carga pendente; nao inicia a ferramenta depois de cancelar.\n    ++uploadProcessCargaSeq;\n    limparEsperaUploadArvorePro();\n    $('#frmCheckerProcessoPro').off('load.sproUpload');\n    uploadProcessArquivos = [];")
    patch(out, 'js/sei-pro.js',
          "                valor = (k=='txtNumero') ? parent.encodeURI_toHex(params.paramsForm[k].normalize('NFC')) : valor;                ",
          "                // Ambos os campos chegam escapados de submitUploadArvore; nao escapar duas vezes.\n                valor = (k=='txtNumero' || k=='txtNomeArvore') ? parent.encodeURI_toHex(String(params.paramsForm[k] ?? '').normalize('NFC')) : valor;")
    patch(
        out, 'background.js',
        'iconUrl: browser.runtime.getURL("icons/menu/botpro_icon.svg"),',
        'iconUrl: browser.runtime.getURL("icons/lab/icon-128.png"),',
    )
    patch(
        out, 'background.js',
        '  porta.onDisconnect.addListener(function () {\n'
        '    portasDoAgente = portasDoAgente.filter(function (p) { return p !== porta; });',
        '  porta.onDisconnect.addListener(function () {\n'
        '    void browser.runtime.lastError;\n'
        '    portasDoAgente = portasDoAgente.filter(function (p) { return p !== porta; });',
    )
    patch(
        out, 'background.js',
        'const isChrome = (typeof browser === "undefined"); /* Chrome: */\n'
        'if (isChrome) { var browser = chrome; } /* Chrome: */',
        'const isChrome = (typeof browser === "undefined" || !browser.runtime || typeof browser.runtime.getBrowserInfo !== "function"); /* Chrome 152+ seguro */\n'
        'if (typeof browser === "undefined") { var browser = chrome; }',
    )
    patch(
        out, 'background.js',
        '  function AbrirUrlSeiPro(item) {\n'
        '    // Ao instalar ou atualizar.\n'
        '    item.InstallOrUpdate = true;\n'
        '    browser.storage.local.set(item);',
        '  function AbrirUrlSeiPro(item) {\n'
        '    // Ao instalar ou atualizar.\n'
        '    if (browser.runtime) void browser.runtime.lastError;\n'
        '    item = (item && typeof item === "object") ? item : {};\n'
        '    item.InstallOrUpdate = true;\n'
        '    browser.storage.local.set(item);',
    )
    patch(
        out, 'background.js',
        '  }, function () { /* sem permissao de notificacao: nada a fazer */ });',
        '  }, function () { if (browser.runtime) void browser.runtime.lastError; /* sem permissao de notificacao: nada a fazer */ });',
    )
    patch(
        out, 'background.js',
        '    if (details.reason == "install") {\n'
        '      browser.tabs.create({ url: "https://seipro.app/" });\n'
        '    } else if (item.CheckTypes == undefined || item.CheckTypes.indexOf("hidemsgupdate") == -1) {\n'
        '      browser.tabs.create({ url: "https://seipro.app/pages/HISTORICO.html" + conviteDeAvaliacao(details.previousVersion) });\n'
        '    }',
        '    if (details.reason == "install") {\n'
        '      browser.tabs.create({ url: "https://sei-rio-extensoes.vercel.app/" });\n'
        '    }',
    )
    patch(
        out, 'background.js',
        '  if (msg && msg.tipo === "escolherArquivoEmJanela") { abrirJanelaDeEscolha(msg); return; }\n'
        '  if (!msg || (msg.tipo !== "abrirAgente" && msg.tipo !== "abrirPainel") || !sender || !sender.tab) return;',
        '  if (!(sender && sender.id === browser.runtime.id)) return;\n'
        '  if (msg && msg.tipo === "escolherArquivoEmJanela") { abrirJanelaDeEscolha(msg); return; }\n'
        '  if (!msg || (msg.tipo !== "abrirAgente" && msg.tipo !== "abrirPainel") || !sender.tab) return;',
    )
    patch(
        out, 'background.js',
        '    if (portasDoAgente.length) {\n'
        '      portasDoAgente.forEach(function (p) { p.postMessage({ tipo: "rodarRotinas", rotina: id }); });\n'
        '      return;\n'
        '    }\n'
        '    browser.storage.local.get("agenteIA_rotinas").then(function (v) {\n'
        '      var lista = (v && v.agenteIA_rotinas) || [];\n'
        '      var achadas = lista.filter(function (x) { return x.id === id; });\n'
        '      if (achadas.length && achadas[0].ativa) avisarRotinaPendente(id, achadas[0].nome);\n'
        '    });',
        '    if (portasDoAgente.length) {\n'
        '      portasDoAgente.slice().forEach(function (p) { try { p.postMessage({ tipo: "rodarRotinas", rotina: id }); } catch (e) {} });\n'
        '      return;\n'
        '    }\n'
        '    browser.storage.local.get("agenteIA_rotinas").then(function (v) {\n'
        '      var lista = (v && v.agenteIA_rotinas) || [];\n'
        '      var achadas = lista.filter(function (x) { return x.id === id; });\n'
        '      if (achadas.length && achadas[0].ativa) avisarRotinaPendente(id, achadas[0].nome);\n'
        '    }).catch(function () {});',
    )
    patch(
        out, 'background.js',
        'if (browser.notifications && browser.notifications.onClicked) {\n'
        '  browser.notifications.onClicked.addListener(function (id) {\n'
        '    if (id.indexOf("rotina") !== 0) return;\n'
        '    browser.notifications.clear(id);\n'
        '    gravarAbaDoPainel("agente");\n'
        '    function emAba() { browser.tabs.create({ url: browser.runtime.getURL("html/agente.html") }); }\n'
        '    // O clique na notificacao e gesto do usuario: serve para abrir o painel.\n'
        '    if (typeof chrome !== "undefined" && chrome.sidePanel && chrome.sidePanel.open) {\n'
        '      browser.tabs.query({ active: true, currentWindow: true }).then(function (abas) {\n'
        '        if (abas && abas.length) chrome.sidePanel.open({ tabId: abas[0].id }).catch(emAba);\n'
        '        else emAba();\n'
        '      });\n'
        '    } else if (browser.sidebarAction && browser.sidebarAction.open) {\n'
        '      browser.sidebarAction.open();\n'
        '    } else {\n'
        '      emAba();\n'
        '    }\n'
        '  });\n'
        '}',
        'var cliqueNotificacaoRotinaRegistrado = false;\n'
        'function registrarCliqueNotificacaoRotina() {\n'
        '  if (cliqueNotificacaoRotinaRegistrado || !browser.notifications || !browser.notifications.onClicked) return;\n'
        '  cliqueNotificacaoRotinaRegistrado = true;\n'
        '  browser.notifications.onClicked.addListener(function (id) {\n'
        '    if (typeof id !== "string" || id.indexOf("rotina") !== 0) return;\n'
        '    try { browser.notifications.clear(id); } catch (e) {}\n'
        '    gravarAbaDoPainel("agente");\n'
        '    function emAba() { browser.tabs.create({ url: browser.runtime.getURL("html/agente.html") }); }\n'
        '    if (typeof chrome !== "undefined" && chrome.sidePanel && chrome.sidePanel.open) {\n'
        '      browser.tabs.query({ active: true, currentWindow: true }).then(function (abas) {\n'
        '        if (abas && abas.length) chrome.sidePanel.open({ tabId: abas[0].id }).catch(emAba);\n'
        '        else emAba();\n'
        '      }).catch(emAba);\n'
        '    } else if (browser.sidebarAction && browser.sidebarAction.open) {\n'
        '      browser.sidebarAction.open();\n'
        '    } else {\n'
        '      emAba();\n'
        '    }\n'
        '  });\n'
        '}\n'
        'registrarCliqueNotificacaoRotina();\n'
        'if (browser.permissions && browser.permissions.onAdded) {\n'
        '  browser.permissions.onAdded.addListener(registrarCliqueNotificacaoRotina);\n'
        '}',
    )
    background = out / 'background.js'
    write(background, 'importScripts("js/aviso-atribuicao-bg.js");\n' + background.read_text(encoding='utf-8'))
    # Garantir que o short_name "SEIRIO Plus" preserve os recursos Lab nos scripts legados e links de manual.
    patch(
        out, 'js/sei-functions-pro.js',
        "        if (NAMESPACE_SPRO == 'SEI Pro Lab') {",
        "        if (NAMESPACE_SPRO == 'SEI Pro Lab' || NAMESPACE_SPRO == 'SEIRIO Plus') {",
    )
    patch(
        out, 'js/sei-pro-all.js',
        "    if (typeof NAMESPACE_SPRO !== 'undefined' && NAMESPACE_SPRO != 'SEI Pro Lab') {",
        "    if (typeof NAMESPACE_SPRO !== 'undefined' && NAMESPACE_SPRO != 'SEI Pro Lab' && NAMESPACE_SPRO != 'SEIRIO Plus') {",
    )
    patch(
        out, 'js/sei-pro.js',
        "        if (NAMESPACE_SPRO == 'SEI Pro Lab') initTrancadoPro();",
        "        if (NAMESPACE_SPRO == 'SEI Pro Lab' || NAMESPACE_SPRO == 'SEIRIO Plus') initTrancadoPro();",
    )
    arvore_js = out / 'js/sei-pro-arvore.js'
    arvore_txt = arvore_js.read_text(encoding='utf-8')
    if arvore_txt.count("parent.NAMESPACE_SPRO == 'SEI Pro Lab'") != 4:
        raise ValueError('Ocorrências esperadas de NAMESPACE_SPRO em js/sei-pro-arvore.js não encontradas')
    write(
        arvore_js,
        arvore_txt.replace(
            "parent.NAMESPACE_SPRO == 'SEI Pro Lab'",
            "(parent.NAMESPACE_SPRO == 'SEI Pro Lab' || parent.NAMESPACE_SPRO == 'SEIRIO Plus')",
        ),
    )
    patch(
        out, 'js/sei-pro-editor.js',
        "window.open((typeof URLPAGES_SPRO !== 'undefined' && URLPAGES_SPRO ? URLPAGES_SPRO : 'https://seipro.app')+'/pages/LEGISTICA.html', '_blank');",
        "window.open((typeof URLPAGES_SPRO !== 'undefined' && URLPAGES_SPRO && URLPAGES_SPRO.indexOf('sei-rio-extensoes.vercel.app') === -1 ? URLPAGES_SPRO : 'https://seipro.app')+'/pages/LEGISTICA.html', '_blank');",
    )
    add_municipal_features(manifest)
    replace_fontawesome_pro_with_free(out, manifest)
    prune_dead_assets(out, manifest)
    narrow_manifest_to_host(manifest, HOST)


def suspender_atividades_legadas(out, manifest):
    """Contenção municipal: preservar perfis na extensão, sem autenticação no mundo da página."""
    projeção = """function projetarConfigMunicipalPro(lista) {
    var paraPagina = [];
    for (var i = 0; i < lista.length; i++) {
        var cg = lista[i] && lista[i].configGeral;
        if (!Array.isArray(cg)) continue;
        var opcoes = cg.filter(function(item) { return item && typeof item.name === 'string' && item.name !== 'gerenciaratividades' && ['string','number','boolean'].includes(typeof item.value); }).map(function(item) { return {name: item.name, value: item.value}; });
        opcoes.push({name: 'gerenciaratividades', value: false});
        paraPagina.push({configGeral: opcoes});
    }
    if (!paraPagina.length) paraPagina.push({configGeral: [{name: 'gerenciaratividades', value: false}]});
    localStorage.removeItem('configBasePro_atividades');
    localStorage.setItem('configBasePro', JSON.stringify(paraPagina));
}
"""
    p = out / 'js/init.js'
    txt = p.read_text(encoding='utf-8')
    a = txt.index('function cacheConfigPaginaPro(texto) {')
    a = txt.rfind('/**', 0, a)
    b = txt.index('function mesclarSegredosLocaisPro(', a)
    txt = txt[:a] + projeção + """function cacheConfigPaginaPro(texto) {
    var lista = [];
    try { var valor = JSON.parse(texto || '[]'); if (Array.isArray(valor)) lista = valor; } catch (e) {}
    projetarConfigMunicipalPro(lista);
}
""" + txt[b:]
    # Limpa inclusive cache antigo, antes de injetar scripts ou aguardar storage assíncrono.
    txt = unique(txt, '\nouvirConfigSyncPro();', "\ntry { cacheConfigPaginaPro(localStorage.getItem('configBasePro')); } catch (e) {}\nouvirConfigSyncPro();")
    a = txt.index('    var dataValues_AtividadesAPI =')
    b = txt.index('    if (dataValues_OpenAI.length', a)
    txt = txt[:a] + '    removeLocalStorageAtividades();\n' + txt[b:]
    a = txt.index('function removeLocalStorageAtividades() {')
    b = txt.index('function loadDataBaseProStorage(items)', a)
    txt = txt[:a] + """function removeLocalStorageAtividades() {
    localStorage.removeItem('configBasePro_atividades');
}
""" + txt[b:]
    a = txt.index("            if (typeof loadAtividadesPro === 'undefined')")
    b = txt.index("            if (typeof loadPrescricoesPro === 'undefined')", a)
    txt = txt[:a] + '            // Integração externa Atividades e Projetos (Atividades) suspensa; Projetos locais continuam ativos.\n' + txt[b:]
    write(p, txt)
    p = out / 'js/init_db.js'
    txt = p.read_text(encoding='utf-8')
    a = txt.index('                var paraPagina = [];')
    b = txt.index("localStorage.setItem('configBasePro', JSON.stringify(paraPagina));", a) + len("localStorage.setItem('configBasePro', JSON.stringify(paraPagina));")
    txt = txt[:a] + '                projetarConfigMunicipalPro(dataValues);' + txt[b:]
    write(p, projeção + txt)
    # Bloqueio explícito mesmo se um cache/option antigo aparecer por outro caminho.
    for nome in ('getConfigValue', 'verifyConfigValue', 'checkConfigValue'):
        patch(out, 'js/sei-functions-pro.js', f'function {nome}(name) {{', f"function {nome}(name) {{\n    if (name === 'gerenciaratividades') return false;")
    patch(out, 'js/sei-pro-arvore.js', '        initAtividadesProcesso();', '        // Integração externa Atividades suspensa no SEIRIO Plus.')
    # As fontes legadas permanecem na base AGPL; não distribuir scripts suspensos.
    legados = ('js/sei-pro-atividades.js', 'js/sei-pro-projetos.js')
    for entry in manifest.get('web_accessible_resources', []):
        entry['resources'] = [p for p in entry['resources'] if p not in legados]
    for rel in legados:
        if any(rel in entry.get('js', []) for entry in manifest['content_scripts']):
            raise ValueError(f'Script suspenso ainda referenciado: {rel}')
        (out / rel).unlink()



def proteger_integracoes_editor(out):
    """Proteção municipal do bundle legado fixado: não trocar todo o editor.
    Ao migrar o editor para o build novo, portar as duas regras para as fontes.
    """
    p = out / "js/editor/pagina.js"
    if hashlib.sha256(p.read_bytes()).hexdigest() != "5f1fae1bed8d3f2cab29e52f0213fc1277421e4ca6466c308c083a4d50eb6da8":
        raise ValueError("Bundle fixado do editor mudou: reavaliar integrações externas")
    s = p.read_text(encoding="utf-8")
    s = unique(s,
        'Pt={id:"tiny-url",globais(e){let o=c=>L(e.doc,c),t=c=>(e.fetch??e.win.fetch.bind(e.win))(c);async function r(c,p,a,d){let i=new URLSearchParams({url:c});',
        'Pt={id:"tiny-url",globais(e){let o=c=>L(e.doc,c),t=(c,p)=>(e.fetch??e.win.fetch.bind(e.win))(c,p);async function r(c,p,a,d){try{const u=new URL(c),host=u.hostname.toLowerCase().replace(/\\.$/,"");if(!["https:","http:"].includes(u.protocol)||u.username||u.password||host==="sei.rio"||host.endsWith(".sei.rio")||[...u.searchParams.keys()].some(k=>/^(infra_hash|infra_sistema|infra_unidade_atual|id_procedimento|id_documento|token|access_token|senha|password)$/i.test(k)))return o("Links internos ou assinados n\\u00e3o podem ser enviados ao TinyURL. Use apenas endere\\u00e7os p\\u00fablicos."),!1}catch{return o("Digite um link p\\u00fablico v\\u00e1lido!"),!1}if(!e.win.confirm("O TinyURL receber\\u00e1 o endere\\u00e7o integral e o nome personalizado. Confirme que s\\u00e3o p\\u00fablicos e n\\u00e3o cont\\u00eam informa\\u00e7\\u00f5es protegidas."))return!1;let i=new URLSearchParams({url:c});')
    s = unique(s,
        'm=await t(`https://tinyurl.com/api-create.php?${i}`)',
        'm=await t(`https://tinyurl.com/api-create.php?${i}`,{credentials:"omit",referrerPolicy:"no-referrer",redirect:"error"})')
    s = unique(s,
        'function n(){let a=o;if(!a)return;let d=a.texto.value;a.geracao+=1;let i=a.geracao;if(a.previa.replaceChildren(),a.pronta=!1,a.falhou=!1,d==="")return;let m=f("img",{src:`${mr}${encodeURI(d)}`});a.previa.append(m),t(m.getAttribute("src")??"").then(b=>{o!==a||a.geracao!==i||(m.setAttribute("src",b),m.className="img-base64",a.pronta=!0)},()=>{o===a&&a.geracao===i&&(a.falhou=!0)})}',
        'function invalidar(){let a=o;if(!a)return;a.geracao+=1;a.previa.replaceChildren();a.pronta=!1;a.falhou=!1}function n(){let a=o;if(!a)return;let d=a.texto.value;invalidar();let i=a.geracao;if(d.trim()==="")return;t(`${mr}${encodeURIComponent(d)}`).then(b=>{if(o!==a||a.geracao!==i)return;if(!/^data:image\\/png;base64,/i.test(b)){a.falhou=!0;return}a.previa.append(f("img",{src:b,class:"img-base64"}));a.pronta=!0},()=>{o===a&&a.geracao===i&&(a.falhou=!0)})}')
    s = unique(s,
        'i.addEventListener("input",n);let m=f("div",{id:"latexPreview"',
        'i.addEventListener("input",invalidar);let m=f("div",{id:"latexPreview"')
    s = unique(s,
        'conteudo:W(j("Digite a equa\\xE7\\xE3o no formato LaTeX/Mathematics:",i),m,',
        'conteudo:W(j("Digite a equa\\xE7\\xE3o no formato LaTeX/Mathematics:",i),f("p",{},"A f\\u00f3rmula ser\\u00e1 enviada ao CodeCogs somente ao gerar a pr\\u00e9via. N\\u00e3o inclua dados protegidos."),f("button",{type:"button",class:"spro-botao",onclick:ev=>{if(ev.isTrusted)n()}},"Gerar pr\\u00e9via externa"),m,')
    s = unique(s,
        's!==""&&(i.value=s,n())}function p(){}return{updatePreviewLatex:n,openDialogLatex:c,getDialogLatex:p}',
        's!==""&&(i.value=s)}function p(){}return{updatePreviewLatex:invalidar,openDialogLatex:c,getDialogLatex:p}')
    s = unique(s,
        'let n=new e.Image;n.crossOrigin="anonymous",n.onload=',
        'let n=new e.Image;n.crossOrigin="anonymous",n.referrerPolicy="no-referrer",n.onload=')
    write(p, s)

def corrigir_locale_moment(out):
    # Inicializa a configuração municipal uma vez por instância do locale;
    # não apaga avisos globais e não redefine um locale já existente.
    patch(out, 'js/sei-functions-pro.js',
          "function setMomentPtBr() {\n    moment.defineLocale('pt-br', {",
          "function setMomentPtBr() {\n    if (setMomentPtBr.localePro && moment.localeData('pt-br') === setMomentPtBr.localePro) {\n        moment.locale('pt-br');\n        return;\n    }\n    setMomentPtBr.localePro = (moment.locales().includes('pt-br') ? moment.updateLocale : moment.defineLocale)('pt-br', {")


def aplicar_melhorias_v398(out):
    """Incorporação cirúrgica e verificada de melhorias seletivas do upstream SEI-Pro v3.9.8.
    Mantém o editor municipal fixado (build-exclusions.json / proteger_integracoes_editor) intacto.
    """
    # Candidato 1 (upstream fac08662 / b082beba / d7b0eabe / ed54c21b):
    # Elimina as 7-9 recargas ocultas via #frmCheckerProcessoPro ao abrir processo quando os módulos
    # modernos de processo (processo/) já assumem painéis, capa, menu e título; preserva o caminho
    # do editor legado (sei-pro-editor.js -> mode='editor') até a migração dedicada do editor.
    patch(
        out, 'js/sei-pro.js',
        "\t} else if ( $(\"#ifrArvore\").length > 0 ) {\n"
        "        // O teste de checkHostLimit fica dentro de initDadosProcesso, que espera o sei-functions-pro.js.\n"
        "        // Aqui ele dava falso quando este arquivo chegava primeiro, e os dados do processo (iframe\n"
        "        // oculto frmCheckerProcessoPro) nao eram carregados naquela abertura.\n"
        "        initDadosProcesso();\n"
        "        initObserveUrlChange();",
        "\t} else if ( $(\"#ifrArvore\").length > 0 ) {\n"
        "        // Upstream v3.9.8 (fac08662): quando os modulos modernos do processo (processo/) estao ativos,\n"
        "        // nao dispara as 7-9 recargas ocultas via #frmCheckerProcessoPro na abertura do processo.\n"
        "        if (!document.documentElement.hasAttribute('data-seipro-processo-capa') && !document.documentElement.hasAttribute('data-seipro-processo-titulo')) {\n"
        "            initDadosProcesso();\n"
        "        }\n"
        "        initObserveUrlChange();",
    )
    patch(
        out, 'js/sei-pro-arvore.js',
        "            if ( typeof parent.dadosProcessoPro !== 'undefined' && typeof parent.dadosProcessoPro.listLinks !== 'undefined' && parent.dadosProcessoPro.listLinks.length > 0 ) {\n"
        "                $.each(parent.dadosProcessoPro.listLinks,function(index, value){\n"
        "                    linksArvore.push(value);\n"
        "                });\n"
        "            }",
        "            // Upstream v3.9.8 (ed54c21b): links da arvore ja vem de Nos[0].acoes; nao depende de dadosProcessoPro.listLinks.",
    )
    patch(
        out, 'js/sei-pro-arvore.js',
        "        // Com o modulo processo/, a Atribuicao e o espaco das Atividades ([data-spro-slot=\"atividades\"]) sao dele.\n"
        "        var moduloPaineisPro = document.documentElement.hasAttribute('data-seipro-processo-paineis');\n"
        "        htmlArvorePro($('#frmArvore'), (moduloPaineisPro ? '' : htmlAtividades+htmlResponsaveis)+disableQuery, 'append');\n"
        "\n"
        "        initDadosProcessoArvore();\n"
        "        initDadosProcessoArvoreSession();",
        "        // Com o modulo processo/, a Atribuicao e o espaco das Atividades ([data-spro-slot=\"atividades\"]) sao dele.\n"
        "        var moduloPaineisPro = document.documentElement.hasAttribute('data-seipro-processo-paineis');\n"
        "        var moduloCapaTopoPro = false;\n"
        "        try { moduloCapaTopoPro = !!(parent && parent.document && parent.document.documentElement && parent.document.documentElement.hasAttribute('data-seipro-processo-capa')); } catch (e) {}\n"
        "        htmlArvorePro($('#frmArvore'), (moduloPaineisPro ? '' : htmlAtividades+htmlResponsaveis)+disableQuery, 'append');\n"
        "\n"
        "        // Upstream v3.9.8 (b082beba): com paineis e capa novos ativos, dispensa polling de dadosProcessoPro e o GET extra de marcador.\n"
        "        if (!(moduloPaineisPro && moduloCapaTopoPro)) {\n"
        "            initDadosProcessoArvore();\n"
        "            initDadosProcessoArvoreSession();\n"
        "        }",
    )
    patch(
        out, 'js/sei-pro-arvore.js',
        "            if (docsNovos.length) {\n"
        "                initSeiProArvore();\n"
        "                getLinksArvorePasta(idPasta);\n"
        "            }",
        "            if (docsNovos.length) {\n"
        "                initSeiProArvore();\n"
        "                // Upstream v3.9.8 (d7b0eabe): sem POST extra por pasta aberta quando o menu rapido e do modulo processo/.\n"
        "                if (!menuCedidoPro()) getLinksArvorePasta(idPasta);\n"
        "            }",
    )
    patch(
        out, 'js/sei-functions-pro.js',
        "        waitLoadPro(Obj, \"#div\" + idPasta, `a[target=\"${targetIframeVisualizacao_}\"]`, func);\n"
        "        // console.log(idPasta + \" -> evento click adicionado2.\"); \n"
        "        $('#ifrArvore')[0].contentWindow.getLinksArvorePasta(idPasta);\n"
        "        $(this).off(\"click\");",
        "        waitLoadPro(Obj, \"#div\" + idPasta, `a[target=\"${targetIframeVisualizacao_}\"]`, func);\n"
        "        // Upstream v3.9.8 (d7b0eabe): evita POST redundante por pasta quando o menu rapido ja foi cedido ao modulo processo/.\n"
        "        var winArvPasta = $('#ifrArvore')[0] && $('#ifrArvore')[0].contentWindow;\n"
        "        if (winArvPasta && (typeof winArvPasta.menuCedidoPro !== 'function' || !winArvPasta.menuCedidoPro())) {\n"
        "            winArvPasta.getLinksArvorePasta(idPasta);\n"
        "        }\n"
        "        $(this).off(\"click\");",
    )
    patch(
        out, 'js/sei-functions-pro.js',
        "                text: \"Adicionar\",\n"
        "                click: function() { \n"
        "                    var stringNewDynamicField = extractDataFormulario('string');",
        "                text: \"Adicionar\",\n"
        "                click: function() { \n"
        "                    // Upstream v3.9.8 (ed54c21b): sem a carga do iframe oculto, degrada com aviso limpo.\n"
        "                    if (!dadosProcessoPro || typeof dadosProcessoPro.propProcesso === 'undefined') {\n"
        "                        resetDialogBoxPro('dialogBoxPro');\n"
        "                        alertaBoxPro('Error', 'exclamation-triangle', 'Os dados do processo n\\u00E3o est\\u00E3o dispon\\u00EDveis nesta tela. Os campos din\\u00E2micos n\\u00E3o foram adicionados.');\n"
        "                        return;\n"
        "                    }\n"
        "                    var stringNewDynamicField = extractDataFormulario('string');",
    )
    patch(
        out, 'js/sei-functions-pro.js',
        "function editDadosArvorePro_(this_ = false, parse = false) {\n"
        "    var _this = this_ ? $(this_) : false;\n"
        "    var data = _this ? _this.data() : parse;\n"
        "    var prop = dadosProcessoPro.propProcesso;",
        "function editDadosArvorePro_(this_ = false, parse = false) {\n"
        "    var _this = this_ ? $(this_) : false;\n"
        "    var data = _this ? _this.data() : parse;\n"
        "    var prop = (typeof dadosProcessoPro !== 'undefined' && dadosProcessoPro && dadosProcessoPro.propProcesso) ? dadosProcessoPro.propProcesso : {};",
    )
    patch(
        out, 'js/sei-functions-pro.js',
        "        var txtAcompEsp = (dataAcompEsp) ? dataAcompEsp.observacoes : prop.txtDescricao;",
        "        var txtAcompEsp = (dataAcompEsp) ? dataAcompEsp.observacoes : (prop.txtDescricao || '');",
    )
    patch(
        out, 'js/sei-functions-pro.js',
        "function addUrgenteProcessoPro() {\n"
        "    var id_procedimento = dadosProcessoPro.propProcesso.hdnIdProcedimento;",
        "function addUrgenteProcessoPro() {\n"
        "    if (typeof dadosProcessoPro === 'undefined' || !dadosProcessoPro || !dadosProcessoPro.propProcesso) return;\n"
        "    var id_procedimento = dadosProcessoPro.propProcesso.hdnIdProcedimento;",
    )
    patch(
        out, 'js/sei-functions-pro.js',
        "function addTrancadoProcessoPro() {\n"
        "    var id_procedimento = dadosProcessoPro.propProcesso.hdnIdProcedimento;",
        "function addTrancadoProcessoPro() {\n"
        "    if (typeof dadosProcessoPro === 'undefined' || !dadosProcessoPro || !dadosProcessoPro.propProcesso) return;\n"
        "    var id_procedimento = dadosProcessoPro.propProcesso.hdnIdProcedimento;",
    )

    # Candidato 2 (upstream 787bbc53 / 648369fa):
    # Endurece "Marcar como não visualizado" no Controle de Processos: usa link assinado da linha,
    # ignora sigilosos, resolve id da própria unidade diretamente da sessão e encerra spinner em erro.
    patch(
        out, 'js/sei-functions-pro.js',
        "function getProcessoNaoLido() {\n"
        "    var listId = getListIdProtocoloSelected();\n"
        "    var tableProc = $('#tblProcessosRecebidos, #tblProcessosGerados, #tblProcessosDetalhado');\n"
        "    if (listId) {\n"
        "        if ($('body').hasClass('seiSlim')) {\n"
        "            $(divComandos+' .iconNaoLido').addClass('iconLoading');\n"
        "        } else {\n"
        "            setIconLoadinBtnSEI($('.iconNaoLido'),true);\n"
        "        }\n"
        "        var id_procedimento = listId[0];\n"
        "        var tr = tableProc.find('tr#P'+id_procedimento);\n"
        "        var href = url_host.replace('controlador.php','')+'controlador.php?acao=procedimento_trabalhar&id_procedimento='+String(id_procedimento);\n"
        "        if (href !== null) {\n"
        "            $.ajax({ url: href }).done(function (html) {\n"
        "                var $html = lerHtmlPro(html);\n"
        "                var urlArvore = $html.find(\"#ifrArvore\").attr('src');\n"
        "                $.ajax({ url: urlArvore }).done(function (htmlArvore) {\n"
        "                    var arrayLinksArvore = getLinksArvoreAjax(htmlArvore);\n"
        "                    var urlEnviar = jmespath.search(arrayLinksArvore, \"[?name=='Enviar Processo'] | [0].url\");\n"
        "                    var urlAndamento = jmespath.search(arrayLinksArvore, \"[?name=='Atualizar Andamento'] | [0].url\");\n"
        "                    // console.log(arrayLinksArvore, urlEnviar, urlAndamento);\n"
        "                    if (urlAndamento !== null && urlEnviar !== null) {",
        "function pararLoadingNaoLidoPro() {\n"
        "    if ($('body').hasClass('seiSlim')) {\n"
        "        $(divComandos+' .iconNaoLido').removeClass('iconLoading');\n"
        "    } else {\n"
        "        setIconLoadinBtnSEI($('.iconNaoLido'),false);\n"
        "    }\n"
        "}\n"
        "function getProcessoNaoLido() {\n"
        "    var listId = getListIdProtocoloSelected();\n"
        "    var tableProc = $('#tblProcessosRecebidos, #tblProcessosGerados, #tblProcessosDetalhado');\n"
        "    if (listId) {\n"
        "        if ($('body').hasClass('seiSlim')) {\n"
        "            $(divComandos+' .iconNaoLido').addClass('iconLoading');\n"
        "        } else {\n"
        "            setIconLoadinBtnSEI($('.iconNaoLido'),true);\n"
        "        }\n"
        "        var id_procedimento = listId[0];\n"
        "        var tr = tableProc.find('tr#P'+id_procedimento);\n"
        "        var idUnidadeEnvio = idUnidade || (getParamsUrlPro(window.location.href).infra_unidade_atual || '') || ($('#selInfraUnidades').val() || '');\n"
        "        var siglaEnvio = siglaUnidadeAtual || ($('#lnkInfraUnidade').text() || '').trim() || ($('#selInfraUnidades option:selected').text() || '').trim();\n"
        "        if (!idUnidadeEnvio) {\n"
        "            pararLoadingNaoLidoPro();\n"
        "            alertaBoxPro('Error', 'exclamation-triangle', 'N\\u00E3o foi poss\\u00EDvel identificar a unidade atual (infra_unidade_atual) para devolver o processo.');\n"
        "            return;\n"
        "        }\n"
        "        if (checkProcessoSigilosoId(id_procedimento) || tr.find('a.processoSigiloso').length > 0) {\n"
        "            tr.find((typeof getElemCheckboxPro === 'function' ? getElemCheckboxPro() : elemCheckbox)+':checked').trigger('click');\n"
        "            setTimeout(() => { getProcessoNaoLido(); }, 100);\n"
        "            return;\n"
        "        }\n"
        "        var hrefLinha = tr.find('a[href*=\"acao=procedimento_trabalhar\"]').eq(0).attr('href');\n"
        "        var href = (typeof hrefLinha === 'string' && hrefLinha.trim() !== '')\n"
        "            ? hrefLinha\n"
        "            : url_host.replace('controlador.php','')+'controlador.php?acao=procedimento_trabalhar&id_procedimento='+String(id_procedimento);\n"
        "        if (href !== null) {\n"
        "            $.ajax({ url: href }).fail(pararLoadingNaoLidoPro).done(function (html) {\n"
        "                var $html = lerHtmlPro(html);\n"
        "                var urlArvore = $html.find(\"#ifrArvore\").attr('src');\n"
        "                if (!urlArvore) { pararLoadingNaoLidoPro(); return; }\n"
        "                $.ajax({ url: urlArvore }).fail(pararLoadingNaoLidoPro).done(function (htmlArvore) {\n"
        "                    var arrayLinksArvore = getLinksArvoreAjax(htmlArvore);\n"
        "                    var urlEnviar = jmespath.search(arrayLinksArvore, \"[?name=='Enviar Processo'] | [0].url\");\n"
        "                    var urlAndamento = jmespath.search(arrayLinksArvore, \"[?name=='Atualizar Andamento'] | [0].url\");\n"
        "                    // console.log(arrayLinksArvore, urlEnviar, urlAndamento);\n"
        "                    if (urlAndamento !== null && urlEnviar !== null) {",
    )
    patch(
        out, 'js/sei-functions-pro.js',
        "                                            param.selUnidades = idUnidade;\n"
        "                                            param.hdnUnidades = idUnidade+'\\u00B1'+siglaUnidadeAtual;\n"
        "                                            param.sbmEnviar = 'Enviar';\n"
        "                                \n"
        "                                        // console.log({nr_sei: nr_sei, name: nameOption, value: value, url: urlDoc, param: param});\n"
        "                                \n"
        "                                        var postData = '';\n"
        "                                        for (var k in param) {\n"
        "                                            if (postData !== '') postData = postData + '&';\n"
        "                                            var valor = (k=='hdnAssuntos') ? param[k] : escapeComponent(param[k]);\n"
        "                                                valor = (k=='hdnInteressados') ? param[k] : valor;\n"
        "                                                valor = (k=='txtDescricao') ? parent.encodeURI_toHex(param[k].normalize('NFC')) : valor;\n"
        "                                                valor = (k=='txtNumero') ? escapeComponent(param[k]) : valor;\n"
        "                                                postData = postData + k + '=' + valor;\n"
        "                                        }\n"
        "                                        // console.log(postData);\n"
        "                                \n"
        "                                        var xhr = new XMLHttpRequest();\n"
        "                                        $.ajax({\n"
        "                                            method: 'POST',\n"
        "                                            // data: param,\n"
        "                                            data: postData,\n"
        "                                            url: hrefForm,\n"
        "                                            contentType: 'application/x-www-form-urlencoded; charset=ISO-8859-1',\n"
        "                                            xhr: function() {\n"
        "                                                return xhr;\n"
        "                                            },\n"
        "                                        }).done(function (htmlResult) {\n"
        "                                            var status = (xhr.responseURL.indexOf('controlador.php?acao=arvore_visualizar&acao_origem=procedimento_enviar') !== -1) ? true : false;\n"
        "                                            if (status) {\n"
        "                                                tr.find('a[href*=\"controlador.php?acao=procedimento_trabalhar\"]').attr('class', 'processoNaoVisualizado');\n"
        "                                                tr.find((typeof getElemCheckboxPro === 'function' ? getElemCheckboxPro() : elemCheckbox)+':checked').trigger('click');\n"
        "                                                initNaoVisualizadoPro();\n"
        "                                                initFaviconNrProcesso();\n"
        "                                                setTimeout(() => {\n"
        "                                                    getProcessoNaoLido();\n"
        "                                                }, 500);\n"
        "                                            }\n"
        "                                        });\n"
        "                                        \n"
        "                                    });\n"
        "                                    \n"
        "                                }\n"
        "                            });\n"
        "                            \n"
        "                        });\n"
        "                    }\n"
        "                    if (urlEnviar !== null) {\n"
        "                    }",
        "                                            param.selUnidades = idUnidadeEnvio;\n"
        "                                            param.hdnUnidades = idUnidadeEnvio+'\\u00B1'+siglaEnvio;\n"
        "                                            param.sbmEnviar = 'Enviar';\n"
        "                                \n"
        "                                        var postData = '';\n"
        "                                        for (var k in param) {\n"
        "                                            if (postData !== '') postData = postData + '&';\n"
        "                                            var valor = (k=='hdnAssuntos') ? param[k] : escapeComponent(param[k]);\n"
        "                                                valor = (k=='hdnInteressados') ? param[k] : valor;\n"
        "                                                valor = (k=='txtDescricao') ? parent.encodeURI_toHex(String(param[k] ?? '').normalize('NFC')) : valor;\n"
        "                                                valor = (k=='txtNumero') ? escapeComponent(param[k]) : valor;\n"
        "                                                postData = postData + k + '=' + valor;\n"
        "                                        }\n"
        "                                \n"
        "                                        var xhr = new XMLHttpRequest();\n"
        "                                        $.ajax({\n"
        "                                            method: 'POST',\n"
        "                                            data: postData,\n"
        "                                            url: hrefForm,\n"
        "                                            contentType: 'application/x-www-form-urlencoded; charset=ISO-8859-1',\n"
        "                                            xhr: function() {\n"
        "                                                return xhr;\n"
        "                                            },\n"
        "                                        }).fail(pararLoadingNaoLidoPro).done(function (htmlResult) {\n"
        "                                            var respUrl = String((xhr && xhr.responseURL) || '');\n"
        "                                            var status = respUrl.indexOf('acao=procedimento_enviar') === -1 && (respUrl.indexOf('acao_origem=procedimento_enviar') !== -1 || respUrl.indexOf('controlador.php?acao=arvore_visualizar') !== -1);\n"
        "                                            if (status) {\n"
        "                                                tr.find('a[href*=\"controlador.php?acao=procedimento_trabalhar\"]').attr('class', 'processoNaoVisualizado');\n"
        "                                                tr.find((typeof getElemCheckboxPro === 'function' ? getElemCheckboxPro() : elemCheckbox)+':checked').trigger('click');\n"
        "                                                initNaoVisualizadoPro();\n"
        "                                                initFaviconNrProcesso();\n"
        "                                                setTimeout(() => {\n"
        "                                                    getProcessoNaoLido();\n"
        "                                                }, 500);\n"
        "                                            } else {\n"
        "                                                pararLoadingNaoLidoPro();\n"
        "                                            }\n"
        "                                        });\n"
        "                                        \n"
        "                                    }).fail(pararLoadingNaoLidoPro);\n"
        "                                    \n"
        "                                } else {\n"
        "                                    pararLoadingNaoLidoPro();\n"
        "                                }\n"
        "                            }).fail(pararLoadingNaoLidoPro);\n"
        "                            \n"
        "                        }).fail(pararLoadingNaoLidoPro);\n"
        "                    } else {\n"
        "                        pararLoadingNaoLidoPro();\n"
        "                    }",
    )

    # Candidato 4 (upstream 2e7b3e7c):
    # Certidão na instalação limpa (getConfigValue retorna false quando opções nunca foram salvas)
    # e declaração de urlReload (evita ReferenceError que impedia o reload automático da árvore no SEI 4.1/5).
    patch(
        out, 'js/sei-functions-pro.js',
        "    var nameDoc = (checkConfigValue('certidaosigilo_nomedoc')) ? getConfigValue('certidaosigilo_nomedoc') : 'Certid\\u00E3o';",
        "    // Upstream v3.9.8 (2e7b3e7c): getConfigValue devolve false quando as opcoes nunca foram salvas (instalacao limpa).\n"
        "    var nameDoc = (checkConfigValue('certidaosigilo_nomedoc')) ? getConfigValue('certidaosigilo_nomedoc') : false;\n"
        "        nameDoc = (typeof nameDoc === 'string' && nameDoc.trim() !== '') ? nameDoc : 'Certid\\u00E3o';",
    )
    patch(
        out, 'js/sei-functions-pro.js',
        "                                                    var $htmlResult = lerHtmlPro(htmlResult);\n"
        "                                                    var urlEditor = [];\n"
        "                                                    var idUser = false;\n"
        "                                                    $.each($htmlResult.text().split('\\n'), function(i, v){",
        "                                                    var $htmlResult = lerHtmlPro(htmlResult);\n"
        "                                                    var urlEditor = [];\n"
        "                                                    var idUser = false;\n"
        "                                                    var urlReload = false; // Upstream v3.9.8 (2e7b3e7c): evita ReferenceError no SEI 4.1/5 sem atualizarArvore()\n"
        "                                                    $.each($htmlResult.text().split('\\n'), function(i, v){",
    )
    patch(
        out, 'js/sei-functions-pro.js',
        "                                                var $htmlResult = lerHtmlPro(htmlResult);\n"
        "                                                var urlEditor = [];\n"
        "                                                var idUser = false;\n"
        "                                                $.each($htmlResult.text().split('\\n'), function(i, v){",
        "                                                var $htmlResult = lerHtmlPro(htmlResult);\n"
        "                                                var urlEditor = [];\n"
        "                                                var idUser = false;\n"
        "                                                var urlReload = false; // Upstream v3.9.8 (2e7b3e7c): evita ReferenceError no SEI 4.1/5 sem atualizarArvore()\n"
        "                                                $.each($htmlResult.text().split('\\n'), function(i, v){",
    )
    patch(
        out, 'js/sei-pro-arvore.js',
        "            var $htmlResult = lerHtmlArvorePro(htmlResult);\n"
        "            var urlEditor = [];\n"
        "            var idUser = false;\n"
        "            $.each($htmlResult.text().split('\\n'), function(i, v){",
        "            var $htmlResult = lerHtmlArvorePro(htmlResult);\n"
        "            var urlEditor = [];\n"
        "            var idUser = false;\n"
        "            var urlReload = false; // Upstream v3.9.8 (2e7b3e7c): evita ReferenceError quando resposta nao traz link de reload\n"
        "            $.each($htmlResult.text().split('\\n'), function(i, v){",
    )

    # Bônus cirúrgico (upstream 2599a9d3): fallback seguro de instância CKEditor em enableButtonSavePro().
    patch(
        out, 'js/sei-functions-pro.js',
        "        var idEditor = $('#idEditor').val();\n"
        "        $('div#cke_'+idEditor).find('.cke_button__save').removeClass('cke_button_disabled').addClass('cke_button_off').removeAttr('aria-disabled').css('background-color','');\n"
        "        CKEDITOR.instances[idEditor].commands.save.state = undefined;",
        "        var idEditor = $('#idEditor').val();\n"
        "        // Upstream v3.9.8 (2599a9d3): fallback para a primeira instancia com comando salvar.\n"
        "        var instSalvar = CKEDITOR.instances[idEditor];\n"
        "        if (!instSalvar || !instSalvar.commands || !instSalvar.commands.save) {\n"
        "            instSalvar = null;\n"
        "            $.each(CKEDITOR.instances, function (nome, inst) { if (!instSalvar && inst && inst.commands && inst.commands.save) { instSalvar = inst; } });\n"
        "        }\n"
        "        var nomeEditor = instSalvar ? instSalvar.name : idEditor;\n"
        "        $('div#cke_'+nomeEditor).find('.cke_button__save').removeClass('cke_button_disabled').addClass('cke_button_off').removeAttr('aria-disabled').css('background-color','');\n"
        "        if (instSalvar) { instSalvar.commands.save.state = undefined; }",
    )


def install_current_overlays(destination):
    """Copy the current, versioned municipal overlays byte for byte."""
    source = VENDOR_DIR.parent / 'overlay'
    entries = {p.name for p in source.iterdir()}
    if entries != set(OVERLAY_FILES):
        raise ValueError(f'Conjunto de overlays inesperado: {sorted(entries ^ set(OVERLAY_FILES))}')
    for name in OVERLAY_FILES:
        origin = source / name
        if not origin.is_file() or origin.is_symlink():
            raise ValueError(f'Overlay inválido: {origin}')
        shutil.copyfile(origin, destination / name)


def assemble(base,legacy,out,archive,license_path=None, *, modernizar=False, pdf_dist=None, atualizado=False):
    final = pdf_dist is not None
    inventory = read_build_inventory(pdf_dist) if atualizado else None
    out=Path(out).resolve()
    if out.exists() and any(out.iterdir()): raise ValueError('Diretório de saída não vazio; escolha um novo diretório')
    out.mkdir(parents=True,exist_ok=True)
    extract_checked(base,out,BASE_SHA)
    if inventory is not None:
        install_build(out, pdf_dist, inventory)
    elif final:
        install_pdf_build(out, pdf_dist)
    if final and not atualizado:
        # Edições históricas usam o bundle antigo; a atual recompila a correção do fonte.
        patch(
            out, 'js/demandas/app.js',
            'o.size||(n.vazio=Gf,i.el.disabled=!0),i.atualizar()',
            'o.size?i.atualizar():(i.el.disabled=!0,i.definirVazio(Gf))',
        )
    overlay=out/'essencial';overlay.mkdir()
    if atualizado:
        install_current_overlays(overlay)
    else:
        # Only historical editions use the archived 1.3 overlays and their migration patches.
        if not legacy: raise ValueError('O ZIP legado é obrigatório apenas para edições históricas')
        if hashlib.sha256(Path(legacy).read_bytes()).hexdigest()!=LEGACY_SHA: raise ValueError('Hash legado divergente')
        with zipfile.ZipFile(legacy) as z:
            if z.testzip(): raise ValueError('ZIP legado danificado')
            files={name:z.read(name).decode('utf-8') for name in ['login.js','login.css','editor.js','editor.css','tree.js','tree.css']}
        # Login keeps the recovered exact field conversion; original init_pwd excluded only in municipal login.
        # Restore the AI entrypoint while retaining the existing editor controls and listeners.
        if not atualizado:
            files['editor.css']=unique(files['editor.css'], '/* Confirmed SEI-Pro 3.8 AI entry points: visual suppression only. */\n.getPlataformAIButtom,.iconPro_agenteia,#iconAIActions,#seiProAgenteMenu,li:has(> #seiProAgenteMenu){display:none!important;}\n','/* SEI.RIO Essencial: o Assistente de IA original permanece visível. */\n')
        files['editor.js']=unique(files['editor.js'],'Exibir todas as ferramentas complementares, exceto IA','Exibir todas as ferramentas complementares')
        # The AI button remains unfiltered, with native handler. Filters are independent from the permanent tree control.
        files['tree.js']=unique(files['tree.js'],"tree.before(p); panel=p; button=b; hint=h;","const anchor=tree.closest('form#frmArvore,form[name=\"frmArvore\"]')||tree; anchor.before(p); panel=p; button=b; hint=h;")
        files['tree.js']=unique(files['tree.js'],"if (!panel?.isConnected || panel.parentNode !== tree.parentNode || panel.nextElementSibling !== tree) { panel?.remove(); create(tree); }","const anchor=tree.closest('form#frmArvore,form[name=\"frmArvore\"]')||tree;\n    if (!panel?.isConnected || panel.parentNode !== anchor.parentNode || !(panel.compareDocumentPosition(anchor)&Node.DOCUMENT_POSITION_FOLLOWING)) { panel?.remove(); create(tree); }")
        files['tree.js']=unique(files['tree.js'],"!u.searchParams.get('infra_hash')","!/^([a-f0-9]{64,192})$/i.test(u.searchParams.get('infra_hash') || '')")
        # Remove animation/mascot only from the original AI icon. Preserve useful status badges, events and other modules.
        if not atualizado:
            mask=quote(SVG.replace('#64748b','#000').strip(),safe='')
            files['ai.css']=f'''/* Ícone monocromático, sem mascote. Somente a apresentação do comando original. */
.getPlataformAIButtom .sr-assistente-icone,.getPlataformAIButtom .cke_button__openai_icon{{display:inline-block!important;width:18px!important;height:18px!important;min-width:18px!important;flex:none; background:currentColor!important; color:#64748b!important;mask:url("data:image/svg+xml,{mask}") center/contain no-repeat;-webkit-mask:url("data:image/svg+xml,{mask}") center/contain no-repeat;}}
.getPlataformAIButtom .sr-assistente-icone::before{{content:none!important;}}
#seiProAgenteMenu > svg{{width:18px;height:18px;}}
.iconPro_agenteia > img,.iconPro_agenteia .infraCorBarraSistema,#iconAIActions > img{{animation:none!important;}}
@media(prefers-color-scheme:dark){{.getPlataformAIButtom .sr-assistente-icone,.getPlataformAIButtom .cke_button__openai_icon{{color:#94a3b8!important;}}}}
'''
        for name,content in files.items():write(overlay/name,content)
    write(out/'icons/menu/botpro_icon.svg',SVG)
    patch(out,'js/sei-pro-editor.js',r"'Agente de intelig\u00EAncia artificial',\n                isNewEditor ? 'fab fa-robot roxoColor' : icon16baseOpenAI".replace(r'\n','\n'),"'Assistente de IA',\n                isNewEditor ? 'sr-assistente-icone' : icon16baseOpenAI")
    if not final:
        p=out/'js/init_agente.js';s=p.read_text(); start=s.index('function ga(){');end=s.index('function ha(){',start);body=s[start:end]
        if len(re.findall(r't\.setAttribute\("d","[^"\n]+"\)',body))!=1:raise ValueError('Ícone do menu não encontrado')
        body=re.sub(r't\.setAttribute\("d","[^"\n]+"\)',f't.setAttribute("d","{STAR}")',body,count=1)
        s=s[:start]+body+s[end:]
        s=unique(s,'a.textContent="Agente de IA"','a.textContent="Assistente de IA"')
        s=unique(s,'r.title="Abrir o Agente de IA do SEI Pro no painel lateral"','r.title="Abrir o Assistente de IA no painel lateral"')
        write(p,s)
    # Update only visible labels in legacy toolbar markup, not protocol strings, config keys or dispatch.
    for path in ['js/sei-functions-pro.js','js/sei-pro.js']:
        p=out/path;s=p.read_text()
        for old,new in [('data-spro-tip="Agente de IA"','data-spro-tip="Assistente de IA"'),('alt="Agente de IA" title="Agente de IA"','alt="Assistente de IA" title="Assistente de IA"'),('>Agente de IA</span>','>Assistente de IA</span>')]:
            s=s.replace(old,new)
        write(p,s)
    if not final:
        # Merely propose model on selecting Gemini, no automatic provider activation, billing, or fallback.
        patch(out,'js/agente/painel.js','modeloPadrao:"gemini-2.5-flash"','modeloPadrao:"gemini-4-hydrogen"')
    m=json.loads((out/'manifest.json').read_text());m['name']='SEI.RIO Essencial (SEI Pro Lab)';m['short_name']='SEI Pro Lab';m['version_name']='1.4 RC2 (núcleo 3.9.5)'
    if modernizar or final:
        update_libraries(out, final, atualizado=atualizado)
        m['version'] = '3.9.5.2' if final else '3.9.5.1'
        m['version_name'] = '1.4 (núcleo 3.9.5)' if final else '1.4 RC3 (núcleo 3.9.5)'
    if final:
        remove_legacy_pdf(out, m)
    if atualizado:
        install_updates(out, m)
        suspender_atividades_legadas(out, m)
        corrigir_locale_moment(out)
        aplicar_melhorias_v398(out)
        proteger_integracoes_editor(out)
        aplicar_personalizados(out, patch)
        aplicar_nova_aba_documento(out, patch)
        aplicar_exportacao_docx_fiel(out, patch)
        aplicar_identidade_municipal(out, patch)
        m['name'] = 'SEIRIO Plus — SEI.RIO Essencial'
        m['short_name'] = 'SEIRIO Plus'
        m['description'] = 'Adapta o SEI.Rio (Prefeitura do Rio) com temas WCAG AA, login legível, grade, árvore, editor, PDF local e assistente opcional.'
        m['homepage_url'] = 'https://sei-rio-extensoes.vercel.app/'
        m['author'] = 'Adaptação independente SEIRIO (base: SEI Pro Lab por Pedro Soares)'
        m.pop('options_page', None)
        if 'action' in m:
            m['action']['default_title'] = 'SEIRIO Plus — Configurações'
        m['version'] = '3.9.5.25'
        m['version_name'] = '1.5.13 (núcleo 3.9.5)'
    pwd=[c for c in m['content_scripts'] if 'js/init_pwd.js' in c.get('js',[])]
    if len(pwd)!=1:raise ValueError('Manifest original inesperado')
    if HOST+'/sip/*login.php*' not in pwd[0].setdefault('exclude_matches',[]):
        pwd[0]['exclude_matches'].append(HOST+'/sip/*login.php*')
    # A single consolidated extension, not a second active copy of upstream.
    tree_matches = (
        [HOST+'/sei/*controlador.php?acao=procedimento_visualizar*', HOST+'/sei/*controlador.php?acao=arvore_visualizar*']
        if atualizado else [HOST+'/sei/*controlador.php*']
    )
    m['content_scripts'] += [
        {'matches':[HOST+'/sip/*login.php*'],'js':['essencial/login.js'],'css':['essencial/login.css'],'run_at':'document_idle','all_frames':False},
        {'matches':[HOST+'/sei/*'],'css':['essencial/editor.css','essencial/ai.css'],'run_at':'document_start','all_frames':True},
        {'matches':[HOST+'/sei/*controlador.php?acao='+a+'*' for a in ['editor_montar','texto_padrao_interno_alterar','texto_padrao_interno_cadastrar','secao_modelo_alterar']],'js':['essencial/editor.js'],'run_at':'document_idle','all_frames':False},
        {'matches':tree_matches,'js':['essencial/tree.js'],'css':['essencial/tree.css'],'run_at':'document_idle','all_frames':True}
    ]
    write(out/'manifest.json',json.dumps(m,ensure_ascii=False,indent=2)+'\n')
    source_note = '''SEI.RIO Essencial 1.4 RC2 — candidata à homologação institucional\nBase: SEI Pro Lab, autoria e avisos originais preservados.\nFork municipal cd9d0d31d85b1a3d651ac33405fe560074a221dd, v3.9.5-rio.1.\nCódigo-fonte correspondente, personalizações, montagem e licença AGPL-3.0:\nhttps://github.com/WilsonMPeixoto-2/SEIRIO/tree/sei-rio-essencial-1-4\nCódigo original: https://github.com/SEI-Pro/sei-pro\nNão é release oficial do desenvolvedor original nem o ZIP 1.4 do checkpoint anterior.\nDesative (não remova) todas as versões SEI Pro / Essencial antigas antes de carregar esta extensão.\nNenhuma chave de IA incluída. Não habilite cobrança para testar o Gemini; confirme a política institucional antes de enviar documentos a provedor externo.\n'''
    if final:
        source_note = (
            'SEI.RIO Essencial 1.4 — versão estável do projeto\n'
            'Base municipal: SEI Pro Lab, v3.9.5-rio.1, autoria original preservada.\n'
            'Código correspondente e instruções de montagem (AGPL-3.0):\n'
            'https://github.com/WilsonMPeixoto-2/SEIRIO/tree/v3.9.5-rio.essencial-1.4\n'
            'Código original: https://github.com/SEI-Pro/sei-pro\n'
            'Licenças adicionais em licenses/essencial.\n'
        )
        license_path = license_path or Path(__file__).resolve().parent.parent / 'LICENSE.txt'
        if atualizado:
            source_note = (
                'SEIRIO Plus (SEI.RIO Essencial) 1.5.13 — versão modificada do SEI Pro Lab para o SEI.Rio\n'
                'Adaptação independente do SEI Pro Lab (criado por Pedro Soares e colaboradores), autoria original preservada.\n'
                'Base municipal: v3.9.5-rio.1 (cd9d0d31d85b1a3d651ac33405fe560074a221dd) + endurecimento próprio de segurança/privacidade/confiabilidade operacional + correções seletivas 3.9.6/3.9.7/3.9.8 + atualização completa de dependências e bibliotecas.\n'
                'Licença: GNU Affero General Public License v3.0 (AGPL-3.0) — texto integral em LICENSE.txt.\n'
                'Código-fonte exato, receita de montagem reproduzível e testes:\n'
                'https://github.com/WilsonMPeixoto-2/SEIRIO/tree/v3.9.5-rio.essencial-1.5.13\n'
                'Central pública e política de privacidade: https://sei-rio-extensoes.vercel.app/\n'
                'Projeto original: https://github.com/SEI-Pro/sei-pro\n'
                'Licenças de terceiros (Chart.js, Dropzone, DOMPurify, Font Awesome Free 5.15.4, html-to-docx, jQuery 4, jQuery Migrate, jQuery UI, JSZip, Leaflet, Lucide, Mammoth, Moment, Papa Parse, Tablesorter) em licenses/essencial.\n'
            )
    elif modernizar:
        source_note = source_note.replace('1.4 RC2', '1.4 RC3')
        source_note = source_note.replace('/tree/sei-rio-essencial-1-4', '')
        source_note += 'Bibliotecas atualizadas: DOMPurify 3.5.2, jQuery 3.8.0 e JSZip 3.10.2. Licenças em licenses/essencial.\n'
    write(out/'FONTE-E-LICENCA.txt', source_note)
    if license_path: shutil.copyfile(license_path,out/'LICENSE.txt')
    if inventory is not None:
        verify_build(out, inventory)
    print(f'Referências de recursos verificadas: {validate(out,m)}; grupos: {len(m["content_scripts"])}')
    # Stable order, timestamps and permissions.
    archive=Path(archive).resolve();archive.parent.mkdir(parents=True,exist_ok=True)
    with zipfile.ZipFile(archive,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
        for p in sorted(out.rglob('*')):
            if not p.is_file():continue
            entry=zipfile.ZipInfo(p.relative_to(out).as_posix(),date_time=(2026,12,1,0,0,0));entry.create_system=3;entry.external_attr=(0o100644)<<16;entry.compress_type=zipfile.ZIP_DEFLATED
            z.writestr(entry,p.read_bytes(),compress_type=zipfile.ZIP_DEFLATED,compresslevel=6)
    with zipfile.ZipFile(archive) as z:
        if z.testzip(): raise ValueError('CRC final inválido')
    print(f'{archive.name}: {archive.stat().st_size} bytes | sha256={hashlib.sha256(archive.read_bytes()).hexdigest()}')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--base', required=True)
    parser.add_argument('--legacy', help='ZIP 1.3: necessário somente para edições históricas.')
    parser.add_argument('--out', required=True)
    parser.add_argument('--zip', required=True)
    parser.add_argument('--license')
    editions = parser.add_mutually_exclusive_group()
    editions.add_argument('--modernizar', action='store_true', help='Gera a RC3 com bibliotecas atualizadas.')
    editions.add_argument('--final', metavar='PDF_DIST', help='Gera a 1.4 estável com PDF e Assistente recompilados.')
    editions.add_argument('--atualizado', metavar='DIST', help='Gera a versão atual a partir dos módulos recompilados e dos overlays versionados.')
    args = parser.parse_args()
    if not args.atualizado and not args.legacy:
        parser.error('--legacy é obrigatório nas edições históricas')
    assemble(args.base, args.legacy, args.out, args.zip, args.license, modernizar=args.modernizar,
             pdf_dist=args.atualizado or args.final, atualizado=args.atualizado is not None)
