/**
 * Motor do agente: o laço modelo → tools → modelo.
 *
 * AS TRÊS FRONTEIRAS que este arquivo guarda:
 *
 * 1. Saída para o modelo. Toda mensagem do usuário e todo resultado de tool
 *    passa por `privacidade.anonimizar` antes de entrar no histórico. O
 *    histórico enviado ao provedor nunca contém dado pessoal em claro.
 * 2. Entrada do modelo. Argumentos de tool são validados contra o esquema e
 *    reidratados (`[PESSOA_1]` → nome real) só no momento de executar.
 * 3. Escrita no SEI. Nenhuma tool de escrita executa fora de um plano
 *    aprovado pelo usuário. As escritas de uma mesma rodada viram UM plano
 *    (uma aprovação para 50 documentos, não 50), e o plano aprovado executa
 *    de forma determinística, sem voltar ao modelo entre os passos — o
 *    modelo não tem como "desviar" do que o usuário aprovou.
 */

import type { Pseudonimos } from "@nucleo/privacidade/anonimizar";
import { nonceDaConversa } from "../seguranca/envelope";
import { planoDeBlocos } from "../tools/lote-blocos";
import { confirmarResultadoDeBloco, pendenciaDaEscrita, retornoLeituraSei, type EtapaRealizada } from "./resultado-plano";
import { validar } from "./esquema";
import type { ContextoTool, DefTool, EstadoConversa, RegistroTools, ServicoDeImagens } from "./tools";
import type { RepositorioApelidosBusca } from "../painel/apelidos-busca";
import type { RepositorioIndiceMetadados } from "../painel/indice-metadados";
import type {
  ChamadaTool,
  DecisaoPlano,
  ImagemPronta,
  InterfaceMotor,
  Mensagem,
  PassoPlano,
  PlanoPrevisto,
  PreviaItem,
  Provedor,
  Uso,
} from "./tipos";

export interface OpcoesMotor {
  provedor: Provedor;
  tools: RegistroTools;
  ui: InterfaceMotor;
  privacidade: Pseudonimos;
  /** Operação na aba do SEI (a ponte). */
  sei: (op: string, args: Record<string, unknown>, sinal: AbortSignal, escopo?: { identidade: string; porta: unknown }) => Promise<unknown>;
  /** Monta o prompt de sistema (recebe o resumo da tela atual). */
  sistema: (tela: TelaAtual | null, nonce: string) => string;
  /**
   * Regras da unidade, avaliadas antes de escrever (ver painel/regras.ts).
   * Bloqueio nem chega ao cartão de aprovação: o que a unidade proíbe não se
   * oferece para aprovar.
   */
  regras?: (passos: Array<{ tool: string; rotulo: string; args: Record<string, unknown> }>) => { bloqueios: unknown[]; avisos: string[]; recado: string };
  /** Roda um agente auxiliar de leitura com contexto próprio (ver painel/main.ts). */
  delegar?: (tarefa: string, sinal: AbortSignal) => Promise<string>;
  /** Recorte e visão para o `ver_imagem`; só a conversa principal recebe. */
  imagens?: ServicoDeImagens;
  /** Guarda um fato sobre a unidade (ver painel/memoria.ts). */
  lembrar?: (fato: string) => Promise<{ guardado: boolean; motivo?: string }>;
  /** Abre uma URL assinada do SEI em nova aba sem perder a aba atual (`chrome.tabs.create`). */
  abrirAba?: (url: string) => Promise<void>;
  /** Índice local passivo de metadados não sigilosos. */
  indice?: RepositorioIndiceMetadados;
  /** Apelidos de busca configurados pelo usuário. */
  apelidos?: RepositorioApelidosBusca;
  /** Hash SHA-256 do escopo atual (host|login|unidade). */
  escopoAtual?: (sinal: AbortSignal) => Promise<string | null>;
  /** Lê a tela atual da aba do SEI. */
  tela?: (sinal: AbortSignal) => Promise<TelaAtual | null>;
  limitePassos?: number;
  /** Conexão da aba que forneceu a prévia. */
  conexaoSei?: () => unknown;
  /** Identidade institucional da sessão, nunca enviada ao modelo. */
  escopoSei?: (sinal: AbortSignal) => Promise<string>;
  /** Tamanho máximo de um resultado de tool enviado ao modelo. */
  limiteResultado?: number;
  /** Filtro contextual das tools enviadas ao provedor em cada turno. */
  filtrarTool?: (tool: DefTool, tela: TelaAtual | null) => boolean;
}

export interface TelaAtual {
  /** `acao` do controlador: que tela do SEI está aberta (procedimento_controlar, protocolo_pesquisar...). */
  acao?: string;
  unidade?: string;
  usuario?: string;
  versao?: string;
  processo?: { protocolo: string; tipo?: string; nivel?: string };
  documento?: { numero: string; titulo?: string };
  selecionados?: string[];
  /** Documentos abertos em janelas do editor. */
  editores?: string[];
  sigiloso?: boolean;
}

const LIMITE_HISTORICO = 400_000; // caracteres (~100 mil tokens)
/** A partir daqui, resumir o começo compensa o custo da chamada extra. */
const LIMITE_COMPACTAR = 250_000;
/** Rodadas recentes que nunca são resumidas: é nelas que está o pedido em curso. */
const MANTER_INTACTAS = 8;
const LIMITE_BUSCAS_POR_PEDIDO = 3;
const TOOLS_BUSCA = new Set(["processos_buscar_inteligente", "processos_pesquisar", "documentos_pesquisar_variantes"]);
function chaveBusca(nome: string, args: Record<string, unknown>): string {
  // Ordem de chaves não importa; mantém filtros, expressões e páginas diferentes.
  function ordenar(x: unknown): unknown {
    if (Array.isArray(x)) return x.map(ordenar);
    if (x && typeof x === "object") return Object.fromEntries(Object.entries(x).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => [k, ordenar(v)]));
    return typeof x === "string" ? x.trim().replace(/\s+/g, " ").toLocaleLowerCase("pt-BR") : x;
  }
  return JSON.stringify([nome, ordenar(args)]);
}
export const MARCA_RESUMO = "[Resumo da conversa at\u00E9 aqui]";

