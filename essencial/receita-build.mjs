import { appendFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

// Usa a versão de esbuild do lockfile do módulo, inclusive no build isolado.
export function receitaDoModulo(url) {
  const { build } = createRequire(url)("esbuild");
  const dist = resolve(process.env.SEI_PRO_DIST ?? fileURLToPath(new URL("../dist", url)));
  const inventario = process.env.SEI_PRO_METAFILE;
  if (!inventario) return { build, dist };

  return {
    dist,
    async build(opcoes) {
      const resultado = await build({ ...opcoes, metafile: true });
      appendFileSync(inventario, JSON.stringify(resultado.metafile) + "\n");
      return resultado;
    },
  };
}
