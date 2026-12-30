# Privacidade e permissões do SEIRIO

**Última atualização:** 30/12/2026 (Brasília)
**Versões cobertas:** **SEIRIO Plus (SEI.RIO Essencial) 1.5.15** (`3.9.5.27`) e **SEIRIO Login (Acesso Legível) 1.3.3**
**Página pública da política:** https://sei-rio-extensoes.vercel.app/privacidade.html

O projeto **SEIRIO** é software livre sob licença **GNU AGPL-3.0**, sem servidores próprios de coleta de dados, sem telemetria, sem anúncios e sem rastreamento de navegação. As extensões atuam exclusivamente no domínio `https://prefeitura.sei.rio/*` (exceto destinos explicitamente autorizados pelo usuário em recursos opcionais).

---

## 1. SEIRIO Login (Acesso Legível 1.3.3)

- **Escopo único:** `https://prefeitura.sei.rio/sip/login.php` e `https://prefeitura.sei.rio/sip/login.php?*`.
- **Permissões declaradas:** **nenhuma** (`permissions: []`, sem `host_permissions`, sem `storage`, sem `background`).
- **O que faz:** converte o campo mascarado de senha do SIP em `<input type="password">` nativo, adiciona o botão de mostrar/ocultar senha, aviso de Caps Lock e botão opcional de ampliação visual do CAPTCHA.
- **Dados:** não lê, não armazena e não transmite credenciais, cookies ou dados pessoais para lugar algum. O gerenciador de senhas do Chrome continua responsável por salvar/preencher credenciais, e o envio ocorre exclusivamente pelo formulário nativo do SEI.Rio.

---

## 2. SEIRIO Plus (SEI.RIO Essencial 1.5.15)

- **Escopo de conteúdo (`content_scripts` e `web_accessible_resources`):** restrito exclusivamente a `https://prefeitura.sei.rio/*`. Nenhum script é injetado em outros sites.
- **Permissões obrigatórias do manifesto:**

| Permissão | Finalidade técnica exata |
| --- | --- |
| `storage` | Salvar preferências de aparência, módulos ativos, favoritos, histórico, projetos, demandas, rascunhos locais e (se configurado) chaves de IA e credenciais de Bases de Dados exclusivamente em `chrome.storage.local` (sem sincronização de credenciais via `sync` ou `session`). |
| `sidePanel` | Exibir o painel lateral integrado da extensão (Favoritos, Histórico, Projetos, Demandas e Assistente de IA). |
| `alarms` | Agendar verificações locais periódicas e rotinas configuradas pelo usuário no painel lateral. |

- **Permissões opcionais (solicitadas apenas sob clique explícito do usuário):**

| Permissão opcional | Finalidade técnica exata |
| --- | --- |
| `notifications` | Exibir notificações locais do navegador para o **Aviso de Atribuição** (quando um processo é atribuído ao usuário) ou término/pendência de rotinas do Assistente de IA. |
| `idle` | Usada exclusivamente pelo **Aviso de Atribuição** (`aviso-atribuicao`) para detectar se o usuário está ativo antes de recarregar automaticamente a tela de Controle de Processos (evita recarregar enquanto o computador está ocioso). |
| `downloads` | Permitir salvar arquivos processados localmente (como PDFs organizados/exportados ou anexos solicitados ao Assistente) diretamente na pasta de Downloads. |
| `optional_host_permissions` (`https://*/*`, `http://localhost/*`, `http://127.0.0.1/*`) | Autorizar pontualmente, sob clique do usuário, a comunicação direta do navegador com provedores de IA externos ou conectores locais (MCP/Ollama) escolhidos explicitamente pelo servidor público. |

### Armazenamento e segurança de credenciais