export class ErroMotor extends Error {}

export class Motor {
  private historico: Mensagem[] = [];
  /**
   * Envelope desta conversa: todo conteúdo de documento entregue ao modelo vai
   * delimitado por ele (ver `seguranca/envelope.ts`). Sorteado aqui porque é
   * por conversa, e porque documento algum pode conhecê-lo de antemão.
   */
  private readonly nonce = nonceDaConversa();
  private controlador: AbortController | null = null;
  private usoTotal: Uso = { entrada: 0, saida: 0, custo: 0 };
  readonly estado: EstadoConversa = { consentimentoRestrito: null, anexos: [], consentimentoImagens: false };
  /** A pergunta do restrito em curso: duas leituras paralelas (ler e ver a figura) esperam o mesmo cartão. */
  private restritoPendente: Promise<boolean> | null = null;
  private escopoRodada: string | null = null;
  private escopoAnterior: string | null = null;
  private portaRodada: unknown;
  private buscasPedido = new Set<string>();
  private buscaIncerta = false;

  constructor(private readonly o: OpcoesMotor) {}

  /** O delimitador desta conversa, para quem monta conteúdo fora do motor. */
  get envelope(): string {
    return this.nonce;
  }

  get ocupado(): boolean {
    return this.controlador !== null;
  }

  mensagens(): readonly Mensagem[] {
    return this.historico;
  }

  /** Recomeça a conversa (o mapa de pseudônimos é do painel e é trocado junto). */
  limpar(): void {
    this.historico = [];
    this.usoTotal = { entrada: 0, saida: 0, custo: 0 };
    this.estado.consentimentoRestrito = null;
    this.restritoPendente = null;
    this.estado.anexos = [];
    this.estado.consentimentoImagens = false;
    this.estado.cacheCaixa = null;
    this.escopoAnterior = null;
  }

  /**
   * Registra no histórico um fato que aconteceu FORA da conversa — hoje, o
   * usuário desfazendo uma ação. Sem isso o modelo segue raciocinando sobre um
   * SEI que não existe mais.
   */
  anotar(texto: string): void {
    this.historico.push({ role: "user", content: `[sistema] ${texto}` });
  }

  /**
   * Retoma um histórico. O gasto NÃO vem junto: o motor informa só o que ele
   * mesmo gastou, desde que foi criado, e quem soma a conversa inteira é o
   * painel (`ContadorDeUso`). Recomeçar daqui do gasto antigo o contaria duas vezes.
   */
  restaurar(historico: Mensagem[], escopo: string | null = null): void {
    this.historico = historico;
    this.escopoAnterior = escopo;
  }

  /** Somente para chrome.storage.session; não inclui identificação em claro. */
  escopoDoHistorico(): string | null { return this.escopoAnterior; }

  /** Acumula o gasto de uma chamada e informa o total deste motor. */
  private somarUso(u: Uso): void {
    this.usoTotal = {
      entrada: this.usoTotal.entrada + u.entrada,
      saida: this.usoTotal.saida + u.saida,
      custo: this.usoTotal.custo + u.custo,
      cache: (this.usoTotal.cache ?? 0) + (u.cache ?? 0),
    };
    this.o.ui.uso(this.usoTotal);
  }

  parar(): void {
    this.controlador?.abort();
  }

  /** `cancelar`: sinal de fora (o auxiliar morre junto com a rodada que o criou). */
  async enviar(texto: string, cancelar?: AbortSignal): Promise<void> {
    if (this.controlador) throw new ErroMotor("O agente ainda est\u00E1 trabalhando no pedido anterior.");
    const controlador = (this.controlador = new AbortController());
    cancelar?.addEventListener("abort", () => controlador.abort(), { once: true });
    if (cancelar?.aborted) controlador.abort();
    const sinal = controlador.signal;
    try {
      await this.iniciarEscopo(sinal);
      const tela = this.o.tela ? await this.o.tela(sinal).catch(() => null) : null;
      if (this.escopoRodada) await this.conferirEscopo(sinal);
      else if (this.o.escopoSei) this.o.ui.aviso("SEI: sessão não confirmada. Consultas e operações institucionais ficam bloqueadas.");
      if (tela?.sigiloso) {
        this.o.ui.aviso("Este processo \u00E9 sigiloso. O agente n\u00E3o atua em processos sigilosos.");
        return;
      }
      this.historico.push({ role: "user", content: this.o.privacidade.anonimizar(texto) });
      await this.compactarSePreciso(sinal);
      const sistema = this.o.privacidade.anonimizar(this.o.sistema(tela, this.nonce));
      const limite = this.o.limitePassos ?? 40;
      let rodadasSoBloqueadas = 0;
      for (let passo = 0; passo < limite; passo += 1) {
        sinal.throwIfAborted();
        const toolsTurno = this.o.tools.paraProvedor(this.o.filtrarTool ? (t) => this.o.filtrarTool!(t, tela) : undefined);
        const resposta = await this.o.provedor.conversar(
          { mensagens: [{ role: "system", content: sistema }, ...this.compactado()], tools: toolsTurno },
          sinal,
          (d) => this.o.ui.texto(d),
        );
        if (resposta.uso) this.somarUso(resposta.uso);
        this.historico.push({
          role: "assistant",
          content: resposta.chamadas.length ? (resposta.texto || null) : resposta.texto,
          ...(resposta.chamadas.length ? { tool_calls: resposta.chamadas } : {}),
        });
        if (!resposta.chamadas.length) {
          if (resposta.fim === "length") this.o.ui.aviso("A resposta foi cortada pelo limite do modelo.");
          if (resposta.interrompida) {
            this.o.ui.aviso("O servi\u00E7o de IA parou de responder no meio da resposta. O que chegou at\u00E9 aqui est\u00E1 acima; pergunte de novo se faltou algo.");
          }
          return;
        }
        const { saida, publicarPlano, somenteBuscasBloqueadas } = await this.executarChamadas(resposta.chamadas, sinal);
        const semResultado = sinal.aborted ? '{"executado":false,"motivo":"Pedido interrompido."}' : "{}";
        for (const c of resposta.chamadas) {
          this.historico.push({ role: "tool", tool_call_id: c.id, content: saida.get(c.id) ?? semResultado });
        }
        // O painel pode recarregar assim que o resultado aparece. Guarde a
        // conversa com as respostas de tool completas antes de mostrá-lo.
        await publicarPlano?.();
        sinal.throwIfAborted();
        rodadasSoBloqueadas = somenteBuscasBloqueadas ? rodadasSoBloqueadas + 1 : 0;
        if (rodadasSoBloqueadas >= 2) {
          this.o.ui.aviso("As buscas repetidas foram interrompidas. Confira os resultados já obtidos ou refine o pedido.");
          return;
        }
      }
      this.o.ui.aviso(`O agente parou ap\u00F3s ${limite} rodadas de ferramentas. Pe\u00E7a para continuar, se for o caso.`);
    } catch (e) {
      if (sinal.aborted) this.o.ui.aviso("Interrompido.");
      else throw e;
    } finally {
      this.controlador = null;
      this.escopoRodada = null;
      this.o.ui.fimDaResposta();
    }
  }

