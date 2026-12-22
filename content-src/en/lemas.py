"""
Formas flexionadas del inglés a partir de las palabras del curso.

Sirve para dos cosas:
  - comprobar que una frase, diálogo o lectura solo usa palabras ya enseñadas, formas incluidas
    («went» es go, «children» es child, «stopped» es stop, «don't» es do + not, «Ana's» es Ana + 's);
  - encontrar el término de una palabra foco escrita en forma flexionada.

Igual que en portugués, genera de más a propósito (acepta alguna forma que no existe, como «visitting» o
«knifes») y nunca de menos a sabiendas: lo que no reconoce sale como aviso y se arregla declarando la
forma con `formas:` en el término o agregando el verbo a irregulares.txt.

Las palabras de varias piezas (verbos frasales como «wake up», expresiones como «next to» o «free time»)
son una sola unidad: la ficha es una, la palabra foco se marca entera ([woke up=wake up] o con una
pista en cada pieza si van separadas: [Turn=turn on] it [on=turn on]) y sus piezas quedan conocidas.
"""
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
APOS = "'"
# una palabra: letras con apóstrofos y guiones internos (don't, o'clock, well-known); no se pega a cifras
# (en «21st» o «5pm» no hay palabra que revisar). Un apóstrofo final es el posesivo de un plural (students').
L = "A-Za-zÀ-ÿ"   # con tildes: café, résumé, naïve
WORD = re.compile(rf"(?<!\w)[{L}]+(?:'[{L}]+)*(?:-[{L}]+(?:'[{L}]+)*)*'?(?!\w)")
VOWELS = 'aeiou'


def norm(text):
    return text.replace('’', APOS).replace('‘', APOS)


def words(text):
    """palabras de un texto, sin puntuación ni números (con guion o apóstrofo van juntas)"""
    out = []
    for w in WORD.findall(norm(text)):
        if w.endswith(APOS) and not w[:-1].lower().endswith('s'): w = w[:-1]   # comilla de cierre, no posesivo
        out.append(w)
    return out


# ---------------------------------------------------------------- tablas

def _load_irregular():
    table = {}
    path = os.path.join(HERE, 'irregulares.txt')
    for line in open(path, encoding='utf-8'):
        line = line.split('#')[0].strip()
        if not line: continue
        lemma, past, pp = [p.strip() for p in line.split('|')]
        table[lemma] = (past.split('/'), pp.split('/'))
    return table


IRREGULAR = _load_irregular()

# plurales irregulares (sin contar los de -f/-fe y -o, que se generan con las dos formas)
PLURALS = {
    'man': ['men'], 'woman': ['women'], 'child': ['children'], 'person': ['people', 'persons'], 'foot': ['feet'],
    'tooth': ['teeth'], 'mouse': ['mice'], 'goose': ['geese'], 'ox': ['oxen'], 'die': ['dice'],
    'phenomenon': ['phenomena'], 'criterion': ['criteria'], 'datum': ['data'], 'medium': ['media', 'mediums'],
    'analysis': ['analyses'], 'crisis': ['crises'], 'thesis': ['theses'], 'hypothesis': ['hypotheses'], 'basis': ['bases'],
    'diagnosis': ['diagnoses'], 'synthesis': ['syntheses'], 'emphasis': ['emphases'], 'oasis': ['oases'],
    'nucleus': ['nuclei'], 'stimulus': ['stimuli'], 'fungus': ['fungi'], 'cactus': ['cacti', 'cactuses'],
    'syllabus': ['syllabi', 'syllabuses'], 'focus': ['foci', 'focuses'], 'radius': ['radii'], 'alumnus': ['alumni'],
    'curriculum': ['curricula', 'curriculums'], 'bacterium': ['bacteria'], 'memorandum': ['memoranda'], 'stratum': ['strata'],
    'appendix': ['appendices', 'appendixes'], 'index': ['indices', 'indexes'], 'matrix': ['matrices'], 'vertex': ['vertices'],
    'vertebra': ['vertebrae'], 'formula': ['formulae', 'formulas'], 'alga': ['algae'], 'larva': ['larvae'], 'antenna': ['antennae', 'antennas'],
    'species': ['species'], 'series': ['series'], 'sheep': ['sheep'], 'fish': ['fish', 'fishes'], 'deer': ['deer'],
    'aircraft': ['aircraft'], 'means': ['means'], 'offspring': ['offspring'], 'headquarters': ['headquarters'],
}

