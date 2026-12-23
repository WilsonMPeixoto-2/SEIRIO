import assert from "node:assert/strict";
import { acharBloco, conferirCandidatosBloco, criarBloco, incluirNoBloco, listarBlocos, mudarBloco } from "../src/dominio/blocos";
import { ErroSei } from "../src/sessao/erros";
import type { Sei } from "../src/sei";
import { paginaSintetica, secao } from "./util";

function cenario() {
  const link = (acao: string, n = "") => `controlador.php?acao=${acao}&n=${n}&infra_hash=${"a".repeat(64)}`;
  const base = new URL("https://sei.exemplo.gov.br/sei/");
  const itens = new Set<string>();
  const eventos: string[] = [];
  const estado = { enviado: false, falhar: "", sumir: false, cadastrar: false };
  const pagina = (html: string, acao: string) => paginaSintetica(html, new URL(link(acao), base).href);
  const linha = (id: string, numero: string, descricao: string) => `<tr><td><input type="checkbox" value="${id}"></td><td>${numero}</td><td>${estado.enviado ? "Disponibilizado" : "Gerado"}</td><td>${descricao}</td><td>SME/CRE</td><td><a href="${link("rel_bloco_protocolo_listar")}">Conteúdo</a></td></tr>`;
  const lista = () => pagina(`<form id="frmBlocoLista"><table id="tblBlocos"><tr><th></th><th>Número</th><th>Estado</th><th>Descrição</th><th>Disponibilização</th></tr>
    ${estado.sumir && estado.enviado ? "" : linha("11","123","Origem")}
    ${estado.cadastrar ? linha("12","124","Igual")+linha("13","125","Igual") : ""}</table></form>
    <a href="${link("bloco_disponibilizar")}">Enviar</a><a href="${link("bloco_assinatura_cadastrar")}">Criar</a>`, "bloco_assinatura_listar");
  const conteudo = () => pagina(`<table id="tblProtocolosBlocos"><tr><th></th><th>Documento</th><th>Assinaturas</th></tr>${[...itens].map(n => `<tr><td><input type="checkbox" value="${n}"></td><td>${n}</td><td></td></tr>`).join("")}</table>`, "rel_bloco_protocolo_listar");
  const form = (n: string) => pagina(`<form id="frmBlocoEscolher" action="${link("bloco_escolher",n)}"><select name="selBloco"><option value="11">123</option></select><table id="tblDocumentos"><tr><td>${n}</td><td><input name="chk1" value="${n}" type="checkbox"></td></tr></table><button name="sbmIncluir">Incluir</button></form>`, "bloco_escolher");
  const sei = {
    linkMenu: link,
    localizar: async (n: string) => ({ idDocumento:n }),
    arvore: async (n: string) => ({ protocolo:"P"+n, documentos:[{id:n,numero:n,cancelado:n==="099"}], acoesProcesso:link("bloco_escolher",n), links:"" }),
    http: { base, absoluta: (url: string) => new URL(url, base).href,
      async obter(url: string) {
        const u = new URL(url,base);
        switch (u.searchParams.get("acao")) {
          case "bloco_assinatura_listar": return lista();
          case "rel_bloco_protocolo_listar": return conteudo();
          case "bloco_escolher": return form(u.searchParams.get("n")!);
          case "bloco_assinatura_cadastrar": return pagina(`<form id="frmBlocoCadastro" action="${link("bloco_assinatura_cadastrar")}"><textarea name="txaDescricao"></textarea></form>`,"bloco_assinatura_cadastrar");
          default: throw Error("GET inesperado: "+url);
        }
      },
      async enviar(url: string, pares: Array<[string,string]>) {
        const a = new URL(url,base).searchParams.get("acao");
        const campos = new Map(pares);
        if (a === "bloco_assinatura_cadastrar") { estado.cadastrar=true; return lista(); }
        if (a === "bloco_disponibilizar") {
          assert.equal(campos.get("hdnInfraItemId"),"11");
          eventos.push("enviar"); estado.enviado=true; return lista();
        }
        assert.equal(a,"bloco_escolher");
        assert.equal(campos.get("selBloco"),"11");
        assert.ok(campos.has("sbmIncluir"));
        const n = campos.get("chk1")!;
        if (estado.falhar === n) throw Error("falha parcial");
        eventos.push(n); itens.add(n); return form(n);
      },
    },
  } as unknown as Sei;
  return { sei, eventos, itens, estado };
}

