# SEI.RIO Plus — evolução seletiva do SEI Pro 3.9.6

## Estado vigente

A 1.4.8 é a versão estável no GitHub, com as correções de contraste, legibilidade e configuração inicial do Assistente de IA (EXT-04) validadas automaticamente. A homologação no SEI.Rio real é a próxima etapa. Consulte o [estado atual e o roteiro de desenvolvimento](README.md). [Release 1.4.8](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/v3.9.5-rio.essencial-1.4.8) · [Verificação da publicação](#publicação-estável-da-148) · [Escopo do ciclo](#escopo-do-ciclo-14)

## Decisão registrada em 04/12/2026

O usuário orientou preservar o trabalho e as customizações municipais e incorporar apenas melhorias úteis do SEI Pro 3.9.6. A base é o commit municipal integrado `af5b8a4b4ee59c4f073bfc0119560479ca7356b9` (manutenção 1.4.4); o upstream é fonte de melhorias, não de substituição integral do núcleo. Não importar o módulo servidor, o modo IA do servidor nem habilitar Google Docs sem avaliação institucional. Preservar a extensão Login independente e os sete overlays byte a byte; não ampliar permissões. Manter tags/artefatos anteriores e release estável intactos enquanto uma candidata não passar a CI.

## Primeira candidata 1.4.5 — lote restrito

Registro da preparação da 1.4.5, posteriormente integrada e publicada. [Evidência da publicação](#a-estado-atualizado-e-prevenção-de-retrabalho)

- Impressão: inspiração na [correção upstream](https://github.com/SEI-Pro/sei-pro/blob/v3.9.6/estilo-avancado/estatico/controles.css) e no [remapeamento](https://github.com/SEI-Pro/sei-pro/blob/v3.9.6/estilo-avancado/src/pagina/documentos.ts). A adaptação municipal usa a folha de tema inteira apenas na mídia screen nas telas de leitura, preservando a folha original em print; o esquema claro vence o inline escuro somente em print, e o botão Ver original não é impresso. Não copiar documentos.ts integralmente: upstream ainda constrói a marca sem separador e adapta texto sem levar em conta o fundo; a versão municipal mantém as correções de contraste e especificidade do Ver original.
- Menu lateral: absorção das duas declarações de [casca.css upstream](https://github.com/SEI-Pro/sei-pro/blob/v3.9.6/estilo-avancado/estatico/casca.css) (margin-right:0 e overflow-wrap:normal), preservando todos os tokens e demais regras municipais. Apontamento do contribuidor adrianocortezz no histórico oficial.
- Novos testes em Chromium: comparar o estilo nativo de impressão antes e depois do tema, com o modo Ver original ligado/desligado; confirmar que a tela permanece adaptada e o botão some em print; validar o rótulo de menu em um cenário sintético estreito. Todos os testes anteriores permanecem ativos. Nenhuma requisição ao SEI real.
- A versão técnica 1.4.5 (manifesto 3.9.5.7) foi utilizada na candidata e publicada após a validação na branch estável. Não promover sem conferir o resultado do commit exato e as regressões.

## Backlog seletivo, não implementado

Alta utilidade: exportação DOCX fiel (tabelas, mesclagens, numeração e estilos; separar da exportação Google Docs), correção do menu contextual do editor SEI 5, tabelas compatíveis e bloqueio de células contra enganos, correção de envio de documentos em vários processos, compressão de imagens sem degradação repetida, remoção completa da marca d'água, aviso de filtro restrito à página, preservação da pesquisa lateral/jQuery (comparar com nossa correção existente). Avaliar ferramentas opcionais de formatação, estilos frequentes e novos ícones contra nosso editor municipal. Avaliar Kanban, marcadores e prazos de processos sigilosos respeitando as permissões e comportamento original do SEI; não habilitar acesso extra.

Dependências e risco: exportação DOCX e operações em lote envolvem funções legadas e arquivos compilados, necessitam mapeamento explícito da montagem antes de incorporação. Mudanças de servidor, guardas do módulo, shim e integração de IA não entram neste projeto por padrão. O recurso Termo de Abertura só merece avaliação se existir necessidade real da unidade; jamais criar documentos automaticamente. Não incorporar mudanças de login por padrão: os módulos municipais estão validados.

Fonte: [release 3.9.6](https://github.com/SEI-Pro/sei-pro/releases/tag/v3.9.6), [comparação 3.9.5...3.9.6](https://github.com/SEI-Pro/sei-pro/compare/v3.9.5...v3.9.6) (137 commits, 291 arquivos na API).

## Validação e continuidade

Durante a preparação da 1.4.5, a CI da candidata e o teste em ambiente institucional estavam pendentes. A release foi concluída posteriormente, conforme o [registro da validação e da publicação](#a-estado-atualizado-e-prevenção-de-retrabalho). O pacote 1.4.4 tem esteira própria no run 47368405323. O [índice de continuidade](README.md) reúne a versão e a situação da homologação atuais.


---

# Revisão crítica da auditoria externa — 04/12/2026

**Finalidade:** orientar agentes posteriores sobre o que corrigir, o que verificar experimentalmente e o que não deve ser aceito automaticamente. Registro autorizado pelo usuário; somente documentação, sem alteração de executáveis, manifestos, workflows, permissões, releases ou site. A fonte é a recomendação estratégica externa de 04/12/2026 (~13h14 BRT), encaminhada pelo usuário. Seu relato de inspeção dos ZIPs e da implementação local do Login é evidência de terceiro, não teste reexecutado nesta revisão. Caminhos locais identificáveis, credenciais, informações de sessão e documentos institucionais não foram publicados.

## A. Estado atualizado e prevenção de retrabalho

A tabela registra o estado encontrado durante a revisão externa de 04/12/2026. Consulte o [estado vigente](#estado-vigente) para retomar o projeto.

| Elemento | Evidência da revisão |
|---|---|
| Plus 1.4.4 | Publicação anterior validada; manter como retorno histórico. |
| Plus 1.4.5 | [Release estável](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/v3.9.5-rio.essencial-1.4.5), commit `e2d9a2b25e255169adc104d46ff9bd43bbcd9ee5`, PR #7 integrada. Publicação em 04/12/2026 13h19 BRT. SHA-256 divulgado do instalador: `e31b29cb94de0331822bbd6d6a9e494f97e04082b800d88a0e6aceb8700eea1c`. |
| CI da 1.4.5 | [Run 47373534264](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/47373534264), jobs 145182495769 (validar) e 145185772241 (publicar) concluídos com sucesso. Logs: 21 testes de regressão, 8 testes de extensão instalada, 351 combinações de contraste (mínimo texto 5,0099; contorno/foco 4,5132), 37 saídas com paridade, checksums OK, 28 suítes de módulos aprovadas. Impressão e menu lateral aprovados. |
| Plus 1.4.6 | [PR #8](https://github.com/WilsonMPeixoto-2/SEIRIO/pull/8), rascunho, HEAD `166ef8f7519da19287c81bbc314100ff962c0f8d`, ainda direcionada à branch candidata 1.4.5 (`b896bdbd5397e00b6878d159496dfbfb7e0370b7`), não à estável. [Run 47373393501](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/47373393501) de push: 24 regressões, 8 testes de extensão instalada, 351 combinações, 37 saídas e checksums aprovados; publicação pulada. Testes de barra de lote, espera/cancelamento da árvore e nome codificado aprovados. Não confundir com aprovação do merge final na base estável. |
| Login 1.3.0 | [Pré-release](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/acesso-legivel-v1.3.0), commit `4047e48480301cfacd067ccaefdf410fda17fe45`, SHA-256 divulgado do ZIP `02f9f72ba9b02f1d9614b0fe8ab4b2836b3990e84a91c70816cf66ee38dee9ac`. Implementação local v1.0.1 distinta, não disponível para inspeção nesta rodada. |
| Site | Branch `publicacao-sei-rio`, `site/index.html` blob `ff6f25286e8a8d7c497901eaa614149c57ff40b6` ainda aponta para 1.4.4; `site/README.md` ainda descreve 1.4.3; `site/privacidade.html` não localizado. Corrigir metadados e download de modo coordenado, após confirmação da versão efetivamente servida. Não afirme HTTP 404 ou 200 atual sem testar a URL pública; nesta rodada houve leitura do fonte, não requisição HTTP ao site. |
| Homologação | Não há evidência suficiente de aceite institucional integral de versão identificada do Plus ou do Login remoto. Testes sintéticos e execução da extensão instalada em Chromium não equivalem à sessão institucional. |

A tabela preserva as evidências da revisão externa. Os fechamentos posteriores e o [índice de continuidade](README.md) registram o resultado da integração e da publicação das versões seguintes. Ao retomar, reler HEAD, PRs, registros e releases; se outro agente já tiver resolvido um achado, confirmar a evidência e fechar o item, sem repetir trabalho.

## B. Achados — classificação, correção e testes de aceitação

Classificação: **C** = condição comprovada no código/metadados atuais; **R** = risco plausível, consequência ainda não reproduzida independentemente; **V** = hipótese/afirmação externa que precisa de evidência; **S** = informação superada; **D** = decisão de escopo/produto. P0 = segurança/integridade que impede distribuição ampla ou ação real; P1 = alta prioridade de engenharia; P2 = melhoria subsequente. Uma condição C não significa que toda consequência R já tenha ocorrido em produção.

### EXT-01 — Paridade residual de compilação (C/R, P1)

**Procedente.** [rebuild.py](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/e2d9a2b25e255169adc104d46ff9bd43bbcd9ee5/essencial/rebuild.py) enumera 14 módulos; [assemble.py](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/e2d9a2b25e255169adc104d46ff9bd43bbcd9ee5/essencial/assemble.py) possui lista explícita de saídas e cópias adicionais. A CI garante paridade das 37 saídas selecionadas, não de todos os artefatos potencialmente afetados. As 28 suítes testadas não são sinônimo de 28 bundles ou 28 módulos que precisem de cópia direta. O inventário Git inclui também builds compartilhados e saídas múltiplas; contar o grafo real, não extrapolar proporção a partir de 14/28.

Conferência independente de imports no commit municipal:
- `processo/src/pagina/main.ts` e `processo/src/capa/main.ts` importam `@comum/armazenamento/area`; `processo/build.mjs` gera `js/init_processo_arvore.js` e `js/init_processo_capa.js`.
- `acoes-lote/src/app/main.ts`, `documentos-lote/src/app/main.ts`, `processos-lote/src/app/main.ts` e `link-permanente/src/app/main.ts` importam `areaChrome` e `acompanharTemaDoPainel` de `sei-comum`.
- `comparador-documentos/src/app/main.ts` importa `acompanharTemaDoPainel` e `aplicarTemaDoContexto`. A classificação original de impacto médio é razoável.
- `editor` e `anotacoes-controle` (impacto menor segundo o relatório) e os quatro módulos classificados como impacto zero (`menu-suspenso`, `modelo-limpo`, `pesquisa-rapida`, `tabela-colunas`) ainda requerem confirmação transitiva. Não tratá-los como definitivamente isentos. Auditar também `sei-nucleo` e seu bundle próprio quando efetivamente referenciado.

**Correção:** fechar a paridade dos seis módulos prioritários, mas não copiar todos os bundles sem análise. Comparar fonte municipal, base ZIP com hash verificado, saídas recompiladas, customizações legadas e arquivos efetivamente distribuídos. Preservar referências no manifesto, CSS, HTML, chunks, workers e overlays. Implantar inventário único de build/montagem, derivado ou validado por metadados do bundler (inputs/outputs e dependências transitivas); registrar exclusões explícitas justificadas. Validar a totalidade do conjunto antes de trocar arquivos. Evitar listas manuais concorrentes e proteger patches legados com âncoras verificadas.

**Aceite:** matriz módulo → entradas → dependências alteradas → saídas → arquivo no ZIP → hash/diff → teste; nenhuma saída afetada sem explicação. Teste negativo que altera componente compartilhado e confirma que a CI falha se omitir uma saída dependente. Comparar hashes antes/depois da extração, exceto transformação pós-build explicitamente documentada, com verificação do resultado esperado. Exercitar árvore, capa, ações/documentos/processos em lote, link permanente e comparador em temas claros/escuros/personalizados, preservando comportamento e configurações. Não afirmar que todos os bytes do ZIP estão desatualizados: esta rodada confirmou fontes, contrato de montagem e logs, não baixou/recompilou independentemente todos os binários.

### EXT-02 — Invalidação de contexto em listeners de tema (C/R, P1)

**Confirmado no código.** [painel.ts](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/e2d9a2b25e255169adc104d46ff9bd43bbcd9ee5/sei-comum/src/tema/painel.ts#L128-L150) chama `chrome.storage.onChanged.addListener` e `removeListener` diretamente (linhas 137–138); [area.ts](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/e2d9a2b25e255169adc104d46ff9bd43bbcd9ee5/sei-comum/src/armazenamento/area.ts) já trata falhas de registro/remoção. A lista de desligadores em `acompanharTemaEstilo2` também pode interromper a restauração se um deles lançar erro.

**Correção:** reutilizar contrato seguro de inscrição/desinscrição, tratar seletivamente contexto invalidado e não engolir indiscriminadamente defeitos reais; assegurar cleanup idempotente, restauração do DOM/tokens e tratamento das promessas pendentes. Inventariar usos diretos de storage e listeners em módulos de página, MV3, iframes e overlays; evitar reescrita indiscriminada. Recompilar todos os dependentes identificados em EXT-01.

**Aceite:** simular exceção no registro, na remoção e leitura rejeitada; atualizar/desativar extensão com aba aberta; chamar cleanup duas vezes; garantir que outros desligadores e restauração são executados, não há exceções não tratadas nem duplicação de listeners, preferência não se perde; validar reconexão em navegação nova. Testes normais precisam continuar detectando falhas inesperadas. A ocorrência em produção ainda não foi reproduzida nesta revisão.

### EXT-03 — BFCache e canal agente-vivo (C/R, P1/P2)

**Procedente.** O [background.js da base municipal](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/v3.9.5-rio.1/dist/background.js) remove a porta da lista sem ler `runtime.lastError`. O [commit upstream 584095bb40f48ea017ebd801653f7370c27d1c95](https://github.com/SEI-Pro/sei-pro/commit/584095bb40f48ea017ebd801653f7370c27d1c95) acrescenta `void browser.runtime.lastError;` nesse callback; contém também alterações não relacionadas. A montagem municipal modifica outras partes do background, mas não esse callback. Não importar o commit inteiro. Ler o erro pode suprimir aviso de API não consumido; não é garantia de resolver todos os problemas de BFCache.

**Aceite:** desconexão normal e por navegação/restauração, duas portas independentes, reinicialização do service worker, nenhuma porta antiga na lista, nenhum aviso inesperado, alarmes e notificações continuam corretos; não disparar rotinas de IA ou ações institucionais durante o teste. Usar fixture controlada e, se possível, navegação real com BFCache.

### EXT-04 — Modelo Gemini e outros provedores (C/V, P1/P2)

**Confirmado:** [provedor.ts](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/e2d9a2b25e255169adc104d46ff9bd43bbcd9ee5/agente-ia/src/motor/provedor.ts#L187-L212) tem `gemini-4-hydrogen` como padrão; `test_essencial.py` exige a string no bundle. A análise externa não comprova sua disponibilidade, mas ausência de prova pública não permite declarar o modelo inexistente. Não trocar automaticamente por `gemini-2.5-flash` nem assumir que outro identificador está disponível para toda conta.

**Nuance importante:** [listarModelos](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/e2d9a2b25e255169adc104d46ff9bd43bbcd9ee5/agente-ia/src/motor/provedor.ts#L665-L700) já consulta `/models` e filtra modelos. Não reimplementar o catálogo. Auditar a chamada no seletor, a escolha inicial e a validação do modelo armazenado; verificar capacidade de conversação/tools, endpoints de cada fornecedor e catálogo específico da conta. Exibir indisponibilidade e permitir escolha explícita; sem troca silenciosa, sem ativar provedor/cobrança, sem transmitir conteúdo institucional ou registrar chaves.

**Aceite:** fixtures para catálogo vazio, modelo removido, 401/403/404/429, timeout, modelo sem ferramentas, troca de provedor e preferências antigas; validar mensagens em português e persistência da escolha. Substituir teste que cristaliza um ID arbitrário por teste comportamental, sem perder proteção contra alteração indevida. Teste de API real, se necessário, apenas com credencial autorizada do próprio usuário, consulta mínima e nenhum documento institucional; consulta documental oficial e catálogo da conta são evidências distintas.

### EXT-05 — Login local 1.0.1 e Login remoto 1.3.0 (C/V, P1)

**Correta a diferença do manifesto remoto:** [manifest.json do Login 1.3.0](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/acesso-legivel-v1.3.0/acesso-legivel/manifest.json) declara JS/CSS em `document_idle`, escopo HTTPS de login e nenhum popup/ícone próprio no manifesto. O Plus também instala overlay municipal em document_idle. A descrição do outro agente afirma que a implementação local usa `document_start`, `world: MAIN`, `maskedpwd-guard.js`, quatro PNGs, popup, permissions vazio e teste real bem-sucedido. Esses arquivos locais e evidências não foram disponibilizados nesta rodada: superioridade **não comprovada**. Versão menor/maior não determina qualidade.

**Decisão:** recuperar fonte e ZIP sanitizados da implementação local, sem caminhos identificáveis, senhas, chaves, cookies, perfil de navegador, capturas de sessão ou arquivos de ambiente; registrar hash, licença e proveniência. Comparar requisitos e diferenças com a versão publicada, incluindo eventual corrida entre o mascaramento nativo e a injeção. `MAIN` compartilha ambiente com a página: usar apenas se indispensável, com menor escopo possível, sem copiar automaticamente o guard. Não desativar proteções de autenticação, alterar desafio/CAPTCHA, evitar rate limits ou enviar formulário automaticamente. Manter máscara por padrão, mostrar senha só por ação explícita, ocultar novamente nos eventos previstos. Preservar integração com gerenciador nativo e não coletar/copiar/armazenar/transmitir credenciais. `permissions: []` não elimina o acesso ao DOM concedido por content_scripts.

**Aceite comparativo:** execução antecipada e tardia com DOM dinâmico, múltiplos formulários, login com usuário/senha salvos em perfil de teste, preenchimento e submissão nativos, ausência de duplicação da senha e do botão, teclado/foco, Caps Lock, temporização de ocultação, retorno ao campo, recarga, aba oculta, autenticação alternativa e CAPTCHA inalterados; escopo negativo fora do login; nenhuma rede indevida/armazenamento/log de segredo; coexistência (ou aviso de não instalar duas extensões), atualização e desativação. Testar Chrome real autorizado com dados fictícios ou conta de homologação, sem capturar valores. O popup é opcional; só incluir se tiver utilidade real. Só então escolher adaptar/reimplementar/unificar o Login e portar a parte validada ao Plus, em candidato separado.

### EXT-06 — Hosts, permissões, IA, finalidade e privacidade (C/R, P0 antes da loja)

**Procedente, com correção de métrica.** No [manifesto da base municipal](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/v3.9.5-rio.1/dist/manifest.json) constam 31 grupos, 444 entradas de matches (105 padrões únicos), três origens amplas nos recursos acessíveis e 224 recursos no grupo original; `assemble.py` acrescenta grupos/recursos municipais e não reduz os domínios legados. Os números 38/454/113 do relatório dizem respeito ao artefato montado, não foram recontados neste ZIP nesta sessão. A base declara storage, sidePanel, alarms e opcionais notifications/downloads; a montagem acrescenta idle. Também há optional_host_permissions `https://*/*`, localhost e 127.0.0.1. Distinguir acesso de script à página de permissões para comunicação explícita de um provedor escolhido.

**Correção:** inventariar cada content_script (ações, frame, run_at, mundo, matches/excludes/globs), cada web_accessible_resource e permissão, suas chamadas e finalidade. Restringir injeção municipal ao HTTPS de `prefeitura.sei.rio` com caminhos necessários, preservar filtros por ação, excluir login dos módulos que não precisam dele. Não reduzir todos os matches a um único curinga que faça scripts especializados rodarem em toda página. Revisar host opcional dos provedores: pedir origem exata no momento de uso, impedir acesso desnecessário, tratar permissões revogadas e endpoints personalizados/locais com controles claros. Não enviar dados de processo, documentos ou credenciais a provedores sem autorização institucional aplicável e consentimento específico; avaliar IA separadamente se a finalidade única da loja não comportar seu escopo. Não alegar que a versão é aprovada institucionalmente.

Inventariar fluxos reais de storage local/sync, preferências, histórico, documentos, chave de API, rotinas/agente, logs e chamadas de rede. Política de privacidade deve corresponder ao pacote realmente distribuído e identificar finalidade, categorias, terceiros, transferência, retenção, controles, exclusão e contato. Não presumir que chaves são armazenadas de determinada forma sem leitura. Não afirmar ausência de coleta de dados com base apenas no manifesto ou no site estático. Verificar regras institucionais e LGPD antes de habilitar envio externo. Auditar código remoto/dinâmico, CSP, origem de bibliotecas, vulnerabilidades e avisos de licenças; esses são riscos adicionais de loja a examinar, não falhas já confirmadas. Manter solução de IA sem ampliação não autorizada.

**Aceite:** manifest diff e mapa de permissões revisados; teste negativo em origens externas e frames indevidos; login, grade, árvore, editor, PDF, modais, comparador, seleção e lote com escopo reduzido; pedido e revogação de acesso de IA em fixture; monitoramento de rede com dados sintéticos; nenhuma transferência não declarada. Publicar política efetivamente acessível, consistente com formulário da loja e comportamento observado; não usar capturas de processos reais.

### EXT-07 — Marca, materiais e requisitos Chrome Web Store (C/V/D, P1)

**Procedentes:** nomes atuais Essencial/SEI Pro e ação do manifesto não correspondem plenamente a Login/Plus; a base tem `options_page` e `options_ui` para a mesma página. Padronizar identidade comercial sem apagar créditos e licença AGPL-3.0, verificar marca e não sugerir vínculo oficial com Prefeitura ou SEI Pro. Consolidar opções após testar todos os atalhos. Preparar PNGs de ícone e materiais de listagem a partir da identidade aprovada; screenshots reais/sintéticos fiéis ao produto, sem dados pessoais. A descrição curta do manifesto deve obedecer ao limite de 132 caracteres; os alegados 148 caracteres do Login local precisam ser conferidos no arquivo. `minimum_chrome_version` é opcional como chave, mas recomendável quando recursos exigem versão mínima; determinar a versão efetivamente necessária no conjunto de APIs e testar, não adotar 111 cegamente. Screenshot 1280×800 é preferível, mas 640×400 também é aceito; popup não é requisito universal. `CHROMEWEBSTORE.md` é documentação útil do projeto, não arquivo obrigatório imposto pelo Google. Não prometer prazo de 1–3 dias: depende de análise da loja. Uma listagem com ícones e screenshots corretos não garante aprovação.

**Aceite:** validar schema do manifesto e limite da descrição; ícones renderizados nas dimensões necessárias; URLs da página e privacidade acessíveis; screenshots nos formatos aceitos; descrição leiga separada de justificativa de cada permissão; declarações verdadeiras, finalidade única definida, conta de desenvolvedor e verificação em duas etapas prontas. Submissão e aprovação são etapas separadas, não declaradas realizadas. Preparar Login primeiro se a avaliação EXT-05/06 for aprovada; não trocar o instalador só para acelerar a loja.

### EXT-08 — Aba automática, opções e notas de release (C/D, P2)

[assemble.py](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/e2d9a2b25e255169adc104d46ff9bd43bbcd9ee5/essencial/assemble.py#L294-L311) substitui o destino do onInstalled por releases/latest quando instalação ou preferência de ocultar atualizações não está marcada. O relatório exagera ao dizer que abre em *toda* atualização: a condição considera a preferência. Ainda assim, é intrusivo por padrão. Preferir boas-vindas só na primeira instalação se útil, changelog acionado pelo usuário ou aviso discreto e dispensável. Não alterar ID da extensão, dados locais ou compatibilidade de opções sem plano de migração. `essencial/README.md` na release estável 1.4.5 ainda usa “Candidata” e diz que validação técnica está pendente: corrigir texto na próxima versão e registros atuais; preservar artefatos históricos e separar homologação institucional de validação automatizada.

**Aceite:** instalar, atualizar, reiniciar, alterar preferência; nenhum tab inesperado em update; atalhos das opções continuam funcionais; nomes, descrições, links e notas de release coincidem com produto e estágio real.

### EXT-09 — Evolução seletiva upstream (D, P2)

A diretriz do usuário permanece: base municipal validada é canônica, não atualizar todo o núcleo 3.9.6. Impressão e quebra dos rótulos do menu foram entregues na 1.4.5. As correções de ações em lote da PR #8 foram integradas, validadas e publicadas na [1.4.6](SEI_RIO_EVOLUCAO_SELETIVA_3_9_6_LOTE_2.md#fechamento-da-publicação--04122026). Retome esses pontos se surgir uma regressão reproduzível.

Priorizar DOCX local e fiel (tabelas/mesclagem, listas/numeração, estilos, imagens, acentos, cabeçalhos, PDF/HTML originais preservados); menu contextual SEI 5, ferramentas de tabelas e bloqueio de células, compressão de imagens sem degradação repetida, remoção de marca d'água em documentos editáveis quando autorizada, aviso de filtro paginado. Avaliar minibarra e ícones com nosso editor antes de portar. Para cada item comparar comportamento e dependências do upstream com a base municipal; escolher incorporar, adaptar, reimplementar ou rejeitar. Não copiar `documentos.ts` da 3.9.6 integralmente (regressões de contraste já documentadas acima). Google Docs, módulo de servidor e IA de servidor ficam fora. Preservar conteúdo, assinaturas, permissões e fluxo nativo; testes de escrita e envio em lote somente em ambiente de teste/dados fictícios, não em processos reais de trabalho.

**Aceite:** suites de módulos e testes da extensão empacotada; DOCX aberto/renderizado e conteúdo conferido, sem alterar original; testes de falhas parciais, cancelamento e deduplicação nas operações em lote; contraste WCAG 2.1 AA (texto normal >=4,5:1; elementos não textuais essenciais >=3:1) e 351 combinações anteriores sem regressão, ampliar cobertura de novos controles, foco, estados ativos/inativos, teclado, temas, escala e textos longos. Manter overlays municipais, licenças, segurança MV3 e política de rede.

## C. Ordem executiva e dependências

1. **Publicações técnicas concluídas.** A [1.4.6](SEI_RIO_EVOLUCAO_SELETIVA_3_9_6_LOTE_2.md#fechamento-da-publicação--04122026) fechou as correções de lote. A [1.4.7](#publicação-estável-da-147) tratou EXT-01 a EXT-03. A [1.4.8](#publicação-estável-da-148) fechou EXT-04 e a regressão de contraste em Projetos.
2. **Homologação da 1.4.8.** Conferir os temas e os fluxos da [matriz de campo](#matriz-de-homologação-de-campo-registro-por-cenário) no perfil autorizado. Registrar discrepâncias por versão e corrigir aquelas que forem reproduzidas.
3. **Login e distribuição.** EXT-05 continua em trilha própria. EXT-06, EXT-07 e EXT-08 documentam o trabalho de permissões, privacidade e materiais necessário para avaliar distribuição em lojas. O [índice](README.md#registros-e-canais-públicos) aponta para os canais de download e as versões atuais.
4. **Melhorias úteis.** O [roteiro de desenvolvimento](README.md#roteiro-de-desenvolvimento) ordena as propostas a partir do valor no uso diário. As alterações serão avaliadas em lotes pequenos, com os critérios de aceitação detalhados em EXT-09.

### Item 2 — manutenção estrutural (EXT-01 a EXT-03)

A [publicação e a integridade da 1.4.6](SEI_RIO_EVOLUCAO_SELETIVA_3_9_6_LOTE_2.md#fechamento-da-publicação--04122026) encerraram o item 1. A manutenção parte da tag `v3.9.5-rio.essencial-1.4.6` (`e8c7730ced203817341d986ae3213e69fc9968da`) e do registro `107ef36dbee148394785721242fb951acd4a628f` na branch estável. A manutenção usa a versão 1.4.7, manifesto 3.9.5.9.

**EXT-01.** A comparação entre as saídas recompiladas e os ZIPs da base e da 1.4.6 confirmou 23 arquivos nos seis módulos prioritários. Antes das correções de tema, 17 diferiam do pacote publicado e seis já coincidiam.

| Módulo | Saídas recompiladas | Divergências iniciais na 1.4.6 |
|---|---|---:|
| Processo | `js/init_processo_arvore.js`, `js/init_processo_capa.js` | 2 |
| Ações em Lote | `js/init_acoes_lote.js`, `js/acoes-lote/app.js`, `html/acoes-lote.html`, `css/acoes-lote.css` | 3 |
| Documentos em Lote | `js/init_documentos_lote.js`, `js/documentos-lote/app.js`, `html/documentos-lote.html`, `css/documentos-lote.css` | 3 |
| Processos em Lote | `js/init_processos_lote.js`, `js/processos-lote/app.js`, `html/processos-lote.html`, `css/processos-lote.css` | 3 |
| Link Permanente | `js/init_link_permanente.js`, `js/link-permanente/app.js`, `html/link-permanente.html`, `css/link-permanente.css` | 3 |
| Comparador | `js/init_comparador.js`, `js/comparador/app.js`, `js/comparador/worker.js`, `html/comparador-documentos.html`, `css/comparador-documentos.css` | 3 |

O inventário gerado em `build/municipal/inventario-build.json` liga cada módulo às entradas transitivas registradas pelo esbuild, às saídas efetivas e aos respectivos SHA-256. HTML, CSS copiado e arquivos de workers e bibliotecas também entram na conferência pelo conteúdo. A montagem e a CI conferem 175 saídas, incluindo arquivos antes agrupados por diretório, e rejeitam uma saída ausente ou com bytes antigos. A base conserva três divergências pré-existentes do editor, Modelo Limpo e IIFE do núcleo, com justificativa e hash recompilado em `essencial/build-exclusions.json`. Se o hash mudar, a esteira exige revisão da exclusão. O inventário confirmou as dependências de `area.ts` nas duas entradas do Processo e de `painel.ts` nos cinco apps prioritários.

**EXT-02.** O adaptador de armazenamento, os painéis e a aparência reaproveitam a mesma gestão de listeners. A limpeza restaura atributos e tokens, cancela o retorno assíncrono de um tema anterior e expõe falhas inesperadas. As regressões cobrem inscrição e leitura invalidadas, remoção repetida, restauração mesmo quando a retirada do listener falha e respostas que chegam depois de nova escolha de tema.

**EXT-03.** O patch municipal lê `runtime.lastError` na desconexão da porta `agente-vivo`, seguindo a alteração pontual do [upstream](https://github.com/SEI-Pro/sei-pro/commit/584095bb40f48ea017ebd801653f7370c27d1c95). O painel encerra o canal ao sair da página, reabre no retorno do BFCache ou ao ganhar foco depois de perder a conexão e ignora mensagens de portas antigas. A suíte usa duas portas reais da extensão instalada e eventos de navegação controlados. A [documentação do Chrome](https://developer.chrome.com/blog/bfcache-extension-messaging-changes) descreve o fechamento do canal no BFCache.

#### Publicação estável da 1.4.7

O usuário autorizou a publicação no GitHub. A [PR #9](https://github.com/WilsonMPeixoto-2/SEIRIO/pull/9) foi integrada à branch `sei-rio-essencial-1-4` no commit `b4ed75ada7365332e6288d9c59977a9b44d0ef5e`. A árvore do commit integrado é idêntica à do HEAD `5ca6c7607660185bbd568ab01699a0b6fc7f5f9e`, aprovado nas execuções [de push](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/47459020640) e [do PR](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/47459076024).

A [execução da branch estável](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/47460481313) concluiu os trabalhos de validação e publicação. A [release pública 1.4.7](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/v3.9.5-rio.essencial-1.4.7) foi publicada em 04/12/2026 às 22h24 (Brasília). A tag aponta para o commit integrado.

| Verificação da versão estável | Resultado |
|---|---:|
| Testes de regressão | 25/25 |
| Testes com a extensão instalada no Chromium | 9/9 |
| Suítes dos módulos e verificação de tipos | 28/28 |
| Combinações de contraste | 351/351 |
| Saídas recompiladas com paridade no ZIP | 175/175 |

Os dois ZIPs públicos passaram na conferência de SHA-256 e de integridade dos arquivos compactados. O SHA-256 do instalador é `6b6d0a6f90dcd52eb4fa9aad4382712e7090413ccc2be52adb2a5a78543f9fff`, igual ao das duas execuções da candidata. O ZIP de código-fonte e testes tem SHA-256 `12ac908551faa49565beef541271c3db379a614683a4f3a9f67e7369b6ab403b`.

A reconexão foi validada com duas portas reais e eventos de retorno controlados. A confirmação em navegação real com BFCache e a homologação em sessão no SEI.Rio permanecem pendentes.

**Estado da 1.4.7 antes do EXT-04.** O seletor já consulta `listarModelos` e mantém a opção salva com o rótulo “(atual)” quando ela está ausente do catálogo. Conferir a escolha inicial, a indicação de indisponibilidade e a persistência da opção escolhida com os cenários previstos no roteiro. [Seletor no commit publicado](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/b4ed75ada7365332e6288d9c59977a9b44d0ef5e/agente-ia/src/painel/main.ts#L1224).

### Matriz de homologação de campo (registro por cenário)

Identificar versão/manifesto/hash, Chrome e política do perfil, tipo de sessão, SEI 5.0.5 ou versão efetivamente observada, tema/paleta e estado inicial. Usar perfil de teste sempre que possível. Para cada cenário: esperado, observado, evidência sanitizada, sucesso/falha/impedido e próximo passo. Cobertura mínima: login/gerenciador (sem revelar credenciais), menu e pesquisa, Grade e Projetos, seleção/ações em lote sem envio real, Favoritos/Histórico/Demandas, capa/árvore, PDF, editor em documento de teste, impressão nos dois temas, persistência de configurações e atualização/retorno. Tratar aceite humano de aparência e acessibilidade separadamente dos testes automáticos. Não registrar URLs assinadas de sessão, identificadores de processos, dados pessoais, documentos ou segredos.

## D. Referências oficiais e limites desta revisão

- [Políticas Chrome Web Store](https://developer.chrome.com/docs/webstore/program-policies) e [políticas detalhadas](https://developer.chrome.com/docs/webstore/program-policies/policies): minimização, finalidade, transparência e tratamento seguro dos dados; [requisitos da listagem](https://developer.chrome.com/docs/webstore/program-policies/listing-requirements).
- [Scripts de conteúdo e mundos de execução](https://developer.chrome.com/docs/extensions/reference/manifest/content-scripts): riscos de MAIN e escopo de injeção; [minimum_chrome_version](https://developer.chrome.com/docs/extensions/reference/manifest/minimum-chrome-version): campo opcional; [imagens da loja](https://developer.chrome.com/docs/webstore/images): formatos 1280×800/640×400; [processo de revisão](https://developer.chrome.com/docs/webstore/review-process): prazo variável, escrutínio maior para permissões amplas.
- Código municipal e upstream vinculados aos commits/tags indicados; resultados dos runs acima lidos diretamente dos logs oficiais. Não baixamos/recompilamos todos os ZIPs nesta rodada, nem examinamos a pasta local, não efetuamos teste em sessão institucional, consulta de API com chave real ou submissão à loja. O relatório externo é insumo qualificado, não substitui evidência atual. Não publicar dados de sessão no GitHub.
- Runbook existente em `.agents/skills/sei-rio-essencial-dev/SKILL.md` e diretriz da manutenção 1.4.4 permanecem aplicáveis; a PR #8 já propõe reforço do runbook. Ao reconciliar a PR #8, preservar este registro remoto, sem sobrescrever alterações de outros agentes. Não declarar itens EXT concluídos sem evidências e registrar o novo SHA, teste, situação de integração, publicação e aceite.

**Limite da autorização desta rodada:** revisão crítica e registro remoto. As correções são escopo de continuidade a executar em alterações separadas, não foram implementadas por este parecer. A gravação exclusivamente em docs não deve disparar a esteira de push, conforme paths-ignore de validate-essencial.yml. Nenhum executável ou tag foi alterado.

## EXT-04 — Catálogo e escolha do modelo na 1.4.8

A manutenção parte da 1.4.7 publicada e do registro `364ec7d607f4e646f3eb045c66062c9edde2c0f4`. A seleção usava a primeira opção do HTML quando a escolha inicial estava vazia. O auxiliar voltava ao valor salvo a cada atualização da lista. Na troca de provedor, o campo de chave podia conservar a credencial do anterior.

A 1.4.8 reutiliza o catálogo existente. O formulário exige escolha explícita, identifica um modelo salvo ausente, preserva a seleção auxiliar durante a atualização e descarta respostas de consultas ultrapassadas. Cada destino recebe sua própria credencial. A modalidade de endereço compatível mantém a digitação manual. A verificação de metadados tem prazo e explica erros de autorização, endereço e cota. A alteração usa as permissões do manifesto anterior. O Chrome identifica esta versão como 3.9.5.10.

O Google documenta o identificador `gemini-4-hydrogen`, as chamadas de ferramentas e a oferta gratuita de entrada e saída padrão para projetos elegíveis. O seletor usa o catálogo da chave informada. Esse catálogo não identifica a faixa de cobrança, e a disponibilidade ou a cota de uma conta específica requer consulta no AI Studio. Na camada gratuita, o fornecedor informa que pode usar o conteúdo para aperfeiçoar produtos. [Modelo](https://ai.google.dev/gemini-api/docs/models/gemini-4-hydrogen) · [Compatibilidade OpenAI](https://ai.google.dev/gemini-api/docs/openai) · [Preços](https://ai.google.dev/gemini-api/docs/pricing#gemini-4-hydrogen) · [Limites](https://ai.google.dev/gemini-api/docs/rate-limits)

### Evidência local

- A suíte do agente passou em 1.883 verificações e no TypeScript. Cobriu catálogo vazio, capacidade de ferramentas informada ou desconhecida, HTTP 401/403/404/429 e expiração.
- As 175 saídas recompiladas foram verificadas na montagem. As 25 regressões passaram sobre o ZIP extraído. O cenário do painel em Chromium Headless Shell, com APIs do navegador e do fornecedor simuladas, confirmou seleção inicial vazia, persistência da escolha principal e auxiliar, catálogo alterado, bloqueio de substituição implícita, cota e resposta tardia após troca de provedor.
- O cenário também integra a suíte de instalação Manifest V3 da CI. O Chromium completo local encontrou bloqueio de socket na inicialização. A homologação no perfil da Prefeitura e a disponibilidade de um modelo para uma chave real continuam em aberto. Os ensaios usaram dados fictícios.
- [Painel renderizado com modelo ausente](evidencias-1-4-8/catalogo.png). A seção EXT-05 mantém o roteiro para comparar o Login publicado com os arquivos sanitizados da implementação local 1.0.1.

### Publicação estável da 1.4.8

O [PR #10](https://github.com/WilsonMPeixoto-2/SEIRIO/pull/10) integrou a configuração do Assistente no commit `2e73b52804f6b7a30e9b62b54235b59e3871c3a7`. O cenário do catálogo passou na [primeira execução estável](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/47464808140). A publicação ficou bloqueada porque o contraste do botão Remover em Projetos caiu abaixo de 4,5:1 ao desativar o Estilo Avançado e alternar o tema.

A reprodução no Chromium mediu cerca de 1,33:1 durante a transição. O [PR #11](https://github.com/WilsonMPeixoto-2/SEIRIO/pull/11) aplicou as cores de texto e fundo juntas no botão e reforçou o teste existente. O contraste na reprodução teve mínimo arredondado de 4,94:1. As execuções [da branch candidata](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/47468389665) e [da PR](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/47468402026) aprovaram a mesma árvore integrada no commit `9ce9df7d2ee95249ee7b7a427635b1ac338b9718`.

A [execução estável](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/47468957028) aprovou e publicou a [1.4.8](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/v3.9.5-rio.essencial-1.4.8) em 04/12/2026 às 23h46 (Brasília), com a tag no commit integrado.

| Verificação do instalador | Resultado |
| --- | ---: |
| Testes de regressão | 25/25 |
| Testes com a extensão instalada no Chromium | 10/10 |
| Suítes dos módulos e verificação de tipos | 28/28 |
| Verificações do Assistente | 1.883 aprovadas |
| Combinações de contraste | 351/351 |
| Saídas recompiladas com paridade no ZIP | 175/175 |

Os dois ZIPs públicos foram baixados e conferidos por SHA-256 e integridade. O SHA-256 do instalador é `77613977c8afe30cb28ae2dbba2e4e7ed49e47e025ca90faae65e84ebc2dece5`. O SHA-256 do ZIP de código-fonte e testes é `ba3580189cf4f7571bb09a0fa1d14531e9269eeb6a3d7ca44ee35f0978e4fc84`. O manifesto do instalador identifica a extensão como 3.9.5.10. A homologação no perfil da Prefeitura e a consulta do catálogo com uma chave real seguem pendentes.

### Escopo do ciclo 1.4

As correções de contraste e legibilidade e a configuração inicial do Assistente foram validadas para este ciclo. A etapa de campo continua aberta, conforme o [índice de continuidade](README.md#homologação-em-campo). A paridade de compilação já resolveu divergências entre as fontes e o que era entregue no ZIP. Menu, impressão e correções de lote foram incorporados em versões anteriores.

O comparativo do Login, a distribuição em lojas e as novas funcionalidades seguem como frentes próprias do roteiro. Para novas correções visuais, testar o cenário afetado durante a edição e aplicar a validação completa já existente quando houver um pacote para distribuir.

### Comparação de contraste com o SEI Pro 3.9.6 em 05/12/2026

A [1.4.8](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/v3.9.5-rio.essencial-1.4.8) aprovou as 351 combinações da matriz no [run 47468957028](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/47468957028). O menor contraste de texto na matriz foi 5,0099:1. A cobertura inclui menu do SEI 5, linhas selecionadas e marcadas, abas, campos, editor e árvore. O painel de Projetos tem teste adicional no Chromium com a extensão instalada.

A comparação direta usou o CSS de Projetos e o script de estilo retirados dos ZIPs públicos da 1.4.8 e do [SEI Pro 3.9.6](https://github.com/SEI-Pro/sei-pro/releases/tag/v3.9.6), com páginas sintéticas no Chromium. As duas medições abaixo usam o limiar de 4,5:1 para texto normal.

| Cenário no tema escuro | SEI Pro 3.9.6 | SEI.RIO Essencial 1.4.8 |
| --- | ---: | ---: |
| Botão de remoção em Projetos | 2,49:1 | 7,34:1 |
| Trecho de documento com texto e fundo coloridos | 3,91:1 | 5,06:1 |

Na 1.4.8, o botão ficou acima de 4,5:1 durante toda a troca de tema na reprodução. No cenário de documento, **Ver original** recuperou a página branca e as cores de autoria. A base de Estilo Avançado é compartilhada com o SEI Pro original. A [quebra de rótulos do menu](https://github.com/SEI-Pro/sei-pro/commit/df30125dc) e a [impressão com cores originais](https://github.com/SEI-Pro/sei-pro/commit/bf75f425c) já foram aproveitadas na 1.4.5. A [comparação da 3.9.6 com a branch oficial](https://github.com/SEI-Pro/sei-pro/compare/v3.9.6...bf28265eb3edec3d443c3913bfef21b98af58c33) abrange também os cinco commits posteriores à release no momento desta revisão. A homologação na sessão institucional segue pendente.


## Triagem de correções disponíveis no SEI Pro 3.9.7 — 05/12/2026

**Escopo autorizado:** investigar as soluções já publicadas pelo upstream antes de implementar correções municipais. Não atribuir culpa pela origem dos defeitos, não repetir trabalho concluído, não substituir integralmente a base municipal, não publicar nova extensão nesta etapa.

**Referências imutáveis:** upstream [v3.9.7](https://github.com/SEI-Pro/sei-pro/releases/tag/v3.9.7), commit `e4129e83329c5db2d4f2592a6f2db6a2348e8c4b`, publicado em 05/12/2026 00:12 BRT; Plus 1.4.9, commit `d7f344ae26427a6bf182946d0ecd9035004c5605`; branch estável municipal na consulta `2ef9e8ed3f1737fe4e48335601af500e979ccedb`. Upstream master coincidia com v3.9.7. Comparação de árvores Git completas, sem truncamento: 156 commits, 402 caminhos alterados/adicionados/removidos desde v3.9.5. A API convencional de compare retornava somente 300 arquivos. Foram examinados fontes, patches, inventário e testes pertinentes, não reexecutadas as suítes nem auditados todos os binários. 

### Decisão de reaproveitamento

| Frente | Evidência upstream | Decisão / critério |
| --- | --- | --- |
| Configurações e segurança das credenciais, importação/exportação, sincronização do Assistente e MCP | v3.9.7 ainda mantém os fluxos legados e os contratos de armazenamento/sincronização apontados nas auditorias. O modo módulo do órgão não corrige o modo extensão. | Correção própria prioritária. Aproveitar o contrato mais restritivo existente em `agente-ia/src/arquivo/envelope.ts`, adaptado à sincronização por navegador e à identidade do endpoint, sem incorporar o módulo PHP. Verificar migração e backups com dados fictícios. |
| Editor de imagens / Filerobot | [a1f1a7ae](https://github.com/SEI-Pro/sei-pro/commit/a1f1a7ae2d6db73dde8ca61543e6ca23cfdcbb46) restaura biblioteca oficial, desliga traduções remotas por configuração e corrige charset no carregador. O recurso municipal é legado (`dist/js/modules/editor/image-editor.js`), não a implementação TS nova. | Portar conjuntamente biblioteca oficial, opção e carregador; testar abertura, recorte, salvar, cancelar e ausência de conexões externas. Não afirmar que a biblioteca municipal atualmente realiza essas conexões sem teste. |
| Compressão de imagens | [89dcb2f0](https://github.com/SEI-Pro/sei-pro/commit/89dcb2f01c62144c7e6a4881d502c8abd1200278) codifica uma vez, preserva proporção/resolução e restringe recompressão. O legado municipal conserva caminhos anteriores. | Adaptar algoritmo e testes ao módulo legado CK4/CK5; preservar o original quando vantajoso, conferir fontes e gravação/undo. |
| Bibliotecas | Os 11 arquivos listados em `UPSTREAM_3_9_7_LIBS` de assemble.py têm blobs idênticos aos da v3.9.7. [Inventário original](https://github.com/SEI-Pro/sei-pro/blob/e4129e83329c5db2d4f2592a6f2db6a2348e8c4b/docs/bibliotecas-terceiros.md). | Não repetir importações; avaliar Chosen + ChosenImage oficiais conjuntamente, Filerobot e remoção do modalLink redundante ([b50a76bd](https://github.com/SEI-Pro/sei-pro/commit/b50a76bd62165d04abe280307e61ba862d2d0434)). Testar dependências e modais nativos. |
| jQuery | [331df0d0](https://github.com/SEI-Pro/sei-pro/commit/331df0d0c3c1f3e503916698c134cde0578617a4), [239a2d45](https://github.com/SEI-Pro/sei-pro/commit/239a2d45daf674b71d44c416a7a17fcfd1103653). | Avaliar preservação de plugins e ordem de carga somente se relevantes ao SEI.Rio 5.0.5; não rebaixar nosso jQuery 4.1.0/Migrate/tablesorter nem importar suporte SEI 3 e modo servidor. |
| Impressão, menu lateral, seleção/envio em lote, nome na árvore e BFCache | Correções 3.9.6 já tratadas nas edições 1.4.5–1.4.7. | Preservar implementações municipais e testes. Não refazer sem nova evidência. Aviso de novidades duplicado: patch `d163b408` já consta de assemble.py na 1.4.9; a supressão ampla de modal ainda exige teste de escopo. |
| Login | v3.9.7 oferece Estilo Avançado na tela de login, não resolve o ciclo de vida do overlay municipal. | Não importar estilo upstream; testar/reproduzir cenários de substituição de DOM e corrigir módulo compartilhado dos dois produtos. |
| DOCX local | `exportar-documento/src/exportar.ts`, `sanitizar.ts` e `tests/verificar.ts` da v3.9.7 contêm sanitização, geração de DOCX e testes com XML do arquivo gerado. | Reaproveitar apenas caminho DOCX em lote futuro autorizado. Excluir Google Docs; revisar imagens/URLs e manter cores de autoria e escopo de rede. |
| Editor de tabelas / minibarra | [357833ec](https://github.com/SEI-Pro/sei-pro/commit/357833ec1267a57e8cb7156a9ae70a83d092af24), [07fb22c8](https://github.com/SEI-Pro/sei-pro/commit/07fb22c8c945f182401a4307e8d284df3f30228e). | Candidatos a lote posterior, sem ampliar escopo de segurança. Bloqueio de célula previne engano, não constitui autorização. Validar CK5, undo, colagem e documentos com comentários. PRs upstream abertas #208/#209 tratam numeração do editor e ainda não são release aprovada. |
| Itens sem correção pronta identificada | As versões examinadas não resolvem integralmente consentimento/rede no modo extensão, exclusividade de rotinas, ciclo de vida do Login, recarga de atribuições, preservação de conteúdo não salvo, popup, dependências legadas e distribuição específica do SEIRIO. | Priorizar segurança/privacidade e regressões comprovadas. Desenvolver correções próprias, aproveitando componentes comuns quando possível. Não tratar ausência de patch publicado como prova de que o problema ocorre em produção. |

### Próximo passo

1. Tratar as pendências de segurança e privacidade em lotes isolados, com testes de migração e invariantes no artefato final, antes de novas funcionalidades.
2. Aproveitar as correções oficiais acima onde compatíveis; evitar substituir módulos inteiros ou repetir as onze importações já realizadas.
3. Manter o gate das 351 combinações de contraste, testes de extensão instalada, paridade de compilação e homologação de campo. Executar testes negativos com dados fictícios e rede bloqueada, sem acesso ao SEI real.
4. Separar confirmação estática do código, teste reproduzido, integração, publicação e homologação. A triagem é documental; nenhum executável foi modificado, nenhuma nova versão publicada, nenhum teste novo de execução realizado nesta rodada. Os detalhes sensíveis de segurança devem permanecer em revisão controlada até a correção.

