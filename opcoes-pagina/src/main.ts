/**
 * Cola da pagina de opcoes (html/options.html): produto, render, abas, busca,
 * restaurar e os botoes. A logica fica nos modulos; aqui so se liga.
 */

import { OPCOES_AVISO } from "@comum/opcoes/avisoAtribuicao";
import {
  type ApiLocalSegredos,
  type ApiSync,
  armazemSegredosLocal,
  armazemSync,
  baixarTexto,
  interpretar,
  medirEspaco,
  mensagemEstouro,
  prepararImportacao,
  reidratarSegredos,
  separarSegredos,
  serializar,
} from "./armazenamento";
import { conferirFaixaAviso, ligarPermissaoAviso, limparDadosAviso } from "./avisoAtribuicao";
import { filtrar } from "./busca";
import {
  aplicarConfigGeral,
  atualizarContagens,
  atualizarCores,
  atualizarDependencias,
  coletarConfigGeral,
  definirEscolhasDinamicas,
} from "./config";
import { avisar } from "./dialogo";
import { type ApiLocal, AVISO_SEM_HIPOTESES, lerHipoteses } from "./listas";
import { adicionarPerfil, coletarPerfis, ligarLista, restaurarPerfis } from "./perfis";
import { contextoDoManifesto, montarComplementos, montarGeral } from "./render";

declare const browser: typeof chrome | undefined;

const api: typeof chrome = typeof browser !== "undefined" ? browser : chrome;
const $ = <T extends HTMLElement>(sel: string): T => document.querySelector(sel) as T;

function ligarAbas(): void {
  const abas = [...document.querySelectorAll<HTMLElement>('[role="tab"]')];
  const ativar = (alvo: HTMLElement): void => {
    for (const a of abas) {
      const ligado = a === alvo;
      a.setAttribute("aria-selected", String(ligado));
      a.tabIndex = ligado ? 0 : -1;
      const painel = document.getElementById(a.getAttribute("aria-controls") ?? "");
      if (painel) painel.hidden = !ligado;
    }
  };
  for (const a of abas) a.addEventListener("click", () => ativar(a));
  $('[role="tablist"]').addEventListener("keydown", (ev) => {
    const i = abas.findIndex((a) => a.getAttribute("aria-selected") === "true");
    const k = (ev as KeyboardEvent).key;
    const prox = k === "ArrowRight" ? abas[(i + 1) % abas.length] : k === "ArrowLeft" ? abas[(i - 1 + abas.length) % abas.length] : null;
    if (prox) {
      ativar(prox);
      prox.focus();
    }
  });
}

/** Secoes abertas/fechadas: so por sessao da aba (nada novo no sync). */
function lembrarSecoes(raiz: ParentNode): void {
  const chave = "seipro-opcoes-secoes";
  try {
    const salvo = JSON.parse(sessionStorage.getItem(chave) ?? "null") as Record<string, boolean> | null;
    for (const s of raiz.querySelectorAll<HTMLElement>("details.secao")) {
      const id = s.getAttribute("data-secao") ?? "";
      if (salvo && id in salvo) {
        if (salvo[id]) s.setAttribute("open", "");
        else s.removeAttribute("open");
      }
      s.addEventListener("toggle", () => {
        if (s.hasAttribute("data-aberta-antes")) return; // a busca mexe em "open"; isso nao e escolha do usuario
        try {
          const atual = JSON.parse(sessionStorage.getItem(chave) ?? "{}") as Record<string, boolean>;
          atual[id] = s.hasAttribute("open");
          sessionStorage.setItem(chave, JSON.stringify(atual));
        } catch {}
      });
    }
  } catch {}
}

