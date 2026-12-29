/**
 * Testes unitários do motor de tema do painel (Claro / Escuro / Automático
 * sincronizado com `spro_tema` do SEI) e compatibilidade de upgrade/sync.
 */

import { DOMParser as DOMParserLinkedom } from "linkedom";
import { mudouParaOMotor } from "../src/painel/campos-config";
import { configPadrao } from "../src/painel/config";
import { configDoSync } from "../src/painel/espelho";
import {
  alternarTemaRapido,
  aplicarTemaNoDocumento,
  criarFilaPreferencias,
  mesclarConfigPainel,
  normalizarModelosOcultos,
  normalizarTema,
  resolverTemaPainel,
  rotuloTema,
} from "../src/painel/tema";
import { checar, secao } from "./util";

export function verificarTema(): void {
  secao("tema: normalizacao e rotulos");
  {
    checar("aceita auto, claro e escuro", normalizarTema("auto") === "auto" && normalizarTema("claro") === "claro" && normalizarTema("escuro") === "escuro");
    checar("valores ausentes ou invalidos caem em auto", normalizarTema(undefined) === "auto" && normalizarTema(null) === "auto" && normalizarTema("") === "auto" && normalizarTema("dark") === "auto" && normalizarTema(42) === "auto");
    checar("normalizarModelosOcultos limpa duplicatas e tipos invalidos", JSON.stringify(normalizarModelosOcultos(["gad-baixa-bens", "", 123, "gad-baixa-bens", " gad-minuta-despacho "])) === '["gad-baixa-bens","gad-minuta-despacho"]');
    checar("normalizarModelosOcultos trata ausencia como lista vazia", JSON.stringify(normalizarModelosOcultos(undefined)) === "[]");
    checar("rotulos claros nos 3 estados", rotuloTema("claro") === "Claro" && rotuloTema("escuro") === "Escuro" && rotuloTema("auto", "claro") === "Automático (atualmente claro)" && rotuloTema("auto", "escuro") === "Automático (atualmente escuro)" && rotuloTema("auto") === "Automático");
  }

  secao("tema: resolucao com spro_tema e sistema operacional");
  {
    const seiClaroAtivo = { versao: 1, ativo: true, modo: "claro" };
    const seiEscuroAtivo = { versao: 1, ativo: true, modo: "escuro" };
    const seiAutoAtivo = { versao: 1, ativo: true, modo: "auto" };
    const seiClaroDesligado = { versao: 1, ativo: false, modo: "claro" };

    checar("preferencia explicita claro vence OS escuro e SEI escuro", resolverTemaPainel("claro", seiEscuroAtivo, true) === "claro");
    checar("preferencia explicita escuro vence OS claro e SEI claro", resolverTemaPainel("escuro", seiClaroAtivo, false) === "escuro");
    checar("auto respeita SEI Estilo Avancado claro mesmo com OS escuro", resolverTemaPainel("auto", seiClaroAtivo, true) === "claro");
    checar("auto respeita SEI Estilo Avancado escuro mesmo com OS claro", resolverTemaPainel("auto", seiEscuroAtivo, false) === "escuro");
    checar("auto com SEI em JSON serializado tambem funciona", resolverTemaPainel("auto", JSON.stringify(seiClaroAtivo), true) === "claro");
    checar("auto com SEI ativo em modo auto segue sistema operacional", resolverTemaPainel("auto", seiAutoAtivo, true) === "escuro" && resolverTemaPainel("auto", seiAutoAtivo, false) === "claro");
    checar("auto com SEI Estilo Avancado desligado segue sistema operacional", resolverTemaPainel("auto", seiClaroDesligado, true) === "escuro" && resolverTemaPainel("auto", seiClaroDesligado, false) === "claro");
    checar("auto com valor ausente ou corrompido segue sistema operacional sem lancar", resolverTemaPainel("auto", null, true) === "escuro" && resolverTemaPainel("auto", "{lixo", false) === "claro");
  }

  secao("tema: alternancia rapida 2 estados sem travar preferencia automatica");
  {
    const seiClaroAtivo = { versao: 1, ativo: true, modo: "claro" };

    checar("auto efetivo claro alterna para escuro", alternarTemaRapido("auto", null, false) === "escuro");
    checar("auto efetivo escuro alterna para claro", alternarTemaRapido("auto", null, true) === "claro");
    checar("auto efetivo claro via SEI (OS escuro) alterna para escuro", alternarTemaRapido("auto", seiClaroAtivo, true) === "escuro");
    checar("escuro sobre padrao claro volta para auto ao alternar", alternarTemaRapido("escuro", null, false) === "auto");
    checar("claro sobre padrao escuro volta para auto ao alternar", alternarTemaRapido("claro", null, true) === "auto");
    checar("escuro sobre padrao claro do SEI volta para auto ao alternar", alternarTemaRapido("escuro", seiClaroAtivo, true) === "auto");
    checar("claro explicito quando padrao ja e claro vai para escuro", alternarTemaRapido("claro", null, false) === "escuro");
    checar("escuro explicito quando padrao ja e escuro vai para claro", alternarTemaRapido("escuro", null, true) === "claro");
  }

  secao("tema: aplicacao no documento e compatibilidade com upgrade/sync");
  {
    const doc = new DOMParserLinkedom().parseFromString("<!doctype html><html><body></body></html>", "text/html") as unknown as Document;
    aplicarTemaNoDocumento(doc, "claro");
    checar("aplica data-tema=claro e color-scheme=light", doc.documentElement.dataset.tema === "claro" && doc.documentElement.style.colorScheme === "light");
    aplicarTemaNoDocumento(doc, "escuro");
    checar("aplica data-tema=escuro e color-scheme=dark", doc.documentElement.dataset.tema === "escuro" && doc.documentElement.style.colorScheme === "dark");

    const padrao = configPadrao();
    checar("configPadrao inicia com tema auto e modelosOcultos vazio", padrao.tema === "auto" && Array.isArray(padrao.modelosOcultos) && padrao.modelosOcultos.length === 0);

    const legada = {
      ...padrao,
      servico: "gemini" as const,
      chave: "AIza-local-preservada",
      modelo: "gemini-2.5-flash",
    };
    const { tema: _t, modelosOcultos: _m, ...semCamposNovos } = legada;
    const localAposBoot = { ...configPadrao(), ...semCamposNovos, chave: legada.chave };
    const migrada = configDoSync(semCamposNovos as Record<string, unknown>, localAposBoot);
    checar("upgrade da 1.5.13 sem tema/modelosOcultos preserva chave e aplica padroes", migrada.chave === "AIza-local-preservada" && migrada.tema === "auto" && JSON.stringify(migrada.modelosOcultos) === "[]");

    const saneada = configDoSync({ tema: "roxo", modelosOcultos: ["gad-baixa-bens", 99, "gad-baixa-bens"] }, legada);
    checar("configDoSync saneia tema invalido e lista de modelosOcultos", saneada.tema === "auto" && JSON.stringify(saneada.modelosOcultos) === '["gad-baixa-bens"]');

    const sincronizada = configDoSync({ tema: "claro", modelosOcultos: ["gad-minuta-despacho"] }, legada);
    checar("configDoSync preserva tema e modelosOcultos validos", sincronizada.tema === "claro" && JSON.stringify(sincronizada.modelosOcultos) === '["gad-minuta-despacho"]');

    checar("mudar tema nao recria o Motor", mudouParaOMotor(legada, { ...legada, tema: "claro" }) === false);
    checar("ocultar modelo nao recria o Motor", mudouParaOMotor(legada, { ...legada, modelosOcultos: ["gad-baixa-bens"] }) === false);

    const corrompida = mesclarConfigPainel(padrao, { tema: 123 as unknown as "auto", modelosOcultos: null as unknown as string[] });
    checar("mesclarConfigPainel saneia tema e modelosOcultos nulos/invalidos de escrita externa", corrompida.tema === "auto" && Array.isArray(corrompida.modelosOcultos) && corrompida.modelosOcultos.length === 0);
  }
}

