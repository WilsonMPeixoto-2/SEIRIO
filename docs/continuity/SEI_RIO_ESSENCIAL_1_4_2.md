# SEI.RIO Essencial 1.4.2

## Origem

Após a publicação da [versão estável 1.4.1](https://github.com/WilsonMPeixoto-2/sei-pro/releases/tag/v3.9.5-rio.essencial-1.4.1) (`edef4fc4`, registro posterior em `b134d6f0`), foi conduzida uma auditoria técnica completa da extensão e do sistema de personalização de cores, temas e contraste, seguida pela implementação das correções P0 e P1 na branch `contraste-essencial-1-4-2`.

## Diagnóstico e correções aplicadas

### P0 — Cores, temas e contraste WCAG 2.1 AA

| Falha identificada na 1.4.1 | Causa-raiz | Correção na 1.4.2 |
| --- | --- | --- |
| Caixa do menu do SEI 5 com contraste **1,03:1** no tema claro (`#f2f4f7` sobre `#f6f7f9`) | `estilo-avancado/estatico/base.css` aplicava `--spro-menu-texto` (quase branco) sobre `--spro-fundo-2` (claro) | Substituído por `--spro-texto` (e `color: inherit` nos filhos) em `base.css` (`15,4:1` claro / `12,4:1` escuro) |
| Abas jQuery UI (`.ui-tabs` / `.ui-state-active`) entre **1,22:1 e 2,50:1** | `:root[data-spro-tema-ativo] a` (`0,2,1`) sobrescrevia `.ui-state-active a` (`0,1,1`) sobre `#007fff` fixo do `jquery-ui.css`; abas Bootstrap e Chosen sem regras | Adicionadas regras completas com tokens `--spro-*` para `.ui-tabs`, `.ui-state-default/hover/focus/active`, `.nav-tabs`, `.nav-pills`, `.chosen-drop`/`.chosen-results` e `.newLink` |
| Links em linhas selecionadas/marcadas (`tr.infraTrSelecionada`, `tr.infraTrMarcada`) entre **3,46:1 e 4,49:1** | `derivarBarra()` validava `--spro-destaque` apenas contra `--spro-fundo`, sem considerar `fundo-2`, `fundo-3`, `--spro-destaque-suave` (12%) e `--spro-destaque-medio` (22%) | `sei-comum/src/tema/paleta.ts` e `tokens.ts` agora validam `--spro-destaque` em **≥ 4,5:1** contra todas as 4 camadas de superfície, contra os mixes `12%` e `18%` e contra `--spro-destaque-texto` |
| Placeholders entre **2,68:1 e 4,11:1** (`--spro-fraco` e `#txtPesquisaRapida::placeholder`) | `--spro-fraco` com piso `2,7:1` (`#8b939c`/`#767e87`) e pesquisa rápida translúcida sobre a cor da barra | `--spro-fraco` ajustado para `#5f6873` (claro) / `#919aa4` (escuro) com piso `4,5:1` e `opacity: 1`; `#txtPesquisaRapida` usa superfície do tema (`--spro-fundo-2`/`--spro-fundo`) |
| Botão **Ver original** e realce em documentos escuros (**1,25:1** / atributo `"ft"` inválido) | `:root[data-spro-original] body` (`0,2,1`) perdia para `[data-spro-tema-ativo][data-spro-papel] body` (`0,3,1`); `documentos.ts` concatenava `"f"` e `"t"` sem espaço (`"ft"`), quebrando o seletor `[data-spro-adaptado~="t"]`; `adaptarCor` não checava o fundo adaptado da própria célula | Seletor de **Ver original** elevado para `(0,4,1)` (`21:1`) + `color-scheme: light`; `data-spro-adaptado` agora separa tokens por espaço (`"f t"`); `adaptarCor` recebe o fundo adaptado da célula como referência |
| Overlays municipais com cores claras fixas | `essencial/overlay/{editor,tree,ai}.css` usavam hex fixos sem `var(--spro-*)` | Atualizados para `var(--spro-*, <fallback-claro>)` e lidos diretamente de `essencial/overlay/` no `assemble.py` |
| Drift de build de `estilo-avancado` e conflito com `colorSlimPro` legado | `init_estilo.js` vinha congelado da base de 24/11; `initStyleBoxSlimPro` ainda injetava `seipro-colorpage` e `#iconDarkMode` | `estilo-avancado` incluído no build (`validate-essencial.yml`) e em `ATUALIZACAO_BUILD_PATHS` (`js/init_estilo.js` e `js/estilo-avancado/opcoes.js`); `sei-pro-all.js` protegido por `data-spro-estilo2` |

### P1 — Estabilidade jQuery 4 e Service Worker MV3

- `js/modules/editor/citacao.js`: `$.isArray(` substituído por `Array.isArray(`.
- `js/sei-pro-atividades.js`: todas as 7 ocorrências de `validation: $.isNumeric,` substituídas por função pura equivalente.
- `background.js`: ícone da notificação de rotina trocado de `icons/menu/botpro_icon.svg` para `icons/lab/icon-128.png` (PNG raster), e aba de instalação/atualização direcionada para `https://github.com/WilsonMPeixoto-2/sei-pro/releases/latest`.
- `essencial/assemble.py`: eliminada a cópia ociosa de `jquery.min.js` (3.8.0) no modo `--atualizado`. *(Verificação técnica confirmou que `js/init_db.js:30` está em bloco comentado inativo.)*

## Validação

- **Módulos TypeScript (`sei-comum`, `estilo-avancado`, `opcoes-pagina`):** `tsc --noEmit` aprovado; `sei-comum` com **961 verificações** (incluindo matriz de 2.024 cores × 4 camadas × mixes 12%/18% × `--spro-destaque-texto` e todos os 9 tons `FUNDOS` com ≥ 4,5:1); `estilo-avancado` com **134 verificações** (incluindo `verificar-base-css.ts`, especificidade de **Ver original** e texto sobre célula colorida adaptada); `opcoes-pagina` com **674 verificações**; bundles `js/init_estilo.js` e `js/estilo-avancado/opcoes.js` aprovados na verificação ASCII-only.
- **Inspeção visual e de contraste no Chrome real (DevTools / `a11y-debugging`):** fixture completa com folhas `jquery-ui.css`, `sei-pro.css`, `editor.css`, `tree.css` e `init_estilo.js` recompilado validada em múltiplas paletas (claro e escuro) com zero violações WCAG 2.1 AA (< 4,5:1).
- **Esteira CI (GitHub Actions):** execução completa em `contraste-essencial-1-4-2` cobrindo os 28 módulos TypeScript, montagem reproduzível, `diff -r essencial/overlay`, `node --check`, 14 regressões Playwright (incluindo a nova suíte de contraste WCAG em 7 paletas × 2 modos + **Ver original**) e 7 testes MV3 com a extensão instalada no Chromium.
- **Verificação de campo pendente:** homologação em sessão institucional autenticada no SEI.Rio.
