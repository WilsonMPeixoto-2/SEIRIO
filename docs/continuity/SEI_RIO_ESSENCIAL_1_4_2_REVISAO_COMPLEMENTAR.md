# Revisão complementar — SEI.RIO Essencial 1.4.2

Data: 04/12/2026. Base imutável: `9e1e2f9f196a0d8d977ca6fe494b9b124067736f` (PR #3). Branch de revisão: `contraste-essencial-1-4-2-revisao-complementar`.

## Hipóteses verificadas e alterações

- **Montagem dos overlays — confirmada:** o modo atualizado ainda carregava três dos sete overlays do ZIP 1.3 e reaplicava patches de editor/árvore. O CI já verificava paridade por `diff -r` (não era uma falha silenciosa no CI). O modo atualizado passa a copiar todos os sete arquivos versionados, byte a byte, com inventário explícito e rejeição de symlinks; o modo histórico continua disponível. A opção `--legacy` passa a ser dispensável para a montagem atual. A base municipal ainda é recuperada pelo SHA-256 original; a remoção desse acoplamento estrutural é outra frente.
- **Seletor de IA — hipótese refutada:** no commit municipal `cd9d0d31d85b1a3d651ac33405fe560074a221dd`, `dist/js/sei-pro-editor.js` usa `getPlataformAIButtom` nas linhas 256 e 577. O overlay `editor.js` usa exatamente esse seletor na linha 67. O teste já simulava a classe real; foi acrescentada a checagem da classe no núcleo empacotado. Não existe `ai.js` entre os sete overlays. Nenhuma alteração de seletor foi necessária.
- **Grade de Processos — confirmação adicional:** o Shadow DOM utiliza tokens próprios de `sei-comum/src/ui/base.css`, não necessariamente os da página. Reprodução offline em Chromium, sobre uma fixture dos estilos de 9e1e2f9, constatou selos de vencimento em 2,49:1/1,96:1 no escuro e avisos de carga, prioridade e linhas selecionadas abaixo de 4,5:1 no claro. Foram ajustados apenas os tokens locais da Grade, o primeiro plano de textos semânticos e a cor do texto dos selos sólidos, preservando as cores de alerta. A fixture preliminar passou em 22 medições (11 por modo) com mínimo 4,69:1 após o ajuste. Acrescentado teste no pacote técnico com o CSS real do Shadow DOM, hover, composição de transparências e comprovação de presença dos tokens no bundle recompilado. Esse teste não equivale a uma sessão real do SEI.
- **jQuery 4:** persistem riscos de caminhos legados pouco testados; a existência de um método antigo não é evidência de quebra se o Migrate o fornece. Não foram feitas substituições especulativas em código de terceiros.
- **Homologação de campo:** continua pendente. Não foram realizados login institucional, assinatura, alteração de documento real, concessão de permissões ou envio de dados a provedores de IA. Validar apenas em sessão autorizada, com documento de teste, e registrar console, service worker, CSP, versão e evidências sem dados pessoais.

## Gates

- CI anterior: push 47276804427, PR 47276811433, ambos aprovados em 9e1e2f9; publicação corretamente ignorada. Revisão Codex anterior em 3048784, sem findings registrados; não equivale a revisão deste novo commit.
- CI desta revisão: a confirmar após o push. Não promover a PR #3 até revisar os resultados.
- Versão estável 1.4.1 preservada. Não houve merge, tag, release ou alteração no SEI institucional.

## Próximos atos

1. Verificar a execução completa de `validate-essencial.yml` desta branch e os novos testes, inclusive paridade byte a byte.
2. Avaliar regressões legadas jQuery com fixtures que realmente executem os fluxos afetados, sem habilitar rede.
3. Homologar em ambiente institucional autorizado: login/autofill, editor, blocos de assinatura, prazos, pesquisa, aviso de atribuição, PDF.js e árvore. Não usar processos reais para teste de mutação; preferir ambiente de homologação e documentos sintéticos.
4. Só depois avaliar integração na PR #3 e eventual promoção estável conforme autorização.
