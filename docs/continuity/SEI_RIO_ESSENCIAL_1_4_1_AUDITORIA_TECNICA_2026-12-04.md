# Relatório Técnico Analítico — SEI.RIO Essencial (`WilsonMPeixoto-2/sei-pro`)

> [!NOTE]
> **Escopo desta auditoria:** Análise técnica independente, **estritamente somente leitura**, conduzida em `04/12/2026` sobre o repositório remoto [`WilsonMPeixoto-2/sei-pro`](https://github.com/WilsonMPeixoto-2/sei-pro), o upstream [`SEI-Pro/sei-pro`](https://github.com/SEI-Pro/sei-pro), o histórico do GitHub Actions e o pacote oficial publicado [`SEI_RIO_ESSENCIAL_1_4_1.zip`](https://github.com/WilsonMPeixoto-2/sei-pro/releases/tag/v3.9.5-rio.essencial-1.4.1). Nenhuma alteração foi feita no repositório, em branches, em releases ou em arquivos locais do usuário.

---

## 1. Sumário Executivo e Estado Real do Projeto

O projeto **SEI.RIO Essencial** é a extensão completa para Google Chrome (Manifest V3) voltada ao **SEI.Rio** (`https://prefeitura.sei.rio`), construída como fork/derivação do **SEI Pro Lab** com personalizações municipais de login, editor, árvore/ordenação, motor de PDF e Assistente de IA.

| Dimensão | Estado Verificado em 04/12/2026 | Avaliação |
| --- | --- | --- |
| **Release estável publicada** | [`v3.9.5-rio.essencial-1.4.1`](https://github.com/WilsonMPeixoto-2/sei-pro/releases/tag/v3.9.5-rio.essencial-1.4.1) (`edef4fc4`, `manifest.version = 3.9.5.3`), publicada às 01h06min49s (BRT) | **Íntegra** (SHA-256 conferido: `ffe06afc7f02fce0b0a15dfc59c5212f3a8438c5469013e3e4368b5e5c4f3396`) |
| **Branch estável ativa** | `sei-rio-essencial-1-4` no commit `b134d6f0ba` (+2 commits de documentação após a tag `1.4.1`) | **Ativa**, porém `master` ainda é o *default branch* (parado em 23/11/2026, `87249b45`) |
| **Branch da correção de contraste** | `contraste-essencial-1-4-2` aponta para `b134d6f0ba` (criada em `04:32:56Z`) | **Vazia / sem commits de correção** — a sessão anterior interrompeu após diagnosticar o problema |
| **Tamanho e composição do ZIP** | 16,71 MB compactado · **436 arquivos** · **44,46 MB** descompactados | **Alto peso morto** (>12 MB de fontes `.svg`/`.eot` obsoletas + ícones whitelabel de outros órgãos) |
| **Testes automatizados (CI)** | Run [`47263489949`](https://github.com/WilsonMPeixoto-2/sei-pro/actions/runs/47263489949): 28/28 módulos TS + 13/13 regressões + 6/6 MV3 no Chromium | **Verdes em fixtures sintéticas**, com lacunas críticas (zero testes de contraste/temas, zero homologação real no SEI.Rio) |
| **Sistema de cores e contraste** | **7 classes independentes de falha WCAG 2.1 AA** confirmadas no código e por cálculo exato | **Crítico (P0)** — inclui texto invisível `1,03:1` no menu e `1,22–2,50:1` em abas jQuery UI |
| **Migração jQuery 4.1.0** | `jquery-4.1.0.min.js` + `jquery-migrate-4.0.2.min.js` em uso | **Parcial com riscos latentes** — chamadas legadas não migradas (`citacao.js`, `sei-pro-atividades.js`) e `init_db.js` sem Migrate |
| **Divergência frente ao upstream** | `SEI-Pro/sei-pro` avançou **132 commits** após `v3.9.5` (rumo à `3.9.6` e `Modulo SEI Pro`) | **Drift crescente** — requer estratégia de sincronização sustentável |

> [!CAUTION]
> **Conclusão imediata sobre o ponto de parada:** A versão `1.4.1` está publicada e tecnicamente instalável para testes exploratórios de login/PDF, **porém a correção do sistema de cores e contraste relatada ao final da conversa anterior ainda não foi implementada nem commitada**. A branch `contraste-essencial-1-4-2` existe no GitHub, mas está idêntica à `sei-rio-essencial-1-4` (`b134d6f0ba`).

---

## 2. Verificação Factual das Entregas da Sessão Anterior

Auditoria ponto a ponto das afirmações registradas no histórico fornecido pelo usuário versus o conteúdo real do repositório e do ZIP oficial `SEI_RIO_ESSENCIAL_1_4_1.zip`:

| Afirmação na Sessão Anterior | Evidência Verificada | Veredito |
| --- | --- | --- |
| *"É a extensão completa, não apenas o login"* | Confirmado no `manifest.json` (39 grupos de `content_scripts`, 436 arquivos cobrindo login, editor, árvore, lote, PDF, Grade, Base de Conhecimento, IA e Estilo Avançado). | **Confirmado** |
| *"SHA-256 do ZIP 1.4.1 coincide com o aprovado nos testes"* | Download direto da release `v3.9.5-rio.essencial-1.4.1` resultou em `ffe06afc7f02fce0b0a15dfc59c5212f3a8438c5469013e3e4368b5e5c4f3396`, idêntico a `SHA256SUMS.txt`. | **Confirmado** |
| *"Ícone do login usa olho aberto/riscado canônico com campo nativo"* | [`essencial/overlay/login.js`](../../essencial/overlay/login.js#L50-L85) usa SVGs `eye` e `eye-off` (Lucide, ISC), reaproveita `#pwdSenha` real, preserva autofill, oculta em 20s/`blur`/`visibilitychange`/`submit` e exclui `init_pwd.js` apenas no login municipal. | **Confirmado** |
| *"PDF.js 6.5.438, pdf-lib 2.11.1 e remoção do PDF.js legado 3.11.174"* | `vendor/ferramentas-pdf/pdfjs/pdf.worker.min.mjs` contém `6.5.438`; `@cantoo/pdf-lib` é `2.11.1`; `js/lib/pdfjs.js` e `js/lib/pdf.worker.min.js` foram removidos do ZIP e do `manifest.json`; `quickjs-eval.*` ausente. `js/ferramentas-pdf/pdf.worker.js` é o Web Worker próprio do `pdf-lib` (não é duplicata do PDF.js). | **Confirmado** |
| *"Atualizou jQuery 4.1.0, jQuery UI 1.14.2, TableSorter 2.32.0, DOMPurify 3.5.1, JSZip 3.10.2, TypeScript 7.0.2"* | Todos confirmados em `js/lib/` e nos 28 `package.json`. **Ressalvas:** `jszip-utils.min.js` ficou na `3.10.0`; `$.isArray` sobrou em `js/modules/editor/citacao.js:93`; `$.isNumeric` sobrou 7× em `js/sei-pro-atividades.js`; vários plugins legados ainda dependem do `jquery-migrate-4.0.2.min.js`. | **Parcialmente confirmado (com ressalvas)** |
| *"19 testes do pacote + 28 suítes dos módulos passaram"* | Confirmado em `TESTES_FINAIS.log` (13 em `test_essencial.py` + 6 em `test_extensao_instalada.py`) e no workflow `47263489949`. Porém apenas **6 dos 28 módulos** são efetivamente recompilados e empacotados no ZIP (`validate-essencial.yml:68`). | **Confirmado com lacuna arquitetural** |
| *"No tema claro, o texto da caixa do menu chegou a 1,03:1"* | Reproduzido matematicamente em `estilo-avancado/estatico/base.css:217-220`: `--spro-menu-texto` (`#f2f4f7`) sobre `--spro-fundo-2` (`#f6f7f9`) resulta exatamente em **`1,03:1`**. | **Confirmado (bug ativo em produção 1.4.1)** |
| *"Homologação em sessão real do SEI.Rio pendente"* | Confirmado — 100% dos testes bloqueiam rede (`route.abort()`) e utilizam fixtures HTML sintéticas. | **Confirmado** |

---

## 3. Arquitetura Atual, Pipeline de Montagem e Governança Git

### 3.1. Arquitetura Híbrida de Montagem (Patch sobre ZIPs Congelados)

A descoberta arquitetural mais importante desta auditoria é que o pacote de produção **não é compilado integralmente a partir da árvore-fonte do repositório**. Em vez disso, [`essencial/assemble.py`](../../essencial/assemble.py) opera como um **montador por sobreposição e patching textual sobre dois arquivos ZIP binários congelados**:

```mermaid
flowchart TD
    B["Base municipal congelada<br/>sei-pro-rio-5.0.5.zip (24/11/2026, cd9d0d31)"] --> A["essencial/assemble.py (--atualizado)"]
    L["ZIP legado congelado<br/>essencial/legacy/SEI_RIO_ESSENCIAL_1_3.zip"] -->|"Extrai editor/tree/login.css<br/>e aplica unique() em memória"| A
    O["essencial/overlay/login.js<br/>(único overlay lido do git)"] --> A
    V["essencial/vendor/<br/>jQuery 4.1, Migrate 4.0.2, UI 1.14.2,<br/>DOMPurify 3.5.1, JSZip 3.10.2, TableSorter 2.32"] --> A
    M["6 de 28 módulos TS recompilados<br/>ferramentas-pdf, agente-ia, grade-controle,<br/>aviso-atribuicao, base-conhecimento, opcoes-pagina"] --> A
    F["22 módulos TS NÃO empacotados do build<br/>(inclui estilo-avancado, editor, processo,<br/>favoritos, projetos, demandas, etc.)"] -.->|"Ignorados na montagem;<br/>ZIP usa cópia congelada de 24/11"| B
    A -->|"Patches textuais em JS minificado/legado<br/>e mutação de manifest.json"| Z["SEI_RIO_ESSENCIAL_1_4_1.zip<br/>(436 arquivos · 44,46 MB)"]
```

### 3.2. Fragilidades Estruturais Identificadas nessa Arquitetura

1. **Divergência silenciosa entre código-fonte e artefato entregue (*Build Drift*):**
   - O workflow [`.github/workflows/validate-essencial.yml`](../../.github/workflows/validate-essencial.yml#L64-L80) testa e valida tipos em todos os **28 módulos TypeScript**, mas **recompila apenas 6** (`ferramentas-pdf`, `agente-ia`, `grade-controle`, `aviso-atribuicao`, `base-conhecimento`, `opcoes-pagina`).
   - **Prova concreta de drift:** `js/init_estilo.js` dentro de `SEI_RIO_ESSENCIAL_1_4_1.zip` tem **114.568 bytes** (SHA `8F0336AB...`), diferente de `dist/js/init_estilo.js` no repositório (**116.299 bytes**, SHA `292084C9...`), e **não contém o suporte a tons de fundo (`FUNDOS`, `fundoClaro`, `fundoEscuro`)** que já existe em [`sei-comum/src/tema/tokens.ts`](../../sei-comum/src/tema/tokens.ts#L72-L106)! Qualquer correção futura em `estilo-avancado/` **não entrará no instalador** a menos que `estilo-avancado` seja adicionado ao pipeline de build (`validate-essencial.yml`) e à lista de cópia do `assemble.py`.
2. **Dupla fonte de verdade em `essencial/overlay/`:**
   - Em `assemble.py:255-259`, 6 dos 7 arquivos do overlay (`login.css`, `editor.js`, `editor.css`, `tree.js`, `tree.css` e `ai.css` gerado inline) **não são lidos de `essencial/overlay/`**, mas extraídos de `essencial/legacy/SEI_RIO_ESSENCIAL_1_3.zip` e transformados via `unique()` em memória (apenas `login.js` é lido de `essencial/overlay/`). O CI força paridade via `diff -r essencial/overlay "$RUNNER_TEMP/instalar/essencial"`, o que exige editar manualmente os dois lugares ou refatorar `assemble.py` para tratar `essencial/overlay/` como fonte única.
3. **Patches frágeis em código minificado:**
   - Exemplo em `assemble.py:248-252`: `patch(out, 'js/demandas/app.js', 'o.size||(n.vazio=Gf,i.el.disabled=!0),i.atualizar()', ...)` depende de nomes de variáveis minificadas pelo `esbuild` (`o`, `n`, `Gf`, `i`) — qualquer recompilação do módulo `demandas` quebra o patch.
4. **Passo morto em `assemble.py` e vendor ocioso:**
   - `update_libraries()` grava `essencial/vendor/jquery.min.js` (jQuery 3.8.0) em `js/lib/jquery-3.4.1.min.js` apenas para `install_updates()` apagá-lo na linha 199 e instalar `jquery-4.1.0.min.js`.
5. **Governança Git e higiene do repositório:**
   - Repositório de **441,5 MB** no GitHub (`size: 441558` KB), reflexo de histórico com ZIPs, imagens e bundles versionados.
   - 8 branches sem proteção (`protected=False`), com `master` obsoleto como branch padrão e 5 branches temporárias acumuladas (`modernizacao-essencial-1-4*`, `contraste-essencial-1-4-2`, `sei-rio-505`).
   - Nota de release da `1.4.1` no GitHub ficou defasada em relação ao commit `b2bc9530` (que adicionou `sei-comum` ao loop `npm ci` de [`essencial/README.md`](../../essencial/README.md#L49)).

---

## 4. Análise Forense do Sistema de Cores, Temas e Contraste (Problema Relatado)

O relato do usuário — *"alguns elementos textuais ou caixas de texto ou caixas de destaque não dialogam e perdem o contraste com o fundo de algumas telas ou abas dependendo da cor principal escolhida"* — tem **causas estruturais comprovadas em 7 frentes distintas**, reproduzidas matematicamente em WCAG 2.1 (nível AA exige **≥ 4,5:1** para texto normal e **≥ 3,0:1** para texto grande/componentes gráficos).

### 4.1. Matriz Matemática de Contraste WCAG 2.1 (14 Paletas × Claro e Escuro)

Cálculo exato reproduzindo o algoritmo OKLCH de [`sei-comum/src/tema/paleta.ts`](../../sei-comum/src/tema/paleta.ts#L167-L202) e os tokens de [`sei-comum/src/tema/tokens.ts`](../../sei-comum/src/tema/tokens.ts#L5-L138):

| Paleta / Cor Base | Modo | `--spro-destaque` | Link s/ Fundo (`D/F1`) | Link s/ `fundo-2` (`D/F2`) | Link s/ `suave` 12% (`tr.Selecionada` / Menu ativo) | Link s/ `medio` 22% (`tr.Marcada`) | Aba Ativa jQuery UI (`D` s/ `#007fff`) | Placeholder Pesquisa na Barra (`BarPh`) |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| **SEI Pro** (`#1f5fbf`) | Claro | `#1f5fbf` | 6,09 ✅ | 5,68 ✅ | 5,12 ✅ | **4,39 ❌** | **1,59 ❌** | **3,05 ❌** |
| **Oceano** (`#0b6e99`) | Claro | `#0b6e99` | 5,67 ✅ | 5,29 ✅ | 4,79 ✅ | **4,11 ❌** | **1,48 ❌** | **2,94 ❌** |
| **Floresta** (`#1f7a4d`) | Claro | `#1f7a4d` | 5,32 ✅ | 4,96 ✅ | 4,52 ✅ | **3,92 ❌** | **1,39 ❌** | **2,82 ❌** |
| **Esmeralda** (`#0e7c66`) | Claro | `#0e7c66` | 5,13 ✅ | 4,79 ✅ | **4,35 ❌** | **3,77 ❌** | **1,34 ❌** | **2,74 ❌** |
| **Âmbar** (`#a85d00`) | Claro | `#a75c00` | 5,03 ✅ | 4,69 ✅ | **4,27 ❌** | **3,72 ❌** | **1,31 ❌** | **2,69 ❌** |
| **Rosa** (`#c2417a`) | Claro | `#ba3973` | 5,36 ✅ | 5,00 ✅ | **4,49 ❌** | **3,85 ❌** | **1,40 ❌** | **2,68 ❌** |
| **Turquesa** (`#0a7c86`) | Claro | `#0a7c86` | 4,95 ✅ | 4,62 ✅ | **4,21 ❌** | **3,65 ❌** | **1,29 ❌** | **2,68 ❌** |
| **Livre Ciano** (`#22d3ee`) | Claro | `#008092` | 4,66 ✅ | **4,35 ❌** | **3,98 ❌** | **3,46 ❌** | **1,22 ❌** | **4,33 ❌** |
| **Livre Amarelo** (`#facc15`) | Claro | `#896e00` | 4,89 ✅ | 4,56 ✅ | **4,20 ❌** | **3,66 ❌** | **1,28 ❌** | 4,78 ✅ |
| **SEI Pro** (`#1f5fbf`) | Escuro | `#5f9dff` | 6,24 ✅ | 5,62 ✅ | 5,19 ✅ | **4,30 ❌** | **1,41 ❌** | **3,85 ❌** |
| **Vinho** (`#8a2a43`) | Escuro | `#e2798e` | 5,93 ✅ | 5,33 ✅ | 4,98 ✅ | **4,18 ❌** | **1,34 ❌** | **3,97 ❌** |
| **Roxo** (`#5b43b8`) | Escuro | `#9a8bff` | 6,05 ✅ | 5,44 ✅ | 5,04 ✅ | **4,20 ❌** | **1,37 ❌** | **3,94 ❌** |
| **Rosa** (`#c2417a`) | Escuro | `#ef6aa0` | 5,83 ✅ | 5,25 ✅ | 4,94 ✅ | **4,16 ❌** | **1,32 ❌** | **4,14 ❌** |
| **Vermelho** (`#dc2626`) | Escuro | `#ff6459` | 5,81 ✅ | 5,23 ✅ | 4,95 ✅ | **4,20 ❌** | **1,32 ❌** | **4,35 ❌** |

### 4.2. Catálogo Completo das 7 Causas-Raiz de Incompatibilidade Visual

#### Causa 1 — Texto praticamente invisível (`1,03:1`) na caixa do menu do SEI 5 (Crítica / P0)
- **Local:** [`estilo-avancado/estatico/base.css`](../../estilo-avancado/estatico/base.css#L216-L220) e [`base.css:50-54`](../../estilo-avancado/estatico/base.css#L50-L54) combinados com [`tokens.ts:123`](../../sei-comum/src/tema/tokens.ts#L123).
- **Mecanismo:** O token `--spro-menu-texto` é fixo em `#f2f4f7` (quase branco), herdado da época em que o menu lateral era sempre escuro (`--spro-menu`). Contudo, `casca.css:186-190` converteu o menu lateral em superfície neutra (`--spro-fundo`), e `base.css:217-220` aplica `background-color: var(--spro-fundo-2) !important` (`#f6f7f9`) com `color: var(--spro-menu-texto) !important` (`#f2f4f7`) na caixa inline do aplicativo do SEI 5. Resultado no modo claro: **`#f2f4f7` sobre `#f6f7f9` = `1,03:1`**.

#### Causa 2 — Colisão de especificidade em Abas jQuery UI (`.ui-tabs`) e Bootstrap (`.nav-tabs`/`.nav-pills`) (`1,22:1` a `2,50:1`) (Crítica / P0)
- **Local:** [`estilo-avancado/estatico/base.css:459`](../../estilo-avancado/estatico/base.css#L459-L464) vs. [`unpacked/css/jquery-ui.css:899-974`](../../dist/css/jquery-ui.css#L899-L974).
- **Mecanismo:** `estilo-avancado` não possui **nenhuma regra** para `.ui-tabs`, `.ui-state-default`, `.ui-state-active`, `.ui-state-hover`, `.nav-tabs` ou `.nav-pills`. Enquanto `jquery-ui.css` pinta `.ui-state-active` com fundo azul fixo `#007fff` e texto branco em `.ui-state-active a` (especificidade `0,1,1`), a regra global `:root[data-spro-tema-ativo] a { color: var(--spro-destaque); }` tem especificidade `0,2,1` e **sobrescreve o texto branco da aba ativa com a cor de destaque**, produzindo azul sobre azul (`1,59:1` no claro, `1,41:1` no escuro). Além disso, abas inativas `.ui-state-default` mantêm fundo claro `#f6f6f6` fixo mesmo no modo escuro, e o mesmo ocorre com dropdowns do `Chosen` (`.chosen-drop`, `.chosen-results`).

#### Causa 3 — Derivação de `--spro-destaque` desacoplada das superfícies reais de destaque e seleção (`3,46:1` a `4,49:1`) (Alta / P0)
- **Local:** [`sei-comum/src/tema/paleta.ts:190-199`](../../sei-comum/src/tema/paleta.ts#L190-L199), [`tokens.ts:115,126-127`](../../sei-comum/src/tema/tokens.ts#L115-L128), `base.css:284-288,477-488`.
- **Mecanismo:** Quando o fundo padrão está ativo, `derivarBarra()` garante `>= 4,5:1` de `--spro-destaque` **somente** contra `--spro-fundo` (`#ffffff` ou `#1a1d21`), parando assim que atinge 4,5:1. Entretanto, o CSS aplica texto `--spro-destaque` (links `a`, item selecionado do menu `#infraMenu`, selos de unidade `a.infraArvoreInformacao > span`) sobre `--spro-fundo-2`, `--spro-destaque-suave` (12% da própria cor de destaque!) e `--spro-destaque-medio` (22% da própria cor de destaque — usado em `tr.infraTrMarcada`!). Misturar uma cor no fundo por trás dela mesma destrói o contraste para **12 das 14 paletas** em `tr.infraTrMarcada` (chegando a `3,46:1`) e para **8 das 14 paletas** no claro em `tr.infraTrSelecionada`.

#### Causa 4 — Placeholders sistematicamente abaixo de WCAG AA (`2,68:1` a `4,11:1`) (Alta / P1)
- **Local:** [`tokens.ts:13,38,64`](../../sei-comum/src/tema/tokens.ts#L13-L65), `base.css:532-534`, [`casca.css:131-144`](../../estilo-avancado/estatico/casca.css#L131-L144).
- **Mecanismo:**
  - `--spro-fraco` usa `#8b939c` no claro (`3,11:1` sobre `#ffffff`; **`2,90:1`** sobre `#f6f7f9` em `#txtInfraPesquisarMenu`) e `#767e87` no escuro (`4,11:1` sobre `#1a1d21`; **`3,70:1`** sobre `#22262b`), porque o próprio código define meta mínima de apenas `2,7:1` (`tokens.ts:64`).
  - No campo `#txtPesquisaRapida` da barra superior (`casca.css:134-144`), o fundo mistura 16% de `--spro-barra-texto` sobre `--spro-barra`, e o placeholder reduz `--spro-barra-texto` a 72% de opacidade — gerando **`2,68:1` a `3,05:1`** nas paletas principais do tema claro e **`3,66:1` a `4,35:1`** em todas as 14 paletas do tema escuro.

#### Causa 5 — Botão *"Ver original"* em documentos no modo escuro gera texto preto sobre fundo escuro (`1,25:1`) (Alta / P1)
- **Local:** [`estilo-avancado/src/pagina/documentos.ts:25`](../../estilo-avancado/src/pagina/documentos.ts#L22-L26) vs. [`estilo-avancado/estatico/controles.css:285-294`](../../estilo-avancado/estatico/controles.css#L285-L294).
- **Mecanismo:** `:root[data-spro-tema-ativo][data-spro-papel] body { background-color: var(--spro-fundo); }` tem especificidade **`(0,3,1)`**, enquanto `:root[data-spro-original] body { background: #fff; color: #000; }` tem especificidade **`(0,2,1)`**. Ao clicar *"Ver original"* em modo escuro, `color: #000` vence o empate `(0,2,1)` com `base.css:62`, mas `background: #fff` **perde** para `(0,3,1)` de `controles.css:285`, mantendo o papel escuro `#1a1d21` com texto `#000000` (**`1,25:1`**). Além disso, [`adaptar.ts:67-84`](../../sei-comum/src/tema/adaptar.ts#L61-L84) valida contraste do texto apenas contra `FUNDO_ESCURO`, ignorando o fundo adaptado da própria célula/realce (`--spro-doc-fundo`, até `L = 0.36`).

#### Causa 6 — Overlays municipais do SEI.RIO Essencial com cores claras hardcoded (Alta / P1)
- **Local:** [`essencial/overlay/editor.css`](../../essencial/overlay/editor.css), [`tree.css`](../../essencial/overlay/tree.css), [`login.css`](../../essencial/overlay/login.css), [`ai.css`](../../essencial/overlay/ai.css).
- **Mecanismo:** Os painéis `#sr-editor-panel`, `#sr-tree-order-panel` e botões prioritários (`Salvar`/`Assinar`) utilizam valores hexadecimais estáticos de tema claro azul (`#f4f7fb`, `#174b7e`, `#e8eff7`, `#172f49`) com `!important`, **ignorando completamente `var(--spro-*)` e `:root[data-spro-tema="escuro"]`**. Mesmo `ai.css` usa `@media (prefers-color-scheme: dark)` em vez de `[data-spro-tema="escuro"]`, dessincronizando quando o usuário escolhe tema claro/escuro manualmente.

#### Causa 7 — Coexistência residual com o motor legado `seiSlim` / `colorSlimPro` (Média / P1)
- **Local:** `unpacked/js/sei-pro-all.js:752-780` e [`unpacked/js/sei-functions-pro.js:13461-13529`](../../dist/js/sei-functions-pro.js#L13461-L13529).
- **Mecanismo:** Mesmo quando `data-spro-estilo2` está presente, `initSlimPro()` chama `initStyleBoxSlimPro()`, que executa `setColorSlimPro(colorSlimPro)` caso exista a opção legada salva no perfil. Esse motor legado calcula cor do texto com limiar YIQ rudimentar (`getBrightnessColor > 125 ? '#515151' : '#ffffff'`) sem cálculo WCAG (gerando `~2,7–3,4:1` em cores médias/vibrantes) e injeta `<style data-style="seipro-colorpage">` repleto de `!important`.

---

## 5. Auditoria de Dependências, jQuery 4.1.0, PDF e Upstream

### 5.1. Diagnóstico da Migração jQuery 4.1.0

Embora o `manifest.json` e `test_essencial.py` confirmem a presença de `jquery-4.1.0.min.js` + `jquery-migrate-4.0.2.min.js` e zero referências remanescentes a `jquery-3.4.1.min.js`, a auditoria estática do código descompactado revelou **três riscos concretos**:

1. **Chamadas removidas no jQuery 4 que escaparam do `assemble.py`:**
   - `js/modules/editor/citacao.js:93`: `if ($.isArray(list_protocolo) && list_protocolo.length)` (não está na lista de 5 arquivos corrigidos por `assemble.py:218-221`).
   - `js/sei-pro-atividades.js` (7 ocorrências: linhas `6789, 6800, 12402, 12419, 12446, 12558, 15485`): `validation: $.isNumeric`.
2. **Injeção sem `jquery-migrate` em `js/init_db.js:30`:**
   - `assemble.py:217` substituiu `jquery-3.4.1.min.js` por `jquery-4.1.0.min.js` em `js/init_db.js`, **mas não adicionou `jquery-migrate-4.0.2.min.js`** (diferente de `js/init.js:41-43`, que carrega ambos). Caso o fallback de `init_db.js` seja acionado no mundo da página, qualquer plugin que espere APIs legadas falhará com `TypeError`.
3. **Dependência estrutural de `jquery-migrate-4.0.2.min.js` por plugins de terceiros:**
   - Mesmo atualizado para `2.32.0`, `jquery.tablesorter.combined.min.js` ainda chama `$.isArray`, `$.trim`, `$.isWindow`, `$.nodeName`, `.bind()`, `.unbind()`.
   - `chosen.jquery.min.js` (v1.8.2-hanoii, 2017) usa `$.trim` e `$.nodeName`; `jquery.maskedinput.min.js` (2015) usa `$.proxy`; `jquery.tagsinput-revisited.js` usa `$.trim`.
   - `jquery-migrate-4.0.2.min.js` mantém essas shims ativas e vem com `jQuery.migrateMute = true`, mitigando quebras imediatas no content script — mas torna a remoção futura do Migrate inviável sem modernizar esses plugins.

### 5.2. Inventário de Bibliotecas Legadas e Bloat no ZIP (`44,46 MB` descompactados)

| Componente no ZIP `1.4.1` | Versão / Tamanho | Situação Técnica |
| --- | --- | --- |
| `pdfjs-dist` (`vendor/ferramentas-pdf/pdfjs`) | `6.5.438` (worker `1,24 MB`) | Atualizado, local, sem QuickJS eval, seguro ✅ |
| `@cantoo/pdf-lib` (`js/ferramentas-pdf/pdf.worker.js`) | `2.11.1` (`613 KB`) | Atualizado, roda em Web Worker dedicado ✅ |
| `tesseract.js` + `por.traineddata.gz` | `7.0.0` (`~4,8 MB`) | Moderno, OCR 100% local ✅ |
| `DOMPurify` / `JSZip` / `jQuery UI` | `3.5.1` / `3.10.2` / `1.14.2` | Atualizados ✅ (`jszip-utils.min.js` ainda em `3.10.0`) |
| `webfonts/*.svg` e `webfonts/*.eot` | **> 12 MB** (10 arquivos legados) | **Peso morto** — Chrome moderno usa exclusivamente `.woff2` |
| `icons/{antaq,antt,cfq,conab}/*` | 20 PNGs | **Peso morto** — whitelabels de outros órgãos herdados da base |
| `_chosen.jquery.min.js`, `_jkanban.min.css`, `jsconfig.json` | ~32 KB | Arquivos residuais/não referenciados embarcados no ZIP |
| `chart.min.js` (`2.9.4`), `filerobot-image-editor` (`4.2.0`, 804 KB), `moment.min.js` (`2.29.4`), `leaflet.js` (`1.7.1`) | 2019–2022 | Bibliotecas antigas herdadas do núcleo legado (substituíveis apenas em ondas futuras alinhadas ao upstream) |

### 5.3. Divergência frente ao Upstream `SEI-Pro/sei-pro`

O repositório oficial [`SEI-Pro/sei-pro`](https://github.com/SEI-Pro/sei-pro) já está **132 commits à frente da tag `v3.9.5`** (último push em `03/12/2026`), preparando a **versão `3.9.6`**:
- `fix(editor)`: imagem inserida deixa de perder definição (`#95`); ícones novos como padrão no SEI 5 (`23bf4a0b`).
- `fix(arvore)`: documento solto na árvore ganha nome sem recarregar (`#108`); compatibilidade SEI+Trello (`#137`).
- `fix(grade-controle)`: processos sigilosos exibem marcadores e prazo corretamente (`60c6836c`, `2ecc209b`).
- `feat/modulo-sei`: fases 1 a 3 do Módulo SEI Pro (`0f36e304`).

---

## 6. Segurança, Conformidade Manifest V3, Testes e CI/CD

### 6.1. Pontos Fortes Verificados
- **Manifest V3 legítimo e permissões comedidas:** Apenas `storage`, `sidePanel` e `alarms` obrigatórias; `notifications`, `downloads` e `idle` como `optional_permissions`; `optional_host_permissions` somente sob demanda (IA/provedores).
- **CSP rigorosa em páginas da extensão:** `script-src 'self' 'wasm-unsafe-eval'; object-src 'self'` (necessária para Tesseract/WASM, sem `'unsafe-eval'` nem scripts remotos).
- **Segurança no login e na ordenação:** `login.js` não armazena nem exfiltra credenciais e não automatiza CAPTCHA; `tree.js` valida `event.isTrusted`, origem exata `https://prefeitura.sei.rio`, `id_procedimento` correspondente e regex de `infra_hash` (64–192 hex) sem executar `eval` em scripts inline.
- **Supply chain de CI exemplar:** [`.github/workflows/validate-essencial.yml`](../../.github/workflows/validate-essencial.yml) fixa todas as GitHub Actions por **commit SHA completo**, desabilita `persist-credentials`, usa `npm ci --ignore-scripts`, reconstrói a partir do pacote técnico, valida `node --check` em todos os `.js`/`.mjs`, cria release em **rascunho**, baixa e faz `diff -r` antes de promover para produção.

### 6.2. Fragilidades e Pontos de Atenção
1. **Escopo de URLs inconsistente no `manifest.json`:**
   - Os 32 grupos de `content_scripts` herdados rodam em `*://*.br/sei/*`, `*://*.org/sei/*`, `*://*.rio/sei/*` e `sip-sei.ans.gov.br`, enquanto os 7 grupos novos/municipais (`login.js`, `editor.js`, `tree.js`, `init_aviso_atribuicao.js`, `init_base_conhecimento.js`, `protecao-sessao.js`) estão restritos literalmente a `https://prefeitura.sei.rio/*`. Se o SEI.Rio possuir subdomínio de homologação/treinamento (ex.: `homologacao.sei.rio`), esses módulos não serão carregados lá — enquanto a extensão continua se injetando em qualquer SEI `.gov.br`/`.org` que o usuário eventualmente acesse.
2. **Ícone SVG em `chrome.notifications.create` (`background.js:154`):**
   - `background.js:154` usa `icons/menu/botpro_icon.svg` para notificação de rotinas do Agente de IA. No Chrome (especialmente Windows), notificações exigem imagem raster (`.png`, como `icons/lab/icon-128.png`) para evitar falha silenciosa ou ícone quebrado. (Já `aviso-atribuicao-bg.js` usa `icons/icon-128.png`, arquivo que existe no ZIP.)
3. **Abertura automática de URL externa upstream no `onInstalled` (`background.js:25-28`):**
   - Ao instalar ou atualizar a versão `3.9.5.x`, o service worker abre `https://seipro.app/` ou `https://seipro.app/pages/HISTORICO.html` — o site do projeto upstream, não a documentação do SEI.RIO Essencial.
4. **Uso legado de `new Function(...)` e mutação de `String.prototype`:**
   - `js/sei-functions-pro.js:1902` e `js/sei-pro.js:1762` executam `new Function($('body').attr('onload'))` (quebrável por CSP restritiva no servidor SEI).
   - `js/sei-functions-pro.js:11477` (`CSSJSON`) sobrescreve `String.prototype.trim` globalmente!
5. **Workflows legados redundantes e versão hardcoded:**
   - `.github/workflows/` mantém `build-essencial-rc2.yml` e `build-sei-rio-505.yml` ao lado de `validate-essencial.yml`, e a tag/versão `1.4.1` está hardcoded em `validate-essencial.yml` e `assemble.py`.
6. **Lacunas da suíte de testes:**
   - Nenhum teste valida o `Estilo Avançado`, paletas de cor, tema escuro, contraste WCAG, abas jQuery UI, botão *"Ver original"*, `citacao.js`, `sei-pro-atividades.js` ou a injeção de `init_db.js`.
   - A homologação em sessão institucional autenticada do SEI.Rio continua pendente (risco real em DOM/CSS específicos do SEI.Rio, proxy/CSP institucional, autofill real do Chrome e abertura de PDFs digitalizados/grandes).

---

## 7. Roadmap Técnico Priorizado (Sugestão para `1.4.2` e Próximos Ciclos)

| Prioridade | Frente | Ação Técnica Recomendada | Critério de Pronto (Verificável) |
| --- | --- | --- | --- |
| **P0 (Bloqueador para `1.4.2`)** | **Correção definitiva do sistema de cores e contraste** | 1) Adicionar `estilo-avancado` ao build de `validate-essencial.yml` e à cópia de `assemble.py` (eliminando o drift do `init_estilo.js`).<br/>2) Corrigir `base.css:217-220` e `50-54` para usar `--spro-texto` (não `--spro-menu-texto`) sobre superfícies claras.<br/>3) Estilizar explicitamente `.ui-tabs`, `.ui-state-default`, `.ui-state-active`, `.ui-state-hover`, `.nav-tabs`, `.nav-pills` e `.chosen-drop` com tokens `--spro-*`.<br/>4) Em `paleta.ts`/`tokens.ts`, derivar `--spro-destaque` garantindo **≥ 4,5:1** contra a pior superfície de uso real (incluindo `--spro-fundo-2`, `--spro-destaque-suave` e `--spro-destaque-medio`) — ou usar `--spro-texto` / token dedicado `--spro-destaque-sobre-selecao` em linhas marcadas.<br/>5) Elevar contraste de `--spro-fraco` e `#txtPesquisaRapida::placeholder` para **≥ 4,5:1**.<br/>6) Corrigir especificidade de `:root[data-spro-original] body` (`documentos.ts:25`) para vencer `[data-spro-papel]` (`controles.css:285`).<br/>7) Adaptar `essencial/overlay/{editor,tree,ai}.css` para consumir `var(--spro-*)` com fallback claro e respeitar `[data-spro-tema="escuro"]`.<br/>8) Impedir `setColorSlimPro()` de injetar CSS legado quando `data-spro-estilo2` estiver ativo. | Teste automatizado Playwright + matriz matemática verificando **≥ 4,5:1 WCAG AA** em todas as 18 paletas + 4 cores livres extremas × Claro/Escuro × caixa de menu, abas, placeholders, linhas marcadas/selecionadas, "Ver original" e painéis `essencial/`. |
| **P1 (Estabilidade)** | **Fechamento da migração jQuery 4 e bugs pontuais** | 1) Corrigir `$.isArray` em `js/modules/editor/citacao.js:93` e os 7× `$.isNumeric` em `js/sei-pro-atividades.js`.<br/>2) Carregar `jquery-migrate-4.0.2.min.js` também no fallback de `js/init_db.js:30`.<br/>3) Trocar ícone SVG por PNG em `background.js:154`.<br/>4) Decidir se `background.js:25-28` deve abrir a release do SEI.RIO Essencial (ou silenciar) em vez de `seipro.app`. | Varredura estática com zero chamadas removidas do jQuery 4 em código próprio + teste Playwright exercitando `citacao.js` e `init_db.js`. |
| **P1 (Campo)** | **Homologação real no SEI.Rio** | Executar checklist estruturado na sessão institucional autenticada (login + autofill + olho + CAPTCHA; abertura/troca/envio de PDFs reais comuns/digitalizados/grandes; CKEditor; árvore + ordenação; Estilo Avançado em claro/escuro com troca de cores; Assistente de IA). | Registro de evidências sem erros no Console DevTools e confirmação da versão exata do SEI.Rio em produção. |
| **P2 (Arquitetura)** | **Eliminar dependência de ZIPs binários congelados e reduzir bloat** | 1) Tornar `essencial/overlay/` a fonte única real (aposentando extração/patching sobre `SEI_RIO_ESSENCIAL_1_3.zip`).<br/>2) Empacotar `dist/` diretamente da compilação dos 28 módulos em vez de sobrepor o ZIP de 24/11.<br/>3) Remover `.svg`/`.eot` de `webfonts/`, ícones `antaq`/`antt`/`cfq`/`conab`, `_chosen.jquery.min.js`, `_jkanban.min.css` e `jsconfig.json` (redução estimada de ~13 MB descompactados).<br/>4) Revisar escopo de `matches` (se o foco é exclusivo `*.sei.rio` ou multi-órgão). | Build 100% derivado do Git, sem patches em código minificado e ZIP significativamente menor. |
| **P3 (Evolução)** | **Sincronização seletiva com upstream 3.9.6** | Avaliar incorporação das correções de upstream pós-`v3.9.5` (imagens no editor `#95`, documento solto na árvore `#108`, sigilosos na Grade de Controle, ícones SEI 5). | Comparativo de impacto por PR antes de merge. |

---

## 8. Avaliação: Recomenda Adicionar Plugins, Habilidades ou Subagentes no Antigravity?

Esta seção responde objetivamente à pergunta sobre o ferramental ideal no Antigravity para continuar este projeto com máxima eficiência e confiabilidade.

### 8.1. O que Você JÁ Tem Instalado (e Cobre ~90% do Trabalho)

Não é necessário instalar novos plugins de terceiros do Marketplace neste momento. A verificação do seu ambiente atual e do catálogo do Agent Marketplace confirmou que os pilares críticos **já estão instalados e ativos**:

1. **`chrome-devtools-plugin` (já instalado):** fornece `chrome-devtools`, `a11y-debugging` (auditoria real de contraste WCAG, ARIA e navegação por teclado), `cookie-debugging`, `memory-leak-debugging` e `debug-optimize-lcp`.
2. **`modern-web-guidance-plugin` (já instalado):** fornece `chrome-extensions` (boas práticas de Manifest V3, service worker, CSP, permissões) e `modern-web-guidance` (CSS moderno: `color-mix()`, `light-dark()`, contraste, acessibilidade, dark mode).
3. **`github-integration` (já instalado) + `gh` CLI autenticado como `WilsonMPeixoto-2`:** cobertura completa de PRs, commits, releases, workflows e diffs contra o upstream `SEI-Pro/sei-pro`.
4. **Subagentes nativos já prontos:** `browser` (controle do Chrome real via DevTools), `research` (leitura isolada do codebase/upstream) e `self` (execução paralela).

> [!TIP]
> **Por que não instalar plugins extras do Marketplace agora?** Os resultados do Marketplace ligados à área (`sonarqube`, `orca-security`, `testmu-ai`, `harness`) exigem contas/servidores externos pagos ou SaaS corporativo que não agregam valor direto a uma extensão local/open-source em GitHub Actions. Evitar plugins ociosos mantém o contexto limpo e mais rápido.

### 8.2. O que REALMENTE Recomendo Adicionar (Sob Medida para Este Projeto)

Em vez de plugins genéricos externos, o maior ganho prático virá de **3 customizações leves e cirúrgicas** quando formos passar da fase somente leitura para implementação:

| Recurso | Recomendação | Quando Usar e Ganho Concreto |
| --- | --- | --- |
| **1. Skill de Projeto dedicada (`sei-rio-essencial-dev`)** | **Altamente recomendada** (criar em `.agents/skills/` ou global após definir o workspace local) | Codifica as regras invariantes do projeto para evitar regressões recorrentes entre sessões: nunca quebrar o build reproduzível do `assemble.py`, incluir `estilo-avancado` no rebuild, obrigar matriz WCAG ≥ 4,5:1 antes de promover release, checar chamadas legadas do jQuery 4 e respeitar a política de nunca enviar dados institucionais reais. Você pode inclusive usar `/learn` depois de fecharmos a `1.4.2`. |
| **2. Subagentes especializados sob demanda (via `define_subagent` / `/teamwork`)** | **Recomendados na fase de implementação da `1.4.2` e da migração `3.9.6`** | Em vez de sobrecarregar um único contexto, dividir em 3 papéis claros:<br/>• **Auditor de Contraste & A11y (CSS/OKLCH):** varre `base.css`, `casca.css`, `controles.css`, `essencial/overlay/*.css` e executa a matriz WCAG automatizada.<br/>• **Engenheiro de Build & Regressão:** refatora `assemble.py` + `validate-essencial.yml` e expande `test_essencial.py` / `test_extensao_instalada.py`.<br/>• **Analista de Upstream (`research`):** mapeia seletivamente commits do `SEI-Pro/sei-pro` (`3.9.6`) que trazem ganho real sem conflitar com o SEI.Rio. |
| **3. Subagente `browser` + Slash commands nativos** | **Recomendados imediatamente nas próximas etapas** | • `/plan` antes de alterar o sistema de temas ou o pipeline `assemble.py` (para aprovar a especificação técnica da `1.4.2`).<br/>• `/browser` para inspeção visual ao vivo (em fixtures reais com as folhas de estilo públicas do SEI.Rio ou na sua sessão quando você acompanhar) usando as ferramentas de acessibilidade e contraste do `chrome-devtools-plugin`.<br/>• `/compact` se a sessão ficar longa durante os ciclos de build/teste. |

---

## 9. Próximas Decisões Sugeridas (Aguardando Seu Direcionamento)

Como esta etapa foi **estritamente somente leitura**, nenhuma alteração foi aplicada. Para retomarmos a execução, vale confirmar:

1. **Alvo imediato (`1.4.2`):** Deseja começar atacando o pacote **P0 (correção completa de cores/temas/contraste + inclusão de `estilo-avancado` no build + testes automatizados WCAG)** na branch `contraste-essencial-1-4-2`?
2. **Incluir correções rápidas P1 na mesma `1.4.2`?** (`citacao.js` `$.isArray`, `sei-pro-atividades.js` `$.isNumeric`, `init_db.js` com `jquery-migrate`, ícone PNG de notificação e decisão sobre abertura de `seipro.app` no `onInstalled`).
3. **Workspace local e Skill dedicada:** Deseja clonar o repositório em um diretório fixo de trabalho local (por exemplo em `<workspace-local>/sei-pro`) e criar a skill dedicada do projeto antes de iniciar as edições?
