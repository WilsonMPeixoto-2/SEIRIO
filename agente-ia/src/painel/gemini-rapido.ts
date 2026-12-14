/**
 * Configuração rápida opcional do Google Gemini na tela de "Chave e modelo".
 *
 * Mantém o Assistente 100% multiprovedor: OpenRouter (`data_collection: "deny"`),
 * Ollama local, OpenAI, Anthropic e serviços compatíveis continuam disponíveis e
 * intactos. Este cartão apenas reduz o atrito para quem deseja começar com uma
 * chave do Google AI Studio, priorizando `gemini-4-hydrogen` quando presente no
 * `/models` da chave (ou fazendo fallback seguro para outro modelo Gemini
 * retornado pela API) e exibindo os avisos honestos sobre camada gratuita, cota
 * e LGPD.
 */

import {
  DOC_CHAVES,
  escolherModeloGeminiRapido,
  MODELO_GEMINI_PREFERIDO,
  SERVICOS,
  type EscolhaModeloGemini,
  type ModeloDisponivel,
  type Servico,
} from "../motor/provedor";
import { h, icone } from "./dom";

export const AVISO_GEMINI_GRATUITO_LGPD =
  "Camada gratuita (Free Tier) e LGPD: a API gratuita do Google AI Studio possui limites de cota; ao atingi-los, novas chamadas s\u00E3o bloqueadas sem ativa\u00E7\u00E3o autom\u00E1tica de cobran\u00E7a nem troca silenciosa para modelo pago. Na modalidade gratuita, o Google pode usar os dados enviados para melhorar seus produtos \u2014 avalie conforme a LGPD e as normas do \u00F3rg\u00E3o. Para exigir provedor sem reten\u00E7\u00E3o (data_collection: \"deny\"), use OpenRouter abaixo; para uso 100% local, use Ollama em Outro servi\u00E7o compat\u00EDvel.";

export interface ResultadoGeminiRapido {
  chave: string;
  modelos: ModeloDisponivel[];
  escolha: EscolhaModeloGemini;
}

export interface OpcoesGeminiRapido {
  /** Abre expandido quando acionado pelo atalho da tela inicial. */
  aberto?: boolean;
  /** Chave já salva somente quando o serviço atual é `gemini` (nunca expõe chave de outro serviço). */
  chaveInicial: string;
  /** Serviço atualmente salvo, para informar que a escolha atual continua preservada até ativar. */
  servicoAtual: Servico;
  /** Verdadeiro quando já existe chave salva em outro provedor (ex.: OpenRouter, Ollama, OpenAI). */
  temOutroConfigurado: boolean;
  /** Solicita permissão de host para `https://generativelanguage.googleapis.com/*` sob gesto do usuário. */
  autorizar(): Promise<boolean>;
  /** Consulta `GET /models` autenticado no Google Gemini para validar a chave e descobrir modelos. */
  listar(chave: string, signal: AbortSignal): Promise<ModeloDisponivel[]>;
  /** Persiste em `chrome.storage.local` e ativa Google Gemini no painel. */
  ativar(resultado: ResultadoGeminiRapido): Promise<void>;
  /** Preenche serviço, chave, catálogo e modelo sugerido no formulário multiprovedor sem salvar ainda. */
  preencherNoFormulario(resultado: ResultadoGeminiRapido): void;
  /** Atualiza o elemento único `role="status"` do diálogo. */
  reportar(texto: string, tipo?: "" | "ok" | "erro"): void;
  /** Informa se o diálogo continua aberto (evita gravar após Cancelar). */
  aindaAberto(): boolean;
}

export interface ControleGeminiRapido {
  elemento: HTMLDetailsElement;
  focarChave(): void;
  cancelar(): void;
}

export function mensagemStatusGeminiRapido(escolha: EscolhaModeloGemini): string {
  if (escolha.preferido) {
    return `Google Gemini ativado neste navegador. Modelo: ${escolha.modelo.id} (camada gratuita sujeita a limites de cota no AI Studio).`;
  }
  return `Google Gemini ativado com fallback seguro (${MODELO_GEMINI_PREFERIDO} ausente do cat\u00E1logo). Modelo: ${escolha.modelo.id}. Voc\u00EA pode trocar em Chave e modelo.`;
}

