# Central pública de extensões SEIRIO

A central apresenta **SEIRIO Plus** (Essencial) e **SEIRIO Login** (Acesso Legível), com instalação no Chrome de computador, downloads e referências técnicas. [Abrir a central pública](https://sei-rio-extensoes.vercel.app/)

## Versões apresentadas

| Edição | Versão e estado | Código e arquivos |
| --- | --- | --- |
| Plus | Essencial 1.4.8, estável no GitHub e pronta para homologação em campo | [Release 1.4.8](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/v3.9.5-rio.essencial-1.4.8) · [Fonte e montagem](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/download/v3.9.5-rio.essencial-1.4.8/SEI_RIO_ESSENCIAL_1_4_8_FONTE_TESTES.zip) · [CI](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/47468957028) |
| Login | Acesso Legível 1.3.0, pré-lançamento para homologação | [Release 1.3.0](https://github.com/WilsonMPeixoto-2/SEIRIO/releases/tag/acesso-legivel-v1.3.0) · [Fonte e montagem](https://github.com/WilsonMPeixoto-2/SEIRIO/archive/refs/tags/acesso-legivel-v1.3.0.zip) · [CI](https://github.com/WilsonMPeixoto-2/SEIRIO/actions/runs/47355159634) |

[Estado atual e roteiro do projeto](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/sei-rio-essencial-1-4/docs/continuity/README.md) · [Privacidade e permissões](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/sei-rio-essencial-1-4/docs/PRIVACIDADE_SEI_RIO.md)

## Atualizar a central

O arquivo publicado é `site/index.html` da branch `publicacao-sei-rio`. Ele é um HTML estático. O projeto existente `sei-rio-extensoes` na Vercel recebe o arquivo versionado como `index.html` em um deploy de produção. A branch e o projeto da Vercel têm publicação manual.

1. Confirme a release, o ZIP e o SHA-256 no GitHub antes de trocar o download.
2. Atualize a versão, a descrição do estágio de validação e os links de fonte, notas e testes. Ao lado de cada ZIP, vincule a fonte e os scripts da versão exata, sem custo adicional. Confira as duas edições, os atalhos da página e a apresentação em celular e computador.
3. Versione o HTML, publique o arquivo desse commit e verifique o endereço público. Confira a versão servida e faça uma requisição aos downloads. Registre o commit e o deploy servido no [estado atual do projeto](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/sei-rio-essencial-1-4/docs/continuity/README.md#publicação-e-verificação).

## Créditos e licença das extensões

O SEIRIO deriva do SEI Pro Lab de Pedro Soares e colaboradores. Agradecemos a Pedro Soares e às pessoas que contribuem para o SEI Pro pelo trabalho que serviu de base a esta adaptação. A central exibe a licença AGPL-3.0, os créditos e o acesso à fonte de cada edição junto ao download. [Créditos](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/master/CREDITOS.md) · [Origem, avisos e fontes por versão](https://github.com/WilsonMPeixoto-2/SEIRIO/blob/master/docs/LICENCA-E-FONTES.md)

## Origem da página

A central foi criada no commit `cab4e8e4f61d0d47cdb8068651fb9bdfa8d46dd1` e começou a ser servida em 04/12/2026. A versão inicial apresentava Login 1.3.0 e Plus 1.4.3. O commit `7af8cfd0a2951cd1c38a0531c49b2ba111266ea8` atualizou o download do Plus para 1.4.4.
