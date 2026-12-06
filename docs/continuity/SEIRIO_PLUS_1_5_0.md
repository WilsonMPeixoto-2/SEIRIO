# SEIRIO Plus 1.5.0 (`3.9.5.12`) e SEIRIO Login 1.3.2 — Endurecimento de Segurança/Privacidade e Evolução Seletiva 3.9.7

**Data de publicação:** 06/12/2026 (Brasília)  
**Repositório canônico:** `WilsonMPeixoto-2/SEIRIO` (ID permanente `1469452592`)

---

## 1. Publicações e Evidências Criptográficas

| Edição | Tag / Release | PR & Merge Commit | CI de Publicação | Artefato & SHA-256 |
| --- | --- | --- | --- | --- |
| **SEIRIO Plus 1.5.0** (`3.9.5.12`) | [`v3.9.5-rio.essencial-1.5.0`](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/v3.9.5-rio.essencial-1.5.0) | PR `#17` (`0aefe1ac`) | [`47608847953`](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/47608847953) | `SEI_RIO_ESSENCIAL_1_5_0.zip`: `0dcf81e7fd9cc4d41f21866516fa98fbd62efa4b9cd6d0a901cd1cd4be54c324` (`9,00 MiB (9.436.298 B)`)<br>`SEI_RIO_ESSENCIAL_1_5_0_FONTE_TESTES.zip`: `e3f33ffb7c62ce3699f15e0b762de7463038676d8464d68cfc60ae23d67b75a0` (`29,91 MiB (31.360.590 B)`) |
| **SEIRIO Login 1.3.2** (`1.3.2`) | [`acesso-legivel-v1.3.2`](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/acesso-legivel-v1.3.2) | PR `#18` (`b07ac2f5`) | [`47608086951`](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/47608086951) | `SEI_RIO_ACESSO_LEGIVEL_1_3_2.zip`: `a726d61482bbf2bf676e9fc17812e5af6307d6c07b3854d1f640bc042db932da` (`25.884 B`) |
| **Portal Público Vercel** | Branch `publicacao-sei-rio` (`ccfeb6a2`) | Deploy `dpl_HLCShaermvpmdrMDGuMKGhPvwS85` | HTTP 200 + 6 Headers CSP/HSTS/DENY/nosniff | `index.html`: `1b987e191ab1cc59059544cfbb7f44975710e08df012134918ce62c4b8e40a1c`<br>`privacidade.html`: `f499bed0e19e53fe319b5587d490eb7ba21dd9cb1db26b4648c70938e347a9a7` |

---

## 2. Correções Próprias (sem equivalente no upstream `v3.9.7`)

### 2.1 Endurecimento de Sincronização, Rede e Rotinas (`agente-ia`)
- **Privilégio mínimo em `espelho.ts`:**
  - `conectores.doSync`: exige correspondência exata de origem (`scheme://host:port`) para preservar token e consentimento locais; conectores novos ou com origem modificada chegam `ativo: false`, sem `auth`/`consentido`, com `padrao` limitado a `aprovar`/`bloqueado` e sem permissões `permitir`. Conectores na mesma origem só podem restringir (`ativo: local.ativo && vindo.ativo` e `maisRestrita`).
  - `rotinas.doSync`: rotinas autônomas novas recebidas pelo `sync` entram rebaixadas para `aprovar`, `ativa: false` e sem `autorizadas`; rotinas autônomas existentes com ampliação de `autorizadas` são desativadas (`ativa: false`) e intersectadas com as permissões locais.
  - `configDoSync`: quando `local.servico === "compativel"` com chave salva, a troca de origem de `url` pelo `sync` é bloqueada (evita redirecionamento silencioso da chave).
- **Consentimento de rede e HTTPS:** `atualizarCambio()` (PTAX/AwesomeAPI) só consulta a rede quando o usuário configurou uma chave de IA; `sincronizarSkills()` recusa URLs não `https:`.
- **Exclusividade de rotinas:** `comExclusividadeDeRotina()` em `rotinas.ts` usa Web Locks (`navigator.locks.request("seirio-agente-rotinas", { ifAvailable: true })`) + mutex síncrono in-page, eliminando execuções duplicadas entre múltiplos painéis.

### 2.2 Isolamento de Segredos, Validação de Import/Export e Popup (`opcoes-pagina` + `js/init.js`)
- **Credenciais de Bases de Dados fora do `chrome.storage.sync`:** `KEY_USER` e `API_KEY` são separados em `chrome.storage.local` (`seirio_perfis_segredos_v1`), migrados automaticamente de bases legadas do `sync` para `local` e reidratados em memória em `js/init.js` (e `opcoes-pagina/src/main.ts`).
- **Exportação limpa (`config.json`):** `#export` exporta apenas a representação pública, sem `KEY_USER` nem `API_KEY`.
- **Importação estrita (`#import`):** `prepararImportacao()` valida estritamente o esquema de `dataValues`, exige URLs `https:` ou `http://localhost`/`127.0.0.1` (rejeitando `javascript:`, `http://` remoto e JSON arbitrário) e isola credenciais de backups legados exclusivamente em `chrome.storage.local`.
- **Acesso ao Painel Lateral:** adicionado botão `#abrirPainelLateral` ("Painel Lateral") na barra de `html/options.html`, invocando `chrome.sidePanel.open({ windowId })` sincronamente no gesto de clique (com ID da janela pré-carregado).

