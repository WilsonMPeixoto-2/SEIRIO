import { readFileSync } from "node:fs";
import { CONFIG_PADRAO, esquemaResolvido, normalizarConfig } from "../src/tema/config";
import { contraste, FUNDOS, misturarSrgb, PALETAS } from "../src/tema/paleta";
import { camadasDoTom, fundosDaGrade, gerarFolha, gerarTokens, gerarTokensGrade, gerarTokensDialogos, HOSPEDEIROS_DIALOGOS } from "../src/tema/tokens";
import { checar, secao } from "./util";

export function verificarTema(): void {
  secao("tema/config");
  for (const lixo of [null, undefined, "", "{", "texto", 42, [], { versao: 9 }, { versao: "1" }]) {
    const c = normalizarConfig(lixo);
    checar(`lixo ${JSON.stringify(lixo)} -> padrao`, JSON.stringify(c) === JSON.stringify(CONFIG_PADRAO));
  }
  const c1 = normalizarConfig({
    versao: 1,
    ativo: true,
    modo: "escuro",
    paleta: "floresta",
    corBarra: "#ff0000",
    escurecerDocumentos: false,
  });
  checar("paleta pronta vence a cor", c1.corBarra === "#1f7a4d" && c1.paleta === "floresta");
  checar("campos validos preservados", c1.ativo && c1.modo === "escuro" && !c1.escurecerDocumentos);
  const c2 = normalizarConfig({ versao: 1, paleta: "livre", corBarra: "#AABBCC" });
  checar("cor livre em minuscula", c2.paleta === "livre" && c2.corBarra === "#aabbcc");
  const c3 = normalizarConfig({ versao: 1, paleta: "livre", corBarra: "vermelho", modo: "roxo", ativo: "sim" });
  checar("cor/modo invalidos caem no padrao", c3.corBarra === CONFIG_PADRAO.corBarra && c3.modo === "auto" && c3.ativo === false);
  checar("aceita JSON em string", normalizarConfig(JSON.stringify({ versao: 1, ativo: true })).ativo === true);
  checar("auto segue o sistema", esquemaResolvido(CONFIG_PADRAO, true) === "escuro" && esquemaResolvido(CONFIG_PADRAO, false) === "claro");
  checar(
    "claro/escuro ignoram o sistema",
    esquemaResolvido({ ...CONFIG_PADRAO, modo: "claro" }, true) === "claro" &&
      esquemaResolvido({ ...CONFIG_PADRAO, modo: "escuro" }, false) === "escuro",
  );

  secao("tema/tons dos icones");
  for (const esq of ["claro", "escuro"] as const) {
    const t = gerarTokens(CONFIG_PADRAO, esq);
    const nomes = Object.keys(t).filter((k) => k.startsWith("--spro-tom-"));
    checar(`${esq}: 7 tons definidos`, nomes.length === 7, nomes);
    const piores = nomes.map((n) => [n, contraste(t[n] as string, t["--spro-fundo"] as string)] as const).filter(([, c]) => c < 3);
    checar(`${esq}: todo tom tem contraste >= 3:1 sobre a superficie da barra`, piores.length === 0, piores);
    const sobreFundo3 = nomes.map((n) => [n, contraste(t[n] as string, t["--spro-fundo-3"] as string)] as const).filter(([, c]) => c < 3);
    checar(`${esq}: e sobre o fundo de hover (fundo-3)`, sobreFundo3.length === 0, sobreFundo3);
  }

  secao("tema/tokens");
  for (const esq of ["claro", "escuro"] as const) {
    const css = gerarFolha(CONFIG_PADRAO, esq, "/*base*/");
    for (const t of [
      "--spro-barra",
      "--spro-barra-texto",
      "--spro-barra-hover",
      "--spro-barra-borda",
      "--spro-fundo",
      "--spro-pagina",
      "--spro-texto",
      "--spro-borda",
      "--spro-destaque",
      "--spro-anel",
      "--spro-raio",
    ])
      checar(`${esq}: define ${t}`, css.includes(`${t}:`));
    checar(`${esq}: sem undefined/NaN`, !/undefined|NaN/.test(css));
    checar(
      `${esq}: sem recurso externo`,
      !/@import|url\(\s*["']?https?:|\/\/[a-z0-9.-]+\.[a-z]{2,}/i.test(css.replace(/\/\*[\s\S]*?\*\//g, "")),
    );
    checar(`${esq}: color-scheme`, css.includes(`color-scheme: ${esq === "escuro" ? "dark" : "light"}`));
    checar(`${esq}: inclui a folha base depois dos tokens`, css.endsWith("/*base*/"));
  }
  const esc = gerarFolha(CONFIG_PADRAO, "escuro");
  checar(
    "escuro usa as superficies de base.css",
    ["#141619", "#1a1d21", "#22262b", "#2b3036"].every((c) => esc.includes(c)),
  );

  for (const esq of ["claro", "escuro"] as const) {
    for (const fundo of FUNDOS[esq]) {
      const cfg = esq === "claro" ? { ...CONFIG_PADRAO, tomClaro: fundo.id, fundoClaro: fundo.cor } : { ...CONFIG_PADRAO, tomEscuro: fundo.id, fundoEscuro: fundo.cor };
      const t = gerarTokens(cfg, esq);
      const camadas = camadasDoTom(t);
      for (const tokenTexto of ["--spro-texto", "--spro-suave", "--spro-fraco"] as const) {
        const pior = Math.min(...camadas.map((c) => contraste(t[tokenTexto] as string, c)));
        checar(`${esq}/${fundo.id}: ${tokenTexto} >= 4,5 em todas as camadas (pior ${pior.toFixed(2)})`, pior >= 4.5);
      }
    }
  }

  secao("tema/Grade: paleta e fundos sobrepostos");
  const extremos = ["#000000", "#ffffff", "#ff0000", "#00ff00", "#0000ff", "#ffff00", "#00ffff", "#ff00ff"];
  const cssProjetos = readFileSync(new URL("../../projetos/estatico/projetos.css", import.meta.url), "utf8");
  const misturasProjetos = ["suave", "fraco", "perigo", "aviso", "ok"].map(papel => {
    const nome = ["suave", "fraco"].includes(papel) ? papel : papel + "-texto";
    const linha = cssProjetos.split("\n").find(l => l.trimStart().startsWith(`--spro-projetos-${nome}: color-mix(`));
    const percentual = linha?.match(/(\d+)%/);
    if (!percentual || !linha!.includes(`var(--spro-${papel})`) || !linha!.includes("var(--spro-texto)")) {
      throw new Error("Mistura de cor ausente no CSS de Projetos: " + nome);
    }
    return [papel, Number(percentual[1]) / 100] as const;
  });
  let casosGrade = 0;
  const falhasGrade: string[] = [];
  let menorGrade = Infinity;
  let menorDialogos = Infinity;
  let menorProjetos = Infinity;
  const falhasProjetos: string[] = [];
  const falhasDialogos: string[] = [];
  for (const esq of ["claro", "escuro"] as const) {
    const fundos = [...FUNDOS[esq], ...extremos.map((cor) => ({ id: "livre", cor }))];
    const paletas = [...PALETAS, ...extremos.map((cor) => ({ id: "livre", cor }))];
    for (const fundo of fundos) {
      for (const paleta of paletas) {
        const cfg = normalizarConfig({
          ...CONFIG_PADRAO, ativo: true, modo: esq, paleta: paleta.id, corBarra: paleta.cor,
          ...(esq === "claro" ? { tomClaro: fundo.id, fundoClaro: fundo.cor } : { tomEscuro: fundo.id, fundoEscuro: fundo.cor }),
        });
        const tokens = gerarTokens(cfg, esq);
        const grade = gerarTokensGrade(tokens);
        const superficies = fundosDaGrade(tokens);
        casosGrade++;
        for (const nome of ["--spro-texto", "--spro-suave", "--spro-fraco", "--spro-grade-perigo-texto", "--spro-grade-aviso-texto", "--spro-grade-ok-texto"]) {
          const pior = Math.min(...superficies.map((f) => contraste(grade[nome]!, f)));
          menorGrade = Math.min(menorGrade, pior);
          if (pior < 4.5) falhasGrade.push(`${esq}/${fundo.cor}/${paleta.cor}/${nome}: ${pior.toFixed(3)}`);
        }
        for (const fundoBase of camadasDoTom(tokens)) {
          for (const mix of [0, 0.10, 0.12, 0.14, 0.18]) {
            const pior = contraste(grade["--spro-destaque"]!, misturarSrgb(grade["--spro-destaque"]!, fundoBase, mix));
            if (pior < 4.5) falhasGrade.push(`destaque ${esq}/${fundo.cor}/${paleta.cor}/${mix}: ${pior.toFixed(3)}`);
          }
        }
        if (contraste(grade["--spro-destaque"]!, grade["--spro-destaque-texto"]!) < 4.5) {
          falhasGrade.push(`botao ${esq}/${fundo.cor}/${paleta.cor}`);
        }
        if (grade["--spro-destaque"] !== tokens["--spro-destaque"]) falhasGrade.push("paleta divergente");
        const dialogo = gerarTokensDialogos(tokens);
        const fundosDialogo = [...superficies, ...camadasDoTom(tokens).map(f => misturarSrgb(tokens["--spro-aviso"]!, f, 0.08))];
        for (const nome of ["--spro-suave", "--spro-fraco", "--spro-modal-perigo-texto", "--spro-modal-ok-texto"]) {
          const pior = Math.min(...fundosDialogo.map(f => contraste(dialogo[nome]!, f)));
          menorDialogos = Math.min(menorDialogos, pior);
          if (pior < 4.5) falhasDialogos.push(`${esq}/${fundo.cor}/${paleta.cor}/${nome}: ${pior.toFixed(3)}`);
        }
        const solido = contraste(dialogo["--spro-perigo"]!, dialogo["--spro-modal-perigo-rotulo"]!);
        menorDialogos = Math.min(menorDialogos, solido);
        if (solido < 4.5) falhasDialogos.push(`rotulo perigo ${esq}: ${solido.toFixed(3)}`);
        if (dialogo["--spro-destaque"] !== tokens["--spro-destaque"]) falhasDialogos.push("paleta divergente nos dialogos");
        // Mesmas proporcoes de projetos.css, incluindo o selo currentColor (14%).
        const texto = tokens["--spro-texto"]!;
        for (const [papel, fracao] of misturasProjetos) {
          const fg = misturarSrgb(tokens[`--spro-${papel}`]!, texto, fracao);
          const fundosProjetos = [...superficies, ...camadasDoTom(tokens).flatMap(f => [
            misturarSrgb(fg, f, 0.14), misturarSrgb(tokens["--spro-perigo"]!, f, 0.09),
          ])];
          const pior = Math.min(...fundosProjetos.map(f => contraste(fg, f)));
          menorProjetos = Math.min(menorProjetos, pior);
          if (pior < 4.5) falhasProjetos.push(`${esq}/${fundo.cor}/${paleta.cor}/${papel}: ${pior.toFixed(3)}`);
        }
      }
    }
    const cfg = normalizarConfig({ ...CONFIG_PADRAO, ativo: true, modo: esq, paleta: "vinho" });
    const tokens = gerarTokens(cfg, esq);
    const css = gerarFolha(cfg, esq);
    const regraGrade = css.match(/:root\[data-spro-tema-ativo\] #spro-grade \{[^}]+\}/)?.[0] ?? "";
    checar(`${esq}: Grade recebe destaque com fundo padrao`, regraGrade.includes(`--spro-destaque: ${tokens["--spro-destaque"]};`));
    const regraDialogos = css.split(`:root[data-spro-tema-ativo] :is(${HOSPEDEIROS_DIALOGOS}) {`)[1]?.split("}")[0] ?? "";
    checar(`${esq}: quatro dialogos recebem paleta mesmo com fundo padrao`, regraDialogos.includes(`--spro-destaque: ${tokens["--spro-destaque"]};`));
  }
  checar(`Grade: ${casosGrade} combinacoes, textos e semantica >= 4,5:1 (minimo ${menorGrade.toFixed(2)})`, falhasGrade.length === 0, falhasGrade.slice(0, 20));
  checar(`Dialogos: ${casosGrade} combinacoes >= 4,5:1 (minimo ${menorDialogos.toFixed(2)})`, falhasDialogos.length === 0, falhasDialogos.slice(0, 20));
  checar(`Projetos: ${casosGrade} combinacoes >= 4,5:1 (minimo ${menorProjetos.toFixed(2)})`, falhasProjetos.length === 0, falhasProjetos.slice(0, 20));
}

export async function verificarTemaNosPaineis(): Promise<void> {
  const { acompanharTemaEstilo2 } = await import("../src/tema/painel");
  const { aoMudarEsquemaSei, esquemaDoEstilo2, seiEscuro } = await import("../src/pagina/tema");
  const { instalarDom, tique } = await import("./util");

  secao("tema: esquema do SEI para os paineis");
  const doc = instalarDom("<html><head></head><body></body></html>");
  const sem = { getItem: () => null };
  const legado = { getItem: (k: string) => (k === "darkModePro" ? "1" : null) };
  checar("sem Estilo 2 e sem legado: claro", esquemaDoEstilo2(doc) === null && seiEscuro(doc, sem) === false);
  checar("sem Estilo 2, com modo noturno antigo: escuro", seiEscuro(doc, legado) === true);
  doc.documentElement.setAttribute("data-spro-tema", "escuro");
  checar("Estilo 2 escuro: escuro", seiEscuro(doc, sem) === true);
  doc.documentElement.setAttribute("data-spro-tema", "claro");
  checar("Estilo 2 claro vence o modo noturno antigo", seiEscuro(doc, legado) === false);
  doc.documentElement.setAttribute("data-spro-tema", "lixo");
  checar("valor desconhecido: ignora e usa o legado", esquemaDoEstilo2(doc) === null && seiEscuro(doc, legado) === true);
  doc.documentElement.removeAttribute("data-spro-tema");
  checar("aoMudarEsquemaSei nao quebra sem MutationObserver", typeof aoMudarEsquemaSei(doc, () => {}) === "function");

  secao("tema: painel (pagina da extensao)");
  const fake = (inicial: unknown, sistemaEscuro = false) => {
    let aoMudar: ((v: unknown) => void) | null = null;
    let aoSistema: (() => void) | null = null;
    let escuroSistema = sistemaEscuro;
    return {
      deps: {
        ler: async () => inicial,
        aoMudar: (cb: (v: unknown) => void) => {
          aoMudar = cb;
          return () => {
            aoMudar = null;
          };
        },
        sistemaEscuro: () => escuroSistema,
        aoMudarSistema: (cb: () => void) => {
          aoSistema = cb;
          return () => {
            aoSistema = null;
          };
        },
      },
      mudar: (v: unknown) => aoMudar?.(v),
      sistema: (e: boolean) => {
        escuroSistema = e;
        aoSistema?.();
      },
      assinado: () => aoMudar !== null || aoSistema !== null,
    };
  };
  const ligado = { versao: 1, ativo: true, modo: "escuro", paleta: "floresta", corBarra: "#1f7a4d", escurecerDocumentos: true };

  const d1 = instalarDom("<html data-tema='claro'><head></head><body></body></html>");
  const f1 = fake(ligado);
  const parar1 = acompanharTemaEstilo2(d1, f1.deps);
  await tique(10);
  checar("ativo + escuro: data-tema vira escuro", d1.documentElement.dataset.tema === "escuro");
  checar("destaque derivado da barra (hex)", /^#[0-9a-f]{6}$/.test(d1.documentElement.style.getPropertyValue("--spro-destaque")));
  checar("texto do destaque no escuro", d1.documentElement.style.getPropertyValue("--spro-destaque-texto") === "#0a1526");

  f1.mudar({ ...ligado, modo: "claro" });
  checar(
    "mudar para claro ao vivo",
    d1.documentElement.dataset.tema === "claro" && d1.documentElement.style.getPropertyValue("--spro-destaque-texto") === "#ffffff",
  );
  f1.mudar({ ...ligado, ativo: false });
  checar(
    "desligar restaura o que o contexto da aba tinha (claro) e tira o destaque",
    d1.documentElement.dataset.tema === "claro" && d1.documentElement.style.getPropertyValue("--spro-destaque") === "",
  );
  f1.mudar({ ...ligado, modo: "auto" });
  f1.sistema(true);
  checar("automatico segue o sistema ao vivo", d1.documentElement.dataset.tema === "escuro");
  f1.sistema(false);
  checar("automatico volta ao claro", d1.documentElement.dataset.tema === "claro");
  parar1();
  checar("parar desassina tudo", !f1.assinado());

  const d2 = instalarDom("<html data-tema='escuro'><head></head><body></body></html>");
  const f2 = fake(null);
  acompanharTemaEstilo2(d2, f2.deps);
  await tique(10);
  checar(
    "sem configuracao (Estilo 2 desligado): nao mexe no que o contexto definiu",
    d2.documentElement.dataset.tema === "escuro" && d2.documentElement.style.getPropertyValue("--spro-destaque") === "",
  );

  const d3 = instalarDom("<html><head></head><body></body></html>");
  const f3 = fake("lixo{");
  acompanharTemaEstilo2(d3, f3.deps);
  await tique(10);
  checar("configuracao corrompida: nao lanca e nao mexe", d3.documentElement.dataset.tema === undefined);

  secao("tema: painel ao desligar (aoDesligar) e contexto");
  const { aplicarTemaDoContexto } = await import("../src/tema/painel");
  const d4 = instalarDom("<html data-tema='escuro'><head></head><body></body></html>");
  const f4 = fake(ligado);
  let pedidos = 0;
  acompanharTemaEstilo2(d4, f4.deps, {
    aoDesligar: () => {
      pedidos++;
      aplicarTemaDoContexto(d4.documentElement, { temaEscuro: false, corTema: "#336699" });
    },
  });
  await tique(10);
  checar("ligado: sem pedir contexto", pedidos === 0 && d4.documentElement.dataset.tema === "escuro");
  f4.mudar({ ...ligado, ativo: false });
  checar("desligar tira o destaque na hora", d4.documentElement.style.getPropertyValue("--spro-destaque") === "");
  await tique(350);
  checar("desligar pede o contexto atual (uma vez) e aplica", pedidos === 1 && d4.documentElement.dataset.tema === "claro");
  checar(
    "a cor da barra do contexto vira --spro-cor-sei",
    d4.documentElement.style.getPropertyValue("--spro-cor-sei") === "#336699" && d4.documentElement.hasAttribute("data-cor-sei"),
  );
  aplicarTemaDoContexto(d4.documentElement, { temaEscuro: true });
  checar(
    "contexto sem cor limpa o que havia",
    d4.documentElement.style.getPropertyValue("--spro-cor-sei") === "" &&
      !d4.documentElement.hasAttribute("data-cor-sei") &&
      d4.documentElement.dataset.tema === "escuro",
  );

  const d5 = instalarDom("<html data-tema='claro'><head></head><body></body></html>");
  const f5 = fake({ ...ligado, ativo: false });
  let pedidos5 = 0;
  acompanharTemaEstilo2(d5, f5.deps, { aoDesligar: () => void pedidos5++ });
  await tique(350);
  checar("nunca esteve ligado: desligado nao pede contexto", pedidos5 === 0 && d5.documentElement.dataset.tema === "claro");

  const d6 = instalarDom("<html data-tema='escuro'><head></head><body></body></html>");
  const f6 = fake(ligado);
  let pedidos6 = 0;
  const parar6 = acompanharTemaEstilo2(d6, f6.deps, { aoDesligar: () => void pedidos6++ });
  await tique(10);
  f6.mudar({ ...ligado, ativo: false });
  parar6();
  await tique(350);
  checar("parar antes do prazo cancela o pedido", pedidos6 === 0);

  secao("tema: contexto invalidado e respostas atrasadas");
  const invalido = () => new Error("Extension context invalidated.");
  const d7 = instalarDom("<html data-tema='claro' style='--spro-destaque:#123456'><body></body></html>");
  let leu = false;
  const f7 = fake(ligado);
  acompanharTemaEstilo2(d7, {
    ...f7.deps,
    aoMudar: () => { throw invalido(); },
    ler: async () => { leu = true; return ligado; },
  })();
  await tique();
  checar("inscrição invalidada conserva o tema e dispensa a leitura", !leu && d7.documentElement.dataset.tema === "claro");

  let removeu = 0;
  let retirouSistema = 0;
  const d8 = instalarDom("<html data-tema='claro' style='--spro-destaque:#123456'><body></body></html>");
  const f8 = fake(ligado);
  const parar8 = acompanharTemaEstilo2(d8, {
    ...f8.deps,
    aoMudar: () => () => { removeu++; throw invalido(); },
    aoMudarSistema: () => () => { retirouSistema++; },
  });
  await tique();
  parar8();
  parar8();
  checar("limpeza invalidada retira outros ouvintes uma vez", removeu === 1 && retirouSistema === 1);
  checar("limpeza restaura atributo e token anteriores", d8.documentElement.dataset.tema === "claro" &&
    d8.documentElement.style.getPropertyValue("--spro-destaque") === "#123456");

  const d9 = instalarDom("<html><body></body></html>");
  const f9 = fake(ligado);
  acompanharTemaEstilo2(d9, { ...f9.deps, ler: async () => { throw invalido(); } });
  await tique();
  checar("leitura invalidada desliga os ouvintes", !f9.assinado() && d9.documentElement.dataset.tema === undefined);

  const d10 = instalarDom("<html><body></body></html>");
  const f10 = fake(ligado);
  let liberarLeitura!: (v: unknown) => void;
  let liberarContexto!: () => void;
  const leitura = new Promise((r) => { liberarLeitura = r; });
  const contexto = new Promise<void>((r) => { liberarContexto = r; });
  acompanharTemaEstilo2(d10, { ...f10.deps, ler: () => leitura }, {
    aoDesligar: async (sinal) => {
      await contexto;
      if (!sinal.aborted) aplicarTemaDoContexto(d10.documentElement, { temaEscuro: false });
    },
  });
  f10.mudar({ ...ligado, modo: "claro" });
  liberarLeitura(ligado);
  await tique();
  checar("leitura inicial atrasada preserva a última mudança", d10.documentElement.dataset.tema === "claro");
  f10.mudar({ ...ligado, ativo: false });
  await tique(350);
  f10.mudar(ligado);
  liberarContexto();
  await tique();
  checar("resposta de contexto atrasada não sobrescreve o tema religado", d10.documentElement.dataset.tema === "escuro");

  const f11 = fake(ligado);
  const erroReal = new Error("Falha ao registrar o listener");
  try {
    acompanharTemaEstilo2(d10, { ...f11.deps, aoMudarSistema: () => { throw erroReal; } });
    checar("falha inesperada continua visível", false);
  } catch (erro) {
    checar("falha inesperada continua visível e limpa a inscrição anterior", erro === erroReal && !f11.assinado());
  }
}
