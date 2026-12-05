---
name: sei-rio-essencial-dev
description: >-
  Workflow, architecture invariants, WCAG contrast verification rules, and release
  guardrails for developing and maintaining the SEI.RIO Essencial Chrome MV3 extension
  (WilsonMPeixoto-2/sei-pro). Use whenever editing, building, testing, auditing, or
  releasing SEI.RIO Essencial modules, themes, overlays, assemble.py, or CI workflows.
---

# SEI.RIO Essencial Development Runbook

Use this runbook whenever working on `WilsonMPeixoto-2/sei-pro`.

## Core Architecture & Invariants

1. **Active branches & target host:**
   - Stable distribution branch: `sei-rio-essencial-1-4` (never push untested changes straight to it; work on a feature branch such as `contraste-essencial-1-4-2` and validate via PR/CI first).
   - Target institutional host: `https://prefeitura.sei.rio`. Never transmit institutional data, real credentials, or live SEI requests during automated tests (all automated tests must abort network requests).
2. **Build drift prevention (`assemble.py` & `validate-essencial.yml`):**
   - `essencial/rebuild.py` builds each module in an isolated output directory and records its actual files, hashes, and esbuild inputs in `inventario-build.json`. The CI and local reproduction use the same command in `essencial/README.md`.
   - `essencial/assemble.py` layers the inventoried outputs and vendored libraries over the verified municipal base ZIP (`sei-pro-rio-5.0.5.zip`). When changing a shared module, check its consumers in the inventory and confirm their bytes in the extracted ZIP.
   - For a file kept from the municipal base, record the reason and the current rebuilt hash in `essencial/build-exclusions.json`. Review any change to that output before updating the exclusion.
   - Keep `essencial/overlay/` byte-identical (LF endings) to the generated `essencial/` folder inside the assembled ZIP (`diff -r essencial/overlay "$RUNNER_TEMP/instalar/essencial"` runs in CI).
3. **Color, Theme & WCAG 2.1 AA Contrast Gate:**
   - All theme CSS under `estilo-avancado/estatico/` must use `var(--spro-*)` tokens (no literal colors; respect `estilo-avancado/tests/verificar-base-css.ts` rules on `!important`).
   - Every text/foreground token paired with a background surface must guarantee **>= 4.5:1** contrast (normal text) and **>= 3.0:1** (UI boundaries/icons) across **all 18 presets + extreme free colors** in **both light and dark modes**, including:
     - SEI 5 sidebar menu boxes (`#divInfraAreaTelaE div[style*="f5f6f7"]`)
     - jQuery UI tabs (`.ui-tabs`, `.ui-state-default`, `.ui-state-active`) and Bootstrap `.nav-tabs`/`.nav-pills`
     - Links inside selected/marked table rows (`tr.infraTrSelecionada`, `tr.infraTrMarcada`, `tr.infraTrAcessada`)
     - Input placeholders (`::placeholder`, `#txtInfraPesquisarMenu`, `#txtPesquisaRapida`)
     - Document dark-mode `"Ver original"` toggle (`[data-spro-original]`)
     - Municipal overlays (`essencial/overlay/{editor,tree,ai}.css`) via `var(--spro-*)` with safe light-mode fallbacks
   - Never let legacy `setColorSlimPro()` inject competing `<style data-style="seipro-colorpage">` rules when `data-spro-estilo2` is active.
   - Never use `color-mix(in oklch, ...)` with neutral/low-chroma colors (Chromium bug 565837690).
4. **jQuery 4.1.0 & MV3 Guardrails:**
   - Avoid jQuery 4 removed APIs (`$.isArray`, `$.trim`, `$.isNumeric`, `$.isFunction`, `$.parseJSON`, `$.proxy`) in custom scripts; whenever page-world fallback injects `jquery-4.1.0.min.js` (e.g. `init.js`, `init_db.js`), ensure `jquery-migrate-4.0.2.min.js` is also loaded for legacy plugins.
   - `chrome.notifications.create()` must always reference an existing raster `.png` icon (e.g., `icons/lab/icon-128.png` or `icons/icon-128.png`), never an `.svg`.
   - Maintain strict MV3 CSP (`script-src 'self' 'wasm-unsafe-eval'; object-src 'self'`), minimal `permissions`, and `optional_permissions` for opt-in features.

## Selective upstream evolution (mandatory, user decision 2026-12-04)

The validated municipal version is the reference; never replace it wholesale with a new upstream release. Evaluate each feature for actual utility, dependencies, contrast, keyboard accessibility, interaction states, privacy, and risk. Choose incorporate, adapt, reimplement, or reject. If upstream has regressions or excessive coupling, use the behavior as a reference and implement a local solution. Preserve credits and the applicable AGPL-3.0 license. No unauthorized widening of permissions, external document transfer, or server-side installation. Do not modify Login for unrelated Plus features. Maintain the 351-case contrast matrix and the existing document/editor/PDF/login regressions; test the built ZIP and real installed extension, not just source. A failing test blocks the release; never weaken it. Record exact commits and results in the existing continuity documents, including field-homologation limitations.

## Standard Verification Procedure

Before committing or opening a PR:

1. **Module type-check, lint & unit tests (local Node):**
   ```powershell
   foreach ($m in @('sei-comum','estilo-avancado','opcoes-pagina')) {
     npm ci --prefix $m --ignore-scripts --no-audit --no-fund
     & "$m\node_modules\.bin\tsc.cmd" --noEmit --project "$m\tsconfig.json"
     npm run verificar --prefix $m
   }
   ```
2. **Rebuild modified bundles:**
   ```powershell
   node estilo-avancado/build.mjs
   node opcoes-pagina/build.mjs
   ```
3. **Visual & Contrast Audit:**
   - Render synthetic SEI.Rio HTML fixtures (including SEI 5 sidebar, jQuery UI tabs, marked/selected rows, forms/placeholders, darkened document + "Ver original", and `essencial` editor/tree panels) in Chrome using the `browser` subagent / Chrome DevTools `a11y-debugging` to confirm computed contrast >= 4.5:1 visually and programmatically.
4. **CI Full Verification (GitHub Actions):**
   - Push to the feature branch and open/update the PR against `sei-rio-essencial-1-4` so `validate-essencial.yml` executes all 28 module suites, `assemble.py`, `node --check`, `test_essencial.py`, and `test_extensao_instalada.py` on Ubuntu 24.04 with Python 3.14 + Node 26 + Playwright Chromium.
5. **Continuity Documentation:**
   - Record every architectural decision, test result, and pending field-homologation check in `docs/continuity/`.
