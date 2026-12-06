# Estado atual e desenvolvimento futuro do SEIRIO

Atualizado em 6 de dezembro de 2026. Este índice reúne as versões estáveis prontas para teste e Chrome Web Store, o próximo passo e as propostas de desenvolvimento. Os registros por versão documentam as decisões, os testes e as publicações de cada etapa.

## Versões disponíveis

| Edição | Estado | Evidência |
| --- | --- | --- |
| **SEIRIO Plus (Essencial) 1.5.0** | Release estável no GitHub (`3.9.5.12`). Endurecimento completo de segurança/privacidade/concorrência (`espelho.ts`, segredos de Bases de Dados em `chrome.storage.local`, validação estrita de import/export, Web Locks, recarga segura de atribuições, zero rede sem chave, botão Painel Lateral) + correções seletivas `v3.9.7` sem regressões (Filerobot/Chosen/ChosenImage oficiais sem Scaleflex, compressão única `#95`, aviso/restauração de filtro paginado `#91` WCAG AA, preservação de plugins jQuery com jQuery 4.1.0, remoção do `modalLink.js`). | Publicada em 06/12/2026 (Brasília), no commit `0aefe1ac`. [Release](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/v3.9.5-rio.essencial-1.5.0) · [CI de validação e publicação](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/47608847953) · [Registro detalhado](SEIRIO_PLUS_1_5_0.md) |
| **SEIRIO Login (Acesso Legível) 1.3.2** | Release estável no GitHub (`1.3.2`, zero permissões). Paridade byte a byte com `login.js` do Plus 1.5.0: ciclo de vida `pagehide`/`pageshow` (bfcache), reconexão ao substituir `#pwdSenha` sem `.masked` e limpeza do timer de 20 s. Pronta para homologação e Chrome Web Store. | Publicada em 06/12/2026 (Brasília), no commit `b07ac2f5`. [Release](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/acesso-legivel-v1.3.2) · [CI do Login](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/47608086951) |

A **1.5.0** passou em **30 regressões**, **13 testes com a extensão instalada em Chromium MV3** (incluindo isolamento de segredos fora do `sync`, zero rede externa sem chave e isolamento negativo de host), **351 combinações de contraste** e **28 suítes TypeScript** (com os ZIPs conferidos por SHA-256). O **Login 1.3.2** passou em **12 testes automatizados no Chromium** (incluindo Gerenciador de Senhas, CAPTCHA, `MaskedPassword` tardio e `pagehide`/`pageshow`). [Evidências, correções e hashes da 1.5.0 e 1.3.2](SEIRIO_PLUS_1_5_0.md)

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

O próximo marco é homologar a **1.5.0** e o **Login 1.3.2** em sessão real no SEI.Rio e submeter ambos à Chrome Web Store (usando [`CHROMEWEBSTORE.md`](../../CHROMEWEBSTORE.md)). As propostas abaixo serão consideradas conforme a utilidade no trabalho diário e a maturidade da solução no SEI Pro original.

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

### Publicação Plus 1.5.0, Login 1.3.2 e Portal atualizado (06/12/2026)

- **SEIRIO Plus 1.5.0 (`3.9.5.12`):** integrado via [PR #17](https://github.com/WilsonMPeixoto-2/SEIRIO/pull/17) (`0aefe1ac`) e publicado pelo workflow [`47608847953`](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/47608847953) na release [`v3.9.5-rio.essencial-1.5.0`](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/v3.9.5-rio.essencial-1.5.0) (ZIP `9,00 MiB (9.436.298 B)`, SHA-256 `0dcf81e7fd9cc4d41f21866516fa98fbd62efa4b9cd6d0a901cd1cd4be54c324`; ZIP fonte/testes SHA-256 `e3f33ffb7c62ce3699f15e0b762de7463038676d8464d68cfc60ae23d67b75a0`).
- **SEIRIO Login 1.3.2:** integrado via [PR #18](https://github.com/WilsonMPeixoto-2/SEIRIO/pull/18) (`b07ac2f5`) e publicado pelo workflow [`47608086951`](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/47608086951) na release [`acesso-legivel-v1.3.2`](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/acesso-legivel-v1.3.2) (ZIP `25.884 B`, SHA-256 `a726d61482bbf2bf676e9fc17812e5af6307d6c07b3854d1f640bc042db932da`).
- **Portal Público Vercel (`publicacao-sei-rio`):** publicado no commit `ccfeb6a2`, deploy `dpl_8xLQGD1xHez9DLjvQNQ2BL2kH3Rd` (`index.html` SHA-256 `1b987e191ab1cc59059544cfbb7f44975710e08df012134918ce62c4b8e40a1c`, `privacidade.html` SHA-256 `f499bed0e19e53fe319b5587d490eb7ba21dd9cb1db26b4648c70938e347a9a7`, 6 cabeçalhos de segurança ativos).
- **Triagem PR #16:** integralmente incorporada e executada; PR #16 encerrada com referência à `1.5.0` e `1.3.2`.

### Publicação Plus 1.4.9, Login 1.3.1 e Portal endurecido (05/12/2026)

- **SEIRIO Plus 1.4.9 (`3.9.5.11`):** integrado via [PR #14](https://github.com/WilsonMPeixoto-2/SEIRIO/pull/14) (`d7f344ae`) e publicado pelo workflow [`47502500062`](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/47502500062) na release [`v3.9.5-rio.essencial-1.4.9`](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/v3.9.5-rio.essencial-1.4.9) (ZIP `9,00 MiB (9.435.329 B)`, SHA-256 `3052a727d3ba790f39aaac78df1945f27aa385c518aa644d7ed9b19385956f51`).
- **SEIRIO Login 1.3.1:** integrado via [PR #15](https://github.com/WilsonMPeixoto-2/SEIRIO/pull/15) (`a3e2c35f`) e publicado pelo workflow [`47500957705`](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/47500957705) na release [`acesso-legivel-v1.3.1`](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/acesso-legivel-v1.3.1) (ZIP `25.783 B`, SHA-256 `96d26af76ab067b8e8e8dd053b90f743d74321954962fdc03ea3df8f4357419e`).
- **Portal Público Vercel (`publicacao-sei-rio`):** publicado no commit `ad529cec`, deploy `dpl_2Q9YbN97T3V7mTL2J59efAN64jnf`, com `vercel.json` (CSP, HSTS, `nosniff`, `DENY`, `Referrer-Policy`, `Permissions-Policy`), página dedicada `/privacidade.html`, favicon SVG, `--line: #546f8c` e hashes SHA-256 inline (`index.html` SHA-256 `33048d6480edddd1ed0a017982ecaf60786f3c5884f9b633dcc24f4c56f93803`).
- **Governança:** GitHub Issues habilitado (`has_issues: true`), `master` sincronizada (`ab7ce88e`), workflows legados com SHA pinning, branches temporárias obsoletas removidas e `AGENTS.md` + `sei-rio-essencial-dev/SKILL.md` sincronizados.
