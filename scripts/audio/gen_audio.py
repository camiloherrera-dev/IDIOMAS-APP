#!/usr/bin/env python3
"""Genera el audio pregrabado de un idioma con alfabeto latino (alemán; luego portugués) con voces de Piper.

Uso:  python3 -I scripts/audio/gen_audio.py IDIOMA MODELOS_DIR [--check WHISPER_DIR] [opciones] a1 [a2 ...]
Opciones: --out DIR (por defecto public/audio/IDIOMA), --shard I/N (solo la parte I de N), --failed ARCHIVO
(lista de fallos), --rescue (más intentos solo para los fallidos), --list (solo cuenta los textos, sin generar).
En GitHub Actions lo corre .github/workflows/audio.yml y scripts/audio/merge_audio.py une las partes.

  MODELOS_DIR: carpeta con las voces de sherpa-onnx (vits-piper-de_DE-<voz>/), según scripts/audio/voices-IDIOMA.json
Salida: public/audio/IDIOMA/<id>.mp3 y manifest.json  { "texto": "id", "texto|p1.15": "id" }
La clave es el texto tal como lo pide la app, sin corchetes y con los espacios normalizados (igual que
clipUrl en src/core/audio). En los diálogos, el hablante F (|p1.15) usa una voz de mujer y M (|p0.85) una de hombre.

Con --check (Whisper multilingüe de sherpa-onnx) cada audio se transcribe y se compara con el texto por letras,
sin mayúsculas, puntuación, espacios ni diéresis, y con los números en palabras. Si no coincide se reintenta con
otra voz; si ninguna sale limpia se omite (la app usa entonces la voz del navegador para ese texto).
Es reanudable: salta los MP3 que ya existen.

El chino sigue con scripts/audio/gen_zh.py (verificación por pinyin y su propio modelo de voz).
"""
import glob, hashlib, json, os, re, subprocess, sys, tempfile, unicodedata
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PITCH = {'F': 1.15, 'M': 0.85}
LEAD, TAIL = 0.4, 0.5  # segundos de silencio antes y después: que no se corte el inicio
BASE_SPEED = 0.9  # el reproductor usa rate/0.9 como velocidad de reproducción
VERSION = 'v1'  # cambiarlo (p. ej. al cambiar de voces) da nombres nuevos: los celulares bajan los audios nuevos


def norm(t):
    """la clave del texto, igual que clipUrl en el cliente para los idiomas con espacios"""
    return re.sub(r'\s+', ' ', re.sub(r'[\[\]]', '', t)).strip()


# ---------------------------------------------------------------- textos que la app lee en voz alta

def keys_for(lang, level):
    """textos del nivel que la app puede leer: palabras, ejemplos, frases, diálogos y soluciones"""
    content = f'{ROOT}/src/languages/{lang}/content'
    plain, voiced = set(), set()
    if level == 'extra':
        # lo que la app lee fuera de las unidades (guías, tablas, palabras de las lecturas, ejercicios armados en
        # la app): lo junta tests/audio-coverage-de.test.tsx con WRITE_SPEAKABLES=1
        for t in json.load(open(f'{ROOT}/scripts/audio/extra-{lang}.json', encoding='utf-8')): plain.add(norm(t))
        return plain, voiced

    def add(t):
        if isinstance(t, str) and t.strip(): plain.add(norm(t))

    for term in json.load(open(f'{content}/vocab/{level}.json', encoding='utf-8')):
        add(term['term'])
        for ex in term.get('examples', []): add(ex.get('text'))
    for f in sorted(glob.glob(f'{content}/units/{level}-*.json')):
        for les in json.load(open(f, encoding='utf-8')).get('lessons', []):
            for s in les.get('sentences', []) or []: add(s.get('text'))
            for ex in les.get('exercises', []) or []:
                t = ex.get('type')
                if t == 'dialogue':
                    for turn in ex.get('turns', []):
                        if turn.get('s') in PITCH: voiced.add(f"{norm(turn['text'])}|p{PITCH[turn['s']]}")
                        else: add(turn.get('text'))
                    add(ex.get('question'))
                elif t == 'listen-choose': add(ex.get('audioText'))
                elif t == 'multiple-choice':
                    if ex.get('speakPrompt'): add(ex.get('prompt'))
                    add(ex.get('reveal'))
                elif t == 'match-pairs':
                    for p in ex.get('pairs', []): add(p[0])
                elif t == 'de-gap' and ex.get('answers'):
                    add(ex['sentence'].replace('___', ex['answers'][0]))
                elif t == 'translate-write':
                    add(ex['answers'][0] if ex.get('direction') == 'to-target' and ex.get('answers') else ex.get('prompt'))
                elif t == 'word-order': add(ex.get('audioText') or ' '.join(ex.get('words', [])))
                elif t == 'compose': add(ex.get('model'))
    return plain, voiced


