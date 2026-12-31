/**
 * Componentes de interface do painel para os Modelos da rotina (4ª CRE/GAD),
 * seletor pesquisável de Modelos no compositor e guia rápido de capacidades.
 *
 * Sem innerHTML e sem envio automático: clicar em qualquer modelo sempre
 * prepara o texto editável na caixa de mensagem preservando o rascunho atual.
 */

import type { TelaAtual } from "../motor/motor";
import { h, icone } from "./dom";
import { modelosVisiveis, montarPedidoModelo, type ModeloRotina } from "./modelos-rotina";
import type { SkillUsuario } from "./skills";

/** Acrescenta texto ao rascunho já digitado na caixa de mensagem sem apagá-lo. */
export function juntarComRascunho(rascunhoAtual: string, complemento: string): string {
  const atual = rascunhoAtual.trim();
  const novo = complemento.trim();
  if (!atual) return complemento;
  if (!novo) return rascunhoAtual;
  return `${atual}\n\n${complemento}`;
}

export interface OpcoesSecaoModelos {
  skills: readonly SkillUsuario[];
  ocultos: readonly string[];
  tela: TelaAtual | null;
  aoUsarTexto: (texto: string) => void;
  aoUsarSkill: (skill: SkillUsuario) => void;
  aoPersonalizar: (modelo: ModeloRotina) => void;
  aoOcultar: (id: string) => void;
  aoCriar: () => void;
  aoRestaurar?: () => void;
}

export interface OpcoesPesquisaDestaque {
  aoPesquisar: (termo: string) => void;
  aoAbrirFiltros: () => void;
}

const EXEMPLOS_PESQUISA = ["PDDE 2025", "COMLURB 4\u00AA CRE", "R.A 31"] as const;

/** Monta texto natural e limpo enviado ao chat quando o usuário usa a barra Pesquisar no SEI. */
export function formatarPedidoPesquisa(termo: string): string {
  return `Pesquisar no SEI: ${termo.trim()}`;
}

/** Cartão principal de pesquisa em destaque no topo do Assistente. */
export function cartaoPesquisaDestaque(op: OpcoesPesquisaDestaque): HTMLElement {
  const campo = h("input", {
    type: "search",
    class: "pesquisa-campo",
    placeholder: "Ex.: PDDE 2025, Top Rio, 4\u00AA CRE...",
    "aria-label": "Pesquisar processos e documentos no SEI",
  });
  const form = h(
    "form",
    {
      class: "pesquisa-form",
      onsubmit: (ev: Event) => {
        ev.preventDefault();
        const termo = campo.value.trim();
        if (!termo) {
          campo.focus();
          return;
        }
        op.aoPesquisar(termo);
      },
    },
    campo,
    h("button", { type: "submit", class: "primario btn-pesquisar" }, "Pesquisar"),
  );
  const chips = h(
    "div",
    { class: "pesquisa-chips", "aria-label": "Exemplos de pesquisa" },
    ...EXEMPLOS_PESQUISA.map((ex) =>
      h(
        "button",
        {
          type: "button",
          class: "pesquisa-chip",
          onclick: () => {
            campo.value = ex;
            campo.focus();
          },
        },
        ex,
      ),
    ),
  );
  return h(
    "section",
    { class: "pesquisa-destaque", "aria-label": "Pesquisar no SEI" },
    h(
      "div",
      { class: "pesquisa-topo" },
      h("span", { class: "pesquisa-titulo" }, icone("lupa", 15), h("strong", {}, "Pesquisar no SEI")),
      h(
        "button",
        {
          type: "button",
          class: "plana btn-filtros-pesquisa",
          "data-acao": "filtros-pesquisa",
          onclick: op.aoAbrirFiltros,
        },
        "Filtros",
      ),
    ),
    h("p", { class: "pesquisa-ajuda" }, "Busque por assunto, escola, ano, setor, pessoa ou c\u00F3digo."),
    form,
    chips,
  );
}

