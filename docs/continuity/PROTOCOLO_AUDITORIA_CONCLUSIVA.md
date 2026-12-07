# Protocolo de auditoria conclusiva do SEIRIO — proposta de continuidade

Data: 07/12/2026. Baseline: 3f485a86f99d1d8054059038c79be201952cf734. Release de referência: v3.9.5-rio.essencial-1.5.2. Escopo desta proposta: metodologia e registro; nenhuma alteração executável, manifesto, dependência, release, site ou ambiente institucional. A divisão de edições não faz parte da tarefa.

## Diagnóstico e objetivo

A meta-auditoria comparou os registros das PRs #1–23, relatórios de continuidade, artefatos da CI e trechos históricos do SEIRIO e do upstream 3.9.7. Há melhorias reais de build, acessibilidade, compatibilidade, segurança e publicação. CI verde e paridade do ZIP, porém, não certificam propriedades que não foram exercitadas. A amostra histórica revelou caminhos herdados e correções parciais; não há denominador histórico que autorize estimar uma taxa global de defeitos. O objetivo é convergência com revisão independente, sem enfraquecer testes ou prometer ausência absoluta de defeitos.

## Procedimento para a próxima auditoria

1. **Baseline e inventário.** Fixar SHA, tag, SHA-256 de fontes e instalador, CI. Obter o ZIP real; confrontar fontes, metadados de build, manifesto, content scripts, recursos acessíveis, páginas internas, service worker, overlays e legados. Mapear entradas, dependências, efeitos e limites de confiança. Nesta referência o inventário inicial tem 28 módulos, 38 grupos de content scripts e 371 arquivos no ZIP; são denominadores, não cobertura certificada.
2. **Matriz prévia de propriedades.** Uma linha por fluxo/propriedade, com ID, módulo/entrada, identidade e autorização, efeito, pré-condições, caminho alternativo, caso normal/adverso, oráculo independente, ambiente, SHA, resultado, evidência e limites. Estados: não iniciado, inspecionado, reproduzido, aprovado, falhou, bloqueado ou não aplicável justificado. Bloqueado não equivale a aprovado. Contabilizar entradas e propriedades aplicáveis, não número bruto de asserts.
3. **Classes transversais.** Avaliar identidade e escopo; segredos e dados; autorização e revogação; efeito de escrita e confirmação/estado incerto; concorrência entre contextos; falhas de rede e respostas fora de ordem; ciclo de vida, cancelamento e retomada; integridade de documentos; interoperabilidade de protocolos; UX, contraste, teclado, foco, erro e recuperação; build, dependências, permissões e licenças. Avaliar também caminhos de edição, importação, sincronização e migração que atingem a mesma propriedade.
4. **Duas revisões independentes.** Usar a mesma referência, cobertura comum e invariantes, mas raciocínio e casos adversos independentes. O revisor não se limita aos diffs ou à lista de achados do primeiro. Consolidar diferenças após a análise, reexaminar todas as classes de risco elevado e amostrar linhas aprovadas. Não reabrir itens sem evidência; se surgir contraexemplo material, reabrir sua classe e equivalentes.
5. **Testes de falsificação.** Verificar se o teste falha perante violação do contrato, usando contraexemplo na referência ou mutação local dirigida; demonstrar correção antes/depois e efeitos observados. Mocks não podem garantir por construção a propriedade sob teste. Usar instâncias independentes e barreiras para concorrência, respostas adversas para rede, leitores independentes para integridade documental. Reutilizar testes bons, corrigir oráculos errados com justificativa. Somente dados sintéticos, sem operações no SEI real durante a auditoria automática.
6. **Consolidação por causa.** Separar defeito demonstrado, condição estática com efeito não reproduzido, risco dependente de ambiente, decisão de produto e requisito da loja. Registrar ID, evidência, impacto, precondições, origem histórica (herdado, persistente, regressão demonstrada, incerto), classes equivalentes e critérios de aceite. Procurar solução upstream pelo contrato, não apenas por mensagem de commit. Não transformar toda hipótese em defeito ou promover atualização indiscriminada de dependências.
7. **Gate de encerramento.** Inventário reconciliado e 100% das propriedades aplicáveis com estado/evidência; sem lacunas críticas disfarçadas de sucesso. P0/P1 aplicáveis encerrados por teste que detecta o defeito original e comprova a correção no pacote; riscos residuais triados e aceitos explicitamente, sem declarar apto recurso afetado por risco crítico. Revisão independente, regressões e CI do SHA vigente, conferência da composição e do pacote instalado em Chromium. Homologação institucional autorizada e avaliação de loja permanecem gates separados. Se ambiente real não puder ser testado, registrar a limitação.

