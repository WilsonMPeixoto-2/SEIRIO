# SEIRIO Plus 1.4.9 (`3.9.5.11`) e SEIRIO Login 1.3.1 — Hardening MV3, Segurança, Licença Aberta e Contraste WCAG AA

**Data de publicação:** 05/12/2026 (Brasília)  
**Repositório canônico:** `WilsonMPeixoto-2/SEIRIO` (ID permanente `1469452592`)

---

## 1. Publicações e Evidências Criptográficas

| Edição | Tag / Release | PR & Merge Commit | CI de Publicação | Artefato & SHA-256 |
| --- | --- | --- | --- | --- |
| **SEIRIO Plus 1.4.9** (`3.9.5.11`) | [`v3.9.5-rio.essencial-1.4.9`](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/v3.9.5-rio.essencial-1.4.9) | PR `#14` (`d7f344ae`) | [`47502500062`](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/47502500062) | `SEI_RIO_ESSENCIAL_1_4_9.zip`: `3052a727d3ba790f39aaac78df1945f27aa385c518aa644d7ed9b19385956f51` (`9,00 MiB (9.435.329 B)`)<br>`SEI_RIO_ESSENCIAL_1_4_9_FONTE_TESTES.zip`: `2cc1270aba7303651ab608b740dcf4d107bca27b10902b79b94066f0584fc91a` |
| **SEIRIO Login 1.3.1** (`1.3.1`) | [`acesso-legivel-v1.3.1`](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/acesso-legivel-v1.3.1) | PR `#15` (`a3e2c35f`) | [`47500957705`](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/47500957705) | `SEI_RIO_ACESSO_LEGIVEL_1_3_1.zip`: `96d26af76ab067b8e8e8dd053b90f743d74321954962fdc03ea3df8f4357419e` (`25.783 B`) |
| **Portal Público Vercel** | Branch `publicacao-sei-rio` (`ad529cec`) | Deploy `dpl_2Q9YbN97T3V7mTL2J59efAN64jnf` | HTTP 200 + Headers CSP/HSTS/DENY/nosniff | `index.html`: `33048d6480edddd1ed0a017982ecaf60786f3c5884f9b633dcc24f4c56f93803`<br>Privacidade: `https://sei-rio-extensoes.vercel.app/privacidade.html` |

---

## 2. Correções Executadas (P0, P1 e P2)

### 2.1 Login Municipal (`login.js` e `login.css` — paridade byte a byte entre Plus 1.4.9 e Login 1.3.1)
- **Bug crítico de loop infinito no CAPTCHA:** substituído `querySelector('#divInfraCaptcha, #divCaptcha, [id*="captcha" i]')` por resolução em cascata explícita (`#divInfraCaptcha` → `#divCaptcha` → ancestral real da imagem) com verificação de idempotência `[data-seirio-captcha-zoom]` no `#frmLogin`, impedindo que `#hdnInfraCaptcha` dispare inserção infinita no `MutationObserver`.
- **Corrida `document_idle` × `MaskedPassword` tardio (`EXT-05`):** o `MutationObserver` agora reconverte o campo de senha se o SIP substituir `#pwdSenha` por par `hidden + input.masked` após `document_idle`.
- **Robustez e WCAG 1.4.11:** guarda `e.target instanceof Element` antes de `.closest()`, borda do botão olho elevada para `#667a8f` (≥ `4,3:1` em `#fff`), `:hover`/`:focus-visible` em `.sei-rio-zoom`, `object-fit: contain` no CAPTCHA ampliado e `aria-controls` preservado.

