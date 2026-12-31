# SEIRIO Plus — SEI.RIO Essencial 1.5.16 (manifesto `3.9.5.28`)

## Resumo das melhorias

Correção dirigida a partir do teste real no SEI.Rio 5.0.5 (`E/4a.CRE/GAD`), eliminando falhas em buscas multi-palavras, alertas falsos em vermelho e ruído visual na interface do Assistente de IA:

1. **Busca mais confiável e sem loop de repetições (`sei-nucleo`, `agente-ia`)**
   - Corrige a leitura do total da caixa da unidade quando há separador de milhar (`1.250 registros` no SEI 5.0.5).
   - Melhora o plano B da busca com várias palavras (ex.: `TOP RIO CRE`, `top rio ônibus contrato`), removendo termos administrativos genéricos antes de cair para uma única palavra, e evita descartar resultados vindos da pesquisa oficial do órgão.
   - Evita marcar toda busca híbrida bem-sucedida no órgão como `"parcial"` apenas porque a caixa local está com filtro ativo ou visualização detalhada.
   - Orienta o modelo a concluir em 2–3 buscas objetivas, evitando consumo excessivo de tokens e interrupções de stream.
2. **Comunicação calma e etapas recolhíveis (zero vermelho falso)**
   - Remove a mensagem alarmista `"Leitura parcial. Confira as falhas ou páginas pendentes."`.
   - Separa aviso informativo (`nivel: "aviso"`, em tom neutro) de erro real (`nivel: "falha"`).
   - Agrupa consultas somente leitura consecutivas em um bloco recolhível discreto (`Consultou o SEI (N etapas)`), mantendo ações de escrita com `Desfazer` e erros reais sempre visíveis.
   - Substitui o texto técnico enviado pela barra de busca por português natural (`Pesquisar no SEI: <termo>`).
3. **Layout limpo e intuitivo em aba larga e painel lateral**
   - Centraliza a área de trabalho em coluna confortável (`max-width: 760px`) quando aberta em aba inteira, mantendo 100% da largura e zero overflow no painel lateral estreito (`340px`).
   - Reorganiza os **Modelos da rotina** em grade de 2 colunas em tela larga, com ação única clara (**Preencher pedido**), aviso de que nada é enviado automaticamente e menu discreto `⋯` para **Criar minha cópia** e **Ocultar da lista**.

## Invariantes preservados

- Sem novas permissões no manifesto (`manifest.json`), sem cobrança automática, sem envio automático de mensagens ou documentos e sem acesso a processos sigilosos.
- Preserva integralmente os créditos e o licenciamento GNU AGPL-3.0 do SEI Pro Lab (Pedro Soares e colaboradores) e a extensão independente **SEIRIO Login**.
