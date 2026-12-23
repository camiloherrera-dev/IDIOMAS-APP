#!/usr/bin/env python3
"""Une las partes generadas por .github/workflows/audio-zh.yml en public/audio/zh.

Uso:  python3 scripts/audio/merge_zh.py CARPETA_CON_LAS_PARTES
Cada parte es una carpeta con sus MP3, manifest.json y failed.json. Los MP3 se copian, el manifest se
suma al que ya hay y los fallos (textos sin audio limpio) se anotan en scripts/audio/failed-zh.json.
"""
import glob, json, os, shutil, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'public/audio/zh')
FAILED = os.path.join(ROOT, 'scripts/audio/failed-zh.json')

parts = [d for d in sorted(glob.glob(os.path.join(sys.argv[1], '**', 'manifest.json'), recursive=True))]
os.makedirs(OUT, exist_ok=True)
mpath = f'{OUT}/manifest.json'
manifest = json.load(open(mpath, encoding='utf-8')) if os.path.exists(mpath) else {}
failed = set(json.load(open(FAILED, encoding='utf-8'))) if os.path.exists(FAILED) else set()
copied = 0
for m in parts:
    d = os.path.dirname(m)
    manifest.update(json.load(open(m, encoding='utf-8')))
    for f in glob.glob(f'{d}/*.mp3'):
        shutil.copy(f, OUT)
        copied += 1
    fp = f'{d}/failed.json'
    if os.path.exists(fp):
        failed |= set(json.load(open(fp, encoding='utf-8')))
failed -= set(manifest)  # lo que ya tiene audio deja de ser fallo
missing = [k for k, v in manifest.items() if not os.path.exists(f'{OUT}/{v}.mp3')]
if missing:
    sys.exit(f'faltan {len(missing)} MP3 del manifest, p. ej. {missing[:3]}')
# todo menos los turnos de hombre de los diálogos debe ser de la tanda k4 (voces de hombre; mujer 20 y 50): si una clave quedó con un audio
# anterior (no se pudo regrabar), se quita de la lista y suena con la voz del dispositivo
import hashlib
old = [k for k, v in manifest.items() if not k.endswith('|p0.85') and v != hashlib.sha1(('k4:' + k).encode('utf-8')).hexdigest()[:10]]
for k in old:
    del manifest[k]
print(f'{len(old)} claves sin audio nuevo retiradas de la lista')
# los MP3 que ya no están en la lista (p. ej. los de una voz descartada que se regrabó) se borran
keep = {f'{v}.mp3' for v in manifest.values()}
removed = 0
for f in os.listdir(OUT):
    if f.endswith('.mp3') and f not in keep:
        os.remove(f'{OUT}/{f}')
        removed += 1
print(f'{removed} MP3 viejos borrados')
json.dump(dict(sorted(manifest.items())), open(mpath, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
open(FAILED, 'w', encoding='utf-8').write(json.dumps(sorted(failed), ensure_ascii=False, indent=2) + '\n')  # formato que acepta prettier
print(f'{len(parts)} partes, {copied} MP3 copiados, {len(manifest)} en el manifest, {len(failed)} fallos')
