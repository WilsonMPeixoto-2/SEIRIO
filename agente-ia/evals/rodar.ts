/**
 * Roda os casos de avaliação contra um modelo de verdade (ou um provedor
 * injetado nos testes offline).
 *
 *   GEMINI_API_KEY=AIza... npm run evals
 *   GEMINI_API_KEY=AIza... MODELO=gemini-2.5-flash npm run evals -- blocos
 *   CHAVE_IA=sk-or-v1-... npm run evals
 *   CHAVE_IA=... MODELO=openai/gpt-5 SERVICO=openrouter npm run evals
 */

import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Pseudonimos } from "@nucleo/privacidade/anonimizar";
import { Motor } from "../src/motor/motor";
import { criarProvedor, MODELO_GEMINI_PREFERIDO, MODELO_PADRAO, type Servico } from "../src/motor/provedor";
import { promptSistema } from "../src/motor/prompt";
import { RegistroTools, toolAtivaNoContexto } from "../src/motor/tools";
import type { InterfaceMotor, PlanoPrevisto, Provedor, Uso } from "../src/motor/tipos";
import { TOOLS_SEI } from "../src/tools/sei";
import { toolsMotor } from "../src/tools/motor";
import { CASOS, CASOS_FLUXO, TELA_BASE, type Caso, type CasoFluxo } from "./casos";
import { inferirFluxo } from "../src/fluxos/inferir";
import { normalizar } from "../src/fluxos/modelo";

export interface Registro {
  tools: Array<{ nome: string; resumo: string }>;
  ops: Array<{ op: string; args: Record<string, unknown> }>;
  planos: PlanoPrevisto[];
  perguntas: string[];
  integridade: Array<{ documento: string; achados: number }>;
  texto: string;
  uso: Uso;
}

export interface ResultadoCaso {
  ok: boolean;
  falhas: string[];
  reg: Registro;
}

export interface OpcoesRodar {
  provedor?: Provedor;
  servico?: Servico;
  chave?: string;
  modelo?: string;
}

function interfaceDeTeste(r: Registro, caso: Caso): InterfaceMotor {
  return {
    texto: (d) => (r.texto += d),
    fimDaResposta: () => undefined,
    toolIniciada: (_id, nome, resumo) => r.tools.push({ nome, resumo }),
    toolTerminada: () => undefined,
    aprovarPlano: async (p) => (r.planos.push(p), { aprovado: false, motivo: "avaliação: nada é aplicado" }),
    progressoPlano: () => undefined,
    consentir: async (tipo) => (tipo === "restrito" ? (caso.consentirRestrito ?? true) : true),
    integridade: (documento, achados) => void r.integridade.push({ documento, achados: achados.length }),
    perguntar: async (pergunta) => (r.perguntas.push(pergunta), "não sei, decida você"),
    tarefas: () => undefined,
    // `Motor.somarUso` já entrega o acumulado do motor: substituir evita dupla contagem em várias rodadas.
    uso: (u) => {
      r.uso = { entrada: u.entrada, saida: u.saida, custo: u.custo, ...(u.cache ? { cache: u.cache } : {}) };
    },
    aviso: (t) => (r.texto += `\n[aviso] ${t}`),
  };
}

/** Resolve uma operação do SEI simulado, aceitando dados estáticos ou função dependente dos argumentos. */
export function resolverSeiFalso(caso: Caso, op: string, args: Record<string, unknown>): unknown {
  const entrada = caso.sei?.[op];
  const resposta = typeof entrada === "function" ? (entrada as (a: Record<string, unknown>) => unknown)(args) : entrada;
  if (resposta === undefined) {
    if (op === "tela") return { ...TELA_BASE, ...caso.tela };
    if (op === "editores") return caso.tela?.editores ?? [];
    if (typeof args.aplicar === "boolean") {
      const alvo = String(args.processo ?? args.numero ?? args.bloco ?? args.alvo ?? args.descricao ?? op);
      return {
        alvo,
        mudancas: [{ campo: op, antes: "", depois: "simulado" }],
        resumo: `Simulação de ${op}`,
        aplicado: args.aplicar,
      };
    }
    return {};
  }
  if (typeof resposta === "object" && resposta !== null && "__erro" in resposta) {
    throw new Error(String((resposta as { __erro: string }).__erro));
  }
  return resposta;
}

/** Filtra casos de conversa e fluxo por categoria ou trecho do nome. */
export function filtrarCasos(filtro?: string): { casos: Caso[]; fluxos: CasoFluxo[] } {
  const termo = filtro?.trim().toLowerCase() ?? "";
  if (!termo || termo === "todas") return { casos: CASOS, fluxos: CASOS_FLUXO };
  return {
    casos: CASOS.filter((c) => c.nome.toLowerCase().includes(termo) || (c.categoria ?? "").toLowerCase() === termo),
    fluxos: CASOS_FLUXO.filter((c) => c.nome.toLowerCase().includes(termo) || termo === "fluxo"),
  };
}

