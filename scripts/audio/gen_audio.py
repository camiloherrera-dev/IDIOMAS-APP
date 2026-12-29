#!/usr/bin/env python3
"""Genera el audio pregrabado de un idioma con alfabeto latino (alemán con voces de Piper; portugués e inglés con Kokoro;
francés con Piper y NVIDIA Magpie).

Uso:  python3 -I scripts/audio/gen_audio.py IDIOMA MODELOS_DIR [--check WHISPER_DIR] [opciones] a1 [a2 ...]
Opciones: --out DIR (por defecto public/audio/IDIOMA), --shard I/N (solo la parte I de N), --failed ARCHIVO
(lista de fallos), --rescue (más intentos solo para los fallidos), --list (solo cuenta los textos, sin generar).
En GitHub Actions lo corre .github/workflows/audio.yml y scripts/audio/merge_audio.py une las partes.

  MODELOS_DIR: carpeta con las voces de sherpa-onnx, según scripts/audio/voices-IDIOMA.json: vits-piper-de_DE-<voz>/
  (motor «piper», el de por defecto) o kokoro-multi-lang-v1_0/ (motor «kokoro», con «lang» para el espeak del idioma)
  Una voz puede llevar su motor delante del nombre: «kokoro:ff_siwis», «magpie:jason» (NVIDIA Magpie TTS Multilingual
  357M con NeMo; el número de la voz es el speaker_index). Con «"plain": "female"» en voices-IDIOMA.json las palabras y
  frases sueltas van con la voz de mujer (por defecto, con la de hombre).
Salida: public/audio/IDIOMA/<id>.mp3 y manifest.json  { "texto": "id", "texto|p1.15": "id" }
La clave es el texto tal como lo pide la app, sin corchetes y con los espacios normalizados (igual que
clipUrl en src/core/audio). En los diálogos, el hablante F (|p1.15) usa una voz de mujer y M (|p0.85) una de hombre.

Con --check (Whisper multilingüe de sherpa-onnx) cada audio se transcribe y se compara con el texto por letras,
sin mayúsculas, puntuación, espacios ni diéresis, y con los números en palabras. Si no coincide se reintenta con
otra voz; si ninguna sale limpia se omite (la app usa entonces la voz del navegador para ese texto).
Es reanudable: salta los MP3 que ya existen.

El chino sigue con scripts/audio/gen_zh.py (verificación por pinyin y su propio modelo de voz).
"""
import glob, hashlib, json, os, re, shutil, subprocess, sys, tempfile, unicodedata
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
        # en inglés las preguntas de A1 y A2 están en español (no se leen con voz inglesa)
        if lang == 'en' and isinstance(t, str) and re.search('[¿¡áéíóúñ]', t): return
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
                elif t == 'listen-choose':
                    add(ex.get('audioText'))
                    for w in ex.get('compare', []) or []: add(w['text'])  # pares de pronunciación: suena cualquiera
                elif t == 'gap-write': add(ex.get('audioText'))
                elif t == 'multiple-choice':
                    if ex.get('speakPrompt'): add(ex.get('prompt'))
                    add(ex.get('reveal'))
                elif t == 'match-pairs':
                    for p in ex.get('pairs', []): add(p[0])
                elif t in ('de-gap', 'pt-gap') and ex.get('answers'):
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
    cfg = load_cfg(lang)
    tup = lambda k: [tuple(v) for v in cfg.get(k, [])]
    return tup('female'), tup('male'), tup('female_backup'), tup('male_backup')


def load_cfg(lang):
    return json.load(open(f'{ROOT}/scripts/audio/voices-{lang}.json', encoding='utf-8'))


PLAIN_FEMALE = set()  # idiomas cuyas palabras y frases sueltas van con la voz de mujer («plain»: «female»)


def pool_for(key, fem, mas, lang=None):
    _, _, p = key.partition('|p')
    if p == str(PITCH['F']): return fem
    if p == str(PITCH['M']): return mas
    return fem + mas if lang in PLAIN_FEMALE else mas + fem


