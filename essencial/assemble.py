#!/usr/bin/env python3
"""Montagem reproduzível do SEI.RIO Essencial sobre a base municipal verificada.
No network, no credentials, no compilation or execution of downloaded JS.
"""
from pathlib import Path
import argparse, hashlib, json, re, shutil, stat, zipfile
from urllib.parse import quote

BASE_SHA='e68d0a72c7753cffdbd446cbcce834383e97bb50fae13807be6f2507708db358'
LEGACY_SHA='402072928b11c6840815286aecec5bf40c0f3eb790ec24ba6aa227870fd12e25'
HOST='https://prefeitura.sei.rio'
STAR='M12 2.5 14.6 9.4 21.5 12 14.6 14.6 12 21.5 9.4 14.6 2.5 12 9.4 9.4Z'
SVG=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#64748b"><path d="{STAR}"/></svg>\n'


VENDOR_DIR = Path(__file__).resolve().parent / 'vendor'
OVERLAY_FILES = ('login.js', 'login.css', 'editor.js', 'editor.css', 'tree.js', 'tree.css', 'ai.css')
UPDATED_LIBRARIES = {
    'purify.min.js': (
        'js/lib/purify.min.js',
        'a13be6d8a4a810f42894a3112b219d642e403146100afee22d923a0ae9476d64',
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
        'js/protecao-sessao.js', '816c510763df05851f2afd10ba42c345958a871dc6347930e3f498e370478049',
    ),
}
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


