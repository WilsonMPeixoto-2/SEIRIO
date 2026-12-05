# SEIRIO

Projeto independente de código aberto com duas extensões para usar o SEI.Rio da Prefeitura do Rio de Janeiro no Chrome de computador. **SEIRIO Plus** é a edição completa. **SEIRIO Login** melhora a tela de acesso.

## Baixar

| Edição | Para quem | Versão disponível |
| --- | --- | --- |
| **SEIRIO Plus** | Para trabalhar com processos e documentos, ajustar a aparência e melhorar a tela de login. | **1.4.8 estável no GitHub.** Validada em testes automatizados e pronta para homologação em campo. [Baixar ZIP](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/download/v3.9.5-rio.essencial-1.4.8/SEI_RIO_ESSENCIAL_1_4_8.zip) · [Baixar fonte e montagem](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/download/v3.9.5-rio.essencial-1.4.8/SEI_RIO_ESSENCIAL_1_4_8_FONTE_TESTES.zip) · [Notas e SHA-256](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/v3.9.5-rio.essencial-1.4.8) |
| **SEIRIO Login** | Para quem quer apenas melhorar a tela de acesso. O Chrome continua responsável por sugerir credenciais salvas. | **1.3.0 em pré-lançamento.** [Baixar ZIP](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/download/acesso-legivel-v1.3.0/SEI_RIO_ACESSO_LEGIVEL_1_3_0.zip) · [Baixar fonte e montagem](https://github.com/WilsonMPeixoto-2/SEIRIO/archive/refs/tags/acesso-legivel-v1.3.0.zip) · [Notas e SHA-256](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/acesso-legivel-v1.3.0) |

Escolha uma das edições. O Plus já inclui os recursos de login. No Chrome, os pacotes publicados aparecem como **SEI.RIO Essencial** e **SEI.RIO — Acesso Legível**. [Central pública de downloads](https://sei-rio-extensoes.vercel.app/)

## Recursos da edição completa

- **Contraste e legibilidade.** Os temas claro e escuro acompanham menus, abas, campos, linhas marcadas e painéis. Em documentos, **Ver original** recupera as cores de autoria. A impressão usa as cores originais.
- **Processos.** Grade, pesquisa, prazos, Projetos, navegação e operações em lote.
- **Documentos.** Editor e árvore adaptados ao SEI.Rio, com visualização de anexos e ferramentas para organizar e exportar páginas de PDF.
- **Acesso.** O botão com ícone de olho mostra ou oculta a senha. O preenchimento depende das credenciais salvas e das configurações do Chrome.
- **Assistente de IA opcional.** A versão 1.4.8 permite consultar o catálogo do serviço escolhido e selecionar explicitamente o modelo. A disponibilidade depende da conta configurada.

## Instalar ou atualizar no Chrome

1. Baixe o **ZIP instalável** e extraia os arquivos para uma pasta que possa manter no computador.
2. Digite `chrome://extensions/` na barra de endereço. Desative outras edições do SEI Pro ou do SEIRIO e ative **Modo do desenvolvedor**, quando permitido no perfil.
3. Clique em **Carregar sem compactação**, selecione a pasta que contém `manifest.json` e abra novamente o SEI.Rio.
4. Ao testar uma atualização, guarde a pasta anterior. Para voltar, desative a nova edição e reative a anterior.

A instalação por ZIP é manual. Uma pasta diferente pode gerar um novo identificador para a extensão e exigir nova configuração. [Ajuda oficial do Chrome sobre a instalação](https://developer.chrome.com/docs/extensions/get-started/tutorial/hello-world#load-unpacked)

## Validação e desenvolvimento futuro

A 1.4.8 passou em **25 regressões**, **10 testes com a extensão instalada**, **351 combinações de contraste** e **28 suítes de módulos**. A próxima etapa é conferir os fluxos reais no Chrome da Prefeitura nos temas claro e escuro. [Execução da versão publicada](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/47468957028)

As próximas propostas priorizam legibilidade e navegação, conferência de documentos para operações em lote e exportação fiel para DOCX. O roteiro registra o benefício esperado e o que precisa ser verificado antes de desenvolver cada melhoria. [Estado atual e desenvolvimento futuro](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/sei-rio-essencial-1-4/docs/continuity/README.md)

## Documentação e contribuição

- [Homologação no SEI.Rio](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/sei-rio-essencial-1-4/docs/continuity/SEI_RIO_EVOLUCAO_SELETIVA_3_9_6.md#matriz-de-homologação-de-campo-registro-por-cenário)
- [Privacidade e permissões da edição municipal](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/sei-rio-essencial-1-4/docs/PRIVACIDADE_SEI_RIO.md)
- [Código-fonte da edição completa](https://github.com/WilsonMPeixoto-2/SEIRIO/tree/v3.9.5-rio.essencial-1.4.8) e [instruções para reproduzir a montagem](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/sei-rio-essencial-1-4/essencial/README.md#reproduzir-o-instalador-a-partir-do-zip-técnico)
- [Código-fonte e instruções da edição Login](https://github.com/WilsonMPeixoto-2/SEIRIO/tree/acesso-legivel-v1.3.0/acesso-legivel)

Ao registrar uma falha na homologação, inclua a versão da extensão, o Chrome, a tela, o tema e os passos para reproduzir. Use exemplos fictícios ou capturas com dados ocultados. Contribuições de código e documentação podem ser enviadas por [pull request](https://github.com/WilsonMPeixoto-2/SEIRIO/pulls).

## Autoria e licença

O SEIRIO é uma adaptação independente do **SEI Pro Lab**, criado por **Pedro Soares** e colaboradores. As edições municipais contribuíram com ajustes de acessibilidade e de compatibilidade com o SEI.Rio. As versões modificadas **Plus 1.4.8** e **Login 1.3.0** foram publicadas em **04/12/2026** (Brasília), sob a **GNU AGPL-3.0**.

Agradecemos a Pedro Soares e às pessoas que contribuem para o SEI Pro pelo trabalho que serviu de base a esta adaptação.

[Projeto original](https://github.com/SEI-Pro/sei-pro) · [Créditos e contribuições](./CREDITOS.md) · [Licença integral](./LICENSE.txt) · [Origem, avisos e fontes por versão](./docs/LICENCA-E-FONTES.md)
