/**
 * Testes unitários da biblioteca de modelos estruturais editáveis da rotina
 * administrativa da 4ª CRE/GAD.
 */

import type { TelaAtual } from "../src/motor/motor";
import {
  MODELOS_ROTINA_GAD,
  montarPedidoModelo,
  ocultarModelo,
  modelosVisiveis,
  paraSkillEditavel,
  restaurarModelos,
} from "../src/painel/modelos-rotina";
import type { SkillUsuario } from "../src/painel/skills";
import { checar, secao } from "./util";

const NORMA_INVENTADA = /(?:decreto|resolu[çc][aã]o|portaria|lei|instru[çc][aã]o\s+normativa)\s*(?:n[º°.]?\s*)?\d+/i;

export function verificarModelosRotina(): void {
  secao("modelos-rotina: integridade e guarda anti-invencao normativa");
  {
    const ids = MODELOS_ROTINA_GAD.map((m) => m.id);
    checar(
      "existem exatamente 4 modelos esperados da 4a CRE/GAD",
      JSON.stringify(ids) === '["gad-prestacao-contas","gad-baixa-bens","gad-checklist-documental","gad-minuta-despacho"]',
      ids,
    );
    checar(
      "todos possuem nome, slugSugerido, resumo, contexto e instrucoes",
      MODELOS_ROTINA_GAD.every((m) => Boolean(m.nome.trim() && m.slugSugerido.trim() && m.resumo.trim() && m.contexto.trim() && m.instrucoes.trim())),
    );
    checar(
      "nenhum modelo cita numero inventado de decreto, resolucao, portaria ou lei",
      MODELOS_ROTINA_GAD.every((m) => !NORMA_INVENTADA.test(m.instrucoes) && !NORMA_INVENTADA.test(m.pedidoBase(null))),
    );
    checar(
      "todos explicitam conferencia humana frente as normas vigentes e nao assinar/tramitar sem aprovacao",
      MODELOS_ROTINA_GAD.every(
        (m) =>
          /normas?\s+vigentes/i.test(m.instrucoes) &&
          /n[ãa]o\s+assin|nunca\s+assin|sem\s+(?:minha\s+)?aprova[çc][aã]o/i.test(m.instrucoes),
      ),
    );
  }

  secao("modelos-rotina: montagem contextual e preservacao de rascunho");
  {
    const modelo = MODELOS_ROTINA_GAD[0]!;
    const telaProcesso: TelaAtual = {
      acao: "procedimento_trabalhar",
      processo: { protocolo: "000704.010786/2026-93", tipo: "Prestação de Contas SDP" },
    };
    const telaSigilosa: TelaAtual = {
      acao: "procedimento_trabalhar",
      sigiloso: true,
      processo: { protocolo: "000704.999999/2026-00", tipo: "Sigiloso" },
    };

    const pedidoProc = montarPedidoModelo(modelo, telaProcesso);
    checar("inclui protocolo do processo aberto quando nao sigiloso", pedidoProc.includes("000704.010786/2026-93"));

    const pedidoSig = montarPedidoModelo(modelo, telaSigilosa);
    checar("omite protocolo quando o processo e sigiloso", !pedidoSig.includes("000704.999999/2026-00"));

    const pedidoSemTela = montarPedidoModelo(modelo, null);
    checar("funciona sem processo aberto na tela", pedidoSemTela.trim().length > 40);

    const comRascunho = montarPedidoModelo(modelo, telaProcesso, "Priorizar notas fiscais de outubro");
    checar(
      "preserva rascunho ja digitado separando por linha em branco",
      comRascunho.startsWith("Priorizar notas fiscais de outubro\n\n") && comRascunho.includes("000704.010786/2026-93"),
    );

    const rascunhoBranco = montarPedidoModelo(modelo, telaProcesso, "   \n  ");
    checar("rascunho apenas com espacos nao cria linha em branco inicial", rascunhoBranco === pedidoProc);
  }

  secao("modelos-rotina: ocultar, restaurar e personalizar copia");
  {
    checar("sem ocultos devolve todos os 4", modelosVisiveis(undefined).length === 4 && modelosVisiveis([]).length === 4);

    const orig = ["gad-baixa-bens"];
    const apos = ocultarModelo(orig, "gad-minuta-despacho");
    checar("ocultarModelo e puro e nao muta entrada", orig.length === 1 && JSON.stringify(apos) === '["gad-baixa-bens","gad-minuta-despacho"]');
    checar("ocultarModelo e idempotente para id ja oculto", JSON.stringify(ocultarModelo(apos, "gad-baixa-bens")) === JSON.stringify(apos));
    checar("ocultarModelo ignora id desconhecido", JSON.stringify(ocultarModelo(orig, "desconhecido")) === '["gad-baixa-bens"]');
    checar("modelosVisiveis filtra ids ocultados", modelosVisiveis(apos).map((m) => m.id).join(",") === "gad-prestacao-contas,gad-checklist-documental");
    checar("restaurarModelos devolve lista vazia", restaurarModelos().length === 0 && modelosVisiveis(restaurarModelos()).length === 4);

    const existentes: SkillUsuario[] = [
      { id: "s1", nome: "Existente", slug: "prestacao-contas-sdp-pdde", descricao: "x", texto: "y" },
    ];
    const copia = paraSkillEditavel(MODELOS_ROTINA_GAD[0]!, existentes);
    checar("paraSkillEditavel gera slug livre sem colidir", copia.slug === "prestacao-contas-sdp-pdde-2", copia.slug);
    checar("paraSkillEditavel preenche nome, descricao e texto completos", copia.nome === MODELOS_ROTINA_GAD[0]!.nome && copia.descricao === MODELOS_ROTINA_GAD[0]!.resumo && copia.texto === MODELOS_ROTINA_GAD[0]!.instrucoes);
  }
}
