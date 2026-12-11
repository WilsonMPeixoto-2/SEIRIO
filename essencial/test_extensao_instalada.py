"""Verifica o ZIP final carregado como extensão Manifest V3 no Chromium."""

import json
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
        self.assertEqual(self.manifest['version'], '3.9.5.18' if ATUALIZADO else '3.9.5.2')
        for relative_path, control in (
            ('/html/options.html', '#geral-conteudo input:visible'),
            ('/html/agente.html', '#app button:visible'),
        ):
            with self.subTest(page=relative_path):
                self.page.goto(self.origin + relative_path)
                expect(self.page.locator(control).first).to_be_visible()
        self.assertEqual(self.errors, [])

    @unittest.skipUnless(ATUALIZADO, 'Ativação do perfil Gemini Hydrogen')
    def test_agent_hydrogen_activation_and_persistence(self):
        page = self.page
        page.add_init_script("""(() => {
          const real = window.fetch.bind(window);
          window.pedidosIA = [];
          window.httpIA = 200;
          window.permitirIA = true;
          chrome.permissions.request = async (p) => {
            if (p.origins?.join(',') !== 'https://generativelanguage.googleapis.com/*')
              throw Error('Origem inesperada');
            return window.permitirIA;
          };
          window.fetch = async (url, init = {}) => {
            const u = new URL(url, location.href);
            if (!['generativelanguage.googleapis.com', 'openrouter.ai', 'api.openai.com', 'api.anthropic.com'].includes(u.hostname))
              return real(url, init);
            window.pedidosIA.push({host:u.hostname, path:u.pathname, metodo:init.method,
              auth:init.headers?.Authorization, corpo:JSON.parse(init.body || '{}'), redirect:init.redirect});
            if (window.atrasarIA) {
              window.atrasarIA = false;
              await new Promise((resolve, reject) => {
                window.liberarIA = resolve;
                init.signal?.addEventListener('abort', () => reject(init.signal.reason), {once:true});
              });
            }
            if (window.httpIA !== 200) return Response.json({error:{message:'fixture'}}, {status:window.httpIA});
            return Response.json({choices:[{message:{role:'assistant',content:'OK'},finish_reason:'stop'}]});
          };
        })()""")
        page.goto(self.origin + '/html/agente.html')
        self.addCleanup(lambda: page.evaluate(
            'async () => { await chrome.storage.local.clear(); await chrome.storage.sync.clear(); }'))
        page.evaluate("""async () => {
          await chrome.storage.local.clear(); await chrome.storage.sync.clear();
          await chrome.storage.local.set({agenteIA_config:{servico:'openrouter',modelo:'claude-legado',chave:'chave-legada'},spro_migrado:1});
          await chrome.storage.sync.set({spro_ia:{servico:'openai',modelo:'modelo-legado'}});
        }""")
        page.reload()
        expect(page.locator('.status-config')).to_contain_text('Aguardando chave')
        self.assertEqual(page.evaluate('pedidosIA'), [])
        expect(page.get_by_role('button', name='Ativar inteligência artificial', exact=True)).to_be_visible()
        page.get_by_role('button', name='Configuração', exact=True).click()
        geral = page.get_by_role('dialog', name='Configuração')
        expect(geral.get_by_text('Gemini 4 Hydrogen', exact=True)).to_be_visible()
        expect(geral.get_by_label('Serviço de IA', exact=True)).to_have_count(0)
        expect(geral.get_by_label('Modelo', exact=True)).to_have_count(0)
        geral.get_by_role('button', name='Salvar', exact=True).click()
        expect(geral).to_have_count(0)
        self.assertEqual(page.evaluate('pedidosIA'), [])

        def abrir():
            page.get_by_role('button', name='Ativar inteligência artificial', exact=True).click()
            d = page.get_by_role('dialog', name='Chave e modelo')
            expect(d.get_by_text('Gemini 4 Hydrogen', exact=True)).to_be_visible()
            expect(d.get_by_label('Serviço de IA', exact=True)).to_have_count(0)
            expect(d.get_by_label('Modelo', exact=True)).to_have_count(0)
            return d

        dlg = abrir()
        key = dlg.get_by_label('Chave de API', exact=True)
        save = dlg.get_by_role('button', name='Salvar e testar conexão', exact=True)
        expect(key).to_have_value('')
        save.click()
        expect(dlg.get_by_role('status')).to_contain_text('Informe a chave')
        self.assertEqual(page.evaluate('pedidosIA'), [])
        key.fill('chave-ficticia')
        page.evaluate('window.permitirIA = false')
        save.click()
        expect(dlg.get_by_role('status')).to_contain_text('não autorizou')
        self.assertEqual(page.evaluate('pedidosIA'), [])
        page.evaluate('window.permitirIA = true')
        for http, msg in [(401,'chave'), (403,'permissão'), (404,'indisponível'), (429,'cota'), (503,'temporariamente')]:
            page.evaluate('(v) => window.httpIA = v', http)
            antes = page.evaluate('pedidosIA.length')
            save.click()
            expect(dlg.get_by_role('status')).to_contain_text(msg)
            expect(key).to_have_value('chave-ficticia')
            self.assertEqual(page.evaluate('pedidosIA.length'), antes + 1)
            self.assertFalse(page.evaluate("""async () => !!(await chrome.storage.local.get('agenteIA_geminiHydrogen')).agenteIA_geminiHydrogen"""))

        page.evaluate('window.httpIA = 200; window.atrasarIA = true')
        save.click()
        page.wait_for_function('typeof window.liberarIA === "function"')
        dlg.get_by_role('button', name='Cancelar').click()
        expect(dlg).to_have_count(0)
        self.assertFalse(page.evaluate("""async () => !!(await chrome.storage.local.get('agenteIA_geminiHydrogen')).agenteIA_geminiHydrogen"""))
        dlg = abrir()
        key = dlg.get_by_label('Chave de API', exact=True)
        save = dlg.get_by_role('button', name='Salvar e testar conexão', exact=True)
        key.fill('chave-ficticia')
        page.evaluate("""() => {
            const set = chrome.storage.local.set.bind(chrome.storage.local);
            chrome.storage.local.set = async (v) => {
                if (v.agenteIA_geminiHydrogen) {
                    chrome.storage.local.set = set;
                    throw Error('armazenamento indisponível');
                }
                return set(v);
            };
        }""")
        save.click()
        expect(dlg.get_by_role('status')).to_contain_text('Não foi possível salvar')
        expect(key).to_have_value('chave-ficticia')
        save.click()
        expect(dlg).to_have_count(0)
        expect(page.locator('.status-config')).to_contain_text('Conexão testada')
        self.assertTrue(page.evaluate("""pedidosIA.every(p =>
          p.host === 'generativelanguage.googleapis.com' &&
          p.path === '/v1beta/openai/chat/completions' &&
          p.metodo === 'POST' && p.auth === 'Bearer chave-ficticia' &&
          p.redirect === 'error' && p.corpo.model === 'gemini-4-hydrogen' &&
          p.corpo.reasoning_effort === 'low' && p.corpo.messages.length === 1 &&
          p.corpo.messages[0].content === 'Responda apenas OK.' && !p.corpo.tools)"""))
        page.reload()
        expect(page.get_by_role('button', name='Chave de API', exact=True)).to_be_visible()
        expect(page.locator('.status-config')).to_contain_text('Chave configurada')
        self.assertEqual(page.evaluate('pedidosIA'), [])
        self.assertTrue(page.evaluate("""async () => {
          const l = await chrome.storage.local.get(['agenteIA_config','agenteIA_geminiHydrogen']);
          const s = await chrome.storage.sync.get(null);
          return l.agenteIA_geminiHydrogen === 'chave-ficticia' && l.agenteIA_config.chave === '' &&
            l.agenteIA_config.servico === 'gemini' && l.agenteIA_config.modelo === 'gemini-4-hydrogen' &&
            !JSON.stringify(s).includes('chave-ficticia');
        }"""))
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
            await chrome.storage.local.set({agenteIA_geminiHydrogen:'fixture-local', agenteIA_config: {servico:'openrouter', chave:'chave-legada', reais:false, modelo:'modelo-teste'}});
        }""")
        self.addCleanup(lambda: page.evaluate(
            'async () => { await chrome.storage.local.clear(); await chrome.storage.sync.clear(); await chrome.storage.session.clear(); }'))
        # Só as respostas externas são simuladas. DOM, cliques, recarga e storage são do Chromium.
        page.add_init_script("""(() => {
            window.gravacoes = [];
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
            self.assertEqual(route.request.url, 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions')
            self.assertEqual(pedido['model'], 'gemini-4-hydrogen')
            self.assertEqual(route.request.headers.get('authorization'), 'Bearer fixture-local')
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


if __name__ == '__main__':
    unittest.main(verbosity=2)
