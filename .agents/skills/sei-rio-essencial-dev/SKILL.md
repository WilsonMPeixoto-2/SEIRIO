---
name: sei-rio-essencial-dev
description: >-
  Workflow, architecture invariants, WCAG contrast rules, Chrome MV3 guardrails,
  and release procedures for maintaining the SEIRIO extensions ecosystem
  (WilsonMPeixoto-2/SEIRIO: SEIRIO Plus / SEI.RIO Essencial, SEIRIO Login / Acesso Legível,
  and Vercel portal). Use whenever editing, building, testing, auditing, or releasing
  SEIRIO modules, themes, overlays, login scripts, assemble.py/rebuild.py, docs, or CI workflows.
---

# SEIRIO Extensions Development Runbook

Use this runbook whenever working on `WilsonMPeixoto-2/SEIRIO` (GitHub repo ID `1469452592`; default local checkout: `C:\Users\Wilson\.gemini\antigravity\scratch\sei-pro`).

## 1. Repository Tracks & Product Boundaries

1. **Four permanent branches (never push untested changes straight to them; validate via feature branch + PR + CI):**
   - `sei-rio-essencial-1-4`: Complete Chrome MV3 extension (**SEIRIO Plus — SEI.RIO Essencial**). Direct push triggers automatic release publication in `validate-essencial.yml`.
   - `acesso-legivel-1-3`: Standalone login-only Chrome MV3 extension (**SEIRIO Login — Acesso Legível**).
   - `publicacao-sei-rio`: Static Vercel download portal (`site/index.html`, `site/privacidade.html`, `vercel.json`, zero JS).
   - `master`: Default GitHub landing branch (`README.md` + credits/license links; code tree lags behind `sei-rio-essencial-1-4`).
2. **Dual-product Login Parity & CI Isolation Warning:**
   - Keep `essencial/overlay/login.{js,css}` and `acesso-legivel/login.{js,css}` byte-identical (LF endings). Do not modify Login for unrelated Plus features.
   - `validate-acesso-legivel.yml` lives **only** on `acesso-legivel-1-3`; editing `essencial/overlay/login.*` on `sei-rio-essencial-1-4` does NOT trigger the Login CI automatically — always port and validate changes on both tracks.
3. **Target Host & Test Isolation:**
   - Target institutional host: `https://prefeitura.sei.rio`. Never transmit institutional data, real credentials, or live SEI requests during automated tests (all Playwright/Chromium tests must abort network requests).

## 2. Selective Upstream Evolution (Mandatory Policy — 2026-12-04)

- The validated municipal release is canonical; **never** wholesale-replace it with a new upstream `SEI-Pro/sei-pro` release.
- Evaluate each upstream change for actual utility in SEI.Rio 5.0.5, dependencies, WCAG contrast, keyboard accessibility, interaction states, privacy, and risk — then **incorporate, adapt, reimplement, or reject**.
- **Out of scope unless explicitly requested:** server-side PHP modules, Google Docs export / unauthorized external document transfer, upstream login styling (`init_estilo_login.js`), and unauthorized permission widening.
- Preserve AGPL-3.0 credits/licenses and **never** bundle commercially licensed assets (e.g., Font Awesome Pro) into open-source releases (use Font Awesome Free 5.15.4 `.woff2` only).
- A failing test blocks the release; **never weaken a test** to make CI green.

## 3. Build Parity & Zero-Drift Architecture

1. **Single build pipeline (`rebuild.py` → `inventario-build.json` → `assemble.py`):**
   - All 28 TypeScript modules share `essencial/receita-build.mjs`.
   - `essencial/rebuild.py` compiles every `*/package.json` module into an isolated staging directory (`build/municipal/`) and writes `inventario-build.json` with SHA-256 hashes and esbuild transitive `inputs`.
   - `essencial/assemble.py --atualizado build/municipal` layers all inventoried outputs, `essencial/overlay/*` (must remain LF byte-identical to `essencial/` in the ZIP), and SHA-verified vendored libs over `sei-pro-rio-5.0.5.zip`.
   - **Never treat Git's `dist/` folder as the build target:** `dist/` is frozen from `2026-11-23`. Beware that `validate-essencial.yml` overlays `build/municipal/` onto `dist/` in a temp workspace before running `npm run verificar`, whereas running `npm run verificar` locally reads the stale `dist/`.
   - Any file intentionally kept from the municipal base must have a SHA-pinned entry and justification in `essencial/build-exclusions.json`.
