# SEIRIO Plus 1.5.12 — candidata

Manifesto Chrome: `3.9.5.24`. Edição Chrome Desktop.

- Integra as melhorias do agente Gemini (fase 3, PR #70) e exportação DOCX local fiel (PR #71), ambas já integradas à branch de produto e aprovadas em CI.
- Manutenção compatível: cssomnom 0.1.13 nos 28 locks e html-entities 2.6.3 em ferramentas-pdf; preserva o restante da resolução, incluindo htmlparser2 11.0.0. Node 26.15.1 no CI.
- Auditoria independente de 28 módulos: 192 declarações diretas (14 bibliotecas distintas) estavam na versão mais recente, 28 auditorias npm sem vulnerabilidades reportadas.
- Validação de candidata e publicação dependem da CI completa do pacote; não anunciar como estável antes de conferir a release. Sem novas permissões neste lote de manutenção. Homologação institucional por cenário permanece separada.
- Bibliotecas legadas que exigem migração de API, como Chart.js e Dropzone, serão avaliadas em lote separado sem substituir o núcleo em bloco.

O instalador oficial e hashes estarão disponíveis no catálogo de releases após a publicação verificada.
