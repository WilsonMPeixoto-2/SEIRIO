import { resolve } from 'node:path';
import { receitaDoModulo } from '../essencial/receita-build.mjs';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const { build, dist } = receitaDoModulo(import.meta.url);

const saidas = [
  ['src/main.ts', 'js/init_modelo_limpo.js'],
  ['src/pagina.ts', 'js/modelo-limpo-pagina.js'],
];
for (const [entrada, saida] of saidas) {
  const outfile = resolve(dist, saida);
  await build({
    entryPoints: [fileURLToPath(new URL(entrada, import.meta.url))],
    outfile,
    bundle: true,
    minify: true,
    format: 'iife',
    target: ['chrome116', 'firefox115'],
    charset: 'ascii',
    legalComments: 'none',
    banner: { js: '/* GERADO por modelo-limpo/build.mjs. NAO EDITE. Rode: npm run build */' },
  });
  if ((await readFile(outfile)).some((byte) => byte > 127)) throw new Error(`Bundle com bytes nao ASCII: ${saida}`);
}
console.log('Modelo limpo: bundles gerados.');
