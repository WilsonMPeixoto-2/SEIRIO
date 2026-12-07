# Estado atual e desenvolvimento futuro do SEIRIO

Atualizado em 7 de dezembro de 2026. Este índice reúne as versões estáveis publicadas e candidatas identificadas separadamente, o próximo passo e as propostas de desenvolvimento. Os registros por versão documentam as decisões, os testes e as publicações de cada etapa.

## Versões disponíveis

| Edição | Estado | Evidência |
| --- | --- | --- |
| **SEIRIO Plus (Essencial) 1.5.5** | Release estável publicada (`3.9.5.17`), correções de transporte HTTP, correlação/cancelamento da ponte, executor de lotes e suspensão da integração externa legada com perfis preservados. | Publicada em 07/12/2026 às 13h23 (Brasília), commit `fc2fe4fb`, [PR #26](https://github.com/WilsonMPeixoto-2/SEIRIO/pull/26), [release](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/v3.9.5-rio.essencial-1.5.5) e [CI](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/47864755733). [Registro](SEIRIO_PLUS_1_5_5.md) |
| **SEIRIO Plus (Essencial) 1.5.4** | Release anterior publicada no GitHub (`3.9.5.16`). Endurecimento de 2ª rodada pós-auditoria independente dos 28 módulos e do ZIP compilado: tarjamento de PDF estritamente `fail-closed` (cancelamento em curso lança `OperacaoCancelada`, `lerTexto === null` veta com `SEM_TEXTO_EXTRAIVEL`, verificação de chaves proibidas no catálogo `/Outlines`/`/AcroForm`/`/Names`/etc. e agrupamento de *runs* `< 4` caracteres sob tarjas manuais), confirmação de criação de processos via `URLSearchParams` + HTTP `2xx` (`processos-lote`), coordenação atômica multi-aba via `coordenarExclusivo` em `acoes-lote`, `redirect: "error"` + pré-cancelamento + flush SSE final em `agente-ia` (provedor e MCP), classificação de sessão/HTTP 5xx em `sei-nucleo` (`baixar` e CK5 `salvar`), e validação estrita `ev.origin === window.location.origin` em `js/init_db.js`. | Publicada em 07/12/2026 (Brasília), no commit `b0797621` ([PR #25](https://github.com/WilsonMPeixoto-2/SEIRIO/pull/25)). [Release](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/v3.9.5-rio.essencial-1.5.4) · [CI de validação e publicação](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/47813544812) |
| **SEIRIO Login (Acesso Legível) 1.3.3** | Release estável publicada no GitHub (`1.3.3`, zero permissões). Paridade byte a byte com `login.js` (`b052aa14`) e `login.css` (`e14929fb`) do Plus `1.5.5`: troca e remoção dinâmica de `<img>` de CAPTCHA, reanexação do botão de olho com senha visível e faixa de Caps Lock, e verificação simétrica de `#pwdSenha.masked` em `pageshow`. | Publicada em 06/12/2026 (Brasília), no commit `d80ab786` ([PR #22](https://github.com/WilsonMPeixoto-2/SEIRIO/pull/22)). [Release](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/acesso-legivel-v1.3.3) · [CI do Login](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/47714488485) |
| **SEIRIO Plus (Essencial) 1.5.3** | Release anterior (`3.9.5.15`). Corrige os 12 achados da auditoria operacional e de segurança de 07/12/2026 (tarjamento de PDF em 4 provas, confirmação/reconciliação de envio, lista fresca de anexos, cliente MCP/rotinas, memória local, trava atômica em lotes e zero `KEY_USER` em `localStorage`). | Publicada em 07/12/2026 (Brasília), no commit `800a570c` ([PR #24](https://github.com/WilsonMPeixoto-2/SEIRIO/pull/24)). [Release](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/v3.9.5-rio.essencial-1.5.3) · [CI](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/47764218092) |
| **SEIRIO Plus (Essencial) 1.5.2** | Release anterior (`3.9.5.14`). Auditoria profunda de contraste WCAG 2.1 AA/1.4.11, ciclo de vida MV3/bfcache, `login.js 1.3.3`, gesto síncrono MCP e remoção de 4 ativos mortos. | Publicada em 06/12/2026 (Brasília), no commit `ec696986` ([PR #21](https://github.com/WilsonMPeixoto-2/SEIRIO/pull/21)). [Release](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/v3.9.5-rio.essencial-1.5.2) · [CI](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/47715036977) |
| **SEIRIO Plus (Essencial) 1.5.1** | Release anterior (`3.9.5.13`). Atualizou todas as dependências npm dos 28 módulos (`npm audit` zerado), 6 bibliotecas embutidas compatíveis (`Font Awesome Free 5.15.4`, `Moment 2.31.0`, `Papa Parse 5.7.1`, `Leaflet 1.9.4`, `Mammoth 1.13.1`, `@turbodocx/html-to-docx 1.24.0`) e CI (`Python 3.15.2`, `upload-artifact v7.0.2`). | Publicada em 06/12/2026 (Brasília), no commit `70d9c80f`. [Release](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/v3.9.5-rio.essencial-1.5.1) · [CI](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/47613802244) · [Registro anterior 1.5.0](SEIRIO_PLUS_1_5_0.md) |
| **SEIRIO Login (Acesso Legível) 1.3.2** | Release anterior (`1.3.2`, zero permissões). Ciclo de vida `pagehide`/`pageshow` (bfcache), reconexão ao substituir `#pwdSenha` sem `.masked`, limpeza do timer de 20 s e CI atualizado para `Python 3.15.2` (PR #20, run `47613285239`). | Publicada em 06/12/2026 (Brasília), no commit `b07ac2f5`. [Release](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/acesso-legivel-v1.3.2) · [CI do Login](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/47608086951) |

A **1.5.5** passou em **31 regressões**, **15 testes Chromium MV3**, **351 combinações de contraste**, **28 suítes TypeScript** e **174 saídas recompiladas**. Bateria independente: 58 aprovados, zero reprovados e uma observação inconclusiva. Login 1.3.3: 13 testes Chromium. Avaliação inicial de uso real favorável, sem homologação exaustiva. A 1.5.6 é candidata separada na [PR #28](https://github.com/WilsonMPeixoto-2/SEIRIO/pull/28), não release publicada.

## Homologação em campo

| Verificar no Chrome da Prefeitura | Critério de aceite |
| --- | --- |
| Tela de acesso | O gerenciador do navegador preenche os campos conforme as políticas do perfil. O botão de exibir/ocultar funciona com mouse e teclado, o aviso de Caps Lock e a ampliação do CAPTCHA funcionam sem loop e o acesso segue pelo formulário do SEI. |
| Temas claro e escuro | Menu, Grade (inclusive marcadores/prazo em sigilosos), Projetos, abas, campos, modais, Post-its e botões continuam legíveis (WCAG AA). Conferir sincronização ao vivo do modal Aparência e botão Remover durante a troca de tema. |
| Documentos | Editor e árvore respondem como esperado. Um PDF abre e pode ser organizado em uma cópia de teste. **Ver original** e a impressão recuperam a aparência original do documento. |
| Navegação, atualização e retorno | Preferências persistem no perfil usado no teste. A extensão funciona ao reabrir uma aba e retornar pelo histórico do navegador. Testar retorno do histórico do painel do Assistente e reversão à edição anterior. |
| Operações em lote | Seleção, cancelamento e falhas parciais são conferidos em processos de teste autorizados. |
| IA, quando houver uso autorizado | O catálogo corresponde à conta configurada, a seleção é explícita, chaves ficam somente em `chrome.storage.local` e os erros são compreensíveis. Validar inicialmente com dados fictícios. |

Use a versão identificada no registro e anote tema, Chrome, passos, resultado observado e evidência sem dados institucionais. A aprovação técnica automatizada já foi registrada. A confirmação em sessão real continua pendente. [Matriz detalhada de homologação](SEI_RIO_EVOLUCAO_SELETIVA_3_9_6.md#matriz-de-homologação-de-campo-registro-por-cenário)

## Roteiro de desenvolvimento

O próximo marco é concluir a manutenção dirigida da candidata 1.5.6, sem antecipar publicação, e completar a homologação das jornadas reais. A submissão à Chrome Web Store está fora do escopo atual. Toda alteração de versão exige [sincronização documental obrigatória](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/master/docs/POLITICA_PUBLICACAO.md).

| Ordem proposta | Funcionalidade | Ganho prático | Como avaliar |
| --- | --- | --- | --- |
| 1 | **Exportação DOCX local e fiel** | Reduz retrabalho ao reutilizar documentos com tabelas, listas e formatação (sem Google Docs). | Comparar com exemplos de referência, incluindo numeração, células mescladas, estilos, imagens e acentos. |
| 2 | **Tabelas no editor do SEI 5** | Facilita ajustar largura, bordas e células em termos e planilhas de controle. | Comparar as ferramentas da versão original com as já presentes no editor municipal. Testar teclado, colagem, impressão e temas. |
| 3 | **Revisão antes de operações em lote** | Permite conferir os itens selecionados e identificar quais precisam de atenção após uma execução parcial. | Conferir seleção, cancelamento, deduplicação e resultado individual com dados fictícios em processos de teste. |

Para incorporar uma melhoria do SEI Pro, primeiro reproduza o problema ou o ganho no SEI.Rio. Compare o trecho original com o comportamento municipal, preserve os créditos e valide a alteração específica no pacote instalado. [Critérios técnicos e análise da 3.9.6](SEI_RIO_EVOLUCAO_SELETIVA_3_9_6.md#ext-09--evolução-seletiva-upstream-d-p2)

## Registros e canais públicos

| Registro | Onde consultar |
| --- | --- |
| Downloads e instalação | [Página principal do projeto](https://github.com/WilsonMPeixoto-2/SEIRIO#baixar) · [Central de downloads](https://sei-rio-extensoes.vercel.app/) |
| Política de Privacidade e Dossiê CWS | [Política pública](https://sei-rio-extensoes.vercel.app/privacidade.html) · [Detalhes de permissões](../PRIVACIDADE_SEI_RIO.md) · [Dossiê Chrome Web Store](../../CHROMEWEBSTORE.md) |
| Distribuição pública e reprodução do site | [Guia da central de downloads](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/publicacao-sei-rio/site/README.md) |
| Endurecimento de segurança/privacidade e evolução seletiva 3.9.7 (1.5.0 / Login 1.3.2) | [Registro da 1.5.0 e 1.3.2](SEIRIO_PLUS_1_5_0.md) |
| Segurança MV3, Font Awesome Free e contraste na 1.4.9 / Login 1.3.1 | [Registro da 1.4.9 e 1.3.1](SEIRIO_PLUS_1_4_9.md) |
| Catálogo de IA, paridade, contraste e ações em lote (1.4.5–1.4.8) | [Evolução seletiva 3.9.6](SEI_RIO_EVOLUCAO_SELETIVA_3_9_6.md) · [Lote 2 (1.4.6)](SEI_RIO_EVOLUCAO_SELETIVA_3_9_6_LOTE_2.md) |
| Manutenção da 1.4.4 e histórico visual da 1.4.3 | [Manutenção da 1.4.4](SEI_RIO_ESSENCIAL_1_4_4_MANUTENCAO.md) · [Evidências da 1.4.3](SEI_RIO_ESSENCIAL_1_4_3.md) |
| Autoria, licenças e fonte por edição | [Avisos e inventário dos instaladores](../LICENCA-E-FONTES.md) |

## Publicação e verificação

A página principal do GitHub apresenta as duas edições. A central de downloads é mantida em `site/index.html`, `site/privacidade.html` e `site/vercel.json`, na branch `publicacao-sei-rio`, e servida no projeto Vercel `sei-rio-extensoes`. [Código da central](https://github.com/WilsonMPeixoto-2/SEIRIO/tree/publicacao-sei-rio/site) · [Página pública](https://sei-rio-extensoes.vercel.app/)

### Publicação Plus 1.5.5 e Portal atualizado (07/12/2026)

- **Plus 1.5.5:** PR #26, commit `fc2fe4fb9fe2470af6f3ec17f4a62426fa20a444`, CI `47864755733`, instalador SHA-256 `880dfad9a15be6ac90cc626332a3bd0269da3a0e94479a19ad2d8b1d5b3ad044`; fonte/testes `e6d5e004e314785794da7e944f812120bbe6beb9c30770b02524ae77a080d6c8`. [Registro completo](SEIRIO_PLUS_1_5_5.md).
- Portal inicial da 1.5.5: PR #27, `f32e0f38`, deploy `dpl_ESfQVcppr5GTdXZsrLGkzZRH5GFP`. A sincronização documental posterior tem registro próprio.

### Publicação Plus 1.5.4 e Portal atualizado (07/12/2026)

- **SEIRIO Plus 1.5.4 (`3.9.5.16`):** integrado via [PR #25](https://github.com/WilsonMPeixoto-2/SEIRIO/pull/25) (`b0797621`) e publicado pelo workflow [`47813544812`](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/47813544812) na release [`v3.9.5-rio.essencial-1.5.4`](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/v3.9.5-rio.essencial-1.5.4) (ZIP `8,98 MiB (9.412.299 B)`, SHA-256 `2f8cc8fbf07888eb3f585eadb5c3872bbb7cfe7ad72cb3ceec02353a3626a477`; ZIP fonte/testes `30,74 MiB (32.236.853 B)`, SHA-256 `620e5db39b6731b473c2b65870c505de75cf5970190ea8e1f30027a0860a0b07`). Re-auditado diretamente sobre o ZIP compilado publicado (`tarjar-44P4E374.js` fail-closed em 4 cenários adversariais + paridade com Login `1.3.3`).
- **Portal Público Vercel (`publicacao-sei-rio`):** publicado no commit `14358983`, deploy `dpl_AVBG9iW7r8z76gQXAGhmacCnNUkb` (`index.html` `32.204 B`, SHA-256 `bfcf22256d4412b48b2aae0ba99c22c09c8841d80f49c1b497e20b2cd3015a4c`; `privacidade.html` `13.296 B`, SHA-256 `f8dc08cd4220ef512bb19bb5f1e3bf9e88a1a8f26aafd2279a8f4ccc4dfaceb3`; HTTP 200, paridade bit a bit e 6 cabeçalhos de segurança ativos).
- **Governança de CI (`master`):** commit `56bcc682` removeu o gatilho automático `push` do workflow legado `.github/workflows/pages.yml` (mantido apenas `workflow_dispatch:`), eliminando falhas falso-vermelhas no GitHub Actions em pushes para `master`.

### Publicação Plus 1.5.3 e Portal atualizado (07/12/2026)

- **SEIRIO Plus 1.5.3 (`3.9.5.15`):** integrado via [PR #24](https://github.com/WilsonMPeixoto-2/SEIRIO/pull/24) (`800a570c`) e publicado pelo workflow [`47764218092`](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/47764218092) na release [`v3.9.5-rio.essencial-1.5.3`](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/v3.9.5-rio.essencial-1.5.3) (ZIP `8,97 MiB (9.409.575 B)`, SHA-256 `9c1c2e85dfd4c4f0c4cbe234e4b0318e7a038ea587596146669bd3940afafb28`; ZIP fonte/testes `30,74 MiB (32.229.390 B)`, SHA-256 `a6f7f2c10127ace807814f2ad7e783f177c2868c609e8f56a0c9fccf45ebc073`).
- **Portal Público Vercel (`publicacao-sei-rio`):** publicado no commit `caf9443c`, deploy `dpl_9NTqzx7ro7PXBSLxkwvsFd8a1UBS` (`index.html` `31.531 B`, SHA-256 `df86e8f8427daac4e61b7234b231e67147653e6bf841633cc726a4abbb9cbaaa`; `privacidade.html` `12.981 B`, SHA-256 `c5cb54e97cddf51550cb91149e33fb59d3a45727313f36af18c40bc1efe53ef3`; HTTP 200, paridade bit a bit e 6 cabeçalhos de segurança ativos).

### Publicação Plus 1.5.2, Login 1.3.3 e Portal atualizado (06/12/2026)

- **SEIRIO Plus 1.5.2 (`3.9.5.14`):** integrado via [PR #21](https://github.com/WilsonMPeixoto-2/SEIRIO/pull/21) (`ec696986`) e publicado pelo workflow [`47715036977`](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/47715036977) na release [`v3.9.5-rio.essencial-1.5.2`](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/v3.9.5-rio.essencial-1.5.2) (ZIP `8,97 MiB (9.405.025 B)`, SHA-256 `f05864f09517bbf55c02d3b2e63af07489dafbb33f7a2bbe81dfc4943358400e`; ZIP fonte/testes `30,72 MiB (32.210.622 B)`, SHA-256 `be4fad1cba49911e1e3f4030997ce291f3e0afd52b5bb287e8fc494a0e63530c`).
- **SEIRIO Login 1.3.3:** integrado via [PR #22](https://github.com/WilsonMPeixoto-2/SEIRIO/pull/22) (`d80ab786`) e publicado pelo workflow [`47714488485`](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/47714488485) na release [`acesso-legivel-v1.3.3`](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/acesso-legivel-v1.3.3) (ZIP `26.125 B`, SHA-256 `5df0322ce762948f817289399706529fa77a586fe7ca893df9bb925ced030d9d`), em paridade byte a byte com `essencial/overlay/login.js` (`fcc0d03c`) e `login.css` (`cf09a38a`).
- **Portal Público Vercel (`publicacao-sei-rio`):** publicado no commit `9e40d9ae` (correção responsiva da tabela de permissões sobre `5e429905`), deploy `dpl_E8ow385gxnFToXrcco8hLgvjMkCQ` (`index.html` `30.847 B`, SHA-256 `4d4866d364d0fc4f13bbe05e63787e1e14aed49679678701e4721bcb16a6e3d3`; `privacidade.html` `12.266 B`, SHA-256 `e7500054e841ec4f9bfad118499f660fcf03785933cb356048446b6c37b046d8`; HTTP 200, 6 cabeçalhos de segurança ativos e verificado ao vivo em Chrome desktop 1280px e mobile 360px sem overflow).

### Publicação Plus 1.5.1, CI Login 3.15.2 e Portal atualizado (06/12/2026)

- **SEIRIO Plus 1.5.1 (`3.9.5.13`):** integrado via [PR #19](https://github.com/WilsonMPeixoto-2/SEIRIO/pull/19) (`70d9c80f`) e publicado pelo workflow [`47613802244`](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/47613802244) na release [`v3.9.5-rio.essencial-1.5.1`](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/v3.9.5-rio.essencial-1.5.1) (ZIP `8,98 MiB (9.417.684 B)`, SHA-256 `79100e2a6a6e6666c6631edbc46ae1a0a13f8ed551cf33598fa11b2959733355`; ZIP fonte/testes `30,70 MiB (32.194.180 B)`, SHA-256 `82445d8b0dec312ed336a8c99002217b12d206d041f5dd87bb1781f23ad16f3c`).
- **SEIRIO Login CI (`acesso-legivel-1-3`):** integrado via [PR #20](https://github.com/WilsonMPeixoto-2/SEIRIO/pull/20) e validado pelo workflow [`47613285239`](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/47613285239) em `Python 3.15.2` + `upload-artifact v7.0.2` preservando intacta a release [`acesso-legivel-v1.3.2`](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/acesso-legivel-v1.3.2).
- **Portal Público Vercel (`publicacao-sei-rio`):** publicado no commit `9ad2712f`, deploy `dpl_GsGWUGaijqgCakx7wAYSWrFqkUTS` (`index.html` SHA-256 `3853156ae62a1970180fc5ccbb279d58e3ad6c4e79a91e7060000021ddd74eb3`, `privacidade.html` SHA-256 `5ea3b12ab6c29a2c82502e7a37537b6cbb8992d50cd381d2fa5581c400df6d12`, 6 cabeçalhos de segurança ativos) e branch `master` sincronizada (`2c7d8f7c`, incluindo `pages.yml` com SHAs atualizados).

### Publicação Plus 1.5.0, Login 1.3.2 e Portal atualizado (06/12/2026)

- **SEIRIO Plus 1.5.0 (`3.9.5.12`):** integrado via [PR #17](https://github.com/WilsonMPeixoto-2/SEIRIO/pull/17) (`0aefe1ac`) e publicado pelo workflow [`47608847953`](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/47608847953) na release [`v3.9.5-rio.essencial-1.5.0`](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/v3.9.5-rio.essencial-1.5.0) (ZIP `9,00 MiB (9.436.298 B)`, SHA-256 `0dcf81e7fd9cc4d41f21866516fa98fbd62efa4b9cd6d0a901cd1cd4be54c324`; ZIP fonte/testes SHA-256 `e3f33ffb7c62ce3699f15e0b762de7463038676d8464d68cfc60ae23d67b75a0`).
- **SEIRIO Login 1.3.2:** integrado via [PR #18](https://github.com/WilsonMPeixoto-2/SEIRIO/pull/18) (`b07ac2f5`) e publicado pelo workflow [`47608086951`](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/47608086951) na release [`acesso-legivel-v1.3.2`](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/acesso-legivel-v1.3.2) (ZIP `25.884 B`, SHA-256 `a726d61482bbf2bf676e9fc17812e5af6307d6c07b3854d1f640bc042db932da`).
- **Portal Público Vercel (`publicacao-sei-rio`):** publicado no commit `ccfeb6a2`, deploy `dpl_HLCShaermvpmdrMDGuMKGhPvwS85` (`index.html` SHA-256 `1b987e191ab1cc59059544cfbb7f44975710e08df012134918ce62c4b8e40a1c`, `privacidade.html` SHA-256 `f499bed0e19e53fe319b5587d490eb7ba21dd9cb1db26b4648c70938e347a9a7`, 6 cabeçalhos de segurança ativos).
- **Triagem PR #16:** integralmente incorporada e executada; PR #16 encerrada com referência à `1.5.0` e `1.3.2`.

### Publicação Plus 1.4.9, Login 1.3.1 e Portal endurecido (05/12/2026)

- **SEIRIO Plus 1.4.9 (`3.9.5.11`):** integrado via [PR #14](https://github.com/WilsonMPeixoto-2/SEIRIO/pull/14) (`d7f344ae`) e publicado pelo workflow [`47502500062`](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/47502500062) na release [`v3.9.5-rio.essencial-1.4.9`](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/v3.9.5-rio.essencial-1.4.9) (ZIP `9,00 MiB (9.435.329 B)`, SHA-256 `3052a727d3ba790f39aaac78df1945f27aa385c518aa644d7ed9b19385956f51`).
- **SEIRIO Login 1.3.1:** integrado via [PR #15](https://github.com/WilsonMPeixoto-2/SEIRIO/pull/15) (`a3e2c35f`) e publicado pelo workflow [`47500957705`](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/47500957705) na release [`acesso-legivel-v1.3.1`](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/acesso-legivel-v1.3.1) (ZIP `25.783 B`, SHA-256 `96d26af76ab067b8e8e8dd053b90f743d74321954962fdc03ea3df8f4357419e`).
- **Portal Público Vercel (`publicacao-sei-rio`):** publicado no commit `ad529cec`, deploy `dpl_2Q9YbN97T3V7mTL2J59efAN64jnf`, com `vercel.json` (CSP, HSTS, `nosniff`, `DENY`, `Referrer-Policy`, `Permissions-Policy`), página dedicada `/privacidade.html`, favicon SVG, `--line: #546f8c` e hashes SHA-256 inline (`index.html` SHA-256 `33048d6480edddd1ed0a017982ecaf60786f3c5884f9b633dcc24f4c56f93803`).
- **Governança:** GitHub Issues habilitado (`has_issues: true`), `master` sincronizada (`ab7ce88e`), workflows legados com SHA pinning, branches temporárias obsoletas removidas e `AGENTS.md` + `sei-rio-essencial-dev/SKILL.md` sincronizados.
