# Central pública de extensões SEIRIO

A central apresenta **SEIRIO Plus** (Essencial) e **SEIRIO Login** (Acesso Legível), com instalação no Chrome de computador, checksums SHA-256 inline, política de privacidade pública e referências técnicas.

- [Abrir a central pública](https://sei-rio-extensoes.vercel.app/)
- [Política de privacidade pública](https://sei-rio-extensoes.vercel.app/privacidade.html)

## Versões apresentadas

| Edição | Versão e estado | Código e arquivos |
| --- | --- | --- |
| **SEIRIO Plus** | Essencial 1.5.15 (`3.9.5.27`), estável no GitHub; homologação institucional por cenário pendente; lançamento em 30/12/2026 (Brasília) | [Release](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/v3.9.5-rio.essencial-1.5.15) · [Instalador](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/download/v3.9.5-rio.essencial-1.5.15/SEI_RIO_ESSENCIAL_1_5_15.zip) · [Fonte](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/download/v3.9.5-rio.essencial-1.5.15/SEI_RIO_ESSENCIAL_1_5_15_FONTE_TESTES.zip) · [CI](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/52848210346) |
| **SEIRIO Login** | Acesso Legível 1.3.3, estável no GitHub, zero permissões, instalação manual; lançamento em 06/12/2026 (Brasília) | [Release 1.3.3](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/acesso-legivel-v1.3.3) · [Fonte e montagem](https://github.com/WilsonMPeixoto-2/SEIRIO/archive/refs/tags/acesso-legivel-v1.3.3.zip) · [CI](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/47714488485) |

[Estado atual e roteiro do projeto](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/sei-rio-essencial-1-4/docs/continuity/README.md) · [Privacidade e permissões](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/master/docs/PRIVACIDADE_SEI_RIO.md) · [Política obrigatória de publicação](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/master/docs/POLITICA_PUBLICACAO.md)

## Arquivos publicados e cabeçalhos de segurança

A branch `publicacao-sei-rio` versiona os arquivos estáticos publicados no projeto Vercel `sei-rio-extensoes`:

- `site/index.html` → servido em `/` (HTML5 estático, zero JavaScript, SHA-256 inline e contraste WCAG 2.1 AA/AAA)
- `site/privacidade.html` → servido em `/privacidade.html` (Política de Privacidade LGPD + declarações Chrome Web Store)
- `site/vercel.json` → configura `Content-Security-Policy`, `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy` e `Permissions-Policy`

## Atualizar a central

Seguir obrigatoriamente a [política de sincronização documental](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/master/docs/POLITICA_PUBLICACAO.md), atualizar o catálogo de releases e verificar as quatro branches e a produção no mesmo ciclo de entrega.

1. Confirme a release, os ZIPs e os arquivos `SHA256SUMS.txt` no GitHub antes de trocar os downloads.
2. Atualize `site/index.html`, `site/privacidade.html` (quando permissões ou versões mudarem) e `site/README.md`, mantendo os hashes SHA-256 e links das tags exatas. Exiba junto a cada botão de download a data de lançamento da respectiva release (`published_at` do catálogo em horário de Brasília), com o marcador semântico `<p class="subline release-date" data-product="plus">Publicado em <time datetime="AAAA-MM-DD">DD/MM/AAAA</time></p>` (use `data-product="login"` na edição Login).
3. Versione na branch `publicacao-sei-rio`, publique o deploy de produção na Vercel (`index.html`, `privacidade.html`, `vercel.json`) e confirme HTTP 200, cabeçalhos de segurança e SHA-256 idêntico ao commit. Registre o commit e o deploy em [docs/continuity/README.md](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/sei-rio-essencial-1-4/docs/continuity/README.md#publicação-e-verificação).

## Créditos e licença das extensões

O SEIRIO deriva do SEI Pro Lab de Pedro Soares e colaboradores. Agradecemos a Pedro Soares e às pessoas que contribuem para o SEI Pro pelo trabalho que serviu de base a esta adaptação. A central exibe a licença **GNU AGPL-3.0**, os créditos (incluindo Font Awesome Free 5.15.4 e Lucide ISC) e o acesso gratuito à fonte de cada edição junto ao download. [Créditos](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/master/CREDITOS.md) · [Origem, avisos e fontes por versão](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/master/docs/LICENCA-E-FONTES.md)

## Histórico resumido

- `cab4e8e4`: criação da central pública (04/12/2026) com Login 1.3.0 e Plus 1.4.3.
- `7af8cfd0` → `a3cb8842` → `704e9bd0` → `0622c15e` → `33285108`: atualizações para Plus 1.4.4 / 1.4.8, adoção da identidade SEIRIO, migração para `WilsonMPeixoto-2/SEIRIO` e revisão de autoria/licença.
- **05/12/2026 (Plus 1.4.9 + Login 1.3.1):** inclusão de `vercel.json` (CSP/HSTS/DENY/nosniff), página dedicada `/privacidade.html`, favicon SVG, contraste `--line: #546f8c` (≥ 3:1) e hashes SHA-256 inline.
- **06/12/2026 (Plus 1.5.0 + Login 1.3.2):** atualização dos downloads, hashes SHA-256, execuções CI e política de privacidade refletindo o isolamento de credenciais de Bases de Dados em `chrome.storage.local`, endurecimento de sincronização e adoção seletiva da v3.9.7.
- **06/12/2026 (Plus 1.5.1):** atualização de dependências npm (`npm audit` zerado) e 6 bibliotecas embutidas (Font Awesome Free 5.15.4, Moment 2.31.0, Papa Parse 5.7.1, Leaflet 1.9.4, Mammoth 1.13.1, html-to-docx 1.24.0).
- **06/12/2026 (Plus 1.5.2 + Login 1.3.3):** atualização dos downloads, hashes SHA-256, execuções CI (`47715036977` / `47714488485`) e alinhamento completo da política de privacidade (incluindo a projeção opcional sem `API_KEY` do módulo `gerenciaratividades`).
- **07/12/2026 (Plus 1.5.3):** endurecimento operacional de 1ª rodada (tarjamento de PDF em 4 provas, confirmação de envio de documentos, lista fresca de anexos, cliente MCP/rotinas, coordenação atômica de lotes, zero `KEY_USER` em `localStorage`, contraste em `options.html`/`agente.html`, CI `47764218092`).
- **07/12/2026 (Plus 1.5.4):** endurecimento de 2ª rodada (tarjamento fail-closed em cancelamento/texto nulo/catálogo/kerning, confirmação por `URLSearchParams` em `processos-lote`, trava atômica em `acoes-lote`, `redirect: "error"` em IA/MCP, classificação HTTP/sessão em `sei-nucleo`, validação de origem em `init_db.js`, CI `47813544812`).
- **07/12/2026 (Plus 1.5.5):** sincronização com a release estável `fc2fe4fb` e CI `47864755733`. Atualizados os links, hashes do instalador e fontes publicados e política de privacidade. Transporte HTTP, ponte do Assistente e executor de lotes corrigidos; integração externa legada Gerenciar Atividades suspensa com perfis preservados. Login 1.3.3 e cabeçalhos de segurança mantidos.
- **14/12/2026 (Plus 1.5.6):** sincronização com a release estável `49e47e75` (PR #34) e CI `49376182073` (35 regressões + 19 testes Chromium MV3 + 28 suítes TypeScript). Inclui pesquisa documental assistida com variantes/cobertura, blocos de assinatura em lote com paginação completa de `#frmBlocoLista`, cancelamento limpo (`Parar`) e persistência de resultados na sessão, proteção de rascunhos no Modelo Limpo, limites SEI 5 nas Ferramentas de PDF, trava de intenção em TinyURL/CodeCogs e remoção física dos scripts externos legados suspensos. Login 1.3.3 e cabeçalhos de segurança mantidos.
- **14/12/2026 (Plus 1.5.7):** sincronização com a release estável `207b73b9` (PRs #35 e #36 + evolução seletiva `v3.9.8`) e CI `49402120287` (36 regressões + 21 testes Chromium MV3 + 28 suítes TypeScript). Inclui configuração rápida opcional do Google Gemini preservando 100% o modo multiprovedor, eliminação das 7 a 9 recargas ocultas na abertura de processos, correção de "Marcar como não visualizado" na unidade da sessão, Hipótese Legal opcional `fail-closed` e correção de certidão/recarga da árvore. Login 1.3.3 e cabeçalhos de segurança mantidos.

- **28/12/2026 (Plus 1.5.12):** Integra Gemini fase 3, exportação DOCX local fiel a tabelas, numeração e estilos, 29 atualizações transitivas, Node 26.15.1, Chart.js 4.6.4 e Dropzone 6.3.5. Sem alteração de permissões no lote de manutenção. [Release](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/v3.9.5-rio.essencial-1.5.12) · [CI](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/52233329502); Login 1.3.3 preservado.
- **28/12/2026 (Plus 1.5.13):** Identidade visual municipal alinhada à central SEIRIO: ícones próprios, cabeçalhos azul-marinho e ciano em Configurações, Ferramentas de PDF, Assistente de IA e Estúdio de Fluxo, e títulos e rótulos SEIRIO Plus na interface. Temas escolhidos, créditos, permissões, contratos e dados preservados; Login 1.3.3 inalterado. 47 testes de montagem/regressão, 22 no Chromium e as suítes dos 28 módulos aprovados. [Release](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/v3.9.5-rio.essencial-1.5.13) · [CI](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/52239698782).
- **29/12/2026 (Plus 1.5.14):** Assistente de IA redesenhado para uso diário: tema claro/escuro/automático WCAG AA sincronizado com o SEI, atalho de 1 clique na barra superior do SEI, tela inicial acolhedora, 4 modelos estruturais editáveis da rotina 4ª CRE/GAD (SDP/PDDE, baixa de bens, checklist documental e despacho/nota técnica) com popover pesquisável e configurações em 2 níveis (Essencial e Opções avançadas). Créditos, permissões, contratos e Login 1.3.3 preservados. 47 testes de montagem/regressão, 25 no Chromium e as suítes dos 28 módulos aprovados. [Release](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/v3.9.5-rio.essencial-1.5.15) · [CI](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/52848210346).
- **30/12/2026 (Plus 1.5.15):** Busca inteligente multi-metadados no Assistente de IA (caixa ao vivo, favoritos, histórico, índice local passivo anti-sigiloso e pesquisa completa `#frmPesquisaProtocolo`, padrões SME-RJ `4ª CRE`/`R.A 31` e apelidos locais), descoberta de setores e pessoas sem processo aberto (`sei_buscar_referencias`, `sei_opcoes`), abertura segura (`sei_abrir`), confiabilidade operacional (PR #86) e interface mais limpa com alternador Claro/Escuro visível e cartão Pesquisar no SEI em destaque. Sem novas permissões, sem cobrança automática e sem envio automático de documentos. [Release](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/v3.9.5-rio.essencial-1.5.15) · [CI](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/52848210346); Login 1.3.3 preservado.