## Métrica de convergência

Manter histórico por ID e SHA: novo, persistente, reaberto, introduzido demonstrado, resolvido com evidência, risco aceito. Comparar a mesma população de propriedades ao longo do tempo. Não contar cada sintoma ou asserção como defeito independente. A declaração de encerramento deve informar denominador, cobertura, exceções, evidência do artefato e limites; nunca uma garantia universal.

## Próximo ato

A próxima execução deverá completar o inventário de entradas e matriz de cobertura antes de emitir parecer global. As evidências detalhadas de falhas e testes de segurança devem permanecer no canal de trabalho autorizado, com dados fictícios e sem divulgação pública de detalhes exploráveis. Não há autorização neste registro para alterar runtime, iniciar divisão, publicar releases ou submeter à loja. O protocolo complementa AGENTS.md e a skill existente; não os substitui até integração aprovada.


## Apêndice operacional — inventário inicial verificado em 07/12/2026

O artefato da CI [47740122291](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/47740122291) foi reextraído e seus dois ZIPs conferidos por SHA-256. A branch estável permanece em `3f485a86f99d1d8054059038c79be201952cf734`; não havia PR aberta na consulta. O instalador desta CI coincide em hash com o instalador publicado 1.5.2. O ZIP de fontes pertence ao HEAD de manutenção, não à tag de publicação.

| Objeto | Referência verificada |
| --- | --- |
| Artefato Actions | `16026260155` |
| SHA-256 do artefato externo | `d7444d50a64592dd20380c469e7d24723accfdbdb1563c19fc335b5686dbf89c` |
| SHA-256 instalador | `f05864f09517bbf55c02d3b2e63af07489dafbb33f7a2bbe81dfc4943358400e` |
| SHA-256 fontes/testes HEAD | `6ea97e3aca399402cd8056f364834566b69f65bee9921c9bb50b390f60f321ca` |
| Módulos | 28 diretórios de primeiro nível com package.json |
| Arquivos de código | 978 arquivos .ts/.tsx/.js/.mjs/.css/.html sob src dos 28 módulos; não inclui legados e outras superfícies |
| Arquivos de teste | 464 arquivos .ts/.js/.mjs/.py sob tests dos 28 módulos; incluem auxiliares/fixtures; não representam quantidade de casos executados |
| Instalador | 371 arquivos, incluindo 197 .js, 1 .mjs, 29 .css e 15 .html |
| Entradas do manifesto | 38 grupos de content_scripts (29 all_frames), 52 referências JS únicas, 14 CSS únicas nesses grupos, service worker background.js, opções/action, painel lateral |
| Recursos acessíveis | 2 grupos, 182 padrões distintos (inclui glob) |
| Overlays | 7 arquivos (login, editor, árvore, IA) |

### Cobertura inicial por módulo — catálogo de entrada, não certificação

Todos os itens abaixo estão **inventariados, não reavaliados nesta etapa**. Os testes previamente aprovados são evidência histórica reutilizável, não aprovação das propriedades não exercitadas. A matriz definitiva deverá desdobrar cada linha em entradas e contratos específicos; acrescentar código legado e dependências sem módulo próprio.

