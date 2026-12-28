"""Auditoria de manutencao em PR isolado; sem publicar ou escrever no repositorio."""
import concurrent.futures
import json
import os
import pathlib
import re
import shutil
import subprocess

ROOT = pathlib.Path(__file__).resolve().parents[1]
OUT = pathlib.Path(os.environ["RUNNER_TEMP"]) / "auditoria-dependencias"
OUT.mkdir(parents=True, exist_ok=True)
REGISTRY = "https://registry.npmjs.org"
VENDOR_ROOT = ROOT / "essencial" / "vendor"
# As identificacoes vem dos arquivos reais, nunca de uma lista de versoes antigas.
VENDOR_FILES = {
    "dompurify": ("purify.min.js", r"DOMPurify\s+([\d.]+)"),
    "jquery": ("jquery-*.min.js", r"jQuery v([\d.]+)"),
    "jquery-migrate": ("jquery-migrate-*.min.js", r"jQuery Migrate v([\d.]+)"),
    "jquery-ui": ("jquery-ui.min.js", r"jQuery UI - v([\d.]+)"),
    "jszip": ("jszip.min.js", r"JSZip v([\d.]+)"),
    "leaflet": ("leaflet-*.js", r"Leaflet ([\d.]+)"),
    "@turbodocx/html-to-docx": ("html-to-docx-*.browser.js", r"html-to-docx-([\d.]+)\.browser\.js"),
    "mammoth": ("mammoth-*.browser.min.js", r"mammoth-([\d.]+)\.browser\.min\.js"),
    "moment": ("moment-*.min.js", r"moment-([\d.]+)\.min\.js"),
    "papaparse": ("papaparse-*.min.js", r"papaparse-([\d.]+)\.min\.js"),
    "tablesorter": ("jquery.tablesorter-*.min.js", r"tablesorter-([\d.]+)\.min\.js"),
    "chart.js": ("chart-*.umd.min.js", r"chart-([\d.]+)\.umd\.min\.js"),
    "dropzone": ("dropzone-*.min.js", r"dropzone-([\d.]+)\.min\.js"),
}

def vendor_versions():
    result = {name: None for name in (
        "@fortawesome/fontawesome-free", "filerobot-image-editor", "chosen-js",
        "crypto-js", "dropzone", "jkanban", "jmespath", "jquery-mask-plugin",
        "jszip-utils", "leaflet-control-geocoder", "moment-duration-format",
        "chart.js", "jquery-qrcode", "html2canvas", "buffer", "frappe-gantt",
        "jschardet", "favico.js",
    )}
    for name, (pattern, expression) in VENDOR_FILES.items():
        versions = set()
        for path in VENDOR_ROOT.glob(pattern):
            data = path.name + " " + path.read_bytes()[:4096].decode("utf-8", errors="replace")
            match = re.search(expression, data)
            if match:
                versions.add(match.group(1))
        result[name] = next(iter(versions)) if len(versions) == 1 else None
    return result

VENDORS = vendor_versions()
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
    # Atualiza apenas a resolucao compatível com os manifests da copia.
    command = ["update", "--package-lock-only", "--no-audit", "--no-fund"]
    p = npm(command, dst)
    commands = [{"command": command, "returncode": p.returncode, "stderr": p.stderr[-1000:]}]
    if p.returncode:
        return {"module": module, "commands": commands, "before": before, "failed": True}
    new_manifest, new_lock = read(dst / "package.json"), read(dst / "package-lock.json")
    after = audit(dst, module + "-after")
    changed = {k: v for k,v in new_lock["packages"].items() if old_lock["packages"].get(k) != v}
    deleted = sorted(set(old_lock["packages"]) - set(new_lock["packages"]))
    if new_manifest != old_manifest:
        raise ValueError(f"{module}: npm update alterou manifest; revisar antes de publicar")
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
