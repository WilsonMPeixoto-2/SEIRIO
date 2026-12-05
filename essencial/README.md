# SEIRIO Plus — SEI.RIO Essencial 1.4.9

Extensão completa para o SEI.Rio da Prefeitura do Rio de Janeiro (`https://prefeitura.sei.rio`), adaptação independente do SEI Pro Lab. Inclui acesso legível municipal, Grade de Processos, operações em lote, editor e árvore adaptados, ferramentas locais de PDF e Assistente de IA opcional.

A versão **1.4.9** (manifesto `3.9.5.11`) consolida as correções de segurança, conformidade Manifest V3 / Chrome Web Store, licenciamento (troca de Font Awesome Pro por Font Awesome Free 5.15.0) e contraste WCAG 2.1 AA. [Baixar o instalador e conferir o SHA-256](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/v3.9.5-rio.essencial-1.4.9) · [Central pública e privacidade](https://sei-rio-extensoes.vercel.app/) · [Estado atual e roteiro](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/sei-rio-essencial-1-4/docs/continuity/README.md)

## O que mudou na 1.4.9

- **Login municipal sem travamento no CAPTCHA.** Corrigido o loop infinito do `MutationObserver` em `login.js` quando existe um campo oculto `#hdnInfraCaptcha` antes do container visual do desafio, e adicionada reconversão caso o `MaskedPassword` inicialize após `document_idle`.
- **Licenciamento AGPL-3.0 limpo e pacote ~17 MB menor.** Removidos todos os arquivos proprietários do Font Awesome Pro 5.14.0 (`css/fontawesome.pro.min.css` e `webfonts/pro/*`) e formatos legados (`.svg`, `.eot`, `.ttf`, `.woff`), substituídos por Font Awesome Free 5.15.0 (`.woff2` apenas) com aliases de compatibilidade para os 15 glifos usados pelo código legado. Removidos ativos mortos de outros órgãos e vídeos não referenciados.
- **Escopo estrito ao SEI.Rio (`https://prefeitura.sei.rio/*`).** Todos os `content_scripts` e `web_accessible_resources` do manifesto foram recortados exclusivamente para `https://prefeitura.sei.rio/*`, removendo padrões genéricos `*://*.br/*`, `*://*.org/*` e `*://*.rio/*`. A entrada `tree.js`/`tree.css` passa a atuar apenas nas ações de árvore.
- **Segurança e Manifest V3 (pronta para Chrome Web Store).**
  - Removido `new Function()` em `forceOnLoadBody` / `forceOnLoadBodyPage` (com proteção contra reabertura duplicada do aviso de novidades após login, upstream `d163b408`).
  - Chaves de IA nunca são gravadas no `localStorage` da página nem registradas no `console.log`.
  - Desativadas `observeAcaoPro()` e `changeBasePro()` em `init_db.js` (bloqueando escrita de storage via DOM ou parâmetros de URL).
  - Atualizadas 11 bibliotecas de terceiros para versões oficiais do SEI Pro 3.9.7 (incluindo `moment.js 2.29.4`, `crypto-js`, `dropzone`, `jkanban`, `jmespath`, `jszip-utils`).
  - Corrigidos ícone de notificação do Agente/Aviso de Atribuição (`icons/lab/icon-128.png`), preservação do gesto do usuário em `chrome.permissions.request()`, reconexão da porta do Agente após timeout do service worker, detecção `isChrome` compatível com Chrome 152+, validação de `sender.id` no `background.js`, listener `chrome.storage.onChanged` resiliente à invalidação de contexto em todos os módulos recompilados e origem explícita em `window.postMessage`.
  - Removida a abertura forçada de aba externa a cada atualização (abre apenas na primeira instalação).
- **Contraste WCAG 2.1 AA na raiz e melhorias seletivas.**
  - Ajustados os tokens `--spro-fraco` e `--spro-perigo` em `sei-comum/src/ui/base.css`, botão destrutivo primário no modo escuro, `--ink-3` e switch do Agente de IA, switch e sincronia ao vivo do modal Aparência, notas Post-it da Grade e colisão de `!important` em `css/sei-pro.css` sobre prazos e ícones legados.
  - Remapeamento de documentos no modo escuro passa a usar o fundo escuro efetivo do tema e o fundo adaptado de ancestrais.
  - Processos sigilosos na Grade passam a exibir marcadores e prazo nativos com edição bloqueada (upstream `60c6836c`), preservando a etiqueta municipal com quebra de linha.
  - `CSSJSON.init` deixa de sobrescrever `String.prototype.trim`/`repeat` (upstream `d455deb5`).

## Instalar no Chrome

1. Baixe e extraia o ZIP instalável da versão escolhida em uma pasta permanente.
2. Em `chrome://extensions/`, desative cópias anteriores do SEI Pro ou do SEIRIO e ative o **Modo do desenvolvedor**.
3. Use **Carregar sem compactação** e selecione a pasta que contém `manifest.json`. Abra uma nova aba em `https://prefeitura.sei.rio/`.
4. Para voltar à versão anterior, desative a nova pasta e reative a anterior.

A instalação manual em outro caminho pode gerar um ID diferente no Chrome. Para submissão à Chrome Web Store, consulte o [dossiê de publicação](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/sei-rio-essencial-1-4/CHROMEWEBSTORE.md).

## Visualizar e organizar PDFs

Na árvore do processo, clique no nome do anexo para abrir o PDF no visualizador. Para consultar miniaturas, reordenar ou girar páginas localmente, abra **Ferramentas de PDF** e escolha **Organizar PDF**, depois **Aplicar alterações** e **Baixar**.

## Fonte, licença e validação

O **SEIRIO Plus 1.4.9** é uma versão modificada do **SEI Pro Lab** para o SEI.Rio, publicada em **05/12/2026 (Brasília)** sob a **GNU AGPL-3.0**. Combina a base municipal `v3.9.5-rio.1` (`cd9d0d3`), atualizações do SEI Pro `v3.9.5` (`d677998`), correções seletivas da `3.9.6`/`3.9.7` e as personalizações do SEIRIO. Agradecemos a **Pedro Soares** e colaboradores do SEI Pro pelo projeto original.

[Baixar fonte e montagem da 1.4.9](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/download/v3.9.5-rio.essencial-1.4.9/SEI_RIO_ESSENCIAL_1_4_9_FONTE_TESTES.zip) · [Código da tag](https://github.com/WilsonMPeixoto-2/SEIRIO/tree/v3.9.5-rio.essencial-1.4.9) · [Créditos](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/sei-rio-essencial-1-4/CREDITOS.md) · [Licença](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/sei-rio-essencial-1-4/LICENSE.txt) · [Origem e avisos por versão](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/sei-rio-essencial-1-4/docs/LICENCA-E-FONTES.md) · [Privacidade](https://sei-rio-extensoes.vercel.app/privacidade.html)

### Reproduzir o instalador a partir do ZIP técnico

Use Node.js 26.14.0 e Python 3.14.10 na raiz do ZIP técnico extraído:

```sh
for definition in */package.json; do
  module="${definition%%/*}"
  npm ci --prefix "$module" --ignore-scripts --no-audit --no-fund
done
python essencial/rebuild.py --base sei-pro-rio-5.0.5.zip --out build/municipal
python essencial/assemble.py --atualizado build/municipal \
  --base sei-pro-rio-5.0.5.zip \
  --out instalar --zip SEI_RIO_ESSENCIAL_1_4_9.zip
python -m pip install -r essencial/requirements-test.txt
python -m playwright install chromium
SEI_ESSENCIAL_BUILD=build/municipal python essencial/test_essencial.py instalar --atualizado
python essencial/test_extensao_instalada.py instalar --atualizado
```

O inventário em `build/municipal/inventario-build.json` registra as saídas, hashes e entradas de cada bundle. As exclusões com justificativa e hash ficam em `essencial/build-exclusions.json`. Para reproduzir as candidatas históricas, consulte o [registro da RC2 e RC3](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/sei-rio-essencial-1-4/docs/continuity/SEI_RIO_ESSENCIAL_RC2_VALIDACAO_INDEPENDENTE_2026-12-01.md).
