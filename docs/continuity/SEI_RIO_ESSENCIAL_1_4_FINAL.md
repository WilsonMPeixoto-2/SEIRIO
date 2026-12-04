# SEI.RIO Essencial 1.4 — finalização e continuidade

## Origem e decisão de integração

Em 03/12/2026, Wilson autorizou a publicação estável após a revisão de código e os testes. A abertura de anexos PDF pela árvore do processo passou a ser requisito de aceitação. A candidata de referência é a RC3 da branch `modernizacao-essencial-1-4`, revisão `d2944d1`. A branch de distribuição é `sei-rio-essencial-1-4`. A versão estável usa a tag `v3.9.5-rio.essencial-1.4`, com número interno `3.9.5.2`, posterior a `3.9.5.1` da RC3.

O produto entregue é a extensão completa. A base municipal, a compatibilidade do SEI 5.0.5 e as personalizações da árvore, do editor e do login são as do pacote de referência. A publicação segue pelo GitHub Releases do fork. A atualização de uma extensão instalada em equipamentos institucionais depende da forma de distribuição e das políticas de cada unidade.

## Componentes revisados

| Componente | RC3 | 1.4 |
| --- | --- | --- |
| PDF.js usado pelas ferramentas de PDF e pelo Assistente | 6.3.289 | 6.5.438 |
| PDF.js legado injetado pelo manifesto | 3.11.174 | Removido junto com o worker legado |
| pdf-lib | 2.9.1 | 2.11.1 |
| jQuery UI | 1.12.1 | 1.14.2, com CSS e ícones da mesma versão |
| DOMPurify, jQuery e JSZip | 3.5.1, 3.8.0 e 3.10.2 | Mesmas versões validadas na RC3 |
| esbuild dos módulos recompilados | ^0.25.0 | 0.28.2 fixado |
| Fontes para recompilação | ZIP-base e módulos no repositório | ZIP-base, módulos e dependências travadas no pacote técnico |

A revisão do conteúdo instalável localizou referências ao PDF.js 3.11.174 somente no manifesto. A abertura nativa de anexos continua a usar o alvo do SEI e o visualizador do navegador. O módulo local de PDF carrega o motor e o worker 6.5.438 do instalador. Mantém configurações que desativam scripts e avaliação de código do documento e deixa os arquivos do interpretador QuickJS fora da distribuição. As licenças acompanham os respectivos arquivos.

As personalizações do ícone e do rótulo do Assistente e a sugestão atual do Gemini passaram para a fonte TypeScript dos módulos recompilados. Os demais módulos permanecem na base municipal. As APIs legadas de jQuery continuam em uso em partes do editor, de projetos e de atividades.

A revisão encontrou uma regressão herdada em Demandas. O campo de etapas ficava desabilitado quando a lista estava vazia, mas o motivo não aparecia. A versão ajusta a chamada do componente na fonte e no arquivo distribuído. As suítes do Assistente receberam dois ajustes nos dados simulados de área de transferência para o Node.js 26.

O ensaio de exportação descobriu uma diferença herdada entre a numeração da tela Organizar PDF, em base 1, e o índice do motor, em base 0. A interface converte para os índices originais do motor ao aplicar reordenação e rotação.

A revisão do PR identificou dependências TypeScript entre o Assistente e outros módulos. O pacote técnico inclui os 26 módulos com código-fonte. O workflow extrai esse pacote antes de instalar dependências, recompilar e executar os testes, para verificar que o material distribuído sustenta a reprodução.

