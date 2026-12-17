"""Auditoria de manutencao em PR isolado; sem publicar ou escrever no repositorio."""
import concurrent.futures
import json
import os
import pathlib
import shutil
import subprocess

ROOT = pathlib.Path(__file__).resolve().parents[1]
OUT = pathlib.Path(os.environ["RUNNER_TEMP"]) / "auditoria-dependencias"
OUT.mkdir(parents=True, exist_ok=True)
REGISTRY = "https://registry.npmjs.org"
TARGETS = {"@types/node": "26.6.12", "tsx": "4.23.16", "puppeteer-core": "26.1.0", "fflate": "0.8.4"}
VENDORS = {
    "dompurify": "3.5.1", "jquery": "4.1.0", "jquery-migrate": "4.0.2",
    "jquery-ui": "1.14.2", "jszip": "3.10.2", "leaflet": "1.9.4",
    "@turbodocx/html-to-docx": "1.24.0", "mammoth": "1.13.1",
    "moment": "2.31.0", "papaparse": "5.7.1", "tablesorter": "2.32.0",
    "@fortawesome/fontawesome-free": "5.15.4", "filerobot-image-editor": "4.2.0",
    "chosen-js": None, "crypto-js": None, "dropzone": None, "jkanban": None,
    "jmespath": None, "jquery-mask-plugin": None, "jszip-utils": None,
    "leaflet-control-geocoder": None, "moment-duration-format": None,
}
DEFINITIONS = sorted(ROOT.glob("*/package.json"))
def read(path):
    return json.loads(path.read_text(encoding="utf-8"))
def save(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
def npm(args, cwd):
    p = subprocess.run(["npm", *args, "--registry", REGISTRY, "--ignore-scripts"],
                       cwd=cwd, capture_output=True, text=True, timeout=180, check=False)
    return p
def view(name):
    p = npm(["view", name, "version", "--json"], ROOT)
    try:
        latest = json.loads(p.stdout) if p.returncode == 0 else None
    except ValueError:
        latest = None
    return name, {"latest": latest, "error": None if latest else p.stderr[-500:]}
def package_name(path):
    return path.rsplit("node_modules/", 1)[-1]
def audit(directory, name):
    p = npm(["audit", "--package-lock-only", "--json"], directory)
    try:
        data = json.loads(p.stdout)
    except ValueError:
        data = {"error": p.stderr[-2000:]}
    save(OUT / (name + ".audit.json"), data)
    return {"returncode": p.returncode, "vulnerabilities": data.get("metadata", {}).get("vulnerabilities"), "error": data.get("error")}
def prepare(definition):
    module = definition.parent.name
    dst = OUT / module
    dst.mkdir(exist_ok=True)
    for filename in ("package.json", "package-lock.json"):
        shutil.copyfile(definition.parent / filename, dst / filename)
    old_manifest, old_lock = read(dst / "package.json"), read(dst / "package-lock.json")
    before = audit(dst, module + "-before")
    direct = {**old_manifest.get("dependencies", {}), **old_manifest.get("devDependencies", {})}
    commands = []
    for group in ("devDependencies", "dependencies"):
        selected = [f"{n}@{v}" for n,v in TARGETS.items() if n in old_manifest.get(group, {})]
        if not selected:
            continue
        command = ["install", "--package-lock-only", "--no-audit", "--no-fund",
                   "--save-dev" if group == "devDependencies" else "--save-prod",
                   "--save-exact", *selected]
        p = npm(command, dst)
        commands.append({"packages": selected, "returncode": p.returncode, "stderr": p.stderr[-1000:]})
        if p.returncode:
            return {"module": module, "commands": commands, "before": before, "failed": True}
    new_manifest, new_lock = read(dst / "package.json"), read(dst / "package-lock.json")
    after = audit(dst, module + "-after")
    changed = {k: v for k,v in new_lock["packages"].items() if old_lock["packages"].get(k) != v}
    deleted = sorted(set(old_lock["packages"]) - set(new_lock["packages"]))
    for name, version in TARGETS.items():
        if name in direct and new_lock["packages"].get("node_modules/" + name, {}).get("version") != version:
            raise ValueError(f"{module}: versao nao resolvida {name}")
    return {"module": module, "before": before, "after": after, "commands": commands,
            "manifest": new_manifest if old_manifest != new_manifest else None,
            "changed": changed, "deleted": deleted,
            "lock_meta_changed": {k:v for k,v in new_lock.items() if k != "packages" and old_lock.get(k) != v}}
def main():
    names = set(VENDORS)
    inventory = {}
    for p in DEFINITIONS:
        lock = read(p.with_name("package-lock.json"))
        inventory[p.parent.name] = {}
        for key, val in lock["packages"].items():
            if not key or not val.get("version"):
                continue
            name = package_name(key)
            names.add(name)
            inventory[p.parent.name][key] = val["version"]
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
        latest = dict(pool.map(view, sorted(names)))
    save(OUT / "inventario.json", {"modules": inventory, "registry": latest, "vendors": VENDORS})
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        deltas = list(pool.map(prepare, DEFINITIONS))
    save(OUT / "deltas.json", deltas)
    # Emit identical lock-entry changes once, with a per-module mapping for review.
    shared = {}
    module_changes = []
    for delta in deltas:
        changes = {}
        for path, value in delta.get("changed", {}).items():
            if path == "":
                changes[path] = value
                continue
            sig = json.dumps(value, sort_keys=True, separators=(",", ":"))
            if sig not in shared:
                shared[sig] = len(shared)
            changes[path] = shared[sig]
        module_changes.append({**{k:v for k,v in delta.items() if k != "changed"}, "changed": changes})
    compact = {"entries": [json.loads(k) for k in shared], "modules": module_changes}
    save(OUT / "deltas-compactos.json", compact)
    print("SEIRIO_INVENTORY " + json.dumps({"registry": latest, "vendors": VENDORS}, separators=(",", ":")), flush=True)
    for i, entry in enumerate(compact["entries"]):
        print("SEIRIO_ENTRY " + json.dumps([i,entry], separators=(",", ":")), flush=True)
    for mod in module_changes:
        print("SEIRIO_MODULE " + json.dumps(mod, separators=(",", ":")), flush=True)
    if any(d.get("failed") for d in deltas):
        raise SystemExit("Resolucao incompleta; conferir os artefatos.")
if __name__ == "__main__":
    main()
