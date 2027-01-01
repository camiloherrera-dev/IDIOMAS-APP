"""Prueba del generador de inglés con la tanda de ejemplo: lematización, tanda limpia, ids y fichas.
Uso: python3 content-src/en/herramientas/test_generador.py   (no toca el repositorio)"""
import json, os, shutil, subprocess, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
EN = os.path.dirname(HERE)
bad = 0


def fail(msg):
    global bad
    bad += 1
    print('✗', msg)


def run(*args, cwd=None):
    return subprocess.run([sys.executable, *args], capture_output=True, text=True, cwd=cwd)


# línea `c:` de las guías: sin « | » se parte por espacios como siempre; con « | » admite opciones de varias palabras
sys.path.insert(0, EN)
from lemas import split_choices, cloze_gaps
for spec, want in [(' work works go goes', ['work', 'works', 'go', 'goes']),
                   (' should have could have', ['should', 'have', 'could', 'have']),
                   (' should have | could have | might have ', ['should have', 'could have', 'might have']),
                   (' in spite of | although | because of', ['in spite of', 'although', 'because of']),
                   (' a|b c', ['a|b', 'c']), (" don't | do ", ["don't", 'do'])]:
    if split_choices(spec) != want: fail(f'c: {spec!r} → {split_choices(spec)!r}, se esperaba {want!r}')
# aviso de huecos: una guía con `c:` corta no da huecos; con más opciones sí
sents = [({'text': f'I [{w}] it.', 'tr': ''}, f'I {w} it.') for w in ('use', 'used')]
if cloze_gaps(sents, ['use', 'used'])[0] != 0: fail('cloze_gaps: dos opciones no pueden dar hueco')
if cloze_gaps(sents, ['use', 'used', 'uses', 'using'])[0] != 2: fail('cloze_gaps: con 4 opciones las dos frases dan hueco')

# AFI automático (solo con el CMUdict): acento de sustantivo/verbo, -i final, palabras con guion
import afi
if afi.available():
    for words_, pos, want in [(['refund'], 'sustantivo', 'ˈriˌfʌnd'), (['refund'], 'verbo', 'rɪˈfʌnd'), (['discount'], 'sustantivo', 'ˈdɪskaʊnt'),
                              (['essay'], 'sustantivo', 'ˈɛˌseɪ'), (['company'], 'sustantivo', 'ˈkʌmpəni'), (['library'], 'sustantivo', 'ˈlaɪbrɛri'),
                              (['middle-aged'], 'adjetivo', 'ˈmɪdəl eɪdʒd'), (['full-time'], 'adjetivo', 'ˈfʊlˌtaɪm'),
                              (['emergency'], 'sustantivo', 'ɪˈmɜrdʒənsi'), (['museum'], 'sustantivo', 'mjuˈziəm'), (['refund'], None, 'rɪˈfʌnd')]:
        got = afi.ipa_of_term(words_, pos)[0]
        if got != want: fail(f'AFI de {words_[0]} ({pos}): {got!r}, se esperaba {want!r}')
else: print('(sin referencia/cmudict.dict: no se prueba el AFI)')

r = run(os.path.join(EN, 'test_lemas.py'))
print(r.stdout.strip())
if r.returncode: fail('test_lemas.py falla')

# integrarla en una copia sin curso: ids definitivos, fichas con sus campos y unidad con todos los tipos de lección
tmp = tempfile.mkdtemp(prefix='en-gen-')
try:
    shutil.copytree(EN, os.path.join(tmp, 'content-src', 'en'), ignore=shutil.ignore_patterns('curso', 'repaso', 'frases', 'gramatica', 'escucha', 'pruebas', 'pronunciacion.txt',
                                                                                                'lecturas', 'referencia', '__pycache__'))
    # el CMUdict (fuera de git) llena el AFI que falta; sin él la prueba sigue, sin comprobar ese AFI
    has_cmu = os.path.exists(os.path.join(EN, 'referencia', 'cmudict.dict'))
    if has_cmu:
        os.makedirs(os.path.join(tmp, 'content-src', 'en', 'referencia'))
        shutil.copy(os.path.join(EN, 'referencia', 'cmudict.dict'), os.path.join(tmp, 'content-src', 'en', 'referencia'))
    else: print('(sin referencia/cmudict.dict: no se prueba el AFI automático)')
    # la tanda de ejemplo pasa sin errores ni avisos (en una copia sin el curso real: sus palabras ya estarían en él)
    r = run(os.path.join(tmp, 'content-src', 'en', 'herramientas', 'probar_tanda.py'), 'a1',
            os.path.join(tmp, 'content-src', 'en', 'herramientas', 'ejemplo'), *([] if has_cmu else ['--sin-afi']))
    lines = (r.stdout + r.stderr).splitlines()
    if r.returncode or any(l.startswith(('✗', '!')) for l in lines):
        fail('la tanda de ejemplo no sale limpia:\n' + '\n'.join(lines))
    r = run(os.path.join(tmp, 'content-src', 'en', 'herramientas', 'probar_tanda.py'), 'a1',
            os.path.join(tmp, 'content-src', 'en', 'herramientas', 'ejemplo'), '--aplicar', *([] if has_cmu else ['--sin-afi']))
    if r.returncode: fail('--aplicar falla:\n' + r.stdout + r.stderr)
    out = os.path.join(tmp, 'src', 'languages', 'en', 'content')
    vocab = {t['term']: t for t in json.load(open(os.path.join(out, 'vocab', 'a1.json'), encoding='utf-8'))}
    ids = [t['id'] for t in vocab.values()]
    if ids != [f'en-a1-{i:04d}' for i in range(1, len(ids) + 1)]: fail(f'ids inesperados: {ids}')
    checks = [
        (vocab['go']['extra'].get('past'), 'went'), (vocab['go']['extra'].get('pp'), 'gone'),
        (vocab['wake up']['extra'].get('past'), 'woke up'), (vocab['child']['extra'].get('plural'), 'children'),
        (vocab['bread']['extra'].get('uncountable'), True), (vocab['actually']['extra'].get('falseFriend'), True),
        (vocab['favorite']['extra'].get('uk'), 'favourite'), (vocab['go']['extra'].get('ipa'), 'ɡoʊ'),
    ]
    if has_cmu: checks += [(vocab['kitchen']['extra'].get('ipa'), 'ˈkɪtʃən'), (vocab['bread']['extra'].get('ipa'), 'brɛd')]
    for got, want in checks:
        if got != want: fail(f'ficha: se esperaba {want!r} y salió {got!r}')
    unit = json.load(open(os.path.join(out, 'units', 'a1-u01.json'), encoding='utf-8'))
    kinds = [l['kind'] for l in unit['lessons']]
    if any(l['title'].startswith('Lectura: Lectura:') for l in unit['lessons']): fail('título de lectura duplicado')
    if sorted(set(kinds)) != ['grammar', 'listening', 'reading', 'vocab']: fail(f'tipos de lección: {kinds}')
    # una segunda pasada no cambia ningún id (nunca se calculan por posición)
    before = open(os.path.join(tmp, 'content-src', 'en', 'curso', 'a1.txt'), encoding='utf-8').read()
    run(os.path.join(tmp, 'content-src', 'en', 'build.py'), *([] if has_cmu else ['--sin-afi']))
    if open(os.path.join(tmp, 'content-src', 'en', 'curso', 'a1.txt'), encoding='utf-8').read() != before: fail('build.py cambió curso/a1.txt')
finally:
    shutil.rmtree(tmp, ignore_errors=True)

print('generador:', 'bien' if not bad else f'{bad} fallos')
sys.exit(1 if bad else 0)
