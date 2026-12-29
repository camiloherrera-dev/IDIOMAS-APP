#!/usr/bin/env python3
"""
Construye el curso de inglés a partir de las fuentes de esta carpeta (derivado del generador de alemán,
con la regla de cognados del portugués):

  curso/{a1,a2,b1,b2,c1,ex}.txt   esqueleto del curso: unidades, lecciones de vocabulario y sus palabras
  frases/{nivel}.txt        frases en contexto: She [woke up=wake up] late. | Ella se despertó tarde.
  gramatica/{nivel}.txt     puntos gramaticales con explicación y frases
  escucha/{nivel}.txt       diálogos de escucha
  lecturas/{nivel}.txt      lecturas con preguntas
  base.txt                  palabras gramaticales y sus formas (no son tarjetas, pero se pueden usar)
  cognados.txt              cognados transparentes: se aceptan en las frases sin tarjeta (decisión 4 del plan)
  irregulares.txt           verbos irregulares (pasado y participio): lematización y fichas
  nombres.txt               nombres propios
  pruebas/{nivel}.txt       banco de las pruebas de nivel, la ubicación y los simulacros (ver pruebas.py)

Escribe src/languages/en/content/{vocab,units,grammar,exams}/, legacy.json y legacy-lessons.json.

Uso: python3 content-src/en/build.py [--report] [--strict] [--cobertura] [--borrador]
  --report     muestra los avisos (palabras fuera de nivel, lecciones con pocas frases)
  --strict     además avisa si una frase usa una palabra que se enseña después de su lección
  --cobertura  compara el vocabulario con la NGSL y la NAWL (referencia/ngsl.csv y referencia/nawl.csv,
               fuera de git; ver INVESTIGACION.md, sección 2)
  --borrador   acepta palabras sin id (les pone uno provisional): lo usa probar_tanda.py antes de --aplicar
  --sin-afi    no llena el AFI que falta (sin referencia/cmudict.dict; ver afi.py). Sin esta opción y sin el
               diccionario, la versión final da error para no publicar fichas sin pronunciación

Formato de curso/*.txt:
  == <id unidad> | <nivel> | <título> | <descripción> | [sin-repaso]
  -- <id lección> | <título> | [intro=<guía>]
  kitchen = cocina #s            ← palabra nueva: «término = significado #clase»; debajo, con dos espacios:
    id: en-a1-0101               obligatorio (probar_tanda.py --aplicar lo pone); nunca se cambia
    ipa: ˈkɪtʃən                 AFI sin barras (estadounidense). Si falta, sale del CMUdict (afi.py);
                                 obligatorio en homógrafos (read, live…) y si el diccionario no trae la palabra
    tags: casa
    ej: The kitchen is small. = La cocina es pequeña.
    n: nota para la ficha
    def: a room where food is cooked      definición corta en inglés (desde B1)
    col: make a decision                  colocación frecuente (desde B1)
    pat: + -ing                           verbos: patrón (to + inf, + -ing, + preposición)
    inc: sí                               sustantivos incontables (advice, information)
    pl: children                          plural irregular (también «child, children = niño #s»)
    reg: sí                               verbo regular aunque irregulares.txt lo tenga (lie «mentir»)
    ff: sí                                falso amigo
    uk: colour                            ortografía británica (se acepta también)
    formas: ...                           formas que el generador no deduce
  + en-a1-0005                   ← palabra ya presentada que esta lección repasa
Clases: #s sustantivo, #v verbo, #adj, #adv, #prep, #conj, #pron, #num, #expr, #interj, #det.
Los verbos irregulares toman pasado y participio de irregulares.txt y la ficha los muestra.
"""
import json, re, sys, os, glob, collections, unicodedata

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import banco
from lemas import split_choices, cloze_gaps, Lexicon, words, term_forms, term_pieces, matches_unit, bare_term, IRREGULAR
import afi

OUT = os.path.join(HERE, '..', '..', 'src', 'languages', 'en', 'content')
REPORT, STRICT, COVERAGE, DRAFT = '--report' in sys.argv, '--strict' in sys.argv, '--cobertura' in sys.argv, '--borrador' in sys.argv
NO_IPA = '--sin-afi' in sys.argv
LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'EX']   # EX = pista de examen (IELTS o TOEFL)
KEY = {'ipa': 'ipa', 'def': 'def', 'col': 'collocation', 'pat': 'pattern', 'inc': 'uncountable', 'pl': 'plural', 'reg': 'regular',
       'ff': 'falseFriend', 'uk': 'uk', 'formas': 'formas'}
YES = ('sí', 'si', 'true')
FLAGS = ('inc', 'reg', 'ff')         # campos sí/no
ID = re.compile(r'^en-(a1|a2|b1|b2|c1|ex)-\d{4}$')
TIMED_FROM = 'B1'          # lecturas con límite de tiempo desde este nivel
SPANISH_QUESTIONS = {'A1'}  # niveles en que las preguntas de las lecturas van en español
errors, warnings, cognates_used = [], [], set()


def src(*p): return os.path.join(HERE, *p)


def slug(s):
    s = ''.join(c for c in unicodedata.normalize('NFD', s.lower()) if not unicodedata.combining(c))
    return re.sub(r'[^a-z0-9]+', '-', s.replace("'", '')).strip('-')


def bare(term):
    """la palabra sin paréntesis ni signos, en minúscula: clave para buscarla"""
    return bare_term(term).lower()


