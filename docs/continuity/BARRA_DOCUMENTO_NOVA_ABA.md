# Barra municipal: abrir o documento na aba certa

Candidata não publicada. Adaptação circunscrita do [SEI Pro 49762d4](https://github.com/SEI-Pro/sei-pro/commit/49762d4e17afdd5c60986541d399a09c623b5e30), de Pedro Soares e colaboradores, sobre a linha municipal.

- O botão de abrir documento valida a ação de visualização, o host institucional e o ID exato antes de oferecer o link. Um clique explícito abre nova aba sem referência à janela de origem, mesmo quando o SEI reatribui o `target` ao quadro.
- Não substitui a árvore ou a barra, não altera o download HTML/DOCX, não adiciona permissões e não importa integrações externas.
- A comparação com arquivo local, usando o Código de Integridade, já está no pacote municipal. O comportamento foi preservado e a validação em sessão do SEI 5.0.5 deve conferir o ícone, a comparação com arquivos iguais/diferentes e a aba de destino.

Validação sem tráfego institucional: teste primeiro vermelho no pacote anterior; depois montagem do ZIP a partir da base oficial e teste de destino, ID e abertura explícita no script distribuído.
