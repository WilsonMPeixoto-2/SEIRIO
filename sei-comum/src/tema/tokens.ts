import type { ConfigTema } from "./config";
import { contraste, deOklch, derivarBarra, type Esquema, FUNDOS, MIX_DESTAQUE_MEDIO, MIX_DESTAQUE_SUAVE, misturarSrgb, paraOklch } from "./paleta";

/** Superfícies em camadas (pagina < fundo < fundo-2 < fundo-3); as do escuro são as de ui/base.css. */
const SUPERFICIES: Record<Esquema, Record<string, string>> = {
  claro: {
    "--spro-fundo": "#ffffff",
    "--spro-fundo-2": "#f6f7f9",
    "--spro-fundo-3": "#eceef2",
    "--spro-pagina": "#f3f4f7",
    "--spro-texto": "#1b1f24",
    "--spro-suave": "#4a535e",
    "--spro-fraco": "#5f6873",
    "--spro-borda": "#e3e6eb",
    "--spro-borda-forte": "#cfd4db",
    "--spro-perigo": "#d1352b",
    "--spro-aviso": "#b45c0a",
    "--spro-ok": "#12805c",
    "--spro-tom-azul": "#2563eb",
    "--spro-tom-verde": "#12805c",
    "--spro-tom-ambar": "#b45c0a",
    "--spro-tom-laranja": "#c2410c",
    "--spro-tom-roxo": "#6d4fd8",
    "--spro-tom-rosa": "#be2f78",
    "--spro-tom-ciano": "#0e7490",
    "--spro-sombra-1": "0 1px 2px rgb(16 24 40 / 6%)",
    "--spro-sombra-2": "0 2px 4px -2px rgb(16 24 40 / 8%), 0 6px 14px -4px rgb(16 24 40 / 12%)",
    "--spro-sombra-3": "0 10px 24px -6px rgb(16 24 40 / 18%), 0 24px 56px -12px rgb(16 24 40 / 24%)",
    "--spro-veu": "rgb(17 21 28 / 46%)",
  },
  escuro: {
    "--spro-fundo": "#1a1d21",
    "--spro-fundo-2": "#22262b",
    "--spro-fundo-3": "#2b3036",
    "--spro-pagina": "#141619",
    "--spro-texto": "#e7e9ec",
    "--spro-suave": "#adb4bc",
    "--spro-fraco": "#919aa4",
    "--spro-borda": "#2f343a",
    "--spro-borda-forte": "#3d434a",
    "--spro-perigo": "#ff7d73",
    "--spro-aviso": "#e8b04a",
    "--spro-ok": "#4fcf96",
    "--spro-tom-azul": "#7aa8ff",
    "--spro-tom-verde": "#4fcf96",
    "--spro-tom-ambar": "#e8b04a",
    "--spro-tom-laranja": "#fb923c",
    "--spro-tom-roxo": "#ab98ff",
    "--spro-tom-rosa": "#f58bbd",
    "--spro-tom-ciano": "#5fd3e6",
    "--spro-sombra-1": "0 1px 2px rgb(0 0 0 / 30%)",
    "--spro-sombra-2": "0 2px 4px -2px rgb(0 0 0 / 40%), 0 6px 14px -4px rgb(0 0 0 / 45%)",
    "--spro-sombra-3": "0 10px 24px -6px rgb(0 0 0 / 50%), 0 24px 56px -12px rgb(0 0 0 / 60%)",
    "--spro-veu": "rgb(0 0 0 / 58%)",
  },
};

/** Camadas que acompanham o tom do fundo (as demais, como os tons semânticos e as sombras, ficam como estão). */
const CAMADAS = ["--spro-pagina", "--spro-fundo-2", "--spro-fundo-3", "--spro-borda", "--spro-borda-forte"] as const;
/** Contraste mínimo de cada texto com a camada mais próxima dele (fundo-3): todos atingem WCAG AA (>= 4,5:1). */
const TEXTOS = [
  ["--spro-texto", 10.5],
  ["--spro-suave", 5.5],
  ["--spro-fraco", 4.5],
] as const;

/**
 * Superfícies e textos a partir de um tom de fundo. As camadas mantêm a mesma distância de
 * luminosidade (OKLCH) que têm no tema original, com o matiz do tom escolhido; o texto ganha um pouco do
 * matiz e anda na luminosidade até ter contraste. O tom padrão devolve a tabela original, sem cálculo.
 */