POS_TAG = {'adj': 'adjetivo', 'adv': 'adverbio', 'num': 'número', 'prep': 'preposición', 'conj': 'conjunción', 'expr': 'expresión',
           'interj': 'interjección', 'pron': 'pronombre', 'det': 'determinante', 'v': 'verbo', 's': 'sustantivo'}


def shorthand(en, es):
    """forma corta de una palabra nueva → (término, significado, pos, extra)
       kitchen = cocina #s          child, children = niño #s          go = ir #v          cheap = barato #adj"""
    pos, extra = None, {}
    m = re.search(r' #(\w+)$', es)
    if m and m.group(1) in POS_TAG: pos, es = POS_TAG[m.group(1)], es[:m.start()].strip()
    if pos == 'sustantivo' and ', ' in en:
        en, pl = [x.strip() for x in en.split(', ', 1)]
        extra['plural'] = pl
    return en, es, pos, extra


# ---------------------------------------------------------------- esqueleto: unidades, lecciones y palabras
units, terms = [], []
for lv in LEVELS:
    path = src('curso', f'{lv.lower()}.txt')
    if not os.path.exists(path): continue
    unit = lesson = term = None
    for ln, raw in enumerate(open(path, encoding='utf-8'), 1):
        raw = raw.rstrip('\n')
        where = f'curso/{lv.lower()}.txt:{ln}'
        if not raw.strip() or raw.startswith('#'): continue
        if raw.startswith('== '):
            p = [x.strip() for x in raw[3:].split('|')]
            if len(p) < 4: errors.append(f'{where}: la unidad necesita id | nivel | título | descripción'); continue
            unit = {'id': p[0], 'level': p[1], 'title': p[2], 'description': p[3], 'flags': set(p[4].split()) if len(p) > 4 else set(), 'lessons': []}
            if unit['level'] not in LEVELS: errors.append(f'{where}: nivel desconocido {unit["level"]}')
            units.append(unit); lesson = term = None
        elif raw.startswith('-- '):
            p = [x.strip() for x in raw[3:].split('|')]
            if unit is None or len(p) < 2: errors.append(f'{where}: lección sin unidad o sin título'); continue
            opts = dict(o.split('=', 1) for o in p[2].split()) if len(p) > 2 and p[2] else {}
            lesson = {'id': p[0], 'title': p[1], 'opts': opts, 'terms': []}
            unit['lessons'].append(lesson); term = None
        elif lesson is None:
            errors.append(f'{where}: palabra fuera de una lección')
        elif raw.startswith('+ '):
            lesson['terms'].append(raw[2:].strip()); term = None
        elif raw.startswith('  '):
            k, _, v = raw.strip().partition(':')
            v = v.strip()
            if term is None: errors.append(f'{where}: campo sin palabra'); continue
            if k == 'id': term['id'] = v
            elif k == 'pos': term['pos'] = v
            elif k == 'tags': term['tags'] = [x.strip() for x in v.split(',') if x.strip()]
            elif k == 'n': term['notes'] = v
            elif k == 'ej':
                de, sep, es = v.partition(' = ')
                if not sep: errors.append(f'{where}: el ejemplo necesita «inglés = español»'); continue
                term['examples'].append({'text': de.strip(), 'translation': es.strip()})
            elif k in FLAGS: term['extra'][KEY[k]] = v in YES
            elif k in KEY: term['extra'][KEY[k]] = v
            else: errors.append(f'{where}: campo desconocido «{k}»')
        elif raw.startswith(' '): errors.append(f'{where}: un campo necesita dos espacios exactos')
        else:
            de, sep, es = raw.partition(' = ')
            if not sep: errors.append(f'{where}: se esperaba «palabra = significado»'); continue
            de, es, pos, extra = shorthand(de.strip(), es.strip())
            term = {'id': None, 'term': de, 'meaning': {'es': es}, 'pos': pos, 'examples': [], 'tags': [],
                    'level': unit['level'], 'extra': extra, '_where': where}
            lesson['terms'].append(term); terms.append(term)

by_id, by_bare = {}, collections.defaultdict(list)
for t in terms:
    if not t['pos']: errors.append(f"{t['_where']}: «{t['term']}» necesita pos: (o una marca #v, #s, #adj…)"); t['pos'] = 'expresión'
    x = t['extra']
    if t['pos'] == 'verbo' and not x.get('regular'):
        head, *rest = bare(t['term']).split() or ['']
        if head in IRREGULAR:                       # pasado y participio para la ficha (woke up, woken up)
            tail = ''.join(' ' + w for w in rest)
            x['past'], x['pp'] = (' / '.join(f + tail for f in IRREGULAR[head][i]) for i in (0, 1))
    if x.get('uncountable') and x.get('plural'): errors.append(f"{t['_where']}: «{t['term']}» es incontable y tiene plural")
    if not t['id']:
        if not DRAFT: errors.append(f"{t['_where']}: «{t['term']}» no tiene id (pónselo con probar_tanda.py --aplicar)")
        t['id'] = 'en-x-' + slug(bare(t['term']))
    elif not ID.match(t['id']): errors.append(f"{t['_where']}: el id {t['id']} no tiene la forma en-<nivel>-<nnnn>")
    if t['id'] in by_id: errors.append(f"{t['_where']}: id repetido {t['id']}")
    by_id[t['id']] = t
    by_bare[bare(t['term'])].append(t)