# comparativos y superlativos irregulares
COMPARATIVES = {
    'good': ['better', 'best'], 'well': ['better', 'best'], 'bad': ['worse', 'worst'], 'badly': ['worse', 'worst'],
    'ill': ['worse', 'worst'], 'far': ['farther', 'farthest', 'further', 'furthest'], 'little': ['less', 'least', 'littler', 'littlest'],
    'much': ['more', 'most'], 'many': ['more', 'most'], 'old': ['older', 'oldest', 'elder', 'eldest'],
}

# ortografía británica que se acepta además de la estadounidense (decisión 8 del plan): raíces con -or/-our
OUR = ('color', 'favor', 'honor', 'humor', 'labor', 'neighbor', 'behavior', 'flavor', 'harbor', 'rumor', 'vapor',
       'armor', 'endeavor', 'vigor', 'rigor', 'tumor', 'odor', 'glamor', 'savior', 'parlor', 'clamor', 'valor')
RE_ENDING = ('center', 'theater', 'meter', 'liter', 'fiber', 'somber', 'caliber', 'centimeter', 'kilometer', 'millimeter')
SPELLING_PAIRS = {
    'gray': 'grey', 'program': 'programme', 'tire': 'tyre', 'aluminum': 'aluminium', 'mom': 'mum', 'airplane': 'aeroplane',
    'jewelry': 'jewellery', 'pajamas': 'pyjamas', 'cozy': 'cosy', 'plow': 'plough', 'skeptical': 'sceptical', 'mold': 'mould',
    'math': 'maths', 'enroll': 'enrol', 'fulfill': 'fulfil', 'judgment': 'judgement', 'defense': 'defence', 'offense': 'offence',
    'license': 'licence', 'practice': 'practise', 'catalog': 'catalogue', 'dialog': 'dialogue', 'analog': 'analogue',
    'check': 'cheque', 'curb': 'kerb', 'draft': 'draught', 'artifact': 'artefact', 'aging': 'ageing', 'installment': 'instalment',
    'gotten': 'got', 'learned': 'learnt', 'toward': 'towards', 'afterward': 'afterwards', 'percent': 'per cent',
}


def syllables(w):
    """grupos de vocales (y cuenta como vocal tras consonante); la e final muda no cuenta"""
    w = w.lower()
    if len(w) > 2 and w.endswith('e') and not w.endswith(('le', 'ee', 'ye')): w = w[:-1]
    return max(1, len(re.findall(r'[aeiou]+|(?<=[^aeiou])y', w)))


def cvc(w):
    """termina en consonante + vocal + consonante (no w, x, y): stop, occur, travel; también quit (qu + i + t)"""
    if len(w) < 3 or w[-1] in VOWELS + 'wxy' or w[-2] not in VOWELS: return False
    return w[-3] not in VOWELS or w[-4:-2] == 'qu'


def doubled(w):
    """formas de la raíz antes de -ing, -ed, -er: con y sin consonante doble. Las monosílabas siempre la
       duplican (stop → stopped, quit → quitting); en las de más sílabas depende del acento (occurred,
       visited): se dan las dos"""
    if w.endswith('ic'): return [w, w + 'k']                       # panic → panicked
    if not cvc(w): return [w]                                      # need, look, play: no se duplica
    if syllables(w.replace('qu', 'q')) == 1: return [w + w[-1]]
    return [w, w + w[-1]]


def third_person(v):
    if v in ('have',): return {'has'}
    if v.endswith(('s', 'x', 'z', 'ch', 'sh', 'o')) and v not in ('zoo',): return {v + 'es'}
    if len(v) > 1 and v.endswith('y') and v[-2] not in VOWELS: return {v[:-1] + 'ies'}
    return {v + 's'}


def ing_forms(v):
    if v == 'be': return {'being'}
    if v.endswith('ie'): return {v[:-2] + 'ying'}
    if v.endswith(('ee', 'ye', 'oe')) or v in ('singe', 'dye'): return {v + 'ing'}
    if v.endswith('e') and len(v) > 2: return {v[:-1] + 'ing'} | ({v + 'ing'} if v.endswith('ge') else set())   # aging/ageing
    return {r + 'ing' for r in doubled(v)}


def ed_forms(v):
    if v.endswith('e'): return {v + 'd'}
    if len(v) > 1 and v.endswith('y') and v[-2] not in VOWELS: return {v[:-1] + 'ied'}
    return {r + 'ed' for r in doubled(v)}


