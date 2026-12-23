# Créditos do SEIRIO

## Projeto original

O **SEI Pro** é criado e mantido por **Pedro Soares** e colaboradores. O SEIRIO é uma adaptação independente para o SEI.Rio a partir do **SEI Pro Lab**. A autoria original e os avisos aplicáveis permanecem vinculados ao código herdado.

Agradecemos a Pedro Soares e às pessoas que contribuem para o SEI Pro pelo trabalho que serviu de base a esta adaptação.

[Projeto original](https://github.com/SEI-Pro/sei-pro) · [Histórico de contribuições](https://github.com/SEI-Pro/sei-pro/graphs/contributors) · [GNU AGPL-3.0](./LICENSE.txt)

## Adaptação municipal

O SEIRIO Plus reúne o código herdado, a base municipal e as personalizações do projeto SEIRIO. Entre as mudanças locais estão ajustes de contraste e legibilidade, a adaptação da tela de acesso e a configuração do catálogo de IA. O SEIRIO Login distribui separadamente o módulo de acesso municipal compartilhado com o Plus.

As versões modificadas **Plus 1.5.10** (publicada em **23/12/2026**, horário de Brasília) e **Login 1.3.3** (publicada em **06/12/2026**, horário de Brasília) são distribuídas sob a **GNU Affero General Public License, versão 3 (AGPL-3.0)**. Os ícones Lucide têm aviso ISC próprio, e os ícones Font Awesome utilizam exclusivamente o **Font Awesome Free 5.15.4** (CC BY 4.0 / SIL OFL 1.1 / MIT). [Origem, avisos e fontes por versão](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/sei-rio-essencial-1-4/docs/LICENCA-E-FONTES.md)

O Plus também incorpora correções selecionadas do SEI Pro 3.9.6/3.9.7/3.9.8 (incluindo corte de recargas ocultas `fac08662`, correção de não visualizado na unidade da sessão `787bbc53`, Restrito sem Hipótese Legal obrigatória `1187513e` e certidão/recarga da árvore `2e7b3e7c`, de **Pedro Soares**): quebra de rótulos do menu, de **adrianocortezz**, correção de bloco de assinatura (`584095bb`), de **willmedina87**, e impressão, proteção contra duplicação de aviso de login (`d163b408`), preservação de `String.prototype` em `CSSJSON` (`d455deb5`), marcadores/prazo em processos sigilosos na Grade (`60c6836c`), bibliotecas oficiais Filerobot/Chosen/ChosenImage (`a1f1a7ae`), compressão única de imagens (`89dcb2f0`), remoção do `modalLink.js` redundante (`b50a76bd`), aviso/restauração de filtro paginado (`e5e2e2ee`/`cd6608b6`), preservação de plugins jQuery (`331df0d0`) e corte seguro UTF-16 (`e4585a38`), de **Pedro Soares**. [Menu lateral](https://github.com/SEI-Pro/sei-pro/commit/df30125dc) · [Impressão](https://github.com/SEI-Pro/sei-pro/commit/bf75f425c)

### Contribuição do IPPLAM (Maringá/PR)

As contribuições abaixo foram desenvolvidas por **Bruno Albuquerque**, do **IPPLAM, Instituto de Pesquisa e
Planejamento Urbano de Maringá**, autarquia municipal vinculada ao Poder Executivo do **Município de
Maringá (PMM, Prefeitura do Município de Maringá)**. Elas foram feitas para o uso diário do SEI 5.0.5 do
município e foram incorporadas ao projeto original. [Integração no SEI Pro](https://github.com/SEI-Pro/sei-pro/commit/87249b4520afcd72e87b44ab0765e9c037df02e7)

| Função | Manual | Código |
| ------ | ------ | ------ |
| Tabela com colunas em %: larguras, posição, temas personalizados, bordas para o "Gerar PDF", limpeza de tabela colada | [pages/TABELACOLUNAS.md](./pages/TABELACOLUNAS.md) | [tabela-colunas/](./tabela-colunas/) |
| Gerar documento com modelo limpo | [pages/MODELOLIMPO.md](./pages/MODELOLIMPO.md) | [modelo-limpo/](./modelo-limpo/) |
| Núcleo: estilos do editor lidos de `infra.estilo`, como chegam no SEI 5.0.5 | n/a | [sei-nucleo/src/dominio/editor.ts](./sei-nucleo/src/dominio/editor.ts) |
| Botões de tabela do SEI Pro num grupo próprio da barra do CK5, para não se sobreporem | n/a | `inserirGrupoTabelaCK5` em [dist/js/sei-pro-editor.js](./dist/js/sei-pro-editor.js) |
