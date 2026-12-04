# SEI.RIO Essencial 1.4.1

Versão estável do projeto SEI.RIO Essencial, baseada no SEI Pro Lab para uso com o SEI.Rio. O pacote inclui login, editor, árvore e ordenação de processos, operações em lote, ferramentas de PDF e Assistente de IA.

## O que mudou na 1.4.1

- **Anexos em PDF.** A árvore abre o anexo no visualizador do SEI. **Enviar ao processo** seleciona a aba de processo usada mais recentemente e reconhece **Externo** no filtro **Mais usados**. Se o processo mudar durante o envio, a extensão interrompe a operação. PDF.js 6.5.438 e pdf-lib 2.11.1 processam os arquivos localmente.
- **Login municipal.** O olho aberto oferece **Mostrar senha**. O olho riscado oferece **Ocultar senha**. O próprio campo de senha continua disponível para o preenchimento do navegador.
- **Grade do Controle.** A versão inclui o CSV completo com 21 colunas e as melhorias do Quadro do SEI Pro.
- **Recursos opcionais.** Em **Configurações**, é possível ativar os avisos de atribuição, a Base de Conhecimento em pastas e a proteção contra abas de sessões anteriores. O aviso solicita as permissões de notificação e de detecção de ociosidade.
- **Compatibilidade.** O formulário com **Número** e **Nome na Árvore** lado a lado preserva a largura nativa. A extensão usa jQuery 4.1.0 e TableSorter 2.32.0. Os módulos foram preparados para TypeScript 7.0.2.
- **Assistente de IA.** Mantém a abertura pelo menu e pelo editor. O Gemini 4 Hydrogen é sugerido ao selecionar o Google. O uso de um provedor exige configuração pelo usuário e depende da autorização para os dados tratados.

## Instalar no Chrome

1. Baixe e extraia **SEI_RIO_ESSENCIAL_1_4_1.zip** em uma pasta permanente.
2. Em `chrome://extensions/`, desative as cópias anteriores do SEI Pro ou do Essencial e ative o modo do desenvolvedor.
3. Use **Carregar sem compactação** e selecione a pasta do `manifest.json`. Abra uma nova aba do SEI.Rio.
4. Para retornar à versão anterior, desative a 1.4.1 e reative a extensão que já estava instalada.

A instalação em outro caminho pode gerar um ID diferente no Chrome. As preferências locais da instalação anterior podem exigir nova configuração.

## Visualizar e organizar PDFs

Na árvore do processo, clique no nome do anexo para abrir o PDF no quadro de visualização. Para consultar miniaturas, mudar a ordem ou girar páginas de uma cópia, abra **Ferramentas de PDF** e escolha **Organizar PDF**. Use **Aplicar alterações** e **Baixar** para gerar o novo arquivo.

## Fonte e validação

O instalador combina a base municipal `v3.9.5-rio.1` (`cd9d0d3`), atualizações do SEI Pro `v3.9.5` (`d677998`) e as personalizações do projeto. A licença do SEI Pro é AGPL-3.0, com a autoria original preservada. O ZIP técnico inclui as entradas e instruções de recompilação. [Projeto de origem](https://github.com/SEI-Pro/sei-pro) · [Relatório de continuidade](https://github.com/WilsonMPeixoto-2/sei-pro/blob/sei-rio-essencial-1-4/docs/continuity/SEI_RIO_ESSENCIAL_1_4_1.md)

O GitHub Actions registra a verificação do pacote, os testes de regressão e o carregamento como extensão Manifest V3 em Chromium com páginas e arquivos sintéticos. A validação em sessão institucional depende do ambiente da unidade.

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
for module in sei-comum ferramentas-pdf agente-ia grade-controle aviso-atribuicao base-conhecimento opcoes-pagina; do
  npm ci --prefix "$module" --ignore-scripts
done
for module in ferramentas-pdf agente-ia grade-controle aviso-atribuicao base-conhecimento opcoes-pagina; do
  node "$module/build.mjs"
done
python essencial/assemble.py --atualizado dist \
  --base sei-pro-rio-5.0.5.zip \
  --legacy essencial/legacy/SEI_RIO_ESSENCIAL_1_3.zip \
  --out instalar --zip SEI_RIO_ESSENCIAL_1_4_1.zip
python -m pip install -r essencial/requirements-test.txt
python -m playwright install chromium
python essencial/test_essencial.py instalar --atualizado
python essencial/test_extensao_instalada.py instalar --atualizado
```

Para reproduzir as candidatas, use o [registro da RC2 e RC3](https://github.com/WilsonMPeixoto-2/sei-pro/blob/modernizacao-essencial-1-4/docs/continuity/SEI_RIO_ESSENCIAL_RC2_VALIDACAO_INDEPENDENTE_2026-12-01.md).
