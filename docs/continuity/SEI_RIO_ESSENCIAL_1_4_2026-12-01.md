# SEI.RIO Essencial 1.4 — checkpoint de 01/12/2026

## Estado
Candidata completa montada e testada localmente, sem homologação institucional. Não é release oficial v3.9.5 do desenvolvedor original. Não houve merge, alteração de release existente ou instalação no perfil institucional.

## Proveniência
- Estável oficial v3.9.4: 8fb5c400e5bff415ca406ddbb5f1a2b9f1796e34, 20/11/2026; comparação v3.8...v3.9.4: 133 commits.
- Base efetiva: cd9d0d31d85b1a3d651ac33405fe560074a221dd, fork v3.9.5-rio.1, CI run 45295684231, artefato 14875933467, 24/11/2026. GitHub compare: 82 commits adiante da v3.9.4, nenhum atrás. ZIP interno SHA-256 e68d0a72c7753cffdbd446cbcce834383e97bb50fae13807be6f2507708db358. ZIP externo SHA-256 25e5b3ce61843f500556d2a19981ad20963a82837e7f333b8792dcaea7072ca5. Recuperação direta do ZIP oficial falhou por rede/DNS; a base completa municipal foi efetivamente baixada e verificada.
- Pacotes compatibilidade 5.0.5, acesso 1.0 e editor 1.1 recuperados. Essencial 1.2/1.3 não localizados. ZIP login localizado mas recuperação limitada por HTTP 429. Personalizações reconstruídas conforme requisitos, com código do editor 1.1 reaproveitado.
- Licença AGPL-3.0, atribuição original preservada. Fonte completa da base neste commit, personalizações e montagem reprodutível no ZIP técnico entregue ao usuário.

## Integração e entrega
Nome SEI.RIO Essencial (SEI Pro Lab), short_name SEI Pro Lab (chave de funcionalidades do Lab), version_name 1.4, núcleo 3.9.5. 34 grupos de scripts, 267 referências de recursos, 109 JS com sintaxe válida, 19 arquivos adicionados/modificados, nenhum removido. Permissões/CSP preservadas. Login municipal excluído do init_pwd original; um campo real, olho vetorial, Caps Lock e CAPTCHA, sem guardar credenciais. Editor recuperado com categorias, pesquisa, barra original e IA visível. Ordenar documentos usa parser/link assinado/visualizador nativos, não recria ordem local nem disputa posição com filtros. Ícone geométrico e Assistente de IA, Gemini gemini-4-hydrogen como sugestão, avisos de cota e confidencialidade, outros provedores preservados.
- SEI_RIO_ESSENCIAL_1_4.zip: SHA-256 a9491d51a035ee7886758cc55e952aac5a62537c1b4b0d1465a2e1c29e1ff40f, 17926502 bytes.
- SEI_RIO_ESSENCIAL_1_4_FONTE_TESTES.zip: SHA-256 3248946409828c1872f30a5b631f3f41a11e64dfe58977df2488a0b50753941c, 17978430 bytes. Contém a base CI exata, src/assemble.py com validação de hash e âncoras únicas, módulos locais JS/CSS/SVG, licença, testes e logs/capturas, relatório de limitações. Ambos ZIPs passaram CRC. Arquivos entregues na conversa; o código modificado não foi publicado neste branch, que contém a base e este checkpoint; não presumir que baixar o branch produz a 1.4.
- SEI_RIO_ESSENCIAL_1_4_RELATORIO.md: registro detalhado.

## Testes e próximos passos
5 testes Playwright Chromium em fixtures fictícias: aprovados; logs e capturas reais dos ensaios no ZIP técnico, não capturas do SEI. Login, editor, permissões e link de ordenação testados em DOM simulado; handlers originais reais e integração autenticada não comprovados. Instalação não confirmada: Chromium gerenciado bloqueou chrome://extensions e endereço municipal (ERR_BLOCKED_BY_ADMINISTRATOR), lista de service workers vazia. Nenhuma autenticação, transmissão de documentos, cobrança ou alteração real. Gemini não chamado; chave e cotas do projeto dependem do usuário. Ciclo de vida/BFCache e desempenho upstream não testados exaustivamente.
Próximo: instalar em Chrome Windows autorizado, desativar (sem remover) versões anteriores, homologar login e autofill, abertura/visualização, editor CKEditor, árvore/filtros/ordenação, abertura do agente e Gemini com dados fictícios. Em caso de erro, desativar 1.4 e reativar as versões anteriores. Para futuras versões, recuperar ZIP técnico (hash acima), portar mudanças para fontes TypeScript do upstream e revalidar. Não efetuar ações administrativas reais apenas para testar.