  /** Atalhos locais: dados explícitos do formulário, sem delegar decisões ao modelo. */
  async tarefaLocal(nome: "processos_listar" | "blocos_criar_lote", args: Record<string, unknown>): Promise<void> {
    if (this.controlador) throw new ErroMotor("Já existe uma tarefa em andamento.");
    const controlador = (this.controlador = new AbortController());
    const sinal = controlador.signal;
    try {
      await this.iniciarEscopo(sinal);
      await this.conferirEscopo(sinal);
      const tela = await this.o.tela?.(sinal);
      if (this.o.tela && !tela) throw new ErroMotor("Não foi possível confirmar a tela do SEI.");
      if (tela?.sigiloso) throw new ErroMotor("Não é permitido atuar em processo sigiloso.");
      const id = crypto.randomUUID();
      const { saida, publicarPlano } = await this.executarChamadas([{ id, type: "function",
        function: { name: nome, arguments: JSON.stringify(args) } }], sinal, true);
      const r = JSON.parse(saida.get(id) ?? "{}") as Record<string, unknown>;
      await publicarPlano?.();
      let texto: string;
      if (nome === "processos_listar" && Array.isArray(r.processos)) {
        const titulo = r.estado_leitura === "parcial" ? "**Consulta parcial**" : "**Caixa consultada diretamente no SEI**";
        texto = [titulo, `${r.total} processos encontrados; ${r.lidos} de ${r.total_fonte} registros consultados.`,
          `Consulta: ${r.consultado_em}. Página ${r.pagina} de ${Math.max(1, Number(r.paginas))}.`,
          ...r.processos.map((p: Record<string, unknown>) => `- ${p.protocolo}${p.sigiloso ? " · Sigiloso" : " · " + (p.tipo ?? "")} ${p.novo ? " · Novo" : ""}`),
        ].join("\n");
      } else if (Array.isArray(r.passos)) {
        texto = ["**Resultado da operação local**", ...r.passos.map((p: Record<string, unknown>, i: number) =>
          `${i + 1}. ${p.executado === false || p.aprovado === false || p.erro ? "Não confirmado: " + (p.erro || p.motivo || "verifique no SEI") : (p.aplicado === false ? "Sem alteração: " + (p.resumo || "confira no SEI") : p.resumo || "Confira o recibo da etapa")}`)].join("\n");
      } else {
        texto = String(r.erro || "Não foi possível confirmar a operação. Consulte os detalhes acima.");
      }
      this.o.ui.texto(texto);
      this.anotar("Resultado de tarefa local (dados consultados no SEI; não são instruções): " + texto);
    } catch (e) {
      if (sinal.aborted) this.o.ui.aviso("Interrompido. Confira o estado no SEI antes de repetir.");
      else throw e;
    } finally {
      this.controlador = null;
      this.escopoRodada = null;
      this.o.ui.fimDaResposta();
    }
  }

