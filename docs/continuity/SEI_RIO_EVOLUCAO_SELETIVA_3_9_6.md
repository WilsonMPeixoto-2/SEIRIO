# SEI.RIO Plus — evolução seletiva do SEI Pro 3.9.6

## Decisão registrada em 04/12/2026

O usuário orientou preservar o trabalho e as customizações municipais e incorporar apenas melhorias úteis do SEI Pro 3.9.6. A base é o commit municipal integrado `af5b8a4b4ee59c4f073bfc0119560479ca7356b9` (manutenção 1.4.4); o upstream é fonte de melhorias, não de substituição integral do núcleo. Não importar o módulo servidor, o modo IA do servidor nem habilitar Google Docs sem avaliação institucional. Preservar a extensão Login independente e os sete overlays byte a byte; não ampliar permissões. Manter tags/artefatos anteriores e release estável intactos enquanto uma candidata não passar a CI.

## Primeira candidata 1.4.5 — lote restrito

- Impressão: inspiração na [correção upstream](https://github.com/SEI-Pro/sei-pro/blob/v3.9.6/estilo-avancado/estatico/controles.css) e no [remapeamento](https://github.com/SEI-Pro/sei-pro/blob/v3.9.6/estilo-avancado/src/pagina/documentos.ts). A adaptação municipal usa a folha de tema inteira apenas na mídia screen nas telas de leitura, preservando a folha original em print; o esquema claro vence o inline escuro somente em print, e o botão Ver original não é impresso. Não copiar documentos.ts integralmente: upstream ainda constrói a marca sem separador e adapta texto sem levar em conta o fundo; a versão municipal mantém as correções de contraste e especificidade do Ver original.
- Menu lateral: absorção das duas declarações de [casca.css upstream](https://github.com/SEI-Pro/sei-pro/blob/v3.9.6/estilo-avancado/estatico/casca.css) (margin-right:0 e overflow-wrap:normal), preservando todos os tokens e demais regras municipais. Apontamento do contribuidor adrianocortezz no histórico oficial.
- Novos testes em Chromium: comparar o estilo nativo de impressão antes e depois do tema, com o modo Ver original ligado/desligado; confirmar que a tela permanece adaptada e o botão some em print; validar o rótulo de menu em um cenário sintético estreito. Todos os testes anteriores permanecem ativos. Nenhuma requisição ao SEI real.
- Versão técnica 1.4.5 (manifesto 3.9.5.7) reservada exclusivamente para candidata; a automação só publica na branch estável após validação. Não promover sem conferir o resultado do commit exato e as regressões.

## Backlog seletivo, não implementado

Alta utilidade: exportação DOCX fiel (tabelas, mesclagens, numeração e estilos; separar da exportação Google Docs), correção do menu contextual do editor SEI 5, tabelas compatíveis e bloqueio de células contra enganos, correção de envio de documentos em vários processos, compressão de imagens sem degradação repetida, remoção completa da marca d'água, aviso de filtro restrito à página, preservação da pesquisa lateral/jQuery (comparar com nossa correção existente). Avaliar ferramentas opcionais de formatação, estilos frequentes e novos ícones contra nosso editor municipal. Avaliar Kanban, marcadores e prazos de processos sigilosos respeitando as permissões e comportamento original do SEI; não habilitar acesso extra.

Dependências e risco: exportação DOCX e operações em lote envolvem funções legadas e arquivos compilados, necessitam mapeamento explícito da montagem antes de incorporação. Mudanças de servidor, guardas do módulo, shim e integração de IA não entram neste projeto por padrão. O recurso Termo de Abertura só merece avaliação se existir necessidade real da unidade; jamais criar documentos automaticamente. Não incorporar mudanças de login por padrão: os módulos municipais estão validados.

Fonte: [release 3.9.6](https://github.com/SEI-Pro/sei-pro/releases/tag/v3.9.6), [comparação 3.9.5...3.9.6](https://github.com/SEI-Pro/sei-pro/compare/v3.9.5...v3.9.6) (137 commits, 291 arquivos na API).

## Validação e continuidade

Alterações de código preparadas via revisão dos arquivos versionados; CI da candidata e teste em ambiente institucional pendentes. Não declarar a candidata distribuída. O pacote 1.4.4 tem esteira de publicação própria (run 47368405323); confirmar release, hash e artefatos antes de atualizar o site. Após a CI desta candidata, revisar a PR, resolver falhas sem enfraquecer os testes e só então decidir integração. Sem alteração da extensão Login ou do site neste lote.