async function iniciar(): Promise<void> {
  const manifesto = api.runtime.getManifest();
  const ctx = contextoDoManifesto(manifesto);
  $(".name-space").textContent = manifesto.short_name ?? "";
  document.title = `Configurações | ${manifesto.short_name ?? ""}`;
  const icone = manifesto.icons?.["32"];
  if (icone) $<HTMLImageElement>(".icon-space").src = `../${icone}`;

  const geral = montarGeral(ctx);
  const complementos = montarComplementos(ctx);
  $("#geral-conteudo").append(geral);
  $("#complementos-conteudo").append(complementos);
  const painel = document.body;
  lembrarSecoes(geral);
  ligarAbas();

  ligarPermissaoAviso(
    painel,
    (p) => api.permissions.request({ permissions: p as chrome.runtime.ManifestPermissions[] }),
    (msg) => void avisar("atencao", msg),
  );

  const lista = $("#perfis");
  ligarLista(lista);
  $("#new").addEventListener("click", () => adicionarPerfil(lista));

  const atualizar = (): void => {
    atualizarDependencias(painel);
    atualizarCores(painel);
    atualizarContagens(painel);
  };
  for (const alvo of [geral, complementos]) {
    alvo.addEventListener("change", atualizar);
    alvo.addEventListener("input", atualizar);
  }

  const busca = $<HTMLInputElement>("#busca");
  busca.addEventListener("input", () => {
    const n = filtrar(geral, busca.value);
    $("#sem-resultado").hidden = busca.value.trim() === "" || n > 0;
  });
  busca.addEventListener("keydown", (ev) => {
    if ((ev as KeyboardEvent).key !== "Escape" || busca.value === "") return;
    busca.value = "";
    busca.dispatchEvent(new Event("input"));
  });

  const armazem = armazemSync(api as unknown as ApiSync);
  const armazemSegredos = armazemSegredosLocal(api as unknown as ApiLocalSegredos);
  const dadosSync = interpretar(await armazem.obter());
  const segredosLocais = await armazemSegredos.obter();
  const migracao = separarSegredos(dadosSync);
  if (migracao.tinhaSegredos) {
    // Migra segredos legados do storage.sync para o storage.local da maquina e limpa a nuvem.
    for (const [chave, vals] of Object.entries(migracao.segredos)) {
      segredosLocais[chave] = { ...vals, ...(segredosLocais[chave] ?? {}) };
    }
    try {
      await armazemSegredos.gravar(segredosLocais);
      await armazem.gravar(serializar(migracao.publico));
    } catch (e) {
      console.warn("SEIRIO Plus: falha ao migrar credenciais legadas para armazenamento local.", e);
    }
  }
  const dados = reidratarSegredos(migracao.publico, segredosLocais);
  // Hipoteses legais lidas do SEI quando o usuario abriu um processo; antes de aplicar o gravado, para ele achar a opcao na lista.
  definirEscolhasDinamicas(painel, "newdocsigilo", await lerHipoteses(api as unknown as ApiLocal), AVISO_SEM_HIPOTESES);
  // Dado gravado fora do formato nao pode deixar a pagina sem botoes: sem Salvar/Carregar o usuario nao teria como se recuperar.
  try {
    restaurarPerfis(lista, dados.perfis);
    aplicarConfigGeral(painel, dados.config);
  } catch (e) {
    console.error("SEI Pro: nao foi possivel aplicar as configuracoes gravadas; a pagina abriu com os padroes.", e);
  }
  atualizar();

  // Pre-carrega o ID da janela atual para abrir o Side Panel de forma sincrona dentro do gesto do usuario.
  let janelaAtualId: number | undefined;
  try {
    api.windows?.getCurrent?.((w) => {
      if (typeof w?.id === "number") janelaAtualId = w.id;
    });
  } catch {}

  /** Grava o que a tela mostra. Devolve o texto publico (sem credenciais), ou null se nao coube/falhou. */
  async function gravar(): Promise<string | null> {
    const { perfis, descartados } = coletarPerfis(lista);
    const config = coletarConfigGeral(painel);
    const erroFaixa = conferirFaixaAviso(config);
    if (erroFaixa) {
      await avisar("erro", erroFaixa);
      return null;
    }
    const { publico, segredos } = separarSegredos({ perfis, config });
    const texto = serializar(publico);
    const espaco = medirEspaco(texto);
    if (espaco.estado === "estoura") {
      await avisar("erro", mensagemEstouro(espaco.tamanho));
      return null;
    }
    if (espaco.estado === "perto")
      console.warn(`SEI Pro: as configuracoes ocupam ${espaco.tamanho} de 8192 bytes do espaco de sincronizacao.`);
    try {
      await armazemSegredos.gravar(segredos);
      await armazem.gravar(texto);
    } catch (e) {
      await avisar("erro", `Não foi possível salvar as configurações: ${(e as Error).message}`);
      return null;
    }
    // Aviso de atribuicao desligado: nao deixa para tras a base nem a ultima carga. Sem esperar e sem falhar o salvamento.
    if (config.find((i) => i.name === OPCOES_AVISO.ligado)?.value !== true) void limparDadosAviso(api.storage.local).catch(() => {});
    if (descartados > 0) {
      await avisar(
        "atencao",
        `As opções foram salvas, mas ${descartados} base(s) de dados ficaram de fora porque há campo obrigatório em branco ou URL inválida (marcado em vermelho).`,
      );
      return null;
    }
    return texto;
  }

  $(".save").addEventListener("click", async () => {
    if ((await gravar()) !== null) await avisar("ok", "Configurações salvas com sucesso!");
  });
  $("#export").addEventListener("click", async () => {
    const texto = await gravar();
    if (texto !== null) baixarTexto(texto);
  });
  $("#import").addEventListener("click", () => $<HTMLInputElement>("#selectFiles").click());
  $<HTMLInputElement>("#selectFiles").addEventListener("change", async (ev) => {
    const arquivo = (ev.target as HTMLInputElement).files?.[0];
    if (!arquivo) return;
    let importado: { publicoTexto: string; segredos: Record<string, Partial<Record<"KEY_USER" | "API_KEY", string>>> };
    try {
      importado = prepararImportacao(await arquivo.text());
    } catch {
      await avisar("erro", "O arquivo escolhido não é uma configuração válida do SEIRIO Plus (JSON ou esquema inválido).");
      return;
    }
    const espaco = medirEspaco(importado.publicoTexto);
    if (espaco.estado === "estoura") {
      await avisar("erro", mensagemEstouro(espaco.tamanho));
      return;
    }
    try {
      if (Object.keys(importado.segredos).length > 0) {
        const existentes = await armazemSegredos.obter();
        await armazemSegredos.gravar({ ...existentes, ...importado.segredos });
      }
      await armazem.gravar(importado.publicoTexto);
    } catch (e) {
      await avisar("erro", `Não foi possível salvar as configurações: ${(e as Error).message}`);
      return;
    }
    await avisar("ok", "Configurações carregadas com sucesso!");
    location.reload();
  });
  // Quarto caminho para as Ferramentas de PDF. Abre em ABA, nunca no popup: o popup e destruido ao perder o foco e levaria junto o processamento em curso.
  $("#abrirFerramentasPdf").addEventListener("click", () => window.open(api.runtime.getURL("html/ferramentas-pdf.html"), "_blank"));
  // Abertura direta do Painel Lateral (Side Panel) em resposta ao gesto do usuario.
  const btnPainel = document.querySelector<HTMLButtonElement>("#abrirPainelLateral");
  if (btnPainel) {
    btnPainel.addEventListener("click", () => {
      const sidePanel = (api as unknown as { sidePanel?: { open?: (opts: { windowId: number }) => Promise<void> } }).sidePanel;
      if (sidePanel?.open && typeof janelaAtualId === "number") {
        void sidePanel.open({ windowId: janelaAtualId }).catch(() => {
          window.open(api.runtime.getURL("html/painel.html"), "_blank");
        });
      } else {
        window.open(api.runtime.getURL("html/painel.html"), "_blank");
      }
    });
  }
}

void iniciar();