export async function verificarFilaPreferencias(): Promise<void> {
  secao("tema: fila de preferencias preserva estado pendente contra ecos do storage");
  let atual = configPadrao();
  const gravados: Array<{ modelosOcultos: string[]; instrucoes: string }> = [];
  const liberadores: Array<() => void> = [];
  const fila = criarFilaPreferencias(
    () => atual,
    (c) => {
      atual = c;
    },
    async (c) => {
      await new Promise<void>((r) => {
        liberadores.push(r);
      });
      gravados.push({ modelosOcultos: [...c.modelosOcultos], instrucoes: c.instrucoes });
    },
  );
  // Sequência exata: oculta A, oculta B, entrega eco de A enquanto B está pendente, depois oculta C.
  const p1 = fila.enfileirar((c) => ({ modelosOcultos: [...c.modelosOcultos, "modelo-a"] }));
  const p2 = fila.enfileirar((c) => ({ modelosOcultos: [...c.modelosOcultos, "modelo-b"] }));
  await Promise.resolve();
  liberadores.shift()?.();
  await p1;
  // Simula onChanged entregando o eco da primeira escrita [A] + mudança externa em instrucoes enquanto B ainda está pendente.
  atual = fila.mesclarExterno(atual, { ...atual, modelosOcultos: ["modelo-a"], instrucoes: "Instrucao externa" });
  checar(
    "eco da escrita anterior enquanto ha escrita pendente nao apaga B e preserva instrucoes externas",
    JSON.stringify(atual.modelosOcultos) === '["modelo-a","modelo-b"]' && atual.instrucoes === "Instrucao externa",
    { atual: atual.modelosOcultos, instrucoes: atual.instrucoes },
  );
  const p3 = fila.enfileirar((c) => ({ modelosOcultos: [...c.modelosOcultos, "modelo-c"] }));
  await Promise.resolve();
  liberadores.shift()?.();
  await p2;
  await Promise.resolve();
  liberadores.shift()?.();
  await p3;
  checar(
    "cliques rapidos A, B e C com eco intermediario preservam A, B e C e instrucoes externas",
    fila.pendentes() === 0 &&
      JSON.stringify(atual.modelosOcultos) === '["modelo-a","modelo-b","modelo-c"]' &&
      JSON.stringify(gravados[gravados.length - 1]?.modelosOcultos) === '["modelo-a","modelo-b","modelo-c"]' &&
      gravados[gravados.length - 1]?.instrucoes === "Instrucao externa",
    { atual: atual.modelosOcultos, gravados },
  );
  // Eco atrasado de [A, B] após a fila zerar ainda é ignorado; eco final [A, B, C] limpa e libera mudanças externas futuras.
  atual = fila.mesclarExterno(atual, { ...atual, modelosOcultos: ["modelo-a", "modelo-b"] });
  checar(
    "eco atrasado de escrita intermediaria apos a fila zerar nao reverte C",
    JSON.stringify(atual.modelosOcultos) === '["modelo-a","modelo-b","modelo-c"]',
    { atual: atual.modelosOcultos },
  );
  atual = fila.mesclarExterno(atual, { ...atual, modelosOcultos: ["modelo-a", "modelo-b", "modelo-c"] });
  atual = fila.mesclarExterno(atual, { ...atual, tema: "escuro", modelosOcultos: ["modelo-a"] });
  checar(
    "mudanca externa legitima apos fila ociosa e aplicada normalmente",
    atual.tema === "escuro" && JSON.stringify(atual.modelosOcultos) === '["modelo-a"]',
    { tema: atual.tema, modelosOcultos: atual.modelosOcultos },
  );
}
