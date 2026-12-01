"""Verify the unpacked release matches the locally tested artifact file-for-file."""
import hashlib,json,pathlib,sys
root=pathlib.Path(sys.argv[1]);expected=json.loads(pathlib.Path(sys.argv[2]).read_text())['files']
actual={p.relative_to(root).as_posix():hashlib.sha256(p.read_bytes()).hexdigest() for p in root.rglob('*') if p.is_file()}
if actual!=expected:
    missing=sorted(expected.keys()-actual.keys());extra=sorted(actual.keys()-expected.keys());changed=sorted(k for k in actual.keys()&expected.keys() if actual[k]!=expected[k]);raise SystemExit(f'Arquivos divergentes: ausentes={missing} extras={extra} alterados={changed}')
print(f'Integridade integral: {len(actual)} arquivos idênticos à RC2 local.')
