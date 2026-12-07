/**
 * Contexto da página: a ponte com o SEI e o perfil do destino.
 *
 * A ponte comeca AUSENTE e pode ser trocada quando uma aba do SEI se apresenta.
 * Todo componente le por `ponte()`, nunca guardando a referencia -- se
 * guardasse, continuaria falando com a ponte morta depois que o usuario
 * fechasse a aba do SEI.
 */

import { PONTE_AUSENTE, type PonteSei } from "@/plataforma/ponteSei";
import {
  PERFIL_SEI_GENERICO,
  perfilDoSei,
} from "@/lib/ferramentas/protocolo/perfilDestino";
import type { PresetProtocolo } from "@/lib/ferramentas/protocolo/tipos";

let atual: PonteSei = PONTE_AUSENTE;
let perfil: PresetProtocolo = PERFIL_SEI_GENERICO;
let pararPonte: (() => void) | undefined;
let geracao = 0;
const ouvintesPerfil = new Set<(p: PresetProtocolo) => void>();

export function ponte(): PonteSei {
  return atual;
}

export function definirPonte(nova: PonteSei): void {
  pararPonte?.();
  atual = nova;
  pararPonte = nova.aoMudar(() => void atualizarPerfil());
  void atualizarPerfil();
}

/** Perfil de limites em vigor. Sem SEI, e o generico. */
export function perfilDestino(): PresetProtocolo {
  return perfil;
}

export function aoMudarPerfil(ouvinte: (p: PresetProtocolo) => void): () => void {
  ouvintesPerfil.add(ouvinte);
  ouvinte(perfil);
  return () => ouvintesPerfil.delete(ouvinte);
}

/**
 * Le os limites da instalacao e promove o perfil a "apurado".
 *
 * Falha aqui NAO e erro: significa apenas que continuamos com os limites
 * tipicos, e o usuario ve a procedencia disso na tela. Um numero inventado com
 * selo de apurado seria muito pior -- gera documento recusado no protocolo.
 */
async function atualizarPerfil(): Promise<void> {
  const vez = ++geracao;
  const origem = atual;
  // Nunca exibir como apurado o limite de um contexto que acabou de mudar.
  perfil = PERFIL_SEI_GENERICO;
  for (const o of ouvintesPerfil) o(perfil);
  if (!origem.disponivel()) return;
  let novo = PERFIL_SEI_GENERICO;
  try {
    const [limites, contexto] = await Promise.all([origem.parametrosUpload(), origem.contexto()]);
    if (limites && (limites.bytesPorArquivo || limites.extensoes?.length)) {
      novo = perfilDoSei({ bytesPorArquivo: limites.bytesPorArquivo, extensoes: limites.extensoes, host: contexto?.host });
    }
  } catch {
    /* sem informação apurada */
  }
  if (vez !== geracao || origem !== atual || !origem.disponivel()) return;
  perfil = novo;
  for (const o of ouvintesPerfil) o(perfil);
}
