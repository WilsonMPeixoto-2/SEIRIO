#!/usr/bin/env python3
"""SEIRIO: gate de encerramento documental. Sem escrita, sem dependências externas."""
import argparse
import base64
import json
import os
import re
import subprocess
import urllib.request
from pathlib import Path
from datetime import datetime, timezone, timedelta

ROOT = Path(__file__).resolve().parents[1]
REPO = "WilsonMPeixoto-2/SEIRIO"
GH = "https://github.com/" + REPO
PORTAL = "https://sei-rio-extensoes.vercel.app"
BEGIN = "<!-- SEIRIO-RELEASES:BEGIN -->"
END = "<!-- SEIRIO-RELEASES:END -->"

def require(ok, msg):
    if not ok:
        raise ValueError(msg)

def row(name, p):
    return f"| **{name}** | **{p['version']}** (manifesto " + chr(96) + p['manifest'] + chr(96) + f") | [Instalador]({p['installer']['url']}) · [Fontes]({p['source']['url']}) · [Release e hashes]({GH}/releases/tag/{p['tag']}) · [Validação]({GH}/actions/runs/{p['ci']}) |"

def block(c):
    return "\n".join([BEGIN, "| Edição | Versão publicada | Downloads e evidências |", "| --- | --- | --- |", row("SEIRIO Plus", c["products"]["plus"]), row("SEIRIO Login", c["products"]["login"]), END])

def check_readme(s, c, where):
    require(s.count(BEGIN) == s.count(END) == 1 and block(c) in s, where + ": bloco de versões diverge")

def check_catalog(c):
    require(c["schema"] == 1 and c["repository"] == REPO and c["portal"] == PORTAL, "catálogo: identidade")
    require(set(c["products"]) == {"plus", "login"}, "catálogo: edições")
    for key, p in c["products"].items():
        require(re.fullmatch(r"\d+\.\d+\.\d+", p["version"]), key + ": versão")
        require(re.fullmatch(r"\d+(?:\.\d+){2,3}", p["manifest"]), key + ": manifesto")
        prefix = "v3.9.5-rio.essencial-" if key == "plus" else "acesso-legivel-v"
        require(p["tag"] == prefix + p["version"], key + ": tag")
        require(p["branch"] == ("sei-rio-essencial-1-4" if key == "plus" else "acesso-legivel-1-3"), key + ": branch")
        require(re.fullmatch(r"[0-9a-f]{40}", p["commit"]), key + ": commit")
        require(p["published_at"] and isinstance(p["ci"], int), key + ": publicação")
        for kind in ("installer", "source"):
            a = p[kind]
            if kind == "source" and key == "login":
                require(a["url"] == f"{GH}/archive/refs/tags/{p['tag']}.zip", key + ": fonte")
                continue
            require(a["url"] == f"{GH}/releases/download/{p['tag']}/{a['name']}" and re.fullmatch(r"[0-9a-f]{64}", a["sha256"]) and a["bytes"] > 0, key + ": ativo " + kind)
    check_readme((ROOT / "README.md").read_text(encoding="utf-8"), c, "master/README.md")

def gh(path):
    return json.loads(subprocess.check_output(["gh", "api", path], text=True, timeout=60))

def get_text(ref, path):
    x = gh(f"repos/{REPO}/contents/{path}?ref={ref}")
    return base64.b64decode(x["content"]).decode("utf-8")

def has(s, items, where):
    for item in items:
        require(item in s, where + ": referência ausente " + item)

def release_date(p):
    # As datas de distribuição são apresentadas em Brasília (UTC-03:00).
    published = datetime.fromisoformat(p["published_at"].replace("Z", "+00:00"))
    local = published.astimezone(timezone(timedelta(hours=-3))).date()
    return local.isoformat(), local.strftime("%d/%m/%Y")

def date_markup(key, product):
    iso, human = release_date(product)
    return f'<p class="subline release-date" data-product="{key}">Publicado em <time datetime="{iso}">{human}</time></p>'

def check_release_dates(html, c):
    for key, product in c["products"].items():
        marker = f'data-product="{key}"'
        require(html.count(marker) == 1, key + ": data de lançamento ausente ou duplicada")
        require(html.count(date_markup(key, product)) == 1, key + ": data de lançamento diverge do catálogo (Brasília)")