# AFI que falta: del CMUdict (pronunciación estadounidense)
auto_ipa = []
if not NO_IPA and not afi.available():
    if DRAFT: print('(sin referencia/cmudict.dict: el AFI que falta no se revisa; python3 content-src/en/afi.py --bajar)')
    else: errors.append('falta referencia/cmudict.dict para el AFI: python3 content-src/en/afi.py --bajar (o --sin-afi)')
elif not NO_IPA:
    for t in terms:
        if t['extra'].get('ipa'): continue
        ipa, missing, homographs = afi.ipa_of_term(words(re.split(r'\s*/\s*', bare_term(t['term']))[0]), t['pos'])
        if missing: warnings.append(f"{t['_where']}: «{t['term']}» no está en el CMUdict ({' '.join(missing)}): escribe ipa:")
        elif homographs: warnings.append(f"{t['_where']}: «{t['term']}» se pronuncia distinto según el sentido: escribe ipa:")
        else: t['extra']['ipa'] = ipa; auto_ipa.append(f"{t['term']} /{ipa}/")

for key, same in by_bare.items():
    if len(same) > 1 and len({t['pos'] for t in same}) < len(same):
        errors.append(f"«{key}» está dos veces en el curso ({', '.join(t['id'] for t in same)}): deja una y usa «+ id» en la otra lección")
lessons_flat = [(u, l) for u in units for l in u['lessons']]
lesson_order = {l['id']: i for i, (u, l) in enumerate(lessons_flat)}
if len(lesson_order) != len(lessons_flat): errors.append('hay ids de lección repetidos en curso/')
if len({u['id'] for u in units}) != len(units): errors.append('hay ids de unidad repetidos en curso/')
unit_index = {u['id']: i for i, u in enumerate(units)}
first_lesson = {}      # id de término → orden de la lección que lo presenta
for i, (u, l) in enumerate(lessons_flat):
    for k, t in enumerate(l['terms']):
        if isinstance(t, str):
            if t not in by_id: errors.append(f"{l['id']}: «+ {t}» no existe")
            continue
        first_lesson[t['id']] = i

lx = Lexicon(LEVELS)
for t in terms: lx.add_term(t, first_lesson[t['id']])
if os.path.exists(src('base.txt')): lx.load_base(src('base.txt'))
if os.path.exists(src('cognados.txt')): lx.load_base(src('cognados.txt'), cognate=True)
if os.path.exists(src('nombres.txt')): lx.names = set(open(src('nombres.txt'), encoding='utf-8').read().split())


def level_of_order(i): return lessons_flat[i][0]['level']


# ---------------------------------------------------------------- frases en contexto
FOCUS = re.compile(r'\[([^\]=]+)(?:=([^\]]+))?\]')


def find_term(surface, hint, where):
    if hint:
        cands = [by_id[hint]] if hint in by_id else by_bare.get(bare(hint), [])
        if not cands: errors.append(f'{where}: «{hint}» no es una palabra del curso'); return None
        return cands[0]
    sw = words(surface)
    cands = list({t['id']: t for w in sw for t in lx.terms.get(w.lower(), [])}.values())
    exact = [t for t in cands if bare(t['term']) == surface.lower()]
    if len(exact) == 1: return exact[0]
    if len(sw) > 1:      # [woke up]: el término de varias piezas que coincide entero
        units_ = [t for t in cands if matches_unit(sw, t)]
        if len(units_) == 1: return units_[0]
    if len(cands) > 1:   # una palabra suelta es antes su propio término que la expresión que la contiene
        simple = [t for t in cands if ' ' not in bare(t['term'])]
        if simple: cands = simple
    if len(cands) == 1: return cands[0]
    if not cands: errors.append(f'{where}: [{surface}] no corresponde a ninguna palabra del curso')
    else: errors.append(f"{where}: [{surface}] es ambigua ({', '.join(t['term'] for t in cands[:4])}): escribe [{surface}=palabra]")
    return None


def parse_sentence(line, where, resolve=True):
    """→ (texto con [foco], texto llano, traducción, términos foco) o None"""
    if '|' not in line: errors.append(f'{where}: falta la traducción: {line}'); return None
    de, es = [x.strip() for x in line.split('|', 1)]
    focus = []
    def mark(m):
        if resolve:
            t = find_term(m.group(1).strip(), (m.group(2) or '').strip(), where)
            if t: focus.append(t)
        return ' '.join(f'[{w}]' for w in m.group(1).split())
    text = FOCUS.sub(mark, de)
    if '[' not in text: errors.append(f'{where}: sin palabra foco: {de}'); return None
    for tok in text.split():
        if '[' in tok and not re.fullmatch(r'[^\[\]]*\[[^\[\]]+\][^\[\]]*', tok): errors.append(f'{where}: corchetes mal puestos en «{tok}»')
    return text, re.sub(r'[\[\]]', '', text), es, focus


def read_lines(kind, lv):
    path = src(kind, f'{lv.lower()}.txt')
    if not os.path.exists(path): return
    for ln, line in enumerate(open(path, encoding='utf-8'), 1):
        line = line.strip()
        if line and not line.startswith('#'): yield f'{kind}/{lv.lower()}.txt:{ln}', line


