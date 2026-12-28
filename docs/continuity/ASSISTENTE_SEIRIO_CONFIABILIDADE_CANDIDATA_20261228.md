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
