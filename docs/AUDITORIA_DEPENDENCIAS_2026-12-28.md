# Auditoria de manutenção — 28/12/2026

## Resultado e escopo

- Plus: 28 manifests e 28 locks, 192 declarações diretas (14 bibliotecas), 2.207 entradas de lock. Consulta ao registro npm oficial com 196/196 respostas. Os pacotes diretos já estavam nas versões estáveis vigentes; 28/28 auditorias npm sem vulnerabilidades reportadas. A resolução isolada identificou 29 atualizações transitivas compatíveis (cssomnom 0.1.13 nos 28 locks; html-entities 2.6.3 em ferramentas-pdf). As restrições dos pacotes pais foram preservadas; versões transitivas abaixo da latest não representam automaticamente atraso corrigível.
- Plus: Node 26.15.1; Chart.js 2.9.4 → 4.6.4; Dropzone 5.8.1 → 6.3.5, com licenças e integridade fixadas. O ensaio isolado no Chromium verificou gráficos, fila, aceitação de PDF/rejeição de EXE, multipart simulado, nomes, eventos e limpeza, sem acessar o SEI.Rio. Auditor de dependências lê o pacote real em vez de propor downgrades por versões fixadas antigas.
- Login: Python 3.15.3 no teste; Playwright 1.66.1 permanece a versão estável consultada. O instalador Login 1.3.3 foi preservado. PR [#74](https://github.com/WilsonMPeixoto-2/SEIRIO/pull/74), execução [52232727444](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/52232727444).
- Master: corrigida referência inexistente SHA de deploy-pages e upload-pages-artifact 5.0.1. PR [#73](https://github.com/WilsonMPeixoto-2/SEIRIO/pull/73), execução [52231902412](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/52231902412). Portal estático sem dependências npm próprias; arquivos herdados de outras linhas não representam o runtime do portal/Login.

## Publicação Plus

- PR [#72](https://github.com/WilsonMPeixoto-2/SEIRIO/pull/72); commit `60064d9904db47a31963fbaa703db2ffb7415598` e [CI 52233329502](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/52233329502).
- [Release v3.9.5-rio.essencial-1.5.12](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/v3.9.5-rio.essencial-1.5.12): manifesto 3.9.5.24. Integra também as evoluções Gemini (#70) e DOCX (#71).
- SHA-256 instalador: `b902e8fd8f420a554994159ef9dc04d4dcf1203d9509d5930cd451a4aac58eaf`.
- SHA-256 fontes/testes: `2827d4cbdcd7806aa98dc54a4e510ee3f303f9fd386e62baa0e80aadfeb97d3f`.
- CI completa, instalação/recompilação, tipos, testes dos 28 módulos, regressões e carga no Chromium. Homologação institucional separada.

## Retenções justificadas

- jquery-qrcode 0.18.0 é a última versão oficial do autor original; homônimo npm 1.0.0 é outro projeto. jmespath 0.16.0 e jszip-utils 0.1.0 correspondem às distribuições oficiais consultadas.
- Font Awesome Free 5.15.4 permanece por contrato de fontes/ícones; a versão 7 exige migração visual e de classes. Filerobot 4.2.0 não deve ser substituído automaticamente por beta 5.
- Chosen custom 1.8.2-hanoii, CKEditor integrado, jKanban, CryptoJS, Frappe Gantt, moment-duration-format, geocoder e jschardet requerem identificação exata da variante distribuída, análise de pontos de uso e provas de compatibilidade antes de substituir bytes. A comparação com tarballs oficiais não identifica estas variantes por igualdade byte a byte; não certificar como atualizadas nem trocá-las em bloco. Não houve mudanças de dados ou permissões neste lote.

## Sincronização e distribuição

- [PR #75](https://github.com/WilsonMPeixoto-2/SEIRIO/pull/75), [#76](https://github.com/WilsonMPeixoto-2/SEIRIO/pull/76), [#77](https://github.com/WilsonMPeixoto-2/SEIRIO/pull/77) e [#78](https://github.com/WilsonMPeixoto-2/SEIRIO/pull/78) registram as quatro linhas documentais. O estado atual de cada PR é verificável nos links.
- Portal: commit 38f01d57f794858ea6c4c6b5be6035fc3469ae3f, [deploy Vercel](https://vercel.com/wilson-m-peixotos-projects/sei-rio-extensoes/DdwA31v8LHcBGsLMvcsDEPxMfATB) READY em produção. Em 28/12 às 02h50 BRT, as duas rotas responderam HTTP 200, HTML idêntico ao GitHub byte a byte e 6/6 cabeçalhos de segurança em cada rota.
- Log de regressões da release: 45 + 21 testes Python/Chromium aprovados, além das suítes dos 28 módulos executadas pelo pipeline.
- Comparação dos instaladores 1.5.11 e 1.5.12: permissions, host_permissions, optional_permissions, optional_host_permissions, content_scripts e web_accessible_resources são idênticos. Login 1.3.3 mantém o SHA-256 5df0322ce762948f817289399706529fa77a586fe7ca893df9bb925ced030d9d e login.js/login.css são idênticos aos arquivos do novo Plus.
