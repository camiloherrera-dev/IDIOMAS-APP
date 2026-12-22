"""
AFI (pronunciación estadounidense) de una palabra a partir del CMU Pronouncing Dictionary.

El generador lo usa para llenar `ipa` en las fichas que no lo traen escrito: es más fiable que escribirlo de
memoria. El diccionario (licencia BSD, Carnegie Mellon University) no va a git: se baja una vez con

    python3 content-src/en/afi.py --bajar        → content-src/en/referencia/cmudict.dict

Notación: AFI amplio estadounidense, sin barras, con ˈ (acento principal) y ˌ (secundario) antes de la
sílaba. Las monosílabas no llevan marca. Vocales: ɑ æ ʌ ə ɔ aʊ aɪ ɛ ɜr ər eɪ ɪ i oʊ ɔɪ ʊ u.
Los homógrafos (read, live, lead…) tienen dos pronunciaciones: el generador avisa y hay que escribir `ipa:`
a mano en la ficha (y en la frase, el audio se revisa a oído: sección 8.4 del plan).
"""
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
DICT = os.path.join(HERE, 'referencia', 'cmudict.dict')
URL = 'https://raw.githubusercontent.com/cmusphinx/cmudict/master/cmudict.dict'

VOWELS = {'AA': 'ɑ', 'AE': 'æ', 'AH': 'ʌ', 'AO': 'ɔ', 'AW': 'aʊ', 'AY': 'aɪ', 'EH': 'ɛ', 'ER': 'ɜr', 'EY': 'eɪ',
          'IH': 'ɪ', 'IY': 'i', 'OW': 'oʊ', 'OY': 'ɔɪ', 'UH': 'ʊ', 'UW': 'u'}
CONSONANTS = {'B': 'b', 'CH': 'tʃ', 'D': 'd', 'DH': 'ð', 'F': 'f', 'G': 'ɡ', 'HH': 'h', 'JH': 'dʒ', 'K': 'k', 'L': 'l',
              'M': 'm', 'N': 'n', 'NG': 'ŋ', 'P': 'p', 'R': 'r', 'S': 's', 'SH': 'ʃ', 'T': 't', 'TH': 'θ', 'V': 'v',
              'W': 'w', 'Y': 'j', 'Z': 'z', 'ZH': 'ʒ'}
# grupos de consonantes con que puede empezar una sílaba en inglés (para poner la marca de acento)
ONSETS = {'pl', 'pr', 'bl', 'br', 'tr', 'dr', 'kl', 'kr', 'ɡl', 'ɡr', 'fl', 'fr', 'θr', 'ʃr', 'sp', 'st', 'sk', 'sm',
          'sn', 'sl', 'sw', 'tw', 'kw', 'dw', 'spr', 'str', 'skr', 'spl', 'skw', 'pj', 'bj', 'kj', 'fj', 'mj', 'hj', 'vj', 'ɡw'}
# homógrafos con dos pronunciaciones según el sentido (sección 8.4 del plan): piden `ipa:` escrito
HOMOGRAPHS = {'read', 'live', 'lead', 'record', 'present', 'wind', 'tear', 'close', 'use', 'object', 'permit', 'desert',
              'minute', 'content', 'row', 'bow', 'wound', 'produce', 'refuse', 'project', 'conduct', 'contract', 'increase',
              'decrease', 'progress', 'subject', 'excuse', 'house', 'separate', 'estimate', 'graduate', 'moderate', 'lives'}

_cmu = None


def load():
    global _cmu
    if _cmu is None:
        _cmu = {}
        if os.path.exists(DICT):
            for line in open(DICT, encoding='utf-8'):
                line = line.split('#')[0].strip()
                if not line: continue
                head, *phones = line.split()
                _cmu.setdefault(re.sub(r'\(\d+\)$', '', head), []).append(phones)
    return _cmu


def available():
    return bool(load())


def to_ipa(phones):
    """ARPAbet de CMU → AFI con marcas de acento antes de la sílaba"""
    segs = []        # (símbolo, acento o None si es consonante)
    for p in phones:
        m = re.match(r'^([A-Z]+)([012])?$', p)
        base, stress = m.group(1), m.group(2)
        if base in VOWELS:
            v = VOWELS[base]
            if stress == '0': v = {'ʌ': 'ə', 'ɜr': 'ər'}.get(v, v)
            segs.append((v, stress))
        else: segs.append((CONSONANTS[base], None))
    # CMU a veces marca dos acentos principales (engineer, thirteen): manda el último, los otros pasan a secundarios
    primaries = [i for i, (_, st) in enumerate(segs) if st == '1']
    for i in primaries[:-1]: segs[i] = (segs[i][0], '2')
    # CMU marca como secundaria la -i final de company, library, thirty: no es una sílaba acentuada
    if segs and segs[-1] == ('i', '2') and primaries and primaries[-1] != len(segs) - 1: segs[-1] = ('i', '0')
    n_vowels = sum(1 for _, s in segs if s is not None)
    out = []
    for i, (sym, stress) in enumerate(segs):
        out.append(sym)
        if stress in ('1', '2') and n_vowels > 1:
            # consonantes justo antes de la vocal: el ataque más largo permitido va con esta sílaba
            j = len(out) - 1
            cons = []
            k = i - 1
            while k >= 0 and segs[k][1] is None: cons.insert(0, segs[k][0]); k -= 1
            take = 0
            for t in range(min(len(cons), 3), 0, -1):
                cluster = ''.join(cons[-t:])
                if t == 1 or cluster in ONSETS: take = t; break
            if k < 0: take = len(cons)        # al principio de la palabra todo es ataque
            out.insert(j - take, 'ˈ' if stress == '1' else 'ˌ')
    return ''.join(out)