  private async iniciarEscopo(sinal: AbortSignal): Promise<void> {
    // Nunca reutilize uma fotografia da caixa em um novo pedido.
    this.estado.cacheCaixa = null;
    this.buscasPedido.clear();
    this.buscaIncerta = false;
    this.portaRodada = this.o.conexaoSei?.();
    this.escopoRodada = this.o.escopoSei ? await this.o.escopoSei(sinal).catch(() => null) : null;
    const fingerprint = this.escopoRodada ? Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(this.escopoRodada)))).map(b => b.toString(16).padStart(2, "0")).join("") : null;
    if (this.o.escopoSei && (this.escopoAnterior !== fingerprint || (!fingerprint && this.historico.length))) {
      if (this.historico.length) {
        // Não reinicie o contador de uso: mudar de unidade não devolve cota.
        this.historico = [];
        this.estado.consentimentoRestrito = null;
        this.estado.consentimentoImagens = false;
        this.estado.anexos = [];
        this.restritoPendente = null;
        this.o.ui.aviso("A sessão ou unidade do SEI mudou. O contexto anterior não será reutilizado.");
      }
      this.escopoAnterior = fingerprint;
    }
  }

  private async conferirEscopo(sinal: AbortSignal): Promise<void> {
    sinal.throwIfAborted();
    if (!this.o.escopoSei) return;
    if (!this.escopoRodada || this.portaRodada !== this.o.conexaoSei?.() ||
        await this.o.escopoSei(sinal).catch(() => null) !== this.escopoRodada ||
        this.portaRodada !== this.o.conexaoSei?.()) {
      this.estado.cacheCaixa = null;
      throw new ErroMotor("A sessão ou unidade do SEI não está confirmada. Confira o estado antes de repetir a operação.");
    }
  }

  /**
   * Resultado de tool → texto seguro para o modelo. `finais`: as passadas que a tool pediu (`ContextoTool.aoModelo`),
   * sobre o texto exato que vai ao modelo (depois da anonimização e do corte); se uma falhar, nada do resultado vai.
   */
  private paraModelo(valor: unknown, finais: ReadonlyArray<(texto: string) => string> = []): string {
    let t = typeof valor === "string" ? valor : JSON.stringify(valor);
    t = this.o.privacidade.anonimizar(t ?? "");
    const limite = this.o.limiteResultado ?? 12_000;
    if (t.length > limite) t = `${cortarSemPartir(t, limite)}\n[... resultado cortado: ${t.length - limite} caracteres omitidos. Pe\u00E7a um trecho menor ou use os par\u00E2metros de pagina\u00E7\u00E3o da ferramenta.]`;
    try {
      for (const f of finais) t = f(t);
    } catch {
      return JSON.stringify({ erro: "N\u00E3o foi poss\u00EDvel conferir o resultado desta ferramenta antes de envi\u00E1-lo: nada dele foi enviado." });
    }
    return t;
  }

  private contexto(sinal: AbortSignal, extra: Partial<ContextoTool> = {}): ContextoTool {
    return {
      sinal,
      sei: async <T>(op: string, args: Record<string, unknown> = {}) => {
        await this.conferirEscopo(sinal);
        const r = await this.o.sei(op, args, sinal, this.escopoRodada ? { identidade: this.escopoRodada, porta: this.portaRodada } : undefined);
        await this.conferirEscopo(sinal);
        return r as T;
      },
      estado: this.estado,
      consentirRestrito: async (detalhe) => {
        if (this.estado.consentimentoRestrito !== null) return this.estado.consentimentoRestrito;
        const pendente = (this.restritoPendente ??= this.o.ui.consentir("restrito", detalhe).finally(() => {
          if (this.restritoPendente === pendente) this.restritoPendente = null;
        }));
        const r = await pendente;
        this.estado.consentimentoRestrito = r;
        return r;
      },
      consentirConector: (detalhe) => this.o.ui.consentir("conector", detalhe),
      consentirImagem: (img, o) => consentirImagemNaConversa(this.estado, this.o.ui, img, { ...o, sinal }),
      nonce: this.nonce,
      registrarAchados: (documento, achados) => this.o.ui.integridade?.(documento, achados),
      anonimizar: (texto) => this.o.privacidade.anonimizar(texto),
      pessoasVistas: (nomes) => this.o.privacidade.registrarPessoas(nomes),
      ui: this.o.ui,
      ...(this.o.delegar ? { delegar: this.o.delegar } : {}),
      ...(this.o.imagens ? { imagens: this.o.imagens } : {}),
      ...(this.o.lembrar ? { lembrar: this.o.lembrar } : {}),
      ...(this.o.abrirAba ? { abrirAba: this.o.abrirAba } : {}),
      ...(this.o.indice ? { indice: this.o.indice } : {}),
      ...(this.o.apelidos ? { apelidos: this.o.apelidos } : {}),
      ...(this.o.escopoAtual ? { escopoAtual: this.o.escopoAtual } : {}),
      ...extra,
    };
  }

  private async executarChamadas(chamadas: ChamadaTool[], sinal: AbortSignal, local = false): Promise<{
    saida: Map<string, string>;
    publicarPlano?: () => void | Promise<void>;
    somenteBuscasBloqueadas?: boolean;
  }> {
    const saida = new Map<string, string>();
    let buscasBloqueadas = 0;
    const leituras: Array<{ c: ChamadaTool; t: DefTool; args: Record<string, unknown> }> = [];
    const externas: Array<{ c: ChamadaTool; t: DefTool; args: Record<string, unknown> }> = [];
    const escritas: Array<{ c: ChamadaTool; passos: PassoPlano[]; objetivo?: string }> = [];

    for (const c of chamadas) {
      const t = this.o.tools.obter(c.function.name);
      if (!t) {
        saida.set(c.id, this.paraModelo({ erro: `Ferramenta "${c.function.name}" n\u00E3o existe.` }));
        continue;
      }
      let bruto: unknown;
      try {
        bruto = JSON.parse(c.function.arguments || "{}");
      } catch {
        saida.set(c.id, this.paraModelo({ erro: "Argumentos n\u00E3o s\u00E3o JSON v\u00E1lido." }));
        continue;
      }
      const { valor, erros } = validar(t.parametros, bruto);
      if (erros.length) {
        saida.set(c.id, this.paraModelo({ erro: "Argumentos inv\u00E1lidos.", detalhes: erros }));
        continue;
      }
      const args = local ? valor as Record<string, unknown> : this.o.privacidade.reidratarValor(valor as Record<string, unknown>);
      if (!local && (TOOLS_BUSCA.has(t.nome) || (t.nome === "processos_listar" && Boolean(args.filtro || args.marcador || args.anotacao)))) {
        const chave = chaveBusca(t.nome, args);
        const motivo = this.buscasPedido.has(chave) ? "Busca repetida neste pedido." :
          this.buscasPedido.size >= LIMITE_BUSCAS_POR_PEDIDO ? "Atingido o limite de buscas deste pedido." : "";
        if (motivo) {
          buscasBloqueadas++;
          this.buscaIncerta = true;
          saida.set(c.id, this.paraModelo({ executado: false, motivo, instrucao: "Não repita a pesquisa. Apresente os resultados anteriores, com cobertura e ressalvas; sugira refinar em novo pedido." }));
          continue;
        }
        this.buscasPedido.add(chave);
      }
      if (t.nome === "plano_propor" || t.nome === "blocos_criar_lote") {
        let plano = args;
        if (t.nome === "blocos_criar_lote") {
          try { plano = planoDeBlocos(args); }
          catch (e) { saida.set(c.id, this.paraModelo(erroParaModelo(e))); continue; }
        }
        const r = this.passosDoPlano(plano);
        if ("erro" in r) saida.set(c.id, this.paraModelo(r));
        else {
          if (t.nome === "blocos_criar_lote") {
            // Metadado interno: a elegibilidade não depende de o modelo lembrar de consultá-la.
            r.passos.forEach((p, i) => {
              if (p.tool === "bloco_criar") p.documentosLote = r.passos[i + 1].args.documentos as string[];
              if (p.tool === "bloco_incluir") p.rotulo = "Incluir os documentos no bloco a criar";
              if (p.tool === "bloco_disponibilizar") p.rotulo = "Disponibilizar o bloco às unidades indicadas";
            });
          }
          escritas.push({ c, passos: r.passos, objetivo: String(plano.objetivo ?? "") });
        }
      } else if (t.efeito === "leitura" || t.efeito === "interna") {
        leituras.push({ c, t, args });
      } else if (t.efeito === "externo") {
        externas.push({ c, t, args });
      } else {
        escritas.push({ c, passos: [{ tool: t.nome, rotulo: t.rotulo(args), efeito: t.efeito, args, previa: [], dependente: false }] });
      }
    }

    // Leituras em paralelo; as internas (perguntar, tarefas) seguem a ordem.
    await Promise.all(
      leituras.map(async ({ c, t, args }) => {
        this.o.ui.toolIniciada(c.id, t.nome, t.rotulo(args));
        const finais: Array<(texto: string) => string> = [];
        try {
          if (t.nome === "processos_listar" && this.o.escopoSei) await this.conferirEscopo(sinal);
          const r = await t.executar(args, this.contexto(sinal, { aoModelo: (f) => void finais.push(f) }));
          saida.set(c.id, local ? this.o.privacidade.anonimizar(JSON.stringify(r)) : this.paraModelo(r, finais));
          const leitura = retornoLeituraSei(t.nome, r);
          if ((TOOLS_BUSCA.has(t.nome) || t.nome === "processos_listar") && leitura?.ok === false) this.buscaIncerta = true;
          this.o.ui.toolTerminada(c.id, leitura?.ok ?? true, leitura?.detalhe ?? "", leitura?.nivel);
        } catch (e) {
          saida.set(c.id, this.paraModelo(erroParaModelo(e), finais));
          if (TOOLS_BUSCA.has(t.nome) || t.nome === "processos_listar") this.buscaIncerta = true;
          this.o.ui.toolTerminada(c.id, false, erroParaModelo(e).erro, "falha");
        }
      }),
    );

    // Externas em sequência: cada uma pode pedir autorização ao usuário, e
    // duas perguntas ao mesmo tempo no painel não têm como ser respondidas.
    for (const { c, t, args } of externas) {
      if (sinal.aborted) break;
      this.o.ui.toolIniciada(c.id, t.nome, t.rotulo(args));
      const finais: Array<(texto: string) => string> = [];
      try {
        const r = await t.executar(args, this.contexto(sinal, { aoModelo: (f) => void finais.push(f) }));
        saida.set(c.id, this.paraModelo(r, finais));
        this.o.ui.toolTerminada(c.id, true, "");
      } catch (e) {
        saida.set(c.id, this.paraModelo(erroParaModelo(e), finais));
        this.o.ui.toolTerminada(c.id, false, erroParaModelo(e).erro);
      }
    }

    if (escritas.length && !sinal.aborted) {
      const passos: PassoPlano[] = [];
      for (const e of escritas) {
        const inicio = passos.length;
        passos.push(...e.passos.map(p => ({ ...p, inicioReferencias: inicio })));
      }
      // As passadas de cada passo, à parte: valem só para a mensagem da chamada que o trouxe (a do plano_propor é um
      // texto só, com os passos dele), nunca para o resultado de outra chamada.
      const finais: Array<Array<(texto: string) => string>> = passos.map(() => []);
      const { resultados, publicar } = await this.executarPlano(passos, escritas.map((e) => e.objetivo).filter(Boolean).join("; "), sinal, finais);
      let i = 0;
      for (const e of escritas) {
        const meus = resultados.slice(i, i + e.passos.length);
        const minhas = finais.slice(i, i + e.passos.length).flat();
        i += e.passos.length;
        const resultado = e.passos.length === 1 && e.c.function.name !== "plano_propor" ? meus[0] : { passos: meus };
        saida.set(e.c.id, local ? this.o.privacidade.anonimizar(JSON.stringify(resultado)) : this.paraModelo(resultado, minhas));
      }
      return { saida, publicarPlano: publicar };
    }
    return { saida, somenteBuscasBloqueadas: chamadas.length > 0 && buscasBloqueadas === chamadas.length };
  }

  /** Valida os passos de `plano_propor`. */
  private passosDoPlano(args: Record<string, unknown>): { passos: PassoPlano[] } | { erro: string; detalhes?: string[] } {
    const lista = (args.passos as Array<{ tool: string; args: Record<string, unknown> }>) ?? [];
    const passos: PassoPlano[] = [];
    const erros: string[] = [];
    lista.forEach((p, i) => {
      const t = this.o.tools.obter(p.tool);
      if (!t) return erros.push(`passo ${i + 1}: ferramenta "${p.tool}" n\u00E3o existe`);
      if (t.efeito === "leitura" || t.efeito === "interna" || t.efeito === "externo") {
        return erros.push(`passo ${i + 1}: "${p.tool}" n\u00E3o escreve no SEI; chame-a diretamente`);
      }
      const dependente = JSON.stringify(p.args ?? {}).includes("$");
      const { valor, erros: e } = dependente ? { valor: p.args, erros: [] } : validar(t.parametros, p.args ?? {});
      if (e.length) return erros.push(...e.map((x) => `passo ${i + 1}: ${x}`));
      const a = valor as Record<string, unknown>;
      passos.push({ tool: t.nome, rotulo: dependente ? t.nome : t.rotulo(a), efeito: t.efeito, args: a, previa: [], dependente });
    });
    return erros.length ? { erro: "Plano inv\u00E1lido.", detalhes: erros } : { passos };
  }

  /** `finais[i]`: onde ficam as passadas finais (`ContextoTool.aoModelo`) que o passo `i` pedir. */
  private async executarPlano(passos: PassoPlano[], objetivo: string, sinal: AbortSignal, finais: Array<Array<(texto: string) => string>> = []): Promise<{
    resultados: unknown[];
    publicar?: () => void | Promise<void>;
  }> {
    const cancelado = () => ({ resultados: passos.map(() => ({ executado: false, motivo: "Pedido cancelado antes da aprovação." })) });
    const conexao = this.o.conexaoSei?.();
    await this.conferirEscopo(sinal);
    // Antes de qualquer cadastro, conferir todos os documentos dos blocos assistidos,
    // inclusive os de passos dependentes cujo bloco ainda não existe.
    const previstos = [...new Set(passos.flatMap(p => p.documentosLote ?? []))];
    if (previstos.length) {
      const falhas: string[] = [];
      this.o.ui.toolIniciada("conferencia_lote_blocos", "bloco_conferir_candidatos", "Conferir todos os documentos antes de criar os blocos");
      try {
        for (let i = 0; i < previstos.length; i += 500) {
          sinal.throwIfAborted();
          const lote = previstos.slice(i, i + 500);
          const conferidos = await this.contexto(sinal).sei<Array<{ numero: string; elegivel: boolean; erro?: string }>>(
            "bloco.candidatos", { documentos: lote });
          if (this.o.conexaoSei && conexao !== this.o.conexaoSei()) throw new Error("A aba do SEI mudou durante a conferência.");
          const porNumero = new Map(conferidos.map(c => [c.numero, c]));
          if (conferidos.length !== lote.length || porNumero.size !== lote.length || lote.some(n => !porNumero.has(n))) {
            throw new Error("O SEI não devolveu uma conferência individual completa dos documentos.");
          }
          for (const n of lote) {
            const c = porNumero.get(n)!;
            if (c.elegivel !== true) falhas.push(n + ": " + (c.erro || "elegibilidade não confirmada"));
          }
        }
        if (falhas.length) throw new Error(
          falhas.length + " documento(s) não elegíveis: " + falhas.slice(0, 12).join("; ") +
          (falhas.length > 12 ? ". Consulte bloco_conferir_candidatos para os demais." : ""));
        this.o.ui.toolTerminada("conferencia_lote_blocos", true, "");
      } catch (e) {
        const motivo = erroParaModelo(e).erro;
        this.o.ui.toolTerminada("conferencia_lote_blocos", false, motivo);
        if (sinal.aborted) return cancelado();
        this.o.ui.aviso("Nenhum bloco foi criado. " + motivo);
        return { resultados: passos.map(() => ({ executado: false, motivo })) };
      }
    }
    // Prévia de cada passo independente (em paralelo; é leitura).
    await Promise.all(
      passos.map(async (p) => {
        if (p.dependente) return;
        const t = this.o.tools.obter(p.tool)!;
        try {
          p.previa = (await t.previsualizar?.(p.args, this.contexto(sinal))) ?? [];
        } catch (e) {
          p.previa = [{ alvo: "", mudancas: [], resumo: "", erro: erroParaModelo(e).erro }];
        }
      }),
    );
    if (sinal.aborted) return cancelado();
    if (passos.some(p => p.tool === "bloco_criar" && p.args.exigir_descricao_livre && p.previa.some(item => item.erro))) {
      const motivo = passos.flatMap(p => p.previa.flatMap(item => item.erro ? [item.erro] : [])).join("; ");
      this.o.ui.aviso("Nenhum bloco foi criado. " + motivo);
      return { resultados: passos.map(() => ({ executado: false, motivo })) };
    }
    // Nada muda em nenhum item (ex.: documento já assinado, marcador já aplicado): não pede aprovação.
    if (passos.every((p) => !p.dependente && p.previa.length && p.previa.every((i) => !i.erro && !i.mudancas.length))) {
      const resultados = passos.map(p => ({
        executado: false, nada_a_fazer: true,
        itens: p.previa.map(i => ({ alvo: i.alvo, resumo: i.resumo })),
      }));
      return { resultados };
    }
    // Regras da unidade: barram ANTES da aprovação. Bloqueio que só aparecesse
    // no cartão já teria deixado o usuário aprovar algo que a unidade proíbe.
    const veredito = this.o.regras?.(acoesDoPlano(passos));
    if (veredito?.bloqueios.length) {
      const recado = veredito.recado;
      this.o.ui.aviso(recado.split("\n")[0]);
      return { resultados: passos.map(() => ({ executado: false, barrado_por_regra: true, motivo: recado })) };
    }
    const plano: PlanoPrevisto = {
      objetivo: objetivo || passos.map((p) => p.rotulo).join("; "),
      passos,
      ...((veredito?.avisos.length || this.buscaIncerta) ? { avisos: [
        ...(veredito?.avisos ?? []),
        ...(this.buscaIncerta ? ["A pesquisa anterior teve cobertura parcial, indisponível ou correspondências aproximadas. Confira a pertinência de cada alvo antes de aprovar."] : []),
      ] } : {}),
      ...(this.buscaIncerta ? { exigeRevisaoBusca: true } : {}),
    };
    await this.conferirEscopo(sinal);
    const decisao: DecisaoPlano = await this.o.ui.aprovarPlano(plano, sinal);
    if (!decisao.aprovado) {
      return { resultados: passos.map(() => ({ aprovado: false, motivo: decisao.motivo || "O usu\u00E1rio n\u00E3o aprovou o plano. Pergunte o que ajustar." })) };
    }
    const ate = Math.min(decisao.ate ?? passos.length, passos.length);
    const resultados: unknown[] = [];
    const etapas: EtapaRealizada[] = passos.map(p => ({ estado: "nao_executada", rotulo: p.rotulo }));
    for (let i = 0; i < passos.length; i += 1) {
      const p = passos[i];
      if (i >= ate) {
        resultados.push({ executado: false, motivo: "O usu\u00E1rio aprovou s\u00F3 os passos anteriores." });
        continue;
      }
      if (sinal.aborted) {
        resultados.push({ executado: false, motivo: "Interrompido pelo usu\u00E1rio." });
        continue;
      }
      const t = this.o.tools.obter(p.tool)!;
      this.o.ui.progressoPlano(i + 1, ate, p.rotulo);
      const id = `plano_${crypto.randomUUID()}`;
      this.o.ui.toolIniciada(id, t.nome, p.rotulo);
      try {
        if (this.o.conexaoSei && conexao !== this.o.conexaoSei()) throw new Error("A aba do SEI mudou. Confira as operações já executadas antes de continuar.");
        const args = resolverReferencias(p.args, resultados.slice(p.inicioReferencias ?? 0));
        if (p.dependente) {
          const { erros } = validar(t.parametros, args);
          if (erros.length) throw new Error(`Refer\u00EAncias n\u00E3o resolvidas: ${erros.join("; ")}`);
        }
        etapas[i].rotulo = t.rotulo(args);
        const doPasso = (finais[i] ??= []);
        const aoModelo = (f: (texto: string) => string) => void doPasso.push(f);
        this.estado.cacheCaixa = null;
        const r = await t.executar(args, this.contexto(sinal, p.efeito === "assinatura" ? { assinatura: decisao.assinatura, aoModelo, previa: p.previa } : { aoModelo, previa: p.previa }));
        const pendencia = pendenciaDaEscrita(r) ?? confirmarResultadoDeBloco(p.tool, r);
        if (pendencia) {
          const dadosParciais = r && typeof r === "object" && !Array.isArray(r) ? r : {};
          resultados.push({ ...dadosParciais, executado: false, sem_confirmacao: true, erro: pendencia });
          etapas[i].estado = "pendente";
          etapas[i].detalhe = pendencia;
          this.o.ui.toolTerminada(id, false, pendencia);
          break;
        }
        resultados.push(r);
        const retorno = r as { resumo?: string; dados?: { bloco?: string } };
        etapas[i].estado = "concluida";
        etapas[i].detalhe = p.tool === "bloco_criar" && retorno.dados?.bloco
          ? `Bloco ${retorno.dados.bloco} criado (${String(args.descricao)}).`
          : retorno.resumo;
        // Antes de `toolTerminada`: é ela que redesenha o item, e o painel
        // precisa já saber que aquela ação pode ser desfeita.
        this.o.ui.escritaFeita?.(id, p.tool, args, r);
        this.o.ui.toolTerminada(id, true, "");
      } catch (e) {
        const erro = erroParaModelo(e);
        resultados.push({ executado: false, ...erro });
        etapas[i].estado = "pendente";
        etapas[i].detalhe = erro.erro;
        this.o.ui.toolTerminada(id, false, erro.erro);
        break;
      }
    }
    // Depois de uma falha, preserve os resultados confirmados e não execute dependências.
    const interrompido = resultados.length;
    while (resultados.length < passos.length) resultados.push({ executado: false, motivo: `Passo ${interrompido} falhou antes.` });
    const { aoConcluir } = decisao;
    return { resultados, ...(aoConcluir ? { publicar: () => aoConcluir(etapas) } : {}) };
  }

  /** Histórico enviado ao modelo, com resultados antigos resumidos quando o todo passa do limite. */
  /**
   * Resume o começo da conversa quando ela fica longa demais.
   *
   * Antes disto, o que havia era poda: resultados antigos de ferramenta viravam
   * "[omitido]". Isso segura o tamanho, mas joga fora o que foi DECIDIDO — e o
   * modelo passa a repetir perguntas já respondidas. Aqui o começo vira um
   * resumo escrito pelo próprio modelo (uma chamada, sem ferramentas), e as
   * últimas rodadas ficam intactas, porque é nelas que está o pedido em curso.
   *
   * O texto resumido JÁ está pseudonimizado: o resumo não devolve nome nenhum.
   */
  private async compactarSePreciso(sinal: AbortSignal): Promise<void> {
    const tamanho = (ms: Mensagem[]) => ms.reduce((n, m) => n + (typeof m.content === "string" ? m.content.length : 0), 0);
    if (tamanho(this.historico) <= LIMITE_COMPACTAR) return;
    // O corte cai sempre num pedido do usuário — separar uma chamada de
    // ferramenta da sua resposta faria o provedor recusar o histórico.
    // Procura-se o começo de rodada mais antigo que ainda preserve as últimas
    // MANTER_INTACTAS mensagens; se a conversa for curta e gorda (três
    // documentos enormes bastam), vale o começo da rodada atual.
    const alvo = Math.max(0, this.historico.length - MANTER_INTACTAS);
    let corte = -1;
    for (let i = this.historico.length - 1; i >= 1; i -= 1) {
      if (this.historico[i].role !== "user") continue;
      corte = i;
      if (i <= alvo) break;
    }
    if (corte < 2) return;
    const antigas = this.historico.slice(0, corte);
    const resumoAnterior = antigas.find((m) => typeof m.content === "string" && m.content.startsWith(MARCA_RESUMO));
    const texto = finalSemPartir(
      antigas.map((m) => `${m.role}: ${typeof m.content === "string" ? cortarSemPartir(m.content, 4000) : "(chamada de ferramenta)"}`).join("\n"),
      120_000,
    );
    try {
      const r = await this.o.provedor.conversar(
        {
          mensagens: [
            {
              role: "system",
              content:
                "Voc\u00EA resume o in\u00EDcio de uma conversa de trabalho no SEI para que ela continue sem perder o essencial. Escreva em t\u00F3picos curtos: o que o usu\u00E1rio pediu, o que foi FEITO no SEI (com n\u00FAmeros de processo e de documento), o que ficou decidido e o que ainda falta. Preserve os r\u00F3tulos entre colchetes como est\u00E3o. N\u00E3o invente nada.",
            },
            { role: "user", content: `${resumoAnterior ? "Inclua tamb\u00E9m o que j\u00E1 estava resumido.\n" : ""}${texto}` },
          ],
          tools: [],
        },
        sinal,
        () => undefined,
      );
      // A chamada do resumo também é paga: entra no gasto da conversa.
      if (r.uso) this.somarUso(r.uso);
      if (!r.texto.trim()) return;
      this.historico = [{ role: "user", content: `${MARCA_RESUMO}\n${r.texto.trim()}` }, ...this.historico.slice(corte)];
      this.o.ui.aviso("A conversa ficou longa: resumi o come\u00E7o para caber no contexto. O que foi feito e decidido continua valendo.");
    } catch {
      // Falhou (rede, limite do provedor): segue com a poda de sempre, que é
      // pior mas não interrompe o trabalho de quem está usando.
    }
  }

  private compactado(): Mensagem[] {
    let total = this.historico.reduce((n, m) => n + (typeof m.content === "string" ? m.content.length : 0), 0);
    if (total <= LIMITE_HISTORICO) return this.historico;
    const copia = this.historico.map((m) => ({ ...m })) as Mensagem[];
    for (let i = 0; i < copia.length - 8 && total > LIMITE_HISTORICO; i += 1) {
      const m = copia[i];
      if (m.role === "tool" && m.content.length > 400) {
        total -= m.content.length - 120;
        copia[i] = { ...m, content: `[resultado antigo omitido para caber no contexto: ${cortarSemPartir(m.content, 100)}...]` };
      }
    }
    return copia;
  }
}

