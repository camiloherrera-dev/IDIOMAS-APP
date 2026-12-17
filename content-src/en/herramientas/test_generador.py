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


r = run(os.path.join(EN, 'test_lemas.py'))
print(r.stdout.strip())
if r.returncode: fail('test_lemas.py falla')

# integrarla en una copia sin curso: ids definitivos, fichas con sus campos y unidad con todos los tipos de lección
tmp = tempfile.mkdtemp(prefix='en-gen-')
try:
    shutil.copytree(EN, os.path.join(tmp, 'content-src', 'en'), ignore=shutil.ignore_patterns('curso', 'frases', 'gramatica', 'escucha', 'pruebas',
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
    if sorted(set(kinds)) != ['grammar', 'listening', 'reading', 'vocab']: fail(f'tipos de lección: {kinds}')
    # una segunda pasada no cambia ningún id (nunca se calculan por posición)
    before = open(os.path.join(tmp, 'content-src', 'en', 'curso', 'a1.txt'), encoding='utf-8').read()
    run(os.path.join(tmp, 'content-src', 'en', 'build.py'), *([] if has_cmu else ['--sin-afi']))
    if open(os.path.join(tmp, 'content-src', 'en', 'curso', 'a1.txt'), encoding='utf-8').read() != before: fail('build.py cambió curso/a1.txt')
finally:
    shutil.rmtree(tmp, ignore_errors=True)

print('generador:', 'bien' if not bad else f'{bad} fallos')
sys.exit(1 if bad else 0)
