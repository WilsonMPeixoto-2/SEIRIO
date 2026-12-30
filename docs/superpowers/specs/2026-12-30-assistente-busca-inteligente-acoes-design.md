# Design — SEIRIO Plus 1.5.15: Busca Inteligente por Metadados, Descoberta de Entidades e Ações Práticas Verificadas

**Status:** Pronto para aprovação do usuário (revisão técnica concluída)  
**Data:** 30/12/2026  
**Versão-alvo:** SEIRIO Plus `1.5.15` (manifesto Chrome `3.9.5.27`, sobre base `1.5.14` / `7496e38`)  
**Escopo preservado:** Zero novas permissões no `manifest.json`; `SEIRIO Login 1.3.3` inalterado; todas as melhorias da `1.5.14` (tema WCAG AA claro/escuro/auto, atalho no topo do SEI, 4 modelos 4ª CRE/GAD, popover `Modelos`, configurações em 2 níveis) preservadas integralmente.

---

## 1. Intenção e Por Quê

Na rotina da **4ª CRE/GAD (SME-RJ)**, você lida com centenas de processos no SEI.Rio (prestações de contas PDDE/SDP, convênios de creches parceiras, contratos como Comlurb/limpeza, baixa patrimonial, gestão por Região Administrativa como `R.A 31`, etc.).

Hoje, na `1.5.14`, o Assistente de IA já tem ferramentas de escrita para blocos, documentos, marcadores e atribuições, mas **trava ou falha na prática** quando acionado em linguagem natural por três lacunas concretas no código:

1. **Pesquisa restrita no SEI e na caixa:**
   - `sei-nucleo/src/dominio/pesquisa.ts` (`pesquisar`) não preenche vários filtros oficiais já existentes no formulário `#frmPesquisaProtocolo` do SEI: **unidade/setor** (`hdnIdUnidade`), **contato/interessado/remetente/destinatário** (`hdnIdContato` + checkboxes), **assunto** (`hdnIdAssunto`), **assinante** (`hdnIdAssinante`), **usuário gerador** (`hdnIdUsuarioGerador1`), **observação da unidade** (`txtObservacaoPesquisa`), **protocolo** (`txtProtocoloPesquisa`) e **nome na árvore** (`txtNomeArvoreDocumentoPesquisa`).
   - `processos_listar` em `agente-ia/src/tools/sei.ts` busca apenas a frase inteira contígua (`includes(norm(filtro))`), falhando com palavras fora de ordem, preposições (`"pdde da 4ª cre da R.A 31"`), códigos escolares (`04.31.xxx`) ou erros leves de digitação (`"conlurb"` vs `"comlurb"`).
2. **Falta de descoberta de setores, pessoas e abertura segura:**
   - Não existe ferramenta para consultar **setores/unidades**, **contatos/interessados**, **assinantes**, **assuntos** ou **usuários geradores** usando os autocompletares oficiais do SEI.
   - `sei_opcoes` (usado para listar `usuarios` da unidade e `marcadores`) exige um `processo` de referência; se você estiver na caixa sem processo aberto, o Assistente não consegue descobrir `"wilson"` nem os marcadores antes de agir.
   - Não existe ferramenta de navegação segura (`sei_abrir`) para abrir um documento ou processo localizado/criado quando ele não está na tela atual.