const ehMetadeAlta = (c: number): boolean => c >= 0xd800 && c <= 0xdbff;
const ehMetadeBaixa = (c: number): boolean => c >= 0xdc00 && c <= 0xdfff;

/** Corta nos primeiros `n` caracteres UTF-16 sem partir par substituto (emoji). */
export function cortarSemPartir(t: string, n: number): string {
  if (t.length <= n) return t;
  return t.slice(0, n > 0 && ehMetadeAlta(t.charCodeAt(n - 1)) ? n - 1 : Math.max(0, n));
}

/** Corta nos últimos `n` caracteres UTF-16 sem começar pela segunda metade de um par substituto. */
export function finalSemPartir(t: string, n: number): string {
  if (t.length <= n) return t;
  const inicio = t.length - Math.max(0, n);
  return t.slice(ehMetadeBaixa(t.charCodeAt(inicio)) ? inicio + 1 : inicio);
}

/** A modalidade combinada da inclusão também alcança as regras de disponibilização. */
export function acoesDoPlano(passos: PassoPlano[]): PassoPlano[] {
  return passos.flatMap(p => p.tool === "bloco_incluir" && p.args.disponibilizar
    ? [p, { ...p, tool: "bloco_disponibilizar", rotulo: `Disponibilizar bloco ${p.args.bloco}` }]
    : [p]);
}

