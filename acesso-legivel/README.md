# SEIRIO Login — Acesso Legível 1.3.3

Extensão independente, gratuita e de **zero permissões** para melhorar a tela de login do **SEI.Rio** (`https://prefeitura.sei.rio/sip/login.php`) no Chrome de computador. Compartilha byte a byte o módulo `login.js` e `login.css` com o **SEIRIO Plus 1.5.13**.

O Python 3.15.3 foi integrado em 28/12/2026 ([PR #74](https://github.com/WilsonMPeixoto-2/SEIRIO/pull/74), [CI](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/52232727444)), sem mudar o instalador. A manutenção de testes de 25/12/2026 ([PR #61](https://github.com/WilsonMPeixoto-2/SEIRIO/pull/61), [CI 51853557123](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/51853557123)) atualizou Playwright e preservou o instalador 1.3.3 byte a byte; nenhuma nova versão de distribuição foi necessária.

## O que mudou na 1.3.3

- **Troca e remoção dinâmica da imagem de CAPTCHA:** consulta dinamicamente o `<img>` atual ao clicar em **Ampliar desafio**, resincroniza posição e estado quando o SIP substitui a imagem ("Gerar outro código") sem recriar o botão e remove o botão órfão caso a imagem saia do formulário.
- **Reanexação do botão com senha visível e aviso de Caps Lock:** permite que `bindPasswordField(false)` reanexe o botão de olho se uma mutação do DOM desconectá-lo enquanto o campo está exibido (`type="text"`), e reanexa a faixa `.sei-rio-caps` caso seja desconectada.
- **Verificação simétrica no retorno via bfcache (`pageshow`):** também confere `#pwdSenha.masked` tardio ao retornar pelo histórico.
- **Paridade completa com a 1.3.2:** mantém ciclo de vida `pagehide`/`pageshow`, ícones PNG `16/48/128`, proteção contra loop do `#hdnInfraCaptcha` e conversão tardia de `MaskedPassword`.

## O que a extensão faz (e o que não faz)

- Converte o campo mascarado de senha do SIP em `<input type="password">` nativo para permitir que o **gerenciador de senhas do Chrome** salve e sugira credenciais.
- Adiciona botão com ícone de olho (Lucide, licença ISC) para mostrar ou ocultar a senha com mouse ou teclado (`Tab` + `Enter`/`Espaço`), ocultando automaticamente ao enviar o formulário, sair da aba ou após 20 segundos.
- Exibe aviso acessível (`role="status"`) quando **Caps Lock** está ativado no campo de senha.
- Oferece botão **Ampliar desafio** / **Restaurar desafio** apenas para ampliação visual do CAPTCHA (não lê, não resolve e não automatiza o envio).
- **Zero permissões declaradas**, zero coleta de dados, zero envio de credenciais, atuação exclusiva em `https://prefeitura.sei.rio/sip/login.php*`.

## Instalar no Chrome

1. Baixe [SEI_RIO_ACESSO_LEGIVEL_1_3_3.zip](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/download/acesso-legivel-v1.3.3/SEI_RIO_ACESSO_LEGIVEL_1_3_3.zip) e extraia em uma pasta permanente.
2. Em `chrome://extensions/`, ative o **Modo do desenvolvedor** (se usar o SEIRIO Plus, não precisa instalar o Login separadamente).
3. Clique em **Carregar sem compactação** e selecione a pasta que contém `manifest.json`.
4. Abra `https://prefeitura.sei.rio/`.

## Código e montagem

Versão modificada **SEIRIO Login 1.3.3**, publicada em **06/12/2026 (Brasília)** sob a **GNU AGPL-3.0**, derivada do projeto SEIRIO (baseado no SEI Pro Lab de Pedro Soares e colaboradores).

- [Tag e código-fonte exato (1.3.3)](https://github.com/WilsonMPeixoto-2/SEIRIO/tree/acesso-legivel-v1.3.3/acesso-legivel)
- [Política de privacidade](https://sei-rio-extensoes.vercel.app/privacidade.html) · [Central pública](https://sei-rio-extensoes.vercel.app/)
- [Política de sincronização documental](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/master/docs/POLITICA_PUBLICACAO.md)
- [Licença AGPL-3.0](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/acesso-legivel-v1.3.3/LICENSE.txt) · [Licença ISC (Lucide)](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/acesso-legivel-v1.3.3/essencial/vendor/lucide-LICENSE.txt)

Para reproduzir o ZIP byte a byte a partir da tag:

```sh
python acesso-legivel/assemble.py --zip SEI_RIO_ACESSO_LEGIVEL_1_3_3.zip
python acesso-legivel/test_login.py SEI_RIO_ACESSO_LEGIVEL_1_3_3.zip
```
