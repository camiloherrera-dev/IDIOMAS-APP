"""
Formas flexionadas del francés a partir de las palabras del curso.

Sirve para dos cosas:
  - comprobar que una frase, diálogo o lectura solo usa palabras ya enseñadas, formas incluidas
    («allée» es aller, «yeux» es œil, «belle» es beau, «l'» es le o la, «au» es à + le);
  - encontrar el término de una palabra foco escrita en forma flexionada.

Los verbos no se conjugan aquí: sus formas las da el conjugador de la app
(src/languages/fr/utils/conjugate.ts) a través de herramientas/formas-verbos.ts, para que el curso y la
herramienta de conjugación nunca discrepen. Este módulo recibe esas formas ya calculadas.

Elisión: «l'école» se parte en «l» y «école»; las partículas elididas (l, j, d, qu, n, s, c, m, t, jusqu…)
están en base.txt. Palabras con apóstrofo propio (aujourd'hui, quelqu'un) van enteras.

Genera de más a propósito (acepta alguna forma que no existe) y nunca de menos a sabiendas: lo que no
reconoce sale como aviso y se arregla declarando la forma con `formas:` en el término.
"""
import re
import unicodedata

L = "A-Za-zÀ-ÖØ-öø-ÿœŒæÆ"
WORD = re.compile(rf"aujourd'hui|quelqu'une?s?|presqu'île|prud'hom\w*|[{L}]+(?:-[{L}]+)*", re.I)
ARTICLES = ('le ', 'la ', 'les ', "l'")
# partes que pueden ir pegadas con guion: dis-moi, a-t-il, est-ce, peut-être, va-t'en
HYPHEN_OK = {'t', 'moi', 'toi', 'lui', 'le', 'la', 'les', 'en', 'y', 'nous', 'vous', 'leur', 'eux', 'elle', 'elles',
             'il', 'ils', 'on', 'ce', 'je', 'tu', 'ci', 'là'}


def norm(text):
    return text.replace('’', "'").replace('‘', "'")


def words(text):
    """palabras de un texto, sin puntuación ni números; «l'école» → l, école"""
    out = []
    for w in WORD.findall(norm(text)):
        out.append(w)
    return out


def strip_accents(w):
    return ''.join(c for c in unicodedata.normalize('NFD', w) if not unicodedata.combining(c))


def plural_forms(w):
    """plurales posibles de un sustantivo o adjetivo en singular (de más, nunca de menos)"""
    if not w: return set()
    if w.endswith(('s', 'x', 'z')): return {w}
    if w.endswith(('eau', 'au')): return {w + 'x'}
    if w.endswith('eu'): return {w + 'x', w + 's'}
    if w.endswith('al'): return {w[:-2] + 'aux', w + 's'}
    if w.endswith('ail'): return {w + 's', w[:-3] + 'aux'}
    if w.endswith('ou'): return {w + 's', w + 'x'}
    return {w + 's'}


def feminine(w):
    """femenino(s) posibles de un adjetivo o nombre de persona en masculino"""
    if w.endswith('e'): return {w}
    if w.endswith('eux'): return {w[:-1] + 'se'}
    if w.endswith('teur'): return {w[:-4] + 'trice', w[:-1] + 'se'}
    if w.endswith('eur'): return {w[:-1] + 'se', w + 'e'}
    if w.endswith('f'): return {w[:-1] + 've'}
    if w.endswith('er'): return {w[:-2] + 'ère'}
    if w.endswith(('en', 'on')): return {w + 'ne'}
    if w.endswith(('el', 'eil')): return {w + 'le'}
    if w.endswith('et'): return {w + 'te', w[:-2] + 'ète'}
    if w.endswith('il'): return {w + 'le', w + 'e'}
    if w.endswith('x'): return {w[:-1] + 'se', w[:-1] + 'sse', w[:-1] + 'ce'}
    if w.endswith('c'): return {w + 'he', w[:-1] + 'che', w[:-1] + 'que', w + 'que'}
    if w.endswith('g'): return {w + 'ue'}
    if w.endswith('s'): return {w + 'e', w + 'se'}
    return {w + 'e'}


# adverbios con sentido propio: no se dan por sabidos con el adjetivo, necesitan su tarjeta
OWN_ADVERBS = {'heureusement', 'doucement', 'justement', 'franchement'}


def adverb(fem, masc):
    """adverbio en -ment: lent → lentement, vrai → vraiment, courant → couramment, évident → évidemment"""
    if masc.endswith('ant'): out = {masc[:-3] + 'amment'}
    # -ent: évidemment, pero lentement (del femenino); se aceptan las dos
    elif masc.endswith('ent'): out = {masc[:-3] + 'emment', fem + 'ment'}
    elif masc.endswith(('ai', 'i', 'é', 'u')): out = {masc + 'ment'}
    else: out = {fem + 'ment'}
    return out - OWN_ADVERBS