| Módulo | Arquivos de código em src | Arquivos em tests | Prioridade inicial de investigação (além dos contratos transversais aplicáveis) |
| --- | ---: | ---: | --- |
| acoes-lote | 21 | 12 | seleção, prévia, autorização, confirmação e execução parcial |
| agente-ia | 71 | 50 | dados, identidades, consentimento, ferramentas, respostas, custo, cancelamento e sincronização |
| anotacoes-controle | 6 | 3 | isolamento por processo, persistência, contraste e recuperação |
| aviso-atribuicao | 8 | 4 | permissões, notificação, identidade, ciclo de vida e duplicidade |
| base-conhecimento | 29 | 17 | acesso, conteúdo, importação/exportação e isolamento |
| blocos-assinatura | 6 | 3 | identidade, seleção, autorização e resultado das operações |
| comparador-documentos | 19 | 11 | fidelidade, sanitização, conteúdo ativo e diferenças |
| demandas | 92 | 44 | integridade de registros, estados, seleção, persistência e concorrência |
| documentos-lote | 28 | 16 | vínculo documento/processo, escrita única, interrupção, retomada e confirmação |
| editor | 63 | 35 | conteúdo, edição, importação/exportação, recuperação e impressão |
| estilo-avancado | 18 | 12 | todos os estados visuais, contraste, foco, tema e reversão |
| favoritos | 65 | 33 | identidade, persistência, importação e organização |
| ferramentas-pdf | 75 | 12 | integridade documental, privacidade, destino, cancelamento e persistência |
| grade-controle | 46 | 10 | identidade, filtros, seleção, atualização, estados visuais e ações |
| historico | 25 | 13 | privacidade, identidade, limites de armazenamento e recuperação |
| link-permanente | 11 | 7 | identidade, contexto, links e autorização |
| menu-suspenso | 5 | 1 | teclado, foco, menus e estados dinâmicos |
| modelo-limpo | 9 | 1 | preservação do conteúdo, original, impressão e reversão |
| opcoes-pagina | 12 | 9 | defaults, importação, permissões, migrações, reset e segurança |
| ordem-paineis | 9 | 6 | persistência, reordenação, sincronização e recuperação |
| pesquisa-rapida | 7 | 2 | consultas, caracteres, erros, destino e dados exibidos |
| prazos | 17 | 1 | cálculo, limites temporais, exibição e persistência |
| processo | 89 | 20 | contexto, árvore, seleção, navegação, operações e consistência |
| processos-lote | 24 | 11 | identidade, escrita única, retomada, falhas parciais e confirmação |
| projetos | 113 | 66 | integridade, persistência, importação, concorrência e temas |
| sei-comum | 66 | 46 | contratos compartilhados, armazenamento, tema e funções transitivas |
| sei-nucleo | 35 | 18 | sessão, URLs, contexto, operações, parser e falhas de rede |
| tabela-colunas | 9 | 1 | identidade, ordenação, preferência e regressão visual |
| **Total** | **978** | **464** | Contagens de arquivos, não de verificações executadas |

### Superfícies fora da contagem dos módulos

Além dos módulos, registrar como linhas obrigatórias: login municipal e paridade com Login independente; sete overlays; background/service worker e listeners; as 38 declarações do manifesto (incluindo escopos e frames); 15 páginas internas (agente, painel, opções, documentos-lote, processos-lote, ações-lote, ferramentas PDF, comparador, favoritos, histórico, demandas, projetos, link permanente, fluxos, escolher arquivo); ponte entre mundos e mensagens DOM/runtime; código legado e injeções (incluindo scripts init e sei-pro); bibliotecas/WASM/fontes de terceiros e recursos acessíveis; pipeline, exclusões e integridade do pacote. Conferir recursos dinamicamente alcançados, não somente referências diretas do manifesto.

### Regras operacionais de execução e aceite

- Antes de iniciar uma bateria nova, importar o registro de achados já conhecidos por ID, deduplicar e separar classe/causa de sintomas. Fixar o oráculo e critérios de aprovação ANTES de examinar os resultados. Verificar a aplicabilidade no HEAD sem repetir provas já suficientes e inalteradas; reexecutar quando dependências, condições ou oráculo mudarem.
- Criar uma matriz rastreável por entrada/contrato: ID | componente/entrada | caminho e dependências | propriedade | casos normal/adversos | tipo de prova | resultado esperado | resultado observado | evidência (arquivo/linha, fixture, log e SHA) | estado | impacto/limite | revisão independente. Nenhum item é aprovado por mera presença de teste, por CI verde genérica ou por ausência de achados. Se não aplicável, justificar; se bloqueado, marcar e não contar como testado.
- Para propriedades críticas, usar pelo menos uma prova negativa que quebra o contrato no cenário de controle e uma prova independente da saída. Quando viável, testes de propriedades, mutação dirigida, fuzzing limitado, interleavings determinísticos, transporte simulado, fixtures com conteúdo adverso. Escolher técnicas conforme a natureza do fluxo; não impor mutação ou fuzzing indiscriminado.
- Para defeitos confirmados, verificar todos os caminhos equivalentes e dependentes (não apenas o trecho que falhou). Separar: reprodução na baseline, implementação, teste antes/depois, regressão correlata, reconciliação do ZIP e revisão independente. Não declarar correção antes de executar e registrar essas etapas.
- Gate de parecer técnico: inventário completo reconciliado; 100% dos contratos aplicáveis identificados com estado e justificativa, mais cobertura efetivamente concluída informada separadamente (não confundir 100% catalogado com 100% aprovado); nenhum P0/P1 pendente ou lacuna crítica para declarar o recurso apto; risco residual explicitamente aceito pelo responsável; CI e artefato final do mesmo SHA; avaliação de divergências entre revisores. Homologação real e loja são avaliações distintas. Uma auditoria conclusiva pode concluir pela NÃO aptidão; não é garantia de ausência absoluta de defeitos.
- Se o HEAD mudar, comparar diff, entradas transitivas, alterações de contrato e artefatos, reusar evidência válida e revalidar o impacto. Não executar operações reais no ambiente institucional. Não expandir o escopo para refatorações, novas funcionalidades ou divisão de edições.