lesson_sentences = collections.defaultdict(list)    # id de lección → frases
term_example = {}
stats = collections.Counter()
for lv in LEVELS:
    for where, line in read_lines('frases', lv):
        parsed = parse_sentence(line, where)
        if not parsed or not parsed[3]: continue
        text, plain, es, focus = parsed
        target = max(first_lesson[t['id']] for t in focus)
        u, l = lessons_flat[target]
        lesson_sentences[l['id']].append({'text': text, 'tr': es})
        stats[f'frases {u["level"]}'] += 1
        for t in focus: term_example.setdefault(t['id'], {'text': plain, 'translation': es})
        lx.check(plain, u['level'], where, warnings, cognates_used, before=target if STRICT else None)


# ---------------------------------------------------------------- gramática, escucha y lecturas
def read_blocks(kind, lv):
    path = src(kind, f'{lv.lower()}.txt')
    blocks, cur = [], None
    if not os.path.exists(path): return blocks
    for line in open(path, encoding='utf-8'):
        line = line.rstrip('\n')
        if line.startswith('== '):
            head = [x.strip() for x in line[3:].split('|')]
            cur = {'head': [h for h in head if not h.startswith('@')], 'at': next((h[1:] for h in head if h.startswith('@')), None), 'lines': []}
            blocks.append(cur)
        elif cur is not None: cur['lines'].append(line)
    return blocks


def anchor(b, where):
    """dónde va el bloque: una unidad o justo después de una lección de vocabulario"""
    at = b['at']
    if at and at not in unit_index and at not in lesson_order: errors.append(f'{where}: @{at} no es una unidad ni una lección'); return None
    return at


GAPS_MIN = 4
info_notes = []     # informativas (líneas «i» de --report): nunca son error ni cuentan como aviso, ni con --strict


