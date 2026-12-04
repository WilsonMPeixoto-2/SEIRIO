#!/usr/bin/env python3
"""Montagem reproduzível do SEI.RIO Essencial sobre a base municipal verificada.
No network, no credentials, no compilation or execution of downloaded JS.
"""
from pathlib import Path
import argparse, hashlib, json, re, shutil, stat, zipfile
from urllib.parse import quote

BASE_SHA='e68d0a72c7753cffdbd446cbcce834383e97bb50fae13807be6f2507708db358'
LEGACY_SHA='402072928b11c6840815286aecec5bf40c0f3eb790ec24ba6aa227870fd12e25'
HOST='https://prefeitura.sei.rio'
STAR='M12 2.5 14.6 9.4 21.5 12 14.6 14.6 12 21.5 9.4 14.6 2.5 12 9.4 9.4Z'
SVG=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#64748b"><path d="{STAR}"/></svg>\n'


VENDOR_DIR = Path(__file__).resolve().parent / 'vendor'
UPDATED_LIBRARIES = {
    'purify.min.js': (
        'js/lib/purify.min.js',
        'a13be6d8a4a810f42894a3112b219d642e403146100afee22d923a0ae9476d64',
    ),
    'jquery.min.js': (
        'js/lib/jquery-3.4.1.min.js',
        '42c9beb67d11f78edb63796d0d9bfb074d0fc1a20b47ad72fcb7fb0f3dc6a6fe',
    ),
    'jszip.min.js': (
        'js/lib/jszip.min.js',
        '7f839b2d4688b845c105ebf5d2f9803075f91ea0fe72bdaac176c3a04dd3d2c1',
    ),
}


def extract_checked(archive, destination, expected):
    data=Path(archive).read_bytes()
    actual=hashlib.sha256(data).hexdigest()
    if actual!=expected: raise ValueError(f'Hash divergente: {archive}: {actual}')
    with zipfile.ZipFile(archive) as z:
        bad=z.testzip()
        if bad: raise ValueError(f'CRC inválido: {bad}')
        for item in z.infolist():
            target=(destination/item.filename).resolve()
            if not target.is_relative_to(destination.resolve()) or stat.S_ISLNK(item.external_attr>>16):
                raise ValueError(f'Entrada insegura no ZIP: {item.filename}')
        z.extractall(destination)


def unique(text, old, new):
    if text.count(old)!=1: raise ValueError(f'Âncora não exclusiva ({text.count(old)}): {old[:120]}')
    return text.replace(old,new,1)


def write(path, text):
    path.write_text(text,encoding='utf-8',newline='\n')


def patch(root, path, old, new):
    p=root/path;write(p,unique(p.read_text(encoding='utf-8'),old,new))


def validate(root, manifest):
    refs=set(manifest.get('icons',{}).values())
    refs.update([manifest['background']['service_worker'],manifest['side_panel']['default_path']])
    if 'options_page' in manifest: refs.add(manifest['options_page'])
    if 'options_ui' in manifest: refs.add(manifest['options_ui']['page'])
    if 'action' in manifest:
        action=manifest['action']
        if action.get('default_popup'): refs.add(action['default_popup'])
        ico=action.get('default_icon',{})
        refs.update(ico.values() if isinstance(ico,dict) else [ico] if ico else [])
    for c in manifest['content_scripts']: refs.update(c.get('js',[])+c.get('css',[]))
    for entry in manifest.get('web_accessible_resources',[]):
        for glob in entry['resources']:
            if '*' in glob:
                if not list(root.glob(glob)): raise ValueError(f'Recurso vazio: {glob}')
            else: refs.add(glob)
    missing=sorted(x for x in refs if not (root/x).is_file())
    if missing: raise ValueError(f'Recursos ausentes: {missing}')
    return len(refs)


def update_libraries(out):
    for filename, (destination, expected_sha) in UPDATED_LIBRARIES.items():
        content = (VENDOR_DIR / filename).read_bytes()
        if hashlib.sha256(content).hexdigest() != expected_sha:
            raise ValueError(f'Hash divergente na biblioteca {filename}')
        (out / destination).write_bytes(content)

    licenses = out / 'licenses' / 'essencial'
    licenses.mkdir(parents=True, exist_ok=True)
    for project in ('dompurify', 'jquery', 'jszip'):
        filename = f'{project}-LICENSE.txt'
        shutil.copyfile(VENDOR_DIR / filename, licenses / filename)