def adjective_forms(w):
    out = {w} | plural_forms(w)
    fems = feminine(w)
    for f in fems: out |= {f, f + 's'}
    for f in fems: out |= adverb(f, w)
    return out


def strip_article(term):
    t = term.strip()
    for a in ARTICLES:
        if t.lower().startswith(a): return t[len(a):].strip()
    return t


def bare_term(term):
    """sin paréntesis, artículo ni signos: «la maison» → maison, «se lever» → se lever, «(m)» fuera"""
    t = re.sub(r'\([^)]*\)', '', norm(term)).strip().rstrip('?!.').strip()
    return strip_article(t)


def noun_forms(term, plural=None):
    """«la salle de bains», «l'œil»: cada variante en singular y plural; el plural declarado manda"""
    out = set()
    for part in re.split(r'\s*/\s*', term):
        part = strip_article(part.strip())
        if not part: continue
        ws = words(part)
        out |= set(ws)
        if plural is None and ws:
            out |= plural_forms(ws[0])
    for part in re.split(r'\s*/\s*', plural or ''):
        out |= set(words(strip_article(part)))
    return out


def verb_head(part):
    """«se lever» → (lever, True), «s'appeler» → (appeler, True), «avoir besoin de» → (avoir, False)"""
    p = norm(part).strip()
    if p.startswith('se '): return p[3:].split()[0], True, p[3:].split()[1:]
    if p.startswith("s'"): return p[2:].split()[0], True, p[2:].split()[1:]
    ws = p.split()
    return ws[0], False, ws[1:]


def term_forms(t, verb_forms=None):
    """todas las formas (en minúscula) con las que puede aparecer un término del curso.
       verb_forms: infinitivo → formas, calculado por el conjugador de la app"""
    x = t.get('extra') or {}
    pos, term = t.get('pos', ''), bare_term(t['term'])
    forms = set()
    if pos == 'verbo':
        for part in re.split(r'\s*/\s*', term):
            head, pron, rest = verb_head(part)
            if pron: forms |= {'se', 's', 'me', 'm', 'te', 't'}
            forms |= set((verb_forms or {}).get(head, [head]))
            forms |= set(rest)
    elif pos == 'sustantivo':
        forms = noun_forms(term, x.get('plural'))
        if x.get('feminine'): forms |= {x['feminine']} | plural_forms(x['feminine'])
    elif pos == 'adjetivo':
        for part in re.split(r'\s*/\s*', term):
            ws = part.split()
            if len(ws) == 1: forms |= adjective_forms(ws[0])
            else: forms |= set(ws)
    else:
        for w in words(term):
            forms.add(w)
    forms |= set(str(x.get('formas') or '').split())
    return {f.lower() for f in forms if f}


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
        self.verb_forms = {}

    def add(self, form, level, term=None, order=None):
        f = form.lower()
        r = self.rank[level]
        if r < self.level.get(f, 99): self.level[f] = r
        if term is not None: self.terms.setdefault(f, []).append(term)
        if order is not None and order < self.order.get(f, 10 ** 9): self.order[f] = order

    def add_term(self, t, order=None):
        for f in term_forms(t, self.verb_forms): self.add(f, t['level'], t, order)

    def load_base(self, path, cognate=False):
        """líneas `nivel | lema | formas`. Con `#adj` o `#s` al final del lema se añaden sus formas
           (género y número); con `#v`, la conjugación completa."""
        for line in open(path, encoding='utf-8'):
            if line.lstrip().startswith('#'): continue
            line = norm(re.sub(r'\s#\s.*$', '', line)).strip()
            if not line: continue
            lv, lemma, *rest = [p.strip() for p in line.split('|')]
            kind = None
            m = re.match(r'^(.*?)\s*#(adj|s|v)$', lemma)
            if m: lemma, kind = m.group(1), m.group(2)
            forms = set(words(lemma)) | set(' '.join(rest).split())
            if kind == 'adj': forms |= adjective_forms(lemma)
            elif kind == 's': forms |= plural_forms(lemma)
            elif kind == 'v': forms |= set(self.verb_forms.get(lemma, [lemma]))
            for g in forms:
                self.add(g, lv)
                self.free.add(g.lower())
                if cognate: self.cognates.add(g.lower())

    def _known(self, w):
        f = w.lower()
        if w in self.names or f in self.names: return 0
        return self.level.get(f)

    def rank_of(self, w):
        """→ (rango del nivel o None si no se conoce, forma que se usó para reconocerla)"""
        r = self._known(w)
        if r is not None: return r, w.lower()
        if '-' in w:
            parts = [p for p in w.split('-') if p]
            rs = [0 if p.lower() == 't' else self._known(p) for p in parts]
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
