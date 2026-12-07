import { areaMemoria, type Area } from "@comum/armazenamento/area";
import type { GerenteDeTravas } from "@comum/sincronia/trava";
import { TETO } from "../src/modelo/constantes";
import { type LoteEmAndamento, RepositorioLote } from "../src/repositorio";
import { checar, igual, secao } from "./util";

function exemplo(login = "ana"): LoteEmAndamento {
  return {
    id: "l1",
    host: "sei.exemplo.gov.br",
    login,
    iniciadoEm: 1000,
    parametros: { idTipo: "100", nomeTipo: "Tipo X", nivelAcesso: "0", hipoteseLegal: "", nomeHipotese: "", pausa: 500 },
    linhas: [{ especificacao: "A" }, { especificacao: "B" }, { especificacao: "C" }, { especificacao: "D" }],
    itens: [{ situacao: "pendente" }, { situacao: "pendente" }, { situacao: "pendente" }, { situacao: "pendente" }],
  };
}

// Dado corrompido nao respeita os tipos: o teste mexe nele livremente.
// biome-ignore lint/suspicious/noExplicitAny: fixture de dado corrompido
type Mutavel = any;

export async function verificarRepositorio(): Promise<void> {
  secao("RepositorioLote");
  const escopo = "sei.exemplo.gov.br|ana";

  const area = areaMemoria();
  let relogio = 5000;
  const repo = new RepositorioLote(area, escopo, () => relogio);
  igual("vazio le null", await repo.ler(), null);
  await repo.gravar(exemplo());
  igual("ida e volta (com atualizadoEm da gravacao)", await repo.ler(), { ...exemplo(), atualizadoEm: 5000 });
  relogio = 6000;
  checar("chave lote/<escopo>/atual", `lote/${escopo}/atual` in (await area.obter()));

  const criado = { numero: "1/2026", idProcedimento: "9", url: "u" };
  await repo.marcar(1, { situacao: "ok", criado });
  const l = await repo.ler();
  igual(
    "marcar so o indice pedido",
    l?.itens.map((i) => i.situacao),
    ["pendente", "ok", "pendente", "pendente"],
  );
  igual("marcar guarda criado", l?.itens[1]?.criado, criado);
  igual("marcar renova atualizadoEm", l?.atualizadoEm, 6000);
  checar("marcar devolve true ao gravar", (await repo.marcar(2, { situacao: "pendente" }, "l1")) === true);
  checar("marcar de outro lote (id) devolve false", (await repo.marcar(2, { situacao: "erro", erro: "x" }, "outro")) === false);
  igual("marcar de outro lote nao grava", (await repo.ler())?.itens[2], { situacao: "pendente" });
  checar("marcar indice fora devolve false", (await repo.marcar(9, { situacao: "pendente" })) === false);

  // Sequencial: a releitura enxerga o que a outra instancia gravou antes (nao prova corrida simultanea).
  const outra = new RepositorioLote(area, escopo);
  await outra.marcar(3, { situacao: "erro", erro: "falhou" });
  await repo.marcar(0, { situacao: "ok", criado });
  igual(
    "marcar rele o gravado antes (sequencial)",
    (await repo.ler())?.itens.map((i) => i.situacao),
    ["ok", "ok", "pendente", "erro"],
  );

  const mix = exemplo();
  mix.itens = [{ situacao: "ok" }, { situacao: "erro" }, { situacao: "pendente" }, { situacao: "ok" }];
  igual("pendentes inclui erro e pendente, em ordem", repo.pendentes(mix), [1, 2]);

  await new RepositorioLote(area, "sei.exemplo.gov.br|bia").gravar(exemplo("bia"));
  igual("escopos nao se misturam", (await repo.ler())?.login, "ana");
  igual("outro escopo", (await new RepositorioLote(area, "sei.exemplo.gov.br|bia").ler())?.login, "bia");

  await repo.descartar();
  igual("descartar", await repo.ler(), null);
  igual("descartar nao afeta outro escopo", (await new RepositorioLote(area, "sei.exemplo.gov.br|bia").ler())?.login, "bia");
  checar("marcar sem lote devolve false", (await repo.marcar(0, { situacao: "ok" })) === false);
  igual("marcar sem lote nao cria", await repo.ler(), null);

  // Registro antigo, sem atualizadoEm: lido como 0 (parado ha muito), nao recusado.
  const kAntigo = `lote/${escopo}/atual`;
  igual("sem atualizadoEm le como 0", (await new RepositorioLote(areaMemoria({ [kAntigo]: exemplo() }), escopo).ler())?.atualizadoEm, 0);
  // Assumir: troca o id se ainda for o esperado; o executor antigo perde o marcar.
  const ass = new RepositorioLote(areaMemoria(), escopo, () => 7000);
  await ass.gravar(exemplo());
  igual("assumir de id errado devolve null", await ass.assumir("nao", "l2"), null);
  igual("assumir troca o id", (await ass.assumir("l1", "l2"))?.id, "l2");
  checar("depois de assumido, marcar do id antigo devolve false", (await ass.marcar(0, { situacao: "pendente" }, "l1")) === false);
  checar("o novo id marca", (await ass.marcar(0, { situacao: "pendente" }, "l2")) === true);

  // Descartar com id: so apaga se o registro ainda for daquele lote (outra aba pode ter gravado um novo).
  const des = new RepositorioLote(areaMemoria(), escopo, () => 8000);
  await des.gravar(exemplo());
  checar("descartar de outro id devolve false", (await des.descartar("outro")) === false);
  igual("descartar de outro id nao apaga", (await des.ler())?.id, "l1");
  checar("descartar do proprio id devolve true", (await des.descartar("l1")) === true);
  igual("descartar do proprio id apaga", await des.ler(), null);
  checar("descartar com id e sem registro devolve false", (await des.descartar("l1")) === false);
  await des.gravar(exemplo());
  checar("descartar sem id apaga o que houver", (await des.descartar()) === true && (await des.ler()) === null);

  const k = `lote/${escopo}/atual`;
  const sem = exemplo() as unknown as Record<string, unknown>;
  sem.parametros = { nomeTipo: "x" };
  igual("sem idTipo le null", await new RepositorioLote(areaMemoria({ [k]: sem }), escopo).ler(), null);
  const itensRuins = { ...exemplo(), itens: "x" };
  igual("itens nao-array le null", await new RepositorioLote(areaMemoria({ [k]: itensRuins }), escopo).ler(), null);
  const tam = { ...exemplo(), itens: [{ situacao: "ok" }] };
  igual("itens.length != linhas.length le null", await new RepositorioLote(areaMemoria({ [k]: tam }), escopo).ler(), null);
  igual("lixo le null", await new RepositorioLote(areaMemoria({ [k]: 42 }), escopo).ler(), null);

  // Concorrencia na mesma instancia: sem fila, a ultima escrita perderia as outras.
  const conc = new RepositorioLote(areaMemoria(), escopo);
  await conc.gravar(exemplo());
  const ok = (n: string) => ({ situacao: "ok" as const, criado: { numero: n, idProcedimento: n, url: "u" } });
  await Promise.all([conc.marcar(1, ok("1")), conc.marcar(2, ok("2")), conc.marcar(3, ok("3"))]);
  igual(
    "marcar concorrente persiste os tres",
    (await conc.ler())?.itens.map((i) => i.situacao),
    ["pendente", "ok", "ok", "ok"],
  );
  const base = areaMemoria();
  let falhar = true;
  const aposErro = new RepositorioLote({ ...base, gravar: (i) => (falhar ? Promise.reject(new Error("falha")) : base.gravar(i)) }, escopo);
  let rejeitou = false;
  await aposErro.gravar(exemplo()).catch(() => {
    rejeitou = true;
  });
  checar("erro chega a quem chamou", rejeitou);
  falhar = false;
  await aposErro.gravar(exemplo());
  checar("fila segue viva apos erro", (await aposErro.ler()) !== null);

  const invalido = async (nome: string, mexer: (l: Mutavel) => void) => {
    const l = JSON.parse(JSON.stringify(exemplo())) as Mutavel;
    mexer(l);
    igual(nome, await new RepositorioLote(areaMemoria({ [k]: l }), escopo).ler(), null);
  };
  await invalido("situacao invalida le null", (l) => {
    l.itens[0].situacao = "feito";
  });
  await invalido("ok sem criado le null", (l) => {
    l.itens[0] = { situacao: "ok" };
  });
  await invalido("ok com criado sem numero le null", (l) => {
    l.itens[0] = { situacao: "ok", criado: { idProcedimento: "1", url: "u" } };
  });
  await invalido("criado sem numero em erro le null", (l) => {
    l.itens[0] = { situacao: "erro", criado: {} };
  });
  await invalido("null em linhas le null", (l) => {
    l.linhas[1] = null;
  });
  await invalido("pausa NaN le null", (l) => {
    l.parametros.pausa = Number.NaN;
  });
  await invalido("nivelAcesso invalido le null", (l) => {
    l.parametros.nivelAcesso = "2";
  });
  await invalido("mais de TETO linhas le null", (l) => {
    l.linhas = Array.from({ length: TETO + 1 }, () => ({ especificacao: "x" }));
    l.itens = l.linhas.map(() => ({ situacao: "pendente" }));
  });

  for (const ruim of ["", "|", "host|", "|login", "semBarra"]) {
    let lancou = false;
    try {
      new RepositorioLote(areaMemoria(), ruim);
    } catch {
      lancou = true;
    }
    checar(`escopo invalido "${ruim}" lanca`, lancou);
  }

  // Concorrencia entre abas: duas instancias disputando assumir() ao mesmo tempo sobre armazenamento assincrono lento.
  // Sem coordenador exclusivo, ambas leriam "l1" antes de qualquer uma gravar e ambas retornariam sucesso.
  {
    const lenta = (alvo: Area): Area => ({
      ...alvo,
      obter: async (chaves) => {
        await new Promise((r) => setTimeout(r, 15));
        return alvo.obter(chaves);
      },
      gravar: async (itens) => {
        await new Promise((r) => setTimeout(r, 15));
        return alvo.gravar(itens);
      },
      remover: async (chaves) => {
        await new Promise((r) => setTimeout(r, 15));
        return alvo.remover(chaves);
      },
    });
    const armazenamento = lenta(areaMemoria());
    const abaA = new RepositorioLote(armazenamento, escopo, () => 9000, null);
    const abaB = new RepositorioLote(armazenamento, escopo, () => 9001, null);
    await abaA.gravar(exemplo());

    const [resA, resB] = await Promise.all([abaA.assumir("l1", "dono-A"), abaB.assumir("l1", "dono-B")]);
    const vencedores = [resA, resB].filter((r) => r !== null);
    checar("concorrencia entre instancias (sem Web Locks): exatamente uma aba assume o lote", vencedores.length === 1, [resA?.id, resB?.id]);
    igual("o lote gravado pertence ao unico vencedor", (await abaA.ler())?.id, vencedores[0]?.id);
  }

  // Coordenacao via Web Locks (duas abas reais em contextos isolados compartilhando apenas o LockManager e o storage).
  {
    const dados = areaMemoria();
    const filaLocks = new Map<string, Promise<unknown>>();
    let travasPedidas = 0;
    const locksCompartilhados: GerenteDeTravas = {
      request: (async (nome: string, a: unknown, b?: unknown) => {
        const cb = (typeof a === "function" ? a : b) as (lock: Lock) => Promise<unknown>;
        travasPedidas += 1;
        const anterior = filaLocks.get(nome) ?? Promise.resolve();
        const atual = anterior.then(
          () => cb({ name: nome, mode: "exclusive" }),
          () => cb({ name: nome, mode: "exclusive" }),
        );
        filaLocks.set(nome, atual.catch(() => undefined));
        return atual;
      }) as GerenteDeTravas["request"],
    };
    // Dois wrappers de Area distintos simulam duas abas separadas (sem compartilhar WeakMap em memoria).
    const areaAba = (): Area => ({
      ...dados,
      obter: async (chaves) => {
        await new Promise((r) => setTimeout(r, 12));
        return dados.obter(chaves);
      },
      gravar: async (itens) => {
        await new Promise((r) => setTimeout(r, 12));
        return dados.gravar(itens);
      },
      remover: async (chaves) => {
        await new Promise((r) => setTimeout(r, 12));
        return dados.remover(chaves);
      },
    });
    const abaA = new RepositorioLote(areaAba(), escopo, () => 10_000, locksCompartilhados);
    const abaB = new RepositorioLote(areaAba(), escopo, () => 10_001, locksCompartilhados);
    await abaA.gravar(exemplo());

    const [rA, rB] = await Promise.all([abaA.assumir("l1", "aba-A"), abaB.assumir("l1", "aba-B")]);
    const vencedores = [rA, rB].filter((r) => r !== null);
    checar("concorrencia entre abas via Web Locks: apenas uma aba recebe posse", vencedores.length === 1 && travasPedidas >= 3, { a: rA?.id, b: rB?.id, travasPedidas });
    igual("registro final confere com a aba vencedora", (await abaB.ler())?.id, vencedores[0]?.id);
  }
}
