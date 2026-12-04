# SEI.RIO Essencial 1.4.2

Versão estável do projeto SEI.RIO Essencial, baseada no SEI Pro Lab para uso com o SEI.Rio. O pacote inclui login, editor, árvore e ordenação de processos, operações em lote, ferramentas de PDF, Estilo Avançado com contraste WCAG 2.1 AA e Assistente de IA.

## O que mudou na 1.4.2

- **Contraste e coerência visual (WCAG 2.1 AA).** Corrigido o texto quase invisível (`1,03:1`) na caixa do menu do SEI 5, as abas jQuery UI (`.ui-tabs` / `.ui-state-active`) e Bootstrap (`.nav-tabs` / `.nav-pills`), os menus suspensos Chosen, os links em linhas selecionadas/marcadas (`infraTrSelecionada` / `infraTrMarcada`) e os placeholders de formulários e pesquisa rápida. O algoritmo OKLCH agora garante contraste mínimo **≥ 4,5:1** em todas as paletas prontas e cores livres, nos modos Claro e Escuro.
- **Documentos no modo escuro e overlays municipais.** Corrigido o botão **Ver original** (especificidade sobre `[data-spro-papel]` para restaurar papel branco com texto preto em `21:1`) e o remapeamento de texto sobre células coloridas. Os painéis do editor (`editor.css`), da ordenação na árvore (`tree.css`) e do ícone do Assistente (`ai.css`) acompanham automaticamente os tokens do tema escolhido.
- **Eliminação de conflitos e drift de build.** O módulo `estilo-avancado` (`js/init_estilo.js` e `js/estilo-avancado/opcoes.js`) passa a ser recompilado e empacotado junto aos demais módulos, e o motor legado `seiSlim` / `colorSlimPro` deixa de interferir quando o Estilo Avançado está ativo.
- **Estabilidade jQuery 4 e service worker MV3.** Removidas as chamadas legadas restantes de `$.isArray` (`citacao.js`) e `$.isNumeric` (`sei-pro-atividades.js`); notificação de rotinas usa ícone PNG (`icons/lab/icon-128.png`) e a página de instalação/atualização aponta para as releases do SEI.RIO Essencial.
- **Base preservada da 1.4.1.** Mantidos login municipal com ícones olho aberto/riscado (Lucide), PDF.js 6.5.438 + pdf-lib 2.11.1, envio ao processo com proteção de destino, Grade do Controle com CSV de 21 colunas, recursos opcionais e compatibilidade com SEI 5.0.6.

## Instalar no Chrome

1. Baixe e extraia **SEI_RIO_ESSENCIAL_1_4_2.zip** em uma pasta permanente.
2. Em `chrome://extensions/`, desative as cópias anteriores do SEI Pro ou do Essencial e ative o modo do desenvolvedor.
3. Use **Carregar sem compactação** e selecione a pasta do `manifest.json`. Abra uma nova aba do SEI.Rio.
4. Para retornar à versão anterior, desative a 1.4.2 e reative a extensão que já estava instalada.

A instalação em outro caminho pode gerar um ID diferente no Chrome. As preferências locais da instalação anterior podem exigir nova configuração.

## Visualizar e organizar PDFs

Na árvore do processo, clique no nome do anexo para abrir o PDF no quadro de visualização. Para consultar miniaturas, mudar a ordem ou girar páginas de uma cópia, abra **Ferramentas de PDF** e escolha **Organizar PDF**. Use **Aplicar alterações** e **Baixar** para gerar o novo arquivo.

## Fonte e validação

O modo `--atualizado` copia os sete arquivos municipais diretamente de `essencial/overlay/`, sem reler o ZIP 1.3. O arquivo legado permanece disponível para reproduzir as edições históricas.

O instalador combina a base municipal `v3.9.5-rio.1` (`cd9d0d3`), atualizações do SEI Pro `v3.9.5` (`d677998`) e as personalizações do projeto. A licença do SEI Pro é AGPL-3.0, com a autoria original preservada. O ZIP técnico inclui as entradas e instruções de recompilação. [Projeto de origem](https://github.com/SEI-Pro/sei-pro) · [Relatório de continuidade](https://github.com/WilsonMPeixoto-2/sei-pro/blob/sei-rio-essencial-1-4/docs/continuity/SEI_RIO_ESSENCIAL_1_4_2.md)

O GitHub Actions registra a verificação do pacote, os testes de regressão e contraste WCAG 2.1 AA e o carregamento como extensão Manifest V3 em Chromium com páginas e arquivos sintéticos. A validação em sessão institucional depende do ambiente da unidade.

### Reproduzir o instalador a partir do ZIP técnico

Use Node.js 26.14.0 e Python 3.14.10. Execute na raiz do ZIP técnico extraído.

```sh
python - <<'PY'
import json
from pathlib import Path
from essencial.assemble import BASE_SHA, add_municipal_features, extract_checked

extract_checked("sei-pro-rio-5.0.5.zip", Path("dist"), BASE_SHA)
path = Path("dist/manifest.json")
manifest = json.loads(path.read_text())
add_municipal_features(manifest)
path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n")
PY
for module in sei-comum estilo-avancado ferramentas-pdf agente-ia grade-controle aviso-atribuicao base-conhecimento opcoes-pagina; do
  npm ci --prefix "$module" --ignore-scripts
done
for module in estilo-avancado ferramentas-pdf agente-ia grade-controle aviso-atribuicao base-conhecimento opcoes-pagina; do
  node "$module/build.mjs"
done
python essencial/assemble.py --atualizado dist \
  --base sei-pro-rio-5.0.5.zip \
  --out instalar --zip SEI_RIO_ESSENCIAL_1_4_2.zip
python -m pip install -r essencial/requirements-test.txt
python -m playwright install chromium
python essencial/test_essencial.py instalar --atualizado
python essencial/test_extensao_instalada.py instalar --atualizado
```

Para reproduzir as candidatas, use o [registro da RC2 e RC3](https://github.com/WilsonMPeixoto-2/sei-pro/blob/modernizacao-essencial-1-4/docs/continuity/SEI_RIO_ESSENCIAL_RC2_VALIDACAO_INDEPENDENTE_2026-12-01.md).