# ---------------------------------------------------------------- voces

# variantes del muestreo de Piper (noise_scale, noise_scale_w): cada una pronuncia un poco distinto
NOISE = [(0.667, 0.8), (0.8, 1.0), (0.333, 0.5)]


def load_voices(lang):
    """voces principales de mujer y de hombre, y las de respaldo (solo para rescatar lo que las principales no dicen bien)"""
    cfg = json.load(open(f'{ROOT}/scripts/audio/voices-{lang}.json', encoding='utf-8'))
    tup = lambda k: [tuple(v) for v in cfg.get(k, [])]
    return tup('female'), tup('male'), tup('female_backup'), tup('male_backup')


def pool_for(key, fem, mas):
    _, _, p = key.partition('|p')
    return fem if p == str(PITCH['F']) else mas if p == str(PITCH['M']) else mas + fem


def voice_order(key, fem, mas, fem_b=(), mas_b=(), rescue=False):
    """intentos (voz, velocidad, ruido) en orden: la voz fija del texto (por su hash) y las demás de su grupo;
    al rescatar, más velocidades y variantes de ruido y, al final, las voces de respaldo del grupo"""
    text, _, p = key.partition('|p')
    # siempre la primera voz del grupo (la de mejor calidad) y las demás solo si esa no pasa la verificación:
    # así cada personaje de un diálogo suena siempre igual y las palabras y frases sueltas van con thorsten-high
    order = list(pool_for(key, fem, mas))
    if not rescue: return [(v, BASE_SPEED, NOISE[0]) for v in order[:3]]
    backup = list(fem_b) if p == str(PITCH['F']) else list(mas_b) if p == str(PITCH['M']) else list(fem_b) + list(mas_b)
    main = [(v, s, n) for n in NOISE for s in (BASE_SPEED, 1.0) for v in order]
    return main + [(v, s, n) for n in NOISE[:2] for s in (BASE_SPEED, 1.0) for v in backup]


def kid(lang, key):
    return hashlib.sha1(f'{VERSION}:{lang}:{key}'.encode('utf-8')).hexdigest()[:10]


# ---------------------------------------------------------------- verificación

def number_words(t, lang):
    from num2words import num2words
    def rep(m):
        a, _, b = m.group(0).replace('.', '').partition(',')
        w = num2words(int(a), lang=lang)
        return w + (' komma ' + ' '.join(num2words(int(d), lang=lang) for d in b) if b else '')
    return re.sub(r'\d[\d.]*(,\d+)?', rep, t)


def letters(t, lang):
    t = t.lower().replace('%', ' prozent ').replace('€', ' euro ')
    t = re.sub(r'\b(\d{1,2})[:.](\d{2})(\s*uhr)?', r'\1 uhr \2', t)  # 8:15 Uhr y 8.15 Uhr = acht Uhr fünfzehn
    t = number_words(t, lang).replace('ß', 'ss')  # después de los números: «dreißig» también lleva ß
    # Whisper escribe 100 y 1000 en cifras: «einhundert» y «hundert» son lo mismo
    t = re.sub(r'\bein(hundert|tausend)', r'\1', t)
    t = unicodedata.normalize('NFD', t)
    return ''.join(c for c in t if c.isalnum() and not unicodedata.combining(c))


def edits(a, b):
    d = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        prev, d[0] = d[0], i
        for j, y in enumerate(b, 1):
            prev, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, prev + (x != y))
    return d[-1]


def allowed(n):
    """letras de diferencia toleradas: ninguna en textos cortos, pocas en frases largas"""
    return 0 if n <= 8 else 1 if n <= 25 else n // 20


# ---------------------------------------------------------------- principal

def opt(args, name, default=None):
    if name not in args: return default
    i = args.index(name)
    v = args[i + 1]
    del args[i:i + 2]
    return v


def flag(args, name):
    if name in args:
        args.remove(name)
        return True
    return False