def install_updates(out, manifest):
    copy_checked_vendor(out, NOVAS_BIBLIOTECAS)
    for project in ('jquery-migrate', 'lucide', 'tablesorter'):
        filename = f'{project}-LICENSE.txt'
        shutil.copyfile(VENDOR_DIR / filename, out / 'licenses' / 'essencial' / filename)
    shutil.copyfile(VENDOR_DIR / 'jquery4-LICENSE.txt', out / 'licenses' / 'essencial' / 'jquery-LICENSE.txt')
    (out / JQUERY_ANTIGO).unlink()
    for group, key in (('content_scripts', 'js'), ('web_accessible_resources', 'resources')):
        for entry in manifest[group]:
            scripts = entry.get(key, [])
            if JQUERY_ANTIGO in scripts:
                index = scripts.index(JQUERY_ANTIGO)
                scripts[index:index + 1] = [JQUERY_NOVO, JQUERY_MIGRATE]
    # O SEI 5 usa o jQuery nativo da página. A extensão só instala o seu
    # no mundo da página quando o próprio SEI não oferece uma versão adequada.
    patch(out, 'js/init.js',
          f'$.getScript(getUrlExtension("{JQUERY_ANTIGO}"), function () {{\n'
          '        $.getScript(getUrlExtension("js/lib/jquery-ui.min.js"));\n'
          '    });',
          f'$.getScript(getUrlExtension("{JQUERY_NOVO}"), function () {{\n'
          f'        $.getScript(getUrlExtension("{JQUERY_MIGRATE}"), function () {{\n'
          '            $.getScript(getUrlExtension("js/lib/jquery-ui.min.js"));\n'
          '        });\n'
          '    });')
    patch(out, 'js/init_db.js', JQUERY_ANTIGO, JQUERY_NOVO)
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
          "// A visibilidade das acoes em lote segue as caixas marcadas de todas as tabelas,\n // e nao a classe visual da linha sob o mouse.\nvar observerBotoesMarcadosPro = null;\nvar timerBotoesMarcadosPro = null;\nvar tabelasBotoesMarcadosPro = '#tblProcessosRecebidos, #tblProcessosGerados, #tblProcessosDetalhado';\nfunction atualizarBotoesMarcadosPro() {\n    var marcados = $(tabelasBotoesMarcadosPro).find('tbody '+getElemCheckboxPro()+':checked').length > 0;\n    var botoes = $(`${divComandos}${infraBarraComandos}`).find('.iconPro_Observe');\n    botoes.toggleClass('botaoSEI_hide', !marcados);\n    if (marcados) {\n        removeDuplicateValue('#hdnRecebidosItensSelecionados');\n        removeDuplicateValue('#hdnGeradosItensSelecionados');\n    }\n}\nfunction agendarBotoesMarcadosPro() {\n    if (timerBotoesMarcadosPro !== null) return;\n    timerBotoesMarcadosPro = setTimeout(function(){\n        timerBotoesMarcadosPro = null;\n        atualizarBotoesMarcadosPro();\n    }, 0);\n}\nfunction ligarBotoesMarcadosPro() {\n    $(document).off('.sproBotoesMarcados').on('click.sproBotoesMarcados change.sproBotoesMarcados', tabelasBotoesMarcadosPro, agendarBotoesMarcadosPro);\n    if (observerBotoesMarcadosPro) observerBotoesMarcadosPro.disconnect();\n    observerBotoesMarcadosPro = new MutationObserver(agendarBotoesMarcadosPro);\n    $(tabelasBotoesMarcadosPro).each(function(){\n        observerBotoesMarcadosPro.observe(this, {\n            childList: true, subtree: true, attributes: true, attributeFilter: ['class','checked']\n        });\n    });\n    atualizarBotoesMarcadosPro();\n}\nfunction getNewTabProcesso() {\n    if (verifyConfigValue('reaberturaprogramada')) initNewBtnHome();\n\n    var iconLabel = localStorage.getItem('iconLabel');\n    var iconBoxSlim = localStorage.getItem('seiSlim');\n    setTimeout(function(){\n        ")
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
          "                // Ambos os campos chegam escapados de submitUploadArvore; nao escapar duas vezes.\n                valor = (k=='txtNumero' || k=='txtNomeArvore') ? parent.encodeURI_toHex(params.paramsForm[k].normalize('NFC')) : valor;")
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
        '    if (details.reason == "install") {\n'
        '      browser.tabs.create({ url: "https://seipro.app/" });\n'
        '    } else if (item.CheckTypes == undefined || item.CheckTypes.indexOf("hidemsgupdate") == -1) {\n'
        '      browser.tabs.create({ url: "https://seipro.app/pages/HISTORICO.html" + conviteDeAvaliacao(details.previousVersion) });\n'
        '    }',
        '    if (details.reason == "install" || item.CheckTypes == undefined || item.CheckTypes.indexOf("hidemsgupdate") == -1) {\n'
        '      browser.tabs.create({ url: "https://github.com/WilsonMPeixoto-2/sei-pro/releases/latest" });\n'
        '    }',
    )
    background = out / 'background.js'
    write(background, 'importScripts("js/aviso-atribuicao-bg.js");\n' + background.read_text(encoding='utf-8'))
    add_municipal_features(manifest)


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
        m['version'] = '3.9.5.10'
        m['version_name'] = '1.4.8 (núcleo 3.9.5)'
    pwd=[c for c in m['content_scripts'] if 'js/init_pwd.js' in c.get('js',[])]
    if len(pwd)!=1:raise ValueError('Manifest original inesperado')
    pwd[0].setdefault('exclude_matches',[]).append(HOST+'/sip/*login.php*')
    # A single consolidated extension, not a second active copy of upstream.
    m['content_scripts'] += [
        {'matches':[HOST+'/sip/*login.php*'],'js':['essencial/login.js'],'css':['essencial/login.css'],'run_at':'document_idle','all_frames':False},
        {'matches':[HOST+'/sei/*'],'css':['essencial/editor.css','essencial/ai.css'],'run_at':'document_start','all_frames':True},
        {'matches':[HOST+'/sei/*controlador.php?acao='+a+'*' for a in ['editor_montar','texto_padrao_interno_alterar','texto_padrao_interno_cadastrar','secao_modelo_alterar']],'js':['essencial/editor.js'],'run_at':'document_idle','all_frames':False},
        {'matches':[HOST+'/sei/*controlador.php*'],'js':['essencial/tree.js'],'css':['essencial/tree.css'],'run_at':'document_idle','all_frames':True}
    ]
    write(out/'manifest.json',json.dumps(m,ensure_ascii=False,indent=2)+'\n')
    source_note = '''SEI.RIO Essencial 1.4 RC2 — candidata à homologação institucional\nBase: SEI Pro Lab, autoria e avisos originais preservados.\nFork municipal cd9d0d31d85b1a3d651ac33405fe560074a221dd, v3.9.5-rio.1.\nCódigo-fonte correspondente, personalizações, montagem e licença AGPL-3.0:\nhttps://github.com/WilsonMPeixoto-2/sei-pro/tree/sei-rio-essencial-1-4\nCódigo original: https://github.com/SEI-Pro/sei-pro\nNão é release oficial do desenvolvedor original nem o ZIP 1.4 do checkpoint anterior.\nDesative (não remova) todas as versões SEI Pro / Essencial antigas antes de carregar esta extensão.\nNenhuma chave de IA incluída. Não habilite cobrança para testar o Gemini; confirme a política institucional antes de enviar documentos a provedor externo.\n'''
    if final:
        source_note = (
            'SEI.RIO Essencial 1.4 — versão estável do projeto\n'
            'Base municipal: SEI Pro Lab, v3.9.5-rio.1, autoria original preservada.\n'
            'Código correspondente e instruções de montagem (AGPL-3.0):\n'
            'https://github.com/WilsonMPeixoto-2/sei-pro/tree/v3.9.5-rio.essencial-1.4\n'
            'Código original: https://github.com/SEI-Pro/sei-pro\n'
            'Licenças adicionais em licenses/essencial.\n'
        )
        license_path = license_path or Path(__file__).resolve().parent.parent / 'LICENSE.txt'
        if atualizado:
            source_note = source_note.replace('1.4 ', '1.4.8 ').replace('essencial-1.4\n', 'essencial-1.4.8\n')
    elif modernizar:
        source_note = source_note.replace('1.4 RC2', '1.4 RC3')
        source_note = source_note.replace('/tree/sei-rio-essencial-1-4', '')
        source_note += 'Bibliotecas atualizadas: DOMPurify 3.5.1, jQuery 3.8.0 e JSZip 3.10.2. Licenças em licenses/essencial.\n'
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
