#!/usr/bin/env python3
"""Audio de la unidad de pronunciación (pares mínimos y dictados) de un idioma con alfabeto latino.

Uso:  python3 -I scripts/audio/gen_pares_fr.py IDIOMA MODELOS_DIR --check WHISPER_DIR [--out DIR] [--report ARCHIVO]

Lee content-src/IDIOMA/pronunciacion.txt («par: a / b | …» y «dic: palabra | …»). gen_audio.py no sirve aquí: compara
por sonido aproximado (en francés quita las letras finales mudas), así que daría por buenas *petit* y *petite* iguales.

Para cada palabra prueba varias versiones con la voz de mujer de voices-IDIOMA.json (sola, a varias velocidades y
variantes de ruido, y recortada de una frase portadora «Je dis : …») y se queda con la primera que pasa:
  - Whisper la transcribe sola y pegada detrás de la frase portadora;
  - alguna de las dos transcripciones termina en la palabra (o en una palabra que suena igual, HOMO);
  - ninguna termina en su pareja ni en algo que suene como su pareja.
Las palabras que ya tenían audio del curso también se rehacen, para que las dos de un par salgan del mismo método.
Los MP3 llevan otro nombre que los del curso (clave «texto|par»): los celulares no se quedan con el audio viejo.

Salida: public/audio/IDIOMA/<id>.mp3, manifest.json (la clave es el texto, como en gen_audio.py) y un informe con lo
que oyó Whisper de cada palabra y las que no pasaron (esas hay que quitarlas de pronunciacion.txt o cambiarlas).
"""
import glob, json, os, re, subprocess, sys, tempfile, unicodedata
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gen_audio import BASE_SPEED, LEAD, NOISE, ROOT, TAIL, kid, load_cfg, norm  # noqa: E402

# frase portadora y lo que Whisper suele escribir en su lugar (se quita antes de mirar la palabra)
CARRIER = {'fr': ('Je dis :', r'^(je\s*dis|jeudi|j[e\']\s*di[st]?)\b')}
NUMS = {'fr': {'2': 'deux', '3': 'trois', '10': 'dix', '20': 'vingt', '100': 'cent', '200': 'deux cents', '0': 'zéro'}}

