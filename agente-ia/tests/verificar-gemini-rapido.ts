/**
 * Interface da configuração rápida opcional do Google Gemini (linkedom).
 *
 * Verifica: ativação com `gemini-4-hydrogen`, fallback seguro quando o ID não
 * está em `/models`, preservação de provedores existentes (OpenRouter/Ollama),
 * avisos honestos de Free Tier / cota / LGPD, recusa de permissão, erros HTTP
 * (401/429/503), falha de armazenamento, cancelamento em voo e acessibilidade
 * sem colidir com seletores do formulário multiprovedor.
 */

import { DOMParser } from "linkedom";
import type { ModeloDisponivel, Servico } from "../src/motor/provedor";
import {
  AVISO_GEMINI_GRATUITO_LGPD,
  mensagemStatusGeminiRapido,
  secaoGeminiRapido,
  type OpcoesGeminiRapido,
  type ResultadoGeminiRapido,
} from "../src/painel/gemini-rapido";
import { checar, secao } from "./util";

const doc = new DOMParser().parseFromString("<html><body></body></html>", "text/html") as unknown as Document;
(globalThis as { document?: Document }).document = doc;

const esperar = () => new Promise((r) => setTimeout(r, 10));
const modelo = (id: string): ModeloDisponivel => ({ id, nome: id, contexto: 0, precoEntrada: 0, precoSaida: 0, imagem: null });
const botao = (raiz: ParentNode, texto: string) =>
  [...raiz.querySelectorAll("button")].find((b) => b.textContent?.trim() === texto) as HTMLButtonElement | undefined;

function montar(
  o: {
    aberto?: boolean;
    chaveInicial?: string;
    servicoAtual?: Servico;
    temOutroConfigurado?: boolean;
    permitir?: boolean;
    listar?: (chave: string, signal: AbortSignal) => Promise<ModeloDisponivel[]>;
    falharSalvar?: boolean;
  } = {},
) {
  let aberto = true;
  const ativacoes: ResultadoGeminiRapido[] = [];
  const preenchimentos: ResultadoGeminiRapido[] = [];
  const status: Array<{ texto: string; tipo: string }> = [];
  let autorizacoes = 0;
  let consultas = 0;

  const opcoes: OpcoesGeminiRapido = {
    aberto: o.aberto ?? true,
    chaveInicial: o.chaveInicial ?? "",
    servicoAtual: o.servicoAtual ?? "openrouter",
    temOutroConfigurado: o.temOutroConfigurado ?? false,
    autorizar: async () => {
      autorizacoes += 1;
      return o.permitir ?? true;
    },
    listar: async (chave, signal) => {
      consultas += 1;
      if (o.listar) return o.listar(chave, signal);
      return [modelo("gemini-2.5-flash"), modelo("gemini-4-hydrogen")];
    },
    ativar: async (r) => {
      if (o.falharSalvar) throw new Error("storage indisponivel");
      ativacoes.push(r);
    },
    preencherNoFormulario: (r) => preenchimentos.push(r),
    reportar: (texto, tipo = "") => status.push({ texto, tipo }),
    aindaAberto: () => aberto,
  };

  const ui = secaoGeminiRapido(opcoes);
  const campoChave = ui.elemento.querySelector("input#gemini-rapido-chave") as HTMLInputElement;
  return {
    ui,
    campoChave,
    ativacoes,
    preenchimentos,
    status,
    contagem: () => ({ autorizacoes, consultas }),
    fecharModal: () => {
      aberto = false;
      ui.cancelar();
    },
  };
}