**Estado da preparação:** integridade dos arquivos e inventário inicial confirmados; matriz de contratos detalhada, execução dos casos e revisão cruzada ainda não concluídas. Nenhum defeito considerado resolvido por este apêndice. Nenhuma mudança no runtime ou distribuição. A referência deste protocolo é a branch documental, a ser integrada somente pelo fluxo normal de revisão.

## Checkpoint da execução — auditoria 07/12/2026

**Baseline:** `sei-rio-essencial-1-4`, SHA `3f485a86f99d1d8054059038c79be201952cf734`; release Plus 1.5.2, manifesto 3.9.5.14; CI [47740122291](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/47740122291), job validar-pacote 146369160215. SHA-256 do instalador: `f05864f09517bbf55c02d3b2e63af07489dafbb33f7a2bbe81dfc4943358400e`. HEAD estável reconfirmado ao final.

- Inventário estrutural reconciliado: 28 módulos, 978 arquivos de código dos módulos, 371 arquivos do instalador; 228 referências verificadas do manifesto, 15 páginas internas e 7 personalizações municipais com paridade. Parsing de 958 arquivos JS/TS dos módulos e 198 JS/MJS do instalador sem erros.
- Provas independentes em ambiente sintético: 59 casos, 49 aprovados, 9 reprovados e 1 observação inconclusiva. Todos os 28 módulos tiveram ao menos uma propriedade exercitada; isso **não** representa aprovação integral dos contratos. Três mutações dirigidas em memória foram detectadas pelos respectivos testes. Nenhuma alteração foi aplicada ao código distribuído.
- Grafo estático de importações e matriz por módulo construídos. Alcance por importação não é cobertura dinâmica nem prova de correção. A matriz completa de contratos e a revisão independente permanecem abertas.
- CI oficial anterior do mesmo SHA: 28 suítes/verificações de tipos, 31 regressões, 15 verificações MV3 e 351 combinações de contraste. Reexecução independente local das 31 regressões: 24 passaram, 1 foi pulada e 6 ficaram interrompidas por limitações do ambiente Chromium/fixtures; não foram tratadas como falhas funcionais. Não houve homologação institucional, tráfego para o SEI real ou nova publicação.
- Achados consolidados por classe de correção, preservando evidências anteriores válidas da mesma versão e distinguindo reprodução, condição de risco e observação. Evidências detalhadas, matriz e scripts entregues privadamente ao responsável, sem publicar detalhes de falhas pendentes neste repositório. Relatório `SEIRIO_Auditoria_Conclusiva_3f485a86.md`, SHA-256 `756a067b96b6d979082c68fe98bbbec5f90cdf0540a5bf25187a4a32ad64c936`; pacote `SEIRIO_Evidencias_Auditoria_3f485a86.zip`, SHA-256 `b3ec3231f05e950acd84bfcc5e18fb433993a14620e49a8a2b3199949d61815e`.
- **Parecer:** inventário reconciliado e investigação funcional transversal executada, mas **gate integral de encerramento não satisfeito**. Não declarar aptidão global, correções implementadas, integração ou homologação. Próxima etapa: correções agrupadas com testes negativos de todos os consumidores e dependências relevantes, validação antes/depois no pacote final, conclusão da cobertura residual, CI e revisão independente, seguidas de homologação autorizada. O plano de divisão permanece suspenso.

Registro apenas documental na branch de protocolo. Nenhum merge, mudança no runtime ou distribuição.

