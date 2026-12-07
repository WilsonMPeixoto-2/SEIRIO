/**
 * Devolver um arquivo ao processo, perguntando o tipo quando for preciso.
 *
 * Todas as ferramentas que enviam ao SEI passam por aqui, e não direto pela
 * ponte. O motivo é o `SEI_TIPO_INDEFINIDO`: quando o nome do arquivo não diz o
 * tipo e o órgão não tem "Anexo", a ponte RECUSA em vez de escolher às cegas, e
 * alguém precisa perguntar ao usuário. Com a pergunta num lugar só, nenhuma
 * ferramenta nova nasce caindo no erro -- nem voltando a enviar com o primeiro
 * tipo da lista.
 *
 * A pergunta acontece ENTRE dois pedidos à ponte, e não dentro de um: o pedido
 * que recusou já terminou, então o prazo do envio não corre enquanto o usuário
 * escolhe. E a recusa acontece antes do upload -- nada subiu ainda.
 */

import {
  ErroPonte,
  type AoProgredir,
  type PonteSei,
  type SaidaParaSei,
  type TipoDocumentoSei,
} from "@/plataforma/ponteSei";
import { ponte } from "@/ui/contexto";

export type PerguntarTipo = (
  nomeArquivo: string,
  tipos: TipoDocumentoSei[],
  preSelecionado?: string,
) => Promise<string | null>;

/** Última escolha desta página, para já vir marcada na próxima pergunta. */
let ultimoTipo: string | undefined;

/** Envios cujo desfecho ficou incerto: exige conferência da árvore antes de repetir. */
const enviosIncertos = new Set<string>();

function chaveEnvioIncerto(saida: SaidaParaSei, destino?: { idProcedimento: string; host: string }): string {
  return `${destino?.host ?? ""}|${destino?.idProcedimento ?? ""}|${saida.nome}|${saida.bytes.byteLength}`;
}

function normalizarNomeComparacao(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\.pdf$/i, "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function perguntarPeloDialogo(
  ...args: Parameters<PerguntarTipo>
): ReturnType<PerguntarTipo> {
  const { escolherTipoDocumento } = await import("@/ui/componentes/escolherTipoDocumento");
  return escolherTipoDocumento(...args);
}

export async function enviarAoProcesso(
  saida: SaidaParaSei,
  aoProgredir?: AoProgredir,
  // Injetáveis só para o teste, que roda sem DOM e sem SEI.
  dependencias: { ponte?: () => PonteSei; perguntar?: PerguntarTipo } = {},
): Promise<{ id: string }> {
  const conexao = (dependencias.ponte ?? ponte)();
  const perguntar = dependencias.perguntar ?? perguntarPeloDialogo;
  const atual = await conexao.contexto();
  const destino = saida.destino ?? (atual?.idProcedimento
    ? { idProcedimento: atual.idProcedimento, host: atual.host }
    : undefined);

  const chave = chaveEnvioIncerto(saida, destino);
  if (enviosIncertos.has(chave)) {
    if (typeof conexao.listarDocumentos !== "function") {
      throw new ErroPonte(
        "SEI_ENVIO_INDETERMINADO",
        "não foi possível consultar a árvore do processo antes de repetir o envio",
      );
    }
    const docs = await conexao.listarDocumentos().catch(() => null);
    if (!docs) {
      throw new ErroPonte(
        "SEI_ENVIO_INDETERMINADO",
        "não foi possível consultar a árvore do processo antes de repetir o envio",
      );
    }
    const alvo = normalizarNomeComparacao(saida.nome);
    const jaExiste =
      alvo.length >= 3 &&
      docs.some((d) => {
        const nomeDoc = normalizarNomeComparacao(d.nome);
        return nomeDoc.includes(alvo) || alvo.includes(nomeDoc);
      });
    if (jaExiste) {
      throw new ErroPonte(
        "SEI_ENVIO_INDETERMINADO",
        "um documento correspondente já aparece na árvore do processo; confira antes de reenviar",
      );
    }
    enviosIncertos.delete(chave);
  }

  try {
    const res = await conexao.enviarAoProcesso({ ...saida, destino }, aoProgredir);
    enviosIncertos.delete(chave);
    return res;
  } catch (e) {
    const { codigo, detalhe, tipos } = e as {
      codigo?: string;
      detalhe?: string;
      tipos?: TipoDocumentoSei[];
    };
    if (codigo === "SEI_ENVIO_INDETERMINADO" || codigo === "SEI_TEMPO_ESGOTADO") {
      enviosIncertos.add(chave);
    }
    if (codigo !== "SEI_TIPO_INDEFINIDO" || !tipos?.length) {
      console.warn("[SEI Pro][Ferramentas PDF] Falha ao enviar ao processo:", codigo, detalhe ?? e);
      throw e;
    }

    const escolhido = await perguntar(saida.nome, tipos, ultimoTipo);
    if (!escolhido) throw new ErroPonte("SEI_ENVIO_CANCELADO");
    ultimoTipo = escolhido;

    // Uma pergunta só. Se o SEI recusar de novo (o tipo sumiu da lista entre
    // um pedido e outro), o erro sobe com a mensagem dele, em vez de a
    // pergunta se repetir em volta.
    try {
      const res = await conexao.enviarAoProcesso(
        { ...saida, destino, tipoDocumentoId: escolhido },
        aoProgredir,
      );
      enviosIncertos.delete(chave);
      return res;
    } catch (e2) {
      const c2 = (e2 as { codigo?: string }).codigo;
      if (c2 === "SEI_ENVIO_INDETERMINADO" || c2 === "SEI_TEMPO_ESGOTADO") {
        enviosIncertos.add(chave);
      }
      throw e2;
    }
  }
}