### 2.2 Segurança, Bibliotecas e Remoção de Dependência Comercial
- **Remoção do CSRF / adulteração via query string (`js/init_db.js`):** neutralizados `observeAcaoPro()`, `changeBasePro()` e `console.log({URL_API, KEY_USER})`; `decodeURIComponent` protegido por `try/catch`.
- **Isolamento de chaves de IA (`js/init.js`):** removida gravação de `KEY_USER` em `localStorage.configBasePro_{openai,gemini}` e corrigidos bugs `typeof ...hasOwnProperty` e `datastyle`.
- **Eliminação de `new Function()`:** substituída execução dinâmica de `body[onload]` em `js/sei-functions-pro.js` e `js/sei-pro.js`, incorporando `d163b408` (prevenção de aviso duplicado pós-login) e `d455deb5` (remoção de `String.prototype.trim` em `CSSJSON`).
- **CVE-2022-31129 e bibliotecas upstream `3.9.7`:** 11 arquivos verificados por SHA-256 em `essencial/vendor/upstream-3-9-7/`, atualizando `moment.min.js` real (`2.24.0` → `2.29.4`), `moment-duration-format`, `jszip-utils`, `leaflet-geocoder`, `crypto-js`, `dropzone`, `jkanban`, `filerobot`, preservando nossos `jQuery 4.1.0`, `jQuery UI 1.14.2`, `DOMPurify 3.5.1`, `JSZip 3.10.2` e `TableSorter 2.32.0`.
- **Licença 100% aberta (Font Awesome Pro → Font Awesome Free 5.15.0):** removidos `css/fontawesome.pro.min.css` e `webfonts/pro/*` (licença comercial, ~16,8 MB); empacotados apenas os 3 arquivos `.woff2` do **Font Awesome Free 5.15.0** com `essencial/vendor/fontawesome-free-LICENSE.txt`, suporte a `.fad` e 15 aliases de glifos.
- **Limpeza de arquivos mortos e redução de tamanho:** removidos `js/sei-nucleo.js`, `js/lib/_chosen.jquery.min.js`, `js/ponte-firefox.js`, `jsconfig.json`, `css/_jkanban.min.css`, `js/sei-pro-db-transition.js`, `js/lib/ckeditor/tableselection.*`, `icons/menu/botpro*.webm`, 20 ícones whitelabel (`antaq`/`antt`/`cfq`/`conab`) e fontes `.svg`/`.eot`/`.ttf`/`.woff`.

### 2.3 Conformidade Chrome Extensions Manifest V3 e Prontidão CWS
- **Menor privilégio (`EXT-06`):** `content_scripts` e `web_accessible_resources` recortados estritamente a `https://prefeitura.sei.rio/*`; removidos `105` padrões de host de terceiros e `12` páginas `html/*.html` da WAR.
- **Escopo cirúrgico de `tree.js`:** restrito no manifesto a `procedimento_visualizar*` e `arvore_visualizar*` + guarda `isTreeContext()` em runtime.
- **Notificações PNG:** `agente-ia/src/painel/main.ts` e `aviso-atribuicao/src/background/servico.ts` usam `icons/lab/icon-128.png` (nunca `.svg`).
- **Preservação de gesto do usuário:** removidos `await chrome.permissions.contains()` antes de `chrome.permissions.request()` em `agente-ia` (`main.ts`, `baixados.ts`, `mcp-ui.ts`); corrigida corrida `blur`→`Salvar` e `MODELO_OUTRO` em `modeloAux`.
- **Service Worker resiliente e Chrome 152+:** detecção `isChrome` compatível com global `browser`, validação `sender.id === browser.runtime.id`, abertura de aba externa somente em `details.reason == "install"`, `permissions.onAdded` para `notifications.onClicked`, `try/catch` por porta em `portasDoAgente` e reconexão automática em `conexao-rotinas.ts`.
- **Context invalidation (`EXT-02`):** migração dos ouvintes `chrome.storage.onChanged` restantes para `ouvirMudancasDoChrome` nos módulos (`agente-ia`, `anotacoes-controle`, `base-conhecimento`, `blocos-assinatura`, `grade-controle`, `menu-suspenso`, `ordem-paineis`, `pesquisa-rapida`, `prazos`), além de `postMessage` restrito a `location.origin`.
- **Identidade `SEIRIO Plus` compatível com recursos Lab e manuais:** `manifest.json` adota `name: "SEIRIO Plus — SEI.RIO Essencial"`, `short_name: "SEIRIO Plus"`, `homepage_url: "https://sei-rio-extensoes.vercel.app/"`, sem `options_page` duplicada; `opcoes-pagina`, `processo` e scripts legados reconhecem `SEIRIO Plus` no modo Lab e mantêm os links `/pages/*.html` apontando para `https://seipro.app/pages/`.
- **SEIRIO Login 1.3.1 pronto para CWS:** ícones PNG `16/48/128` originais, `LEIA-ME.md` excluído do ZIP de runtime, `FONTE-E-LICENCA.txt` incluído, `CHROMEWEBSTORE.md` dedicado e zero permissões.

