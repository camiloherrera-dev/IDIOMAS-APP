#!/usr/bin/env python3
"""
Prueba o integra una tanda de contenido del curso de inglés (copiado del de portugués).

Una tanda es una carpeta con archivos en el formato de las fuentes:
  curso.txt       unidades y lecciones nuevas. Secciones: «@@ NEW» (unidades nuevas, al final del nivel)
                  o «@@ <id de unidad>» (lecciones que se añaden a una unidad existente)
  frases.txt, gramatica.txt, escucha.txt, lecturas.txt    se añaden al final del archivo del nivel
  base.txt, nombres.txt, cognados.txt                      líneas extra para esos archivos (opcional)

Uso (--sin-afi si no se ha bajado el CMUdict; ver afi.py):
  python3 content-src/en/herramientas/probar_tanda.py b1 content-src/en/_b1/tanda1            prueba
  python3 content-src/en/herramientas/probar_tanda.py b1 content-src/en/_b1/tanda1 --aplicar  integra

Sin --aplicar copia las fuentes a una carpeta temporal, integra allí la tanda y corre
build.py --report --strict --borrador: el repositorio no se toca. La tanda está bien cuando no sale
ninguna línea con «✗» ni con «!».

Con --aplicar, además, pone su id definitivo (en-<nivel>-<nnnn>, el siguiente libre del nivel) a cada
palabra nueva que no lo tenga. Los ids quedan escritos en curso/ y no se vuelven a calcular nunca.

Palabras repetidas: una palabra nueva que ya existe en el mismo nivel o en uno inferior se quita de la
tanda (se avisa); si existe en un nivel superior, su ficha se trae a esta lección con su mismo id.
"""
import os, re, shutil, subprocess, sys, tempfile

LEVELS = ['a1', 'a2', 'b1', 'b2', 'c1', 'ex']
HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))


def bare(t):
    t = re.sub(r'\([^)]*\)', '', t).replace('’', "'").strip()
    return t.split(', ')[0].strip().rstrip('?!.').lower()


def entry(line):
    """→ (clave, clase) de una línea «palabra = significado»"""
    en, _, es = line.partition(' = ')
    kind = 'n' if es.rstrip().endswith('#s') else 'v' if es.rstrip().endswith('#v') else 'x'
    return bare(en), kind


def blocks(lines):
    """fichas de un archivo de curso: clave → [(inicio, fin, tiene id, clase)]"""
    out, i = {}, 0
    while i < len(lines):
        l = lines[i]
        if l and not l.startswith(('==', '--', '+', '#', ' ', '@@')) and ' = ' in l:
            j = i + 1
            while j < len(lines) and lines[j].startswith('  '): j += 1
            body = lines[i + 1:j]
            key, kind = entry(l)
            pos = next((x.split(': ', 1)[1] for x in body if x.startswith('  pos:')), None)
            if pos: kind = 'n' if pos == 'sustantivo' else 'v' if pos == 'verbo' else 'x'
            out.setdefault(key, []).append((i, j, any(x.startswith('  id:') for x in body), kind))
            i = j
        else: i += 1
    return out