- **Chaves de API de IA e credenciais de Bases de Dados (`KEY_USER`, `API_KEY`):** guardadas **apenas** em `chrome.storage.local` (nunca sincronizadas em nuvem via `chrome.storage.sync`, nunca incluídas em exportações `config.json`, nunca impressas no console e **nunca** gravadas no `localStorage` da página do SEI). Credenciais legadas encontradas no `sync` são migradas automaticamente para `chrome.storage.local`, e eventuais entradas legadas no `localStorage` são higienizadas automaticamente — a integração externa legada **Gerenciar Atividades** e seu painel legado de Projetos estão temporariamente suspensos nesta edição, sem projeção de perfis na página. Perfis e credenciais continuam armazenados na extensão; Projetos e Demandas locais permanecem disponíveis.
- **Proteção na sincronização e na edição do Assistente de IA:** a memória do Assistente (`lembrancas`) permanece **estritamente local** (`chrome.storage.local`, nunca espelhada para `chrome.storage.sync`); conectores MCP novos ou com host/caminho alterado (tanto na sincronização quanto na edição manual da interface) descartam o token anterior, reiniciam consentimento/catálogo e rebaixam permissões `"sempre"` para `"aprovar"`; rotinas autônomas novas ou com qualquer alteração material (`pergunta`, `skills`, `teto`, agenda ou ampliação de ferramentas) perdem a autorização autônoma e são desativadas para revisão explícita; alteração de endpoint (`origem + caminho`) de provedor `compativel` via `sync` não redireciona chave local; e chamadas autenticadas de IA e MCP bloqueiam redirecionamentos HTTP (`redirect: "error"`) para impedir desvio de credenciais ou conteúdo para outra origem.
- **Inicialização e serviços externos:** o editor de imagem (Filerobot 4.2.0) desativa `useBackendTranslations` (sem chamadas à Scaleflex) e a cotação do dólar (PTAX/AwesomeAPI) só é consultada quando o usuário já configurou uma chave de IA.
- **Conversas do Assistente de IA:** armazenadas em `chrome.storage.session` (ou local se o usuário optar por guardar histórico) e acessíveis apenas às páginas internas da extensão.
- **Processamento e tarjamento de PDF 100% locais:** executados **100% localmente** no navegador via PDF.js, pdf-lib e Tesseract.js (WASM empacotado, sem envio de PDFs a servidores externos), com higienização estrutural prévia à cópia de páginas intactas e conferência obrigatória de 4 provas (`estrutura`, `bytes`, `geometria` e `termos`, fail-closed) antes de entregar um documento tarjado.

### Recursos opcionais com comunicação externa

Os recursos externos têm finalidades próprias e devem ser usados apenas com conteúdo autorizado. A disponibilidade depende das opções e da configuração do usuário:

1. **Assistente de IA (opcional):** envia apenas o conteúdo selecionado ou solicitado pelo usuário diretamente ao provedor configurado (OpenRouter, Gemini, OpenAI ou servidor compatível/local). **Atenção institucional:** antes de enviar textos de processos a serviços externos de IA, verifique as normas de sigilo e LGPD da Prefeitura do Rio de Janeiro.
2. **Legística / Link Legis (opcional, herdado do SEI Pro):** quando acionado, consulta `legis.seipro.app` apenas com tipo/número/ano ou termos de norma pública. Nunca envia o texto integral do processo.
3. **Integrações opcionais de planilhas/skills (opcional):** somente quando configuradas pelo usuário (ex.: pasta pública no GitHub para skills da equipe).


**Integrações herdadas e proteções da 1.5.6:** mapas OpenStreetMap/Nominatim, consulta de normas públicas, importação de documentos públicos no Google, TinyURL e prévia de fórmulas CodeCogs podem comunicar com serviços externos. A partir da versão **1.5.6**, o encurtador TinyURL bloqueia endereços internos do SEI.Rio e parâmetros conhecidos de sessão/documento, exigindo confirmação explícita da URL integral e do alias (com `no-referrer`, sem credenciais e sem redirecionamento); a prévia LaTeX exige clique explícito do usuário antes de enviar ao CodeCogs. Essas proteções não substituem a avaliação humana: não inclua dados institucionais protegidos em fórmulas, mapas ou serviços externos. Não há autorização para exportar documentos do SEI ao Google. O acompanhamento de blocos de assinatura do Assistente pode comparar contagens de assinaturas, números de documentos, estado e horário em `chrome.storage.session`, com chave separada por origem, unidade e usuário — sem gravar conteúdo documental nem nomes de signatários nesse registro de comparação. A pesquisa temática usa apenas o índice nativo do SEI, sem criar índice remoto próprio e sem ampliação de permissões.

