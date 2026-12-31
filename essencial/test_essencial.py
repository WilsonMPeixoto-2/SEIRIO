"""Offline regression tests. No SEI requests, credentials or API calls."""
import json, os, pathlib, re, subprocess, sys, tempfile, unittest
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(sys.argv.pop(1)).resolve()
ATUALIZADO = '--atualizado' in sys.argv
FINAL = ATUALIZADO or '--final' in sys.argv
MODERNIZED = FINAL or '--modernizar' in sys.argv
for flag in ('--modernizar', '--final', '--atualizado'):
    if flag in sys.argv:
        sys.argv.remove(flag)
CAPTURES = pathlib.Path(os.environ.get('SEI_ESSENCIAL_CAPTURAS', pathlib.Path(__file__).parent / 'capturas'))
CAPTURES.mkdir(exist_ok=True)

def asset(name): return ROOT / 'essencial' / name

class TestAssembly(unittest.TestCase):
    def test_manifest_is_single_lab_and_excludes_legacy_login(self):
        m = json.loads((ROOT/'manifest.json').read_text())
        if ATUALIZADO:
            self.assertEqual(m['name'], 'SEIRIO Plus — SEI.RIO Essencial')
            self.assertEqual(m['short_name'], 'SEIRIO Plus')
            self.assertEqual((m['version'], m['version_name']), ('3.9.5.29', '1.5.17 (núcleo 3.9.5)'))
            self.assertNotIn('options_page', m)
            self.assertEqual(m['options_ui']['page'], 'html/options.html')
            self.assertLessEqual(len(m['description']), 132)
            self.assertEqual(m['optional_permissions'], ['notifications', 'downloads', 'idle'])
            # Escopo estrito a https://prefeitura.sei.rio/* (sem *.br / *.org / *.rio genéricos).
            for c in m['content_scripts']:
                for pat in c.get('matches', []) + c.get('exclude_matches', []):
                    self.assertTrue(pat.startswith('https://prefeitura.sei.rio/'), f'Match amplo inesperado: {pat}')
            for w in m.get('web_accessible_resources', []):
                self.assertEqual(w['matches'], ['https://prefeitura.sei.rio/*'])
            scripts = {p for c in m['content_scripts'] for p in c.get('js', [])}
            self.assertTrue({
                'js/init_aviso_atribuicao.js', 'js/init_base_conhecimento.js', 'js/protecao-sessao.js',
            }.issubset(scripts))
            self.assertNotIn('js/lib/jquery-3.4.1.min.js', scripts)
            # Font Awesome Pro removido; apenas Font Awesome 5 Free (.woff2).
            self.assertFalse((ROOT / 'css/fontawesome.pro.min.css').exists())
            self.assertFalse((ROOT / 'webfonts/pro').exists())
            wf_files = sorted(p.name for p in (ROOT / 'webfonts').iterdir())
            self.assertEqual(wf_files, ['fa-brands-400.woff2', 'fa-regular-400.woff2', 'fa-solid-900.woff2'])
            fa_css = (ROOT / 'css/fontawesome.min.css').read_text(encoding='utf-8')
            self.assertIn('Font Awesome Free 5.15.4', fa_css)
            init_db_js = (ROOT / 'js/init_db.js').read_text(encoding='utf-8')
            self.assertIn('ev.origin !== window.location.origin', init_db_js)
            self.assertNotIn('../webfonts/', fa_css)
            self.assertIn('.fa-book-spells:before', fa_css)
            self.assertIn('.fad {', fa_css)
            # Bibliotecas 3.9.7 + atualizações 1.5.1 + remoção de arquivos mortos.
            self.assertIn('2.31.0', (ROOT / 'js/lib/moment.min.js').read_text(encoding='utf-8'))
            self.assertIn('Papa Parse\nv5.7.2', (ROOT / 'js/lib/papaparse.js').read_text(encoding='utf-8'))
            self.assertIn('Leaflet 1.9.4', (ROOT / 'js/lib/leaflet.js').read_text(encoding='utf-8'))
            lf_css = (ROOT / 'css/leaflet.css').read_text(encoding='utf-8')
            self.assertIn('.leaflet-control-geocoder {', lf_css)
            self.assertIn('.leaflet-pane', lf_css)
            for lic in (
                'fontawesome-free-LICENSE.txt', 'moment-LICENSE.txt', 'papaparse-LICENSE.txt',
                'leaflet-LICENSE.txt', 'mammoth-LICENSE.txt', 'html-to-docx-LICENSE.txt',
            ):
                self.assertTrue((ROOT / 'licenses/essencial' / lic).is_file(), lic)
            self.assertTrue((ROOT / 'js/lib/chosenImage.jquery.js').is_file())
            self.assertTrue((ROOT / 'js/lib/jquery-preservar-plugins-pro.js').is_file())
            self.assertIn('js/lib/chosenImage.jquery.js', scripts)
            self.assertIn('useBackendTranslations: false', (ROOT / 'js/modules/editor/image-editor.js').read_text(encoding='utf-8'))
            self.assertIn("scriptCharset: 'UTF-8'", (ROOT / 'js/sei-functions-pro.js').read_text(encoding='utf-8'))
            self.assertIn('data-cke-spro-comprimir', (ROOT / 'js/modules/editor/image-base64.js').read_text(encoding='utf-8'))
            self.assertNotIn('data-cke-quality-applied', (ROOT / 'js/modules/editor/image-base64.js').read_text(encoding='utf-8'))
            self.assertNotIn('jquery-table-edit.min.js', (ROOT / 'js/sei-pro.js').read_text(encoding='utf-8'))
            self.assertIn('Array.isArray(listProcessos)', (ROOT / 'js/sei-pro-all.js').read_text(encoding='utf-8'))
            self.assertNotIn('js/lib/modalLink.js', (ROOT / 'js/sei-pro-all.js').read_text(encoding='utf-8'))
            self.assertIn('id="abrirPainelLateral"', (ROOT / 'html/options.html').read_text(encoding='utf-8'))
            self.assertIn('seirio_perfis_segredos_v1', (ROOT / 'js/init.js').read_text(encoding='utf-8'))
            self.assertIn('jquery-preservar-plugins-pro.js', (ROOT / 'js/init.js').read_text(encoding='utf-8'))
            init_js = (ROOT / 'js/init.js').read_text(encoding='utf-8')
            init_all_js = (ROOT / 'js/init_all.js').read_text(encoding='utf-8')
            self.assertIn('"data-style": "seipro-style"', init_js)
            self.assertIn('"data-style": "seipro-style"', init_all_js)
            self.assertNotIn('datastyle: "seipro-style"', init_all_js)
            self.assertIn("item.name !== 'gerenciaratividades'", init_js)
            self.assertIn("{name: 'gerenciaratividades', value: false}", init_js)
            self.assertNotIn('$.getScript(getUrlExtension("js/sei-pro-atividades.js"))', init_js)
            self.assertNotIn('$.getScript(getUrlExtension("js/sei-pro-projetos.js"))', init_js)
            self.assertFalse(any(p in ("js/sei-pro-atividades.js", "js/sei-pro-projetos.js") for g in m["web_accessible_resources"] for p in g["resources"]))
            self.assertIn("localStorage.removeItem('configBasePro_atividades')", init_js)
            self.assertIn("typeof checkConfigValue === 'function'", init_js)
            self.assertIn('navegador.runtime.lastError', init_js)
            self.assertNotIn("if (typeof $().chosen === 'undefined')", init_all_js)
            self.assertIn('window.chosenPedidoPaginaPro', init_all_js)
            self.assertIn('script[src*="/js/lib/chosen.jquery.min.js"]', init_all_js)
            self.assertIn('chrome.runtime.id', (ROOT / 'js/init_db.js').read_text(encoding='utf-8'))
            agente_css = (ROOT / 'css/agente.css').read_text(encoding='utf-8')
            self.assertIn('--trilho:', agente_css)
            self.assertIn('--borda-controle:', agente_css)
            self.assertIn('prefers-reduced-motion: reduce', agente_css)
            seipro_ui_css = (ROOT / 'css/seipro-ui.css').read_text(encoding='utf-8')
            page_css = (ROOT / 'html/page.css').read_text(encoding='utf-8')
            self.assertIn('--cinza-icone: #6E695E;', seipro_ui_css)
            self.assertIn('--cinza-trilho: #8C867A;', seipro_ui_css)
            self.assertIn('--cinza-icone: #8D9AA8;', seipro_ui_css)
            self.assertIn('--cinza-trilho: #5D6E82;', seipro_ui_css)
            self.assertIn('background: var(--sobre-azul);', page_css)
            self.assertIn('color: var(--verde-texto);', page_css)
            fpdf_init = (ROOT / 'js/init_ferramentaspdf.js').read_text(encoding='utf-8')
            self.assertIn('removeListener', fpdf_init)
            self.assertIn('pagehide', fpdf_init)
            self.assertIn('pageshow', fpdf_init)
            self.assertIn('pageshow', (ROOT / 'js/init_aviso_atribuicao.js').read_text(encoding='utf-8'))
            for dead in (
                'js/lib/_chosen.jquery.min.js', 'js/lib/modalLink.js', 'js/sei-nucleo.js',
                'js/ponte-firefox.js', 'js/lib/ckeditor/tableselection.js',
                'js/lib/ckeditor/tableselection.css', 'css/tableselection.css',
                'jsconfig.json', 'icons/menu/botpro.webm', 'icons/antaq',
            ):
                self.assertFalse((ROOT / dead).exists(), dead)
            # Segurança MV3: zero new Function, zero chave em localStorage/console, zero escrita via DOM/URL.
            self.assertNotIn('new Function(', (ROOT / 'js/sei-functions-pro.js').read_text(encoding='utf-8'))
            self.assertNotIn('new Function(', (ROOT / 'js/sei-pro.js').read_text(encoding='utf-8'))
            init_db = (ROOT / 'js/init_db.js').read_text(encoding='utf-8')
            self.assertNotIn('    observeAcaoPro();', init_db)
            self.assertNotIn('    changeBasePro();', init_db)
            self.assertNotIn('console.log({URL_API:', init_db)
            self.assertNotIn("localStorage.setItem('configBasePro_'+plataform", init_js)
            self.assertNotIn('KEY_USER: p.KEY_USER', init_js)
            self.assertNotIn('KEY_USER: perfil.KEY_USER', init_js)
            self.assertNotIn("paraPagina.push(dataValues[k])", init_db)
            painel = (ROOT / 'js/agente/painel.js').read_text(encoding='utf-8')
            self.assertIn('icons/lab/icon-128.png', painel)
            self.assertIsNone(re.search(r'iconUrl\s*:\s*[^,}]*\.svg', painel))
            self.assertNotIn('$.isArray(', (ROOT / 'js/modules/editor/citacao.js').read_text(encoding='utf-8'))
            for rel in ('js/sei-pro-atividades.js', 'js/sei-pro-projetos.js'):
                self.assertFalse((ROOT / rel).exists(), rel)
            bg = (ROOT / 'background.js').read_text(encoding='utf-8')
            self.assertIn('icons/lab/icon-128.png', bg)
            self.assertNotIn('botpro_icon.svg', bg)
            self.assertNotIn('https://seipro.app/', bg)
            self.assertNotIn('hidemsgupdate', bg.split('function AbrirUrlSeiPro')[1].split('if (isChrome)')[0])
            self.assertIn('sender.id === browser.runtime.id', bg)
            self.assertIn('void browser.runtime.lastError', bg)
            agente_aba = (ROOT / 'js/init_agente.js').read_text(encoding='utf-8')
            self.assertIn('pagehide', agente_aba)
            self.assertIn('pageshow', agente_aba)
            self.assertIn("hasAttribute('data-spro-estilo2')", (ROOT / 'js/sei-pro-all.js').read_text(encoding='utf-8'))
            estilo = (ROOT / 'js/init_estilo.js').read_text(encoding='utf-8')
            self.assertIn('fundoClaro', estilo)
            self.assertIn('.ui-state-active', estilo)
        else:
            self.assertEqual(m['name'], 'SEI.RIO Essencial (SEI Pro Lab)')
            self.assertEqual(m['short_name'], 'SEI Pro Lab')
            if FINAL:
                self.assertEqual((m['version'], m['version_name']), ('3.9.5.2', '1.4 (núcleo 3.9.5)'))
            elif MODERNIZED:
                self.assertEqual((m['version'], m['version_name']), ('3.9.5.1', '1.4 RC3 (núcleo 3.9.5)'))
            else:
                self.assertEqual((m['version'], m['version_name']), ('3.9.5', '1.4 RC2 (núcleo 3.9.5)'))
        self.assertEqual(m['permissions'], ['storage','sidePanel','alarms'])
        old = [c for c in m['content_scripts'] if 'js/init_pwd.js' in c.get('js', [])]
        self.assertEqual(len(old),1)
        self.assertIn('https://prefeitura.sei.rio/sip/*login.php*',old[0]['exclude_matches'])
        self.assertTrue(any('js/init_agente.js' in c.get('js',[]) for c in m['content_scripts']))
        for c in m['content_scripts']:
            for p in c.get('js',[])+c.get('css',[]): self.assertTrue((ROOT/p).is_file(),p)
        for name in ('login.js','login.css','editor.js','editor.css','tree.js','tree.css','ai.css'):
            self.assertTrue(asset(name).exists(),name)
    @unittest.skipUnless(ATUALIZADO, 'Overlays versionados no modo atualizado')
    @unittest.skipUnless(ATUALIZADO, 'Identidade municipal do Plus')
    def test_branding_preserves_assets_and_upstream_contract(self):
        from branding_municipal import BRAND_PNG_SHA
        import hashlib, struct
        m = json.loads((ROOT / 'manifest.json').read_text(encoding='utf-8'))
        for tamanho in (16, 32, 48, 128):
            caminho = m['icons'][str(tamanho)]
            png = (ROOT / caminho).read_bytes()
            self.assertEqual(hashlib.sha256(png).hexdigest(), BRAND_PNG_SHA[tamanho], caminho)
            self.assertEqual(struct.unpack('>II', png[16:24]), (tamanho, tamanho))
        for tamanho, esperado in BRAND_PNG_SHA.items():
            for diretorio in ('icons', 'icons/lab'):
                caminho = ROOT / diretorio / f'icon-{tamanho}.png'
                if caminho.is_file():
                    self.assertEqual(hashlib.sha256(caminho.read_bytes()).hexdigest(), esperado, str(caminho))
        for caminho in (ROOT / 'html').glob('*.html'):
            html = caminho.read_text(encoding='utf-8')
            self.assertNotRegex(html, r'<title>[^<]*SEI Pro[^<]*</title>', caminho.name)
        for nome in ('options', 'agente', 'fluxos', 'ferramentas-pdf'):
            html = (ROOT / 'html' / f'{nome}.html').read_text(encoding='utf-8')
            self.assertIn('SEIRIO Plus', html, nome)
            self.assertIn('../css/seirio-brand.css', html, nome)
        css = (ROOT / 'css/seirio-brand.css').read_text(encoding='utf-8')
        for token in ('#0b1220', '#121f32', '#17283d', '#546f8c', '#f3f8ff', '#c5d4e4', '#45d6ef', '#06212d'):
            self.assertIn(token, css)
        legado = (ROOT / 'js/sei-functions-pro.js').read_text(encoding='utf-8')
        self.assertIn("NAMESPACE_SPRO == 'SEI Pro Lab' || NAMESPACE_SPRO == 'SEIRIO Plus'", legado)
        self.assertIn('IDS_LOJA_SEIPRO', legado)
        self.assertIn('"label": "SEIRIO Plus"', legado)
        self.assertNotIn('"label": "SEI Pro Lab"', legado)
        imagem = (ROOT / 'js/modules/editor/image-editor.js').read_text(encoding='utf-8')
        self.assertIn("nome: 'seiProFormatarImagem', label: 'Formatar imagem (SEIRIO Plus)', rotuloMenu: 'Formatar Imagem'", imagem)
        self.assertIn("nome: 'seiProEditarImagem', label: 'Editar imagem (SEIRIO Plus)', rotuloMenu: 'Editar Imagem'", imagem)
        self.assertIn("executar: function (editor, img) { if (typeof openDialogUploadImgBase64 === 'function') openDialogUploadImgBase64(editor, img); }", imagem)
        self.assertIn("executar: function (editor, img) { openImageEditorPro(null, img); }", imagem)
        fundo = (ROOT / 'js/modules/editor/image-background.js').read_text(encoding='utf-8')
        self.assertIn(r"r\u00F3tulo recuperado pelo SEIRIO Plus)", fundo)
        self.assertIn('imgBgAncora', fundo)
        self.assertIn('TITULO_RECUPERADO', fundo)
        self.assertIn('seipro-imagebg-print', fundo)
        tabela = (ROOT / 'js/sei-pro-editor.js').read_text(encoding='utf-8')
        self.assertIn("grupo.className = 'spro-grupo-tabela';", tabela)
        self.assertIn("grupo.setAttribute('role', 'group');", tabela)
        self.assertIn("grupo.setAttribute('aria-label', 'Tabela (SEIRIO Plus)');", tabela)
        self.assertIn('htmlPro($(grupo), htmlTabela);', tabela)
        self.assertNotIn('Formatar imagem (SEI Pro)', imagem)
        self.assertNotIn('Editar imagem (SEI Pro)', imagem)
        self.assertNotIn('Tabela (SEI Pro)', tabela)
        credito = (ROOT / 'FONTE-E-LICENCA.txt').read_text(encoding='utf-8')
        self.assertIn('SEI Pro Lab (criado por Pedro Soares e colaboradores)', credito)
        self.assertIn('https://github.com/SEI-Pro/sei-pro', credito)
        self.assertIn('AGPL-3.0', credito)
        self.assertEqual((ROOT / 'essencial/login.js').read_bytes(),
                         (pathlib.Path(__file__).parent / 'overlay/login.js').read_bytes())

    @unittest.skipUnless(ATUALIZADO, 'Inventário das referências residuais à marca upstream')
    def test_report_residual_upstream_branding(self):
        from collections import Counter
        # Inventário de auditoria, não uma substituição cega. Os contratos,
        # diagnósticos e créditos devem continuar reconhecíveis. As ocorrências
        # ambíguas são enviadas para revisão humana no log do ZIP efetivo.
        marcador = re.compile(r'\bSEI(?:[ -]|\\u0020|&nbsp;)Pro(?: Lab)?\b', re.IGNORECASE)
        totais = Counter()
        revisar = []
        for pasta, sufixos in (('html', {'.html', '.js'}), ('js', {'.js'}), ('css', {'.css'})):
            for caminho in sorted((ROOT / pasta).rglob('*')):
                if not caminho.is_file() or caminho.suffix not in sufixos:
                    continue
                relativo = caminho.relative_to(ROOT).as_posix()
                if relativo.startswith('js/lib/'):
                    continue  # distribuições externas; não são produto municipal
                texto = caminho.read_text(encoding='utf-8', errors='replace')
                by_file = Counter()
                for match in marcador.finditer(texto):
                    antes = texto[max(0, match.start() - 100):match.start()]
                    depois = texto[match.end():match.end() + 100]
                    trecho = antes + match.group() + depois
                    categoria = 'revisar'
                    if re.search(r'Downloads[/\\\\]|SEI Pro/|sei-pro-agente\.json', trecho, re.IGNORECASE):
                        categoria = 'caminho_ou_nome_legado'
                    elif re.search(r'NAMESPACE_SPRO|IDS_LOJA_SEIPRO|short_name|clientInfo|===|!==|==|!=', trecho):
                        categoria = 'contrato_compatibilidade'
                    elif re.search(r'console\.(?:warn|log|error|info|debug)', antes):
                        categoria = 'diagnostico'
                    elif re.search(r'github\.com/SEI-Pro/|seipro\.app|AGPL|autoria', trecho, re.IGNORECASE):
                        categoria = 'documentacao_autoria'
                    elif re.search(r'Dados internos do SEI Pro|gerada pelo SEI Pro|gerado pelo SEI Pro|regrava este texto|Gerado automaticamente', trecho, re.IGNORECASE):
                        categoria = 'metadado_sincronizacao'
                    else:
                        linha = texto.rfind('\n', 0, match.start()) + 1
                        prefixo = texto[linha:match.start()].lstrip()
                        if prefixo.startswith(('//', '*', '/*')):
                            categoria = 'comentario'
                    by_file[categoria] += 1
                    totais[categoria] += 1
                    if categoria == 'revisar' and len(revisar) < 60:
                        claro = ' '.join(trecho.split())
                        revisar.append({'arquivo': relativo, 'trecho': claro[:200]})
                if by_file:
                    print('MARCA_RESIDUAL', relativo, json.dumps(dict(by_file), ensure_ascii=False, sort_keys=True))
        print('MARCA_RESIDUAL_TOTAL', json.dumps(dict(totais), ensure_ascii=False, sort_keys=True))
        for item in revisar:
            print('MARCA_RESIDUAL_REVISAR', json.dumps(item, ensure_ascii=False))
        # O inventário informativo é complementar aos guards estritos de
        # títulos, ícones, créditos e contrato Lab testados acima.

    def test_overlays_use_versioned_files_without_legacy_zip(self):
        from assemble import OVERLAY_FILES, install_current_overlays
        source = pathlib.Path(__file__).parent / 'overlay'
        self.assertEqual(set(OVERLAY_FILES), {p.name for p in source.iterdir()})
        with tempfile.TemporaryDirectory() as temp:
            target = pathlib.Path(temp)
            install_current_overlays(target)
            self.assertEqual({p.name for p in target.iterdir()}, set(OVERLAY_FILES))
            for name in OVERLAY_FILES:
                self.assertEqual((target / name).read_bytes(), (source / name).read_bytes(), name)
                self.assertEqual(asset(name).read_bytes(), (source / name).read_bytes(), name)

    @unittest.skipUnless(ATUALIZADO, 'Bundles recompilados no modo atualizado')
    def test_storage_modules_are_rebuilt_and_shipped(self):
        expected = (
            'js/init_favoritos.js',
            'js/favoritos/app.js',
            'js/favoritos/painel.js',
            'js/favoritos/opcoes.js',
            'html/favoritos.html',
            'html/painel.html',
            'css/favoritos.css',
            'css/painel.css',
            'js/init_historico.js',
            'js/historico/app.js',
            'html/historico.html',
            'css/historico.css',
            'js/init_demandas.js',
            'js/demandas/app.js',
            'js/demandas/pagina.js',
            'js/demandas/balao.js',
            'js/demandas/pagina-comum.js',
            'html/demandas.html',
            'css/demandas.css',
        )
        for rel in expected:
            self.assertTrue((ROOT / rel).is_file(), rel)
        # A proteção está no código compilado, não apenas no adaptador fonte.
        for rel in ('js/init_favoritos.js', 'js/init_historico.js', 'js/demandas/pagina.js', 'js/demandas/app.js'):
            code = (ROOT / rel).read_text(encoding='utf-8')
            self.assertIn('Extension context invalidated', code, rel)
            self.assertRegex(code, r'try\{[^{}]*\.removeListener\([^{}]*\)\}catch', rel)

    @unittest.skipUnless(ATUALIZADO and os.environ.get('SEI_ESSENCIAL_BUILD'), 'Requer o inventário recompilado')
    def test_inventory_detects_missing_or_stale_shared_bundle(self):
        import zipfile
        from assemble import read_build_inventory, verify_build

        inventory = read_build_inventory(os.environ['SEI_ESSENCIAL_BUILD'])
        verify_build(ROOT, inventory)
        area = 'sei-comum/src/armazenamento/area.ts'
        tema = 'sei-comum/src/tema/painel.ts'
        for path, dependency in {
            'js/init_processo_arvore.js': area,
            'js/init_processo_capa.js': area,
            'js/acoes-lote/app.js': tema,
            'js/documentos-lote/app.js': tema,
            'js/processos-lote/app.js': tema,
            'js/link-permanente/app.js': tema,
            'js/comparador/app.js': tema,
        }.items():
            self.assertIn(dependency, inventory[path]['inputs'], path)

        path = 'js/acoes-lote/app.js'
        base = pathlib.Path(__file__).resolve().parents[1] / 'sei-pro-rio-5.0.5.zip'
        with tempfile.TemporaryDirectory() as temp, zipfile.ZipFile(base) as archive:
            target = pathlib.Path(temp) / path
            target.parent.mkdir(parents=True)
            expected = {path: inventory[path]}
            with self.assertRaisesRegex(ValueError, re.escape(path)):
                verify_build(temp, expected)
            target.write_bytes(archive.read(path))
            with self.assertRaisesRegex(ValueError, re.escape(path)):
                verify_build(temp, expected)
            target.write_bytes((ROOT / path).read_bytes())
            verify_build(temp, expected)

    @unittest.skipUnless(ATUALIZADO, 'Protecoes municipais do editor')
    def test_external_editor_integrations_require_intent(self):
        result = subprocess.run(['node', str(pathlib.Path(__file__).with_name('test_integracoes_editor.cjs')), str(ROOT / 'js/editor/pagina.js')], capture_output=True, text=True, timeout=30)
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)

    @unittest.skipUnless(ATUALIZADO, 'Preservação de Observações no SEI')
    def test_personalizados_preservam_observacoes(self):
        result = subprocess.run(['node', str(pathlib.Path(__file__).with_name('test_personalizados_municipais.cjs')), str(ROOT)], capture_output=True, text=True, timeout=30)
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)

    @unittest.skipUnless(ATUALIZADO, 'Barra municipal de documentos')
    def test_barra_documento_sei5(self):
        result = subprocess.run(['node', str(pathlib.Path(__file__).with_name('test_barra_documento_municipal.cjs')), str(ROOT)], capture_output=True, text=True, timeout=30)
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)

    @unittest.skipUnless(ATUALIZADO, 'Exportação DOCX local e fiel')
    def test_docx_export_municipal(self):
        result = subprocess.run(['node', str(pathlib.Path(__file__).with_name('test_docx_municipal.cjs')), str(ROOT)], capture_output=True, text=True, timeout=30)
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)

    @unittest.skipUnless(ATUALIZADO, 'Melhorias seletivas do upstream v3.9.8')
    def test_melhorias_v398(self):
        result = subprocess.run(['node', str(pathlib.Path(__file__).with_name('test_melhorias_v398.cjs')), str(ROOT)], capture_output=True, text=True, timeout=30)
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)

    @unittest.skipUnless(ATUALIZADO, 'Proteção de sessão municipal')
    def test_protecao_sessao(self):
        result = subprocess.run(['node', str(pathlib.Path(__file__).with_name('test_protecao_sessao.cjs')), str(ROOT)], capture_output=True, text=True, timeout=30)
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)

    def test_agent_original_entrypoints_preserved(self):
        s=(ROOT/'js/init_agente.js').read_text()
        self.assertIn('tipo:"abrirAgente"',s)
        self.assertIn('.textContent="Assistente de IA"',s)
        self.assertIn('e.data?.__seiProAgente==="abrir"',s)
        self.assertNotIn('fa-robot roxoColor',(ROOT/'js/sei-pro-editor.js').read_text())
        self.assertIn('sr-assistente-icone',(ROOT/'js/sei-pro-editor.js').read_text())
        self.assertIn('getPlataformAIButtom',(ROOT/'js/sei-pro-editor.js').read_text())
        self.assertIn('.getPlataformAIButtom',asset('editor.js').read_text())
        if not ATUALIZADO:
            self.assertIn('modeloPadrao:"gemini-4-hydrogen"',(ROOT/'js/agente/painel.js').read_text())
        self.assertNotIn('.getPlataformAIButtom,.iconPro_agenteia,#iconAIActions,#seiProAgenteMenu',asset('editor.css').read_text())

