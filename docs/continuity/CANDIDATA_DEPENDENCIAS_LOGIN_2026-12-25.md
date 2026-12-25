# Candidata de manutenção Login – 25/12/2026

Base: `fb66389664aa1b713f0a200bdf6b193c1e97c5b6`, linha `acesso-legivel-1-3`.

- Playwright Python 1.65.3 → 1.66.1 (PyPI oficial consultado em 25/12/2026).
- Sem alteração aos assets, permissões, versão/manifesto, distribuição nem código do Login.
- Duas montagens independentes com `python3 acesso-legivel/assemble.py --zip` produziram bytes idênticos, teste ZIP íntegro, SHA-256 `5df0322ce762948f817289399706529fa77a586fe7ca893df9bb925ced030d9d`, igual à release 1.3.3. JS e CSS dentro do instalador idênticos às fontes do overlay.
- Playwright 1.66.1 instalado no ambiente virtual isolado. Execução Chromium local impedida por restrição de socket do executor; validação MV3 pendente do workflow de PR (sem publicar).

Esta é apenas uma alteração de dependência de teste. Não alterar catálogo, portal, tag ou ZIP publicado.
