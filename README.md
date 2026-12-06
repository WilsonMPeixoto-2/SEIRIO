# SEIRIO

Projeto independente de código aberto com duas extensões para usar o SEI.Rio da Prefeitura do Rio de Janeiro (`https://prefeitura.sei.rio`) no Chrome de computador. **SEIRIO Plus** é a edição completa. **SEIRIO Login** melhora a tela de acesso.

## Baixar

| Edição | Para quem | Versão disponível |
| --- | --- | --- |
| **SEIRIO Plus** | Para trabalhar com processos e documentos, ajustar a aparência (WCAG AA) e melhorar a tela de login. | **1.5.1 estável no GitHub.** Endurecimento completo de segurança/privacidade/concorrência + atualização completa de dependências e bibliotecas (`npm audit` zerado, Font Awesome Free 5.15.4, Moment 2.31.0, Papa Parse 5.7.1, Leaflet 1.9.4, Mammoth 1.13.1, html-to-docx 1.24.0) + correções seletivas 3.9.7 sem regressões. [Baixar ZIP](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/download/v3.9.5-rio.essencial-1.5.1/SEI_RIO_ESSENCIAL_1_5_1.zip) · [Baixar fonte e montagem](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/download/v3.9.5-rio.essencial-1.5.1/SEI_RIO_ESSENCIAL_1_5_1_FONTE_TESTES.zip) · [Notas e SHA-256](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/v3.9.5-rio.essencial-1.5.1) |
| **SEIRIO Login** | Para quem quer apenas melhorar a tela de acesso (zero permissões). O Chrome continua responsável por sugerir credenciais salvas. | **1.3.2 estável no GitHub.** Ciclo de vida `pagehide`/`pageshow` (bfcache), reconexão de campo substituído, ícones 16/48/128 PNG e pacote pronto para a Chrome Web Store. [Baixar ZIP](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/download/acesso-legivel-v1.3.2/SEI_RIO_ACESSO_LEGIVEL_1_3_2.zip) · [Baixar fonte e montagem](https://github.com/WilsonMPeixoto-2/SEIRIO/archive/refs/tags/acesso-legivel-v1.3.2.zip) · [Notas e SHA-256](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/acesso-legivel-v1.3.2) |

Escolha uma das edições. O Plus já inclui os recursos de login. [Central pública de downloads](https://sei-rio-extensoes.vercel.app/) · [Política de privacidade](https://sei-rio-extensoes.vercel.app/privacidade.html)

## Recursos da edição completa

- **Contraste e legibilidade (WCAG 2.1 AA).** Os temas claro e escuro acompanham menus, abas, campos, linhas marcadas, modais e painéis. Em documentos, **Ver original** recupera as cores de autoria e a impressão usa as cores originais.
- **Processos.** Grade (inclusive marcadores e prazo em sigilosos com edição bloqueada), pesquisa rápida, prazos, Projetos, Demandas e operações em lote.
- **Documentos e PDF 100% local.** Editor e árvore adaptados ao SEI.Rio, visualização de anexos e ferramentas locais para organizar, tarjar, OCR e exportar páginas de PDF.
- **Acesso legível.** Botão com ícone de olho para mostrar/ocultar senha, aviso de Caps Lock e ampliação opcional do CAPTCHA. O preenchimento depende do gerenciador nativo do Chrome.
- **Assistente de IA opcional.** Consulta explícita do catálogo e escolha manual do modelo; chaves armazenadas apenas em `chrome.storage.local` (nunca em `localStorage`).

## Instalar ou atualizar no Chrome

1. Baixe o **ZIP instalável** e extraia os arquivos para uma pasta permanente no computador.
2. Digite `chrome://extensions/` na barra de endereço. Desative outras edições do SEI Pro ou do SEIRIO e ative **Modo do desenvolvedor**.
3. Clique em **Carregar sem compactação**, selecione a pasta que contém `manifest.json` e abra novamente `https://prefeitura.sei.rio/`.
4. Ao testar uma atualização, guarde a pasta anterior. Para voltar, desative a nova edição e reative a anterior.

Para submissão à Chrome Web Store, consulte [CHROMEWEBSTORE.md](./CHROMEWEBSTORE.md). [Ajuda oficial do Chrome sobre instalação local](https://developer.chrome.com/docs/extensions/get-started/tutorial/hello-world#load-unpacked)

## Validação automatizada

- **SEIRIO Plus 1.5.1 (`3.9.5.13`):** **30 regressões Playwright**, **13 testes com a extensão instalada em Chromium MV3** (incluindo isolamento de segredos fora do `sync`, zero rede externa sem chave e isolamento estrito ao host municipal), **351 combinações de contraste WCAG**, **28 suítes TypeScript** e **0 vulnerabilidades no `npm audit`**. [Execução publicada (CI)](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/47613802244)
- **SEIRIO Login 1.3.2:** **12 testes Playwright MV3 no Chromium** (incluindo Gerenciador de Senhas, CAPTCHA `#hdnInfraCaptcha`, `MaskedPassword` tardio e ciclo de vida `pagehide`/`pageshow`). [Execução publicada (CI)](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/47608086951)

## Documentação e contribuição

- [Estado atual e continuidade](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/sei-rio-essencial-1-4/docs/continuity/README.md)
- [Homologação no SEI.Rio](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/sei-rio-essencial-1-4/docs/continuity/SEI_RIO_EVOLUCAO_SELETIVA_3_9_6.md#matriz-de-homologação-de-campo-registro-por-cenário)
- [Privacidade e permissões das edições municipais](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/sei-rio-essencial-1-4/docs/PRIVACIDADE_SEI_RIO.md) · [Página pública de privacidade](https://sei-rio-extensoes.vercel.app/privacidade.html)
- [Dossiê Chrome Web Store](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/sei-rio-essencial-1-4/CHROMEWEBSTORE.md)
- [Código-fonte da edição Plus 1.5.1](https://github.com/WilsonMPeixoto-2/SEIRIO/tree/v3.9.5-rio.essencial-1.5.1) e [instruções para reproduzir a montagem](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/sei-rio-essencial-1-4/essencial/README.md#reproduzir-o-instalador-a-partir-do-zip-técnico)
- [Código-fonte da edição Login 1.3.2](https://github.com/WilsonMPeixoto-2/SEIRIO/tree/acesso-legivel-v1.3.2/acesso-legivel)

Ao registrar uma falha na homologação, inclua a versão da extensão, o Chrome, a tela, o tema e os passos para reproduzir (com dados fictícios ou ocultados). Use [Issues](https://github.com/WilsonMPeixoto-2/SEIRIO/issues) ou [Pull Requests](https://github.com/WilsonMPeixoto-2/SEIRIO/pulls).

## Autoria e licença

O SEIRIO é uma adaptação independente do **SEI Pro Lab**, criado por **Pedro Soares** e colaboradores. As versões modificadas **Plus 1.5.1** e **Login 1.3.2** foram publicadas em **06/12/2026** (Brasília), sob a **GNU AGPL-3.0**, utilizando exclusivamente fontes abertas (incluindo Font Awesome Free 5.15.4 e ícones Lucide sob ISC).

Agradecemos a Pedro Soares e às pessoas que contribuem para o SEI Pro pelo trabalho que serviu de base a esta adaptação.

[Projeto original](https://github.com/SEI-Pro/sei-pro) · [Créditos e contribuições](./CREDITOS.md) · [Licença integral](./LICENSE.txt) · [Origem, avisos e fontes por versão](./docs/LICENCA-E-FONTES.md)
