#!/usr/bin/env python3
"""Audio de las palabras sueltas de la unidad de pronunciación: pares que se distinguen por un solo sonido.

gen_audio.py no sirve para esto por dos razones: Piper dice flojas las palabras solas (se come el primer sonido:
«Brüder» → «Rüder») y su verificación ignora diéresis y tildes («schon» = «schön»). Aquí, con la misma voz:

  1. Se hacen varias versiones de cada palabra, despacio: sola y recortada de una frase («Ich sage: Brüder.»), donde
     sale completa. A velocidad normal la voz dice «dich» en 0,2 s: se exige una duración mínima según las sílabas y,
     si falta poco, se alarga sin cambiar el tono.
  2. Whisper turbo da la probabilidad de la palabra y la de sus rivales del par, con el audio ya recortado.
  3. Segunda opinión: Parakeet la transcribe; se descarta si lo que oye se parece más a la rival que a la palabra.
  4. En los pares de vocal larga y corta se mide la vocal: la larga tiene que durar bastante más.
  5. Se queda la versión que mejor se entiende. Un par se acepta si las dos palabras se entienden y el audio de cada
     una favorece a su palabra frente al audio de la otra (así no pesa que una palabra sea más frecuente).

Uso:  python3 -I scripts/audio/gen_pares_de.py IDIOMA MODELOS_DIR TRABAJO_DIR [--shard I/N] [--more] [--only a,b] [--write]
  MODELOS_DIR  vits-piper-*-<voz>/, sherpa-onnx-whisper-turbo/ y
               sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8/ (de las publicaciones de k2-fsa/sherpa-onnx)
  TRABAJO_DIR  versiones y puntajes; se puede cortar y seguir
  --more       otra ronda de versiones para las palabras que no pasan
  --only       solo esas palabras
  --write      copia los elegidos a public/audio/IDIOMA y anota scripts/audio/pares-IDIOMA.json
Depende de: "sherpa-onnx<2" onnxruntime kaldi-native-fbank tiktoken soundfile scipy numpy praat-parselmouth, y ffmpeg.
Por ahora solo voces de Piper. Los textos de pares-IDIOMA.json no los vuelve a generar gen_audio.py.
"""
import base64, glob, hashlib, importlib.util, json, os, re, subprocess, sys
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
_spec = importlib.util.spec_from_file_location('gen_audio', f'{ROOT}/scripts/audio/gen_audio.py')
gen_audio = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(gen_audio)
LEAD, TAIL = gen_audio.LEAD, gen_audio.TAIL
# frase portadora (acabada en vocal: con «Das Wort ist:» se colaba la t en el recorte) → en qué tramo (segundos, a velocidad 0,9) empieza la pausa de antes de la palabra
CARRIER = {'de': [('Ich sage: {}.', .48, .66), ('Ich höre: {}.', .47, .62), ('Ich wiederhole: {}.', .67, .84)]}
N1, N2, N3 = (.667, .8), (.333, .5), (.8, 1.)  # variantes de muestreo de Piper
ROUND = [(None, .7, N1), (None, .6, N2), (0, .7, N2), (0, .6, N1), (0, .6, N2), (0, .5, N2), (1, .6, N2), (1, .5, N1), (2, .6, N2), (2, .5, N2)]
SLOWER = [(c, v, n) for c in (0, 1, 2) for v in (.5, .42) for n in (N1, N2)]  # con --more
TARGET = {1: .48, 2: .62, 3: .80, 4: .92}  # segundos que debe durar la palabra según sus sílabas (4 = 4 o más)
MAX_STRETCH = 1.35  # más que esto suena artificial
KEEP = 6
VOLUME = .7  # para que suenen tan fuerte como el resto del curso
SHORTEST = .22  # segundos: menos que esto es un recorte fallido
# pares «larga/corta»: la vocal de la primera debe durar al menos MIN_LONGER ms más
LONGER = {'de': 'Staat/Stadt Miete/Mitte Ofen/offen Riese/Risse raten/Ratten beten/Betten Haken/hacken Nase/nasse stehlen/stellen wen/wenn bieten/bitten spuken/spucken Hüte/Hütte Höhle/Hölle Saat/satt fühlen/füllen Polen/Pollen Beet/Bett lahm/Lamm'.split()}
MIN_LONGER = 45
MIN_LL, MIN_MARGIN, MIN_CONTRAST = -4.5, 0.0, 4.0


