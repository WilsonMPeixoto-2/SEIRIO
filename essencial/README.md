# SEI.RIO Essencial 1.4 RC2 — recuperação e montagem reproduzível

**Estado: candidata à homologação.** Não é release oficial do SEI Pro nem o ZIP anterior 1.4 registrado pelo Work. A RC2 foi montada novamente em 01/12/2026 a partir dos arquivos recuperados, sem acesso ao ZIP 1.4 anterior.

## Proveniência verificável

- Base municipal completa: fork `cd9d0d31d85b1a3d651ac33405fe560074a221dd`, release `v3.9.5-rio.1`, artefato 14875933467 do run 45295684231. SHA-256 externo `25e5b3ce61843f500556d2a19981ad20963a82837e7f333b8792dcaea7072ca5`; ZIP interno `e68d0a72c7753cffdbd446cbcce834383e97bb50fae13807be6f2507708db358`.
- Personalizações exatas recuperadas: `legacy/SEI_RIO_ESSENCIAL_1_3.zip`, SHA-256 `402072928b11c6840815286aecec5bf40c0f3eb790ec24ba6aa227870fd12e25`.
- ZIP local RC2: 17.913.742 bytes, SHA-256 `1f460a8f41769585b1a7b2cba86b3202f95446c447c8216c345eb1823e8ee05a` (Python 3.13.5, zlib 1.3.1). A compressão pode variar entre ambientes; `file-integrity.json` registra os hashes de TODOS os 419 arquivos do pacote, para verificar equivalência de conteúdo.
- Núcleo e autoria originais preservados; licença [AGPL-3.0](../LICENSE.txt). Fonte do núcleo no mesmo repositório e commit indicado; alterações locais em `assemble.py` e `overlay/`. Não é necessário reescrever o núcleo para atualizar as personalizações.

## Alterações

- Login municipal: exclusão do script de preenchimento concorrente `init_pwd.js` somente no login municipal; preservadas as assinaturas em outras telas. Campo real, olho discreto, Caps Lock, ampliação do CAPTCHA, sem armazenamento próprio de senha.
- Editor: categorias, busca, rótulos, tooltips e barra original. Mantidos os listeners originais e a IA visível. Sem reimplementar o CKEditor.
- Ordenação: botão permanente antes do formulário da árvore, fora da área de filtros do núcleo, para evitar disputa de DOM. Usa exclusivamente URL de ação disponível no SEI para o mesmo processo, com hash válido. Não altera a ordem nem salva documentos automaticamente. Respeita o alvo nativo quando presente, caso contrário usa o visualizador externo como no núcleo.
- Assistente: SVG geométrico monocromático, estático, mantendo eventos e protocolos de comunicação. O Gemini 4 Hydrogen é apenas sugestão de modelo ao selecionar o provedor Google. Nenhuma chave incluída, configuração automática de provedor ou ativação de faturamento. As regras de tratamento de dados e a cota real do projeto API devem ser confirmadas antes de enviar documentos. Os demais provedores permanecem disponíveis.
- 419 arquivos, 8 acrescentados, 7 modificados, nenhum removido da base CI. Manifest: 35 grupos de content scripts, 266 referências exatas verificadas, permissões e CSP originais preservadas. Nome curto `SEI Pro Lab` preserva a identificação funcional do Lab.

## Montagem

A partir da raiz deste repositório, baixe o pacote-base exato da release `v3.9.5-rio.1` para uma pasta temporária. Não substitua a base por uma versão de nome parecido.

```sh
python essencial/assemble.py --base /caminho/sei-pro-rio-5.0.5.zip --legacy essencial/legacy/SEI_RIO_ESSENCIAL_1_3.zip --out /caminho/rc2 --zip /caminho/SEI_RIO_ESSENCIAL_1_4_RC2.zip
python essencial/verify_files.py /caminho/rc2 essencial/file-integrity.json
python essencial/test_essencial.py /caminho/rc2
```

