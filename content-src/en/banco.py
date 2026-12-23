"""Banco de preguntas del repaso de gramática (unidad 0), común a inglés y francés.

repaso/<nivel>.txt, con al menos 5 preguntas por punto:
  == <id de la guía>
  frase con [el tramo que se evalúa] | traducción | mal / mal / mal | pista
La pista (el infinitivo, por ejemplo) es opcional: solo con ella la app puede pedir que se escriba la forma,
así que se pone cuando la respuesta es única. Las opciones malas son errores típicos, nunca otra respuesta válida.
"""
import re

MIN = 5
VOWEL = re.compile(r"^[aeiouyhâàéèêëîïôœû]", re.I)


def attach(text, right, wrong, hint):
    """«j'[ai]» → «[j'ai]» y «Allons-[y]» → «[Allons-y]»: la app trata la partícula y la palabra como una sola"""
    m = re.search(r"(?<!\w)([A-Za-zÀ-ÿ]+')\[|([\w'À-ÿ-]+-)\[", text)
    if not m: return text, right, wrong, hint
    pre = m.group(1) or m.group(2)
    full = lambda w: pre + w if pre.endswith('-') or VOWEL.match(w) else pre[:-1] + 'e ' + w
    text = text.replace(f'{pre}[{right}]', f'[{pre}{right}]')
    return text, pre + right, [full(w) for w in wrong], f'{pre[:-1].lower()}e + {hint}' if hint and pre.endswith("'") else hint


def load(lines, known, check, free_order, warn):
    """→ {id de guía: [frases con skill, wrong, hint, freeOrder]}; `known`: ids de las guías del nivel"""
    out, cur = {}, None
    for where, line in lines:
        if line.startswith('=='):
            cur = line[2:].strip()
            if cur not in known: warn(f'{where}: «{cur}» no es una guía de este nivel')
            if cur in out: warn(f'{where}: el punto «{cur}» está repetido')
            out[cur] = []
            continue
        parts = [x.strip() for x in line.split('|')]
        if len(parts) not in (3, 4) or len(re.findall(r'\[[^\]]+\]', parts[0])) != 1:
            warn(f'{where}: se espera «frase con [un hueco] | traducción | mal / mal / mal | pista»'); continue
        right = re.search(r'\[([^\]]+)\]', parts[0]).group(1)
        text, right, wrong, hint = attach(parts[0], right, [w.strip() for w in parts[2].split(' / ')], parts[3] if len(parts) == 4 else None)
        if len(wrong) != 3 or len({w.lower() for w in [*wrong, right]}) != 4: warn(f'{where}: hacen falta 3 opciones malas distintas: {line}')
        plain = re.sub(r'[\[\]]', '', text)
        check(plain, where)
        item = {'text': text.replace(f'[{right}]', ' '.join(f'[{w}]' for w in right.split())), 'tr': parts[1], 'skill': cur, 'wrong': wrong}
        if hint: item['hint'] = hint
        if free_order.search(plain): item['freeOrder'] = True
        out[cur].append(item)
    for gid, items in out.items():
        if len(items) < MIN: warn(f'repaso: «{gid}» tiene {len(items)} preguntas (mínimo {MIN})')
    return out
