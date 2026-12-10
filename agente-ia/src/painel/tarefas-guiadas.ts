import type { TelaAtual } from "../motor/motor";
import { h } from "./dom";
import type { AbrirModal } from "./mcp-ui";

export const TAREFAS_GUIADAS = {
  pesquisa: { titulo: "Pesquisar documentos", ajuda: "Encontrar documentos por assunto, período ou unidade." },
  blocos: { titulo: "Preparar blocos de assinatura", ajuda: "Reunir documentos e escolher quem receberá cada bloco." },
  assinaturas: { titulo: "Acompanhar assinaturas", ajuda: "Ver assinaturas, pendências e devoluções dos blocos." },
};

export function prepararTarefa(tarefa: keyof typeof TAREFAS_GUIADAS, tela: TelaAtual | null, abrir: AbrirModal, usar: (pedido: string) => void): void {
  const campos: HTMLElement[] = [];
  const campo = (nome: string, placeholder: string, valor = "") => {
    const entrada = h("input", { type: "text", placeholder, value: valor });
    campos.push(h("label", { class: "campo" }, nome, entrada));
    return entrada;
  };
  let pedido: () => string;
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
    pedido = () => [
      "Prepare blocos de assinatura com a descrição “" + assunto.value.trim() + "”.",
      "Documentos ou critérios de pesquisa: " + documentos.value.trim() + ". Confira a elegibilidade e mostre as exclusões.",
      tamanho.value && "Divida em até " + tamanho.value + " documentos por bloco.",
      destino.value.trim() && "Unidades de destino: " + destino.value.trim() + ".",
      enviar.checked ? "Inclua a disponibilização no plano para minha aprovação." : "Prepare apenas a criação e a inclusão dos documentos. Mantenha os blocos na unidade.",
    ].filter(Boolean).join(" ");
  } else {
    const numeros = campo("Números dos blocos (opcional)", "Separe os números por vírgula");
    pedido = () => numeros.value.trim()
      ? "Consulte os blocos de assinatura " + numeros.value.trim() + ". Compare com a leitura anterior desta sessão e mostre as assinaturas visíveis, o que falta assinar e as devoluções."
      : "Liste os blocos de assinatura da unidade para eu escolher quais acompanhar.";
  }
  const formulario = h("form", { id: "tarefa-guiada", class: "tarefa-guiada" }, ...campos);
  const dialogo = abrir({
    titulo: TAREFAS_GUIADAS[tarefa].titulo, corpo: [formulario],
    acoes: [h("button", { type: "button", onclick: () => dialogo.close() }, "Cancelar"),
      h("button", { class: "primario", type: "submit", form: formulario.id }, "Revisar pedido")],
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
    dialogo.close();
    usar(pedido());
  });
}
