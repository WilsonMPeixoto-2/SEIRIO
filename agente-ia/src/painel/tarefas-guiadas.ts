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
  let modoBlocos: HTMLSelectElement | null = null;
  let atualizarModo: (() => void) | null = null;
  let rotuloBotao = "Revisar pedido";
  let botao: HTMLButtonElement;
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
    // O caminho de execução é escolhido explicitamente: entradas inválidas
    // jamais mudam silenciosamente a tarefa local para uma conversa com IA.
    const modo = h("select", { id: "bloco-modo" },
      h("option", { value: "local", selected: Boolean(executarBlocos), disabled: !executarBlocos }, "Informar números SEI (sem IA)"),
      h("option", { value: "ia", selected: !executarBlocos }, "Pesquisar com IA"));
    modoBlocos = modo;
    campos.push(h("label", { class: "campo" }, "Como localizar os documentos?", modo));
    const ajudaModo = h("small", { class: "ajuda", id: "bloco-ajuda-modo", "aria-live": "polite" });
    campos.push(ajudaModo);
    const documentos = campo("Documentos a incluir", "Ex.: 0000123, 0000456",
      tela?.sigiloso ? "" : tela?.documento?.numero);
    documentos.required = true;
    documentos.setAttribute("aria-describedby", "bloco-ajuda-modo bloco-erro");
    const erro = h("small", { class: "status erro", id: "bloco-erro", role: "alert" });
    campos.push(erro);
    documentos.addEventListener("input", () => {
      documentos.removeAttribute("aria-invalid");
      erro.textContent = "";
    });
    const enviar = h("input", { type: "checkbox" });
    campos.push(h("label", { class: "linha-switch" }, enviar, "Disponibilizar a outra unidade após minha aprovação"));
    const destino = campo("Unidades de destino", "Siglas exatas (ex.: SME-AJ)");
    destino.disabled = true;
    const notaDestino = h("small", { class: "ajuda", "aria-live": "polite" },
      "O bloco ficará na sua unidade. Se necessário, atribua-o a uma pessoa no SEI. Nenhum documento será assinado.");
    campos.push(notaDestino);
    enviar.addEventListener("change", () => {
      destino.required = enviar.checked;
      destino.disabled = !enviar.checked;
      notaDestino.textContent = enviar.checked
        ? "Após a conferência, você poderá aprovar a criação, inclusão e disponibilização. Nenhum documento será assinado."
        : "O bloco ficará na sua unidade. Se necessário, atribua-o a uma pessoa no SEI. Nenhum documento será assinado.";
    });
    const tamanho = campo("Documentos por bloco (opcional)", "Até 500");
    tamanho.type = "number";
    tamanho.min = "1";
    tamanho.max = "500";
    atualizarModo = () => {
      const local = modo.value === "local" && Boolean(executarBlocos);
      ajudaModo.textContent = local
        ? "Consulta diretamente no SEI, sem enviar dados ao modelo. Informe números de documentos, separados por vírgulas. Não use protocolos de processos."
        : (executarBlocos ? "" : "Conecte-se ao SEI para habilitar a conferência sem IA. ") +
          "Prepara um pedido na conversa, sem consultar ou enviar nada automaticamente. Você revisará antes de enviar à IA.";
      documentos.placeholder = local ? "Ex.: 0000123, 0000456" : "Ex.: termos de janeiro ainda sem assinatura";
      documentos.removeAttribute("aria-invalid");
      erro.textContent = "";
      rotuloBotao = local ? "Conferir e preparar" : "Revisar pedido";
      if (botao) botao.textContent = rotuloBotao;
    };
    modo.addEventListener("change", atualizarModo);
    atualizarModo();
    blocos = () => {
      const texto = documentos.value.trim().replace(/(?:^|(?<=[,;\s]))(?:n[º°.]|número)\s*(?=\d)/gi, "");
      const numeros = [...new Set(texto.split(/[,;\s]+/).filter(Boolean))];
      const falha = !numeros.length || numeros.length > 500 || numeros.some(n => !/^\d+$/.test(n));
      if (falha) {
        documentos.setAttribute("aria-invalid", "true");
        erro.textContent = "Informe até 500 números de documentos SEI, separados por vírgula. Para pesquisar por critérios, escolha Pesquisar com IA.";
        documentos.focus();
        return null;
      }
      const limite = Number(tamanho.value || 500);
      if (!Number.isInteger(limite) || limite < 1 || limite > 500) {
        tamanho.reportValidity();
        return null;
      }
      return { assunto: assunto.value.trim(), conjuntos: [{ documentos: numeros }],
        unidades: enviar.checked ? destino.value.trim().split(/[,;\s]+/).filter(Boolean) : [],
        tamanho_bloco: limite, disponibilizar: Boolean(enviar.checked) };
    };
    pedido = () => [
      "Prepare blocos de assinatura com a descrição “" + assunto.value.trim() + "”.",
      "Documentos ou critérios de pesquisa: " + documentos.value.trim() + ". Confira a elegibilidade e mostre as exclusões.",
      tamanho.value && "Divida em até " + tamanho.value + " documentos por bloco.",
      enviar.checked && destino.value.trim() && "Unidades de destino: " + destino.value.trim() + ".",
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
  botao = h("button", { class: "primario", type: "submit", form: formulario.id }, rotuloBotao);
  const dialogo = abrir({
    titulo: TAREFAS_GUIADAS[tarefa].titulo, corpo: [formulario],
    acoes: [h("button", { type: "button", onclick: () => dialogo.close() }, "Cancelar"),
      botao],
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
    if (blocos && executarBlocos && modoBlocos?.value === "local") {
      const dados = blocos();
      if (dados) { dialogo.close(); executarBlocos(dados); return; }
      return; // Mantenha o formulário aberto; nunca troque de modo automaticamente.
    }
    dialogo.close();
    usar(pedido());
  });
}
