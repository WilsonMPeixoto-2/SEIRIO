/**
 * Conferência do documento tarjado, antes de ele chegar ao usuário.
 *
 * ESTA É A PEÇA QUE SUSTENTA A PROMESSA DA FERRAMENTA. O motor pode estar
 * certo; a conferência é o que permite AFIRMAR que está. E ela tem poder de
 * veto: reprovou, o arquivo não é entregue. Uma ferramenta de tarja que
 * entrega vazamento com um aviso amarelo é pior do que não existir, porque o
 * usuário protocola assim mesmo.
 *
 * As provas usam dependências deliberadamente diferentes, para que um defeito
 * não anule as três de uma vez:
 *
 *   1. GEOMETRIA — reabre a saída com o pdf.js e exige que nenhum item de
 *      texto encoste numa tarja. Depende do pdf.js e da nossa geometria.
 *   2. TERMOS — concatena o texto de TODAS as páginas, normaliza e procura o
 *      que foi tarjado. Depende do pdf.js, não depende da geometria. Pega o
 *      dado que reapareceu em outra página.
 *   3. BYTES — descomprime todos os fluxos do arquivo e procura os termos.
 *      Não depende do pdf.js NEM da geometria. É a prova mais forte, e a única
 *      que enxerga objeto órfão, aparência de anotação e metadado esquecido.
 *
 * DESCOBERTA QUE QUASE FEZ A PROVA 3 NASCER INÚTIL: o PDF grava texto ora como
 * string literal, ora em HEXADECIMAL, e o pdf-lib usa hexadecimal para as
 * fontes padrão. Uma varredura que procurasse apenas os bytes crus do termo
 * devolveria "nada encontrado" num arquivo que contém o CPF por extenso.
 * Por isso `variantesDeCodificacao` existe, e por isso ela é testada.
 */

import { PDFArray, PDFDict, PDFDocument, PDFName, PDFRawStream, decodePDFRawStream } from "@cantoo/pdf-lib";

import { OperacaoCancelada } from "../juntar";
import type { Caixa } from "./geometria";
import { caixaDoItemDeTexto, seIntersectam } from "./geometria";
import type { TextoPagina } from "./textoPagina";
import { construirTextoPagina, type ConteudoDeTexto } from "./textoPagina";

export type MotivoFalha =
  | "TEXTO_NA_AREA"
  | "TERMO_SOBREVIVEU"
  | "BYTES_SOBREVIVERAM"
  | "OBJETO_ORFAO"
  | "SEM_TEXTO_EXTRAIVEL";

export interface FalhaVerificacao {
  pagina: number | null;
  motivo: MotivoFalha;
  /** Descrição para o registro interno. NUNCA contém o termo em si. */
  detalhe?: string;
}

export interface ResultadoVerificacao {
  aprovado: boolean;
  falhas: FalhaVerificacao[];
  provas: string[];
}

export interface AlvoVerificacao {
  /** Página, 1-based. */
  pagina: number;
  tarjas: Caixa[];
}

/**
 * As formas em que um mesmo texto pode aparecer dentro de um PDF.
 *
 * Latin-1 e UTF-16BE cobrem string literal em fonte simples e em fonte CID.
 * As versões hexadecimais cobrem `<...>`, que é como o pdf-lib e boa parte dos
 * geradores escrevem. Maiúscula e minúscula porque as duas ocorrem.
 */
