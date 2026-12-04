"""Offline regression tests. No SEI requests, credentials or API calls."""
import json, os, pathlib, sys, unittest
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
        self.assertEqual(m['name'], 'SEI.RIO Essencial (SEI Pro Lab)')
        self.assertEqual(m['short_name'], 'SEI Pro Lab')
        if ATUALIZADO:
            self.assertEqual((m['version'], m['version_name']), ('3.9.5.3', '1.4.1 (núcleo 3.9.5)'))
            self.assertEqual(m['optional_permissions'], ['notifications', 'downloads', 'idle'])
            scripts = {p for c in m['content_scripts'] for p in c.get('js', [])}
            self.assertTrue({
                'js/init_aviso_atribuicao.js', 'js/init_base_conhecimento.js', 'js/protecao-sessao.js',
            }.issubset(scripts))
            self.assertNotIn('js/lib/jquery-3.4.1.min.js', scripts)
        elif FINAL:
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
    def test_agent_original_entrypoints_preserved(self):
        s=(ROOT/'js/init_agente.js').read_text()
        self.assertIn('tipo:"abrirAgente"',s)
        self.assertIn('.textContent="Assistente de IA"',s)
        self.assertIn('e.data?.__seiProAgente==="abrir"',s)
        self.assertNotIn('fa-robot roxoColor',(ROOT/'js/sei-pro-editor.js').read_text())
        self.assertIn('sr-assistente-icone',(ROOT/'js/sei-pro-editor.js').read_text())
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

    def test_sanitizer_preserves_document_markup(self):
        url = 'https://fixture.invalid/controle'
        self.context.route(url, lambda route: route.fulfill(content_type='text/html', body='<main></main>'))
        self.page.goto(url)
        self.add_jquery()
        self.add_library('purify.min.js')
        self.page.add_script_tag(path=ROOT / 'js' / 'sei-functions-pro.js')
        self.assertEqual(self.page.evaluate('DOMPurify.version'), '3.5.1' if MODERNIZED else '3.2.5')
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

if __name__=='__main__': unittest.main(verbosity=2)
