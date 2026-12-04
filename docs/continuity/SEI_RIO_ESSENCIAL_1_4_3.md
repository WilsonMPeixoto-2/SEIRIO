# SEI.RIO Essencial 1.4.3

## Retomada em 4 de dezembro de 2026

A [PR #3](https://github.com/WilsonMPeixoto-2/sei-pro/pull/3) registrou a auditoria, as primeiras correções e as capturas. Os instaladores dos dois lados do commit de documentação `9e1e2f9` eram idênticos, com 436 arquivos e SHA-256 `78fed2bbd449ede787ea5cee8ce5cc88c0823f4510273c559f174278482a48df`. [CI da referência](https://github.com/WilsonMPeixoto-2/sei-pro/actions/runs/47276804427)

A [PR #4](https://github.com/WilsonMPeixoto-2/sei-pro/pull/4) acrescentou a cópia direta dos sete overlays, a revisão dos validadores numéricos de atividades e dos plugins de jQuery, o tema da Grade e de quatro janelas e a atualização do balão e do painel Projetos. Esta versão parte do commit `0bf6685` e incorpora essas mudanças. Naquele commit a CI interrompeu os testes ao encontrar contraste mínimo de 4,16:1 em Projetos. O último instalador da revisão complementar comprovadamente aprovado até então era o de `6ffe516`. [CI interrompida](https://github.com/WilsonMPeixoto-2/sei-pro/actions/runs/47322792733) · [Histórico da revisão complementar](SEI_RIO_ESSENCIAL_1_4_2_REVISAO_COMPLEMENTAR.md)

## Correções e verificação

- **Projetos.** As cores de texto de aviso, erro, sucesso e informação secundária passaram a usar proporção maior da cor de texto do tema. A matriz de 650 combinações agora lê as proporções diretamente da folha de estilo distribuída. O mínimo calculado para Projetos subiu de 4,16:1 para 4,84:1.
- **Controle e formulários.** A 1.4.2 da PR #3 aplicava duas camadas translúcidas ao pintar uma linha e a célula. Na combinação de tema claro e vermelho livre, o link resultava em 3,81:1 nos pixels da captura. O realce passou a ser uma única cor opaca, calculada a partir da superfície e da paleta. O teste passou a interpretar as cores CSS do navegador, inclusive com transparência, sem arredondar a razão usada na aprovação.
- **Busca, seleção e teclado.** Os controles de busca, o editor e o seletor de unidade recebem contornos visíveis, e o texto do Chosen acompanha o fundo. A regra do seletor conserva a borda de validação de campo obrigatório. A matriz no Chromium percorre as 18 paletas prontas e nove cores livres com os fundos de catálogo e dois fundos livres por esquema, num total de 351 combinações. Os critérios usados são [4,5:1 para texto normal](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) e [3:1 para limites identificadores dos controles](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html).
- **Grade.** A ajuda da busca e os selos já tinham recebido cores acessíveis na PR #4. A revisão acrescenta contornos para a busca e os filtros e permite que o selo de urgência quebre linha junto ao número do processo quando a coluna estiver estreita.
- **Login e PDF.** A suíte com a extensão instalada no Chromium exercita a alternância do olho no login municipal, a abertura de PDF no quadro do processo e a renderização e exportação de uma página do arquivo de teste. A montagem inclui os módulos recompilados e compara os arquivos do ZIP com suas fontes. [Como reproduzir](../../essencial/README.md)

No ensaio local do ZIP, os 18 testes de regressão passaram no Chromium 159. Na matriz de 351 combinações, o menor valor foi 5,0099:1 para texto e 4,5132:1 para contorno ou foco. Na Grade, a razão entre a borda e o interior da busca passou de 1,49:1 para 5,65:1 no claro e de 1,69:1 para 5,93:1 no escuro. O texto e o selo de urgência ficaram dentro da célula nas larguras de 768, 1024, 1280 e 1440 pixels no cenário municipal.

## Conferência institucional

Os testes usam páginas e anexos fictícios. A homologação autenticada na Prefeitura continua pendente. Na estação de trabalho, o roteiro é usar a cor e o fundo habituais, conferir busca, seleção de unidade, linha marcada e avisos em Projetos e abrir um anexo PDF na árvore de um processo autorizado.

## Integração, reprodutibilidade e evidências

A [PR #5](https://github.com/WilsonMPeixoto-2/sei-pro/pull/5) integrou as duas revisões anteriores na branch de distribuição em `28af183`. As execuções de [push](https://github.com/WilsonMPeixoto-2/sei-pro/actions/runs/47324281944) e da [PR](https://github.com/WilsonMPeixoto-2/sei-pro/actions/runs/47324304030) validaram os 28 módulos, os 18 testes de regressão e os oito testes com a extensão instalada. Estes incluem o painel Projetos em modos claro e escuro, o login e a leitura e exportação de PDF.

O instalador de 17.531.561 bytes contém 436 arquivos e tem SHA-256 `2b009310f4797af307563fede2e35a65279cb374376e7f630168ec66ebf0e3f0`. Os dois instaladores da CI e a reconstrução independente a partir do ZIP técnico, com Node 26.14.0 e Python 3.14.10, coincidiram byte a byte. Os 18 testes locais também passaram sobre o instalador extraído diretamente do GitHub.

As imagens mostram a Grade no Chromium com dados fictícios e o tema escuro. [Antes da correção](evidencias-1-4-3/grade-antes-escuro.png) · [Depois da correção](evidencias-1-4-3/grade-final-escuro.png)

Na consulta de 4/12/2026 a release mais recente publicada no projeto de origem era a [SEI Pro 3.9.5](https://github.com/SEI-Pro/sei-pro/releases/tag/v3.9.5). As versões estáveis consultadas no registro npm correspondiam às utilizadas para PDF.js (6.5.438), @cantoo/pdf-lib (2.11.1), Tesseract.js (7.0.0), fflate (0.8.3), jQuery (4.1.0), jQuery Migrate (4.0.2), DOMPurify (3.5.1), TypeScript (7.0.2) e esbuild (0.28.2).

## Publicação oficial

A [release estável 1.4.3](https://github.com/WilsonMPeixoto-2/sei-pro/releases/tag/v3.9.5-rio.essencial-1.4.3) foi publicada em 4 de dezembro de 2026 às 08h31 (Brasília). A tag aponta para `28af183523f85d5f003d14624f618e6d93bdb22c`. A [CI da branch estável](https://github.com/WilsonMPeixoto-2/sei-pro/actions/runs/47325264285) repetiu os testes e promoveu a release. Após a publicação, a consulta ao GitHub confirmou a marcação como última versão estável. O instalador e o pacote técnico foram baixados pelos links públicos e seus SHA-256 foram verificados. O instalador público coincide byte a byte com o aprovado na PR #5. O pacote técnico publicado tem SHA-256 `b2406801092042c26244744952a4f898e8eebf59a6bb8c1e17df4498d7a09785`.
