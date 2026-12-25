# Candidata de manutenção de dependências — Plus — 25/12/2026

Base de código: `393b3da12a21d82da6cd537331a01adb0db6d90a` (`sei-rio-essencial-1-4`, PR #60). A release publicada 1.5.10, os respectivos ZIPs, tags, catálogo e portal permanecem intactos. A candidata não se confunde com uma versão distribuída.

## Alterações confirmadas no npm / PyPI (registros oficiais, 25/12)

| Dependência | De | Para | Escopo |
| --- | --- | --- | --- |
| TypeScript | 7.0.2 | 7.1.2 | 28 módulos |
| @biomejs/biome | 2.6.10 | 2.6.12 | 16 módulos, lockfiles |
| acorn | 8.19.0 | 8.19.2 | editor |
| puppeteer-core | 26.1.0 | 26.3.0 | editor |
| htmlparser2 (via linkedom, dev) | 10.1.0 | 11.0.0 | 28 módulos, override explícito |
| domutils | 3.2.2 / 4.1.1 | 4.1.2 | 28 módulos, indireta |
| Playwright (Python) | 1.66.0 | 1.66.1 | testes |

A atualização ordinária (`npm update --package-lock-only`) não resolveu os alertas novos GHSA-42h4-gpjh-8xhf, GHSA-qx47-vpjg-465w, GHSA-f3vc-4w2g-4762 e outros do `domutils` antigo, pois LinkeDOM 0.18.15 requer `htmlparser2` ^10.1.0; instalar a versão 0.0.2 de LinkeDOM com `npm audit fix --force` seria regressão. Fixar apenas a transitiva HTMLParser2 elimina as três entradas de auditoria (LinkeDOM, HTMLParser2, DOMUtils) em todos os 28 módulos. HTMLParser2 12.0.0 também elimina os avisos, porém a suíte Documentos em Lote apontou uma diferença literal em entidades HTML de uma fixture CK4; mantivemos a intermediária 11.0.0, que retornou aos 965 resultados aprovados, sem enfraquecer asserções. Remover o override quando LinkeDOM adotar uma versão segura compatível. É dependência exclusiva de testes, não runtime.

Outras dependências diretas já estavam na versão estável corrente: `@types/chrome`, `@types/node`, `esbuild`, `fflate`, `fractional-indexing`, `linkedom`, `pdfjs-dist`, `@cantoo/pdf-lib`, `tesseract.js`, `tsx`. Lockfiles mantêm a portabilidade entre plataformas.

## Bundles oficiais de execução

| Biblioteca | De → para | SHA-256 do novo bundle (LF intactos) |
| --- | --- | --- |
| DOMPurify | 3.5.1 → 3.5.2 | `4393b00a2550753ce7ea2b54034f88d9a0759242af9d28c4315823ee52aaf4f9` |
| Papa Parse | 5.7.1 → 5.7.2 | `d2009fd09efaec312e3174c4b6c91ea9b6bf7896cab171de79794d535cb1910a` |
| @turbodocx/html-to-docx | 1.24.0 → 1.25.0 | `d8099557dee306777a170666bf4b208e729f6af8649aea45de695ceebe05c8d9` |

`npm pack` dos três pacotes e SHA-512 dos tarballs conferidos com integridade de origem; bundles browser selecionados nos próprios tarballs. Licenças permanecem byte a byte iguais às anteriores. Hashes da receita e asserções de versão foram atualizados; novo teste Chromium verifica sanitização negativa, leitura de CSV com delimitador dentro de aspas e conversão DOCX real com texto e tabela preservados. Nenhuma permissão da extensão ou módulo Login foi alterado. Font Awesome 5.15.4 preservado conforme política de licenciamento/compatibilidade e aliases existentes. Não atualizar para 7.x nem incorporar versões beta. Outras bibliotecas legadas maiores fora da política de atualização seletiva exigem homologação própria.

## Validação

- Instalação limpa `npm ci --ignore-scripts --no-audit --no-fund`: 28/28.
- `npm audit --package-lock-only --json`: 28/28, zero vulnerabilidades após override para HTMLParser2 11.0.0.
- Base municipal recuperada do release `v3.9.5-rio.1`, SHA-256 `e68d0a72c7753cffdbd446cbcce834383e97bb50fae13807be6f2507708db358`.
- Não alterar `dist/` congelado; testes em cópia isolada com `rebuild.py` → inventário → `assemble.py` e camadas reais.
- O CLI `tsx` teve socket auxiliar bloqueado pelo executor. As mesmas suítes podem executar sem alteração de código com `node --import tsx <script>` (carregador oficial); testes completos e checks Chromium serão registrados no PR. Chromium 161.0.8219.4 do Google foi obtido, mas a sandbox local impediu o socket de startup (EPERM); validar no CI de PR, sem sessão real municipal nem publicação.

Após aprovação explícita, avaliar incrementalmente a nova versão da extensão, notas candidatas, CI verde e política obrigatória de publicação. Não substituir versão/tag/ZIP já publicados, nem publicar automaticamente com esta candidata.
