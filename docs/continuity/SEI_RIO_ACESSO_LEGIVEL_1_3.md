# SEI.RIO — Acesso Legível 1.3.0

## Retomada em 4 de dezembro de 2026

O Acesso Legível 1.0.0 já era instalável nos ZIPs `SEI_RIO_LOGIN_PRONTO_PARA_INSTALAR.zip` e `SEI_RIO_ACESSO_LEGIVEL_EXTENSION_V1_0.zip`, com o mesmo manifesto e os mesmos scripts. Usava uma prévia temporária e o manifesto permitia injeção em todas as páginas de `prefeitura.sei.rio`, com uma condição no script para só atuar no formulário reconhecido. A versão 1.3.0 retoma a extensão independente usando exatamente o módulo que acompanha o [SEI.RIO Essencial 1.4.3](SEI_RIO_ESSENCIAL_1_4_3.md).

A montagem lê `essencial/overlay/login.js` e `login.css` do mesmo commit. O instalador leva o manifesto próprio, o módulo compartilhado, as licenças e instruções. Mantém o campo real da senha, o olho aberto/riscado do Lucide, os atributos padrão para usuário e senha atuais e o envio pelo formulário original. O Chrome gerencia as credenciais. A extensão dispensa cofre, permissões de API e serviço em segundo plano.

O manifesto declara apenas a página de login municipal com HTTPS, com ou sem parâmetros, no documento principal. A nova esteira monta e verifica um ZIP próprio. A extensão completa 1.4.3 segue na release correspondente. A entrega do Acesso Legível é para instalação local e teste de campo.

## Evidências

- Os testes conferem a composição do ZIP, a reutilização exata do módulo, o formulário legado do SIP, o envio nativo, a troca dos ícones pelo teclado, o estado inicial mascarado, o aviso de Caps Lock e a ampliação visual do CAPTCHA.
- O teste com a extensão instalada verifica a injeção pelo manifesto, a exclusão de outras páginas e frames e o preenchimento com uma credencial fictícia cadastrada pelo próprio Gerenciador de Senhas em um perfil Chromium descartável.
- Todo o tráfego HTTP e HTTPS do cenário é tratado localmente. A validação na sessão institucional e nas políticas do Chrome de cada estação permanece a conferir.

[Instalação e montagem](../../acesso-legivel/README.md)


## Continuação — diagnóstico e correção da primeira falha de CI

- Branch `acesso-legivel-1-3`, base `1dbab24d867a9e313a72ae43700f08d33e7a1dde`. Autorização do usuário: continuar a correção, com operações rotineiras no GitHub já autorizadas. Não alterar a versão completa publicada nem acessar processos/credenciais institucionais.
- [CI 47350781163](https://github.com/WilsonMPeixoto-2/sei-pro/actions/runs/47350781163): montagem determinística, integridade do ZIP e sintaxe do JavaScript aprovadas; 7/8 testes aprovados em Chromium 159.0.8154.6 (Playwright 1.65.3). Inclui o preenchimento real pelo gerenciador de senhas do navegador em perfil descartável, para os dois tipos de formulário. Falha isolada em `test_aviso_de_caps_lock_e_verificacao_visual`, antes das asserções do CAPTCHA. Checksum final e upload não executados.
- Causa reproduzida localmente em Chromium 144.0.7559.96, em uma página sintética sem rede, com o listener de Caps Lock do módulo instalado num contexto isolado via CDP: o método sobrescrito pelo teste no mundo da página retornava true, mas o aviso continuava oculto. Com o parâmetro nativo `modifierCapsLock` de `KeyboardEventInit`, o aviso respondeu aos eventos keydown/keyup, ao desligamento da tecla e à perda de foco. O ambiente local bloqueou a navegação da tentativa de teste com extensão carregada (ERR_BLOCKED_BY_ADMINISTRATOR); a prova isolada não equivale à execução integral MV3.
- Correção restrita a `acesso-legivel/test_login.py`: simulação do estado nativo do evento, checagem do aviso inicialmente oculto, estados ligados/desligados e perda de foco. CAPTCHA dinâmico em teste separado, com imagem geométrica sintética sem rede, medida de altura de 30px para 110px e retorno a 30px, botão único, autocomplete desativado e ausência de submissão. Não houve alteração dos arquivos compartilhados de produção, permissões, manifesto ou funcionalidades de autenticação.
- Novo CI deverá executar 9 testes. Resultado, checksum e disponibilização do instalador ainda a confirmar. Homologação no ambiente institucional permanece pendente.