export async function verificarGeminiRapidoUi(): Promise<void> {
  secao("gemini-rapido/ui: estrutura, avisos honestos e compatibilidade com seletores");
  {
    const { ui, campoChave } = montar({ aberto: false, servicoAtual: "openrouter", temOutroConfigurado: true });
    checar("comeca recolhido por padrao", !ui.elemento.hasAttribute("open"));
    checar("campo de chave tem aria-label proprio (nao colide com Chave do servico)", campoChave.getAttribute("aria-label") === "Chave da API do Google AI Studio");
    checar("nao tem role=status interno (preserva status unico do dialogo)", ui.elemento.querySelectorAll('[role="status"]').length === 0);
    const botoes = [...ui.elemento.querySelectorAll("button")].map((b) => b.textContent?.trim() ?? "");
    checar("nenhum botao comeca com Salvar (nao colide com botao principal)", botoes.every((t) => !/^Salvar/i.test(t)), botoes);
    const links = [...ui.elemento.querySelectorAll("a")];
    checar("link seguro para Google AI Studio apikey", links.some((a) => a.getAttribute("href") === "https://aistudio.google.com/apikey" && a.getAttribute("rel") === "noopener noreferrer"));
    checar("link seguro para limites do projeto", links.some((a) => a.getAttribute("href") === "https://aistudio.google.com/rate-limit"));
    const texto = ui.elemento.textContent ?? "";
    checar("exibe aviso de camada gratuita, cota sem cobranca automatica e LGPD", texto.includes(AVISO_GEMINI_GRATUITO_LGPD) && /Free Tier/.test(texto) && /LGPD/.test(texto) && /data_collection/.test(texto) && /Ollama/.test(texto));
    checar("avisa que configuracao atual do OpenRouter permanece intacta", /OpenRouter/.test(texto) && /permanece intacta/.test(texto));
    checar("nao preenche chave de outro provedor", campoChave.value === "");

    const olho = ui.elemento.querySelector('button[aria-label="Mostrar a chave do Google Gemini"]') as HTMLButtonElement | null;
    checar("botao de mostrar chave existe e alterna tipo", Boolean(olho) && campoChave.type === "password");
    olho?.click();
    checar("chave fica visivel ao clicar no olho", campoChave.type === "text" && olho?.getAttribute("aria-label") === "Ocultar a chave do Google Gemini");
    olho?.click();
    checar("chave volta a password", campoChave.type === "password");
  }

  secao("gemini-rapido/ui: validacao, permissao, erros HTTP e catalogo vazio");
  {
    const ctx = montar();
    botao(ctx.ui.elemento, "Ativar Google Gemini")!.click();
    await esperar();
    checar("chave vazia nao chama permissao nem rede", ctx.contagem().autorizacoes === 0 && ctx.contagem().consultas === 0 && ctx.ativacoes.length === 0);
    checar("chave vazia informa erro", /Informe a chave/i.test(ctx.status.at(-1)?.texto ?? "") && ctx.status.at(-1)?.tipo === "erro");
  }
  {
    const ctx = montar({ permitir: false });
    ctx.campoChave.value = "AIza-ficticia";
    botao(ctx.ui.elemento, "Ativar Google Gemini")!.click();
    await esperar();
    checar("permissao negada nao chama /models nem ativa", ctx.contagem().autorizacoes === 1 && ctx.contagem().consultas === 0 && ctx.ativacoes.length === 0);
    checar("permissao negada informa ao usuario", /n\u00E3o autorizou/i.test(ctx.status.at(-1)?.texto ?? ""));
  }
  {
    const ctx = montar({
      listar: async () => {
        throw new Error("Limite de uso ou cota atingida no Google Gemini (429).");
      },
    });
    ctx.campoChave.value = "AIza-cota";
    botao(ctx.ui.elemento, "Ativar Google Gemini")!.click();
    await esperar();
    checar("erro 429 nao ativa nem apaga chave digitada", ctx.ativacoes.length === 0 && ctx.campoChave.value === "AIza-cota");
    checar("erro 429 reporta cota", /cota/i.test(ctx.status.at(-1)?.texto ?? "") && ctx.status.at(-1)?.tipo === "erro");
  }
  {
    const ctx = montar({ listar: async () => [] });
    ctx.campoChave.value = "AIza-vazio";
    botao(ctx.ui.elemento, "Ativar Google Gemini")!.click();
    await esperar();
    checar("catalogo vazio nao ativa modelo", ctx.ativacoes.length === 0);
    checar("catalogo vazio explica que nenhum modelo foi ativado", /n\u00E3o retornou modelos compat\u00EDveis/i.test(ctx.status.at(-1)?.texto ?? ""));
  }

  secao("gemini-rapido/ui: sucesso com gemini-4-hydrogen, fallback seguro e modo escolher");
  {
    const ctx = montar({ listar: async () => [modelo("gemini-2.5-flash"), modelo("gemini-4-hydrogen")] });
    ctx.campoChave.value = "  AIza-ok  ";
    botao(ctx.ui.elemento, "Ativar Google Gemini")!.click();
    await esperar();
    checar("ativa com chave aparada e gemini-4-hydrogen preferido", ctx.ativacoes.length === 1 && ctx.ativacoes[0].chave === "AIza-ok" && ctx.ativacoes[0].escolha.modelo.id === "gemini-4-hydrogen" && ctx.ativacoes[0].escolha.preferido === true);
    const msg = mensagemStatusGeminiRapido(ctx.ativacoes[0].escolha);
    checar("mensagem final cita gemini-4-hydrogen e limites", msg.includes("gemini-4-hydrogen") && /AI Studio/.test(msg), msg);
  }
  {
    const ctx = montar({ listar: async () => [modelo("gemini-2.0-flash"), modelo("gemini-2.5-pro"), modelo("gemini-2.5-flash")] });
    ctx.campoChave.value = "AIza-fallback";
    botao(ctx.ui.elemento, "Ativar Google Gemini")!.click();
    await esperar();
    checar("sem hydrogen, ativa com fallback seguro gemini-2.5-flash", ctx.ativacoes.length === 1 && ctx.ativacoes[0].escolha.modelo.id === "gemini-2.5-flash" && ctx.ativacoes[0].escolha.preferido === false);
    const msg = mensagemStatusGeminiRapido(ctx.ativacoes[0].escolha);
    checar("mensagem de fallback informa ausencia de gemini-4-hydrogen e modelo escolhido", msg.includes("fallback") && msg.includes("gemini-4-hydrogen") && msg.includes("gemini-2.5-flash"), msg);
  }
  {
    const ctx = montar({ listar: async () => [modelo("gemini-2.5-flash"), modelo("gemini-2.5-pro")] });
    ctx.campoChave.value = "AIza-escolher";
    botao(ctx.ui.elemento, "Testar e escolher modelo")!.click();
    await esperar();
    checar("Testar e escolher preenche formulario sem salvar", ctx.ativacoes.length === 0 && ctx.preenchimentos.length === 1 && ctx.preenchimentos[0].escolha.modelo.id === "gemini-2.5-flash");
    checar("recolhe cartao rapido apos preencher formulario", !ctx.ui.elemento.open);
    checar("informa sucesso com sugestao no status", ctx.status.at(-1)?.tipo === "ok" && /gemini-2\.5-flash/.test(ctx.status.at(-1)?.texto ?? ""));
  }

  secao("gemini-rapido/ui: falha de armazenamento e cancelamento em voo");
  {
    const ctx = montar({ falharSalvar: true });
    ctx.campoChave.value = "AIza-erro-storage";
    botao(ctx.ui.elemento, "Ativar Google Gemini")!.click();
    await esperar();
    checar("falha de storage informa erro e mantem chave para nova tentativa", /N\u00E3o foi poss\u00EDvel salvar/.test(ctx.status.at(-1)?.texto ?? "") && ctx.campoChave.value === "AIza-erro-storage");
  }
  {
    let abortado = false;
    let resolver!: (lista: ModeloDisponivel[]) => void;
    const ctx = montar({
      listar: (_k, signal) =>
        new Promise<ModeloDisponivel[]>((res, rej) => {
          resolver = res;
          signal.addEventListener("abort", () => {
            abortado = true;
            rej(signal.reason);
          });
        }),
    });
    ctx.campoChave.value = "AIza-cancelado";
    botao(ctx.ui.elemento, "Ativar Google Gemini")!.click();
    await esperar();
    ctx.fecharModal();
    resolver([modelo("gemini-4-hydrogen")]);
    await esperar();
    checar("cancelar durante consulta aborta signal e nunca ativa", abortado && ctx.ativacoes.length === 0);
  }
}
