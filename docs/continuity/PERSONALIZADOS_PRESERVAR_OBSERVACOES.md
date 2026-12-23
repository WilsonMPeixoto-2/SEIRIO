# Personalizados: preservar as Observações da unidade

Candidata posterior à manutenção do #38, não publicada. Este recorte é inspirado pelo [SEI Pro, correção c4b92e5](https://github.com/SEI-Pro/sei-pro/commit/c4b92e5fd93e1e03734c3564285364e040a5f3ea), de Pedro Soares e colaboradores. A adaptação preserva o editor municipal e a origem do formulário nativo.

- O fluxo anterior reconstruía todo o texto a partir da tabela mostrada no diálogo e de uma observação já normalizada no cache. Agora adiciona, edita ou remove apenas a linha do campo solicitado, sobre o texto recém-lido no formulário da unidade.
- Linhas livres, marcações desconhecidas, separadores de linha e valores com dois-pontos não são descartados. Divergências no campo alterado, duplicidades, limites do formulário, página de login ou falta de controles de gravação impedem a escrita. Aciona apenas um botão Salvar do formulário confirmado.
- O clique nativo não comprova persistência. O editor orienta a atualizar os dados do processo para confirmar e impede reenvio pelo mesmo diálogo.
- O botão Carregar todos não faz parte deste recorte. Sem chamadas adicionais de carregamento de pastas, novos destinos, permissões, credenciais ou alteração no Login.

Validação: teste primeiro vermelho na base oficial; depois aprovação do teste do código montado e da sintaxe dos dois scripts. Homologação institucional e CI do PR são etapas separadas. O pacote de teste não altera a identidade nem os arquivos da release 1.5.7.