def assemble(base,legacy,out,archive,license_path=None, *, modernizar=False):
    out=Path(out).resolve()
    if out.exists() and any(out.iterdir()): raise ValueError('Diretório de saída não vazio; escolha um novo diretório')
    out.mkdir(parents=True,exist_ok=True)
    extract_checked(base,out,BASE_SHA)
    # Load legacy overlay directly from its original ZIP, checked by exact hash.
    if hashlib.sha256(Path(legacy).read_bytes()).hexdigest()!=LEGACY_SHA: raise ValueError('Hash legado divergente')
    with zipfile.ZipFile(legacy) as z:
        if z.testzip(): raise ValueError('ZIP legado danificado')
        files={name:z.read(name).decode('utf-8') for name in ['login.js','login.css','editor.js','editor.css','tree.js','tree.css']}
    overlay=out/'essencial';overlay.mkdir()
    # Login keeps the recovered exact field conversion; original init_pwd excluded only in municipal login.
    # Restore the AI entrypoint while retaining the existing editor controls and listeners.
    files['editor.css']=unique(files['editor.css'], '/* Confirmed SEI-Pro 3.8 AI entry points: visual suppression only. */\n.getPlataformAIButtom,.iconPro_agenteia,#iconAIActions,#seiProAgenteMenu,li:has(> #seiProAgenteMenu){display:none!important;}\n','/* SEI.RIO Essencial: o Assistente de IA original permanece visível. */\n')
    files['editor.js']=unique(files['editor.js'],'Exibir todas as ferramentas complementares, exceto IA','Exibir todas as ferramentas complementares')
    # The AI button remains unfiltered, with native handler. Filters are independent from the permanent tree control.
    files['tree.js']=unique(files['tree.js'],"tree.before(p); panel=p; button=b; hint=h;","const anchor=tree.closest('form#frmArvore,form[name=\"frmArvore\"]')||tree; anchor.before(p); panel=p; button=b; hint=h;")
    files['tree.js']=unique(files['tree.js'],"if (!panel?.isConnected || panel.parentNode !== tree.parentNode || panel.nextElementSibling !== tree) { panel?.remove(); create(tree); }","const anchor=tree.closest('form#frmArvore,form[name=\"frmArvore\"]')||tree;\n    if (!panel?.isConnected || panel.parentNode !== anchor.parentNode || !(panel.compareDocumentPosition(anchor)&Node.DOCUMENT_POSITION_FOLLOWING)) { panel?.remove(); create(tree); }")
    files['tree.js']=unique(files['tree.js'],"!u.searchParams.get('infra_hash')","!/^([a-f0-9]{64,192})$/i.test(u.searchParams.get('infra_hash') || '')")
    # Remove animation/mascot only from the original AI icon. Preserve useful status badges, events and other modules.
    mask=quote(SVG.replace('#64748b','#000').strip(),safe='')
    files['ai.css']=f'''/* Ícone monocromático, sem mascote. Somente a apresentação do comando original. */
.getPlataformAIButtom .sr-assistente-icone,.getPlataformAIButtom .cke_button__openai_icon{{display:inline-block!important;width:18px!important;height:18px!important;min-width:18px!important;flex:none; background:currentColor!important; color:#64748b!important;mask:url("data:image/svg+xml,{mask}") center/contain no-repeat;-webkit-mask:url("data:image/svg+xml,{mask}") center/contain no-repeat;}}
.getPlataformAIButtom .sr-assistente-icone::before{{content:none!important;}}
#seiProAgenteMenu > svg{{width:18px;height:18px;}}
.iconPro_agenteia > img,.iconPro_agenteia .infraCorBarraSistema,#iconAIActions > img{{animation:none!important;}}
@media(prefers-color-scheme:dark){{.getPlataformAIButtom .sr-assistente-icone,.getPlataformAIButtom .cke_button__openai_icon{{color:#94a3b8!important;}}}}
'''
    for name,content in files.items():write(overlay/name,content)
    write(out/'icons/menu/botpro_icon.svg',SVG)
    patch(out,'js/sei-pro-editor.js',r"'Agente de intelig\u00EAncia artificial',\n                isNewEditor ? 'fab fa-robot roxoColor' : icon16baseOpenAI".replace(r'\n','\n'),"'Assistente de IA',\n                isNewEditor ? 'sr-assistente-icone' : icon16baseOpenAI")
    p=out/'js/init_agente.js';s=p.read_text(); start=s.index('function ga(){');end=s.index('function ha(){',start);body=s[start:end]
    if len(re.findall(r't\.setAttribute\("d","[^"\n]+"\)',body))!=1:raise ValueError('Ícone do menu não encontrado')
    body=re.sub(r't\.setAttribute\("d","[^"\n]+"\)',f't.setAttribute("d","{STAR}")',body,count=1)
    s=s[:start]+body+s[end:]
    s=unique(s,'a.textContent="Agente de IA"','a.textContent="Assistente de IA"')
    s=unique(s,'r.title="Abrir o Agente de IA do SEI Pro no painel lateral"','r.title="Abrir o Assistente de IA no painel lateral"')
    write(p,s)
    # Update only visible labels in legacy toolbar markup, not protocol strings, config keys or dispatch.
    for path in ['js/sei-functions-pro.js','js/sei-pro.js']:
        p=out/path;s=p.read_text()
        for old,new in [('data-spro-tip="Agente de IA"','data-spro-tip="Assistente de IA"'),('alt="Agente de IA" title="Agente de IA"','alt="Assistente de IA" title="Assistente de IA"'),('>Agente de IA</span>','>Assistente de IA</span>')]:
            s=s.replace(old,new)
        write(p,s)
    # Merely propose model on selecting Gemini, no automatic provider activation, billing, or fallback.
    patch(out,'js/agente/painel.js','modeloPadrao:"gemini-2.5-flash"','modeloPadrao:"gemini-4-hydrogen"')
    m=json.loads((out/'manifest.json').read_text());m['name']='SEI.RIO Essencial (SEI Pro Lab)';m['short_name']='SEI Pro Lab';m['version_name']='1.4 RC2 (núcleo 3.9.5)'
    if modernizar:
        update_libraries(out)
        m['version'] = '3.9.5.1'
        m['version_name'] = '1.4 RC3 (núcleo 3.9.5)'
    pwd=[c for c in m['content_scripts'] if 'js/init_pwd.js' in c.get('js',[])]
    if len(pwd)!=1:raise ValueError('Manifest original inesperado')
    pwd[0].setdefault('exclude_matches',[]).append(HOST+'/sip/*login.php*')
    # A single consolidated extension, not a second active copy of upstream.
    m['content_scripts'] += [
        {'matches':[HOST+'/sip/*login.php*'],'js':['essencial/login.js'],'css':['essencial/login.css'],'run_at':'document_idle','all_frames':False},
        {'matches':[HOST+'/sei/*'],'css':['essencial/editor.css','essencial/ai.css'],'run_at':'document_start','all_frames':True},
        {'matches':[HOST+'/sei/*controlador.php?acao='+a+'*' for a in ['editor_montar','texto_padrao_interno_alterar','texto_padrao_interno_cadastrar','secao_modelo_alterar']],'js':['essencial/editor.js'],'run_at':'document_idle','all_frames':False},
        {'matches':[HOST+'/sei/*controlador.php*'],'js':['essencial/tree.js'],'css':['essencial/tree.css'],'run_at':'document_idle','all_frames':True}
    ]
    write(out/'manifest.json',json.dumps(m,ensure_ascii=False,indent=2)+'\n')
    source_note = '''SEI.RIO Essencial 1.4 RC2 — candidata à homologação institucional\nBase: SEI Pro Lab, autoria e avisos originais preservados.\nFork municipal cd9d0d31d85b1a3d651ac33405fe560074a221dd, v3.9.5-rio.1.\nCódigo-fonte correspondente, personalizações, montagem e licença AGPL-3.0:\nhttps://github.com/WilsonMPeixoto-2/sei-pro/tree/sei-rio-essencial-1-4\nCódigo original: https://github.com/SEI-Pro/sei-pro\nNão é release oficial do desenvolvedor original nem o ZIP 1.4 do checkpoint anterior.\nDesative (não remova) todas as versões SEI Pro / Essencial antigas antes de carregar esta extensão.\nNenhuma chave de IA incluída. Não habilite cobrança para testar o Gemini; confirme a política institucional antes de enviar documentos a provedor externo.\n'''
    if modernizar:
        source_note = source_note.replace('1.4 RC2', '1.4 RC3')
        source_note = source_note.replace('/tree/sei-rio-essencial-1-4', '')
        source_note += 'Bibliotecas atualizadas: DOMPurify 3.5.1, jQuery 3.8.0 e JSZip 3.10.2. Licenças em licenses/essencial.\n'
    write(out/'FONTE-E-LICENCA.txt', source_note)
    if license_path: shutil.copyfile(license_path,out/'LICENSE.txt')
    print(f'Referências de recursos verificadas: {validate(out,m)}; grupos: {len(m["content_scripts"])}')
    # Stable order, timestamps and permissions. Exclude nothing from verified base.
    archive=Path(archive).resolve();archive.parent.mkdir(parents=True,exist_ok=True)
    with zipfile.ZipFile(archive,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
        for p in sorted(out.rglob('*')):
            if not p.is_file():continue
            entry=zipfile.ZipInfo(p.relative_to(out).as_posix(),date_time=(2026,12,1,0,0,0));entry.create_system=3;entry.external_attr=(0o100644)<<16;entry.compress_type=zipfile.ZIP_DEFLATED
            z.writestr(entry,p.read_bytes(),compress_type=zipfile.ZIP_DEFLATED,compresslevel=6)
    with zipfile.ZipFile(archive) as z:
        if z.testzip(): raise ValueError('CRC final inválido')
    print(f'{archive.name}: {archive.stat().st_size} bytes | sha256={hashlib.sha256(archive.read_bytes()).hexdigest()}')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--base', required=True)
    parser.add_argument('--legacy', required=True)
    parser.add_argument('--out', required=True)
    parser.add_argument('--zip', required=True)
    parser.add_argument('--license')
    parser.add_argument('--modernizar', action='store_true', help='Gera a RC3 com bibliotecas atualizadas.')
    args = parser.parse_args()
    assemble(args.base, args.legacy, args.out, args.zip, args.license, modernizar=args.modernizar)
