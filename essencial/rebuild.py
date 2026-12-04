"""Recompila os módulos distribuídos pelo instalador atualizado, após npm ci."""
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parent.parent
MODULES = (
    'estilo-avancado',
    'ferramentas-pdf',
    'agente-ia',
    'grade-controle',
    'aviso-atribuicao',
    'base-conhecimento',
    'opcoes-pagina',
    'blocos-assinatura',
    'prazos',
    'ordem-paineis',
    'projetos',
    'favoritos',
    'historico',
    'demandas',
)


def main():
    for module in MODULES:
        subprocess.run(['node', str(ROOT / module / 'build.mjs')], cwd=ROOT, check=True)


if __name__ == '__main__':
    main()
