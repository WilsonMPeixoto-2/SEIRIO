import { criarHttp } from "../src/sessao/http";
import { checar, secao } from "./util";

export async function verificarHttpDownload(): Promise<void> {
  secao("http: Content-Disposition seguro (AUD-03)");

  const casos: Array<{ titulo: string; cd: string; esperado: string }> = [
    {
      titulo: "filename literal com '%' nao dispara URIError",
      cd: 'attachment; filename="100% executado.pdf"',
      esperado: "100% executado.pdf",
    },
    {
      titulo: "filename*=UTF-8'' valido e decodificado",
      cd: "attachment; filename*=UTF-8''Relat%C3%B3rio%20100%25.pdf",
      esperado: "Relatório 100%.pdf",
    },
    {
      titulo: "filename*=UTF-8'' malformado cai no nome bruto sem falhar",
      cd: "attachment; filename*=UTF-8''100%_malformado.pdf",
      esperado: "100%_malformado.pdf",
    },
  ];

  for (const c of casos) {
    const http = criarHttp("https://sei.rio/sei/", {
      fetch: async () =>
        new Response(new Uint8Array([37, 80, 68, 70]), {
          status: 200,
          headers: {
            "content-type": "application/pdf",
            "content-disposition": c.cd,
          },
        }),
    });
    const res = await http.baixar("controlador.php?acao=documento_download_anexo");
    checar(c.titulo, res.nome === c.esperado, { obtido: res.nome, esperado: c.esperado });
  }
}
