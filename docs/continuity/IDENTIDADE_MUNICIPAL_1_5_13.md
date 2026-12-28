# Identidade municipal — auditoria 28/12/2026

A marca de referência é o SVG `base-hero-plus` da central pública SEIRIO na Vercel. A mesma arte foi rasterizada em memória a 640×640 (librsvg/Cairo e redimensionamento Lanczos, sem download ou criação de dependências de runtime). As imagens versionadas mantêm os caminhos já usados por manifestos, notificações e páginas internas. Não alteramos logotipo oficial municipal, acesso Login, fluxos, cores semânticas, opções de tema, dados e permissões.

## Superfícies verificadas

- HTML de Configurações, Ferramentas de PDF, Assistente de IA, Estúdio de Fluxo, seletor de arquivos e páginas dos módulos.
- Títulos de abas, mensagens, consentimentos, alertas, diálogos, rótulos de menu/painel e textos de IA nos módulos versionados. O nome exibido deve ser SEIRIO Plus.
- Cabeçalhos próprios em navy/ciano, conforme portal, não todo o sistema institucional.
- Ícone da extensão, favicon, ícone da marca no Assistente e no Estúdio. Os ícones funcionais da árvore/editor continuam distinguindo ferramentas.
- Aviso de extensões incompatíveis e rótulo do QR no legado municipal.

## Retenções deliberadas

- `NAMESPACE_SPRO`, identificadores das extensões originais e condições `SEI Pro Lab` continuam habilitando funcionalidades e detectando conflitos. Chaves, seletores, eventos, formatos serializados, nomes históricos de pasta/cópia e URLs de documentação upstream não são apresentação e não devem ser renomeados automaticamente.
- O nome de pasta real `Downloads/SEI Pro` e o nome do arquivo de backup do agente são preservados para encontrabilidade e compatibilidade. Mensagens que informam o caminho real não devem mentir sobre ele.
- Descrições de textos padrão internos existentes e metadados de sincronização não são alterados indiscriminadamente: mecanismos compatíveis continuam a reconhecer dados históricos.
- Os créditos e licença do código original ficam visíveis no arquivo FONTE-E-LICENCA e nos registros da publicação.
- A paleta histórica `sei-pro` conserva a chave e cor; apenas seu rótulo no seletor passa a “Azul clássico”.
- A edição Login compartilha `login.js` e `login.css`, que permanecem byte-idênticos.

## Provas

Testes de montagem conferem os PNGs, integridade, títulos, recursos de marca, identidade upstream/atribuição, e script de login. Testes Chromium com rede institucional bloqueada exercitam os cabeçalhos de quatro páginas em modo claro/escuro, o nome, o título e os ícones carregados. A CI completa deve certificar os 28 módulos; não houve homologação de tela real no SEI.Rio.

Razões de contraste dos tokens do portal (WCAG sRGB): texto sobre navy 17,55:1; texto secundário 12,40:1; ciano 10,80:1; texto escuro em botão ciano 9,59:1; borda em navy 3,59:1. A borda é usada no contorno do cabeçalho, não como única delimitação de controles no painel2.

O primeiro pipeline 52237342713 recompilou todos os módulos e passou os testes até `sei-comum`, onde uma asserção de cópia ainda esperava o texto anterior. Foi atualizada para validar a mesma mensagem e comportamento com a marca municipal; o teste de bloqueio permanece integral. O inventário residual é emitido no log (`MARCA_RESIDUAL*`) a partir do ZIP efetivo e separa ocorrências técnicas, de autoria, armazenamento e revisão.

A segunda execução (52238041821) foi aprovada: 28 módulos, 47 testes de montagem/regressões e 22 testes Chromium MV3, além de checksums dos ZIPs. O inventário do pacote identificou 476 ocorrências (4 caminhos legados, 160 comentários, 115 compatibilidade, 131 diagnóstico, 1 documentação/autoria, 6 metadados de sincronização, 59 revisão). A revisão das 59 linhas classificou 33 como ID/dado de paleta cujo rótulo efetivo já foi corrigido, 16 caminhos de scripts, 2 comentários, 1 URL de manual, 2 compatibilidade/diagnóstico (nomes de extensões antigas e aviso somente em console), 1 descrição de dado interno e 4 rótulos visíveis do editor. Foram corrigidos esses quatro (configuração de impressão, Formatar imagem, Editar imagem e acessibilidade da Tabela), sem mudança dos seletores, funções, chaves ou nomes internos. Nova CI obrigatória antes da integração.
