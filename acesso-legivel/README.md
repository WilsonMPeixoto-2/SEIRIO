# SEIRIO Login — Acesso Legível 1.3.0

Extensão de computador para quem quer os recursos de login do SEI.Rio. O botão ao lado da senha usa **olho aberto** para mostrar e **olho riscado** para ocultar. A senha volta a ficar oculta ao sair da aba, ao enviar o formulário ou após 20 segundos. O aviso de Caps Lock e a ampliação do desafio visual também fazem parte do pacote.

## Instalar no Chrome

1. Extraia o ZIP para uma pasta permanente no computador.
2. Abra `chrome://extensions`, ative **Modo do desenvolvedor** e clique em **Carregar sem compactação**.
3. Selecione a pasta que contém o `manifest.json` e abra novamente a tela de login do SEI.Rio.
4. Se estiver usando o SEI.RIO Essencial ou uma edição anterior do Acesso Legível, desative essa edição ao testar a extensão de login separadamente.

## Usar credenciais salvas

O Chrome é responsável por salvar e sugerir o usuário e a senha. O Acesso Legível identifica os campos do formulário oficial para o preenchimento e mantém a senha no próprio campo, com a máscara visual no estado inicial. Clique em **Acessar** para enviar pelo fluxo do SEI. As sugestões dependem de uma credencial salva para `prefeitura.sei.rio` e das configurações ou políticas do navegador. [Ajuda do Gerenciador de Senhas do Chrome](https://support.google.com/chrome/answer/95606?hl=pt-BR)

A extensão atua na página `https://prefeitura.sei.rio/sip/login.php`, inclusive quando o endereço traz parâmetros. O pacote tem apenas o script e o estilo do formulário. As credenciais permanecem entre o Chrome e o formulário do SEI. A extensão não cria um cofre, não envia dados a terceiros e não automatiza o envio do formulário.

## Código e montagem

O SEIRIO Login 1.3.0 distribui separadamente o módulo de acesso municipal, compartilhado com o SEIRIO Plus. A versão modificada foi publicada em 04/12/2026 (Brasília) sob a **GNU AGPL-3.0**, com o aviso ISC dos ícones Lucide. A adaptação integra o SEIRIO, derivado do SEI Pro Lab de Pedro Soares e colaboradores. Agradecemos a Pedro Soares e às pessoas que contribuem para o SEI Pro pelo trabalho que serviu de base a esta adaptação.

[Baixar fonte completa da 1.3.0](https://github.com/WilsonMPeixoto-2/SEIRIO/archive/refs/tags/acesso-legivel-v1.3.0.zip) · [Montador e manifesto na tag](https://github.com/WilsonMPeixoto-2/SEIRIO/tree/acesso-legivel-v1.3.0/acesso-legivel) · [Módulo de login na mesma tag](https://github.com/WilsonMPeixoto-2/SEIRIO/tree/acesso-legivel-v1.3.0/essencial/overlay) · [Créditos](../CREDITOS.md) · [Licença](../LICENSE.txt) · [Origem e avisos por versão](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/master/docs/LICENCA-E-FONTES.md)

Na raiz da tag `acesso-legivel-v1.3.0` (`4047e48480301cfacd067ccaefdf410fda17fe45`), use Python 3.14.10.

```sh
python acesso-legivel/assemble.py --zip SEI_RIO_ACESSO_LEGIVEL_1_3_0.zip
python -m pip install -r essencial/requirements-test.txt
python -m playwright install chromium
python acesso-legivel/test_login.py SEI_RIO_ACESSO_LEGIVEL_1_3_0.zip
```
