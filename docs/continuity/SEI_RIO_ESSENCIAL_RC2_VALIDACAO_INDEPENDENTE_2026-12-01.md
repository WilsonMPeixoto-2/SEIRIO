# Validação independente da RC2 — 01/12/2026

## Resultado
A versão 1.4 RC2 publicada permanece candidata à homologação. Não houve alteração no código funcional nem nova release: não foi reproduzido defeito que justifique substituição antes da validação no Chrome institucional.

## Evidências executadas nesta rodada
- Branch antes deste registro: 8beebc250c01a47677ba5b263c90cf4590f76f10.
- CI 46733893666: todos os passos concluídos com sucesso, inclusive publicação, download e conferência do checksum.
- Artefato GitHub Actions 15533897964 efetivamente recuperado pelo conector; SHA-256 externo 6808312792c662497cd67183ac1be73590a5382175b9c438c3a50d1175a29ffc, CRC íntegro.
- Os dois ZIPs internos conferidos por sha256sum -c SHA256SUMS.txt.
- ZIP instalável: 17.913.742 bytes; SHA-256 1f460a8f41769585b1a7b2cba86b3202f95446c447c8216c345eb1823e8ee05a.
- ZIP fonte/testes: SHA-256 f61f3a30cf53ed430511efecb7f1774aec3c0397ba4c4dea780955d075ff702a.
- Verificação de integridade integral pelo script essencial/verify_files.py: 419 arquivos idênticos.
- Reexecução local da suíte essencial/test_essencial.py no Chromium: 9/9 testes aprovados (4,310 s). São dois testes estáticos e sete testes de comportamento em DOM simulado; requisições externas bloqueadas.
- Montagem independente com a base e o legado do ZIP técnico, usando essencial/assemble.py: 266 referências de recursos verificadas, 35 grupos de scripts, 419 arquivos. O ZIP reconstruído teve exatamente o mesmo tamanho e SHA-256 do publicado; diff -r dos diretórios extraídos sem divergências.
- node --check em todos os 196 arquivos JavaScript: aprovado.

## Bloqueios e próxima etapa
Foi tentado carregar a extensão descompactada em contexto persistente Chromium isolado, com acesso externo bloqueado. A navegação chrome://extensions/ retornou ERR_BLOCKED_BY_ADMINISTRATOR e não houve service workers detectados. Não foi comprovada a instalação nem a execução integral dos content scripts como extensão MV3 neste ambiente. Não se tentou contornar a política.

A próxima etapa é a homologação no Chrome Windows autorizado: desativar sem remover as versões antigas, instalar a RC2, verificar login e gerenciador de senhas, árvore e visualização, filtros, botão de ordenação (abrir ação nativa sem salvar apenas para teste), editor, ícone e abertura do Assistente de IA e console. A configuração Gemini depende da chave e da cota reais do usuário, separadas da assinatura Google AI Pro. Nenhuma chamada ao Gemini, transmissão de documentos institucionais, acesso a credenciais reais ou alteração processual foi efetuada. Preservar o rollback.

Release: https://github.com/WilsonMPeixoto-2/sei-pro/releases/tag/v3.9.5-rio.essencial-1.4-rc2
CI: https://github.com/WilsonMPeixoto-2/sei-pro/actions/runs/46733893666

## Retomada em 03/12/2026

