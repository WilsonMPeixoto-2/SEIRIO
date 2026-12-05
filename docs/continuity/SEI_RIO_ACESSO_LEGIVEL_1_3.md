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


## Validação técnica concluída e distribuição separada

- Commit de correção dos testes: `d22a0c66f9aaf9195688f99fcdcfd4d62ba0c945`. [CI 47352659117](https://github.com/WilsonMPeixoto-2/sei-pro/actions/runs/47352659117), job 145108890634, concluído com sucesso; 9/9 testes aprovados em Chromium 159.0.8154.6 / Playwright 1.65.3. Logs conferidos nominalmente: Caps Lock e CAPTCHA dinâmico aprovados independentemente; também autofill nativo com credenciais fictícias nos dois formulários, olho/teclado, envio nativo, restrição de host/frame, não interferência em formulário desconhecido e composição do ZIP.
- Montagem reproduzível (cmp), unzip, sintaxe JS e SHA-256 aprovados. [Artefato 15851070998](https://github.com/WilsonMPeixoto-2/sei-pro/actions/runs/47352659117/artifacts/15851070998) contém instalador, checksum e log; tamanho do contêiner de artefato (não do ZIP instalável isolado) 18.421 bytes.
- Verificada identidade dos blobs do módulo compartilhado com a tag publicada `v3.9.5-rio.essencial-1.4.3`: login.js `e6a9b4b03bac6fe5d38a4a5c60788e1f9628cdd0`, login.css `a90982f55a7a9d365006eae34911bae12d42f89e`. Nenhuma alteração de código, manifesto ou permissões da extensão.
- Como o usuário solicitou conclusão integral da entrega, acrescentada publicação própria na esteira exclusiva da extensão de login, condicionada ao sucesso dos testes, checksum e igualdade dos três assets baixados antes de retirar o estado draft. Tag `acesso-legivel-v1.3.0`, pré-release destinada à homologação de campo, sem marcar como latest nem substituir releases do Essencial. O job de publicação tem contents:write restrito; o job de testes continua somente leitura. Não altera a branch estável da extensão completa.
- Publicação permanente a confirmar após a nova execução. Aceite institucional e políticas do Chrome da estação do usuário continuam fora da validação offline. Não usar as duas extensões simultaneamente no primeiro teste de campo.

## Verificação de autoria, licença e fonte em 05/12/2026

O instalador publicado contém a AGPL-3.0 e o aviso ISC do Lucide. A montagem a partir do commit `4047e48480301cfacd067ccaefdf410fda17fe45` reproduziu os bytes e o SHA-256 `02f9f72ba9b02f1d9614b0fe8ab4b2836b3990e84a91c70816cf66ee38dee9ac`. O guia público passou a apontar para essa tag, com o módulo compartilhado e a receita de montagem no mesmo snapshot. O aviso público identifica a data de publicação da edição modificada. [Fonte da tag](https://github.com/WilsonMPeixoto-2/SEIRIO/archive/refs/tags/acesso-legivel-v1.3.0.zip) · [Créditos](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/master/CREDITOS.md) · [Avisos](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/master/docs/LICENCA-E-FONTES.md)
