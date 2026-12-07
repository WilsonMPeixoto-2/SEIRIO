import type { Area } from "@comum/armazenamento/area";
import { coordenarExclusivo, type GerenteDeTravas } from "@comum/sincronia/trava";
import { PREFIXO_STORAGE } from "./modelo/constantes";
import type { LoteAcoes } from "./modelo/fila";

/** Um lote em andamento por processo, para retomar depois de fechar a janela. Nunca guarda senha (o tipo não a tem). */
export class RepositorioAcoes {
  private readonly prefixo: string;

  constructor(
    private readonly area: Area,
    host: string,
    login: string,
    private readonly locks?: GerenteDeTravas | null,
  ) {
    this.prefixo = `${PREFIXO_STORAGE}andamento/${host}|${login}/`;
  }

  private chave(idProcedimento: string): string {
    return this.prefixo + idProcedimento;
  }

  private emExclusivo<T>(chave: string, fn: () => Promise<T>): Promise<T> {
    return coordenarExclusivo(this.area, `seipro:${chave}`, fn, this.locks);
  }

  private validar(v: unknown): LoteAcoes | null {
    // Registro cortado ou de outra versão não pode derrubar quem retoma: vira "sem lote".
    const o = v as Partial<LoteAcoes> | null | undefined;
    return o && typeof o === "object" && typeof o.id === "string" && Array.isArray(o.planos) ? (o as LoteAcoes) : null;
  }

  salvar(l: LoteAcoes): Promise<void> {
    const k = this.chave(l.idProcedimento);
    return this.emExclusivo(k, () => this.area.gravar({ [k]: l }));
  }

  /**
   * Tenta assumir a propriedade exclusiva da execução do lote deste processo.
   * Serializado via Web Locks entre abas da extensão: impede que duas abas
   * assumam ou executem simultaneamente o mesmo lote.
   */
  assumir(l: LoteAcoes, aba: string, agora: number, janelaMs = 15_000, forcar = false): Promise<boolean> {
    const k = this.chave(l.idProcedimento);
    return this.emExclusivo(k, async () => {
      const atual = this.validar((await this.area.obter(k))[k]);
      if (
        !forcar &&
        atual &&
        (atual.estado ?? "rodando") === "rodando" &&
        atual.aba !== aba &&
        agora - atual.atualizadoEm < janelaMs
      ) {
        return false;
      }
      await this.area.gravar({
        [k]: { ...l, aba, atualizadoEm: agora, estado: "rodando" },
      });
      return true;
    });
  }

  async doProcesso(idProcedimento: string): Promise<LoteAcoes | null> {
    const k = this.chave(idProcedimento);
    return this.emExclusivo(k, async () => this.validar((await this.area.obter(k))[k]));
  }

  /** Remove o lote com esse id, onde estiver (a chave é por processo; o id só se acha olhando os registros). */
  async descartar(id: string): Promise<void> {
    const todos = await this.area.obter(null);
    const candidatas = Object.entries(todos)
      .filter(([k, v]) => k.startsWith(this.prefixo) && (v as LoteAcoes | null)?.id === id)
      .map(([k]) => k);
    for (const k of candidatas) {
      await this.emExclusivo(k, async () => {
        const atual = (await this.area.obter(k))[k] as LoteAcoes | null | undefined;
        if (atual?.id === id) await this.area.remover(k);
      });
    }
  }
}
