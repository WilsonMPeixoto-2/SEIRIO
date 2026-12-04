# SEI.RIO Essencial 1.4.4 — candidata de manutenção

Base estável: dd51f9217c19383ab20b8c2a888fc09f33f4275a (1.4.3). Sem alteração dos sete overlays municipais.

## Achado e correção

O adaptador `sei-comum/src/armazenamento/area.ts` já protege a inscrição e a retirada do listener `chrome.storage.onChanged` contra contexto invalidado, mas os builds de Favoritos, Histórico e Demandas não constavam da lista de onze módulos recompilados nem da lista de saídas sobrepostas. A versão candidata acrescenta os três módulos e suas 19 saídas. A correção de `campoEtapa.ts` (estado vazio via `definirVazio`) passa a vir do fonte; o patch textual de bundle legado fica restrito a edições históricas. CI e README executam o mesmo `essencial/rebuild.py`, com 14 módulos.

## Validação

A verificação estática anterior à alteração identificou 19 saídas ausentes. A candidata acrescenta teste do contrato de empacotamento, do código distribuído e da invalidação do listener no adaptador. O CI já confere igualdade byte a byte das saídas recompiladas e do ZIP. Os testes e a compilação da candidata ainda não foram executados nesta sessão; aguardar o resultado da PR antes de integrar. Não há homologação autenticada no ambiente institucional.

## Próxima frente

O upstream [3.9.6](https://github.com/SEI-Pro/sei-pro/releases/tag/v3.9.6) foi publicado em 04/12/2026 às 11h12 (Brasília). A comparação das tags 3.9.5 e 3.9.6 no GitHub apontou 137 commits e 291 arquivos. Separar essa migração da manutenção para preservar login, editor, árvore, PDF e temas. A integração do módulo servidor depende da administração do SEI; não instalar no servidor nem habilitar exportação externa de documentos sem avaliação institucional.