- A RC2 permanece a pré-release mais recente do fork. A tag aponta para `8beebc250c01a47677ba5b263c90cf4590f76f10`. O commit posterior `f9eec1b4d4e99a1106ea34d85dee1b5595b3e7e1` acrescentou somente o presente registro de continuidade.
- Os dois ZIPs foram baixados novamente da release e passaram na conferência SHA-256 e no teste de CRC. Os 419 arquivos do ZIP instalável coincidiram com o índice de integridade. O log publicado registra nove testes aprovados, sendo dois estáticos e sete em navegador com páginas simuladas. Nesta retomada, os testes de navegador e a instalação no Chrome institucional ficaram fora da verificação.
- A [v3.9.5 oficial do SEI Pro](https://github.com/SEI-Pro/sei-pro/releases/tag/v3.9.5) foi publicada em 01/12/2026 e aponta para `d677998497e1f8af480ada803084f3ea67822286`. A [comparação com a base municipal da RC2](https://github.com/SEI-Pro/sei-pro/compare/WilsonMPeixoto-2:sei-rio-505...v3.9.5) mostra 77 commits exclusivos do oficial e quatro da ramificação municipal, a partir de `87249b4520afcd72e87b44ab0765e9c037df02e7`. Os dois pacotes têm tabela com colunas em % e modelo limpo. No ZIP oficial foram encontrados também os scripts de aviso de processo atribuído e da Base de Conhecimento em pastas, ausentes no instalável RC2, e a permissão opcional `idle`.
- Ponto de retomada da RC2: homologar no perfil Chrome Windows autorizado, iniciando pela instalação, login e preenchimento pelo gerenciador de senhas. Em seguida conferir árvore e filtros, abertura da ordenação nativa, editor e painel do Assistente. Registrar também a eventual necessidade de reaplicar configurações locais se o ID da extensão mudar. Se houver adoção posterior da base oficial, conferir primeiro as sobreposições de login, editor, árvore e Assistente e repetir os testes dessas áreas.

## Primeira rodada de atualização técnica em 03/12/2026

A candidata RC3 parte da extensão municipal completa. A comparação usa os arquivos do ZIP instalável e as declarações dos 26 módulos com `package.json`. As faixas dos módulos descrevem o código-fonte. A montagem da extensão usa como entrada o ZIP exato da base municipal.

| Componente | Ponto de partida | Resultado desta rodada |
| --- | --- | --- |
| DOMPurify | 3.2.5 no ZIP | 3.5.1 na RC3 |
| jQuery | 3.4.1 no ZIP | 3.8.0 na RC3. O 4.1.0 removeu APIs que ainda são usadas pela extensão, como `isArray` e `isNumeric`. |
| JSZip | 3.10.0 no ZIP | 3.10.2 na RC3 |
| jQuery UI e TableSorter | 1.12.1 e 2.31.3 no ZIP | 1.14.2 e 2.32.0 disponíveis. Avaliar em conjunto com os widgets e estilos legados. |
| Compilação TypeScript | TypeScript ^5.9.3 e esbuild ^0.25 nos módulos | TypeScript 7.0.2 e esbuild 0.28.2 disponíveis. Tratar a troca do compilador na recompilação e testar os módulos, porque a RC3 aplica as atualizações no pacote-base já compilado. |
| PDF e OCR | PDF.js 6.3.289, pdf-lib 2.9.1, Tesseract.js 7.0.0 e fflate 0.8.3 declarados | PDF.js 6.5.438 e pdf-lib 2.11.1 disponíveis. Atualização depende de testes do worker, fontes, PDF e OCR. Tesseract.js e fflate já estão nas versões estáveis verificadas. |
| Validação da RC3 | Python 3.13, Node.js 22 e Playwright 1.57 na esteira histórica | A nova esteira configura Python 3.14.10, Node.js 26.14.0 LTS e Playwright 1.65.3, com ações oficiais fixadas pelos commits. |

- A RC3 contém 422 arquivos. A comparação com a RC2 encontrou cinco arquivos modificados (três bibliotecas, manifesto e referência de fonte) e três licenças acrescentadas. As únicas diferenças do manifesto são a versão exibida e a versão numérica.
- A reconstrução local da RC2 reproduziu os 419 arquivos e o SHA-256 publicado. O SHA-256 da RC3 local foi `8efadaa1c829574e20318d57cdfd7adc40342d049f26449bb3f64df052d499d9`.
- Python 3.14.10, Playwright 1.65.3 e Chrome Headless Shell 159 executaram **12 de 12 testes na RC2 e 12 de 12 na RC3**. Os três casos acrescentados verificam limpeza de HTML da extensão, widgets que usam jQuery e gravação e reabertura de ZIP. O Node.js 26 verificou a sintaxe de 197 arquivos JavaScript e o actionlint validou o novo workflow.
- A execução local usa páginas simuladas. A tentativa com o Chrome completo foi impedida por uma restrição do ambiente. A instalação da candidata e a homologação em sessão real do SEI.Rio permanecem pendentes.

[Versões do jQuery](https://blog.jquery.com/2026/11/17/jquery-4-1-0-and-3-8-0-released-passing-the-torch/) · [Versões do DOMPurify](https://github.com/cure53/DOMPurify/releases) · [Histórico do JSZip](https://stuk.github.io/jszip/CHANGES.html) · [Versões do Node.js](https://nodejs.org/en/download/)

### Verificação no GitHub e prioridade para a próxima rodada

- A [execução 47236327338](https://github.com/WilsonMPeixoto-2/sei-pro/actions/runs/47236327338) aprovou as etapas de preparação, empacotamento, sintaxe e regressão da revisão `05c62e44811fe5e79977e98604cc7e7c00ed64cf`. O log confirma 12 testes e o mesmo SHA-256 do ZIP local. O [artefato 15787514182](https://github.com/WilsonMPeixoto-2/sei-pro/actions/runs/47236327338/artifacts/15787514182) contém o ZIP, o checksum e o log de testes.
- Além do PDF.js 6.3.289 usado pelas ferramentas novas, o manifesto ainda carrega `js/lib/pdfjs.js` 3.11.174 e seu worker em páginas do SEI. A busca estática no instalável não identificou chamadas diretas a esse par fora da declaração no manifesto. A versão aparece no intervalo afetado pelo [aviso da Mozilla](https://github.com/mozilla/pdf.js/security/advisories/GHSA-wgrm-67xf-hhpq). A situação de uso no SEI.Rio permanece por confirmar. Antes de retirar o par legado, testar visualização, leitura e exportação de documentos e conferir os pontos de entrada dos módulos atuais de PDF e Assistente.
- O próximo ciclo técnico deve conferir a retirada desse PDF.js legado e o carregamento real da extensão. A migração do jQuery 4 com os widgets associados e a recompilação dos módulos TypeScript podem seguir em alterações separadas, com testes que cubram cada integração.
