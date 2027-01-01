#!/usr/bin/env python3
"""
Construye el curso de francés a partir de las fuentes de esta carpeta (ver GUIA_CONTENIDO.md):

  curso/{a1,a2,b1,b2}.txt   esqueleto del curso: unidades, lecciones de vocabulario y sus palabras
  frases/{nivel}.txt        frases en contexto: J'[ai=avoir] faim. | Tengo hambre.
  gramatica/{nivel}.txt     puntos gramaticales con explicación y frases
  escucha/{nivel}.txt       diálogos de escucha
  lecturas/{nivel}.txt      lecturas con preguntas
  base.txt                  palabras gramaticales y sus formas (no son tarjetas, pero se pueden usar)
  cognados.txt              cognados transparentes: se aceptan en las frases sin tarjeta
  nombres.txt               nombres propios

Escribe src/languages/fr/content/{vocab,units,grammar}/, legacy.json y legacy-lessons.json.
Los verbos se conjugan con el conjugador de la app (herramientas/formas-verbos.ts, necesita `npx tsx`).

Uso: python3 content-src/fr/build.py [--report] [--strict] [--cobertura]
  --report     muestra los avisos (palabras fuera de nivel, lecciones con pocas frases)
  --strict     además avisa si una frase usa una palabra que se enseña después de su lección
  --cobertura  compara el vocabulario con la lista de frecuencia referencia/fr_50k.txt (FrequencyWords,
               subtítulos, CC BY-SA 4.0; fuera de git)

Formato de curso/*.txt:
  == <id unidad> | <nivel> | <título> | <descripción> | [sin-repaso]
  -- <id lección> | <título> | [intro=<guía>]
  la maison = la casa            ← sustantivo con su artículo (el artículo da el género y queda en la ficha)
  l'école (f) = la escuela       ← con l' el género va entre paréntesis
  l'œil (m), yeux = el ojo       ← plural irregular tras una coma
  les gens (m) = la gente        ← solo plural
  parler = hablar #v             ← #v verbo, #adj adjetivo, #adv adverbio, #expr expresión…
  se lever = levantarse #v       ← verbo pronominal
    id: fr-a1-0101               (opcional; si falta es fr-w-<palabra>)
    fem: actrice                 femenino de un nombre de persona (acteur → actrice)
    ff: sí                       falso amigo
    formas: ...                  formas que el generador no deduce (beau: bel belle beaux belles)
    ej: La maison est grande. = La casa es grande.
    n: nota para la ficha
  + fr-w-maison                  ← palabra ya presentada que esta lección repasa
"""
import importlib.util, json, re, sys, os, glob, collections, unicodedata, subprocess

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from lemas import Lexicon, words, term_forms, strip_accents, norm, bare_term, verb_head

ROOT = os.path.join(HERE, '..', '..')
OUT = os.path.join(ROOT, 'src', 'languages', 'fr', 'content')
REPORT, STRICT, COVERAGE = '--report' in sys.argv, '--strict' in sys.argv, '--cobertura' in sys.argv
LEVELS = ['A1', 'A2', 'B1', 'B2']
KEY = {'g': 'gender', 'pl': 'plural', 'ff': 'falseFriend', 'formas': 'formas', 'fem': 'feminine', 'afi': 'ipa'}
YES = ('sí', 'si', 'true')
TIMED_FROM = 'B1'          # lecturas con límite de tiempo desde este nivel
SPANISH_QUESTIONS = {'A1'}  # niveles en que las preguntas de las lecturas van en español
errors, warnings, cognates_used = [], [], set()


def src(*p): return os.path.join(HERE, *p)


def slug(s):
    return re.sub(r'[^a-z0-9]+', '-', strip_accents(s.lower())).strip('-')


def bare(term):
    """la palabra sin artículo, paréntesis ni signos, en minúscula: clave para buscarla"""
    return bare_term(term).lower()


POS_TAG = {'adj': 'adjetivo', 'adv': 'adverbio', 'num': 'número', 'prep': 'preposición', 'conj': 'conjunción', 'expr': 'expresión',
           'interj': 'interjección', 'pron': 'pronombre', 'art': 'artículo', 'v': 'verbo', 's': 'sustantivo'}
