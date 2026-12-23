# Recortes do SEI Pro após a 1.5.8

> **For agentic workers:** Use superpowers:executing-plans to execute task by task and verify before marking each step.

**Objetivo:** aproveitar melhorias úteis do SEI Pro sem substituir o controle, o editor ou o pacote municipal.
**Base:** manutenção dos 28 módulos integrada no #38. Produção continua na 1.5.7. Antes de liberar as melhorias, identificar e resolver os apontamentos AUD-01 a AUD-03 citados para a 1.5.8 e seguir a política de publicação.
**Arquitetura:** TypeScript nos módulos municipais existentes, pipeline de ZIP oficial; cada recorte tem evidência própria. Não aumentar permissões, usar tráfego institucional em testes ou publicar este candidato como estável.
**Referência:** histórico oficial SEI Pro 3.9.8; adaptações seletivas, sem copiar o módulo inteiro.

- [x] Seleção de intervalo com Shift na Grade. Somente linhas exibidas no mesmo grupo e página. Ordenar, filtrar ou limpar seleção invalida a âncora. Selecionar não dispara ações. Teste em `grade-controle/tests/t-app.ts`; suíte local e tipos aprovados.
- [ ] Campos personalizados: salvar apenas a alteração em Observações, usando o formulário atualizado da unidade. Preservar linhas e campos não editados, falhar sem gravar se a alteração não for inequívoca, e não carregar pastas sem clique explícito. Cobrir o caminho no ZIP, incluindo discrepância entre o snapshot e o formulário recém-carregado.
- [ ] Barra do documento: confirmar o menu e a aba-alvo no SEI 5 sem substituir a árvore municipal; comparar SHA-256 calculado no navegador, sem enviar o arquivo. A comparação é de conteúdo, não valida autoria.
- [ ] Autopreenchimento só como sugestões revisáveis, sem escolher por padrão acesso, hipótese legal ou unidade de destino.
- [ ] Conservar impressão como homologação visual, não reimportar um ajuste já creditado.
- [ ] Envio externo em lote fica para uma alteração posterior com confirmação de destinatários e reconciliação de falha parcial.

**Crédito:** ideia de seleção por Shift proveniente de SEI Pro, por Pedro Soares e colaboradores. Adaptação independente no módulo municipal Grade do Controle.