def unit_words(lang):
    """palabras de la unidad 0 y sus rivales (las otras del mismo par)"""
    rivals = {}
    for f in glob.glob(f'{ROOT}/src/languages/{lang}/content/units/a1-u00.json'):
        for les in json.load(open(f, encoding='utf-8'))['lessons']:
            for ex in les['exercises']:
                ws = [w['text'] for w in ex.get('compare', [])] or ([ex['audioText']] if ex.get('audioText') else [])
                for w in ws:
                    r = rivals.setdefault(w, [])
                    r += [o for o in ws if o != w and o not in r]
    return rivals


class Voice:
    def __init__(self, models, name): self.dir, self.engines = glob.glob(f'{models}/vits-piper-*-{name}')[0], {}

    def say(self, text, speed, noise):
        import sherpa_onnx as so
        if noise not in self.engines:
            d = self.dir
            self.engines[noise] = so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(vits=so.OfflineTtsVitsModelConfig(
                model=glob.glob(f'{d}/*.onnx')[0], tokens=f'{d}/tokens.txt', data_dir=f'{d}/espeak-ng-data',
                noise_scale=noise[0], noise_scale_w=noise[1]), num_threads=1)))
        a = self.engines[noise].generate(text, sid=0, speed=speed)
        return np.array(a.samples, np.float32), a.sample_rate


def silences(x, sr, th=.012, shortest=4):
    n = int(.01 * sr)
    quiet = [np.sqrt((x[i:i + n] ** 2).mean()) < th for i in range(0, len(x) - n, n)] + [False]
    out, start = [], None
    for i, q in enumerate(quiet):
        if q and start is None: start = i
        if not q and start is not None:
            if i - start >= shortest: out.append((start, i))
            start = None
    return out


def cut(x, sr, a, b, speed):
    """el final de la frase desde la pausa, con un poco de ella (las f y h empiezan muy bajito)"""
    x, k = x / max(1e-6, np.abs(x).max()) * .85, (.9 / speed) ** .77  # las pausas no se alargan tanto como la voz
    c = [p for p in silences(x, sr) if a * k * 100 <= p[0] <= b * k * 100]
    if not c: return None
    s, e = c[0]  # la primera: las siguientes pueden ser de dentro de la palabra (la tt de «bitte»)
    y = x[int(max(s + 1, e - 9) * .01 * sr):].copy()
    end = [p for p in silences(y, sr, .006) if p[1] >= len(y) / sr * 100 - 3]
    if end: y = y[:int((end[-1][0] + 6) * .01 * sr)]
    f, g = int(.008 * sr), int(.03 * sr)
    y[:f] *= np.linspace(0, 1, f); y[-g:] *= np.linspace(1, 0, g)
    return y


def spoken(x, sr):
    """(inicio, fin) en segundos de lo que se oye, sin los silencios de los lados"""
    n = int(.01 * sr)
    r = np.array([np.sqrt((x[i:i + n] ** 2).mean()) for i in range(0, len(x) - n, n)])
    on = np.flatnonzero(r > .02 * np.abs(x).max())
    return (on[0] * .01, (on[-1] + 1) * .01) if len(on) else (0, 0)


def target(word): return TARGET[min(4, max(1, len(re.findall(r'ie|ei|ai|au|eu|äu|aa|ee|oo|[aeiouyäöü]', word.lower()))))]


def unhurried(x, sr, word):
    """la palabra con su duración mínima, o None si habría que estirarla demasiado; también cuánto se estiró"""
    import parselmouth
    a, b = spoken(x, sr)
    f = max(1.0, target(word) / max(.01, b - a))
    if f > MAX_STRETCH: return None, f
    if f > 1.02:
        s = parselmouth.praat.call(parselmouth.Sound(x.astype(float), sr), 'Lengthen (overlap-add)', 60, 300, f)
        x = s.values[0].astype(np.float32)
    return x, f