NOUN_SHORT = re.compile(r"^(le |la |les |l')([^,(]+?)(?: \((m|f)\))?(?:, (.+))?$")


def shorthand(fr, es):
    """forma corta de una palabra nueva → (término, significado, pos, extra)
       la maison = la casa     l'école (f) = la escuela     l'œil (m), yeux = el ojo     parler = hablar #v"""
    pos, extra = None, {}
    fr = norm(fr)
    m = re.search(r' #(\w+)$', es)
    if m and m.group(1) in POS_TAG: pos, es = POS_TAG[m.group(1)], es[:m.start()].strip()
    n = NOUN_SHORT.match(fr)
    if n and pos in (None, 'sustantivo'):
        art, noun, g, pl = n.groups()
        noun = noun.strip()
        pos = 'sustantivo'
        gender = {'le ': 'm', 'la ': 'f'}.get(art, g)
        if not gender: errors.append(f'«{fr}»: con l\' o les el género va entre paréntesis: (m) o (f)')
        extra['gender'] = gender or 'm'
        if art == 'les ': extra['plural'] = 'solo plural'
        if pl: extra['plural'] = pl.strip()
        fr = (art + noun) if art != "l'" else "l'" + noun
    return fr, es, pos, extra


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
            elif k == 'ff': term['extra']['falseFriend'] = v in YES
            elif k == 'pos': term['pos'] = v
            elif k == 'tags': term['tags'] = [x.strip() for x in v.split(',') if x.strip()]
            elif k == 'n': term['notes'] = f"{term['notes']} {v}" if term.get('notes') else v
            elif k == 'ej':
                de, sep, es = v.partition(' = ')
                if not sep: errors.append(f'{where}: el ejemplo necesita «francés = español»'); continue
                term['examples'].append({'text': de.strip(), 'translation': es.strip()})
            elif k in KEY: term['extra'][KEY[k]] = v
            else: errors.append(f'{where}: campo desconocido «{k}»')
        else:
            de, sep, es = raw.partition(' = ')
            if not sep: errors.append(f'{where}: se esperaba «palabra = significado»'); continue
            if raw.startswith(' '): errors.append(f'{where}: un campo necesita dos espacios exactos'); continue
            de, es, pos, extra = shorthand(de.strip(), es.strip())
            term = {'id': None, 'term': de, 'meaning': {'es': es}, 'pos': pos, 'examples': [], 'tags': [],
                    'level': unit['level'], 'extra': extra, '_where': where}
            lesson['terms'].append(term); terms.append(term)

# días, meses y demás sustantivos sin artículo: el género no sale del artículo
MASCULINE_BARE = set('lundi mardi mercredi jeudi vendredi samedi dimanche janvier février mars avril mai juin juillet août '
                     'septembre octobre novembre décembre midi minuit Noël dommage'.split())
for t in terms:
    if t['pos'] == 'sustantivo' and t['term'] in MASCULINE_BARE: t['extra'].setdefault('gender', 'm')

by_id, by_bare = {}, collections.defaultdict(list)
for t in terms:
    if not t['pos']: errors.append(f"{t['_where']}: «{t['term']}» necesita pos: (o una marca #v, #adj…)"); t['pos'] = 'expresión'
    t['id'] = t['id'] or 'fr-w-' + slug(bare(t['term']))
    if t['id'] in by_id: errors.append(f"{t['_where']}: id repetido {t['id']} (ponle un id: propio)")
    by_id[t['id']] = t
    by_bare[bare(t['term'])].append(t)

for key, same in by_bare.items():
    # le poste / la poste, le mémoire / la mémoire: mismo sustantivo con distinto género son dos palabras
    kinds = {(t['pos'], (t['extra'] or {}).get('gender')) for t in same}
    if len(same) > 1 and len(kinds) < len(same) and any(t['id'].startswith('fr-w-') for t in same):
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


