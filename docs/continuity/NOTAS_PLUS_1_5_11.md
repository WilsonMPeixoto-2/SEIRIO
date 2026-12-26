# SEIRIO Plus 1.5.11

Manifesto Chrome: `3.9.5.23`. Edição Chrome Desktop para o SEI.Rio.

- **DOMPurify 3.5.1 → 3.5.2:** manutenção da biblioteca local de sanitização HTML.
- **Papa Parse 5.7.1 → 5.7.2:** atualização do leitor local de CSV.
- **@turbodocx/html-to-docx 1.24.0 → 1.25.0:** atualização da conversão local de HTML em documentos Word.
- **Build e testes:** TypeScript 7.1.2, Biome 2.6.12, Acorn 8.19.2, Puppeteer Core 26.3.0, Playwright 1.66.1 e saneamento da cadeia de testes LinkeDOM/HTMLParser2 11.0.0; 28 módulos com dependências fixadas e auditoria npm sem vulnerabilidades registradas em 25/12/2026.

A atualização tem como base o [PR #62](https://github.com/WilsonMPeixoto-2/SEIRIO/pull/62), com validação pós-merge [51853564642](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/51853564642), preservação das licenças e consistência dos bundles. A CI específica da nova versão recompila os módulos, monta e valida o instalador, executa regressões e testa a instalação MV3 no Chromium antes de publicar. Sem novas permissões ou alterações na edição Login. A homologação em sessão institucional permanece separada.

A distribuição oficial é identificada pelo [catálogo de releases](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/master/docs/RELEASES.json) e pelo [portal oficial](https://sei-rio-extensoes.vercel.app/). Quando publicada, a release contém os dois ZIPs, os checksums, o registro de testes e a licença.
