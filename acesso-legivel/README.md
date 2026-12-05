# SEIRIO Login — Acesso Legível 1.3.1

Extensão independente, gratuita e de **zero permissões** para melhorar a tela de login do **SEI.Rio** (`https://prefeitura.sei.rio/sip/login.php`) no Chrome de computador. Compartilha byte a byte o módulo `login.js` e `login.css` com o **SEIRIO Plus 1.4.9**.

## O que mudou na 1.3.1

- **Correção crítica do CAPTCHA:** eliminada a possibilidade de loop infinito do `MutationObserver` quando existe um campo oculto `#hdnInfraCaptcha` antes do contêiner visual do desafio (`#divInfraCaptcha` / `#divCaptcha`).
- **Compatibilidade com `MaskedPassword` tardio:** caso o script de máscara do SIP inicialize após `document_idle`, o observador reconverte o campo automaticamente para `<input type="password">` nativo.
- **Pronta para a Chrome Web Store:** adicionados ícones PNG originais (`16x16`, `48x48`, `128x128`), removido `LEIA-ME.md` do ZIP de runtime, incluído `FONTE-E-LICENCA.txt` com data e endereço exato da tag e adicionada documentação completa em `CHROMEWEBSTORE.md`.
- **Acessibilidade e robustez:** guarda `instanceof Element` antes de `.closest()`, foco visível e hover no botão de ampliação do desafio, borda de contraste aprimorado no botão de olho e `object-fit: contain` na imagem ampliada.

## O que a extensão faz (e o que não faz)

- Converte o campo mascarado de senha do SIP em `<input type="password">` nativo para permitir que o **gerenciador de senhas do Chrome** salve e sugira credenciais.
- Adiciona botão com ícone de olho (Lucide, licença ISC) para mostrar ou ocultar a senha com mouse ou teclado (`Tab` + `Enter`/`Espaço`), ocultando automaticamente ao enviar o formulário, sair da aba ou após 20 segundos.
- Exibe aviso acessível (`role="status"`) quando **Caps Lock** está ativado no campo de senha.
- Oferece botão **Ampliar desafio** / **Restaurar desafio** apenas para ampliação visual do CAPTCHA (não lê, não resolve e não automatiza o envio).
- **Zero permissões declaradas**, zero coleta de dados, zero envio de credenciais, atuação exclusiva em `https://prefeitura.sei.rio/sip/login.php*`.

## Instalar no Chrome

1. Baixe `SEI_RIO_ACESSO_LEGIVEL_1_3_1.zip` e extraia em uma pasta permanente.
2. Em `chrome://extensions/`, ative o **Modo do desenvolvedor** (se usar o SEIRIO Plus, não precisa instalar o Login separadamente).
3. Clique em **Carregar sem compactação** e selecione a pasta que contém `manifest.json`.
4. Abra `https://prefeitura.sei.rio/`.

## Código e montagem

Versão modificada **SEIRIO Login 1.3.1**, publicada em **05/12/2026 (Brasília)** sob a **GNU AGPL-3.0**, derivada do projeto SEIRIO (baseado no SEI Pro Lab de Pedro Soares e colaboradores).

- [Tag e código-fonte exato (1.3.1)](https://github.com/WilsonMPeixoto-2/SEIRIO/tree/acesso-legivel-v1.3.1/acesso-legivel)
- [Política de privacidade](https://sei-rio-extensoes.vercel.app/privacidade.html) · [Central pública](https://sei-rio-extensoes.vercel.app/)
- [Dossiê Chrome Web Store](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/acesso-legivel-v1.3.1/acesso-legivel/CHROMEWEBSTORE.md)
- [Licença AGPL-3.0](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/acesso-legivel-v1.3.1/LICENSE.txt) · [Licença ISC (Lucide)](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/acesso-legivel-v1.3.1/essencial/vendor/lucide-LICENSE.txt)

Para reproduzir o ZIP byte a byte a partir da tag:

```sh
python acesso-legivel/assemble.py --zip SEI_RIO_ACESSO_LEGIVEL_1_3_1.zip
python acesso-legivel/test_login.py SEI_RIO_ACESSO_LEGIVEL_1_3_1.zip
```