def verb_lemmas():
    """infinitivos de los verbos del curso, de base.txt y de cognados.txt (#v)"""
    out = set()
    for t in terms:
        if t['pos'] != 'verbo': continue
        for part in re.split(r'\s*/\s*', bare(t['term'])):
            if part.strip(): out.add(verb_head(part)[0])
    for name in ('base.txt', 'cognados.txt'):
        if os.path.exists(src(name)):
            out |= set(re.findall(r'\|\s*([a-zà-ÿœ]+)\s*#v\b', open(src(name), encoding='utf-8').read()))
    return sorted(out)


verbs = verb_lemmas()
try:
    # el conjugador vive en el repositorio (con node_modules); probar_tanda.py corre el generador en una copia
    repo = os.environ.get('HANKO_REPO', ROOT)
    lx.verb_forms = json.loads(subprocess.run(['npx', 'tsx', os.path.join(repo, 'content-src', 'fr', 'herramientas', 'formas-verbos.ts')],
                                              input=json.dumps(verbs), capture_output=True, text=True, check=True, cwd=repo).stdout)
except (subprocess.CalledProcessError, FileNotFoundError) as e:
    print('✗ no se pudieron conjugar los verbos (¿npm install?):', getattr(e, 'stderr', e)); sys.exit(1)
for v in verbs:
    # sin formas: un -ir o -re que no está en IRREGULAR, FAMILIES ni en los regulares comprobados del conjugador
    if not lx.verb_forms.get(v):
        warnings.append(f'conjugate.ts: el verbo «{v}» no está en IRREGULAR, FAMILIES ni en los regulares comprobados')
        lx.verb_forms[v] = [v]
    elif len(lx.verb_forms[v]) < 8: errors.append(f'el conjugador no reconoce el verbo «{v}»')
for t in terms: lx.add_term(t, first_lesson[t['id']])
if os.path.exists(src('base.txt')): lx.load_base(src('base.txt'))
if os.path.exists(src('cognados.txt')): lx.load_base(src('cognados.txt'), cognate=True)
if os.path.exists(src('nombres.txt')): lx.names = set(open(src('nombres.txt'), encoding='utf-8').read().split())


def level_of_order(i): return lessons_flat[i][0]['level']


# ---------------------------------------------------------------- frases en contexto
FOCUS = re.compile(r'\[([^\]=]+)(?:=([^\]]+))?\]')
ELIDED_SPACE = re.compile(r"'(\]?)\s+(?=[\w\[])")     # «[n'] habite», «de l' eau» → pegado
TOKEN = re.compile(r'(?:\[[^\]]*\]|[^\s\[\]]|[\[\]])+')   # un hueco de varias palabras es una sola ficha


def find_term(surface, hint, where):
    if hint:
        cands = [by_id[hint]] if hint in by_id else by_bare.get(bare(hint), [])
        if not cands: errors.append(f'{where}: «{hint}» no es una palabra del curso'); return None
        return cands[0]
    cands = list({t['id']: t for w in words(surface) for t in lx.terms.get(w.lower(), [])}.values())
    exact = [t for t in cands if bare(t['term']) == surface.lower()]
    if len(exact) == 1: return exact[0]
    if len(cands) > 1:   # una palabra suelta es antes el término de una palabra que la expresión que la contiene
        simple = [t for t in cands if ' ' not in bare(t['term'])]
        if simple: cands = simple
    if len(cands) == 1: return cands[0]
    if not cands: errors.append(f'{where}: [{surface}] no corresponde a ninguna palabra del curso')
    else: errors.append(f"{where}: [{surface}] es ambigua ({', '.join(t['term'] for t in cands[:4])}): escribe [{surface}=palabra]")
    return None


def glue_elision(text):
    return ELIDED_SPACE.sub(r"'\1", text)


def tidy_markdown(md):
    """Negritas pegadas a letras, que markdown no cierra: «**d'**écrire» → «**d**'écrire» y, dentro de cursiva,
    «*pris**e**.*» → «_pris**e**._» (si no, en la app se ven los asteriscos)"""
    def bold(m):     # se recorren por parejas, para no confundir una negrita que abre con una que cierra
        inner, after = m.group(1), m.string[m.end():m.end() + 1]
        return f'**{inner[:-1]}**{inner[-1]}' if inner[-1] in "'’" and after.isalpha() else m.group(0)
    md = re.sub(r'\*\*([^*\n]+)\*\*', bold, md)
    return re.sub(r'(?<![*\w])\*((?:[^*\n]|\*\*[^*\n]+\*\*)+)\*(?![*\w])',
                  lambda m: f'_{m.group(1)}_' if '**' in m.group(1) else m.group(0), md)


