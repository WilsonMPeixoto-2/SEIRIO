import { resolve } from 'node:path';
import { receitaDoModulo } from '../essencial/receita-build.mjs';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const { build, dist } = receitaDoModulo(import.meta.url);

// Modulo do editor: carregado no mundo da pagina pelo SeiProEditorAdapter (lista MODULES), como os
// demais de dist/js/modules/editor. Acentos saem como \uXXXX (regra do projeto).
const saida = 'js/modules/editor/tabela-colunas.js';
const outfile = resolve(dist, saida);
await build({
  entryPoints: [fileURLToPath(new URL('src/main.ts', import.meta.url))],
  outfile,
  bundle: true,
  minify: true,
  format: 'iife',
  target: ['chrome116', 'firefox115'],
  charset: 'ascii',
  legalComments: 'none',
  banner: { js: '/* GERADO por tabela-colunas/build.mjs. NAO EDITE. Rode: npm run build */' },
});
if ((await readFile(outfile)).some((byte) => byte > 127)) throw new Error(`Bundle com bytes nao ASCII: ${saida}`);
console.log('Tabela com colunas: bundle gerado.');
