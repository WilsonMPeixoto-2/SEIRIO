"""Testes do ZIP e da extensão em um perfil Chromium descartável, com tráfego bloqueado."""
import argparse
import importlib.metadata
import json
import os
import re
import sys
import tempfile
import unittest
from pathlib import Path
from urllib.parse import parse_qs
from zipfile import ZipFile

from playwright.sync_api import expect, sync_playwright

from assemble import SOURCES

ORIGIN = "https://prefeitura.sei.rio"
LOGIN = ORIGIN + "/sip/login.php"
ENTRADA = LOGIN + "?sigla_sistema=SEI"
ENVIO = LOGIN + "?sigla_sistema=SEI&acao=entrar"
USUARIO = "pessoa.qa.teste"
SENHA = "SomenteTeste!471"
CAMPO_NATIVO = '<input type="password" name="pwdSenha" id="pwdSenha" onpaste="return false">'
CAMPOS_LEGADOS = (
    f'<input type="password" name="pwdSenha" style="display:none" value="{SENHA}">'
    '<input id="pwdSenha" type="text" class="form-control masked" value="••••••••" placeholder="Senha">'
)


def pagina(senha=CAMPO_NATIVO):
    return f"""<!doctype html>
    <html lang="pt-BR"><meta charset="utf-8"><title>Portal de teste</title>
    <form id="frmLogin" method="post" action="{ENVIO}" autocomplete="off">
      <label for="txtUsuario">Usuário</label>
      <input type="text" name="txtUsuario" id="txtUsuario" autocomplete="off">
      <label for="pwdSenha">Senha</label>
      <div id="divSenha"><span class="input-group">{senha}</span></div>
      <label for="selOrgao">Órgão</label>
      <select name="selOrgao" id="selOrgao"><option value="EXEMPLO">Unidade de teste</option></select>
      <button type="submit">Acessar</button>
    </form></html>"""


class TestPacote(unittest.TestCase):
    def test_zip_minimo_corresponde_ao_modulo_compartilhado(self):
        with ZipFile(PACKAGE) as archive:
            self.assertIsNone(archive.testzip())
            self.assertEqual(sorted(archive.namelist()), sorted(SOURCES))
            for name, source in SOURCES.items():
                self.assertEqual(archive.read(name), source.read_bytes(), name)
            manifest = json.loads(archive.read("manifest.json"))
        self.assertEqual(set(manifest), {
            "manifest_version", "name", "short_name", "version", "description", "homepage_url", "icons", "content_scripts",
        })
        self.assertEqual(manifest["manifest_version"], 3)
        self.assertEqual(manifest["version"], "1.3.3")
        self.assertLessEqual(len(manifest["description"]), 132)
        self.assertNotIn("LEIA-ME.md", SOURCES)
        self.assertEqual(manifest["icons"], {"16": "icons/icon-16.png", "48": "icons/icon-48.png", "128": "icons/icon-128.png"})
        with ZipFile(PACKAGE) as archive:
            for dim, rel in ((16, "icons/icon-16.png"), (48, "icons/icon-48.png"), (128, "icons/icon-128.png")):
                data = archive.read(rel)
                self.assertEqual(data[:8], b"\x89PNG\r\n\x1a\n", rel)
                self.assertEqual(int.from_bytes(data[16:20], "big"), dim, rel)
                self.assertEqual(int.from_bytes(data[20:24], "big"), dim, rel)
        self.assertEqual(manifest["content_scripts"], [{
            "matches": [LOGIN, LOGIN + "?*"],
            "js": ["login.js"],
            "css": ["login.css"],
            "run_at": "document_idle",
            "all_frames": False,
        }])