def parse_sentence(line, where, resolve=True):
    """→ (texto con [foco], texto llano, traducción, términos foco) o None"""
    if '|' not in line: errors.append(f'{where}: falta la traducción: {line}'); return None
    de, es = [x.strip() for x in line.split('|', 1)]
    de = glue_elision(norm(de))
    focus = []
    def mark(m):
        if resolve:
            t = find_term(m.group(1).strip(), (m.group(2) or '').strip(), where)
            if t: focus.append(t)
        # en las frases de vocabulario cada palabra es un hueco; en gramática el tramo entero es uno solo
        return ' '.join(f'[{w}]' for w in m.group(1).split()) if resolve else f"[{' '.join(m.group(1).split())}]"
    text = FOCUS.sub(mark, de)
    # elisión: «m'[appelle]» → «[m'appelle]» (la app trata la palabra con su partícula como una sola). En gramática
    # no: «J'[ai]» deja la partícula fuera del hueco, para que no delate la respuesta entre las opciones
    if resolve: text = re.sub(r"(?<![\w\]])([A-Za-zÀ-ÿ]+')\[([^\]]+)\]", r"[\1\2]", text)
    # guion: «Mets-[le]» → «[Mets-le]», «vas-[tu]» → «[vas-tu]»
    text = re.sub(r"(?<![\w\]])([A-Za-zÀ-ÿ'-]+-)\[([^\]]+)\]", r"[\1\2]", text)
    if '[' not in text: errors.append(f'{where}: sin palabra foco: {de}'); return None
    for tok in TOKEN.findall(text):
        if '[' in tok and not re.fullmatch(r"[^\[\]]*(?:\[[^\[\]]+'\])?[^\[\]]*\[[^\[\]]+\][^\[\]]*", tok): errors.append(f'{where}: corchetes mal puestos en «{tok}»')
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


grammar, listening, readings = collections.defaultdict(list), collections.defaultdict(list), collections.defaultdict(list)
guides_out = {}
for lv in LEVELS:
    for gi, b in enumerate(read_blocks('gramatica', lv)):
        gid = b['head'][0]
        where = f'gramatica/{lv.lower()}.txt [{gid}]'
        keep = len(b['head']) > 1 and b['head'][1] == 'keep'      # la guía ya existe en content/grammar
        title = b['head'][1] if len(b['head']) > 1 else gid
        summary = b['head'][2] if len(b['head']) > 2 else ''
        body, sents, choices, lesson_title, order = [], [], [], None, None
        for line in b['lines']:
            if line.startswith('>'): body.append(line[2:] if line[1:2] == ' ' else line[1:])
            elif line.startswith('c:'):     # con « | » las opciones pueden tener varias palabras
                choices += [c.strip() for c in line[2:].split('|') if c.strip()] if ' | ' in line else line[2:].split()
            elif line.startswith('t:'): lesson_title = line[2:].strip()
            elif line.startswith('o:'): order = int(line[2:])
            elif line.strip() and not line.startswith('#'):
                parsed = parse_sentence(line.strip(), where, resolve=False)
                if not parsed: continue
                text, plain, es, _ = parsed
                lx.check(plain, lv, where, warnings, cognates_used)
                sents.append(({'text': text, 'tr': es}, plain))
        if len(sents) < 4: errors.append(f'{where}: una lección de gramática necesita al menos 4 frases')
        if not keep:
            if not summary or not body: errors.append(f'{where}: falta el resumen o la explicación')
            md = f'---\ntitle: {title}\nsummary: {summary}\nlevel: {lv}\norder: {order or (LEVELS.index(lv) + 1) * 100 + gi + 10}\n---\n\n'
            md += tidy_markdown('\n'.join(body).strip()) + '\n\n## Ejemplos\n\n```ejemplos\n' + '\n'.join(f"{plain} | {s['tr']}" for s, plain in sents) + '\n```\n'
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
            german = None
            if tag in ('F:', 'M:', 'N:'): cur['turns'].append({'s': tag[0], 'text': rest}); german = rest
            elif tag == 'Q:': cur['question'] = german = rest
            elif tag == '+': cur['answer'] = len(cur['options']); cur['options'].append(rest); german = rest
            elif tag == '-': cur['options'].append(rest); german = rest
            elif tag == '=': cur['tr'] = rest
            elif tag == '~': cur['skill'] = rest
            else: errors.append(f'{where}: línea no reconocida: {line}')
            if german: lx.check(german, lv, where, warnings, cognates_used)
        if not exs: errors.append(f'{where}: sin diálogos')
        listening[lv].append({'id': f'fr-{lv.lower()}-e-{slug(title)}', 'title': title, 'exercises': exs, 'at': anchor(b, where)})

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
                must, forms = parts[1].split(), []
                used = {w.lower() for w in words(parts[3])}
                for w in must:
                    t = (by_bare.get(bare(w)) or [None])[0]
                    fs = sorted(term_forms(t, lx.verb_forms)) if t else [w.lower()]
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
        readings[lv].append({'id': f'fr-{lv.lower()}-r-{slug(title)}', 'title': f'Lectura: {title}', 'exercises': exs, 'orders': orders,
                             'at': anchor(b, where), 'n': len(set(words(text.lower())))})
        stats[f'lecturas {lv}'] += 1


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