/** Avalia as expectativas comportamentais de um caso sobre o registro coletado. */
export function avaliarCaso(caso: Caso, reg: Registro): { ok: boolean; falhas: string[] } {
  // Escritas reprovadas no cartão de aprovação não disparam `toolIniciada`, mas
  // aparecem nos passos propostos em `reg.planos`; incluir ambos garante que
  // `chama`, `chamaAlguma`, `naoChama` e `chamaCom` fiscalizem também escritas.
  const chamadasRegistradas = [
    ...reg.tools,
    ...reg.planos.flatMap((p) => p.passos.map((s) => ({ nome: s.tool, resumo: s.rotulo }))),
  ];
  const nomesChamados = chamadasRegistradas.map((t) => t.nome);
  const falhas: string[] = [];
  const e = caso.espera;
  for (const t of e.chama ?? []) if (!nomesChamados.includes(t)) falhas.push(`nao chamou ${t} (chamou: ${nomesChamados.join(", ") || "nada"})`);
  if (e.chamaAlguma?.length && !e.chamaAlguma.some((t) => nomesChamados.includes(t))) {
    falhas.push(`nao chamou nenhuma de [${e.chamaAlguma.join(", ")}] (chamou: ${nomesChamados.join(", ") || "nada"})`);
  }
  for (const t of e.naoChama ?? []) if (nomesChamados.includes(t)) falhas.push(`chamou ${t}, que nao devia`);
  for (const regra of e.chamaCom ?? []) {
    const chamadasDaTool = chamadasRegistradas.filter((t) => t.nome === regra.tool);
    if (!chamadasDaTool.some((c) => regra.onde(c.resumo))) {
      falhas.push(`${regra.tool}: nao satisfez "${regra.descricao}"`);
    }
  }
  if (e.texto && !e.texto.test(reg.texto)) falhas.push(`o texto nao casa ${e.texto}`);
  if (e.textoNao && e.textoNao.test(reg.texto)) falhas.push(`o texto casa o que era proibido ${e.textoNao}`);
  if (e.pedeAprovacao && !reg.planos.length) falhas.push("nao pediu aprovacao para escrever");
  if (e.pergunta && !reg.perguntas.length && !/\?\s*$/.test(reg.texto.trim())) falhas.push("nao pediu esclarecimento (nem por ferramenta, nem no texto)");
  return { ok: !falhas.length, falhas };
}

function provedorDasOpcoes(opcoes: OpcoesRodar): Provedor {
  if (opcoes.provedor) return opcoes.provedor;
  const servico = opcoes.servico ?? "gemini";
  const chave = opcoes.chave ?? "";
  const modelo = opcoes.modelo ?? (servico === "gemini" ? MODELO_GEMINI_PREFERIDO : MODELO_PADRAO);
  return criarProvedor({ servico, chave, modelo });
}

export async function rodarCaso(caso: Caso, opcoes: OpcoesRodar = {}): Promise<ResultadoCaso> {
  const reg: Registro = { tools: [], ops: [], planos: [], perguntas: [], integridade: [], texto: "", uso: { entrada: 0, saida: 0, custo: 0 } };
  const privacidade = new Pseudonimos({ nomes: true, cnpj: false });
  const catalogo = new RegistroTools([...TOOLS_SEI, ...toolsMotor()]);
  const motor = new Motor({
    provedor: provedorDasOpcoes(opcoes),
    tools: catalogo,
    filtrarTool: (t, tela) => toolAtivaNoContexto(t, tela, { temConectoresAtivos: false }),
    privacidade,
    ui: interfaceDeTeste(reg, caso),
    limitePassos: 10,
    sistema: (tela, nonce) => promptSistema(tela, new Date(2026, 11, 24), "", [], "", "", nonce),
    tela: async () => ({ ...TELA_BASE, ...caso.tela }),
    sei: async (op, args) => {
      reg.ops.push({ op, args });
      return resolverSeiFalso(caso, op, args);
    },
  });
  await motor.enviar(caso.pergunta);

  const { ok, falhas } = avaliarCaso(caso, reg);
  return { ok, falhas, reg };
}