## Revalidação independente da 1.5.3 — 07/12/2026

PR #24 integrada, release `v3.9.5-rio.essencial-1.5.3` (`800a570cfd9b368480b7f6761c351120965f595e`), CI [47764218092](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/47764218092), artefato 16036220299. HEAD consultado ao final: `d66ff33bd5548462c4b97b1e17dd64b6061c985a`. Instalador SHA-256 `9c1c2e85dfd4c4f0c4cbe234e4b0318e7a038ea587596146669bd3940afafb28`; fontes/testes `a6f7f2c10127ace807814f2ad7e783f177c2868c609e8f56a0c9fccf45ebc073`. Artefatos conferidos. CI oficial: 31 regressões e 15 testes MV3 aprovados, validação dos 28 módulos e publicação com sucesso.

Reexecução independente da mesma bateria de 59 casos nos dois SHAs: 49/9/1 (aprovados/reprovados/observação) → 52/6/1; nenhum dos 49 aprovados passou a reprovar nessa bateria. Provas direcionadas adicionais confirmaram melhorias no tratamento estrutural de PDFs, isolamento de credenciais, identidade do endpoint, confirmação de envio, coordenação de propriedade de lotes e memória local. Permanecem contratos transversais abertos e compatibilidade residual que requerem testes específicos; não reabrir correções comprovadas sem evidência. A avaliação do legado opcional e de indisponibilidade de provas requer atenção antes da homologação. Os achados específicos, resultados e scripts sintéticos foram mantidos na entrega privada ao responsável; não expor detalhes de problemas não corrigidos no repositório público.

Relatório `SEIRIO_Revalidacao_1.5.3.md` SHA-256 `512bd87c412803ddc07d472cdc5b8a93084d495cb178db8561fcb81bf9f54bb7`. Evidências `SEIRIO_Revalidacao_1.5.3_evidencias.zip` SHA-256 `c6d0b559f8587f951dc6d58a027d3064ba47ca097b5b520e9c738ded249b78b9`. Próximo ato: correções delimitadas por contrato residual e validação independente de eficácia, com preservação da 1.5.3. Sem alterações no código executável, merge, publicação, divisão ou tráfego no SEI real. Homologação e gate integral ainda abertos.

## Revalidação dirigida da 1.5.4 — 07/12/2026

Consulta da branch estável em `b0797621a2557aba44909db903d2cf9ede63da19`, PR #25 integrada às 08h47 de Brasília. Tag `v3.9.5-rio.essencial-1.5.4` aponta para o mesmo commit; workflow [47813544812](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/47813544812) concluído com sucesso (jobs 146609800989 e 146612492301). Artefato 16057131819 conferido: SHA-256 externo `0eeb74ffcce53a24d3e4f9eb06fe26c5c4805eb702753764c0e2699a82b32ff8`; ZIP instalável `2f8cc8fbf07888eb3f585eadb5c3872bbb7cfe7ad72cb3ceec02353a3626a477`; fontes/testes `620e5db39b6731b473c2b65870c505de75cf5970190ea8e1f30027a0860a0b07`. Manifesto 3.9.5.16. Log do artefato confirma 31 regressões e 15 testes MV3 aprovados, com 351 combinações de contraste; CI oficial dos 28 módulos aprovada. Portal e índice documental estável ainda apresentavam a referência anterior na última consulta; isso não invalida a release GitHub.

A mesma bateria independente de 59 casos foi reexecutada sobre as fontes do artefato, mantendo IDs e critérios: **53 PASSOU, 5 FALHOU, 1 OBSERVADO**, frente a 52/6/1 na 1.5.3 e 49/9/1 na 1.5.2. Nenhum dos 52 casos antes aprovados passou a reprovar. Verificações adicionais no código compilado da extensão confirmaram a correção residual na certificação de tarjas em modo estrito e preservação dos resultados anteriormente obtidos nas verificações dirigidas de PDF, privacidade e lotes. As pendências transversais e do módulo legado ainda requerem tratamento; separar a fragilidade interna sem caminho operacional demonstrado de defeitos reproduzidos. Não declarar aprovação integral dos contratos nem homologação no SEI real. Próxima etapa: concluir pendências delimitadas e revalidar o impacto no pacote publicado. Nenhum código executável alterado, nenhum teste com dados reais, nenhuma publicação acionada por esta revalidação.

## Correções residuais e integração da 1.5.5 — 07/12/2026

