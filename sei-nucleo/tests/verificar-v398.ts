/**
 * Regressões seletivas portadas do upstream SEI-Pro v3.9.8 (commits 1187513e e 787bbc53):
 * - hipótese legal obrigatória vs opcional (parâmetro SEI_HABILITAR_HIPOTESE_LEGAL 0/1/2),
 *   preservando 100% a exigência quando a tela traz `infraLabelObrigatorio` (SEI.Rio 5.0.5);
 * - `resolverUnidade` nunca redireciona sigla sem casamento exato para outra unidade parecida;
 * - `enviarProcesso` aceita `destinos` diretos (ex.: envio à própria unidade pelo id da sessão).
 */

import type { Arvore, DocumentoArvore } from "../src/dominio/arvore";
import { alterarDocumento } from "../src/dominio/documento";
import { hipoteseObrigatoria } from "../src/dominio/escrita";
import { alterarProcesso } from "../src/dominio/processo";
import { enviarProcesso, resolverUnidade } from "../src/dominio/tramitacao";
import type { Formulario } from "../src/formulario/formulario";
import { Sei } from "../src/sei";
import { checar, lanca, secao } from "./util";

function respHtml(url: string, html: string): Response {
  const bytes = new Uint8Array([...html].map((c) => c.charCodeAt(0) & 0xff));
  return { url, status: 200, arrayBuffer: async () => bytes.buffer } as unknown as Response;
}

function formDocumentoHtml(classeRotulo: string | null): string {
  const label =
    classeRotulo === null
      ? ""
      : `<label id="lblHipoteseLegal" for="selHipoteseLegal" class="${classeRotulo}">Hipótese Legal:</label>`;
  return `<html><body>
    <form id="frmDocumentoCadastro" action="controlador.php?acao=documento_alterar&id_documento=100&infra_hash=abc">
      <input type="hidden" name="hdnFlagDocumentoCadastro" value="1">
      <input type="hidden" name="hdnStaNivelAcessoLocal" value="0">
      <input type="hidden" name="hdnIdHipoteseLegal" value="">
      <input type="radio" name="rdoNivelAcesso" value="0" checked>
      <input type="radio" name="rdoNivelAcesso" value="1">
      ${label}
      <select id="selHipoteseLegal" name="selHipoteseLegal">
        <option value="null"> </option>
        <option value="11">Informacao Pessoal</option>
      </select>
    </form>
  </body></html>`;
}

function formProcessoHtml(classeRotulo: string | null): string {
  const label =
    classeRotulo === null
      ? ""
      : `<label id="lblHipoteseLegal" for="selHipoteseLegal" class="${classeRotulo}">Hipótese Legal:</label>`;
  return `<html><body>
    <form id="frmProcedimentoCadastro" action="controlador.php?acao=procedimento_alterar&id_procedimento=50&infra_hash=abc">
      <input type="hidden" name="hdnFlagProcedimentoCadastro" value="1">
      <input type="hidden" name="hdnIdTipoProcedimento" value="1">
      <input type="radio" name="rdoNivelAcesso" value="0" checked>
      <input type="radio" name="rdoNivelAcesso" value="1">
      ${label}
      <select id="selHipoteseLegal" name="selHipoteseLegal">
        <option value="null"> </option>
        <option value="11">Informacao Pessoal</option>
      </select>
    </form>
  </body></html>`;
}

function seiComTela(telaHtml: string, acao: "documento_alterar" | "procedimento_alterar" | "procedimento_enviar") {
  const posts: Array<{ url: string; body: string }> = [];
  const fetch = (async (u: string, init?: RequestInit) => {
    if (init?.method === "POST") {
      posts.push({ url: u, body: String(init.body ?? "") });
      return respHtml(u.replace(`acao=${acao}`, "acao=arvore_visualizar"), "<html><body>ok</body></html>");
    }
    return respHtml(u, telaHtml);
  }) as unknown as typeof globalThis.fetch;

  const sei = new Sei("https://sei.exemplo.gov.br/sei/controlador.php", null, { fetch });
  const doc: DocumentoArvore = {
    id: "100",
    numero: "0100100",
    titulo: "Despacho",
    pasta: null,
    externo: false,
    formato: "interno",
    nivel: "publico",
    assinado: false,
    assinaturas: [],
    cancelado: false,
    link: "controlador.php?acao=arvore_visualizar&id_documento=100",
    src: "",
    acoes: ["controlador.php?acao=documento_alterar&id_documento=100&infra_hash=abc"],
    botoes: ["Consultar/Alterar Documento"],
  };
  const acoesProcesso = [
    "controlador.php?acao=procedimento_alterar&id_procedimento=50&infra_hash=abc",
    "controlador.php?acao=procedimento_enviar&id_procedimento=50&infra_hash=abc",
  ];
  const arvore: Arvore = {
    idProcedimento: "50",
    protocolo: "0100.000001/2026-01",
    tipo: "Administrativo",
    nivel: "publico",
    marcadores: [],
    documentos: [doc],
    acoesProcesso,
    botoesProcesso: ["Consultar/Alterar Processo", "Enviar Processo"],
    linkProcesso: "controlador.php?acao=arvore_visualizar&id_procedimento=50",
    sinais: [],
    links: acoesProcesso,
    pagina: { url: "https://sei.exemplo.gov.br/sei/controlador.php", status: 200, html: "", doc: {} as Document },
  };
  sei.localizar = async () => ({ idProcedimento: arvore.idProcedimento, idDocumento: doc.id, linkArvore: "" });
  sei.arvore = async () => arvore;
  return { sei, posts };
}

