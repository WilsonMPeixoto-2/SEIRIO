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