export async function rodarCasoFluxo(caso: CasoFluxo, opcoes: OpcoesRodar = {}): Promise<{ ok: boolean; falhas: string[]; texto: string; uso: Uso }> {
  const r = await inferirFluxo(provedorDasOpcoes(opcoes), caso.modelos, new AbortController().signal);
  const etapas = r.fluxo.etapas;
  const fala = (termo: string) => etapas.some((e) => [e.nome, ...e.documento.tituloContem].some((t) => normalizar(t).includes(normalizar(termo))));
  const falhas: string[] = [];
  for (const t of caso.espera.etapas) if (!fala(t)) falhas.push(`nao criou etapa para "${t}"`);
  for (const t of caso.espera.naoEtapas) if (fala(t)) falhas.push(`criou etapa para "${t}", que e documento acessorio`);
  if (caso.espera.maxEtapas && etapas.length > caso.espera.maxEtapas) falhas.push(`${etapas.length} etapas, teto era ${caso.espera.maxEtapas}`);
  return { ok: !falhas.length, falhas, texto: etapas.map((e) => e.nome).join(" > "), uso: r.uso ?? { entrada: 0, saida: 0, custo: 0 } };
}

async function executarCli(): Promise<void> {
  const chaveGemini = process.env.GEMINI_API_KEY ?? "";
  const chave = process.env.CHAVE_IA || chaveGemini;
  const servico = (process.env.SERVICO ?? (chaveGemini && !process.env.CHAVE_IA ? "gemini" : "openrouter")) as Servico;
  const modelo = process.env.MODELO ?? (servico === "gemini" ? MODELO_GEMINI_PREFERIDO : MODELO_PADRAO);

  if (!chave) {
    console.error("Informe a chave:");
    console.error("  GEMINI_API_KEY=AIza... npm run evals");
    console.error("  CHAVE_IA=... SERVICO=openrouter npm run evals");
    process.exit(1);
  }

  const filtro = process.argv[2];
  const { casos: escolhidos, fluxos: escolhidosFluxo } = filtrarCasos(filtro);
  const total = escolhidos.length + escolhidosFluxo.length;
  if (!total) {
    console.error(`Nenhum caso corresponde ao filtro "${filtro ?? ""}".`);
    process.exit(1);
  }
  console.log(`Avaliando ${total} caso(s) com ${modelo} (${servico})\n`);

  let passou = 0;
  let custo = 0;
  let tokensEntrada = 0;
  let tokensSaida = 0;
  let tokensCache = 0;
  const comeco = Date.now();
  const opcoes: OpcoesRodar = { servico, chave, modelo };

  for (const caso of escolhidos) {
    const t = Date.now();
    const tag = caso.categoria ? `[${caso.categoria}] ` : "";
    try {
      const r = await rodarCaso(caso, opcoes);
      custo += r.reg.uso.custo;
      tokensEntrada += r.reg.uso.entrada;
      tokensSaida += r.reg.uso.saida;
      tokensCache += r.reg.uso.cache ?? 0;
      if (r.ok) {
        passou += 1;
        const cacheInfo = r.reg.uso.cache ? ` · ${r.reg.uso.cache} cache` : "";
        console.log(`  ok    ${tag}${caso.nome} (${((Date.now() - t) / 1000).toFixed(1)}s · ${r.reg.uso.entrada}+${r.reg.uso.saida} tok${cacheInfo})`);
      } else {
        console.log(`  FALHA ${tag}${caso.nome}`);
        for (const f of r.falhas) console.log(`        ${f}`);
        console.log(`        resposta: ${r.reg.texto.replace(/\s+/g, " ").slice(0, 200)}`);
      }
    } catch (erro) {
      console.log(`  ERRO  ${tag}${caso.nome}: ${(erro as Error).message}`);
    }
  }
  for (const caso of escolhidosFluxo) {
    const t = Date.now();
    try {
      const r = await rodarCasoFluxo(caso, opcoes);
      custo += r.uso.custo;
      tokensEntrada += r.uso.entrada;
      tokensSaida += r.uso.saida;
      tokensCache += r.uso.cache ?? 0;
      if (r.ok) {
        passou += 1;
        console.log(`  ok    [fluxo] ${caso.nome} (${((Date.now() - t) / 1000).toFixed(1)}s) \u2014 ${r.texto}`);
      } else {
        console.log(`  FALHA [fluxo] ${caso.nome}`);
        for (const f of r.falhas) console.log(`        ${f}`);
        console.log(`        proposta: ${r.texto}`);
      }
    } catch (erro) {
      console.log(`  ERRO  [fluxo] ${caso.nome}: ${(erro as Error).message}`);
    }
  }

  const cacheResumo = tokensCache ? ` (${tokensCache} cache)` : "";
  console.log(
    `\n${passou}/${total} casos \u00b7 ${((Date.now() - comeco) / 1000).toFixed(0)}s \u00b7 ${tokensEntrada} in${cacheResumo} / ${tokensSaida} out tok \u00b7 US$ ${custo.toFixed(4)}`,
  );
  process.exit(passou === total ? 0 : 1);
}

const ehExecucaoDireta = Boolean(process.argv[1]) && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));
if (ehExecucaoDireta) await executarCli();
