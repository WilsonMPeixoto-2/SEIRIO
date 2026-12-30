/**
 * Testes TDD (Tarefa 2): complemento em `sei.ajax`, `linkTela` em `Localizado`,
 * descoberta de entidades (`buscarReferencias`) e `listarOpcoes` sem processo obrigatório.
 */
import { Sei } from "../src/sei";
import { editarSecoes } from "../src/dominio/editor";
import { listarOpcoes } from "../src/dominio/opcoes";
import { buscarReferencias } from "../src/dominio/referencias";
import type { DocumentoLocalizado } from "../src/dominio/documento";
import type { Pagina } from "../src/sessao/http";
import { checar, fixture, lanca, paginaSintetica, secao } from "./util";

interface Chamada {
  metodo: "GET" | "POST";
  url: string;
  corpo: string;
}

const H = "0".repeat(64);

function criarSeiMock(respostas: (url: string, corpo: string, metodo: "GET" | "POST") => string | { url?: string; html: string }, chamadas: Chamada[]): Sei {
  const baseUrl = `https://prefeitura.sei.rio/sei/controlador.php?acao=procedimento_controlar&infra_hash=${H}`;
  const baseHtml = `<html><head><title>SEI - Controle de Processos</title></head><body>
    <a id="lnkInfraUnidade" onclick="infraAbrirJanelaModal('controlador.php?acao=usuario_unidade&infra_unidade_atual=110000001')">E/4a.CRE/GAD</a>
    <a id="lnkUsuarioSistema" title="Wilson Peixoto (wilson.peixoto/SME)">wilson.peixoto</a>
    <ul id="infraMenu">
      <li><a href="controlador.php?acao=procedimento_controlar&infra_hash=${H}">Controle de Processos</a></li>
      <li><a href="controlador.php?acao=protocolo_pesquisar&infra_hash=${H}">Pesquisa</a></li>
      <li><a href="controlador.php?acao=bloco_assinatura_listar&infra_hash=${H}">Blocos de Assinatura</a></li>
    </ul>
    <form id="frmProtocoloPesquisaRapida" action="controlador.php?acao=protocolo_pesquisa_rapida&infra_hash=${H}" method="post">
      <input type="text" name="txtPesquisaRapida" value="" />
    </form>
  </body></html>`;
  const basePagina: Pagina = paginaSintetica(baseHtml.replace(/^<html>.*<body>|<\/body><\/html>$/g, ""), baseUrl);
  const fetcher: typeof fetch = async (input, init) => {
    const url = String(input);
    const metodo = (init?.method ?? "GET").toUpperCase() as "GET" | "POST";
    const corpo = typeof init?.body === "string" ? init.body : init?.body instanceof Uint8Array ? new TextDecoder("utf-8").decode(init.body) : "";
    chamadas.push({ metodo, url, corpo });
    const resp = respostas(url, corpo, metodo);
    const html = typeof resp === "string" ? resp : resp.html;
    const finalUrl = typeof resp === "string" ? url : (resp.url ?? url);
    return {
      ok: true,
      status: 200,
      url: finalUrl,
      headers: new Headers({ "content-type": "text/html; charset=iso-8859-1" }),
      arrayBuffer: async () => {
        const b = Buffer.from(html, "latin1");
        return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
      },
    } as unknown as Response;
  };
  return new Sei(baseUrl, () => basePagina, { fetch: fetcher });
}