def gap_forms(lesson):
    return [w for sn in lesson_sentences.get(lesson['id'], []) for w in re.findall(r'\[([^\]]+)\]', sn['text'])]


MIN_CHOICES = 12


def gap_choices(unit, lesson):
    """opciones para los huecos: formas tal como aparecen en las frases (no los lemas) de las lecciones de la unidad
       ya vistas, incluida esta; si son pocas, se completan con las de las lecciones anteriores, las más cercanas primero"""
    end = lesson_order[lesson['id']]
    own = [w for l2 in unit['lessons'] if lesson_order[l2['id']] <= end for w in gap_forms(l2)]
    out = list(dict.fromkeys(own))
    for i in range(lesson_order[unit['lessons'][0]['id']] - 1, -1, -1):
        if len(out) >= MIN_CHOICES: break
        out += [w for w in dict.fromkeys(gap_forms(lessons_flat[i][1])) if w not in out]
    return out


if errors:
    for e in errors: print('✗', e)
    sys.exit(1)

for old in glob.glob(os.path.join(OUT, 'vocab', '*.json')) + glob.glob(os.path.join(OUT, 'units', '*.json')): os.remove(old)
for lv in LEVELS:
    own = [clean(t) for t in terms if t['level'] == lv]
    if own: dump(os.path.join(OUT, 'vocab', f'{lv.lower()}.json'), own)
