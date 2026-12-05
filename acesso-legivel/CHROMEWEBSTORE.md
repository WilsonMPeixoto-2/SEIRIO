# Dossiê Chrome Web Store — SEIRIO Login (`1.3.1`)

## Ficha da loja (Store Listing)

- **Nome (`manifest.json`):** `SEIRIO Login — Acesso Legível`
- **Resumo (`description`, 128/132 caracteres):**  
  `Facilita o login no SEI.Rio com botão de exibir senha, suporte ao preenchimento do Chrome, aviso de Caps Lock e zoom no CAPTCHA.`
- **Categoria:** Acessibilidade (`Accessibility`) ou Produtividade (`Productivity`)
- **Idioma:** Português (Brasil)
- **Site oficial:** `https://sei-rio-extensoes.vercel.app/`
- **Suporte:** `https://github.com/WilsonMPeixoto-2/SEIRIO/issues`
- **Política de Privacidade:** `https://sei-rio-extensoes.vercel.app/privacidade.html`
- **Ícones empacotados:** `icons/icon-16.png`, `icons/icon-48.png`, `icons/icon-128.png` (PNG RGBA originais)

## Propósito Único (Single Purpose)

> Melhorar a acessibilidade e a usabilidade exclusivamente na tela de login do sistema **SEI.Rio** (`https://prefeitura.sei.rio/sip/login.php`), restaurando um campo nativo `<input type="password">` compatível com o gerenciador de senhas do Chrome, com alternância segura para visualizar a senha, aviso de Caps Lock e ampliação visual opcional do CAPTCHA.

## Permissões e Código Remoto

- **`permissions`:** **nenhuma** (não solicita `storage`, `tabs`, `cookies`, `scripting` nem permissões opcionais).
- **`content_scripts` (`https://prefeitura.sei.rio/sip/login.php` e `https://prefeitura.sei.rio/sip/login.php?*`):** injeção estrita à página de login do SEI.Rio da Prefeitura do Rio de Janeiro (`all_frames: false`).
- **Código remoto:** **Não.** Apenas `login.js` e `login.css` estáticos, 100% locais e sem `eval`/`new Function`/requisições externas.

## Uso de Dados (Data Usage)

- **Coleta de dados:** **Nenhuma.** A extensão não lê nem envia credenciais para servidores externos, não usa armazenamento local nem cookies.
- **Notas para revisão:** A tela `https://prefeitura.sei.rio/sip/login.php` é pública (não requer login prévio para abrir o formulário de entrada): basta abrir o endereço no Chrome com a extensão instalada para verificar o campo `<input type="password">`, o botão **Mostrar senha** / **Ocultar senha**, o aviso de **Caps Lock** e o botão **Ampliar desafio** caso o CAPTCHA seja exibido.
