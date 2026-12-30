/**
 * Testes TDD (Tarefa 3): filtros completos de `#frmPesquisaProtocolo`,
 * `chkSinConsiderarDocumentos`, entidades resolvidas com detecção de ambiguidade
 * e redirecionamento de resultado único SEM abrir `sei.arvore()` (Review Focus #4).
 */
import type { Sei } from "../src/sei";
import { pesquisar } from "../src/dominio/pesquisa";
import type { Http, Pagina } from "../src/sessao/http";
import { checar, fixture, lanca, paginaSintetica, secao } from "./util";

interface Envio {
  url: string;
  pares: Array<[string, string]>;
}

const valor = (e: Envio | undefined, nome: string) => e?.pares.find(([n]) => n === nome)?.[1];

function seiPesquisaFalso(
  formPag: Pagina,
  respostasPost: Pagina[],
  ajaxMap: Record<string, Array<{ id: string; texto: string; complemento?: string }>>,
  envios: Envio[],
  chamadasArvore: string[],
): Sei {
  const base = new URL("https://prefeitura.sei.rio/sei/");
  const http = {
    base,
    async obter(url: string) {
      if (url.includes("acao=protocolo_pesquisar")) return formPag;
      throw new Error(`GET inesperado: ${url}`);
    },
    async enviar(url: string, pares: Array<[string, string]>) {
      envios.push({ url, pares });
      const r = respostasPost.shift();
      if (!r) throw new Error("sem resposta POST");
      return r;
    },
    absoluta: (u: string) => new URL(u, base).href,
  } as unknown as Http;
  return {
    http,
    linkMenu: (acao: string) => `controlador.php?acao=${acao}&infra_hash=${"0".repeat(64)}`,
    async ajax(link: string, campos: Array<[string, string]>) {
      envios.push({ url: link, pares: campos });
      for (const [chave, itens] of Object.entries(ajaxMap)) {
        if (link.includes(chave)) return itens;
      }
      return [];
    },
    async arvore(ref: string) {
      chamadasArvore.push(ref);
      throw new Error("arvore() NAO deveria ser chamada durante pesquisa!");
    },
  } as unknown as Sei;
}

