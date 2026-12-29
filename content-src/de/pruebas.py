"""
Banco de ítems de las pruebas de nivel, la ubicación y los simulacros de alemán.
Mismo formato que el de inglés (content-src/en/pruebas.py).

Fuente: content-src/de/pruebas/{a1,a2,b1,b2}.txt. Salida: src/languages/de/content/exams/{nivel}.json.
Las palabras se comprueban contra todo lo enseñado hasta el nivel de la prueba (más base y nombres).

Formato (una sección por tipo de tarea; la primera opción es la correcta, la app las baraja):

  == gramatica              opción múltiple: frase con ___ | correcta | incorrecta | incorrecta [| incorrecta]
  Ich ___ Hunger. | habe | bin | hat | ist | ~verbos-presente | = Tengo hambre.

  == vocabulario            igual que gramática (colocaciones, falsos amigos, pares que se confunden)

  == traduccion             frase en español | traducción correcta | traducciones con la trampa típica…
  Tengo treinta años. | Ich bin dreißig Jahre alt. | Ich habe dreißig Jahre. | Ich habe dreißig Jahre alt.

  == hueco                  se escribe la palabra exacta: frase con ___ | respuesta / otra respuesta
  Wir warten ___ den Bus. | auf | ~preposiciones-fijas | = Esperamos el bus.

  Heute ist der ___ Tag! (schön) | schönste     ← entre paréntesis al final: la palabra que hay que poner en su forma

  == error                  hay un error: [incorrecto=correcto / otra forma correcta]; se escribe la corrección
  Morgen [ich gehe=gehe ich] ins Kino. | ~orden-oracion | = Mañana voy al cine.

  == forma                  formación de palabras (B1 y B2): frase con ___ | PALABRA BASE | respuesta / otra
  Vielen Dank für Ihre ___! | EINLADEN | Einladung | = ¡Muchas gracias por su invitación!

  == transformacion         (B2) primera frase | PALABRA CLAVE | segunda frase con ___ | respuesta / otra
  Man kann das Problem leicht lösen. | LÄSST | Das Problem ___ lösen. | lässt sich leicht

  == aviso                  textos cortos (avisos, mensajes): texto | pregunta | correcta | incorrectas…
  Kein Zutritt! | Was bedeutet das? | Man darf nicht hinein. | Man muss warten. | Es ist kostenlos. | = Prohibido el paso.

  == lectura | Título       texto largo con preguntas (como lecturas/): T:, =, Q:, +, -

Lo que se escribe se corrige con las diéresis en cuenta (`strict`): konnte no es könnte.
`permite: palabra palabra` (al comienzo del archivo) deja usar palabras que no son tarjetas pero se entienden
sin estudiarlas: internacionales (stabil, Objekt) o formadas con algo ya visto (Besucher, unzufrieden).
En A1 las preguntas y opciones de «aviso» y «lectura» van en español (como en las lecturas del curso).
`~guía` enlaza el ítem con su guía (sale en el resultado si se falla); `= traducción` también sale ahí.
"""
import hashlib, os, re

from lemas import words

TASKS = ('gramatica', 'vocabulario', 'traduccion', 'hueco', 'error', 'forma', 'transformacion', 'aviso')
GAP = '___'
SPANISH = {'A1'}
# tamaño mínimo del banco por nivel: al menos 4 veces lo que usa una prueba (plan 6.3)
MIN = {
    'A1': {'gramatica': 32, 'hueco': 16, 'vocabulario': 20, 'error': 8, 'aviso': 8, 'lectura': 4},
    'A2': {'gramatica': 32, 'hueco': 16, 'vocabulario': 20, 'error': 8, 'aviso': 8, 'lectura': 4},
    'B1': {'gramatica': 32, 'hueco': 16, 'vocabulario': 20, 'error': 8, 'forma': 8, 'aviso': 8, 'lectura': 8},
    'B2': {'gramatica': 32, 'hueco': 16, 'vocabulario': 20, 'error': 8, 'forma': 8, 'transformacion': 16, 'lectura': 8},
}


def _id(lv, task, text):
    return f'de-x-{lv.lower()}-{task[:4]}-' + hashlib.md5(text.encode('utf-8')).hexdigest()[:8]


def _alts(s):
    return [a.strip() for a in s.split('/') if a.strip()]


def _opts(opts, check, where):
    """«*geliest»: forma inventada a propósito (error típico); no se comprueba y se quita el asterisco"""
    out = []
    for o in opts:
        if o.startswith('*'): out.append(o[1:].strip())
        else: check(o, where); out.append(o)
    return out


def _tail(fields):
    """separa ~guía y = traducción del final de los campos"""
    guide, tr, rest = None, None, []
    for f in fields:
        if f.startswith('~'): guide = f[1:].strip()
        elif f.startswith('='): tr = f[1:].strip()
        else: rest.append(f)
    return rest, guide, tr


