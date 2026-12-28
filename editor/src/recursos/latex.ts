import { h } from "@comum/ui/dom";
import { abrirDialogo } from "../ui/abrir";
import { avisarEditor } from "../ui/avisar";
import { colunaDeFormulario, linhaDeCampo } from "../ui/formulario";
import { escaparHtml } from "../util/html";
import { imagemParaDataUri } from "../util/imagem";
import type { Contexto, Recurso } from "./tipos";

/**
 * Equacao LaTeX (porte de `latex.js`): a formula vira imagem pelo servico CodeCogs e a imagem e EMBUTIDA no
 * documento como data URI PNG (o SEI nao deve depender de imagem hospedada fora). Protecao municipal: abrir o
 * dialogo, digitar ou chamar o global legado `updatePreviewLatex` NAO envia texto a terceiros; a requisicao so
 * ocorre mediante clique autentico (`ev.isTrusted`) no botao "Gerar previa externa", com aviso explicito,
 * codificacao por `encodeURIComponent` e validacao estrita de `data:image/png;base64,`. A conversao atrasada
 * de uma solicitacao antiga e ignorada e a formula vai no `alt`, escapada.
 */
const SERVICO = "https://latex.codecogs.com/png.latex?";
const GUIA = "https://pt.wikipedia.org/wiki/Ajuda:Guia_de_edi%C3%A7%C3%A3o/F%C3%B3rmulas_TeX";
const EDITOR_VISUAL = "https://editor.codecogs.com/";
const DATA_URI_PNG = /^data:image\/png;base64,/i;

interface Aberto {
  /** Instancia do editor onde o dialogo foi aberto: o <dialog> tira o foco, entao o Inserir nao pode adivinhar de novo. */
  ed: object;
  texto: HTMLTextAreaElement;
  previa: HTMLElement;
  geracao: number;
  pronta: boolean;
  falhou: boolean;
}

export const recurso: Recurso = {
  id: "latex",
  globais(c: Contexto) {
    let aberto: Aberto | null = null;
    const converter = c.imagemParaDataUri ?? ((src: string) => imagemParaDataUri(c.win as Window & typeof globalThis, src));
    const avisar = (t: string) => avisarEditor(c.doc, t);

    /** Invalida a previa atual sem enviar dados ao servico externo (tambem exposta como `updatePreviewLatex`). */
    function invalidar(): void {
      const a = aberto;
      if (!a) return;
      a.geracao += 1;
      a.previa.replaceChildren();
      a.pronta = false;
      a.falhou = false;
    }

    /** Envia a formula ao CodeCogs somente quando acionado explicitamente pelo usuario. */
    function gerarPrevia(): void {
      const a = aberto;
      if (!a) return;
      const formula = a.texto.value;
      invalidar();
      const geracao = a.geracao;
      if (formula.trim() === "") return;
      converter(`${SERVICO}${encodeURIComponent(formula)}`).then(
        (uri) => {
          if (aberto !== a || a.geracao !== geracao) return;
          if (!DATA_URI_PNG.test(uri)) {
            a.falhou = true;
            return;
          }
          a.previa.append(h("img", { src: uri, class: "img-base64" }));
          a.pronta = true;
        },
        () => {
          if (aberto === a && a.geracao === geracao) a.falhou = true;
        },
      );
    }

    function inserir(): boolean {
      const a = aberto;
      if (!a) return false;
      const formula = a.texto.value;
      if (formula.trim() === "") return (avisar("Digite a equação"), false);
      if (a.falhou) return (avisar("Não foi possível carregar a imagem da equação"), false);
      const imagem = a.previa.querySelector("img");
      if (!a.pronta || !imagem) return (avisar("Aguarde a equação carregar (clique em Gerar prévia externa) e tente de novo"), false);
      const ed = a.ed;
      const html = `<img class="img-base64" src="${escaparHtml(imagem.getAttribute("src") ?? "")}" alt="${escaparHtml(formula)}">`;
      c.adaptador.withEdit(ed, () => c.adaptador.insertHtml(ed, html));
      return true;
    }

    function openDialogLatex(this_: Element | null): void {
      const ed = c.adaptador.getInstance(this_);
      if (!ed) return;
      const texto = h("textarea", { id: "MathText", rows: "5" });
      texto.addEventListener("input", invalidar);
      const previa = h("div", { id: "latexPreview", style: "text-align:center;margin:12px;min-height:24px;" });
      const dialogo = abrirDialogo(c.doc, {
        titulo: "Inserir Equação",
        aoFechar: () => {
          aberto = null;
        },
        conteudo: colunaDeFormulario(
          linhaDeCampo("Digite a equação no formato LaTeX/Mathematics:", texto),
          h("p", { style: "font-size:12px;margin:0;" }, "A fórmula será enviada ao CodeCogs somente ao gerar a prévia. Não inclua dados protegidos."),
          h(
            "button",
            {
              type: "button",
              class: "spro-botao",
              onclick: (ev: Event) => {
                if (ev.isTrusted) gerarPrevia();
              },
            },
            "Gerar prévia externa",
          ),
          previa,
          h(
            "p",
            { style: "font-style:italic;font-size:12px;margin:0;" },
            "Consulte o ",
            h("a", { href: GUIA, target: "_blank", rel: "noopener noreferrer" }, "Guia de edição/Fórmulas TeX"),
            " para utilizar a linguagem LaTeX. Se preferir, utilize um ",
            h("a", { href: EDITOR_VISUAL, target: "_blank", rel: "noopener noreferrer" }, "editor visual de equações LaTeX"),
            ".",
          ),
          h(
            "div",
            { class: "spro-dialogo-rodape" },
            h(
              "button",
              {
                type: "button",
                class: "spro-botao primario",
                onclick: () => {
                  if (inserir()) dialogo.fechar();
                },
              },
              "Inserir",
            ),
          ),
        ),
      });
      aberto = { ed, texto, previa, geracao: 0, pronta: false, falhou: false };
      const selecionado = String(c.win.getSelection?.() ?? "").trim();
      if (selecionado !== "") texto.value = selecionado;
    }

    /** Compat: o antigo registrava um CKEDITOR.dialog (inexistente no CK5); o dialogo agora abre em `openDialogLatex`. */
    function getDialogLatex(): void {}

    return { updatePreviewLatex: invalidar, openDialogLatex, getDialogLatex };
  },
};
