# SEIRIO Plus — SEI.RIO Essencial 1.5.0

Extensão completa para o SEI.Rio da Prefeitura do Rio de Janeiro (`https://prefeitura.sei.rio`), adaptação independente do SEI Pro Lab. Inclui acesso legível municipal, Grade de Processos, operações em lote, editor e árvore adaptados, ferramentas locais de PDF e Assistente de IA opcional.

A versão **1.5.0** (manifesto `3.9.5.12`) conclui o endurecimento de segurança, privacidade, concorrência e ciclo de vida após a auditoria profunda do código-fonte e a triagem seletiva do SEI Pro `v3.9.7` — sem regressão de nenhuma evolução municipal (WCAG 2.1 AA, jQuery 4.1.0, Font Awesome Free 5.15.0, escopo estrito e login municipal). [Baixar o instalador e conferir o SHA-256](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/v3.9.5-rio.essencial-1.5.0) · [Central pública e privacidade](https://sei-rio-extensoes.vercel.app/) · [Estado atual e roteiro](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/sei-rio-essencial-1-4/docs/continuity/README.md)

## O que mudou na 1.5.0

- **Segurança de sincronização e privilégio mínimo no Assistente de IA (correção própria).**
  - `espelho.ts`: conectores MCP recebidos via `chrome.storage.sync` só mantêm token/consentimento local se a origem (`scheme://host:port`) for idêntica; conectores novos ou com origem alterada chegam desligados (`ativo: false`), sem `auth`/`consentido` e sem permissão `permitir`; conectores existentes só podem restringir permissões.
  - Rotinas autônomas novas vindas do `sync` são rebaixadas para `aprovar` e `ativa: false`; rotinas autônomas existentes com ampliação de `autorizadas` são desativadas e intersectadas com as permissões locais.
  - Se `servico === "compativel"` com chave local salva, uma alteração remota de origem de `url` via `sync` é ignorada, impedindo redirecionamento silencioso de credencial.
  - Sincronização de skills exige exclusivamente URL `https:`.
  - Consulta de cotação do dólar (PTAX/AwesomeAPI) deixa de ocorrer automaticamente sem chave de IA configurada pelo usuário.
  - Exclusividade de rotinas via Web Locks (`navigator.locks`) + trava síncrona in-page elimina corridas entre múltiplos painéis abertos.
- **Isolamento de credenciais, validação de importação/exportação e acesso ao Painel Lateral em `options.html` (correção própria).**
  - Credenciais de Base de Dados (`KEY_USER`, `API_KEY`) agora ficam exclusivamente em `chrome.storage.local` (`seirio_perfis_segredos_v1`), nunca mais trafegando no `chrome.storage.sync` nem vazando em `config.json` exportado (com migração automática de dados legados do `sync` para `local` e reidratação transparente em `init.js`).
  - Importação (`#import`) valida estritamente o esquema de `dataValues` e o protocolo das URLs de API (`https:` ou `http://localhost`/`127.0.0.1`), rejeitando JSON arbitrário ou `javascript:`.
  - Adicionado botão **Painel Lateral** na barra de configurações para abrir o `chrome.sidePanel` diretamente sob gesto do usuário.
- **Proteção contra recarga indevida no Aviso de Atribuição e ciclo de vida do Login (correção própria).**
  - `aviso-atribuicao`: revalida `cfg.ligado`, `document.hidden` e `telaOcupada(doc)` **após** o atraso aleatório de até 15 s (com guarda contra reentrância); `telaOcupada()` passa a detectar rascunhos em `<textarea>`, campos editáveis focados e editor de post-it da Grade (`.spro-pi-editor`); `setInterval` encerra ao invalidar contexto/sair da página; `servico.ts` retorna `undefined` após `sendResponse` síncrono.
  - `login.js` (`1.3.2`): limpa o temporizador de 20 s antes de reagendar, reconecta o botão se `#pwdSenha` for substituído no DOM (mesmo sem `.masked`) e limpa/reconecta `MutationObserver` nos eventos `pagehide`/`pageshow` (bfcache).
- **Adoção seletiva de correções oficiais do SEI Pro 3.9.6 / 3.9.7 (sem regressões):**
  - **Filerobot 4.2.0 oficial + `useBackendTranslations: false` + `scriptCharset: 'UTF-8'`** (`a1f1a7ae`): biblioteca oficial sem telemetria Scaleflex (`i18n.ultrafast.io`/`neo.wordplex.io`) e sem mojibake em páginas ISO-8859-1.
  - **Chosen + `chosenImage.jquery.js` oficiais** (`a1f1a7ae`) e remoção do pré-carregamento desnecessário de `jquery-table-edit.min.js`.
  - **Compressão única de imagens (`qualityImages` + `data-cke-spro-comprimir`)** (`89dcb2f0`, `#95`): codificação única até 2× a largura exibida, mantendo a imagem original se não reduzir tamanho e sem recomprimir imagens já salvas.
  - **Remoção do `modalLink.js` redundante no SEI 5** (`b50a76bd`) e proteção contra `TypeError` em `setOnClickExcluirProcBloco` (`584095bb`).
  - **Aviso de filtro paginado (`#91`) adaptado com contraste WCAG AA sólido** (`e5e2e2ee`) e restauração da caixa `#filterTableHome` após troca de página (`cd6608b6`).
  - **Preservação de plugins do jQuery da página (`jquery-preservar-plugins-pro.js`)** (`331df0d0`) integrada ao nosso jQuery `4.1.0` + `jquery-migrate-4.0.2` (sem rebaixar para jQuery 3.7.1).
  - **Corte seguro de pares substitutos UTF-16 (`cortarSemPartir`/`finalSemPartir`)** no motor do Assistente (`e4585a38`).
  - **Explicitamente rejeitados:** módulo servidor PHP, estilo de login upstream, downgrade de jQuery para 3.7.1 e exportação Google Docs.

## Instalar no Chrome

1. Baixe e extraia o ZIP instalável da versão escolhida em uma pasta permanente.
2. Em `chrome://extensions/`, desative cópias anteriores do SEI Pro ou do SEIRIO e ative o **Modo do desenvolvedor**.
3. Use **Carregar sem compactação** e selecione a pasta que contém `manifest.json`. Abra uma nova aba em `https://prefeitura.sei.rio/`.
4. Para voltar à versão anterior, desative a nova pasta e reative a anterior.

A instalação manual em outro caminho pode gerar um ID diferente no Chrome. Para submissão à Chrome Web Store, consulte o [dossiê de publicação](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/sei-rio-essencial-1-4/CHROMEWEBSTORE.md).

## Visualizar e organizar PDFs

Na árvore do processo, clique no nome do anexo para abrir o PDF no visualizador. Para consultar miniaturas, reordenar ou girar páginas localmente, abra **Ferramentas de PDF** e escolha **Organizar PDF**, depois **Aplicar alterações** e **Baixar**.

## Fonte, licença e validação

O **SEIRIO Plus 1.5.0** é uma versão modificada do **SEI Pro Lab** para o SEI.Rio, publicada em **06/12/2026 (Brasília)** sob a **GNU AGPL-3.0**. Combina a base municipal `v3.9.5-rio.1` (`cd9d0d3`), atualizações do SEI Pro `v3.9.5` (`d677998`), correções seletivas da `3.9.6`/`3.9.7` e o endurecimento próprio do SEIRIO. Agradecemos a **Pedro Soares** e colaboradores do SEI Pro pelo projeto original.

[Baixar fonte e montagem da 1.5.0](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/download/v3.9.5-rio.essencial-1.5.0/SEI_RIO_ESSENCIAL_1_5_0_FONTE_TESTES.zip) · [Código da tag](https://github.com/WilsonMPeixoto-2/SEIRIO/tree/v3.9.5-rio.essencial-1.5.0) · [Créditos](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/sei-rio-essencial-1-4/CREDITOS.md) · [Licença](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/sei-rio-essencial-1-4/LICENSE.txt) · [Origem e avisos por versão](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/sei-rio-essencial-1-4/docs/LICENCA-E-FONTES.md) · [Privacidade](https://sei-rio-extensoes.vercel.app/privacidade.html)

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
  --out instalar --zip SEI_RIO_ESSENCIAL_1_5_0.zip
python -m pip install -r essencial/requirements-test.txt
python -m playwright install chromium
SEI_ESSENCIAL_BUILD=build/municipal python essencial/test_essencial.py instalar --atualizado
python essencial/test_extensao_instalada.py instalar --atualizado
```

O inventário em `build/municipal/inventario-build.json` registra as saídas, hashes e entradas de cada bundle. As exclusões com justificativa e hash ficam em `essencial/build-exclusions.json`. Para reproduzir as candidatas históricas, consulte o [registro da RC2 e RC3](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/sei-rio-essencial-1-4/docs/continuity/SEI_RIO_ESSENCIAL_RC2_VALIDACAO_INDEPENDENTE_2026-12-01.md).