def verb_forms(v, regular=False):
    """todas las formas de un verbo (una sola palabra). regular=True ignora irregulares.txt (lie «mentir»)"""
    v = v.lower()
    if v == 'be': return {'be', 'am', 'is', 'are', 'was', 'were', 'been', 'being'}
    out = {v} | third_person(v) | ing_forms(v)
    if v == 'do': out.add('does')
    if v == 'go': out.add('goes')
    irr = None if regular else IRREGULAR.get(v)
    if irr: out |= set(irr[0]) | set(irr[1])
    else: out |= ed_forms(v)
    return out


def plural_forms(n):
    n = n.lower()
    if n in PLURALS: return set(PLURALS[n])
    for head, pl in (('man', 'men'), ('woman', 'women'), ('child', 'children')):     # policeman, grandchild
        if n.endswith(head) and n != head: return {n[:-len(head)] + pl, n + 's'}
    if n.endswith('z'): return {n + 'zes', n + 'es'}                                # quiz → quizzes
    if n.endswith('s'): return {n + 'es', n + 'ses'}                                 # bus → buses (busses)
    if n.endswith(('x', 'ch', 'sh')): return {n + 'es'}
    if len(n) > 1 and n.endswith('y') and n[-2] not in VOWELS: return {n[:-1] + 'ies'}
    if n.endswith('fe'): return {n[:-2] + 'ves', n + 's'}
    if n.endswith('f') and not n.endswith('ff'): return {n[:-1] + 'ves', n + 's'}
    if n.endswith('o'): return {n + 's', n + 'es'}
    return {n + 's'}


def comparative_forms(a):
    a = a.lower()
    if a in COMPARATIVES: return set(COMPARATIVES[a])
    out = set()
    if syllables(a) <= 2 and not a.endswith('ly') or a in ('early', 'friendly', 'lovely', 'silly', 'ugly', 'lonely', 'lively', 'likely', 'costly', 'deadly'):
        if a.endswith('e'): out |= {a + 'r', a + 'st'}
        elif len(a) > 1 and a.endswith('y') and a[-2] not in VOWELS: out |= {a[:-1] + 'ier', a[:-1] + 'iest'}
        else:
            for r in doubled(a) if syllables(a) == 1 else [a]: out |= {r + 'er', r + 'est'}
    return out


def adverb_forms(a):
    """el adverbio en -ly de un adjetivo: quick → quickly, happy → happily, gentle → gently, basic → basically"""
    a = a.lower()
    if a.endswith('ly'): return set()
    if a.endswith('ic'): return {a + 'ally'}
    if a.endswith('ll'): return {a + 'y'}
    if a.endswith('le') and len(a) > 3 and a[-3] not in VOWELS: return {a[:-1] + 'y'}
    if a.endswith('ue'): return {a[:-1] + 'ly'}
    if len(a) > 2 and a.endswith('y') and a[-2] not in VOWELS: return {a[:-1] + 'ily'}
    return {a + 'ly'}


def adjective_forms(a):
    return {a.lower()} | comparative_forms(a) | adverb_forms(a)


def spelling_variants(f):
    """la forma británica de una forma estadounidense (se aceptan las dos); genera de más sin riesgo"""
    out = {f}
    for root in OUR:
        if f.startswith(root): out.add(root[:-2] + 'our' + f[len(root):])
    for root in RE_ENDING:
        if f.startswith(root): out.add(root[:-2] + 're' + f[len(root):])
    for us, uk in SPELLING_PAIRS.items():
        if f.startswith(us) and len(f) - len(us) <= 3: out.add(uk + f[len(us):])
    if re.search(r'[a-z]{2}(iz|yz)(e|es|ed|ing|ation|ations|er|ers)$', f):     # realize, organization, analyze
        out.add(re.sub(r'(iz|yz)(?=(e|es|ed|ing|ation|ations|er|ers)$)', lambda m: m.group(1)[0] + 's', f))
    if re.search(r'[aeiou]l(ed|ing|er|ers)$', f) and not re.search(r'[aeiou]{2}l', f):          # traveled → travelled
        out.add(re.sub(r'l(ed|ing|er|ers)$', r'll\1', f))
    return out


# ---------------------------------------------------------------- contracciones y posesivo

NEG = {"won't": 'will', "can't": 'can', "shan't": 'shall', "ain't": 'be'}
CLITIC = {"'re": ['are'], "'ve": ['have'], "'ll": ['will'], "'m": ['am'], "'d": ['had', 'would'], "'s": ['is', 'has', 'POS']}