export async function verificarPesquisaMetadados(): Promise<void> {
  const p0 = fixture("sei41/p_pesquisa_interessado_p0.html");
  const p1 = fixture("sei41/p_pesquisa_interessado_p1.html");
  const unico = fixture("sei41/p_pesquisa_interessado_unico.html");

  secao("pesquisar: filtros completos de metadados (#frmPesquisaProtocolo)");
  {
    const envios: Envio[] = [];
    const arvores: string[] = [];
    const sei = seiPesquisaFalso(
      p0,
      [p1],
      {
        unidade_auto_completar_todas: [{ id: "110000001", texto: "E/4a.CRE/GAD - Gerência de Administração" }],
        contato_auto_completar_pesquisa: [{ id: "5001", texto: "COMLURB" }],
        assunto_auto_completar_RI1223: [{ id: "7001", texto: "01.03 - Prestação de Contas" }],
        contato_auto_completar_usuario_pesquisa: [{ id: "8001", texto: "Maria Silva" }],
        usuario_auto_completar_sigla: [{ id: "9001", texto: "Pedro Soares", complemento: "pedro.soares" }],
      },
      envios,
      arvores,
    );

    const r = await pesquisar(sei, {
      unidade: "E/4a.CRE/GAD",
      contato: "COMLURB",
      papeisContato: ["interessado"],
      assunto: "01.03",
      assinante: "Maria Silva",
      usuarioGerador: "pedro.soares",
      observacao: "PDDE 2025",
      protocolo: "000704.010786/2026-93",
      nomeArvore: "Nota Fiscal",
      dataInicio: "01/01/2025",
      dataFim: "31/12/2025",
      limite: 3,
    });

    const submit = envios.find((e) => e.url.includes("acao=protocolo_pesquisar"));
    checar("retorna resultados com filtros completos", r.total === 13 && r.resultados.length === 3, r.total);
    checar("preenche hdnIdUnidade, hdnIdContato e papeisContato", valor(submit, "hdnIdUnidade") === "110000001" && valor(submit, "hdnIdContato") === "5001" && valor(submit, "chkSinInteressado") === "S" && valor(submit, "chkSinRemetente") === undefined && valor(submit, "chkSinDestinatario") === undefined, submit?.pares.filter(([k]) => /Unidade|Contato|Interessado|Remetente|Destinatario/.test(k)));
    checar("preenche assunto, assinante e usuarioGerador com complemento", valor(submit, "hdnIdAssunto") === "7001" && valor(submit, "hdnIdAssinante") === "8001" && valor(submit, "hdnIdUsuarioGerador1") === "9001" && valor(submit, "txtUsuarioGerador1") === "pedro.soares", submit?.pares.filter(([k]) => /Assunto|Assinante|UsuarioGerador/.test(k)));
    checar("preenche observacao, protocolo e nomeArvore", valor(submit, "txtObservacaoPesquisa") === "PDDE 2025" && valor(submit, "txtProtocoloPesquisa") === "000704.010786/2026-93" && valor(submit, "txtNomeArvoreDocumentoPesquisa") === "Nota Fiscal", submit?.pares.filter(([k]) => /Observacao|Protocolo|NomeArvore/.test(k)));
  }

  secao("pesquisar: chkSinConsiderarDocumentos automatico em processos com filtro de documento");
  {
    const envios: Envio[] = [];
    const sei = seiPesquisaFalso(p0, [p1], {}, envios, []);
    await pesquisar(sei, { em: "processos", texto: "PDDE Qualidade", especificacao: "Escola 04.31", limite: 3 });
    const submit = envios.find((e) => e.url.includes("acao=protocolo_pesquisar"));
    checar("marca chkSinConsiderarDocumentos=S e gerados/recebidos", valor(submit, "rdoPesquisarEm") === "P" && valor(submit, "chkSinConsiderarDocumentos") === "S" && valor(submit, "chkSinDocumentosGerados") === "S" && valor(submit, "chkSinDocumentosRecebidos") === "S", submit?.pares.filter(([k]) => /rdoPesquisarEm|chkSin/.test(k)));

    const enviosNomeArvore: Envio[] = [];
    const seiNomeArvore = seiPesquisaFalso(p0, [p1], {}, enviosNomeArvore, []);
    await pesquisar(seiNomeArvore, { em: "processos", nomeArvore: "Nota Fiscal", limite: 3 });
    const submitNA = enviosNomeArvore.find((e) => e.url.includes("acao=protocolo_pesquisar"));
    checar("nomeArvore em processos tambem marca chkSinConsiderarDocumentos=S", valor(submitNA, "rdoPesquisarEm") === "P" && valor(submitNA, "txtNomeArvoreDocumentoPesquisa") === "Nota Fiscal" && valor(submitNA, "chkSinConsiderarDocumentos") === "S", submitNA?.pares.filter(([k]) => /NomeArvore|chkSin/.test(k)));
  }

  secao("pesquisar: entidade ambigua rejeitada com candidatos");
  {
    const sei = seiPesquisaFalso(
      p0,
      [p1],
      {
        unidade_auto_completar_todas: [
          { id: "1", texto: "E/4a.CRE/GAD - Gerência de Administração" },
          { id: "2", texto: "E/4a.CRE/GAB - Gabinete" },
        ],
      },
      [],
      [],
    );
    const err = await lanca(() => pesquisar(sei, { unidade: "4a.CRE" }));
    checar("entidade ambigua lanca ARGUMENTO_INVALIDO listando opcoes", err?.codigo === "ARGUMENTO_INVALIDO" && Boolean(err?.message?.includes("E/4a.CRE/GAD") || String((err as { detalhe?: string })?.detalhe ?? "").includes("E/4a.CRE/GAD")), err);
  }

  secao("pesquisar: resultado unico (Review Focus #4) nao chama sei.arvore()");
  {
    const envios: Envio[] = [];
    const arvores: string[] = [];
    const sei = seiPesquisaFalso(p0, [unico], {}, envios, arvores);
    const r = await pesquisar(sei, { especificacao: "Expediente unico" });
    checar("devolve 1 resultado com protocolo e idProcedimento sem chamar arvore()", r.total === 1 && r.resultados.length === 1 && Boolean(r.resultados[0]?.protocolo) && arvores.length === 0, { r, arvores });

    const pagComDoc = paginaSintetica("<title>SEI - 000704.010786/2026-93</title>", "https://prefeitura.sei.rio/sei/controlador.php?acao=procedimento_trabalhar&id_procedimento=777&id_documento=888");
    const arvores2: string[] = [];
    const sei2 = seiPesquisaFalso(p0, [pagComDoc], {}, [], arvores2);
    const r2 = await pesquisar(sei2, { numeroDocumento: "888" });
    checar("resultado unico preserva protocolo da barra de titulo e idProcedimento sem abrir arvore", r2.total === 1 && r2.resultados[0]?.protocolo === "000704.010786/2026-93" && r2.resultados[0]?.idProcedimento === "777" && arvores2.length === 0, { r2, arvores2 });
  }
}
