#!/usr/bin/env python3
"""Audio de la unidad de pronunciación: palabras que solo cambian en un sonido (avó / avô, país / pais).

gen_audio.py no sirve para ellas: compara sin tildes y da por igual las dos. Aquí se hacen varias versiones de cada
palabra (dicha dentro de una frase y recortada, a varias velocidades) y se mide si se distingue de su pareja:
  1. Whisper en elección forzada: cuánto más probable es «avó» que «avô» con cada audio. Se compara entre las dos
     palabras y no contra cero, porque Whisper prefiere siempre la más frecuente.
  2. Parecido acústico (MFCC y DTW): cada versión tiene que parecerse más a otra versión de su palabra que a esa misma
     versión de la pareja. Es el porcentaje de aciertos; 50 % sería azar.
Las palabras sin pareja se verifican transcribiéndolas. En inglés las de «fuerza» solo se comprueba que se entiendan: la sílaba fuerte la decide la voz y se revisa de oído.

Uso:  python3 -I scripts/audio/gen_pares_en.py IDIOMA MODELOS_DIR [--solo palabra,palabra] [--prueba] [--cache DIR]
  MODELOS_DIR: kokoro-multi-lang-v1_0/ y sherpa-onnx-whisper-small/ (los mismos de .github/workflows/audio-en.yml)
  --prueba     solo mide: no escribe MP3 ni manifest
Lee src/languages/IDIOMA/content/units/a1-u00.json. Escribe los MP3, el manifest y scripts/audio/pares-IDIOMA.json
(las palabras hechas aquí: gen_audio.py no las vuelve a generar). Dependencias: numpy onnxruntime soundfile
phonemizer-fork espeakng-loader, y ffmpeg.
Con otra voz (Piper) basta agregar su motor en Voice y su frase portadora en CARRIER.
"""
import base64, hashlib, itertools, json, multiprocessing, os, pickle, re, subprocess, sys, tempfile, unicodedata
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
VERSION = 'pares-v4'
LEAD, TAIL = 0.4, 0.5
SPEEDS = (0.8, 0.7)          # algo más lentas que el curso (0.9): en medio de una frase la palabra sale corta
# frases en las que se dice la palabra; las que la llevan en medio evitan el final alargado de la voz
CARRIER = {'en': [('I say: ', ', please.'), ('I say: ', '. That is all.'), ('Now listen: ', '.')]}
PROBE = {'en': ('I say', 'that')}
ESPEAK = {'en': 'en-us'}
MARGIN = 1.0                      # logaritmo de verosimilitud que separa a las dos palabras
CLEAR = 5.0                       # con este margen basta Whisper: en «chá / já» solo cambia el arranque y el parecido global no lo nota
HITS = 0.8                        # aciertos mínimos del parecido acústico


