import type { TelaAtual } from "../motor/motor";
import { h } from "./dom";
import type { AbrirModal } from "./mcp-ui";

export const TAREFAS_GUIADAS = {
  pesquisa: { titulo: "Pesquisar documentos", ajuda: "Encontrar documentos por assunto, período ou unidade." },
  blocos: { titulo: "Preparar blocos de assinatura", ajuda: "Reunir documentos e escolher quem receberá cada bloco." },
  assinaturas: { titulo: "Acompanhar assinaturas", ajuda: "Ver assinaturas, pendências e devoluções dos blocos." },
  redacao: { titulo: "Redigir documento oficial", ajuda: "Criar despacho, ofício ou nota técnica com os estilos do órgão." },
  tramitacao: { titulo: "Tramitar processo", ajuda: "Enviar processo(s) conferindo a sigla exata da unidade de destino." },
  analise: { titulo: "Analisar processo", ajuda: "Ler árvore e documentos citando nº SEI, valores, prazos e pendências." },
};

export function prepararTarefa(tarefa: keyof typeof TAREFAS_GUIADAS, tela: TelaAtual | null, abrir: AbrirModal, usar: (pedido: string) => void, executarBlocos?: (args: Record<string, unknown>) => void): void {
  const campos: HTMLElement[] = [];
  const campo = (nome: string, placeholder: string, valor = "") => {
    const entrada = h("input", { type: "text", placeholder, value: valor });
    campos.push(h("label", { class: "campo" }, nome, entrada));
    return entrada;
  };
  let pedido: () => string;
  let blocos: (() => Record<string, unknown> | null) | null = null;
  if (tarefa === "pesquisa") {
    const assunto = campo("O que você procura?", "Assunto ou trecho do documento");
    assunto.required = true;
    const filtros = campo("Filtros (opcional)", "Tipo de documento, período ou unidade");
    pedido = () => [
      "Pesquise documentos sobre " + assunto.value.trim() + ".",
      filtros.value.trim() && "Considere estes filtros: " + filtros.value.trim() + ".",
      "Cruze expressões relacionadas e mostre os números SEI, os processos e a cobertura das consultas.",
    ].filter(Boolean).join(" ");
  } else if (tarefa === "blocos") {
    const assunto = campo("Descrição do bloco", "Como o bloco deve aparecer no SEI");
    assunto.required = true;
    const documentos = campo("Documentos a incluir", "Números SEI ou critérios para localizar os documentos",
      tela?.sigiloso ? "" : tela?.documento?.numero);
    documentos.required = true;
    const destino = campo("Unidades de destino", "Siglas, obrigatórias para disponibilizar");
    const tamanho = campo("Documentos por bloco (opcional)", "Até 500");
    tamanho.type = "number";
    tamanho.min = "1";
    tamanho.max = "500";
    const enviar = h("input", { type: "checkbox" });
    campos.push(h("label", { class: "linha-switch" }, enviar, "Disponibilizar às unidades após minha aprovação"));
    enviar.addEventListener("change", () => { destino.required = enviar.checked; });
    blocos = () => {
      const numeros = documentos.value.trim().split(/[,;\s]+/).filter(Boolean);
      if (!numeros.length || numeros.some(n => !/^\d+$/.test(n))) return null;
      return { assunto: assunto.value.trim(), conjuntos: [{ documentos: [...new Set(numeros)] }],
        unidades: destino.value.trim().split(/[,;\s]+/).filter(Boolean),
        tamanho_bloco: Number(tamanho.value || 500), disponibilizar: enviar.checked };
    };
    pedido = () => [
      "Prepare blocos de assinatura com a descrição “" + assunto.value.trim() + "”.",
      "Documentos ou critérios de pesquisa: " + documentos.value.trim() + ". Confira a elegibilidade e mostre as exclusões.",
      tamanho.value && "Divida em até " + tamanho.value + " documentos por bloco.",
      destino.value.trim() && "Unidades de destino: " + destino.value.trim() + ".",
      enviar.checked ? "Inclua a disponibilização no plano para minha aprovação." : "Prepare apenas a criação e a inclusão dos documentos. Mantenha os blocos na unidade.",
    ].filter(Boolean).join(" ");
  } else if (tarefa === "assinaturas") {
    const numeros = campo("Números dos blocos (opcional)", "Separe os números por vírgula");
    pedido = () => numeros.value.trim()
      ? "Consulte os blocos de assinatura " + numeros.value.trim() + ". Compare com a leitura anterior desta sessão e mostre as assinaturas visíveis, o que falta assinar e as devoluções."
      : "Liste os blocos de assinatura da unidade para eu escolher quais acompanhar.";
  } else if (tarefa === "redacao") {
    const tipo = campo("Tipo de documento", "Ex.: Despacho, Ofício, Nota Técnica");
    tipo.required = true;
    const processo = campo("Processo", "Número do processo", tela?.sigiloso ? "" : tela?.processo?.protocolo);
    processo.required = true;
    const assunto = campo("Assunto ou orientação", "O que o documento deve tratar ou decidir");
    assunto.required = true;
    const similares = h("input", { type: "checkbox" });
    campos.push(h("label", { class: "linha-switch" }, similares, "Buscar documentos parecidos antes de redigir"));
    pedido = () => [
      "Redija um documento do tipo “" + tipo.value.trim() + "” no processo " + processo.value.trim() + ".",
      "Assunto ou orientação: " + assunto.value.trim() + ".",
      similares.checked
        ? "Leia a skill redacao-oficial, busque documentos parecidos com documentos_similares e leia um ou dois exemplos antes de redigir."
        : "Leia a skill redacao-oficial e dispense a busca por documentos similares.",
      "Consulte os estilos do editor (documento_estilos ou retorno de documento_criar), escreva apenas com classes válidas e apresente para minha aprovação antes de gravar.",
    ].join(" ");
  } else if (tarefa === "tramitacao") {
    const padrao = tela?.sigiloso ? "" : (tela?.selecionados?.length ? tela.selecionados.join(", ") : tela?.processo?.protocolo);
    const processos = campo("Processo(s)", "Protocolo(s) separados por vírgula", padrao);
    processos.required = true;
    const destino = campo("Unidade(s) de destino", "Siglas exatas, ex.: SME-AJ");
    destino.required = true;
    const retorno = campo("Retorno programado (opcional)", "Data dd/mm/aaaa ou nº de dias");
    const manter = h("input", { type: "checkbox" });
    campos.push(h("label", { class: "linha-switch" }, manter, "Manter aberto na unidade atual"));
    pedido = () => [
      "Tramite o(s) processo(s) " + processos.value.trim() + " para a(s) unidade(s) " + destino.value.trim() + ".",
      manter.checked && "Mantenha o(s) processo(s) aberto(s) na unidade atual.",
      retorno.value.trim() && "Defina retorno programado: " + retorno.value.trim() + ".",
      "Confirme a sigla exata antes de enviar (pergunte se houver ambiguidade) e apresente o cartão de aprovação.",
    ].filter(Boolean).join(" ");
  } else {
    const processo = campo("Processo", "Número do processo", tela?.sigiloso ? "" : tela?.processo?.protocolo);
    processo.required = true;
    const foco = campo("Foco da análise (opcional)", "Ex.: valores, prazos, assinaturas pendentes");
    pedido = () => [
      "Analise o processo " + processo.value.trim() + ".",
      foco.value.trim() && "Priorize este foco: " + foco.value.trim() + ".",
      "Liste a árvore de documentos, leia as peças principais, cite os números SEI relevantes e indique claramente se alguma página digitalizada ou imagem não pôde ser considerada.",
    ].filter(Boolean).join(" ");
  }
  const formulario = h("form", { id: "tarefa-guiada", class: "tarefa-guiada" }, ...campos);
  const dialogo = abrir({
    titulo: TAREFAS_GUIADAS[tarefa].titulo, corpo: [formulario],
    acoes: [h("button", { type: "button", onclick: () => dialogo.close() }, "Cancelar"),
      h("button", { class: "primario", type: "submit", form: formulario.id }, tarefa === "blocos" && executarBlocos ? "Conferir e preparar" : "Revisar pedido")],
  });
  formulario.addEventListener("submit", (ev) => {
    ev.preventDefault();
    for (const entrada of formulario.querySelectorAll<HTMLInputElement>("input:required")) {
      if (!entrada.value.trim()) {
        entrada.value = "";
        entrada.reportValidity();
        return;
      }
    }
    if (blocos && executarBlocos) {
      const dados = blocos();
      if (dados) { dialogo.close(); executarBlocos(dados); return; }
      // Critérios em linguagem livre continuam sendo pesquisa assistida.
    }
    dialogo.close();
    usar(pedido());
  });
}
