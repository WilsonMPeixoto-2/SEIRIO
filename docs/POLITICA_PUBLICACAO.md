# Política obrigatória de publicação e sincronização documental do SEIRIO

Vigente desde 07/12/2026 por decisão do responsável. Aplicável a todos os agentes e às quatro branches permanentes. A distribuição e a documentação fazem parte da entrega; não são tarefas opcionais posteriores.

## Fonte de verdade e estados

As releases públicas não rascunho, não pré-release do GitHub, selecionadas separadamente por família de tags Plus e Login, seus manifests, artefatos, digests SHA-256 e CI do commit publicado são a fonte primária. `docs/RELEASES.json`, em master, é o catálogo espelho verificado. Não usar somente /releases/latest (há dois produtos). Login Mobile é produto independente; não propagar números de versões do desktop para ele. Não publicar versão candidata como estável. Separar candidato, CI, integração, publicação, sincronização, teste de campo e aceite. Preservar tags, ZIPs, checksums e registros históricos; nunca reescrever história para trocar números indiscriminadamente.

## Inventário obrigatório e responsáveis por branch

| Superfície | Branch / ambiente | Critério |
| --- | --- | --- |
| README.md principal e READMEs de entrada das branches | master, sei-rio-essencial-1-4, acesso-legivel-1-3, publicacao-sei-rio | Mesmo bloco de versões publicadas, links, evidências; explicitar o propósito da branch |
| essencial/README.md e acesso-legivel/README.md | branches dos produtos | Versão, notas, instalação, fonte exata, dependências, restrições e estado; notas da release sem promessa de disponibilidade futura |
| CREDITOS.md, docs/LICENCA-E-FONTES.md, docs/PRIVACIDADE_SEI_RIO.md | master e linha Plus; demais branches apontam à fonte canônica | Versão, licença, origem, alterações reais de tratamento de dados; não anunciar garantias sem provas |
| docs/continuity/README.md e registro da versão | linha Plus | Estado atual, histórico, testes, hashes, PR, CI, publicação, portal e limitações |
| Manifest, receita, pipeline, FONTE-E-LICENCA.txt, release notes e artefatos | produto correspondente | Identidade e versões coerentes antes do merge; testar e confirmar pacote publicado; nenhuma mudança meramente documental recria tag/ZIP |
| site/index.html, site/privacidade.html, site/README.md | publicacao-sei-rio | Versão, data de lançamento de cada edição em Brasília junto ao botão de download (elemento `time`), nomes, hashes, fonte, descrição, privacidade, CI e limitações; sem alteração visual desnecessária |
| Domínio oficial da Vercel | produção | HTTP 200, paridade dos arquivos HTML publicados com o commit, seis cabeçalhos preservados, links de download da release atual |
| Dossiê de loja | quando aplicável | Estado real; adequações exclusivas da Chrome Web Store estão fora do escopo atual; não afirmar aprovação |
| Avisos em manuais e políticas herdados | todas as branches | Identificar conteúdo original/histórico e apontar para a política e instalação municipais vigentes. |
| Links e referências novas | todos os arquivos afetados | Conferir links para tags, downloads, documentos e âncoras; documentação herdada, planos datados, snapshots e notas de versões anteriores são históricos, não devem ser renumerados |

## Procedimento obrigatório em toda mudança de versão

1. Antes da integração: identificar alteração funcional e de privacidade, preparar notas e documentação candidata, inventariar superfícies atingidas, conferir identidade do manifesto, tag, nomes dos artefatos, fonte e testes. A aprovação da CI do produto não equivale a publicação.
2. Publicar somente pelo pipeline validado do produto. Conferir release, status, SHA do commit, digests e artefatos efetivos. Não publicar candidato nem alterar uma tag existente.
3. No mesmo ciclo de entrega, atualizar catálogo a partir das releases verificadas, renderizar o bloco de versões vigente nos READMEs, atualizar textos técnicos e de privacidade nas branches permanentes, sincronizar site e deploy Vercel. Fazer PRs com validações proporcionais e respeitar a propriedade de branches. Não disparar publicação de versão executável por edição documental; caso pipeline rode, preservar os ativos da release existente.
4. Conferir os arquivos servidos e links/digests, comparar com GitHub e registrar PRs, commits, CI, deploy, pendências e limitações. Executar `python3 scripts/check_documentation.py --published` em master (ou workflow Verificar sincronizacao documental). Se falhar, não declarar entrega encerrada; corrigir o desvio e executar novamente.
5. Concluir apenas quando o pacote e todas as superfícies vigentes estiverem comprovadamente sincronizados. Se a integração/deploy não for possível, declarar bloqueio específico; manter a versão publicada anterior nos canais ainda não atualizados e registrar divergência.

## Automação e limites

O verificador é somente leitura: valida metadados e bloco dos READMEs, referências atuais, digests, política de privacidade e paridade do HTML no domínio público. O modo local valida catálogo/README e executa provas negativas; o modo publicado confronta GitHub e Vercel. O workflow roda em PR/push de master, manualmente, por publicação externa de release, após a conclusão dos pipelines de produto nas branches estáveis (workflow_run) e por agenda. Manter os nomes dos workflows de produto estáveis e, se mudarem, atualizar o gatilho nesta mesma entrega. Releases criadas por GITHUB_TOKEN podem não disparar evento de release; a conferência pós-pipeline e a agenda independem desse evento. Executar novamente após cada sincronização para comprovar o fechamento. A verificação global é gate de conclusão documental, não autorização para deploy ou merge de código. Sem credenciais novas nem escrita automática entre branches; o operador executa as PRs e deploys autorizados e registra evidência. Regras de branch, política e CI complementam-se; nenhum check isolado demonstra cobertura semântica de todos os documentos. Ajustar o inventário ao criar uma nova superfície.