def check_release(c):
    # Paginação: duas famílias de tags. Não confundir a última release global com Login.
    found = {}
    page = 1
    while True:
        batch = gh(f"repos/{REPO}/releases?per_page=100&page={page}")
        if not batch:
            break
        for r in batch:
            if r["draft"] or r["prerelease"] or not r["published_at"]:
                continue
            for key, prefix in (("plus", "v3.9.5-rio.essencial-"), ("login", "acesso-legivel-v")):
                if r["tag_name"].startswith(prefix) and re.fullmatch(r"\d+\.\d+\.\d+", r["tag_name"][len(prefix):]):
                    if key not in found or r["published_at"] > found[key]["published_at"]:
                        found[key] = r
        if len(batch) < 100:
            break
        page += 1
    for key, p in c["products"].items():
        r = found.get(key)
        require(r and r["tag_name"] == p["tag"] and r["published_at"] == p["published_at"], key + ": release publicada diverge do catálogo")
        sha = gh(f"repos/{REPO}/commits/{p['tag']}")["sha"]
        require(sha == p["commit"], key + ": tag aponta para outro commit")
        assets = {a["name"]: a for a in r["assets"]}
        for kind in ("installer", "source"):
            x = p[kind]
            if "name" not in x:
                continue
            a = assets.get(x["name"])
            require(a and a["digest"] == "sha256:" + x["sha256"] and a["size"] == x["bytes"] and a["browser_download_url"] == x["url"], key + ": digest/URL divergente " + kind)
        run = gh(f"repos/{REPO}/actions/runs/{p['ci']}")
        require(run["conclusion"] == "success" and run["head_sha"] == p["commit"], key + ": CI não corresponde à publicação")
        # Notas originais de tags são histórico; o texto de distribuição vigente é o README.
        has(r["body"] or "", [p["version"]], key + ": notas de release")
    for ref in ("master", "sei-rio-essencial-1-4", "acesso-legivel-1-3", "publicacao-sei-rio"):
        check_readme(get_text(ref, "README.md"), c, ref + "/README.md")
    p, l = c["products"]["plus"], c["products"]["login"]
    for ref in ("master", "sei-rio-essencial-1-4"):
        for path in ("CREDITOS.md", "docs/LICENCA-E-FONTES.md", "docs/PRIVACIDADE_SEI_RIO.md"):
            has(get_text(ref, path), [p["version"], l["version"]], ref + "/" + path)
    notes = get_text(p["branch"], "essencial/README.md")
    has(notes, [p["version"], p["manifest"], p["source"]["url"]], "README técnico Plus")
    require(notes.splitlines()[0].endswith(p["version"]) and "quando publicada" not in notes and "disponível após aprovação e publicação" not in notes, "README técnico Plus: estado de publicação incorreto")
    for path in ("CREDITOS.md", "docs/LICENCA-E-FONTES.md", "docs/PRIVACIDADE_SEI_RIO.md"):
        require(get_text("master", path) == get_text(p["branch"], path), path + ": cópias vigentes divergem")
    for ref in ("master", p["branch"], l["branch"], "publicacao-sei-rio"):
        has(get_text(ref, "PRIVACY_POLICY.md").splitlines()[0], ["/blob/master/docs/PRIVACIDADE_SEI_RIO.md"], ref + ": aviso de política herdada")
        has(get_text(ref, "pages/INSTALACAO.md").splitlines()[0], [PORTAL], ref + ": aviso de instalação herdada")
    has(get_text(l["branch"], "acesso-legivel/README.md"), [l["version"], p["version"]], "README técnico Login")
    has(get_text(p["branch"], "docs/continuity/README.md"), [p["version"], p["installer"]["sha256"], str(p["ci"])], "continuidade")
    has(get_text("publicacao-sei-rio", "site/README.md"), [p["version"], l["version"], p["source"]["url"]], "README portal")
    for path, route in (("site/index.html", "/"), ("site/privacidade.html", "/privacidade.html")):
        s = get_text("publicacao-sei-rio", path)
        has(s, [p["version"], p["manifest"], l["version"]], path)
        if route == "/":
            check_release_dates(s, c)
            has(s, [p["installer"]["url"], p["installer"]["sha256"], p["source"]["url"], p["source"]["sha256"], l["installer"]["url"], l["installer"]["sha256"]], path)
        cfg = json.loads(get_text("publicacao-sei-rio", "site/vercel.json"))
        with urllib.request.urlopen(PORTAL + route, timeout=30) as res:
            require(res.status == 200 and res.read().decode("utf-8") == s, route + ": produção diverge do GitHub")
            for rule in cfg["headers"]:
                for h in rule["headers"]:
                    require(res.headers.get(h["key"]) == h["value"], route + ": cabeçalho " + h["key"])

def selftest(c):
    import copy
    good = block(c)
    check_readme(good, c, "fixture")
    for bad in [good.replace(c["products"]["plus"]["installer"]["url"], "https://example.invalid/old"), good.replace(c["products"]["plus"]["version"], "0.0.0"), good + "\n" + good]:
        try:
            check_readme(bad, c, "fixture")
        except ValueError:
            continue
        raise ValueError("prova negativa não detectou divergência")
    for key in ("plus", "login"):
        bad = copy.deepcopy(c)
        bad["products"][key]["installer"]["sha256"] = "invalid"
        try:
            check_catalog(bad)
        except ValueError:
            continue
        raise ValueError("prova negativa não detectou hash inválido")
    dates = "\n".join(date_markup(key, product) for key, product in c["products"].items())
    check_release_dates(dates, c)
    plus = date_markup("plus", c["products"]["plus"])
    for bad in [dates.replace(plus, ""), dates + "\n" + plus,
                dates.replace(plus, plus.replace("Publicado em", "Versão atualizada em")),
                dates.replace(plus, plus.replace(release_date(c["products"]["plus"])[1], "01/01/2000"))]:
        try:
            check_release_dates(bad, c)
        except ValueError:
            continue
        raise ValueError("prova negativa não detectou divergência de data publicada")
    require(release_date({"published_at": "2026-12-28T01:00:00Z"}) == ("2026-12-27", "27/12/2026"),
            "data de publicação deve considerar o horário de Brasília")
    print("Provas negativas: 9/9; conversão de fuso conferida.")

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--published", action="store_true")
    args = parser.parse_args()
    catalog = json.loads((ROOT / "docs/RELEASES.json").read_text(encoding="utf-8"))
    check_catalog(catalog)
    selftest(catalog)
    print("Catálogo e README local coerentes.")
    if args.published:
        check_release(catalog)
        print("Distribuição publicada e documentação inventariada coerentes.")
