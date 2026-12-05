"""Empacota a extensão de login com o módulo compartilhado do SEI.RIO Essencial."""
import argparse
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
OVERLAY = ROOT / "essencial" / "overlay"

SOURCES = {
    "manifest.json": HERE / "manifest.json",
    "login.js": OVERLAY / "login.js",
    "login.css": OVERLAY / "login.css",
    "icons/icon-16.png": HERE / "icons" / "icon-16.png",
    "icons/icon-48.png": HERE / "icons" / "icon-48.png",
    "icons/icon-128.png": HERE / "icons" / "icon-128.png",
    "FONTE-E-LICENCA.txt": HERE / "FONTE-E-LICENCA.txt",
    "LICENSE.txt": ROOT / "LICENSE.txt",
    "LICENSE-LUCIDE.txt": ROOT / "essencial" / "vendor" / "lucide-LICENSE.txt",
}


def build(output: Path) -> None:
    sources = {name: path.read_bytes() for name, path in SOURCES.items()}
    output.parent.mkdir(parents=True, exist_ok=True)
    with ZipFile(output, "w") as archive:
        for name, content in sorted(sources.items()):
            item = ZipInfo(name, date_time=(2026, 12, 5, 0, 0, 0))
            item.create_system = 3
            item.external_attr = 0o100644 << 16
            archive.writestr(item, content, compress_type=ZIP_DEFLATED, compresslevel=6)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--zip", required=True, type=Path, help="Caminho do ZIP instalável")
    build(parser.parse_args().zip)