**Proteções e comportamento introduzidos na 1.5.7:** o cartão opcional **"Configuração rápida: Google Gemini (opcional)"** armazena a chave exclusivamente em `chrome.storage.local` (nunca em `chrome.storage.sync` nem `localStorage`), exibe aviso explícito sobre camada gratuita (*Free Tier*), limites de cota sem cobrança automática nem fallback silencioso para modelo pago e tratamento de dados/LGPD (indicando OpenRouter com `data_collection: "deny"` e Ollama local), e só consulta a API do Google mediante ação explícita do usuário com permissão de host concedida. As melhorias seletivas do upstream `v3.9.8` eliminam recargas ocultas na abertura do processo e gravam a data de recebimento (`configDataRecebimentoPro`) localmente apenas a partir do histórico já coletado e nunca para processos sigilosos. Nenhuma ampliação de permissões.

---

## 3. Compromissos de privacidade

- O projeto não vende nem aluga dados. Recursos externos podem enviar dados diretamente ao serviço utilizado, conforme sua finalidade; o projeto não opera servidor intermediário de coleta.
- Não utilizamos dados do SEI para publicidade, perfilamento, análise comportamental ou determinação de crédito.
- O código-fonte integral, reproduzível e auditável de todas as versões é público sob **GNU AGPL-3.0**.

## 4. Contato e suporte

Para dúvidas sobre privacidade, relatos de falhas ou solicitações de revisão técnica:
- **Repositório e issues:** https://github.com/WilsonMPeixoto-2/SEIRIO/issues
- **Pull requests e documentação:** https://github.com/WilsonMPeixoto-2/SEIRIO
- **Central pública:** https://sei-rio-extensoes.vercel.app/
- **Política de referência do projeto original (SEI Pro):** https://github.com/SEI-Pro/sei-pro/blob/v3.9.6/PRIVACY_POLICY.md

Ao relatar falhas, utilize sempre exemplos fictícios ou capturas com dados institucionais e pessoais ocultados.

**1.5.12:** a exportação DOCX é local, incluindo somente imagens permitidas da mesma origem; o cache do Assistente é isolado por conversa. A manutenção de bibliotecas preserva os controles e as permissões existentes.

**1.5.13:** atualização de identidade visual, sem ampliação do escopo de conteúdo, permissões, tratamento de dados ou compartilhamento externo. Os mecanismos de compatibilidade e os temas do usuário foram preservados.

**1.5.14:** melhorias de interface e usabilidade do Assistente de IA (tema claro/escuro/automático WCAG AA, atalho de 1 clique na barra superior do SEI, 4 modelos estruturais editáveis da rotina 4ª CRE/GAD e configurações em 2 níveis). Persiste apenas as preferências de aparência (`tema`) e lista de modelos ocultos (`modelosOcultos`) junto à configuração já existente; sem novas permissões, sem cobrança automática e sem envio automático de documentos institucionais.

**1.5.15:** busca inteligente multi-metadados, descoberta de setores e pessoas sem processo aberto, abertura segura em nova aba e interface mais limpa (alternador Claro/Escuro visível e cartão Pesquisar no SEI em destaque). O índice local passivo (`agenteIA_indice_metadados`, sem trechos de documentos e sem sigilosos, com expurgo retroativo serializado) e os apelidos de busca (`agenteIA_apelidos_busca`) ficam exclusivamente em `chrome.storage.local`, fora de `chrome.storage.sync` e backups; zero novas permissões e zero envio automático de dados.
