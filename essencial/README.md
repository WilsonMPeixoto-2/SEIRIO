# SEIRIO Plus — Essencial 1.4.8

Extensão completa para o SEI.Rio da Prefeitura, baseada no SEI Pro Lab. Inclui o login municipal, a Grade de Processos, as operações em lote, o editor, a árvore de documentos, as ferramentas de PDF e o Assistente de IA.

A versão 1.4.8 (manifesto 3.9.5.10) é a release estável do projeto. O ZIP instalável foi validado no Chromium e está disponível para homologação no SEI.Rio. [Baixar o instalador e conferir o SHA-256](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/v3.9.5-rio.essencial-1.4.8) · [Estado atual e roteiro](../docs/continuity/README.md)

## O que mudou

- **Contraste em Projetos.** O botão Remover mantém texto e fundo legíveis durante a troca de tema. A validação foi feita sobre o ZIP distribuído.

- **Assistente de IA.** Em **Configuração → Serviço de IA**, informe a chave do provedor, atualize o catálogo e escolha o modelo. O painel identifica um modelo principal ou auxiliar que saiu da lista e mantém a preferência até você confirmar uma nova escolha. Ao trocar de provedor, informe a chave correspondente.
- O Gemini exibe os modelos retornados para o projeto. Confira o plano e os limites no [Google AI Studio](https://aistudio.google.com/rate-limit). O catálogo pode incluir modelos pagos. A extensão não ativa faturamento nem escolhe um substituto quando a cota acaba.

- Versão 1.4.7: os módulos de processo, operações em lote, link permanente e comparação passam a usar as saídas recompiladas. O tema dos painéis volta ao estado anterior ao encerrar o acompanhamento. O painel do agente recupera o canal de aviso de rotinas ao retornar por navegação. A [manutenção estrutural](../docs/continuity/SEI_RIO_EVOLUCAO_SELETIVA_3_9_6.md#item-2--manutenção-estrutural-ext-01-a-ext-03) registra os testes e a publicação da 1.4.7.

- A [versão 1.4.6 publicada](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/v3.9.5-rio.essencial-1.4.6) corrigiu a visibilidade da barra de ações em lote, a espera pela árvore e a codificação do Nome na Árvore. A [continuidade da 1.4.6](../docs/continuity/SEI_RIO_EVOLUCAO_SELETIVA_3_9_6_LOTE_2.md) registra a CI e os hashes verificados.

- Lote 1.4.5: integração seletiva de duas melhorias do SEI Pro 3.9.6, sem troca de núcleo: impressão do documento de leitura sem o tema visual e quebra dos rótulos do menu entre palavras. Preserva a manutenção 1.4.4, os overlays e as correções locais. A validação técnica da 1.4.5 foi concluída no [run 47373534264](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/47373534264); a homologação institucional permanece pendente.

- A Grade, as janelas de blocos, prazos, ordem dos painéis e o balão de projetos acompanham a aparência escolhida. Os avisos do painel de Projetos e os textos secundários foram ajustados para leitura sobre fundos personalizados.
- No Controle de Processos, uma linha marcada conserva a mesma cor de realce mesmo quando o SEI pinta também suas células. Campos de busca, o seletor de unidade, o editor e o foco do teclado têm contornos visíveis. O selo de urgência pode passar para a linha seguinte em uma coluna estreita.
- O login usa o olho para mostrar a senha e o olho riscado para ocultá-la. É possível abrir um anexo PDF na árvore do processo, visualizar miniaturas e organizar e exportar páginas nas ferramentas de PDF.
- A versão incorpora as correções das candidatas 1.4.2 para jQuery, o editor municipal e a verificação dos arquivos incluídos no instalador.

## Instalar no Chrome

1. Baixe e extraia o ZIP instalável da versão escolhida em uma pasta permanente.
2. Em `chrome://extensions/`, desative as cópias anteriores do SEI Pro ou do Essencial e ative o modo do desenvolvedor.
3. Use **Carregar sem compactação** e selecione a pasta do `manifest.json`. Abra uma nova aba do SEI.Rio.
4. Para retornar à versão anterior, desative a versão em teste e reative a extensão que já estava instalada.

A instalação em outro caminho pode gerar um ID diferente no Chrome. As preferências locais da instalação anterior podem exigir nova configuração.

## Visualizar e organizar PDFs

Na árvore do processo, clique no nome do anexo para abrir o PDF no quadro de visualização. Para consultar miniaturas, mudar a ordem ou girar páginas de uma cópia, abra **Ferramentas de PDF** e escolha **Organizar PDF**. Use **Aplicar alterações** e **Baixar** para gerar o novo arquivo.

## Fonte e validação

O modo `--atualizado` copia os sete arquivos municipais diretamente de `essencial/overlay/`, sem reler o ZIP 1.3. O arquivo legado permanece disponível para reproduzir as edições históricas.

O SEIRIO Plus 1.4.8 é uma versão modificada do SEI Pro Lab para o SEI.Rio, publicada em 04/12/2026 (Brasília) sob a **GNU AGPL-3.0**. O instalador combina a base municipal `v3.9.5-rio.1` (`cd9d0d3`), atualizações do SEI Pro `v3.9.5` (`d677998`), melhorias selecionadas da 3.9.6 e as personalizações do SEIRIO. Agradecemos a Pedro Soares e às pessoas que contribuem para o SEI Pro pelo trabalho que serviu de base a esta adaptação.

[Baixar fonte e montagem da 1.4.8](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/download/v3.9.5-rio.essencial-1.4.8/SEI_RIO_ESSENCIAL_1_4_8_FONTE_TESTES.zip) · [Código da tag](https://github.com/WilsonMPeixoto-2/SEIRIO/tree/v3.9.5-rio.essencial-1.4.8) · [Créditos](../CREDITOS.md) · [Licença](../LICENSE.txt) · [Origem e avisos por versão](../docs/LICENCA-E-FONTES.md)

O GitHub Actions registra a verificação do pacote, os testes de regressão e contraste WCAG 2.1 AA e o carregamento como extensão Manifest V3 em Chromium com páginas e arquivos sintéticos. A CI da 1.4.8 aprovou 25 regressões, 10 testes com a extensão instalada, 351 combinações de contraste e 28 suítes. A validação em sessão institucional permanece como próxima etapa. [Execução da versão publicada](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/47468957028)

### Reproduzir o instalador a partir do ZIP técnico

Use Node.js 26.14.0 e Python 3.14.10. Execute na raiz do ZIP técnico extraído.

```sh
for definition in */package.json; do
  module="${definition%%/*}"
  npm ci --prefix "$module" --ignore-scripts --no-audit --no-fund
done
python essencial/rebuild.py --base sei-pro-rio-5.0.5.zip --out build/municipal
python essencial/assemble.py --atualizado build/municipal \
  --base sei-pro-rio-5.0.5.zip \
  --out instalar --zip SEI_RIO_ESSENCIAL_1_4_8.zip
python -m pip install -r essencial/requirements-test.txt
python -m playwright install chromium
SEI_ESSENCIAL_BUILD=build/municipal python essencial/test_essencial.py instalar --atualizado
python essencial/test_extensao_instalada.py instalar --atualizado
```

O inventário em `build/municipal/inventario-build.json` inclui as saídas, os hashes e as entradas de cada bundle. A montagem confere esse conjunto antes de copiar os arquivos e verifica novamente o conteúdo final. Use um novo diretório de saída para uma nova compilação. As exclusões com justificativa e hash ficam em `essencial/build-exclusions.json`.

Para reproduzir as candidatas, use o [registro da RC2 e RC3](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/modernizacao-essencial-1-4/docs/continuity/SEI_RIO_ESSENCIAL_RC2_VALIDACAO_INDEPENDENTE_2026-12-01.md).