grammar, listening, readings = collections.defaultdict(list), collections.defaultdict(list), collections.defaultdict(list)
guides_out = {}
for lv in LEVELS:
    for gi, b in enumerate(read_blocks('gramatica', lv)):
        gid = b['head'][0]
        where = f'gramatica/{lv.lower()}.txt [{gid}]'
        keep = len(b['head']) > 1 and b['head'][1] == 'keep'      # la guía ya existe en content/grammar
        title = b['head'][1] if len(b['head']) > 1 else gid
        summary = b['head'][2] if len(b['head']) > 2 else ''
        if len(b['head']) > 3: info_notes.append(f"{where}: el encabezado tiene {len(b['head'])} campos y solo se usan «id | título | resumen | @anclaje»: se ignora «{b['head'][3]}»")
        body, sents, choices, lesson_title, order = [], [], [], None, None
        for line in b['lines']:
            if line.startswith('>'): body.append(line[2:] if line[1:2] == ' ' else line[1:])
            elif line.startswith('c:'): choices += split_choices(line[2:])
            elif line.startswith('t:'): lesson_title = line[2:].strip()
            elif line.startswith('o:'): order = int(line[2:])
            elif line.strip() and not line.startswith('#'):
                parsed = parse_sentence(line.strip(), where, resolve=False)
                if not parsed: continue
                text, plain, es, _ = parsed
                lx.check(plain, lv, where, warnings, cognates_used)
                sents.append(({'text': text, 'tr': es}, plain))
        if len(sents) < 4: errors.append(f'{where}: una lección de gramática necesita al menos 4 frases')
        gaps, total = cloze_gaps(sents, choices)
        if sents and gaps < min(GAPS_MIN, total):
            info_notes.append(f'{where}: solo {gaps} de {total} frases dan un hueco de «Completa la frase» (hacen falta 2 distractores por hueco; amplía `c:`)')
        if not keep:
            if not summary or not body: errors.append(f'{where}: falta el resumen o la explicación')
            md = f'---\ntitle: {title}\nsummary: {summary}\nlevel: {lv}\norder: {order or (LEVELS.index(lv) + 1) * 100 + gi + 10}\n---\n\n'
            md += '\n'.join(body).strip() + '\n\n## Ejemplos\n\n```ejemplos\n' + '\n'.join(f"{plain} | {s['tr']}" for s, plain in sents) + '\n```\n'
            guides_out[gid] = md
        grammar[lv].append({'id': gid, 'title': lesson_title or (None if keep else title), 'sentences': [s for s, _ in sents],
                            'choices': list(dict.fromkeys(choices)), 'at': anchor(b, where)})

    for b in read_blocks('escucha', lv):
        title = b['head'][0]
        where = f'escucha/{lv.lower()}.txt [{title}]'
        exs, cur = [], None
        for line in b['lines'] + ['']:
            line = line.strip()
            if line.startswith('#'): continue
            if not line:
                if cur:
                    if cur.get('answer') is None or len(cur['options']) < 3 or not cur['question']: errors.append(f'{where}: diálogo incompleto: {cur["turns"][:1]}')
                    exs.append(cur); cur = None
                continue
            cur = cur or {'type': 'dialogue', 'turns': [], 'question': '', 'options': []}
            tag, _, rest = line.partition(' ')
            rest = rest.strip()
            english = None
            if tag in ('F:', 'M:', 'N:'): cur['turns'].append({'s': tag[0], 'text': rest}); english = rest
            elif tag == 'Q:': cur['question'] = rest; english = None if lv in SPANISH_QUESTIONS else rest
            elif tag == '+': cur['answer'] = len(cur['options']); cur['options'].append(rest); english = None if lv in SPANISH_QUESTIONS else rest
            elif tag == '-': cur['options'].append(rest); english = None if lv in SPANISH_QUESTIONS else rest
            elif tag == '=': cur['tr'] = rest
            elif tag == '~': cur['skill'] = rest
            else: errors.append(f'{where}: línea no reconocida: {line}')
            if english: lx.check(english, lv, where, warnings, cognates_used)
        if not exs: errors.append(f'{where}: sin diálogos')
        listening[lv].append({'id': f'en-{lv.lower()}-e-{slug(title)}', 'title': title, 'exercises': exs, 'at': anchor(b, where)})

    for b in read_blocks('lecturas', lv):
        title = b['head'][0]
        where = f'lecturas/{lv.lower()}.txt [{title}]'
        paras, tr, qs, write = [], '', [], None
        for line in b['lines']:
            line = line.strip()
            if not line or line.startswith('#'): continue
            tag, _, rest = line.partition(' ')
            rest = rest.strip()
            if tag == 'T:': paras.append(rest)
            elif tag == '=': tr = rest
            elif tag == 'Q:': qs.append({'question': rest, 'options': []})
            elif tag == '+' and qs: qs[-1]['answer'] = len(qs[-1]['options']); qs[-1]['options'].append(rest)
            elif tag == '-' and qs: qs[-1]['options'].append(rest)
            elif tag == 'W:':     # consigna | palabras obligatorias | mínimo de palabras | texto modelo | traducción
                parts = [x.strip() for x in rest.split('|')]
                if len(parts) != 5: errors.append(f'{where}: W: necesita 5 campos'); continue
                # palabras obligatorias separadas por comas si alguna tiene varias piezas (wake up, breakfast)
                must = [x.strip() for x in parts[1].split(',')] if ',' in parts[1] else parts[1].split()
                forms = []
                used = {w.lower() for w in words(parts[3])}
                for w in must:
                    t = (by_bare.get(bare(w)) or [None])[0]
                    if t and ' ' in bare(t['term']):      # de un verbo frasal cuenta la pieza que se conjuga
                        pieces = term_pieces(t)[0]
                        fs = sorted(pieces[0 if t['pos'] == 'verbo' else len(pieces) - 1])
                    else: fs = sorted(term_forms(t)) if t else [w.lower()]
                    if not t: errors.append(f'{where}: W: «{w}» no es una palabra del curso')
                    if not used & set(fs): errors.append(f'{where}: el texto modelo no usa «{w}»')
                    forms.append(fs)
                if len(words(parts[3])) < int(parts[2]): errors.append(f'{where}: el texto modelo es más corto que el mínimo')
                lx.check(parts[3], lv, where, warnings, cognates_used)
                write = {'type': 'compose', 'prompt': parts[0], 'must': must, 'mustForms': forms, 'minWords': int(parts[2]), 'model': parts[3], 'modelTr': parts[4]}
            else: errors.append(f'{where}: línea no reconocida: {line}')
        if not paras or not tr or not qs: errors.append(f'{where}: falta texto, traducción o preguntas'); continue
        for p in paras: lx.check(p, lv, where, warnings, cognates_used)
        text = '\n'.join(' '.join(p.split()) for p in paras)
        n_words = len(words(text))
        exs = []
        for qi, q in enumerate(qs):
            if q.get('answer') is None or len(q['options']) < 3: errors.append(f'{where}: pregunta incompleta: {q["question"]}'); continue
            if lv not in SPANISH_QUESTIONS:
                for o in [q['question']] + q['options']: lx.check(o, lv, where, warnings, cognates_used)
            ex = {'type': 'reading', 'title': title, 'text': text, 'tr': tr, **q, 'part': [qi + 1, len(qs)]}
            if LEVELS.index(lv) >= LEVELS.index(TIMED_FROM): ex['seconds'] = int(round((25 + n_words * 0.75) / 5) * 5) if qi == 0 else 30
            exs.append(ex)
        if write: exs.append(write)
        orders = [lx.order[w.lower()] for w in words(text) if w.lower() in lx.order]
        readings[lv].append({'id': f'en-{lv.lower()}-r-{slug(title)}', 'title': title if re.match(r'lectura\s*:', title, re.I) else f'Lectura: {title}', 'exercises': exs, 'orders': orders,
                             'at': anchor(b, where), 'n': len(set(words(text.lower())))})
        stats[f'lecturas {lv}'] += 1


# ---------------------------------------------------------------- banco de las pruebas de nivel (pruebas.py)
import pruebas
exam_banks = pruebas.parse(lambda name: src('pruebas', name), LEVELS, lx, warnings, errors, cognates_used,
                           lambda gid: gid in guides_out or os.path.exists(os.path.join(OUT, 'grammar', f'{gid}.md')))
for lv, bank in exam_banks.items():
    stats[f'prueba {lv}'] = len(bank['items']) + sum(len(t['questions']) for t in bank['texts'])


# ---------------------------------------------------------------- escribir
def clean(t):
    d = {k: v for k, v in t.items() if not k.startswith('_')}
    if not d['examples'] and t['id'] in term_example: d['examples'] = [term_example[t['id']]]
    if not d['extra']: del d['extra']
    return d


def dump(path, data):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=1); f.write('\n')


def spread(items, n):
    out = collections.defaultdict(list)
    for i, it in enumerate(items): out[min(n - 1, int((i + 0.5) * n / len(items)))].append(it)
    return out


if errors:
    for e in errors: print('✗', e)
    sys.exit(1)

