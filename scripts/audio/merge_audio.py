#!/usr/bin/env python3
"""Une las partes generadas por .github/workflows/audio.yml en public/audio/IDIOMA.

Uso:  python3 scripts/audio/merge_audio.py IDIOMA CARPETA_CON_LAS_PARTES
Cada parte es una carpeta con sus MP3, manifest.json y failed.json. Los MP3 se copian, el manifest se
suma al que ya hay y los fallos (textos sin audio limpio) se anotan en scripts/audio/failed-IDIOMA.json.
"""
import glob, json, os, shutil, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
lang, src = sys.argv[1], sys.argv[2]
OUT = os.path.join(ROOT, 'public/audio', lang)
FAILED = os.path.join(ROOT, f'scripts/audio/failed-{lang}.json')

parts = sorted(glob.glob(os.path.join(src, '**', 'manifest.json'), recursive=True))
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
json.dump(dict(sorted(manifest.items())), open(mpath, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
open(FAILED, 'w', encoding='utf-8').write(json.dumps(sorted(failed), ensure_ascii=False, indent=2) + '\n')  # formato que acepta prettier
print(f'{len(parts)} partes, {copied} MP3 copiados, {len(manifest)} en el manifest, {len(failed)} fallos')