# ---------------------------------------------------------------- voz
class Voice:
    """Kokoro sin intermediarios (ONNX). Suelta, una palabra sale mal («tapa» suena «sapo», «pau» suena «paus»): el modelo
    está hecho para frases. Aquí la palabra se dice dentro de una frase y se corta con las duraciones que da el modelo."""

    def __init__(self, lang, models):
        import onnxruntime as ort
        import espeakng_loader
        from phonemizer import phonemize
        from phonemizer.backend.espeak.wrapper import EspeakWrapper
        EspeakWrapper.set_library(espeakng_loader.get_library_path()); EspeakWrapper.set_data_path(espeakng_loader.get_data_path())
        cfg = json.load(open(f'{ROOT}/scripts/audio/voices-{lang}.json', encoding='utf-8'))
        if cfg.get('engine') != 'kokoro': sys.exit('por ahora solo Kokoro')
        d, o = f'{models}/kokoro-multi-lang-v1_0', ort.SessionOptions()
        o.intra_op_num_threads = 1
        self.net = ort.InferenceSession(f'{d}/model.onnx', o, providers=['CPUExecutionProvider'])
        self.style = np.fromfile(f'{d}/voices.bin', np.float32).reshape(-1, 510, 1, 256)[cfg['male'][0][1]]  # la voz de las palabras sueltas del curso
        self.tok = {}
        for line in open(f'{d}/tokens.txt', encoding='utf-8'):
            k, i = line.rstrip('\n').rsplit(' ', 1)
            self.tok[k or ' '] = int(i)
        self.ph = lambda t: phonemize(t, language=ESPEAK[lang], backend='espeak', strip=True, with_stress=True)
        self.sr, self.carriers = 24000, CARRIER[lang]
        # «I say:» para verificar cada recorte dentro de una frase: Whisper alucina con una palabra sola
        self.lead_text, stop = PROBE[lang]
        x, i, _ = self.say(self.lead_text + ': ', stop, '.', 0.9)
        self.lead = trim(x[:i], self.sr)

    def ids(self, t): return [self.tok[c] for c in t if c in self.tok]

    def say(self, before, word, after, speed):
        """→ (audio, dónde empieza la palabra, dónde termina)"""
        split = lambda t: re.match(r'^(\W*)(.*?)(\W*)$', t, re.S).groups()
        def part(t):
            l, m, r = split(t)
            return l + (self.ph(m) if m else '') + r
        ph = [part(before), self.ph(word), part(after)]
        n = [len(self.ids(t)) for t in ph]
        ids = self.ids(''.join(ph))
        x, dur = self.net.run(None, {'tokens': np.array([[0] + ids + [0]], np.int64), 'style': self.style[len(ids)], 'speed': np.array([speed], np.float32)})
        x, at = x.ravel(), np.concatenate([[0], np.cumsum(dur)]) * 600
        i, j = 1 + n[0], 1 + n[0] + n[1]
        # el corte exacto, en el punto más callado de la pausa de al lado (los signos y el espacio)
        return x, quietest(x, at[i - 2], at[i] + 240, last=True), quietest(x, at[j] - 240, at[min(j + 2, len(at) - 1)])

    def versions(self, word):
        """[(nombre, audio)] recortados"""
        out = []
        for ci, (before, after) in enumerate(self.carriers):
            for sp in SPEEDS:
                x, i, j = self.say(before, word, after, sp)
                x = trim(x[i:] if after == '.' else x[i:j], self.sr)
                pass   # en inglés (Kokoro en-us) las palabras no llevan la «s» soplada del portugués: no se recorta
                if x is not None and 0.12 < len(x) / self.sr < 1.8: out.append((f'{ci}@{sp}', x))
        return out

    def framed(self, x):
        return np.concatenate([self.lead / np.abs(self.lead).max(), np.zeros(int(0.12 * self.sr), np.float32), x / (np.abs(x).max() + 1e-6)])


def quietest(x, a, b, last=False, n=120):
    a, b = max(0, int(a)), min(len(x), int(b))
    e = np.array([np.mean(x[k:k + n] ** 2) for k in range(a, max(a + 1, b - n), n)])
    k = np.where(e <= max(e.min() * 2, 1e-7))[0]
    return a + (k[-1] if last else k[0]) * n


