"""Verifica o ZIP final carregado como extensão Manifest V3 no Chromium."""

import json
import re
import sys
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory

from playwright.sync_api import expect, sync_playwright


ROOT = Path(sys.argv.pop(1)).resolve()
ATUALIZADO = '--atualizado' in sys.argv
if ATUALIZADO:
    sys.argv.remove('--atualizado')
SEI = 'https://prefeitura.sei.rio'
CONTROL = f'{SEI}/sei/controlador.php'


def sample_pdf():
    text = b'BT /F1 24 Tf 24 80 Td (Anexo de teste SEI.Rio) Tj ET'
    objects = [
        b'<< /Type /Catalog /Pages 2 0 R >>',
        b'<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
        b'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 320 160] /Contents 4 0 R '
        b'/Resources << /Font << /F1 5 0 R >> >> >>',
        b'<< /Length %d >>\nstream\n' % len(text) + text + b'\nendstream',
        b'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    ]
    pdf = bytearray(b'%PDF-1.4\n')
    offsets = []
    for index, obj in enumerate(objects, 1):
        offsets.append(len(pdf))
        pdf.extend(b'%d 0 obj\n' % index + obj + b'\nendobj\n')
    xref = len(pdf)
    pdf.extend(b'xref\n0 %d\n0000000000 65535 f \n' % (len(objects) + 1))
    for offset in offsets:
        pdf.extend(b'%010d 00000 n \n' % offset)
    pdf.extend(b'trailer\n<< /Size %d /Root 1 0 R >>\nstartxref\n%d\n%%%%EOF\n' % (len(objects) + 1, xref))
    return bytes(pdf)


class InstalledExtension(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        profile = TemporaryDirectory(prefix='sei-essencial-mv3-')
        cls.addClassCleanup(profile.cleanup)
        playwright = sync_playwright().start()
        cls.addClassCleanup(playwright.stop)
        cls.context = playwright.chromium.launch_persistent_context(
            profile.name,
            channel='chromium',
            headless=True,
            args=[
                f'--disable-extensions-except={ROOT}',
                f'--load-extension={ROOT}',
                '--host-resolver-rules=MAP * ~NOTFOUND',
                '--no-proxy-server',
            ],
        )
        cls.addClassCleanup(cls.context.close)
        cls.context.route(re.compile(r'^https?://'), lambda route: route.abort())
        worker = next(
            (worker for worker in cls.context.service_workers if worker.url.endswith('/background.js')),
            None,
        )
        if not worker:
            worker = cls.context.wait_for_event(
                'serviceworker', predicate=lambda service: service.url.endswith('/background.js'), timeout=15000
            )
        cls.manifest = worker.evaluate('chrome.runtime.getManifest()')
        cls.origin = worker.url.removesuffix('/background.js')

    def setUp(self):
        self.page = self.context.new_page()
        self.addCleanup(self.page.close)
        self.page.set_default_timeout(12000)
        self.errors = []
        self.page.on('pageerror', lambda error: self.errors.append(str(error)))

    def html_fixture(self, url, html):
        self.context.route(url, lambda route: route.fulfill(content_type='text/html; charset=utf-8', body=html))
        self.addCleanup(self.context.unroute, url)

    def test_background_settings_and_assistant(self):
        self.assertEqual(self.manifest['name'], 'SEI.RIO Essencial (SEI Pro Lab)')
        self.assertEqual(self.manifest['manifest_version'], 3)
        self.assertEqual(self.manifest['version'], '3.9.5.4' if ATUALIZADO else '3.9.5.2')
        for relative_path, control in (
            ('/html/options.html', '#geral-conteudo input:visible'),
            ('/html/agente.html', '#app button:visible'),
        ):
            with self.subTest(page=relative_path):
                self.page.goto(self.origin + relative_path)
                expect(self.page.locator(control).first).to_be_visible()
        self.assertEqual(self.errors, [])

    def test_municipal_login_script_is_injected(self):
        url = f'{SEI}/sip/login.php?sigla_sistema=SEI'
        self.html_fixture(url, """
            <form id="frmLogin">
              <label for="txtUsuario">Usuário</label><input id="txtUsuario" name="txtUsuario">
              <div id="divSenha"><span class="input-group">
                <input type="password" style="display:none" name="pwdSenha" value="SenhaFicticia">
                <input id="pwdSenha" type="text" class="form-control masked" value="••••••••">
              </span></div>
              <button type="submit">Acessar</button>
            </form>
        """)
        self.page.goto(url)
        expect(self.page.locator('#frmLogin input[name="pwdSenha"]')).to_have_count(1)
        expect(self.page.locator('#pwdSenha')).to_have_attribute('autocomplete', 'current-password')
        show = self.page.get_by_role('button', name='Mostrar senha')
        expect(show).to_be_visible()
        expect(self.page.locator('#pwdSenha')).to_have_value('SenhaFicticia')
        if ATUALIZADO:
            expect(show.locator('svg circle')).to_have_count(1)
            expect(show).to_have_attribute('aria-controls', 'pwdSenha')
            show.click()
            hide = self.page.get_by_role('button', name='Ocultar senha')
            expect(hide.locator('svg path[d="m2 2 20 20"]')).to_have_count(1)
            expect(self.page.locator('#pwdSenha')).to_have_attribute('type', 'text')
            hide.click()
            expect(self.page.locator('#pwdSenha')).to_have_attribute('type', 'password')

    @unittest.skipUnless(ATUALIZADO, 'recursos da versão 1.4.1')
    def test_municipal_options_are_available_and_opt_in(self):
        self.page.goto(self.origin + '/html/options.html')
        for name in ('avisoatribuicao', 'baseconhecimento', 'protegersessao'):
            option = self.page.locator(f'#itemConfigGeral_{name}')
            expect(option).to_be_visible()
            expect(option).not_to_be_checked()
        self.assertIn('idle', self.manifest['optional_permissions'])
        self.assertNotIn('idle', self.manifest['permissions'])
        self.assertEqual(self.errors, [])

    def test_pdf_attachment_opens_in_process_viewer(self):
        process = f'{CONTROL}?acao=procedimento_visualizar&id_procedimento=123'
        tree = f'{CONTROL}?acao=arvore_visualizar&id_procedimento=123'
        attachment = f'{CONTROL}?acao=documento_download&id_documento=124'
        order = f'{CONTROL}?acao=arvore_ordenar&id_procedimento=123&infra_hash=' + 'a' * 64
        self.html_fixture(process, f"""
            <iframe id="ifrArvore" src="{tree}"></iframe>
            <iframe id="ifrConteudoVisualizacao" name="ifrConteudoVisualizacao"></iframe>
        """)
        self.html_fixture(tree, f"""
            <form id="frmArvore"><div id="divArvore">
              <a id="anchor123" target="ifrVisualizacao">Processo de exemplo</a>
              <a id="anchor124" href="{attachment}" target="ifrConteudoVisualizacao">Anexo (PDF)</a>
            </div></form>
            <script type="text/plain">
            Nos[0].acoes = '<a href="{order}">Ordenar</a>';
            </script>
        """)
        self.context.route(attachment, lambda route: route.fulfill(
            content_type='application/pdf', body=sample_pdf(),
            headers={'Content-Disposition': 'inline; filename="anexo.pdf"'},
        ))
        self.addCleanup(self.context.unroute, attachment)
        self.page.goto(process)
        frame = self.page.frame_locator('#ifrArvore')
        expect(frame.get_by_role('button', name='Ordenar documentos')).to_be_enabled()
        with self.page.expect_response(lambda response: response.url == attachment) as received:
            frame.get_by_role('link', name='Anexo (PDF)').click()
        response = received.value
        self.assertEqual(response.status, 200)
        self.assertEqual(response.headers['content-type'], 'application/pdf')
        self.assertEqual(response.request.frame.name, 'ifrConteudoVisualizacao')

    def test_pdf_engine_renders_and_exports_a_page(self):
        self.page.goto(self.origin + '/html/ferramentas-pdf.html')
        self.page.get_by_role('button', name=re.compile('Organizar PDF')).click()
        self.page.locator('input[type=file]').set_input_files({
            'name': 'anexo.pdf', 'mimeType': 'application/pdf', 'buffer': sample_pdf(),
        })
        thumbnail = self.page.locator('.fpdf-paginas img')
        expect(thumbnail).to_have_count(1)
        self.page.wait_for_function(
            """() => document.querySelector('.fpdf-paginas img')?.naturalWidth > 0""",
            timeout=15000,
        )
        self.page.get_by_role('button', name=re.compile('Aplicar alterações')).click()
        with self.page.expect_download() as event:
            self.page.get_by_role('button', name='Baixar', exact=True).click()
        download = event.value
        self.assertTrue(download.suggested_filename.endswith('.pdf'))
        self.assertTrue(Path(download.path()).read_bytes().startswith(b'%PDF-'))
        self.assertEqual(self.errors, [])

    def test_manifest_does_not_ship_legacy_pdf_or_pdf_scripts(self):
        manifest = json.dumps(self.manifest)
        for relative in ('js/lib/pdfjs.js', 'js/lib/pdf.worker.min.js'):
            self.assertNotIn(relative, manifest)
            self.assertFalse((ROOT / relative).exists())
        pdf_assets = ROOT / 'vendor/ferramentas-pdf/pdfjs'
        self.assertIn(b'6.5.438', (pdf_assets / 'pdf.worker.min.mjs').read_bytes())
        self.assertFalse(any((pdf_assets / 'wasm').glob('quickjs-eval.*')))

    @unittest.skipUnless(ATUALIZADO, 'Estilo Avançado e contraste na versão 1.4.2')
    def test_estilo_avancado_options_and_menu_contrast_in_mv3(self):
        self.page.goto(self.origin + '/html/options.html')
        aparencia = self.page.locator('#secao-aparencia')
        expect(aparencia).to_be_visible()
        aparencia.get_by_role('switch', name='Ativar o Estilo Avançado').check()
        aparencia.get_by_role('radio', name='Claro').click()
        aparencia.get_by_role('button', name='Âmbar').click()
        expect(aparencia.get_by_role('button', name='Âmbar')).to_have_attribute('aria-pressed', 'true')
        self.page.wait_for_function(
            """async () => {
                const { spro_tema } = await chrome.storage.sync.get('spro_tema');
                return !!(spro_tema && spro_tema.ativo === true && spro_tema.modo === 'claro' && spro_tema.paleta === 'ambar');
            }""",
            timeout=10000,
        )
        self.assertEqual(self.errors, [])
        url = f'{CONTROL}?acao=procedimento_controlar'
        self.html_fixture(url, """
            <div id="divInfraAreaTelaE" class="divInfraAreaTelaE">
              <div id="menuApp" style="background-color:#f5f6f7;color:#000"><span>Aplicativo SEI</span></div>
            </div>
        """)
        self.page.goto(url)
        expect(self.page.locator('html[data-spro-tema-ativo]')).to_have_count(1)
        fg, bg = self.page.evaluate("""() => {
            const el = document.querySelector('#menuApp span');
            const box = document.querySelector('#menuApp');
            return [getComputedStyle(el).color, getComputedStyle(box).backgroundColor];
        }""")
        self.assertEqual(fg, 'rgb(27, 31, 36)')
        self.assertEqual(bg, 'rgb(246, 247, 249)')


if __name__ == '__main__':
    unittest.main(verbosity=2)
