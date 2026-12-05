# Estado atual e desenvolvimento futuro do SEIRIO

Atualizado em 5 de dezembro de 2026. Este índice reúne a versão que pode ser testada, o próximo passo e as propostas de desenvolvimento. Os registros por versão documentam as decisões, os testes e as publicações de cada etapa.

## Versões disponíveis

| Edição | Estado | Evidência |
| --- | --- | --- |
| **Essencial (Plus) 1.4.8** | Release estável no GitHub. Pronta para homologação no SEI.Rio. Manifesto do Chrome `3.9.5.10`. | Versão publicada em 04/12/2026 às 23h46 (Brasília), no commit `9ce9df7d2ee95249ee7b7a427635b1ac338b9718`. [Release](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/v3.9.5-rio.essencial-1.4.8) · [CI de validação e publicação](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/47468957028) |
| **Acesso Legível (Login) 1.3.0** | Pré-lançamento disponível para teste. Atua no formulário de login municipal. | Commit `4047e48480301cfacd067ccaefdf410fda17fe45`. [Pré-release](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/acesso-legivel-v1.3.0) · [CI do Login](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/47355159634) |

A 1.4.8 concluiu a preparação do catálogo de IA (EXT-04) e corrigiu o contraste do botão Remover em Projetos ao trocar de tema. A publicação passou em 25 regressões, 10 testes com a extensão instalada, 351 combinações de contraste, 28 suítes de módulos e paridade de 175 saídas no instalador. Os dois ZIPs públicos passaram pela verificação de integridade e SHA-256. [Evidências e hashes da 1.4.8](SEI_RIO_EVOLUCAO_SELETIVA_3_9_6.md#publicação-estável-da-148)

## Homologação em campo

| Verificar no Chrome da Prefeitura | Critério de aceite |
| --- | --- |
| Tela de acesso | O gerenciador do navegador preenche os campos conforme as políticas do perfil. O botão de exibir/ocultar funciona com mouse e teclado e o acesso segue pelo formulário do SEI. |
| Temas claro e escuro | Menu, Grade, Projetos, abas, campos e botões continuam legíveis. Conferir em particular linhas selecionadas e o botão Remover durante a troca de tema. |
| Documentos | Editor e árvore respondem como esperado. Um PDF abre e pode ser organizado em uma cópia de teste. **Ver original** e a impressão recuperam a aparência original do documento. |
| Navegação, atualização e retorno | Preferências persistem no perfil usado no teste. A extensão funciona ao reabrir uma aba e retornar pelo histórico do navegador. Testar retorno do histórico do painel do Assistente e reversão à edição anterior. |
| Operações em lote | Seleção, cancelamento e falhas parciais são conferidos em processos de teste autorizados. |
| IA, quando houver uso autorizado | O catálogo corresponde à conta configurada, a seleção é explícita e os erros são compreensíveis. Validar inicialmente com dados fictícios. |

Use a versão identificada no registro e anote tema, Chrome, passos, resultado observado e evidência sem dados institucionais. A aprovação técnica automatizada já foi registrada. A confirmação em sessão real continua pendente. [Matriz detalhada de homologação](SEI_RIO_EVOLUCAO_SELETIVA_3_9_6.md#matriz-de-homologação-de-campo-registro-por-cenário)

## Roteiro de desenvolvimento

O próximo marco é homologar a 1.4.8 e corrigir problemas reproduzíveis observados no uso. As propostas abaixo serão consideradas conforme a utilidade no trabalho diário e a maturidade da solução no SEI Pro original.

| Ordem proposta | Funcionalidade | Ganho prático | Como avaliar |
| --- | --- | --- | --- |
| 1 | **Aviso de filtro que vale só para a página atual** | Ajuda a perceber quando uma lista exibe apenas parte dos processos. | Reproduzir com mais de uma página. A mensagem deve aparecer no contexto correto e funcionar nos dois temas. |
| 2 | **Revisão antes de operações em lote** | Permite conferir os itens selecionados e identificar quais precisam de atenção após uma execução parcial. | Conferir seleção, cancelamento, deduplicação e resultado individual com dados fictícios em processos de teste. |
| 3 | **Exportação DOCX local e fiel** | Reduz retrabalho ao reutilizar documentos com tabelas, listas e formatação. | Comparar com exemplos de referência, incluindo numeração, células mescladas, estilos, imagens e acentos. |
| 4 | **Tabelas no editor do SEI 5** | Facilita ajustar largura, bordas e células em termos e planilhas de controle. | Comparar as ferramentas da versão original com as já presentes no editor municipal. Testar teclado, colagem, impressão e temas. |

O Login é uma frente própria. Comparar o formulário e o preenchimento real da 1.3.0 com a implementação local somente quando os arquivos sanitizados desta estiverem disponíveis. A preparação para lojas inclui revisão das permissões, informações de privacidade e verificação dos materiais de divulgação. [Revisão do Login e requisitos de distribuição](SEI_RIO_EVOLUCAO_SELETIVA_3_9_6.md#ext-05--login-local-101-e-login-remoto-130-cv-p1)

Para incorporar uma melhoria do SEI Pro, primeiro reproduza o problema ou o ganho no SEI.Rio. Compare o trecho original com o comportamento municipal, preserve os créditos e valide a alteração específica no pacote instalado. [Critérios técnicos e análise da 3.9.6](SEI_RIO_EVOLUCAO_SELETIVA_3_9_6.md#ext-09--evolução-seletiva-upstream-d-p2)

## Registros e canais públicos

| Registro | Onde consultar |
| --- | --- |
| Downloads e instalação | [Página principal do projeto](https://github.com/WilsonMPeixoto-2/SEIRIO#baixar) · [Central de downloads](https://sei-rio-extensoes.vercel.app/) |
| Distribuição pública e reprodução do site | [Guia da central de downloads](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/publicacao-sei-rio/site/README.md) |
| Paridade de compilação, tema e desconexão do painel na 1.4.7 | [Registro da 1.4.7](SEI_RIO_EVOLUCAO_SELETIVA_3_9_6.md#publicação-estável-da-147) |
| Ações em lote na 1.4.6 | [Fechamento do lote](SEI_RIO_EVOLUCAO_SELETIVA_3_9_6_LOTE_2.md#fechamento-da-publicação--04122026) |
| Manutenção da 1.4.4 e histórico visual da 1.4.3 | [Manutenção da 1.4.4](SEI_RIO_ESSENCIAL_1_4_4_MANUTENCAO.md) · [Evidências da 1.4.3](SEI_RIO_ESSENCIAL_1_4_3.md) |
| Comparação direta com o SEI Pro 3.9.6 | [Medições nos dois pacotes](SEI_RIO_EVOLUCAO_SELETIVA_3_9_6.md#comparação-de-contraste-com-o-sei-pro-396-em-05122026) |
| Autoria, licenças e fonte por edição | [Avisos e inventário dos instaladores](../LICENCA-E-FONTES.md) |
| Tratamento de dados | [Privacidade e permissões das edições municipais](../PRIVACIDADE_SEI_RIO.md) |

## Publicação e verificação

A página principal do GitHub apresenta as duas edições. A central de downloads é mantida em `site/index.html`, na branch `publicacao-sei-rio`, e servida no projeto Vercel `sei-rio-extensoes`. Faça a atualização dos links de download junto com a versão, o estágio de validação e as referências de testes. [Código da central](https://github.com/WilsonMPeixoto-2/SEIRIO/tree/publicacao-sei-rio/site) · [Página pública](https://sei-rio-extensoes.vercel.app/)

### Verificação em 05/12/2026

- O README municipal foi renderizado na página inicial do GitHub após o [commit `cbf5d59`](https://github.com/WilsonMPeixoto-2/SEIRIO/commit/cbf5d59950d4c804d009ebe4290e80ba99f21535) na branch `master`. O link da central municipal está no README. Na primeira publicação do README municipal, a seção **Sobre** ainda exibia a descrição e o site do projeto de origem.
- A central foi publicada em produção com o HTML do [commit `a3cb884`](https://github.com/WilsonMPeixoto-2/SEIRIO/commit/a3cb884233bf74d15c3064bf9035afb5b46c2827), deploy Vercel `dpl_GJuz5o7zTcuHwmniLttmAv55PmEw`. O endereço público respondeu HTTP 200 e entregou HTML idêntico ao código versionado, SHA-256 `614313001fbb237dc41eca7a14df8c0a4817f9341eeff1197452d3d3e8038dde`. Os downloads e atalhos foram conferidos em Chromium nas larguras de 320, 390 e 1440 pixels.
- Os ZIPs Plus 1.4.8 e Login 1.3.0 foram baixados pelos endereços apresentados na central e passaram na verificação SHA-256 e de integridade. A evidência de homologação em campo segue pendente para as duas edições. [Central conferida](https://sei-rio-extensoes.vercel.app/)

### Adoção da identidade SEIRIO

Em 05/12/2026, a identidade pública passou a ser **SEIRIO**, com as edições **Plus** e **Login**. O README apresenta o SEIRIO como projeto independente derivado do SEI Pro Lab. Os nomes exibidos pelo Chrome servem para identificar os instaladores já publicados.

A central pública foi atualizada com o HTML do [commit `704e9bd`](https://github.com/WilsonMPeixoto-2/SEIRIO/commit/704e9bd0720dada924378da42d1d96488eee7883), deploy `dpl_8dYvw8L3BxEfFJ6fDC4WCzUQ5ivR`. O endereço público respondeu HTTP 200 e o HTML entregue correspondeu ao SHA-256 `136ffec58cca642433c353d586646456df1ed8de7648d6bbbac4a2e319c14721`. A apresentação e os destinos de download foram conferidos em Chromium nas larguras de 320, 390 e 1440 pixels. [Central pública do SEIRIO](https://sei-rio-extensoes.vercel.app/)

As rotinas de publicação do [Login](https://github.com/WilsonMPeixoto-2/SEIRIO/pull/12) e do [Plus](https://github.com/WilsonMPeixoto-2/SEIRIO/pull/13) passaram a verificar o ID permanente `1469452592` do repositório. As validações das mudanças passaram antes da integração. O GitHub confirmou o endereço **`WilsonMPeixoto-2/SEIRIO`**, com o mesmo ID e a relação de fork com o SEI Pro preservada. A seção **Sobre** identifica o projeto independente e aponta para a central do SEIRIO. [Repositório renomeado](https://github.com/WilsonMPeixoto-2/SEIRIO)

Verificação após a troca de endereço. O link anterior respondeu com redirecionamento HTTP 301 para a [página do SEIRIO](https://github.com/WilsonMPeixoto-2/SEIRIO) e abriu com HTTP 200. A central utiliza os links de download no novo repositório a partir do [commit `0622c15`](https://github.com/WilsonMPeixoto-2/SEIRIO/commit/0622c15ee109794fc8455bba8e79c17f58c3e564) e do deploy `dpl_AcwjGPkhFfUYWsUNZB8XWkBtC1Re`. O HTML servido foi conferido em Chromium e apresentou SHA-256 `577db42e441e7ac38290951101fdd2659bf0904f7512d852aaf6f9f1f6ba176b`. Os ZIPs do Plus 1.4.8 e do Login 1.3.0 baixados pelo novo endereço passaram na verificação de integridade e nos hashes publicados da [versão estável](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/v3.9.5-rio.essencial-1.4.8) e do [pré-lançamento](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/acesso-legivel-v1.3.0). As execuções da branch estável do [Plus](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/47478904265) e do [Login](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/47477777931) concluíram com sucesso.


### Revisão de autoria e licença em 05/12/2026

- O [README público](https://github.com/WilsonMPeixoto-2/SEIRIO/commit/884abca80317dd2cfaaa32bbe3b8e1f7227fda7d), os créditos, os guias das duas edições e as [11 releases públicas](https://github.com/WilsonMPeixoto-2/SEIRIO/releases) passaram a identificar a origem no SEI Pro Lab de Pedro Soares e colaboradores, registrar a data das versões modificadas e oferecer a fonte da versão exata. Os avisos reconhecem também o trabalho de Bruno Albuquerque/IPPLAM e as contribuições aproveitadas do SEI Pro 3.9.6.
- A [central](https://sei-rio-extensoes.vercel.app/) foi publicada com o HTML do [commit `3328510`](https://github.com/WilsonMPeixoto-2/SEIRIO/commit/332851082640ae06d50b6e4838318f96b5aea3af) no deploy `dpl_27ab3mZ86TEiX4uhxqWUpRi7hAYM`. O HTML servido coincide com o SHA-256 `e0f1c5088e649e0e1a4e2bfa17a2ff6cad233a5d2f6f9e115bf374426d9c9a02`. A central foi conferida em Chromium a 320, 390 e 1440 pixels e oferece fonte e montagem junto aos botões de download.
- Foram inspecionados os 11 ZIPs instaláveis e conferidos seus SHA-256. As duas edições atuais incluem a AGPL-3.0. O Login 1.3.0 foi reproduzido byte a byte da tag publicada. O Plus 1.4.8 é reproduzível a partir do pacote de fontes com a base municipal especificada. A data da versão modificada ainda precisa entrar nos avisos internos. Há duas lacunas históricas documentadas, na base municipal e na RC2. A prova de fonte editável para três saídas legadas do Plus e a revisão dos avisos das bibliotecas herdadas seguem em aberto. [Requisitos, arquivos e evidências](../LICENCA-E-FONTES.md)