Escopo autorizado: concluir as pendências residuais identificadas na revalidação da 1.5.4, sem dividir o projeto nem alterar Login. Candidata criada sobre `140d14913952f258c0208ec32e69e75d1349ef8c`, commit inicial `d5598463f879f7c7c6e4f5f9f5e224bb1537e794`. [PR #26](https://github.com/WilsonMPeixoto-2/SEIRIO/pull/26). CI inicial 47863033310 falhou exclusivamente no hash fixado da saída IIFE excluída `js/sei-nucleo.js`, revisado com base no log e no inventário de arquivos mortos; commit `36ba10609146085d84b5463c17b94333acdfe8a0` atualizou o hash mantendo a exclusão e o gate de integridade. [CI da PR 47863371770](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/47863371770), job 146783100434, concluída com sucesso.

Artefato da PR 16079997099, digest `041c95b06d61f7c0f242116ff00e3826bbad59e05c622d0a3d2c13680a02ed26`; ZIP instalável `880dfad9a15be6ac90cc626332a3bd0269da3a0e94479a19ad2d8b1d5b3ad044` (9.412.943 B); fonte/testes `306765267da8f63d32c5664e68ffa867119dc3acda3ec796fbc4f642bf7e1aaa` (32.243.916 B). Hashes confirmados independentemente. Manifesto 3.9.5.17; permissões, escopos de permissões e overlays login.{js,css} idênticos à 1.5.4. A CI aprovou 28 suítes/tipos, 31 regressões, 15 testes Chromium MV3, 351 combinações de contraste (mínimos 5,0099 e 4,5132) e paridade de 174 saídas recompiladas. 

Provas independentes: fontes runtime dos sete arquivos alterados reconstruídas com hashes Git idênticos aos blobs remotos e comparadas ao ZIP técnico da PR; mesma bateria 59 casos, 1.5.4 53/5/1 vs 1.5.5 58/0/1 (sem perda entre os 53 aprovados), confirmada novamente sobre ZIP técnico. Cinco reprovações anteriores passaram (transporte HTTP, executor, cancelamento/correlação da ponte); três provas sintéticas adicionais da ponte lado aba aprovadas (duplicidade, cancelamento e reconexão). Quatro scripts legados transformados e syntax-check aprovados em cópia de trabalho; projeção local de configurações sem perfis nem credenciais; caso MV3 correspondente aprovado pela CI. Integração externa Gerenciar Atividades e Projetos (Atividades) **suspensa**, não restaurada; dados de configuração/perfis preservados, módulos locais permanecem. Nenhum tráfego real ao SEI.

PR #26 integrada por merge `fc2fe4fb9fe2470af6f3ec17f4a62426fa20a444`; HEAD confirmado por releitura, PR fechada/merged=true. [CI oficial pós-merge 47864755733](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/47864755733) em andamento na consulta; publicação e hashes da release do merge ainda não confirmados. Não confundir ZIP da PR validado com publicação final. Próximo ato: verificar CI pós-merge e tag/release, comparar instalador e ajustar índice de distribuição/privacidade somente após verificar release, preservando outras branches. AC-02 segue como observação sem demonstração de falha operacional; homologação em sessão institucional e certificação integral de contratos permanecem abertas.

## Publicação e avaliação inicial de campo da 1.5.5 — 07/12/2026

Publicação estável confirmada em 07/12/2026 às 13h23 de Brasília: [release Plus 1.5.5](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/v3.9.5-rio.essencial-1.5.5), commit `fc2fe4fb9fe2470af6f3ec17f4a62426fa20a444`, [CI pós-merge 47864755733](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/47864755733), validação e publicação concluídas com sucesso. Digest oficial do ZIP instalável idêntico ao artefato da PR: `880dfad9a15be6ac90cc626332a3bd0269da3a0e94479a19ad2d8b1d5b3ad044`; fonte/testes da release `e6d5e004e314785794da7e944f812120bbe6beb9c30770b02524ae77a080d6c8`. Portal sincronizado pela PR #27, merge `f32e0f385f82aa9e1c22d9672ad418a1c4b65c7f`, deploy de produção `dpl_ESfQVcppr5GTdXZsrLGkzZRH5GFP`. Na verificação de publicação, as duas páginas retornaram HTTP 200, conteúdo idêntico aos arquivos versionados, seis cabeçalhos de segurança preservados, links/hashes da nova versão e nenhuma referência desatualizada a 1.5.4. Login 1.3.3 preservado. Automação da sincronização futura ainda não implantada.

**Evidência humana inicial:** em 07/12/2026, às 16h05 de Brasília, o responsável pelo projeto relatou mais de duas horas de navegação com a extensão, experiência muito positiva e ausência de falhas percebidas nas diversas funcionalidades experimentadas. Destacou especialmente a adaptação harmoniosa das cores de contraste à cor escolhida, em campos, páginas e abas, e a qualidade estética/legibilidade de textos e botões. Trata-se de avaliação de campo relatada pelo usuário, não de inspeção remota independente nem de homologação exaustiva por cenário. A lista específica de funções, paletas e operações testadas não foi fornecida.

**Estado:** validação técnica automatizada concluída para a release e avaliação inicial de campo favorável. Manter a 1.5.5 como referência estável; não reabrir correções ou alterar a interface aprovada sem evidência de necessidade. A observação AC-02, a cobertura integral de contratos e cenários reais não discriminados, a suspensão explícita da integração externa legada e a submissão/aceitação em lojas permanecem com seus estados próprios. Nenhuma modificação executável ou novo deploy foi realizado para registrar este relato.

## Ocorrências da utilização inicial em campo — 07/12/2026

Relato do usuário após avaliação inicial favorável: sobreposição visual do controle de exibição de senha na tela de login; captura da página de extensões indicou múltiplas edições de login/SEI simultaneamente ativas. Hipótese de conflito, ainda sem confirmação por isolamento do Plus. Não alterar interface consolidada sem reprodução com uma única extensão ativa.

Foram recebidos dois rastreamentos de diagnóstico. Revisão somente leitura do instalador 1.5.5 obtido no artefato da PR #26, SHA-256 `880dfad9a15be6ac90cc626332a3bd0269da3a0e94479a19ad2d8b1d5b3ad044`, idêntico ao digest publicado. Primeiro: caminho do editor chama `setMomentPtBr()`, que redefine o locale a cada uso; biblioteca empacotada registra advertência de redefinição de locale. Diagnóstico estático confirmado no pacote, sem reproduzir a sessão real. Segundo: aviso de runtime.lastError associado ao encerramento de portas pelo BFCache. A inspeção dos fontes correspondentes revelou tratamento desigual de desconexão entre clientes/relés de comunicação; contexto do aviso não permite atribuição conclusiva ao módulo. Referência primária: https://developer.chrome.com/blog/bfcache-extension-messaging-changes.

Próximo ato recomendado: manutenção dirigida, com teste de inicialização idempotente de locale preservando formatos pt-BR, teste de restauração BFCache por canal e encerramento seguro de pedidos pendentes, preservação das proteções de escrita já aprovadas. Verificar conflito de extensões antes de corrigir o login. HEAD estável consultado: `fc2fe4fb9fe2470af6f3ec17f4a62426fa20a444`. Nenhuma edição executável, PR de correção ou publicação nesta consulta. Não incluir URLs processuais, identificadores, tokens ou capturas institucionais no histórico público.

## Revisão crítica pós-uso e candidata 1.5.6 — 07/12/2026

Escopo: confrontar relatório complementar fornecido pelo responsável com fontes e instalador 1.5.5, somando avisos de campo. Base estável `fc2fe4fb9fe2470af6f3ec17f4a62426fa20a444`, instalador SHA-256 `880dfad9a15be6ac90cc626332a3bd0269da3a0e94479a19ad2d8b1d5b3ad044`. Inventariados 978 arquivos de código/interface, 153.845 linhas e 28 módulos; 371 arquivos instalados. A revisão semântica foi dirigida aos caminhos críticos, não integral de todas as linhas. Provas novas: sete contratos reproduzidos na base e aprovados após alterações locais; Chromium isolado confirmou deduplicação do painel, locale idempotente, login original com um controle de olho, seis cenários de consulta de limites sem gravação nem upload. Tentativa de MV3 completa local não disponibilizou Service Worker. Nenhum tráfego institucional. 

Candidata [PR #28 em rascunho](https://github.com/WilsonMPeixoto-2/SEIRIO/pull/28), commit `3b9da688a48aa08ec1911906de99e67f365109bc`, 25 blobs remotos conferidos exatamente com a cópia local. [CI 47906515677](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/47906515677); estado na consulta: [{"status":"in_progress","conclusion":null,"active":["Verificar tipos e executar as suítes dos 28 módulos"]}]. Sem merge, release ou deploy da candidata. Preservados Login, CSS de temas e permissões. Registro de decisões e limites em [MANUTENCAO_DIRIGIDA_1_5_6.md](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/manutencao-dirigida-1-5-6/docs/continuity/MANUTENCAO_DIRIGIDA_1_5_6.md).

Achado adicional no Modelo Limpo: reprodução sintética demonstrou comportamento de aplicação repetida sobre rascunho, sem salvamento institucional. Exige revisão dedicada de identidade, consumo único e ciclo de vida antes de encerrar. Não modificar exclusões do build sem evidência. Endpoints externos, alcance de construções dinâmicas de bibliotecas, política/dossiê da loja, documentos públicos master/portal, BFCache transversal, popup e homologação por cenário seguem abertos. Não confundir correções locais com pacote final.

Entrega privada ao responsável: relatório `SEIRIO_Revisao_Critica_1.5.5.md` SHA-256 `35156ace2baa91ad6d5e60bca25428d2dfe38a4dcd3c96d72fd00620249ed6aa`; evidências `SEIRIO_Evidencias_Revisao_1.5.6.zip` SHA-256 `13826bf89b2cc1288ca57e022ef7eaf17f76120fb98d5a019976cee4d8bf108e`. Próximo ato: examinar resultado da CI do SHA exato da PR, resolver eventual falha, validar artefato e executar rodada dirigida do Modelo Limpo e integrações externas. Não divulgar dados ou capturas reais do SEI em repositório público.

## Delimitação da manutenção pelo responsável e correções complementares — 07/12/2026

Decisão expressa: não perseguir compatibilidade/submissão à Chrome Web Store nesta rodada. Corrigir somente problemas de funcionamento, estabilidade e proteção dos dados relevantes mesmo fora da loja. Preservar a estética, Login e permissões; não reescrever histórico, não substituir bibliotecas por mera ocorrência sintática, não refatorar temporizadores sem impacto demonstrado. A hipótese de sobreposição do login por extensões simultâneas continua não confirmada no perfil real.

PR #28 atualizada no commit `15fff4e8c6e3a33c77dfe07db876c25bb884210c` (17 arquivos complementares, todos os blobs conferidos byte a byte por hash com cópia testada). Modelo Limpo: confirmação no documento de destino, reserva/consumo de pedido exclusivos, validação de processo/documento/origem, rechecagem de revisão e aplicação única, nunca salvamento automático. Recompilar o inicializador antes excluído. BFCache/PDF/Assistente: encerrar pedidos e portas, filtrar respostas de porta substituída/duplicadas/de outra origem, reanunciar ao retornar; nenhuma repetição automática de escrita. TinyURL e CodeCogs: bloqueio de links internos/assinados identificáveis, confirmação explícita para URL pública, prévia de fórmula só por ação deliberada; patch do bundle editor fixado na montagem, com verificação de digest e âncoras únicas. Manter integrações úteis e documentação de limites.

Provas locais com dados sintéticos: nove cenários da ponte Modelo Limpo aprovados em VM; sete contratos independentes anteriores aprovados novamente; quinze verificações específicas de integrações externas aprovadas no bundle corrigido com rede simulada. Testes de widgets jQuery e de integrações passaram em cópia isolada do instalador 1.5.5 com ajustes dirigidos (não é instalador completo 1.5.6). Sintaxe Python e JavaScript validada. Testes novos de regressão incluídos no código. Sem tráfego real SEI ou externo. Modelo Limpo requer homologação com CK5 real; a indisponibilidade/incompatibilidade da normalização deve recusar a limpeza e preservar o rascunho.

CI inicial 47906515677: falhou após 32 de 33 regressões aprovadas, porque teste procurava arquivo Atividades deliberadamente removido. A adaptação preserva verificações de widgets e vetor numérico esperado, além de exigir ausência do legado. CI do novo commit [47911615737](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/47911615737) em execução na consulta, ainda sem resultado final. PR #28 permanece rascunho. Sem merge ou nova release; 1.5.5 e portal publicados preservados. Próximo ato: confirmar resultado da CI do HEAD, corrigir eventuais regressões, inspecionar pacote produzido antes de integrar. Não iniciar nova frente exclusiva de loja.