3. **Confiabilidade ainda pendente no rascunho PR #86:**
   - O rascunho [PR #86](https://github.com/WilsonMPeixoto-2/SEIRIO/pull/86) (`evolucao/assistente-confiavel-2026-12-28`, feito sobre a `1.5.13`) implementou proteções essenciais — leitura real da cobertura da caixa (`completa`/`filtro`), conferência de mudança de unidade antes e depois de cada ação com trava pós-aprovação, isolamento de histórico por sessão (SHA-256), separação visual do estado do SEI vs. modelo, teste sintético de conexão do provedor e formulário de blocos distinguindo *"Sem IA"* vs *"Com IA"* — mas ainda não foi consolidado na linha principal.

A **1.5.15** resolve esses três pontos juntos e comprova, em testes automatizados ponta a ponta (unitários + extensão instalada no Chromium MV3), que todas as ações práticas solicitadas funcionam com segurança e controle humano.

---

## 2. Objetivos, Não-Objetivos e Anti-Objetivos

### Objetivos
1. **Consolidar o PR #86 sobre a `1.5.14`**, preservando 100% da interface `1.5.14` e 100% das proteções de confiabilidade do PR #86.
2. **Expandir a pesquisa nativa do SEI (`sei-nucleo/src/dominio/pesquisa.ts`)** para preencher todos os filtros oficiais do `#frmPesquisaProtocolo`, tratando corretamente `chkSinConsiderarDocumentos`, os parâmetros específicos de cada autocompletar e o redirecionamento de resultado único sem marcar processos não lidos como abertos.
3. **Criar ferramenta de descoberta de entidades (`sei_buscar_referencias`)** para setores/unidades (geral, envio e bloco), contatos/interessados, assinantes, assuntos e usuários geradores; e tornar `processo` **opcional** em `sei_opcoes`.
4. **Implementar busca híbrida inteligente (`processos_buscar_inteligente`) + índice local passivo leve (`indice-metadados.ts`) + `processos_listar` multi-termo + apelidos de busca (automáticos + editáveis):**
   - Unificar 5 fontes: Caixa ao vivo, Favoritos locais, Histórico local (quando habilitado), Índice local passivo (somente metadados confirmados não sigilosos) e Pesquisa ao vivo no SEI.
   - Aceitar linguagem natural com múltiplos metadados, erro leve de digitação (`conlurb` ↔ `comlurb`), ano/período (`2025`), padrões automáticos da SME (`4ª CRE` ↔ `E/4a.CRE`, `R.A 31` ↔ `04.31.xxx`) e uma lista opcional de **Apelidos de busca** em *Opções avançadas* das Configurações.
   - Devolver proveniência transparente (`fontes`, `na_caixa`, `motivos_correspondencia`, `cobertura`, `estado_leitura`).
5. **Adicionar abertura segura (`sei_abrir`) e corrigir `alvoParaMostrar`:**
   - Documento do processo **já aberto na aba**: atualiza/abre no visualizador da mesma tela sem recarregar a página.
   - **Outro processo** (ou quando pedido em nova aba): abre em **nova aba** via `chrome.tabs.create` a partir do painel da extensão (usando exclusivamente URL assinada do SEI, sem bloqueador de pop-up e sem derrubar a conexão com a aba atual).
6. **Validar ponta a ponta as 7 jornadas práticas** descritas na Seção 6 e fornecer roteiro seguro de homologação real no SEI.Rio.

### Não-Objetivos
- Não criar servidor externo, banco em nuvem, embeddings remotos ou crawler em segundo plano percorrendo processos sem pedido do usuário.
- Não adicionar novas permissões ao `manifest.json` nem alterar o `SEIRIO Login 1.3.3`.
- Não indexar, armazenar ou abrir processos/documentos sigilosos (`nivel === "sigiloso"` ou `sigiloAConfirmar`) nem armazenar trechos de conteúdo de documentos no índice local.
- Não automatizar assinatura digital, tramitação ou qualquer escrita sem cartão de aprovação humana explícito.
- Não alterar a estética geral do SEI nem regredir o visual `1.5.14` do painel do Assistente.

### Anti-Objetivos (critérios de falha inaceitáveis)
- **Escrita em lote no alvo errado por match aproximado ou caixa parcial:** correspondências aproximadas (erro de grafia ou apelido) ou leituras parciais da caixa (`caixa.completa === false`) jamais podem disparar escrita silenciosa; o Assistente deve evidenciar protocolos, especificações, motivos e, havendo ambiguidade ou filtro ativo na caixa, confirmar antes de propor o lote.
- **Marcar processos não lidos como abertos ou tocar em sigilosos durante a busca:** a pesquisa nunca chama `processo.consultar` nem `sei.arvore()` automaticamente sobre resultados de busca não visitados.
- **Sobrecarga ao SEI.Rio:** zero varredura em background; teto rígido de requisições por consulta respeitando `AbortSignal`.
- **Quebra de sessão (`infra_hash`):** nenhuma URL `controlador.php` ou `controlador_ajax.php` montada manualmente — sempre colhida da página/formulário ou de `sei.localizar()`.
- **Vazamento de privacidade ou injeção de prompt:** todos os nomes de pessoas passam por `ctx.pessoasVistas(...)` e todos os textos livres passam por `varrerCamposLivres(...)`; nem o índice local nem os apelidos vão para `chrome.storage.sync` ou backups exportados.

---

## 3. Abordagens Consideradas

| Abordagem | Descrição | Prós | Contras | Decisão |
| --- | --- | --- | --- | --- |
| **A. Busca apenas ao vivo no SEI** | Expandir `#frmPesquisaProtocolo` + autocompletares + filtro na caixa sem índice local. | Mais simples; zero armazenamento local adicional. | Não cruza marcadores/anotações fora da caixa; não tolera erros de grafia (`conlurb`) em buscas no órgão; exige consultar metadados repetidamente para processos já vistos. | Descartada |
| **B. Indexador/crawler ativo em segundo plano** | Percorrer automaticamente todos os processos e árvores em background para montar índice completo. | Busca instantânea com cobertura total. | Carga pesada no servidor institucional do SEI.Rio e risco de lentidão/bloqueio; viola o compromisso de zero tráfego silencioso. | Descartada |
| **C. Arquitetura Híbrida Passiva + Multi-Metadados ao Vivo + Consolidação PR #86** | Expor todos os filtros oficiais do SEI + descoberta de entidades + fusão tolerante a grafia e apelidos sobre Caixa ao vivo, Favoritos, Histórico, Índice local passivo (alimentado só durante o uso normal) e Pesquisa ao vivo + base confiável do PR #86. | Busca rápida e flexível (`conlurb`, `R.A 31`, `2025`, escolas) sem carga em background; 100% local e sem sigilosos; complementa com pesquisa ao vivo no órgão para processos ainda não visitados. | O índice local cresce gradualmente conforme o uso (mitigado por já cruzar imediatamente Caixa + Favoritos + Histórico + Pesquisa ao vivo no SEI). | **Escolhida pelo usuário (30/12/2026)** |

---

## 4. Arquitetura e Especificação Técnica

### 4.1. Consolidação da Base Confiável (PR #86 sobre `1.5.14`)
*(Decisão de engenharia: integrar o PR #86 primeiro em commit dedicado na branch da `1.5.15`, antes das novas ferramentas.)*

- Incorporar os 4 commits do rascunho `evolucao/assistente-confiavel-2026-12-28` sobre `sei-rio-essencial-1-4` (`7496e38`):
  - `sei-nucleo/src/dominio/caixa.ts`: retorno `{ total, processos, completa, filtro }` com detecção de filtro ativo na caixa (`filtroAtivoNaCaixa`), deduplicação de paginação e `presente`.
  - `favoritos/src/pagina/main.ts`: só usa a caixa como trava de presença quando `completa === true`.
  - `agente-ia/src/motor/motor.ts`, `resultado-plano.ts`, `teste-conexao.ts`, `tools.ts`, `prompt.ts`: confirmação de escopo/unidade (`iniciarEscopo`/`conferirEscopo`) antes e depois das chamadas (com `cacheCaixa` estritamente intra-turno, zerado a cada nova mensagem do usuário), trava pós-aprovação caso a unidade mude, `escopoDoHistorico` via SHA-256 sem PII, `tarefaLocal` e `testarConexaoProvedor` sintético.
  - `agente-ia/src/painel/atalhos-locais.ts`, `tarefas-guiadas.ts`, `main.ts`, `agente.css`: estados separados SEI vs. modelo, consulta direta da caixa e formulário de blocos distinguindo *"Informar números SEI (sem IA)"* e *"Pesquisar com IA"*.
- **Conciliação com a UX `1.5.14`:**
  - `agente-ia/src/painel/main.ts`: preservar `filaPreferencias`, `tema`, `modelos-ui`, `config-ui` (*Essencial* + *Opções avançadas*); integrar o botão de teste sintético do provedor no grupo *Chave e modelo* das configurações, mantendo a tela inicial limpa com os 4 modelos 4ª CRE/GAD.
  - `agente-ia/estatico/agente.css`: aplicar exclusivamente tokens semânticos (`var(--bg)`, `var(--superficie)`, `var(--ink)`, `var(--borda-controle)`) em qualquer componente vindo do PR #86 — zero cores literais, garantindo WCAG AA/1.4.11 nos modos claro e escuro.
  - `agente-ia/src/ponte/aba.ts`: preservar o atalho `#seiRioAssistenteTopo` da `1.5.14` junto com as garantias de escopo do PR #86.
  - `essencial/build-exclusions.json`: atualizar o SHA-256 exato do `sei-nucleo.js` recompilado após a soma das mudanças do `sei-nucleo`, mantendo todos os gates de paridade intactos.

### 4.2. Expansão de `sei-nucleo`: Pesquisa Multi-Metadados, Referências e Abertura Assinada

#### A. `sei-nucleo/src/sei.ts` — `complemento` em `ajax()` e `linkTela` em `Localizado`
*(Decisão técnica pós-revisão: necessária para suportar `usuario_auto_completar_sigla` e `sei_abrir` sem montar URLs.)*
- `sei.ajax(...)` preserva atributo opcional `complemento?: string` nos itens XML `<item id="..." descricao="..." complemento="...">` (mantendo `texto: descricao ?? complemento ?? ""` totalmente retrocompatível). Isso permite que `usuario_auto_completar_sigla` exponha o login (`complemento`, ex.: `pedro.soares`) além do nome (`descricao`).
- `Localizado` expõe `linkTela: string` (`pagina.url`, a URL oficial `procedimento_trabalhar` assinada devolvida pelo SEI ao localizar uma referência).

#### B. `sei-nucleo/src/dominio/pesquisa.ts` — Filtros completos de `#frmPesquisaProtocolo`
Expandir `CriteriosPesquisa` (100% retrocompatível — novos campos opcionais):
```ts
export type PapelContatoPesquisa = "interessado" | "remetente" | "destinatario";

export interface CriteriosPesquisa {
  texto?: string;
  em?: "processos" | "documentos";
  especificacao?: string;
  observacao?: string;              // txtObservacaoPesquisa
  protocolo?: string;               // txtProtocoloPesquisa
  nomeArvore?: string;              // txtNomeArvoreDocumentoPesquisa
  tipoProcesso?: string;            // selTipoProcedimentoPesquisa
  tipoDocumento?: string;           // selSeriePesquisa
  numeroDocumento?: string;         // txtNumeroDocumentoPesquisa
  unidade?: string;                 // sigla/nome -> resolvido via unidade_auto_completar_todas -> hdnIdUnidade
  unidadeId?: string;               // id explícito -> hdnIdUnidade
  contato?: string;                 // nome -> resolvido via contato_auto_completar_pesquisa -> hdnIdContato
  contatoId?: string;               // id explícito -> hdnIdContato
  papeisContato?: PapelContatoPesquisa[]; // chkSinInteressado / chkSinRemetente / chkSinDestinatario (padrão: todos os 3)
  assunto?: string;                 // termo -> resolvido via assunto_auto_completar_RI1223 -> hdnIdAssunto
  assuntoId?: string;               // id explícito -> hdnIdAssunto
  assinante?: string;               // nome -> resolvido via contato_auto_completar_usuario_pesquisa -> hdnIdAssinante
  assinanteId?: string;             // id explícito -> hdnIdAssinante
  usuarioGerador?: string;          // login/sigla -> resolvido via usuario_auto_completar_sigla -> hdnIdUsuarioGerador1
  usuarioGeradorId?: string;        // id explícito -> hdnIdUsuarioGerador1
  dataInicio?: string;              // dd/mm/aaaa
  dataFim?: string;                 // dd/mm/aaaa
  tipoData?: "inclusao" | "geracao";// selData (se presente no formulário; opcional)
  limite?: number;
  inicio?: number;
  tramitadoNaUnidade?: boolean;
}
```
Regras técnicas validadas contra o HTML real de `#frmPesquisaProtocolo` (`sei-nucleo/tests/fixtures/sei41/p_pesquisa_interessado_p1.html` e `pesquisa_resultado.html`):
- **Validação de critério mínimo:** aceita qualquer critério substantivo informado (incluindo `unidade`/`unidadeId`, `contato`/`contatoId`, `assunto`/`assuntoId`, `assinante`/`assinanteId`, `usuarioGerador`/`usuarioGeradorId`, `observacao`, `protocolo`, `nomeArvore`).
- **Campos de documento em pesquisa de processos (`tratarCamposDocumento`):** quando `em !== "documentos"` (`rdoPesquisarEm = "P"`) e houver critério de documento (`texto`, `assinante`/`assinanteId`, `tipoDocumento` ou `numeroDocumento`), marcar automaticamente `chkSinConsiderarDocumentos: "S"` (além de `chkSinDocumentosGerados: "S"` e `chkSinDocumentosRecebidos: "S"` quando presentes no formulário).
- **Resolução de entidades via autocompletares oficiais (com parâmetros exatos de `prepararExecucao`):**
  - `hdnIdContato` (`contato_auto_completar_pesquisa`): `palavras_pesquisa`, `retorno_multiplo=1`.
  - `hdnIdAssinante` (`contato_auto_completar_usuario_pesquisa`): `palavras_pesquisa`, `sin_usuario_interno=S`, `sin_usuario_externo=S`, `retorno_multiplo=1`.
  - `hdnIdAssunto` (`assunto_auto_completar_RI1223`): `palavras_pesquisa`.
  - `hdnIdUnidade` (`unidade_auto_completar_todas`): `palavras_pesquisa`, `id_orgao=<orgãos selecionados em selOrgaoPesquisa ou "">`.
  - `hdnIdUsuarioGerador1` (`usuario_auto_completar_sigla`): `palavras_pesquisa`, `inativos=1`; preenche `txtUsuarioGerador1` com `complemento || texto`.
  - Sempre respeitar `valorCodificadoNoAutoCompletar(form.pagina.html, hdnId)` (evitando dupla codificação quando a tela não usa `encodeURIComponent`).
  - Se houver 0 correspondências ou múltiplos candidatos sem match exato, lançar `ErroSei("ARGUMENTO_INVALIDO", ...)` listando os candidatos (nunca escolher silenciosamente).
- **Redirecionamento de resultado único (`acao === "procedimento_trabalhar"`):** *(decisão técnica pós-revisão)* parar de chamar `sei.arvore()` neste desvio — extrair o `protocolo` de `<title>` e `id_procedimento` da URL (idêntico a `pesquisarProcessosDoInteressado`). Assim, uma busca com 1 resultado **nunca marca um processo não lido como aberto** e **nunca acessa árvore de processo sigiloso**.
- Respeitar `sinal?: AbortSignal` em todas as etapas.

#### C. `sei-nucleo/src/dominio/referencias.ts` (novo módulo) — Descoberta de Entidades
Consulta somente leitura aos autocompletares oficiais do SEI:
```ts
export type TipoReferenciaSei =
  | "unidades"            // #frmPesquisaProtocolo -> hdnIdUnidade (unidade_auto_completar_todas)
  | "unidades_envio"      // procedimento_enviar -> hdnIdUnidade (unidade_auto_completar_envio_processo)
  | "unidades_bloco"      // bloco_assinatura_cadastrar -> hdnIdUnidade (unidade_auto_completar_outras)
  | "contatos"            // #frmPesquisaProtocolo -> hdnIdContato (contato_auto_completar_pesquisa)
  | "assinantes"          // #frmPesquisaProtocolo -> hdnIdAssinante (contato_auto_completar_usuario_pesquisa)
  | "assuntos"            // #frmPesquisaProtocolo -> hdnIdAssunto (assunto_auto_completar_RI1223)
  | "usuarios_geradores"; // #frmPesquisaProtocolo -> hdnIdUsuarioGerador1 (usuario_auto_completar_sigla)

export interface ReferenciaSei {
  id: string;
  texto: string;
  sigla?: string;
  descricao?: string;
  complemento?: string;
}
```
- `unidades`, `contatos`, `assinantes`, `assuntos`, `usuarios_geradores` funcionam **sem nenhum processo aberto** (via `sei.linkMenu("protocolo_pesquisar")`).
- `unidades_bloco` funciona **sem nenhum processo aberto** (via `bloco_assinatura_listar` → `bloco_assinatura_cadastrar`).
- `unidades_envio` usa o processo de referência (ou o primeiro processo não sigiloso da caixa; fallback controlado para `unidades` sinalizando `origem: "pesquisa_geral"` se a caixa estiver vazia).
- Em consultas compostas que retornem `0` itens (ex.: `"gerencia administracao 4 cre"` ou `"conlurb"`), tenta automaticamente até 2 subtermos mais distintivos (teto total de 3 chamadas AJAX) e ranqueia localmente por distância de edição leve.

#### D. `sei-nucleo/src/dominio/opcoes.ts` — `processo` opcional
- `listarOpcoes(sei, lista, refProcesso?: string, o?)`: quando `refProcesso` for omitido/vazio, resolve automaticamente (1) o processo aberto na tela atual (se não sigiloso) ou (2) o primeiro processo não sigiloso de `listarCaixa(sei, { limite: 20 })`.

### 4.3. Índice Local Passivo e Apelidos de Busca (`agente-ia/src/painel/indice-metadados.ts` e `apelidos-busca.ts`)

#### A. Índice Local Passivo (`indice-metadados.ts`)
*(Decisão técnica pós-revisão: regra rígida de não indexar resultados não confirmados da pesquisa nem trechos de documentos.)*
- **Chave:** `agenteIA_indice_metadados` em `chrome.storage.local` (jamais em `chrome.storage.sync`, jamais incluída em `espelho.ts` ou exportação `arquivo/`).
- **Escopo isolado:** mapa indexado por `escopoHash` (SHA-256 de `host|login|unidade`, via `seguranca/hash.ts` do PR #86).
- **Fontes permitidas para gravação (100% passivas, zero tráfego extra):** **apenas** `caixa.listar`, `processo.consultar` e `processo.arvore` — fontes onde o nível de acesso (`publico` / `restrito` / `sigiloso`) é conhecido com certeza.
  - **Resultados de `pesquisar` NÃO entram no índice local** enquanto o processo não tiver sido confirmado como não sigiloso por uma das três fontes acima (mesma salvaguarda `sigiloAConfirmar` já usada em `favoritos`).
  - **Nunca armazena `trecho` (snippet) nem corpo de documentos.** Em `documentosResumo` guarda apenas `{ numero, titulo, unidade?, data? }` (máx. 40 docs/processo, título <= 120 chars, excluindo documentos com `nivel === "sigiloso"` ou `nivel === "restrito"` sem confirmação).
- **Regra estrita anti-sigiloso:** qualquer processo com `sigiloso === true`, `nivel === "sigiloso"` ou `sigiloAConfirmar === true` é rejeitado na entrada; se um protocolo já indexado passar a constar como sigiloso, é removido imediatamente do índice.
- **Limite:** até **1.500 processos por escopo** (descarte LRU por `atualizadoEm`); falhas de quota nunca derrubam a operação principal.
- **Controle nas Configurações (*Opções avançadas*):** contador discreto (`N processos indexados neste navegador`) + botão **"Limpar índice local de busca"**.

#### B. Apelidos de Busca — Automáticos + Personalizáveis (*Escolha aprovada pelo usuário: Opção 1*)
1. **Padrões automáticos determinísticos da SME-RJ (ativos por padrão, transparentes):**
   - `(\d{1,2})[ªa°]?\s*cre` → expande `E/${n}a.CRE`, `${n}a CRE`, `${n}ª CRE` e prefixo escolar `0${n}.` (quando combinado com escola/RA).
   - `(?:r\.?\s*a\.?\s*|(\d{1,2})[ªa°]?\s*r\.?\s*a\.?)\s*(\d{1,2})` (ex.: `"R.A 31"`, `"RA 31"`, `"31ª RA"`) → expande `"ra 31"`, `"r.a 31"`, `"31a ra"` e padrão de código escolar `\b0?\d\.31\.\d{3}\b` (ou `04.31.` quando combinado com 4ª CRE).
2. **Lista opcional de "Apelidos de busca" em *Opções avançadas* das Configurações:**
   - Campo de texto simples (uma regra por linha no formato `apelido = termo 1, termo 2, ...`, com exemplo discreto de uso: `RA 31 = 04.31., E.M. Plínio Casado, CIEP Elis Regina`).
   - Armazenada somente em `chrome.storage.local` (chave `agenteIA_apelidos_busca`, escopada por `escopoHash`; nunca sincronizada na nuvem).
   - Limites seguros: até 100 regras, máx. 20 equivalências por regra, comparação estritamente literal normalizada (NFD/minúsculas — zero regex digitada pelo usuário).
   - **Transparência obrigatória:** toda correspondência originada por padrão automático ou apelido personalizado aparece em `motivos_correspondencia` (ex.: `apelido "RA 31" → "04.31.803"`) e marca `aproximada: true` quando não houve match literal do termo original.

### 4.4. Motor de Busca Híbrida e Novas Tools (`agente-ia/src/tools/busca-inteligente.ts` e `sei.ts`)

#### A. Normalização, Tokenização e Tolerância a Grafia
- **Normalização:** NFD sem acentos, minúsculas, preservando números de protocolo/código (`04.31.803`, `2025`, `000704.010786/2026-93`).
- **Stopwords ignoradas fora de aspas:** `"a", "as", "o", "os", "de", "da", "do", "das", "dos", "e", "em", "no", "na", "nos", "nas", "para", "por", "com", "sem", "um", "uma", "processo", "processos", "documento", "documentos", "ano"`.
- **Ano automático:** tokens `2015..2039` são interpretados como filtro de ano (casando contra `data`, `/YYYY-` no protocolo, e alimentando `01/01/YYYY`–`31/12/YYYY` na pesquisa ao vivo quando `data_inicio`/`data_fim` não forem explícitos).
- **Distância de edição (Damerau-Levenshtein):**
  - `< 5` chars: apenas match exato ou prefixo (protege siglas curtas `PDDE`, `SDP`, `GAD`, `CRE`, `RA`).
  - `5..7` chars: distância `<= 1` (ex.: `"conlurb"` ↔ `"comlurb"`).
  - `>= 8` chars: distância `<= 2` (ex.: `"patrimono"` ↔ `"patrimonio"`).
  - Todo match com distância `> 0` é sinalizado com `aproximada: true` e par explícito em `motivos_correspondencia` (`"conlurb ≈ comlurb"`).

#### B. Nova Tool: `processos_buscar_inteligente`
```ts
nome: "processos_buscar_inteligente"
parametros: {
  "consulta?": string,
  "em?": "processos" | "documentos",           // padrão: "processos"
  "escopo?": "caixa" | "local" | "orgao" | "hibrido", // padrão: "hibrido"
  "interessado?": string,
  "unidade?": string,
  "assunto?": string,
  "assinante?": string,
  "usuario_gerador?": string,
  "tipo_processo?": string,
  "tipo_documento?": string,
  "marcador?": string,
  "atribuido_a?": string,
  "observacao?": string,
  "ano?": number,
  "data_inicio?": string,
  "data_fim?": string,
  "tramitado_na_unidade?": boolean,
  "apenas_na_caixa?": boolean,
  "com_trecho?": boolean,                      // padrão: false; se true, exige ctx.consentirRestrito(...)
  "limite?": number,                           // padrão: 25, máx: 100
}
```
Fluxo e invariantes de segurança (pós-revisão):
1. **Camada local (instantânea, quando `escopo !== "orgao"`):**
   - **Caixa da unidade ao vivo** (`caixa.listar`): segue estritamente o PR #86 — **sempre relida a cada nova mensagem do usuário** (cache apenas intra-turno via `iniciarEscopo()`). Se `caixa.completa === false`, devolve `estado_leitura: "parcial"` + `cobertura.caixa.filtro_ativo` para que o Assistente avise o usuário e não execute lote silencioso sobre caixa filtrada.
   - **Favoritos locais** (`RepositorioFavoritos`, omitindo sigilosos e `sigiloAConfirmar`).
   - **Histórico local** (`RepositorioHistorico`, omitindo sigilosos) — **respeitando `lerOpcaoLegada("historicoproc")`**: se o usuário desativou o histórico nas opções do SEI.Rio, esta fonte é pulada completamente.
   - **Índice local passivo** (`agenteIA_indice_metadados` do escopo atual) + **Apelidos de busca** (`agenteIA_apelidos_busca` + padrões SME-RJ).
   - Funde registros pelo `protocolo` (enriquecendo itens da caixa com `interessados`/`assuntos`/`unidades`/`documentosResumo` já conhecidos localmente, **sem** fazer novas requisições ao SEI para enriquecer resultados).
2. **Camada ao vivo no órgão (`#frmPesquisaProtocolo`, quando `escopo` é `"orgao"` ou `"hibrido"` e `apenas_na_caixa !== true`):**
   - Resolve `unidade`, `interessado`, `assunto`, `assinante` e `usuario_gerador` via `buscarReferencias` (teto de 3 chamadas AJAX); ambiguidades retornam em `entidades_ambiguas` sem travar a camada local.
   - Executa `pesquisar` com os filtros resolvidos + `ano`/`data_inicio`/`data_fim` + termos limpos (sem stopwords nem tokens já convertidos em filtros estruturados).
   - **Fallback controlado (máx. 1–2 consultas extras):** se a consulta estruturada retornar `0` hits e houver termo com correção via contato/referência/apelido (ex.: `"conlurb"` corrigido para `"COMLURB"` ou apelido expandido), executa consulta ampliada com o nome oficial encontrado, registrando cada consulta em `cobertura.pesquisa_sei`.
   - Se `com_trecho: true`, exige `ctx.consentirRestrito(...)` antes de incluir trechos de documentos/pesquisa.
3. **Privacidade e resposta auditável:**
   - Mantém `sei-nucleo/src/privacidade/anonimizar.ts` (`Pseudonimos`) **inalterado** *(decisão técnica pós-revisão: evita efeitos colaterais na anonimização validada)*.
   - Registra nomes completos de pessoas (`interessados`, `assinantes`, `usuarioNome`, e o nome após `" - "` em `usuarios`) em `ctx.pessoasVistas(...)` e passa todo texto livre por `varrerCamposLivres(...)`. Nomes institucionais (`COMLURB`, `E.M. ...`) e logins/primeiros nomes isolados (`wilson`) continuam legíveis para correspondência e explicação.

#### C. Melhoria retrocompatível em `processos_listar`
- Mantém 100% dos parâmetros existentes e acrescenta filtros opcionais `marcador?` e `anotacao?`.
- Evolui `filtro` para matching multi-termo normalizado (AND entre tokens, tolerância leve a grafia e apelidos) + cruzamento passivo com `interessados`/`assuntos` já presentes no histórico/índice local quando disponíveis.

#### D. `sei_buscar_referencias`, `sei_opcoes` e `sei_abrir`
1. **`sei_buscar_referencias`** (`efeito: "leitura"`):
   - Parâmetros: `tipo` (`"unidades" | "unidades_envio" | "unidades_bloco" | "contatos" | "assinantes" | "assuntos" | "usuarios_geradores"`), `termo`, `processo?`, `limite?` (padrão 15, máx. 30).
   - Aplica `ctx.pessoasVistas(...)` aos nomes de pessoas em `contatos`, `assinantes` e `usuarios_geradores` (mantendo logins/siglas utilizáveis) e `varrerCamposLivres(...)`.
2. **`sei_opcoes`** (`efeito: "leitura"`, aprimorada):
   - `processo` passa a ser **opcional** (`"processo?"`).
   - Em `lista: "usuarios"` (`"login - Nome Completo"`), registra a parte do nome completo após `" - "` em `ctx.pessoasVistas(...)` para proteger nomes completos enquanto o login (ex.: `wilson.peixoto`) continua localizável pelo Assistente e reidratável ao gravar no SEI.
3. **`sei_abrir`** (`efeito: "leitura"`) + correção em `alvoParaMostrar`:
   *(Decisão técnica pós-revisão: resolve bloqueador de pop-ups do Chrome e preserva a porta ativa do PR #86.)*
   - **Correção em `alvoParaMostrar` (`operacoes.ts` + `aba.ts`):** só recarrega árvore e abre no visualizador após `documento_criar` / `documento_editar` quando o processo-alvo **coincidir** com o processo atualmente aberto na aba (`id_procedimento` / protocolo atual). Nunca recarrega a árvore de outro processo por engano.
   - **Comportamento de `sei_abrir({ processo?, documento?, nova_aba? })`:**
     - Sempre valida via `operacoes.ts` que o processo/documento **não é sigiloso** antes de abrir (recusa sigilosos com mensagem clara).
     - **Mesmo processo já aberto na aba (`nova_aba !== true`):** abre o documento in-place via `recarregarArvore` (se recém-criado) + `abrirNoVisualizador` — zero recarga de página, zero perda da tela atual.
     - **Outro processo (ou `nova_aba: true`):** `operacoes.ts` devolve apenas a URL oficial assinada (`linkTela`, de `sei.localizar()`), e o **painel da extensão (`html/agente.html`)** abre a aba via **`chrome.tabs.create({ url: linkTela })`** — exige **zero novas permissões** no `manifest.json`, não sofre bloqueio de pop-ups do Chrome e mantém a aba atual da caixa e a porta de conexão (`conferirEscopo` do PR #86) intactas!

### 4.5. Atualização do Prompt do Sistema (`agente-ia/src/motor/prompt.ts`)
Instruções curtas e objetivas:
- Usar `processos_buscar_inteligente` para pesquisas em linguagem natural por múltiplos metadados (tema, escola, pessoa, setor, ano, marcador, R.A.); `processos_listar` para listagens diretas da caixa; `documentos_pesquisar_variantes` para busca textual no conteúdo de documentos.
- Antes de criar/disponibilizar bloco ou tramitar para um setor, usar `sei_buscar_referencias` (`unidades_bloco` / `unidades_envio`); havendo mais de um setor possível, usar `perguntar`. Antes de atribuir ou marcar, usar `sei_opcoes` (`usuarios` / `marcadores`, agora sem exigir processo aberto).
- Em lotes vindos de busca com `aproximada: true` ou `estado_leitura: "parcial"` (filtro ativo na caixa), avisar explicitamente e confirmar com `perguntar` antes de propor o plano em lote; sempre agrupar a escrita em uma única chamada (`processo_atribuir`, `processo_marcador`, `blocos_criar_lote`) sob o cartão de aprovação humana.
- Ao redigir e abrir um documento: usar `skill_ler("redacao-oficial")`, `documento_criar` + `documento_estilos` + `documento_editar`; se o documento foi criado em outro processo (ou o usuário pediu para abrir), chamar `sei_abrir`.

---

## 5. Impacto em Arquivos e Módulos

| Módulo | Arquivos novos / modificados | Papel |
| --- | --- | --- |
| `sei-nucleo` | `src/dominio/caixa.ts`, `src/sessao/erros.ts` (PR #86) | Cobertura real da caixa (`completa`/`filtro`) |
| `sei-nucleo` | `src/sei.ts` | `complemento` opcional em `ajax()` e `linkTela` assinado em `Localizado` |
| `sei-nucleo` | `src/dominio/pesquisa.ts` | Filtros completos de `#frmPesquisaProtocolo`, `chkSinConsiderarDocumentos`, redirect único sem `arvore()` |
| `sei-nucleo` | `src/dominio/referencias.ts` *(novo)* | Autocompletares oficiais (unidades, contatos, assinantes, assuntos, usuários) com `prepararExecucao` fiel |
| `sei-nucleo` | `src/dominio/opcoes.ts`, `src/index.ts` | `processo` opcional em `listarOpcoes`; exports públicos |
| `favoritos` | `src/pagina/main.ts` (PR #86) | Trava da caixa só quando cobertura integral |
| `agente-ia` | `src/motor/motor.ts`, `prompt.ts`, `resultado-plano.ts`, `teste-conexao.ts`, `tools.ts` | PR #86 (`iniciarEscopo`/`conferirEscopo`, `cacheCaixa` intra-turno) + regras de busca/referências/lotes/abertura |
| `agente-ia` | `src/painel/indice-metadados.ts` *(novo)*, `src/painel/apelidos-busca.ts` *(novo)* | Índice local passivo (sem sigilosos/trechos) + apelidos automáticos e personalizáveis |
| `agente-ia` | `src/painel/atalhos-locais.ts` *(PR #86)*, `tarefas-guiadas.ts`, `main.ts`, `config-ui.ts`, `agente.css` | Integração PR #86 + limpeza do índice e editor de *Apelidos de busca* em *Opções avançadas* + `chrome.tabs.create` para `sei_abrir` |
| `agente-ia` | `src/ponte/operacoes.ts`, `src/ponte/aba.ts`, `src/ponte/cliente.ts` | `referencias.buscar`, `sei.abrir` (retorna `linkTela` validado ou abre in-place), `pesquisar` estendido, `opcoes` opcional, `alvoParaMostrar` com verificação do processo aberto |
| `agente-ia` | `src/tools/busca-inteligente.ts` *(novo)*, `src/tools/sei.ts`, `src/tools/historico.ts`, `src/tools/favoritos.ts` | `processos_buscar_inteligente`, `sei_buscar_referencias`, `sei_abrir`, `processos_listar` multi-termo, `sei_opcoes` opcional + privacidade em `usuarios` |
| `essencial` | `build-exclusions.json`, `assemble.py`, `test_essencial.py`, `test_extensao_instalada.py` | Hash `sei-nucleo.js`, versão `1.5.15` (`3.9.5.27`), suíte MV3 das 7 jornadas práticas |
| `docs` | `docs/superpowers/specs/2026-12-30-assistente-busca-inteligente-acoes-design.md`, `docs/continuity/NOTAS_PLUS_1_5_15.md` | Spec versionada + notas da versão |

---

## 6. Matriz de Verificação das 7 Jornadas Práticas e Limitações Declaradas

Todos os 7 cenários serão cobertos por **testes unitários (`sei-nucleo` + `agente-ia`)** e **testes ponta a ponta em Chromium MV3 instalado (`essencial/test_extensao_instalada.py`)** com provedor LLM simulado (tool-calling real multi-turno) + fixtures realistas do SEI (sem envio de dados institucionais reais):

1. **J1 — Busca multi-metadados (`"pdde qualidade da escola tal do ano 2025"`):**
   - Combina `consulta` + `ano: 2025` + cruzamento Caixa/Histórico/Índice/Pesquisa SEI (`hdnIdContato` + `txtDataInicio`/`txtDataFim` + `txtDescricaoPesquisa` + `chkSinConsiderarDocumentos`), ranqueando o processo correto no topo com `motivos_correspondencia` e `cobertura`.
2. **J2 — Busca com grafia aproximada + setor (`"processo conlurb da 4ª CRE"`):**
   - `conlurb` ↔ `COMLURB` (distância 1, `aproximada: true`) + resolução de setor `4ª CRE` → `E/4a.CRE` (`hdnIdUnidade` e padrão local) + proteção anti-sigiloso (processo sigiloso com mesmo termo nunca aparece nem entra no índice).
3. **J3 — Criar e disponibilizar bloco de assinatura para setor em linguagem natural:**
   - `sei_buscar_referencias({ tipo: "unidades_bloco", termo: ... })` → sigla exata (e `perguntar` quando ambíguo) → `bloco_conferir_candidatos` → `blocos_criar_lote` com `disponibilizar: true` → cartão de aprovação humana → checagem de unidade pós-aprovação (PR #86) → bloco criado, documentos incluídos e disponibilizado no setor certo, sem assinar.
4. **J4 — Redigir, criar e abrir documento em um processo:**
   - `documento_criar` + `documento_estilos` + `documento_editar` → abre in-place no visualizador quando o processo já está aberto (sem recarregar árvore se for outro processo!) **e** abre em nova aba via `chrome.tabs.create` com URL assinada via `sei_abrir` quando o usuário está na caixa ou em outro processo (recusando se sigiloso, preservando a porta ativa da caixa).
5. **J5 — Colocar marcador em lote por linguagem natural:**
   - Busca processos na caixa (`processos_buscar_inteligente` / `processos_listar`, respeitando aviso se `caixa.completa === false`) → `sei_opcoes({ lista: "marcadores" })` **sem processo aberto na tela** → cartão de aprovação humana → `processo_marcador` aplicado em lote.
6. **J6 — Atribuir lote a pessoa por linguagem natural (`"atribua para wilson os processos de pdde da 4ª cre da R.A 31"`):**
   - Busca multi-termo + padrão `R.A 31` ↔ `04.31.xxx` (e teste adicional com apelido personalizado mapeando nome de escola sem código) → `sei_opcoes({ lista: "usuarios" })` sem processo aberto retornando `"wilson.peixoto - [PESSOA_1]"` → cartão de aprovação listando todos os protocolos e motivos → `processo_atribuir` com reidratação local do `[PESSOA_1]` apenas na chamada ao SEI.
7. **J7 — Analisar e responder perguntas sobre um processo específico:**
   - `processo_consultar` + `documentos_listar` + `documento_ler` com citações verificáveis de nº SEI, preservação de privacidade (`[CPF_1]`, `[PESSOA_1]`) e neutralização de prompt injection em metadados/documentos.

### Limitação técnica explicitamente registrada (homologação real no SEI.Rio 5.0.5)
- Os testes automatizados da pesquisa (`#frmPesquisaProtocolo`) e dos autocompletares usam as fixtures oficiais de SEI 4.1 já versionadas em `sei-nucleo/tests/fixtures/sei41/` somadas à conferência estrutural do SEI 5. Como não há sessão institucional autenticada em `prefeitura.sei.rio` no ambiente de desenvolvimento, **a paridade exata dos nomes de campos e respostas AJAX do `#frmPesquisaProtocolo` no SEI.Rio 5.0.5 será confirmada na homologação manual pós-CI**, com um roteiro seguro de 4 consultas somente leitura + 1 teste controlado em processo de teste autorizado.

---

## 7. Decisões de Engenharia Deixadas ao Implementador
- Pesos numéricos exatos de pontuação em `busca-inteligente.ts` (desde que cumpram a ordem: match exato de todos os tokens > match aproximado/apelido > match parcial; e todos os testes J1–J7 passem).
- Formato interno de compactação/serialização de `agenteIA_indice_metadados` e `agenteIA_apelidos_busca` em `chrome.storage.local` (desde que respeitem escopo SHA-256, limite de 1.500 registros LRU / 100 regras, zero sigilosos, zero `trecho` e ausência total em `chrome.storage.sync`/backups).
- Organização interna dos arquivos de teste unitário e de fixtures em `sei-nucleo/tests/`, `agente-ia/tests/` e `essencial/test_extensao_instalada.py`.
