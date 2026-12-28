/**
 * Testes unitários/DOM (`linkedom`) da prateleira de modelos da rotina,
 * seletor pesquisável de Modelos no compositor e cartão de guia rápido.
 */

import { DOMParser as DOMParserLinkedom } from "linkedom";
import type { TelaAtual } from "../src/motor/motor";
import { MODELOS_ROTINA_GAD } from "../src/painel/modelos-rotina";
import { cartaoGuiaRapido, juntarComRascunho, menuDeModelos, secaoModelosRotina } from "../src/painel/modelos-ui";
import type { SkillUsuario } from "../src/painel/skills";
import { checar, secao } from "./util";

function comDom<T>(fn: (doc: Document) => T): T {
  const docAntes = (globalThis as { document?: unknown }).document;
  const doc = new DOMParserLinkedom().parseFromString("<!doctype html><html><body></body></html>", "text/html") as unknown as Document;
  (globalThis as { document?: unknown }).document = doc;
  try {
    return fn(doc);
  } finally {
    (globalThis as { document?: unknown }).document = docAntes;
  }
}

export function verificarPainelUx(): void {
  secao("painel-ux: juntarComRascunho");
  {
    checar("sem rascunho devolve apenas o texto novo", juntarComRascunho("", "/despacho") === "/despacho");
    checar("com rascunho preserva o texto anterior separado por linha em branco", juntarComRascunho("Nota previa", "Pedido novo") === "Nota previa\n\nPedido novo");
    checar("rascunho so com espacos nao cria quebra inicial", juntarComRascunho("   ", "Pedido novo") === "Pedido novo");
  }

  secao("painel-ux: prateleira de modelos da rotina na tela inicial");
  comDom((doc) => {
    const skillPropria: SkillUsuario = {
      id: "sk-1",
      nome: "Despacho Creche Parceira",
      slug: "despacho-creche",
      descricao: "Modelo salvo pela unidade",
      texto: "Instrucoes proprias da unidade",
    };
    const tela: TelaAtual = {
      acao: "procedimento_trabalhar",
      processo: { protocolo: "000704.010786/2026-93", tipo: "SDP" },
    };

    let caixa = "Rascunho ja escrito";
    let envios = 0;
    let personalizado = "";
    let ocultado = "";
    let criou = 0;

    const secaoEl = secaoModelosRotina({
      skills: [skillPropria],
      ocultos: [],
      tela,
      aoUsarTexto: (texto) => {
        caixa = juntarComRascunho(caixa, texto);
      },
      aoUsarSkill: (sk) => {
        caixa = juntarComRascunho(caixa, `/${sk.slug} `);
      },
      aoPersonalizar: (m) => {
        personalizado = m.id;
      },
      aoOcultar: (id) => {
        ocultado = id;
      },
      aoCriar: () => {
        criou += 1;
      },
    });
    doc.body.append(secaoEl);

    const cards = [...secaoEl.querySelectorAll(".modelo-card")];
    checar("renderiza skill propria primeiro e depois os 4 modelos prontos", cards.length === 5 && Boolean(cards[0]?.textContent?.includes("Despacho Creche Parceira")), cards.length);

    const btnUsarPrestacao = secaoEl.querySelector<HTMLButtonElement>(`button[data-acao="usar"][data-modelo="${MODELOS_ROTINA_GAD[0]!.id}"]`);
    checar("botao Usar existe com nome acessivel contendo Usar", Boolean(btnUsarPrestacao && btnUsarPrestacao.getAttribute("aria-label")?.startsWith("Usar")));
    btnUsarPrestacao?.dispatchEvent(new doc.defaultView!.Event("click", { bubbles: true }));
    checar("Usar preserva rascunho previo, inclui protocolo e nao dispara envio", caixa.startsWith("Rascunho ja escrito\n\n") && caixa.includes("000704.010786/2026-93") && envios === 0);

    const btnPers = secaoEl.querySelector<HTMLButtonElement>(`button[data-acao="personalizar"][data-modelo="${MODELOS_ROTINA_GAD[1]!.id}"]`);
    btnPers?.dispatchEvent(new doc.defaultView!.Event("click", { bubbles: true }));
    checar("Personalizar dispara callback com o modelo escolhido", personalizado === "gad-baixa-bens", personalizado);

    const btnOcultar = secaoEl.querySelector<HTMLButtonElement>(`button[data-acao="ocultar"][data-modelo="${MODELOS_ROTINA_GAD[2]!.id}"]`);
    btnOcultar?.dispatchEvent(new doc.defaultView!.Event("click", { bubbles: true }));
    checar("Ocultar dispara callback com o id do modelo pronto", ocultado === "gad-checklist-documental", ocultado);

    const btnCriar = secaoEl.querySelector<HTMLButtonElement>('button[data-acao="criar-modelo"]');
    btnCriar?.dispatchEvent(new doc.defaultView!.Event("click", { bubbles: true }));
    checar("botao + Criar modelo dispara callback de criacao", criou === 1, criou);
  });

  secao("painel-ux: menu pesquisavel de Modelos no compositor");
  comDom((doc) => {
    const skillPropria: SkillUsuario = {
      id: "sk-1",
      nome: "Relatorio Mensal GAD",
      slug: "relatorio-gad",
      descricao: "Resumo mensal",
      texto: "Instrucoes",
    };
    let escolhido = "";
    const menuEl = menuDeModelos({
      skills: [skillPropria],
      ocultos: ["gad-minuta-despacho"],
      aoUsarSkill: (sk) => {
        escolhido = `skill:${sk.slug}`;
      },
      aoUsarModelo: (m) => {
        escolhido = `modelo:${m.id}`;
      },
    });
    doc.body.append(menuEl);

    const itensIniciais = [...menuEl.querySelectorAll<HTMLButtonElement>('button[role="menuitem"]')];
    checar("lista skill propria e modelos prontos nao ocultados", itensIniciais.length === 4, itensIniciais.length);

    const busca = menuEl.querySelector<HTMLInputElement>('input[type="search"]');
    checar("campo de busca acessivel existe sem exigir /", busca !== null && Boolean(busca.getAttribute("aria-label")));
    if (busca) {
      busca.value = "baixa";
      busca.dispatchEvent(new doc.defaultView!.Event("input", { bubbles: true }));
    }
    const filtrados = [...menuEl.querySelectorAll<HTMLButtonElement>('button[role="menuitem"]')];
    checar("busca parcial filtra pelo nome do modelo sem depender de /", filtrados.length === 1 && Boolean(filtrados[0]?.textContent?.includes("Baixa de Bens")), filtrados.length);
    filtrados[0]?.dispatchEvent(new doc.defaultView!.Event("click", { bubbles: true }));
    checar("clique no item filtrado seleciona o modelo correspondente", escolhido === "modelo:gad-baixa-bens", escolhido);
  });

  secao("painel-ux: cartao guia rapido acessivel");
  comDom((doc) => {
    const guia = cartaoGuiaRapido();
    doc.body.append(guia);
    const sumario = guia.querySelector("summary");
    checar("guia rapido e um <details> recolhido por padrao", guia.tagName === "DETAILS" && !guia.hasAttribute("open"));
    checar("summary nao contem heading h1-h6 (acessibilidade Modern Web Guidance)", sumario !== null && sumario.querySelector("h1,h2,h3,h4,h5,h6") === null);
    checar("explica claramente que nunca assina nem tramita sem aprovacao", /nunca assino|n[ãa]o assino|aprova[çc][aã]o/i.test(guia.textContent ?? ""));
  });
}