O montador verifica ambos os hashes, CRC, entradas inseguras no ZIP, âncoras exclusivas e recursos do manifest. A saída deve ser vazia antes da montagem. O diretório `overlay` contém as saídas legíveis das personalizações (geradas a partir do ZIP legado); mudanças no produto devem ser incorporadas ao montador e cobertas pelos testes. O ZIP final contém `FONTE-E-LICENCA.txt` com referência ao código e à licença; o texto integral da licença está no repositório raiz. Para distribuição que inclua uma cópia física da licença, o montador aceita `--license LICENSE.txt`; esta opção acrescenta um arquivo e altera o hash do pacote, portanto não a use para reproduzir a RC2 local exata.

## Testes realmente executados

- 2 verificações de integração estática e 7 testes Playwright/Chromium em DOM simulado: 9/9 aprovados; ver `green.log`. Nenhuma conexão com o SEI ou o Gemini: todas as requisições dos ensaios são bloqueadas. `capturas/` são renderizações das fixtures, não telas do SEI institucional.
- 196 arquivos JS passaram `node --check` (Node 22). CRC do ZIP validado; 266 referências exatas do manifest conferidas; padrões glob conferidos separadamente.
- Não comprovados: instalação no perfil institucional, salvamento efetivo no gerenciador Chrome, comandos reais do CKEditor, ordenação persistida no SEI, árvore/filtros e abertura do painel em sessão real, Gemini com chave e cotas reais, migração de configurações por ID, ciclo BFCache e toda a suíte de testes TypeScript upstream. Não houve alteração processual, acesso a senhas reais, envio de documentos ou cobrança.

## Instalação e retorno

1. Salve o trabalho aberto; extraia o ZIP para pasta nova, permanente.
2. Em `chrome://extensions/`, **desative sem remover** todas as versões anteriores do SEI Pro e Essencial. Não apague configurações, senhas ou dados do navegador.
3. Use Carregar sem compactação e selecione a pasta que contém `manifest.json`.
4. Abra novamente o SEI.Rio e verifique login, documentos e editor. Confira a presença do botão Ordenar documentos e do Assistente de IA. Não grave alteração processual apenas para testar.
5. Para IA, configure a chave no painel original somente quando autorizado. A API é independente da assinatura Google AI Pro. A gratuidade depende da modalidade e cota do projeto. Não habilite faturamento automaticamente; não envie conteúdo institucional sem autorização aplicável.
6. Se necessário, desative RC2 e reative as extensões anteriores. A identidade Chrome pode mudar conforme pasta/instalação; dados locais das versões antigas não são migrados automaticamente. Não exclua a pasta anterior.

## Candidata 1.4 RC3

A RC3 atualiza DOMPurify para 3.5.1, jQuery para 3.8.0 e JSZip para 3.10.2. Os arquivos distribuídos pelo npm ficam em `vendor/`, com as respectivas licenças. O nome do arquivo servido para jQuery preserva as referências da extensão e o conteúdo passa a ser 3.8.0. A migração para jQuery 4 exige adaptar funções usadas em citações, projetos e atividades, além de verificar os plugins da interface.

Para gerar a RC3, acrescente `--modernizar` à montagem e aos testes da seção anterior. Use uma pasta de saída vazia e um nome de ZIP distinto. O modo padrão continua reproduzindo a RC2. `file-integrity.json` registra a RC2. Para a RC3, a execução **Validar SEI.RIO Essencial** usa Python 3.14.10, Node.js 26.14.0 e Playwright 1.65.3 e gera o ZIP e seu checksum como artefato de teste.

Fontes das bibliotecas [DOMPurify 3.5.1](https://github.com/cure53/DOMPurify/releases/tag/3.5.1) · [jQuery 3.8.0](https://blog.jquery.com/2026/11/17/jquery-4-1-0-and-3-8-0-released-passing-the-torch/) · [JSZip 3.10.2](https://stuk.github.io/jszip/CHANGES.html)