def ipa_of(word):
    """→ lista de pronunciaciones en AFI (sin repetir) de una palabra, o [] si no está en el diccionario"""
    cmu = load()
    out = []
    for phones in cmu.get(word.lower().replace('’', "'"), []):
        ipa = to_ipa(phones)
        if ipa not in out: out.append(ipa)
    return out


VOWEL_RE = '[aeiouɑæʌɔɛɪʊəɜ]+'


def stress_at(ipa, marks):
    """sílaba (desde 0) de la primera marca de `marks` en un AFI sin espacios; sin marca → 99"""
    m = re.search('[' + marks + ']', ipa)
    return len(re.findall(VOWEL_RE, ipa[:m.start()])) if m else 99


# pares sustantivo/verbo que solo cambian de acento (el CMUdict trae las dos variantes); solo estas, porque en
# otras palabras («emergency», «museum») las variantes del diccionario cambian también las vocales
STRESS_PAIRS = {'refund', 'discount', 'upgrade', 'essay', 'update', 'insult', 'survey', 'import', 'export',
                'increase', 'decrease', 'progress', 'project', 'contest', 'protest', 'permit', 'rebel', 'conflict',
                'contrast', 'transfer', 'transport', 'convict', 'suspect', 'recall', 'recap', 'overview'}


def by_pos(word, found, pos):
    """de varias pronunciaciones, la del sustantivo/adjetivo (acento antes: refund, discount) o la del verbo
    (acento después: refund, upgrade) según la clase de la ficha. Sin `pos` o fuera de STRESS_PAIRS, la primera."""
    if len(found) < 2 or word.lower() not in STRESS_PAIRS or pos not in ('sustantivo', 'verbo', 'adjetivo'): return found[0]
    skeleton = lambda x: re.sub(VOWEL_RE, 'V', re.sub('[ˈˌ]', '', x))
    same = [f for f in found if skeleton(f) == skeleton(found[0])]
    if pos == 'verbo': return max(same, key=lambda f: (stress_at(f, 'ˈ'), -same.index(f)))
    return min(same, key=lambda f: (stress_at(f, 'ˈ'), stress_at(f, 'ˈˌ'), same.index(f)))


def ipa_hyphen(w):
    """palabra con guion (middle-aged): el CMUdict a veces la trae como un nombre propio con otros sonidos; se
    arma con las pronunciaciones de sus partes, la primera con el acento principal y las demás con secundario"""
    pieces = [ipa_of(p) for p in w.split('-') if p]
    if len(pieces) < 2 or not all(pieces): return None
    return ' '.join(f[0] if n == 0 else f[0].replace('ˈ', 'ˌ') for n, f in enumerate(pieces))


def ipa_of_term(words, pos=None):
    """AFI de un término de una o varias palabras → (afi o None, palabras que faltan, homógrafos).
    `pos` (sustantivo, verbo, adjetivo) elige entre variantes que solo cambian de acento"""
    parts, missing, homographs = [], [], []
    for w in words:
        found = ipa_of(w)
        if '-' in w and found and ipa_hyphen(w):
            # solo si la entrada con guion suena a otra cosa que sus partes (middle-aged con «ɡ»): las demás (full-time) valen
            skel = lambda x: re.sub(VOWEL_RE, 'V', re.sub('[ˈˌ ]', '', x))
            if all(skel(f) != skel(ipa_hyphen(w)) for f in found): found = [ipa_hyphen(w)]
        if not found: missing.append(w); continue
        if w.lower() in HOMOGRAPHS and len(found) > 1: homographs.append(w)
        parts.append(by_pos(w, found, pos) if len(words) == 1 else found[0])
    return (' '.join(parts) if not missing else None), missing, homographs


if __name__ == '__main__':
    if '--bajar' in sys.argv:
        import urllib.request
        os.makedirs(os.path.dirname(DICT), exist_ok=True)
        urllib.request.urlretrieve(URL, DICT)
        print('CMUdict guardado en', DICT)
    for w in [a for a in sys.argv[1:] if not a.startswith('--')]:
        print(w, ipa_of(w) or '(no está)')
