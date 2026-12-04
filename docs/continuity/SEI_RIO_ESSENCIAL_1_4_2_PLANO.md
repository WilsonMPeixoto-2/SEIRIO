# Plano de Implementação — SEI.RIO Essencial 1.4.2 (`contraste-essencial-1-4-2`)

> [!NOTE]
> Este plano consolida as correções aprovadas (**P0 + P1**) na branch `contraste-essencial-1-4-2` do workspace local repositório `WilsonMPeixoto-2/sei-pro`, respeitando todas as invariantes dos 28 módulos TypeScript, da suíte `estilo-avancado`, da skill [`sei-rio-essencial-dev`](../../.agents/skills/sei-rio-essencial-dev/SKILL.md) e dos guias do Modern Web Guidance (`color`, `contrast-color`, `dark-mode`).

---

## 1. Pacote P0 — Correção Integrada de Cores, Temas e Contraste WCAG 2.1 AA

| # | Componente / Arquivo | Problema Confirmado | Correção Planejada |
| --- | --- | --- | --- |
| **1** | `sei-comum/src/tema/paleta.ts` e `tokens.ts` | `--spro-destaque` só valida 4,5:1 contra `--spro-fundo`, falhando em `fundo-2`, `fundo-3`, `--spro-destaque-suave` (12%) e `--spro-destaque-medio` (22%) (`3,46–4,49:1`); `--spro-fraco` falha em placeholders (`2,90–4,11:1`). | 1) Validar `--spro-destaque` garantindo **≥ 4,5:1** contra todas as camadas de superfície (`fundo`, `fundo-2`, `fundo-3`, `pagina`), contra o mix real de `--spro-destaque-suave` (12%) e `--spro-destaque-medio` (18%), e contra `--spro-destaque-texto`.<br/>2) Ajustar `--spro-fraco` (`#5f6873` claro / `#8d96a0` escuro) e elevar piso em `superficiesDoFundo` de `2.7` para `4.5`, mantendo hierarquia visual com `--spro-suave` (`#4a535e` / `#adb4bc`).<br/>3) Reduzir `--spro-destaque-medio` para `18%` preservando distinção visual sem sacrificar saturação. |
| **2** | `estilo-avancado/estatico/base.css` e `casca.css` | Caixa do menu SEI 5 em `1,03:1` (`--spro-menu-texto` sobre `--spro-fundo-2`); abas jQuery UI `.ui-state-active` em `1,22–2,50:1`; `.ui-state-default` fixo claro; Bootstrap `.nav-tabs`/`.nav-pills` e `Chosen` `.chosen-drop` sem tema; `a.newLink:hover` com `#eee !important`; `#txtPesquisaRapida::placeholder` em `2,68–4,35:1`. | 1) Corrigir `base.css:50-54` e `216-220` para usar `var(--spro-texto)` (e `color: inherit` nos filhos).<br/>2) Estilizar `.ui-tabs`, `.ui-state-default`, `.ui-state-hover`, `.ui-state-focus`, `.ui-state-active`, `.nav-tabs`, `.nav-pills`, `.chosen-drop`/`.chosen-results` e `.newLink` com tokens `--spro-*`.<br/>3) Em `casca.css`, aplicar superfície de tema (`--spro-fundo-2` / `--spro-fundo`) e `--spro-texto`/`--spro-fraco` ao campo `#txtPesquisaRapida`, formando pílula coesa com o botão da lupa e garantindo ≥ 4,5:1 para qualquer cor de barra.<br/>4) Atualizar a allowlist em `estilo-avancado/tests/verificar-base-css.ts` somente para seletores que precisam vencer `!important` do `sei-pro.css`. |
| **3** | `estilo-avancado/src/pagina/documentos.ts` e `sei-comum/src/tema/adaptar.ts` | Botão *"Ver original"* (`(0,2,1)`) perde especificidade para `[data-spro-tema-ativo][data-spro-papel] body` (`(0,3,1)`), gerando texto preto sobre fundo escuro (`1,25:1`); `adaptarCor` valida texto só contra `FUNDO_ESCURO`, ignorando fundo adaptado da própria célula. | 1) Elevar seletor de `[data-spro-original]` para `(0,4,1)` sem `!important`, restaurando papel `#fff` + `#000` (`21:1`) e `color-scheme: light`.<br/>2) Adicionar parâmetro opcional `fundoAlvo` em `adaptarCor(css, "texto", fundoAlvo)` e usá-lo em `adaptarElemento` quando o elemento também tem fundo adaptado. |
| **4** | `essencial/overlay/{editor,tree,ai}.css` | Cores claras fixas hardcoded (`#f4f7fb`, `#174b7e`) desconectadas do tema e do modo escuro; `ai.css` usa `prefers-color-scheme` em vez de `data-spro-tema`. | Consumir `var(--spro-*, <fallback-claro>)` em `editor.css`, `tree.css` e `ai.css`, preservando o visual padrão quando `Estilo Avançado` está desligado e adaptando automaticamente a qualquer paleta e ao modo escuro quando ativo. |
| **5** | `js/sei-pro-all.js` (via `essencial/assemble.py`) | `initStyleBoxSlimPro()` ainda injeta `<style data-style="seipro-colorpage">` (limiar YIQ > 125) e `initSlimPro()` injeta `#iconDarkMode` legado mesmo com `data-spro-estilo2` ativo. | Proteger `openStyleBoxSlimPro()`, `setColorSlimPro()` e `htmlDarkMode` quando `data-spro-estilo2` estiver presente, mantendo `initToolbarOnTop()`. |
| **6** | `essencial/assemble.py` e `.github/workflows/validate-essencial.yml` | `estilo-avancado` não é recompilado no CI nem copiado pelo `assemble.py` (`init_estilo.js` congelado de 24/11 sem `FUNDOS`). | 1) Adicionar `estilo-avancado` ao loop de build do workflow e `essencial/README.md`.<br/>2) Adicionar `'js/init_estilo.js'` e `'js/estilo-avancado/opcoes.js'` a `ATUALIZACAO_BUILD_PATHS` em `assemble.py`.<br/>3) Ler `editor.css`, `tree.css` e `ai.css` diretamente de `essencial/overlay/` no modo `--atualizado`.<br/>4) Atualizar versão para `3.9.5.4` / `1.4.2 (núcleo 3.9.5)` e adicionar `'contraste-essencial-*'` ao gatilho `push` do workflow (sem auto-publicação na branch de trabalho). |