def merge(root, level, tanda):
    src = os.path.join(root, 'content-src', 'en')
    read = lambda p: open(p, encoding='utf-8').read()
    add = read(os.path.join(tanda, 'curso.txt')) if os.path.exists(os.path.join(tanda, 'curso.txt')) else ''
    path = os.path.join(src, 'curso', f'{level}.txt')
    s = (read(path).rstrip('\n') + '\n') if os.path.exists(path) else ''
    parts = re.split(r'^@@ (\S+)\n', add, flags=re.M)[1:]
    for uid, body in zip(parts[::2], parts[1::2]):
        body = body.strip('\n') + '\n'
        if uid == 'NEW': s = s + '\n' + body; continue
        if '== ' + uid + ' ' not in s: sys.exit(f'✗ curso.txt: la unidad {uid} no existe en {level}')
        i = s.index('== ' + uid + ' '); j = s.find('\n== ', i + 1)
        s = s[:j].rstrip('\n') + '\n\n' + body + s[j:] if j > 0 else s.rstrip('\n') + '\n\n' + body
    files = {lv: read(os.path.join(src, 'curso', f'{lv}.txt')).split('\n')
             for lv in LEVELS if os.path.exists(os.path.join(src, 'curso', f'{lv}.txt'))}
    files[level] = s.split('\n')
    lower = LEVELS[:LEVELS.index(level)]
    higher = LEVELS[LEVELS.index(level) + 1:]
    dropped, moved = [], []
    while True:
        B = {lv: blocks(L) for lv, L in files.items()}
        changed = False
        for key, lst in B[level].items():
            new = [b for b in lst if not b[2]]
            if not new: continue
            ni, nj, _, kind = new[0]
            same = lambda b: b[3] == kind
            exists = any(same(b) for lv in lower for b in B.get(lv, {}).get(key, [])) or any(b[2] and same(b) for b in lst) \
                or len([b for b in new if same(b)]) > 1
            if exists:
                # se conserva la primera aparición: si la repetida está dentro del mismo nivel, cae la última
                taught = any(same(b) for lv in lower for b in B.get(lv, {}).get(key, [])) or any(b[2] and same(b) for b in lst)
                if not taught: ni, nj = [b for b in new if same(b)][-1][:2]
                del files[level][ni:nj]; dropped.append(key); changed = True; break
            for lv in higher:
                old = [b for b in B.get(lv, {}).get(key, []) if b[2] and same(b)]
                if old:
                    oi, oj = old[0][0], old[0][1]
                    block = files[lv][oi:oj]
                    tid = next(x.split(': ', 1)[1] for x in block if x.startswith('  id:'))
                    files[lv][oi:oj] = ['+ ' + tid]; files[level][ni:nj] = block
                    moved.append(key); changed = True; break
            if changed: break
        if not changed: break
    os.makedirs(os.path.join(src, 'curso'), exist_ok=True)
    for lv, L in files.items():
        open(os.path.join(src, 'curso', f'{lv}.txt'), 'w', encoding='utf-8').write('\n'.join(L).rstrip('\n') + '\n')
    for kind in ('frases', 'gramatica', 'escucha', 'lecturas'):
        p = os.path.join(tanda, f'{kind}.txt')
        if os.path.exists(p):
            os.makedirs(os.path.join(src, kind), exist_ok=True)
            open(os.path.join(src, kind, f'{level}.txt'), 'a', encoding='utf-8').write('\n' + read(p).strip('\n') + '\n')
    for name in ('base.txt', 'nombres.txt', 'cognados.txt'):
        p = os.path.join(tanda, name)
        if os.path.exists(p): open(os.path.join(src, name), 'a', encoding='utf-8').write('\n' + read(p).strip('\n') + '\n')
    if dropped: print('quitadas de la tanda porque ya están en el curso:', ' '.join(dropped))
    if moved: print('traídas de un nivel superior con su id:', ' '.join(moved))


def assign_ids(root):
    """pone el siguiente id libre de su nivel a cada palabra nueva sin id (en el archivo del nivel donde está)"""
    src = os.path.join(root, 'content-src', 'en', 'curso')
    paths = {lv: os.path.join(src, f'{lv}.txt') for lv in LEVELS if os.path.exists(os.path.join(src, f'{lv}.txt'))}
    text = {lv: open(p, encoding='utf-8').read() for lv, p in paths.items()}
    used = {}
    for t in text.values():
        for lv, n in re.findall(r'^  id: en-([a-z0-9]+)-(\d{4})$', t, flags=re.M): used[lv] = max(used.get(lv, 0), int(n))
    added = 0
    for lv, t in text.items():
        lines = t.split('\n')
        for key, lst in blocks(lines).items():
            for i, j, has_id, _ in lst:
                if not has_id: lines[i] += '\n__ID__'
        out = []
        for l in '\n'.join(lines).split('\n'):
            if l == '__ID__':
                used[lv] = used.get(lv, 0) + 1; l = f'  id: en-{lv}-{used[lv]:04d}'; added += 1
            out.append(l)
        open(paths[lv], 'w', encoding='utf-8').write('\n'.join(out))
    if added: print(f'ids nuevos: {added}')


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    if len(args) != 2 or args[0] not in LEVELS: sys.exit(__doc__)
    level, tanda = args[0], os.path.abspath(args[1])
    extra = [a for a in sys.argv[1:] if a == '--sin-afi']
    if '--aplicar' in sys.argv:
        merge(REPO, level, tanda)
        assign_ids(REPO)
        sys.exit(subprocess.call([sys.executable, os.path.join(REPO, 'content-src', 'en', 'build.py'), '--report', '--strict', *extra]))
    tmp = tempfile.mkdtemp(prefix='tanda-')
    try:
        shutil.copytree(os.path.join(REPO, 'content-src', 'en'), os.path.join(tmp, 'content-src', 'en'),
                        ignore=shutil.ignore_patterns('_a1', '_a2', '_b1', '_b2', '_c1', '_ex', '_tmp', 'referencia', '__pycache__'))
        grammar = os.path.join(REPO, 'src', 'languages', 'en', 'content', 'grammar')
        dest = os.path.join(tmp, 'src', 'languages', 'en', 'content', 'grammar')
        if os.path.exists(grammar): shutil.copytree(grammar, dest)
        else: os.makedirs(dest)
        cmu = os.path.join(REPO, 'content-src', 'en', 'referencia', 'cmudict.dict')      # AFI automático (fuera de git)
        if os.path.exists(cmu):
            os.makedirs(os.path.join(tmp, 'content-src', 'en', 'referencia'))
            shutil.copy(cmu, os.path.join(tmp, 'content-src', 'en', 'referencia'))
        merge(tmp, level, tanda)
        code = subprocess.call([sys.executable, os.path.join(tmp, 'content-src', 'en', 'build.py'), '--report', '--strict', '--borrador', *extra])
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    sys.exit(code)


if __name__ == '__main__':
    main()