/** Prateleira de Modelos da rotina exibida na tela inicial do Assistente (Opção A: cartão limpo + menu discreto). */
export function secaoModelosRotina(op: OpcoesSecaoModelos): HTMLElement {
  const prontos = modelosVisiveis(op.ocultos);
  const lista = h("div", { class: "modelos-lista" });

  for (const sk of op.skills) {
    const aplicarSkill = () => op.aoUsarSkill(sk);
    const card = h(
      "article",
      {
        class: "modelo-card proprio",
        onclick: (ev: Event) => {
          const alvo = ev.target as HTMLElement | null;
          if (alvo?.closest("button, details, summary")) return;
          aplicarSkill();
        },
      },
      h(
        "div",
        { class: "modelo-topo" },
        h("strong", {}, sk.nome),
        h("span", { class: "etiqueta" }, "Meu modelo"),
      ),
      sk.descricao ? h("p", { class: "modelo-resumo" }, sk.descricao) : null,
      h(
        "div",
        { class: "modelo-acoes" },
        h(
          "button",
          {
            type: "button",
            class: "modelo-btn btn-usar-modelo",
            "data-acao": "usar-skill",
            "data-skill": sk.slug,
            "aria-label": `Preencher pedido: ${sk.nome}`,
            onclick: aplicarSkill,
          },
          "Preencher pedido",
        ),
      ),
    );
    lista.append(card);
  }

  for (const modelo of prontos) {
    const aplicarModelo = () => op.aoUsarTexto(montarPedidoModelo(modelo, op.tela));
    const menu = h(
      "details",
      { class: "modelo-menu", "data-modelo": modelo.id },
      h(
        "summary",
        {
          class: "modelo-menu-btn",
          title: "Mais op\u00E7\u00F5es deste modelo",
          "aria-label": `Op\u00E7\u00F5es de ${modelo.nome}`,
        },
        icone("maisPontos", 16),
      ),
      h(
        "div",
        { class: "modelo-menu-lista", role: "menu" },
        h(
          "button",
          {
            type: "button",
            role: "menuitem",
            class: "modelo-menu-item",
            "data-acao": "personalizar",
            "data-modelo": modelo.id,
            "aria-label": `Criar minha c\u00F3pia de ${modelo.nome}`,
            title: "Cria uma c\u00F3pia edit\u00E1vel salva nos seus modelos",
            onclick: () => {
              menu.open = false;
              op.aoPersonalizar(modelo);
            },
          },
          "Criar minha c\u00F3pia",
        ),
        h(
          "button",
          {
            type: "button",
            role: "menuitem",
            class: "modelo-menu-item",
            "data-acao": "ocultar",
            "data-modelo": modelo.id,
            "aria-label": `Ocultar ${modelo.nome} da lista`,
            title: "Oculta este modelo pronto (pode restaurar nas Configura\u00E7\u00F5es)",
            onclick: () => {
              menu.open = false;
              op.aoOcultar(modelo.id);
            },
          },
          "Ocultar da lista",
        ),
      ),
    );
    const card = h(
      "article",
      {
        class: "modelo-card",
        onclick: (ev: Event) => {
          const alvo = ev.target as HTMLElement | null;
          if (alvo?.closest("button, details, summary")) return;
          aplicarModelo();
        },
      },
      h("div", { class: "modelo-topo" }, h("strong", {}, modelo.nome), menu),
      h("p", { class: "modelo-resumo" }, modelo.resumo),
      h(
        "div",
        { class: "modelo-acoes" },
        h(
          "button",
          {
            type: "button",
            class: "modelo-btn btn-usar-modelo",
            "data-acao": "usar",
            "data-modelo": modelo.id,
            "aria-label": `Preencher pedido: ${modelo.nome}`,
            onclick: aplicarModelo,
          },
          "Preencher pedido",
        ),
      ),
    );
    lista.append(card);
  }

  if (!op.skills.length && !prontos.length) {
    lista.append(
      h(
        "div",
        { class: "modelos-vazio" },
        "Todos os modelos prontos est\u00E3o ocultos.",
        op.aoRestaurar
          ? h(
              "button",
              { type: "button", class: "plana", "data-acao": "restaurar-modelos", onclick: op.aoRestaurar },
              "Restaurar modelos prontos",
            )
          : null,
      ),
    );
  }

  return h(
    "section",
    { class: "modelos-rotina", "aria-label": "Modelos da rotina" },
    h(
      "div",
      { class: "secao-cabecalho" },
      h("span", { class: "secao-titulo" }, "Modelos da rotina"),
      h(
        "button",
        {
          type: "button",
          class: "plana btn-criar-modelo",
          "data-acao": "criar-modelo",
          onclick: op.aoCriar,
        },
        icone("mais", 14),
        "Criar modelo",
      ),
    ),
    h("p", { class: "modelos-ajuda" }, "Clique em um modelo para preencher o pedido abaixo \u2014 nada \u00E9 enviado automaticamente."),
    lista,
  );
}