def contraction_readings(w, keep_case=False):
    """lecturas posibles de una palabra con apóstrofo: «it's» → [[it, is], [it, has], [it, 'POS']]
       ('POS' = posesivo: «Ana's»). Una palabra sin contracción → []. keep_case conserva las mayúsculas
       de la primera pieza (para reconocer nombres propios: Ana's)"""
    w = norm(w)
    lw = w.lower()
    cut = lambda k: w[:k] if keep_case else lw[:k]
    if lw in NEG: return [[NEG[lw], 'not']]
    if lw.endswith("n't"): return [[cut(-3), 'not']]
    if lw == "let's": return [['let', 'us']]
    if lw.endswith("s'") and len(lw) > 2: return [[cut(-1), 'POS']]                # students' → students + posesivo
    for cl, reads in CLITIC.items():
        if lw.endswith(cl) and len(lw) > len(cl): return [[cut(-len(cl)), r] for r in reads]
    return []


# ---------------------------------------------------------------- formas de un término

def bare_term(term):
    """sin paréntesis ni signos: «look (for)» → look, «How much…?» → how much"""
    return re.sub(r'\([^)]*\)', '', norm(term)).replace('…', ' ').strip().rstrip('?!.').strip()


def piece_forms(word, pos, x, head):
    """formas de una pieza de un término; head = es la pieza que se flexiona"""
    w = word.lower()
    yes = lambda *keys: any(x.get(k) in (True, 'sí', 'si') for k in keys)     # en las fuentes «inc: sí»; en la ficha «uncountable»
    if not head: return {w}
    if pos == 'verbo': return verb_forms(w, regular=yes('reg', 'regular'))
    if pos == 'sustantivo':
        if yes('inc', 'uncountable') or x.get('plural') == 'sin plural': return {w}
        if x.get('plural'): return {w} | set(str(x['plural']).lower().split('/'))
        return {w} | plural_forms(w)
    if pos == 'adjetivo': return adjective_forms(w)
    if pos == 'adverbio': return {w} | comparative_forms(w)
    return {w}


def term_pieces(t):
    """→ [conjunto de formas de cada pieza] de un término; «wake up» → [{wake, woke, ...}, {up}]
       En los verbos se flexiona la primera pieza (give up); en lo demás, la última (free time → free times)."""
    x = t.get('extra') or {}
    pos = t.get('pos', '')
    out = []
    for variant in re.split(r'\s*/\s*', bare_term(t['term'])):
        ws = words(variant)
        if not ws: continue
        head = 0 if pos == 'verbo' else len(ws) - 1
        pieces = [piece_forms(w, pos, x, i == head) for i, w in enumerate(ws)]
        out.append([set().union(*(spelling_variants(f) for f in p)) for p in pieces])
    return out


def term_forms(t):
    """todas las formas (en minúscula) con las que puede aparecer un término del curso o alguna de sus piezas"""
    forms = set()
    for pieces in term_pieces(t):
        for p in pieces: forms |= p
    x = t.get('extra') or {}
    for f in str(x.get('formas') or '').split(): forms |= spelling_variants(f.lower())
    if x.get('uk'): forms |= {w.lower() for w in words(str(x['uk']))}
    return {f for f in forms if f}


def matches_unit(surface_words, t):
    """¿la secuencia de palabras es el término entero? («woke up» → wake up; «gave it up» no: van separadas)"""
    sw = [w.lower() for w in surface_words]
    return any(len(p) == len(sw) and all(s in f for s, f in zip(sw, p)) for p in term_pieces(t))


# ---------------------------------------------------------------- léxico

