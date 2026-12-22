# Auditoria de dependências — 14/12/2026

Base: SEIRIO Plus 1.5.7, manifesto 3.9.5.19; release pública 207b73b933eb94a029347bb399aba357417ba55c; branch estável a7bd4486bb3dc46df2f8af8984a3319d8f86121d. Nenhuma versão publicada será alterada.

## Candidata de manutenção (não publicada)

- Node.js 26.14.0 → 26.15.0 LTS (nodejs.org/en/blog/release), Python 3.15.2 → 3.15.3 (python.org/downloads/release/python-3153/), Playwright 1.65.3 → 1.66.0 (pypi.org/project/playwright/1.66.0/).
- TypeScript 7.0.2 e esbuild 0.28.2 mantidos; Node 27 alfa e Leaflet 2 beta não adotados.
- Proposta isolada de resolução npm para @types/node 26.6.12, tsx 4.23.16, puppeteer-core 26.1.0 e fflate 0.8.4, sem scripts de instalação. Lockfiles candidatos gerados pelo npm e disponibilizados como evidência; **não** são considerados integrados antes da revisão e da CI no commit exato.
- Inventário dos lockfiles de todos os módulos, consulta do registro, npm audit antes/depois e inventário inicial das bibliotecas vendorizadas. Itens sem versão identificada exigem inspeção interna; catálogo npm não prova a versão do bundle.
- Sem credenciais reais, tráfego institucional, mudanças de permissões ou publicação. A versão 1.5.7 continua estável; o gate completo do produto e a sincronização documental são obrigatórios para eventual nova release.

## Reconferencia de continuidade — 17/12/2026

- Comparacao com a branch estavel: 1 commit a frente, nenhum atrasado, na revisao 6af4e496f1c4ab2136c4294d32829e6b624c849e.
- Execucao 49428345128, job 152146594415: 28 modulos com resolucao candidata bem-sucedida e zero vulnerabilidades reportadas pelo npm audit antes e depois. Artefato 16826794587, ainda disponivel na reconferencia.
- Na sequencia de 17/12/2026, foram integrados 12/28 modulos na branch `manutencao/dependencias-2026-12-14`:
  - Commit `f05d77a3a130362501dff5402e8ad560b6a8f0e6` (4 modulos prioritarios): `acoes-lote`, `agente-ia`, `editor`, `ferramentas-pdf`.
  - Commit `17d5ac7e20e874936326380a6b122122544995c0` (8 modulos adicionais): `anotacoes-controle`, `aviso-atribuicao`, `base-conhecimento`, `blocos-assinatura`, `comparador-documentos`, `demandas`, `documentos-lote`, `estilo-avancado`.

## Integracao final dos modulos — 22/12/2026

- Integrados os 16 modulos TypeScript restantes para `@types/node` `26.6.12` e `tsx` `4.23.16` (`package.json` e `package-lock.json`), totalizando **28/28 modulos integrados** na branch `manutencao/dependencias-2026-12-14`:
  - `favoritos` (`685d163037cbd71601e2f9083a89f29ec9212b12`)
  - `historico`, `link-permanente` (`36c4872614f39875357860e912950b87624e9757`)
  - `opcoes-pagina`, `processo` (`61a130b191ab0b216a8c34b00ec2f2d4c13fffdb`)
  - `processos-lote`, `projetos` (`8e139d4e04dc0e9a5ddbdda6b3a8cf20246ca865`)
  - `grade-controle`, `menu-suspenso` (`5f57d89a12a379876468edde7e26d62b1a291322`)
  - `modelo-limpo`, `ordem-paineis` (`2d9e7e916936fc8b5f9c734d874e87f9018813c2`)
  - `pesquisa-rapida`, `prazos` (`7ed277e4886105caabdad4d588f8a5afade92905`)
  - `sei-nucleo`, `tabela-colunas` (`ef825df91676a381ff26160e96a28f9cc0c8af6e`)
  - `sei-comum` (`b07af762f6bb86f2d3ec2fd87bf58af2f3778aeb`)
- Habilitado `workflow_dispatch:` em `.github/workflows/auditar-dependencias-candidata.yml` (commit `062e60d`), com ajuste da condicao `if:` do job `inventario` para permitir execucao manual.
- A publicacao e o merge permanecem condicionados a revisao, execucao da CI e homologacao do commit final; a versao `1.5.7` segue inalterada.