export async function verificarReferenciasOpcoes(): Promise<void> {
  const formPesquisa = fixture("sei41/p_pesquisa_interessado_p1.html");

  secao("sei.ajax preserva complemento e localizar expoe linkTela");
  {
    const chamadas: Chamada[] = [];
    const linkTrabalhar = "https://prefeitura.sei.rio/sei/controlador.php?acao=procedimento_trabalhar&id_procedimento=9901&infra_hash=xyz";
    const sei = criarSeiMock((url) => {
      if (url.includes("acao_ajax=usuario_auto_completar_sigla")) {
        return `<?xml version="1.0" encoding="utf-8"?><itens><item id="100001473" descricao="Pedro Soares" complemento="pedro.soares"></item></itens>`;
      }
      if (url.includes("protocolo_pesquisa_rapida")) {
        return {
          url: linkTrabalhar,
          html: `<html><body><iframe id="ifrArvore" src="controlador.php?acao=procedimento_visualizar&id_procedimento=9901&infra_hash=arv1"></iframe></body></html>`,
        };
      }
      throw new Error(`URL inesperada: ${url}`);
    }, chamadas);

    const itens = await sei.ajax("controlador_ajax.php?acao_ajax=usuario_auto_completar_sigla&infra_hash=1", [["palavras_pesquisa", "pedro"]]);
    checar("ajax preserva descricao e complemento", itens[0]?.id === "100001473" && itens[0]?.texto === "Pedro Soares" && itens[0]?.complemento === "pedro.soares", itens[0]);

    const loc = await sei.localizar("000704.010786/2026-93");
    checar("localizar devolve linkTela assinado", loc.linkTela === linkTrabalhar && loc.idProcedimento === "9901", loc);
  }

  secao("buscarReferencias: autocompletares oficiais e fallback controlado");
  {
    const chamadas: Chamada[] = [];
    const sei = criarSeiMock((url, corpo) => {
      if (url.includes("acao=protocolo_pesquisar")) return formPesquisa.html;
      if (url.includes("acao_ajax=unidade_auto_completar_todas")) {
        if (corpo.includes("palavras_pesquisa=SME-AJ")) {
          return `<itens><item id="110000099" descricao="SME-AJ - Assessoria Jurídica"></item></itens>`;
        }
        if (corpo.includes("palavras_pesquisa=4a.CRE") || corpo.includes("palavras_pesquisa=4a.cre") || corpo.includes("palavras_pesquisa=4+cre") || corpo.includes("palavras_pesquisa=4%20cre") || corpo.includes("palavras_pesquisa=administracao")) {
          return `<itens><item id="110000001" descricao="E/4a.CRE/GAD - Gerência de Administração"></item></itens>`;
        }
        return `<itens></itens>`;
      }
      if (url.includes("acao_ajax=contato_auto_completar_pesquisa")) {
        return `<itens><item id="5001" descricao="COMLURB - Companhia Municipal de Limpeza Urbana"></item></itens>`;
      }
      if (url.includes("acao_ajax=contato_auto_completar_usuario_pesquisa")) {
        return `<itens><item id="6001" descricao="Maria Silva"></item></itens>`;
      }
      if (url.includes("acao_ajax=usuario_auto_completar_sigla")) {
        return `<itens><item id="100001473" descricao="Pedro Soares" complemento="pedro.soares"></item></itens>`;
      }
      if (url.includes("acao=bloco_assinatura_listar")) {
        return `<html><body><a href="controlador.php?acao=bloco_assinatura_cadastrar&infra_hash=${H}">Novo</a></body></html>`;
      }
      if (url.includes("acao=bloco_assinatura_cadastrar")) {
        return `<html><body><form id="frmBlocoCadastro" action="controlador.php?acao=bloco_assinatura_cadastrar&infra_hash=${H}"></form><script>objAutoCompletarUnidade = new infraAjaxAutoCompletar('hdnIdUnidade','txtUnidade','controlador_ajax.php?acao_ajax=unidade_auto_completar_outras&infra_hash=${H}');</script></body></html>`;
      }
      if (url.includes("acao_ajax=unidade_auto_completar_outras")) {
        return `<itens><item id="110000002" descricao="E/4a.CRE/GAB - Gabinete da 4a CRE"></item></itens>`;
      }
      throw new Error(`URL inesperada: ${url}`);
    }, chamadas);

    const un = await buscarReferencias(sei, "unidades", "4a.CRE");
    const postUn = chamadas.find((c) => c.url.includes("unidade_auto_completar_todas"));
    checar("unidades envia id_orgao e extrai sigla e descricao", un.itens[0]?.sigla === "E/4a.CRE/GAD" && un.itens[0]?.descricao === "Gerência de Administração" && Boolean(postUn?.corpo.includes("id_orgao=")), { un, corpo: postUn?.corpo });

    const unHifen = await buscarReferencias(sei, "unidades", "SME-AJ");
    checar("separarUnidade preserva sigla com hifen (SME-AJ)", unHifen.itens[0]?.sigla === "SME-AJ" && unHifen.itens[0]?.descricao === "Assessoria Jurídica", unHifen.itens[0]);

    const ct = await buscarReferencias(sei, "contatos", "COMLURB");
    const postCt = chamadas.find((c) => c.url.includes("contato_auto_completar_pesquisa"));
    checar("contatos envia retorno_multiplo=1 sem dupla codificacao", ct.itens[0]?.id === "5001" && Boolean(postCt?.corpo.includes("retorno_multiplo=1")), { ct, corpo: postCt?.corpo });

    const ass = await buscarReferencias(sei, "assinantes", "Maria");
    const postAss = chamadas.find((c) => c.url.includes("contato_auto_completar_usuario_pesquisa"));
    checar("assinantes envia sin_usuario_interno=S e sin_usuario_externo=S", ass.itens[0]?.id === "6001" && Boolean(postAss?.corpo.includes("sin_usuario_interno=S")) && Boolean(postAss?.corpo.includes("sin_usuario_externo=S")), postAss?.corpo);

    const ug = await buscarReferencias(sei, "usuarios_geradores", "pedro");
    const postUg = chamadas.find((c) => c.url.includes("usuario_auto_completar_sigla"));
    checar("usuarios_geradores envia inativos=1 e expoe complemento", ug.itens[0]?.complemento === "pedro.soares" && Boolean(postUg?.corpo.includes("inativos=1")), { ug, corpo: postUg?.corpo });

    const ub = await buscarReferencias(sei, "unidades_bloco", "GAB");
    checar("unidades_bloco funciona sem processo aberto", ub.itens[0]?.sigla === "E/4a.CRE/GAB" && ub.origem === "bloco_assinatura_cadastrar", ub);

    const antes = chamadas.filter((c) => c.url.includes("unidade_auto_completar_todas")).length;
    const fb = await buscarReferencias(sei, "unidades", "gerencia administracao 4 cre");
    const depois = chamadas.filter((c) => c.url.includes("unidade_auto_completar_todas")).length;
    checar("fallback de subtermos encontra unidade com teto de 3 chamadas AJAX", fb.itens[0]?.sigla === "E/4a.CRE/GAD" && (depois - antes) <= 3, { fb, chamadasAjax: depois - antes });

    const errVazio = await lanca(() => buscarReferencias(sei, "unidades", "   "));
    checar("termo vazio rejeitado com ARGUMENTO_INVALIDO", errVazio?.codigo === "ARGUMENTO_INVALIDO", errVazio);
  }

  secao("listarOpcoes sem processo obrigatorio (auto-resolve via caixa ignorando sigilosos)");
  {
    const chamadas: Chamada[] = [];
    const sei = criarSeiMock((url, corpo) => {
      if (url.includes("acao=procedimento_controlar")) {
        return `<html><body>
          <table id="tblProcessosRecebidos">
            <tr id="P1"><td><input type="checkbox" value="1" title="000704.000001/2026-00" /></td><td></td><td><a class="processoVisualizado processoSigiloso" href="controlador.php?acao=procedimento_trabalhar&id_procedimento=1&infra_hash=${H}">000704.000001/2026-00</a></td><td></td></tr>
            <tr id="P3"><td><input type="checkbox" value="3" title="000704.000003/2026-22" /></td><td></td><td><a class="processoNaoVisualizado" href="controlador.php?acao=procedimento_trabalhar&id_procedimento=3&infra_hash=${H}">000704.000003/2026-22</a></td><td></td></tr>
            <tr id="P2"><td><input type="checkbox" value="2" title="000704.000002/2026-11" /></td><td></td><td><a class="processoVisualizado" href="controlador.php?acao=procedimento_trabalhar&id_procedimento=2&infra_hash=${H}">000704.000002/2026-11</a></td><td></td></tr>
          </table>
        </body></html>`;
      }
      if (url.includes("protocolo_pesquisa_rapida")) {
        if (corpo.includes("000001")) throw new Error("Nao deveria localizar processo sigiloso!");
        if (corpo.includes("000003")) throw new Error("Nao deveria abrir processo nao lido!");
        return {
          url: `https://prefeitura.sei.rio/sei/controlador.php?acao=procedimento_trabalhar&id_procedimento=2&infra_hash=${H}`,
          html: `<html><body><iframe id="ifrArvore" src="controlador.php?acao=procedimento_visualizar&id_procedimento=2&infra_hash=${H}"></iframe></body></html>`,
        };
      }
      if (url.includes("acao=procedimento_visualizar")) {
        return `<html><body><script>
          Nos[0] = new infraArvoreNo("PROCESSO","2",null,"controlador.php?acao=arvore_visualizar&id_procedimento=2&infra_hash=${H}","ifrVisualizacao","000704.000002/2026-11","Tipo Teste",null,null,null,true,true,null,null,null,"000704.000002/2026-11");
          NosAcoes[0] = new infraArvoreAcao("ATRIBUIR","atrib","2","controlador.php?acao=procedimento_atribuicao_cadastrar&id_procedimento=2&infra_hash=${H}","ifrVisualizacao","Atribuir Processo",null,true);
          NosAcoes[1] = new infraArvoreAcao("MARCADOR","marc","2","controlador.php?acao=andamento_marcador_gerenciar&id_procedimento=2&infra_hash=${H}","ifrVisualizacao","Marcador",null,true);
        </script></body></html>`;
      }
      if (url.includes("acao=procedimento_atribuicao_cadastrar")) {
        return `<html><body><form id="frmAtividadeAtribuir" action="x"><select name="selAtribuicao"><option value="null"></option><option value="10">wilson.peixoto - Wilson Peixoto</option></select></form></body></html>`;
      }
      if (url.includes("acao=andamento_marcador_gerenciar")) {
        return `<html><body><a href="controlador.php?acao=andamento_marcador_cadastrar&id_procedimento=2&infra_hash=${H}">Adicionar</a></body></html>`;
      }
      if (url.includes("acao=andamento_marcador_cadastrar")) {
        return `<html><body><form id="frmAndamentoMarcadorCadastro" action="x"><select name="selMarcador"><option value="null"></option><option value="5">PDDE Pendente</option></select></form></body></html>`;
      }
      throw new Error(`URL inesperada: ${url}`);
    }, chamadas);

    const usuarios = await listarOpcoes(sei, "usuarios");
    const marcadores = await listarOpcoes(sei, "marcadores");
    checar("usuarios sem refProcesso ignora sigiloso e lista da caixa", usuarios.length === 1 && usuarios[0]?.nome.includes("wilson.peixoto"), usuarios);
    checar("marcadores sem refProcesso lista da caixa", marcadores.length === 1 && marcadores[0]?.nome === "PDDE Pendente", marcadores);
  }

  secao("unidades_envio com apenas processos nao lidos na caixa cai para pesquisa_geral sem abrir arvore");
  {
    const chamadas: Chamada[] = [];
    const sei = criarSeiMock((url) => {
      if (url.includes("acao=procedimento_controlar")) {
        return `<html><body><table id="tblProcessosRecebidos">
          <tr id="P3"><td><input type="checkbox" value="3" title="000704.000003/2026-22" /></td><td></td><td><a class="processoNaoVisualizado" href="controlador.php?acao=procedimento_trabalhar&id_procedimento=3&infra_hash=${H}">000704.000003/2026-22</a></td><td></td></tr>
        </table></body></html>`;
      }
      if (url.includes("protocolo_pesquisa_rapida")) throw new Error("Nao deveria abrir processo nao lido para unidades_envio!");
      if (url.includes("acao=protocolo_pesquisar")) return formPesquisa.html;
      if (url.includes("acao_ajax=unidade_auto_completar_todas")) {
        return `<itens><item id="110000001" descricao="E/4a.CRE/GAD - Gerência de Administração"></item></itens>`;
      }
      throw new Error(`URL inesperada: ${url}`);
    }, chamadas);
    const ue = await buscarReferencias(sei, "unidades_envio", "4a.CRE");
    checar("unidades_envio nao toca em processo nao lido e usa pesquisa_geral", ue.origem === "pesquisa_geral" && ue.itens[0]?.sigla === "E/4a.CRE/GAD", ue);
  }

  secao("editarSecoes devolve dados.protocolo e dados.idProcedimento para guarda de processo");
  {
    const edFixture = fixture("sei41/editor.html");
    let corpoAtual = edFixture.html;
    const sei = criarSeiMock((url, _corpo, metodo) => {
      if (url.includes("acao=editor_salvar") && metodo === "POST") {
        corpoAtual = corpoAtual.replace(
          /<textarea name="txaEditor_779" style="display:none;">[\s\S]*?<\/textarea>/,
          `<textarea name="txaEditor_779" style="display:none;">&lt;p&gt;Texto atualizado&lt;/p&gt;</textarea>`,
        );
        return { url, html: "<html><body>OK</body></html>" };
      }
      if (url.includes("acao=editor_montar")) {
        return { url, html: corpoAtual };
      }
      throw new Error(`URL inesperada no editor: ${url}`);
    }, []);
    const d = {
      arvore: { idProcedimento: "9901", protocolo: "000704.010786/2026-93", tipo: "SDP", nivel: "publico", documentos: [], acoes: [] },
      documento: {
        id: "550",
        numero: "9900123",
        titulo: "Despacho",
        nivel: "publico",
        externo: false,
        assinado: false,
        cancelado: false,
        link: `controlador.php?acao=documento_visualizar&id_documento=550&infra_hash=${H}`,
        acoes: [`controlador.php?acao=editor_montar&id_documento=550&infra_hash=${H}`],
      },
    } as unknown as DocumentoLocalizado;
    const res = await editarSecoes(sei, d, (s) => (s.principal ? "<p>Texto atualizado</p>" : null), { aplicar: true });
    checar("editarSecoes retorna dados.protocolo e dados.idProcedimento", res.aplicado === true && res.dados?.protocolo === "000704.010786/2026-93" && res.dados?.idProcedimento === "9901", res.dados);
  }
}