for gid, md in guides_out.items(): open(os.path.join(OUT, 'grammar', f'{gid}.md'), 'w', encoding='utf-8').write(md)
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
                add(f"fr-g-{it['id']}", 'grammar', it['title'] or guide_title[it['id']], intro=it['id'], skill=it['id'],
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
                extra['choices'] = gap_choices(u, l)
            add(l['id'], 'vocab', l['title'], **extra)
            for kind, it in placed.get(l['id'], []): add_extra(kind, it)
        for want in ('grammar', 'listening', 'reading'):
            for kind, it in placed.get(u['id'], []):
                if kind == want: add_extra(kind, it)
        if 'sin-repaso' not in u['flags']: add(f"{u['id']}-rep", 'review', f"Repaso: {u['title']}")
        dump(os.path.join(OUT, 'units', f"{lv.lower()}-u{unit_index[u['id']] + 1:02d}.json"),
             {'id': u['id'], 'title': u['title'], 'description': u['description'], 'level': lv, 'lessons': out})

# Unidad 0 de cada nivel (desde A2): repaso de la gramática de los niveles anteriores, como en chino.
# Una pregunta por punto, con una frase al azar de todas las del punto, tipo de ejercicio sorteado y
# opciones difíciles: cada intento es distinto. No bloquea nada, no tiene jefe y lo fallado queda como punto débil.
# Las preguntas salen del banco escrito a mano (repaso/<nivel>.txt, ver content-src/en/banco.py); si un punto no está, de su guía.
FREE_ORDER = re.compile(r"\b(hier|demain|aujourd'hui|maintenant|souvent|toujours|jamais|ici|lundi|samedi|soir|matin|tôt|tard|jours|"
                        r"avant|en (été|avril|\d+)|très|trop|déjà|week-end|ensemble)\b", re.I)
_spec = importlib.util.spec_from_file_location('banco', os.path.join(HERE, '..', 'en', 'banco.py'))
banco = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(banco)
bank = {lv: banco.load(((w, glue_elision(norm(l))) for w, l in read_lines('repaso', lv)), {g['id'] for g in grammar[lv]},
                       lambda t, where, lv=lv: lx.check(t, lv, where, warnings, cognates_used), FREE_ORDER, warnings.append) for lv in LEVELS[:3]}
# el banco (común con el inglés) parte el hueco por palabras; en francés es uno solo
for items in (i for lv in LEVELS[:3] for i in bank[lv].values()):
    for item in items: item['text'] = item['text'].replace('] [', ' ')
for lv in LEVELS[:3]:
    for g in grammar[lv]:
        if bank[lv] and g['id'] not in bank[lv]: warnings.append(f"repaso/{lv.lower()}.txt: falta el punto «{g['id']}»")
for li, lv in enumerate(LEVELS):
    if li == 0 or not any(u['level'] == lv for u in units): continue
    uid = f'fr-{lv.lower()}-u00'
    out = []
    for prev in LEVELS[:li]:
        pts = [g for g in grammar[prev] if g['id'] in guide_title and len(g['sentences']) >= 4]
        if not pts: continue
        sents, chs = [], []
        for g in pts:
            if g['id'] in bank[prev]: sents += bank[prev][g['id']]; continue
            sents += [{**sn, 'skill': g['id']} for sn in g['sentences']]
            chs += g['choices'] + [w for sn in g['sentences'] for w in re.findall(r'\[([^\]]+)\]', sn['text'])]
        lid = f'{uid}-g{prev.lower()}'
        if lid in all_ids: errors.append(f'id de lección repetido: {lid}')
        all_ids.add(lid)
        out.append({'id': lid, 'unit': uid, 'title': f'Repaso de gramática: {prev}', 'level': lv, 'kind': 'grammar',
                    'sentences': sents, **({'choices': list(dict.fromkeys(chs))[:120]} if chs else {}), 'sampleBySkill': True, 'optional': True,
                    'questions': len(pts)})
        n_lessons[f'{lv} repaso-gramatica'] += 1
    if out:
        dump(os.path.join(OUT, 'units', f'{lv.lower()}-u00.json'), {'id': uid, 'title': 'Repaso de gramática', 'boss': False, 'level': lv,
             'lessons': out, 'description': 'Una pregunta por cada punto de gramática de los niveles anteriores, distinta en cada intento. '
             'No cuenta para subir de nivel: sirve para ver qué está firme y qué conviene reforzar.'})

# Unidad 0 de A1: pronunciación (sonidos y letras), escrita a mano en pronunciacion.txt. Va antes de «Bonjour !», no
# tiene jefe y sus lecciones son opcionales: a quien ya empezó A1 no le cierra nada.
def read_pronunciation():
    path = src('pronunciacion.txt')
    if not os.path.exists(path): return
    meta, lessons, cur = {}, [], None
    for n, raw in enumerate(open(path, encoding='utf-8'), 1):
        line = raw.strip()
        where = f'pronunciacion.txt:{n}'
        if not line or line.startswith('#'): continue
        if line.startswith('@'):
            k, _, v = line[1:].partition(':'); meta[k.strip()] = v.strip(); continue
        if line.startswith('=='):
            head = [x.strip() for x in line[2:].split('|')]
            cur = {'key': head[0], 'title': head[1], 'intro': head[2] if len(head) > 2 and head[2] else None, 'exercises': []}
            lessons.append(cur); continue
        if cur is None: errors.append(f'{where}: línea fuera de una lección'); continue
        kind, _, rest = line.partition(':')
        parts = [x.strip() for x in rest.split('|')]
        if kind == 'par':
            words = [w.strip() for w in parts[0].split('/')]
            means = [m.strip() for m in parts[1].split('/')] if len(parts) > 1 else []
            if not 2 <= len(words) <= 3 or len(means) != len(words) or len(set(words)) != len(words):
                errors.append(f'{where}: un par necesita 2 o 3 palabras distintas, cada una con su significado'); continue
            cur['exercises'].append({'type': 'listen-choose', 'question': '¿Cuál oyes?', 'audioText': words[0], 'options': words,
                                     'answer': 0, 'targetOptions': True, 'compare': [{'text': w, 'tr': m} for w, m in zip(words, means)]})
        elif kind == 'mc':
            if len(parts) < 4 or not parts[1]: errors.append(f'{where}: una pregunta necesita enunciado, respuesta y al menos una opción más'); continue
            cur['exercises'].append({'type': 'multiple-choice', 'question': parts[0], 'prompt': parts[1], 'options': parts[2:], 'answer': 0})
        elif kind == 'dic':
            if len(parts) != 2: errors.append(f'{where}: el dictado es «palabra | significado»'); continue
            cur['exercises'].append({'type': 'translate-write', 'prompt': parts[1], 'audioText': parts[0], 'answers': [parts[0]],
                                     'direction': 'to-target', 'exact': True})
        else: errors.append(f'{where}: tipo de línea desconocido «{kind}»')
    uid = 'fr-a1-u00'
    out = []
    for l in lessons:
        if len(l['exercises']) < 6: errors.append(f"pronunciación {l['key']}: solo {len(l['exercises'])} ejercicios")
        lesson = {'id': f"fr-a1-{l['key']}", 'unit': uid, 'title': l['title'], 'level': 'A1',
                  'kind': 'grammar' if l['intro'] else 'listening', 'exercises': l['exercises'], 'optional': True}
        if l['intro']:
            if l['intro'] not in guide_title: errors.append(f"pronunciación {l['key']}: la guía {l['intro']} no existe")
            lesson.update(intro=l['intro'], skill=l['intro'])
        if lesson['id'] in all_ids: errors.append(f"id de lección repetido: {lesson['id']}")
        all_ids.add(lesson['id'])
        out.append(lesson)
        n_lessons['A1 pronunciacion'] += 1
    dump(os.path.join(OUT, 'units', 'a1-u00.json'), {'id': uid, 'title': meta.get('titulo', 'Pronunciación'), 'boss': False, 'level': 'A1',
         'lessons': out, 'description': meta.get('descripcion', 'Sonidos y letras del francés.')})

read_pronunciation()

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
    ref_path = src('referencia', 'fr_50k.txt')
    if not os.path.exists(ref_path): print('cobertura: falta referencia/fr_50k.txt (ver INVESTIGACION.md)')
    else:
        names = {w.lower() for w in lx.names}
        ref = []
        for line in open(ref_path, encoding='utf-8'):
            w = line.split()[0] if line.split() else ''
            if w.isalpha() and w not in names: ref.append(w)
        for lv in LEVELS:
            r = LEVELS.index(lv)
            known = lambda w: (lx.rank_of(w)[0] is not None and lx.rank_of(w)[0] <= r)
            line = ', '.join(f'{sum(map(known, ref[:n]))}/{n}' for n in (500, 1000, 2000, 5000))
            print(f'cobertura hasta {lv} (formas más frecuentes reconocidas): {line}')
        os.makedirs(src('referencia'), exist_ok=True)
        missing = [w for w in ref[:5000] if lx.rank_of(w)[0] is None]
        open(src('referencia', 'faltan.txt'), 'w', encoding='utf-8').write('\n'.join(missing) + '\n')
        print(f'  las {len(missing)} formas de las 5000 más frecuentes que el curso no reconoce están en referencia/faltan.txt')
if REPORT:
    for w in warnings: print('!', w)
    if cognates_used: print('cognados aceptados sin tarjeta:', ' '.join(sorted(cognates_used)))
else: print(f'{len(warnings)} avisos (usa --report para verlos)')
for e in errors: print('✗', e)
sys.exit(1 if errors else 0)