2. **Vendored Library Verification (`js/lib/`):**
   - Never trust top comment headers on minified third-party bundles (e.g., `moment.min.js` previously had a `2.29.4` header over internal `version="2.24.0"` / CVE-2022-31129). Always verify internal version strings, LF endings, and license headers before shipping.

## 4. Chrome MV3, Security & Privacy Guardrails

1. **Notifications:** Every `chrome.notifications.create()` call (`background.js`, `agente-ia/src/painel/main.ts`, `aviso-atribuicao`) MUST pass a raster `.png` icon (`icons/lab/icon-128.png`), never `.svg`.
2. **User Gestures (`permissions.request` & `sidePanel.open`):** Never `await chrome.permissions.contains(...)` before `chrome.permissions.request(...)` inside a user gesture — invoke `permissions.request()` directly so transient user activation is preserved.
3. **Service Worker Ephemerality & Chrome 152+:**
   - Register listeners synchronously at top level; hook optional-permission listeners (`notifications.onClicked`) via `chrome.permissions.onAdded`; wrap `port.postMessage()` in per-port `try/catch` and reconnect ports on disconnect; validate `sender.id === runtime.id`.
   - Never detect Chrome via `typeof browser === "undefined"` (Chrome 152+ / Chromium 159 exposes global `browser`; check `typeof browser.runtime?.getBrowserInfo !== "function"`).
4. **No Unsafe Dynamic Code / No Secret Leaks:** Never allow `eval()`, `new Function()`, unauthenticated URL-parameter/DOM config mutations (`observeAcaoPro`/`changeBasePro` in `init_db.js`), `console.log` of credentials, or writes of API keys to webpage `localStorage` or `chrome.storage.sync` (keep AI/API secrets strictly in `chrome.storage.local`).
5. **Context Invalidation:** Route all `chrome.storage.onChanged` listeners through `sei-comum`'s `ouvirMudancasDoChrome` helper (avoid direct `chrome.storage.onChanged.addListener` calls).
6. **DOM, Content Script Scope & Login Safety:**
   - Never rely on selector-list priority in `querySelector('#specific, [id*="broad" i]')` (browsers match in DOM tree order!). Resolve specific IDs first (`#divInfraCaptcha` → `#divCaptcha`) and verify idempotency markers on the same root observed by `MutationObserver` to prevent infinite DOM loops.
   - Scope `content_scripts` and `web_accessible_resources` strictly to `https://prefeitura.sei.rio/*` and exact SEI actions (`tree.js` only on `procedimento_visualizar*` / `arvore_visualizar*`).
   - Guard `e.target instanceof Element` before `.closest()`, and handle late `MaskedPassword` initialization after `document_idle`.
7. **Chrome Web Store Readiness & Identity Compatibility:** Keep `manifest.json` narrowed to `https://prefeitura.sei.rio/*`, include `16/48/128` PNG icons, exclude non-runtime files (`LEIA-ME.md`, `jsconfig.json`, whitelabel icons, `.svg`/`.eot` legacy webfonts), open external welcome tabs ONLY on first install (`details.reason == "install"`), and keep privacy policy disclosures exact (`idle` belongs to `aviso-atribuicao`, not `protecao-sessao`). Whenever `short_name` (`"SEIRIO Plus"`) or `homepage_url` (`https://sei-rio-extensoes.vercel.app/`) differs from upstream `"SEI Pro Lab"` / `https://seipro.app`, preserve Lab-feature recognition (`opcoes-pagina/src/render.ts`, `processo/src/pagina/main.ts`, and legacy `NAMESPACE_SPRO` checks) and keep legacy `/pages/*.html` manual links resolving to `https://seipro.app/pages/`.

## 5. Theme, Color & WCAG 2.1 AA Contrast Gate