for old in glob.glob(os.path.join(OUT, 'vocab', '*.json')) + glob.glob(os.path.join(OUT, 'units', '*.json')): os.remove(old)
for lv in LEVELS:
    own = [clean(t) for t in terms if t['level'] == lv]
    if own: dump(os.path.join(OUT, 'vocab', f'{lv.lower()}.json'), own)
os.makedirs(os.path.join(OUT, 'grammar'), exist_ok=True)
for gid, md in guides_out.items(): open(os.path.join(OUT, 'grammar', f'{gid}.md'), 'w', encoding='utf-8').write(md)
for old in glob.glob(os.path.join(OUT, 'exams', '*.json')): os.remove(old)
for lv, bank in exam_banks.items(): dump(os.path.join(OUT, 'exams', f'{lv.lower()}.json'), bank)
guide_title = {}
for p in glob.glob(os.path.join(OUT, 'grammar', '*.md')):
    fm = re.search(r'^title:\s*(.+)$', open(p, encoding='utf-8').read(), re.M)
    guide_title[os.path.basename(p)[:-3]] = fm.group(1).strip() if fm else os.path.basename(p)[:-3]

n_lessons, all_ids = collections.Counter(), set()
for lv in LEVELS:
    us = [u for u in units if u['level'] == lv]
    if not us: continue
    placed = collections.defaultdict(list)        # id de unidad o de lección → [(tipo, dato)]
    for kind, items in (('grammar', grammar[lv]), ('listening', listening[lv])):
        free = [it for it in items if not it['at']]
        for it in items:
            if it['at']: placed[it['at']].append((kind, it))
        for ui, its in spread(free, len(us)).items():
            for it in its: placed[us[ui]['id']].append((kind, it))
    last_order = [lesson_order[u['lessons'][-1]['id']] if u['lessons'] else -1 for u in us]
    for r in readings[lv]:
        if r['at']: placed[r['at']].append(('reading', r)); continue
        # primera unidad (pasado el primer tercio del nivel) en la que casi todas sus palabras ya se enseñaron
        allow, need = max(3, round(r['n'] * 0.08)), len(us) // 3
        while need < len(us) - 1 and sum(1 for o in r['orders'] if o > last_order[need]) > allow: need += 1
        placed[us[need]['id']].append(('reading', r))
        if REPORT: print(f"  lectura {lv} «{r['title']}» → {us[need]['id']}")
    for u in us:
        out = []
        def add(lid, kind, title, **extra):
            if lid in all_ids: errors.append(f'id de lección repetido: {lid}')
            all_ids.add(lid)
            out.append({'id': lid, 'unit': u['id'], 'title': title, 'level': lv, 'kind': kind, **extra})
            n_lessons[f'{lv} {kind}'] += 1
        def add_extra(kind, it):
            if kind == 'grammar':
                if it['id'] not in guide_title: errors.append(f"la guía {it['id']} no existe"); return
                add(f"en-g-{it['id']}", 'grammar', it['title'] or guide_title[it['id']], intro=it['id'], skill=it['id'],
                    sentences=it['sentences'], **({'choices': it['choices']} if it['choices'] else {}))
            else: add(it['id'], kind, it['title'], exercises=it['exercises'])
        for l in u['lessons']:
            ids = [t if isinstance(t, str) else t['id'] for t in l['terms']]
            extra = {}
            if l['opts'].get('intro'):
                extra['intro'] = l['opts']['intro']
                if extra['intro'] not in guide_title: errors.append(f"{l['id']}: la guía {extra['intro']} no existe")
            extra['vocab'] = ids
            manual = src('manual', f"{l['id']}.json")
            sents = lesson_sentences.get(l['id'], [])
            if os.path.exists(manual): extra['exercises'] = json.load(open(manual, encoding='utf-8'))
            else:
                extra['drill'] = True
                if len(sents) < 2: warnings.append(f"{l['id']} ({l['title']}): solo {len(sents)} frase(s)")
            if sents:
                extra['sentences'] = sents
                # opciones para los huecos: formas tal como aparecen en las frases de la unidad (no los lemas)
                forms = [w for l2 in u['lessons'] for sn in lesson_sentences.get(l2['id'], []) for w in re.findall(r'\[([^\]]+)\]', sn['text'])]
                extra['choices'] = list(dict.fromkeys(forms))
            add(l['id'], 'vocab', l['title'], **extra)
            for kind, it in placed.get(l['id'], []): add_extra(kind, it)
        for want in ('grammar', 'listening', 'reading'):
            for kind, it in placed.get(u['id'], []):
                if kind == want: add_extra(kind, it)
        if 'sin-repaso' not in u['flags']: add(f"{u['id']}-rep", 'review', f"Repaso: {u['title']}")
        dump(os.path.join(OUT, 'units', f"{lv.lower()}-u{unit_index[u['id']] + 1:02d}.json"),
             {'id': u['id'], 'title': u['title'], 'description': u['description'], 'level': lv, 'lessons': out})

