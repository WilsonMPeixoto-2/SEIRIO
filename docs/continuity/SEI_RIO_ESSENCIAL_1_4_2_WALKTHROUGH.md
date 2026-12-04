# Walkthrough — SEI.RIO Essencial 1.4.2 (`contraste-essencial-1-4-2`)

Todas as correções **P0** (cores, temas, contraste WCAG 2.1 AA e eliminação do drift de build de `estilo-avancado`) e **P1** (jQuery 4 e service worker MV3) foram implementadas na branch `contraste-essencial-1-4-2`, validadas localmente em Chrome real e aprovadas integralmente no GitHub Actions.

---

## 1. Resumo das Entregas

- **Workspace local criado:** `repositório `WilsonMPeixoto-2/sei-pro`` (branch `contraste-essencial-1-4-2`, HEAD `cd00197`).
- **Skill dedicada criada:** [`sei-rio-essencial-dev`](../../.agents/skills/sei-rio-essencial-dev/SKILL.md) com os invariantes de build, contraste WCAG ≥ 4,5:1, jQuery 4 e MV3.
- **Pull Request aberta:** [PR #3 — `contraste-essencial-1-4-2` → `sei-rio-essencial-1-4`](https://github.com/WilsonMPeixoto-2/sei-pro/pull/3).
- **Registro de continuidade:** [`docs/continuity/SEI_RIO_ESSENCIAL_1_4_2.md`](./SEI_RIO_ESSENCIAL_1_4_2.md).

---

## 2. Evidências Visuais em Chrome Real (Antes vs. Depois)

As diretrizes de cor, esquema claro/escuro e contraste do **Modern Web Guidance** orientaram o acoplamento entre tokens de superfície e primeiro plano em `sei-comum`, `estilo-avancado` e `essencial/overlay/`.

| Elemento / Cenário | Versão 1.4.1 | Versão 1.4.2 (Medido no Chrome) |
| --- | --- | --- |
| Caixa do menu SEI 5 (`#divInfraAreaTelaE div[style*="f5f6f7"]`) | **1,03:1 ❌** (claro) | **15,45:1 ✅** (claro) / **12,51:1 ✅** (escuro) |
| Abas ativas jQuery UI (`.ui-tabs` / `.ui-state-active`) | **1,22–2,50:1 ❌** | **6,80–11,94:1 ✅** |
| Links em linhas marcadas/selecionadas (`infraTrMarcada` / `infraTrSelecionada`) | **3,46–4,49:1 ❌** | **6,80–11,04:1 ✅** |
| Placeholders (`--spro-fraco` e `#txtPesquisaRapida`) | **2,68–4,11:1 ❌** | **5,27–5,33:1 ✅** |
| Documento escuro — realce com cor + fundo inline (`data-spro-adaptado="f t"`) | **3,91:1 ❌** (bug `"ft"` herdado) | **5,06:1 ✅** |
| Documento escuro — botão **Ver original** | **1,25:1 ❌** (preto no escuro) | **21,00:1 ✅** (`#000` em `#fff`) |
| Overlays municipais (`#sr-editor-panel`, `#sr-tree-order-panel`, `ai.css`) | Hardcoded claro | Integrados a `var(--spro-*, <fallback>)` (**≥ 5,27:1 ✅**) |

![Tema Claro · Paleta Âmbar — contraste mínimo 5,27:1, caixa do menu 15,45:1, aba ativa jQuery UI 6,80:1 e overlays harmonizados](./evidencias-1-4-2/preview_claro_ambar.png)

![Tema Escuro · Paleta Vinho — contraste mínimo 5,33:1, caixa do menu 12,51:1, aba ativa jQuery UI 8,94:1 e overlays escuros](./evidencias-1-4-2/preview_escuro_vinho.png)

![Documento no Modo Escuro — realce amarelo/oliva adaptado com data-spro-adaptado="f t" em 5,06:1](./evidencias-1-4-2/preview_doc_escuro_adaptado.png)

![Documento no Modo Escuro após clicar em Ver original — papel #ffffff com texto #000000 em 21:1](./evidencias-1-4-2/preview_doc_ver_original.png)

---

## 3. Validação Automatizada (Local + GitHub Actions)

- **GitHub Actions (Run [`47275055514`](https://github.com/WilsonMPeixoto-2/sei-pro/actions/runs/47275055514)):** `validar-pacote` **APROVADO** em `4m10s` (Ubuntu 24.04 · Python 3.14.10 · Node 26.14.0 · Chromium 159):
  - **28/28 módulos TypeScript** aprovados em `tsc --noEmit` e `npm run verificar` (`sei-comum`: **961 ok** com matriz de 2.024 cores × 4 camadas × mixes 12%/18%; `estilo-avancado`: **134 ok**; `opcoes-pagina`: **674 ok**).
  - Montagem `assemble.py --atualizado` com `estilo-avancado` (`js/init_estilo.js`, `js/estilo-avancado/opcoes.js`), paridade `diff -r essencial/overlay` e `node --check` em todos os scripts aprovados.
  - **`test_essencial.py`:** **14/14 OK** (`4,124s`), incluindo `test_estilo_avancado_contrast_across_palettes` (7 paletas × Claro/Escuro + documento escuro `"f t"` + **Ver original**) e checagens P1 (`citacao.js`, `sei-pro-atividades.js`, `background.js`, `sei-pro-all.js`).
  - **`test_extensao_instalada.py`:** **7/7 OK** (`2,577s`), incluindo `test_estilo_avancado_options_and_menu_contrast_in_mv3` com a extensão MV3 real instalada no Chromium.
- **Artefatos gerados e conferidos na execução `47275055514`:**
  - `SEI_RIO_ESSENCIAL_1_4_2.zip` — SHA-256: `78fed2bbd449ede787ea5cee8ce5cc88c0823f4510273c559f174278482a48df`
  - `SEI_RIO_ESSENCIAL_1_4_2_FONTE_TESTES.zip` — SHA-256: `f90b8a444e43e7441d80bdc4a3fc44e9c4c6f3f3f8ba2c6e061ed905bf18ccce`

> [!IMPORTANT]
> **Próximo passo para publicar em produção (`v3.9.5-rio.essencial-1.4.2`):** O job `publicar` foi corretamente ignorado na branch `contraste-essencial-1-4-2`. Quando desejar promover a `1.4.2` como release estável no GitHub, basta fazer o merge da [PR #3](https://github.com/WilsonMPeixoto-2/sei-pro/pull/3) em `sei-rio-essencial-1-4` (ou baixar o ZIP candidato diretamente do artefato `SEI-RIO-Essencial-1.4.2` da execução `47275055514` para homologar antes na sua sessão real do SEI.Rio).
