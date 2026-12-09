#!/usr/bin/env python3
"""Genera el audio pregrabado del chino (Kokoro v1.1-zh, voces variadas) para los niveles HSK pedidos.

Uso:  python3 -I scripts/audio/gen_zh.py MODELO_DIR [--check ASR_DIR] [opciones] 2 [3 4 ...]
Opciones: --out DIR (por defecto public/audio/zh), --shard I/N (solo la parte I de N, para repartir el
trabajo), --failed ARCHIVO (lista de fallos), --rescue (más intentos solo para los fallidos), --prune
(borra los MP3 que ya no están en el manifest; solo si se generaron todos los niveles).
En GitHub Actions lo corre .github/workflows/audio-zh.yml y scripts/audio/merge_zh.py une las partes.
  MODELO_DIR: carpeta que contiene kokoro-multi-lang-v1_1/ (modelo de sherpa-onnx, licencia Apache-2.0)
Salida: public/audio/zh/<id>.mp3 y public/audio/zh/manifest.json  { "texto": "id", "texto|p0.85": "id" }
Con --check ASR_DIR (modelo SenseVoice de sherpa-onnx) cada audio se transcribe y se compara por pinyin
sin tonos con el texto; si trae sílabas de más o de menos se reintenta con otra voz y, si ninguna sale
limpia, se omite del manifest (la app usa entonces la voz del navegador).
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
    # 'k2:' cambia los nombres respecto a la voz anterior: así los celulares no reusan audios viejos de la caché
    return hashlib.sha1(('k1:' + key).encode('utf-8')).hexdigest()[:10]


def voice_order(key):
    """voces a probar, en orden: la fija del texto, las demás de su grupo y, al final, la primera a velocidad normal"""
    text, _, p = key.partition('|p')
    h = int(hashlib.sha1(text.encode('utf-8')).hexdigest()[:8], 16)
    pool = FEM if p == str(PITCH['F']) else MAS if p == str(PITCH['M']) else FEM + MAS
    first = h % len(pool)
    order = [pool[(first + i) % len(pool)] for i in range(len(pool))][:3]
    return [(v, BASE_SPEED, '') for v in order] + [(order[0], 1.0, '')]


def rescue_order(key):
    """intentos extra para los que fallaron: más voces, 'texto。' y otras velocidades"""
    text, _, p = key.partition('|p')
    pool = (FEM + [4, 9]) if p == str(PITCH['F']) else MAS if p == str(PITCH['M']) else FEM + MAS + [4, 9]
    out = [(v, BASE_SPEED, suf) for suf in ('', '。') for v in pool] + [(v, 1.0, '') for v in pool[:3]]
    return out[: (6 if len(text) == 1 else 12)]


def voice_for(key):
    text, _, p = key.partition('|p')
    h = int(hashlib.sha1(text.encode('utf-8')).hexdigest()[:8], 16)
    pool = FEM if p == str(PITCH['F']) else MAS if p == str(PITCH['M']) else FEM + MAS
    return pool[h % len(pool)]


def opt(args, name, default=None):
    """quita `name VALOR` de args y devuelve VALOR (o default)"""
    if name not in args: return default
    i = args.index(name)
    v = args[i + 1]
    del args[i:i + 2]
    return v


def main():
    global OUT
    args = sys.argv[1:]
    model = args.pop(0)
    OUT = os.path.abspath(opt(args, '--out', OUT))
    shard = opt(args, '--shard')
    FAILED = opt(args, '--failed', '/tmp/gen_failed.json')
    prune = '--prune' in args
    if prune: args.remove('--prune')
    threads = min(4, os.cpu_count() or 2)
    asr_dir = args.pop(args.index('--check') + 1) if '--check' in args else None
    if '--check' in args: args.remove('--check')
    rescue = '--rescue' in args
    if rescue: args.remove('--rescue')
    levels = args
    rec = None
    if asr_dir:
        from pypinyin import lazy_pinyin
        rec = sherpa_onnx.OfflineRecognizer.from_sense_voice(model=f'{asr_dir}/model.int8.onnx', tokens=f'{asr_dir}/tokens.txt', language='zh', use_itn=False, num_threads=threads)

        def hear(samples, sr):
            st = rec.create_stream(); st.accept_waveform(sr, np.array(samples, dtype=np.float32)); rec.decode_stream(st)
            return re.sub(r'<\|.*?\|>', '', st.result.text)

        def syl(t): return lazy_pinyin(re.sub(r'[^\u4e00-\u9fff]', '', t).replace('儿', ''))

        def edits(a, b):
            d = list(range(len(b) + 1))
            for i, x in enumerate(a, 1):
                prev, d[0] = d[0], i
                for j, y in enumerate(b, 1):
                    prev, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, prev + (x != y))
            return d[-1]

        def clean(text, samples, sr):
            want = syl(text)
            return edits(want, syl(hear(samples, sr))) <= (0 if len(want) <= 8 else 1)

    keys = set()
    for lv in levels:
        t, v = keys_for(lv); keys |= t | v
    if shard:  # reparto por posición en la lista ordenada: partes de tamaño parecido
        i, n = map(int, shard.split('/'))
        keys = {k for j, k in enumerate(sorted(keys)) if j % n == i}
    d = f'{model}/kokoro-multi-lang-v1_1'
    tts = sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(
        model=sherpa_onnx.OfflineTtsModelConfig(
            kokoro=sherpa_onnx.OfflineTtsKokoroModelConfig(model=f'{d}/model.onnx', voices=f'{d}/voices.bin', tokens=f'{d}/tokens.txt',
                                                           data_dir=f'{d}/espeak-ng-data', dict_dir=f'{d}/dict',
                                                           lexicon=f'{d}/lexicon-us-en.txt,{d}/lexicon-zh.txt'),
            num_threads=threads),
        rule_fsts=f'{d}/date-zh.fst,{d}/number-zh.fst'))
    os.makedirs(OUT, exist_ok=True)
    mpath = f'{OUT}/manifest.json'
    manifest = json.load(open(mpath, encoding='utf-8')) if os.path.exists(mpath) else {}  # se suma a lo que ya hay
    todo = sorted(keys)
    if rescue:  # solo los que fallaron antes
        old = json.load(open(FAILED, encoding='utf-8')) if os.path.exists(FAILED) else {}
        todo = [k for k in todo if k in old] + [k for k in todo if os.path.exists(f'{OUT}/{kid(k)}.mp3')]
    print(f'{len(todo)} claves, {sum(1 for k in todo if os.path.exists(f"{OUT}/{kid(k)}.mp3"))} ya hechas', flush=True)
    fpath = FAILED
    failed = json.load(open(fpath, encoding='utf-8')) if os.path.exists(fpath) else {}
    for i, key in enumerate(todo, 1):
        text, _, p = key.partition('|p')
        mp3 = f'{OUT}/{kid(key)}.mp3'
        if os.path.exists(mp3):
            manifest[key] = kid(key)
            continue
        if key in failed and not rescue: continue
        chosen = None
        for sid, speed, suf in (rescue_order(key) if (rec and rescue) else voice_order(key) if rec else [(voice_for(key), BASE_SPEED, '')]):
            a = tts.generate(text + suf, sid=sid, speed=speed)
            if chosen is None: chosen = a  # por si ninguna sale limpia, no se usa (se omite), pero se conserva el 1.º
            if rec is None or clean(text, a.samples, a.sample_rate):
                chosen = a
                break
        else:
            failed[key] = True
            json.dump(failed, open(fpath, 'w', encoding='utf-8'), ensure_ascii=False)
            continue
        a = chosen
        manifest[key] = kid(key)
        failed.pop(key, None)
        json.dump(failed, open(fpath, 'w', encoding='utf-8'), ensure_ascii=False)
        sr = a.sample_rate
        pcm = np.concatenate([np.zeros(int(LEAD * sr), np.float32), np.array(a.samples, np.float32), np.zeros(int(TAIL * sr), np.float32)])
        with tempfile.TemporaryDirectory() as tmp:
            w = f'{tmp}/a.wav'; sf.write(w, pcm, sr)
            subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', w, '-ac', '1', '-b:a', '32k', mp3], check=True)
        if i % 50 == 0:
            json.dump(manifest, open(mpath, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
            print(f'{i}/{len(todo)}', flush=True)
    json.dump(manifest, open(mpath, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    if prune:
        keep = {f'{v}.mp3' for v in manifest.values()}
        for f in os.listdir(OUT):  # borra los audios que ya no están en la lista
            if f.endswith('.mp3') and f not in keep: os.remove(f'{OUT}/{f}')
    print('listo', len(manifest), 'entradas;', len(failed), 'omitidas (fallan la verificación)', flush=True)


main()