# palabras que suenan igual: si Whisper escribe una de estas, cuenta como la palabra (y en contra de su pareja)
HOMO = {'fr': {
    'vin': ['vingt', 'vain', 'vingts'], 'cent': ['sans', 'sang', "s'en", 'cents'], 'ces': ['ses', "c'est", "s'est", 'sais', 'sait'],
    'des': ['dès', 'dé', 'dés'], 'vent': ['vend', 'vends', 'vents'], 'pain': ['pin', 'peint', 'pains'], 'nu': ['nue', 'nus'],
    'vu': ['vue', 'vus'], 'vue': ['vu', 'vus', 'vues'], 'lu': ['lue', 'lus'], 'lue': ['lu', 'lus', 'lues'], 'bu': ['bue', 'bus'],
    'tu': ['tue', 'tû', 'tus'], 'si': ['scie', 'ci', 'six'], 'su': ['sue', 'sus'], 'bout': ['boue', 'bouts'], 'loup': ['lou', 'loups'],
    'roue': ['roux', 'roues'], 'rue': ['ru', 'rues'], 'pur': ['pure', 'purs'], 'tout': ['toux', 'tous'], 'peu': ['peut', 'peux'],
    'feu': ['feux'], 'fou': ['fous', 'fût'], 'jeu': ['jeux'], 'joue': ['joues', 'jouent', 'jou'], 'marche': ['marches', 'marchent'],
    'marché': ['marcher', 'marchez', 'marchée', 'marchés'], 'doux': ['doue'], 'ce': ['se'], 'les': ['lé', 'lés'],
    'banc': ['ban', 'bans', 'bancs'], 'bon': ['bond', 'bons'], 'lent': ["l'an", 'lents'], 'pont': ['pond', 'ponts'],
    'beau': ['bot', 'baux', 'bo', 'beaux'], 'bonne': ['bone', 'bonnes'], 'plein': ['plain', 'pleins'], 'pleine': ['plaine', 'pleines'],
    'dessert': ['desserre', 'desserts'], 'chou': ['choux'], 'cache': ['cash', 'caches'], 'vol': ['vole', 'vols'], 'bol': ['bole', 'bols'],
    'riz': ['ri', 'rit', 'ris'], 'rit': ['riz', 'ri', 'ris'], 'lit': ['li', 'lie', 'lis'], 'moi': ['mois'], 'très': ['trait', 'traits'],
    'mai': ['mais', 'mets'], 'petit': ['petits'], 'petite': ['petites'], 'grand': ['grands'], 'grande': ['grandes'],
    'vert': ['vers', 'verre', 'ver', 'verts'], 'verte': ['vertes'], 'froid': ['froids'], 'froide': ['froides'], 'gros': [],
    'grosse': ['grosses'], 'longue': ['longues'], 'chaud': ['chaux', 'show', 'chauds'], 'chaude': ['chaudes'],
    'mauvaise': ['mauvaises'], 'blanche': ['blanches'], 'blanc': ['blancs'], 'blond': ['blonds'], 'française': ['françaises'],
    'deux heures': ['deux heure'], 'deux sœurs': ['deux soeurs', 'deux sœur'], 'deux cents': ['deux cent'],
    'les héros': ['les héro', 'les hérauts'], 'les zéros': ['les zéro'], 'elle a': ['elle à', 'elle as', 'elle ah'],
    'il aime': ["il l'aime"], 'cage': ['cages'], 'fille': ['filles'], 'file': ['files', 'filent'],
    'roi': ['rois'], 'trois': [], 'sont': ['son'], 'son': ['sont', 'sons'], 'sans': ['cent', 'sang', "s'en"], 'gris': [], 'grise': ['grises'], 'dent': ['dents', 'dans', "d'en"], 'don': ['dons', 'dont'],
    'court': ['cour', 'cours', 'courent'], 'courte': ['courtes'], 'bleu': ['bleus'], 'blé': ['blés', 'blai'], 'basse': ['basses'],
    'base': ['bases'], 'vous': [], 'poisson': ['poissons'], 'poison': ['poisons'],
    'coussin': ['coussins'], 'cousin': ['cousins'], 'bouche': ['bouches'], 'bouge': ['bougent', 'bouges'], 'désert': ['déserts'],
}}


def words(text, lang):
    """palabras de una transcripción: minúsculas, sin puntuación (salvo apóstrofo), cifras en letras"""
    t = unicodedata.normalize('NFC', text.lower()).replace('’', "'")
    t = re.sub(r"[^\w'\s-]", ' ', t).replace('-', ' ')
    out = []
    for w in t.split():
        out += NUMS.get(lang, {}).get(w, w).split()
    return out


def ends_with(heard, target):
    return len(heard) >= len(target) and heard[len(heard) - len(target):] == target


def sounds_like(lang, w):
    return [w] + HOMO.get(lang, {}).get(w, [])


def matches(heard, w, lang, loose=False):
    f = (lambda ws: [strip(x) for x in ws]) if loose else (lambda ws: ws)
    return any(ends_with(f(heard), f(words(v, lang))) for v in sounds_like(lang, w))


def strip(w):
    return ''.join(c for c in unicodedata.normalize('NFD', w) if unicodedata.category(c) != 'Mn')


def read_source(lang):
    """grupos de pares y palabras de dictado de pronunciacion.txt"""
    groups, dic = [], []
    for line in open(f'{ROOT}/content-src/{lang}/pronunciacion.txt', encoding='utf-8'):
        line = line.strip()
        if line.startswith('par:'):
            groups.append([w.strip() for w in line[4:].split('|')[0].split('/')])
        elif line.startswith('dic:'):
            dic.append(line[4:].split('|')[0].strip())
    return groups, dic