---

## 2. Pacote P1 — Estabilidade jQuery 4 e Background MV3 (via `essencial/assemble.py`)

| # | Alvo | Ajuste |
| --- | --- | --- |
| **1** | `js/modules/editor/citacao.js:93` | Incluir `'modules/editor/citacao.js'` na substituição `$.isArray(` → `Array.isArray(`. |
| **2** | `js/sei-pro-atividades.js` (7 ocorrências) | Substituir `validation: $.isNumeric,` por função pura equivalente `validation: function (v) { return !isNaN(parseFloat(v)) && isFinite(v); },`. |
| **3** | `background.js:154` | Trocar `icons/menu/botpro_icon.svg` por ícone PNG existente (`icons/lab/icon-128.png`) em `chrome.notifications.create()`. |
| **4** | `background.js:25-29` | Apontar `onInstalled` para a página de releases do SEI.RIO Essencial (`https://github.com/WilsonMPeixoto-2/sei-pro/releases/latest`) em vez do site upstream `seipro.app`. |
| **5** | `essencial/assemble.py` | Evitar escrita/deleção ociosa de `jquery.min.js` (3.8.0) no modo `--atualizado`. *(Verificado na pesquisa: `js/init_db.js:30` está dentro de bloco comentado inativo, não requerendo patch adicional.)* |

---

## 3. Estratégia de Verificação em 4 Camadas

1. **Testes Unitários + Matriz Matemática WCAG (`sei-comum` e `estilo-avancado`):** expandir `verificar-paleta.ts`, `verificar-tema.ts`, `verificar-documentos.ts` e `verificar-base-css.ts` garantindo **≥ 4,5:1** em todas as 18 paletas + cores livres extremas × claro/escuro × todas as superfícies (`fundo`, `fundo-2`, `fundo-3`, `destaque-suave`, `destaque-medio`, `destaque-texto`, `fraco`).
2. **Compilação & Lint Locais (`tsc --noEmit`, `biome`, `build.mjs` ASCII-only):** executar localmente para `sei-comum`, `estilo-avancado` e `opcoes-pagina`.
3. **Auditoria Visual e de Contraste no Chrome Real (subagente `browser` + `a11y-debugging`):** renderizar página fixture completa simulando SEI.Rio (barra superior + pesquisa rápida, caixa de menu SEI 5 `#divInfraAreaTelaE div[style*="f5f6f7"]`, abas jQuery UI + Bootstrap, linhas `infraTrSelecionada`/`infraTrMarcada`, inputs com placeholder, documento escurecido + botão *"Ver original"*, e painéis `essencial/editor` + `essencial/tree`) sob múltiplas paletas em modo Claro e Escuro, inspecionando contrastes computados e capturas visuais.
4. **CI Completo no GitHub Actions (`validate-essencial.yml`):** push na branch `contraste-essencial-1-4-2` + abertura de PR para `sei-rio-essencial-1-4` validando todos os **28 módulos TS**, `assemble.py`, `diff -r essencial/overlay`, `node --check`, `test_essencial.py` (incluindo novos testes Playwright de contraste WCAG!) e `test_extensao_instalada.py` (extensão MV3 carregada no Chromium).