class Judge:
    """probabilidad que Whisper turbo le da a un texto dado, no lo que transcribe"""
    def __init__(self, models, lang):
        import onnxruntime as ort, tiktoken
        d = f'{models}/sherpa-onnx-whisper-turbo/turbo-'
        o = ort.SessionOptions(); o.intra_op_num_threads = 1; o.log_severity_level = 3
        self.enc, self.dec = ort.InferenceSession(d + 'encoder.int8.onnx', o), ort.InferenceSession(d + 'decoder.int8.onnx', o)
        m = self.enc.get_modelmeta().custom_metadata_map
        ranks = {}
        for line in open(d + 'tokens.txt'):
            t, _, i = line.rpartition(' ')
            try: ranks[base64.b64decode(t)] = int(i)
            except ValueError: pass
        self.bpe = tiktoken.Encoding('whisper', pat_str=r" ?\p{L}+| ?\p{N}+| ?[^\s\p{L}\p{N}]+|\s+", mergeable_ranks=ranks, special_tokens={})
        codes = dict(zip(m['all_language_codes'].split(','), map(int, m['all_language_tokens'].split(','))))
        self.start = [int(m['sot']), codes[lang], int(m['transcribe']), int(m['no_timestamps'])]
        self.mels, self.shape = int(m['n_mels']), (int(m['n_text_layer']), 1, int(m['n_text_ctx']), int(m['n_text_state']))

    def listen(self, x, sr, secs=5):
        import kaldi_native_fbank as knf, scipy.signal
        g = np.gcd(16000, sr)
        x = np.concatenate([np.zeros(int(LEAD * sr), np.float32), x, np.zeros(int(TAIL * sr), np.float32)])
        o = knf.WhisperFeatureOptions(); o.dim = self.mels
        f = knf.OnlineWhisperFbank(o)
        f.accept_waveform(16000, scipy.signal.resample_poly(x, 16000 // g, sr // g).astype(np.float32).tolist()); f.input_finished()
        m = np.log10(np.maximum(np.stack([f.get_frame(i) for i in range(f.num_frames_ready)]), 1e-10))
        m = (np.maximum(m, m.max() - 8) + 4) / 4
        m = np.pad(m, ((0, max(0, secs * 100 - len(m))), (0, 0)), constant_values=m.min())[:secs * 100]
        return self.enc.run(None, {self.enc.get_inputs()[0].name: m.T[None].astype(np.float32)})

    def ll(self, heard, word):
        cap, tot = word[0].upper() + word[1:], []
        for t in {f' {word}.', f' {cap}.'}:
            ids = self.bpe.encode(t); full = self.start + ids; z = np.zeros(self.shape, np.float32)
            names = [i.name for i in self.dec.get_inputs()]
            r = self.dec.run(None, dict(zip(names, [np.array([full], np.int64), z, z, *heard, np.array([0], np.int64)])))[0][0]
            lp = r - np.logaddexp.reduce(r, 1, keepdims=True)
            tot.append(sum(lp[len(self.start) - 1 + i, k] for i, k in enumerate(ids)))
        return float(np.logaddexp.reduce(tot))


def first_voiced(x, sr):
    """duración en ms del primer tramo con voz: la vocal hasta la consonante que la cierra"""
    import parselmouth
    if len(x) / sr < SHORTEST: return 0
    s = parselmouth.Sound(x.astype(float), sr)
    f, i = s.to_pitch(time_step=.005), s.to_intensity(time_step=.005)
    lv = [i.get_value(t) for t in f.xs()]
    top = max(v for v in lv if v == v)
    on = [f.get_value_at_time(t) == f.get_value_at_time(t) and v == v and v > top - 15 for t, v in zip(f.xs(), lv)]
    run = 0
    for k, o in enumerate(on):
        if o: run += 1
        elif run >= 8 and not any(on[k:k + 3]): break
        elif run < 8: run = 0
    return run * 5


def annotate(res, models):
    """segunda opinión y duración de la vocal de las versiones que aún no las tienen"""
    import sherpa_onnx as so, soundfile as sf
    d, rec = f'{models}/sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8', None
    for v in res.values():
        for c in v:
            if 'heard' in c: continue
            rec = rec or so.OfflineRecognizer.from_transducer(encoder=f'{d}/encoder.int8.onnx', decoder=f'{d}/decoder.int8.onnx',
                                                              joiner=f'{d}/joiner.int8.onnx', tokens=f'{d}/tokens.txt', model_type='nemo_transducer', num_threads=2)
            x, sr = sf.read(c['wav'], dtype='float32')
            s = rec.create_stream()
            s.accept_waveform(sr, np.concatenate([np.zeros(sr // 2, np.float32), x, np.zeros(sr, np.float32)])); rec.decode_stream(s)
            c['spoken'] = round(float(np.subtract(*spoken(x, sr)[::-1])), 2)
            c['heard'], c['vowel'] = re.sub(r'\W', '', s.result.text).lower(), first_voiced(x, sr)


def score(w, c, lang):
    s = c['ll'] + min(0.0, min(c['margin'].values(), default=9.0) - 2) - 4 * (c.get('stretch', 1) - 1)
    if c['how'].startswith('sola'): s -= 1  # sola, el primer sonido suele salir débil
    if c.get('spoken', 9) < .9 * target(w): s -= 20
    h = c.get('heard', '')
    if h and any(gen_audio.edits(h, o.lower()) < gen_audio.edits(h, w.lower()) for o in c['margin']): s -= 6
    for p in LONGER.get(lang, []):
        a, b = p.split('/')
        if a in (w, *c['margin']) and b in (w, *c['margin']):
            if w == a: s += .03 * min(0, c.get('vowel', 0) - 170)
            if w == b: s -= .03 * max(0, c.get('vowel', 0) - 80)
    return s


def verdicts(rivals, res, lang='de'):
    """la mejor versión de cada palabra y los pares que se distinguen bien al oído"""
    best = {w: max(good, key=lambda c: score(w, c, lang)) for w, v in res.items() if (good := [c for c in v if c['secs'] >= SHORTEST])}
    pairs = {}
    for w, rs in rivals.items():
        for o in rs:
            if w > o or w not in best or o not in best: continue
            mw, mo = best[w]['margin'].get(o), best[o]['margin'].get(w)
            if mw is None or mo is None: continue
            ok = min(best[w]['ll'], best[o]['ll']) >= MIN_LL and min(mw, mo) >= MIN_MARGIN and mw + mo >= MIN_CONTRAST
            # si el segundo reconocedor oyó bien las dos, basta con que el contraste entre los dos audios sea claro
            near = lambda a, b: (h := best[a].get('heard', '')) and gen_audio.edits(h, a.lower()) <= 1 and gen_audio.edits(h, a.lower()) < gen_audio.edits(h, b.lower())
            if near(w, o) and near(o, w): ok = min(best[w]['ll'], best[o]['ll']) >= MIN_LL and min(mw, mo) >= -2.5 and mw + mo >= 3
            for a, b in ((w, o), (o, w)):
                h = best[a].get('heard', '')
                if h and gen_audio.edits(h, b.lower()) < gen_audio.edits(h, a.lower()): ok = False
                if f'{a}/{b}' in LONGER.get(lang, []) and best[a].get('vowel', 0) - best[b].get('vowel', 0) < MIN_LONGER: ok = False
            pairs[w, o] = (ok, round(mw, 1), round(mo, 1))
    return best, pairs


def main():
    a = sys.argv[1:]
    more, write = '--more' in a, '--write' in a
    shard, n = map(int, a[a.index('--shard') + 1].split('/')) if '--shard' in a else (0, 1)
    lang, models, work = a[:3]
    os.makedirs(work, exist_ok=True)
    rivals = unit_words(lang)
    res = {}
    for f in glob.glob(f'{work}/r*.json'):
        for w, v in json.load(open(f, encoding='utf-8')).items(): res.setdefault(w, []).extend(v)
    cache = f'{work}/oido.json'
    known = json.load(open(cache, encoding='utf-8')) if os.path.exists(cache) else {}
    for v in res.values():
        for c in v: c.update(known.get(c['wav'], {}))
    if shard == 0:
        annotate({w: v for w, v in res.items() if w in rivals}, models)
        json.dump({c['wav']: {'heard': c['heard'], 'vowel': c['vowel'], 'spoken': c['spoken']} for v in res.values() for c in v if 'heard' in c}, open(cache, 'w', encoding='utf-8'), ensure_ascii=False)
    best, pairs = verdicts(rivals, res, lang)
    weak = {w for p, (ok, *_) in pairs.items() if not ok for w in p} | {w for w, b in best.items() if b['ll'] < MIN_LL}

    if not write:
        import soundfile as sf
        voice = Voice(models, json.load(open(f'{ROOT}/scripts/audio/voices-{lang}.json'))['male'][0][0])
        judge = Judge(models, lang)
        only = a[a.index('--only') + 1].split(',') if '--only' in a else rivals
        todo = [w for i, w in enumerate(sorted(only)) if i % n == shard]
        # sin medir aún, o con un rival nuevo, o flojas si se pide otra ronda
        todo = [w for w in todo if w not in best or set(rivals[w]) - set(best[w]['margin']) or (more and w in weak)]
        tag = f'{os.getpid()}'
        out = {}
        for w in todo:
            cands, said = [], gen_audio.speak(w, lang)
            for car, speed, noise in SLOWER if more else ROUND:
                if car is None:
                    x, sr = voice.say(said, speed, noise)
                else:
                    t, lo, hi = CARRIER[lang][car]
                    x, sr = voice.say(t.format(said), speed, noise)
                    x = cut(x, sr, lo, hi, speed)
                    if x is None: continue
                if len(x) / sr < SHORTEST: continue
                x, stretch = unhurried(x / np.abs(x).max() * .8, sr, w)
                if x is None: continue
                x = x / np.abs(x).max() * .8
                heard = judge.listen(x, sr)
                cands.append((judge.ll(heard, w), x, sr, heard, f'{"sola" if car is None else CARRIER[lang][car][0]} · {speed}', stretch))
            cands.sort(key=lambda c: 4 * (c[-1] - 1) - c[0])
            out[w] = []
            for k, (l, x, sr, heard, how, f0) in enumerate(cands[:KEEP]):
                f = f'{work}/{w}_{tag}_{k}.wav'
                sf.write(f, x, sr)
                out[w].append({'ll': round(l, 2), 'margin': {o: round(l - judge.ll(heard, o), 2) for o in rivals[w]}, 'how': how, 'stretch': round(f0, 2), 'secs': round(len(x) / sr, 2), 'wav': f})
            json.dump(out, open(f'{work}/r{tag}.json', 'w', encoding='utf-8'), ensure_ascii=False)
            print(w, out[w][0]['ll'] if out[w] else None, out[w][0]['margin'] if out[w] else None, flush=True)
        return

    import soundfile as sf
    bad = [f'{w}/{o} {m}' for (w, o), (ok, *m) in pairs.items() if not ok] + [f"{w} {b['ll']}" for w, b in best.items() if w in rivals and not rivals[w] and b['ll'] < MIN_LL]
    missing = [w for w in rivals if w not in best]
    if bad or missing: sys.exit(f'no se escribe nada. No se distinguen bien: {bad}; sin audio: {missing}')
    dest = f'{ROOT}/public/audio/{lang}'
    manifest = json.load(open(f'{dest}/manifest.json', encoding='utf-8'))
    listed = {}
    for w in sorted(rivals):
        x, sr = sf.read(best[w]['wav'], dtype='float32')
        x = x * VOLUME
        # nombre según el contenido: si cambia el audio, cambia el nombre y los celulares bajan el nuevo
        mid = hashlib.sha1(f'par:{lang}:{w}:'.encode() + x.tobytes()).hexdigest()[:10]
        pcm = np.concatenate([np.zeros(int(LEAD * sr), np.float32), x, np.zeros(int(TAIL * sr), np.float32)])
        sf.write('/tmp/par.wav', pcm, sr)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', '/tmp/par.wav', '-ac', '1', '-ar', '22050', '-b:a', '40k', f'{dest}/{mid}.mp3'], check=True)
        manifest[w] = listed[w] = mid
    json.dump(dict(sorted(manifest.items())), open(f'{dest}/manifest.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    open(f'{ROOT}/scripts/audio/pares-{lang}.json', 'w', encoding='utf-8').write(json.dumps(listed, ensure_ascii=False, indent=2) + '\n')
    print(len(listed), 'palabras escritas')


if __name__ == '__main__':
    main()