# ---------------------------------------------------------------- pronunciación (unidad 0 de A1)
def read_pronunciation():
    """pronunciacion.txt → lecciones de la unidad 0 (formato explicado al inicio de ese archivo)"""
    lessons, cur, where = [], None, ''
    bad = lambda why: errors.append(f'{where}: {why}')
    if not os.path.exists(src('pronunciacion.txt')): return lessons
    for ln, line in enumerate(open(src('pronunciacion.txt'), encoding='utf-8'), 1):
        line, where = line.strip(), f'pronunciacion.txt:{ln}'
        if not line or line.startswith('#'): continue
        if line.startswith('== '):
            p = [x.strip() for x in line[3:].split('|')]
            guide = p[2] if len(p) > 2 else None
            if len(p) < 2: bad('se espera «== id | título | guía»'); continue
            if guide and guide not in guide_title: bad(f'la guía {guide} no existe')
            cur = {'id': f'en-a1-u00-{p[0]}', 'unit': 'en-a1-u00', 'title': p[1], 'level': 'A1', 'kind': 'grammar' if guide else 'listening',
                   'optional': True, **({'intro': guide, 'skill': guide} if guide else {}), 'exercises': []}
            if cur['id'] in all_ids: bad(f"id de lección repetido: {cur['id']}")
            all_ids.add(cur['id']); lessons.append(cur)
            continue
        tag, _, rest = line.partition(':')
        p = [x.strip() for x in rest.split('|')]
        if cur is None or not all(p): bad('línea fuera de una lección o con un campo vacío'); continue
        if tag == 'par' and len(p) == 2:
            ws, trs = [[x.strip() for x in f.split(' / ')] for f in p]
            if len(ws) not in (2, 3) or len(ws) != len(trs) or len(set(ws)) != len(ws): bad('par: 2 o 3 palabras distintas, cada una con su significado'); continue
            ex = {'type': 'sound-pair', 'words': [{'text': w, 'tr': t} for w, t in zip(ws, trs)]}
        elif tag == 'mc' and len(p) >= 4:
            if len(set(p[2:])) != len(p) - 2: bad('mc: opciones repetidas')
            ex = {'type': 'multiple-choice', 'question': p[0], 'prompt': p[1].rstrip('*'), 'options': p[2:], 'answer': 0,
                  **({'reveal': p[1].rstrip('*')} if p[1].endswith('*') else {})}
        elif tag == 'dic' and len(p) == 2:
            ex = {'type': 'gap-write', 'instruction': 'Escribe lo que oyes', 'audioText': p[0], 'answers': [p[0]], 'strict': True, 'solution': f'{p[0]} = {p[1]}'}
        elif tag == 'fuerza' and len(p) >= 4:
            for o in p[2:]:
                if o.replace('·', '').lower() != p[0] and o.replace('·', '').lower() != p[0]: bad(f'fuerza: «{o}» no es «{p[0]}» en sílabas')
                if sum(any(c.isupper() for c in s) for s in o.split('·')) != 1: bad(f'fuerza: «{o}» necesita una sola sílaba en mayúsculas')
            ex = {'type': 'listen-choose', 'question': '¿Dónde va la fuerza?', 'audioText': p[0], 'tr': p[1], 'targetOptions': True, 'options': p[2:], 'answer': 0}
        else: bad(f'línea no reconocida: {line}'); continue
        cur['exercises'].append(ex)
    return lessons


pron = read_pronunciation()
if pron:
    dump(os.path.join(OUT, 'units', 'a1-u00.json'),
         {'id': 'en-a1-u00', 'title': 'Pronunciación: sonidos y letras', 'boss': False, 'level': 'A1', 'lessons': pron,
          'description': 'El inglés no se lee como se escribe, y tiene sonidos que el español no usa. Aquí entrenas el oído con parejas de palabras que solo cambian en un sonido, y aprendes las reglas de lectura más útiles. Es opcional y puedes volver cuando quieras.'})

# Unidad 0 de cada nivel (desde A2): repaso de la gramática de los niveles anteriores, una frase por punto y
# distinta cada vez (cada punto aporta todas sus frases; la app elige una por sesión). No bloquea nada, no tiene
# jefe y lo fallado queda como punto débil en «Refuerza». Los niveles largos se parten en lecciones de ~12 puntos.
REPASO_SIN = {'correo-informal', 'telefono', 'pedir-ayuda', 'cantidades-receta', 'puntuacion-c1'}   # frases hechas o puntuación, no estructura
REPASO_PUNTOS = 12
# Las preguntas salen del banco escrito a mano (repaso/<nivel>.txt, ver banco.py); si un punto no está en el banco, de su guía.
FREE_ORDER = re.compile(r"\b(yesterday|tomorrow|today|tonight|now|last|this (morning|time|year)|every|always|here|there|early|late|soon|"
                        r"also|already|probably|on (sunday|monday|friday|saturday)s?|at (night|home|six|one)|in (june|may|july)|for|since|and)\b", re.I)
bank = {lv: banco.load(read_lines('repaso', lv), {g['id'] for g in grammar[lv]},
                       lambda t, where, lv=lv: lx.check(t, lv, where, warnings, cognates_used), FREE_ORDER, warnings.append) for lv in LEVELS[:4]}
for lv in LEVELS[:4]:
    for g in grammar[lv]:
        if bank[lv] and g['id'] not in REPASO_SIN and g['id'] not in bank[lv] and len(g['sentences']) >= 4: warnings.append(f"repaso/{lv.lower()}.txt: falta el punto «{g['id']}»")