export function superficiesDoFundo(esquema: Esquema, fundo: string | undefined): Record<string, string> {
  const original = SUPERFICIES[esquema];
  if (!fundo || fundo.toLowerCase() === FUNDOS[esquema][0]!.cor) return original;
  const ref = paraOklch(original["--spro-fundo"]!);
  const base = paraOklch(fundo);
  // O tom não pode ir para o lado errado do esquema (fundo claro no modo escuro e vice-versa).
  const l = esquema === "escuro" ? Math.min(base.l, 0.27) : Math.max(base.l, 0.88);
  // Fundo escuro muito saturado (vermelho puro, verde-limão) cansa a vista e não deixa o texto chegar ao contraste.
  if (esquema === "escuro") base.c = Math.min(base.c, 0.05);
  const lim = (x: number) => Math.min(1, Math.max(0, x));
  const saida: Record<string, string> = { ...original, "--spro-fundo": deOklch({ l, c: base.c, h: base.h }) };
  for (const k of CAMADAS) {
    const o = paraOklch(original[k]!);
    saida[k] = deOklch({ l: lim(l + (o.l - ref.l)), c: base.c, h: base.h });
  }
  const camada = saida["--spro-fundo-3"]!;
  const passo = esquema === "escuro" ? 0.01 : -0.01;
  for (const [k, minimo] of TEXTOS) {
    const o = paraOklch(original[k]!);
    const c = Math.min(base.c * 0.6, 0.035);
    let lt = o.l;
    let cor = deOklch({ l: lt, c, h: base.h });
    for (let i = 0; i < 100 && contraste(cor, camada) < minimo; i++) {
      lt = lim(lt + passo);
      cor = deOklch({ l: lt, c, h: base.h });
    }
    saida[k] = cor;
  }
  return saida;
}

/** Camadas de fundo de um tom escolhido, para o destaque ter contraste com todas (não só com --spro-fundo). */
export function camadasDoTom(sup: Record<string, string>): string[] {
  return ["--spro-fundo", "--spro-fundo-2", "--spro-fundo-3", "--spro-pagina"].map((k) => sup[k]!).filter(Boolean);
}

/** Texto de um destaque: branco, ou quase-preto no escuro (onde o destaque é claro). */
const TEXTO_DO_DESTAQUE: Record<Esquema, string> = { claro: "#ffffff", escuro: "#0a1526" };

/** Tokens do tema como pares nome/valor (sem seletor). */
export function gerarTokens(cfg: ConfigTema, esquema: Esquema): Record<string, string> {
  const sup = superficiesDoFundo(esquema, esquema === "escuro" ? cfg.fundoEscuro : cfg.fundoClaro);
  const b = derivarBarra(cfg.corBarra, esquema, camadasDoTom(sup));
  return {
    ...sup,
    "--spro-barra": b.barra,
    "--spro-barra-texto": b.texto,
    "--spro-barra-hover": b.hover,
    "--spro-barra-borda": b.borda,
    "--spro-menu": b.menu,
    "--spro-menu-texto": "#f2f4f7",
    "--spro-destaque": b.destaque,
    "--spro-destaque-texto": TEXTO_DO_DESTAQUE[esquema],
    "--spro-destaque-suave": misturarSrgb(b.destaque, sup["--spro-fundo"]!, MIX_DESTAQUE_SUAVE),
    "--spro-destaque-medio": misturarSrgb(b.destaque, sup["--spro-fundo"]!, MIX_DESTAQUE_MEDIO),
    "--spro-anel": "0 0 0 2px var(--spro-destaque)",
    "--spro-raio-p": "6px",
    "--spro-raio": "8px",
    "--spro-raio-g": "12px",
    "--spro-raio-xg": "16px",
    "--spro-fonte": 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
    "--spro-dur": "150ms",
    /** Curva das transições da casca (estava em uso em ~34 regras sem estar definida, então nenhuma transição rodava). */
    "--spro-curva": "cubic-bezier(0.22, 0.61, 0.36, 1)",
  };
}

/**
 * Texto CSS completo do tema: o bloco de tokens no seletor `:root[data-spro-tema-ativo]`
 * e, depois, a folha base (quem a escreve usa só `var(--spro-*)`).
 */
export function gerarFolha(cfg: ConfigTema, esquema: Esquema, baseCss = ""): string {
  const tokens = gerarTokens(cfg, esquema);
  const linhas = Object.entries(tokens).map(([k, v]) => `  ${k}: ${v};`);
  return `:root[data-spro-tema-ativo] {\n${linhas.join("\n")}\n  color-scheme: ${esquema === "escuro" ? "dark" : "light"};\n}\n${cssDosHospedeiros(cfg, esquema, tokens)}${cssDaGrade(tokens)}${cssDosDialogos(tokens, esquema)}${baseCss}`;
}

/**
 * Componentes do SEI Pro que vivem em Shadow DOM (o Controle de Processos novo, as janelas de prazos,
 * blocos de assinatura e ordem dos painéis, o balão de projetos) definem as próprias cores no `:host` e não herdam
 * as da página. Uma regra de fora, no elemento hospedeiro, vence a do `:host`: é por ela que o tom de fundo chega
 * lá dentro. Só as superfícies, os textos e o destaque; e só com um tom escolhido (no padrão, nada muda).
 */