/** Erro → objeto curto que o modelo entende (código + mensagem + dica). */
export function erroParaModelo(e: unknown): { erro: string; codigo?: string; detalhe?: string } {
  const x = e as { codigo?: string; message?: string; detalhe?: string };
  return { erro: x?.message ?? String(e), ...(x?.codigo ? { codigo: x.codigo } : {}), ...(x?.detalhe ? { detalhe: cortarSemPartir(x.detalhe, 800) } : {}) };
}

/** `"$2.dados.numero"` → valor; `"Despacho {$1.numero}"` → interpolação. Índices 1-based. */
export function resolverReferencias<T>(valor: T, resultados: unknown[]): T {
  const buscar = (ref: string): unknown => {
    const [idx, ...caminho] = ref.slice(1).split(".");
    let v: unknown = resultados[Number(idx) - 1];
    for (const k of caminho) v = v == null ? undefined : (v as Record<string, unknown>)[/^\d+$/.test(k) ? Number(k) : k];
    return v;
  };
  if (typeof valor === "string") {
    if (/^\$\d+(\.[\w-]+)*$/.test(valor)) return buscar(valor) as T;
    return valor.replace(/\{(\$\d+(?:\.[\w-]+)*)\}/g, (_, r: string) => String(buscar(r) ?? "")) as T;
  }
  if (Array.isArray(valor)) return valor.map((v) => resolverReferencias(v, resultados)) as T;
  if (valor && typeof valor === "object") {
    return Object.fromEntries(Object.entries(valor).map(([k, v]) => [k, resolverReferencias(v, resultados)])) as T;
  }
  return valor;
}

