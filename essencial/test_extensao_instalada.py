"""Verifica o ZIP final carregado como extensão Manifest V3 no Chromium."""

import json
import os
import re
import sys
import time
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
        self.assertEqual(self.manifest['name'], 'SEIRIO Plus — SEI.RIO Essencial' if ATUALIZADO else 'SEI.RIO Essencial (SEI Pro Lab)')
        self.assertEqual(self.manifest['manifest_version'], 3)
        self.assertEqual(self.manifest['version'], '3.9.5.28' if ATUALIZADO else '3.9.5.2')
        for relative_path, control in (
            ('/html/options.html', '#geral-conteudo input:visible'),
            ('/html/agente.html', '#app button:visible'),
        ):
            with self.subTest(page=relative_path):
                self.page.goto(self.origin + relative_path)
                expect(self.page.locator(control).first).to_be_visible()
        self.assertEqual(self.errors, [])

    @unittest.skipUnless(ATUALIZADO, 'Identidade municipal no Chromium')
    def test_branding_on_product_pages_light_and_dark(self):
        pages = (
            ('/html/options.html', 'header.topo', '.name-space', '.icon-space'),
            ('/html/agente.html', 'header.topo', '.marca', '.logo'),
            ('/html/fluxos.html', 'header.topo', '.marca', '.logo'),
            ('/html/ferramentas-pdf.html', '.fpdf-cabecalho', '.fpdf-titulo__marca', '.fpdf-cabecalho__logo'),
        )
        for scheme in ('light', 'dark'):
            self.page.emulate_media(color_scheme=scheme)
            for path, header, marca, imagem in pages:
                with self.subTest(scheme=scheme, page=path):
                    self.page.goto(self.origin + path)
                    expect(self.page.locator(header).first).to_be_visible()
                    expect(self.page.locator(marca).first).to_contain_text('SEIRIO Plus')
                    self.assertIn('SEIRIO Plus', self.page.title())
                    self.page.wait_for_function('(s) => document.querySelector(s)?.naturalWidth >= 32', arg=imagem)
                    cor = self.page.locator(header).first.evaluate('(e) => getComputedStyle(e).backgroundColor')
                    self.assertEqual(cor, 'rgb(11, 18, 32)')
        # Nada de substituir o SEI.Pro do manifesto upstream como chave
        # técnica: os recursos Lab municipais continuam disponíveis.
        self.assertEqual(self.manifest['short_name'], 'SEIRIO Plus')
        self.assertEqual(self.errors, [])

    @unittest.skipUnless(ATUALIZADO, 'Catálogo do instalador municipal')
    def test_agent_catalog_and_explicit_model_choice(self):
        page = self.page
        # Catálogos e autorização de origem simulados. A preferência usa o
        # chrome.storage do perfil descartável; nenhuma consulta sai do navegador.
        page.add_init_script("""(() => {
          const real = window.fetch;
          window.ids = ['gemini-teste-a', 'gemini-teste-b'];
          window.httpCatalogo = 200;
          window.pedidosIA = [];
          chrome.permissions.contains = async () => true;
          chrome.permissions.request = async () => true;
          window.fetch = async (url, init = {}) => {
            const host = new URL(url, location.href).hostname;
            if (!['generativelanguage.googleapis.com', 'openrouter.ai', 'api.openai.com'].includes(host)) return real(url, init);
            const path = new URL(url).pathname;
            window.pedidosIA.push([host, path, init.method || 'GET', !!init.headers?.Authorization]);
            if (!path.endsWith('/models')) throw Error('Chamada inesperada no teste');
            const resposta = Response.json({data: host === 'openrouter.ai' ? [] : window.ids.map(id => ({id}))}, {status:window.httpCatalogo});
            if (window.atrasar) {
              window.atrasar = false;
              await new Promise(resolve => window.liberar = resolve);
            }
            return resposta;
          };
        })()""")
        page.goto(self.origin + '/html/agente.html')
        expect(page.get_by_role('dialog')).to_have_count(0)
        page.get_by_role('button', name='Configurar chave e modelo', exact=True).click()
        dlg = page.get_by_role('dialog')
        service = dlg.get_by_label('Serviço de IA', exact=True)
        key = dlg.get_by_label('Chave do serviço', exact=True)
        main = dlg.locator('select[aria-label="Modelo"]')
        aux = dlg.locator('select[aria-label="Modelo das tarefas auxiliares"]')
        refresh = dlg.get_by_role('button', name='Atualizar', exact=True)
        save = dlg.get_by_role('button', name=re.compile('^Salvar'))
        service.select_option('gemini')
        expect(key).to_have_value('')
        key.fill('chave-ficticia')
        refresh.click()
        expect(main.locator('option')).to_have_count(3)
        expect(main).to_have_value('')
        save.click()
        expect(dlg.get_by_role('status')).to_contain_text('Escolha o modelo')
        main.select_option('gemini-teste-b')
        dlg.get_by_text('Opções do modelo', exact=True).click()
        aux.select_option('gemini-teste-a')
        cache_toggle = dlg.locator('label.linha-switch:has-text("Reaproveitar o pedido no cache") input[type="checkbox"]')
        expect(cache_toggle).to_be_checked()
        cache_toggle.uncheck()
        refresh.click()
        expect(aux).to_have_value('gemini-teste-a')
        # Falha de armazenamento reproduzível. O diálogo conserva os campos e permite nova tentativa.
        page.evaluate("""() => {
            const set = chrome.storage.local.set.bind(chrome.storage.local);
            chrome.storage.local.set = async (v) => {
                if (v.agenteIA_config) {
                    chrome.storage.local.set = set;
                    throw Error('armazenamento indisponível');
                }
                return set(v);
            };
        }""")
        save.click()
        expect(dlg.get_by_role('status')).to_contain_text('Não foi possível salvar')
        expect(key).to_have_value('chave-ficticia')
        expect(page.locator('.status-config')).to_have_text('')
        save.click()
        expect(dlg).to_have_count(0)
        expect(page.locator('.status-config')).to_contain_text('Configuração salva')
        page.reload()
        expect(page.get_by_role('button', name='Chave e modelo', exact=True)).to_be_visible()
        self.assertTrue(page.evaluate("""async () => {
          const {agenteIA_config:c} = await chrome.storage.local.get('agenteIA_config');
          return c.chave === 'chave-ficticia' && !JSON.stringify(await chrome.storage.sync.get(null)).includes(c.chave);
        }"""))
        def escolhas():
            return page.evaluate("""async () => {
                const {agenteIA_config:c} = await chrome.storage.local.get('agenteIA_config');
                return [c.servico, c.modelo, c.modeloAuxiliar, c.cache];
            }""")
        self.assertEqual(escolhas(), ['gemini', 'gemini-teste-b', 'gemini-teste-a', False])
        page.evaluate("window.ids = ['gemini-teste-c']")
        page.get_by_role('button', name='Configuração', exact=True).click()
        group = dlg.locator('details.grupo:has(select[aria-label="Serviço de IA"])')
        if not group.evaluate('el => el.open'):
            group.locator(':scope > summary').click()
        expect(main.locator('option:checked')).to_contain_text('ausente do catálogo')
        expect(aux.locator('option:checked')).to_contain_text('ausente do catálogo')
        save.click()
        expect(dlg.get_by_role('status')).to_contain_text('disponível')
        self.assertEqual(escolhas()[1:3], ['gemini-teste-b', 'gemini-teste-a'])
        page.evaluate('window.ids = []')
        refresh.click()
        expect(dlg.get_by_text('O catálogo não retornou modelos compatíveis.')).to_be_visible()
        page.evaluate('window.httpCatalogo = 429')
        refresh.click()
        expect(dlg.get_by_role('status')).to_contain_text('cota')
        page.evaluate('window.httpCatalogo = 200; window.atrasar = true')
        refresh.click()
        page.wait_for_function('typeof window.liberar === "function"')
        service.select_option('openai')
        expect(key).to_have_value('')
        page.evaluate('window.liberar()')
        expect(main).to_have_value('')
        expect(main.locator('option')).to_have_count(1)
        self.assertEqual(escolhas()[0], 'gemini')
        self.assertTrue(page.evaluate("""pedidosIA.every(([host,path,method,auth]) =>
          path.endsWith('/models') && method === 'GET' && host !== 'api.openai.com' &&
          (host === 'openrouter.ai' ? !auth : auth))"""))
        self.assertEqual(self.errors, [])
        page.evaluate('async () => { await chrome.storage.local.clear(); await chrome.storage.sync.clear(); }')

    @unittest.skipUnless(ATUALIZADO, 'Configuração rápida opcional do Google Gemini')
    def test_agent_gemini_quick_setup_prioritizes_hydrogen_and_preserves_security(self):
        page = self.page
        page.add_init_script("""(() => {
          const real = window.fetch.bind(window);
          window.ids = ['models/gemini-2.5-flash', 'models/gemini-4-hydrogen', 'models/gemini-2.5-pro'];
          window.httpCatalogo = 200;
          window.permitirIA = true;
          window.atrasar = false;
          window.abortado = false;
          window.pedidosIA = [];
          chrome.permissions.contains = async () => window.permitirIA;
          chrome.permissions.request = async (p) => {
            if (p.origins?.join(',') !== 'https://generativelanguage.googleapis.com/*')
              throw Error('Origem inesperada: ' + p.origins?.join(','));
            return window.permitirIA;
          };
          window.fetch = async (url, init = {}) => {
            const u = new URL(url, location.href);
            if (!['generativelanguage.googleapis.com', 'openrouter.ai', 'api.openai.com', 'api.anthropic.com'].includes(u.hostname))
              return real(url, init);
            const corpo = init.body ? JSON.parse(init.body) : null;
            window.pedidosIA.push({
              host: u.hostname,
              path: u.pathname,
              method: init.method || 'GET',
              auth: init.headers?.Authorization || '',
              redirect: init.redirect || '',
              body: corpo,
            });
            if (u.pathname.endsWith('/models')) {
              if (window.atrasar) {
                window.atrasar = false;
                await new Promise((resolve, reject) => {
                  window.liberar = resolve;
                  init.signal?.addEventListener('abort', () => {
                    window.abortado = true;
                    reject(init.signal.reason || new DOMException('cancelado', 'AbortError'));
                  }, { once: true });
                });
              }
              if (window.httpCatalogo !== 200) {
                return Response.json({ error: { message: 'fixture-' + window.httpCatalogo } }, { status: window.httpCatalogo });
              }
              return Response.json({ data: window.ids.map(id => ({ id })) }, { status: 200 });
            }
            if (u.pathname.endsWith('/chat/completions')) {
              const sse = 'data: {"choices":[{"delta":{"content":"Resposta Gemini OK"},"finish_reason":"stop"}]}\\n\\ndata: [DONE]\\n\\n';
              return new Response(sse, { status: 200, headers: { 'Content-Type': 'text/event-stream' } });
            }
            throw Error('Chamada inesperada no teste: ' + u.pathname);
          };
        })()""")
        page.goto(self.origin + '/html/agente.html')
        self.addCleanup(lambda: page.evaluate(
            'async () => { await chrome.storage.local.clear(); await chrome.storage.sync.clear(); await chrome.storage.session.clear(); localStorage.clear(); }'))
        page.evaluate('async () => { await chrome.storage.local.clear(); await chrome.storage.sync.clear(); await chrome.storage.session.clear(); localStorage.clear(); }')
        page.reload()
        expect(page.get_by_role('button', name='Configurar chave e modelo', exact=True)).to_be_visible()
        atalho = page.get_by_role('button', name='Configuração rápida: Google Gemini (opcional)', exact=True)
        expect(atalho).to_be_visible()
        self.assertEqual(page.evaluate('pedidosIA'), [])

        atalho.click()
        dlg = page.get_by_role('dialog', name='Chave e modelo')
        expect(dlg.locator('details.gemini-rapido')).to_have_attribute('open', '')
        expect(dlg).to_contain_text('Camada gratuita (Free Tier) e LGPD')
        expect(dlg).to_contain_text('sem ativação automática de cobrança')
        expect(dlg).to_contain_text('data_collection: "deny"')
        expect(dlg).to_contain_text('Ollama')
        expect(dlg.get_by_role('link', name='aistudio.google.com/apikey')).to_have_attribute('rel', 'noopener noreferrer')
        # O modo multiprovedor continua acessível no mesmo diálogo.
        service = dlg.get_by_label('Serviço de IA', exact=True)
        expect(service).to_be_visible()
        self.assertEqual(
            service.locator('option').evaluate_all('els => els.map(e => e.value)'),
            ['openrouter', 'openai', 'gemini', 'anthropic', 'compativel'],
        )
        expect(dlg.locator('select[aria-label="Modelo"]')).to_be_visible()

        quick_key = dlg.get_by_label('Chave da API do Google AI Studio', exact=True)
        activate = dlg.get_by_role('button', name='Ativar Google Gemini', exact=True)
        activate.click()
        expect(dlg.get_by_role('status')).to_contain_text('Informe a chave')
        self.assertEqual(page.evaluate('pedidosIA'), [])

        quick_key.fill('chave-gemini-ficticia')
        page.evaluate('window.permitirIA = false')
        activate.click()
        expect(dlg.get_by_role('status')).to_contain_text('não autorizou')
        self.assertEqual(page.evaluate('pedidosIA'), [])

        page.evaluate('window.permitirIA = true')
        for http, trecho in [(401, 'Chave recusada'), (429, 'cota'), (503, 'temporariamente indisponível')]:
            page.evaluate('(v) => window.httpCatalogo = v', http)
            activate.click()
            expect(dlg.get_by_role('status')).to_contain_text(trecho)
            if http == 429:
                expect(dlg.get_by_role('status')).to_contain_text('AI Studio')
            expect(quick_key).to_have_value('chave-gemini-ficticia')
            self.assertFalse(page.evaluate("async () => !!(await chrome.storage.local.get('agenteIA_config')).agenteIA_config?.chave"))

        page.evaluate('window.httpCatalogo = 200; window.ids = []')
        activate.click()
        expect(dlg.get_by_role('status')).to_contain_text('não retornou modelos compatíveis')
        self.assertFalse(page.evaluate("async () => !!(await chrome.storage.local.get('agenteIA_config')).agenteIA_config?.chave"))

        # Cancelar durante a consulta aborta a requisição e não grava nada.
        page.evaluate("window.ids = ['models/gemini-2.5-flash', 'models/gemini-4-hydrogen', 'models/gemini-2.5-pro']; window.atrasar = true")
        activate.click()
        page.wait_for_function('typeof window.liberar === "function"')
        dlg.get_by_role('button', name='Cancelar', exact=True).click()
        expect(dlg).to_have_count(0)
        self.assertTrue(page.evaluate('window.abortado'))
        self.assertFalse(page.evaluate("async () => !!(await chrome.storage.local.get('agenteIA_config')).agenteIA_config?.chave"))

        atalho.click()
        dlg = page.get_by_role('dialog', name='Chave e modelo')
        quick_key = dlg.get_by_label('Chave da API do Google AI Studio', exact=True)
        activate = dlg.get_by_role('button', name='Ativar Google Gemini', exact=True)
        quick_key.fill('chave-gemini-ficticia')
        page.evaluate("""() => {
          const set = chrome.storage.local.set.bind(chrome.storage.local);
          chrome.storage.local.set = async (v) => {
            if (v.agenteIA_config) {
              chrome.storage.local.set = set;
              throw Error('armazenamento indisponível');
            }
            return set(v);
          };
        }""")
        activate.click()
        expect(dlg.get_by_role('status')).to_contain_text('Não foi possível salvar')
        expect(quick_key).to_have_value('chave-gemini-ficticia')
        activate.click()
        expect(dlg).to_have_count(0)
        expect(page.locator('.status-config')).to_contain_text('gemini-4-hydrogen')

        estado = page.evaluate("""async () => {
          const { agenteIA_config: c } = await chrome.storage.local.get('agenteIA_config');
          const sync = JSON.stringify(await chrome.storage.sync.get(null));
          const ls = JSON.stringify(Object.entries(localStorage));
          return { servico: c?.servico, modelo: c?.modelo, chave: c?.chave, sync, ls };
        }""")
        self.assertEqual((estado['servico'], estado['modelo'], estado['chave']), ('gemini', 'gemini-4-hydrogen', 'chave-gemini-ficticia'))
        self.assertNotIn('chave-gemini-ficticia', estado['sync'])
        self.assertNotIn('chave-gemini-ficticia', estado['ls'])

        page.reload()
        expect(page.get_by_role('button', name='Chave e modelo', exact=True)).to_be_visible()
        expect(page.locator('.entrada-config')).to_contain_text('Google Gemini')
        expect(page.locator('.entrada-config')).to_contain_text('gemini-4-hydrogen')
        self.assertEqual(page.evaluate('pedidosIA'), [])

        # Conversa usa gemini-4-hydrogen sem forçar reasoning_effort.
        page.get_by_role('textbox', name='Mensagem').fill('Teste Gemini')
        page.get_by_role('button', name='Enviar', exact=True).click()
        expect(page.get_by_text('Resposta Gemini OK', exact=True)).to_be_visible()
        ultimo = page.evaluate('pedidosIA.at(-1)')
        self.assertEqual(ultimo['host'], 'generativelanguage.googleapis.com')
        self.assertEqual(ultimo['path'], '/v1beta/openai/chat/completions')
        self.assertEqual(ultimo['auth'], 'Bearer chave-gemini-ficticia')
        self.assertEqual(ultimo['redirect'], 'error')
        self.assertEqual(ultimo['body']['model'], 'gemini-4-hydrogen')
        self.assertNotIn('reasoning_effort', ultimo['body'])
        self.assertEqual(self.errors, [])

    @unittest.skipUnless(ATUALIZADO, 'Fallback Gemini e preservação de provedores existentes')
    def test_agent_gemini_quick_setup_fallback_and_preserves_existing_providers(self):
        page = self.page
        page.add_init_script("""(() => {
          const real = window.fetch.bind(window);
          window.ids = ['models/gemini-2.0-flash', 'models/gemini-2.5-pro', 'models/gemini-2.5-flash'];
          window.httpCatalogo = 200;
          chrome.permissions.contains = async () => true;
          chrome.permissions.request = async () => true;
          window.fetch = async (url, init = {}) => {
            const u = new URL(url, location.href);
            if (!['generativelanguage.googleapis.com', 'openrouter.ai', 'api.openai.com', 'api.anthropic.com'].includes(u.hostname))
              return real(url, init);
            if (!u.pathname.endsWith('/models')) throw Error('Chamada inesperada: ' + u.pathname);
            if (u.hostname === 'openrouter.ai') return Response.json({ data: [] }, { status: 200 });
            if (window.httpCatalogo !== 200) return Response.json({ error: { message: 'quota' } }, { status: window.httpCatalogo });
            return Response.json({ data: window.ids.map(id => ({ id })) }, { status: 200 });
          };
        })()""")
        page.goto(self.origin + '/html/agente.html')
        self.addCleanup(lambda: page.evaluate(
            'async () => { await chrome.storage.local.clear(); await chrome.storage.sync.clear(); await chrome.storage.session.clear(); }'))

        # 1. Preserva configuração prévia do OpenRouter mesmo após erro 429 ou cancelamento.
        page.evaluate("""async () => {
          await chrome.storage.local.clear(); await chrome.storage.sync.clear();
          await chrome.storage.local.set({
            agenteIA_config: { servico: 'openrouter', url: '', chave: 'sk-or-preservada', modelo: 'anthropic/claude-sonnet-5', modeloAuxiliar: '' },
            spro_migrado: 1,
          });
        }""")
        page.reload()
        expect(page.locator('.entrada-config')).to_contain_text('OpenRouter (recomendado)')
        expect(page.locator('.entrada-config')).to_contain_text('anthropic/claude-sonnet-5')
        page.get_by_role('button', name='Chave e modelo', exact=True).click()
        dlg = page.get_by_role('dialog', name='Chave e modelo')
        dlg.locator('details.gemini-rapido > summary').click()
        expect(dlg.locator('details.gemini-rapido')).to_contain_text('OpenRouter')
        quick_key = dlg.get_by_label('Chave da API do Google AI Studio', exact=True)
        expect(quick_key).to_have_value('')
        quick_key.fill('chave-gemini-cota')
        page.evaluate('window.httpCatalogo = 429')
        dlg.get_by_role('button', name='Ativar Google Gemini', exact=True).click()
        expect(dlg.get_by_role('status')).to_contain_text('cota')
        dlg.get_by_role('button', name='Cancelar', exact=True).click()
        expect(dlg).to_have_count(0)
        salvo_or = page.evaluate("async () => (await chrome.storage.local.get('agenteIA_config')).agenteIA_config")
        self.assertEqual((salvo_or['servico'], salvo_or['chave'], salvo_or['modelo']), ('openrouter', 'sk-or-preservada', 'anthropic/claude-sonnet-5'))

        # 2. Preserva Ollama local ao usar "Testar e escolher modelo" + Cancelar; ativa com fallback seguro ao confirmar.
        page.evaluate("""async () => {
          await chrome.storage.local.set({
            agenteIA_config: { servico: 'compativel', url: 'http://localhost:11434/v1', chave: 'ollama', modelo: 'qwen2.5:14b', modeloAuxiliar: '' },
          });
        }""")
        page.reload()
        expect(page.locator('.entrada-config')).to_contain_text('qwen2.5:14b')
        page.evaluate('window.httpCatalogo = 200')
        page.get_by_role('button', name='Chave e modelo', exact=True).click()
        dlg = page.get_by_role('dialog', name='Chave e modelo')
        dlg.locator('details.gemini-rapido > summary').click()
        quick_key = dlg.get_by_label('Chave da API do Google AI Studio', exact=True)
        expect(quick_key).to_have_value('')
        quick_key.fill('chave-gemini-fallback')
        dlg.get_by_role('button', name='Testar e escolher modelo', exact=True).click()
        expect(dlg.locator('select[aria-label="Serviço de IA"]')).to_have_value('gemini')
        expect(dlg.locator('select[aria-label="Modelo"]')).to_have_value('gemini-2.5-flash')
        expect(dlg.get_by_role('status')).to_contain_text('gemini-2.5-flash')
        dlg.get_by_role('button', name='Cancelar', exact=True).click()
        salvo_ollama = page.evaluate("async () => (await chrome.storage.local.get('agenteIA_config')).agenteIA_config")
        self.assertEqual(
            (salvo_ollama['servico'], salvo_ollama['url'], salvo_ollama['chave'], salvo_ollama['modelo']),
            ('compativel', 'http://localhost:11434/v1', 'ollama', 'qwen2.5:14b'),
        )

        # Ativação confirmada sem gemini-4-hydrogen faz fallback seguro para gemini-2.5-flash retornado por /models.
        page.get_by_role('button', name='Chave e modelo', exact=True).click()
        dlg = page.get_by_role('dialog', name='Chave e modelo')
        dlg.locator('details.gemini-rapido > summary').click()
        dlg.get_by_label('Chave da API do Google AI Studio', exact=True).fill('chave-gemini-fallback')
        dlg.get_by_role('button', name='Ativar Google Gemini', exact=True).click()
        expect(dlg).to_have_count(0)
        expect(page.locator('.status-config')).to_contain_text('fallback')
        expect(page.locator('.status-config')).to_contain_text('gemini-2.5-flash')
        salvo_fb = page.evaluate("""async () => {
          const { agenteIA_config: c } = await chrome.storage.local.get('agenteIA_config');
          const sync = JSON.stringify(await chrome.storage.sync.get(null));
          return { servico: c?.servico, url: c?.url, modelo: c?.modelo, chave: c?.chave, sync };
        }""")
        self.assertEqual((salvo_fb['servico'], salvo_fb['url'], salvo_fb['modelo'], salvo_fb['chave']), ('gemini', '', 'gemini-2.5-flash', 'chave-gemini-fallback'))
        self.assertNotIn('chave-gemini-fallback', salvo_fb['sync'])
        self.assertEqual(self.errors, [])

    @unittest.skipUnless(ATUALIZADO, 'Tarefas guiadas no Assistente')
    def test_agent_prepares_tasks_without_sending_or_losing_draft(self):
        page = self.page
        page.set_viewport_size({'width': 360, 'height': 740})
        page.goto(self.origin + '/html/agente.html')
        entrada = page.get_by_role('textbox', name='Mensagem')
        entrada.fill('Pedido em andamento.')
        for titulo, campos, esperado in [
            ('Pesquisar documentos', [('O que você procura?', 'reforma'), ('Filtros (opcional)', '2026')], 'reforma'),
            ('Preparar blocos de assinatura', [('Descrição do bloco', 'Termos'), ('Documentos a incluir', '101, 102')], '101, 102'),
            ('Acompanhar assinaturas', [('Números dos blocos (opcional)', '71, 72')], '71, 72'),
        ]:
            page.get_by_role('button', name=re.compile('^' + titulo)).click()
            dlg = page.get_by_role('dialog', name=titulo)
            for label, valor in campos:
                dlg.get_by_label(label, exact=True).fill(valor)
            if titulo == 'Preparar blocos de assinatura':
                dlg.get_by_role('checkbox').check()
                dlg.get_by_role('button', name='Revisar pedido').click()
                expect(dlg.get_by_label('Unidades de destino', exact=True)).to_be_focused()
                dlg.get_by_label('Unidades de destino', exact=True).fill('UNIDADE-TESTE')
            dlg.get_by_role('button', name='Revisar pedido').click()
            expect(dlg).to_have_count(0)
            self.assertIn(esperado, entrada.input_value())
            self.assertTrue(entrada.input_value().startswith('Pedido em andamento.'))
            expect(entrada).to_be_focused()
        rascunho = entrada.input_value()
        expect(page.locator('.msg.usuario')).to_have_count(0)
        page.get_by_role('button', name='Configurar IA para enviar').click()
        page.get_by_role('dialog', name='Chave e modelo').get_by_role('button', name='Cancelar').click()
        expect(entrada).to_have_value(rascunho)
        page.get_by_role('button', name=re.compile('^Tarefas agendadas')).click()
        rotinas = page.get_by_role('dialog', name='Tarefas agendadas')
        rotinas.get_by_role('button', name='Nova rotina').click()
        expect(page.get_by_label('Nome da rotina')).to_be_visible()
        page.get_by_role('dialog', name='Nova rotina').get_by_role('button', name='Cancelar').click()
        rotinas.get_by_role('button', name='Monitorar blocos').click()
        cadastro = page.get_by_role('dialog', name='Nova rotina')
        cadastro.get_by_role('button', name='Adicionar').click()
        expect(cadastro.get_by_role('status')).to_contain_text('números de blocos')
        cadastro.get_by_label('Números dos blocos').fill('71, 72, 71')
        cadastro.get_by_role('button', name='Adicionar').click()
        expect(cadastro).to_have_count(0)
        self.addCleanup(lambda: page.evaluate(
            'async () => { await chrome.storage.local.clear(); await chrome.storage.sync.clear(); }'))
        rotina = rotinas.locator('.rotina')
        expect(rotina).to_contain_text('71, 72.')
        expect(rotina.get_by_role('checkbox')).to_be_checked()
        rotina.get_by_role('checkbox').uncheck()
        page.wait_for_function("""async () => {
          const {agenteIA_rotinas:r} = await chrome.storage.local.get('agenteIA_rotinas');
          return r?.[0]?.ativa === false;
        }""")
        rotina.get_by_role('button', name='Rodar agora').click()
        expect(page.get_by_role('dialog', name='Chave e modelo')).to_be_visible()
        expect(page.locator('.msg.usuario')).to_have_count(0)
        self.assertEqual(self.errors, [])

    def preparar_agente_com_lote(self):
        page = self.page
        page.goto(self.origin + '/html/agente.html')
        page.evaluate("""async () => {
            await chrome.storage.session.clear();
            await chrome.storage.local.set({agenteIA_config: {chave:'fixture-local', reais:false, modelo:'modelo-teste'}});
        }""")
        self.addCleanup(lambda: page.evaluate(
            'async () => { await chrome.storage.local.clear(); await chrome.storage.sync.clear(); await chrome.storage.session.clear(); }'))
        # Só as respostas externas são simuladas. DOM, cliques, recarga e storage são do Chromium.
        page.add_init_script("""(() => {
            window.gravacoes = [];
            window.unidadeFixture = 'A';
            const buscar = window.fetch.bind(window);
            window.fetch = (url, init) => {
                if (window.aguardarRespostaFinal && String(url).endsWith('/chat/completions') &&
                    JSON.parse(init.body).messages.at(-1).role === 'tool') {
                    window.respostaFinalEmEspera = true;
                    return new Promise((resolve, reject) => {
                        init.signal.addEventListener('abort', () => reject(init.signal.reason), {once:true});
                    });
                }
                return buscar(url, init);
            };
            const original = chrome.runtime.onConnect.addListener.bind(chrome.runtime.onConnect);
            chrome.runtime.onConnect.addListener = cb => {
                original(cb);
                chrome.windows.getCurrent().then(w => {
                    let receber;
                    const canal = 'seipro-agente';
                    cb({name: canal, sender:{tab:{id:4321, windowId:w.id}},
                        onMessage:{addListener:f => receber=f}, onDisconnect:{addListener(){}},
                        postMessage(m) {
                            if (!receber || m.tipo !== 'pedido') return;
                            const a = m.args;
                            let dados = {}, ok = true;
                            if (m.op === 'sessao.escopo') dados = {host:'fixture',login:'teste',unidade:{id:window.unidadeFixture,sigla:'UNIDADE-TESTE'}};
                            if (m.op === 'tela') dados = {unidade:'UNIDADE-TESTE',usuario:'Teste',acao:'procedimento_controlar'};
                            if (m.op === 'caixa.listar') dados = {total:3,completa:false,processos:[{protocolo:'SINTETICO-101',grupo:'recebidos',novo:true,tipo:'Teste'}]};
                            if (m.op === 'bloco.candidatos') dados = a.documentos.map(numero => ({numero, elegivel:true}));
                            if (['bloco.criar','bloco.incluir','bloco.mudar'].includes(m.op)) {
                                if (a.aplicar) gravacoes.push(m.op);
                                ok = !(a.aplicar && window.falharInclusao && m.op === 'bloco.incluir');
                                dados = {aplicado:!!a.aplicar, alvo:'bloco 71', mudancas:[{campo:'Estado', antes:'', depois:'Gerado'}],
                                    dados:{bloco:'71'}, resumo:{'bloco.criar':'Bloco 71 criado.', 'bloco.incluir':'Dois documentos incluídos no bloco 71.',
                                        'bloco.mudar':'Bloco 71 disponibilizado.'}[m.op]};
                            }
                            queueMicrotask(() => receber({canal, tipo:'resposta', id:m.id, ok, dados,
                                erro:ok ? undefined : {codigo:'SEI_RESPOSTA_INESPERADA', mensagem:'Inclusão parcial no bloco 71.'}}));
                        }
                    });
                    receber?.({canal, tipo:'ola', host:'fixture', titulo:'Aba simulada', foco:1, visivel:true, papel:'sei'});
                });
            };
        })()""")

        pedidos = []

        def modelo(route):
            pedido = route.request.post_data_json
            pedidos.append(pedido)
            ultima = pedido['messages'][-1]
            if ultima['role'] == 'tool' or ultima['content'] == 'Confira o pedido anterior.':
                delta = {'content': 'Fim da consulta.'}
                fim = 'stop'
            else:
                argumentos = {'assunto': 'Termos', 'conjuntos': [{'documentos': ['101', '102']}],
                              'unidades': ['UNIDADE-TESTE'], 'disponibilizar': True}
                delta = {'tool_calls': [{'index': 0, 'id': 'lote', 'type': 'function',
                         'function': {'name': 'blocos_criar_lote', 'arguments': json.dumps(argumentos)}}]}
                fim = 'tool_calls'
            trecho = json.dumps({'choices': [{'delta': delta, 'finish_reason': fim}]})
            route.fulfill(content_type='text/event-stream', body=f'data: {trecho}\n\ndata: [DONE]\n\n')

        page.route('**/chat/completions', modelo)
        page.reload()
        return pedidos

    def pedir_lote_ao_agente(self):
        page = self.page
        page.get_by_role('textbox', name='Mensagem').fill('Prepare o lote de termos.')
        page.get_by_role('button', name='Enviar', exact=True).click()
        aprovar = page.get_by_role('button', name='Aprovar e executar')
        expect(aprovar).to_be_visible()
        self.assertEqual(page.evaluate('gravacoes'), [])
        return aprovar

    def conferir_continuidade_do_lote(self, pedidos):
        page = self.page
        page.get_by_role('textbox', name='Mensagem').fill('Confira o pedido anterior.')
        page.get_by_role('button', name='Enviar', exact=True).click()
        expect(page.get_by_text('Fim da consulta.', exact=True)).to_be_visible()
        mensagens = pedidos[-1]['messages']
        self.assertEqual(mensagens[-1]['content'], 'Confira o pedido anterior.')
        self.assertEqual(mensagens[-2]['role'], 'tool')
        self.assertEqual(mensagens[-2]['tool_call_id'], mensagens[-3]['tool_calls'][0]['id'])

    @unittest.skipUnless(ATUALIZADO, 'Recibo real do plano em um perfil descartável')
    def test_agent_batch_receipt_survives_reload(self):
        self.preparar_agente_com_lote()
        page = self.page
        for parcial in (False, True):
            with self.subTest(parcial=parcial):
                page.get_by_role('button', name='Nova conversa', exact=True).click()
                page.evaluate('(parcial) => { window.falharInclusao = parcial; window.gravacoes = []; }', parcial)
                self.pedir_lote_ao_agente().click()
                recibo = page.locator('.texto-decisao').filter(has_text='Etapas concluídas')
                expect(recibo).to_contain_text('Bloco 71 criado')
                expect(recibo).to_contain_text('Nenhum documento foi assinado por este plano.')
                if parcial:
                    expect(recibo).to_contain_text('1 de 3')
                    expect(recibo).to_contain_text('Inclusão parcial no bloco 71')
                    expect(recibo).to_contain_text('Sem execução — Disponibilizar')
                    expect(recibo).not_to_contain_text('Plano concluído')
                    self.assertNotIn('bloco.mudar', page.evaluate('gravacoes'))
                else:
                    expect(recibo).to_contain_text('3 de 3')
                    expect(recibo).to_contain_text('Bloco 71 disponibilizado')
                texto = recibo.inner_text()
                expect(page.get_by_text('Fim da consulta.', exact=True)).to_be_visible()
                page.wait_for_function("""async texto => {
                    const {agenteIA_conversa:s} = await chrome.storage.session.get('agenteIA_conversa');
                    return s?.transcricao.some(i => i.texto === texto);
                }""", arg=texto)
                page.reload()
                expect(recibo).to_have_text(texto)
        self.assertEqual(self.errors, [])

    @unittest.skipUnless(ATUALIZADO, 'Parar antes de aprovar alterações no SEI')
    def test_agent_cancel_pending_approval(self):
        pedidos = self.preparar_agente_com_lote()
        page = self.page
        aprovar = self.pedir_lote_ao_agente()
        page.get_by_role('button', name='Parar', exact=True).click()
        expect(aprovar).to_have_count(0)
        expect(page.get_by_text('Pedido cancelado. Nenhuma alteração foi iniciada.', exact=True)).to_be_visible()
        expect(page.get_by_role('button', name='Enviar', exact=True)).to_be_visible()
        expect(page.get_by_role('button', name='Confirmar recusa', exact=True)).to_have_count(0)
        self.assertEqual(page.evaluate('gravacoes'), [])
        self.assertEqual(len(pedidos), 1)
        self.conferir_continuidade_do_lote(pedidos)
        self.assertEqual(page.evaluate('gravacoes'), [])
        self.assertEqual(self.errors, [])

    @unittest.skipUnless(ATUALIZADO, 'Gravação do resultado do SEI independente da resposta final da IA')
    def test_agent_persists_batch_result_before_final_reply(self):
        pedidos = self.preparar_agente_com_lote()
        page = self.page
        for parcial in (False, True):
            with self.subTest(parcial=parcial):
                page.get_by_role('button', name='Nova conversa', exact=True).click()
                page.evaluate("""p => {
                    window.aguardarRespostaFinal = true;
                    window.falharInclusao = p;
                    window.gravacoes = [];
                }""", parcial)
                self.pedir_lote_ao_agente().click()
                resultado = page.locator('.texto-decisao').filter(has_text='Etapas concluídas')
                expect(resultado).to_contain_text('Bloco 71 criado')
                expect(resultado).to_contain_text('1 de 3' if parcial else '3 de 3')
                operacoes = ['bloco.criar', 'bloco.incluir']
                if not parcial:
                    operacoes.append('bloco.mudar')
                self.assertEqual(page.evaluate('gravacoes'), operacoes)
                page.wait_for_function('window.respostaFinalEmEspera === true')
                expect(page.get_by_text('Fim da consulta.', exact=True)).to_have_count(0)
                texto = resultado.inner_text()
                page.reload()
                expect(resultado).to_have_text(texto)
                self.conferir_continuidade_do_lote(pedidos)
                self.assertEqual(page.evaluate('gravacoes'), [])
        self.assertEqual(self.errors, [])

    @unittest.skipUnless(ATUALIZADO, 'Atalhos locais do assistente e aprovação com escopo')
    def test_agent_local_tasks_no_model_and_scope_switch(self):
        pedidos = self.preparar_agente_com_lote()
        page = self.page
        expect(page.get_by_text('Tela confirmada', exact=True)).to_be_visible()
        page.get_by_role('button', name=re.compile('^Ver processos novos recebidos')).click()
        expect(page.get_by_text('Consulta parcial', exact=True)).to_be_visible()
        expect(page.get_by_text(re.compile('SINTETICO-101'))).to_be_visible()
        self.assertEqual(len(pedidos), 0)
        page.get_by_role('button', name='Nova conversa', exact=True).click()
        page.get_by_role('button', name=re.compile('^Preparar blocos de assinatura')).click()
        dlg = page.get_by_role('dialog', name='Preparar blocos de assinatura')
        dlg.get_by_label('Descrição do bloco', exact=True).fill('Termos')
        expect(dlg.get_by_label('Como localizar os documentos?')).to_have_value('local')
        dlg.get_by_label('Como localizar os documentos?').select_option('ia')
        dlg.get_by_label('Documentos a incluir', exact=True).fill('termos de janeiro')
        dlg.get_by_role('button', name='Revisar pedido').click()
        expect(page.get_by_role('textbox', name='Mensagem')).to_have_value(re.compile('termos de janeiro'))
        self.assertEqual(len(pedidos), 0)
        self.assertEqual(page.evaluate('gravacoes'), [])
        page.get_by_role('textbox', name='Mensagem').fill('')
        page.get_by_role('button', name=re.compile('^Preparar blocos de assinatura')).click()
        dlg = page.get_by_role('dialog', name='Preparar blocos de assinatura')
        dlg.get_by_label('Descrição do bloco', exact=True).fill('Termos')
        dlg.get_by_label('Documentos a incluir', exact=True).fill('101 / 102')
        dlg.get_by_role('button', name='Conferir e preparar').click()
        expect(dlg.locator('#bloco-erro')).to_contain_text('números de documentos SEI')
        expect(dlg).to_be_visible()
        self.assertEqual(len(pedidos), 0)
        self.assertEqual(page.evaluate('gravacoes'), [])
        dlg.get_by_label('Documentos a incluir', exact=True).fill('Nº 101, 102, 101')
        dlg.get_by_role('checkbox').check()
        dlg.get_by_label('Unidades de destino', exact=True).fill('UNIDADE-TESTE')
        dlg.get_by_role('button', name='Conferir e preparar').click()
        aprovar = page.get_by_role('button', name='Aprovar e executar')
        expect(aprovar).to_be_visible()
        self.assertEqual(page.evaluate('gravacoes'), [])
        page.evaluate("window.unidadeFixture = 'B'")
        aprovar.click()
        expect(page.get_by_text(re.compile('Plano com pendências'))).to_be_visible()
        self.assertEqual(page.evaluate('gravacoes'), [])
        self.assertEqual(len(pedidos), 0)
        self.assertEqual(self.errors, [])

    @unittest.skipUnless(ATUALIZADO, 'Busca inteligente multi-metadados, apelidos, sei_abrir e jornadas praticas 1.5.15')
    def test_agent_1515_busca_metadados_apelidos_e_acoes(self):
        page = self.page
        page.goto(self.origin + '/html/agente.html')
        page.evaluate("""async () => {
            await chrome.storage.session.clear();
            await chrome.storage.sync.clear();
            await chrome.storage.local.clear();
            await chrome.storage.local.set({agenteIA_config: {chave:'fixture-local', reais:false, modelo:'modelo-teste', tema:'claro'}});
        }""")
        self.addCleanup(lambda: page.evaluate(
            'async () => { await chrome.storage.local.clear(); await chrome.storage.sync.clear(); await chrome.storage.session.clear(); }'))
        page.add_init_script("""(() => {
            window.gravacoes1515 = [];
            window.abasAbertas1515 = [];
            const origCreate = chrome.tabs && chrome.tabs.create ? chrome.tabs.create.bind(chrome.tabs) : null;
            if (chrome.tabs) {
                chrome.tabs.create = async (opts) => {
                    window.abasAbertas1515.push(opts && opts.url ? String(opts.url) : '');
                    return { id: 9999 };
                };
            }
            const original = chrome.runtime.onConnect.addListener.bind(chrome.runtime.onConnect);
            chrome.runtime.onConnect.addListener = cb => {
                original(cb);
                chrome.windows.getCurrent().then(w => {
                    let receber;
                    const canal = 'seipro-agente';
                    cb({name: canal, sender:{tab:{id:4322, windowId:w.id}},
                        onMessage:{addListener:f => receber=f}, onDisconnect:{addListener(){}},
                        postMessage(m) {
                            if (!receber || m.tipo !== 'pedido') return;
                            const a = m.args || {};
                            let dados = {}, ok = true;
                            if (m.op === 'sessao.escopo') dados = {host:'prefeitura.sei.rio',login:'wilson.peixoto',unidade:{id:'110000001',sigla:'E/4a.CRE/GAD'}};
                            if (m.op === 'favoritos.escopo') dados = {host:'prefeitura.sei.rio',login:'wilson.peixoto',unidade:{id:'110000001',sigla:'E/4a.CRE/GAD'}};
                            if (m.op === 'tela') dados = {unidade:'E/4a.CRE/GAD',usuario:'Wilson Peixoto',acao:'procedimento_controlar'};
                            if (m.op === 'caixa.listar') dados = {
                                total: 4, completa: true, filtro: null,
                                processos: [
                                    {protocolo:'000704.010739/2025-40', grupo:'recebidos', tipo:'PDDE Qualidade', especificacao:'PDDE Qualidade 2025 - E.M. Plínio Casado', atribuido:'', sinais:['Marcador / Pendente']},
                                    {protocolo:'000704.010773/2026-14', grupo:'recebidos', tipo:'PDDE', especificacao:'PDDE 4ª CRE - 04.31.803', atribuido:'', sinais:[]},
                                    {protocolo:'000704.015937/2026-30', grupo:'recebidos', tipo:'Limpeza', especificacao:'Contrato COMLURB - 4ª CRE', atribuido:'maria', sinais:[]},
                                    {protocolo:'000704.099999/2026-99', grupo:'recebidos', sigiloso:true}
                                ]
                            };
                            if (m.op === 'opcoes' && a.lista === 'usuarios') dados = [{id:'10', nome:'wilson.peixoto - Wilson Mendes Peixoto'}];
                            if (m.op === 'opcoes' && a.lista === 'marcadores') dados = [{id:'5', nome:'PDDE 4a CRE'}];
                            if (m.op === 'referencias.buscar') dados = {itens:[{id:'110000002', texto:'E/4a.CRE/GAB - Gabinete 4ª CRE', sigla:'E/4a.CRE/GAB'}], origem:'bloco_assinatura_cadastrar'};
                            if (m.op === 'pesquisar') dados = {total:1, resultados:[{protocolo:'000704.088888/2025-01', tipoProcesso:'Limpeza', trecho:'Trecho restrito', unidade:'E/4a.CRE/GAD', usuario:'maria', data:'10/03/2025'}]};
                            if (m.op === 'processo.atribuir') {
                                if (a.aplicar) window.gravacoes1515.push({op:'atribuir', processo:a.processo, usuario:a.usuario});
                                dados = {aplicado:!!a.aplicar, alvo:String(a.processo), resumo:'Atribuir', mudancas:[{campo:'Atribuído', antes:'', depois:String(a.usuario)}]};
                            }
                            if (m.op === 'sei.abrir') {
                                dados = {modo:'nova_aba', url:'https://prefeitura.sei.rio/sei/controlador.php?acao=procedimento_trabalhar&id_procedimento=55&infra_hash=' + 'a'.repeat(64), protocolo:'000704.010739/2025-40', documento:'9900123'};
                            }
                            queueMicrotask(() => receber({canal, tipo:'resposta', id:m.id, ok, dados}));
                        }
                    });
                    receber?.({canal, tipo:'ola', host:'prefeitura.sei.rio', titulo:'SEI - Controle de Processos', foco:1, visivel:true, papel:'sei'});
                });
            };
        })()""")

        etapa = {'n': 0}
        mensagens_enviadas = []

        def modelo(route):
            pedido = route.request.post_data_json
            mensagens_enviadas.append(pedido['messages'])
            etapa['n'] += 1
            if etapa['n'] == 1:
                delta = {'tool_calls': [
                    {'index': 0, 'id': 'c1', 'type': 'function', 'function': {'name': 'processos_buscar_inteligente', 'arguments': json.dumps({'consulta': 'pdde 4ª cre R.A 31', 'apenas_na_caixa': True})}},
                    {'index': 1, 'id': 'c2', 'type': 'function', 'function': {'name': 'sei_opcoes', 'arguments': json.dumps({'lista': 'usuarios'})}},
                    {'index': 2, 'id': 'c3', 'type': 'function', 'function': {'name': 'sei_abrir', 'arguments': json.dumps({'processo': '000704.010739/2025-40', 'documento': '9900123'})}},
                ]}
                fim = 'tool_calls'
            elif etapa['n'] == 2:
                delta = {'tool_calls': [
                    {'index': 0, 'id': 'c4', 'type': 'function', 'function': {'name': 'processo_atribuir', 'arguments': json.dumps({'processos': ['000704.010739/2025-40', '000704.010773/2026-14'], 'usuario': 'wilson.peixoto - [PESSOA_1]'})}},
                ]}
                fim = 'tool_calls'
            else:
                delta = {'content': 'Processos atribuídos e documento 9900123 aberto em nova aba.'}
                fim = 'stop'
            trecho = json.dumps({'choices': [{'delta': delta, 'finish_reason': fim}]})
            route.fulfill(content_type='text/event-stream', body=f'data: {trecho}\n\ndata: [DONE]\n\n')

        page.route('**/chat/completions', modelo)
        page.reload()
        expect(page.get_by_text('Tela confirmada', exact=True)).to_be_visible()
        # 0. Verifica alternador visível Claro/Escuro e destaque de Pesquisa no topo do painel
        expect(page.locator('button.btn-tema')).to_contain_text('Escuro')
        expect(page.locator('.pesquisa-destaque')).to_be_visible()
        topo_busca = page.locator('.pesquisa-destaque').evaluate('el => el.getBoundingClientRect().top')
        self.assertLess(topo_busca, 240, f'Pesquisa em destaque fora da primeira dobra: top={topo_busca}')

        # 1. Configura apelido personalizado em Opções avançadas -> Busca local e apelidos
        page.get_by_role('button', name='Configuração', exact=True).click()
        dlg = page.get_by_role('dialog', name='Configuração')
        dlg.locator('details.opcoes-avancadas > summary').click()
        dlg.get_by_text('Busca local e apelidos', exact=False).click()
        ta = dlg.locator('#campo-apelidos-busca')
        expect(ta).to_be_visible()
        ta.fill('RA 31 = 04.31., E.M. Plínio Casado')
        dlg.locator('button.btn-salvar-apelidos').click()
        expect(dlg.get_by_text(re.compile('Apelidos de busca salvos'))).to_be_visible()
        dlg.get_by_role('button', name='Fechar').first.click()

        # 2. Executa pedido em linguagem natural (busca híbrida + apelido + sei_opcoes + sei_abrir + atribuição em lote)
        page.get_by_role('textbox', name='Mensagem').fill('atribua para wilson os processos de pdde da 4ª cre da R.A 31 e abra 9900123')
        page.get_by_role('button', name='Enviar', exact=True).click()
        aprovar = page.get_by_role('button', name='Aprovar e executar')
        expect(aprovar).to_be_visible()
        aprovar.click()
        expect(page.get_by_text('Processos atribuídos e documento 9900123 aberto em nova aba.', exact=True)).to_be_visible()

        # 3. Verifica privacidade, reidratação local, chrome.tabs.create e índice local sem sigilosos/sync
        por_tool = {
            m.get('tool_call_id'): str(m.get('content', ''))
            for m in mensagens_enviadas[1]
            if m.get('role') == 'tool'
        }
        busca_payload = json.loads(por_tool['c1'])
        prots_busca = [r.get('protocolo') for r in busca_payload.get('resultados', [])]
        self.assertIn('000704.010739/2025-40', prots_busca)
        self.assertIn('000704.010773/2026-14', prots_busca)
        self.assertNotIn('000704.099999/2026-99', prots_busca)
        opcoes_payload = por_tool['c2']
        self.assertNotIn('Wilson Mendes Peixoto', opcoes_payload)
        self.assertIn('wilson.peixoto', opcoes_payload)
        abrir_payload = json.loads(por_tool['c3'])
        self.assertTrue(abrir_payload.get('aberto'))
        self.assertEqual(abrir_payload.get('modo'), 'nova_aba')
        gravacoes = page.evaluate('window.gravacoes1515')
        self.assertEqual(len(gravacoes), 2)
        self.assertEqual(gravacoes[0]['usuario'], 'wilson.peixoto - Wilson Mendes Peixoto')
        abas = page.evaluate('window.abasAbertas1515')
        self.assertEqual(len(abas), 1)
        self.assertIn('procedimento_trabalhar', abas[0])

        storage_check = page.evaluate("""async () => {
            const loc = await chrome.storage.local.get(['agenteIA_indice_metadados', 'agenteIA_apelidos_busca']);
            const sync = await chrome.storage.sync.get(null);
            return { loc, syncKeys: Object.keys(sync) };
        }""")
        self.assertNotIn('agenteIA_indice_metadados', storage_check['syncKeys'])
        self.assertNotIn('agenteIA_apelidos_busca', storage_check['syncKeys'])
        idx_dump = json.dumps(storage_check['loc'].get('agenteIA_indice_metadados', {}))
        self.assertIn('000704.010739/2025-40', idx_dump)
        self.assertNotIn('000704.099999/2026-99', idx_dump)
        self.assertNotIn('Trecho restrito', idx_dump)

        # 4. Limpeza do índice local em Opções avançadas zera o contador + captura visual claro/escuro
        page.get_by_role('button', name='Configuração', exact=True).click()
        dlg2 = page.get_by_role('dialog', name='Configuração')
        dlg2.locator('details.opcoes-avancadas > summary').click()
        dlg2.get_by_text('Busca local e apelidos', exact=False).click()
        expect(dlg2.locator('.busca-local-resumo')).to_contain_text('3 processos indexados')
        capturas_dir = os.environ.get('SEI_ESSENCIAL_CAPTURAS')
        if capturas_dir:
            page.screenshot(path=os.path.join(capturas_dir, 'assistente_1515_busca_local_claro.png'))
        dlg2.locator('button.btn-limpar-indice').click()
        expect(dlg2.locator('.busca-local-resumo')).to_contain_text('0 processos indexados')
        dlg2.locator('details.grupo > summary').filter(has_text='Aparência').click()
        dlg2.locator('#campo-aparencia-painel').select_option('escuro')
        if capturas_dir:
            page.screenshot(path=os.path.join(capturas_dir, 'assistente_1515_busca_local_escuro.png'))
        self.assertEqual(self.errors, [])

    @unittest.skipUnless(ATUALIZADO, 'Canal de alarmes da versão atualizada')
    def test_agent_ports_follow_navigation_lifecycle(self):
        worker = next(worker for worker in self.context.service_workers if worker.url.endswith('/background.js'))

        def assert_ports(count):
            end = time.monotonic() + 5
            while time.monotonic() < end:
                actual = worker.evaluate('portasDoAgente.length')
                if actual == count:
                    return
                self.page.wait_for_timeout(40)
            self.assertEqual(actual, count)

        self.page.goto(self.origin + '/html/agente.html')
        assert_ports(1)
        other = self.context.new_page()
        self.addCleanup(other.close)
        other.goto(self.origin + '/html/options.html')
        other.evaluate('window.portaDeTeste = chrome.runtime.connect({name: "agente-vivo"}); void 0')
        assert_ports(2)
        self.page.evaluate('dispatchEvent(new PageTransitionEvent("pagehide", {persisted: true}))')
        assert_ports(1)
        self.page.evaluate('dispatchEvent(new PageTransitionEvent("pageshow", {persisted: true}))')
        self.page.evaluate('dispatchEvent(new PageTransitionEvent("pageshow", {persisted: true}))')
        assert_ports(2)
        other.evaluate('window.portaDeTeste.disconnect()')
        assert_ports(1)
        self.page.goto(self.origin + '/html/options.html')
        assert_ports(0)
        self.assertEqual(self.errors, [])

    @unittest.skipUnless(ATUALIZADO, 'Isolamento estrito ao host municipal na 1.4.9')
    def test_non_municipal_host_receives_no_injection(self):
        url = 'https://exemplo.gov.br/sei/controlador.php?acao=procedimento_controlar'
        self.html_fixture(url, '<!doctype html><html><body><div id="divInfraAreaTelaD">Outro órgão</div></body></html>')
        self.page.goto(url)
        self.page.wait_for_timeout(200)
        injetado = self.page.evaluate("""() => ({
            estilo: document.documentElement.hasAttribute('data-spro-estilo2'),
            base: document.documentElement.hasAttribute('data-seipro-base-conhecimento'),
            arvore: !!document.getElementById('sr-tree-order-panel'),
            login: !!document.querySelector('[data-seirio-toggle]'),
        })""")
        self.assertEqual(injetado, {'estilo': False, 'base': False, 'arvore': False, 'login': False})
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
        expect(self.page.locator('#abrirPainelLateral')).to_be_visible()
        self.assertEqual(self.errors, [])

    @unittest.skipUnless(ATUALIZADO, 'Isolamento de credenciais de bases fora do storage.sync na 1.5.0')
    def test_options_isolates_profile_secrets_from_sync(self):
        self.page.goto(self.origin + '/html/options.html')
        self.page.get_by_role('tab', name='Base de Dados').click()
        self.page.locator('[data-campo="baseName"]').first.fill('Base Municipal')
        self.page.locator('[data-campo="URL_API"]').first.fill('https://api.exemplo.rio/v1')
        self.page.locator('[data-campo="KEY_USER"]').first.fill('SEGREDO-LOCAL-EXCLUSIVO')
        self.page.locator('.save').click()
        dlg = self.page.locator('dialog.aviso-ok')
        expect(dlg).to_be_visible()
        dlg.get_by_role('button').click()
        estado = self.page.evaluate('''async () => {
            const sync = await chrome.storage.sync.get('dataValues');
            const local = await chrome.storage.local.get('seirio_perfis_segredos_v1');
            return { sync: String(sync.dataValues || ''), local: local.seirio_perfis_segredos_v1 || {} };
        }''')
        self.assertNotIn('SEGREDO-LOCAL-EXCLUSIVO', estado['sync'])
        self.assertIn('Base Municipal', estado['sync'])
        self.assertIn('SEGREDO-LOCAL-EXCLUSIVO', json.dumps(estado['local']))
        self.page.evaluate('async () => { await chrome.storage.local.clear(); await chrome.storage.sync.clear(); }')
        self.assertEqual(self.errors, [])

    @unittest.skipUnless(ATUALIZADO, 'Zero rede externa no painel IA sem chave configurada na 1.5.0')
    def test_agent_no_external_currency_fetch_without_key(self):
        requisicoes = []
        self.page.on('request', lambda req: requisicoes.append(req.url) if req.url.startswith('http') else None)
        self.page.goto(self.origin + '/html/agente.html')
        self.page.wait_for_timeout(400)
        externas_cambio = [u for u in requisicoes if 'bcb.gov.br' in u or 'awesomeapi' in u]
        self.assertEqual(externas_cambio, [])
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

    @unittest.skipUnless(ATUALIZADO, 'Estilo Avançado e contraste na versão 1.4.8')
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

    @unittest.skipUnless(ATUALIZADO, 'Contraste do painel de Projetos no MV3')
    def test_projects_panel_contrast_in_mv3(self):
        self.page.goto(self.origin + '/html/projetos.html#modo=lateral')
        self.page.wait_for_function("document.documentElement.dataset.modo === 'lateral'")
        previous = self.page.evaluate("async () => await chrome.storage.sync.get('spro_tema')")
        markup = '''<section id="contraste-projetos">
          <div class="prj-cartao" style="padding:12px">
            <p class="prj-dica" id="prova-dica">Orientação</p>
            <div class="prj-lin prj-realce"><span class="prj-dica" id="prova-linha">Linha selecionada</span></div>
            <span class="prj-sinc-pendente" id="prova-sync">Pendente</span>
            <span class="prj-sinc-erro" id="prova-syncerr">Falha de sincronização</span>
            <div class="prj-erros" id="prova-erro">Erro ao salvar</div>
            <p class="prj-docok" id="prova-ok">Documento confirmado</p>
            <p class="prj-docok prj-docok-falta" id="prova-falta">Documento faltando</p>
            <input class="spro-campo" id="prova-busca" placeholder="Buscar">
            <button class="spro-botao primario perigo" id="prova-remover">Remover</button>
          </div>
          <div class="prj-lat-grupo prj-lat-grupo-semana"><span class="prj-lat-conta" id="prova-vencimentos">3</span></div>
          <div class="prj-lat-grupo prj-lat-grupo-atrasadas"><span class="prj-lat-conta" id="prova-atrasos">4</span></div>
        </section>'''
        self.page.evaluate('''markup => {
            const t = document.createElement('template');
            t.innerHTML = markup;
            document.body.append(t.content);
        }''', markup)
        measure = '''() => {
            const ctx = document.createElement('canvas').getContext('2d', {willReadFrequently:true});
            ctx.canvas.width = ctx.canvas.height = 1;
            const rgb = c => {
                ctx.clearRect(0,0,1,1); ctx.fillStyle = '#000'; ctx.fillStyle = c;
                ctx.fillRect(0,0,1,1); return [...ctx.getImageData(0,0,1,1).data];
            };
            const over = (f,b) => f.slice(0,3).map((v,i) => v*f[3]/255+b[i]*(1-f[3]/255)).concat(255);
            const lum = v => v.slice(0,3).map(x=>x/255)
                .map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4)
                .reduce((s,x,i)=>s+x*[.2126,.7152,.0722][i],0);
            return [...document.querySelectorAll('#contraste-projetos [id^="prova-"]')].map(el => {
                const chain = [];
                for (let n = el; n; n = n.parentElement) chain.push(rgb(getComputedStyle(n).backgroundColor));
                const bg = chain.reverse().reduce((a,f)=>over(f,a),[255,255,255,255]);
                const css = getComputedStyle(el, el.id === 'prova-busca' ? '::placeholder' : null);
                const fg = over(rgb(css.color),bg);
                return [el.id,(Math.max(lum(bg),lum(fg))+.05)/(Math.min(lum(bg),lum(fg))+.05)];
            });
        }'''
        try:
            for modo in ('claro', 'escuro'):
                with self.subTest(modo=modo, ativo=True):
                    cfg = {'versao':1, 'ativo':True, 'modo':modo, 'paleta':'livre', 'corBarra':'#ffff00',
                           'tomClaro':'livre','fundoClaro':'#000000','tomEscuro':'livre','fundoEscuro':'#ffffff'}
                    self.page.evaluate("async cfg => await chrome.storage.sync.set({spro_tema:cfg})", cfg)
                    self.page.wait_for_function('''modo => document.documentElement.dataset.tema === modo &&
                        !!document.documentElement.style.getPropertyValue('--spro-fundo')''', arg=modo)
                    pairs = self.page.evaluate(measure)
                    self.assertEqual(len(pairs), 11)
                    self.assertEqual([(key,round(r,3)) for key,r in pairs if r < 4.5], [])
            self.page.evaluate("async () => await chrome.storage.sync.set({spro_tema:{versao:1,ativo:false}})")
            self.page.wait_for_function("!document.documentElement.style.getPropertyValue('--spro-destaque')")
            for modo, scheme in (('claro','light'),('escuro','dark')):
                with self.subTest(modo=modo, ativo=False):
                    self.page.emulate_media(color_scheme=scheme)
                    self.page.wait_for_function("scheme => getComputedStyle(document.documentElement).colorScheme === scheme", arg=scheme)
                    pairs = self.page.evaluate(measure)
                    self.assertEqual(len(pairs),11)
                    self.assertEqual([(key,round(r,3)) for key,r in pairs if r < 4.5], [])
            # Mesmo com os dois temas aprovados, interpolar o texto e o fundo
            # pode tornar a ação ilegível por alguns quadros durante a troca.
            transitions = self.page.locator('#prova-remover').evaluate(
                "el => getComputedStyle(el).transitionProperty.split(', ')"
            )
            self.assertTrue({'all', 'background', 'background-color', 'color'}.isdisjoint(transitions), transitions)
            self.assertEqual(self.errors, [])
        finally:
            self.page.evaluate('''async previous => {
                if ('spro_tema' in previous) await chrome.storage.sync.set(previous);
                else await chrome.storage.sync.remove('spro_tema');
            }''', previous)

    @unittest.skipUnless(ATUALIZADO, 'Contraste WCAG 1.4.11/1.4.3 em options.html e @media dark do base.css na 1.5.2')
    def test_options_and_auto_dark_base_contrast_in_mv3(self):
        contrast_helper = '''
            const ctx = document.createElement('canvas').getContext('2d', {willReadFrequently: true});
            ctx.canvas.width = ctx.canvas.height = 1;
            const rgb = c => {
                ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = '#000'; ctx.fillStyle = c;
                ctx.fillRect(0, 0, 1, 1); return [...ctx.getImageData(0, 0, 1, 1).data];
            };
            const lum = v => v.slice(0, 3).map(x => x / 255)
                .map(x => x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)
                .reduce((s, x, i) => s + x * [0.2126, 0.7152, 0.0722][i], 0);
            const ratio = (c1, c2) => {
                const l1 = lum(rgb(c1)), l2 = lum(rgb(c2));
                return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
            };
        '''
        self.page.goto(self.origin + '/html/options.html')
        self.page.wait_for_selector('.chave input[type="checkbox"]')
        self.page.evaluate("document.querySelectorAll('details.secao').forEach(d => { d.open = true; })")
        try:
            for scheme in ('light', 'dark'):
                with self.subTest(page='options', scheme=scheme):
                    self.page.emulate_media(color_scheme=scheme, reduced_motion='reduce')
                    ratios = self.page.evaluate(f'''() => {{
                        {contrast_helper}
                        const inputs = [...document.querySelectorAll('.chave input[type="checkbox"]')].filter(i => i.offsetParent !== null);
                        const on = inputs.find(i => i.checked);
                        const off = inputs.find(i => !i.checked);
                        if (!on || !off) throw Error('Chaves ligada/desligada não encontradas');
                        const sup = getComputedStyle(document.documentElement).getPropertyValue('--superficie').trim();
                        const trOn = getComputedStyle(on.nextElementSibling).backgroundColor;
                        const thOn = getComputedStyle(on.nextElementSibling, '::after').backgroundColor;
                        const trOff = getComputedStyle(off.nextElementSibling).backgroundColor;
                        const thOff = getComputedStyle(off.nextElementSibling, '::after').backgroundColor;
                        const buscaIco = getComputedStyle(document.querySelector('.busca i')).color;
                        return {{
                            trOnVsSup: ratio(trOn, sup),
                            thOnVsTr: ratio(thOn, trOn),
                            trOffVsSup: ratio(trOff, sup),
                            thOffVsTr: ratio(thOff, trOff),
                            buscaIcoVsSup: ratio(buscaIco, sup),
                        }};
                    }}''')
                    self.assertGreaterEqual(ratios['trOnVsSup'], 3.0, ratios)
                    self.assertGreaterEqual(ratios['thOnVsTr'], 3.0, ratios)
                    self.assertGreaterEqual(ratios['trOffVsSup'], 3.0, ratios)
                    self.assertGreaterEqual(ratios['thOffVsTr'], 3.0, ratios)
                    self.assertGreaterEqual(ratios['buscaIcoVsSup'], 4.5, ratios)
            # Verifica @media (prefers-color-scheme: dark) :root:not([data-tema]) e tokens claro em sei-comum/src/ui/base.css.
            self.page.goto(self.origin + '/html/projetos.html#modo=lateral')
            self.page.emulate_media(color_scheme='dark', reduced_motion='reduce')
            base_ratios = self.page.evaluate(f'''() => {{
                {contrast_helper}
                document.documentElement.removeAttribute('data-tema');
                for (const k of ['--spro-fundo', '--spro-fundo-2', '--spro-fundo-3', '--spro-pagina', '--spro-fraco', '--spro-aviso', '--spro-ok']) {{
                    document.documentElement.style.removeProperty(k);
                }}
                const s = getComputedStyle(document.documentElement);
                const fraco = s.getPropertyValue('--spro-fraco').trim();
                return {{
                    fundo1: ratio(fraco, s.getPropertyValue('--spro-fundo').trim()),
                    fundo2: ratio(fraco, s.getPropertyValue('--spro-fundo-2').trim()),
                    fundo3: ratio(fraco, s.getPropertyValue('--spro-fundo-3').trim()),
                }};
            }}''')
            for k, v in base_ratios.items():
                self.assertGreaterEqual(v, 4.5, f'{k}: {base_ratios}')
            self.page.emulate_media(color_scheme='light', reduced_motion='reduce')
            light_sem_ratios = self.page.evaluate(f'''() => {{
                {contrast_helper}
                document.documentElement.removeAttribute('data-tema');
                const s = getComputedStyle(document.documentElement);
                const aviso = s.getPropertyValue('--spro-aviso').trim();
                const ok = s.getPropertyValue('--spro-ok').trim();
                const f2 = s.getPropertyValue('--spro-fundo-2').trim();
                const f3 = s.getPropertyValue('--spro-fundo-3').trim();
                const pag = s.getPropertyValue('--spro-pagina').trim();
                return {{
                    avisoF2: ratio(aviso, f2), avisoF3: ratio(aviso, f3), avisoPag: ratio(aviso, pag),
                    okF3: ratio(ok, f3), okPag: ratio(ok, pag),
                }};
            }}''')
            for k, v in light_sem_ratios.items():
                self.assertGreaterEqual(v, 4.5, f'{k}: {light_sem_ratios}')
            # Verifica WCAG 1.4.11 nos interruptores (ligado e desligado) e campos de html/agente.html.
            self.page.goto(self.origin + '/html/agente.html')
            self.page.wait_for_selector('dialog.modal input.switch, #app button')
            for scheme in ('light', 'dark'):
                with self.subTest(page='agente', scheme=scheme):
                    self.page.emulate_media(color_scheme=scheme, reduced_motion='reduce')
                    expect(self.page.locator('html')).to_have_attribute('data-tema', 'escuro' if scheme == 'dark' else 'claro')
                    ag_ratios = self.page.evaluate(f'''() => {{
                        {contrast_helper}
                        const box = document.createElement('div');
                        box.style.background = 'var(--superficie)';
                        box.innerHTML = '<input id="swOff" type="checkbox" class="switch"><input id="swOn" type="checkbox" class="switch" checked><input id="inpT" type="text">';
                        document.body.append(box);
                        try {{
                            const sup = getComputedStyle(document.documentElement).getPropertyValue('--superficie').trim();
                            const sup2 = getComputedStyle(document.documentElement).getPropertyValue('--superficie-2').trim();
                            const okColor = getComputedStyle(document.documentElement).getPropertyValue('--ok').trim();
                            const swOff = box.querySelector('#swOff');
                            const swOn = box.querySelector('#swOn');
                            const inpT = box.querySelector('#inpT');
                            const trOff = getComputedStyle(swOff).backgroundColor;
                            const thOff = getComputedStyle(swOff, '::after').backgroundColor;
                            const trOn = getComputedStyle(swOn).backgroundColor;
                            const thOn = getComputedStyle(swOn, '::after').backgroundColor;
                            const inpBorder = getComputedStyle(inpT).borderTopColor;
                            return {{
                                trOffVsSup: ratio(trOff, sup),
                                trOffVsSup2: ratio(trOff, sup2),
                                thOffVsTr: ratio(thOff, trOff),
                                trOnVsSup: ratio(trOn, sup),
                                thOnVsTr: ratio(thOn, trOn),
                                inpBorderVsSup: ratio(inpBorder, sup),
                                okVsSup2: ratio(okColor, sup2),
                            }};
                        }} finally {{
                            box.remove();
                        }}
                    }}''')
                    for k, v in ag_ratios.items():
                        min_ratio = 4.5 if k == 'okVsSup2' else 3.0
                        self.assertGreaterEqual(v, min_ratio, f'{scheme} {k}: {ag_ratios}')
            self.assertEqual(self.errors, [])
        finally:
            self.page.emulate_media(color_scheme='light', reduced_motion='no-preference')

    @unittest.skipUnless(ATUALIZADO, 'Ciclo de vida MV3 (cacheConfigPaginaPro, chosenImage e bfcache) na 1.5.2')
    def test_init_atividades_localstorage_chosen_and_bfcache_in_mv3(self):
        # 1. Configura perfil atividades + segredos no chrome.storage pela pagina interna.
        self.page.goto(self.origin + '/html/options.html')
        self.page.evaluate('''async () => {
            const data = [
                { configGeral: [{ name: 'gerenciaratividades', value: true }] },
                { baseName: 'AtivTeste', baseTipo: 'atividades', conexaoTipo: 'api', URL_API: 'https://ativ.exemplo.rio', CLIENT_ID: 'cid1', KEY_USER: '', API_KEY: '' },
            ];
            await chrome.storage.sync.set({ dataValues: JSON.stringify(data) });
            await chrome.storage.local.set({
                seirio_perfis_segredos_v1: {
                    'AtivTeste|atividades|https://ativ.exemplo.rio': { KEY_USER: 'SEGREDO-USER', API_KEY: 'SEGREDO-API-PROIBIDO' },
                },
            });
        }''')
        url = f'{CONTROL}?acao=procedimento_controlar'
        jq_url = f'{SEI}/infra_js/jquery/jquery-3.7.0.min.js'
        self.context.route(jq_url, lambda route: route.fulfill(
            content_type='application/javascript; charset=utf-8',
            body=(ROOT / 'js/lib/jquery-4.1.0.min.js').read_bytes(),
        ))
        self.addCleanup(self.context.unroute, jq_url)
        self.html_fixture(url, f'''<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
            <script src="{jq_url}"></script>
        </head><body>
            <div id="divInfraBarraSistemaPadrao"><a id="lnkInfraUnidade">GPF</a></div>
            <div id="divInfraAreaTelaE"><ul id="infraMenu"><li><a href="#">Controle</a></li></ul></div>
            <div id="divInfraAreaTelaD"><form id="frmProcedimentoControlar"><table id="tblProcessosRecebidos"><tbody></tbody></table></form></div>
        </body></html>''')
        try:
            self.page.goto(url)
            # Perfil permanece no storage da extensão; nem seus metadados nem credenciais saem para a página.
            self.page.wait_for_function('''() => {
                const raw = localStorage.getItem('configBasePro');
                return !!(raw && JSON.parse(raw)[0]?.configGeral?.some(x => x.name === 'gerenciaratividades' && x.value === false));
            }''', timeout=10000)
            ativo_state = self.page.evaluate('''() => ({
                base: localStorage.getItem('configBasePro') || '',
                ativ: localStorage.getItem('configBasePro_atividades') || '',
            })''')
            self.assertNotIn('AtivTeste', ativo_state['base'])
            self.assertEqual(ativo_state['ativ'], '')
            self.assertFalse(self.page.evaluate("() => typeof loadAtividadesPro !== 'undefined' || typeof loadProjetosPro !== 'undefined'"))
            self.assertNotIn('SEGREDO-USER', ativo_state['base'])
            self.assertNotIn('SEGREDO-USER', ativo_state['ativ'])
            self.assertNotIn('SEGREDO-API-PROIBIDO', ativo_state['base'])
            self.assertNotIn('SEGREDO-API-PROIBIDO', ativo_state['ativ'])
            # Aguarda chosen + chosenImage carregarem em ordem no mundo da pagina sem erro.
            self.page.wait_for_function(
                "() => typeof window.jQuery === 'function' && typeof window.jQuery.fn.chosen === 'function' && typeof window.jQuery.fn.chosenImage === 'function'",
                timeout=10000,
            )
            # Desliga gerenciaratividades via storage.sync: init.js deve limpar configBasePro E configBasePro_atividades.
            opt = self.context.new_page()
            self.addCleanup(opt.close)
            opt.goto(self.origin + '/html/options.html')
            chave = opt.locator('#itemConfigGeral_gerenciaratividades')
            self.assertTrue(chave.is_disabled())
            self.assertFalse(chave.is_checked())
            self.assertEqual(opt.evaluate("async () => (await chrome.storage.local.get('seirio_perfis_segredos_v1')).seirio_perfis_segredos_v1['AtivTeste|atividades|https://ativ.exemplo.rio'].KEY_USER"), 'SEGREDO-USER')
            opt.evaluate('''async () => {
                const data = [
                    { configGeral: [{ name: 'gerenciaratividades', value: false }] },
                    { baseName: 'AtivTeste', baseTipo: 'atividades', conexaoTipo: 'api', URL_API: 'https://ativ.exemplo.rio', CLIENT_ID: 'cid1', KEY_USER: '', API_KEY: '' },
                ];
                await chrome.storage.sync.set({ dataValues: JSON.stringify(data) });
            }''')
            self.page.wait_for_function('''() => {
                const raw = localStorage.getItem('configBasePro') || '';
                return raw.includes('"gerenciaratividades"') && !raw.includes('AtivTeste') && localStorage.getItem('configBasePro_atividades') === null;
            }''', timeout=10000)
            # Dispara transicao bfcache (pagehide -> pageshow persisted) com init_ferramentaspdf, init_aviso_atribuicao e init_agente ativos.
            self.page.evaluate('''() => {
                dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }));
                dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
            }''')
            self.page.wait_for_timeout(150)
            self.assertEqual(self.errors, [])
        finally:
            cleanup = self.context.new_page()
            cleanup.goto(self.origin + '/html/options.html')
            cleanup.evaluate('async () => { await chrome.storage.local.clear(); await chrome.storage.sync.clear(); }')
            cleanup.close()

    @unittest.skipUnless(ATUALIZADO, 'Atalho Assistente no topo do SEI na 1.5.14')
    def test_top_bar_assistant_shortcut_and_idempotency(self):
        url = f'{CONTROL}?acao=procedimento_controlar'
        jq_url = f'{SEI}/infra_js/jquery/jquery-3.7.0.min.js'
        self.context.route(jq_url, lambda route: route.fulfill(
            content_type='application/javascript; charset=utf-8',
            body=(ROOT / 'js/lib/jquery-4.1.0.min.js').read_bytes(),
        ))
        self.addCleanup(self.context.unroute, jq_url)
        self.html_fixture(url, f'''<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
            <script src="{jq_url}"></script>
        </head><body>
            <div id="divInfraBarraSistemaPadrao" class="infraCorBarraSistema" style="background:#003c75;color:#fff;display:flex;align-items:center;">
                <div id="divInfraBarraSistemaPadraoE"><span>SEI.Rio</span></div>
                <div id="divInfraBarraSistemaPadraoD" style="display:flex;align-items:center;margin-left:auto;">
                    <div class="nav-item"><form id="frmProtocoloPesquisaRapida"><input id="txtPesquisaRapida"></form></div>
                    <div class="nav-item"><a id="lnkInfraUnidade" href="#">E/4a.CRE/GAD</a></div>
                    <div class="nav-item infraAcaoBarraSistema"><a id="lnkControleProcessos" href="#">Controle</a></div>
                </div>
            </div>
            <div id="divInfraAreaTelaE"><ul id="infraMenu"><li><a href="#">Controle</a></li></ul></div>
            <div id="divInfraAreaTelaD"><form id="frmProcedimentoControlar"><table id="tblProcessosRecebidos"><tbody></tbody></table></form></div>
        </body></html>''')
        self.page.goto(url)
        atalho = self.page.locator('#seiRioAssistenteTopo')
        expect(atalho).to_be_visible()
        expect(atalho).to_contain_text('Assistente')
        expect(self.page.locator('#seiProAgenteMenu')).to_be_visible()
        # Mutacao no cabecalho e reentrada por bfcache nao podem duplicar o botao.
        self.page.evaluate('''() => {
            const d = document.getElementById('divInfraBarraSistemaPadraoD');
            const span = document.createElement('span');
            span.textContent = 'aviso';
            d.append(span);
            dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
        }''')
        self.page.wait_for_timeout(150)
        self.assertEqual(self.page.locator('#seiRioAssistenteTopo').count(), 1)
        # Registra ouvinte real no service worker para confirmar disparo de { tipo: 'abrirAgente' }.
        worker = next(w for w in self.context.service_workers if w.url.endswith('/background.js'))
        worker.evaluate('''() => {
            if (!globalThis.__srAbrirAgenteSpy) {
                globalThis.__srAbrirAgenteSpy = true;
                globalThis.__srAbrirAgenteCount = 0;
                chrome.runtime.onMessage.addListener((msg) => {
                    if (msg && msg.tipo === 'abrirAgente') globalThis.__srAbrirAgenteCount += 1;
                });
            }
            globalThis.__srAbrirAgenteCount = 0;
        }''')
        atalho.click()
        deadline = time.time() + 5.0
        while time.time() < deadline:
            if worker.evaluate('globalThis.__srAbrirAgenteCount') >= 1:
                break
            self.page.wait_for_timeout(50)
        self.assertGreaterEqual(worker.evaluate('globalThis.__srAbrirAgenteCount'), 1)
        # Pagina de login (sem barra superior do SEI) nao recebe injecao.
        login_url = f'{SEI}/sip/login.php'
        self.html_fixture(login_url, '''<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"></head><body>
            <form id="frmLogin"><input id="txtUsuario"><input id="pwdSenha" type="password"></form>
        </body></html>''')
        self.page.goto(login_url)
        self.page.wait_for_timeout(150)
        self.assertEqual(self.page.locator('#seiRioAssistenteTopo').count(), 0)
        self.assertEqual(self.errors, [])

    @unittest.skipUnless(ATUALIZADO, 'Tema claro/escuro sincronizado e contraste WCAG AA na 1.5.14')
    def test_agent_theme_toggle_sei_sync_and_wcag_contrast(self):
        import os
        page = self.page
        page.set_viewport_size({'width': 340, 'height': 780})
        page.emulate_media(color_scheme='dark')
        page.goto(self.origin + '/html/agente.html')
        try:
            # Simula upgrade da 1.5.13 (sem tema/modelosOcultos) + SEI Estilo Avancado claro com OS escuro.
            page.evaluate('''async () => {
                await chrome.storage.local.clear();
                await chrome.storage.sync.clear();
                await chrome.storage.local.set({
                    agenteIA_config: {
                        reais: true, guardar: true, dias: 30, servico: 'gemini', url: '',
                        chave: '', modelo: 'gemini-2.5-flash', nomes: true, cnpj: false,
                        ajustes: {}, instrucoes: '', limites: { conversa: 0, dia: 0 },
                        cache: true, memoria: true, modeloAuxiliar: '',
                    },
                });
                await chrome.storage.sync.set({
                    spro_tema: { versao: 1, ativo: true, modo: 'claro' },
                });
            }''')
            page.reload()
            expect(page.locator('html')).to_have_attribute('data-tema', 'claro')
            expect(page.locator('.vazio h2')).to_be_visible()
            expect(page.locator('#app > header.topo .marca')).to_contain_text('Assistente de IA')
            expect(page.locator('#app > header.topo .marca')).to_contain_text('SEIRIO Plus')

            def checar_layout_e_contraste(esperado):
                m = page.evaluate('''() => {
                    function parseRgb(str) {
                        const m = /rgba?\\((\\d+),\\s*(\\d+),\\s*(\\d+)(?:,\\s*([\\d.]+))?\\)/.exec(str || '');
                        if (!m) return null;
                        return [Number(m[1]), Number(m[2]), Number(m[3]), m[4] === undefined ? 1 : Number(m[4])];
                    }
                    function blend(fg, bg) {
                        const a = fg[3];
                        return [fg[0]*a + bg[0]*(1-a), fg[1]*a + bg[1]*(1-a), fg[2]*a + bg[2]*(1-a), 1];
                    }
                    function lum(rgb) {
                        const c = rgb.slice(0, 3).map(v => {
                            const s = v / 255;
                            return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
                        });
                        return 0.2126*c[0] + 0.7152*c[1] + 0.0722*c[2];
                    }
                    function ratio(a, b) {
                        const l1 = lum(a), l2 = lum(b);
                        return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
                    }
                    function bgEfetivo(el) {
                        const cadeia = [];
                        let cur = el;
                        while (cur) {
                            const c = parseRgb(getComputedStyle(cur).backgroundColor);
                            if (c && c[3] > 0) cadeia.unshift(c);
                            cur = cur.parentElement;
                        }
                        let cor = [255, 255, 255, 1];
                        for (const camada of cadeia) cor = blend(camada, cor);
                        return cor;
                    }
                    const bodyBg = bgEfetivo(document.body);
                    const heading = document.querySelector('.vazio h2');
                    const cardTitulo = document.querySelector('.modelo-topo strong');
                    const resumo = document.querySelector('.modelo-resumo');
                    const btnModelos = document.querySelector('button.btn-modelos');
                    const btnCriar = document.querySelector('button.btn-criar-modelo');
                    const btnPrim = document.querySelector('button.primario');
                    const nota = document.querySelector('.nota');
                    const aviso = document.querySelector('.aviso-ia');
                    const csModelos = getComputedStyle(btnModelos);
                    const csCriar = getComputedStyle(btnCriar);
                    return {
                        tema: document.documentElement.dataset.tema,
                        scrollWidth: document.documentElement.scrollWidth,
                        clientWidth: document.documentElement.clientWidth,
                        resumoAlinhamentoDx: Math.abs(resumo.getBoundingClientRect().left - cardTitulo.getBoundingClientRect().left),
                        headingRatio: ratio(parseRgb(getComputedStyle(heading).color), bgEfetivo(heading)),
                        resumoRatio: ratio(parseRgb(getComputedStyle(resumo).color), bgEfetivo(resumo)),
                        modelosTextRatio: ratio(parseRgb(csModelos.color), bgEfetivo(btnModelos)),
                        modelosBorderRatio: ratio(parseRgb(csModelos.borderTopColor), bgEfetivo(btnModelos.parentElement)),
                        criarTextRatio: ratio(parseRgb(csCriar.color), bgEfetivo(btnCriar)),
                        criarBorderRatio: ratio(parseRgb(csCriar.borderTopColor), bgEfetivo(btnCriar.parentElement)),
                        primRatio: ratio(parseRgb(getComputedStyle(btnPrim).color), bgEfetivo(btnPrim)),
                        notaRatio: ratio(parseRgb(getComputedStyle(nota).color), bgEfetivo(nota)),
                        avisoRatio: ratio(parseRgb(getComputedStyle(aviso).color), bgEfetivo(aviso)),
                        bodyBg: bodyBg.slice(0, 3),
                    };
                }''')
                self.assertEqual(m['tema'], esperado, m)
                self.assertLessEqual(m['scrollWidth'], m['clientWidth'], f'Overflow horizontal em 340px ({esperado}): {m}')
                self.assertLessEqual(m['resumoAlinhamentoDx'], 1.0, f'Descricao do card desalinhada ({esperado}): {m}')
                self.assertGreaterEqual(m['headingRatio'], 4.5, f'Contraste titulo baixo ({esperado}): {m}')
                self.assertGreaterEqual(m['resumoRatio'], 4.5, f'Contraste resumo baixo ({esperado}): {m}')
                self.assertGreaterEqual(m['modelosTextRatio'], 4.5, f'Contraste texto Modelos baixo ({esperado}): {m}')
                self.assertGreaterEqual(m['modelosBorderRatio'], 3.0, f'Contraste borda Modelos baixo ({esperado}): {m}')
                self.assertGreaterEqual(m['criarTextRatio'], 4.5, f'Contraste texto Criar modelo baixo ({esperado}): {m}')
                self.assertGreaterEqual(m['criarBorderRatio'], 3.0, f'Contraste borda Criar modelo baixo ({esperado}): {m}')
                self.assertGreaterEqual(m['primRatio'], 4.5, f'Contraste botao primario baixo ({esperado}): {m}')
                self.assertGreaterEqual(m['notaRatio'], 4.5, f'Contraste nota baixo ({esperado}): {m}')
                self.assertGreaterEqual(m['avisoRatio'], 4.5, f'Contraste aviso rodape baixo ({esperado}): {m}')

            checar_layout_e_contraste('claro')
            capturas = os.environ.get('SEI_ESSENCIAL_CAPTURAS')
            if capturas:
                Path(capturas).mkdir(parents=True, exist_ok=True)
                page.set_viewport_size({'width': 380, 'height': 820})
                page.screenshot(path=str(Path(capturas) / 'assistente_1_5_14_claro.png'))
                page.set_viewport_size({'width': 340, 'height': 780})

            # Alternancia rapida no topo muda para escuro e persiste apos reload.
            page.get_by_role('button', name='Mudar para modo escuro', exact=True).click()
            expect(page.locator('html')).to_have_attribute('data-tema', 'escuro')
            page.reload()
            expect(page.locator('html')).to_have_attribute('data-tema', 'escuro')
            expect(page.locator('.vazio h2')).to_be_visible()
            checar_layout_e_contraste('escuro')
            if capturas:
                page.set_viewport_size({'width': 380, 'height': 820})
                page.screenshot(path=str(Path(capturas) / 'assistente_1_5_14_escuro.png'))
                page.set_viewport_size({'width': 340, 'height': 780})

            # Segundo clique volta para o padrao automatico (claro pelo SEI) sem travar em claro fixo.
            page.get_by_role('button', name='Mudar para modo claro', exact=True).click()
            expect(page.locator('html')).to_have_attribute('data-tema', 'claro')
            self.assertEqual(
                page.evaluate("async () => (await chrome.storage.local.get('agenteIA_config')).agenteIA_config.tema"),
                'auto',
            )
            # Verifica popover Modelos em 340px: sem overflow, clique em cabecalho nao fecha, Escape devolve foco.
            btn_modelos = page.get_by_role('button', name='Modelos', exact=True)
            btn_modelos.click()
            expect(page.locator('.menu-modelos')).to_be_visible()
            self.assertLessEqual(page.evaluate('document.documentElement.scrollWidth'), page.evaluate('document.documentElement.clientWidth'))
            page.locator('.menu-grupo-titulo').first.click()
            expect(page.locator('.menu-modelos')).to_be_visible()
            page.keyboard.press('Escape')
            expect(page.locator('.menu-modelos')).to_be_hidden()
            self.assertTrue(btn_modelos.evaluate('el => document.activeElement === el'))

            # Seletor completo de 3 estados nas Configuracoes: preview + Cancelar reverte; Salvar persiste.
            page.get_by_role('button', name='Configuração', exact=True).click()
            dlg = page.get_by_role('dialog', name='Configuração')
            self.assertLessEqual(dlg.evaluate('el => el.scrollWidth'), dlg.evaluate('el => el.clientWidth'))
            dlg.locator('details.grupo:has(select#campo-aparencia-painel) > summary').click()
            sel = dlg.locator('select#campo-aparencia-painel')
            expect(sel.locator('option')).to_have_count(3)
            # Mudanca ao vivo em spro_tema atualiza rotulo do modo automatico com o modal aberto.
            page.evaluate("async () => chrome.storage.sync.set({ spro_tema: { versao: 1, ativo: true, modo: 'escuro' } })")
            expect(sel.locator('option[value="auto"]')).to_contain_text('atualmente escuro')
            page.evaluate("async () => chrome.storage.sync.set({ spro_tema: { versao: 1, ativo: true, modo: 'claro' } })")
            expect(sel.locator('option[value="auto"]')).to_contain_text('atualmente claro')
            # Preview escuro + Cancelar reverte para claro sem gravar.
            sel.select_option('escuro')
            expect(page.locator('html')).to_have_attribute('data-tema', 'escuro')
            dlg.get_by_role('button', name='Cancelar', exact=True).click()
            expect(page.locator('html')).to_have_attribute('data-tema', 'claro')
            self.assertEqual(
                page.evaluate("async () => (await chrome.storage.local.get('agenteIA_config')).agenteIA_config.tema"),
                'auto',
            )
            # Reabrir, escolher escuro e Salvar persiste mesmo sem chave de API preenchida.
            page.get_by_role('button', name='Configuração', exact=True).click()
            dlg = page.get_by_role('dialog', name='Configuração')
            dlg.locator('details.grupo:has(select#campo-aparencia-painel) > summary').click()
            dlg.locator('select#campo-aparencia-painel').select_option('escuro')
            dlg.get_by_role('button', name='Salvar', exact=True).click()
            expect(dlg).to_have_count(0)
            page.reload()
            expect(page.locator('html')).to_have_attribute('data-tema', 'escuro')
            self.assertEqual(self.errors, [])
        finally:
            page.emulate_media(color_scheme='light')
            page.set_viewport_size({'width': 1280, 'height': 720})
            page.evaluate('async () => { await chrome.storage.local.clear(); await chrome.storage.sync.clear(); }')

    @unittest.skipUnless(ATUALIZADO, 'Modelos 4a CRE/GAD e configuracoes em 2 niveis na 1.5.14')
    def test_agent_routine_models_and_two_level_settings(self):
        page = self.page
        page.add_init_script('''(() => {
            const real = window.fetch;
            window.chamadasIA = [];
            window.fetch = async (url, init = {}) => {
                const host = new URL(url, location.href).hostname;
                if (['generativelanguage.googleapis.com', 'openrouter.ai', 'api.openai.com', 'api.anthropic.com'].includes(host)) {
                    window.chamadasIA.push(String(url));
                    throw Error('Envio automatico indevido');
                }
                return real(url, init);
            };
        })()''')
        page.goto(self.origin + '/html/agente.html')
        try:
            page.evaluate('async () => { await chrome.storage.local.clear(); await chrome.storage.sync.clear(); }')
            page.reload()

            # 1. Os 4 modelos prontos aparecem na tela inicial.
            for titulo in (
                'Prestação de Contas (SDP / PDDE)',
                'Baixa de Bens Móveis',
                'Checklist Documental do Processo',
                'Rascunho de Despacho Administrativo',
            ):
                expect(page.locator('.modelos-rotina')).to_contain_text(titulo)

            # 2. Preencher pedido preserva rascunho ja digitado e NUNCA envia automaticamente.
            entrada = page.get_by_label('Mensagem', exact=True)
            entrada.fill('Conferir notas de outubro')
            page.get_by_role('button', name='Preencher pedido: Prestação de Contas (SDP / PDDE)', exact=True).click()
            valor = entrada.input_value()
            self.assertTrue(valor.startswith('Conferir notas de outubro\n\n'), valor)
            self.assertIn('prestação de contas', valor.lower())
            expect(page.locator('.msg.usuario')).to_have_count(0)
            self.assertEqual(page.evaluate('window.chamadasIA'), [])

            # 3. Botao Modelos no compositor abre seletor pesquisavel sem exigir '/'.
            entrada.fill('')
            page.get_by_role('button', name='Modelos', exact=True).click()
            busca = page.get_by_label('Filtrar modelos por nome', exact=True)
            expect(busca).to_be_visible()
            busca.fill('despacho')
            item = page.locator('.menu button[role="menuitem"]')
            expect(item).to_have_count(1)
            expect(item.first).to_contain_text('Rascunho de Despacho Administrativo')
            item.first.click()
            self.assertIn('Despacho', entrada.input_value())
            expect(page.locator('.msg.usuario')).to_have_count(0)
            self.assertEqual(page.evaluate('window.chamadasIA'), [])

            # 4. Opcao A: menu discreto do cartao cria copia editavel em agenteIA_skills sem poluir antes disso.
            page.locator('details.modelo-menu[data-modelo="gad-baixa-bens"] > summary').click()
            page.get_by_role('menuitem', name='Criar minha cópia de Baixa de Bens Móveis', exact=True).click()
            dlg_modelo = page.get_by_role('dialog', name='Personalizar cópia do modelo')
            dlg_modelo.get_by_label('Nome do modelo', exact=True).fill('Baixa Bens 4ª CRE')
            dlg_modelo.get_by_role('button', name='Adicionar', exact=True).click()
            expect(dlg_modelo).to_have_count(0)
            expect(page.locator('.modelo-card.proprio').first).to_contain_text('Baixa Bens 4ª CRE')
            salvas = page.evaluate("async () => (await chrome.storage.local.get('agenteIA_skills')).agenteIA_skills || []")
            self.assertEqual([s['nome'] for s in salvas], ['Baixa Bens 4ª CRE'])

            # 5. Ocultar rapidamente dois modelos via menu discreto preserva ambos sem perda de atualizacao.
            page.locator('details.modelo-menu[data-modelo="gad-checklist-documental"] > summary').click()
            page.get_by_role('menuitem', name='Ocultar Checklist Documental do Processo da lista', exact=True).click()
            page.locator('details.modelo-menu[data-modelo="gad-minuta-despacho"] > summary').click()
            page.get_by_role('menuitem', name='Ocultar Rascunho de Despacho Administrativo da lista', exact=True).click()
            expect(page.locator('.modelos-rotina')).not_to_contain_text('Checklist Documental do Processo')
            expect(page.locator('.modelos-rotina')).not_to_contain_text('Rascunho de Despacho Administrativo')
            ocultos = page.evaluate("async () => (await chrome.storage.local.get('agenteIA_config')).agenteIA_config.modelosOcultos")
            self.assertEqual(ocultos, ['gad-checklist-documental', 'gad-minuta-despacho'])

            # 6. Configuracoes em 2 niveis: Essencial visivel, Opcoes avancadas recolhida + creditos AGPL-3.0.
            page.get_by_role('button', name='Configuração', exact=True).click()
            dlg = page.get_by_role('dialog', name='Configuração')
            avancadas = dlg.locator('details.opcoes-avancadas')
            expect(avancadas).to_be_visible()
            self.assertFalse(avancadas.evaluate('el => el.open'))
            expect(dlg.locator('.creditos-agpl')).to_contain_text('SEI Pro Lab')
            expect(dlg.locator('.creditos-agpl')).to_contain_text('Pedro Soares')
            expect(dlg.locator('.creditos-agpl')).to_contain_text('AGPL-3.0')

            # Erro de validacao em campo dentro de Opcoes avancadas recolhida reabre o bloco automaticamente.
            avancadas.locator(':scope > summary').click()
            self.assertTrue(avancadas.evaluate('el => el.open'))
            expect(avancadas).to_contain_text('Regras automáticas da unidade')
            expect(avancadas).to_contain_text('Conectores externos (MCP)')
            expect(avancadas).to_contain_text('Limites de gasto e cotação')
            avancadas.locator('details.grupo:has-text("Opções do modelo") > summary').click()
            avancadas.locator('details.avancado > summary').click()
            avancadas.locator('input[aria-label="Temperatura"]').fill('99')
            avancadas.locator(':scope > summary').click()
            self.assertFalse(avancadas.evaluate('el => el.open'))
            dlg.get_by_role('button', name='Salvar', exact=True).click()
            self.assertTrue(avancadas.evaluate('el => el.open'))
            expect(dlg.get_by_role('status')).to_contain_text('temperatura')
            avancadas.locator('input[aria-label="Temperatura"]').fill('')

            # Restaurar modelos prontos respeita Cancelar e aplica ao clicar em Salvar.
            dlg.locator('details.grupo:has-text("Modelos da rotina") > summary').click()
            dlg.get_by_role('button', name='Restaurar modelos prontos', exact=True).click()
            dlg.get_by_role('button', name='Cancelar', exact=True).click()
            self.assertEqual(
                page.evaluate("async () => (await chrome.storage.local.get('agenteIA_config')).agenteIA_config.modelosOcultos"),
                ['gad-checklist-documental', 'gad-minuta-despacho'],
            )
            page.get_by_role('button', name='Configuração', exact=True).click()
            dlg = page.get_by_role('dialog', name='Configuração')
            dlg.locator('details.grupo:has-text("Modelos da rotina") > summary').click()
            dlg.get_by_role('button', name='Restaurar modelos prontos', exact=True).click()
            dlg.get_by_role('button', name='Salvar', exact=True).click()
            expect(dlg).to_have_count(0)
            self.assertEqual(
                page.evaluate("async () => (await chrome.storage.local.get('agenteIA_config')).agenteIA_config.modelosOcultos"),
                [],
            )
            expect(page.locator('.modelos-rotina')).to_contain_text('Checklist Documental do Processo')
            chamadas_chat = [u for u in page.evaluate('window.chamadasIA') if not u.endswith('/models')]
            self.assertEqual(chamadas_chat, [])
            self.assertEqual(self.errors, [])
        finally:
            page.evaluate('async () => { await chrome.storage.local.clear(); await chrome.storage.sync.clear(); }')

    @unittest.skipUnless(ATUALIZADO, 'Busca limpa, atividade recolhivel calma e layout responsivo na 1.5.16')
    def test_agent_1516_busca_limpa_atividade_calma_e_layout_largo(self):
        page = self.page
        page.goto(self.origin + '/html/agente.html')
        page.evaluate("""async () => {
            await chrome.storage.session.clear();
            await chrome.storage.sync.clear();
            await chrome.storage.local.clear();
            await chrome.storage.local.set({agenteIA_config: {chave:'fixture-local', reais:false, modelo:'modelo-teste', tema:'claro'}});
        }""")
        self.addCleanup(lambda: page.evaluate(
            'async () => { await chrome.storage.local.clear(); await chrome.storage.sync.clear(); await chrome.storage.session.clear(); }'))
        page.add_init_script("""(() => {
            const original = chrome.runtime.onConnect.addListener.bind(chrome.runtime.onConnect);
            chrome.runtime.onConnect.addListener = cb => {
                original(cb);
                chrome.windows.getCurrent().then(w => {
                    let receber;
                    const canal = 'seipro-agente';
                    cb({name: canal, sender:{tab:{id:4323, windowId:w.id}},
                        onMessage:{addListener:f => receber=f}, onDisconnect:{addListener(){}},
                        postMessage(m) {
                            if (!receber || m.tipo !== 'pedido') return;
                            const a = m.args || {};
                            let dados = {}, ok = true;
                            if (m.op === 'sessao.escopo') dados = {host:'prefeitura.sei.rio',login:'wilson.peixoto',unidade:{id:'110000001',sigla:'E/4a.CRE/GAD'}};
                            if (m.op === 'favoritos.escopo') dados = {host:'prefeitura.sei.rio',login:'wilson.peixoto',unidade:{id:'110000001',sigla:'E/4a.CRE/GAD'}};
                            if (m.op === 'tela') dados = {unidade:'E/4a.CRE/GAD',usuario:'Wilson Peixoto',acao:'procedimento_controlar'};
                            if (m.op === 'caixa.listar') dados = {total: 1250, completa: false, filtro: 'visualização detalhada (use a resumida)', processos: []};
                            if (m.op === 'pesquisar') {
                                const q = String(a.texto || '');
                                if (q === 'top rio' || q === '"top rio"') {
                                    dados = {total: 1, resultados: [{protocolo:'000704.088801/2026-11', tipoProcesso:'Acompanhamento de Contrato', unidade:'E/SUBG/CCPAR', data:'10/11/2026'}]};
                                } else {
                                    dados = {total: 0, resultados: []};
                                }
                            }
                            queueMicrotask(() => receber({canal, tipo:'resposta', id:m.id, ok, dados}));
                        }
                    });
                    receber?.({canal, tipo:'ola', host:'prefeitura.sei.rio', titulo:'SEI - Controle de Processos', foco:1, visivel:true, papel:'sei'});
                });
            };
        })()""")

        etapa = {'n': 0}

        def modelo(route):
            etapa['n'] += 1
            if etapa['n'] == 1:
                delta = {'tool_calls': [
                    {'index': 0, 'id': 'b1', 'type': 'function', 'function': {'name': 'processos_buscar_inteligente', 'arguments': json.dumps({'consulta': 'TOP RIO CRE'})}},
                    {'index': 1, 'id': 'b2', 'type': 'function', 'function': {'name': 'processos_listar', 'arguments': json.dumps({'limite': 5})}},
                ]}
                fim = 'tool_calls'
            else:
                delta = {'content': 'Encontrei o processo 000704.088801/2026-11 relacionado à Top Rio.'}
                fim = 'stop'
            trecho = json.dumps({'choices': [{'delta': delta, 'finish_reason': fim}]})
            route.fulfill(content_type='text/event-stream', body=f'data: {trecho}\n\ndata: [DONE]\n\n')

        page.route('**/chat/completions', modelo)
        page.set_viewport_size({'width': 1280, 'height': 800})
        page.reload()
        expect(page.locator('.pesquisa-destaque')).to_be_visible()

        # Layout largo centralizado (<= 800px) e grade de 2 colunas nos Modelos da rotina
        largura_pesquisa = page.locator('.pesquisa-destaque').evaluate('el => el.getBoundingClientRect().width')
        self.assertLessEqual(largura_pesquisa, 780, f'Layout largo esticado demais: {largura_pesquisa}')
        colunas = page.locator('.modelos-lista').evaluate('el => getComputedStyle(el).gridTemplateColumns.split(" ").length')
        self.assertEqual(colunas, 2, f'Esperava 2 colunas em tela larga, veio {colunas}')

        # Pesquisa pela barra principal envia texto natural limpo (sem jargao tecnico) e agrupa consultas sem vermelho
        page.locator('.pesquisa-campo').fill('TOP RIO CRE')
        page.locator('button.btn-pesquisar').click()
        expect(page.get_by_text('Encontrei o processo 000704.088801/2026-11 relacionado à Top Rio.', exact=True)).to_be_visible()
        bolha_usuario = page.locator('.msg.usuario').first.inner_text()
        self.assertEqual(bolha_usuario.strip(), 'Pesquisar no SEI: TOP RIO CRE')
        self.assertNotIn('multi-metadados', bolha_usuario.lower())
        self.assertNotIn('busca inteligente', bolha_usuario.lower())

        # Atividade recolhida por padrao, sem classe falha e sem mensagem alarmista antiga
        grupo = page.locator('details.atividade-grupo')
        expect(grupo).to_have_count(1)
        self.assertFalse(grupo.evaluate('el => el.open'))
        expect(page.locator('.atividade-grupo.falha, .tool.falha')).to_have_count(0)
        self.assertNotIn('Confira as falhas', page.locator('.conversa').inner_text())
        self.assertEqual(self.errors, [])


if __name__ == '__main__':
    unittest.main(verbosity=2)