export function secaoGeminiRapido(o: OpcoesGeminiRapido): ControleGeminiRapido {
  const fora = (texto: string, url: string) => h("a", { href: url, target: "_blank", rel: "noopener noreferrer" }, texto);

  const chave = h("input", {
    id: "gemini-rapido-chave",
    type: "password",
    placeholder: SERVICOS.gemini.exemploChave,
    value: o.chaveInicial,
    autocomplete: "off",
    "aria-label": "Chave da API do Google AI Studio",
  });
  const verChave = h(
    "button",
    { class: "icone", type: "button", title: "Mostrar a chave do Google Gemini", "aria-label": "Mostrar a chave do Google Gemini" },
    icone("olho"),
  );
  verChave.addEventListener("click", () => {
    const escondida = chave.type === "password";
    chave.type = escondida ? "text" : "password";
    verChave.replaceChildren(icone(escondida ? "olhoCorte" : "olho"));
    const rotulo = escondida ? "Ocultar a chave do Google Gemini" : "Mostrar a chave do Google Gemini";
    verChave.title = rotulo;
    verChave.setAttribute("aria-label", rotulo);
  });

  const btnAtivar = h("button", { class: "primario", type: "button" }, "Ativar Google Gemini");
  const btnEscolher = h("button", { type: "button" }, "Testar e escolher modelo");
  const dicaModelo = h(
    "div",
    { class: "ajuda" },
    `Testa a chave em /models e prioriza ${MODELO_GEMINI_PREFERIDO} quando dispon\u00EDvel (ou sugere outro modelo Gemini retornado pela sua chave).`,
  );

  const nomeAtual = SERVICOS[o.servicoAtual].nome.replace(/ \(.*\)$/, "");
  const avisoPreservacao = o.temOutroConfigurado
    ? h(
        "div",
        { class: "ajuda" },
        `Sua configura\u00E7\u00E3o atual (${nomeAtual}) permanece intacta at\u00E9 voc\u00EA concluir a ativa\u00E7\u00E3o.`,
      )
    : null;

  const detalhes = h(
    "details",
    { class: "gemini-rapido", ...(o.aberto ? { open: true } : {}) },
    h(
      "summary",
      {},
      icone("faisca", 15),
      h(
        "span",
        {},
        h("strong", {}, "Configura\u00E7\u00E3o r\u00E1pida: Google Gemini (opcional)"),
        h("small", {}, "Ative com uma chave do Google AI Studio sem perder OpenRouter, Ollama ou outros servi\u00E7os."),
      ),
    ),
    h(
      "div",
      { class: "gemini-rapido-corpo" },
      avisoPreservacao,
      h(
        "div",
        { class: "campo" },
        h("label", { for: "gemini-rapido-chave" }, "Chave da API do Google AI Studio"),
        h("div", { class: "com-botao" }, chave, verChave),
        h(
          "div",
          { class: "ajuda" },
          "Crie ou gerencie a chave em ",
          fora(SERVICOS.gemini.painelChave!.texto, SERVICOS.gemini.painelChave!.url),
          ". ",
          fora("Ver limites do projeto", "https://aistudio.google.com/rate-limit"),
          " \u00B7 ",
          fora("Passo a passo", `${DOC_CHAVES}#gemini`),
          ". A chave fica guardada somente neste navegador (nunca na sincroniza\u00E7\u00E3o da conta).",
        ),
      ),
      h("div", { class: "nota atencao gemini-rapido-aviso" }, icone("alerta", 15), h("span", {}, AVISO_GEMINI_GRATUITO_LGPD)),
      dicaModelo,
      h("div", { class: "com-botao gemini-rapido-acoes" }, btnAtivar, btnEscolher),
    ),
  );

  let geracao = 0;
  let controle: AbortController | null = null;
  const travar = (sim: boolean) => {
    btnAtivar.disabled = sim;
    btnEscolher.disabled = sim;
  };
  const cancelar = () => {
    ++geracao;
    controle?.abort(new DOMException("cancelado", "AbortError"));
    controle = null;
    travar(false);
  };

  const executar = async (modo: "ativar" | "preencher"): Promise<void> => {
    const k = chave.value.trim();
    if (!k) {
      o.reportar("Informe a chave da API do Google AI Studio.", "erro");
      chave.focus();
      return;
    }
    cancelar();
    const minha = ++geracao;
    const ac = new AbortController();
    controle = ac;
    travar(true);
    o.reportar("Testando chave e consultando modelos do Google Gemini\u2026", "");
    try {
      const permitido = await o.autorizar();
      if (!o.aindaAberto() || minha !== geracao) return;
      if (!permitido) {
        o.reportar("O navegador n\u00E3o autorizou o acesso ao Google Gemini.", "erro");
        return;
      }
      let modelos: ModeloDisponivel[];
      try {
        modelos = await o.listar(k, ac.signal);
      } catch (e) {
        if (!o.aindaAberto() || minha !== geracao || ac.signal.aborted) return;
        o.reportar(`N\u00E3o foi poss\u00EDvel testar a chave do Google Gemini. ${(e as Error).message}`, "erro");
        return;
      }
      if (!o.aindaAberto() || minha !== geracao) return;
      const escolha = escolherModeloGeminiRapido(modelos);
      if (!escolha) {
        o.reportar("O cat\u00E1logo do Google Gemini n\u00E3o retornou modelos compat\u00EDveis para esta chave. Nenhum modelo foi ativado automaticamente.", "erro");
        return;
      }
      if (modo === "preencher") {
        o.preencherNoFormulario({ chave: k, modelos, escolha });
        detalhes.open = false;
        o.reportar(
          escolha.preferido
            ? `Chave validada. Modelo recomendado ${escolha.modelo.id} pr\u00E9-selecionado \u2014 confira abaixo e salve quando quiser.`
            : `Chave validada. ${MODELO_GEMINI_PREFERIDO} n\u00E3o apareceu no cat\u00E1logo; sugerimos ${escolha.modelo.id}. Escolha ou salve abaixo.`,
          "ok",
        );
        return;
      }
      try {
        await o.ativar({ chave: k, modelos, escolha });
      } catch {
        if (!o.aindaAberto() || minha !== geracao) return;
        o.reportar("N\u00E3o foi poss\u00EDvel salvar neste navegador. Confira o armazenamento e tente novamente.", "erro");
        return;
      }
    } finally {
      if (minha === geracao) {
        controle = null;
        travar(false);
      }
    }
  };

  btnAtivar.addEventListener("click", () => void executar("ativar"));
  btnEscolher.addEventListener("click", () => void executar("preencher"));
  chave.addEventListener("keydown", (ev) => {
    if (ev.key === "Enter") {
      ev.preventDefault();
      btnAtivar.click();
    }
  });

  return {
    elemento: detalhes,
    focarChave: () => chave.focus(),
    cancelar,
  };
}
