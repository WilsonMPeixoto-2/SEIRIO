/**
 * Lado do painel da ponte: recebe as portas das abas do SEI e faz RPC com elas.
 *
 * Várias abas do SEI podem estar abertas (até em órgãos diferentes). O painel
 * lateral pertence a uma janela; ele usa a aba do SEI DAQUELA janela que teve
 * foco por último e está visível, e mostra qual é. O usuário pode fixar outra.
 */

import { CANAL, CHAVE_ABERTURA, ehDoCanal, prazoDe, type Abertura, type Apresentacao, type MensagemAba, type Pedido } from "./protocolo";

export interface AbaSei {
  id: number;
  janela: number;
  host: string;
  titulo: string;
  visivel: boolean;
  foco: number;
  papel: "sei" | "editor";
  documento?: string;
  /** Assinatura da tela (ver `Apresentacao.contexto`). */
  contexto?: string;
  porta: chrome.runtime.Port;
}

export class ErroPonte extends Error {
  constructor(
    readonly codigo: string,
    mensagem: string,
    readonly detalhe?: string,
  ) {
    super(mensagem);
  }
}

export class PontePainel {
  private readonly abas = new Map<number, AbaSei>();
  private readonly pendentes = new Map<string, { ok: (v: unknown) => void; erro: (e: Error) => void; aba: AbaSei }>();
  private janela = -1;
  /**
   * Id desta INSTÂNCIA de página. O painel e o Estúdio de Fluxo são páginas
   * diferentes da mesma extensão, e a aba do SEI precisa saber que apareceu
   * mais uma para lhe abrir porta (ver `precisaConectar`).
   */
  private readonly abridor = crypto.randomUUID();
  private fixada: number | null = null;
  private ouvintes: Array<() => void> = [];

  async iniciar(): Promise<void> {
    try {
      this.janela = (await chrome.windows.getCurrent()).id ?? -1;
    } catch {
      /* sem API de janelas (Firefox sidebar): aceita qualquer aba */
    }
    chrome.runtime.onConnect.addListener((porta) => {
      if (porta.name !== CANAL || !porta.sender?.tab?.id) return;
      const tab = porta.sender.tab;
      const aba: AbaSei = { id: tab.id!, janela: tab.windowId ?? -1, host: "", titulo: tab.title ?? "", visivel: true, foco: 0, papel: "sei", porta };
      this.abas.set(aba.id, aba);
      porta.onMessage.addListener((m: unknown) => this.receber(aba, m));
      porta.onDisconnect.addListener(() => {
        try { void chrome.runtime.lastError; } catch { /* contexto invalidado */ }
        if (this.abas.get(aba.id)?.porta === porta) this.abas.delete(aba.id);
        for (const p of this.pendentes.values()) {
          if (p.aba.porta === porta) {
            p.erro(
              new ErroPonte(
                "SEI_ABA_FECHADA",
                "A aba do SEI foi fechada ou recarregada durante a opera\u00E7\u00E3o. Se era uma escrita, ela pode ter sido conclu\u00EDda no SEI: confira o estado (leitura ou pr\u00E9via) antes de repetir.",
              ),
            );
          }
        }
        this.avisar();
      });
      this.avisar();
    });
    // Avisa as abas que o painel abriu (e renova, para abas que carregarem depois).
    const anunciar = () => chrome.storage.local.set({ [CHAVE_ABERTURA]: { id: this.abridor, quando: Date.now() } satisfies Abertura }).catch(() => undefined);
    await anunciar();
    let renovacao = setInterval(anunciar, 60_000);
    addEventListener("pagehide", () => {
      clearInterval(renovacao);
      void chrome.storage.local.remove(CHAVE_ABERTURA).catch(() => undefined);
    });
    addEventListener("pageshow", (ev) => {
      if (!ev.persisted) return;
      clearInterval(renovacao);
      void anunciar();
      renovacao = setInterval(anunciar, 60_000);
    });
  }

  aoMudar(f: () => void): void {
    this.ouvintes.push(f);
  }

  private avisar(): void {
    for (const f of this.ouvintes) f();
  }

  private receber(aba: AbaSei, m: unknown): void {
    if (!ehDoCanal(m)) return;
    const msg = m as MensagemAba;
    if (msg.tipo === "ola") {
      const o = msg as Apresentacao;
      Object.assign(aba, { host: o.host, visivel: o.visivel, foco: o.foco, titulo: o.titulo, papel: o.papel ?? "sei", documento: o.documento, contexto: o.contexto });
      this.avisar();
      return;
    }
    if (msg.tipo !== "resposta" || typeof msg.id !== "string" || typeof msg.ok !== "boolean") return;
    const p = this.pendentes.get(msg.id);
    if (!p || p.aba.porta !== aba.porta) return;
    if (msg.ok) p.ok(msg.dados);
    else p.erro(new ErroPonte(msg.erro?.codigo ?? "ERRO", msg.erro?.mensagem ?? "Falha na aba do SEI.", msg.erro?.detalhe));
  }