class TestLogin(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        tmp = tempfile.TemporaryDirectory(prefix="sei-acesso-legivel-")
        cls.addClassCleanup(tmp.cleanup)
        cls.extension = Path(tmp.name) / "extensao"
        with ZipFile(PACKAGE) as archive:
            if sorted(archive.namelist()) != sorted(SOURCES):
                raise ValueError("ZIP com entradas inesperadas")
            archive.extractall(cls.extension)
        pw = sync_playwright().start()
        cls.addClassCleanup(pw.stop)
        flags = ["--host-resolver-rules=MAP * ~NOTFOUND", "--no-proxy-server"]
        executable = os.getenv("SEI_LOGIN_CHROMIUM")
        if MODULE_ONLY:
            browser = pw.chromium.launch(executable_path=executable, args=flags)
            cls.addClassCleanup(browser.close)
            cls.context = browser.new_context()
        else:
            cls.context = pw.chromium.launch_persistent_context(
                str(Path(tmp.name) / "perfil"),
                channel="chromium",
                executable_path=executable,
                headless=True,
                args=flags + [
                    f"--disable-extensions-except={cls.extension}",
                    f"--load-extension={cls.extension}",
                ],
            )
        cls.addClassCleanup(cls.context.close)
        print(f"Playwright {importlib.metadata.version('playwright')} · "
              f"{cls.context.browser.version if cls.context.browser else 'Chromium em perfil persistente'}", flush=True)

    def setUp(self):
        self.errors = []
        self.documents = {}
        self.submissions = []
        self.page = self.context.new_page()
        self.addCleanup(self.page.close)
        self.context.route(re.compile(r"^https?://"), self.respond)
        self.addCleanup(self.context.unroute, re.compile(r"^https?://"), self.respond)
        self.page.on("pageerror", lambda error: self.errors.append(str(error)))
        self.page.set_default_timeout(6000)
        self.field = self.page.locator("#pwdSenha")
        self.show = self.page.get_by_role("button", name="Mostrar senha")
        self.hide = self.page.get_by_role("button", name="Ocultar senha")

    def tearDown(self):
        self.assertEqual(self.errors, [])

    def respond(self, route):
        req = route.request
        if req.url == ENVIO and req.method == "POST":
            self.submissions.append(parse_qs(req.post_data or ""))
            route.fulfill(content_type="text/html; charset=utf-8", body="<title>Resposta de teste</title>Recebido")
        elif req.url in self.documents and req.method == "GET":
            route.fulfill(content_type="text/html; charset=utf-8", body=self.documents[req.url])
        else:
            route.abort()

    def open_login(self, html=None, url=ENTRADA):
        self.documents[url] = html or pagina()
        self.page.goto(url)
        if MODULE_ONLY:
            self.page.add_style_tag(path=self.extension / "login.css")
            self.page.add_script_tag(path=self.extension / "login.js")
        expect(self.show).to_be_visible()

    def test_campo_original_legado_e_envio_nativo(self):
        self.open_login(pagina(CAMPOS_LEGADOS))
        form = self.page.locator("#frmLogin")
        expect(form).to_have_attribute("autocomplete", "on")
        expect(form.locator("#txtUsuario")).to_have_attribute("autocomplete", "username")
        expect(form.locator('input[name="pwdSenha"]')).to_have_count(1)
        expect(form.locator("input.masked")).to_have_count(0)
        expect(self.field).to_have_attribute("autocomplete", "current-password")
        expect(self.field).to_have_attribute("type", "password")
        expect(self.field).to_have_value(SENHA)
        expect(self.field).to_have_attribute("placeholder", "Senha")
        expect(form).to_have_attribute("action", ENVIO)
        self.page.locator("#txtUsuario").fill(USUARIO)
        self.show.click()
        self.assertEqual(self.submissions, [])
        self.page.get_by_role("button", name="Acessar").click()
        expect(self.page.get_by_text("Recebido")).to_be_visible()
        self.assertEqual(self.submissions, [{
            "txtUsuario": [USUARIO], "pwdSenha": [SENHA], "selOrgao": ["EXEMPLO"],
        }])

    def test_olho_no_teclado_e_mascara_reaplicada(self):
        self.open_login(url=LOGIN)
        expect(self.show).to_have_attribute("aria-controls", "pwdSenha")
        expect(self.show.locator("svg circle")).to_have_count(1)
        expect(self.show.locator("svg")).to_have_attribute("aria-hidden", "true")
        self.assertIsNone(self.field.get_attribute("onpaste"))
        self.field.fill(SENHA)
        self.field.press("Tab")
        expect(self.show).to_be_focused()
        self.show.press("Space")
        expect(self.field).to_have_attribute("type", "text")
        expect(self.hide.locator('svg path[d="m2 2 20 20"]')).to_have_count(1)
        self.hide.press("Enter")
        expect(self.field).to_have_attribute("type", "password")
        self.show.click()
        self.page.evaluate("dispatchEvent(new Event('blur'))")
        expect(self.field).to_have_attribute("type", "password")
        expect(self.field).to_have_value(SENHA)
        self.assertEqual(self.submissions, [])

    def test_aviso_de_caps_lock(self):
        self.open_login()
        self.field.focus()
        aviso = self.page.locator("#frmLogin .sei-rio-caps")
        expect(aviso).to_have_count(1)
        expect(aviso).to_be_hidden()

        def emitir(tipo, ativo):
            # O content script MV3 roda em um mundo isolado. Sobrescrever o metodo
            # getModifierState no objeto JS da pagina nao altera o estado nativo
            # do evento visto pela extensao. Use EventModifierInit do navegador.
            estado = self.field.evaluate("""(el, [tipo, ativo]) => {
                const ev = new KeyboardEvent(tipo, {
                    key: 'A', modifierCapsLock: ativo, bubbles: true
                });
                el.dispatchEvent(ev);
                return ev.getModifierState('CapsLock');
            }""", [tipo, ativo])
            self.assertEqual(estado, ativo)

        emitir("keydown", True)
        expect(self.page.get_by_role("status")).to_have_text("Caps Lock ativado")
        expect(aviso).to_be_visible()
        emitir("keyup", True)
        expect(aviso).to_be_visible()
        emitir("keyup", False)
        expect(aviso).to_be_hidden()
        emitir("keydown", True)
        expect(aviso).to_be_visible()
        emitir("keydown", False)
        expect(aviso).to_be_hidden()
        emitir("keydown", True)
        expect(aviso).to_be_visible()
        self.page.locator("#txtUsuario").focus()
        expect(aviso).to_be_hidden()
        self.assertEqual(self.submissions, [])

    def test_verificacao_visual_captcha_dinamico(self):
        self.open_login()
        self.page.locator("#frmLogin").evaluate("""form => {
            const bloco = document.createElement('div');
            bloco.id = 'divCaptcha';
            // Imagem puramente sintetica, sem desafio real nem requisicao de rede.
            const image = document.createElement('img');
            image.alt = 'Imagem de teste';
            image.width = 80;
            image.height = 30;
            image.src = 'data:image/svg+xml,' + encodeURIComponent(
                '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="30">' +
                '<rect width="80" height="30" fill="gray"/></svg>'
            );
            const field = document.createElement('input');
            field.autocomplete = 'on';
            bloco.append(image, field);
            form.append(bloco);
        }""")
        image = self.page.locator("#divCaptcha img")
        expect(image).to_be_visible()
        self.page.wait_for_function("document.querySelector('#divCaptcha img')?.naturalWidth === 80")
        expect(image).to_have_css("height", "30px")
        ampliar = self.page.get_by_role("button", name="Ampliar desafio")
        expect(ampliar).to_have_count(1)
        expect(self.page.locator("#divCaptcha input")).to_have_attribute("autocomplete", "off")
        ampliar.click()
        expect(image).to_have_class("sei-rio-captcha-ampliado")
        expect(image).to_have_css("height", "110px")
        self.page.get_by_role("button", name="Restaurar desafio").click()
        expect(image).not_to_have_class("sei-rio-captcha-ampliado")
        expect(image).to_have_css("height", "30px")
        self.assertEqual(self.submissions, [])

    def test_captcha_hidden_input_nao_entra_em_loop(self):
        html = pagina().replace(
            '<label for="txtUsuario">',
            '<input type="hidden" id="hdnInfraCaptcha" name="hdnInfraCaptcha" value="1">'
            '<label for="txtUsuario">',
        ).replace(
            '<button type="submit">Acessar</button>',
            '<div id="divInfraCaptcha"><img alt="Desafio" width="80" height="30" '
            'src="data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%2280%22%20height=%2230%22%3E%3C/svg%3E">'
            '<input id="txtInfraCaptcha" type="text"></div>'
            '<button type="submit">Acessar</button>',
        )
        self.open_login(html)
        self.page.wait_for_timeout(150)
        expect(self.page.locator("[data-seirio-captcha-zoom]")).to_have_count(1)
        self.page.get_by_role("button", name="Ampliar desafio").click()
        expect(self.page.get_by_role("button", name="Restaurar desafio")).to_have_count(1)
        expect(self.page.locator("[data-seirio-captcha-zoom]")).to_have_count(1)

    def test_masked_password_tardio_converte_apos_idle(self):
        self.open_login()
        self.page.locator("#divSenha .input-group").evaluate("""group => {
            group.innerHTML =
                '<input type="password" name="pwdSenha" style="display:none" value="Tardia!471">' +
                '<input id="pwdSenha" type="text" class="form-control masked" value="••••••••" placeholder="Senha">';
        }""")
        expect(self.field).to_have_attribute("type", "password")
        expect(self.field).to_have_value("Tardia!471")
        expect(self.page.locator("[data-seirio-toggle]")).to_have_count(1)

    def test_captcha_substituido_e_botao_reanexado_com_senha_visivel(self):
        html = pagina().replace(
            '<button type="submit">Acessar</button>',
            '<div id="divInfraCaptcha"><img id="imgCaptcha1" alt="Desafio" width="80" height="30" '
            'src="data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%2280%22%20height=%2230%22%3E%3C/svg%3E">'
            '<input id="txtInfraCaptcha" type="text"></div>'
            '<button type="submit">Acessar</button>',
        )
        self.open_login(html)
        self.field.fill(SENHA)
        self.show.click()
        expect(self.field).to_have_attribute("type", "text")
        self.page.evaluate("document.querySelector('[data-seirio-toggle]').remove()")
        expect(self.hide).to_be_visible()
        self.hide.click()
        expect(self.field).to_have_attribute("type", "password")
        self.page.get_by_role("button", name="Ampliar desafio").click()
        expect(self.page.locator("#imgCaptcha1")).to_have_class("sei-rio-captcha-ampliado")
        self.page.evaluate("""() => {
            const oldImg = document.getElementById('imgCaptcha1');
            const newImg = document.createElement('img');
            newImg.id = 'imgCaptcha2';
            newImg.width = 80;
            newImg.height = 30;
            newImg.src = oldImg.src;
            newImg.alt = 'Desafio atualizado';
            oldImg.replaceWith(newImg);
        }""")
        expect(self.page.locator("#imgCaptcha2")).to_have_class("sei-rio-captcha-ampliado")
        expect(self.page.locator("[data-seirio-captcha-zoom]")).to_have_count(1)
        self.page.get_by_role("button", name="Restaurar desafio").click()
        expect(self.page.locator("#imgCaptcha2")).not_to_have_class("sei-rio-captcha-ampliado")
        self.page.get_by_role("button", name="Ampliar desafio").click()
        expect(self.page.locator("#imgCaptcha2")).to_have_class("sei-rio-captcha-ampliado")
        # Remoção da imagem de CAPTCHA deve limpar o botão órfão e reiniciar o estado.
        self.page.evaluate("document.getElementById('imgCaptcha2').remove()")
        expect(self.page.locator("[data-seirio-captcha-zoom]")).to_have_count(0)
        self.page.evaluate("""() => {
            const newImg = document.createElement('img');
            newImg.id = 'imgCaptcha3';
            newImg.width = 80;
            newImg.height = 30;
            newImg.src = 'data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%2280%22%20height=%2230%22%3E%3C/svg%3E';
            document.getElementById('divInfraCaptcha').prepend(newImg);
        }""")
        expect(self.page.get_by_role("button", name="Ampliar desafio")).to_be_visible()
        # Remoção da faixa de Caps Lock deve reanexá-la automaticamente.
        self.page.evaluate("document.querySelector('.sei-rio-caps').remove()")
        expect(self.page.locator(".sei-rio-caps")).to_have_count(1)

    def test_ciclo_de_vida_pagehide_pageshow_e_campo_substituido(self):
        self.open_login()
        self.field.fill(SENHA)
        self.show.click()
        expect(self.field).to_have_attribute("type", "text")
        self.page.evaluate("dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }))")
        expect(self.field).to_have_attribute("type", "password")
        self.page.evaluate("dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))")
        self.page.locator("#divSenha .input-group").evaluate("""group => {
            group.innerHTML = '<input type="password" name="pwdSenha" id="pwdSenha" value="Substituida!471">';
        }""")
        expect(self.show).to_be_visible()
        self.show.click()
        expect(self.field).to_have_attribute("type", "text")
        expect(self.field).to_have_value("Substituida!471")

    def test_execucao_repetida_conserva_um_botao(self):
        self.open_login()
        self.page.add_script_tag(path=self.extension / "login.js")
        expect(self.page.locator("[data-seirio-toggle]")).to_have_count(1)

    def test_nao_modifica_formulario_desconhecido(self):
        self.documents[ENTRADA] = pagina(
            '<input id="pwdSenha" name="outroCampo" type="password">'
        )
        self.page.goto(ENTRADA)
        if MODULE_ONLY:
            self.page.add_script_tag(path=self.extension / "login.js")
        expect(self.page.locator("[data-seirio-toggle]")).to_have_count(0)
        expect(self.page.locator("#frmLogin")).to_have_attribute("autocomplete", "off")

    @unittest.skipIf("--modulo" in sys.argv, "A restrição de páginas depende da extensão instalada")
    def test_injecao_restrita_a_pagina_principal_do_login(self):
        outside = (
            ORIGIN + "/sei/controlador.php?acao=procedimento_controlar",
            ORIGIN + "/sip/login.php/extra",
            ORIGIN + "/sip/login.php2",
            "https://outro.invalid/sip/login.php?sigla_sistema=SEI",
        )
        for url in outside:
            with self.subTest(url=url):
                self.documents[url] = pagina()
                self.page.goto(url, wait_until="networkidle")
                expect(self.page.locator("#frmLogin")).to_have_attribute("autocomplete", "off")
                expect(self.page.locator("[data-seirio-toggle]")).to_have_count(0)
        self.documents[LOGIN] = f'<iframe title="Quadro de teste" src="{ENTRADA}"></iframe>'
        self.documents[ENTRADA] = pagina()
        self.page.goto(LOGIN, wait_until="networkidle")
        frame = self.page.frame_locator("iframe")
        expect(frame.locator("#frmLogin")).to_have_attribute("autocomplete", "off")
        expect(frame.locator("[data-seirio-toggle]")).to_have_count(0)

    @unittest.skipIf("--modulo" in sys.argv, "O Gerenciador de Senhas exige o Chromium completo")
    def test_preenchimento_pelo_gerenciador_de_senhas_do_chromium(self):
        manager = self.context.new_page()
        self.addCleanup(manager.close)
        manager.goto("chrome://password-manager/passwords")
        manager.locator("#addPasswordButton").click()
        dialog = manager.locator("add-password-dialog")
        dialog.locator("#websiteInput input").fill(ORIGIN)
        dialog.locator("#usernameInput input").fill(USUARIO)
        dialog.locator("#passwordInput input").fill(SENHA)
        dialog.locator("#addButton").click()
        expect(dialog).to_be_hidden()
        expect(manager.locator("password-list-item").filter(has_text="sei.rio")).to_be_visible()

        legado_vazio = CAMPOS_LEGADOS.replace(f' value="{SENHA}"', '').replace(' value="••••••••"', '')
        for tipo, campo in (("nativo", CAMPO_NATIVO), ("legado", legado_vazio)):
            with self.subTest(tipo=tipo):
                self.open_login(pagina(campo))
                self.page.locator('label[for="txtUsuario"]').click()
                expect(self.page.locator("#txtUsuario")).to_have_value(USUARIO)
                expect(self.field).to_have_value(SENHA)
                expect(self.field).to_have_attribute("type", "password")
                self.assertEqual(self.submissions, [])


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("zip", type=Path)
    parser.add_argument("--modulo", action="store_true", help="Teste local do módulo com o Chromium Headless Shell")
    args, unittest_args = parser.parse_known_args()
    PACKAGE = args.zip.resolve()
    MODULE_ONLY = args.modulo
    unittest.main(argv=[sys.argv[0], *unittest_args], verbosity=2)