export async function verificarV398(): Promise<void> {
  secao("v3.9.8: hipoteseObrigatoria (parâmetro 0, 1, 2 e ausência do rótulo)");
  {
    const tela = (html: string) => ({ pagina: { html } }) as unknown as Formulario;
    checar(
      "2 (SEI.Rio 5.0.5): infraLabelObrigatorio exige hipótese",
      hipoteseObrigatoria(tela('<label id="lblHipoteseLegal" for="selHipoteseLegal" class="infraLabelObrigatorio">H</label>')),
    );
    checar(
      "1: infraLabelOpcional dispensa obrigatoriedade",
      !hipoteseObrigatoria(tela('<label id="lblHipoteseLegal" for="selHipoteseLegal" class="infraLabelOpcional">H</label>')),
    );
    checar(
      "0: sem classe dispensa obrigatoriedade",
      !hipoteseObrigatoria(tela('<label id="lblHipoteseLegal" for="selHipoteseLegal" class="">H</label>')),
    );
    checar("sem rótulo no HTML: fail-closed (obrigatória)", hipoteseObrigatoria(tela("<form></form>")));
  }

  secao("v3.9.8: alterarDocumento e alterarProcesso com hipótese obrigatória vs opcional");
  {
    const { sei } = seiComTela(formDocumentoHtml("infraLabelObrigatorio"), "documento_alterar");
    const err = await lanca(() => alterarDocumento(sei, "0100100", { nivel: "restrito" }, { aplicar: true }));
    checar("documento restrito sem hipótese falha quando infraLabelObrigatorio (SEI.Rio 5.0.5)", err?.codigo === "ARGUMENTO_INVALIDO", err);
  }
  {
    const { sei, posts } = seiComTela(formDocumentoHtml("infraLabelOpcional"), "documento_alterar");
    const r = await alterarDocumento(sei, "0100100", { nivel: "restrito" }, { aplicar: true });
    checar("documento restrito sem hipótese grava quando infraLabelOpcional", r.aplicado && posts.length === 1, { r, posts });
    checar(
      "documento opcional limpa selHipoteseLegal e hdnIdHipoteseLegal",
      posts[0]?.body.includes("selHipoteseLegal=null") && posts[0]?.body.includes("hdnIdHipoteseLegal="),
      posts[0]?.body,
    );
  }
  {
    const { sei } = seiComTela(formProcessoHtml("infraLabelObrigatorio"), "procedimento_alterar");
    const err = await lanca(() => alterarProcesso(sei, "0100.000001/2026-01", { nivel: "restrito" }, { aplicar: true }));
    checar("processo restrito sem hipótese falha quando infraLabelObrigatorio (SEI.Rio 5.0.5)", err?.codigo === "ARGUMENTO_INVALIDO", err);
  }
  {
    const { sei, posts } = seiComTela(formProcessoHtml("infraLabelOpcional"), "procedimento_alterar");
    const r = await alterarProcesso(sei, "0100.000001/2026-01", { nivel: "restrito" }, { aplicar: true });
    checar("processo restrito sem hipótese grava quando infraLabelOpcional", r.aplicado && posts.length === 1, { r, posts });
  }
  {
    const { sei } = seiComTela(formProcessoHtml(null), "procedimento_alterar");
    const err = await lanca(() => alterarProcesso(sei, "0100.000001/2026-01", { nivel: "restrito" }, { aplicar: true }));
    checar("processo sem rótulo lblHipoteseLegal segue fail-closed", err?.codigo === "ARGUMENTO_INVALIDO", err);
  }

  secao("v3.9.8: resolverUnidade anti-desvio e enviarProcesso com destinos diretos");
  {
    const com = (itens: Array<{ id: string; texto: string }>) => ({ ajax: async () => itens }) as unknown as Sei;
    const sms2 = [{ id: "2", texto: "SMS2 - Secretaria Municipal de Saude 2" }];
    const e = await lanca(() => resolverUnidade(com(sms2), "x", "SMS"));
    checar("sigla sem casamento exato NÃO redireciona para unidade parecida (SMS != SMS2)", e?.codigo === "ARGUMENTO_INVALIDO", e);
    checar("sigla exata continua resolvendo", (await resolverUnidade(com(sms2), "x", "SMS2")).id === "2");
    checar(
      "nome com espaço e resultado único contendo o termo continua resolvendo",
      (await resolverUnidade(com([{ id: "9", texto: "OUV - Ouvidoria Geral" }]), "x", "Ouvidoria Geral")).id === "9",
    );
  }
  {
    const formEnvio = `<html><body>
      <form id="frmAtividadeListar" action="controlador.php?acao=procedimento_enviar&id_procedimento=50&infra_hash=abc">
        <input type="hidden" name="hdnUnidades" value="">
        <select id="selUnidades" name="selUnidades"></select>
        <select id="selOrgao" name="selOrgao"><option value="1" selected>PCRJ</option></select>
      </form>
      <script>objLupaUnidades = new infraLupaSelect('selUnidades','hdnUnidades','controlador.php?acao=unidade_selecionar_envio_processo');</script>
    </body></html>`;
    const { sei, posts } = seiComTela(formEnvio, "procedimento_enviar");
    const r = await enviarProcesso(
      sei,
      "0100.000001/2026-01",
      { unidades: [], destinos: [{ id: "110000834", texto: "SMS - Secretaria Municipal de Saude" }] },
      { aplicar: true },
    );
    checar("enviarProcesso com destinos diretos envia sem exigir autocompletar", r.aplicado && posts.length === 1, { r, posts });
    checar(
      "hdnUnidades recebe id da própria unidade diretamente",
      posts[0]?.body.includes("110000834") && posts[0]?.body.includes("SMS"),
      posts[0]?.body,
    );
  }
}