def voice_order(key, fem, mas, fem_b=(), mas_b=(), rescue=False, lang=None):
    """intentos (voz, velocidad, ruido) en orden: la voz fija del texto (por su hash) y las demás de su grupo;
    al rescatar, más velocidades y variantes de ruido y, al final, las voces de respaldo del grupo"""
    text, _, p = key.partition('|p')
    # siempre la primera voz del grupo (la de mejor calidad) y las demás solo si esa no pasa la verificación:
    # así cada personaje de un diálogo suena siempre igual y las palabras y frases sueltas van con thorsten-high
    order = list(pool_for(key, fem, mas, lang))
    if not rescue: return [(v, BASE_SPEED, NOISE[0]) for v in order[:3]]
    backup = list(fem_b) if p == str(PITCH['F']) else list(mas_b) if p == str(PITCH['M']) else list(fem_b) + list(mas_b)
    main = [(v, s, n) for n in NOISE for s in (BASE_SPEED, 1.0, 0.8, 1.1) for v in order]
    return main + [(v, s, n) for n in NOISE[:2] for s in (BASE_SPEED, 1.0) for v in backup]


def kid(lang, key):
    return hashlib.sha1(f'{VERSION}:{lang}:{key}'.encode('utf-8')).hexdigest()[:10]


# ---------------------------------------------------------------- verificación

# lo propio de cada idioma al comparar lo que dice el audio con el texto: lang de num2words, cómo se leen los
# decimales y las unidades, y qué grafías equivalentes se igualan (Whisper escribe cifras, el texto lleva letras)
# al rescatar, las palabras y frases muy cortas se verifican dentro de una frase portadora («Eu digo oi.»): Whisper
# alucina con un audio de una sola palabra aunque esté bien dicho, y con una frase normal casi no se equivoca
CARRIER = {'pt': 'Eu digo', 'en': 'I say', 'fr': 'Je dis'}
NUM = {'de': 'de', 'pt': 'pt_BR', 'en': 'en', 'fr': 'fr'}
KOMMA = {'de': ' komma ', 'pt': ' vírgula ', 'en': ' point ', 'fr': ' virgule '}


def fr_sound(t):
    """francés: se compara por sonido aproximado y no por ortografía, porque parle, parles y parlent suenan igual y
    Whisper elige cualquiera. Por palabra se quitan la -ent del plural verbal y las consonantes y la e finales mudas"""
    out = []
    for w in t.split():
        if len(w) > 4 and w.endswith('ent'): w = w[:-3]
        w = re.sub(r'[sxztdp]+$', '', w)
        if len(w) > 2: w = re.sub(r'e+$', '', w)
        w = re.sub(r'(er|ez|ai|ais|ait|aient)$', 'e', w)  # parler, parlez, parlé y parlait se oyen casi igual
        out.append(w)
    return ' '.join(out)


EN_DIGITS = dict(zip('0123456789', 'zero one two three four five six seven eight nine'.split()))
EN_ORD = dict(zip('first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth'.split(),
                  'one two three four five six seven eight nine ten eleven twelve'.split()))
EN_HOMO = {w: c for c, ws in {
    'eight': 'ate', 'break': 'brake', 'by': 'buy bye', 'due': 'dew', 'flower': 'flour', 'high': 'hi', 'nose': 'knows noes',
    'oh': 'owe', 'past': 'passed', 'peace': 'piece', 'principle': 'principal', 'rain': 'reign rein', 'descent': 'dissent', 'fishing': 'phishing', 'scares': 'scarce', 'do': 'due', 'there': 'their theyre',
    'where': 'wear', 'way': 'weigh', 'wait': 'weight', 'war': 'wore', 'right': 'write rite', 'while': 'whilst',
    'ana': 'anna ann', 'anas': 'annas', 'sofia': 'sophia', 'sofias': 'sophias', 'quito': 'keto kito', 'leader': 'liter litre'}.items()
    for w in ws.split()}


# lo que se le da al motor de voz cuando lo escrito sale mal: «Ana» (nombre español) sale como «honest» y «coursework» se
# parte en «course you work». La clave del audio y la verificación siguen usando el texto original
SPEAK_AS = {
    # espeak alemán: «Vögel» sale con «v» de Wein y «Hotel» con la fuerza al principio
    'de': [(r'\bVögel', 'Fögel'), (r'\bHotel\b', 'Hotell')],
    'en': [(r'\bAna\b', 'Anna'), (r'\bcoursework\b', 'course work')],
}


