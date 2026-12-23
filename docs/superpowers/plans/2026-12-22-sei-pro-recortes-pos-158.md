# Recortes do SEI Pro após a 1.5.8

> **For agentic workers:** Use superpowers:executing-plans to execute task by task and verify before marking each step.

**Objetivo:** aproveitar melhorias úteis do SEI Pro sem substituir o controle, o editor ou o pacote municipal.
**Base:** manutenção dos 28 módulos integrada no #38. Produção continua na 1.5.7. Antes de liberar as melhorias, integrar as três correções identificadas no relatório de auditoria (PR #42) e seguir a política de publicação.
**Arquitetura:** TypeScript nos módulos municipais existentes, pipeline de ZIP oficial; cada recorte tem evidência própria. Não aumentar permissões, usar tráfego institucional em testes ou publicar este candidato como estável.
**Referência:** histórico oficial SEI Pro 3.9.8; adaptações seletivas, sem copiar o módulo inteiro.

- [x] Seleção de intervalo com Shift na Grade. Somente linhas exibidas no mesmo grupo e página. Ordenar, filtrar ou limpar seleção invalida a âncora. Selecionar não dispara ações. Teste em `grade-controle/tests/t-app.ts`; suíte local e tipos aprovados.
- [x] Campos personalizados (#40): editar somente uma marcação inequívoca nas Observações atuais. Preserva outras linhas e recusa gravação com valor desatualizado. Testado no ZIP; “Carregar todos” continua fora deste recorte.
- [x] Barra do documento (#41): abrir o documento correto em nova aba no SEI 5, sem substituir a árvore. A comparação de conteúdo com arquivo local já existe e foi preservada; não valida autoria.
- [ ] Autopreenchimento só como sugestões revisáveis, sem escolher por padrão acesso, hipótese legal ou unidade de destino.
- [ ] Conservar impressão como homologação visual, não reimportar um ajuste já creditado.
- [ ] Envio externo em lote fica para uma alteração posterior com confirmação de destinatários e reconciliação de falha parcial.

**Validação conjunta:** executar a CI completa sobre a combinação dos três recortes após a integração de #42. Não alterar a identificação pública antes de uma release própria e não confundir CI com homologação institucional.

**Crédito:** ideia de seleção por Shift proveniente de SEI Pro, por Pedro Soares e colaboradores. Adaptação independente no módulo municipal Grade do Controle.
