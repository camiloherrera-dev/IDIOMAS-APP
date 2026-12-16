"""Casos difíciles de la lematización del inglés (sección 9 del plan). Uso: python3 content-src/en/test_lemas.py"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from lemas import term_forms, matches_unit, contraction_readings, words, Lexicon


def T(term, pos, level='A1', **x): return {'term': term, 'pos': pos, 'level': level, 'extra': x}


bad = n = 0


def fail(*msg):
    global bad
    bad += 1
    print('✗', *msg)


# ---------------------------------------------------------------- formas que el término debe aceptar
CASES = [
    # irregulares
    (T('go', 'verbo'), 'go goes going went gone'),
    (T('teach', 'verbo'), 'teaches teaching taught'),
    (T('seek', 'verbo'), 'seeks seeking sought'),
    (T('be', 'verbo'), 'am is are was were been being'),
    (T('have', 'verbo'), 'has had having'),
    (T('get', 'verbo'), 'got gotten getting'),
    (T('learn', 'verbo'), 'learned learnt learning'),
    (T('read', 'verbo'), 'read reads reading'),
    # left, found, saw: forma de un verbo irregular y palabra propia a la vez
    (T('leave', 'verbo'), 'left leaving leaves'),
    (T('left', 'adjetivo'), 'left'),
    (T('find', 'verbo'), 'found finds finding'),
    (T('found', 'verbo', reg='sí'), 'found founded founding founds'),     # fundar: regular
    (T('see', 'verbo'), 'saw seen seeing sees'),
    (T('saw', 'sustantivo'), 'saw saws'),
    # lay / lie / laid / lain
    (T('lie', 'verbo'), 'lie lay lain lying lies'),                        # recostarse
    (T('lie', 'verbo', reg='sí'), 'lied lying lies'),                      # mentir
    (T('lay', 'verbo'), 'lay laid laying lays'),
    # bore
    (T('bear', 'verbo'), 'bore born borne bears bearing'),
    (T('bore', 'verbo', reg='sí'), 'bore bored boring bores'),
    (T('boring', 'adjetivo'), 'boring'),
    # regulares con consonante doble, -ies, -e muda, -ie
    (T('stop', 'verbo'), 'stopped stopping stops'),
    (T('occur', 'verbo'), 'occurred occurring occurs'),
    (T('visit', 'verbo'), 'visited visiting'),
    (T('travel', 'verbo'), 'traveled travelled traveling travelling'),
    (T('quit', 'verbo'), 'quitting quits'),
    (T('panic', 'verbo'), 'panicked panicking'),
    (T('study', 'verbo'), 'studies studied studying'),
    (T('play', 'verbo'), 'plays played playing'),
    (T('make', 'verbo'), 'makes making made'),
    (T('die', 'verbo'), 'dies died dying'),
    (T('agree', 'verbo'), 'agreed agreeing agrees'),
    (T('watch', 'verbo'), 'watches watched watching'),
    (T('realize', 'verbo'), 'realized realised realising realizes'),
    (T('analyze', 'verbo'), 'analyzed analysed analyses'),
    # plurales
    (T('child', 'sustantivo'), 'child children'),
    (T('person', 'sustantivo'), 'people'),
    (T('woman', 'sustantivo'), 'women'),
    (T('policeman', 'sustantivo'), 'policemen'),
    (T('phenomenon', 'sustantivo'), 'phenomena'),
    (T('criterion', 'sustantivo'), 'criteria'),
    (T('datum', 'sustantivo'), 'data'),
    (T('data', 'sustantivo', inc='sí'), 'data'),
    (T('medium', 'sustantivo'), 'media mediums'),
    (T('media', 'sustantivo', inc='sí'), 'media'),
    (T('analysis', 'sustantivo'), 'analyses'),
    (T('city', 'sustantivo'), 'cities'),
    (T('day', 'sustantivo'), 'days'),
    (T('bus', 'sustantivo'), 'buses'),
    (T('quiz', 'sustantivo'), 'quizzes'),
    (T('box', 'sustantivo'), 'boxes'),
    (T('knife', 'sustantivo'), 'knives'),
    (T('leaf', 'sustantivo'), 'leaves'),
    (T('potato', 'sustantivo'), 'potatoes'),
    (T('photo', 'sustantivo'), 'photos'),
    (T('fish', 'sustantivo'), 'fish'),
    (T('species', 'sustantivo'), 'species'),
    # comparativos y adverbios
    (T('good', 'adjetivo'), 'better best'),
    (T('well', 'adverbio'), 'better best'),
    (T('bad', 'adjetivo'), 'worse worst badly'),
    (T('big', 'adjetivo'), 'bigger biggest'),
    (T('happy', 'adjetivo'), 'happier happiest happily'),
    (T('large', 'adjetivo'), 'larger largest largely'),
    (T('far', 'adjetivo'), 'farther further furthest'),
    (T('early', 'adjetivo'), 'earlier earliest'),
    (T('quick', 'adjetivo'), 'quicker quickly'),
    (T('gentle', 'adjetivo'), 'gently'),
    (T('basic', 'adjetivo'), 'basically'),
    (T('hard', 'adverbio'), 'harder hardest'),
    # ortografía británica
    (T('color', 'sustantivo'), 'color colour colors colours'),
    (T('favorite', 'adjetivo'), 'favourite'),
    (T('neighbor', 'sustantivo'), 'neighbours'),
    (T('center', 'sustantivo'), 'centre centres'),
    (T('gray', 'adjetivo'), 'grey'),
    # verbos frasales y expresiones: cada pieza queda conocida
    (T('wake up', 'verbo'), 'wake woke woken waking up'),
    (T('look for', 'verbo'), 'looked looking for'),
    (T('free time', 'sustantivo'), 'free time times'),
    (T('next to', 'preposición'), 'next to'),
    (T("o'clock", 'adverbio'), "o'clock"),
]
for t, expect in CASES:
    n += 1
    forms = term_forms(t)
    miss = [f for f in expect.split() if f not in forms]
    if miss: fail(t['term'], 'faltan:', miss)

# ---------------------------------------------------------------- formas que NO debe aceptar
NOT = [
    (T('advice', 'sustantivo', inc='sí'), 'advices'),          # incontable: el plural es un error de contenido
    (T('information', 'sustantivo', inc='sí'), 'informations'),
    (T('bread', 'sustantivo', uncountable=True), 'breads'),      # así llega desde build.py
    (T('lie', 'verbo', regular=True), 'lain'),
    (T('child', 'sustantivo'), 'childs'),
    (T('go', 'verbo'), 'goed'),
    (T('lie', 'verbo', reg='sí'), 'lain'),                       # mentir no tiene «lain»
    (T('found', 'verbo', reg='sí'), 'finding'),
    (T('hop', 'verbo'), 'hoping'),                               # hop → hopping (hoping es de hope)
    (T('good', 'adjetivo'), 'gooder'),
]
for t, f in NOT:
    n += 1
    if f in term_forms(t): fail(t['term'], 'no debería aceptar', f)

# ---------------------------------------------------------------- unidades de varias palabras
UNITS = [
    (T('wake up', 'verbo'), 'woke up', True),
    (T('wake up', 'verbo'), 'wakes up', True),
    (T('give up', 'verbo'), 'gave up', True),
    (T('free time', 'sustantivo'), 'free time', True),
    (T('wake up', 'verbo'), 'woke', False),
    (T('look for', 'verbo'), 'look at', False),
]
for t, surface, ok in UNITS:
    n += 1
    if matches_unit(surface.split(), t) != ok: fail(f'«{surface}» como {t["term"]}: se esperaba {ok}')

# ---------------------------------------------------------------- contracciones: 's y 'd son ambiguas
READINGS = [
    ("it's", [['it', 'is'], ['it', 'has'], ['it', 'POS']]),
    ("she'd", [['she', 'had'], ['she', 'would']]),
    ("don't", [['do', 'not']]),
    ("won't", [['will', 'not']]),
    ("can't", [['can', 'not']]),
    ("I'm", [['i', 'am']]),
    ("they're", [['they', 'are']]),
    ("we've", [['we', 'have']]),
    ("you'll", [['you', 'will']]),
    ("let's", [['let', 'us']]),
    ("students'", [['students', 'POS']]),
    ("it’s", [['it', 'is'], ['it', 'has'], ['it', 'POS']]),       # apóstrofo tipográfico
    ("house", []),
]
for w, expect in READINGS:
    n += 1
    if contraction_readings(w) != expect: fail(f'lecturas de «{w}»:', contraction_readings(w))

# ---------------------------------------------------------------- palabras de un texto
for text, expect in [("It's 5pm on the 21st, isn't it?", ["It's", "isn't", 'it', 'on', 'the']),
                     ("The students' books are 'new'.", ["The", "students'", 'books', 'are', 'new']),
                     ("A well-known café.", ['A', 'well-known', 'café'])]:
    n += 1
    got = words(text)
    if sorted(got) != sorted(expect): fail('palabras de', repr(text), got)

# ---------------------------------------------------------------- léxico: contracciones, posesivos, nombres y niveles
lx = Lexicon(['A1', 'A2', 'B1', 'B2', 'C1'])
lx.load_base(os.path.join(HERE, 'base.txt'))
lx.names = {'Ana', 'London'}
for t in [T('see', 'verbo'), T('saw', 'sustantivo', 'B1'), T('leave', 'verbo'), T('left', 'adjetivo', 'A2'),
          T('house', 'sustantivo'), T('book', 'sustantivo'), T("o'clock", 'adverbio'), T('known', 'adjetivo', 'B1'),
          T('let', 'verbo'), T('student', 'sustantivo'), T('well', 'adverbio')]:
    lx.add_term(t)
for w, ok in [("Ana's", True), ("London's", True), ("it's", True), ("she'd", True), ("don't", True), ("won't", True),
              ("let's", True), ("students'", True), ("o'clock", True), ("well-known", True), ('houses', True),
              ("house's", True), ('Saw', True), ("cat's", False), ('cats', False), ("xyz'd", False)]:
    n += 1
    r, _ = lx.rank_of(w)
    if (r is not None) != ok: fail('forma', w, r)
n += 3
if lx.rank_of("it's")[0] != 0: fail("«it's» debería ser de A1")
if lx.rank_of('well-known')[0] != 2: fail('«well-known» debería ser de B1 (known)')
# saw: forma de see (A1) y sustantivo (B1); la palabra se conoce desde A1 y apunta a los dos términos
if lx.rank_of('saw')[0] != 0 or {t['term'] for t in lx.terms['saw']} != {'see', 'saw'}: fail('«saw» debería ser see (A1) y saw (B1)')
n += 1
if {t['term'] for t in lx.terms['left']} != {'leave', 'left'}: fail('«left» debería apuntar a leave y a left')

print('lematización:', 'bien' if not bad else f'{bad} fallos', f'({n} casos)')
sys.exit(1 if bad else 0)
