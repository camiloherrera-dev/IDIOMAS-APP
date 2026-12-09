#!/usr/bin/env python3
"""Genera el audio pregrabado del chino (MeloTTS, voz A) para los niveles HSK pedidos.

Uso:  python3 -I scripts/audio/gen_zh.py MODELO_DIR 2 [3 4 ...]
  MODELO_DIR: carpeta que contiene vits-melo-tts-zh_en/ (modelo de sherpa-onnx, licencia MIT)
Salida: public/audio/zh/<id>.mp3 y public/audio/zh/manifest.json  { "texto": "id", "texto|p0.85": "id" }
Es reanudable: salta los MP3 que ya existen. El id es sha1(clave)[:10].
Las voces graves/agudas de los diálogos (pitch ≠ 1) se hacen cambiando el tono con ffmpeg.
"""
import glob, hashlib, json, os, re, subprocess, sys, tempfile
import sherpa_onnx, soundfile as sf

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
CONTENT = os.path.join(ROOT, 'src/languages/zh/content')
OUT = os.path.join(ROOT, 'public/audio/zh')
HAN, LAT = re.compile(r'[一-鿿]'), re.compile(r'[A-Za-zÀ-ÿ]')
PITCH = {'F': 1.15, 'M': 0.85}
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


def kid(key): return hashlib.sha1(key.encode('utf-8')).hexdigest()[:10]


def main():
    model, levels = sys.argv[1], sys.argv[2:]
    keys = set()
    for lv in levels:
        t, v = keys_for(lv); keys |= t | v
    d = f'{model}/vits-melo-tts-zh_en'
    tts = sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(
        model=sherpa_onnx.OfflineTtsModelConfig(
            vits=sherpa_onnx.OfflineTtsVitsModelConfig(model=f'{d}/model.onnx', lexicon=f'{d}/lexicon.txt', tokens=f'{d}/tokens.txt', dict_dir=f'{d}/dict'),
            num_threads=2),
        rule_fsts=f'{d}/date.fst,{d}/number.fst'))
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
        a = tts.generate(text, sid=0, speed=BASE_SPEED)
        with tempfile.TemporaryDirectory() as tmp:
            w = f'{tmp}/a.wav'; sf.write(w, a.samples, a.sample_rate)
            # 0,12 s de silencio delante y 0,25 s detrás: que no se corten las palabras sueltas
            flt = ['adelay=120|120', 'apad=pad_dur=0.25']
            if p:
                r = float(p)
                flt = [f'asetrate={a.sample_rate}*{r}', f'aresample={a.sample_rate}', f'atempo={1/r:.4f}'] + flt
            subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', w, '-af', ','.join(flt), '-ac', '1', '-b:a', '32k', mp3], check=True)
        if i % 50 == 0:
            json.dump(manifest, open(mpath, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
            print(f'{i}/{len(todo)}', flush=True)
    json.dump(manifest, open(mpath, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    keep = {f'{v}.mp3' for v in manifest.values()}
    for f in os.listdir(OUT):  # borra los audios que ya no están en la lista
        if f.endswith('.mp3') and f not in keep: os.remove(f'{OUT}/{f}')
    print('listo', len(manifest), 'entradas', flush=True)


main()
