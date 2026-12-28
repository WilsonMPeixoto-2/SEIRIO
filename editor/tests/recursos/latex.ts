import { criarAdaptador } from "../../src/adaptador";
import { recurso as latex } from "../../src/recursos/latex";
import type { Contexto } from "../../src/recursos/tipos";
import { clicar, dialogoAberto, digitar, tique, usarDocumento } from "../dialogo";
import { type CasoEditor, criarCk4, nosDoisEditores, primeiroP, selecionarTexto, ultimoInserido } from "../falsos";
import { checar, igual, secao } from "../util";

const BASE = "https://latex.codecogs.com/png.latex?";

type Conversao = { src: string; resolve: (v: string) => void; reject: (e: Error) => void };

function contexto(c: CasoEditor, conversoes: Conversao[]): Contexto {
  return {
    adaptador: criarAdaptador(c.win),
    doc: c.doc,
    win: c.win,
    base: "",
    checkOpcao: () => true,
    verifyOpcao: () => false,
    imagemParaDataUri: (src) => new Promise((resolve, reject) => conversoes.push({ src, resolve, reject })),
  };
}

const texto = (d: HTMLElement) => d.querySelector("#MathText") as HTMLTextAreaElement;
const img = (d: HTMLElement) => d.querySelector("#latexPreview img") as HTMLImageElement | null;

/** Dispara clique autentico (`isTrusted: true`) no botao "Gerar previa externa". */
function clicarPreviaAutentica(d: HTMLElement): void {
  const b = [...d.querySelectorAll("button")].find((x) => (x.textContent ?? "").trim() === "Gerar prévia externa");
  if (!b) throw new Error('botao "Gerar prévia externa" nao encontrado');
  const Ev = (b.ownerDocument.defaultView as unknown as { Event: typeof Event }).Event;
  const ev = new Ev("click", { bubbles: true });
  Object.defineProperty(ev, "isTrusted", { value: true });
  b.dispatchEvent(ev);
}