export async function verificarBlocosAssistidos() {
  secao("blocos de assinatura: conferência de múltiplos processos e recuperação");
  const { sei, estado, eventos } = cenario();
  const op = { aplicar:true };
  const candidatos = await conferirCandidatosBloco(sei, ["001","099","001"]);
  assert.deepEqual(candidatos.map(c => [c.numero,c.elegivel]), [["001",true],["099",false]]);
  assert.equal(candidatos[0].processo,"P001");
  assert.deepEqual(eventos, []);
  estado.falhar = "002";
  const incluir = () => incluirNoBloco(sei,"123",["001","002","001"],{disponibilizar:true},op);
  await assert.rejects(incluir,/falha parcial/);
  assert.deepEqual(eventos,["001"]);
  estado.falhar="";
  await incluir();
  assert.deepEqual(eventos,["001","002","enviar"]);
  const b = cenario(); b.itens.add("001");
  await assert.rejects(() => mudarBloco(b.sei,"123","disponibilizar",{...op,documentos:["002"]}), /divergiu/);
  await assert.rejects(() => mudarBloco(b.sei,"123","disponibilizar",{...op,unidades:["OUTRA"]}), /divergiu/);
  assert.deepEqual(b.eventos,[]);
  const ja = cenario(); ja.itens.add("001"); ja.estado.enviado = true;
  await assert.rejects(() => mudarBloco(ja.sei,"123","disponibilizar",{...op,documentos:["002"],unidades:["SME/CRE"]}), /123.*disponibilizado.*divergiu/i);
  await assert.rejects(() => mudarBloco(ja.sei,"123","disponibilizar",{...op,documentos:["001"],unidades:["OUTRA"]}), /123.*disponibilizado.*divergiu/i);
  const confirmado = await mudarBloco(ja.sei,"123","disponibilizar",{...op,documentos:["001"],unidades:["SME/CRE"]});
  assert.equal(confirmado.aplicado, false);
  assert.match(confirmado.resumo, /já.*disponibilizado/i);
  assert.deepEqual(ja.eventos,[], 'nenhum reenvio ou escrita para um bloco já disponível');
  b.estado.sumir=true;
  await assert.rejects(() => mudarBloco(b.sei,"123","disponibilizar",op), /não confirmado/);
  const c = cenario();
  await assert.rejects(() => criarBloco(c.sei,{descricao:"Igual"},op),/um único bloco/);
  await verificarPaginacaoListaBlocos();
}

interface LinhaPaginada {
  id: string;
  numero: string;
  estado: string;
  descricao: string;
  unidades?: string;
}

