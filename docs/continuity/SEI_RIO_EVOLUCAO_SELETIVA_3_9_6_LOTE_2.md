# Lote 2 — correções de ações em lote (1.4.6)

Registro histórico da versão publicada. Para retomar o projeto, consulte o [estado atual e o roteiro](README.md).

## Planejamento original

Base candidata: b896bdbd5397e00b6878d159496dfbfb7e0370b7 (PR #7, impressão e menu; ainda precisa passar CI e integrar). Esta branch depende da aprovação do lote 1.4.5; não publicar nem integrar enquanto a base não estiver validada e todas as verificações deste lote concluídas.

Fontes: base municipal v3.9.5-rio.1, dist/js/sei-pro.js (blob ef49e768d51ad30019914b76c5add2a1c08b510b); release upstream v3.9.6, [sei-pro.js](https://github.com/SEI-Pro/sei-pro/blob/v3.9.6/dist/js/sei-pro.js), [notas](https://github.com/SEI-Pro/sei-pro/releases/tag/v3.9.6). Não copiar o arquivo inteiro.

- A barra observava a classe da linha alterada, não todas as caixas de seleção. A solução própria considera Recebidos, Gerados e Detalhado, usa eventos delegados, um observador por documento, e agrupa atualizações. Religa após redesenho da barra; preserva a deduplicação dos campos legados.
- A fila esperava a função sendUploadArvore, mas não a lista de ações da árvore. Adaptação da ideia upstream: valida array não vazio, evita timers concorrentes, invalida tentativas antigas ao cancelar/remover a ferramenta e mantém os limites de espera. Não altera o conteúdo enviado, o acesso do usuário nem cria documentos durante testes.
- Nome na Árvore chegava pré-escapado de submitUploadArvore e era escapado novamente no fluxo de lote. Trata os dois campos como no fluxo já existente da árvore; valida espaços, acentos, caracteres reservados e porcentagem literal em ISO-8859-1.
- Runbook recebeu a diretriz permanente do usuário: incorporar/adaptar/reimplementar/descartar, preservar correções municipais e proibir regressão.

Mudanças restritas a 9 âncoras exclusivas do script legado, verificadas no blob da base antes do commit, aplicadas por assemble.py ao ZIP com falha explícita se a base divergir. Três testes novos em Chromium exercitam o código efetivamente empacotado, sem rede ou credenciais reais. As versões anteriores, permissões, sete overlays e Login independente ficam intactos. Versão 1.4.6 (manifesto 3.9.5.8) reservada à candidata. A CI ainda precisa confirmar montagem, comportamento e regressões. A homologação institucional exige navegador autorizado e dados de teste; não executar envio real em processos de trabalho.

## Consolidação do item 1 — 04/12/2026

A PR #7 foi integrada; a release 1.4.5 está publicada a partir de e2d9a2b25e255169adc104d46ff9bd43bbcd9ee5, com CI 47373534264 aprovado. O usuário autorizou concluir o item 1 da ordem executiva. A PR #8 foi revisada no HEAD 166ef8f7519da19287c81bbc314100ff962c0f8d; o run 47373393501 aprovou 24 regressões, 8 testes da extensão instalada, 351 cenários de contraste, 37 saídas recompiladas e os checksums; a publicação foi pulada por ser branch candidata. A comparação completa das árvores Git revelou apenas dois arquivos de continuidade alterados na base estável d22fa131c861c992d2e3674591bbe42b3c56b197 em relação à antiga base candidata b896bdbd5397e00b6878d159496dfbfb7e0370b7; não há sobreposição com os sete arquivos da PR #8. Os dois registros são preservados integralmente no merge da base para a candidata; notas de versão corrigidas para distinguir validação técnica e homologação. Nenhum código executável, manifesto, overlay, teste ou workflow é alterado por essa reconciliação além das alterações previamente revisadas da PR. Não integrar antes de conferir CI do novo HEAD, base correta e diff final. Homologação de campo e demais achados EXT-01 a EXT-09 continuam em escopo separado; não executar envio real no SEI.

## Fechamento da publicação — 04/12/2026

A [PR #8](https://github.com/WilsonMPeixoto-2/sei-pro/pull/8) foi integrada à branch estável `sei-rio-essencial-1-4` no commit `e8c7730ced203817341d986ae3213e69fc9968da`. O HEAD reconciliado `10ce71440d9023350f104651192cb2ac5d711ed5` passou nas validações [de push](https://github.com/WilsonMPeixoto-2/sei-pro/actions/runs/47452412754) e [da PR](https://github.com/WilsonMPeixoto-2/sei-pro/actions/runs/47452420509).

- A [execução da branch estável](https://github.com/WilsonMPeixoto-2/sei-pro/actions/runs/47454085900) concluiu validação e publicação. A [release 1.4.6](https://github.com/WilsonMPeixoto-2/sei-pro/releases/tag/v3.9.5-rio.essencial-1.4.6) foi publicada às 21h29 (Brasília). A tag aponta para o commit integrado.
- Os dois ZIPs publicados foram baixados e conferidos com `SHA256SUMS.txt`. O ZIP instalável passou na verificação de integridade e tem SHA-256 `66f03e129e66d5a30e12a54195715aa34f78309ec80550998f37aa7de0e731fb`.
- A publicação repetiu com sucesso 24 regressões, 8 testes da extensão instalada, 351 combinações de contraste, paridade de 37 saídas e verificação de 28 suítes de módulos. A homologação em sessão institucional segue pendente.

O item 1 da [ordem executiva](SEI_RIO_EVOLUCAO_SELETIVA_3_9_6.md#c-ordem-executiva-e-dependências) está concluído no GitHub. A manutenção do item 2 foi publicada na 1.4.7. O EXT-04 foi publicado na [1.4.8](SEI_RIO_EVOLUCAO_SELETIVA_3_9_6.md#publicação-estável-da-148). O próximo marco é a [homologação de campo](README.md#homologação-em-campo).