  lista(): AbaSei[] {
    return [...this.abas.values()].filter((a) => this.janela < 0 || a.janela === this.janela || this.fixada === a.id);
  }

  fixar(id: number | null): void {
    this.fixada = id;
    this.avisar();
  }

  /** Aba que atende as operações: tela do SEI (padrão) ou janela do editor. */
  atual(papel: "sei" | "editor" = "sei"): AbaSei | null {
    const lista = this.lista().filter((a) => a.papel === papel);
    if (papel === "sei" && this.fixada !== null) return lista.find((a) => a.id === this.fixada) ?? null;
    return lista.sort((a, b) => Number(b.visivel) - Number(a.visivel) || b.foco - a.foco)[0] ?? null;
  }

  /** Janelas de editor abertas (nº SEI do documento de cada uma). */
  editores(): string[] {
    return this.lista()
      .filter((a) => a.papel === "editor" && a.documento)
      .map((a) => a.documento!);
  }

  executar(op: string, args: Record<string, unknown>, sinal?: AbortSignal, esperado?: { identidade: string; porta: unknown }): Promise<unknown> {
    if (sinal?.aborted) return Promise.reject(new ErroPonte("CANCELADO", "Operação cancelada antes do envio."));
    const doEditor = op.startsWith("editor.");
    if (esperado && this.atual()?.porta !== esperado.porta)
      return Promise.reject(new ErroPonte("SEI_CONTEXTO_MUDOU", "A conexão mudou. Confira a unidade antes de repetir."));
    const aba = doEditor
      ? (this.lista().filter((a) => a.papel === "editor" && (!args.numero || a.documento === args.numero)).sort((a, b) => b.foco - a.foco)[0] ?? null)
      : this.atual();
    if (!aba) {
      return Promise.reject(
        doEditor
          ? new ErroPonte("SEI_SEM_EDITOR", `Nenhuma janela de editor ${args.numero ? `do documento ${args.numero} ` : ""}aberta. Pe\u00E7a ao usu\u00E1rio para abrir o documento no editor (ou use documento_editar, que grava sem abrir).`)
          : new ErroPonte("SEI_SEM_ABA", "Nenhuma aba do SEI conectada. Abra o SEI nesta janela (ou recarregue a p\u00E1gina do SEI)."),
      );
    }
    const id = crypto.randomUUID();
    return new Promise((ok, erro) => {
      const limpar = () => {
        this.pendentes.delete(id);
        clearTimeout(prazo);
        sinal?.removeEventListener("abort", aoAbortar);
      };
      const concluir = <T>(f: (v: T) => void) => (v: T) => {
        if (!this.pendentes.has(id)) return;
        limpar();
        f(v);
      };
      const cancelar = (codigo: string, mensagem: string) => {
        if (!this.pendentes.has(id)) return;
        limpar();
        try {
          aba.porta.postMessage({ canal: CANAL, tipo: "cancelar", id });
        } catch {
          // A porta pode ter caído entre o envio e o cancelamento.
        }
        erro(new ErroPonte(codigo, mensagem));
      };
      const aoAbortar = () => cancelar("CANCELADO", "Operação interrompida. Se era uma escrita, confira o estado no SEI antes de repetir.");
      const prazo = setTimeout(() => cancelar("SEI_TEMPO", "O SEI demorou demais para responder. Se era uma escrita, confira o estado no SEI antes de repetir."), prazoDe(op));
      this.pendentes.set(id, { ok: concluir(ok), erro: concluir(erro), aba });
      sinal?.addEventListener("abort", aoAbortar, { once: true });
      if (sinal?.aborted) {
        concluir(erro)(new ErroPonte("CANCELADO", "Operação cancelada antes do envio."));
        return;
      }
      try {
        aba.porta.postMessage({ canal: CANAL, tipo: "pedido", id, op, args: esperado && !doEditor ? { ...args, __escopoAssistente: esperado.identidade } : args } satisfies Pedido);
      } catch {
        concluir(erro)(new ErroPonte("SEI_ABA_FECHADA", "A conexão com a aba do SEI falhou. Confira o estado antes de repetir uma escrita."));
      }
    });
  }
}