function cenarioPaginado(op: {
  paginaInicial?: number;
  paginasAtivas?: LinhaPaginada[][];
  paginasCompletas?: LinhaPaginada[][];
  semCampoPagina?: boolean;
  paginaTravada?: boolean;
  aoCriar?: (estado: { paginasAtivas: LinhaPaginada[][] }) => void;
} = {}) {
  const link = (acao: string, n = "") => `controlador.php?acao=${acao}&n=${n}&infra_hash=${"b".repeat(64)}`;
  const base = new URL("https://sei.exemplo.gov.br/sei/");
  const paginasAtivas: LinhaPaginada[][] = op.paginasAtivas ?? [
    [{ id: "11", numero: "101", estado: "Gerado", descricao: "Bloco Pagina 1", unidades: "SME/CRE" }],
    [{ id: "22", numero: "202", estado: "Gerado", descricao: "Bloco Pagina 2", unidades: "SME/CRE" }],
  ];
  const paginasCompletas: LinhaPaginada[][] = op.paginasCompletas ?? [
    [{ id: "11", numero: "101", estado: "Gerado", descricao: "Bloco Pagina 1", unidades: "SME/CRE" }],
    [
      { id: "22", numero: "202", estado: "Gerado", descricao: "Bloco Pagina 2", unidades: "SME/CRE" },
      { id: "33", numero: "303", estado: "Concluído", descricao: "Bloco Concluido Pagina 2", unidades: "SME/CRE" },
    ],
  ];
  const sessao = {
    pagina: op.paginaInicial ?? 0,
    todosEstados: false,
  };
  const postsLista: Array<{ pagina: string | undefined; pesquisar: boolean; concluido: boolean }> = [];
  const acoesEnviadas: Array<{ acao: string; itemId: string | undefined; paginaOrigem: string | undefined }> = [];
  let cadastrou = false;
  const pagina = (html: string, acao: string) => paginaSintetica(html, new URL(link(acao), base).href);

  const renderLista = () => {
    const fonte = sessao.todosEstados ? paginasCompletas : paginasAtivas;
    const idx = Math.max(0, Math.min(sessao.pagina, fonte.length - 1));
    const linhas = fonte[idx] ?? [];
    const temProxima = idx + 1 < fonte.length;
    const trs = linhas
      .map(
        (b) =>
          `<tr><td><input type="checkbox" value="${b.id}"></td><td>${b.numero}</td><td>${b.estado}</td><td>${b.descricao}</td><td>${b.unidades ?? "SME/CRE"}</td><td><a href="${link("rel_bloco_protocolo_listar", b.id)}">Conteúdo</a></td></tr>`,
      )
      .join("");
    const linksAcao = [
      `<a href="${link("bloco_assinatura_cadastrar")}">Criar</a>`,
      // Simula SEI real: ação de disponibilizar/reabrir só aparece na página que contém linha naquele estado.
      linhas.some((b) => b.numero === "202" && b.estado === "Gerado") ? `<script>acaoDisponibilizar('${link("bloco_disponibilizar")}');</script>` : "",
      linhas.some((b) => b.estado === "Concluído") ? `<script>acaoReabrir('${link("bloco_reabrir")}');</script>` : "",
    ].join("");
    const campoPagina = op.semCampoPagina
      ? ""
      : `<input type="hidden" id="hdnInfraPaginaAtual" name="hdnInfraPaginaAtual" value="${idx}">`;
    const paginador = temProxima ? `<a href="javascript:infraAcaoPaginar('+',${idx + 1},'Infra');">Próxima</a>` : "";
    const checks = [
      `<input type="checkbox" id="chkSinEstadoGerado" name="chkSinEstadoGerado" value="on" checked>`,
      `<input type="checkbox" id="chkSinEstadoDisponibilizado" name="chkSinEstadoDisponibilizado" value="on" checked>`,
      `<input type="checkbox" id="chkSinEstadoRecebido" name="chkSinEstadoRecebido" value="on" checked>`,
      `<input type="checkbox" id="chkSinEstadoRetornado" name="chkSinEstadoRetornado" value="on" checked>`,
      `<input type="checkbox" id="chkSinEstadoConcluido" name="chkSinEstadoConcluido" value="on"${sessao.todosEstados ? " checked" : ""}>`,
    ].join("");
    return pagina(
      `<form id="frmBlocoLista" method="post" action="${link("bloco_assinatura_listar")}">${checks}${campoPagina}<input type="hidden" name="hdnInfraItemId" value=""><input type="hidden" name="hdnInfraItensSelecionados" value=""><button type="submit" name="sbmPesquisar" value="Pesquisar">Pesquisar</button><table id="tblBlocos"><tr><th></th><th>Número</th><th>Estado</th><th>Descrição</th><th>Disponibilização</th><th>Ações</th></tr>${trs}</table>${paginador}</form>${linksAcao}`,
      "bloco_assinatura_listar",
    );
  };

  const sei = {
    linkMenu: link,
    http: {
      base,
      absoluta: (url: string) => new URL(url, base).href,
      async obter(url: string) {
        const u = new URL(url, base);
        switch (u.searchParams.get("acao")) {
          case "bloco_assinatura_listar":
            return renderLista();
          case "bloco_interno_listar":
            return pagina(
              `<form id="frmBlocoLista" method="post" action="${link("bloco_interno_listar")}"><table id="tblBlocos"><tr><th></th><th>Número</th><th>Estado</th><th>Descrição</th></tr></table></form>`,
              "bloco_interno_listar",
            );
          case "rel_bloco_protocolo_listar":
            return pagina(
              `<table id="tblProtocolosBlocos"><tr><th></th><th>Documento</th><th>Assinaturas</th></tr><tr><td><input type="checkbox" value="001-22"></td><td>001</td><td></td></tr></table>`,
              "rel_bloco_protocolo_listar",
            );
          case "bloco_assinatura_cadastrar":
            return pagina(
              `<form id="frmBlocoCadastro" action="${link("bloco_assinatura_cadastrar")}"><textarea name="txaDescricao"></textarea><button type="submit" name="sbmCadastrarBloco" value="Salvar">Salvar</button></form>`,
              "bloco_assinatura_cadastrar",
            );
          default:
            throw Error("GET inesperado: " + url);
        }
      },
      async enviar(url: string, pares: Array<[string, string]>) {
        const a = new URL(url, base).searchParams.get("acao");
        const campos = new Map(pares);
        if (a === "bloco_assinatura_listar") {
          const pesquisar = campos.has("sbmPesquisar");
          const concluido = campos.has("chkSinEstadoConcluido");
          const pagStr = campos.get("hdnInfraPaginaAtual");
          postsLista.push({ pagina: pagStr, pesquisar, concluido });
          sessao.todosEstados = concluido;
          if (!op.paginaTravada && pagStr !== undefined) {
            sessao.pagina = Number(pagStr);
          }
          return renderLista();
        }
        if (a === "bloco_disponibilizar") {
          const itemId = campos.get("hdnInfraItemId");
          acoesEnviadas.push({ acao: a, itemId, paginaOrigem: campos.get("hdnInfraPaginaAtual") });
          for (const pag of [...paginasAtivas, ...paginasCompletas]) {
            for (const b of pag) if (b.id === itemId) b.estado = "Disponibilizado";
          }
          return renderLista();
        }
        if (a === "bloco_reabrir") {
          const itemId = campos.get("hdnInfraItemId");
          acoesEnviadas.push({ acao: a, itemId, paginaOrigem: campos.get("hdnInfraPaginaAtual") });
          for (const pag of paginasCompletas) {
            for (const b of pag) if (b.id === itemId) b.estado = "Gerado";
          }
          // Após reabrir, bloco 303 entra na página 2 da lista ativa.
          paginasAtivas[1].push({ id: "33", numero: "303", estado: "Gerado", descricao: "Bloco Concluido Pagina 2", unidades: "SME/CRE" });
          return renderLista();
        }
        if (a === "bloco_assinatura_cadastrar") {
          cadastrou = true;
          op.aoCriar?.({ paginasAtivas });
          return renderLista();
        }
        throw Error("POST inesperado: " + url);
      },
    },
  } as unknown as Sei;

  return { sei, sessao, postsLista, acoesEnviadas, cadastrou: () => cadastrou };
}