def parse(path_of, levels, lx, warnings, errors, compounds, guide_exists):
    banks = {}
    for lv in levels:
        path = path_of(f'{lv.lower()}.txt')
        if not os.path.exists(path): continue
        items, texts, seen = [], [], set()
        task, block = None, None
        allowed = []
        rel = f'pruebas/{lv.lower()}.txt'

        def check(text, where, spanish=False):
            if spanish: return
            for w in allowed: text = re.sub(rf'(?<![\wäöüß]){re.escape(w)}(?![\wäöüß])', '', text, flags=re.I)
            lx.check(text, lv, where, warnings, compounds)

        def add(task_, ex, where, guide, tr, key):
            iid = _id(lv, task_, key)
            if iid in seen: errors.append(f'{where}: ítem repetido'); return
            seen.add(iid)
            if guide and not guide_exists(guide): errors.append(f'{where}: la guía {guide} no existe')
            it = {'id': iid, 'task': task_, 'ex': ex}
            if guide: it['guide'] = guide
            if tr: it['tr'] = tr
            items.append(it)

        def close_block():
            if not block: return
            where = f'{rel} [{block["title"]}]'
            if not block['paras'] or not block['tr'] or len(block['qs']) < 3:
                errors.append(f'{where}: la lectura necesita texto, traducción y al menos 3 preguntas'); return
            text = '\n'.join(' '.join(p.split()) for p in block['paras'])
            for p in block['paras']: check(p, where)
            qs = []
            for q in block['qs']:
                if q.get('answer') is None or len(q['options']) < 3 or len(set(q['options'])) != len(q['options']):
                    errors.append(f'{where}: pregunta incompleta o con opciones repetidas: {q["question"]}'); continue
                for o in [q['question']] + q['options']: check(o, where, lv in SPANISH)
                qs.append(q)
            texts.append({'id': _id(lv, 'lect', block['title']), 'title': block['title'], 'text': text, 'tr': block['tr'],
                          'words': len(words(text)), 'questions': qs})

        for ln, raw in enumerate(open(path, encoding='utf-8'), 1):
            line = raw.strip()
            where = f'{rel}:{ln}'
            if not line or line.startswith('#'): continue
            if line.startswith('permite:'): allowed.extend(line[8:].split()); continue
            if line.startswith('== '):
                close_block(); block = None
                head = [x.strip() for x in line[3:].split('|')]
                task = head[0]
                if task == 'lectura':
                    if len(head) < 2: errors.append(f'{where}: falta el título de la lectura')
                    block = {'title': head[1] if len(head) > 1 else '?', 'paras': [], 'tr': '', 'qs': []}
                elif task not in TASKS: errors.append(f'{where}: sección desconocida «{task}»')
                continue
            if task == 'lectura' and block is not None:
                tag, _, rest = line.partition(' ')
                rest = rest.strip()
                if tag == 'T:': block['paras'].append(rest)
                elif tag == '=': block['tr'] = rest
                elif tag == 'Q:': block['qs'].append({'question': rest, 'options': []})
                elif tag == '+' and block['qs']: block['qs'][-1]['answer'] = len(block['qs'][-1]['options']); block['qs'][-1]['options'].append(rest)
                elif tag == '-' and block['qs']: block['qs'][-1]['options'].append(rest)
                else: errors.append(f'{where}: línea no reconocida en la lectura: {line}')
                continue
            if task is None: errors.append(f'{where}: línea fuera de una sección'); continue
            fields, guide, tr = _tail([f.strip() for f in line.split('|')])

            if task in ('gramatica', 'vocabulario'):
                stem, opts = fields[0], fields[1:]
                if stem.count(GAP) != 1: errors.append(f'{where}: la frase necesita un solo {GAP}'); continue
                if len(opts) < 3 or len(set(o.lower() for o in opts)) != len(opts): errors.append(f'{where}: hacen falta 3 o 4 opciones distintas'); continue
                if opts[0].startswith('*'): errors.append(f'{where}: la opción correcta no puede llevar *'); continue
                opts = [opts[0]] + _opts(opts[1:], check, where)
                full = stem.replace(GAP, opts[0])
                check(full, where)
                add(task, {'type': 'multiple-choice', 'question': 'Elige la opción correcta', 'prompt': stem.replace(GAP, '_____'),
                           'targetPrompt': True, 'reveal': full, 'options': opts, 'answer': 0}, where, guide, tr, stem)

            elif task == 'traduccion':
                es, opts = fields[0], fields[1:]
                if len(opts) < 3 or len(set(o.lower() for o in opts)) != len(opts): errors.append(f'{where}: hacen falta 3 o 4 traducciones distintas'); continue
                opts = _opts(opts, check, where)
                add(task, {'type': 'multiple-choice', 'question': '¿Cuál es la traducción correcta?', 'prompt': es, 'options': opts, 'answer': 0},
                    where, guide, tr or opts[0], es)

            elif task == 'hueco':
                if len(fields) != 2 or fields[0].count(GAP) != 1: errors.append(f'{where}: formato: frase con {GAP} | respuesta / otra'); continue
                stem, answers = fields[0], _alts(fields[1])
                hint = re.search(r'\s*\(([^)]+)\)$', stem)          # «(schön)» al final: la palabra que hay que poner en su forma
                if hint: stem = stem[:hint.start()]
                check(stem.replace(GAP, answers[0]), where)
                add(task, {'type': 'gap-write', 'strict': True, 'instruction': 'Escribe la palabra que falta', 'text': stem,
                           **({'keyword': hint.group(1)} if hint else {}),
                           'answers': answers, 'solution': stem.replace(GAP, answers[0])}, where, guide, tr, stem)

            elif task == 'error':
                m = re.search(r'\[([^\]=]+)=([^\]]+)\]', fields[0])
                if len(fields) != 1 or not m or fields[0].count('[') != 1: errors.append(f'{where}: formato: frase con [incorrecto=correcto / otro]'); continue
                wrong_part, fixes = m.group(1).strip(), _alts(m.group(2))
                wrong = fields[0][:m.start()] + wrong_part + fields[0][m.end():]
                rights = [fields[0][:m.start()] + f + fields[0][m.end():] for f in fixes]
                for r in rights: check(r, where)
                add(task, {'type': 'gap-write', 'strict': True, 'instruction': 'Esta frase tiene un error. Escribe la frase corregida o solo la parte corregida.',
                           'text': wrong, 'answers': rights + fixes, 'solution': rights[0]}, where, guide, tr, wrong)

            elif task == 'forma':
                if len(fields) != 3 or fields[0].count(GAP) != 1: errors.append(f'{where}: formato: frase con {GAP} | PALABRA | respuesta / otra'); continue
                stem, base, answers = fields[0], fields[1], _alts(fields[2])
                # la forma derivada es justo lo que se evalúa: se comprueba la frase con la palabra base
                check(stem.replace(GAP, base.lower()), where)
                add(task, {'type': 'gap-write', 'strict': True, 'instruction': 'Escribe la forma correcta de la palabra en mayúsculas',
                           'text': stem, 'keyword': base.upper(), 'answers': answers, 'solution': stem.replace(GAP, answers[0])},
                    where, guide, tr, stem)

            elif task == 'transformacion':
                if len(fields) != 4 or fields[2].count(GAP) != 1: errors.append(f'{where}: formato: frase | CLAVE | frase con {GAP} | respuesta / otra'); continue
                lead, key, stem, answers = fields[0], fields[1].upper(), fields[2], _alts(fields[3])
                for a in answers:
                    if key.lower() not in a.lower().split(): errors.append(f'{where}: la respuesta «{a}» no usa la palabra clave {key}')
                    if not 2 <= len(a.split()) <= 5: errors.append(f'{where}: la respuesta «{a}» debe tener de 2 a 5 palabras')
                check(lead, where); check(stem.replace(GAP, answers[0]), where)
                add(task, {'type': 'gap-write', 'strict': True, 'instruction': 'Completa la segunda frase para que diga lo mismo que la primera. Usa la palabra clave sin cambiarla y de 2 a 5 palabras.',
                           'lead': lead, 'text': stem, 'keyword': key, 'answers': answers, 'solution': stem.replace(GAP, answers[0])},
                    where, guide, tr, lead)

            elif task == 'aviso':
                if len(fields) < 5: errors.append(f'{where}: formato: texto | pregunta | correcta | incorrectas…'); continue
                text, q, opts = fields[0], fields[1], fields[2:]
                if len(set(opts)) != len(opts): errors.append(f'{where}: opciones repetidas'); continue
                check(text, where)
                for o in [q] + opts: check(o, where, lv in SPANISH)
                add(task, {'type': 'multiple-choice', 'question': q, 'prompt': text, 'targetPrompt': True, 'options': opts, 'answer': 0},
                    where, guide, tr, text + q)
        close_block()

        have = {t: sum(1 for i in items if i['task'] == t) for t in TASKS}
        have['lectura'] = len(texts)
        have['vocabulario'] += have.pop('traduccion')
        for t, n in MIN.get(lv, {}).items():
            if have.get(t, 0) < n: warnings.append(f'{rel}: «{t}» tiene {have.get(t, 0)} ítems y hacen falta {n} (4 intentos distintos)')
        banks[lv] = {'level': lv, 'items': items, 'texts': texts}
    return banks
