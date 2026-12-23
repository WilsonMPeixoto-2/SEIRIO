# Confiabilidade do Assistente: candidata à próxima manutenção

Escopo: três comportamentos da auditoria de confiabilidade da candidata 1.5.6 (página 3, PR #34, commit 941d4458), reproduzidos localmente na base da 1.5.7 após integração do #38. O relatório de origem não atribui números AUD aos três casos. As correções anteriores de Parar e restauro do recibo são independentes e permanecem preservadas.

1. Criação, inclusão e disponibilização em lote não aceitam objeto vazio como sucesso. A criação precisa também do número confirmado do bloco. O recibo e o resultado recebido pelo modelo indicam falta de confirmação, preservam as etapas confirmadas e não executam as próximas.
2. Bloco já disponibilizado não satisfaz um plano que inclui conteúdo ou destino previstos sem rechecá-los. Se divergir, informa o número e estado do bloco e não reenvia.
3. Pesquisa e acompanhamento distinguem leitura confirmada, nenhum resultado, parcial e indisponível. O painel e o histórico de uma rotina não consideram uma leitura parcial ou indisponível como sucesso integral. Dados válidos parciais permanecem disponíveis ao modelo.

Sem tráfego institucional, credenciais, novas permissões ou alterações no plano de aprovação de escritas. A candidata deve passar nas verificações do GitHub Actions e ser homologada em cenários autorizados. Não muda o manifesto, o instalador publicado, nem a distribuição 1.5.7.
