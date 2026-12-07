# Candidata Plus 1.5.5 — continuidade (07/12/2026)

- Origem: Plus 1.5.4, tag b0797621a2557aba44909db903d2cf9ede63da19; base de trabalho 140d14913952f258c0208ec32e69e75d1349ef8c (documentação posterior, sem sobrepor trabalho alheio).
- Escopo autorizado: concluir as pendências da revalidação 1.5.4; não dividir o projeto nem alterar Login.
- Código: transporte HTTP, ponte do Assistente, executor compartilhado, contenção de integração legada externa e comunicação transparente na UI. A suspensão não é restauração do serviço externo; perfis preservados e funções locais mantidas. Nenhuma credencial retorna à página.
- Evidência local: mesma bateria de 59 casos (1.5.4: 53/5/1; candidata: 58/0/1). Uma observação de concorrência permanece sem demonstração de efeito operacional. Testes de ponte e executor: 45 verificações com shim local do utilitário de testes; não equivalem à CI oficial. Transformação de scripts e projeção legada testadas em cópia do instalador anterior, sem tráfego institucional. Python compilado sintaticamente.
- Gate pendente: recompilação completa no GitHub Actions, revisão dos hashes fixados das saídas mantidas da base (diagnóstico agregado sem liberar divergências), suítes oficiais, teste do ZIP recompilado e homologação institucional. Não publicar sobre a tag 1.5.4. A candidata usa manifesto 3.9.5.17. Sem novas permissões e sem atualização de dependências.
- Próximo ato: revisar CI no SHA da PR, resolver hashes/reprovações concretas e revalidar artefato final; somente integrar e publicar após aprovação dos gates e autorização aplicável.
