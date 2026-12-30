# SEIRIO Plus 1.5.15 (`3.9.5.27`) — Notas Técnicas e Roteiro de Homologação

**Data:** 30/12/2026  
**Base consolidada:** `SEIRIO Plus 1.5.14` (`7496e38`) + confiabilidade operacional do rascunho PR #86  
**Escopo preservado:** Zero novas permissões no `manifest.json`; `SEIRIO Login 1.3.3` inalterado; tema WCAG AA (claro/escuro/automático), atalho no topo do SEI e modelos da 4ª CRE/GAD preservados integralmente.

---

## 1. Principais evoluções práticas

1. **Busca inteligente multi-metadados (`processos_buscar_inteligente`):**
   - Cruza até 5 fontes sem varredura em segundo plano: caixa da unidade ao vivo (sempre atualizada a cada novo pedido), favoritos locais, histórico local (quando habilitado), índice local passivo e pesquisa oficial do SEI (`#frmPesquisaProtocolo`).
   - Tolera variações naturais e grafia aproximada (`conlurb` ↔ `comlurb`, ano `2025`, palavras fora de ordem), protege siglas curtas (`< 5` caracteres) contra falsos positivos e reconhece automaticamente padrões da SME-RJ (`4ª CRE` ↔ `E/4a.CRE`, `R.A 31` ↔ `04.31.xxx`).
   - **Apelidos de busca (opcional, em *Configurações → Opções avançadas → Busca local e apelidos*):** permite cadastrar equivalências locais por linha (ex.: `RA 31 = 04.31., E.M. Plínio Casado, CIEP Elis Regina`) guardadas exclusivamente neste navegador (`chrome.storage.local`).
   - **Índice local passivo anti-sigiloso:** memoriza apenas metadados públicos/confirmados das telas já visitadas (`caixa`, `consulta`, `árvore`), nunca armazena trechos de documentos, nunca indexa resultados brutos de pesquisa nem processos sigilosos (expurgando imediatamente se um processo mudar para sigiloso), com botão de limpeza em *Opções avançadas*.
2. **Descoberta de setores, pessoas e opções sem processo aberto:**
   - Nova ferramenta `sei_buscar_referencias` para unidades/setores (`unidades`, `unidades_bloco`, `unidades_envio`), contatos/interessados, assinantes, assuntos e usuários geradores via autocompletares oficiais do SEI.
   - `sei_opcoes` (`usuarios`, `marcadores`, tipos, hipóteses) agora funciona mesmo estando na caixa sem nenhum processo aberto, protegendo nomes completos por pseudônimo enquanto mantém o login localizável e reidratável ao gravar no SEI.
3. **Abertura segura (`sei_abrir`) e preservação da tela atual:**
   - Documentos do processo já aberto abrem diretamente no visualizador; outros processos abrem em nova aba via `chrome.tabs.create` usando apenas o link oficial assinado do SEI (sem bloqueio de pop-up e sem perder a caixa ou a conversa em andamento).
   - Criação/edição de documento em processo diferente não recarrega por engano a árvore do processo atualmente aberto.
4. **Interface mais limpa com modo Claro/Escuro evidente e Pesquisa em destaque:**
   - Botão em pílula **Claro / Escuro** visível diretamente no cabeçalho do Assistente de IA (além do seletor completo `Automático / Claro / Escuro` em *Configurações → Aparência*).
   - Cartão principal **Pesquisar no SEI** posicionado no topo da tela inicial (com busca direta, chips de exemplo e botão **Filtros**), funcionando tanto com IA quanto em busca direta na caixa sem precisar de chave.
   - Tela inicial enxuta: status de conexão e modelo consolidados em faixa compacta (diagnóstico recolhível), ações rápidas em chips limpos sem paredes de subtítulos e modelos da rotina mais equilibrados visualmente.
5. **Confiabilidade operacional consolidada (PR #86):**
   - Detecção real de caixa filtrada (`completa === false` / `estado_leitura: "parcial"`), confirmação de unidade/sessão antes e depois da aprovação (`SEI_CONTEXTO_MUDOU`), atalhos locais sem IA para caixa/blocos, distinção explícita *"Informar números SEI (sem IA)"* vs *"Pesquisar com IA"* nos blocos e teste sintético de conexão do provedor.

---

## 2. Limitações conhecidas declaradas

- **Homologação institucional do `#frmPesquisaProtocolo` no SEI.Rio 5.0.5:** os testes automatizados validaram os novos filtros e autocompletares sobre as fixtures oficiais de SEI 4.1 (`sei-nucleo/tests/fixtures/sei41/`) somadas à inspeção estrutural do SEI 5. Como não há sessão autenticada em `prefeitura.sei.rio` no ambiente de desenvolvimento, a paridade final dos nomes de campos e respostas AJAX no SEI.Rio 5.0.5 precisa ser confirmada pelo roteiro manual abaixo.

---

## 3. Roteiro seguro de homologação real no SEI.Rio 5.0.5

### Etapa A — 4 consultas somente leitura (nenhuma alteração no SEI)
1. **Busca por ano e escola:** na caixa de entrada, peça: *"Procure processos de PDDE de 2025 da escola [nome de uma escola da 4ª CRE]"* — confira se o protocolo certo aparece com cobertura e motivos claros.
2. **Busca com grafia aproximada e setor:** peça: *"Localize processo conlurb da 4ª CRE"* — confira se encontra *COMLURB* sinalizando correspondência aproximada e sem exibir nenhum processo sigiloso.
3. **Descoberta de setor e pessoas sem processo aberto:** na caixa (sem processo aberto), peça: *"Liste os setores do gabinete da 4ª CRE para bloco de assinatura e os usuários da minha unidade"* — confira se lista as siglas reais e logins sem pedir para abrir um processo.
4. **Análise de processo real:** abra ou informe um processo não sigiloso e faça uma pergunta objetiva sobre um documento interno — confira citação do nº SEI e ausência de dados pessoais vazados.

### Etapa B — 1 validação controlada de escrita (sempre sob cartão de aprovação)
5. **Ação prática controlada em processo de teste autorizado (ou marcador reversível):**
   - Teste em **1 processo de teste autorizado** (ou aplique e depois remova um marcador inofensivo, ou crie um rascunho de despacho em processo de teste e peça para abri-lo):
   - Confira o **cartão de aprovação humana** (protocolo exato, ação exata, zero assinatura automática), aprove e verifique que o resultado no SEI bate 100% e que `sei_abrir` abre o documento em nova aba quando acionado a partir da caixa.
