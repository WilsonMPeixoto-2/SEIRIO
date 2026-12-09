> **Dossiê histórico de preparação, fora do escopo atual.** Consulte a [política municipal vigente](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/master/docs/PRIVACIDADE_SEI_RIO.md) e o [catálogo publicado](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/master/docs/RELEASES.json). Não representa aprovação em loja.

# Dossiê de Publicação na Chrome Web Store — SEIRIO Plus & SEIRIO Login

Este documento reúne todos os textos, justificativas de permissões e declarações de privacidade exigidos pelo **Chrome Web Store Developer Dashboard** para publicar as extensões **SEIRIO Plus** (`1.5.5`, manifesto `3.9.5.17`) e **SEIRIO Login** (`1.3.3`).

---

## 1. SEIRIO Plus — SEI.RIO Essencial (`1.5.5` / `3.9.5.17`)

### Ficha da loja (Store Listing)

- **Nome (Manifest `name`):** `SEIRIO Plus — SEI.RIO Essencial`
- **Resumo (`description`, 126/132 caracteres):**  
  `Adapta o SEI.Rio (Prefeitura do Rio) com temas WCAG AA, login legível, grade, árvore, editor, PDF local e assistente opcional.`
- **Categoria:** Produtividade (`Productivity`)
- **Idioma:** Português (Brasil)
- **URL do site oficial (`homepage_url`):** `https://sei-rio-extensoes.vercel.app/`
- **URL de suporte:** `https://github.com/WilsonMPeixoto-2/SEIRIO/issues`
- **URL da Política de Privacidade:** `https://sei-rio-extensoes.vercel.app/privacidade.html`

### Descrição completa sugerida

> **SEIRIO Plus (SEI.RIO Essencial)** é uma adaptação independente e de código aberto (GNU AGPL-3.0) do SEI Pro Lab, dedicada exclusivamente ao sistema **SEI.Rio** da Prefeitura da Cidade do Rio de Janeiro (`https://prefeitura.sei.rio`).
>
> **Principais recursos:**
> - **Acessibilidade e temas WCAG 2.1 AA:** modos claro, escuro e automático com 18+ paletas e fundos personalizáveis, mantendo legibilidade em menus, tabelas, modais e documentos (com botão **Ver original** e preservação fiel da impressão).
> - **Acesso legível no SIP:** restaura um campo nativo de senha compatível com o gerenciador de senhas do Chrome, com botão mostrar/ocultar, alerta de Caps Lock e ampliação opcional do CAPTCHA.
> - **Controle de Processos aprimorado:** Grade de Processos, filtros rápidos, prazos, anotações, marcadores, Projetos, Demandas e operações em lote.
> - **Documentos, editor e PDF 100% locais:** organização da barra do editor, ordenação rápida na árvore e ferramentas locais de PDF (reordenar, girar, juntar, tarjar e OCR em português) processadas integralmente no navegador.
> - **Assistente de IA opcional:** desativado por padrão; permite conectar a chave de API do próprio usuário (OpenRouter, Gemini, OpenAI ou servidor compatível/local) para consultas e rascunhos.
>
> **Privacidade:** sem servidores de coleta, sem telemetria e sem anúncios. Atua exclusivamente em `https://prefeitura.sei.rio/*`.

### Declaração de Propósito Único (Single Purpose — aba Privacy)

> Aprimorar a acessibilidade, a legibilidade e a produtividade dos servidores públicos no uso exclusivo do sistema **SEI.Rio** (`https://prefeitura.sei.rio`), unificando temas acessíveis, login compatível com gerenciador de senhas, organização de processos/documentos, manipulação local de PDFs e assistente opcional de produtividade.

### Justificativa de cada permissão (aba Privacy)

- **`storage`:** Armazena localmente no navegador do usuário suas preferências de aparência (modo claro/escuro e paleta), módulos habilitados, favoritos, histórico local, projetos, demandas, memória do Assistente (estritamente local, sem envio ao `chrome.storage.sync`) e credenciais (chaves de IA e credenciais de Base de Dados `KEY_USER`/`API_KEY` isoladas exclusivamente em `chrome.storage.local`, nunca enviadas ao `chrome.storage.sync`, nunca incluídas em backups `config.json` exportados e **nunca** gravadas no `localStorage` da página do SEI ; integração externa legada `gerenciaratividades` e Projetos (Atividades) suspensa desde 1.5.5, sem projeção de perfis, com dados locais preservados).
- **`sidePanel`:** Exibe o painel lateral nativo do Chrome com as abas Favoritos, Histórico, Projetos, Demandas e Assistente de IA ao lado da tela do SEI.Rio.
- **`alarms`:** Dispara periodicamente verificações locais e rotinas agendadas pelo próprio usuário no painel lateral, de forma compatível com o ciclo de vida efêmero do Service Worker MV3.
- **Permissões opcionais (`notifications`, `downloads`, `idle`):** Solicitadas somente mediante clique explícito do usuário:
  - `notifications`: avisa o usuário quando um processo lhe é atribuído (Aviso de Atribuição) ou quando uma rotina agendada do Assistente termina.
  - `idle`: verifica se o usuário está ativo antes de recarregar automaticamente a tela do Controle de Processos no Aviso de Atribuição, evitando recargas desnecessárias em máquinas ociosas.
  - `downloads`: salva na pasta Downloads do computador PDFs editados/exportados localmente ou anexos baixados a pedido do usuário.