def speak(text, lang):
    for a, b in SPEAK_AS.get(lang, []): text = re.sub(a, b, text)
    return text.replace('→', ',')


def number_words(t, lang):
    from num2words import num2words
    if lang == 'en':  # decimales con punto; los miles ya vienen sin coma
        return re.sub(r'\d+(\.\d+)?', lambda m: num2words(float(m[0]) if '.' in m[0] else int(m[0]), lang='en').replace('-', ' ').replace(',', ''), t)

    def rep(m):
        a, _, b = m.group(0).replace('.', '').partition(',')
        w = num2words(int(a), lang=NUM[lang])
        return w + (KOMMA[lang] + ' '.join(num2words(int(d), lang=NUM[lang]) for d in b) if b else '')
    return re.sub(r'\d[\d.]*(,\d+)?', rep, t)


def roman(r):
    v = [{'i': 1, 'v': 5, 'x': 10}[c] for c in r]
    return sum(-a if a < b else a for a, b in zip(v, v[1:] + [0]))


def letters(t, lang):
    t = t.lower()
    if lang == 'de':
        t = t.replace('%', ' prozent ').replace('€', ' euro ')
        t = re.sub(r'\b(\d{1,2})[:.](\d{2})(\s*uhr)?', r'\1 uhr \2', t)  # 8:15 Uhr y 8.15 Uhr = acht Uhr fünfzehn
    elif lang == 'pt':
        t = re.sub(r'r\$\s*(\d[\d.,]*)', r'\1 reais', t).replace('%', ' por cento ').replace('€', ' euros ')
        # «século XVIII» = século dezoito
        t = re.sub(r'(?<=século )[xvi]+\b', lambda m: str(roman(m[0])), t)
        t = re.sub(r'\b(\d{1,2})\s*h\s*(\d{2})?\b', lambda m: f'{m[1]} horas' + (f' {m[2]}' if m[2] else ''), t)
    elif lang == 'fr':
        t = t.replace('%', ' pour cent ').replace('€', ' euros ').replace('’', "'")
        t = re.sub(r'\b(\d{1,2})\s*h\s*(\d{2})\b', r'\1 heures \2', t)  # 8h30 = huit heures trente
        t = re.sub(r'\b(\d{1,2})\s*h\b', r'\1 heures', t)
        t = t.replace(' et demie', ' trente').replace(' et quart', ' quinze').replace(' et demi', ' trente')
        t = re.sub(r"(?<=\w)'(?=\w)", ' ', t)  # j'ai = j ai
        t = re.sub(r'(?<=\w)-(?=\w)', ' ', t)  # vingt-six, est-ce
    elif lang == 'en':
        # Whisper escribe cifras, símbolos y a veces la ortografía británica: se igualan con el texto en letras
        t = re.sub(r'\$\s*(\d[\d,.]*)(\s+(?:million|billion|thousand))?', lambda m: m[1] + (m[2] or '') + ' dollars', t)
        t = t.replace('%', ' percent ').replace('€', ' euros ')
        # un teléfono dicho cifra por cifra: Whisper escribe «555-234-1100»; se deletrea cada cifra
        t = re.sub(r'\d+(?:[\s,-]+\d+)*', lambda m: ' '.join(EN_DIGITS[d] for d in re.sub(r'\D', '', m[0]))
                   if len(re.sub(r'\D', '', m[0])) >= 7 else m[0], t)
        t = re.sub(r'\b(\d{1,2}):(\d{2})\b', r'\1 \2', t)
        t = re.sub(r'(?<=\d),(?=\d{3}\b)', '', t)  # 1,000 = 1000
        t = re.sub(r'\b(\d+)(st|nd|rd|th)\b', r'\1', t)
        t = re.sub(r'\b(ok|okay)\b', 'ok', t).replace('#', ' hashtag ')
        t = re.sub(r'\ba (hundred|thousand|million)\b', r'one \1', t)  # «a hundred» y «100» suenan igual
        t = re.sub(r'\b(' + '|'.join(EN_ORD) + r')\b', lambda m: EN_ORD[m[1]], t)  # «March third» = «March 3rd»
        # homófonos y nombres: Whisper elige una grafía cualquiera aunque el audio esté bien («ate»/«eight», «Ana»/«Anna»)
        t = re.sub(r"\b(" + '|'.join(EN_HOMO) + r")\b", lambda m: EN_HOMO[m[1]], t.replace("'", ''))
        for uk, us in (('colour', 'color'), ('favourite', 'favorite'), ('centre', 'center'), ('realise', 'realize'),
                       ('organise', 'organize'), ('neighbour', 'neighbor'), ('grey', 'gray'), ('mum', 'mom')):
            t = t.replace(uk, us)
    t = number_words(t, lang).replace('ß', 'ss')  # después de los números: «dreißig» también lleva ß
    if lang == 'de':
        # Whisper escribe 100 y 1000 en cifras: «einhundert» y «hundert» son lo mismo
        t = re.sub(r'\bein(hundert|tausend)', r'\1', t)
    elif lang == 'pt':
        # las cifras salen en masculino («2 horas» = dois): se igualan «duas»/«dois» y «uma»/«um» en los dos lados
        t = re.sub(r'\bduas\b', 'dois', t)
        t = re.sub(r'\buma\b', 'um', t)
        # Whisper oye «tem» (la forma de «ele tem» en el habla de Brasil) como «tenho» o «tenha»: se igualan
        t = re.sub(r'\btenh[oa]\b', 'tem', t)
        # homófonos: Whisper elige una grafía cualquiera aunque el audio esté bien («há»/«a», «cê»/«se», «passo»/«paço»)
        t = re.sub(r'\bh', '', t)
        t = re.sub(r'c(?=[eiéêí])', 's', t.replace('ç', 's')).replace('ss', 's')
    if lang == 'fr':
        t = (number_words(t, lang) if re.search(r'\d', t) else t).replace('-', ' ')
        t = unicodedata.normalize('NFD', t)
        t = ''.join(c for c in t if (c.isalnum() or c == ' ') and not unicodedata.combining(c))
        return fr_sound(t.replace('œ', 'oe')).replace(' ', '')
    t = unicodedata.normalize('NFD', t)
    return ''.join(c for c in t if c.isalnum() and not unicodedata.combining(c))


