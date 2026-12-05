# Privacidade e permissões das extensões SEI.RIO

Informações sobre os pacotes publicados **SEI.RIO Essencial 1.4.8** e **Acesso Legível 1.3.0**, para instalação manual no Chrome. Cada edição tem um manifesto próprio. [Manifesto do Login 1.3.0](https://github.com/WilsonMPeixoto-2/sei-pro/blob/acesso-legivel-v1.3.0/acesso-legivel/manifest.json) · [Pacote e fontes do Essencial 1.4.8](https://github.com/WilsonMPeixoto-2/sei-pro/releases/tag/v3.9.5-rio.essencial-1.4.8)

## SEI.RIO Login

O script roda na página de login HTTPS de `prefeitura.sei.rio`, inclusive quando o endereço traz parâmetros. Ele facilita o uso dos campos do formulário e permite mostrar ou ocultar a senha por iniciativa do usuário. O gerenciador do Chrome fica responsável por guardar e sugerir credenciais, quando habilitado. O envio é feito pelo próprio formulário do SEI, ao acionar **Acessar**. [Código do Login](https://github.com/WilsonMPeixoto-2/sei-pro/tree/acesso-legivel-v1.3.0/acesso-legivel)

## SEI.RIO Essencial

A edição completa inclui as adaptações municipais para login, editor e árvore, além de módulos herdados do SEI Pro. O manifesto distribuído declara:

| Acesso no manifesto | Finalidade |
| --- | --- |
| `storage` | Guardar preferências e estado dos recursos da extensão no navegador. |
| `sidePanel` | Exibir os painéis laterais da extensão. |
| `alarms` | Programar verificações e tarefas dos recursos que usam alarmes do navegador. |
| `notifications`, `downloads` e `idle` | Permissões opcionais usadas por notificações, downloads e proteção de sessão, respectivamente. |
| Origens opcionais HTTPS e locais | Acessar serviços escolhidos pelo usuário nos recursos que pedem autorização de origem, como um provedor de IA compatível. |

Algumas preferências podem acompanhar o perfil quando a sincronização do Chrome estiver ativada. A chave do Assistente de IA fica no armazenamento local da extensão. Recursos opcionais que consultam serviços externos, como IA ou legislação, usam o serviço correspondente à ação pedida. Entradas enviadas ao provedor de IA ficam sujeitas às condições desse provedor. Use informações institucionais em serviços externos somente quando autorizado. [Política de referência do SEI Pro original](https://github.com/SEI-Pro/sei-pro/blob/v3.9.6/PRIVACY_POLICY.md) · [Revisão de permissões prevista para a edição municipal](continuity/SEI_RIO_EVOLUCAO_SELETIVA_3_9_6.md#ext-06--hosts-permissões-ia-finalidade-e-privacidade-cr-p0-antes-da-loja)

## Downloads e relatos

A central pública disponibiliza links para os arquivos no GitHub. O formulário de acesso é o do próprio SEI.Rio. Ao registrar uma falha, compartilhe a versão, a tela e os passos para reproduzir usando exemplos fictícios ou dados ocultados. [Central de downloads](https://sei-rio-extensoes.vercel.app/) · [Repositório municipal](https://github.com/WilsonMPeixoto-2/sei-pro)
