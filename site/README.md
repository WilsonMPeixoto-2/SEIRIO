# Central pública de extensões SEI.RIO

A central apresenta **SEI.RIO Plus** (Essencial) e **SEI.RIO Login** (Acesso Legível), com instalação no Chrome de computador, downloads e referências técnicas. [Abrir a central pública](https://sei-rio-extensoes.vercel.app/)

## Versões apresentadas

| Edição | Versão e estado | Código e arquivos |
| --- | --- | --- |
| Plus | Essencial 1.4.8, estável no GitHub e pronta para homologação em campo | [Release 1.4.8](https://github.com/WilsonMPeixoto-2/sei-pro/releases/tag/v3.9.5-rio.essencial-1.4.8) · [CI](https://github.com/WilsonMPeixoto-2/sei-pro/actions/runs/47468957028) |
| Login | Acesso Legível 1.3.0, pré-lançamento para homologação | [Release 1.3.0](https://github.com/WilsonMPeixoto-2/sei-pro/releases/tag/acesso-legivel-v1.3.0) · [CI](https://github.com/WilsonMPeixoto-2/sei-pro/actions/runs/47355159634) |

[Estado atual e roteiro do projeto](https://github.com/WilsonMPeixoto-2/sei-pro/blob/sei-rio-essencial-1-4/docs/continuity/README.md) · [Privacidade e permissões](https://github.com/WilsonMPeixoto-2/sei-pro/blob/sei-rio-essencial-1-4/docs/PRIVACIDADE_SEI_RIO.md)

## Atualizar a central

O arquivo publicado é `site/index.html` da branch `publicacao-sei-rio`. Ele é um HTML estático. O projeto existente `sei-rio-extensoes` na Vercel recebe o arquivo versionado como `index.html` em um deploy de produção. A branch e o projeto da Vercel têm publicação manual.

1. Confirme a release, o ZIP e o SHA-256 no GitHub antes de trocar o download.
2. Atualize a versão, a descrição do estágio de validação e os links de código, notas e testes. Confira as duas edições, os atalhos da página e a apresentação em celular e computador.
3. Versione o HTML, publique o arquivo desse commit e verifique o endereço público. Confira a versão servida e faça uma requisição aos downloads. Registre o commit e o deploy servido no [estado atual do projeto](https://github.com/WilsonMPeixoto-2/sei-pro/blob/sei-rio-essencial-1-4/docs/continuity/README.md#publicação-e-verificação).

## Origem da página

A central foi criada no commit `cab4e8e4f61d0d47cdb8068651fb9bdfa8d46dd1` e começou a ser servida em 04/12/2026. A versão inicial apresentava Login 1.3.0 e Plus 1.4.3. O commit `7af8cfd0a2951cd1c38a0531c49b2ba111266ea8` atualizou o download do Plus para 1.4.4.
