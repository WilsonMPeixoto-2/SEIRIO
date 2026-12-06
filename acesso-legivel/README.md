# SEIRIO Login — Acesso Legível 1.3.2

Extensão independente, gratuita e de **zero permissões** para melhorar a tela de login do **SEI.Rio** (`https://prefeitura.sei.rio/sip/login.php`) no Chrome de computador. Compartilha byte a byte o módulo `login.js` e `login.css` com o **SEIRIO Plus 1.5.0**.

## O que mudou na 1.3.2

- **Ciclo de vida `pagehide` / `pageshow` (bfcache):** ao sair da página, oculta imediatamente a senha revelada, limpa o aviso de Caps Lock e desconecta o `MutationObserver`; ao retornar via histórico/bfcache, reconecta o observador e revalida os controles.
- **Reconexão automática se `#pwdSenha` for substituído no DOM:** mesmo quando o campo de senha é substituído sem a classe `.masked`, o observador detecta o desacoplamento (`!isConnected`) e reaplica o botão de alternância sem duplicação.
- **Temporizador seguro:** limpa explicitamente o `setTimeout` anterior de 20 s antes de agendar um novo ao clicar em **Mostrar senha**.
- **Paridade completa com a 1.3.1:** mantém ícones PNG `16/48/128`, pacote limpo para Chrome Web Store, proteção contra loop do `#hdnInfraCaptcha` e conversão tardia de `MaskedPassword`.

## O que a extensão faz (e o que não faz)

- Converte o campo mascarado de senha do SIP em `<input type="password">` nativo para permitir que o **gerenciador de senhas do Chrome** salve e sugira credenciais.
- Adiciona botão com ícone de olho (Lucide, licença ISC) para mostrar ou ocultar a senha com mouse ou teclado (`Tab` + `Enter`/`Espaço`), ocultando automaticamente ao enviar o formulário, sair da aba ou após 20 segundos.
- Exibe aviso acessível (`role="status"`) quando **Caps Lock** está ativado no campo de senha.
- Oferece botão **Ampliar desafio** / **Restaurar desafio** apenas para ampliação visual do CAPTCHA (não lê, não resolve e não automatiza o envio).
- **Zero permissões declaradas**, zero coleta de dados, zero envio de credenciais, atuação exclusiva em `https://prefeitura.sei.rio/sip/login.php*`.

## Instalar no Chrome

1. Baixe `SEI_RIO_ACESSO_LEGIVEL_1_3_2.zip` e extraia em uma pasta permanente.
2. Em `chrome://extensions/`, ative o **Modo do desenvolvedor** (se usar o SEIRIO Plus, não precisa instalar o Login separadamente).
3. Clique em **Carregar sem compactação** e selecione a pasta que contém `manifest.json`.
4. Abra `https://prefeitura.sei.rio/`.

## Código e montagem

Versão modificada **SEIRIO Login 1.3.2**, publicada em **06/12/2026 (Brasília)** sob a **GNU AGPL-3.0**, derivada do projeto SEIRIO (baseado no SEI Pro Lab de Pedro Soares e colaboradores).

- [Tag e código-fonte exato (1.3.2)](https://github.com/WilsonMPeixoto-2/SEIRIO/tree/acesso-legivel-v1.3.2/acesso-legivel)
- [Política de privacidade](https://sei-rio-extensoes.vercel.app/privacidade.html) · [Central pública](https://sei-rio-extensoes.vercel.app/)
- [Dossiê Chrome Web Store](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/acesso-legivel-v1.3.2/acesso-legivel/CHROMEWEBSTORE.md)
- [Licença AGPL-3.0](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/acesso-legivel-v1.3.2/LICENSE.txt) · [Licença ISC (Lucide)](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/acesso-legivel-v1.3.2/essencial/vendor/lucide-LICENSE.txt)

Para reproduzir o ZIP byte a byte a partir da tag:

```sh
python acesso-legivel/assemble.py --zip SEI_RIO_ACESSO_LEGIVEL_1_3_2.zip
python acesso-legivel/test_login.py SEI_RIO_ACESSO_LEGIVEL_1_3_2.zip
```