1. **Fix tokens at the single source of truth (`sei-comum/src/ui/base.css` & `sei-comum/src/tema/`):**
   - `sei-comum/src/tema/painel.ts` strips inline surface tokens when the default light/dark background is active (`comTom === false`), falling back directly to `sei-comum/src/ui/base.css`. Always fix failing tokens in `base.css`, never only via per-module overrides.
   - Maintain **>= 4.5:1** (normal text) and **>= 3.0:1** (UI borders/icons/focus) across all 351 matrix combinations + extreme free colors in light & dark modes, including `css/sei-pro.css` `!important` collisions, darkened documents (`Ver original` + adapted ancestor backgrounds), Shadow DOM dialogs, `agente.css`, `modal.ts`, `grade-controle` post-its, `protecao-sessao.js`, and `essencial/overlay/*.css`.
2. **Atomic Theme Switching (No Contrast Dips):**
   - Never animate `color` and `background` / `background-color` simultaneously on buttons or semantic controls during theme changes. Restrict button transitions to `border-color, box-shadow` at the root (`base.css`).
3. **Hard Invariants:**
   - Never let legacy `setColorSlimPro()` run when `data-spro-estilo2` is active.
   - Never use `color-mix(in oklch, ...)` with neutral/low-chroma colors (Chromium bug 565837690).
   - Avoid jQuery 4 removed APIs (`$.isArray`, `$.trim`, `$.isNumeric`, `$.isFunction`, `$.parseJSON`, `$.proxy`) in custom scripts; pair `jquery-4.1.0.min.js` with `jquery-migrate-4.0.2.min.js` in page-world fallbacks.

## 6. Verification, Testing & Release Hygiene

1. **Playwright & Unit Test Invariants (learned from CI post-mortems):**
   - **MV3 Isolated World:** Never mock event methods (`ev.getModifierState = ...`) in Playwright MAIN world when testing content scripts — use native browser init dicts (`new KeyboardEvent(type, { key: 'A', modifierCapsLock: true, bubbles: true })`).
   - **Versioned Storage Fixtures:** Always include mandatory schema discriminators (`versao: 1` on `spro_tema`) in mocked `chrome.storage` fixtures so `normalizarConfig()` does not silently reset to `ativo: false`.
   - **Single Source of Truth:** Parse CSS `color-mix()` percentages directly from stylesheets in unit tests, and verify bundle composition via `inventario-build.json` metafiles rather than guessed code-split chunk names.
2. **Local Verification (Windows PowerShell 5.1 — Python 3 is not installed locally):**
   - Use PowerShell cmdlets (`;`, `gh api ... | ConvertFrom-Json`, `gh pr create --body-file`, `@' ... '@ | node -`) — never bash `&&` or heredocs.
   - Always normalize LF (`\n`) before hashing files under `essencial/overlay/` or `essencial/vendor/` on Windows!
3. **Full CI Verification (GitHub Actions — Ubuntu 24.04, Python 3.14, Node 26, Playwright Chromium):**
   - Push to a feature branch and open a PR against `sei-rio-essencial-1-4` (or `acesso-legivel-1-3`) so CI runs `rebuild.py` (28 modules), `assemble.py`, `diff -r essencial/overlay`, `node --check`, `test_essencial.py`, and `test_extensao_instalada.py` (or `acesso-legivel/test_login.py`).
4. **Release Notes & Continuity Hygiene:**
   - **Never put relative `../docs/...` links in `essencial/README.md`** — `validate-essencial.yml` uses it as `--notes-file` on GitHub Releases where relative links return 404. Use full `https://github.com/WilsonMPeixoto-2/SEIRIO/blob/sei-rio-essencial-1-4/...` URLs and never link to temporary feature branches.
   - Include visible origin credit, modified version, Brasília publication date, AGPL-3.0 license, and exact canonical tag URL inside `FONTE-E-LICENCA.txt`.
   - Update `docs/continuity/` with exact commits, SHA-256 digests, test counts, and explicit field-homologation limits (`prefeitura.sei.rio` real session vs synthetic fixtures).

## Gate obrigatório de sincronização documental

Aplicar [política de publicação](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/master/docs/POLITICA_PUBLICACAO.md) em toda alteração de versão, inclusive manutenção de emergência. Atualizar notas candidatas antes do merge; somente depois da confirmação dos artefatos publicados atualizar catálogo, README principal e das branches, privacidade, licença/fontes, créditos, continuidade e portal Vercel. Executar `scripts/check_documentation.py --published` a partir de master e registrar evidência. Não encerrar entrega com divergências; não renumerar histórico, não publicar candidatos como estáveis, não alterar ZIP/tag por documentação. Adequações exclusivamente CWS fora do escopo atual.
