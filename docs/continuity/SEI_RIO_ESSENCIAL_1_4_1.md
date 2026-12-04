# SEI.RIO Essencial 1.4.1

## Origem

Em 04/12/2026, Wilson solicitou as atualizações identificadas após a publicação da 1.4, com atenção ao botão de revelar a senha e à compatibilidade com o SEI. O ponto de partida é a [1.4 oficial](https://github.com/WilsonMPeixoto-2/sei-pro/releases/tag/v3.9.5-rio.essencial-1.4), tag no commit `6a4c345d268a8b31ccac4c738353374d5a21b0af`, com o registro posterior no commit `f3280f04161dfbe912474c6be5e56f8fcefd935a`. A branch de trabalho é `modernizacao-essencial-1-4-1`.

| Origem | Como entra na montagem |
| --- | --- |
| Sistema SEI, TRF4 e PEN | O PEN publicou o 5.0.6. A consulta à página pública do SEI.Rio confirmou a estrutura do SEI 5 e os campos do formulário municipal, sem identificar a versão implantada. A correção do layout dos campos Número e Nome na Árvore usa a presença do campo na tela. |
| SEI Pro original | A tag `v3.9.5` aponta para `d677998497e1f8af480ada803084f3ea67822286`. A atualização incorpora as mudanças do fluxo Enviar ao processo, da Grade do Controle, dos avisos de atribuição, da Base de Conhecimento em pastas e da proteção opcional de sessões. |
| Fork municipal | A base verificada `v3.9.5-rio.1` preserva a detecção do SEI 5 pelos componentes da página, os endereços municipais, a adaptação do editor e os alvos internos da visualização e da árvore. |
| Personalizações do projeto | A montagem verifica o ZIP da 1.3, recupera suas personalizações e conserva as melhorias de editor, árvore, PDF e Assistente da 1.4. O login adota os ícones de olho aberto e riscado do Lucide, mantendo o campo real da senha, o preenchimento do navegador e a submissão nativa. |

[SEI 5.0.6 no PEN](https://www.gov.br/gestao/pt-br/assuntos/gestaoeinovacao/informacoes-sistemas-e-servicos-de-gestao/processo-eletronico-nacional/noticias/2026/pen-disponibiliza-versao-5-0-6-do-sei) · [SEI Pro 3.9.5 original](https://github.com/SEI-Pro/sei-pro/releases/tag/v3.9.5) · [Relatório da versão 1.4](./SEI_RIO_ESSENCIAL_1_4_FINAL.md)

## Decisões de integração

- A extensão usa jQuery 4.1.0 no seu contexto. O fluxo municipal conserva o jQuery nativo do SEI e os seus controles. As funções antigas identificadas no código próprio foram substituídas. O jQuery Migrate 4.0.2 atende chamadas de componentes legados. O TableSorter foi atualizado para 2.32.0.
- Os 28 módulos usam TypeScript 7.0.2 e versões fixadas do ambiente de compilação. A configuração de tipos foi ajustada para as mudanças do compilador.
- As opções de notificação, pastas e proteção de sessão partem desativadas. O aviso solicita as permissões opcionais de notificação e detecção de ociosidade ao ser ativado. As pastas são da unidade, conforme o funcionamento do recurso original.
- O pacote mantém o motor PDF.js e o processamento local. A abertura de anexos na árvore usa o quadro nativo do SEI. O envio de PDF dentro da ferramenta verifica as abas do SEI e trata o filtro de tipos mais usados. O envio conserva o destino escolhido durante o diálogo de tipo e, se o processo de destino mudar, interrompe a operação antes que o arquivo vá para outro processo.

## Validação

- O TypeScript 7.0.2 aprovou a verificação de tipos dos 28 módulos em Node.js 26.14.0. As 28 suítes dos módulos passaram na árvore de fontes preparada com a base municipal. A prova da ponte de PDF fez o envio simulado ao processo mais recente entre duas abas de processo e uma de listagem. A rodada com destino fixado confirmou 63 verificações da ponte e 127 de envio, inclusive a interrupção da operação quando o destino muda durante a escolha do tipo.
- O ensaio local do pacote no Chromium passou 13 de 13 testes, incluindo o ícone de olho aberto e riscado, uso com Tab, Espaço e Enter, campo nativo, submissão e inicialização de calendário, ordenação e widgets no jQuery 4.
- A montagem local conferiu 269 referências do manifesto e o SHA-256 `639b4a2d3f08282ab0e136660c40b6d2327fe3413b123e9fb0c25ac8937c2ed7` do instalador. A validação com a extensão instalada e a publicação usam o pipeline do GitHub.
- A sessão institucional autenticada continua como verificação de campo. A consulta ao formulário público foi somente de leitura, sem submissão.
