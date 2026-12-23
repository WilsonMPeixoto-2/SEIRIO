# SEIRIO Plus 1.5.10

Manifesto Chrome: `3.9.5.22`. Edição Chrome Desktop para o SEI.Rio.

- **Proteção de sessão (AUD-02):** a confirmação explícita de exibir o conteúdo de uma aba antiga para copiar texto não salvo não reabre o aviso a cada mudança de visibilidade ou evento de sessão; Tab e Shift+Tab circulam entre os controles visíveis do diálogo. A proteção de abas antigas permanece, assim como o aviso de risco de navegar na sessão anterior.
- **Downloads (AUD-03):** nomes literais com porcentagem são preservados; somente o parâmetro estendido UTF-8 `filename*` é decodificado, com fallback para entradas inválidas.
- **Impressão:** os efeitos de papel e o tema de leitura permanecem limitados à tela. Na impressão e PDF do navegador, preservam-se estilos e cores do documento, forçando esquema claro e ocultando os controles da extensão.

Correções direcionadas à auditoria e à manutenção de 1.5.9, no [PR #54](https://github.com/WilsonMPeixoto-2/SEIRIO/pull/54). A montagem mantém a verificação de integridade SHA-256 das bibliotecas e a base municipal original. Sem novas permissões ou mudanças na edição Login. A validação automatizada não substitui a homologação em sessão institucional.

A distribuição oficial é identificada pelo [catálogo de releases](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/master/docs/RELEASES.json) e pelo [portal oficial](https://sei-rio-extensoes.vercel.app/). Quando publicada, a release contém os dois ZIPs e `SHA256SUMS.txt`.
