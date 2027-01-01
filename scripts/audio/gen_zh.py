#!/usr/bin/env python3
"""Genera el audio pregrabado del chino (Kokoro v1.1-zh, voces variadas) para los niveles HSK pedidos.

Versión 3 (dic 2026): el texto se convierte a fonemas con misaki (la misma preparación con la que se
entrenó Kokoro v1.1-zh): aplica los cambios de tono (不是 bú shì, 你好 ní hǎo, 一个 yí gè, 有点儿) y usa
el pinyin del curso para las palabras del vocabulario (银行 yín háng, 还 huán...). Antes se usaba el
léxico de sherpa-onnx, que lee cada carácter con su tono de diccionario y sonaba poco natural.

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
import onnxruntime as ort

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
CONTENT = os.path.join(ROOT, 'src/languages/zh/content')
OUT = os.path.join(ROOT, 'public/audio/zh')
HAN, LAT = re.compile(r'[一-鿿]'), re.compile(r'[A-Za-zÀ-ÿ]')
PITCH = {'F': 1.15, 'M': 0.85}
FEM, MAS = [20, 50], [60, 75, 90]  # ids de voz de Kokoro elegidas a oído (mujer: la 20 y, de respaldo, la 50)
LEAD, TAIL = 0.4, 0.5  # segundos de silencio antes y después: que no se corte el inicio
LONG = 60  # caracteres a partir de los cuales un texto se genera frase por frase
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
    # palabras sueltas fuera de la lista HSK (西班牙语, 英语...), con su nivel
    extra = f'{CONTENT}/vocab/extra.json'
    if os.path.exists(extra):
        strings([t for t in json.load(open(extra, encoding='utf-8')) if t.get('level') == f'HSK{level}'], texts)
    for f in sorted(glob.glob(f'{CONTENT}/units/h{level}-*.json')):
        d = json.load(open(f, encoding='utf-8'))
        strings(d, texts)
        for les in d.get('lessons', []):
            for ex in les.get('exercises', []) or []:
                for t in ex.get('turns', []) or []:
                    if t.get('s') in PITCH:
                        variants.add(f"{norm(t['text'])}|p{PITCH[t['s']]}")
    # caracteres que el curso enseña con varias lecturas (还 hái / huán): un audio por lectura, «还|rhuán»
    readings = {}
    for f in sorted(glob.glob(f'{CONTENT}/vocab/hsk*.json')):
        for t in json.load(open(f, encoding='utf-8')):
            if len(t['term']) == 1 and t.get('reading'):
                readings.setdefault(t['term'], set()).add(t['reading'].strip())
    for t in json.load(open(f'{CONTENT}/vocab/hsk{level}.json', encoding='utf-8')):
        if len(t['term']) == 1 and len(readings.get(t['term'], ())) > 1:
            variants.add(f"{t['term']}|r{t['reading'].strip()}")
    return texts, variants


def kid(key):
    # el prefijo cambia los nombres respecto a la versión anterior: así los celulares no reusan audios viejos
    # de la caché (un año). k3: fonemas con misaki y cambios de tono
    # k4 (dic. 2026): Camilo descartó las voces de mujer 15, 25 y 40; todo lo que no es un turno de diálogo se
    # regrabó solo con las de hombre (60, 75, 90) y los turnos de mujer con la 20 (respaldo: la 50). Los turnos de
    # hombre (|p0.85) conservan su nombre k3.
    return hashlib.sha1((('k3:' if key.endswith(f"|p{PITCH['M']}") else 'k4:') + key).encode('utf-8')).hexdigest()[:10]


def voice_order(key):
    """voces a probar, en orden: la fija del texto, las demás de su grupo y, al final, la primera a velocidad normal"""
    text, _, p = key.partition('|p')
    h = int(hashlib.sha1(text.encode('utf-8')).hexdigest()[:8], 16)
    pool = FEM if p == str(PITCH['F']) else MAS
    first = 0 if pool is FEM else h % len(pool)  # mujer: siempre la 20 primero
    order = [pool[(first + i) % len(pool)] for i in range(len(pool))][:3]
    return [(v, BASE_SPEED, '') for v in order] + [(order[0], 1.0, '')]


def rescue_order(key):
    """intentos extra para los que fallaron: más voces, 'texto。' y otras velocidades"""
    text, _, p = key.partition('|p')
    # lo que ninguna voz de hombre dice limpio se intenta con la 20 y la 50 antes de dejarlo sin audio
    pool = FEM if p == str(PITCH['F']) else MAS if p == str(PITCH['M']) else MAS + FEM
    out = [(v, BASE_SPEED, suf) for suf in ('', '。') for v in pool] + [(v, 1.0, '') for v in pool]
    return out[: (10 if len(text) == 1 else 15)]


def voice_for(key):
    text, _, p = key.partition('|p')
    h = int(hashlib.sha1(text.encode('utf-8')).hexdigest()[:8], 16)
    pool = FEM if p == str(PITCH['F']) else MAS
    return pool[0] if pool is FEM else pool[h % len(pool)]


def tone_of(reading):
    import unicodedata
    for ch in unicodedata.normalize('NFD', reading):
        if ch in '\u0304\u0301\u030c\u0300':
            return '\u0304\u0301\u030c\u0300'.index(ch) + 1
    return 5


class Audio:
    def __init__(self, samples, sample_rate):
        self.samples, self.sample_rate = samples, sample_rate


class Kokoro:
    """Kokoro v1.1-zh con los fonemas de misaki (en vez del léxico de sherpa-onnx)"""

    def __init__(self, d, threads):
        import logging
        import jieba
        from misaki import zh
        from pypinyin import load_phrases_dict, load_single_dict, pinyin
        jieba.setLogLevel(logging.ERROR)
        phrases, self.single = {}, {}
        # pinyin del curso: las palabras del vocabulario suenan como las enseña la app (polifónicos)
        for f in sorted(glob.glob(f'{CONTENT}/vocab/hsk*.json')):  # orden por nivel: gana el primero
            for t in json.load(open(f, encoding='utf-8')):
                w, r = t['term'], (t.get('reading') or '').split()
                if not re.fullmatch(r'[一-鿿]+', w) or len(r) != len(w):
                    continue
                if len(w) > 1:
                    phrases.setdefault(w, [[x] for x in r])
                    jieba.add_word(w)
                else:
                    self.single.setdefault(w, []).append((t.get('level') or 'HSK9', r[0]))
        for w, opts in self.single.items():
            low = min(lv for lv, _ in opts)
            cands = [x for lv, x in opts if lv == low]
            common = pinyin(w)[0][0]
            self.single[w] = common if common in cands else cands[0]
        load_phrases_dict(phrases)
        self._load_single, self._pinyin = load_single_dict, pinyin
        self.g2p = zh.ZHG2P(version='1.1')
        self.tok = {}
        for line in open(f'{d}/tokens.txt', encoding='utf-8'):
            a = line.rstrip('\n').rsplit(' ', 1)
            self.tok[a[0] or ' '] = int(a[1])
        self.voices = np.fromfile(f'{d}/voices.bin', dtype=np.float32).reshape(-1, 510, 1, 256)
        so = ort.SessionOptions()
        so.intra_op_num_threads = threads
        self.sess = ort.InferenceSession(f'{d}/model.onnx', so, providers=['CPUExecutionProvider'])

    def phonemes(self, text, reading=None):
        c = text.rstrip('。')
        if reading or c in self.single:  # palabra de un carácter: con la lectura que enseña el curso
            from pypinyin.constants import PINYIN_DICT
            old = PINYIN_DICT.get(ord(c))
            self._load_single({ord(c): reading or self.single[c]})
            try:
                ps = self.g2p(text)[0]
                # el ajuste de tonos trata 得, 地, 着... como partículas átonas: solas, con el tono de su lectura
                return re.sub(r'[1-5]', str(tone_of(reading or self.single[c])), ps, count=1)
            finally:
                if old is None: PINYIN_DICT.pop(ord(c), None)
                else: PINYIN_DICT[ord(c)] = old
        return self.g2p(text)[0]

    def generate(self, text, sid, speed, reading=None):
        return self.generate_ph(self.phonemes(text, reading), sid, speed)

    def generate_ph(self, ph, sid, speed):
        ids = [self.tok[ch] for ch in ph if ch in self.tok][:508]
        out = self.sess.run(None, {'tokens': np.array([[0] + ids + [0]], np.int64),
                                   'style': self.voices[sid, len(ids)].reshape(1, 256),
                                   'speed': np.array([speed], np.float32)})[0]
        return Audio(out.astype(np.float32), 24000)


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
    # --have DIR: los MP3 que ya están en DIR (p. ej. public/audio/zh) cuentan como hechos y no se copian
    have = opt(args, '--have')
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

        def plain(r):
            import unicodedata
            r = r.replace('ü', 'v').replace('Ü', 'v')
            return ''.join(ch for ch in unicodedata.normalize('NFD', r) if not unicodedata.combining(ch)).lower()

        from pypinyin import Style
        from pypinyin.contrib.tone_convert import to_tone3

        def tone3(t): return lazy_pinyin(t, style=Style.TONE3, neutral_tone_with_five=True)

        def mono(text, reading):
            """
            Palabras de un carácter: Kokoro casi siempre mete un sonido antes de una sílaba suelta («yī xuě»).
            Se generan versiones hasta que el reconocedor oiga, al final, la sílaba con su tono; se corta lo de
            antes y se comprueba que lo que queda sea solo esa sílaba con ese tono.
            """
            want = to_tone3(reading or tts.single.get(text) or lazy_pinyin(text, style=Style.TONE)[0], neutral_tone_with_five=True)
            base = tts.phonemes(text, reading).rstrip('.')
            sr = 24000
            pad = lambda x: np.concatenate([np.zeros(int(0.4 * sr), np.float32), x, np.zeros(int(0.5 * sr), np.float32)])
            for speed in (0.9, 0.8, 1.0):
                for suf in ('', '.', '!'):
                    for sid in MAS + FEM:
                        a = pad(tts.generate_ph(base + suf, sid, speed).samples)
                        st = rec.create_stream(); st.accept_waveform(sr, a); rec.decode_stream(st)
                        toks = [(t, ts) for t, ts in zip(st.result.tokens, st.result.timestamps) if re.fullmatch(r'[\u4e00-\u9fff]', t)]
                        if not toks or tone3(toks[-1][0])[0] != want: continue
                        cut = a[max(0, int((toks[-1][1] - 0.05) * sr)):]
                        nz = np.nonzero(np.abs(cut) > 0.02 * np.abs(cut).max())[0]
                        cut = cut[max(0, nz[0] - int(0.02 * sr)): nz[-1] + int(0.08 * sr)]
                        fade = min(len(cut), int(0.01 * sr)); cut[:fade] *= np.linspace(0, 1, fade, dtype=np.float32)
                        h = re.sub(r'[^\u4e00-\u9fff]', '', hear(pad(cut), sr))
                        if len(h) == 1 and tone3(h)[0] == want: return Audio(cut, sr)
            return None

        def clean(text, samples, sr, reading=None):
            heard = hear(samples, sr)
            if reading:  # el reconocedor escribe 还 aunque oiga huán: vale el carácter mismo o un homófono de la lectura
                return re.sub(r'[^一-鿿]', '', heard) == text or syl(heard) == [plain(reading)]
            # todas las sílabas, sin margen: antes las frases largas podían pasar con una sílaba de más o de menos
            return edits(syl(text), syl(heard)) == 0

    def pieces(text):
        """frases de un texto largo (corta en 。！？；… y, si aún queda larga, en las comas)"""
        out = []
        for s in re.findall(r'[^。！？；…]+[。！？；…”’」』）]*', text):
            if len(s) <= LONG: out.append(s); continue
            cur = ''
            for c in re.findall(r'[^，、：]+[，、：]?', s):
                if cur and len(cur) + len(c) > LONG: out.append(cur); cur = ''
                cur += c
            if cur: out.append(cur)
        return [x for x in out if HAN.search(x)]

    def long_gen(key, text):
        """
        Textos largos (pasajes y turnos largos de la escucha): el modelo corta lo que pasa de 508 fonemas y el
        reconocedor casi nunca acierta todas las sílabas de un párrafo. Se genera frase por frase con una misma
        voz, cada una verificada, y se unen con una pausa corta. Una frase vale si se oye entera; si ningún
        intento sale exacto, vale el mejor cuando falla en una sola sílaba (suele ser el reconocedor).
        """
        ps = pieces(text)
        if len(ps) < 2: return None
        sids = []
        for sid, _, _ in voice_order(key):
            if sid not in sids: sids.append(sid)
        for sid in sids:
            parts, ok = [], True
            for s in ps:
                best, bd = None, 99
                for speed, suf in ((BASE_SPEED, ''), (1.0, ''), (BASE_SPEED, '。'), (0.8, '')):
                    a = tts.generate(s + suf, sid=sid, speed=speed)
                    d = edits(syl(s), syl(hear(a.samples, a.sample_rate))) if rec else 0
                    if d < bd: best, bd = a, d
                    if d == 0: break
                if rec and bd > (1 if len(syl(s)) >= 8 else 0): ok = False; break
                parts.append(np.array(best.samples, np.float32))
            if ok:
                gap = np.zeros(int(0.28 * 24000), np.float32)
                joined = []
                for j, x in enumerate(parts):
                    if j: joined.append(gap)
                    joined.append(x)
                return Audio(np.concatenate(joined), 24000)
        return None

    CARRIERS = ['我说“{}”。', '这个字读“{}”。', '他写了一个“{}”。']

    def carrier(key, text):
        """
        Último recurso para sílabas y palabras cortas (1 a 4 caracteres) que ninguna voz dice limpias sueltas: el
        modelo pronuncia mal el tono de una sílaba aislada (鞋 se oye 写 o 谢), pero dentro de una frase lo dice
        bien. Se genera «我说“鞋”。», se comprueba la frase entera CON tonos y se recorta la palabra del final.
        """
        from pypinyin import Style
        han = re.sub(r'[^\u4e00-\u9fff]', '', text)
        if '|' in key or not 1 <= len(han) <= 4 or han != text: return None
        t3 = lambda t: lazy_pinyin(t, style=Style.TONE3, neutral_tone_with_five=True)
        sids = []
        for sid, _, _ in voice_order(key) + rescue_order(key):
            if sid not in sids: sids.append(sid)
        for sid in sids:
            for car in CARRIERS:
                for speed in (BASE_SPEED, 0.8):
                    full = re.sub(r'[^\u4e00-\u9fff]', '', car.format(han))
                    a = tts.generate(car.format(han), sid=sid, speed=speed)
                    sr = a.sample_rate
                    x = np.concatenate([np.zeros(int(0.4 * sr), np.float32), np.array(a.samples, np.float32), np.zeros(int(0.5 * sr), np.float32)])
                    st = rec.create_stream(); st.accept_waveform(sr, x); rec.decode_stream(st)
                    tk = [(t, ts) for t, ts in zip(st.result.tokens, st.result.timestamps) if re.fullmatch(r'[\u4e00-\u9fff]', t)]
                    if len(tk) != len(full) or t3(''.join(t for t, _ in tk)) != t3(full): continue
                    cut = x[max(0, int((tk[-len(han)][1] - 0.03) * sr)):].copy()
                    nz = np.nonzero(np.abs(cut) > 0.02 * np.abs(cut).max())[0]
                    if len(nz) == 0: continue
                    cut = cut[max(0, nz[0] - int(0.015 * sr)): nz[-1] + int(0.08 * sr)]
                    f = int(0.012 * sr); cut[:f] *= np.linspace(0, 1, f, dtype=np.float32)
                    if len(cut) < int(0.18 * sr) * len(han): continue  # recorte demasiado corto: se comió la palabra
                    return Audio(cut, sr)
        return None

    keys = set()
    for lv in levels:
        t, v = keys_for(lv); keys |= t | v
    if shard:  # reparto por posición en la lista ordenada: partes de tamaño parecido
        i, n = map(int, shard.split('/'))
        keys = {k for j, k in enumerate(sorted(keys)) if j % n == i}
    tts = Kokoro(f'{model}/kokoro-multi-lang-v1_1', threads)
    os.makedirs(OUT, exist_ok=True)
    mpath = f'{OUT}/manifest.json'
    manifest = json.load(open(mpath, encoding='utf-8')) if os.path.exists(mpath) else {}  # se suma a lo que ya hay
    todo = sorted(keys)
    done = lambda k: os.path.exists(f'{OUT}/{kid(k)}.mp3') or bool(have and os.path.exists(f'{have}/{kid(k)}.mp3'))
    if rescue:  # solo los que fallaron antes
        old = json.load(open(FAILED, encoding='utf-8')) if os.path.exists(FAILED) else {}
        todo = [k for k in todo if k in old] + [k for k in todo if done(k)]
    print(f'{len(todo)} claves, {sum(1 for k in todo if done(k))} ya hechas', flush=True)
    fpath = FAILED
    failed = json.load(open(fpath, encoding='utf-8')) if os.path.exists(fpath) else {}
    for i, key in enumerate(todo, 1):
        text, _, p = key.partition('|p')
        text, _, reading = text.partition('|r')
        mp3 = f'{OUT}/{kid(key)}.mp3'
        if done(key):
            manifest[key] = kid(key)
            continue
        is_long = not reading and len(text) > LONG
        if key in failed and not rescue and not is_long: continue
        chosen = long_gen(key, text) if is_long else None
        for sid, speed, suf in (rescue_order(key) if (rec and rescue) else voice_order(key) if rec else [(voice_for(key), BASE_SPEED, '')]):
            if is_long: break  # los largos solo por frases (enteros, el modelo los corta)
            a = tts.generate(text + suf, sid=sid, speed=speed, reading=reading or None)
            if chosen is None: chosen = a  # por si ninguna sale limpia, no se usa (se omite), pero se conserva el 1.º
            if rec is None or clean(text, a.samples, a.sample_rate, reading or None):
                chosen = a
                break
        else:
            # el recorte de sílabas sueltas es caro: solo en la pasada de rescate
            chosen = mono(text, reading or None) if rec and rescue and len(text) == 1 else None
            if chosen is None and rescue and rec and not is_long:
                chosen = carrier(key, text)
            if chosen is None:
                failed[key] = True
                json.dump(failed, open(fpath, 'w', encoding='utf-8'), ensure_ascii=False)
                continue
        if chosen is None:  # texto largo sin ninguna voz que lo diga entero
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
