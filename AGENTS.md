# AGENTS.md — WilsonMPeixoto-2/SEIRIO (Ecossistema SEIRIO)

Leia `.agents/skills/sei-rio-essencial-dev/SKILL.md` antes de editar, compilar, testar ou publicar.

## Invariantes Inegociáveis

1. **Branches e publicação:** Nunca faça push não testado direto em `sei-rio-essencial-1-4` (dispara publicação automática de release), `acesso-legivel-1-3`, `publicacao-sei-rio` ou `master`. Use sempre branch de tarefa + PR + CI verde.
2. **Evolução seletiva (2026-12-04):** A edição municipal validada é a referência. Nunca substitua o pacote em bloco por uma nova release do upstream `SEI-Pro/sei-pro`. Fora de escopo sem pedido explícito: servidor PHP, Google Docs, estilo upstream no login e ampliação de permissões.
3. **Build sem drift:** `dist/` no Git está congelado desde 23/11/2026 e não vai para o instalador. Toda compilação oficial passa por `essencial/rebuild.py` → `inventario-build.json` → `essencial/assemble.py`.
4. **Paridade do Login:** Mantenha `essencial/overlay/login.{js,css}` e `acesso-legivel/login.{js,css}` byte-idênticos (LF). Como `validate-acesso-legivel.yml` só existe em `acesso-legivel-1-3`, sincronize e valide nas duas branches.
5. **Segurança, MV3 e Contraste:** Zero tráfego real a `prefeitura.sei.rio` em testes; escopo estrito a `https://prefeitura.sei.rio/*`; apenas Font Awesome Free 5.15.4 `.woff2` (nunca Pro); nunca gravar chaves em `localStorage`/`storage.sync`; nunca usar `.svg` em `chrome.notifications.create()`; nunca usar `await permissions.contains()` antes de `permissions.request()`; nunca depender de ordem de seletor em `querySelector('#a, [id*="b"]')`; corrigir tokens e transições de contraste na raiz (`sei-comum/src/ui/base.css`, WCAG ≥ 4,5:1 texto / ≥ 3,0:1 UI).
6. **Testes e Releases:** Nunca enfraqueça um teste que falhou. Em Playwright MV3 use construtores nativos (`EventModifierInit`) e `versao: 1` em fixtures `spro_tema`. Nunca use links relativos `../docs/...` em `essencial/README.md` (404 nas GitHub Releases).

## Gate obrigatório de sincronização documental

Aplicar [política de publicação](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/master/docs/POLITICA_PUBLICACAO.md) em toda alteração de versão, inclusive manutenção de emergência. Atualizar notas candidatas antes do merge; somente depois da confirmação dos artefatos publicados atualizar catálogo, README principal e das branches, privacidade, licença/fontes, créditos, continuidade e portal Vercel. Executar `scripts/check_documentation.py --published` a partir de master e registrar evidência. Não encerrar entrega com divergências; não renumerar histórico, não publicar candidatos como estáveis, não alterar ZIP/tag por documentação. Adequações exclusivamente CWS fora do escopo atual.