- **Permissões de host (`content_scripts` em `https://prefeitura.sei.rio/*`):** A extensão atua exclusivamente no sistema SEI.Rio da Prefeitura do Rio de Janeiro, injetando scripts de acessibilidade, tema e organização apenas nesse domínio.
- **`optional_host_permissions` (`https://*/*`, `http://localhost/*`, `http://127.0.0.1/*`):** Solicitada somente sob clique explícito do usuário quando ele configura um provedor de IA externo (Gemini, OpenAI, serviço compatível) ou conector MCP/Ollama local para consultar modelos e executar solicitações no Assistente de IA.
- **Uso de código remoto (Remote Code):** **Não.** Todo o código JavaScript, CSS, WebAssembly (PDF.js e Tesseract.js) e fontes (Font Awesome Free 5.15.4 `.woff2`) é empacotado dentro do ZIP da extensão. O código próprio foi endurecido contra avaliação dinâmica. A declaração definitiva de código remoto depende da revisão de alcançabilidade dos caminhos de construção dinâmica presentes em bibliotecas empacotadas e dos carregadores de recursos herdados. Não declarar aprovação na loja antes dessa revisão.

### Declaração de Uso de Dados (Data Usage)

- **Coleta de dados pelo desenvolvedor:** **Nenhuma.** Marcar que a extensão **não coleta nem transmite dados do usuário para servidores do desenvolvedor**.
- **Certificações (todas marcadas):**
  - Não vendemos dados de usuários a terceiros fora dos casos de uso aprovados.
  - Não usamos nem transferimos dados para finalidades não relacionadas ao propósito único do item.
  - Não usamos nem transferimos dados para determinar capacidade de crédito ou concessão de empréstimos.
- **Notas para o revisor do Google (Testing Instructions):**
  > O sistema alvo (`https://prefeitura.sei.rio`) é uma intranet/sistema governamental municipal brasileiro que exige credenciais de servidor público. O revisor pode testar imediatamente as páginas internas da extensão sem login governamental:
  > 1. Clique no ícone da extensão (ou acesse *Opções*) para abrir `html/options.html` e testar a seção **Estilo Avançado** (temas claro/escuro e paletas) e toggles de módulos.
  > 2. Na página de opções, clique em **Ferramentas de PDF** (`html/ferramentas-pdf.html`), selecione **Organizar PDF** e carregue qualquer PDF de exemplo para visualizar miniaturas, reordenar páginas e baixar o PDF resultante 100% offline.
  > 3. Abra o painel lateral (`html/painel.html` / `html/agente.html`) para inspecionar a interface do Assistente de IA (desativado até o usuário inserir sua própria chave de API) e das abas Favoritos/Histórico/Projetos/Demandas.
  > 4. O código-fonte integral, scripts de build reproduzível, 28 suítes TypeScript e 46 testes automatizados em Playwright estão públicos em `https://github.com/WilsonMPeixoto-2/SEIRIO`.

---

## 2. SEIRIO Login — Acesso Legível (`1.3.3`)

Consulte o dossiê específico em [`acesso-legivel/CHROMEWEBSTORE.md`](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/acesso-legivel-1-3/acesso-legivel/CHROMEWEBSTORE.md).

Resumo rápido:
- **Permissões:** **zero** (`permissions: []`).
- **Escopo único:** `https://prefeitura.sei.rio/sip/login.php` e `https://prefeitura.sei.rio/sip/login.php?*`.
- **ZIP pronto para upload direto:** `SEI_RIO_ACESSO_LEGIVEL_1_3_3.zip` (inclui ícones `16/48/128` PNG e exclui `LEIA-ME.md` do pacote de runtime).
- **Política de Privacidade:** `https://sei-rio-extensoes.vercel.app/privacidade.html`.