class TestBrowser(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.pw = sync_playwright().start()
        cls.addClassCleanup(cls.pw.stop)
        cls.browser = cls.pw.chromium.launch(
            executable_path=os.environ.get('SEI_ESSENCIAL_CHROMIUM'),
            headless=True,
            args=['--no-sandbox', '--disable-dev-shm-usage'],
        )
        cls.addClassCleanup(cls.browser.close)
    def setUp(self):
        self.context=self.browser.new_context(viewport={'width':1000,'height':760})
        self.context.route('**/*',lambda route: route.abort()) # prohibit actual network
        self.page=self.context.new_page();self.errors=[];self.page.on('pageerror',lambda e:self.errors.append(str(e)))
    def tearDown(self):
        self.context.close();self.assertEqual(self.errors,[])
    def load(self, html, *names):
        self.page.set_content(html)
        for n in names:
            if n.endswith('.css'): self.page.add_style_tag(path=asset(n))
            else:self.page.add_script_tag(path=asset(n))
    def add_library(self, name):
        self.page.add_script_tag(path=ROOT / 'js' / 'lib' / name)

    def add_jquery(self):
        if ATUALIZADO:
            self.add_library('jquery-4.1.0.min.js')
            self.add_library('jquery-migrate-4.0.2.min.js')
        else:
            self.add_library('jquery-3.4.1.min.js')

    @unittest.skipUnless(ATUALIZADO, 'Bibliotecas atuais e contrato de fila de upload')
    def test_chart_and_dropzone_local_contract(self):
        # A rota sintética intercepta o único POST; tráfego real segue bloqueado.
        requests = []
        def fixture(route):
            requests.append((route.request.method, route.request.post_data or ''))
            route.fulfill(status=200, headers={'access-control-allow-origin': '*'},
                          body='codigo#arquivo#ok')
        self.page.route('https://fixture.invalid/upload', fixture)
        self.page.set_content('<canvas id="chart" width="300" height="150"></canvas>'
                              '<div id="u"><button id="dz-infoupload">Add</button></div>'
                              '<div id="uploadListPro"></div>')
        self.add_library('chart.min.js')
        self.assertEqual(self.page.evaluate('''() => {
            const plot = new Chart(document.querySelector('#chart'), {
                type: 'bar', data: {labels: ['A','B'], datasets: [{label:'fixture',data:[1,3]}]},
                options: {animation:false,responsive:false}
            });
            const result = [Chart.version, plot.data.labels, plot.data.datasets[0].data];
            plot.destroy(); return result;
        }'''), ['4.6.4', ['A','B'], [1,3]])
        self.add_library('dropzone.min.js')
        self.assertEqual(self.page.evaluate('Dropzone.version'), '6.3.5')
        self.page.evaluate(r'''() => {
            window.events = [];
            window.dz = new Dropzone('#u', {
              url:'https://fixture.invalid/upload', createImageThumbnails:false,
              autoProcessQueue:false, parallelUploads:1, clickable:'#dz-infoupload',
              previewsContainer:'#uploadListPro', timeout:900000, paramName:'filArquivo',
              renameFile: f => f.name.normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[&/\#+()$~%'":*?<>{}]/g,'_'),
              acceptedFiles:'.pdf',
              previewTemplate:'<div class="dz-preview"><span data-dz-name></span><span data-dz-size></span><span data-dz-errormessage></span><span data-dz-uploadprogress></span><button data-dz-remove>Excluir</button></div>'
            });
            dz.on('addedfiles', f=>events.push(['addedfiles',f.length,dz.getQueuedFiles().length]));
            dz.on('success', f=>events.push(['success',f.xhr.response,f.upload.filename]));
        }''')
        self.page.locator('input[type=file]').set_input_files([
            {'name':'Ata & reunião.pdf','mimeType':'application/pdf','buffer':b'fixture A'},
            {'name':'B.pdf','mimeType':'application/pdf','buffer':b'fixture B'},
        ])
        self.assertEqual(self.page.evaluate('dz.getQueuedFiles().map(f=>f.name)'), ['Ata & reunião.pdf','B.pdf'])
        self.assertEqual(self.page.evaluate('events'), [['addedfiles',2,2]])
        self.assertEqual(self.page.locator('.dz-preview').count(), 2)
        self.assertEqual(requests, [])
        self.page.evaluate('dz.processQueue()')
        self.page.wait_for_function("events.some(e=>e[0]==='success')")
        self.assertEqual(self.page.evaluate('events[-1] || events[events.length-1]'),
                         ['success','codigo#arquivo#ok','Ata _ reuniao.pdf'])
        self.assertEqual(self.page.evaluate('dz.getQueuedFiles().map(f=>f.name)'), ['B.pdf'])
        self.assertEqual(self.page.locator('[data-dz-name]').first.text_content(), 'Ata & reunião.pdf')
        self.assertEqual(len(requests),1)
        self.assertEqual(requests[0][0],'POST')
        self.assertIn('name="filArquivo"',requests[0][1])
        self.assertIn('Ata _ reuniao.pdf',requests[0][1])
        self.page.evaluate('dz.destroy()')
        self.assertFalse(self.page.evaluate("!!document.querySelector('#u').dropzone"))
        self.assertEqual(self.page.locator('input[type=file]').count(),0)

    @unittest.skipUnless(ATUALIZADO, 'Proteção de sessão e navegação por teclado')
    def test_session_warning_confirmation_and_keyboard(self):
        url = 'https://fixture.invalid/sei/controlador.php?acao=procedimento_controlar'
        self.context.route(url, lambda route: route.fulfill(content_type='text/html; charset=utf-8',
            body='<html><body><button id="underlying">Texto não salvo</button></body></html>'))
        self.page.goto(url)
        self.page.evaluate("""() => {
            localStorage.setItem('seipro_sessaoInicio', String(performance.timeOrigin + 60000));
            localStorage.setItem('configBasePro', JSON.stringify([{configGeral:[{name:'protegersessao',value:true}]}]));
        }""")
        self.page.add_script_tag(path=ROOT / 'js/protecao-sessao.js')
        dialog = self.page.locator('[role=alertdialog]')
        self.assertTrue(dialog.is_visible())
        first = dialog.locator('button[data-acao=abrir]')
        ver = dialog.locator('button[data-acao=ver]')
        mostrar = dialog.locator('button[data-acao=mostrar]')
        voltar = dialog.locator('button[data-acao=voltar]')
        self.assertTrue(first.evaluate('e => e === document.activeElement'))
        self.assertFalse(mostrar.is_visible())
        self.page.keyboard.press('Shift+Tab')
        self.assertTrue(ver.evaluate('e => e === document.activeElement'))
        self.page.keyboard.press('Tab')
        self.assertTrue(first.evaluate('e => e === document.activeElement'))
        # Primeiro confirma; voltar reabre o fluxo sem liberar a página.
        ver.click()
        self.assertTrue(mostrar.evaluate('e => e === document.activeElement'))
        voltar.focus()
        self.page.keyboard.press('Tab')
        self.assertTrue(first.evaluate('e => e === document.activeElement'))
        self.page.keyboard.press('Shift+Tab')
        self.assertTrue(voltar.evaluate('e => e === document.activeElement'))
        self.page.keyboard.press('Enter')
        self.assertFalse(mostrar.is_visible())
        self.assertTrue(ver.evaluate('e => e === document.activeElement'))
        self.page.keyboard.press('Enter')
        self.assertTrue(mostrar.evaluate('e => e === document.activeElement'))
        self.page.keyboard.press('Enter')
        self.assertEqual(dialog.count(), 0)
        self.assertEqual(self.page.locator('html').get_attribute('data-seipro-sessao-antiga'), '1')
        self.page.evaluate("""() => {
            const key = 'seipro_sessaoInicio';
            const newValue = String(performance.timeOrigin + 120000);
            localStorage.setItem(key, newValue);
            window.dispatchEvent(new StorageEvent('storage', {key, newValue}));
            document.dispatchEvent(new Event('visibilitychange'));
        }""")
        self.assertEqual(dialog.count(), 0)
        self.assertTrue(self.page.locator('#underlying').is_visible())

    @unittest.skipUnless(ATUALIZADO, 'Impressão fiel do documento com tema municipal')
    def test_document_print_preserves_native_style(self):
        url = 'https://fixture.invalid/sei/controlador.php?acao=documento_visualizar'
        html = """<!doctype html><html><head><style>
          body { margin: 11px; padding: 7px; background: white; color: #223344; }
          .card { background: #eee; color: #123456; }
          </style></head><body>
          <p class="card" id="native">Texto com estilo de origem</p>
          <div class="spro-doc-acoes"><button>Ação da extensão</button></div>
          <table><tr><td id="cell" style="background-color:#cccccc;color:#cc0000">Célula colorida</td></tr></table>
          </body></html>"""
        self.context.route(url, lambda route: route.fulfill(content_type='text/html; charset=utf-8', body=html))
        self.page.goto(url)
        snapshot = """() => {
          const read = sel => {
            const s = getComputedStyle(document.querySelector(sel));
            return ['color','backgroundColor','marginTop','paddingTop','maxWidth',
                    'borderTopWidth','borderTopStyle','boxShadow','borderRadius'].map(k => s[k]);
          };
          return ['body','#native','#cell'].map(read);
        }"""
        self.page.emulate_media(media='print')
        baseline = self.page.evaluate(snapshot)
        self.page.emulate_media(media='screen')
        self.page.evaluate("""() => {
          window.chrome = {storage: {
            sync: {get: async () => ({spro_tema:{versao:1,ativo:true,modo:'escuro',escurecerDocumentos:true}})},
            onChanged: {addListener: () => {}, removeListener: () => {}}
          }};
        }""")
        self.page.add_script_tag(path=ROOT / 'js/init_estilo.js')
        self.page.wait_for_function("""() =>
          document.documentElement.hasAttribute('data-spro-papel') &&
          document.documentElement.getAttribute('data-spro-tema') === 'escuro' &&
          document.querySelector('#cell').hasAttribute('data-spro-adaptado') &&
          !!document.querySelector('[data-spro-ver-original]')""")
        screen = self.page.evaluate(snapshot)
        self.assertNotEqual(screen, baseline)
        self.assertNotEqual(self.page.evaluate("getComputedStyle(document.body).boxShadow"), 'none')
        self.assertNotEqual(screen[2][:2], baseline[2][:2])
        toggle = self.page.locator('[data-spro-ver-original]')
        self.assertTrue(toggle.is_visible())
        for original in (False, True):
            if original:
                toggle.click()
                self.assertTrue(self.page.locator('html').get_attribute('data-spro-original') is not None)
            self.page.emulate_media(media='print')
            self.assertEqual(self.page.evaluate(snapshot), baseline)
            self.assertEqual(self.page.evaluate("getComputedStyle(document.documentElement).colorScheme"), 'light')
            self.assertFalse(toggle.is_visible())
            self.assertFalse(self.page.locator('div.spro-doc-acoes').is_visible())
            self.page.emulate_media(media='screen')
            self.assertTrue(toggle.is_visible())
        toggle.click()
        self.assertEqual(self.page.evaluate(snapshot), screen)

    @unittest.skipUnless(ATUALIZADO, 'Ações da extensão fora do documento impresso')
    def test_document_outer_actions_hidden_in_print(self):
        url = 'https://fixture.invalid/sei/controlador.php?acao=procedimento_controlar'
        self.context.route(url, lambda route: route.fulfill(content_type='text/html; charset=utf-8',
            body='<html><body><div class="spro-doc-acoes"><button>Ação da extensão</button></div></body></html>'))
        self.page.goto(url)
        self.page.evaluate("""() => {
            window.chrome = {storage:{
                sync:{get:async()=>({spro_tema:{versao:1,ativo:true,modo:'escuro'}})},
                onChanged:{addListener:()=>{},removeListener:()=>{}}
            }};
        }""")
        self.page.add_script_tag(path=ROOT / 'js/init_estilo.js')
        self.page.wait_for_function("document.documentElement.hasAttribute('data-spro-tema-ativo')")
        actions = self.page.locator('div.spro-doc-acoes')
        self.assertEqual(actions.evaluate('e => getComputedStyle(e).display'), 'flex')
        self.page.emulate_media(media='print')
        self.assertEqual(actions.evaluate('e => getComputedStyle(e).display'), 'none')
        self.page.emulate_media(media='screen')
        self.assertEqual(actions.evaluate('e => getComputedStyle(e).display'), 'flex')

    @unittest.skipUnless(ATUALIZADO, 'Rótulos completos do menu SEI 5')
    def test_menu_labels_wrap_between_words(self):
        url = 'https://fixture.invalid/sei/controlador.php?acao=procedimento_controlar'
        html = """<!doctype html><html><head><style>
          #infraMenu { width: 210px; list-style:none; }
          #infraMenu li > a > span { margin-right: 20px; overflow-wrap:anywhere; font-family:Arial,sans-serif; }
          </style></head><body><ul id="infraMenu"><li><a href="#menu"><span id="label">Acompanhamento Especial</span><img class="infraImgSetaMenu" alt=""></a></li></ul></body></html>"""
        self.context.route(url, lambda route: route.fulfill(content_type='text/html; charset=utf-8', body=html))
        self.page.goto(url)
        self.page.evaluate("""() => {
          window.chrome = {storage: {
            sync: {get: async () => ({spro_tema:{versao:1,ativo:true,modo:'claro'}})},
            onChanged: {addListener: () => {}, removeListener: () => {}}
          }};
        }""")
        self.page.add_script_tag(path=ROOT / 'js/init_estilo.js')
        self.page.wait_for_function("document.documentElement.hasAttribute('data-spro-tema-ativo')")
        result = self.page.evaluate("""() => {
          const el=document.getElementById('label'), s=getComputedStyle(el);
          const range=document.createRange();
          range.setStart(el.firstChild,0);
          range.setEnd(el.firstChild,'Acompanhamento'.length);
          return {wrap:s.overflowWrap, margin:s.marginRight, firstWordLines:range.getClientRects().length,
            fits:el.scrollWidth<=el.clientWidth+1};
        }""")
        self.assertEqual(result, {'wrap':'normal','margin':'0px','firstWordLines':1,'fits':True})

    @unittest.skipUnless(ATUALIZADO, 'Seleção real e visibilidade das ações em lote')
    def test_bulk_toolbar_follows_checked_processes(self):
        self.page.set_content('''<div id="commands"><a id="batch" class="iconPro_Observe botaoSEI_hide">Lote</a></div>
          <table id="tblProcessosRecebidos"><tbody><tr id="r1"><td><input type="checkbox" class="infraCheckboxInput" id="c1"></td></tr></tbody></table>
          <table id="tblProcessosGerados"><tbody><tr id="r2"><td><input type="checkbox" class="infraCheckboxInput" id="c2" checked></td></tr></tbody></table>
          <input type="checkbox" class="infraCheckboxInput" id="unrelated" checked>''')
        self.add_jquery()
        code = (ROOT / 'js' / 'sei-pro.js').read_text(encoding='utf-8')
        selector = code[code.index('function getElemCheckboxPro()'):code.index('const objProcessosUnidadePro')]
        logic = code[code.index('var observerBotoesMarcadosPro ='):code.index('function getNewTabProcesso()')]
        self.page.add_script_tag(content='var isNewSEI=true, elemCheckbox, divComandos="#commands", infraBarraComandos=""; function removeDuplicateValue(){};\n'+selector+logic)
        self.page.evaluate('ligarBotoesMarcadosPro()')
        self.assertFalse(self.page.locator('#batch').evaluate("el => el.classList.contains('botaoSEI_hide')"))
        self.page.evaluate("document.querySelector('#r1').classList.add('infraTrMarcada')")
        self.page.evaluate("document.querySelector('#r1').classList.remove('infraTrMarcada')")
        self.page.wait_for_function("timerBotoesMarcadosPro === null")
        self.assertFalse(self.page.locator('#batch').evaluate("el => el.classList.contains('botaoSEI_hide')"))
        self.page.locator('#c2').uncheck()
        self.page.wait_for_function("document.querySelector('#batch').classList.contains('botaoSEI_hide')")
        self.page.locator('#c1').check()
        self.page.wait_for_function("!document.querySelector('#batch').classList.contains('botaoSEI_hide')")
        self.page.locator('#c1').uncheck()
        self.page.wait_for_function("document.querySelector('#batch').classList.contains('botaoSEI_hide')")
        self.page.evaluate("""() => {
          const tr=document.createElement('tr'), td=tr.insertCell(), input=document.createElement('input');
          input.id='c3'; input.type='checkbox'; input.className='infraCheckboxInput'; input.checked=true;
          td.append(input); document.querySelector('#tblProcessosGerados tbody').append(tr);
        }""")
        self.page.wait_for_function("!document.querySelector('#batch').classList.contains('botaoSEI_hide')")
        self.page.evaluate('ligarBotoesMarcadosPro(); ligarBotoesMarcadosPro()')
        self.page.locator('#c3').uncheck()
        self.page.wait_for_function("document.querySelector('#batch').classList.contains('botaoSEI_hide')")
        self.page.evaluate("isNewSEI=false; document.querySelector('#c3').className='infraCheckbox'")
        self.page.locator('#c3').check()
        self.page.wait_for_function("!document.querySelector('#batch').classList.contains('botaoSEI_hide')")

    @unittest.skipUnless(ATUALIZADO, 'Fila de upload aguarda árvore e cancela tentativas antigas')
    def test_bulk_upload_waits_for_tree_once(self):
        self.page.set_content('<div id="commands"><a class="iconUpload_new iconLoading"></a></div><iframe id="frmCheckerProcessoPro"></iframe>')
        self.add_jquery()
        self.page.evaluate("""() => {
          const d=document.querySelector('#frmCheckerProcessoPro').contentDocument;
          const inner=d.createElement('iframe'); inner.id='ifrArvore'; d.body.append(inner);
          window.calls=[]; window.w=inner.contentWindow;
          w.arrayLinksArvore=[];
          w.sendUploadArvore=(...args)=>calls.push(['upload',args[0]]);
        }""")
        code = (ROOT / 'js' / 'sei-pro.js').read_text(encoding='utf-8')
        state = code[code.index('var uploadProcessFalhas ='):code.index('function initUploadFilesInProcess()')]
        logic = code[code.index('function iniciarUploadArvoreProcessoPro('):code.index('function completeIdProtocoloSelected()')]
        cancel = code[code.index('function removeUploadFilesInProcess()'):code.index('function onClickRemoveDragHoverHome()')]
        self.page.add_script_tag(content="""var divComandos='#commands', containerUpload='body', arvoreDropzone=false, contentW=false;
          function getUploadFilesInProcess(){calls.push(['initial']);}
          function falhaUploadFilesInProcess(motivo){calls.push(['failure',motivo]);}
          """+state+logic+cancel)
        self.page.evaluate('uploadProcessCargaSeq=1; iniciarUploadArvoreProcessoPro(true,1); iniciarUploadArvoreProcessoPro(true,1)')
        self.assertEqual(self.page.evaluate('calls'), [])
        self.assertEqual(self.page.evaluate('uploadProcessTentativasArvore'), 1)
        self.page.evaluate("w.arrayLinksArvore=[{name:'Incluir Documento',url:'fixture-only'}]")
        self.page.wait_for_function("calls.length===1")
        self.assertEqual(self.page.evaluate('calls'), [['initial']])
        self.page.evaluate("""() => {
          uploadProcessCargaSeq=2; uploadProcessTentativasArvore=0; w.arrayLinksArvore=[];
          iniciarUploadArvoreProcessoPro(false,2); iniciarUploadArvoreProcessoPro(false,2);
        }""")
        self.assertEqual(self.page.evaluate('calls.length'), 1)
        self.page.evaluate("w.arrayLinksArvore=[{name:'Incluir Documento',url:'fixture-only'}]")
        self.page.wait_for_function('calls.length===2')
        self.assertEqual(self.page.evaluate('calls'), [['initial'], ['upload','upload']])
        self.page.evaluate("""() => {
          uploadProcessCargaSeq=3; uploadProcessTentativasArvore=0; w.arrayLinksArvore=[];
          iniciarUploadArvoreProcessoPro(false,3); removeUploadFilesInProcess();
          w.arrayLinksArvore=[{name:'Incluir Documento',url:'fixture-only'}];
          iniciarUploadArvoreProcessoPro(false,3);
        }""")
        self.assertIsNone(self.page.evaluate('uploadProcessArvoreTimer'))
        self.assertEqual(self.page.evaluate('calls.length'), 2)
        self.page.evaluate("""() => {
          uploadProcessCargaSeq=5; uploadProcessTentativasArvore=40; w.arrayLinksArvore=[];
          iniciarUploadArvoreProcessoPro(false,5); iniciarUploadArvoreProcessoPro(false,5);
        }""")
        self.assertEqual(self.page.evaluate('calls.length'), 3)
        self.assertEqual(self.page.evaluate('calls[2][0]'), 'failure')
        self.assertIsNone(self.page.evaluate('uploadProcessArvoreTimer'))

    @unittest.skipUnless(ATUALIZADO, 'Nome na árvore do lote sem dupla codificação')
    def test_bulk_upload_preserves_encoded_document_name(self):
        from urllib.parse import parse_qs
        code = (ROOT / 'js' / 'sei-pro.js').read_text(encoding='utf-8')
        start = code.index("params.paramsForm.hdnAnexos = encodeUrlUploadArvore(response, params);")
        start = code.index("var postData = '';", start)
        end = code.index('params.paramsForm = postData;', start)
        functions = (ROOT / 'js' / 'sei-functions-pro.js').read_text(encoding='utf-8')
        escape = functions[functions.index('function escapeComponent('):functions.index('function escapeRegExp(')]
        hex_encode = functions[functions.index('function encodeURI_toHex('):functions.index('function encodeJSON_toHex(')]
        self.page.add_script_tag(content='function removeAcentos(s){return s.normalize("NFD").replace(/[\u0300-\u036f]/g,"");}\n'+escape+hex_encode+
          '\nfunction serializarTeste(campos){var params={paramsForm:campos};'+code[start:end]+'return postData;}')
        for name in ['Ata de reunião + 100% & anexo', 'Ofício nº 12', 'A%20B']:
            with self.subTest(name=name):
                result = self.page.evaluate("""name => {
                  const valor=escapeComponent(name);
                  return serializarTeste({txtNomeArvore:valor,txtNumero:'',txtDescricao:'Descrição',hdnAnexos:'fixture'});
                }""", name)
                parsed = parse_qs(result, encoding='latin-1', keep_blank_values=True)
                self.assertEqual(parsed['txtNomeArvore'], [name])
                self.assertEqual(parsed['txtNumero'], [''])
                self.assertEqual(parsed['txtDescricao'], ['Descrição'])
                self.assertEqual(parsed['hdnAnexos'], ['fixture'])

    def test_sanitizer_preserves_document_markup(self):
        url = 'https://fixture.invalid/controle'
        self.context.route(url, lambda route: route.fulfill(content_type='text/html', body='<main></main>'))
        self.page.goto(url)
        self.add_jquery()
        self.add_library('purify.min.js')
        self.page.add_script_tag(path=ROOT / 'js' / 'sei-functions-pro.js')
        self.assertEqual(self.page.evaluate('DOMPurify.version'), '3.5.2' if MODERNIZED else '3.2.5')
        self.page.evaluate('''() => {
            const table = document.createElement('table');
            table.append(fragmentoLimpoPro('<tr><td><a href="/sei/" target="_blank" accesskey="d">Documento</a></td></tr>'));
            document.querySelector('main').append(table);
        }''')
        link = self.page.get_by_role('link', name='Documento')
        self.assertEqual(link.get_attribute('target'), '_blank')
        self.assertEqual(link.get_attribute('accesskey'), 'd')
        self.assertEqual(link.get_attribute('href'), '/sei/')
        self.assertEqual(self.page.locator('tr > td').count(), 1)

    @unittest.skipUnless(ATUALIZADO, 'Bibliotecas candidatas do pacote atualizado')
    def test_updated_vendors_csv_docx_and_sanitization(self):
        import io, xml.etree.ElementTree as ET, zipfile
        self.page.set_content('<main></main>')
        self.add_library('purify.min.js')
        self.add_library('papaparse.js')
        self.add_library('buffer.min.js')
        self.add_library('html-to-docx.browser.js')
        sanitized = self.page.evaluate("""() => DOMPurify.sanitize('<p>Documento</p><img src=x onerror=alert(1)><a href=javascript:alert(1)>x</a>')""")
        self.assertIn('<p>Documento</p>', sanitized)
        self.assertNotIn('onerror', sanitized)
        self.assertNotIn('javascript:', sanitized)
        parsed = self.page.evaluate("""() => Papa.parse('Nome;Descrição\\nAna;"A;B"', {delimiter:';',header:true})""")
        self.assertEqual(parsed['errors'], [])
        self.assertEqual(parsed['data'], [{'Nome': 'Ana', 'Descrição': 'A;B'}])
        payload = self.page.evaluate("""async () => {
            const html = '<!DOCTYPE html><html><body><p>Prestação de contas</p><table><tr><td>Valor</td><td>R$ 10,00</td></tr></table></body></html>';
            const output = await HTMLToDOCX(html, null, {font:'Arial',orientation:'portrait'});
            const blob = output instanceof Blob ? output : new Blob([output]);
            return Array.from(new Uint8Array(await blob.arrayBuffer()));
        }""")
        with zipfile.ZipFile(io.BytesIO(bytes(payload))) as archive:
            self.assertIsNone(archive.testzip())
            document = ET.fromstring(archive.read('word/document.xml'))
            ns = {'w': 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}
            text = ''.join(n.text or '' for n in document.findall('.//w:t', ns))
            self.assertIn('Prestação de contas', text)
            self.assertIn('R$ 10,00', text)
            self.assertEqual(len(document.findall('.//w:tbl', ns)), 1)

    @unittest.skipUnless(ATUALIZADO, 'Exportação DOCX local e fiel com tabelas, numeração, estilos, imagens e tema escuro')
    def test_docx_export_local_and_faithful(self):
        import base64, io, xml.etree.ElementTree as ET, zipfile
        doc_url = 'https://fixture.invalid/sei/controlador.php?acao=documento_visualizar&id_documento=200'
        img_url = 'https://fixture.invalid/sei/imagens/brasao.png'
        png_1x1 = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==')
        externo_chamado = []
        html_sei = '''<!DOCTYPE html>
<html lang="pt-BR" data-spro-tema="escuro" data-spro-tema-ativo="1">
<head>
<meta charset="utf-8">
<title>Despacho 200</title>
<style>
  body { font-family: Arial, sans-serif; font-size: 12pt; color: #000000; background-color: #ffffff; counter-reset: nivel1 0 nivel2 0; }
  p.Texto_Centralizado { text-align: center; font-weight: bold; text-transform: uppercase; margin-bottom: 12pt; }
  p.Texto_Justificado { text-align: justify; text-indent: 2.5cm; line-height: 1.5; margin-bottom: 6pt; }
  p.Texto_Citacao { text-align: justify; margin-left: 4cm; font-size: 10pt; font-style: italic; }
  p.Paragrafo_Numerado_Nivel1 { counter-increment: nivel1; counter-reset: nivel2; text-align: justify; }
  p.Paragrafo_Numerado_Nivel1::before { content: counter(nivel1) ". "; font-weight: bold; }
  p.Paragrafo_Numerado_Nivel2 { counter-increment: nivel2; text-align: justify; margin-left: 1cm; }
  p.Paragrafo_Numerado_Nivel2::before { content: counter(nivel1) "." counter(nivel2) ". "; }
  ol.lista-alfabetica { list-style-type: lower-alpha; }
  table.Tabela_Padrao { width: 100%; border-collapse: collapse; border: 1px solid #333333; }
  table.Tabela_Padrao th, table.Tabela_Padrao td { border: 1px solid #333333; padding: 4pt 6pt; vertical-align: middle; }
  table.Tabela_Padrao th { background-color: #d9e1f2; font-weight: bold; }
</style>
<style data-spro-tema-doc="1">
  :root[data-spro-tema="escuro"]:not([data-spro-original]) body { background: #181a1f !important; color: #e6eaf0 !important; }
  :root[data-spro-tema="escuro"]:not([data-spro-original]) [data-spro-adaptado~="t"] { color: var(--spro-doc-texto) !important; }
  :root[data-spro-tema="escuro"]:not([data-spro-original]) [data-spro-adaptado~="f"] { background-color: var(--spro-doc-fundo) !important; }
</style>
</head>
<body>
  <button type="button" data-spro-ver-original="1">Ver original</button>
  <div style="display:none">CONTEUDO_OCULTO_NAO_EXPORTAR</div>
  <p class="Texto_Centralizado"><img src="imagens/brasao.png" style="width:32px;height:32px" alt="Brasão"> Despacho de aprovação</p>
  <img src="https://externo.invalid/pixel.png" alt="Externo">
  <p class="Texto_Justificado" data-spro-adaptado="t f" style="--spro-doc-texto:#e6eaf0;--spro-doc-fundo:#181a1f">Prestação de Contas nº 12/2026 &mdash;&nbsp;&sect; 1º, com &ldquo;ação&rdquo; do órgão municipal.</p>
  <p class="Texto_Citacao">Citação recuada conforme padrão oficial.</p>
  <p class="Paragrafo_Numerado_Nivel1">Aprovação da despesa</p>
  <p class="Paragrafo_Numerado_Nivel2">Detalhamento orçamentário</p>
  <p class="Paragrafo_Numerado_Nivel1">Encaminhamento final</p>
  <ol class="lista-alfabetica" start="2">
    <li>Conferir notas fiscais</li>
    <li>Arquivar comprovantes</li>
  </ol>
  <table class="Tabela_Padrao">
    <thead>
      <tr><th colspan="2">Resumo Financeiro</th></tr>
    </thead>
    <tbody>
      <tr><td rowspan="2">Manutenção</td><td>R$ 48.500,00</td></tr>
      <tr><td>Exercício 2026</td></tr>
    </tbody>
  </table>
</body>
</html>'''
        self.context.route(doc_url, lambda route: route.fulfill(content_type='text/html; charset=utf-8', body=html_sei))
        self.context.route(img_url, lambda route: route.fulfill(content_type='image/png', body=png_1x1))
        self.context.route('https://externo.invalid/**', lambda route: (externo_chamado.append(route.request.url), route.abort()))
        self.page.goto(doc_url)
        externo_chamado.clear()
        self.add_library('buffer.min.js')
        self.add_library('html-to-docx.browser.js')
        codigo = (ROOT / 'js/sei-functions-pro.js').read_text(encoding='utf-8')
        ini = codigo.index('function sanitizarNomeArquivoDocxMunicipal(')
        fim = codigo.index('function setHtmlProtocoloAlterar()', ini)
        self.page.add_script_tag(content=codigo[ini:fim])

        resultado = self.page.evaluate("""async () => {
            const prep = await prepararHtmlDocxMunicipal(document, { titulo: 'Despacho nº 12/2026 (SEI 0200015)' });
            const output = await HTMLToDOCX(prep.html, null, prep.opcoes);
            const blob = output instanceof Blob ? output : new Blob([output]);
            return {
                bytes: Array.from(new Uint8Array(await blob.arrayBuffer())),
                imagensEmbutidas: prep.imagensEmbutidas,
                imagensIgnoradas: prep.imagensIgnoradas,
                temaPreservado: document.documentElement.getAttribute('data-spro-tema'),
                semOriginalVazado: !document.documentElement.hasAttribute('data-spro-original'),
                botaoPreservado: !!document.querySelector('[data-spro-ver-original]'),
                htmlPreparado: prep.html,
            };
        }""")
        self.assertEqual(externo_chamado, [], 'imagem de outra origem nunca deve ser buscada com credenciais')
        self.assertEqual(resultado['imagensEmbutidas'], 1)
        self.assertEqual(resultado['imagensIgnoradas'], 1)
        self.assertEqual(resultado['temaPreservado'], 'escuro')
        self.assertTrue(resultado['semOriginalVazado'])
        self.assertTrue(resultado['botaoPreservado'])
        self.assertNotIn('<html lang="pt-BR" data-spro-tema', resultado['htmlPreparado'])

        with zipfile.ZipFile(io.BytesIO(bytes(resultado['bytes']))) as archive:
            self.assertIsNone(archive.testzip())
            nomes = archive.namelist()
            self.assertTrue(any(n.startswith('word/media/') for n in nomes), f'imagem local ausente no DOCX: {nomes}')
            doc_xml = archive.read('word/document.xml').decode('utf-8')
            styles_xml = archive.read('word/styles.xml').decode('utf-8')
            numbering_xml = archive.read('word/numbering.xml').decode('utf-8')
            document = ET.fromstring(doc_xml)
            ns = {'w': 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}
            w_ns = '{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'
            texto = ''.join(n.text or '' for n in document.findall('.//w:t', ns))

            # Acentos, caixa alta por CSS, numeração SEI materializada e ausência de ruído/mojibake.
            self.assertIn('DESPACHO DE APROVAÇÃO', texto)
            self.assertIn('Prestação de Contas nº 12/2026', texto)
            self.assertIn('§ 1º', texto)
            self.assertIn('“ação”', texto)
            self.assertIn('1. Aprovação da despesa', texto)
            self.assertIn('1.1. Detalhamento orçamentário', texto)
            self.assertIn('2. Encaminhamento final', texto)
            self.assertIn('R$ 48.500,00', texto)
            self.assertNotIn('Ver original', texto)
            self.assertNotIn('CONTEUDO_OCULTO_NAO_EXPORTAR', texto)
            self.assertNotIn('Â', texto)

            # Página A4, idioma pt-BR e cores originais (sem vazamento do modo escuro).
            pg_sz = document.find('.//w:pgSz', ns)
            self.assertIsNotNone(pg_sz)
            self.assertEqual(pg_sz.attrib.get(w_ns + 'w'), '11906')
            self.assertEqual(pg_sz.attrib.get(w_ns + 'h'), '16838')
            self.assertIn('pt-BR', styles_xml)
            self.assertNotIn('181A1F', doc_xml.upper())
            self.assertNotIn('E6EAF0', doc_xml.upper())

            # Recuo de primeira linha, recuo de citação, alinhamentos, lista nativa e tabela com mesclagens/bordas/fundo.
            inds = document.findall('.//w:ind', ns)
            self.assertTrue(any(int(i.attrib.get(w_ns + 'firstLine', '0')) > 0 for i in inds), 'recuo de primeira linha ausente')
            self.assertTrue(any(int(i.attrib.get(w_ns + 'left', '0')) > 0 for i in inds), 'recuo esquerdo de citação ausente')
            jcs = {j.attrib.get(w_ns + 'val') for j in document.findall('.//w:jc', ns)}
            self.assertTrue({'center', 'both'}.issubset(jcs), f'alinhamentos esperados ausentes: {jcs}')
            self.assertTrue(len(document.findall('.//w:numPr', ns)) >= 2, 'lista ordenada nativa ausente')
            self.assertIn('lowerLetter', numbering_xml)
            self.assertEqual(len(document.findall('.//w:tbl', ns)), 1)
            self.assertTrue(any(g.attrib.get(w_ns + 'val') == '2' for g in document.findall('.//w:gridSpan', ns)), 'colspan=2 ausente')
            self.assertTrue(len(document.findall('.//w:vMerge', ns)) >= 2, 'rowspan=2 ausente')
            self.assertTrue(len(document.findall('.//w:tcBorders', ns)) >= 1, 'bordas das células ausentes')
            self.assertIn('D9E1F2', doc_xml.upper())
            self.assertTrue(len(document.findall('.//w:tcMar', ns)) >= 1, 'padding interno de células ausente')
            self.assertTrue(len(document.findall('.//w:vAlign', ns)) >= 1, 'alinhamento vertical de células ausente')
            self.assertTrue(len(document.findall('.//w:cantSplit', ns)) >= 1, 'cantSplit de linhas da tabela ausente')
            self.assertTrue(len(document.findall('.//w:drawing', ns)) >= 1, 'imagem local não referenciada em w:drawing')

    def test_jquery_keeps_legacy_widgets_working(self):
        self.page.set_content('''
            <ul id="ordenar"><li>Grupo A</li><li>Grupo B</li></ul>
            <input id="data" type="text">
            <table id="processos"><thead><tr><th>Processo</th></tr></thead>
            <tbody><tr><td>100</td></tr><tr><td>050</td></tr></tbody></table>
        ''')
        self.add_jquery()
        for library in ('jquery-ui.min.js', 'jquery.tablesorter.combined.min.js'):
            self.add_library(library)
        self.assertEqual(self.page.evaluate('jQuery.fn.jquery'), '4.1.0' if ATUALIZADO else '3.8.0' if MODERNIZED else '3.4.1')
        self.assertEqual(self.page.evaluate('jQuery.ui.version'), '1.14.2' if FINAL else '1.12.1')
        self.assertTrue(self.page.evaluate('jQuery.isArray([]) && jQuery.isNumeric("42")'))
        if ATUALIZADO:
            self.assertEqual(self.page.evaluate('jQuery.tablesorter.version'), '2.32.0')
        self.page.evaluate('''() => {
            jQuery('#ordenar').sortable();
            jQuery('#data').datepicker({dateFormat: 'dd/mm/yy'}).datepicker('setDate', new Date(2026, 11, 3));
            jQuery('#processos').tablesorter({sortList: [[0, 0]]});
        }''')
        self.assertTrue(self.page.locator('#ordenar').evaluate("el => !!jQuery(el).sortable('instance')"))
        self.assertEqual(self.page.locator('#data').input_value(), '03/12/2026')
        self.assertEqual(self.page.locator('#processos tbody tr').all_text_contents(), ['050', '100'])

    @unittest.skipUnless(ATUALIZADO, 'Plugins legados no jQuery 4')
    def test_jquery_legacy_form_widgets_and_activity_validation(self):
        self.page.set_content('''<style>#fora{margin:20px}#assunto{width:220px}</style>
            <button id="fora">Confirmar</button>
            <select id="assunto"><option value="1">Administração</option><option value="2">Educação</option></select>
            <input id="codigo" type="text"><input id="etiquetas" type="text">
            <table id="config"><tbody><tr><td class="editCellNum">10</td></tr></tbody></table>''')
        self.add_jquery()
        for library in ('jquery-ui.min.js', 'chosen.jquery.min.js', 'jquery.maskedinput.min.js',
                        'jquery.tagsinput-revisited.js', 'jquery-table-edit.min.js'):
            self.add_library(library)
        # Testa os widgets que permanecem instalados e, quando presente, a regra do módulo opcional.
        atividades = ROOT / 'js' / 'sei-pro-atividades.js'
        if atividades.exists():
            code = atividades.read_text(encoding='utf-8')
            validators = re.findall(r'SetEditableClass\("[^"]+",\s*\{\s*validation:\s*(function \(v\) \{ return [^{}]+; \}),', code)
            self.assertEqual(len(validators), 7)
            self.assertEqual(len(set(validators)), 1)
            self.page.add_script_tag(content='window.validarAtividade = ' + validators[0] + ';')
        else:
            # A integração externa foi suspensa; nenhum recurso ativo pode referir-se ao script removido.
            manifest = (ROOT / 'manifest.json').read_text(encoding='utf-8')
            self.assertNotIn('js/sei-pro-atividades.js', manifest)
            self.assertNotIn('js/sei-pro-projetos.js', manifest)
            self.assertFalse((ROOT / 'js/sei-pro-projetos.js').exists())
            self.page.add_script_tag(content='window.validarAtividade = jQuery.isNumeric;')
        mismatch = self.page.evaluate('''() => {
            const values = [0, 10, -1, 1.5, NaN, Infinity, -Infinity, '', ' ', '42', '-4.5',
                '1e3', '0x10', '0b10', '12abc', 'Infinity', '1,5', null, undefined, true, false,
                [], [42], ['42'], {}, new Number(42), 42n, Symbol('x')];
            return values.map((v, i) => [i, validarAtividade(v), jQuery.isNumeric(v)])
                .filter(([, a, b]) => a !== b);
        }''')
        self.assertEqual(mismatch, [])
        self.assertEqual(self.page.evaluate("() => [0,10,-1,1.5,NaN,Infinity,-Infinity,'',' ','42','-4.5','1e3','0x10','0b10','12abc','Infinity','1,5',null,undefined,true,false,[],[42],['42'],{},new Number(42),42n,Symbol('x')].map((v,i)=>validarAtividade(v)?i:-1).filter(i=>i>=0)"), [0,1,2,3,9,10,11,12,13])
        self.page.evaluate('''() => {
            jQuery('#assunto').chosen({width:'220px'});
            jQuery('#codigo').mask('999-999');
            jQuery('#etiquetas').tagsInput({interactive:true});
            jQuery('#etiquetas').addTag('  Urgente  ');
            jQuery('#etiquetas').addTag('Revisão');
            jQuery('#etiquetas').addTag('Urgente');
            const editor = new SimpleTableCellEditor('config');
            editor.SetEditableClass('editCellNum', {validation: window.validarAtividade});
            window.edicoes = [];
            jQuery('#config').on('cell:edited', event => window.edicoes.push(event.newValue));
        }''')
        self.page.locator('#assunto_chosen .chosen-single').click()
        self.page.locator('#assunto_chosen li.active-result').filter(has_text='Educação').click()
        self.assertEqual(self.page.locator('#assunto').input_value(), '2')
        code_input = self.page.locator('#codigo')
        code_input.click()
        # Masked Input 1.4.1 inicializa o buffer e o cursor em um timer de
        # 10 ms no focus.mask. Espere o campo estar pronto, como na digitação
        # humana, em vez de permitir que o timer reposicione o cursor no meio
        # das teclas enviadas imediatamente pelo Playwright.
        self.page.wait_for_function("""() => {
            const e = document.querySelector('#codigo');
            return document.activeElement === e && e.value === '___-___' &&
                   e.selectionStart === 0 && e.selectionEnd === 0;
        }""")
        code_input.press_sequentially('123456')
        self.page.locator('#fora').click()
        self.assertEqual(code_input.input_value(), '123-456')
        self.assertEqual(self.page.locator('#etiquetas').input_value(), 'Urgente,Revisão')
        self.page.locator('#etiquetas_tagsinput .tag').filter(has_text='Urgente').locator('button').click()
        self.assertEqual(self.page.locator('#etiquetas').input_value(), 'Revisão')
        cell = self.page.locator('#config td')
        for value, expected in [('25.5', '25.5'), ('inválido', '25.5')]:
            self.page.wait_for_function('isAssigned === true')
            cell.click()
            field = cell.locator('input')
            field.fill(value)
            self.page.wait_for_function('isAssigned === true')
            self.page.locator('#fora').click()
            self.assertEqual(cell.inner_text(), expected)
        self.assertEqual(self.page.evaluate('window.edicoes'), ['25.5'])

    def test_zip_export_and_import(self):
        self.add_library('jszip.min.js')
        self.assertEqual(self.page.evaluate('JSZip.version'), '3.10.2' if MODERNIZED else '3.10.0')
        content = self.page.evaluate('''async () => {
            const zip = new JSZip();
            zip.file('processos.csv', 'Número;Descrição\\n42;Processo de exemplo');
            const archive = await zip.generateAsync({type: 'uint8array', compression: 'DEFLATE'});
            const reopened = await JSZip.loadAsync(archive, {checkCRC32: true});
            return reopened.file('processos.csv').async('string');
        }''')
        self.assertEqual(content, 'Número;Descrição\n42;Processo de exemplo')
    def test_login_real_field_and_native_submission(self):
        self.load('''<style>body{font:16px system-ui;padding:35px;background:#f1f5f9}form{width:360px;background:white;padding:25px;border:1px solid #ccd5e0;border-radius:8px}input{height:36px;border:1px solid #ccd5e0;box-sizing:border-box;padding:8px}#txtUsuario{width:100%}</style><form id="frmLogin"><h2>SEI.Rio</h2><label for="txtUsuario">Usuário</label><input id="txtUsuario" name="txtUsuario"><p><label for="pwdSenha">Senha</label></p><div id="divSenha"><span class="input-group"><input type="password" style="display:none" name="pwdSenha" value="Teste123"><input id="pwdSenha" type="text" class="form-control masked" value="••••••••" placeholder="Senha"></span></div><p><select name="selOrgao"><option>SME</option></select></p><button type="submit">Acessar</button></form><script>document.querySelector('form').addEventListener('submit',e=>{e.preventDefault();window.sent=new FormData(e.target).get('pwdSenha')})</script>''','login.css','login.js')
        p=self.page; self.assertEqual(p.locator('#frmLogin input[name="pwdSenha"]').count(),1)
        self.assertEqual(p.locator('#pwdSenha').get_attribute('autocomplete'),'current-password')
        self.assertEqual(p.locator('#txtUsuario').get_attribute('autocomplete'),'username')
        self.assertEqual(p.locator('#pwdSenha').input_value(),'Teste123')
        p.get_by_role('button',name='Mostrar senha').click();self.assertEqual(p.locator('#pwdSenha').get_attribute('type'),'text')
        p.get_by_role('button',name='Ocultar senha').click(); self.assertEqual(p.locator('#pwdSenha').get_attribute('type'),'password')
        p.locator('#pwdSenha').fill('NovaSenhaTeste');p.get_by_role('button',name='Mostrar senha').click();p.get_by_role('button',name='Acessar').click()
        self.assertEqual(p.evaluate('window.sent'),'NovaSenhaTeste');self.assertEqual(p.locator('#pwdSenha').get_attribute('type'),'password')
        p.locator('#pwdSenha').fill(''); p.add_script_tag(path=asset('login.js'));self.assertEqual(p.locator('[data-seirio-toggle]').count(),1)
        p.screenshot(path=CAPTURES/'login.png')
    def test_unmasked_login_not_duplicated(self):
        self.load('<form id="frmLogin"><input id="txtUsuario" name="txtUsuario"><span class="input-group"><input type="password" id="pwdSenha" name="pwdSenha"></span></form>','login.css','login.js','login.js')
        self.assertEqual(self.page.locator('[data-seirio-toggle]').count(),1)
        self.assertEqual(self.page.locator('#pwdSenha').get_attribute('type'),'password')

    @unittest.skipUnless(ATUALIZADO, 'ícones Lucide da versão 1.4.1')
    def test_login_eye_icon_uses_both_states_and_keyboard(self):
        self.load(
            '<form id="frmLogin"><label for="pwdSenha">Senha</label>'
            '<span class="input-group"><input type="password" id="pwdSenha" name="pwdSenha"></span>'
            '</form>', 'login.css', 'login.js',
        )
        field = self.page.locator('#pwdSenha')
        show = self.page.get_by_role('button', name='Mostrar senha')
        self.assertEqual(show.get_attribute('aria-controls'), 'pwdSenha')
        self.assertEqual(show.locator('svg circle').count(), 1)
        self.assertEqual(show.locator('svg').get_attribute('aria-hidden'), 'true')
        field.fill('SenhaDeExemplo')
        field.press('Tab')
        self.assertTrue(show.evaluate('el => document.activeElement === el'))
        show.press('Space')
        hide = self.page.get_by_role('button', name='Ocultar senha')
        self.assertEqual(field.get_attribute('type'), 'text')
        self.assertEqual(hide.locator('svg path[d="m2 2 20 20"]').count(), 1)
        hide.press('Enter')
        self.assertEqual(field.get_attribute('type'), 'password')
        self.assertEqual(show.locator('svg circle').count(), 1)
        self.assertEqual(field.input_value(), 'SenhaDeExemplo')
    @unittest.skipUnless(ATUALIZADO, 'Proteção contra loop de CAPTCHA e MaskedPassword tardio da 1.4.9')
    def test_login_captcha_hidden_input_does_not_loop(self):
        # Input hidden com "Captcha" no ID antes do container visual NÃO pode disparar loop infinito.
        self.load(
            '<form id="frmLogin">'
            '<input type="hidden" id="hdnInfraCaptcha" name="hdnInfraCaptcha" value="1">'
            '<input id="txtUsuario" name="txtUsuario">'
            '<span class="input-group"><input type="password" id="pwdSenha" name="pwdSenha"></span>'
            '<div id="divInfraCaptcha"><img src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" alt="CAPTCHA"></div>'
            '</form>',
            'login.css', 'login.js',
        )
        self.page.wait_for_timeout(150)
        self.assertEqual(self.page.locator('[data-seirio-captcha-zoom]').count(), 1)
        self.page.get_by_role('button', name='Ampliar desafio').click()
        self.assertEqual(self.page.get_by_role('button', name='Restaurar desafio').count(), 1)
        self.assertEqual(self.page.locator('[data-seirio-captcha-zoom]').count(), 1)

    @unittest.skipUnless(ATUALIZADO, 'MaskedPassword tardio após document_idle')
    def test_login_late_masked_password_converts_after_idle(self):
        self.load(
            '<form id="frmLogin"><input id="txtUsuario" name="txtUsuario">'
            '<div id="divSenha"><span class="input-group"><input type="password" id="pwdSenha" name="pwdSenha"></span></div>'
            '</form>',
            'login.css', 'login.js',
        )
        self.page.wait_for_selector('[data-seirio-toggle]')
        self.page.evaluate('''() => {
            document.querySelector('#divSenha .input-group').innerHTML =
                '<input type="password" style="display:none" name="pwdSenha" value="Tardia99">' +
                '<input id="pwdSenha" type="text" class="form-control masked" value="••••••••">';
        }''')
        self.page.wait_for_function("document.querySelector('#pwdSenha')?.type === 'password'")
        self.assertEqual(self.page.locator('#frmLogin input[name="pwdSenha"]').count(), 1)
        self.assertEqual(self.page.locator('#pwdSenha').get_attribute('type'), 'password')
        self.assertEqual(self.page.locator('#pwdSenha').input_value(), 'Tardia99')
        self.assertEqual(self.page.locator('[data-seirio-toggle]').count(), 1)

    @unittest.skipUnless(ATUALIZADO, 'Troca dinâmica do CAPTCHA e reanexação do botão com senha visível na 1.5.2')
    def test_login_dynamic_captcha_replace_and_revealed_toggle_reattach(self):
        self.load(
            '<form id="frmLogin">'
            '<input id="txtUsuario" name="txtUsuario">'
            '<div id="divSenha"><span class="input-group"><input type="password" id="pwdSenha" name="pwdSenha" value="SenhaVisivel1"></span></div>'
            '<div id="divInfraCaptcha"><img id="imgCaptcha1" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" alt="CAPTCHA"></div>'
            '</form>',
            'login.css', 'login.js',
        )
        p = self.page
        p.get_by_role('button', name='Mostrar senha').click()
        self.assertEqual(p.locator('#pwdSenha').get_attribute('type'), 'text')
        # Se uma mutação remover o botão enquanto a senha está visível, bindPasswordField(false) deve reanexá-lo.
        p.evaluate("document.querySelector('[data-seirio-toggle]').remove()")
        p.wait_for_selector('[data-seirio-toggle]')
        self.assertEqual(p.get_by_role('button', name='Ocultar senha').count(), 1)
        p.get_by_role('button', name='Ocultar senha').click()
        self.assertEqual(p.locator('#pwdSenha').get_attribute('type'), 'password')
        # Se o SIP substituir a imagem do CAPTCHA mantendo o botão no form, o clique deve operar na NOVA imagem.
        p.get_by_role('button', name='Ampliar desafio').click()
        self.assertTrue(p.locator('#imgCaptcha1').evaluate("el => el.classList.contains('sei-rio-captcha-ampliado')"))
        p.evaluate('''() => {
            const oldImg = document.getElementById('imgCaptcha1');
            const newImg = document.createElement('img');
            newImg.id = 'imgCaptcha2';
            newImg.src = oldImg.src;
            newImg.alt = 'CAPTCHA novo';
            oldImg.replaceWith(newImg);
        }''')
        p.wait_for_function("document.getElementById('imgCaptcha2')?.classList.contains('sei-rio-captcha-ampliado')")
        self.assertEqual(p.locator('[data-seirio-captcha-zoom]').count(), 1)
        p.get_by_role('button', name='Restaurar desafio').click()
        self.assertFalse(p.locator('#imgCaptcha2').evaluate("el => el.classList.contains('sei-rio-captcha-ampliado')"))
        p.get_by_role('button', name='Ampliar desafio').click()
        self.assertTrue(p.locator('#imgCaptcha2').evaluate("el => el.classList.contains('sei-rio-captcha-ampliado')"))
        # Se o SIP remover o CAPTCHA do formulário, o botão órfão deve ser removido e o estado reiniciado.
        p.evaluate("document.getElementById('imgCaptcha2').remove()")
        p.wait_for_function("document.querySelectorAll('[data-seirio-captcha-zoom]').length === 0")
        p.evaluate('''() => {
            const newImg = document.createElement('img');
            newImg.id = 'imgCaptcha3';
            newImg.src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
            document.getElementById('divInfraCaptcha').append(newImg);
        }''')
        p.wait_for_selector('[data-seirio-captcha-zoom]')
        self.assertEqual(p.get_by_role('button', name='Ampliar desafio').count(), 1)
        # Se a faixa de Caps Lock for desconectada do DOM, deve ser reanexada automaticamente.
        p.evaluate("document.querySelector('.sei-rio-caps').remove()")
        p.wait_for_function("document.querySelectorAll('.sei-rio-caps').length === 1")

    @unittest.skipUnless(ATUALIZADO, 'Ciclo de vida pagehide/pageshow e reconexão do campo na 1.5.0')
    def test_login_pagehide_and_detached_field_lifecycle(self):
        self.load(
            '<form id="frmLogin"><input id="txtUsuario" name="txtUsuario">'
            '<div id="divSenha"><span class="input-group"><input type="password" id="pwdSenha" name="pwdSenha" value="Segredo123"></span></div>'
            '</form>',
            'login.css', 'login.js',
        )
        self.page.get_by_role('button', name='Mostrar senha').click()
        self.assertEqual(self.page.locator('#pwdSenha').get_attribute('type'), 'text')
        self.page.evaluate('window.dispatchEvent(new PageTransitionEvent("pagehide", { persisted: true }))')
        self.assertEqual(self.page.locator('#pwdSenha').get_attribute('type'), 'password')
        self.page.evaluate('window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }))')
        # Substituição completa do campo sem classe .masked também reconecta o botão.
        self.page.evaluate('''() => {
            document.querySelector('#divSenha .input-group').innerHTML =
                '<input type="password" id="pwdSenha" name="pwdSenha" value="Novo456">';
        }''')
        self.page.wait_for_selector('[data-seirio-toggle]')
        self.page.get_by_role('button', name='Mostrar senha').click()
        self.assertEqual(self.page.locator('#pwdSenha').get_attribute('type'), 'text')
        self.assertEqual(self.page.locator('#pwdSenha').input_value(), 'Novo456')

    @unittest.skipUnless(ATUALIZADO, 'Aviso de filtro paginado (#91) e restauração de filtro na 1.5.0')
    def test_paginated_filter_warning_and_restore(self):
        self.page.set_content('''
            <select id="selRecebidosPaginacaoSuperior"><option value="0">1</option><option value="1">2</option></select>
            <div id="newFiltro"></div>
        ''')
        self.add_jquery()
        code = (ROOT / 'js' / 'sei-pro.js').read_text(encoding='utf-8')
        snippet = code[code.index('function controlePaginadoPro()'):code.index('function getFilterTableHome(')]
        self.page.add_script_tag(content='function htmlPro(el, html, mode){ el.append(html); }\n' + snippet)
        self.page.evaluate('avisoFiltroPaginadoPro(true)')
        aviso = self.page.locator('#avisoFiltroPaginaPro')
        self.assertEqual(aviso.count(), 1)
        self.assertIn('SEIRIO Plus', aviso.inner_text())
        self.assertEqual(aviso.evaluate('el => getComputedStyle(el).opacity'), '1')
        self.page.evaluate('avisoFiltroPaginadoPro(false)')
        self.assertEqual(aviso.count(), 0)
        res = self.page.evaluate('''() => ({
            semAtrib: valorFiltroHomeRestauradoPro(['', '', '', '%22%22'], null, 3),
            usuario: valorFiltroHomeRestauradoPro(['', '', '', '(maria.silva)'], null, 3),
            salvo: valorFiltroHomeRestauradoPro(['', 'Marcador%3F%20Urgente'], { valor: 'urgente', filtros: ['', 'Marcador? Urgente'] }, 3),
            vazio: valorFiltroHomeRestauradoPro(['', '', ''], null, 3),
        })''')
        self.assertEqual(res, {'semAtrib': 'sem-atribuicao', 'usuario': 'maria.silva', 'salvo': 'urgente', 'vazio': False})

    @unittest.skipUnless(ATUALIZADO, 'Compressão única de imagem (#95) na 1.5.0')
    def test_quality_images_single_pass_preserves_original_when_smaller(self):
        self.page.set_content('<img id="imgTiny" width="200" height="200">')
        code = (ROOT / 'js' / 'sei-pro-editor.js').read_text(encoding='utf-8')
        fn = code[code.index('function qualityImages('):code.index('// INSERE LINK DE DOCUMENTO PUBLICO')]
        self.page.add_script_tag(content='var qualidadeImagens = 80;\n' + fn)
        tiny_png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
        kept = self.page.evaluate('''async (src) => {
            const img = document.getElementById('imgTiny');
            img.src = src;
            img.setAttribute('data-cke-saved-src', src);
            await new Promise(r => { if (img.complete) r(); else img.onload = r; });
            qualityImages(img, img, 0.8, 'image/jpeg');
            await new Promise(r => setTimeout(r, 120));
            return img.src === src;
        }''', tiny_png)
        self.assertTrue(kept)

    def test_editor_filters_and_ai_original_handler(self):
        self.load('''<style>body{font:14px system-ui;margin:0}.ck-toolbar__items{display:flex;flex-wrap:wrap}.ck-button{background:white;border:1px solid #dbe0e4}.ck-button__label{font-size:12px}article{margin:24px auto;border:1px solid #ccd5e0;width:75%;height:380px;padding:32px}</style><form id="frmEditor"><div class="ck-toolbar"><div class="ck-toolbar__items"><button type="button" class="ck-button" title="Salvar"><span class="ck-button__label">Salvar</span></button><button type="button" class="ck-button" title="Assinar"><span class="ck-button__label">Assinar</span></button><button type="button" class="ck-button cke_buttonPro getCitacaoDocumentoButtom"><span class="ck-button__label">Referência</span></button><button type="button" class="ck-button cke_buttonPro getQuickTableButtom"><span class="ck-button__label">Tabela rápida</span></button><button type="button" class="ck-button cke_buttonPro getPlataformAIButtom" data-cke-tooltip-text="Assistente de IA"><i class="sr-assistente-icone"></i><span class="ck-button__label">Assistente de IA</span></button></div></div><article contenteditable="true">Despacho de exemplo para validação local.</article></form><script>document.querySelector('.getPlataformAIButtom').addEventListener('click',()=>window.opened=(window.opened||0)+1);document.querySelector('.getCitacaoDocumentoButtom').addEventListener('click',()=>window.reference=(window.reference||0)+1)</script>''','editor.css','ai.css','editor.js')
        p=self.page;p.locator('#sr-editor-panel').wait_for();self.assertTrue(p.locator('.getPlataformAIButtom').is_visible()); self.assertFalse(p.locator('.getQuickTableButtom').is_visible())
        p.locator('.getPlataformAIButtom').click();self.assertEqual(p.evaluate('window.opened'),1)
        p.locator('.getCitacaoDocumentoButtom').click();self.assertEqual(p.evaluate('window.reference'),1)
        p.get_by_role('button',name='Página e tabelas').click();p.locator('.getQuickTableButtom').wait_for();self.assertTrue(p.locator('.getPlataformAIButtom').is_visible())
        p.get_by_role('button',name='Barra original').click();p.locator('.getCitacaoDocumentoButtom').wait_for(state='visible');self.assertTrue(p.locator('.getCitacaoDocumentoButtom').is_visible())
        p.get_by_role('button',name='Usar barra organizada').click();p.get_by_role('button',name='Essenciais',exact=True).click();p.locator('.getQuickTableButtom').wait_for(state='hidden');p.screenshot(path=CAPTURES/'editor.png')
    def tree_fixture(self, allowed=True, wrong=False):
        # Parent and children are same-origin synthetic srcdoc. No institutional request.
        signed='https://prefeitura.sei.rio/sei/controlador.php?acao=arvore_ordenar&id_procedimento='+('999' if wrong else '123')+'&infra_hash='+'a'*64
        root='''<base href="https://prefeitura.sei.rio/sei/controlador.php?acao=procedimento_visualizar&id_procedimento=123"><div id="content"><form id="frmArvore"><div id="divArvore"><a id="anchor123" target="ifrVisualizacao">Processo exemplo</a><p>Documento A</p><p>Documento B</p></div></form></div>'''
        if allowed: root+=f'''<script type="text/plain">\nNos[0].acoes = '<a href="{signed}">Ordenar</a>';\n</script>'''
        self.page.set_content('<style>iframe{border:1px solid #ccd5e0}</style><iframe id="ifrArvore" style="width:300px;height:550px"></iframe><iframe id="ifrConteudoVisualizacao" style="width:600px;height:550px"></iframe>')
        self.page.locator('#ifrArvore').evaluate('(el,html)=>el.srcdoc=html',root)
        self.page.locator('#ifrConteudoVisualizacao').evaluate('(el)=>el.srcdoc="<div id=divArvoreAcoes></div><p>Visualizador de exemplo</p>"')
        f=self.page.frame_locator('#ifrArvore');f.locator('#divArvore').wait_for();frame=self.page.locator('#ifrArvore').element_handle().content_frame()
        frame.add_style_tag(path=asset('tree.css'));frame.add_script_tag(path=asset('tree.js'))
        return f,frame,signed
    def test_order_visible_and_filter_stays_adjacent(self):
        f,frame,signed=self.tree_fixture(); b=f.get_by_role('button',name='Ordenar documentos');self.assertTrue(b.is_enabled())
        frame.evaluate('''()=>{const filter=document.createElement('div');filter.className='spro-f-barra';filter.textContent='Filtrar documentos';document.querySelector('#divArvore').before(filter);let count=0;const tree=document.querySelector('#divArvore');const obs=new MutationObserver(()=>{if(filter.nextElementSibling!==tree){count++;tree.before(filter)}});obs.observe(tree.parentNode,{childList:true});window.count=()=>count}''')
        self.page.wait_for_timeout(200); self.assertEqual(frame.evaluate('window.count()'),0)
        self.assertEqual(f.locator('#sr-tree-order-panel').count(),1);self.assertTrue(b.is_visible());self.assertTrue(frame.evaluate("document.querySelector('.spro-f-barra').nextElementSibling.id==='divArvore'"))
        self.page.screenshot(path=CAPTURES/'arvore.png');b.click();self.assertEqual(self.page.locator('#ifrConteudoVisualizacao').get_attribute('src'),signed)
    def test_order_reinjection_owns_one_panel(self):
        f,frame,_=self.tree_fixture(False)
        # Simula um novo mundo isolado no MESMO DOM, como após recarga da extensão.
        frame.evaluate('delete window.__seiRioTreeOrderV13')
        frame.add_script_tag(path=asset('tree.js'))
        self.page.wait_for_timeout(150)
        self.assertEqual(f.locator('#sr-tree-order-panel').count(), 1)
        self.assertTrue(f.get_by_role('button',name='Ordenar documentos').is_disabled())
        frame.evaluate('window.dispatchEvent(new Event("focus"))')
        self.page.wait_for_timeout(150)
        self.assertEqual(f.locator('#sr-tree-order-panel').count(), 1)

    @unittest.skipUnless(ATUALIZADO, 'Ponte Modelo Limpo recompilada')
    def test_modelo_limpo_nao_reaplica_nem_sobrescreve_rascunho(self):
        url = 'https://fixture.invalid/controlador.php?acao=editor_montar&id_documento=200&id_procedimento=100'
        self.context.route(url, lambda route: route.fulfill(content_type='text/html', body='<div class="ck-editor__editable_inline"></div>'))
        script = (ROOT / 'js/modelo-limpo-pagina.js').read_text(encoding='utf-8')
        for modo in ('normal', 'editado_antes', 'editado_depois', 'outro_documento', 'pagehide', 'origem_errada', 'raiz_protegida'):
            with self.subTest(modo=modo):
                self.page.goto(url)
                r = self.page.evaluate('''async ({script, modo}) => {
                    const origin=location.origin, token='synthetic-request';
                    let html=modo==='editado_antes'?'<p>rascunho</p>':'<p>modelo</p>', writes=0;
                    const roots=[{rootName:'main',isAttached:()=>true}];
                    const ed={state:'ready',model:{document:{roots,version:10}},data:{
                      get:()=>html,parse:v=>v,stringify:v=>v,set:v=>{html=v.main;writes++;}
                    }};
                    window.INFRA_EDITOR_CONFIG={sei:{idProcedimento:'100'},initialData:{main:'<p>modelo</p>'},rootsAttributes:{main:{somenteLeitura:modo==='raiz_protegida'}}};
                    document.querySelector('.ck-editor__editable_inline').ckeditorInstance=ed;
                    const s=document.createElement('script');s.dataset.token=token;s.dataset.documento=modo==='outro_documento'?'201':'200';s.dataset.processo='100';s.textContent=script;
                    const respostas=[];window.addEventListener('message',ev=>{if(ev.data?.op==='resposta')respostas.push(ev.data.resposta);});document.body.append(s);
                    const m={__marca:'seipro-modelo-limpo',token,op:'preparar',secoes:{main:'<p>limpo</p>'}};
                    const esperar=()=>new Promise(r=>setTimeout(r,50));
                    if(modo==='origem_errada')window.dispatchEvent(new MessageEvent('message',{source:window,origin:'https://other.invalid',data:m}));
                    else window.postMessage(m,origin);
                    await esperar();
                    if(modo==='editado_depois'){html='<p>alterado</p>';ed.model.document.version++;}
                    if(modo==='pagehide')window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));
                    window.postMessage({...m,op:'aplicar'},origin);await esperar();
                    if(modo==='normal'){html='<p>revisado</p>';ed.model.document.version++;}
                    window.postMessage({...m,op:'aplicar'},origin);await esperar();
                    return {writes,html,pronta:respostas.some(x=>x.ok&&x.pronta),aplicada:respostas.some(x=>x.ok&&x.raizes?.includes('main'))};
                }''', {'script':script,'modo':modo})
                self.assertEqual(r['writes'], 1 if modo=='normal' else 0, r)
                self.assertEqual(r['html'], {'normal':'<p>revisado</p>','editado_antes':'<p>rascunho</p>','editado_depois':'<p>alterado</p>'}.get(modo,'<p>modelo</p>'), r)
                self.assertEqual(r['aplicada'], modo=='normal', r)
                if modo in ('normal','editado_depois','pagehide'): self.assertTrue(r['pronta'], r)

    @unittest.skipUnless(ATUALIZADO, 'Locale municipal atualizado')
    def test_moment_locale_idempotente(self):
        self.page.set_content('<main>Datas sintéticas</main>')
        self.add_library('moment.min.js')
        texto=(ROOT/'js/sei-functions-pro.js').read_text(encoding='utf-8')
        inicio=texto.index('function setMomentPtBr()')
        fim=texto.index('// SINCRONIZA COM GOOGLE DOCS', inicio)
        avisos=[]
        self.page.on('console', lambda m: avisos.append(m.text) if m.type=='warning' else None)
        self.page.add_script_tag(content=texto[inicio:fim])
        self.assertEqual(self.page.evaluate("() => { setMomentPtBr(); const locale=moment.localeData('pt-br'); moment.locale('en'); setMomentPtBr(); return [moment('2026-12-07').format('LL'), locale===moment.localeData('pt-br')]; }"), ['7 de dezembro de 2026',True])
        self.assertFalse(any('defineLocale' in aviso for aviso in avisos),avisos)

    def test_order_without_permission_and_wrong_process(self):
        f,frame,_=self.tree_fixture(False);self.assertTrue(f.get_by_role('button',name='Ordenar documentos').is_disabled());
        self.assertTrue(f.get_by_text('Ordenação não disponibilizada pelo SEI neste processo.').is_visible())
    def test_order_rejects_signed_link_to_other_process(self):
        f,frame,_=self.tree_fixture(True,True);self.assertTrue(f.get_by_role('button',name='Ordenar documentos').is_disabled())
    def test_native_target_preserves_outer_toolbar(self):
        f,frame,signed=self.tree_fixture(); outer=self.page.locator('#ifrConteudoVisualizacao').element_handle().content_frame()
        outer.set_content(f'<div id="divArvoreAcoes"><a href="{signed}" target="ifrVisualizacao">Ordenar</a></div><iframe id="ifrVisualizacao" name="ifrVisualizacao"></iframe>')
        frame.evaluate('window.dispatchEvent(new Event("focus"))'); f.get_by_role('button',name='Ordenar documentos').click()
        self.assertEqual(outer.locator('#ifrVisualizacao').get_attribute('src'),signed);self.assertIsNone(self.page.locator('#ifrConteudoVisualizacao').get_attribute('src'))

    @unittest.skipUnless(ATUALIZADO, 'Contraste da Grade em Shadow DOM')
    def test_grade_shadow_semantic_contrast(self):
        source = pathlib.Path(__file__).resolve().parents[1]
        css = '\n'.join((source / path).read_text(encoding='utf-8') for path in (
            'sei-comum/src/ui/base.css', 'grade-controle/src/style.css',
        ))
        # Verify the rebuilt Grade bundle actually carries the new scoped tokens.
        bundle = (ROOT / 'js' / 'init_grade_controle.js').read_text(encoding='utf-8')
        self.assertIn('--spro-grade-rotulo-solido', bundle)
        self.assertIn('--spro-grade-aviso-texto', bundle)
        markup = '''<div class="spro-app">
          <input id="busca" class="spro-busca" placeholder="Buscar processos">
          <div id="status" class="spro-status spro-status-alerta">Carga incompleta</div>
          <div class="spro-tabela">
            <div class="spro-linha spro-sel">
              <a id="linkGrade" href="#exemplo">Processo</a>
              <span id="fracoGrade" style="color:var(--spro-fraco)">Informação secundária</span>
              <span id="okGrade" class="spro-origem-gerados">Gerado</span>
              <a id="novo" class="spro-novo" href="#exemplo">Processo novo</a>
              <span id="sigilo" class="spro-sigilo">Sigiloso</span>
              <span id="prio" class="spro-prio">Prioridade</span>
              <span id="atrasado" class="spro-prazo spro-prazo-atrasado">Vencido</span>
              <span id="hoje" class="spro-prazo spro-prazo-hoje">Hoje</span>
              <span id="urgente" class="spro-urgente">Urgente</span>
            </div>
            <div class="spro-linha" id="linhaHover"><span id="prioHover" class="spro-prio">Prioridade</span>
              <a id="novoHover" class="spro-novo" href="#exemplo">Processo novo</a></div>
          </div>
          <div class="spro-col"><span id="vazio" class="spro-col-vazia">Nenhum processo</span>
            <span id="excedeu" class="spro-excedeu">Limite excedido</span></div>
          <div id="aviso" class="spro-aviso">Não foi possível salvar</div>
        </div>'''
        setup = '''({modo, css, markup}) => {
          document.body.style.background = modo === 'escuro' ? '#141619' : '#f3f4f7';
          const host = document.getElementById('spro-grade');
          host.dataset.tema = modo;
          const shadow = host.attachShadow({mode: 'open'});
          const style = document.createElement('style');
          style.textContent = css;
          const fixture = document.createElement('div');
          fixture.innerHTML = markup;
          shadow.append(style, fixture);
          fixture.firstElementChild.classList.toggle('spro-escuro', modo === 'escuro');
        }'''
        measure = '''() => {
          const shadow = document.getElementById('spro-grade').shadowRoot;
          const ctx = document.createElement('canvas').getContext('2d', {willReadFrequently: true});
          ctx.canvas.width = ctx.canvas.height = 1;
          const rgb = color => {
            ctx.clearRect(0, 0, 1, 1);
            ctx.fillStyle = '#000';
            ctx.fillStyle = color;
            ctx.fillRect(0, 0, 1, 1);
            return [...ctx.getImageData(0, 0, 1, 1).data];
          };
          const over = (fg, bg) => fg.slice(0, 3).map((v, i) =>
            v * fg[3] / 255 + bg[i] * (1 - fg[3] / 255)).concat(255);
          const lum = values => values.slice(0, 3).map(v => v / 255)
            .map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
            .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
          const ids = ['busca','status','linkGrade','fracoGrade','okGrade','novo','sigilo','prio','atrasado','hoje','urgente',
                       'prioHover','novoHover','vazio','excedeu','aviso'];
          return Object.fromEntries(ids.map(id => {
            const el = shadow.getElementById(id);
            const chain = [];
            for (let cur = el; cur; cur = cur.parentElement || cur.getRootNode().host)
              chain.push(rgb(getComputedStyle(cur).backgroundColor));
            const bg = chain.reverse().reduce((acc, fg) => over(fg, acc), [255,255,255,255]);
            const style = getComputedStyle(el, id === 'busca' ? '::placeholder' : null);
            const fg = over(rgb(style.color), bg);
            const a = lum(fg), b = lum(bg);
            return [id, (Math.max(a,b)+0.05)/(Math.min(a,b)+0.05)];
          }));
        }'''
        url = 'https://fixture.invalid/sei/controlador.php?acao=procedimento_controlar'
        self.context.route(url, lambda route: route.fulfill(
            content_type='text/html; charset=utf-8', body='<!doctype html><html><body><div id="spro-grade"></div></body></html>'))
        for modo in ('claro', 'escuro'):
            presets = [
                None, # Estilo Avançado desligado
                {'paleta': 'vinho', 'corBarra': '#8a2a43'}, # fundo padrão, paleta não padrão
                {'paleta': 'livre', 'corBarra': '#ffff00', 'tomClaro': 'sepia', 'tomEscuro': 'sepia'},
                {'paleta': 'livre', 'corBarra': '#0000ff', 'tomClaro': 'livre', 'fundoClaro': '#000000',
                 'tomEscuro': 'livre', 'fundoEscuro': '#ffffff'},
            ]
            for preset in presets:
                with self.subTest(modo=modo, preset=preset):
                    self.page.goto(url)
                    self.page.evaluate(setup, {'modo': modo, 'css': css, 'markup': markup})
                    if preset is not None:
                        cfg = {'versao': 1, 'ativo': True, 'modo': modo, **preset}
                        self.page.evaluate('''(cfg) => {
                            document.body.style.removeProperty('background');
                            localStorage.setItem('spro_tema_cache', JSON.stringify(cfg));
                            window.chrome = {storage: {
                                sync: {get: async () => ({spro_tema: cfg}), set: async () => {}},
                                onChanged: {addListener: () => {}, removeListener: () => {}},
                            }};
                        }''', cfg)
                        self.page.add_script_tag(path=ROOT / 'js' / 'init_estilo.js')
                        self.page.wait_for_selector('html[data-spro-tema-ativo]')
                        colors = self.page.evaluate('''() => {
                            const root = getComputedStyle(document.documentElement);
                            const host = getComputedStyle(document.getElementById('spro-grade'));
                            const prop = '--spro-destaque';
                            return [root.getPropertyValue(prop).trim(), host.getPropertyValue(prop).trim()];
                        }''')
                        self.assertTrue(colors[0])
                        self.assertEqual(colors[0], colors[1], 'Paleta escolhida não chegou à Grade')
                    self.page.mouse.move(950, 700)
                    self.page.locator('#linhaHover').hover()
                    self.assertTrue(self.page.locator('#linhaHover').evaluate("el => el.matches(':hover')"))
                    ratios = self.page.evaluate(measure)
                    self.assertEqual({k: round(v, 3) for k, v in ratios.items() if v < 4.5}, {})

    @unittest.skipUnless(ATUALIZADO, 'Contraste dos quatro diálogos Shadow DOM')
    def test_shadow_dialogs_theme_contrast(self):
        source = pathlib.Path(__file__).resolve().parents[1]
        common = (source / 'sei-comum/src/ui/base.css').read_text(encoding='utf-8')
        shared = (source / 'sei-comum/src/ui/contraste-hospedeiro.css').read_text(encoding='utf-8')
        balloon_code = (source / 'projetos/src/pagina/balao.ts').read_text(encoding='utf-8')
        balloon_css = balloon_code.split('const ESTILO_BALAO = ', 1)[1].split('\x60', 2)[1]
        specs = [
            ('spro-blk-host', 'blocos-assinatura/src/modal.css', 'js/init_blocos_assinatura.js',
             '<fieldset class="spro-blk-lista"><legend class="probe">Blocos</legend><label><input type="radio" checked><span class="probe">Bloco de teste</span></label></fieldset><p class="probe spro-blk-status">Carregando blocos</p>'),
            ('spro-prz-host', 'prazos/src/modal.css', 'js/init_prazos.js',
             '<p class="probe spro-prz-destino">Destino do prazo</p><p class="probe spro-prz-erro">Não foi possível salvar</p><ul class="spro-prz-falhas"><li class="probe">Prazo inválido</li></ul>'),
            ('spro-pnl-host', 'ordem-paineis/src/modal.css', 'js/init_ordem_paineis.js',
             '<p class="probe spro-pnl-dica">Ordem dos painéis</p><div class="spro-pnl-item"><span class="probe spro-pnl-fixo">Sempre visível</span><span class="probe spro-pnl-alca">↕</span></div>'),
            ('spro-prj-balao', None, 'js/projetos/balao.js',
             '<div class="pb-atrasada"><span class="probe pb-data">Vencido</span></div><p class="probe pb-ok">Salvo</p><p class="probe pb-erro">Erro ao salvar</p><div class="pb-pergunta"><span class="probe pb-dica">Confirmar alteração?</span></div>'),
        ]
        # Prove the shared correction is shipped in all four freshly built artifacts.
        hosts = []
        for name, css_path, bundle_path, markup in specs:
            bundle = (ROOT / bundle_path).read_text(encoding='utf-8')
            self.assertIn('--spro-modal-perigo-rotulo', bundle, bundle_path)
            own = (source / css_path).read_text(encoding='utf-8') if css_path else balloon_css
            # O balão concatena base + correção compartilhada + CSS próprio; os diálogos usam base + próprio + correção.
            styles = (common, own, shared) if css_path else (common, shared, own)
            hosts.append({'name': name, 'css': '\n'.join(styles), 'markup': markup})
        setup = '''({modo, active, hosts}) => {
            document.body.style.background = modo === 'escuro' ? '#141619' : '#f3f4f7';
            for (const spec of hosts) {
                const host = document.createElement('div');
                host.className = spec.name;
                // Simulate a dialog opened before a theme change, with the opposite legacy scheme.
                host.dataset.tema = active ? (modo === 'escuro' ? 'claro' : 'escuro') : modo;
                document.body.append(host);
                const shadow = host.attachShadow({mode:'open'});
                const style = document.createElement('style');
                style.textContent = spec.css + '\\n*,*::before,*::after{animation:none!important;transition:none!important}';
                const box = document.createElement('div');
                box.className = spec.name === 'spro-prj-balao' ? 'pb' : 'spro-dialogo-corpo';
                box.style.background = 'var(--spro-fundo)';
                box.style.color = 'var(--spro-texto)';
                box.innerHTML = spec.markup + '<p class="probe" style="color:var(--spro-fraco)">Informação secundária</p><input class="probe spro-campo" data-placeholder placeholder="Pesquisar"><div class="spro-dialogo-rodape"><button class="probe spro-botao primario">Salvar</button><button class="probe spro-botao perigo">Remover</button><button class="probe spro-botao primario perigo">Confirmar exclusão</button></div>';
                shadow.append(style, box);
            }
        }'''
        measure = '''() => {
            const ctx = document.createElement('canvas').getContext('2d', {willReadFrequently:true});
            ctx.canvas.width = ctx.canvas.height = 1;
            const rgb = color => {
                ctx.clearRect(0,0,1,1); ctx.fillStyle = '#000'; ctx.fillStyle = color;
                ctx.fillRect(0,0,1,1); return [...ctx.getImageData(0,0,1,1).data];
            };
            const over = (fg,bg) => fg.slice(0,3).map((v,i) => v*fg[3]/255 + bg[i]*(1-fg[3]/255)).concat(255);
            const lum = v => v.slice(0,3).map(x => x/255)
                .map(x => x <= .04045 ? x/12.92 : ((x+.055)/1.055)**2.4)
                .reduce((s,x,i) => s + x*[.2126,.7152,.0722][i],0);
            return [...document.querySelectorAll('.spro-blk-host,.spro-prz-host,.spro-pnl-host,.spro-prj-balao')].map(host => ({
                name: host.className,
                accent: getComputedStyle(host).getPropertyValue('--spro-destaque').trim(),
                scheme: getComputedStyle(host).colorScheme,
                rootAccent: getComputedStyle(document.documentElement).getPropertyValue('--spro-destaque').trim(),
                ratios: [...host.shadowRoot.querySelectorAll('.probe')].map(el => {
                    const chain = [];
                    for (let cur = el; cur; cur = cur.parentElement || cur.getRootNode().host)
                        chain.push(rgb(getComputedStyle(cur).backgroundColor));
                    const bg = chain.reverse().reduce((acc,fg) => over(fg,acc),[255,255,255,255]);
                    const computed = getComputedStyle(el,el.hasAttribute('data-placeholder') ? '::placeholder' : null);
                    const fg = over(rgb(computed.color), bg);
                    const a = lum(fg), b = lum(bg);
                    return [el.textContent || el.placeholder, (Math.max(a,b)+.05)/(Math.min(a,b)+.05)];
                }),
            }));
        }'''
        url = 'https://fixture.invalid/sei/controlador.php?acao=procedimento_controlar'
        self.context.route(url, lambda route: route.fulfill(
            content_type='text/html; charset=utf-8', body='<!doctype html><html><body></body></html>'))
        for modo in ('claro', 'escuro'):
            for preset in (None, {'paleta':'vinho'}, {'paleta':'livre', 'corBarra':'#ffff00', 'tomClaro':'sepia', 'tomEscuro':'sepia'},
                           {'paleta':'livre', 'corBarra':'#0000ff', 'tomClaro':'livre', 'fundoClaro':'#000000',
                            'tomEscuro':'livre', 'fundoEscuro':'#ffffff'}):
                with self.subTest(modo=modo, preset=preset):
                    self.page.goto(url)
                    self.page.evaluate(setup, {'modo':modo, 'active':preset is not None, 'hosts':hosts})
                    if preset is not None:
                        cfg = {'versao':1, 'ativo':True, 'modo':modo, **preset}
                        self.page.evaluate('''(cfg) => {
                            document.body.style.removeProperty('background');
                            localStorage.setItem('spro_tema_cache',JSON.stringify(cfg));
                            window.chrome = {storage: {
                                sync: {get:async()=>({spro_tema:cfg}),set:async()=>{}},
                                onChanged: {addListener:()=>{},removeListener:()=>{}}
                            }};
                        }''', cfg)
                        self.page.add_script_tag(path=ROOT / 'js' / 'init_estilo.js')
                        self.page.wait_for_selector('html[data-spro-tema-ativo]')
                    results = self.page.evaluate(measure)
                    self.assertEqual(len(results),4)
                    for result in results:
                        self.assertEqual(result['scheme'],'dark' if modo == 'escuro' else 'light',result['name'])
                        if preset is not None:
                            self.assertEqual(result['accent'],result['rootAccent'],result['name'])
                        self.assertEqual([(label,round(r,3)) for label,r in result['ratios'] if r < 4.5],[],result['name'])

    @unittest.skipUnless(ATUALIZADO, 'matriz de contraste WCAG 2.1 AA da versão 1.4.8')
    def test_estilo_avancado_contrast_across_palettes(self):
        url = 'https://fixture.invalid/sei/controlador.php?acao=procedimento_controlar'
        html = '''<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><style>*,*::before,*::after{transition:none!important;animation:none!important;}</style></head><body class="newSEI">
          <nav id="navInfraBarraNavegacao">
            <div id="divInfraBarraSistemaPadrao" class="infraCorBarraSistema">
              <div id="divInfraBarraSistemaPadraoE"><span>SEI.Rio</span></div>
              <input id="txtPesquisaRapida" type="search" placeholder="Pesquisar processo">
              <span class="infraAcaoBarraConjugada"><a class="infraAcaoBarraConjugada">Lupa</a></span>
            </div>
          </nav>
          <div id="divInfraAreaTelaE" class="divInfraAreaTelaE">
            <div id="divInfraPesquisarMenu"><input id="txtInfraPesquisarMenu" type="search" placeholder="Pesquisar no menu"></div>
            <div id="menuBoxSei5" style="background-color:#f5f6f7;color:#000"><span>Aplicativo SEI</span></div>
            <ul id="infraMenu">
              <li><a id="menuItem" href="#m1"><span>Controle de Processos</span></a></li>
              <li><a id="menuAtivo" class="infraMenuSelecionado" href="#m2"><span>Iniciar Processo</span></a></li>
            </ul>
          </div>
          <main id="divInfraAreaTelaD">
            <div class="ui-tabs ui-widget ui-widget-content">
              <ul class="ui-tabs-nav ui-widget-header">
                <li class="ui-state-default"><a id="uiTabDefault" class="ui-tabs-anchor" href="#t1">Aba Inativa</a></li>
                <li class="ui-tabs-active ui-state-active"><a id="uiTabActive" class="ui-tabs-anchor" href="#t2"><i id="uiTabIcon">★</i>Aba Ativa</a></li>
              </ul>
            </div>
            <ul class="nav nav-tabs"><li class="nav-item"><a id="bsTabActive" class="nav-link active" href="#b1">Aba BS</a></li></ul>
            <ul class="nav nav-pills"><li class="nav-item"><a id="bsPillActive" class="nav-link active" href="#b2">Pill BS</a></li></ul>
            <table class="infraTable tabelaControle tablesorter-default">
              <thead>
                <tr>
                  <th class="infraTh tablesorter-header"><div id="thNormInner" class="tablesorter-header-inner">Tipo</div></th>
                  <th class="infraTh tablesorter-header tablesorter-headerAsc"><div id="thSortInner" class="tablesorter-header-inner">Processo</div></th>
                </tr>
              </thead>
              <tbody>
                <tr class="infraTrSelecionada"><td colspan="2"><a id="linkSel" class="ancoraPadraoAzul" href="#p1">00001/2026</a></td></tr>
                <tr class="infraTrMarcada"><td colspan="2"><a id="linkMarc" class="ancoraPadraoAzul" href="#p2">00002/2026</a></td></tr>
              </tbody>
            </table>
            <a id="filtroAtivo" class="newLink filterTableProcessos newLink_active"><i id="filtroAtivoIcon">★</i>Filtro ativo</a>
            <a id="linkDlg" class="linkDialog">Detalhes</a>
            <a id="linkB" class="bLink">Abrir</a>
            <span id="txtCinza" class="txt_cinza">Texto auxiliar</span>
            <table class="infraTable tableFollow">
              <caption id="followCap" class="infraCaption">Acompanhamento <a href="#f">ver</a></caption>
              <thead><tr><th id="followTh" class="tituloControle">Processo</th></tr></thead>
              <tbody class="infraAreaTabela"><tr><td><i id="favIcon" class="iconFavoritePro">★</i></td></tr></tbody>
            </table>
            <div class="stickDadosArvore"><div class="stickNoteDate"><span id="stickDate" class="dateboxDisplay">10/12/2026</span></div></div>
            <div class="chosen-container chosen-container-single"><a class="chosen-single" href="#opcoes"><span id="chosenAtual">Unidade municipal</span></a></div>
            <div class="chosen-container chosen-container-multi"><ul class="chosen-choices"><li id="chosenChip" class="search-choice"><span>Etiqueta</span></li></ul></div>
            <input id="campoForm" class="infraText" type="text" placeholder="Digite o assunto">
            <div id="sr-editor-panel">
              <div class="sr-brand"><strong>Editor de documentos</strong><span>Ferramentas</span></div>
              <div class="sr-modes"><button id="edBtnAtivo" type="button" aria-pressed="true">Essenciais</button></div>
              <input id="edBusca" type="search" placeholder="Buscar ferramentas">
            </div>
            <div id="sr-tree-order-panel">
              <button id="sr-tree-order-button" type="button">Ordenar documentos</button>
              <span id="sr-tree-order-hint">Alterar a sequência na árvore do processo.</span>
            </div>
          </main>
        </body></html>'''
        self.context.route(url, lambda route: route.fulfill(content_type='text/html; charset=utf-8', body=html))
        catalog = json.loads(subprocess.check_output([
            'node', '--input-type=module', '-e',
            'import {PALETAS,FUNDOS} from "./sei-comum/src/tema/paleta.ts"; console.log(JSON.stringify([PALETAS,FUNDOS]))',
        ], cwd=pathlib.Path(__file__).resolve().parents[1], text=True))
        palettes = [(p['id'], p['cor']) for p in catalog[0]]
        self.assertGreaterEqual(len(palettes), 18)
        palettes.extend(('livre', color) for color in (
            '#ffffff', '#000000', '#ffff00', '#00ffff', '#ff00ff', '#00ff00', '#ff0000', '#777777', '#808080'))
        contrast_fn = '''() => {
          const ctx = document.createElement('canvas').getContext('2d', {willReadFrequently: true});
          ctx.canvas.width = ctx.canvas.height = 1;
          const parse = c => {
            if (!CSS.supports('color', c)) throw Error('Cor CSS inválida: ' + c);
            ctx.clearRect(0, 0, 1, 1);
            ctx.fillStyle = c;
            ctx.fillRect(0, 0, 1, 1);
            const [r,g,b,a] = ctx.getImageData(0,0,1,1).data;
            return [r,g,b,a/255];
          };
          if (Math.abs(parse('color(srgb 0.5 0 0 / 0.5)')[3] - 0.5) > 0.01)
            throw Error('Falha na composição de cor translúcida');
          const over = (fg, bg) => {
            const a = fg[3];
            return [fg[0]*a + bg[0]*(1-a), fg[1]*a + bg[1]*(1-a), fg[2]*a + bg[2]*(1-a), 1];
          };
          const effectiveBg = (el) => {
            const chain = [];
            for (let cur = el; cur; cur = cur.parentElement) chain.push(parse(getComputedStyle(cur).backgroundColor));
            let acc = [255, 255, 255, 1];
            for (let i = chain.length - 1; i >= 0; i--) acc = over(chain[i], acc);
            return acc;
          };
          const lum = ([r, g, b]) => {
            const lin = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
            return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
          };
          const ratio = (fg, bg) => {
            const c = over(fg, bg);
            const l1 = lum(c), l2 = lum(bg);
            return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
          };
          const ids = [
            ['#menuBoxSei5 span', null], ['#menuItem span', null], ['#menuAtivo', null],
            ['#uiTabDefault', null], ['#uiTabActive', null], ['#uiTabIcon', null],
            ['#bsTabActive', null], ['#bsPillActive', null],
            ['#linkSel', null], ['#linkMarc', null], ['#chosenAtual', null],
            ['#thNormInner', null], ['#thSortInner', null], ['#filtroAtivoIcon', null],
            ['#linkDlg', null], ['#linkB', null], ['#chosenChip', null],
            ['#txtCinza', null], ['#followCap', null], ['#followTh', null],
            ['#favIcon', null], ['#stickDate', null],
            ['#txtPesquisaRapida', '::placeholder'], ['#txtInfraPesquisarMenu', '::placeholder'],
            ['#campoForm', '::placeholder'], ['#edBusca', '::placeholder'],
            ['#edBtnAtivo', null], ['#sr-tree-order-button', null], ['#sr-tree-order-hint', null],
          ];
          const out = {};
          for (const [sel, pseudo] of ids) {
            const el = document.querySelector(sel);
            const bg = effectiveBg(el);
            const fg = parse(getComputedStyle(el, pseudo).color);
            fg[3] *= Number(getComputedStyle(el, pseudo).opacity);
            out[sel + (pseudo || '')] = ratio(fg, bg);
          }
          const bordas = {};
          for (const selector of ['#txtPesquisaRapida', '#txtInfraPesquisarMenu', '#campoForm', '#edBusca', '.chosen-single', '.chosen-choices']) {
            const el = document.querySelector(selector);
            const bg = effectiveBg(el.parentElement);
            const css = getComputedStyle(el);
            if (css.borderTopStyle === 'none' || !parseFloat(css.borderTopWidth)) throw Error('Campo sem borda: ' + selector);
            bordas[selector] = ratio(parse(css.borderTopColor), bg);
            if (selector === '.chosen-single' || selector === '.chosen-choices') el.parentElement.classList.add('chosen-container-active');
            else el.focus();
            if (css.outlineStyle !== 'none' && parseFloat(css.outlineWidth) >= 2) {
              bordas[selector + ':focus'] = ratio(parse(css.outlineColor), bg);
            } else {
              if (css.boxShadow === 'none') throw Error('Foco invisível: ' + selector);
              bordas[selector + ':focus'] = ratio(parse(css.borderTopColor), bg);
            }
            if (selector === '.chosen-single' || selector === '.chosen-choices') el.parentElement.classList.remove('chosen-container-active');
            else el.blur();
          }
          return [out, bordas];
        }'''
        self.page.goto(url)
        for name in ['css/jquery-ui.css', 'css/chosen.min.css', 'css/sei-pro.css', 'essencial/editor.css', 'essencial/tree.css']:
            self.page.add_style_tag(path=ROOT / name)
        self.page.evaluate("""() => {
          const listeners = [];
          const state = {};
          window.chrome = {storage: {sync: {get: async () => state, set: async cfg => {
            Object.assign(state, cfg);
            listeners.forEach(fn => fn({spro_tema: {newValue: cfg.spro_tema}}, 'sync'));
          }}, onChanged: {addListener: fn => listeners.push(fn), removeListener: () => {}}}};
        }""")
        self.page.add_script_tag(path=ROOT / 'js/init_estilo.js')
        cenarios = 0
        menores = [21.0, 21.0]
        for modo in ('claro', 'escuro'):
            sufixo = 'Claro' if modo == 'claro' else 'Escuro'
            fundos = [(f['id'], f['cor']) for f in catalog[1][modo]] + [('livre', '#ff0000'), ('livre', '#00ff00')]
            for tom, fundo in fundos:
                for paleta, cor in palettes:
                    cfg = {'versao': 1, 'ativo': True, 'modo': modo, 'paleta': paleta, 'corBarra': cor,
                           'tom' + sufixo: tom, 'fundo' + sufixo: fundo, 'escurecerDocumentos': True}
                    self.page.evaluate('cfg => chrome.storage.sync.set({spro_tema: cfg})', cfg)
                    actual = self.page.evaluate("JSON.parse(localStorage.getItem('spro_tema_cache'))")
                    self.assertEqual({k: actual[k] for k in cfg}, cfg)
                    cenarios += 1
                    for i, valores in enumerate(self.page.evaluate(contrast_fn)):
                        minimo = (4.5, 3.0)[i]
                        menores[i] = min(menores[i], *valores.values())
                        falhas = {k: v for k, v in valores.items() if v < minimo}
                        self.assertFalse(falhas, f'{modo}, {paleta} {cor}, fundo {tom} {fundo}: {falhas}')
        print(f'{cenarios} combinações no navegador. Mínimo em texto {menores[0]:.4f}, contorno/foco {menores[1]:.4f}', flush=True)

        doc_url = 'https://fixture.invalid/sei/controlador.php?acao=documento_visualizar&id_documento=1'
        self.context.route(doc_url, lambda route: route.fulfill(
            content_type='text/html; charset=utf-8',
            body='<!doctype html><html><body><p style="background-color:#ffff00;color:#808000">Texto</p></body></html>',
        ))
        self.page.goto(doc_url)
        doc_cfg = {'versao': 1, 'ativo': True, 'modo': 'escuro', 'paleta': 'sei-pro', 'corBarra': '#1f5fbf', 'escurecerDocumentos': True}
        self.page.evaluate(
            '''(cfg) => {
                localStorage.setItem("spro_tema_cache", JSON.stringify(cfg));
                window.chrome = {
                    storage: {
                        sync: { get: async () => ({ spro_tema: cfg }), set: async () => {} },
                        onChanged: { addListener: () => {}, removeListener: () => {} },
                    },
                };
            }''',
            doc_cfg,
        )
        self.page.add_script_tag(path=ROOT / 'js' / 'init_estilo.js')
        btn = self.page.get_by_role('button', name='Ver original')
        btn.wait_for()
        self.page.wait_for_selector('p[data-spro-adaptado="f t"]')
        dark_ratio = self.page.evaluate('''() => {
            const el = document.querySelector('p[data-spro-adaptado="f t"]');
            const parse = c => (c.match(/rgba?\\((\\d+),\\s*(\\d+),\\s*(\\d+)/) || [0,0,0,0]).slice(1,4).map(Number);
            const lum = ([r,g,b]) => { const lin = v => { v /= 255; return v <= 0.04045 ? v/12.92 : Math.pow((v+0.055)/1.055, 2.4); }; return 0.2126*lin(r)+0.7152*lin(g)+0.0722*lin(b); };
            const l1 = lum(parse(getComputedStyle(el).color)), l2 = lum(parse(getComputedStyle(el).backgroundColor));
            return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
        }''')
        self.assertGreaterEqual(dark_ratio, 4.5)
        btn.click()
        bg_orig, fg_orig = self.page.evaluate('() => [getComputedStyle(document.body).backgroundColor, getComputedStyle(document.body).color]')
        self.assertEqual(bg_orig, 'rgb(255, 255, 255)')
        self.assertEqual(fg_orig, 'rgb(0, 0, 0)')

if __name__=='__main__': unittest.main(verbosity=2)
