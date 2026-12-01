# Validação independente da RC2 — 01/12/2026

## Resultado
A versão 1.4 RC2 publicada permanece candidata à homologação. Não houve alteração no código funcional nem nova release: não foi reproduzido defeito que justifique substituição antes da validação no Chrome institucional.

## Evidências executadas nesta rodada
- Branch antes deste registro: 8beebc250c01a47677ba5b263c90cf4590f76f10.
- CI 46733893666: todos os passos concluídos com sucesso, inclusive publicação, download e conferência do checksum.
- Artefato GitHub Actions 15533897964 efetivamente recuperado pelo conector; SHA-256 externo 6808312792c662497cd67183ac1be73590a5382175b9c438c3a50d1175a29ffc, CRC íntegro.
- Os dois ZIPs internos conferidos por sha256sum -c SHA256SUMS.txt.
- ZIP instalável: 17.913.742 bytes; SHA-256 1f460a8f41769585b1a7b2cba86b3202f95446c447c8216c345eb1823e8ee05a.
- ZIP fonte/testes: SHA-256 f61f3a30cf53ed430511efecb7f1774aec3c0397ba4c4dea780955d075ff702a.
- Verificação de integridade integral pelo script essencial/verify_files.py: 419 arquivos idênticos.
- Reexecução local da suíte essencial/test_essencial.py no Chromium: 9/9 testes aprovados (4,310 s). São dois testes estáticos e sete testes de comportamento em DOM simulado; requisições externas bloqueadas.
- Montagem independente com a base e o legado do ZIP técnico, usando essencial/assemble.py: 266 referências de recursos verificadas, 35 grupos de scripts, 419 arquivos. O ZIP reconstruído teve exatamente o mesmo tamanho e SHA-256 do publicado; diff -r dos diretórios extraídos sem divergências.
- node --check em todos os 196 arquivos JavaScript: aprovado.

## Bloqueios e próxima etapa
Foi tentado carregar a extensão descompactada em contexto persistente Chromium isolado, com acesso externo bloqueado. A navegação chrome://extensions/ retornou ERR_BLOCKED_BY_ADMINISTRATOR e não houve service workers detectados. Não foi comprovada a instalação nem a execução integral dos content scripts como extensão MV3 neste ambiente. Não se tentou contornar a política.

A próxima etapa é a homologação no Chrome Windows autorizado: desativar sem remover as versões antigas, instalar a RC2, verificar login e gerenciador de senhas, árvore e visualização, filtros, botão de ordenação (abrir ação nativa sem salvar apenas para teste), editor, ícone e abertura do Assistente de IA e console. A configuração Gemini depende da chave e da cota reais do usuário, separadas da assinatura Google AI Pro. Nenhuma chamada ao Gemini, transmissão de documentos institucionais, acesso a credenciais reais ou alteração processual foi efetuada. Preservar o rollback.

Release: https://github.com/WilsonMPeixoto-2/sei-pro/releases/tag/v3.9.5-rio.essencial-1.4-rc2
CI: https://github.com/WilsonMPeixoto-2/sei-pro/actions/runs/46733893666
