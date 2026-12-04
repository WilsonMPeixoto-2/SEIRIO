# Lote 2 — correções de ações em lote (candidata 1.4.6)

Base candidata: b896bdbd5397e00b6878d159496dfbfb7e0370b7 (PR #7, impressão e menu; ainda precisa passar CI e integrar). Esta branch depende da aprovação do lote 1.4.5; não publicar nem integrar enquanto a base não estiver validada e todas as verificações deste lote concluídas.

Fontes: base municipal v3.9.5-rio.1, dist/js/sei-pro.js (blob ef49e768d51ad30019914b76c5add2a1c08b510b); release upstream v3.9.6, [sei-pro.js](https://github.com/SEI-Pro/sei-pro/blob/v3.9.6/dist/js/sei-pro.js), [notas](https://github.com/SEI-Pro/sei-pro/releases/tag/v3.9.6). Não copiar o arquivo inteiro.

- A barra observava a classe da linha alterada, não todas as caixas de seleção. A solução própria considera Recebidos, Gerados e Detalhado, usa eventos delegados, um observador por documento, e agrupa atualizações. Religa após redesenho da barra; preserva a deduplicação dos campos legados.
- A fila esperava a função sendUploadArvore, mas não a lista de ações da árvore. Adaptação da ideia upstream: valida array não vazio, evita timers concorrentes, invalida tentativas antigas ao cancelar/remover a ferramenta e mantém os limites de espera. Não altera o conteúdo enviado, o acesso do usuário nem cria documentos durante testes.
- Nome na Árvore chegava pré-escapado de submitUploadArvore e era escapado novamente no fluxo de lote. Trata os dois campos como no fluxo já existente da árvore; valida espaços, acentos, caracteres reservados e porcentagem literal em ISO-8859-1.
- Runbook recebeu a diretriz permanente do usuário: incorporar/adaptar/reimplementar/descartar, preservar correções municipais e proibir regressão.

Mudanças restritas a 9 âncoras exclusivas do script legado, verificadas no blob da base antes do commit, aplicadas por assemble.py ao ZIP com falha explícita se a base divergir. Três testes novos em Chromium exercitam o código efetivamente empacotado, sem rede ou credenciais reais. As versões anteriores, permissões, sete overlays e Login independente ficam intactos. Versão 1.4.6 (manifesto 3.9.5.8) reservada à candidata. A CI ainda precisa confirmar montagem, comportamento e regressões. A homologação institucional exige navegador autorizado e dados de teste; não executar envio real em processos de trabalho.