class Lexicon:
    """forma → nivel más bajo en que se conoce, y forma → términos del curso"""

    def __init__(self, levels):
        self.levels = levels
        self.rank = {lv: i for i, lv in enumerate(levels)}
        self.level = {}          # forma → rango
        self.terms = {}          # forma → [término]
        self.order = {}          # forma → orden de la primera lección que la enseña
        self.names = set()
        self.free = set()        # formas de base.txt y cognados: se pueden usar desde el principio de su nivel
        self.cognates = set()    # formas aceptadas como cognado transparente (salen en el informe)

    def add(self, form, level, term=None, order=None):
        f = form.lower()
        r = self.rank[level]
        if r < self.level.get(f, 99): self.level[f] = r
        if term is not None and term not in self.terms.setdefault(f, []): self.terms[f].append(term)
        if order is not None and order < self.order.get(f, 10 ** 9): self.order[f] = order

    def add_term(self, t, order=None):
        for f in term_forms(t): self.add(f, t['level'], t, order)

    def load_base(self, path, cognate=False):
        """líneas `nivel | lema | formas`. Con `#v` tras el lema se añade la conjugación; con `#s`, el plural;
           con `#adj`, comparativos y adverbio en -ly"""
        for line in open(path, encoding='utf-8'):
            if line.lstrip().startswith('#'): continue
            line = re.sub(r'\s#\s.*$', '', line).strip()            # comentario al final: « # ...»
            if not line: continue
            lv, lemma, *rest = [p.strip() for p in line.split('|')]
            kind = None
            m = re.match(r'^(.*?)\s*#(adj|s|v)$', lemma)
            if m: lemma, kind = m.group(1), m.group(2)
            forms = {lemma.lower()} | {f.lower() for f in ' '.join(rest).split()}
            if kind == 'adj': forms |= adjective_forms(lemma)
            elif kind == 's': forms |= plural_forms(lemma)
            elif kind == 'v': forms |= verb_forms(lemma)
            for g in set().union(*(spelling_variants(f) for f in forms)):
                self.add(g, lv)
                self.free.add(g)
                if cognate: self.cognates.add(g)

    def _known(self, w):
        f = norm(w).lower()
        if w in self.names or f in self.names: return 0
        return self.level.get(f)

    def rank_of(self, w):
        """→ (rango del nivel o None si no se conoce, forma que se usó para reconocerla)"""
        w = norm(w)
        r = self._known(w)
        if r is not None: return r, w.lower()
        # contracción o posesivo: vale la lectura más fácil cuyas piezas se conozcan todas
        best = None
        for reading in contraction_readings(w, keep_case=True):
            base = reading[0]
            rb = self._known(base)
            if rb is None and APOS not in base and '-' in base: rb = self.rank_of(base)[0]
            rest = [0 if p == 'POS' else self._known(p) for p in reading[1:]]
            if rb is None or any(x is None for x in rest): continue
            lvl = max([rb] + rest)
            if best is None or lvl < best[0]: best = (lvl, base.lower())
        if best: return best
        if '-' in w:          # well-known, twenty-one: se conocen todas las piezas
            rs = [self.rank_of(p)[0] for p in w.split('-')]
            if all(r is not None for r in rs): return max(rs), w.lower()
        return None, None

    def check(self, text, level, where, warnings, cognates_used=None, before=None):
        """avisa de palabras desconocidas, de un nivel superior a `level` o posteriores a la lección `before`"""
        max_rank = self.rank[level]
        for w in words(text):
            r, form = self.rank_of(w)
            if r is None: warnings.append(f'{where}: «{w}» no está en el curso ({text[:50]})')
            elif r > max_rank: warnings.append(f'{where}: «{w}» es de {self.levels[r]} ({text[:50]})')
            elif before is not None and w not in self.names and form not in self.free and self.order.get(form, -1) > before:
                warnings.append(f'{where}: «{w}» se enseña después de esta lección ({text[:50]})')
            if cognates_used is not None and form in self.cognates: cognates_used.add(w.lower())


def cloze_gaps(sents, choices):
    """cuántas frases de una guía pueden dar un hueco, como lo hace la app (src/core/lessons): los distractores de un
    hueco son las opciones de `c:` más las palabras entre corchetes de la guía, sin la respuesta ni las palabras de la
    frase, y hacen falta al menos 2. → (frases con hueco posible, frases)"""
    def toks(text): return [(re.sub(r"^[^\w]+|[^\w]+$", '', t.replace('[', '').replace(']', '')).lower(), '[' in t) for t in text.split()]
    pool = {c.lower() for c in choices}
    for s, _ in sents: pool |= {w for w, f in toks(s['text']) if f and w}
    ok = 0
    for s, _ in sents:
        tk = toks(s['text'])
        here = {w for w, _ in tk}
        if any(f and w and len(pool - here) >= 2 for w, f in tk): ok += 1
    return ok, len(sents)


def split_choices(spec):
    """opciones de la línea `c:` de una guía. Sin « | » se parte por espacios (una palabra por opción);
    con « | » (con espacios a los lados) cada trozo es una opción y puede tener varias palabras"""
    if ' | ' in spec: return [o.strip() for o in spec.split(' | ') if o.strip()]
    return spec.split()
