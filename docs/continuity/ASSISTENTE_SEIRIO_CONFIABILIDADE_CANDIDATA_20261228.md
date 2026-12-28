# Assistente SEIRIO — candidata de confiabilidade, 28/12/2026

Base: `e216a6b62e20346d3b8d5e4b7dcd2e0bd60e1c1b` (Plus 1.5.13). Esta é uma proposta isolada, não uma publicação estável. A versão instalada, release e portal não foram alterados.

## Mudanças
- A caixa é relida a cada pedido; usa limites explícitos e distingue cobertura integral, filtrada e parcial. Paginação interrompe páginas repetidas e preserva o total declarado. O módulo Favoritos só usa a caixa como trava quando a cobertura está integral.
- Sessão/unidade é confirmada localmente e as operações são vinculadas ao contexto antes e depois da chamada. O histórico temporário é associado a uma impressão SHA-256 da identidade local, preservando continuidade após recarga na mesma unidade. A mudança de contexto após aprovação impede novas operações; resultados parciais exigem conferência, não repetição automática.
- Prompt com contexto minimizado e anonimizado. Atalhos de leitura deliberadamente estreitos, sem interpretação de pedidos de escrita.
- Painel com estados do SEI e do modelo separados, consulta direta da caixa e teste opcional de duas chamadas com dados sintéticos. O teste não prova homologação institucional nem garante a capacidade de todos os modelos.
- Formulário de blocos com números SEI explícitos executa o fluxo local existente: conferência individual, plano validado, aprovação, criação, inclusão e disponibilização (somente se marcada). Nenhuma assinatura é efetuada por esse atalho; critérios textuais continuam sob pesquisa assistida. Reusa regras, recibo e confirmação de estado já implementados no núcleo.

## Verificações locais
Node 24.24.0; instalações npm com lockfiles preservados. Testes sem acesso a dados institucionais.
- agente-ia: `npm run tipos` e `node --import tsx tests/verificar.ts`: **2098** verificações, zero falhas.
- sei-nucleo: `node --import tsx tests/verificar.ts`: **634**, zero falhas.
- favoritos: `npm run tipos` e `node --import tsx tests/verificar.ts`: **631**, zero falhas.
- Novos testes: mudança de unidade, cobertura parcial, paginação repetida/limite/filtro/vazia, teste de provedor sem ferramenta, escolha e recusa da aprovação, números exatos fornecidos pelo formulário, alteração de unidade pós-aprovação, atalho que não intercepta escrita.
- Gate restante: CI oficial (inclui teste novo de interface com caixa parcial e mudança de unidade após aprovação) (28 módulos, montagem e Chromium), não substituído pelas verificações locais. Teste real com API Gemini/serviço configurado e homologação institucional separados. Usar somente dados sintéticos no teste externo do modelo. A aprovação de operações reais depende do usuário.

Não alterar versão, permissões ou créditos durante esta fase. Só promover depois de validação, decisão de release e homologação adequada.

## Retomada do CI (09h BRT)
- CI 52288727778 (head 3184388): compilou os módulos, mas bloqueou a montagem na divergência esperada do hash do IIFE legado descartado do núcleo. Compilação independente com o lockfile reproduziu tanto o hash da base `965d7db4e87a443cc52d07988721fdcb3080f6a026725a38ede0bb71e2c6a90f` quanto o novo `00bcd88f676a49d010537404d9668fd71358fa076f38e33d19772bd01f8d3e13` do CI. Atualizado apenas o hash fixado e a justificativa, mantendo a exclusão, a integridade da base, o teste de ausência do IIFE e todos os demais gates. Tipos do núcleo e 634 verificações reexecutados sem falhas. CI completo ainda necessário.

## Continuação — clareza da preparação de blocos (28/12, 10h BRT)

Na candidata anterior (0f90772), o mesmo botão consultava o SEI diretamente
quando recebia números puros, mas mudava silenciosamente para um rascunho
de conversa quando recebia rótulos ou texto. Não havia gravação nesse caso,
porém o comportamento era ambíguo.

- O formulário agora distingue **Informar números SEI (sem IA)** e
  **Pesquisar com IA**, com ajuda contextual e ação específica em cada modo.
- Números de documentos são mantidos como texto (zeros iniciais e
  deduplicação); rótulo como `Nº 0000123` é aceito. Barras/protocolos e
  critérios textuais são rejeitados no modo local com erro no campo,
  sem enviar pedido ao modelo e sem iniciar alteração. O modo de pesquisa
  prepara apenas um rascunho revisável, sem chamada automática.
- Por padrão o bloco fica na unidade atual. A escolha de disponibilizar
  para outra unidade habilita a sigla do destino, ainda sujeita à aprovação.
  Um destino digitado anteriormente é ignorado se essa opção for desmarcada.
- Recibos de planos exclusivamente de preparação distinguem a assinatura
  (não efetuada) e informam que atribuição nominal não foi feita quando
  o bloco permanece na unidade. Não foi implementada nova ação de atribuição.
- Referência funcional: guia municipal do SEI, pp. 53–54:
  https://envelhecimentosaudavel.prefeitura.rio/wp-content/uploads/sites/59/2025/05/SEI-Guia-do-usuario-Versao-final.pdf#page=53

### Evidências

- TypeScript: `npm run tipos` no agente-ia, aprovado.
- Suíte focada Fase 2: 25 verificações aprovadas.
- Suíte agente-ia: `node --import tsx tests/verificar.ts`, 2104
  verificações aprovadas, nenhuma falha (Node 24.24.0).
- Teste Chromium sintético ampliado: rascunho sem chamadas de modelo,
  protocolo/documentos ambíguos sem gravação, números rotulados,
  autorização invalidada por mudança de unidade e recibo de não assinatura.
  Execução integral pendente na CI da revisão.
- Teste com Gemini real continua separado: duas chamadas fictícias, nenhum
  dado institucional. A homologação de uma conta real e a confirmação no
  destino/atribuição nominal continuam pendentes. A versão pública 1.5.13
  permanece sem alterações.
