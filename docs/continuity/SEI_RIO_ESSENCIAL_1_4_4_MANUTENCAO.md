# SEI.RIO Essencial 1.4.4 — manutenção publicada

Base estável: dd51f9217c19383ab20b8c2a888fc09f33f4275a (1.4.3). Sem alteração dos sete overlays municipais.

## Achado e correção

O adaptador `sei-comum/src/armazenamento/area.ts` já protege a inscrição e a retirada do listener `chrome.storage.onChanged` contra contexto invalidado, mas os builds de Favoritos, Histórico e Demandas não constavam da lista de onze módulos recompilados nem da lista de saídas sobrepostas. A versão candidata acrescenta os três módulos e suas 19 saídas. A correção de `campoEtapa.ts` (estado vazio via `definirVazio`) passa a vir do fonte; o patch textual de bundle legado fica restrito a edições históricas. CI e README executam o mesmo `essencial/rebuild.py`, com 14 módulos.

## Validação

A verificação estática anterior à alteração identificou 19 saídas ausentes. A candidata acrescenta teste do contrato de empacotamento, do código distribuído e da invalidação do listener no adaptador. O CI já confere igualdade byte a byte das saídas recompiladas e do ZIP. A PR #6 foi revisada e integrada no commit `af5b8a4b4ee59c4f073bfc0119560479ca7356b9`. O [CI de publicação](https://github.com/WilsonMPeixoto-2/sei-pro/actions/runs/47368405323) aprovou 19/19 testes de regressão, 8/8 testes de extensão instalada, 351 combinações de contraste (mínimos: texto 5,0099; borda/foco 4,5132), 37 saídas com paridade e as suítes de 28 módulos. A [release 1.4.4](https://github.com/WilsonMPeixoto-2/sei-pro/releases/tag/v3.9.5-rio.essencial-1.4.4) foi publicada em 04/12/2026 às 12h51 (Brasília). SHA-256 do ZIP instalável: `989c6508f636816e251b5fdfd9b43321b7f1e20a963e3bf2ee3675d901d5b870`. Não há homologação autenticada no ambiente institucional.

## Próxima frente

O upstream [3.9.6](https://github.com/SEI-Pro/sei-pro/releases/tag/v3.9.6) foi publicado em 04/12/2026 às 11h12 (Brasília). A comparação das tags 3.9.5 e 3.9.6 no GitHub apontou 137 commits e 291 arquivos. Separar essa migração da manutenção para preservar login, editor, árvore, PDF e temas. A integração do módulo servidor depende da administração do SEI; não instalar no servidor nem habilitar exportação externa de documentos sem avaliação institucional.


## Diretriz permanente de engenharia — confirmada pelo usuário em 04/12/2026

A referência para evolução do SEI.RIO Plus é sempre a última base municipal validada; o SEI Pro original é uma fonte de ideias, correções e referências, nunca uma substituição automática. A numeração do upstream não é meta de atualização. Esta diretriz complementa os invariantes do runbook `.agents/skills/sei-rio-essencial-dev/SKILL.md` e prevalece sobre qualquer plano anterior de migração integral.

### Decisão por funcionalidade, não por versão

1. **Incorporar** apenas um patch independente cuja utilidade, dependências, segurança e compatibilidade tenham sido comprovadas.
2. **Adaptar** quando a implementação precisa ser reconciliada com o código municipal, os tokens do tema, o editor, a árvore, o PDF, os estados de UI ou a arquitetura de empacotamento.
3. **Reimplementar** a funcionalidade a partir dos requisitos observáveis quando o código de origem tiver regressões, acoplamento excessivo, falhas de acessibilidade, segurança, desempenho ou manutenção. Não copiar um módulo inteiro por conveniência. Preservar licença AGPL-3.0 e créditos aplicáveis ao material efetivamente utilizado.
4. **Adiar/descartar** se o benefício não justificar risco, duplicar recurso existente, depender de mudanças no servidor ou introduzir fluxos de dados incompatíveis com o ambiente institucional.

### Critérios obrigatórios antes de integração

- Comparar o HEAD municipal e a alteração externa pelo comportamento, pelo diff e pelas dependências transitivas; classificar as correções locais que seriam substituídas. Não confundir uma novidade anunciada com uma implementação comprovadamente melhor.
- Preservar identidade, navegação, tokens de cor, contraste, legibilidade, foco por teclado, temas, configurações locais e as funcionalidades já validadas. Proibir regressão nas 351 combinações atuais; manter WCAG 2.1 AA (texto normal >= 4,5:1, elementos não textuais essenciais >= 3:1); ampliar cobertura quando surgir nova interface. Nenhuma flexibilização de teste para aprovar candidata.
- Para interfaces novas, verificar estados claro/escuro, foco, hover, selecionado, desabilitado, mensagens e controles com textos longos; testar a coexistência com os recursos municipais.
- Verificar fidelidade de documentos, ausência de alteração do conteúdo original e compatibilidade do editor, impressão e PDFs. Não alterar a extensão Login independente se o problema não se aplica a ela.
- Verificar permissões, CSP, armazenamento, dependências, chamadas de rede e tratamento de dados. Não enviar documentos institucionais a serviços externos nem incorporar IA de servidor, módulo servidor ou exportação Google Docs sem autorização/avaliação própria.
- Implementar em branch candidata, registrar proveniência, alternativa escolhida, justificativa, arquivos alterados e riscos. Testar o código fonte, o bundle efetivamente distribuído, a extensão instalada e regressões. Não confiar somente em testes do upstream.
- Integrar somente após revisão e CI completa do commit exato, preservando os artefatos anteriores e a possibilidade de retorno. Confirmar integridade e publicação da release antes de atualizar o download do site. Distinguir aprovação automatizada de homologação institucional.

### Caso concreto e continuidade

O `estilo-avancado/src/pagina/documentos.ts` de SEI Pro 3.9.6 concatena as marcas de remapeamento e adapta texto sem levar em conta o fundo adaptado. A versão municipal 1.4.4 corrige essas situações com marcas separadas e adaptação do texto em função do fundo. A cópia integral do arquivo upstream seria uma regressão; por isso a candidata 1.4.5 adapta apenas a impressão e a quebra de nomes do menu, sem trocar o núcleo.

[PR #7 — primeira evolução seletiva](https://github.com/WilsonMPeixoto-2/sei-pro/pull/7), HEAD `3f619f9d47a67f91d9fabc8b29f20225634f9d41`, aberta em rascunho. CI [47369523424](https://github.com/WilsonMPeixoto-2/sei-pro/actions/runs/47369523424) em execução na conferência; não integrar antes de aprovação. O detalhamento das próximas funcionalidades está no registro [da candidata](https://github.com/WilsonMPeixoto-2/sei-pro/blob/modernizacao-essencial-1-4-5-seletiva/docs/continuity/SEI_RIO_EVOLUCAO_SELETIVA_3_9_6.md). Incorporar esta diretriz ao runbook no próximo lote de desenvolvimento, sem reiniciar a CI que já está em execução apenas por documentação.

Distribuição: a versão 1.4.4 permanece publicada; site atualizado no commit `7af8cfd0a2951cd1c38a0531c49b2ba111266ea8` da branch `publicacao-sei-rio`, deployment Vercel `dpl_Aa9gsUqRxRVWCxTgarLJVRdQPiU7` READY com alias `sei-rio-extensoes.vercel.app` confirmado pela API. Inspeção externa em navegador e homologação institucional ainda pendentes.
