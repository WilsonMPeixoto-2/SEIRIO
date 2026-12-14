# Candidata de pesquisa documental e blocos de assinatura

Base municipal `a10513d6a6c1173d3bed226386fb8db96061bbbb`. A candidata usa a montagem da Plus 1.5.5 e aguarda homologação institucional.

- O Assistente cruza até seis expressões por janela de pesquisa, informa a cobertura individual e permite percorrer os candidatos por páginas. A correspondência com mais de uma expressão ordena os resultados. A conclusão de mérito requer leitura da evidência.
- A conferência de elegibilidade usa a seleção nativa por processo e informa a razão de cada exclusão antes da montagem. Um conjunto pode reunir documentos de processos distintos. O Assistente monta blocos com descrição, grupo e siglas de destino, divide pelo tamanho solicitado e reaproveita o número devolvido pelo cadastro. A disponibilização opcional ocorre após conferência dos destinatários e da composição do bloco. Em falha parcial, consulte o bloco criado e retome pelo seu número.
- A posição de assinatura informa documentos com assinatura visível, pendentes e estado observado. A comparação da sessão do navegador guarda contagens por documento, separadas por usuário e unidade. O modelo de rotina usa o agendamento existente do painel.
- A montagem local produziu 174 saídas recompiladas. O ZIP de prévia local tem SHA-256 `4cd2fe5079363dc31500d78011d93e9c8e2b98149a73b1f3d4a22201b0f7e45d`. As suítes locais do núcleo e Assistente registraram 607 e 1.952 verificações aprovadas, além das asserções de recuperação no núcleo.
- A homologação pendente envolve os controles da versão municipal do SEI, os modelos utilizados pela unidade, a visibilidade após devolução e o tempo de resposta com lotes representativos. O envio confirmado significa disponibilização do bloco de assinatura no SEI.

## Retomada de 09/12/2026 — revisão da candidata

- A PR #33 no HEAD `f5a216f70c100d7462dc6134de8f7f5fe569c9a1` teve CI [48308050144](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/48308050144) aprovada. Os testes e o ZIP local acima se referem ao trabalho original; não atribuí-los automaticamente a novos commits.
- A pesquisa por variantes preserva resultados de consultas bem-sucedidas quando outra variante falha, registra a posição de retomada, não descarta silenciosamente candidatos cuja unidade produtora não foi fornecida e não conta janelas repetidas de uma mesma expressão como relevâncias independentes. Não representa índice semântico novo; a página de candidatos repete as consultas nativas.
- O plano assistido confere todos os números SEI no núcleo antes de criar qualquer bloco, incluindo os alvos de etapas dependentes. Falha, inelegibilidade ou resposta incompleta interrompe o plano antes de qualquer escrita. A validação do núcleo durante a inclusão permanece obrigatória.
- Adicionados cenários sintéticos do motor para falha parcial de pesquisa, unidade não informada, continuação da mesma expressão, documento inelegível e resposta de conferência incompleta. Não houve requisição institucional nem uso de chave real. Nova CI do HEAD precisa ser confirmada na PR #33; preservar como rascunho até conciliação das candidatas e homologação autorizada.

## Validação da PR #33 e integração

A CI [48312985189](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/48312985189) aprovou o HEAD `5ad157117446103299b2f91c8836102e830f4eee`, incluindo os cinco cenários novos, 174 saídas recompiladas, 28 suítes e regressões Chromium. O instalador candidato dessa PR (não o publicado) registrou SHA-256 `d73650039b4a032a004b7ec302530ef7bb3e7ca19951610c922e6fad92cf80c4`. A conciliação com a PR #28 está documentada em [MANUTENCAO_DIRIGIDA_1_5_6.md](MANUTENCAO_DIRIGIDA_1_5_6.md); o ZIP integrado terá novas evidências próprias.

## Painel da candidata integrada

O pacote da [CI de integração](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/48343402603) do commit `500895ad46272e70ddc1d9a20ab43de3ef221883` teve a integridade conferida. O instalador dessa compilação tinha SHA-256 `01819df642721c8f4e75b9df96ef82f82516024e8585d19561240585f9901c75`. A inspeção mostrou que a primeira abertura ainda exigia configuração e que o cartão de aprovação usava o fim da resposta da IA como sinal de execução.

Nesta revisão, a tela inicial oferece acesso à chave e ao modelo, aos formulários de pesquisa, preparação de blocos e acompanhamento de assinaturas e às rotinas. Cada formulário prepara um pedido editável na conversa. Após a execução, o Assistente mostra o número do bloco e quais alterações foram concluídas ou ficaram pendentes.

A regressão do ZIP usa um perfil descartável, chave fictícia e respostas locais do provedor e da aba do SEI. Abrange gravação da configuração, recarga, preservação do rascunho e lotes completos e parciais. A homologação institucional e a promoção da candidata são etapas posteriores.

## Cancelamento da autorização e resultado após recarregar

O botão **Parar** encerra um pedido que ainda aguarda autorização e libera a conversa sem iniciar alterações no SEI. Após a execução, o Assistente grava o resultado e o histórico necessários para continuar a conversa antes de pedir à IA o texto final. Ao recarregar o painel na mesma sessão, os números dos blocos e as etapas concluídas aparecem de novo, inclusive quando parte de um lote fica pendente.

Os testes instalam o ZIP no Chromium e usam os botões e o armazenamento da extensão. Um cenário cancela antes da autorização e confere que nenhuma alteração foi solicitada. Outros recarregam o painel com a resposta final em espera e conferem o resultado e a continuidade da conversa para lotes completos e parciais. As respostas do SEI e do provedor de IA são simuladas.

## Paginação completa de `#frmBlocoLista` (14/12/2026)

`sei-nucleo/src/dominio/blocos.ts` passou a percorrer todas as páginas de `#frmBlocoLista` (`infraAcaoPaginar('+')` / `hdnInfraPaginaAtual`, a partir da página `0` e com restauração do filtro e da página original da sessão) em `listarBlocos`, `acharBloco`, `mudarBloco` e `criarBloco`. `mudarBloco` envia a ação usando o formulário da página exata onde o bloco foi localizado (incluindo blocos concluídos em páginas seguintes) e lê o conteúdo diretamente sem reentrar na listagem antes de restaurar a sessão; `criarBloco` verifica `exigirDescricaoLivre` e identifica o bloco recém-criado em todas as páginas; páginas travadas sem avanço ou sem `hdnInfraPaginaAtual` falham fechado.

Validação local em Windows (Node 24, sem Python/Chromium local): `tsc --noEmit`, `npm run verificar` e compilação isolada (`SEI_PRO_DIST` + `node --check`) aprovados em `sei-nucleo` (607 verificações + cenários de paginação em `verificar-blocos-assistidos.ts`), `agente-ia` (1.958) e `acoes-lote` (708), com zero alterações em `dist/`. A recompilação completa dos 28 módulos e os testes Chromium MV3 (`validate-essencial.yml`) serão confirmados na CI da PR #34 após o push; a homologação em sessão real de `prefeitura.sei.rio` permanece pendente.
