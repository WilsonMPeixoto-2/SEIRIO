# SEIRIO Plus 1.5.14 — candidata

Manifesto Chrome: `3.9.5.26`. Edição Chrome Desktop.

- **Tema claro/escuro com contraste WCAG AA no Assistente de IA:** suporte a modo automático (acompanhando o tema do SEI ou do navegador), claro e escuro, com alternância de 1 clique no cabeçalho (`Claro`/`Escuro`) e seletor de 3 estados (*Automático*, *Claro*, *Escuro*) nas configurações, sincronizados com o armazenamento da extensão.
- **Acesso em 1 clique pela barra superior do SEI:** atalho permanente `Assistente de IA` inserido na barra superior do sistema (`#divInfraBarraSistemaPadraoD` com fallbacks), preservando os mecanismos nativos `{ tipo: "abrirAgente" }` e os pontos de entrada originais.
- **Tela inicial acolhedora e Modelos prontos para a rotina da 4ª CRE/GAD:** 4 modelos estruturais e editáveis (Conferência de Prestação de Contas SDP/PDDE, Baixa de Bens Móveis, Checklist Documental de Instrução Processual e Rascunho de Despacho / Nota Técnica) com proteção rigorosa contra invenção de normas ou critérios, busca rápida no popover `Modelos` com navegação por teclado e preservação do rascunho digitado.
- **Configurações em 2 níveis:** separação entre *Essencial* (provedor, chave de API, modelo e aparência) e *Opções avançadas* recolhidas por padrão, permitindo salvar ajustes locais (como aparência ou restauração de modelos) sem exigir chave de API, com pré-visualização reversível ao cancelar e abertura automática de seções recolhidas quando houver campo inválido.
- **Autoria, privacidade e compatibilidade preservadas:** identidade `Assistente de IA · SEIRIO Plus`, créditos explícitos ao SEI Pro Lab (Pedro Soares) e licença AGPL-3.0 preservados; nenhuma alteração nas permissões do `manifest.json`, sem envio automático de documentos institucionais a provedores externos e sem ativação de cobrança.
- **Validação e independência:** validação completa (28 módulos + regressões + extensão instalada no Chromium MV3) depende da CI completa. Homologação em sessão institucional autenticada permanece etapa separada. SEIRIO Login 1.3.3 permanece independente; scripts e CSS de login compartilhados não mudaram.

Não anunciar esta candidata como estável antes da confirmação dos ZIPs, hash, tag, sincronização documental e portal.