export function variantesDeCodificacao(termo: string): Uint8Array[] {
  const latin1 = Uint8Array.from(termo, (c) => c.charCodeAt(0) & 0xff);

  const utf16be = new Uint8Array(termo.length * 2);
  for (let i = 0; i < termo.length; i += 1) {
    const c = termo.charCodeAt(i);
    utf16be[i * 2] = c >> 8;
    utf16be[i * 2 + 1] = c & 0xff;
  }

  const hex = (b: Uint8Array) =>
    [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
  const comoBytes = (s: string) => Uint8Array.from(s, (c) => c.charCodeAt(0));

  return [
    latin1,
    utf16be,
    comoBytes(hex(latin1)),
    comoBytes(hex(latin1).toUpperCase()),
    comoBytes(hex(utf16be)),
    comoBytes(hex(utf16be).toUpperCase()),
  ];
}

function contemSequencia(palheiro: Uint8Array, agulha: Uint8Array): boolean {
  if (agulha.length === 0 || agulha.length > palheiro.length) return false;
  const primeiro = agulha[0];
  for (let i = 0; i + agulha.length <= palheiro.length; i += 1) {
    if (palheiro[i] !== primeiro) continue;
    let bate = true;
    for (let j = 1; j < agulha.length; j += 1) {
      if (palheiro[i + j] !== agulha[j]) {
        bate = false;
        break;
      }
    }
    if (bate) return true;
  }
  return false;
}

const CHAVES_PROIBIDAS_NA_PAGINA = [
  "Annots",
  "StructParents",
  "PieceInfo",
  "AA",
  "B",
  "Thumb",
  "Metadata",
] as const;

const CHAVES_PROIBIDAS_NO_CATALOGO = [
  "Outlines",
  "AcroForm",
  "Names",
  "Dests",
  "StructTreeRoot",
  "OpenAction",
  "AA",
  "Metadata",
  "OCProperties",
  "Threads",
] as const;

/**
 * Conferência estrutural + varredura dos bytes num único parse do PDF final.
 *
 * Além de procurar termos nos streams descomprimidos e dicionários, verifica
 * que nenhum objeto `/Type /Page` órfão foi arrastado para o contexto (por
 * exemplo, por uma anotação ou referência inter-página copiada antes da
 * higienização) e que nenhuma página preservou `/Annots` ou `/StructParents`.
 */
async function inspecionarPdfFinal(
  bytes: Uint8Array,
  termos: string[],
  totalDePaginas?: number,
): Promise<{ sobreviveram: number[]; falhasEstruturais: FalhaVerificacao[] }> {
  const uteis = termos
    .map((t, i) => ({ i, t: t.trim() }))
    .filter(({ t }) => t.length >= 4);

  const variantes = uteis.map(({ i, t }) => ({ i, formas: variantesDeCodificacao(t) }));
  const encontrados = new Set<number>();
  const falhasEstruturais: FalhaVerificacao[] = [];

  const doc = await PDFDocument.load(bytes, {
    updateMetadata: false,
    ignoreEncryption: true,
  });

  if (typeof totalDePaginas === "number" && doc.getPageCount() !== totalDePaginas) {
    falhasEstruturais.push({
      pagina: null,
      motivo: "OBJETO_ORFAO",
      detalhe: `contagem de páginas divergente (${doc.getPageCount()} != ${totalDePaginas})`,
    });
  }

  const paginasVivas = new Set(doc.getPages().map((p) => p.ref.toString()));
  for (const chave of CHAVES_PROIBIDAS_NO_CATALOGO) {
    if (!doc.catalog.has(PDFName.of(chave))) continue;
    falhasEstruturais.push({
      pagina: null,
      motivo: "OBJETO_ORFAO",
      detalhe: `chave proibida /${chave} sobreviveu no catálogo do PDF final`,
    });
  }
  doc.getPages().forEach((pagina, idx) => {
    for (const chave of CHAVES_PROIBIDAS_NA_PAGINA) {
      const nome = PDFName.of(chave);
      if (!pagina.node.has(nome)) continue;
      if (chave === "Annots") {
        const valor = pagina.node.lookup(nome);
        if (valor instanceof PDFArray && valor.size() === 0) continue;
      }
      falhasEstruturais.push({
        pagina: idx + 1,
        motivo: "OBJETO_ORFAO",
        detalhe: `chave proibida /${chave} sobreviveu na página ${idx + 1}`,
      });
    }
  });

  const conferir = (dados: Uint8Array) => {
    if (variantes.length === 0) return;
    for (const { i, formas } of variantes) {
      if (encontrados.has(i)) continue;
      if (formas.some((f) => contemSequencia(dados, f))) encontrados.add(i);
    }
  };

  for (const [ref, obj] of doc.context.enumerateIndirectObjects()) {
    if (
      obj instanceof PDFDict &&
      obj.get(PDFName.of("Type"))?.toString() === "/Page" &&
      !paginasVivas.has(ref.toString())
    ) {
      falhasEstruturais.push({
        pagina: null,
        motivo: "OBJETO_ORFAO",
        detalhe: `objeto /Page órfão (${ref.toString()}) presente nos objetos indiretos`,
      });
    }

    if (obj instanceof PDFRawStream) {
      let dados: Uint8Array;
      try {
        dados = decodePDFRawStream(obj).decode();
      } catch {
        // Filtro que não sabemos desfazer (JPEG, JBIG2, e o /Predictor que o
        // pdf-lib não implementa). Varremos os bytes como estão: não vai achar
        // texto comprimido, mas também não pode derrubar a conferência.
        dados = obj.contents;
      }
      conferir(dados);
      conferir(Uint8Array.from(obj.dict.toString(), (c) => c.charCodeAt(0) & 0xff));
      continue;
    }
    // Dicionários, arrays e strings soltas: /Info, /Title de marcador, /Contents
    // de anotação, valor de campo de formulário.
    conferir(Uint8Array.from(String(obj), (c) => c.charCodeAt(0) & 0xff));
  }

  const info = doc.context.trailerInfo?.Info;
  if (info) conferir(Uint8Array.from(String(info), (c) => c.charCodeAt(0) & 0xff));

  return { sobreviveram: [...encontrados], falhasEstruturais };
}

/**
 * PROVA 3 — varredura dos bytes.
 *
 * Independente do pdf.js e da geometria. Devolve os índices dos termos que
 * sobreviveram; o conteúdo deles não sai desta função, e nada disso pode ir
 * para telemetria.
 */
export async function varrerBytes(
  bytes: Uint8Array,
  termos: string[],
): Promise<number[]> {
  const uteis = termos
    .map((t, i) => ({ i, t: t.trim() }))
    .filter(({ t }) => t.length >= 4);
  if (uteis.length === 0) return [];
  const { sobreviveram } = await inspecionarPdfFinal(bytes, termos);
  return sobreviveram;
}

/**
 * Normalização para a prova 2.
 *
 * Tira acento, caixa, e TODO separador — inclusive o espaço. Sem isso,
 * `123.456.789-09` no arquivo de saída não casaria com `12345678909` no termo
 * procurado, e a prova aprovaria um vazamento.
 */
export function normalizarParaConferencia(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^0-9a-z@]/g, "");
}