def main():
    args = sys.argv[1:]
    lang, models = args.pop(0), args.pop(0)
    out = os.path.abspath(opt(args, '--out', f'{ROOT}/public/audio/{lang}'))
    shard = opt(args, '--shard')
    failed_path = opt(args, '--failed', f'/tmp/gen_failed_{lang}.json')
    asr_dir = opt(args, '--check')
    rescue, only_list = flag(args, '--rescue'), flag(args, '--list')
    levels = args

    keys = set()
    for lv in levels:
        p, v = keys_for(lang, lv)
        keys |= p | v
    if shard:
        i, n = map(int, shard.split('/'))
        keys = {k for j, k in enumerate(sorted(keys)) if j % n == i}
    if only_list:
        chars = sum(len(k.partition('|p')[0]) for k in keys)
        print(f'{len(keys)} textos, {chars} caracteres')
        return

    import sherpa_onnx, soundfile as sf
    threads = min(4, os.cpu_count() or 2)
    fem, mas, fem_b, mas_b = load_voices(lang)
    engines = {}

    def tts_for(name, noise):
        if (name, noise) not in engines:
            d = glob.glob(f'{models}/vits-piper-*-{name}')[0]
            onnx = glob.glob(f'{d}/*.onnx')[0]
            engines[name, noise] = sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(
                vits=sherpa_onnx.OfflineTtsVitsModelConfig(model=onnx, tokens=f'{d}/tokens.txt', data_dir=f'{d}/espeak-ng-data',
                                                           noise_scale=noise[0], noise_scale_w=noise[1]),
                num_threads=threads)))
        return engines[name, noise]

    clean = None
    if asr_dir:
        n = os.path.basename(asr_dir.rstrip('/')).rsplit('whisper-', 1)[1]
        rec = sherpa_onnx.OfflineRecognizer.from_whisper(
            encoder=f'{asr_dir}/{n}-encoder.int8.onnx', decoder=f'{asr_dir}/{n}-decoder.int8.onnx',
            tokens=f'{asr_dir}/{n}-tokens.txt', language=lang, task='transcribe', num_threads=threads)

        def hear(samples, sr):
            st = rec.create_stream(); st.accept_waveform(sr, np.array(samples, dtype=np.float32)); rec.decode_stream(st)
            return st.result.text

        def clean(text, samples, sr):
            want = letters(text, lang)
            return edits(want, letters(hear(samples, sr), lang)) <= allowed(len(want))

    os.makedirs(out, exist_ok=True)
    mpath = f'{out}/manifest.json'
    manifest = json.load(open(mpath, encoding='utf-8')) if os.path.exists(mpath) else {}
    failed = json.load(open(failed_path, encoding='utf-8')) if os.path.exists(failed_path) else {}
    todo = sorted(keys)
    if rescue: todo = [k for k in todo if k in failed]
    print(f'{len(todo)} textos, {sum(1 for k in todo if os.path.exists(f"{out}/{kid(lang, k)}.mp3"))} ya hechos', flush=True)
    for i, key in enumerate(todo, 1):
        text = key.partition('|p')[0]
        mp3 = f'{out}/{kid(lang, key)}.mp3'
        if os.path.exists(mp3):
            manifest[key] = kid(lang, key)
            continue
        if key in failed and not rescue: continue
        chosen = None
        for (name, sid), speed, noise in voice_order(key, fem, mas, fem_b, mas_b, rescue):
            a = tts_for(name, noise).generate(text.replace('→', ','), sid=sid, speed=speed)
            if not len(a.samples): continue
            sr = a.sample_rate
            # se verifica el audio final, con su silencio: sin él, Whisper se equivoca más en palabras sueltas
            pcm = np.concatenate([np.zeros(int(LEAD * sr), np.float32), np.array(a.samples, np.float32), np.zeros(int(TAIL * sr), np.float32)])
            if clean is None or clean(text, pcm, sr):
                chosen = pcm
                break
        if chosen is None:
            failed[key] = True
            json.dump(failed, open(failed_path, 'w', encoding='utf-8'), ensure_ascii=False)
            continue
        failed.pop(key, None)
        pcm = chosen
        with tempfile.TemporaryDirectory() as tmp:
            w = f'{tmp}/a.wav'; sf.write(w, pcm, sr)
            # 22 kHz y 40 kbps: las voces de Piper llegan hasta 22 kHz; con 32 kbps se oían artefactos
            subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', w, '-ac', '1', '-ar', '22050', '-b:a', '40k', mp3], check=True)
        manifest[key] = kid(lang, key)
        if i % 50 == 0:
            json.dump(manifest, open(mpath, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
            json.dump(failed, open(failed_path, 'w', encoding='utf-8'), ensure_ascii=False)
            print(f'{i}/{len(todo)}', flush=True)
    json.dump(manifest, open(mpath, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    json.dump(failed, open(failed_path, 'w', encoding='utf-8'), ensure_ascii=False)
    print('listo', len(manifest), 'entradas;', len(failed), 'omitidas (fallan la verificación)', flush=True)


main()