async function verificarPaginacaoListaBlocos() {
  secao("blocos: paginação completa de #frmBlocoLista");

  // 1. listarBlocos percorre todas as páginas e restaura a página inicial da sessão.
  {
    const c = cenarioPaginado();
    const blocos = await listarBlocos(c.sei, "assinatura");
    assert.deepEqual(blocos.map((b) => b.numero), ["101", "202"]);
    assert.equal(c.sessao.pagina, 0, "deve restaurar a página original 0");
    assert.equal(c.sessao.todosEstados, false);
  }

  // 2. listarBlocos quando a sessão começa na página 2 volta à página 0, lê tudo e restaura página 1.
  {
    const c = cenarioPaginado({ paginaInicial: 1 });
    const blocos = await listarBlocos(c.sei, "assinatura");
    assert.deepEqual(blocos.map((b) => b.numero), ["101", "202"]);
    assert.equal(c.postsLista[0]?.pagina, "0", "deve ir para a página 0 primeiro");
    assert.equal(c.sessao.pagina, 1, "deve restaurar a página original 1");
  }

  // 3. listarBlocos({ concluidos: true }) percorre todas as páginas com todos os estados e restaura filtro + página.
  {
    const c = cenarioPaginado({ paginaInicial: 1 });
    const blocos = await listarBlocos(c.sei, "assinatura", { concluidos: true });
    assert.deepEqual(blocos.map((b) => b.numero), ["101", "202", "303"]);
    assert.equal(c.sessao.todosEstados, false, "deve restaurar filtro sem Concluído");
    assert.equal(c.sessao.pagina, 1, "deve restaurar página original 1");
  }

  // 4. acharBloco encontra ativo na página 2, concluído na página 2 e para cedo na página 1.
  {
    const c1 = cenarioPaginado();
    const b1 = await acharBloco(c1.sei, "101", "assinatura");
    assert.equal(b1.numero, "101");
    assert.equal(c1.postsLista.length, 0, "achado na página 1 não deve paginar");

    const c2 = cenarioPaginado();
    const b2 = await acharBloco(c2.sei, "202", "assinatura");
    assert.equal(b2.numero, "202");
    assert.equal(c2.sessao.pagina, 0);

    const c3 = cenarioPaginado();
    const b3 = await acharBloco(c3.sei, "303", "assinatura");
    assert.equal(b3.numero, "303");
    assert.equal(b3.estado, "Concluído");
    assert.equal(c3.sessao.todosEstados, false);
    assert.equal(c3.sessao.pagina, 0);
  }

  // 5. mudarBloco atua sobre a página exata (página 2) para disponibilizar e para reabrir concluído.
  {
    const c = cenarioPaginado();
    const r = await mudarBloco(c.sei, "202", "disponibilizar", { aplicar: true, documentos: ["001"], unidades: ["SME/CRE"] });
    assert.equal(r.aplicado, true);
    assert.equal(c.acoesEnviadas.length, 1);
    assert.equal(c.acoesEnviadas[0].acao, "bloco_disponibilizar");
    assert.equal(c.acoesEnviadas[0].itemId, "22");
    assert.equal(c.acoesEnviadas[0].paginaOrigem, "1", "deve usar o formulário da página 2");
    assert.equal(c.sessao.pagina, 0);
  }
  {
    const c = cenarioPaginado();
    const r = await mudarBloco(c.sei, "303", "reabrir", { aplicar: true });
    assert.equal(r.aplicado, true);
    assert.equal(c.acoesEnviadas.length, 1);
    assert.equal(c.acoesEnviadas[0].acao, "bloco_reabrir");
    assert.equal(c.acoesEnviadas[0].itemId, "33");
    assert.equal(c.acoesEnviadas[0].paginaOrigem, "1");
    assert.equal(c.sessao.todosEstados, false);
    assert.equal(c.sessao.pagina, 0);
  }

  // 6. criarBloco: exigirDescricaoLivre detecta duplicata na página 2; novo bloco na página 2 é identificado; duplicata entre páginas é recusada.
  {
    const c = cenarioPaginado();
    await assert.rejects(
      () => criarBloco(c.sei, { descricao: "Bloco Pagina 2", exigirDescricaoLivre: true }, { aplicar: true }),
      (e: unknown) => e instanceof ErroSei && e.codigo === "ARGUMENTO_INVALIDO",
    );
    assert.equal(c.cadastrou(), false, "não pode enviar cadastro quando descrição já existe na página 2");
    assert.equal(c.sessao.pagina, 0);
  }
  {
    const c = cenarioPaginado({
      aoCriar: ({ paginasAtivas }) => {
        paginasAtivas[1].push({ id: "23", numero: "203", estado: "Gerado", descricao: "Novo Lote Pagina 2", unidades: "SME/CRE" });
      },
    });
    const r = await criarBloco(c.sei, { descricao: "Novo Lote Pagina 2", exigirDescricaoLivre: true }, { aplicar: true });
    assert.equal(r.aplicado, true);
    assert.equal(r.dados?.bloco, "203");
    assert.equal(c.sessao.pagina, 0);
  }
  {
    const c = cenarioPaginado({
      aoCriar: ({ paginasAtivas }) => {
        paginasAtivas[0].push({ id: "24", numero: "204", estado: "Gerado", descricao: "Duplicado Entre Paginas" });
        paginasAtivas[1].push({ id: "25", numero: "205", estado: "Gerado", descricao: "Duplicado Entre Paginas" });
      },
    });
    await assert.rejects(
      () => criarBloco(c.sei, { descricao: "Duplicado Entre Paginas" }, { aplicar: true }),
      /um único bloco/,
    );
    assert.equal(c.sessao.pagina, 0);
  }

  // 7. Proteções fail-closed: paginação sem hdnInfraPaginaAtual, página travada sem avanço e deduplicação de item deslocado.
  {
    const c = cenarioPaginado({ semCampoPagina: true });
    await assert.rejects(
      () => listarBlocos(c.sei, "assinatura"),
      (e: unknown) => e instanceof ErroSei && e.codigo === "SEI_VERSAO_NAO_SUPORTADA",
    );
  }
  {
    const c = cenarioPaginado({ paginaTravada: true });
    await assert.rejects(
      () => listarBlocos(c.sei, "assinatura"),
      (e: unknown) => e instanceof ErroSei && e.codigo === "SEI_RESPOSTA_INESPERADA",
    );
  }
  {
    const c = cenarioPaginado({
      paginasAtivas: [
        [
          { id: "11", numero: "101", estado: "Gerado", descricao: "A" },
          { id: "12", numero: "102", estado: "Gerado", descricao: "B" },
        ],
        [
          { id: "12", numero: "102", estado: "Gerado", descricao: "B" },
          { id: "22", numero: "202", estado: "Gerado", descricao: "C" },
        ],
      ],
    });
    const blocos = await listarBlocos(c.sei, "assinatura");
    assert.deepEqual(blocos.map((b) => b.numero), ["101", "102", "202"]);
  }
}
