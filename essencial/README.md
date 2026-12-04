# SEI.RIO Essencial 1.4

Versão estável do projeto SEI.RIO Essencial, baseada no SEI Pro Lab para uso com o SEI.Rio. O pacote inclui login, editor, árvore e ordenação de processos, operações em lote, ferramentas de PDF e Assistente de IA.

## O que mudou na 1.4

- **Anexos em PDF.** A árvore mantém o fluxo nativo de abertura do anexo no visualizador. As ferramentas da extensão usam PDF.js 6.5.438 e pdf-lib 2.11.1 para renderizar e manipular arquivos. O Assistente usa o mesmo motor de leitura, com o processamento de PDF local. A cópia antiga do PDF.js 3.11.174 saiu do instalador.
- **Bibliotecas da extensão.** Atualizações para DOMPurify 3.5.1, jQuery 3.8.0, jQuery UI 1.14.2 e JSZip 3.10.2. O jQuery 3.8 mantém as APIs usadas pelos controles legados.
- **Usabilidade no SEI.Rio.** Campo de senha compatível com preenchimento do navegador, controles do editor organizados por categoria, acesso à barra original e botão de ordenação ligado à ação nativa do SEI.
- **Assistente de IA.** Mantém a abertura pelo menu e pelo editor. O Gemini 4 Hydrogen é sugerido ao selecionar o Google. O uso de um provedor exige configuração pelo usuário e depende da autorização para os dados tratados.

## Instalar no Chrome

1. Baixe e extraia **SEI_RIO_ESSENCIAL_1_4_FINAL.zip** em uma pasta permanente.
2. Em `chrome://extensions/`, desative as cópias anteriores do SEI Pro ou do Essencial e ative o modo do desenvolvedor.
3. Use **Carregar sem compactação** e selecione a pasta do `manifest.json`. Abra uma nova aba do SEI.Rio.
4. Para retornar à versão anterior, desative a 1.4 e reative a extensão que já estava instalada.

A instalação em outro caminho pode gerar um ID diferente no Chrome. As preferências locais da instalação anterior podem exigir nova configuração.

## Visualizar e organizar PDFs

Na árvore do processo, clique no nome do anexo para abrir o PDF no quadro de visualização. Para consultar miniaturas, mudar a ordem ou girar páginas de uma cópia, abra **Ferramentas de PDF** e escolha **Organizar PDF**. Use **Aplicar alterações** e **Baixar** para gerar o novo arquivo.

## Fonte e validação

O instalador deriva da base municipal `v3.9.5-rio.1` (`cd9d0d3`) e das personalizações do projeto. A licença do SEI Pro é AGPL-3.0, com a autoria original preservada. O ZIP técnico inclui as entradas e instruções necessárias para reproduzir a montagem dos módulos alterados. O restante do código correspondente está na tag desta versão. [Projeto de origem](https://github.com/SEI-Pro/sei-pro) · [Relatório de continuidade da 1.4](https://github.com/WilsonMPeixoto-2/sei-pro/blob/sei-rio-essencial-1-4/docs/continuity/SEI_RIO_ESSENCIAL_1_4_FINAL.md)

O GitHub Actions registra a verificação do pacote, os testes de regressão e o carregamento como extensão Manifest V3 em Chromium com páginas e arquivos sintéticos. A validação em sessão institucional depende do ambiente da unidade.

### Reproduzir o instalador a partir do ZIP técnico

Use Node.js 26.14.0 e Python 3.14.10. Execute na raiz do ZIP técnico extraído.

```sh
for module in sei-comum ferramentas-pdf agente-ia; do
  npm ci --prefix "$module" --ignore-scripts
done
export SEI_PRO_DIST="$PWD/pdf-dist"
node ferramentas-pdf/build.mjs
node agente-ia/build.mjs
python essencial/assemble.py --final "$SEI_PRO_DIST" \
  --base sei-pro-rio-5.0.5.zip \
  --legacy essencial/legacy/SEI_RIO_ESSENCIAL_1_3.zip \
  --out instalar --zip SEI_RIO_ESSENCIAL_1_4_FINAL.zip
python -m pip install -r essencial/requirements-test.txt
python -m playwright install chromium
python essencial/test_essencial.py instalar --final
python essencial/test_extensao_instalada.py instalar
```

Para reproduzir as candidatas, use o [registro da RC2 e RC3](https://github.com/WilsonMPeixoto-2/sei-pro/blob/modernizacao-essencial-1-4/docs/continuity/SEI_RIO_ESSENCIAL_RC2_VALIDACAO_INDEPENDENTE_2026-12-01.md).
