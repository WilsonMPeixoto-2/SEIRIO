/**
 * Testes unitários/DOM (`linkedom`) da prateleira de modelos da rotina,
 * seletor pesquisável de Modelos no compositor e cartão de guia rápido.
 */

import { DOMParser as DOMParserLinkedom } from "linkedom";
import type { TelaAtual } from "../src/motor/motor";
import { recarregarIntocados, type CampoDaConfig } from "../src/painel/campos-config";
import { configPadrao } from "../src/painel/config";
import { revelarCampoInvalido, rodapeCreditosAgpl, secaoAparencia, secaoBuscaLocal, secaoOpcoesAvancadas } from "../src/painel/config-ui";
import { MODELOS_ROTINA_GAD } from "../src/painel/modelos-rotina";
import { cartaoGuiaRapido, cartaoPesquisaDestaque, formatarPedidoPesquisa, juntarComRascunho, menuDeModelos, secaoModelosRotina } from "../src/painel/modelos-ui";
import { renderizarAtividadeGrupo, agruparItensConversa, type ItemAtividade } from "../src/painel/atividade-ui";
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

export async function verificarPainelUx(): Promise<void> {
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
    checar("explica em linguagem simples que clicar preenche sem enviar automaticamente", /nada é enviado automaticamente/i.test(secaoEl.textContent ?? ""));
    checar("nao repete etiqueta 4a CRE/GAD em todos os cartoes prontos", !secaoEl.querySelector(".modelo-card:not(.proprio) .etiqueta"));

    const btnUsarPrestacao = secaoEl.querySelector<HTMLButtonElement>(`button[data-acao="usar"][data-modelo="${MODELOS_ROTINA_GAD[0]!.id}"]`);
    checar("botao principal usa texto claro Preencher pedido", Boolean(btnUsarPrestacao && btnUsarPrestacao.textContent === "Preencher pedido" && btnUsarPrestacao.getAttribute("aria-label")?.includes("Prestação de Contas")));
    btnUsarPrestacao?.dispatchEvent(new doc.defaultView!.Event("click", { bubbles: true }));
    checar("Preencher pedido preserva rascunho previo e inclui protocolo sem limpar texto", caixa.startsWith("Rascunho ja escrito\n\n") && caixa.includes("000704.010786/2026-93"));

    const menuOpcoes = secaoEl.querySelector<HTMLDetailsElement>(`details.modelo-menu[data-modelo="${MODELOS_ROTINA_GAD[1]!.id}"]`);
    checar("menu discreto de opcoes existe no cartao pronto", Boolean(menuOpcoes && menuOpcoes.querySelector("summary")?.getAttribute("aria-label")?.includes("Baixa de Bens")));
    const btnPers = secaoEl.querySelector<HTMLButtonElement>(`button[data-acao="personalizar"][data-modelo="${MODELOS_ROTINA_GAD[1]!.id}"]`);
    checar("acao secundaria tem rotulo claro Criar minha copia", btnPers?.textContent === "Criar minha cópia", btnPers?.textContent);
    btnPers?.dispatchEvent(new doc.defaultView!.Event("click", { bubbles: true }));
    checar("Criar minha copia dispara callback com o modelo escolhido", personalizado === "gad-baixa-bens", personalizado);

    const btnOcultar = secaoEl.querySelector<HTMLButtonElement>(`button[data-acao="ocultar"][data-modelo="${MODELOS_ROTINA_GAD[2]!.id}"]`);
    checar("acao de ocultar tem rotulo claro Ocultar da lista", btnOcultar?.textContent === "Ocultar da lista", btnOcultar?.textContent);
    btnOcultar?.dispatchEvent(new doc.defaultView!.Event("click", { bubbles: true }));
    checar("Ocultar da lista dispara callback com o id do modelo pronto", ocultado === "gad-checklist-documental", ocultado);

    const btnCriar = secaoEl.querySelector<HTMLButtonElement>('button[data-acao="criar-modelo"]');
    btnCriar?.dispatchEvent(new doc.defaultView!.Event("click", { bubbles: true }));
    checar("botao + Criar modelo dispara callback de criacao", criou === 1, criou);
  });

  secao("painel-ux 1.5.16: pedido de pesquisa limpo e atividade recolhivel sem vermelho falso");
  {
    const pedido = formatarPedidoPesquisa("TOP RIO CRE");
    checar("pedido de pesquisa e natural e sem jargao tecnico", pedido === "Pesquisar no SEI: TOP RIO CRE" && !/multi-metadados|busca inteligente/i.test(pedido), pedido);
  }
  comDom((doc) => {
    const passosOk: ItemAtividade[] = [
      { tipo: "tool", rotulo: "Busca inteligente: Top Rio", nome: "processos_buscar_inteligente", estado: "ok" },
      { tipo: "tool", rotulo: "Pesquisar no SEI: \"Top Rio\"", nome: "processos_pesquisar", estado: "ok" },
    ];
    const elOk = renderizarAtividadeGrupo(passosOk);
    doc.body.append(elOk);
    checar("consultas concluidas ficam recolhidas em um bloco calmo", elOk.tagName === "DETAILS" && !elOk.hasAttribute("open") && elOk.classList.contains("ok") && Boolean(elOk.querySelector("summary")?.textContent?.includes("Consultou o SEI (2 etapas)")), elOk.outerHTML);

    const passosAviso: ItemAtividade[] = [
      { tipo: "tool", rotulo: "Listar processos da unidade", nome: "processos_listar", estado: "aviso", detalhe: "Caixa filtrada no SEI (visualização detalhada)." },
    ];
    const elAviso = renderizarAtividadeGrupo(passosAviso);
    doc.body.append(elAviso);
    checar("leitura com filtro/paginacao usa estado calmo aviso (nunca falha vermelha) e nasce recolhida", elAviso.classList.contains("aviso") && !elAviso.classList.contains("falha") && !elAviso.hasAttribute("open"), elAviso.outerHTML);

    const passosFalha: ItemAtividade[] = [
      { tipo: "tool", rotulo: "Pesquisar no SEI: Top Rio", nome: "processos_pesquisar", estado: "falha", detalhe: "Consulta indisponível no SEI no momento." },
    ];
    const elFalha = renderizarAtividadeGrupo(passosFalha);
    doc.body.append(elFalha);
    checar("erro real abre o bloco automaticamente para visibilidade", elFalha.classList.contains("falha") && elFalha.hasAttribute("open"), elFalha.outerHTML);

    const blocos = agruparItensConversa([
      { tipo: "usuario", texto: "Pesquisar no SEI: TOP RIO CRE" },
      { tipo: "tool", rotulo: "Busca 1", estado: "ok" },
      { tipo: "tool", rotulo: "Busca 2", estado: "aviso", detalhe: "Caixa filtrada" },
      { tipo: "tool", rotulo: "Atribuir processo", estado: "ok", acao: "acao-1" },
      { tipo: "agente", texto: "Pronto." },
    ]);
    checar("agrupa apenas leituras consecutivas e mantem escrita com Desfazer visivel fora do grupo", blocos.length === 4 && blocos[1]?.tipo === "grupo-atividade" && blocos[1].itens.length === 2 && blocos[2]?.tipo === "item" && blocos[2].item.tipo === "tool" && blocos[2].item.acao === "acao-1", blocos);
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
    const listaRole = menuEl.querySelector(".menu-modelos-lista");
    checar("busca fica fora de role=menu e a lista interna carrega role=menu", listaRole?.getAttribute("role") === "menu" && busca?.closest('[role="menu"]') === null);
    let clicouFora = 0;
    doc.body.addEventListener("click", () => {
      clicouFora += 1;
    });
    const tituloGrupo = menuEl.querySelector(".menu-grupo-titulo");
    tituloGrupo?.dispatchEvent(new doc.defaultView!.Event("click", { bubbles: true }));
    checar("clique em titulo de grupo dentro do popover nao propaga para fechar menu", clicouFora === 0, clicouFora);
    checar("campo de busca acessivel existe sem exigir /", busca !== null && Boolean(busca.getAttribute("aria-label")));
    if (busca) {
      busca.value = "baixa";
      busca.dispatchEvent(new doc.defaultView!.Event("input", { bubbles: true }));
    }
    const filtrados = [...menuEl.querySelectorAll<HTMLButtonElement>('button[role="menuitem"]')];
    checar("busca parcial filtra pelo nome do modelo sem depender de /", filtrados.length === 1 && Boolean(filtrados[0]?.textContent?.includes("Baixa de Bens")), filtrados.length);
    if (busca) {
      const evDown = new doc.defaultView!.Event("keydown", { bubbles: true, cancelable: true }) as KeyboardEvent;
      Object.defineProperty(evDown, "key", { value: "ArrowDown" });
      busca.dispatchEvent(evDown);
      const evEnter = new doc.defaultView!.Event("keydown", { bubbles: true, cancelable: true }) as KeyboardEvent;
      Object.defineProperty(evEnter, "key", { value: "Enter" });
      busca.dispatchEvent(evEnter);
    }
    checar("teclado ArrowDown + Enter na busca ativa o modelo filtrado", escolhido === "modelo:gad-baixa-bens", escolhido);
  });

  secao("painel-ux: cartao de pesquisa destacada na tela inicial");
  comDom((doc) => {
    let pesquisado = "";
    let abriuFiltros = 0;
    const card = cartaoPesquisaDestaque({
      aoPesquisar: (termo) => {
        pesquisado = termo;
      },
      aoAbrirFiltros: () => {
        abriuFiltros += 1;
      },
    });
    doc.body.append(card);

    const campo = card.querySelector<HTMLInputElement>('input[type="search"]');
    const form = card.querySelector<HTMLFormElement>("form");
    const btnPesquisar = card.querySelector<HTMLButtonElement>('button[type="submit"]');
    const btnFiltros = card.querySelector<HTMLButtonElement>('button[data-acao="filtros-pesquisa"]');
    const chips = [...card.querySelectorAll<HTMLButtonElement>("button.pesquisa-chip")];
    checar("exibe campo de busca, botao primario Pesquisar, botao Filtros e exemplos clicaveis", Boolean(campo && form && btnPesquisar?.classList.contains("primario") && btnFiltros && chips.length >= 2));

    // Submissao vazia nao dispara pesquisa
    form?.dispatchEvent(new doc.defaultView!.Event("submit", { bubbles: true, cancelable: true }));
    checar("submissao vazia nao dispara busca", pesquisado === "");

    // Clicar em exemplo preenche o campo sem disparar busca automatica
    chips[0]?.dispatchEvent(new doc.defaultView!.Event("click", { bubbles: true }));
    checar("chip de exemplo preenche o campo sem enviar sozinho", Boolean(campo?.value.trim()) && pesquisado === "", campo?.value);

    // Submeter com termo chama aoPesquisar com texto limpo
    if (campo) campo.value = "  pdde qualidade 2025 escola plinio  ";
    form?.dispatchEvent(new doc.defaultView!.Event("submit", { bubbles: true, cancelable: true }));
    checar("submeter envia o termo limpo para aoPesquisar", pesquisado === "pdde qualidade 2025 escola plinio", pesquisado);

    // Botao de filtros abre o modal de pesquisa guiada
    btnFiltros?.dispatchEvent(new doc.defaultView!.Event("click", { bubbles: true }));
    checar("botao Filtros dispara callback aoAbrirFiltros", abriuFiltros === 1, abriuFiltros);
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

  secao("painel-ux: configuracoes em 2 niveis, aparencia e creditos AGPL");
  comDom((doc) => {
    let escolhido = "";
    const ap = secaoAparencia({
      valorInicial: "auto",
      efetivoAuto: "claro",
      aoMudar: (v) => {
        escolhido = v;
      },
    });
    doc.body.append(ap.elemento);
    const label = ap.elemento.querySelector<HTMLLabelElement>('label[for="campo-aparencia-painel"]');
    const opts = [...ap.select.querySelectorAll("option")];
    checar("aparencia tem label explicito conectado ao select com 3 opcoes", label !== null && ap.select.id === "campo-aparencia-painel" && opts.length === 3);
    checar("opcao auto anuncia tema efetivo atual", opts[0]?.textContent === "Automático (atualmente claro)", opts[0]?.textContent);
    ap.definir("escuro");
    ap.select.dispatchEvent(new doc.defaultView!.Event("change", { bubbles: true }));
    checar("mudanca no select chama aoMudar com escuro", escolhido === "escuro", escolhido);

    ap.atualizar("auto", "escuro");
    checar("atualizar sincroniza valor e rotulo do auto", ap.select.value === "auto" && opts[0]?.textContent === "Automático (atualmente escuro)");

    const base = configPadrao();
    const campoTema: CampoDaConfig = {
      ler: () => ap.select.value,
      escrever: (v) => ap.definir(v as "auto" | "claro" | "escuro"),
      de: (c) => c.tema,
    };
    const trocados = recarregarIntocados([campoTema], base, { ...base, tema: "claro" });
    checar("recarregarIntocados atualiza select de aparencia quando nao editado", trocados === 1 && ap.select.value === "claro");

    const resumo = doc.createElement("small");
    resumo.textContent = "Regras, conectores e gasto";
    const grupoInterno = doc.createElement("details");
    grupoInterno.className = "grupo";
    const controleInterno = doc.createElement("details") as HTMLDetailsElement;
    controleInterno.className = "avancado";
    controleInterno.textContent = "Conectores externos";
    grupoInterno.append(controleInterno);
    const avancadas = secaoOpcoesAvancadas(resumo, grupoInterno);
    doc.body.append(avancadas);
    const sumAv = avancadas.querySelector("summary");
    checar("opcoes avancadas nasce recolhida e sem heading no summary", avancadas.tagName === "DETAILS" && !avancadas.hasAttribute("open") && sumAv !== null && sumAv.querySelector("h1,h2,h3,h4,h5,h6") === null);
    checar("opcoes avancadas preserva os grupos avancados internos", Boolean(avancadas.textContent?.includes("Conectores externos")));

    revelarCampoInvalido(controleInterno);
    checar(
      "revelarCampoInvalido abre tambem details.opcoes-avancadas, details.grupo e o controle interno",
      avancadas.hasAttribute("open") && grupoInterno.hasAttribute("open") && controleInterno.open === true,
    );

    const creditos = rodapeCreditosAgpl();
    checar(
      "rodape preserva creditos SEIRIO Plus, SEI Pro Lab, Pedro Soares e GNU AGPL-3.0",
      /SEIRIO Plus/.test(creditos.textContent ?? "") && /SEI Pro Lab/.test(creditos.textContent ?? "") && /Pedro Soares/.test(creditos.textContent ?? "") && /AGPL-3\.0/.test(creditos.textContent ?? ""),
    );
  });

  secao("painel-ux: secaoBuscaLocal (indice local + apelidos de busca em Opcoes avancadas)");
  await comDom(async (doc) => {
    let limpezas = 0;
    let textoSalvo = "";
    const ui = secaoBuscaLocal({
      contagemInicial: 14,
      apelidosIniciais: "RA 31 = 04.31., E.M. Plínio Casado",
      aoLimparIndice: async () => {
        limpezas++;
        return 0;
      },
      aoSalvarApelidos: async (t) => {
        textoSalvo = t;
        return { erros: [] };
      },
    });
    doc.body.append(ui.elemento);
    checar("mostra contagem inicial de processos indexados", Boolean(ui.elemento.textContent?.includes("14 processos indexados")));
    const btnLimpar = ui.elemento.querySelector<HTMLButtonElement>("button.btn-limpar-indice");
    checar("existe botao Limpar indice local de busca", Boolean(btnLimpar && /Limpar .*busca/i.test(btnLimpar.textContent ?? "")));
    btnLimpar?.click();
    await new Promise((r) => setTimeout(r, 0));
    checar("clicar em limpar zera contador e chama aoLimparIndice", limpezas === 1 && Boolean(ui.elemento.textContent?.includes("0 processos indexados")), ui.elemento.textContent);

    const ta = ui.elemento.querySelector<HTMLTextAreaElement>("textarea");
    const btnSalvar = ui.elemento.querySelector<HTMLButtonElement>("button.btn-salvar-apelidos");
    checar("textarea traz apelidos iniciais e botao de salvar", Boolean(ta?.value.includes("RA 31") && btnSalvar));
    if (ta) ta.value = "linha invalida sem igual";
    btnSalvar?.click();
    await new Promise((r) => setTimeout(r, 0));
    checar("valida formato dos apelidos sem salvar texto invalido", textoSalvo === "" && Boolean(ui.elemento.textContent?.includes("formato")), ui.elemento.textContent);

    if (ta) ta.value = "creches = creche parceira, termo de colaboração";
    btnSalvar?.click();
    await new Promise((r) => setTimeout(r, 0));
    checar("salva apelidos validos e exibe confirmacao", textoSalvo.includes("creche parceira") && Boolean(ui.elemento.textContent?.includes("salvos")), { textoSalvo, txt: ui.elemento.textContent });
  });
}
