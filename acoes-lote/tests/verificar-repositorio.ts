/** Repositório do lote de Ações em Lote: um registro por processo, sem senha. */

import { type Area, areaMemoria } from "@comum/armazenamento/area";
import type { GerenteDeTravas } from "@comum/sincronia/trava";
import type { LinhaDoc } from "../src/modelo/documentos";
import { type LoteAcoes, planejar } from "../src/modelo/fila";
import { RepositorioAcoes } from "../src/repositorio";
import { checar, igual, secao } from "./util";

const doc: LinhaDoc = {
  id: "10",
  numero: "10",
  titulo: "Despacho 1",
  tipo: "Despacho",
  externo: false,
  formato: "interno",
  nivel: "publico",
  assinado: false,
  assinaturas: [],
  cancelado: false,
  unidade: "ABC",
  pasta: null,
};

function lote(id: string, proc: string): LoteAcoes {
  const etapas = [{ acao: "assinar", cargo: "Diretor" }] as LoteAcoes["etapas"];
  return {
    id,
    idProcedimento: proc,
    protocolo: "1/2026",
    criadoEm: 1,
    atualizadoEm: 2,
    aba: "t1",
    etapas,
    planos: planejar([doc], etapas, false),
  };
}

export async function verificarRepositorio(): Promise<void> {
  secao("Repositório: lote persistido");
  const area = areaMemoria();
  const r = new RepositorioAcoes(area, "sei.org", "ana");
  igual("vazio: null", await r.doProcesso("100"), null);
  await r.salvar(lote("L1", "100"));
  await r.salvar(lote("L2", "200"));
  igual("lê por processo", (await r.doProcesso("100"))?.id, "L1");
  igual("outro processo", (await r.doProcesso("200"))?.id, "L2");
  const chaves = Object.keys(await area.obter(null));
  igual("chave por entidade", chaves.sort(), ["acoes-lote/andamento/sei.org|ana/100", "acoes-lote/andamento/sei.org|ana/200"]);
  checar("sem senha", !JSON.stringify(await area.obter(null)).includes("senha"));
  igual("outro login não vê", await new RepositorioAcoes(area, "sei.org", "bia").doProcesso("100"), null);
  await r.salvar({ ...lote("L1", "100"), atualizadoEm: 9 });
  igual("salvar substitui", (await r.doProcesso("100"))?.atualizadoEm, 9);
  await area.gravar({ "acoes-lote/andamento/sei.org|ana/300": { id: "L3" } });
  igual("registro sem planos vira null", await r.doProcesso("300"), null);
  await area.gravar({ "acoes-lote/andamento/sei.org|ana/301": { planos: [] } });
  igual("registro sem id vira null", await r.doProcesso("301"), null);
  await r.descartar("L1");
  igual("descartado", await r.doProcesso("100"), null);
  igual("o outro permanece", (await r.doProcesso("200"))?.id, "L2");
  await r.descartar("inexistente");
  igual("descartar inexistente é inócuo", (await r.doProcesso("200"))?.id, "L2");

  secao("Repositório: exclusividade atômica entre abas");
  {
    const base = areaMemoria();
    // Area assincrona que amplia propositalmente a janela de corrida entre obter e gravar
    const lenta: Area = {
      ...base,
      async obter(chaves) {
        await new Promise((ok) => setTimeout(ok, 5));
        return base.obter(chaves);
      },
      async gravar(dados) {
        await new Promise((ok) => setTimeout(ok, 5));
        return base.gravar(dados);
      },
    };
    const fila = new Map<string, Promise<unknown>>();
    const locksCompartilhados = {
      async request<T>(nome: string, opOuFn: unknown, fnTalvez?: (lock: unknown) => Promise<T> | T): Promise<T> {
        const fn = (typeof opOuFn === "function" ? opOuFn : fnTalvez) as (lock: unknown) => Promise<T> | T;
        const anterior = fila.get(nome) ?? Promise.resolve();
        let liberar!: () => void;
        const atual = new Promise<void>((ok) => {
          liberar = ok;
        });
        fila.set(nome, anterior.then(() => atual));
        await anterior;
        try {
          return await fn({});
        } finally {
          liberar();
        }
      },
    } as unknown as GerenteDeTravas;
    const abaA = new RepositorioAcoes(lenta, "sei.org", "ana", locksCompartilhados);
    const abaB = new RepositorioAcoes(lenta, "sei.org", "ana", locksCompartilhados);
    const l = lote("L-CORRIDA", "500");
    const [okA, okB] = await Promise.all([
      abaA.assumir(l, "aba-A", 1_000, 15_000),
      abaB.assumir(l, "aba-B", 1_000, 15_000),
    ]);
    checar("apenas UMA aba assume o lote em corrida simultânea", Number(okA) + Number(okB) === 1, { okA, okB });
    const salvo = await abaA.doProcesso("500");
    checar("proprietário persistido coincide com a aba vencedora", salvo?.aba === (okA ? "aba-A" : "aba-B"), salvo);
    // Outra aba só consegue assumir com forcar=true ou após vencer a janela
    const bloqueada = await abaB.assumir(l, okA ? "aba-B" : "aba-A", 5_000, 15_000, false);
    checar("segunda aba é recusada dentro da janela sem forcar", !bloqueada);
    const forcada = await abaB.assumir(l, okA ? "aba-B" : "aba-A", 5_000, 15_000, true);
    checar("segunda aba assume quando forcar=true", forcada);
  }
}
