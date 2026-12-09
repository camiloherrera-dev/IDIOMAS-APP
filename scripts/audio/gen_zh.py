#!/usr/bin/env python3
"""Genera el audio pregrabado del chino (Kokoro v1.1-zh, voces variadas) para los niveles HSK pedidos.

Uso:  python3 -I scripts/audio/gen_zh.py MODELO_DIR 2 [3 4 ...]
  MODELO_DIR: carpeta que contiene kokoro-multi-lang-v1_1/ (modelo de sherpa-onnx, licencia Apache-2.0)
Salida: public/audio/zh/<id>.mp3 y public/audio/zh/manifest.json  { "texto": "id", "texto|p0.85": "id" }
Es reanudable: salta los MP3 que ya existen. El id es sha1(clave)[:10].
Voces: cada texto usa siempre la misma (según su hash), así una palabra suena igual cada vez pero
el conjunto varía. En los diálogos, el hablante F (|p1.15) usa una voz femenina y el M (|p0.85) una masculina.
"""
import glob, hashlib, json, os, re, subprocess, sys, tempfile
import numpy as np
import sherpa_onnx, soundfile as sf

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
CONTENT = os.path.join(ROOT, 'src/languages/zh/content')
OUT = os.path.join(ROOT, 'public/audio/zh')
HAN, LAT = re.compile(r'[一-鿿]'), re.compile(r'[A-Za-zÀ-ÿ]')
PITCH = {'F': 1.15, 'M': 0.85}
FEM, MAS = [15, 25, 40], [60, 75, 90]  # ids de voz de Kokoro elegidas a oído
LEAD, TAIL = 0.4, 0.5  # segundos de silencio antes y después: que no se corte el inicio
BASE_SPEED = 0.9  # el reproductor usa rate/0.9 como velocidad de reproducción


def norm(t):
    """igual que el cliente: en chino los espacios y corchetes de las frases marcadas no se leen"""
    return re.sub(r'[\s\[\]]+', '', t)


def strings(o, out):
    if isinstance(o, str):
        if HAN.search(o) and not LAT.search(o):
            out.add(norm(o))
    elif isinstance(o, list):
        for x in o: strings(x, out)
    elif isinstance(o, dict):
        for v in o.values(): strings(v, out)


def keys_for(level):
    texts, variants = set(), set()
    strings(json.load(open(f'{CONTENT}/vocab/hsk{level}.json', encoding='utf-8')), texts)
    for f in sorted(glob.glob(f'{CONTENT}/units/h{level}-*.json')):
        d = json.load(open(f, encoding='utf-8'))
        strings(d, texts)
        for les in d.get('lessons', []):
            for ex in les.get('exercises', []) or []:
                for t in ex.get('turns', []) or []:
                    if t.get('s') in PITCH:
                        variants.add(f"{norm(t['text'])}|p{PITCH[t['s']]}")
    return texts, variants


def kid(key):
    # 'k1:' cambia los nombres respecto a la voz anterior: así los celulares no reusan audios viejos de la caché
    return hashlib.sha1(('k1:' + key).encode('utf-8')).hexdigest()[:10]


def voice_for(key):
    text, _, p = key.partition('|p')
    h = int(hashlib.sha1(text.encode('utf-8')).hexdigest()[:8], 16)
    pool = FEM if p == str(PITCH['F']) else MAS if p == str(PITCH['M']) else FEM + MAS
    return pool[h % len(pool)]


def main():
    model, levels = sys.argv[1], sys.argv[2:]
    keys = set()
    for lv in levels:
        t, v = keys_for(lv); keys |= t | v
    d = f'{model}/kokoro-multi-lang-v1_1'
    tts = sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(
        model=sherpa_onnx.OfflineTtsModelConfig(
            kokoro=sherpa_onnx.OfflineTtsKokoroModelConfig(model=f'{d}/model.onnx', voices=f'{d}/voices.bin', tokens=f'{d}/tokens.txt',
                                                           data_dir=f'{d}/espeak-ng-data', dict_dir=f'{d}/dict',
                                                           lexicon=f'{d}/lexicon-us-en.txt,{d}/lexicon-zh.txt'),
            num_threads=2),
        rule_fsts=f'{d}/date-zh.fst,{d}/number-zh.fst'))
    os.makedirs(OUT, exist_ok=True)
    mpath = f'{OUT}/manifest.json'
    manifest = {}
    todo = sorted(keys)
    print(f'{len(todo)} claves, {sum(1 for k in todo if os.path.exists(f"{OUT}/{kid(k)}.mp3"))} ya hechas', flush=True)
    for i, key in enumerate(todo, 1):
        text, _, p = key.partition('|p')
        mp3 = f'{OUT}/{kid(key)}.mp3'
        manifest[key] = kid(key)
        if os.path.exists(mp3): continue
        a = tts.generate(text, sid=voice_for(key), speed=BASE_SPEED)
        sr = a.sample_rate
        pcm = np.concatenate([np.zeros(int(LEAD * sr), np.float32), np.array(a.samples, np.float32), np.zeros(int(TAIL * sr), np.float32)])
        with tempfile.TemporaryDirectory() as tmp:
            w = f'{tmp}/a.wav'; sf.write(w, pcm, sr)
            subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', w, '-ac', '1', '-b:a', '32k', mp3], check=True)
        if i % 50 == 0:
            json.dump(manifest, open(mpath, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
            print(f'{i}/{len(todo)}', flush=True)
    json.dump(manifest, open(mpath, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    keep = {f'{v}.mp3' for v in manifest.values()}
    for f in os.listdir(OUT):  # borra los audios que ya no están en la lista
        if f.endswith('.mp3') and f not in keep: os.remove(f'{OUT}/{f}')
    print('listo', len(manifest), 'entradas', flush=True)


main()
