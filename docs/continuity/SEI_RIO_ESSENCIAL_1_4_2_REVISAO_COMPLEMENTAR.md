# Revisão complementar — SEI.RIO Essencial 1.4.2

Data: 04/12/2026. Base imutável: `9e1e2f9f196a0d8d977ca6fe494b9b124067736f` (PR #3). Branch de revisão: `contraste-essencial-1-4-2-revisao-complementar`.

## Hipóteses verificadas e alterações

- **Montagem dos overlays — confirmada:** o modo atualizado ainda carregava três dos sete overlays do ZIP 1.3 e reaplicava patches de editor/árvore. O CI já verificava paridade por `diff -r` (não era uma falha silenciosa no CI). O modo atualizado passa a copiar todos os sete arquivos versionados, byte a byte, com inventário explícito e rejeição de symlinks; o modo histórico continua disponível. A opção `--legacy` passa a ser dispensável para a montagem atual. A base municipal ainda é recuperada pelo SHA-256 original; a remoção desse acoplamento estrutural é outra frente.
- **Seletor de IA — hipótese refutada:** no commit municipal `cd9d0d31d85b1a3d651ac33405fe560074a221dd`, `dist/js/sei-pro-editor.js` usa `getPlataformAIButtom` nas linhas 256 e 577. O overlay `editor.js` usa exatamente esse seletor na linha 67. O teste já simulava a classe real; foi acrescentada a checagem da classe no núcleo empacotado. Não existe `ai.js` entre os sete overlays. Nenhuma alteração de seletor foi necessária.
- **Grade de Processos — confirmação adicional:** o Shadow DOM utiliza tokens próprios de `sei-comum/src/ui/base.css`, não necessariamente os da página. Reprodução offline em Chromium, sobre uma fixture dos estilos de 9e1e2f9, constatou selos de vencimento em 2,49:1/1,96:1 no escuro e avisos de carga, prioridade e linhas selecionadas abaixo de 4,5:1 no claro. Foram ajustados apenas os tokens locais da Grade, o primeiro plano de textos semânticos e a cor do texto dos selos sólidos, preservando as cores de alerta. A fixture preliminar passou em 22 medições (11 por modo) com mínimo 4,69:1 após o ajuste. Acrescentado teste no pacote técnico com o CSS real do Shadow DOM, hover, composição de transparências e comprovação de presença dos tokens no bundle recompilado. Esse teste não equivale a uma sessão real do SEI.
- **jQuery 4:** persistem riscos de caminhos legados pouco testados; a existência de um método antigo não é evidência de quebra se o Migrate o fornece. Não foram feitas substituições especulativas em código de terceiros.
- **Homologação de campo:** continua pendente. Não foram realizados login institucional, assinatura, alteração de documento real, concessão de permissões ou envio de dados a provedores de IA. Validar apenas em sessão autorizada, com documento de teste, e registrar console, service worker, CSP, versão e evidências sem dados pessoais.

## Gates

- CI anterior: push 47276804427, PR 47276811433, ambos aprovados em 9e1e2f9; publicação corretamente ignorada. Revisão Codex anterior em 3048784, sem findings registrados; não equivale a revisão deste novo commit.
- CI desta revisão: [47283843311](https://github.com/WilsonMPeixoto-2/sei-pro/actions/runs/47283843311) **aprovado** no commit `92214b8`. As etapas de build, testes dos 28 módulos, montagem, paridade, regressões, MV3, checksums e upload concluíram com sucesso; publicação ignorada.
- Versão estável 1.4.1 preservada. Não houve merge, tag, release ou alteração no SEI institucional.

## Próximos atos

1. Concluído: verificar `validate-essencial.yml`, novos testes e paridade byte a byte no commit de implementação.
2. Avaliar regressões legadas jQuery com fixtures que realmente executem os fluxos afetados, sem habilitar rede.
3. Homologar em ambiente institucional autorizado: login/autofill, editor, blocos de assinatura, prazos, pesquisa, aviso de atribuição, PDF.js e árvore. Não usar processos reais para teste de mutação; preferir ambiente de homologação e documentos sintéticos.
4. Só depois avaliar integração na PR #3 e eventual promoção estável conforme autorização.

## Conferência complementar do jQuery e evidência de execução

- O arquivo versionado `essencial/vendor/jquery-migrate-4.0.2.min.js` contém implementações de compatibilidade para `$.type`, `$.isFunction`, `$.isWindow`, `$.isArray`, `$.isNumeric`, `$.trim`, `$.nodeName` e `$.parseJSON`. Não contém shim explícito de `.size()` ou `.andSelf()`.
- Busca textual no código da base municipal `cd9d0d31`, em nove arquivos de `dist/js/` (`sei-functions-pro.js`, `sei-pro.js`, `sei-pro-all.js`, `sei-pro-arvore.js`, `sei-pro-atividades.js`, `sei-pro-projetos.js`, `sei-pro-editor.js`, `init_db.js`, `init.js`), não encontrou chamadas literais `.size()`, `.andSelf()`, `.live()` ou `.die()`. Encontrou 14 ocorrências de `$.isArray` nos arquivos sei-pro/arvore/atividades/projetos, mais 1 em sei-functions-pro; 4 de `$.trim`; 7 de `$.isNumeric`, cobertas pelos patches ou pelo Migrate. Trata-se de varredura estática parcial da base, não de prova de execução dos fluxos nem de inventário integral dos plugins.
- Reexecução local da fixture isolada em Chromium via Playwright: 22/22 pares testados após a proposta de ajuste, mínimo 4,69:1. Antes: 11 pares abaixo de 4,5:1 (claro 5; escuro 6). Não foi executada localmente a extensão MV3 completa. O script da fixture reproduz apenas as declarações de cor selecionadas, não todo o CSS nem o pacote final.
- Commit de implementação: `92214b8b883c8f8788c7d65a29f90e9246d4cfbd`. A ref da branch foi confirmada no GitHub. CI de push [47283843311](https://github.com/WilsonMPeixoto-2/sei-pro/actions/runs/47283843311) concluído com sucesso, confirmado por logs e artefatos. A ausência de acesso de rede do ambiente local ao GitHub impede clonar e reproduzir integralmente aqui; o CI é a validação completa prevista.

## Resultado final do CI da implementação

- Build e suítes de 28 módulos: aprovados. Os 16 testes de `test_essencial.py` e os 7 de `test_extensao_instalada.py` terminaram com OK; ambos os novos testes (`test_overlays_use_versioned_files_without_legacy_zip`, `test_grade_shadow_semantic_contrast`) constam nominalmente como aprovados no log do job 144875622850.
- ZIP instalável: 17.525.194 bytes; SHA-256 `37811e01d3eb94ec39d9f1f7a0ab44b6ecc01e31695362ae0aa53ea97e82dd6a`. Verificação de checksum do instalador e do ZIP técnico passou. [Artefato do CI](https://github.com/WilsonMPeixoto-2/sei-pro/actions/runs/47283843311/artifacts/15817133097) (não é release estável). O commit posterior `afe0764` modifica exclusivamente este documento; a implementação testada permanece idêntica.
- Limites: o CI ainda fornece a opção histórica `--legacy` por compatibilidade, embora o modo atualizado não a leia; o novo teste exercita a cópia independente. Os modos históricos não foram reconstruídos nesta rodada. O teste de contraste usa CSS real em fixture Shadow DOM e verifica tokens no bundle; não comprova todos os temas, superfícies e fluxos da Grade instalada. CSP do site institucional, autofill, salvamento e permissões em campo continuam pendentes. O CSP de páginas do SEI deve ser distinguido do CSP próprio da extensão MV3 e do seu service worker.


## Continuação — paletas da Grade e validação de plugins legados (04/12/2026)

Base desta etapa: `cc6ee6f9917841950acafe47dd6e648976573bf0`, PR #4 ainda aberta; PR #3 inalterada. A revisão Codex de #4 retornou falha por limite de uso (não constitui aprovação nem achado técnico confirmado). A execução anterior 47283843311 continua válida para 92214b8.

- **Paleta com fundo padrão:** `cssDosHospedeiros` retornava vazio com fundo padrão, mesmo para uma paleta escolhida diferente. A Grade mantinha o destaque próprio do Shadow DOM. Agora uma regra exclusivamente de `#spro-grade`, sob `data-spro-tema-ativo`, sincroniza os tokens do tema em qualquer fundo. Outros hospedeiros mantêm o comportamento anterior; com Estilo Avançado desligado continuam os tokens locais.
- **Contraste composto:** derivação de primeiros planos da Grade sobre quatro superfícies e as misturas reais de realce/filtro/seleção (10–18%), perigo (16%) e sucesso (18%), com ajuste de texto secundário e semântico para evitar perdas nos fundos personalizados. Cores sólidas e ações preservadas. Matriz unitária de 650 combinações (18 paletas + 8 cores livres, 9 fundos prontos + 16 livres por esquema), além de casos em Chromium com os bundles reais de tema e CSS da Grade. Resultados a confirmar no CI; não equivale à auditoria de todos os componentes Shadow DOM da extensão.
- **Validador numérico:** as sete substituições anteriores permitiam coerção indevida de objetos/arrays e não reproduziam exatamente `$.isNumeric`. A regra usa a semântica efetiva do Migrate, limitada a números e strings, sem chamada removida. O teste extrai os sete validadores empacotados, compara com o Migrate em valores representativos e exercita edição de célula válida/inválida.
- **Plugins legados:** teste offline adicional de Chosen, Masked Input, Tags Input e SimpleTableCellEditor, com seleção, máscara, adição/remoção de etiquetas e edição de célula. Não representa execução integral de blocos de assinatura, prazos, projetos e pesquisa do SEI. Nenhuma requisição institucional ou gravação real.
- **Validação:** a conferir no novo commit (CI integral). Sem merge, release, ou aceite institucional. A infraestrutura local não resolve github.com; os resultados de CI são essenciais. A base municipal continua fixada por hash.


## Resultado da etapa anterior e continuação — quatro hospedeiros Shadow DOM

### Etapa concluída (6ffe516)
- CI [47290211933](https://github.com/WilsonMPeixoto-2/sei-pro/actions/runs/47290211933) aprovado, logs do job 144896526385 conferidos. Matriz de 650 combinações da Grade: mínimo 4,65:1. Testes de regressão 17/17 e MV3 7/7. Plugins legados e validadores de atividades aprovados no teste nominal; suites dos 28 módulos e checksums aprovados.
- ZIP instalável 17.525.569 bytes, SHA-256 `545ed018fe49393b2adeb6c8c5b244113edd086c4c96ece76c1421d426d3bf90`. [Artefato 15818409651](https://github.com/WilsonMPeixoto-2/sei-pro/actions/runs/47290211933/artifacts/15818409651). Publicação ignorada.

### Nova etapa
- A regra de sincronização limitada ao fundo não padrão também afetava blocos de assinatura, prazos, ordem dos painéis e balão de projetos. Agora os quatro recebem tokens ativos mesmo com o fundo padrão e após mudança do esquema com o host já aberto. Três pontos de abertura respeitam explicitamente o Estilo Avançado antes do legado. Grade validada preservada; tooltip e app de Projetos em iframe/painel lateral fora desta revisão visual.
- Contraste do texto fraco padrão calculado em 3,11:1 no claro e 4,11:1 no escuro, e texto branco sobre perigo sólido no escuro 2,49:1. Adicionado CSS compartilhado **apenas** nos quatro hosts com cores locais acessíveis e rótulo contrastante de botão destrutivo. Na regra ativa, derivação de tokens baseada na matriz já aprovada da Grade; preservadas cores de fundo de alerta e comportamento funcional. Prazos e balão de projetos usam tokens próprios de texto semântico. 
- Build: inclusão dos quatro módulos e todas as sete saídas do módulo Projetos no fluxo de montagem (não basta modificar fontes se a base binária continua sendo distribuída). Não alteradas permissões nem manifesto. Protegida a divisão de código do balão sob demanda.
- Novos testes: matriz de 650 combinações para tokens compartilhados dos quatro diálogos; fixture Chromium de 32 cenários host/tema/paleta, com CSS real e detecção de token no bundle empacotado, inclusive host com data-tema anterior. São provas de cor e integração do tema, não homologação de operações reais. 
- Status: implementação proposta nesta branch; CI a confirmar. As PRs #3 e #4 continuam abertas, Codex ainda sem cota. Sem merge, release ou acesso ao SEI real. A prioridade seguinte é confirmar CI, depois concluir o inventário de superfícies restantes e homologação de campo autorizada, sem expandir funções.


## Continuação — correção do balão e painel completo de Projetos (04/12/2026)

- Autorização operacional reiterada pelo usuário, registrada na [PR #4](https://github.com/WilsonMPeixoto-2/sei-pro/pull/4#issuecomment-7408537676). Manter autonomia no GitHub dentro do escopo, sem promover versão não validada.
- CI do commit `f1e26ca`, [47314618567](https://github.com/WilsonMPeixoto-2/sei-pro/actions/runs/47314618567), **falhou**. Build dos 11 módulos, suítes dos 28 módulos, matriz de 650 combinações dos diálogos (mínimo 4,65:1) e montagem passaram. O único erro reportado nos 18 testes offline foi `test_shadow_dialogs_theme_contrast` no balão de projetos claro, sem Estilo Avançado: `color-scheme: normal` em vez de `light`. MV3, checksums e publicação não rodaram. A causa é `:host{all:initial}`, que também reinicializa color-scheme. Corrigido no CSS próprio do balão, explícito nos dois esquemas. O teste continua exigindo light/dark, agora na ordem real dos estilos.
- **Projetos (painel embutido/lateral/impressão):** auditoria de trechos reais dos CSS base e de Projetos em fixture isolada no Chromium local (sem rede), 22 pares medidos. Antes: 10 falhas, mínimo 2,49:1; contagem de vencimentos 3,56:1, mensagem de erro 4,33:1. Após proposta local de mistura do primeiro plano, 22/22 pares >=4,5:1, mínimo 4,94:1. Esses números são da fixture parcial, não da extensão integral. Mudanças restritas ao CSS de Projetos, rótulos, linhas realçadas, estados de sincronização, erros, Gantt e botões. Cores de preenchimento preservadas. Destaque legado derivado pelo motor existente, sem apagar o matiz. Retorno assíncrono do contexto não deve sobrepor o Estilo Avançado religado.
- Novas provas: matriz de 650 combinações para os primeiros planos de Projetos e selos currentColor, teste do painel real em MV3 com dados sintéticos e alternância de configuração, sem acessar o SEI. CI atualizado para executar a montagem atual sem argumento legado e verificar a paridade byte a byte de todos os arquivos recompilados de ATUALIZACAO_BUILD_PATHS, além da paridade dos overlays.
- Resultado da nova execução: **a confirmar**. Não houve merge, release ou alteração institucional. Último candidato integralmente aprovado continua `6ffe516`, artefato 15818409651. Não misturar resultados entre commits.
