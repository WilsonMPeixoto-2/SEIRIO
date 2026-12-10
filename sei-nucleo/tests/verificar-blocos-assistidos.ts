import assert from "node:assert/strict";
import { conferirCandidatosBloco, criarBloco, incluirNoBloco, mudarBloco } from "../src/dominio/blocos";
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
  b.estado.sumir=true;
  await assert.rejects(() => mudarBloco(b.sei,"123","disponibilizar",op), /não confirmado/);
  const c = cenario();
  await assert.rejects(() => criarBloco(c.sei,{descricao:"Igual"},op),/um único bloco/);
}