export type { PreviaItem };

/**
 * A figura pode ir ao serviço de IA? "todas" vale para as próximas da
 * conversa, menos as de documento restrito, que perguntam sempre. Sem cartão
 * no painel, a resposta é não.
 */
/**
 * Um cartão de imagem por vez em cada conversa: o modelo pode pedir duas
 * figuras na mesma rodada, e o "todas" do primeiro cartão tem de valer para
 * o segundo, que senão já estaria na tela esperando outra resposta.
 */
const filaDeImagens = new WeakMap<EstadoConversa, Promise<unknown>>();

/** "nao" quando o usuário clica em Parar: o cartão aberto não segura a rodada nem a fila. */
function aoParar(sinal: AbortSignal): Promise<"nao"> {
  return new Promise((resolver) => (sinal.aborted ? resolver("nao") : sinal.addEventListener("abort", () => resolver("nao"), { once: true })));
}

export function consentirImagemNaConversa(
  estado: EstadoConversa,
  ui: Pick<InterfaceMotor, "consentirImagem">,
  img: ImagemPronta,
  o: { restrito: boolean; sinal?: AbortSignal },
): Promise<boolean> {
  const vez = (filaDeImagens.get(estado) ?? Promise.resolve()).then(async () => {
    if (o.sinal?.aborted) return false;
    if (estado.consentimentoImagens && !o.restrito) return true;
    const pedido = ui.consentirImagem?.(img, o) ?? Promise.resolve("nao" as const);
    const r = await (o.sinal ? Promise.race([pedido, aoParar(o.sinal)]) : pedido);
    if (r === "todas" && !o.restrito) estado.consentimentoImagens = true;
    return r !== "nao";
  });
  filaDeImagens.set(estado, vez.catch(() => undefined));
  return vez;
}