### 2.3 Recarga Segura de Atribuições (`aviso-atribuicao`) e Ciclo de Vida do Login (`login.js` 1.3.2)
- **`aviso-atribuicao`:** `tentarRecarga()` revalida `cfg.ligado`, `d.oculto()` e `!telaOcupada(d.doc)` **após** o atraso aleatório de até 15 s, com guarda contra reentrância (`WeakSet<Document>`); `telaOcupada()` passa a bloquear recarga com `<textarea>` não vazio, campos editáveis focados ou editor Post-it da Grade (`.spro-pi-editor` no Shadow DOM); `main.ts` encerra `setInterval` ao invalidar contexto/sair da página; `servico.ts` retorna `undefined` após `sendResponse({ ok: true })` síncrono.
- **`essencial/overlay/login.js` (paridade byte a byte com Login 1.3.2):** `clearTimeout(timer)` antes de reagendar os 20 s; reconexão automática no `MutationObserver` quando `!passwordField?.isConnected || !toggle?.isConnected` (mesmo sem `.masked`); gestão completa de `pagehide` (oculta senha, oculta Caps Lock e desconecta observer) e `pageshow` (reconecta observer e revalida controles após bfcache).

---

## 3. Adoção Seletiva do SEI Pro `v3.9.6` / `v3.9.7` (Zero Regressão)

| Commit Upstream | Correção Adotada | Proteção contra Regressão Municipal |
| --- | --- | --- |
| `a1f1a7ae` | Filerobot 4.2.0 oficial + `useBackendTranslations: false` (`js/modules/editor/image-editor.js`) + `scriptCharset: 'UTF-8'` (`js/sei-functions-pro.js`); Chosen + `chosenImage.jquery.js` oficiais (`manifest.json` + `js/init_all.js`); remoção do pré-carregamento inútil de `jquery-table-edit.min.js` (`js/sei-pro.js`). | Zero chamadas à Scaleflex (`i18n.ultrafast.io` / `neo.wordplex.io`); preservado nosso `build-exclusions.json`. |
| `89dcb2f0` (`#95`) | Compressão única em `qualityImages` (`js/sei-pro-editor.js`, até 2× largura exibida, mantém original se não reduzir, atualiza `data-cke-saved-src`) + marca efêmera `data-cke-spro-comprimir` em `js/modules/editor/image-base64.js`. | Portada diretamente para os arquivos ativos da base municipal sem regredir o editor adaptado. |
| `b50a76bd` & `584095bb` | Remoção do `js/lib/modalLink.js` redundante no SEI 5 (`js/sei-pro-all.js` + `DEAD_FILES_1_4_9` + WAR) e proteção nula/array em `setOnClickExcluirProcBloco()`. | Usa `$.modalLink` nativo do SEI 5; zero erro em blocos de assinatura. |
| `e5e2e2ee` & `cd6608b6` (`#91`) | Aviso de filtro paginado + restauração completa de `#filterTableHome` (`valorFiltroHomeRestauradoPro` + `filtroSelectHomePro`). | Adaptado com contraste WCAG AA sólido (removido `opacity: .8`, aplicado `var(--spro-texto)`/`var(--spro-fundo-2)`/`role="status"`) e marca `SEIRIO Plus`. |
| `331df0d0` (`#111`) | `jquery-preservar-plugins-pro.js` carregado após fallback de jQuery em `js/init.js`. | Integrado após nosso **`jquery-4.1.0.min.js`** e antes de `jquery-migrate-4.0.2.min.js` / `jquery-ui.min.js` — **sem downgrade** para jQuery 3.7.1. |
| `e4585a38` | `cortarSemPartir()` / `finalSemPartir()` em `agente-ia/src/motor/motor.ts`. | Impede divisão de pares substitutos UTF-16 (emojis) no histórico JSON do Assistente. |

**Explicitamente rejeitados:** módulo servidor PHP, estilo de login upstream (`init_estilo_login.js`), downgrade de jQuery para 3.7.1 e exportação Google Docs.

---

## 4. Validação Automatizada

- **SEIRIO Plus 1.5.0 (`47608847953`):** **28/28 suítes TypeScript** (incluindo `1.901` verificações no `agente-ia`, `690` no `opcoes-pagina` e suíte `aviso-atribuicao`), **175/175 saídas recompiladas com paridade**, **30/30 regressões Playwright** (`test_essencial.py`), **13/13 testes MV3 com extensão instalada no Chromium** (`test_extensao_instalada.py`) e **351/351 combinações de contraste WCAG**.
- **SEIRIO Login 1.3.2 (`47608086951`):** **12/12 testes Playwright MV3** (`test_login.py`), incluindo Gerenciador de Senhas, CAPTCHA `#hdnInfraCaptcha`, `MaskedPassword` tardio e `pagehide`/`pageshow`.
- **Pendência única (presencial):** homologação em sessão real em `https://prefeitura.sei.rio` e envio manual dos dois ZIPs na Chrome Web Store.