def edits(a, b):
    d = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        prev, d[0] = d[0], i
        for j, y in enumerate(b, 1):
            prev, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, prev + (x != y))
    return d[-1]


def allowed(n, rescue=False):
    """letras de diferencia toleradas: ninguna en textos cortos, pocas en frases largas. Al rescatar, una letra en las
    palabras de 4 a 8 letras: Whisper pequeño confunde p/b o t/d en una palabra suelta aunque el audio sea correcto"""
    return 1 if rescue and 4 <= n <= 8 else 0 if n <= 8 else 1 if n <= 25 else n // 20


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

    cfg = load_cfg(lang)
    if cfg.get('plain') == 'female': PLAIN_FEMALE.add(lang)
    kokoro = cfg.get('engine') == 'kokoro'
    LANG_CODE = {'pt': 'pt-br', 'en': 'en-us', 'fr': 'fr-fr'}  # código de espeak-ng de Kokoro

    class Magpie:
        """NVIDIA Magpie TTS Multilingual 357M (NeMo, CPU). Misma interfaz que sherpa: generate(texto, sid, speed);
        la velocidad se aplica después con atempo de ffmpeg, porque el modelo no la trae"""
        model = None

        def generate(self, text, sid=0, speed=1.0):
            import torch
            if Magpie.model is None:
                from nemo.collections.tts.models import MagpieTTSModel
                torch.set_num_threads(threads)
                Magpie.model = MagpieTTSModel.from_pretrained('nvidia/magpie_tts_multilingual_357m', map_location='cpu').eval()
            m = Magpie.model
            sr = getattr(m, 'sample_rate', None) or getattr(getattr(m, 'cfg', None), 'sample_rate', 22050)
            import time
            t0 = time.time()
            import signal

            def stop(*_): raise TimeoutError
            signal.signal(signal.SIGALRM, stop)
            signal.alarm(int(60 + len(text)))  # como mucho un minuto más un segundo por carácter
            try:
                with torch.no_grad():
                    a, n = m.do_tts(text, language=lang, apply_TN=False, speaker_index=sid)
                x = a[0, :int(n[0])].float().cpu().numpy()
            except TimeoutError:
                print(f'magpie: se pasó del tiempo con «{text[:40]}»', flush=True)
                x = np.zeros(0, np.float32)
            finally:
                signal.alarm(0)
            # a veces el modelo no detecta el final y sigue generando: un audio mucho más largo que su texto se descarta
            # (unos 15 caracteres por segundo al hablar; se deja el triple de margen y 4 s mínimo)
            if len(x) / sr > max(4.0, 3 * len(text) / 15):
                print(f'magpie: audio demasiado largo ({len(x) / sr:.0f} s) para «{text[:40]}»', flush=True)
                x = np.zeros(0, np.float32)
            print(f'magpie: {time.time() - t0:.0f} s «{text[:40]}»', flush=True)
            if abs(speed - 1.0) > 1e-3 and len(x):
                with tempfile.TemporaryDirectory() as tmp:
                    sf.write(f'{tmp}/i.wav', x, sr)
                    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{tmp}/i.wav', '-filter:a', f'atempo={speed}',
                                    f'{tmp}/o.wav'], check=True)
                    x, sr = sf.read(f'{tmp}/o.wav', dtype='float32')
            return type('Audio', (), {'samples': x, 'sample_rate': sr})()

    def tts_for(name, noise):
        engine, _, voice = name.rpartition(':')
        if engine == 'magpie':
            if 'magpie' not in engines: engines['magpie'] = Magpie()
            return engines['magpie']
        use_kokoro = engine == 'kokoro' or (kokoro and not engine)
        if use_kokoro: noise = None  # Kokoro no tiene variantes de ruido: un solo motor para todas las voces
        name = voice
        if (name, noise) not in engines:
            if use_kokoro:
                d = glob.glob(f'{models}/kokoro-multi-lang-*')[0]
                engines[name, noise] = sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(
                    kokoro=sherpa_onnx.OfflineTtsKokoroModelConfig(model=f'{d}/model.onnx', voices=f'{d}/voices.bin', tokens=f'{d}/tokens.txt',
                                                                   data_dir=f'{d}/espeak-ng-data', dict_dir=f'{d}/dict',
                                                                   lexicon=f'{d}/lexicon-us-en.txt,{d}/lexicon-zh.txt', lang=LANG_CODE[lang]),
                    num_threads=threads)))
                return engines[name, noise]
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
            h = hear(samples, sr)
            if len(text.split()) == 1: h = re.sub(r'^\W*(the|a|an)\s+', '', h, flags=re.I)  # «The past» por «passed»
            return edits(want, letters(h, lang)) <= allowed(len(want), rescue)

    def synth_long(text, name, sid, speed, noise):
        """lecturas largas: Whisper solo oye 30 s, así que se genera y se verifica frase por frase y se unen con una pausa"""
        parts, sr = [], None
        for sent in re.split(r'(?<=[.!?])\s+', text):
            if not sent.strip(): continue
            a = tts_for(name, noise).generate(speak(sent, lang), sid=sid, speed=speed)
            if not len(a.samples): return None
            sr = a.sample_rate
            x = np.array(a.samples, np.float32)
            pad = np.concatenate([np.zeros(int(LEAD * sr), np.float32), x, np.zeros(int(TAIL * sr), np.float32)])
            if clean is not None and not clean(sent, pad, sr): return None
            parts += [x, np.zeros(int(0.35 * sr), np.float32)]
        if not parts: return None
        return np.concatenate([np.zeros(int(LEAD * sr), np.float32)] + parts[:-1] + [np.zeros(int(TAIL * sr), np.float32)]), sr

    os.makedirs(out, exist_ok=True)
    mpath = f'{out}/manifest.json'
    manifest = json.load(open(mpath, encoding='utf-8')) if os.path.exists(mpath) else {}
    failed = json.load(open(failed_path, encoding='utf-8')) if os.path.exists(failed_path) else {}
    # las palabras de la unidad de pronunciación las hace gen_pares_<idioma>.py (distinguen «avó» de «avô»): se copian tal
    # cual, también al regenerar todo. pares-<idioma>.json las lista; cuál es su audio lo dice el manifest publicado
    ppath, pub = f'{ROOT}/scripts/audio/pares-{lang}.json', f'{ROOT}/public/audio/{lang}'
    if os.path.exists(ppath):
        published = json.load(open(f'{pub}/manifest.json', encoding='utf-8'))
        for k in {norm(w) for w in json.load(open(ppath, encoding='utf-8'))} & keys:
            mid = published.get(k)
            if not mid or not os.path.exists(f'{pub}/{mid}.mp3'): continue
            if not os.path.exists(f'{out}/{mid}.mp3'): shutil.copy(f'{pub}/{mid}.mp3', out)
            manifest[k] = mid
            keys.discard(k)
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
        tried = set()
        for (name, sid), speed, noise in voice_order(key, fem, mas, fem_b, mas_b, rescue, lang):
            fixed_noise = kokoro or name.startswith(('kokoro:', 'magpie:'))
            # Magpie es lento en CPU (unos 20 s por frase): al rescatar, solo dos velocidades
            if name.startswith('magpie:') and speed not in (BASE_SPEED, 1.0): continue
            if (name, sid, speed, None if fixed_noise else noise) in tried: continue
            tried.add((name, sid, speed, None if fixed_noise else noise))
            if len(text.split()) > 45:
                r = synth_long(text, name, sid, speed, noise)
                if r:
                    chosen, sr = r
                    break
                continue
            a = tts_for(name, noise).generate(speak(text, lang), sid=sid, speed=speed)
            if not len(a.samples): continue
            sr = a.sample_rate
            # se verifica el audio final, con su silencio: sin él, Whisper se equivoca más en palabras sueltas
            pcm = np.concatenate([np.zeros(int(LEAD * sr), np.float32), np.array(a.samples, np.float32), np.zeros(int(TAIL * sr), np.float32)])
            if clean is None or clean(text, pcm, sr):
                chosen = pcm
                break
            if rescue and lang in CARRIER and len(text.split()) <= 4:
                # misma voz y velocidad dentro de la frase portadora: debe sonar exactamente «Eu digo <texto>»
                c = tts_for(name, noise).generate(speak(f'{CARRIER[lang]} {text.rstrip(".?!")}.', lang), sid=sid, speed=speed)
                if len(c.samples):
                    cpcm = np.concatenate([np.zeros(int(LEAD * sr), np.float32), np.array(c.samples, np.float32), np.zeros(int(TAIL * sr), np.float32)])
                    want = letters(f'{CARRIER[lang]} {text}', lang)
                    # exacto, salvo una letra en palabras de 3 a 8 letras (cem/sem, voo/vou suenan igual)
                    if edits(want, letters(hear(cpcm, sr), lang)) <= (1 if len(text.split()) == 1 and 3 <= len(text) <= 8 else 0):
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
            # 22 kHz y 40 kbps: las voces de Piper llegan hasta 22 kHz (Kokoro 24 kHz); con 32 kbps se oían artefactos
            subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', w, '-ac', '1', '-ar', '22050', '-b:a', '40k', mp3], check=True)
        manifest[key] = kid(lang, key)
        if i % 50 == 0:
            json.dump(manifest, open(mpath, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
            json.dump(failed, open(failed_path, 'w', encoding='utf-8'), ensure_ascii=False)
            print(f'{i}/{len(todo)}', flush=True)
    json.dump(manifest, open(mpath, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    json.dump(failed, open(failed_path, 'w', encoding='utf-8'), ensure_ascii=False)
    print('listo', len(manifest), 'entradas;', len(failed), 'omitidas (fallan la verificación)', flush=True)


if __name__ == '__main__':
    main()