for li, lv in enumerate(LEVELS[:5]):
    if li < 1: continue
    uid = f'en-{lv.lower()}-u00'
    lessons = []
    for k in range(li):
        prev = LEVELS[k]
        pts = [g for g in grammar[prev] if g['id'] not in REPASO_SIN and len(g['sentences']) >= 4]
        if not pts: continue
        parts = -(-len(pts) // REPASO_PUNTOS)
        size = -(-len(pts) // parts)
        for c in range(parts):
            chunk = pts[c * size:(c + 1) * size]
            sents, chs = [], []
            for g in chunk:
                if g['id'] in bank[prev]: sents += bank[prev][g['id']]; continue
                # las 5 frases más largas del punto (más contexto, más exigente que «I am a friend»); sin perder el orden
                longest = sorted(sorted(g['sentences'], key=lambda sn: -len(sn['text'].split()))[:5], key=g['sentences'].index)
                for sn in longest: sents.append({**sn, 'skill': g['id']})
                chs += g['choices']
            lid = f'{uid}-g{k + 1}-{c + 1}'
            if lid in all_ids: errors.append(f'id de lección repetido: {lid}')
            all_ids.add(lid)
            title = f'Repaso de gramática: {prev}' + (f' ({c + 1} de {parts})' if parts > 1 else '')
            lessons.append({'id': lid, 'unit': uid, 'title': title, 'level': lv, 'kind': 'grammar', 'sentences': sents,
                            **({'choices': list(dict.fromkeys(chs))[:80]} if chs else {}), 'sampleBySkill': True, 'optional': True, 'questions': len(chunk)})
            n_lessons[f'{lv} repaso-gramatica'] += 1
    if not lessons: continue
    dump(os.path.join(OUT, 'units', f'{lv.lower()}-u00.json'),
         {'id': uid, 'title': 'Repaso de gramática', 'boss': False, 'level': lv, 'lessons': lessons,
          'description': 'Una pregunta por cada punto de gramática de los niveles anteriores. No cuenta para subir de nivel: sirve para ver qué está firme y qué conviene reforzar.'})

# ids del curso anterior → ids actuales (las tarjetas y el progreso guardados siguen valiendo)
def load_map(name, exists, what):
    path = src(name)
    data = json.load(open(path, encoding='utf-8')) if os.path.exists(path) else {}
    for old, new in data.items():
        if not exists(new): errors.append(f'{name}: {old} apunta a {new}, que no existe')
        if exists(old): errors.append(f'{name}: {old} sigue existiendo como {what}')
    return data
dump(os.path.join(OUT, 'legacy.json'), load_map('legacy-terms.json', lambda i: i in by_id, 'término'))
dump(os.path.join(OUT, 'legacy-lessons.json'), load_map('legacy-lecciones.json', lambda i: i in all_ids, 'lección'))

# ---------------------------------------------------------------- informes
print(f'{len(units)} unidades, {len(terms)} palabras;', dict(n_lessons), dict(stats))
no_example = collections.Counter(t['level'] for t in terms if not t['examples'] and t['id'] not in term_example)
if no_example: print('palabras sin frase de ejemplo por nivel:', dict(no_example))
if COVERAGE:
    # NGSL 1.2 (A1 a B1) y NAWL 1.2 (B2 y C1), copias locales fuera de git: un lema por fila, en orden de
    # frecuencia (la primera columna con letras es el lema; si hay una columna «rank», manda).
    def read_list(name):
        path = src('referencia', name)
        if not os.path.exists(path): return None
        import csv
        rows = list(csv.reader(open(path, encoding='utf-8-sig')))
        head = [h.strip().lower() for h in rows[0]] if rows else []
        has_head = bool(head) and not any(h.isdigit() for h in head) and any(h in ('lemma', 'word', 'headword', 'rank') for h in head)
        body = rows[1:] if has_head else rows
        rank = head.index('rank') if has_head and 'rank' in head else None
        out = []
        for i, r in enumerate(body):
            w = next((c.strip().lower() for c in r if re.fullmatch(r"[a-zA-Z][a-zA-Z'-]*", c.strip())), None)
            if w: out.append((int(r[rank]) if rank is not None and r[rank].strip().isdigit() else i + 1, w))
        return [w for _, w in sorted(out)]
    ngsl, nawl = read_list('ngsl.csv'), read_list('nawl.csv')
    if ngsl is None: print('cobertura: falta referencia/ngsl.csv (NGSL 1.2 con estadísticas; ver INVESTIGACION.md, 2.1)')
    os.makedirs(src('referencia'), exist_ok=True)
    for name, ref, cuts in (('NGSL', ngsl, (500, 1000, 2000, 2809)), ('NAWL', nawl, (250, 500, 957))):
        if not ref: continue
        for lv in LEVELS[:-1]:
            r = LEVELS.index(lv)
            known = lambda w: lx.rank_of(w)[0] is not None and lx.rank_of(w)[0] <= r
            print(f'cobertura {name} hasta {lv}: ' + ', '.join(f'{sum(map(known, ref[:n]))}/{min(n, len(ref))}' for n in cuts))
        missing = [w for w in ref if lx.rank_of(w)[0] is None]
        open(src('referencia', f'faltan-{name.lower()}.txt'), 'w', encoding='utf-8').write('\n'.join(missing) + '\n')
        print(f'  {len(missing)} palabras de la {name} que el curso no reconoce: referencia/faltan-{name.lower()}.txt (en orden de frecuencia)')
if REPORT:
    for w in warnings: print('!', w)
    for w in info_notes: print('i', w)
    if cognates_used: print('cognados aceptados sin tarjeta:', ' '.join(sorted(cognates_used)))
    if auto_ipa: print('AFI tomado del CMUdict (revísalo):', ', '.join(auto_ipa))
else: print(f'{len(warnings)} avisos (usa --report para verlos)')
for e in errors: print('✗', e)
sys.exit(1 if errors else 0)
