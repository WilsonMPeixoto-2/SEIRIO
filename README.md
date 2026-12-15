# SEIRIO

Projeto independente de código aberto com duas extensões para usar o SEI.Rio da Prefeitura do Rio de Janeiro (`https://prefeitura.sei.rio`) no Chrome de computador. **SEIRIO Plus** é a edição completa. **SEIRIO Login** melhora a tela de acesso.

## Baixar

<!-- SEIRIO-RELEASES:BEGIN -->
| Edição | Versão publicada | Downloads e evidências |
| --- | --- | --- |
| **SEIRIO Plus** | **1.5.7** (manifesto `3.9.5.19`) | [Instalador](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/download/v3.9.5-rio.essencial-1.5.7/SEI_RIO_ESSENCIAL_1_5_7.zip) · [Fontes](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/download/v3.9.5-rio.essencial-1.5.7/SEI_RIO_ESSENCIAL_1_5_7_FONTE_TESTES.zip) · [Release e hashes](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/v3.9.5-rio.essencial-1.5.7) · [Validação](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/49402120287) |
| **SEIRIO Login** | **1.3.3** (manifesto `1.3.3`) | [Instalador](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/download/acesso-legivel-v1.3.3/SEI_RIO_ACESSO_LEGIVEL_1_3_3.zip) · [Fontes](https://github.com/WilsonMPeixoto-2/SEIRIO/archive/refs/tags/acesso-legivel-v1.3.3.zip) · [Release e hashes](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/acesso-legivel-v1.3.3) · [Validação](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/47714488485) |
<!-- SEIRIO-RELEASES:END -->

**Plus 1.5.7:** configuração rápida opcional do Google Gemini (prioriza `gemini-4-hydrogen` quando disponível na conta, com aviso de cota gratuita e LGPD) preservando OpenRouter, Ollama local e os demais provedores; abertura de processos sem as 7 a 9 recargas ocultas herdadas; correção de "Marcar como não visualizado" na unidade certa; Hipótese Legal opcional apenas quando o próprio SEI não a exige; certidão em instalação limpa e recarga automática da árvore após criar documento (melhorias selecionadas do SEI Pro 3.9.8).

**Login 1.3.3:** acesso legível, senha nativa, olho, Caps Lock e ampliação visual do CAPTCHA. Não instale junto com o Plus.

Escolha uma das edições. O Plus já inclui os recursos de login. [Central pública de downloads](https://sei-rio-extensoes.vercel.app/) · [Política de privacidade](https://sei-rio-extensoes.vercel.app/privacidade.html)

## Recursos da edição completa

- **Contraste e legibilidade (WCAG 2.1 AA).** Os temas claro e escuro acompanham menus, abas, campos, linhas marcadas, modais e painéis. Em documentos, **Ver original** recupera as cores de autoria e a impressão usa as cores originais.
- **Processos.** Grade (inclusive marcadores e prazo em sigilosos com edição bloqueada), pesquisa rápida, prazos, Projetos, Demandas e operações em lote com coordenação atômica entre abas.
- **Documentos e PDF 100% local.** Editor e árvore adaptados ao SEI.Rio, consulta atualizada de anexos, envio confirmado com reconciliação anti-duplicidade e ferramentas locais para organizar, tarjar (com higienização estrutural e 4 provas obrigatórias), OCR e exportar páginas de PDF.
- **Acesso legível.** Botão com ícone de olho para mostrar/ocultar senha, aviso de Caps Lock e ampliação opcional do CAPTCHA. O preenchimento depende do gerenciador nativo do Chrome.
- **Assistente de IA opcional.** Consulta explícita do catálogo e escolha manual do modelo; chaves, credenciais e memória armazenadas apenas em `chrome.storage.local` (nunca em `chrome.storage.sync` ou `localStorage`).

## Instalar ou atualizar no Chrome

1. Baixe o **ZIP instalável** e extraia os arquivos para uma pasta permanente no computador.
2. Digite `chrome://extensions/` na barra de endereço. Desative outras edições do SEI Pro ou do SEIRIO e ative **Modo do desenvolvedor**.
3. Clique em **Carregar sem compactação**, selecione a pasta que contém `manifest.json` e abra novamente `https://prefeitura.sei.rio/`.
4. Ao testar uma atualização, guarde a pasta anterior. Para voltar, desative a nova edição e reative a anterior.

[Ajuda oficial do Chrome sobre instalação local](https://developer.chrome.com/docs/extensions/get-started/tutorial/hello-world#load-unpacked)

## Validação automatizada

- **SEIRIO Plus 1.5.7 (`3.9.5.19`):** 28 módulos TypeScript, 36 regressões Playwright (incluindo 24 asserções da evolução seletiva `v3.9.8`), 21 testes Chromium MV3 (incluindo configuração rápida opcional Google Gemini preservando multiprovedor), 351 combinações de contraste (mínimos 5,01:1 texto e 4,51:1 contorno/foco) e paridade integral das 177 saídas recompiladas aprovadas. [CI de publicação](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/49402120287). Avaliação inicial de campo da linha 1.5.x favorável; homologação por cenário da 1.5.7 em sessão institucional permanece pendente.

- **SEIRIO Login 1.3.3:** **13 testes Playwright MV3 no Chromium** (incluindo Gerenciador de Senhas, CAPTCHA `#hdnInfraCaptcha`, troca dinâmica de imagem de CAPTCHA, reanexação do botão com senha visível, `MaskedPassword` tardio e ciclo de vida `pagehide`/`pageshow`). [Execução publicada (CI)](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/47714488485)

## Documentação e contribuição

- [Estado atual e continuidade](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/sei-rio-essencial-1-4/docs/continuity/README.md)
- [Homologação no SEI.Rio](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/sei-rio-essencial-1-4/docs/continuity/SEI_RIO_EVOLUCAO_SELETIVA_3_9_6.md#matriz-de-homologação-de-campo-registro-por-cenário)
- [Privacidade e permissões das edições municipais](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/sei-rio-essencial-1-4/docs/PRIVACIDADE_SEI_RIO.md) · [Página pública de privacidade](https://sei-rio-extensoes.vercel.app/privacidade.html)
- [Política obrigatória de sincronização documental](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/master/docs/POLITICA_PUBLICACAO.md) · [Catálogo de versões publicadas](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/master/docs/RELEASES.json)
- O dossiê da loja é histórico de preparação; submissão à Chrome Web Store fora do escopo atual.
- [Código-fonte da edição Plus 1.5.7](https://github.com/WilsonMPeixoto-2/SEIRIO/tree/v3.9.5-rio.essencial-1.5.7) e [instruções para reproduzir a montagem](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/sei-rio-essencial-1-4/essencial/README.md#reproduzir-o-instalador-a-partir-do-zip-técnico)
- [Código-fonte da edição Login 1.3.3](https://github.com/WilsonMPeixoto-2/SEIRIO/tree/acesso-legivel-v1.3.3/acesso-legivel)

Ao registrar uma falha na homologação, inclua a versão da extensão, o Chrome, a tela, o tema e os passos para reproduzir (com dados fictícios ou ocultados). Use [Issues](https://github.com/WilsonMPeixoto-2/SEIRIO/issues) ou [Pull Requests](https://github.com/WilsonMPeixoto-2/SEIRIO/pulls).

## Autoria e licença

O SEIRIO é uma adaptação independente do **SEI Pro Lab**, criado por **Pedro Soares** e colaboradores. As versões modificadas **Plus 1.5.7** (publicada em **14/12/2026**) e **Login 1.3.3** (publicada em **06/12/2026**, horário de Brasília) são distribuídas sob a **GNU AGPL-3.0**, utilizando exclusivamente fontes abertas (incluindo Font Awesome Free 5.15.4 e ícones Lucide sob ISC).

Agradecemos a Pedro Soares e às pessoas que contribuem para o SEI Pro pelo trabalho que serviu de base a esta adaptação.

[Projeto original](https://github.com/SEI-Pro/sei-pro) · [Créditos e contribuições](./CREDITOS.md) · [Licença integral](./LICENSE.txt) · [Origem, avisos e fontes por versão](./docs/LICENCA-E-FONTES.md)