[PDF.js 6.5.438](https://github.com/mozilla/pdf.js/releases/tag/v6.5.438) · [Aviso sobre PDF.js antigo](https://github.com/mozilla/pdf.js/security/advisories/GHSA-wgrm-67xf-hhpq) · [jQuery UI 1.14.2](https://jqueryui.com/changelog/1.14.2/) · [Catálogo de modelos da API Gemini](https://ai.google.dev/gemini-api/docs/models)

## Critérios de publicação

- Instalar as dependências fixadas e aprovar as suítes do código recompilado.
- Empacotar, extrair e verificar o ZIP. Conferir as referências do manifesto e a sintaxe do JavaScript.
- Executar a regressão em telas simuladas. Carregar a extensão Manifest V3 em Chromium e validar o service worker, as páginas da extensão, a injeção no login, o fluxo de um anexo PDF na árvore e a renderização e exportação de PDF.
- Publicar o artefato aprovado no GitHub, confirmar os arquivos e checksums baixados, promover a versão estável e registrar as evidências da publicação.

A execução em Chromium usa anexos e dados de exemplo. A homologação no perfil institucional, em sessão autenticada, e chamadas a provedores de IA com credencial e cota reais são verificações distintas.

[Histórico das candidatas](./SEI_RIO_ESSENCIAL_RC2_VALIDACAO_INDEPENDENTE_2026-12-01.md)

## Evidência da integração

- Pull request [#1](https://github.com/WilsonMPeixoto-2/sei-pro/pull/1) integrado às 22h03 de 03/12/2026, em Brasília. Commit de integração `26aac9eb0c2592d61f0b5e07ceb7f7db7dd46442`. A árvore corresponde exatamente à ponta revisada `14d45f526195a315e0ea8374920ec38ec59c15b7`.
- Recompilação independente a partir do pacote técnico extraído gerou o mesmo instalador, com SHA-256 `6b51e7e2283d3508df1c28b2600b6e067aec95bf5e24208c588ac178905231b2`. Conferidos 196 arquivos JavaScript, 264 referências do manifesto e as permissões, os hosts e a política de segurança de conteúdo em relação à RC3.
- As 26 suítes dos módulos foram exercitadas em cópia local. As 24 suítes que passaram na primeira rodada útil continuaram com a mesma implementação, salvo os componentes recompilados. A suíte do Assistente passou com 1.858 verificações após ajustar os dados simulados ao Node 26. A suíte de Demandas passou com 1.046 verificações após corrigir o texto do campo vazio. As 12 suítes de Ferramentas de PDF passaram com as dependências atualizadas.
- A [primeira execução de instalação MV3](https://github.com/WilsonMPeixoto-2/sei-pro/actions/runs/47239777934) aprovou as 12 regressões, o carregamento do service worker, a abertura do anexo no quadro de visualização e as verificações de recursos. A primeira página simulada de login omitia a classe `masked` exigida pelo controle nativo, corrigida na revisão integrada. A exportação revelou o erro de índice da interface Organizar PDF.
- Após a correção em Organizar PDF, Chromium abriu a prévia e exportou o anexo de exemplo. Outro ensaio exportou duas páginas em ordem invertida. A leitura independente do PDF produzido confirmou o texto de cada página e a rotação de 90° apenas na página escolhida.

## Publicação da versão oficial

A [versão estável SEI.RIO Essencial 1.4](https://github.com/WilsonMPeixoto-2/sei-pro/releases/tag/v3.9.5-rio.essencial-1.4) foi publicada em **03/12/2026 às 22h33min37s**, horário de Brasília. O GitHub a confirma como a versão estável mais recente. A tag `v3.9.5-rio.essencial-1.4` aponta para o commit `6a4c345d268a8b31ccac4c738353374d5a21b0af`.

- A [execução oficial 47242952360](https://github.com/WilsonMPeixoto-2/sei-pro/actions/runs/47242952360) concluiu com sucesso as etapas de validação e publicação. O GitHub reconstruiu o instalador a partir do pacote técnico extraído, verificou a sintaxe dos scripts e aprovou as suítes do núcleo compartilhado, das Ferramentas de PDF e do Assistente.
- O [registro de testes do pacote](https://github.com/WilsonMPeixoto-2/sei-pro/releases/download/v3.9.5-rio.essencial-1.4/TESTES_FINAIS.log) apresenta **12 de 12 regressões** e **5 de 5 testes com a extensão Manifest V3 instalada no Chromium**. Foram aprovados o carregamento do Assistente, a injeção no login municipal, a abertura do anexo PDF pela árvore no quadro de visualização do processo, a renderização e a exportação de uma página e a exclusão do PDF.js legado.
- O fluxo de publicação baixou os cinco arquivos da versão em rascunho, comparou os bytes com o artefato que passou nos testes e só então promoveu a release. Depois da promoção, os registros públicos do GitHub confirmaram a tag, o tamanho de 17.468.284 bytes e o SHA-256 do instalador. O mesmo hash foi obtido na recompilação independente.

| Arquivo | SHA-256 |
| --- | --- |
| [Instalador final](https://github.com/WilsonMPeixoto-2/sei-pro/releases/download/v3.9.5-rio.essencial-1.4/SEI_RIO_ESSENCIAL_1_4_FINAL.zip) | `6b51e7e2283d3508df1c28b2600b6e067aec95bf5e24208c588ac178905231b2` |
| [Fontes e testes](https://github.com/WilsonMPeixoto-2/sei-pro/releases/download/v3.9.5-rio.essencial-1.4/SEI_RIO_ESSENCIAL_1_4_FONTE_TESTES.zip) | `e0aaa1058d02da01511fcc33f178937167a7cfc39ec51fb1920e712f1311a446` |

Os anexos e os processos dos testes eram simulados. A homologação em sessão institucional autenticada e a validação com credenciais reais de provedores de IA seguem como verificações de campo.