def main():
    args = sys.argv[1:]
    lang, models = args.pop(0), args.pop(0)
    opt = lambda name, d=None: args[args.index(name) + 1] if name in args else d
    out = os.path.abspath(opt('--out', f'{ROOT}/public/audio/{lang}'))
    asr_dir = opt('--check')
    report_path = opt('--report', f'/tmp/pares-{lang}.json')
    only = opt('--solo')
    if not asr_dir: sys.exit('falta --check WHISPER_DIR: sin verificación no se sabe si la voz distingue los pares')

    import sherpa_onnx, soundfile as sf
    threads = min(4, os.cpu_count() or 2)
    cfg = load_cfg(lang)
    voice, sid = cfg['female'][0]  # la voz de las palabras sueltas («plain»: «female»)
    d = glob.glob(f'{models}/vits-piper-*-{voice}')[0]
    engines = {}

    def tts(noise):
        if noise not in engines:
            engines[noise] = sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(
                vits=sherpa_onnx.OfflineTtsVitsModelConfig(model=glob.glob(f'{d}/*.onnx')[0], tokens=f'{d}/tokens.txt',
                                                           data_dir=f'{d}/espeak-ng-data', noise_scale=noise[0], noise_scale_w=noise[1]),
                num_threads=threads)))
        return engines[noise]

    n = os.path.basename(asr_dir.rstrip('/')).rsplit('whisper-', 1)[1]
    rec = sherpa_onnx.OfflineRecognizer.from_whisper(
        encoder=f'{asr_dir}/{n}-encoder.int8.onnx', decoder=f'{asr_dir}/{n}-decoder.int8.onnx',
        tokens=f'{asr_dir}/{n}-tokens.txt', language=lang, task='transcribe', num_threads=threads)

    def hear(x, sr):
        st = rec.create_stream(); st.accept_waveform(sr, np.asarray(x, np.float32)); rec.decode_stream(st)
        return st.result.text

    def gen(text, speed, noise):
        a = tts(noise).generate(text, sid=sid, speed=speed)
        return np.asarray(a.samples, np.float32), a.sample_rate

    def trim(x, sr, thr=0.01):
        """quita el silencio de los bordes"""
        idx = np.where(np.abs(x) > thr)[0]
        if not len(idx): return x
        return x[max(0, idx[0] - int(0.02 * sr)):idx[-1] + int(0.05 * sr)]

    def crop_after_pause(x, sr):
        """de «Je dis : palabra.» se queda con lo que va después de la pausa más larga de la mitad de la frase"""
        hop = int(0.01 * sr)
        e = np.array([np.sqrt(np.mean(x[i:i + hop] ** 2)) for i in range(0, len(x) - hop, hop)])
        quiet = e < max(0.008, 0.08 * e.max())
        best, run, start = (0, 0), 0, 0
        for i, q in enumerate(quiet):
            if q:
                if run == 0: start = i
                run += 1
                if 0.15 * len(e) < start < 0.7 * len(e) and run > best[1]: best = (start, run)
            else:
                run = 0
        if best[1] < 8: return None  # sin una pausa de al menos 80 ms no hay de dónde cortar
        return trim(x[(best[0] + best[1]) * hop - int(0.03 * sr):], sr)

    carrier_text, carrier_re = CARRIER[lang]
    prefix = {}

    def check(word, partners, x, sr):
        """(nota, lo que oyó sola, lo que oyó tras la frase portadora). Nota 2: las dos transcripciones dicen la
        palabra (una exacta y la otra al menos sin tildes); 1: solo la de la frase portadora; 0: no pasa. Si alguna
        termina en la pareja (o en algo que suena como ella), 0."""
        if sr not in prefix: prefix[sr] = trim(gen(carrier_text, BASE_SPEED, NOISE[0])[0], sr)
        pad = lambda t: np.zeros(int(t * sr), np.float32)
        solo = hear(np.concatenate([pad(LEAD), x, pad(TAIL)]), sr)
        joined = hear(np.concatenate([pad(0.3), prefix[sr], pad(0.25), x, pad(TAIL)]), sr)
        hs = [words(solo, lang), words(re.sub(carrier_re, '', joined.strip().lower()), lang)]
        if any(matches(h, p, lang) for h in hs for p in partners): return 0, solo, joined
        ex = [matches(h, word, lang) for h in hs]
        lo = [matches(h, word, lang, loose=True) for h in hs]
        if (ex[0] and lo[1]) or (ex[1] and lo[0]): return 2, solo, joined
        return (1 if ex[1] else 0), solo, joined

    groups, dic = read_source(lang)
    partners = {}
    for g in groups:
        for w in g: partners.setdefault(w, set()).update(x for x in g if x != w)
    for w in dic: partners.setdefault(w, set())
    todo = sorted(partners)
    if only: todo = [w for w in todo if w in only.split(',')]

    os.makedirs(out, exist_ok=True)
    mpath = f'{out}/manifest.json'
    manifest = json.load(open(mpath, encoding='utf-8')) if os.path.exists(mpath) else {}
    report = json.load(open(report_path, encoding='utf-8')) if os.path.exists(report_path) and only else {}
    for i, w in enumerate(todo, 1):
        key = norm(w)
        tries, chosen, weak = [], None, None
        for speed in (BASE_SPEED, 0.8, 1.0):
            for noise in NOISE:
                versions = [('sola', trim(*gen(w, speed, noise)))]
                c, sr = gen(f'{carrier_text} {w}.', speed, noise)
                versions.append(('recortada', crop_after_pause(c, sr)))
                for how, x in versions:
                    if x is None or len(x) < int(0.1 * sr): continue
                    grade, solo, joined = check(w, partners[w], x, sr)
                    tries.append({'como': f'{how} {speed} {noise[0]}', 'sola': solo, 'unida': joined, 'nota': grade})
                    if grade == 2: chosen = x; break
                    if grade == 1 and weak is None: weak = x
                if chosen is not None: break
            if chosen is not None: break
        # si ninguna versión convence a Whisper las dos veces, va la que dijo bien tras la frase portadora (marcada
        # como dudosa en el informe: hay que oírla)
        doubtful = chosen is None and weak is not None
        if doubtful: chosen = weak
        report[w] = {'pareja': sorted(partners[w]), 'pasa': chosen is not None, 'dudosa': doubtful, 'intentos': tries}
        state = 'DUDOSA' if doubtful else 'bien' if chosen is not None else 'NO PASA'
        print(f'{i}/{len(todo)} {w}: {state} ({len(tries)} intentos)', flush=True)
        if chosen is None:
            manifest.pop(key, None) if manifest.get(key) == kid(lang, f'{key}|par') else None
            continue
        pcm = np.concatenate([np.zeros(int(LEAD * sr), np.float32), chosen, np.zeros(int(TAIL * sr), np.float32)])
        mp3 = f'{out}/{kid(lang, f"{key}|par")}.mp3'
        with tempfile.TemporaryDirectory() as tmp:
            sf.write(f'{tmp}/a.wav', pcm, sr)
            subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{tmp}/a.wav', '-ac', '1', '-ar', '22050', '-b:a', '40k', mp3], check=True)
        manifest[key] = kid(lang, f'{key}|par')
    json.dump(manifest, open(mpath, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    json.dump(report, open(report_path, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    bad = [w for w, r in report.items() if not r['pasa']]
    doubt = [w for w, r in report.items() if r.get('dudosa')]
    print(f'listo: {len(report) - len(bad)} de {len(report)} pasan ({len(doubt)} dudosas)', flush=True)
    if bad: print('no pasan:', ', '.join(bad), flush=True)
    if doubt: print('dudosas (oírlas):', ', '.join(doubt), flush=True)


if __name__ == '__main__':
    main()