### 2.4 Contraste WCAG 2.1 AA na Raiz e Evolução Seletiva
- **`sei-comum/src/ui/base.css`:** corrigidos `--spro-fraco`, `.spro-botao.primario.perigo` (modo escuro) e removida transição simultânea de `background`/`color` na raiz (beneficiando todos os apps e diálogos Shadow DOM).
- **`css/sei-pro.css`:** isoladas regras `!important` de `.addControlePrazo`, `tablesorter` e `.iconPro_Observe` sob `:not([data-spro-tema-ativo])`, somadas ao mapeamento no `estilo-avancado`.
- **Módulos corrigidos:** `estilo-avancado` (switch escuro, atualização ao vivo do modal, herança de fundo ancestral em `documentos.ts` e `definirFundoEscuro`), `agente-ia` (`--ink-3` e switch), `grade-controle` (Post-it WCAG AA + incorporação de `60c6836c` para marcadores/prazo em sigilosos preservando selo textual municipal), `protecao-sessao.js` (DOM API sem `innerHTML`, `aria-labelledby`, tema adaptativo e contraste AA), `essencial/overlay/ai.css` e `botpro_icon.svg`.

### 2.5 Governança, Documentação e Portal Vercel
- **Portal Vercel (`publicacao-sei-rio`):** adicionados `site/vercel.json` (CSP, HSTS, `nosniff`, `DENY`, `Referrer-Policy`, `Permissions-Policy`), página dedicada `site/privacidade.html` (LGPD + CWS), favicon SVG, contraste `--line: #546f8c` (≥ `3,18:1`) e hashes SHA-256 inline.
- **Documentação e Dossiês CWS:** corrigido erro factual da permissão `idle` (`aviso-atribuicao`), criados `CHROMEWEBSTORE.md` (Plus e Login) e `AGENTS.md`, sincronizado `sei-rio-essencial-dev/SKILL.md`, eliminados links relativos `../docs/...` em `essencial/README.md`, habilitado GitHub Issues (`has_issues: true`), fixados SHA nos workflows legados e removidas branches temporárias já integradas.

---

## 3. Cobertura Automatizada e Pendência Única (Homologação em Campo)

- **SEIRIO Plus 1.4.9:** **27 regressões Playwright** (`test_essencial.py`), **11 testes MV3 com extensão instalada** (`test_extensao_instalada.py`, incluindo isolamento negativo de host), **351 combinações de contraste** e **28 suítes TypeScript** aprovadas em CI.
- **SEIRIO Login 1.3.1:** **11 testes Playwright MV3** (`test_login.py`, incluindo Gerenciador de Senhas do Chromium, CAPTCHA `#hdnInfraCaptcha` e `MaskedPassword` tardio) aprovados em CI.
- **Pendente (somente validação presencial):** homologação em sessão real em `https://prefeitura.sei.rio` (login SIP + CAPTCHA real, temas claro/escuro em processos/documentos reais, CKEditor 5, PDFs institucionais e chave de IA opcional) e envio manual dos dois ZIPs no Chrome Web Store Developer Dashboard usando os textos de `CHROMEWEBSTORE.md`.