export interface OpcoesMenuModelos {
  skills: readonly SkillUsuario[];
  ocultos: readonly string[];
  aoUsarSkill: (skill: SkillUsuario) => void;
  aoUsarModelo: (modelo: ModeloRotina) => void;
}

/** Conteúdo do popover do botão "Modelos" no compositor, com busca imediata por nome. */
export function menuDeModelos(op: OpcoesMenuModelos): HTMLElement {
  const prontos = modelosVisiveis(op.ocultos);
  const busca = h("input", {
    type: "search",
    class: "menu-busca",
    placeholder: "Filtrar modelos por nome...",
    "aria-label": "Filtrar modelos por nome",
  });
  const lista = h("div", { class: "menu-modelos-lista", role: "menu", "aria-label": "Lista de modelos" });

  const normalizar = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

  const desenhar = () => {
    const termo = normalizar(busca.value.trim());
    const casa = (texto: string) => !termo || normalizar(texto).includes(termo);
    const minhas = op.skills.filter((sk) => casa(`${sk.nome} ${sk.slug} ${sk.descricao}`));
    const padroes = prontos.filter((m) => casa(`${m.nome} ${m.resumo} ${m.contexto}`));

    const nos: Node[] = [];
    if (minhas.length) {
      nos.push(h("div", { class: "menu-grupo-titulo", role: "presentation" }, "Meus modelos"));
      for (const sk of minhas) {
        nos.push(
          h(
            "button",
            {
              type: "button",
              role: "menuitem",
              class: "menu-modelo-item",
              onclick: () => op.aoUsarSkill(sk),
            },
            h("strong", {}, sk.nome),
            sk.descricao ? h("small", {}, sk.descricao) : null,
          ),
        );
      }
    }
    if (padroes.length) {
      nos.push(h("div", { class: "menu-grupo-titulo", role: "presentation" }, "Modelos prontos (4ª CRE/GAD)"));
      for (const m of padroes) {
        nos.push(
          h(
            "button",
            {
              type: "button",
              role: "menuitem",
              class: "menu-modelo-item",
              onclick: () => op.aoUsarModelo(m),
            },
            h("strong", {}, m.nome),
            h("small", {}, m.resumo),
          ),
        );
      }
    }
    if (!nos.length) {
      nos.push(h("div", { class: "menu-vazio", role: "status" }, "Nenhum modelo encontrado para essa busca."));
    }
    lista.replaceChildren(...nos);
  };

  busca.addEventListener("input", desenhar);
  busca.addEventListener("keydown", (ev) => {
    const itens = [...lista.querySelectorAll<HTMLButtonElement>('button[role="menuitem"]')];
    if (!itens.length) return;
    const atual = itens.findIndex((b) => b.classList.contains("focado"));
    if (ev.key === "ArrowDown" || ev.key === "ArrowUp") {
      ev.preventDefault();
      const proximo = atual < 0
        ? (ev.key === "ArrowDown" ? 0 : itens.length - 1)
        : (atual + (ev.key === "ArrowDown" ? 1 : itens.length - 1)) % itens.length;
      itens.forEach((b, i) => b.classList.toggle("focado", i === proximo));
      return;
    }
    if (ev.key === "Enter") {
      ev.preventDefault();
      (itens[Math.max(0, atual)] ?? itens[0])?.click();
    }
  });
  desenhar();

  const caixa = h("div", { class: "menu-modelos" }, busca, lista);
  caixa.addEventListener("click", (ev) => ev.stopPropagation());
  return caixa;
}

/** Cartão recolhível em português claro explicando capacidades e limites do Assistente. */
export function cartaoGuiaRapido(): HTMLDetailsElement {
  return h(
    "details",
    { class: "guia-rapido" },
    h("summary", {}, h("strong", {}, "O que consigo fazer (e o que nunca faço sem você)")),
    h(
      "div",
      { class: "guia-rapido-corpo" },
      h(
        "ul",
        { class: "guia-rapido-lista" },
        h("li", {}, h("strong", {}, "Leitura e conferência:"), " leio processos, documentos internos e PDFs abertos no SEI para resumir, conferir datas e apontar pendências."),
        h("li", {}, h("strong", {}, "Apoio à redação e rotina:"), " monto checklists, quadros comparativos e rascunhos de despachos com seus modelos ou os modelos editáveis da 4ª CRE/GAD."),
        h("li", {}, h("strong", {}, "Controle humano sempre:"), " nunca assino, nunca tramito e nunca altero nada no SEI sem a sua aprovação explícita em cartão de confirmação."),
      ),
    ),
  );
}
