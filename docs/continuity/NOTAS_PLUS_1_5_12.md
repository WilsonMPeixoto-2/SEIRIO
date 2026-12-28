# SEIRIO Plus 1.5.12 — publicada

Manifesto Chrome: `3.9.5.24`. Edição Chrome Desktop.

- Integra as melhorias do agente Gemini (fase 3, PR #70) e exportação DOCX local fiel (PR #71), ambas já integradas à branch de produto e aprovadas em CI.
- Manutenção compatível: cssomnom 0.1.13 nos 28 locks e html-entities 2.6.3 em ferramentas-pdf; preserva o restante da resolução, incluindo htmlparser2 11.0.0. Node 26.15.1 no CI.
- Auditoria independente de 28 módulos: 192 declarações diretas (14 bibliotecas distintas) estavam na versão mais recente, 28 auditorias npm sem vulnerabilidades reportadas.
- CI integral do commit publicado: [execução 52233329502](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/52233329502); commit `60064d9904db47a31963fbaa703db2ffb7415598`. Sem novas permissões neste lote de manutenção. Homologação institucional por cenário permanece separada.
- Modernização seletiva de Chart.js 2.9.4 para 4.6.4 e Dropzone 5.8.1 para 6.3.5; fontes npm oficiais, SHA-256 fixado, licenças MIT incluídas. Ensaio Chromium local sem rede real mostrou mesma fila, aceitação/rejeição, nome original no preview, nome sanitizado no multipart, um único POST simulado, resposta e limpeza. Adicionado contrato de regressão para a CI. O jquery-qrcode 0.18.0 já é a última versão do autor original; não substituir por pacote npm homônimo.

Instalador oficial: [SEI_RIO_ESSENCIAL_1_5_12.zip](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/download/v3.9.5-rio.essencial-1.5.12/SEI_RIO_ESSENCIAL_1_5_12.zip), SHA-256 `b902e8fd8f420a554994159ef9dc04d4dcf1203d9509d5930cd451a4aac58eaf`. Fontes e testes: [SEI_RIO_ESSENCIAL_1_5_12_FONTE_TESTES.zip](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/download/v3.9.5-rio.essencial-1.5.12/SEI_RIO_ESSENCIAL_1_5_12_FONTE_TESTES.zip), SHA-256 `2827d4cbdcd7806aa98dc54a4e510ee3f303f9fd386e62baa0e80aadfeb97d3f`.