export const HOSPEDEIROS = "#spro-grade, #spro-dica-host, .spro-pnl-host, .spro-blk-host, .spro-prz-host, .spro-prj-balao";
const DO_TOM = [
  "--spro-fundo",
  "--spro-fundo-2",
  "--spro-fundo-3",
  "--spro-pagina",
  "--spro-borda",
  "--spro-borda-forte",
  "--spro-texto",
  "--spro-suave",
  "--spro-fraco",
  "--spro-destaque",
];
function cssDosHospedeiros(cfg: ConfigTema, esquema: Esquema, tokens: Record<string, string>): string {
  const fundo = esquema === "escuro" ? cfg.fundoEscuro : cfg.fundoClaro;
  if (!fundo || fundo.toLowerCase() === FUNDOS[esquema][0]!.cor) return "";
  const linhas = DO_TOM.filter((k) => tokens[k]).map((k) => `  ${k}: ${tokens[k]};`);
  return `:root[data-spro-tema-ativo] :is(${HOSPEDEIROS}) {\n${linhas.join("\n")}\n}\n`;
}

/** A Grade usa também os fundos sobrepostos de linhas e filtros, além das quatro superfícies do tema. */
export function fundosDaGrade(tokens: Record<string, string>): string[] {
  const camadas = camadasDoTom(tokens);
  return camadas.flatMap((fundo) => [
    fundo,
    ...[0.10, 0.12, 0.14, 0.18].map((p) => misturarSrgb(tokens["--spro-destaque"]!, fundo, p)),
    misturarSrgb(tokens["--spro-perigo"]!, fundo, 0.16),
    misturarSrgb(tokens["--spro-ok"]!, fundo, 0.18),
  ]);
}

/** Ajusta o primeiro plano, sem modificar as cores sólidas de perigo/aviso nem os outros hospedeiros. */
export function gerarTokensGrade(tokens: Record<string, string>): Record<string, string> {
  const fundos = fundosDaGrade(tokens);
  const texto = tokens["--spro-texto"]!;
  const legivel = (cor: string, minimo: number): string => {
    for (let i = 0; i <= 20; i++) {
      const candidata = misturarSrgb(texto, cor, i / 20);
      if (fundos.every((fundo) => contraste(candidata, fundo) >= minimo)) return candidata;
    }
    return texto;
  };
  const nomes = [...DO_TOM, "--spro-destaque-texto", "--spro-destaque-suave", "--spro-destaque-medio"];
  const grade = Object.fromEntries(nomes.map((nome) => [nome, tokens[nome]!]));
  grade["--spro-suave"] = legivel(tokens["--spro-suave"]!, 5.5);
  grade["--spro-fraco"] = legivel(tokens["--spro-fraco"]!, 4.65);
  for (const semantico of ["perigo", "aviso", "ok"]) {
    const cor = misturarSrgb(tokens[`--spro-${semantico}`]!, texto, 0.52);
    grade[`--spro-grade-${semantico}-texto`] = legivel(cor, 4.65);
  }
  return grade;
}

/** Sempre sincroniza a Grade com o Estilo Avançado ativo, inclusive com o fundo padrão. */
function cssDaGrade(tokens: Record<string, string>): string {
  const linhas = Object.entries(gerarTokensGrade(tokens)).map(([nome, valor]) => `  ${nome}: ${valor};`);
  return `:root[data-spro-tema-ativo] #spro-grade {\n${linhas.join("\n")}\n}\n`;
}

/** Os quatro hospedeiros usam a mesma derivação de texto da Grade, mas mantêm as cores semânticas sólidas. */
export const HOSPEDEIROS_DIALOGOS = ".spro-blk-host, .spro-prz-host, .spro-pnl-host, .spro-prj-balao";
export function gerarTokensDialogos(tokens: Record<string, string>): Record<string, string> {
  const grade = gerarTokensGrade(tokens);
  const nomes = [...DO_TOM, "--spro-destaque-texto", "--spro-destaque-suave", "--spro-destaque-medio"];
  return {
    ...Object.fromEntries(nomes.map((nome) => [nome, grade[nome]!])),
    "--spro-perigo": tokens["--spro-perigo"]!,
    "--spro-aviso": tokens["--spro-aviso"]!,
    "--spro-ok": tokens["--spro-ok"]!,
    "--spro-sombra-1": tokens["--spro-sombra-1"]!,
    "--spro-sombra-2": tokens["--spro-sombra-2"]!,
    "--spro-sombra-3": tokens["--spro-sombra-3"]!,
    "--spro-veu": tokens["--spro-veu"]!,
    "--spro-modal-perigo-texto": grade["--spro-grade-perigo-texto"]!,
    "--spro-modal-ok-texto": grade["--spro-grade-ok-texto"]!,
    "--spro-modal-perigo-rotulo": tokens["--spro-destaque-texto"]!,
  };
}

function cssDosDialogos(tokens: Record<string, string>, esquema: Esquema): string {
  const linhas = Object.entries(gerarTokensDialogos(tokens)).map(([nome, valor]) => `  ${nome}: ${valor};`);
  return `:root[data-spro-tema-ativo] :is(${HOSPEDEIROS_DIALOGOS}) {\n${linhas.join("\n")}\n  color-scheme: ${esquema === "escuro" ? "dark" : "light"};\n}\n`;
}