def envelope(x, sr):
    n = int(0.01 * sr)
    e = np.sqrt(np.mean(x[:len(x) // n * n].reshape(-1, n) ** 2, axis=1))
    return e, n


def trim(x, sr, pad=0.03):
    e, n = envelope(x, sr)
    on = np.where(e > 0.02 * e.max())[0]
    if not len(on): return None
    a, b = max(0, on[0] * n - int(pad * sr)), min(len(x), (on[-1] + 1) * n + int(2 * pad * sr))
    y = x[a:b].copy()
    f = int(0.008 * sr)
    y[:f] *= np.linspace(0, 1, f); y[-f:] *= np.linspace(1, 0, f)
    return y


def cut_hiss(x, sr):
    """pm_alex alarga muchas palabras sueltas con una «s» soplada («paus» por «pau»): si el final es casi solo agudos, se quita"""
    n = int(0.01 * sr)
    fr = np.lib.stride_tricks.sliding_window_view(np.pad(x, n), 2 * n)[::n] * np.hanning(2 * n)
    p, f = np.abs(np.fft.rfft(fr)) ** 2, np.fft.rfftfreq(2 * n, 1 / sr)
    low, high = p[:, (f > 80) & (f < 3500)].sum(1), p[:, f >= 4000].sum(1)
    loud = low > 0.003 * low.max()              # aún hay vocal
    hiss = high > 0.6 * low
    i = len(p) - 1
    while i > 0 and (hiss[i] or not loud[i]): i -= 1
    if len(p) - 1 - i < 3: return x
    y = x[:min(len(x), (i + 1) * n)].copy()
    k = min(len(y), int(0.03 * sr))
    y[-k:] *= np.cos(np.linspace(0, np.pi / 2, k)) ** 2
    return y


# ---------------------------------------------------------------- medidas
def resample(x, sr, to=16000):
    n = int(len(x) * to / sr)
    k = np.sinc(np.arange(-32, 33) * to / sr) * np.hamming(65) * to / sr   # antialias
    return np.interp(np.arange(n) * sr / to, np.arange(len(x)), np.convolve(x, k, 'same')).astype(np.float32)


def mel_bank(n_mels, sr=16000, n_fft=400):
    hz = lambda m: np.where(m < 15, m * 200 / 3, 1000 * np.exp(np.log(6.4) / 27 * (m - 15)))
    top = 15 + np.log(sr / 2 / 1000) / (np.log(6.4) / 27)
    pts, f = hz(np.linspace(0, top, n_mels + 2)), np.linspace(0, sr / 2, n_fft // 2 + 1)
    lo, mid, hi = pts[:-2, None], pts[1:-1, None], pts[2:, None]
    return np.maximum(0, np.minimum((f - lo) / (mid - lo), (hi - f) / (hi - mid))) * (2 / (hi - lo))


BANK = mel_bank(80)


def power(x16):
    p = np.pad(x16, 200, mode='reflect')
    fr = np.lib.stride_tricks.sliding_window_view(p, 400)[::160] * np.hanning(401)[:-1]
    return (np.abs(np.fft.rfft(fr)) ** 2).T


def mfcc(x, sr):
    m = np.log(BANK @ power(resample(x, sr)) + 1e-6)
    k = np.cos(np.pi / 80 * (np.arange(80) + 0.5)[None] * np.arange(1, 14)[:, None])
    c = (k @ m).T
    return (c - c.mean(0)) / (c.std(0) + 1e-6)


def dtw(a, b):
    d = np.sqrt(((a[:, None] - b[None]) ** 2).sum(-1))
    D = np.full((len(a) + 1, len(b) + 1), np.inf); D[0, 0] = 0
    for i in range(len(a)):
        for j in range(len(b)): D[i + 1, j + 1] = d[i, j] + min(D[i, j], D[i, j + 1], D[i + 1, j])
    return D[-1, -1] / (len(a) + len(b))


class Whisper:
    """Whisper small de sherpa-onnx, para puntuar textos dados (elección forzada) y transcribir"""

    def __init__(self, lang, models):
        import onnxruntime as ort
        d = f'{models}/sherpa-onnx-whisper-small'
        o = ort.SessionOptions(); o.intra_op_num_threads = 1
        s = lambda f: ort.InferenceSession(f'{d}/{f}', o, providers=['CPUExecutionProvider'])
        self.enc, self.dec = s('small-encoder.int8.onnx'), s('small-decoder.int8.onnx')
        self.meta = self.enc.get_modelmeta().custom_metadata_map
        self.rank, self.back = {}, {}
        for line in open(f'{d}/small-tokens.txt', encoding='utf-8'):
            tok, i = line.split()
            self.rank[base64.b64decode(tok)] = int(i); self.back[int(i)] = base64.b64decode(tok)
        langs = dict(zip(self.meta['all_language_codes'].split(','), map(int, self.meta['all_language_tokens'].split(','))))
        self.start = [int(self.meta['sot']), langs[lang], int(self.meta['transcribe']), int(self.meta['no_timestamps'])]
        self.eot = int(self.meta['eot'])

    def encode(self, x, sr):
        x = np.concatenate([np.zeros(int(LEAD * 16000), np.float32), resample(x, sr), np.zeros(int(TAIL * 16000), np.float32)])
        x = np.pad(x / (np.abs(x).max() + 1e-6) * 0.7, (0, 480000 - len(x)))
        m = np.log10(np.maximum(BANK @ power(x)[:, :3000], 1e-10))
        m = (np.maximum(m, m.max() - 8) + 4) / 4
        return self.enc.run(None, {self.enc.get_inputs()[0].name: m[None].astype(np.float32)})

    def logits(self, cross, tokens):
        names = [i.name for i in self.dec.get_inputs()]
        L, S, T = (int(self.meta[k]) for k in ('n_text_layer', 'n_text_state', 'n_text_ctx'))
        z = np.zeros((L, 1, T, S), np.float32)
        return self.dec.run(None, dict(zip(names, [np.array([tokens], np.int64), z, z, cross[0], cross[1], np.array([0], np.int64)])))[0][0]

    def bpe(self, text):
        out = []
        for w in re.findall(r" ?[^\W\d_]+| ?[^\s\w]+|\s+", text):
            p = [bytes([b]) for b in w.encode()]
            while len(p) > 1:
                r, i = min((self.rank.get(p[k] + p[k + 1], 1 << 30), k) for k in range(len(p) - 1))
                if r == 1 << 30: break
                p[i:i + 2] = [p[i] + p[i + 1]]
            out += [self.rank[b] for b in p]
        return out

    def score(self, cross, lead, text):
        """cuánto de probable es «I say <texto>»: solo cuentan las letras de la palabra, con los signos que suele poner Whisper"""
        def one(join, end):
            pre = self.bpe(f' {lead}{join}')
            ids = self.bpe(f' {text}') + self.bpe(end) + [self.eot]
            lg = self.logits(cross, self.start + pre + ids[:-1])[len(self.start) + len(pre) - 1:].astype(np.float64)
            lp = lg - np.log(np.exp(lg - lg.max(1, keepdims=True)).sum(1, keepdims=True)) - lg.max(1, keepdims=True)
            return sum(lp[i, t] for i, t in enumerate(ids))
        return float(np.logaddexp(one(',', '.'), one('', '.')))

    def hear(self, cross, lead):
        """qué escribe Whisper después de «I say»"""
        ids, pre = [], self.bpe(f' {lead},')
        for _ in range(6):
            t = int(self.logits(cross, self.start + pre + ids)[-1].argmax())
            if t >= self.eot: break
            ids.append(t)
        return b''.join(self.back[i] for i in ids).decode('utf-8', 'ignore').strip()


# ---------------------------------------------------------------- principal
WORKER = {}


def start(lang, models): WORKER.update(voice=Voice(lang, models), asr=Whisper(lang, models))


def measure(job):
    """palabra y textos que se puntúan con su audio → versiones ya medidas (lo de Whisper pesa mucho para guardarlo)"""
    word, texts, cache = job
    path = cache and f"{cache}/{hashlib.sha1(json.dumps([VERSION, word, texts]).encode()).hexdigest()}.pkl"
    if path and os.path.exists(path): return word, pickle.load(open(path, 'rb'))
    voice, asr, out = WORKER['voice'], WORKER['asr'], []
    for how, x in voice.versions(word):
        cross = asr.encode(voice.framed(x), voice.sr)
        out.append({'how': how, 'x': x, 'sr': voice.sr, 'mfcc': mfcc(x, voice.sr), 'heard': asr.hear(cross, voice.lead_text), 's': {t: asr.score(cross, voice.lead_text, t) for t in texts}})
    if path:
        os.makedirs(cache, exist_ok=True); pickle.dump(out, open(path, 'wb'))
    print('.', end='', flush=True)
    return word, out


def plain(t):
    return re.sub(r'[^\w]', '', t.lower())


def unaccent(t):
    return ''.join(c for c in unicodedata.normalize('NFD', t) if not unicodedata.combining(c))


def misplaced(option):
    """«po·li·CIA» → «policiá»: la misma palabra con la fuerza en la otra sílaba, para que la voz la diga mal a propósito"""
    out = []
    for s in option.split('·'):
        t = unaccent(s.lower())
        if s != s.lower():
            i = max((t.rfind(v) for v in 'aeo'), default=-1)
            if i < 0: i = max(t.rfind(v) for v in 'iu')
            t = t[:i] + t[i] + '\u0301' + t[i + 1:]
        out.append(t)
    return unicodedata.normalize('NFC', ''.join(out))


def main():
    args = sys.argv[1:]
    dry = '--prueba' in args
    if dry: args.remove('--prueba')
    cache_dir = None
    if '--cache' in args:
        i = args.index('--cache'); cache_dir = args[i + 1]; del args[i:i + 2]
    only = None
    if '--solo' in args:
        i = args.index('--solo'); only = set(args[i + 1].split(',')); del args[i:i + 2]
    lang, models = args
    unit = json.load(open(f'{ROOT}/src/languages/{lang}/content/units/a1-u00.json', encoding='utf-8'))
    groups, single, stress = [], [], {}
    for ex in (e for l in unit['lessons'] for e in l['exercises']):
        if ex['type'] == 'sound-pair':
            g = tuple(w['text'] for w in ex['words'])
            if g not in groups: groups.append(g)
        elif ex['type'] == 'listen-choose': single.append(ex['audioText'])   # la sílaba fuerte no se puede puntuar con Whisper: se verifica que se entienda la palabra
        else:
            t = ex.get('audioText') or ex.get('reveal')
            if t: single.append(t)
    if only: groups, single, stress = [g for g in groups if set(g) & only], [w for w in single if w in only], {k: v for k, v in stress.items() if k in only}
    single = list(dict.fromkeys(single))
    texts = {w: {w} for w in single}
    rivals = [p for g in groups for p in itertools.combinations(g, 2)] + [(w, x) for w, xs in stress.items() for x in xs]
    for a, b in rivals:
        texts.setdefault(a, {a}).add(b); texts.setdefault(b, {b}).add(a)
    with multiprocessing.Pool(os.cpu_count() or 2, start, (lang, models)) as pool:
        V = dict(pool.imap_unordered(measure, [(w, sorted(t), cache_dir) for w, t in texts.items()]))
    print()

    def compare(a, b):
        """→ (margen de Whisper, aciertos acústicos, ventaja de cada versión de a, ídem de b)"""
        A, B = V[a], V[b]
        da, db = [v['s'][a] - v['s'][b] for v in A], [v['s'][a] - v['s'][b] for v in B]
        hits = []
        for X, Y in ((A, B), (B, A)):
            other = {v['how']: v for v in Y}
            for x in X:
                for y in X:
                    if x is not y and y['how'] in other: hits.append(dtw(x['mfcc'], y['mfcc']) < dtw(x['mfcc'], other[y['how']]['mfcc']))
        return np.median(da) - np.median(db), np.mean(hits), da, db

    good, bad = {}, []
    gain = {}   # palabra → ventaja acumulada de cada versión sobre sus rivales
    def judge(a, b, keep_b=True):
        m, r, da, db = compare(a, b)
        ok = m >= CLEAR or (m >= MARGIN and r >= HITS)
        mid = (np.median(da) + np.median(db)) / 2
        gain.setdefault(a, []).append(np.array(da) - mid)
        if keep_b: gain.setdefault(b, []).append(mid - np.array(db))
        print(f"{'  ' if ok else '✗ '}{a} / {b}: Whisper {m:+.1f}, acústica {r:.0%}", flush=True)
        if not ok: bad.append(f'{a} / {b}')
    for g in groups:
        for a, b in itertools.combinations(g, 2): judge(a, b)
    for w, wrongs in stress.items():
        for x in wrongs: judge(w, x, keep_b=False)
    for w in single: gain.setdefault(w, [np.zeros(len(V[w]))])
    for w, gs in gain.items():
        vs, worst = V[w], np.min(gs, axis=0)
        heard = [v['heard'] for v in vs]
        right = np.array([unaccent(plain(h)).endswith(unaccent(plain(w))) for h in heard])
        # gana la que más se separa de su rival; que Whisper la escriba bien suma, sin mandar: no distingue «maio» de «maiô»
        rank = sorted(range(len(vs)), key=lambda i: (-(worst[i] + 2 * right[i]), i))
        i = rank[0]
        lonely = w in single and len(gs) == 1 and not np.any(gs)
        if lonely and not right.any(): bad.append(w)
        print(f"{'✗ ' if lonely and not right.any() else '  '}{w}: {vs[i]['how']} «{heard[i]}» ventaja {worst[i]:+.1f} · bien {right.sum()}/{len(vs)}", flush=True)
        good[w] = vs[i]['x']
    print(f'\n{len(good)} palabras, {len(bad)} no pasan: {bad}')
    if dry: return

    import soundfile as sf
    sr = next(iter(V.values()))[0]['sr']
    out = f'{ROOT}/public/audio/{lang}'
    mpath, ppath = f'{out}/manifest.json', f'{ROOT}/scripts/audio/pares-{lang}.json'
    manifest = json.load(open(mpath, encoding='utf-8'))
    done = set(json.load(open(ppath, encoding='utf-8'))) if os.path.exists(ppath) else set()
    for w, x in good.items():
        # nombre por contenido: al rehacer una palabra el archivo cambia y los celulares no se quedan con el viejo
        x = x / (np.abs(x).max() + 1e-6) * 0.8
        name = hashlib.sha1(VERSION.encode() + (x * 32767).astype('<i2').tobytes()).hexdigest()[:10]
        pcm = np.concatenate([np.zeros(int(LEAD * sr), np.float32), x, np.zeros(int(TAIL * sr), np.float32)])
        with tempfile.TemporaryDirectory() as tmp:
            sf.write(f'{tmp}/a.wav', pcm, sr)
            subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{tmp}/a.wav', '-ac', '1', '-ar', '22050', '-b:a', '40k', f'{out}/{name}.mp3'], check=True)
        old = manifest.get(w)
        manifest[w] = name
        if old and old != name and old not in manifest.values() and os.path.exists(f'{out}/{old}.mp3'): os.remove(f'{out}/{old}.mp3')
        done.add(w)
    json.dump(dict(sorted(manifest.items())), open(mpath, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    open(ppath, 'w', encoding='utf-8').write(json.dumps(sorted(done), ensure_ascii=False, indent=2) + '\n')


if __name__ == '__main__':
    main()
