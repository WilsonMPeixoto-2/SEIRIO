# SEIRIO Plus — versão candidata 1.5.17 (manifesto 3.9.5.29)

Correção de confiabilidade em cima da versão 1.5.16 (PR #98). Preserva a nova interface, a correção do separador de milhar, o mecanismo de busca oficial e a licença AGPL-3.0.

- Correspondências com filtros não confirmados e resultados de consultas flexibilizadas permanecem como candidatos aproximados, com critérios explícitos; nenhum resultado é promovido a confirmação só por constar na pesquisa oficial.
- A cobertura parcial da caixa, paginação do órgão, limite de exibição e falhas não desaparecem quando outra fonte responde. Avisos são neutros; ausência de resultado não é garantia de ausência de processo.
- O motor limita chamadas de busca a três por pedido, rejeita duplicatas normalizadas e interrompe duas rodadas consecutivas compostas apenas por chamadas bloqueadas. Novo pedido reinicia o contador; consultas de documentos individuais e etapas não relacionadas permanecem disponíveis. Cada busca documental pode reunir variantes.
- Planos de escrita que seguem pesquisa incerta informam a necessidade de revisão de alvos no cartão de aprovação. Rotina automática não pode executar esses planos sem revisão humana.
- Sem mudança de permissões, Login, servidor ou dados institucionais.

Validação: suíte local do Assistente, TypeScript e regressões sintéticas; CI integral do pacote e homologação real com Gemini devem ser confirmados antes de publicar. Candidata, não versão estável publicada.