export async function verificarLatex(): Promise<void> {
  secao("recurso latex");
  await nosDoisEditores("latex", async (c: CasoEditor) => {
    usarDocumento(c.doc);
    const v = `[CK${c.versao}]`;
    const conversoes: Conversao[] = [];
    const g = latex.globais(contexto(c, conversoes)) as Record<string, (...a: unknown[]) => unknown>;
    igual(`latex ${v}: globais do contrato`, Object.keys(g).sort(), ["getDialogLatex", "openDialogLatex", "updatePreviewLatex"]);

    // abrir com texto selecionado preenche o campo, MAS nao envia nada ao servico externo
    selecionarTexto(c, primeiroP(c), "x");
    (c.win as unknown as Record<string, unknown>).getSelection = () => "x^2";
    g.openDialogLatex(null);
    const d = dialogoAberto(c.doc) as HTMLElement;
    igual(
      `latex ${v}: dialogo Inserir Equacao com o texto selecionado na caixa`,
      [d.querySelector("h2")?.textContent, texto(d).value],
      ["Inserir Equação", "x^2"],
    );
    checar(`latex ${v}: sem botao Cancelar`, ![...d.querySelectorAll("button")].some((b) => /cancelar/i.test(b.textContent ?? "")));
    checar(
      `latex ${v}: os links de ajuda abrem em outra aba sem vazar o opener`,
      [...d.querySelectorAll("a")].length === 2 &&
        [...d.querySelectorAll("a")].every((a) => a.getAttribute("target") === "_blank" && /noopener/.test(a.getAttribute("rel") ?? "")),
    );
    checar(`latex ${v}: exibe aviso explicito de envio ao CodeCogs`, /CodeCogs/.test(d.textContent ?? ""));
    igual(`latex ${v}: abrir dialogo com selecao NAO envia rede nem mostra imagem remota`, [conversoes.length, img(d)], [0, null]);

    // digitar ou chamar o global legado updatePreviewLatex NAO envia dados a terceiros
    digitar(texto(d), "x+y&z");
    g.updatePreviewLatex();
    igual(`latex ${v}: input e updatePreviewLatex legado nao disparam rede`, conversoes.length, 0);

    // clique sintetico (isTrusted=false) nao envia dados
    clicar(d, "Gerar prévia externa");
    igual(`latex ${v}: clique sintetico (isTrusted=false) nao dispara rede`, conversoes.length, 0);

    // clique autentico gera previa com encodeURIComponent e so exibe imagem apos conversao PNG
    clicarPreviaAutentica(d);
    igual(`latex ${v}: previa usa encodeURIComponent da formula`, conversoes.at(-1)?.src, `${BASE}${encodeURIComponent("x+y&z")}`);
    igual(`latex ${v}: antes da conversao nao ha img remota no DOM`, img(d), null);
    conversoes.at(-1)?.resolve("data:image/png;base64,FAKE");
    await tique();
    igual(
      `latex ${v}: depois de converter, o preview mostra o data URI PNG`,
      [img(d)?.getAttribute("src"), img(d)?.getAttribute("class")],
      ["data:image/png;base64,FAKE", "img-base64"],
    );

    // digitar novamente invalida a previa anterior sem enviar rede
    digitar(texto(d), "nova");
    igual(`latex ${v}: digitar invalida a previa anterior sem disparar rede`, [img(d), conversoes.length], [null, 1]);

    // resposta atrasada de uma geracao antiga nao sobrescreve a atual
    conversoes.length = 0;
    digitar(texto(d), "a");
    clicarPreviaAutentica(d);
    digitar(texto(d), "ab");
    clicarPreviaAutentica(d);
    conversoes[1]?.resolve("data:image/png;base64,NOVA");
    await tique();
    conversoes[0]?.resolve("data:image/png;base64,VELHA");
    await tique();
    igual(`latex ${v}: conversao atrasada de solicitacao antiga e ignorada`, img(d)?.getAttribute("src"), "data:image/png;base64,NOVA");

    // resposta que nao e data:image/png;base64, e rejeitada
    conversoes.length = 0;
    digitar(texto(d), "c");
    clicarPreviaAutentica(d);
    conversoes[0]?.resolve("data:image/svg+xml,<svg onload=alert(1)>");
    await tique();
    igual(`latex ${v}: resposta nao PNG nao e aceita na previa`, img(d), null);

    // limpar apaga o preview
    digitar(texto(d), "");
    checar(`latex ${v}: formula vazia limpa o preview`, img(d) === null);

    // inserir sem formula
    c.doc.body.querySelector(".spro-aviso")?.remove();
    const antes = ultimoInserido(c);
    clicar(d, "Inserir");
    await tique();
    checar(`latex ${v}: sem formula avisa e nao insere`, ultimoInserido(c) === antes && /Digite a equa/.test(c.doc.body.textContent ?? ""));

    // inserir enquanto converte
    conversoes.length = 0;
    digitar(texto(d), "E=mc^2");
    clicarPreviaAutentica(d);
    c.doc.body.querySelector(".spro-aviso")?.remove();
    clicar(d, "Inserir");
    await tique();
    checar(
      `latex ${v}: antes de a imagem ficar pronta avisa e nao insere`,
      ultimoInserido(c) === antes && /Aguarde/.test(c.doc.body.textContent ?? ""),
    );

    // inserir pronto
    conversoes[0]?.resolve("data:image/png;base64,PRONTA");
    await tique();
    clicar(d, "Inserir");
    await tique();
    igual(
      `latex ${v}: insere a imagem com a formula no alt`,
      ultimoInserido(c),
      '<img class="img-base64" src="data:image/png;base64,PRONTA" alt="E=mc^2">',
    );
    checar(`latex ${v}: o dialogo fecha`, !dialogoAberto(c.doc));

    // formula hostil: o alt sai escapado
    (c.win as unknown as Record<string, unknown>).getSelection = () => '"><script>alert(1)</script>';
    conversoes.length = 0;
    g.openDialogLatex(null);
    const d2 = dialogoAberto(c.doc) as HTMLElement;
    clicarPreviaAutentica(d2);
    conversoes[0]?.resolve("data:image/png;base64,H");
    await tique();
    clicar(d2, "Inserir");
    await tique();
    const html = ultimoInserido(c) ?? "";
    checar(
      `latex ${v}: formula com marcacao entra escapada no alt`,
      !html.includes("<script") && html.includes("&quot;&gt;&lt;script&gt;"),
      html,
    );

    // falha de conversao
    (c.win as unknown as Record<string, unknown>).getSelection = () => "";
    conversoes.length = 0;
    g.openDialogLatex(null);
    const d3 = dialogoAberto(c.doc) as HTMLElement;
    digitar(texto(d3), "z");
    clicarPreviaAutentica(d3);
    conversoes[0]?.reject(new Error("CORS"));
    await tique();
    c.doc.body.querySelector(".spro-aviso")?.remove();
    const antes3 = ultimoInserido(c);
    clicar(d3, "Inserir");
    await tique();
    checar(
      `latex ${v}: se a imagem nao carregou avisa e nao insere`,
      ultimoInserido(c) === antes3 && /não foi possível/i.test(c.doc.body.textContent ?? ""),
    );
  });

  // o "Inserir" usa a instancia capturada ao ABRIR o dialogo, mesmo que o foco mude depois (o <dialog> tira o foco do editor)
  {
    const f = criarCk4({
      secoes: [
        { nome: "txaEditor_1", titulo: "Corpo do Texto", html: "<p>a</p>" },
        { nome: "txaEditor_2", titulo: "Processo e Interessado", html: "<p>b</p>" },
      ],
    });
    usarDocumento(f.doc);
    const conv: Conversao[] = [];
    const ctx: Contexto = {
      adaptador: criarAdaptador(f.win),
      doc: f.doc,
      win: f.win,
      base: "",
      checkOpcao: () => true,
      verifyOpcao: () => false,
      imagemParaDataUri: (src) => new Promise((resolve, reject) => conv.push({ src, resolve, reject })),
    };
    const g = latex.globais(ctx) as Record<string, (...a: unknown[]) => unknown>;
    f.focar("txaEditor_1");
    (f.win as unknown as Record<string, unknown>).getSelection = () => "x";
    g.openDialogLatex(null);
    f.focar("txaEditor_2"); // o foco foi para outra secao editavel
    const d = dialogoAberto(f.doc) as HTMLElement;
    clicarPreviaAutentica(d);
    conv[0]?.resolve("data:image/png;base64,Z");
    await tique();
    clicar(d, "Inserir");
    await tique();
    igual(
      "latex: a equacao vai para a secao onde o dialogo foi aberto",
      [f.instancia("txaEditor_1").inseridos.length, f.instancia("txaEditor_2").inseridos.length],
      [1, 0],
    );
  }
}
