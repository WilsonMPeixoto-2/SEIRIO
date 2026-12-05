import { resolve } from 'node:path';
import { receitaDoModulo } from '../essencial/receita-build.mjs';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const { build, dist } = receitaDoModulo(import.meta.url);
const outfile = resolve(dist, 'js/init_pesquisa_rapida.js');
await build({
  entryPoints: [fileURLToPath(new URL('src/main.ts', import.meta.url))],
  outfile,
  bundle: true,
  minify: true,
  format: 'iife',
  target: ['chrome116', 'firefox115'],
  charset: 'ascii',
  legalComments: 'none',
  loader: { '.css': 'text' },
  banner: { js: '/* GERADO por pesquisa-rapida/build.mjs. NAO EDITE. Rode: npm run build */' },
});
if ((await readFile(outfile)).some((byte) => byte > 127)) throw new Error('Bundle contém bytes não ASCII');
console.log('Pesquisa rápida: bundle gerado.');
