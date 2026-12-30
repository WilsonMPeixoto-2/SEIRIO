/**
 * Testes TDD (Tarefa 4): índice local passivo anti-sigiloso (`indice-metadados.ts`)
 * e apelidos de busca automáticos + personalizáveis (`apelidos-busca.ts`), incluindo
 * Review Focus #2 (expurgo retroativo de sigiloso) e #5 (apelidos com metacaracteres).
 */
import { areaMemoria } from "@comum/armazenamento/area";
import { CHAVES_LISTAS } from "../src/arquivo/retrato";
import {
  CHAVE_INDICE_METADADOS,
  LIMITE_DOCS_RESUMO,
  LIMITE_INDICE_ESCOPO,
  RepositorioIndiceMetadados,
} from "../src/painel/indice-metadados";
import {
  CHAVE_APELIDOS_BUSCA,
  analisarTextoApelidos,
  expandirPadroesMunicipais,
  RepositorioApelidosBusca,
} from "../src/painel/apelidos-busca";
import { checar, secao } from "./util";

export async function verificarIndiceApelidos(): Promise<void> {
  secao("indice-metadados: mesclagem, isolamento de escopo, LRU e zero trecho");
  {
    const area = areaMemoria();
    const repo = new RepositorioIndiceMetadados(area);

    await repo.registrar("escopoA", [
      {
        protocolo: "000704.010786/2026-93",
        tipo: "Sistema Descentralizado de Pagamento - SDP",
        especificacao: "PDDE Qualidade 2025 - E.M. Plínio Casado",
        marcadores: ["Pendente"],
        atribuido: "wilson.peixoto",
        grupo: "recebidos",
        // Campo proibido 'trecho' que pode vir de objetos mistos jamais deve ser persistido.
        ...({ trecho: "Conteúdo sensível do documento" } as Record<string, unknown>),
      },
    ], "caixa");

    await repo.registrar("escopoA", [
      {
        protocolo: "000704.010786/2026-93",
        interessados: ["E.M. Plínio Casado", "4ª CRE"],
        assuntos: ["01.03 - Prestação de Contas"],
        documentosResumo: Array.from({ length: 55 }, (_, i) => ({
          numero: String(100000 + i),
          titulo: i === 0 ? "T".repeat(160) : `Despacho ${i}`,
          unidade: "E/4a.CRE/GAD",
          nivel: i === 1 ? "sigiloso" : i === 2 ? "restrito" : "publico",
        })),
      },
    ], "arvore");

    const listaA = await repo.listar("escopoA");
    const listaB = await repo.listar("escopoB");
    const item = listaA[0];
    checar("isola por escopoHash", listaA.length === 1 && listaB.length === 0, [listaA.length, listaB.length]);
    checar("mescla fontes caixa e arvore preservando campos", Boolean(item?.fontes.includes("caixa") && item.fontes.includes("arvore") && item.interessados?.includes("E.M. Plínio Casado") && item.atribuido === "wilson.peixoto"), item);
    checar("nunca grava trecho no storage", !(item && "trecho" in (item as unknown as Record<string, unknown>)), item);
    checar("limita documentosResumo a 40, trunca titulo <= 120 e omite sigilosos/restritos", (item?.documentosResumo?.length ?? 0) === LIMITE_DOCS_RESUMO && (item?.documentosResumo?.[0]?.titulo.length ?? 0) <= 120 && !item?.documentosResumo?.some((d) => d.numero === "100001" || d.numero === "100002"), { qtd: item?.documentosResumo?.length, len0: item?.documentosResumo?.[0]?.titulo.length });
    checar("contar e limpar operam apenas no escopo atual", (await repo.contar("escopoA")) === 1);

    // LRU cap de 1500 registros
    const loteGrande = Array.from({ length: LIMITE_INDICE_ESCOPO + 25 }, (_, i) => ({
      protocolo: `000704.${String(i).padStart(6, "0")}/2026-00`,
      especificacao: `Item ${i}`,
      atualizadoEm: 1_000_000 + i,
    }));
    await repo.registrar("escopoLRU", loteGrande, "caixa");
    const lru = await repo.listar("escopoLRU");
    checar("aplica limite LRU de 1500 descartando os mais antigos", lru.length === LIMITE_INDICE_ESCOPO && !lru.some((x) => x.protocolo === "000704.000000/2026-00") && lru.some((x) => x.protocolo === `000704.${String(LIMITE_INDICE_ESCOPO + 24).padStart(6, "0")}/2026-00`), lru.length);
  }

  secao("indice-metadados: anti-sigiloso e expurgo retroativo (Review Focus #2)");
  {
    const area = areaMemoria();
    const repo = new RepositorioIndiceMetadados(area);
    await repo.registrar("escopoS", [
      { protocolo: "000704.111111/2026-01", especificacao: "Processo antes publico" },
      { protocolo: "000704.222222/2026-02", especificacao: "Sigiloso direto", sigiloso: true },
      { protocolo: "000704.333333/2026-03", especificacao: "Nivel sigiloso", nivel: "sigiloso" },
      { protocolo: "000704.444444/2026-04", especificacao: "Sigilo a confirmar", sigiloAConfirmar: true },
    ], "caixa");
    checar("rejeita sigiloso, nivel=sigiloso e sigiloAConfirmar na entrada", (await repo.contar("escopoS")) === 1, await repo.listar("escopoS"));

    // Agora o protocolo antes público passa a constar como sigiloso -> deve ser expurgado!
    await repo.registrar("escopoS", [
      { protocolo: "000704.111111/2026-01", nivel: "sigiloso" },
    ], "arvore");
    checar("expurga imediatamente protocolo que passou a sigiloso", (await repo.contar("escopoS")) === 0, await repo.listar("escopoS"));

    // Limpeza explícita
    await repo.registrar("escopoS", [{ protocolo: "000704.555555/2026-05", especificacao: "OK" }], "consulta");
    await repo.limpar("escopoS");
    checar("limpar zera o escopo", (await repo.contar("escopoS")) === 0);
  }

  secao("indice-metadados: serializacao contra corrida (concurrent registrar + purge + limpar)");
  {
    const dados: Record<string, unknown> = {};
    const areaLenta = {
      async obter(chaves: string | string[]) {
        await new Promise((r) => setTimeout(r, 5));
        const lista = Array.isArray(chaves) ? chaves : [chaves];
        const out: Record<string, unknown> = {};
        for (const k of lista) if (k in dados) out[k] = structuredClone(dados[k]);
        return out;
      },
      async gravar(mapa: Record<string, unknown>) {
        await new Promise((r) => setTimeout(r, 10));
        for (const [k, v] of Object.entries(mapa)) dados[k] = structuredClone(v);
      },
      async remover(chaves: string | string[]) {
        await new Promise((r) => setTimeout(r, 5));
        const lista = Array.isArray(chaves) ? chaves : [chaves];
        for (const k of lista) delete dados[k];
      },
      aoMudar() {
        return () => undefined;
      },
    };
    const repo = new RepositorioIndiceMetadados(areaLenta);
    await Promise.all([
      repo.registrar("escopoRace", [{ protocolo: "000704.100001/2026-01", interessados: ["E.M. Teste"], observacao: "Obs A" }], "consulta"),
      repo.registrar("escopoRace", [{ protocolo: "000704.100001/2026-01", documentosResumo: [{ numero: "12345", titulo: "Despacho" }] }], "arvore"),
    ]);
    const mesclado = (await repo.listar("escopoRace"))[0];
    checar("escritas concorrentes preservam ambos os campos sem clobber", Boolean(mesclado?.observacao === "Obs A" && mesclado?.documentosResumo?.length === 1), mesclado);

    await Promise.all([
      repo.registrar("escopoRace", [{ protocolo: "000704.100002/2026-02", especificacao: "Era publico" }], "caixa"),
      repo.registrar("escopoRace", [{ protocolo: "000704.100002/2026-02", nivel: "sigiloso" }], "arvore"),
    ]);
    checar("expurgo sigiloso concorrente nao sofre ressurreicao por escrita atrasada", !(await repo.listar("escopoRace")).some((x) => x.protocolo === "000704.100002/2026-02"));

    await Promise.all([
      repo.registrar("escopoRace", [{ protocolo: "000704.100003/2026-03", especificacao: "Item" }], "caixa"),
      repo.limpar("escopoRace"),
    ]);
    checar("limpar apos registrar concorrente deixa escopo vazio", (await repo.contar("escopoRace")) === 0);
  }

  secao("isolamento de sync e backup (chaves estritamente locais)");
  {
    const chavesBackup = Object.values(CHAVES_LISTAS);
    checar("indice e apelidos nao entram em CHAVES_LISTAS de backup", !chavesBackup.includes(CHAVE_INDICE_METADADOS) && !chavesBackup.includes(CHAVE_APELIDOS_BUSCA));
  }

  secao("apelidos-busca: padroes municipais SME e editor literal seguro (Review Focus #5)");
  {
    const exp1 = expandirPadroesMunicipais("processo pdde da 4ª cre da R.A 31");
    checar("expande 4a CRE para E/4a.CRE e codigo escolar 04.xx.xxx", exp1.some((e) => e.origem === "4ª CRE" && e.termos.some((t) => t.toLowerCase().includes("e/4a.cre")) && Boolean(e.padraoCodigo?.test("04.31.023")) && !e.padraoCodigo?.test("05.31.023")), exp1);
    checar("expande R.A 31 com padrao de codigo escolar 04.31.xxx e vincula creAssociada", exp1.some((e) => e.origem === "R.A 31" && e.creAssociada === "4ª CRE" && Boolean(e.padraoCodigo?.test("04.31.803")) && !e.padraoCodigo?.test("04.30.502")), exp1);

    const exp2 = expandirPadroesMunicipais("31ª RA limpeza");
    checar("reconhece variante 31a RA", exp2.some((e) => Boolean(e.padraoCodigo?.test("04.31.123"))), exp2);

    const parsed = analisarTextoApelidos(
      "RA (31)+ = [E.M.*], E.M. Plínio Casado\n# comentario ignorado\nlinha invalida sem igual\ncreches = creche parceira, termo de colaboração",
    );
    checar("trata metacaracteres de regex como texto literal sem erro e aponta linha sem '='", parsed.regras.length === 2 && parsed.regras[0]?.apelido === "RA (31)+" && parsed.regras[0]?.termos[0] === "[E.M.*]" && parsed.erros.length === 1, parsed);

    const excesso = Array.from({ length: 105 }, (_, i) => `k${i} = v${i}`).join("\n");
    const parsedExcesso = analisarTextoApelidos(excesso);
    checar("valida limite de 100 regras", parsedExcesso.erros.some((e) => e.includes("100")), parsedExcesso.erros);

    const area = areaMemoria();
    const repoAp = new RepositorioApelidosBusca(area);
    await repoAp.salvarTexto("escopoA", "RA 31 = 04.31., E.M. Plínio Casado\ncreches = creche parceira");
    const regrasA = await repoAp.lerRegras("escopoA");
    const regrasB = await repoAp.lerRegras("escopoB");
    checar("persiste apelidos por escopo em chrome.storage.local", regrasA.length === 2 && regrasA[0]?.termos.includes("E.M. Plínio Casado") && regrasB.length === 0, { regrasA, regrasB });
  }
}
