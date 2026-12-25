/**
 * Tools do próprio motor: não tocam no SEI.
 *
 * `plano_propor` é tratado pelo motor (vira o cartão de aprovação); a
 * definição aqui existe para o modelo conhecer o formato e para o validador.
 */

import { s } from "../motor/esquema";
import { definirTool, type DefTool } from "../motor/tools";
import type { Tarefa } from "../motor/tipos";
import { SKILLS } from "../skills";

/** Skill escrita pelo usuário nas configurações (ver painel/skills.ts). */
export interface SkillExtra {
  slug: string;
  nome: string;
  descricao: string;
  texto: string;
}

export function toolsMotor(extras: SkillExtra[] = []): DefTool[] {
  const disponiveis: Array<[string, string, string]> = [
    ...Object.entries(SKILLS).map(([k, v]) => [k, v.descricao, v.texto] as [string, string, string]),
    ...extras.map((e) => [e.slug, `${e.nome}: ${e.descricao}`.trim(), e.texto] as [string, string, string]),
  ];
  const textos = new Map(disponiveis.map(([k, , t]) => [k, t]));
  return [
  definirTool({
    nome: "plano_propor",
    descricao:
      "Prop\u00F5e plano com v\u00E1rias escritas encadeadas (refer\u00EAncias \"$1.campo\" ou \"{$1.campo}\") para aprova\u00E7\u00E3o \u00FAnica. Para 1 escrita, chame a tool direto.",
    parametros: s.objeto({
      objetivo: s.texto({ descricao: "Resumo do plano." }),
      passos: s.lista(s.objeto({ tool: s.texto({ descricao: "Tool de escrita." }), args: s.livre({ descricao: "Argumentos." }) }), { min: 1, max: 30 }),
    }),
    efeito: "interna",
    rotulo: (a) => String(a.objetivo),
    executar: async () => ({ erro: "plano_propor \u00E9 tratado pelo motor." }),
  }),

  definirTool({
    nome: "tarefas",
    descricao:
      "Atualiza a lista completa de etapas (pendente/fazendo/feita) para pedidos com 3 ou mais passos.",
    parametros: s.objeto({
      itens: s.lista(s.objeto({ titulo: s.texto(), estado: s.texto({ enum: ["pendente", "fazendo", "feita"] }) }), { min: 1, max: 20 }),
    }),
    efeito: "interna",
    rotulo: () => "Atualizar tarefas",
    executar: async (a, ctx) => {
      ctx.ui.tarefas(a.itens as Tarefa[]);
      return { ok: true };
    },
  }),

  definirTool({
    nome: "perguntar",
    descricao:
      "Pede esclarecimento ao usu\u00E1rio quando o pedido \u00E9 amb\u00EDguo (ofere\u00E7a op\u00E7\u00F5es). N\u00E3o use para aprovar escritas.",
    parametros: s.objeto({ pergunta: s.texto(), "opcoes?": s.lista(s.texto(), { max: 6 }) }),
    efeito: "interna",
    rotulo: () => "Perguntar ao usu\u00E1rio",
    executar: async (a, ctx) => ({ resposta: await ctx.ui.perguntar(String(a.pergunta), (a.opcoes as string[]) ?? []) }),
  }),

  definirTool({
    nome: "memoria_anotar",
    descricao:
      "Salva regra/prefer\u00EAncia est\u00E1vel da unidade dita pelo usu\u00E1rio (1 frase). NUNCA salve n\u00FAmero, nome de pessoa ou dado de processo.",
    parametros: s.objeto({ fato: s.texto({ max: 240, descricao: "Regra em 1 frase." }) }),
    efeito: "interna",
    rotulo: (a) => `Anotar na mem\u00F3ria: ${String(a.fato).slice(0, 60)}`,
    executar: async (a, ctx) => {
      if (!ctx.lembrar) return { erro: "Este painel n\u00E3o guarda mem\u00F3ria." };
      return ctx.lembrar(String(a.fato));
    },
  }),

  definirTool({
    nome: "delegar",
    descricao:
      "Delega at\u00E9 3 tarefas de LEITURA extensas a um auxiliar isolado (n\u00E3o escreve no SEI). Descreva cada tarefa completa com n\u00FAmeros e formato de retorno.",
    parametros: s.objeto({
      tarefas: s.lista(s.texto({ descricao: "Tarefa completa com n\u00FAmeros e retorno esperado." }), { min: 1, max: 3 }),
    }),
    efeito: "interna",
    rotulo: (a) => {
      const n = (a.tarefas as string[]).length;
      return n === 1 ? `Delegar: ${String((a.tarefas as string[])[0]).slice(0, 60)}` : `Delegar ${n} tarefas de leitura`;
    },
    executar: async (a, ctx) => {
      if (!ctx.delegar) return { erro: "Este painel n\u00E3o tem agente auxiliar dispon\u00EDvel." };
      const tarefas = (a.tarefas as string[]).slice(0, 3);
      const respostas = await Promise.all(
        tarefas.map(async (t) => {
          try {
            return { tarefa: t, resultado: await ctx.delegar!(t, ctx.sinal) };
          } catch (e) {
            return { tarefa: t, erro: (e as Error).message };
          }
        }),
      );
      return { respostas };
    },
  }),

  definirTool({
    nome: "skill_ler",
    descricao: `Carrega instru\u00E7\u00F5es detalhadas sobre um assunto. Dispon\u00EDveis: ${disponiveis
      .map(([k, d]) => `"${k}" (${d})`)
      .join("; ")}. Leia "redacao-oficial" antes de escrever conte\u00FAdo de documento.`,
    parametros: s.objeto({ nome: s.texto({ enum: disponiveis.map(([k]) => k) }) }),
    efeito: "interna",
    rotulo: (a) => `Ler instru\u00E7\u00F5es: ${a.nome}`,
    executar: async (a) => textos.get(String(a.nome)) ?? "Skill n\u00E3o encontrada.",
  }),
  ];
}

/** As tools do motor sem skills do usuário (testes e usos que não têm configuração). */
export const TOOLS_MOTOR: DefTool[] = toolsMotor();
