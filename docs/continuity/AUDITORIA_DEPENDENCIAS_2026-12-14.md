# Auditoria de dependências — 14/12/2026

Base: SEIRIO Plus 1.5.7, manifesto 3.9.5.19; release pública 207b73b933eb94a029347bb399aba357417ba55c; branch estável a7bd4486bb3dc46df2f8af8984a3319d8f86121d. Nenhuma versão publicada será alterada.

## Candidata de manutenção (não publicada)

- Node.js 26.14.0 → 26.15.0 LTS (nodejs.org/en/blog/release), Python 3.15.2 → 3.15.3 (python.org/downloads/release/python-3153/), Playwright 1.65.3 → 1.66.0 (pypi.org/project/playwright/1.66.0/).
- TypeScript 7.0.2 e esbuild 0.28.2 mantidos; Node 27 alfa e Leaflet 2 beta não adotados.
- Proposta isolada de resolução npm para @types/node 26.6.12, tsx 4.23.16, puppeteer-core 26.1.0 e fflate 0.8.4, sem scripts de instalação. Lockfiles candidatos gerados pelo npm e disponibilizados como evidência; **não** são considerados integrados antes da revisão e da CI no commit exato.
- Inventário dos lockfiles de todos os módulos, consulta do registro, npm audit antes/depois e inventário inicial das bibliotecas vendorizadas. Itens sem versão identificada exigem inspeção interna; catálogo npm não prova a versão do bundle.
- Sem credenciais reais, tráfego institucional, mudanças de permissões ou publicação. A versão 1.5.7 continua estável; o gate completo do produto e a sincronização documental são obrigatórios para eventual nova release.
