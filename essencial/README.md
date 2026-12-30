# SEIRIO Plus — SEI.RIO Essencial 1.5.15



Extensão completa para o SEI.Rio da Prefeitura do Rio de Janeiro (`https://prefeitura.sei.rio`), adaptação independente do SEI Pro Lab. Inclui acesso legível municipal, Grade de Processos, operações em lote, editor e árvore adaptados, ferramentas locais de PDF e Assistente de IA opcional.

## Novidades da 1.5.15 (manifesto `3.9.5.27`)

Busca inteligente multi-metadados no Assistente de IA (caixa ao vivo, favoritos, histórico, índice local passivo anti-sigiloso e pesquisa completa `#frmPesquisaProtocolo`, padrões SME-RJ `4ª CRE`/`R.A 31` e apelidos locais), descoberta de setores e pessoas sem processo aberto (`sei_buscar_referencias`, `sei_opcoes`), abertura segura (`sei_abrir`), confiabilidade operacional (PR #86) e interface mais limpa com alternador Claro/Escuro visível e cartão Pesquisar no SEI em destaque. Sem novas permissões, sem cobrança automática e sem envio automático de documentos. [Release publicada](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/v3.9.5-rio.essencial-1.5.15) · [Validação](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/52848210346) · [Notas](../docs/continuity/NOTAS_PLUS_1_5_15.md).

## Novidades da 1.5.14 (manifesto `3.9.5.26`)

Assistente de IA redesenhado para uso diário: tema claro/escuro/automático WCAG AA sincronizado com o SEI, atalho de 1 clique na barra superior do SEI, tela inicial acolhedora, 4 modelos estruturais editáveis da rotina 4ª CRE/GAD (SDP/PDDE, baixa de bens, checklist documental e despacho/nota técnica) com popover pesquisável e configurações em 2 níveis (Essencial e Opções avançadas). Sem alteração de permissões, cobrança automática ou envio automático de documentos. [Release publicada](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/v3.9.5-rio.essencial-1.5.14) · [Validação](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/52575603274) · [Notas](../docs/continuity/NOTAS_PLUS_1_5_14.md).

## Histórico da 1.5.13 (manifesto `3.9.5.25`)

Identidade visual municipal alinhada ao portal: novos ícones SEIRIO, cabeçalhos em azul-marinho e ciano, e revisão de nomes e rótulos visíveis em toda a extensão. Sem alteração de permissões, dados, formatos ou temas escolhidos pelo usuário. [Release publicada](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/v3.9.5-rio.essencial-1.5.13) · [Validação](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/52239698782) · [Auditoria de identidade](../docs/continuity/IDENTIDADE_MUNICIPAL_1_5_13.md).

## Histórico da 1.5.12 (manifesto `3.9.5.24`)

Integra Gemini fase 3, exportação DOCX local fiel a tabelas, numeração e estilos, 29 atualizações transitivas, Node 26.15.1, Chart.js 4.6.4 e Dropzone 6.3.5. Sem alteração de permissões no lote de manutenção. [Release publicada](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/v3.9.5-rio.essencial-1.5.12) · [Validação](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/52233329502).

## Histórico da 1.5.11 (manifesto `3.9.5.23`)

Manutenção de dependências do instalador: DOMPurify 3.5.2, Papa Parse 5.7.2 e @turbodocx/html-to-docx 1.25.0; 28 módulos com lockfiles atualizados e ferramentas de compilação/teste alinhadas. Sem novas permissões, alteração de tratamento de dados ou mudança no módulo de Login.

[Notas históricas da versão](../docs/continuity/NOTAS_PLUS_1_5_11.md) · [Manutenção validada no PR #62](https://github.com/WilsonMPeixoto-2/SEIRIO/pull/62) · [Release publicada](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/v3.9.5-rio.essencial-1.5.11). Homologação institucional por cenário pendente.

## Histórico da 1.5.10 (manifesto `3.9.5.22`)

- Proteção de sessão: após confirmação explícita, o aviso de aba antiga não reaparece ao voltar ou ao ocorrer um novo login em outra aba; o aviso continua indicando o risco de navegar e limita a navegação por teclado ao diálogo.
- Downloads: nomes literais com porcentagem são preservados; decodificação somente de `filename*` UTF-8, com tratamento de valor inválido.
- Documentos: efeitos de papel e adaptação cromática ficam na tela; impressão preserva o estilo original, sem os controles da extensão.

A versão 1.5.10 está publicada no GitHub. Consulte as [notas da versão](../docs/continuity/NOTAS_PLUS_1_5_10.md). Sem novas permissões nem alterações na edição Login.

## Histórico da 1.5.9 (manifesto `3.9.5.21`)

Três melhorias selecionadas do SEI Pro: seleção de intervalo com Shift na Grade, edição de um campo personalizado sem sobrescrever outras Observações e abertura do documento correto em nova aba no SEI 5. Sem novas permissões. A homologação em sessão institucional é separada da CI.

## Histórico da 1.5.8 (manifesto `3.9.5.20`)

A manutenção dos 28 módulos foi integrada no #38. O #42 corrige confirmação de operações em blocos, confere novamente o conteúdo e o destino antes de aceitar um bloco já disponibilizado e diferencia consultas parciais, indisponíveis e concluídas. Sem novas permissões ou mudanças na edição Login. A homologação em sessão institucional é separada.

## Histórico da 1.5.7 (manifesto `3.9.5.19`)

Consolidação sobre a base municipal publicada 1.5.6 com melhorias seletivas verificadas do upstream SEI-Pro `v3.9.8` (sem substituição em bloco), configuração rápida opcional do Google Gemini preservando a arquitetura multiprovedor e tooling de revisão multiagente/CI. Consulte o [catálogo de versões publicadas](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/master/docs/RELEASES.json) para verificar a distribuição vigente e seus checksums oficiais. A homologação de jornadas em sessão institucional é separada da validação automatizada.

### Evolução seletiva do upstream SEI-Pro `v3.9.8`

- **Menos recargas ocultas na abertura de processos:** corta `initDadosProcesso()` e o iframe oculto `#frmCheckerProcessoPro` (7 a 9 recargas redundantes) na tela do processo quando os módulos modernos de `processo/` já assumem capa, título, painéis e menu rápido, além de eliminar o `POST` extra por pasta aberta (`getLinksArvorePasta`) e persistir `configDataRecebimentoPro` a partir do histórico já coletado em `processo/` e `grade-controle/` (sem requisições extras e nunca em processos sigilosos).
- **Marcar como não visualizado e proteção contra envio para unidade errada:** endurece `getProcessoNaoLido()` (link assinado da linha, pulo de sigilosos, fallback `infra_unidade_atual`, reconhecimento de redirect do SEI 5 e parada de loading em erro) e impede `resolverUnidade()` no `sei-nucleo` de enviar para outra sigla quando não há correspondência exata, com suporte a destinos diretos (`Envio.destinos`).
- **Hipótese Legal opcional em nível Restrito:** `hipoteseObrigatoria(form)` em `sei-nucleo` e **Ações em Lote** passa a consultar a obrigatoriedade nativa do formulário (`lblHipoteseLegal.infraLabelObrigatorio`) com comportamento `fail-closed` (`true` se ausente), preservando integralmente a obrigatoriedade exigida no SEI.Rio 5.0.5.
- **Certidão na instalação limpa e reload automático da árvore:** corrige o fallback de `getDocCertidao()` quando as opções nunca foram salvas (`getConfigValue` retornando `false`) e declara `var urlReload = false` em `getDocCertidao`, `setNewDoc` e `saveDuplicateArvore` para restabelecer o recarregamento automático da árvore sem conflitar com o botão permanente **Ordenar documentos** (`essencial/overlay/tree.js`).
- **Estabilidade adicional e preservação do endurecimento municipal:** ignora colunas `td.prazoBoxDisplay` ao ler o atribuído na caixa (`sei-nucleo/caixa.ts`) e adiciona fallback seguro de instância CKEditor em `enableButtonSavePro()`. Permanecem intactos o editor municipal fixado (`js/editor/pagina.js`, travas `TinyURL`/`CodeCogs`, `modelo-limpo`), `ferramentas-pdf`, paginação completa de `blocos.ts`, remoção física dos scripts externos legados suspensos e o sistema de contraste WCAG 351/351.

### Assistente de IA: configuração rápida opcional do Google Gemini

- Novo cartão expansível opcional **"Configuração rápida: Google Gemini (opcional)"** no diálogo **Chave e modelo** (acima dos seletores completos de **Serviço de IA** e **Modelo**) e atalho opcional na tela inicial exibido apenas quando ainda não há chave configurada.
- Prioriza `gemini-4-hydrogen` quando presente no catálogo `/models` da conta, com fallback determinístico para outro modelo Gemini compatível retornado pela API (nunca inventando IDs). Mensagens claras para erros `402`/`404`/`429`/`503`, sem ativação automática de cobrança nem troca silenciosa para modelo pago.
- Aviso explícito sobre camada gratuita (*Free Tier*), limites de cota e tratamento de dados/LGPD (indicando OpenRouter com `data_collection: "deny"` e Ollama local). Preserva integralmente configurações existentes (OpenRouter, Ollama local, OpenAI, Anthropic, modelo auxiliar) e grava chaves exclusivamente em `chrome.storage.local`.

### Tooling de revisão e higiene de CI

- Perfis consultivos de revisão multiagente (`.codex/**` e `.agents/skills/revisao-multiagente/**`) e ajuste de `on.push.paths-ignore` no workflow `validate-essencial.yml` (mantendo `on.pull_request` completo para o check obrigatório `validar-pacote`).

## Destaques preservados da 1.5.6 (manifesto `3.9.5.18`)

Integração da manutenção dirigida e das funcionalidades assistidas de pesquisa documental e blocos de assinatura sobre a base municipal publicada 1.5.5. Consulte o [catálogo de versões publicadas](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/master/docs/RELEASES.json) para verificar a distribuição vigente. A homologação de jornadas em sessão institucional é separada da validação automatizada.

### Assistente de IA: pesquisa e blocos

- A tela inicial permite configurar a chave e o modelo, preparar pedidos de pesquisa, montar blocos e acompanhar assinaturas. Em **Tarefas agendadas**, é possível criar uma rotina ou ativar uma já cadastrada.
- Enquanto o Assistente aguarda autorização para alterar o SEI, **Parar** encerra o pedido e libera a conversa. O painel informa que nenhuma alteração foi iniciada.
- Após a execução, a conversa registra as etapas concluídas, o número do bloco criado e eventuais pendências. O resultado fica disponível ao recarregar o painel na mesma sessão, mesmo que a resposta final da IA ainda esteja em andamento.

- Pesquisa temática com até seis variantes por janela, cobertura individual, paginação, deduplicação e ordenação por expressões distintas; falhas de consultas não apagam os demais resultados. Unidade produtora desconhecida é sinalizada. Usa o índice nativo do SEI, não uma base semântica independente.
- Conferência de elegibilidade de todos os documentos antes de criar blocos assistidos; composição em lote com descrição, grupo, destino e tamanho; inclusão e disponibilização separadas, conferência do conteúdo e dos destinatários, bloqueio em divergências e interrupção em falha parcial. Consultar os números já criados antes de retomar.
- Paginação completa na listagem de blocos (`#frmBlocoLista`) para listar, localizar, criar, disponibilizar e reabrir blocos mesmo em unidades com múltiplas páginas, restaurando filtro e página da sessão ao terminar.
- Acompanhamento de estados e assinaturas visíveis, comparação de contagens na sessão e rotina de monitoramento. Uma assinatura visível não comprova que todos os signatários esperados assinaram. O envio refere-se a blocos internos, não a assinatura de usuário externo.
- As operações de escrita continuam sujeitas à aprovação ou autorização prévia das rotinas existentes. Nenhuma ampliação de permissões.

### Manutenção e segurança operacional

- Evita duplicação da ação de ordenação após reinjeção no mesmo DOM e inicializa o locale pt-BR do Moment de forma idempotente.
- Correlaciona respostas e trata desconexões das ferramentas PDF e do RPC comum; consulta limites pelo caminho de seleção de tipo do SEI 5 e descarta respostas da conexão substituída. O painel do Assistente renova o anúncio após retorno do histórico.
- Modelo Limpo: reserva de uso único, confirmação de destino e proteção de rascunhos existentes ou alterados.
- TinyURL: bloqueia URLs internas/assinadas identificadas e exige confirmação do envio do endereço e alias. LaTeX: envio ao CodeCogs apenas ao gerar explicitamente a prévia; não enviar conteúdo institucional protegido.
- Retira os dois scripts externos legados suspensos do instalador; fontes e perfis locais preservados. Sem redesenho de temas, alterações do Login ou novas permissões.

## Correções residuais da 1.5.5 (manifesto `3.9.5.17`)

- Transporte HTTP comum: recusa respostas fora de 2xx e não despacha operações pré-canceladas.
- Ponte do Assistente: associa pedidos à porta de destino, limpa pedidos cancelados ou desconectados e impede resposta de porta substituída.
- Executor de lotes: mantém uma só rodada ativa durante pausa/retomada.
- Integração externa legada Gerenciar Atividades e Projetos (Atividades) suspensa por segurança; perfis permanecem no armazenamento da extensão e Projetos/Demandas locais continuam disponíveis. A integração externa requer nova arquitetura de autenticação para voltar a funcionar.

[Release 1.5.5 (publicada em 07/12/2026)](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/v3.9.5-rio.essencial-1.5.5).

A versão anterior **1.5.4** (manifesto `3.9.5.16`) aprofunda o endurecimento operacional e de segurança da `1.5.3` após auditoria complementar dos 28 módulos e dos artefatos compilados: verificação de tarjamento de PDF estritamente `fail-closed` (cancelamento, falha de leitura, segredos fatiados por kerning em tarjas manuais e catálogo do PDF), confirmação independente de ordem de parâmetros na criação de processos em lote, exclusividade atômica entre abas em **Ações em Lote**, bloqueio de redirecionamentos (`redirect: "error"`) e abort pré-fetch em chamadas autenticadas de IA e MCP, conferência estrita de HTTP/sessão em downloads binários e gravação CK5 do `sei-nucleo`, e validação explícita de `ev.origin` em `ouvirListasSeiPro`. [Histórico da release 1.5.4](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/v3.9.5-rio.essencial-1.5.4) · [Central pública e privacidade](https://sei-rio-extensoes.vercel.app/) · [Estado atual e roteiro](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/sei-rio-essencial-1-4/docs/continuity/README.md)

## O que mudou na 1.5.4

- **Tarjamento de PDF — fechamento completo `fail-closed` (`ferramentas-pdf`):**
  - `verificarTarja.ts` e `tarjar.ts`: interrompe com `OperacaoCancelada` caso o cancelamento ocorra durante a conferência final (nunca liberando arquivo parcialmente conferido como aprovado); veta com `SEM_TEXTO_EXTRAIVEL` se `lerTexto` retornar `null` sob `exigirVerificacaoCompleta: true`; audita também chaves proibidas no **catálogo** do PDF final (`/Outlines`, `/AcroForm`, `/Names`, `/Dests`, `/StructTreeRoot`, `/OpenAction`, `/AA`, `/Metadata`, `/OCProperties`, `/Threads`); e une itens cobertos por cada caixa manual em `coletarTermosDaAreaTarjada` para cobrir segredos fatiados em trechos menores que 4 caracteres por kerning.
- **Processos em Lote e Ações em Lote — confirmação de criação e exclusividade atômica (`processos-lote`, `acoes-lote`):**
  - `processos-lote/src/sei/criar.ts`: substitui a conferência por substring fixa na URL por `confirmouCriacaoProcesso(url, status)` com `URLSearchParams` (independente da ordem dos parâmetros, sem colisão de prefixo e exigindo HTTP `2xx`), evitando falsos negativos e duplicidade de processos.
  - `acoes-lote/src/repositorio.ts`, `app/execucao.ts`, `app/retomada.ts` e `app/app.ts`: traz o mesmo coordenador exclusivo multi-aba (`coordenarExclusivo` sobre Web Locks) de `processos-lote`/`documentos-lote` para **Ações em Lote** (inclusive assinatura e cancelamento em lote), impedindo posse simultânea por duas abas sem sobrescrever o lote ativo de outra aba.
- **Assistente de IA e MCP — proteção contra redirecionamento de credenciais e cancelamento (`agente-ia`):**
  - `motor/provedor.ts`: aplica `redirect: "error"` em `POST /chat/completions` e em `aceitaImagem`, verifica `sinal.aborted` antes de cada tentativa e no início de `esperar()` (evitando espera ociosa após cancelamento) e descarrega a última linha `data:` SSE mesmo sem quebra de linha final.
  - `mcp/cliente.ts`: aplica `redirect: "error"` nas chamadas autenticadas MCP (impedindo desvio silencioso de token/payload para outra origem ou endpoint) com mensagem clara de protocolo.
- **Transporte HTTP do núcleo e ponte municipal (`sei-nucleo`, `js/init_db.js`):**
  - `sei-nucleo/src/sessao/http.ts`: `baixar()` passa a recusar redirecionamento para `login.php`/`acao=sair` e respostas HTTP `4xx`/`5xx` mesmo quando `Content-Type` não é `text/html`, impedindo que corpos de erro sejam aceitos como anexos válidos.
  - `sei-nucleo/src/dominio/editor.ts`: gravação CK5 distingue sessão expirada (`SEI_SESSAO_EXPIRADA`) e erro HTTP `5xx` (`SEI_EXCECAO`) de recusa de validação (`SEI_VALIDACAO`).
  - `js/init_db.js`: reforça `ouvirListasSeiPro()` exigindo também `ev.origin === window.location.origin`.

## Destaques preservados da 1.5.3

- **Tarjamento de PDF — correção crítica (P0) contra recuperação de conteúdo tarjado (`ferramentas-pdf`):**
  - `tarjar.ts`: higieniza o documento de origem **antes** de `destino.copyPages(...)`, desacoplando `/Contents`, `/Resources` e metadados das páginas tarjadas e aplicando allowlist estrita de renderização às páginas preservadas (removendo `/Annots`, `/StructParents`, `/AA`, `/B`, `/Thumb`, `/PieceInfo`, `/Metadata` antes da cópia), eliminando o arraste de streams de páginas tarjadas por referências cruzadas (ex.: links `/Dest` ou ações `/GoTo`).
  - `verificarTarja.ts`, `rasterizar.ts` e `ui/apps/tarjar.ts`: ativa no navegador a verificação completa de **4 provas independentes** (`estrutura`, `bytes`, `geometria` e `termos`, em modo fail-closed via `criarLeitorTextoPdfJs`), coleta automaticamente o texto coberto por tarjas desenhadas manualmente (excluindo termos repetidos no texto preservado) e veta qualquer objeto `/Type /Page` órfão ou chave proibida no PDF final.
- **Envio de documentos ao processo e lista de anexos (`ferramentas-pdf`):**
  - `enviarDocumento.ts`, `cliente.ts`, `ponteSei.ts`, `enviarAoProcesso.ts` e `mensagens.ts`: interpreta a URL de redirecionamento via `URLSearchParams` (independente da ordem dos parâmetros), exige HTTP `2xx`, conferência exata do `id_procedimento` de destino e `id_documento` numérico válido; separa claramente **confirmado**, **recusado** (`SEI_ENVIO_RECUSADO`), **sessão expirada** (`SEI_SESSAO_EXPIRADA`) e **resultado indeterminado** (`SEI_ENVIO_INDETERMINADO`, cobrindo HTTP `5xx`, falhas de rede, timeouts, processo divergente ou ausência de `id_documento`); reconcilia automaticamente contra a árvore do processo em casos incertos e exige conferência da árvore antes de repetir envio para evitar duplicidades.
  - `sei-pro-ferramentaspdf.ts`: `listarDocumentos()` passa a consultar sempre a árvore atualizada do SEI (eliminando lista de anexos desatualizada por cache quando documentos entram fora da ferramenta), mantendo o cache curto apenas para o download imediato subsequente com fallback automático e invalidação em `finally`.
- **Cliente MCP, rotinas autônomas, credenciais de conectores e memória do Assistente (`agente-ia`):**
  - `mcp/cliente.ts`: interrompe imediatamente antes de qualquer chamada `fetch` quando `AbortSignal` já está acionado; exige correspondência exata do `id` JSON-RPC (eliminando o fallback indevido `lista[0]`); normaliza quebras `\r\n`/`\r`, comentários SSE (`: ...`), `id:`, `retry:`, `Content-Type: text/event-stream` e múltiplas linhas `data:` conforme a especificação SSE.
  - `painel/espelho.ts` e `arquivo/envelope.ts`: qualquer alteração material em rotina autônoma recebida via sincronização ou arquivo (`pergunta`, `skills`, `teto`, `frequencia`, `hora`, `diaSemana`, `diaMes` ou ampliação de `autorizadas`) revoga a autorização autônoma e desativa a rotina para revisão explícita.
  - `painel/mcp-ui.ts`, `painel/espelho.ts` e `arquivo/envelope.ts`: compara conectores pelo endpoint canônico completo (`origem + caminho + query`, não apenas `origin`); alterar host ou caminho/endpoint de um conector limpa o token anterior (nunca reenviando a credencial antiga ao novo endereço), zera consentimento/catálogo e rebaixa permissões `"sempre"` para `"aprovar"` (preservando apenas `"bloqueado"`). O mesmo endurecimento de endpoint aplica-se ao provedor de IA `compativel` com chave local.
  - `painel/memoria.ts`, `painel/espelho.ts` e `painel/sincronia-listas.ts`: a memória do Assistente (`lembrancas`) permanece **estritamente local** em `chrome.storage.local`, sem espelhamento automático para `chrome.storage.sync` (com remoção automática de eventuais chaves legadas `spro_lembranca_*` do `sync`).
- **Operações em lote — posse atômica entre abas (`sei-comum`, `processos-lote`, `documentos-lote`):**
  - `sei-comum/src/sincronia/trava.ts` e `sei-comum/src/armazenamento/area.ts`: adiciona `coordenarExclusivo` sobre Web Locks (`navigator.locks`, com escopo compartilhado `chrome:local` entre abas e fila local isolada por instância em memória como fallback), garantindo exclusão mútua real em `assumir`, `marcar`, `gravar` e `descartar`/`apagar` nos dois repositórios de lote (impossibilitando dupla posse simultânea por duas abas).
- **Zero credenciais no `localStorage` da página do SEI (`js/init.js` e `js/init_db.js`):**
  - Remove integralmente `KEY_USER` (além de `API_KEY`) de `localStorage.configBasePro` e `localStorage.configBasePro_atividades` mesmo com `gerenciaratividades` ativo (projetando apenas metadados não sensíveis e higienizando eventuais chaves legadas), validado em Chromium MV3 por `test_extensao_instalada.py`.

## Destaques preservados da 1.5.2

- **Contraste WCAG 2.1 AA e 1.4.11 (correções em 5 camadas):**
  - `sei-comum/src/ui/base.css` e `sei-comum/src/tema/tokens.ts`: corrige `--spro-fraco` em `@media (prefers-color-scheme: dark)` (`#767e87` → `#a8b0b9`, `6,07–7,71:1`) e ajusta `--spro-aviso` (`#b45c0a` → `#9c4e04`) e `--spro-ok` (`#12805c` → `#0e7452`) no tema claro para `>= 5,00:1` em todas as 4 superfícies base.
  - `html/page.css`, `css/seipro-ui.css` e `agente-ia/estatico/agente.css`: corrige o botão de alternância ligado no modo escuro em `html/options.html` (`background: var(--sobre-azul)`, `7,40:1`), ícone de sucesso (`var(--verde-texto)`), `--cinza-icone` (`#6E695E`/`#8D9AA8`), `--cinza-trilho` (`#8C867A`/`#5D6E82`) e os interruptores desligados (`input.switch`) e contornos de campos em `html/agente.html` (`--trilho`, `--trilho-polegar`, `--borda-controle`, elevando de `1,13–1,64:1` para `>= 3,15:1` nos dois temas, com suporte a `prefers-reduced-motion: reduce`).
  - `css/sei-pro.css` + `estilo-avancado/estatico/{base,controles}.css`: blinda com `html:not([data-spro-tema-ativo])` as regras `!important` remanescentes que venciam o Estilo Avançado em cabeçalhos `tablesorter` ordenados (`headerAsc`/`headerDesc`), ícones de filtros ativos (`newLink_active i`), links `.linkDialog`/`.bLink`, `.txt_cinza`, `.tableFollow` (`th.tituloControle`/`caption.infraCaption`), `.iconFavoritePro`, `.stickDadosArvore .dateboxDisplay`, `.chosen-results li.disabled-result`, contornos `.chosen-choices` e chips Chosen múltiplos (`.chosen-container-multi li.search-choice`), validadas nas 351 combinações de paleta/fundo no Playwright.
  - `anotacoes-controle/src/style.css`: remove transição simultânea de `background` e `color` em `.spro-anotacao-seta`, preservando a invariante de troca atômica de tema.
- **Tela de login municipal (`login.js` `1.3.3`, em paridade byte a byte com o SEIRIO Login 1.3.3):**
  - Consulta dinamicamente o `<img>` atual do CAPTCHA ao clicar em **Ampliar desafio**, resincroniza posição/estado se o SIP substituir a imagem sem recriar o botão e remove o botão órfão caso a imagem de CAPTCHA saia do DOM.
  - Permite que `bindPasswordField(false)` reanexe o botão de olho se uma mutação remover o botão enquanto a senha está visível (`type="text"`), e reanexa a faixa de Caps Lock caso seja desconectada.
  - Verifica `#pwdSenha.masked` também no retorno via `pageshow` (bfcache).
- **Ciclo de vida Chrome MV3, gesto de permissão e segurança/privacidade:**
  - `ferramentas-pdf/src/ponte/init-ferramentaspdf.ts` e `agente-ia/src/ponte/aba.ts`: guardam `contextoAtivo()`, protegem `onDisconnect` contra corrida de porta substituída (`porta === p`), removem listeners de storage e janela/documento em invalidação de contexto e pausam/retomam timers e porta em `pagehide`/`pageshow` (bfcache).
  - `aviso-atribuicao/src/pagina/main.ts`: pausa o polling em `pagehide` e reinicia corretamente em `pageshow` (`event.persisted`) sem quebrar o retorno via bfcache.
  - `agente-ia/src/painel/mcp-ui.ts` e `rotinas-ui.ts`: inicia `chrome.permissions.request()` sincronamente no clique de **Adicionar/Salvar** conector MCP (e ao escolher alcance autônomo em rotinas), evita duplicação por clique duplo rápido e trata erros de gravação sem rejeições não tratadas.
  - `js/init.js`, `js/init_all.js`, `js/init_db.js` e `background.js`: condiciona o espelhamento da base `atividades` no `localStorage.configBasePro` à opção `gerenciaratividades` ativa (limpando também `configBasePro_atividades` quando desativada e sem nunca copiar `API_KEY`); protege `JSON.parse`/`checkConfigValue` em `loadDataBaseProStorage` e `ouvirListasSeiPro` contra contexto invalidado; verifica `runtime.lastError` em `loadConfigPro`/`ouvirConfigSyncPro`/`background.js`; corrige `data-style="seipro-style"` em `loadStylePro`; encadeia `chosenImage.jquery.js` após `chosen.jquery.min.js` sem corrida nem reinjeção (`window.chosenPedidoPaginaPro`); valida `sender.id === browser.runtime.id` também em `abrirAgente`/`abrirPainel`.
- **Higiene do pacote e portabilidade de testes:**
  - Remove 4 ativos mortos remanescentes do instalador (`js/ponte-firefox.js`, `js/lib/ckeditor/tableselection.js`, `js/lib/ckeditor/tableselection.css`, `css/tableselection.css`).
  - Normaliza quebras `\r\n` nos testes de `demandas` e `sei-nucleo` para execução limpa em Windows e Linux.

## Destaques preservados da 1.5.1

- **Dependências npm dos 28 módulos 100% atualizadas e `npm audit` zerado (0 vulnerabilidades):**
  - `puppeteer-core` (`24.43.1` → `26.0.0` em `editor`): elimina todos os 9 alertas `high` em subdependências de desenvolvimento (`basic-ftp`, `extract-zip`, `zod`).
  - `fractional-indexing` (`3.4.0` → `4.0.0` em `sei-comum`): mantém compatibilidade integral com as chaves clássicas (`a0`, `Zz`) e ganha busca O(1) por tabela de índices.
  - `@types/chrome` (`0.0.300` → `0.3.10`, 27 módulos) e `@types/node` (`22.20.7` → `26.6.11`, 28 módulos), com tipagem estrita ajustada em `agente-ia` (guarda `typeof === "string"` ao ler cargo salvo do storage) e `opcoes-pagina` (`ManifestPermission`).
- **Bibliotecas embutidas na extensão atualizadas (verificadas por SHA-256, sem quebra de compatibilidade):**
  - **Font Awesome Free `5.15.0` → `5.15.4`** (CSS sem `@font-face` relativo + 3 fontes `.woff2` Free + 15 aliases Pro→Free preservados).
  - **Moment.js `2.29.4` → `2.31.0`** (`js/lib/moment.min.js`).
  - **Papa Parse `5.0.2` → `5.7.1`** (`js/lib/papaparse.js`).
  - **Leaflet `1.7.1` → `1.9.4`** (`js/lib/leaflet.js` + `css/leaflet.css` preservando integralmente os estilos do `leaflet-control-geocoder`).
  - **Mammoth `1.6.0` → `1.13.1`** (`js/lib/mammoth.browser.min.js`).
  - **@turbodocx/html-to-docx → `1.24.0`** (`js/lib/html-to-docx.browser.js`).
  - Licenças correspondentes incluídas em `licenses/essencial/`.
- **Pipeline de validação e publicação (GitHub Actions):**
  - Python atualizado para `3.15.2` (com Node `26.14.0` e Playwright `1.65.3`), `actions/upload-artifact` para `v7.0.2` e actions de GitHub Pages atualizadas (`configure-pages v6.0.0`, `upload-pages-artifact v5.0.0`, `deploy-pages v5.0.1`), todas fixadas por SHA completo.

## Destaques preservados da 1.5.0

- **Segurança de sincronização e privilégio mínimo no Assistente de IA (correção própria).**
  - `espelho.ts`: conectores MCP recebidos via `chrome.storage.sync` só mantêm token/consentimento local se a origem (`scheme://host:port`) for idêntica; conectores novos ou com origem alterada chegam desligados (`ativo: false`), sem `auth`/`consentido` e sem permissão `permitir`; conectores existentes só podem restringir permissões.
  - Rotinas autônomas novas vindas do `sync` são rebaixadas para `aprovar` e `ativa: false`; rotinas autônomas existentes com ampliação de `autorizadas` são desativadas e intersectadas com as permissões locais.
  - Se `servico === "compativel"` com chave local salva, uma alteração remota de origem de `url` via `sync` é ignorada, impedindo redirecionamento silencioso de credencial.
  - Sincronização de skills exige exclusivamente URL `https:`.
  - Consulta de cotação do dólar (PTAX/AwesomeAPI) deixa de ocorrer automaticamente sem chave de IA configurada pelo usuário.
  - Exclusividade de rotinas via Web Locks (`navigator.locks`) + trava síncrona in-page elimina corridas entre múltiplos painéis abertos.
- **Isolamento de credenciais, validação de importação/exportação e acesso ao Painel Lateral em `options.html` (correção própria).**
  - Credenciais de Base de Dados (`KEY_USER`, `API_KEY`) agora ficam exclusivamente em `chrome.storage.local` (`seirio_perfis_segredos_v1`), nunca mais trafegando no `chrome.storage.sync` nem vazando em `config.json` exportado (com migração automática de dados legados do `sync` para `local` e reidratação transparente em `init.js`).
  - Importação (`#import`) valida estritamente o esquema de `dataValues` e o protocolo das URLs de API (`https:` ou `http://localhost`/`127.0.0.1`), rejeitando JSON arbitrário ou `javascript:`.
  - Adicionado botão **Painel Lateral** na barra de configurações para abrir o `chrome.sidePanel` diretamente sob gesto do usuário.
- **Proteção contra recarga indevida no Aviso de Atribuição e ciclo de vida do Login (correção própria).**
  - `aviso-atribuicao`: revalida `cfg.ligado`, `document.hidden` e `telaOcupada(doc)` **após** o atraso aleatório de até 15 s (com guarda contra reentrância); `telaOcupada()` passa a detectar rascunhos em `<textarea>`, campos editáveis focados e editor de post-it da Grade (`.spro-pi-editor`); `setInterval` encerra ao invalidar contexto/sair da página; `servico.ts` retorna `undefined` após `sendResponse` síncrono.
  - `login.js` (`1.3.2`): limpa o temporizador de 20 s antes de reagendar, reconecta o botão se `#pwdSenha` for substituído no DOM (mesmo sem `.masked`) e limpa/reconecta `MutationObserver` nos eventos `pagehide`/`pageshow` (bfcache).
- **Adoção seletiva de correções oficiais do SEI Pro 3.9.6 / 3.9.7 (sem regressões):**
  - **Filerobot 4.2.0 oficial + `useBackendTranslations: false` + `scriptCharset: 'UTF-8'`** (`a1f1a7ae`): biblioteca oficial sem telemetria Scaleflex (`i18n.ultrafast.io`/`neo.wordplex.io`) e sem mojibake em páginas ISO-8859-1.
  - **Chosen + `chosenImage.jquery.js` oficiais** (`a1f1a7ae`) e remoção do pré-carregamento desnecessário de `jquery-table-edit.min.js`.
  - **Compressão única de imagens (`qualityImages` + `data-cke-spro-comprimir`)** (`89dcb2f0`, `#95`): codificação única até 2× a largura exibida, mantendo a imagem original se não reduzir tamanho e sem recomprimir imagens já salvas.
  - **Remoção do `modalLink.js` redundante no SEI 5** (`b50a76bd`) e proteção contra `TypeError` em `setOnClickExcluirProcBloco` (`584095bb`).
  - **Aviso de filtro paginado (`#91`) adaptado com contraste WCAG AA sólido** (`e5e2e2ee`) e restauração da caixa `#filterTableHome` após troca de página (`cd6608b6`).
  - **Preservação de plugins do jQuery da página (`jquery-preservar-plugins-pro.js`)** (`331df0d0`) integrada ao nosso jQuery `4.1.0` + `jquery-migrate-4.0.2` (sem rebaixar para jQuery 3.7.1).
  - **Corte seguro de pares substitutos UTF-16 (`cortarSemPartir`/`finalSemPartir`)** no motor do Assistente (`e4585a38`).
  - **Explicitamente rejeitados:** módulo servidor PHP, estilo de login upstream, downgrade de jQuery para 3.7.1 e exportação Google Docs.

## Instalar no Chrome

1. Baixe e extraia o ZIP instalável da versão escolhida em uma pasta permanente.
2. Em `chrome://extensions/`, desative cópias anteriores do SEI Pro ou do SEIRIO e ative o **Modo do desenvolvedor**.
3. Use **Carregar sem compactação** e selecione a pasta que contém `manifest.json`. Abra uma nova aba em `https://prefeitura.sei.rio/`.
4. Para voltar à versão anterior, desative a nova pasta e reative a anterior.

A instalação manual em outro caminho pode gerar um ID diferente no Chrome. A submissão à loja não faz parte do escopo atual.

## Visualizar e organizar PDFs

Na árvore do processo, clique no nome do anexo para abrir o PDF no visualizador. Para consultar miniaturas, reordenar ou girar páginas localmente, abra **Ferramentas de PDF** e escolha **Organizar PDF**, depois **Aplicar alterações** e **Baixar**.

## Fonte, licença e validação

**Release 1.5.15**, manifesto `3.9.5.27`, publicada em 30/12/2026 (Brasília). [Instalador oficial](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/download/v3.9.5-rio.essencial-1.5.15/SEI_RIO_ESSENCIAL_1_5_15.zip) · [Fonte e montagem](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/download/v3.9.5-rio.essencial-1.5.15/SEI_RIO_ESSENCIAL_1_5_15_FONTE_TESTES.zip) · [CI](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/52848210346). SHA-256 do instalador: `94276f4aae6921c73be9fe66814a7cd5c528fc0c52670a82de109c7a27d6b012`; das fontes: `addd3898c33b4fee4a1ec7d5831a1c5384f45a9064e359b001c959c59d37ab8f`. Homologação institucional por cenário pendente.

**Release 1.5.14**, manifesto `3.9.5.26`, publicada em 29/12/2026 (Brasília). [Instalador oficial](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/download/v3.9.5-rio.essencial-1.5.14/SEI_RIO_ESSENCIAL_1_5_15.zip) · [Fonte e montagem](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/download/v3.9.5-rio.essencial-1.5.14/SEI_RIO_ESSENCIAL_1_5_14_FONTE_TESTES.zip) · [CI](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/52575603274). SHA-256 do instalador: `6c85846f4ed06066b7614bfed19fc3614aa63eef6db87403aa86f72a59869818`; das fontes: `e9c871f5b637b53ee80c9a0da02923c5b6f39b877ac123bfec7f67f1aca39157`. Homologação institucional por cenário pendente.

**Release 1.5.13**, manifesto `3.9.5.25`, publicada em 28/12/2026 (Brasília). [Instalador oficial](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/download/v3.9.5-rio.essencial-1.5.13/SEI_RIO_ESSENCIAL_1_5_13.zip) · [Fonte e montagem](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/download/v3.9.5-rio.essencial-1.5.13/SEI_RIO_ESSENCIAL_1_5_13_FONTE_TESTES.zip) · [CI](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/52239698782). SHA-256 do instalador: `513df8eefb3e0ed25d997ebc9566a03d8d579442d86a7c107be62d1763796b21`; das fontes: `2a4c133517d6eafdc50b2b253db7d5761835f9ba368d7814e5578272b341c0df`. Homologação institucional por cenário pendente.

**Release 1.5.10**, manifesto `3.9.5.22`, publicada em 23/12/2026 (Brasília). [Instalador oficial](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/download/v3.9.5-rio.essencial-1.5.10/SEI_RIO_ESSENCIAL_1_5_10.zip) · [Fonte e montagem](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/download/v3.9.5-rio.essencial-1.5.10/SEI_RIO_ESSENCIAL_1_5_10_FONTE_TESTES.zip) · [CI](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/51423522207). SHA-256 do instalador: `6a8184cd07e38050fbe8f22db82ebef7f899b8f93837c866237ad087d6b3f0ac`; das fontes: `c1ee445a3ee7e67ba2de3807a672795fa6339351459dc6a3d322ece3f1ff72a6`. Homologação institucional por cenário pendente.

**Release 1.5.9**, manifesto `3.9.5.21`, publicada em 22/12/2026 (Brasília). [Instalador oficial](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/download/v3.9.5-rio.essencial-1.5.9/SEI_RIO_ESSENCIAL_1_5_9.zip) · [Fonte e montagem](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/download/v3.9.5-rio.essencial-1.5.9/SEI_RIO_ESSENCIAL_1_5_9_FONTE_TESTES.zip) · [CI](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/51218237063). SHA-256 do instalador: `c7af3a36c089a7d4b933dbcee21cf0d082c407377ba2c9c6d6a709b99881b60d`; das fontes: `08103e9d126496b2925ea8bb5fe6eaf414b9d825020ac7b94bcfe49ba14aa392`. Homologação institucional por cenário pendente.

**Release 1.5.8**, manifesto `3.9.5.20`, publicada em 22/12/2026 (Brasília). [Instalador oficial](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/download/v3.9.5-rio.essencial-1.5.8/SEI_RIO_ESSENCIAL_1_5_8.zip) · [Fonte e montagem](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/download/v3.9.5-rio.essencial-1.5.8/SEI_RIO_ESSENCIAL_1_5_8_FONTE_TESTES.zip) · [CI](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/51213375016). SHA-256 do instalador: `2c313ce158944234c556a7abf44809fa9aa8f84732d253fd361a99439820f571`; das fontes: `bdd3434f2d902df25803f65e39c31d45a43f48dd1925421a56dc2e6d24d8af83`. Homologação institucional por cenário pendente.

A release 1.5.7 (manifesto `3.9.5.19`) foi publicada em 14/12/2026 às 18h58 (Brasília), após [CI aprovada](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/49402120287). [Instalador oficial](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/download/v3.9.5-rio.essencial-1.5.7/SEI_RIO_ESSENCIAL_1_5_7.zip). SHA-256 `0239154dbb2f1c17435c7abfd3cfc7114f0c4b26d70f1f7dbc9f3548b9e22ec8`; fonte/testes SHA-256 `5dc4dc32b238d4d7a585776d3845d3b29324f1dfa2d8b61198facc206dcde993`. Avaliação inicial de campo da linha 1.5.x favorável; homologação por cenário da 1.5.7 pendente.


O **SEIRIO Plus** é uma versão modificada do **SEI Pro Lab** para o SEI.Rio sob a **GNU AGPL-3.0**. Combina a base municipal `v3.9.5-rio.1` (`cd9d0d3`), atualizações do SEI Pro `v3.9.5` (`d677998`), correções seletivas da `3.9.6`/`3.9.7`/`3.9.8`, o endurecimento próprio do SEIRIO, as dependências/bibliotecas atualizadas da `1.5.1`, a auditoria WCAG/MV3 da `1.5.2`, as correções operacionais e de segurança da `1.5.3` e o fechamento `fail-closed`/anti-redirect da `1.5.4`. Agradecemos a **Pedro Soares** e colaboradores do SEI Pro pelo projeto original.

[Baixar fonte e montagem da 1.5.7](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/download/v3.9.5-rio.essencial-1.5.7/SEI_RIO_ESSENCIAL_1_5_7_FONTE_TESTES.zip) · [Código da tag publicada](https://github.com/WilsonMPeixoto-2/SEIRIO/tree/v3.9.5-rio.essencial-1.5.7) · [Créditos](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/sei-rio-essencial-1-4/CREDITOS.md) · [Licença](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/sei-rio-essencial-1-4/LICENSE.txt) · [Origem e avisos por versão](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/sei-rio-essencial-1-4/docs/LICENCA-E-FONTES.md) · [Privacidade](https://sei-rio-extensoes.vercel.app/privacidade.html)

### Reproduzir o instalador a partir do ZIP técnico

Use Node.js 26.15.0 e Python 3.15.3 na raiz do ZIP técnico extraído:

```sh
for definition in */package.json; do
  module="${definition%%/*}"
  npm ci --prefix "$module" --ignore-scripts --no-audit --no-fund
done
python essencial/rebuild.py --base sei-pro-rio-5.0.5.zip --out build/municipal
python essencial/assemble.py --atualizado build/municipal \
  --base sei-pro-rio-5.0.5.zip \
  --out instalar --zip SEI_RIO_ESSENCIAL_1_5_15.zip
python -m pip install -r essencial/requirements-test.txt
python -m playwright install chromium
SEI_ESSENCIAL_BUILD=build/municipal python essencial/test_essencial.py instalar --atualizado
python essencial/test_extensao_instalada.py instalar --atualizado
```

O inventário em `build/municipal/inventario-build.json` registra as saídas, hashes e entradas de cada bundle. As exclusões com justificativa e hash ficam em `essencial/build-exclusions.json`. Para reproduzir as candidatas históricas, consulte o [registro da RC2 e RC3](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/sei-rio-essencial-1-4/docs/continuity/SEI_RIO_ESSENCIAL_RC2_VALIDACAO_INDEPENDENTE_2026-12-01.md).
