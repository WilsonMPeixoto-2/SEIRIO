import { s } from "../motor/esquema";
import { definirTool } from "../motor/tools";

const siglas = s.lista(s.texto({ min: 1 }), { max: 30 });
export const TOOL_LOTE_BLOCOS = definirTool({
  nome: "blocos_criar_lote",
  descricao: "Cria um ou vários blocos de assinatura com documentos já identificados. Preenche descrição, grupo e destinatários de cada bloco, divide pelo tamanho pedido e pode disponibilizar após conferência. Use siglas exatas. O cartão mostra os passos que serão executados. Em falha parcial, consulte os blocos criados e retome pelo número.",
  parametros: s.objeto({
    assunto: s.texto({ min: 1 }),
    "unidades?": siglas,
    "grupo?": s.texto(),
    "tamanho_bloco?": s.inteiro({ min: 1, max: 500 }),
    "disponibilizar?": s.booleano(),
    conjuntos: s.lista(s.objeto({
      documentos: s.lista(s.texto({ min: 1 }), { min: 1, max: 500 }),
      "descricao?": s.texto(),
      "unidades?": siglas,
      "grupo?": s.texto(),
    }), { min: 1, max: 30 }),
  }),
  efeito: "interna",
  rotulo: () => "Preparar blocos de assinatura",
  executar: async () => ({ erro: "A operação deve passar pelo plano de aprovação." }),
});

interface Conjunto { documentos: string[]; descricao?: string; unidades?: string[]; grupo?: string }
export function planoDeBlocos(args: Record<string, unknown>) {
  const passos: Array<{ tool: string; args: Record<string, unknown> }> = [];
  const nomes = new Set<string>();
  const conjuntos = args.conjuntos as Conjunto[];
  const tamanho = Number(args.tamanho_bloco ?? 500);
  for (const [indice, conjunto] of conjuntos.entries()) {
    const documentos = [...new Set(conjunto.documentos.map(d => d.trim()))];
    if (documentos.some(d => !/^\d+$/.test(d))) throw new Error("Use os números SEI dos documentos.");
    const unidades = [...new Set((conjunto.unidades ?? args.unidades as string[] ?? []).map(u => u.trim()).filter(Boolean))];
    if (args.disponibilizar && !unidades.length) throw new Error("Informe o destino de cada bloco a disponibilizar.");
    const grupo = conjunto.grupo ?? args.grupo;
    const partes = Math.ceil(documentos.length / tamanho);
    const titulo = conjunto.descricao?.trim() || [args.assunto, conjuntos.length > 1 ? String(indice + 1) : ""].filter(Boolean).join(" - ");
    for (let i = 0; i < partes; i++) {
      if (nomes.size >= 30) throw new Error("Divida o pedido em lotes de até 30 blocos.");
      const descricao = partes > 1 ? `${titulo} (${i + 1}/${partes})` : titulo;
      if (!descricao.trim() || nomes.has(descricao.toLocaleLowerCase())) throw new Error("Use descrições distintas para os blocos.");
      nomes.add(descricao.toLocaleLowerCase());
      const bloco = `$${passos.length + 1}.dados.bloco`;
      const itens = documentos.slice(i * tamanho, (i + 1) * tamanho);
      passos.push({ tool: "bloco_criar", args: { descricao, unidades, ...(grupo ? { grupo } : {}), exigir_descricao_livre: true } });
      passos.push({ tool: "bloco_incluir", args: { bloco, documentos: itens } });
      if (args.disponibilizar) passos.push({ tool: "bloco_disponibilizar", args: { bloco, documentos_previstos: itens, unidades_previstas: unidades } });
    }
  }
  return { objetivo: String(args.assunto), passos };
}