/** Como o pdf.js entrega o texto de uma página, do ponto de vista da conferência. */
export type LeitorDeTexto = (pagina: number) => Promise<ConteudoDeTexto | null>;

export interface OpcoesVerificacao {
  alvos: AlvoVerificacao[];
  termos: string[];
  totalDePaginas: number;
  /** Ausente, as provas 1 e 2 não rodam e isso fica registrado em `provas`. */
  lerTexto?: LeitorDeTexto;
  /** Quando verdadeiro, ausência de `lerTexto` reprova a verificação (fail-closed). */
  exigirVerificacaoCompleta?: boolean;
  cancelado?: () => boolean;
}

/**
 * Roda as provas disponíveis sobre os bytes que seriam entregues.
 *
 * Nunca devolve `aprovado: true` por omissão: quando uma prova não pôde rodar,
 * ela não entra em `provas`, e quem chama decide o que fazer com isso.
 */
export async function verificarTarja(
  bytesSaida: Uint8Array,
  opcoes: OpcoesVerificacao,
): Promise<ResultadoVerificacao> {
  const { alvos, termos, lerTexto, exigirVerificacaoCompleta = false } = opcoes;
  const falhas: FalhaVerificacao[] = [];
  const provas: string[] = [];

  // ---- PROVA ESTRUTURAL + PROVA 3 (bytes crus) ----
  const { sobreviveram, falhasEstruturais } = await inspecionarPdfFinal(
    bytesSaida,
    termos,
    opcoes.totalDePaginas,
  );
  provas.push("estrutura", "bytes");
  falhas.push(...falhasEstruturais);
  for (const i of sobreviveram) {
    falhas.push({
      pagina: null,
      motivo: "BYTES_SOBREVIVERAM",
      detalhe: `termo #${i} ainda aparece em algum fluxo do arquivo`,
    });
  }

  // ---- PROVAS 1 e 2: dependem de extrair o texto da SAÍDA ----
  if (!lerTexto && exigirVerificacaoCompleta) {
    falhas.push({
      pagina: null,
      motivo: "SEM_TEXTO_EXTRAIVEL",
      detalhe: "leitor de texto da saída indisponível para provas de geometria e termos",
    });
  } else if (lerTexto) {
    const porPagina = new Map<number, Caixa[]>();
    for (const alvo of alvos) {
      porPagina.set(alvo.pagina, [...(porPagina.get(alvo.pagina) ?? []), ...alvo.tarjas]);
    }

    const normalizados = termos
      .map((t) => normalizarParaConferencia(t))
      .filter((t) => t.length >= 4);
    let textoTodo = "";

    for (let p = 1; p <= opcoes.totalDePaginas; p += 1) {
      if (opcoes.cancelado?.()) throw new OperacaoCancelada();
      const conteudo = await lerTexto(p);
      if (opcoes.cancelado?.()) throw new OperacaoCancelada();
      if (!conteudo) {
        if (exigirVerificacaoCompleta) {
          falhas.push({
            pagina: p,
            motivo: "SEM_TEXTO_EXTRAIVEL",
            detalhe: `não foi possível extrair texto da página ${p} na conferência final`,
          });
        }
        continue;
      }

      const tp: TextoPagina = construirTextoPagina(p, conteudo);
      textoTodo += `${tp.texto}\n`;

      const tarjas = porPagina.get(p);
      if (!tarjas || tarjas.length === 0) continue;

      // Nesta prova a margem é ZERO: aqui o teste é estrito de propósito, para
      // não herdar a mesma folga que o motor usou ao decidir o descarte.
      // Itens compostos apenas pelo marcador de bloco U+2588 (`█`) e espaços
      // são gerados pela própria ferramenta para sinalizar supressão e não
      // carregam dado original.
      for (const item of tp.itens) {
        if (!item.str || /^[\u2588\s]+$/.test(item.str)) continue;
        const caixa = item.caixa ?? caixaDoItemDeTexto(item);
        if (!caixa) continue;
        if (tarjas.some((t) => seIntersectam(t, caixa))) {
          falhas.push({
            pagina: p,
            motivo: "TEXTO_NA_AREA",
            detalhe: "um item de texto da saída ainda intersecta uma área tarjada",
          });
          break;
        }
      }
    }
    provas.push("geometria", "termos");

    const alvoNormalizado = normalizarParaConferencia(textoTodo);
    for (let i = 0; i < normalizados.length; i += 1) {
      if (alvoNormalizado.includes(normalizados[i])) {
        falhas.push({
          pagina: null,
          motivo: "TERMO_SOBREVIVEU",
          detalhe: `termo #${i} ainda é extraível do texto do arquivo`,
        });
      }
    }
  }

  return { aprovado: falhas.length === 0, falhas, provas };
}
