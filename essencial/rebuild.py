"""Recompila os módulos e registra o mapa de saídas da montagem municipal."""
import argparse
import json
import os
import shutil
import subprocess
import tempfile
import zipfile
from pathlib import Path

from assemble import BUILD_INVENTORY, BASE_SHA, add_municipal_features, sha256_file

ROOT = Path(__file__).resolve().parent.parent
EXCLUSIONS = Path(__file__).with_name("build-exclusions.json")


def build_recipes():
    for package in sorted(ROOT.glob("*/package.json")):
        module = package.parent.name
        recipe = package.with_name("build-rele.mjs" if module == "sei-comum" else "build.mjs")
        if not recipe.is_file():
            raise ValueError(f"Receita de compilação ausente: {module}")
        yield recipe


def build_module(recipe, stage, manifest):
    dist = stage / "dist"
    metadata = stage / "esbuild.jsonl"
    for subdir in ("js", "css", "html"):
        (dist / subdir).mkdir(parents=True)
    (dist / "manifest.json").write_text(json.dumps(manifest), encoding="utf-8")
    subprocess.run(
        ["node", str(recipe)], cwd=ROOT, check=True,
        env={**os.environ, "SEI_PRO_DIST": str(dist), "SEI_PRO_METAFILE": str(metadata)},
    )

    outputs = {}
    for line in metadata.read_text(encoding="utf-8").splitlines():
        for name, details in json.loads(line)["outputs"].items():
            path = (ROOT / name).resolve().relative_to(dist).as_posix()
            if path in outputs or not (dist / path).is_file():
                raise ValueError(f"Saída do esbuild ausente ou duplicada: {recipe.parent.name}/{path}")
            outputs[path] = sorted(details["inputs"])
    if not outputs or json.loads((dist / "manifest.json").read_text(encoding="utf-8")) != manifest:
        raise ValueError(f"Receita sem saídas ou com alteração do manifesto: {recipe.parent.name}")
    (dist / "manifest.json").unlink()
    return dist, outputs


def rebuild(base, out):
    base, out = Path(base), Path(out).resolve()
    if out.exists():
        raise ValueError(f"Diretório de compilação já existe: {out}")
    if sha256_file(base) != BASE_SHA:
        raise ValueError("SHA-256 da base municipal divergente")
    with zipfile.ZipFile(base) as archive:
        manifest = json.loads(archive.read("manifest.json"))
        base_paths = set(archive.namelist())
    add_municipal_features(manifest)
    exclusions = json.loads(EXCLUSIONS.read_text(encoding="utf-8"))
    out.parent.mkdir(parents=True, exist_ok=True)

    files, kept, divergentes = {}, {}, {}
    with tempfile.TemporaryDirectory(prefix=".sei-build-", dir=out.parent) as temp:
        build = Path(temp)
        assembled = build / "files"
        assembled.mkdir()
        for recipe in build_recipes():
            module = recipe.parent.name
            stage = build / module
            stage.mkdir()
            dist, outputs = build_module(recipe, stage, manifest)
            for origin in sorted(p for p in dist.rglob("*") if p.is_file()):
                path = origin.relative_to(dist).as_posix()
                if path in files or path in kept or origin.is_symlink():
                    raise ValueError(f"Saída inválida ou produzida por mais de uma receita: {path}")
                digest = sha256_file(origin)
                details = {"module": module, "sha256": digest, "inputs": outputs.get(path, [])}
                if path in exclusions:
                    excluded = exclusions[path]
                    if path not in base_paths:
                        raise ValueError(f"Saída mantida da base ausente: {path}")
                    if digest != excluded["sha256"]:
                        divergentes[path] = {"esperado": excluded["sha256"], "recompilado": digest}
                    kept[path] = {**details, "reason": excluded["reason"]}
                    continue
                target = assembled / path
                target.parent.mkdir(parents=True, exist_ok=True)
                shutil.move(origin, target)
                files[path] = details
            print(f"{module}: {sum(d['module'] == module for d in files.values())} saídas para o ZIP")

        if set(exclusions) != set(kept):
            raise ValueError(f"Exclusões sem saída recompilada: {sorted(set(exclusions) - set(kept))}")
        if divergentes:
            raise ValueError(f"Saídas mantidas da base mudaram e precisam de revisão: {json.dumps(divergentes, sort_keys=True)}")
        inventory = {"files": files, "kept_from_base": kept}
        (assembled / BUILD_INVENTORY).write_text(json.dumps(inventory, indent=2, sort_keys=True) + "\n", encoding="utf-8")
        assembled.rename(out)
    print(f"{len(files)} saídas recompiladas e {len(kept)} mantidas da base")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base", required=True)
    parser.add_argument("--out", required=True)
    args = parser.parse_args()
    rebuild(args.base, args.out)
