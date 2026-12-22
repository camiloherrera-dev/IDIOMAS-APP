"""
Formas flexionadas del portugués de Brasil a partir de las palabras del curso.

Sirve para dos cosas:
  - comprobar que una frase, diálogo o lectura solo usa palabras ya enseñadas, formas incluidas
    («tive» es ter, «pães» es pão, «bonitas» es bonito, «do» es de + o);
  - encontrar el término de una palabra foco escrita en forma flexionada.

Los verbos no se conjugan aquí: sus formas las da el conjugador de la app
(src/languages/pt/utils/conjugate.ts) a través de herramientas/formas-verbos.ts, para que el curso y la
herramienta de conjugación nunca discrepen. Este módulo recibe esas formas ya calculadas.

Genera de más a propósito (acepta alguna forma que no existe, como los tres plurales posibles de una
palabra en -ão sin plural declarado) y nunca de menos a sabiendas: lo que no reconoce sale como aviso y se
arregla declarando la forma con `formas:` en el término.
"""
import re
import unicodedata

WORD = re.compile(r"[A-Za-zÀ-ÿ]+(?:-[A-Za-zÀ-ÿ]+)*")
ARTICLES = ('o ', 'a ', 'os ', 'as ')
CLITICS = {'me', 'te', 'se', 'nos', 'vos', 'lhe', 'lhes', 'o', 'a', 'os', 'as', 'lo', 'la', 'los', 'las', 'no', 'na', 'nas'}
ACCENTS = {'á': 'a', 'à': 'a', 'â': 'a', 'ã': 'a', 'é': 'e', 'ê': 'e', 'í': 'i', 'ó': 'o', 'ô': 'o', 'õ': 'o', 'ú': 'u'}
TONIC = {'a': 'á', 'e': 'ê', 'i': 'í', 'o': 'ô'}


def words(text):
    """palabras de un texto, sin puntuación ni números (las palabras con guion van juntas)"""
    return WORD.findall(text)


def strip_accents(w):
    return ''.join(c for c in unicodedata.normalize('NFD', w) if not unicodedata.combining(c))


def plural_forms(w):
    """plurales posibles de un sustantivo o adjetivo en singular"""
    if not w: return set()
    if w.endswith('ão'): return {w[:-2] + 'ões', w[:-2] + 'ães', w[:-2] + 'ãos'}
    if w.endswith('m'): return {w[:-1] + 'ns'}
    if w.endswith(('r', 'z')): return {w + 'es'}
    if w.endswith('x'): return {w}
    if w.endswith('s'):
        # lápis, ônibus: invariables · mês, português, país: + es (sin tilde)
        base = w[:-1]
        out = {w, w[:-1] + 'ses'}                                            # país → países
        if base: out.add(base[:-1] + ACCENTS.get(base[-1], base[-1]) + 'ses')  # mês → meses
        return out
    if w.endswith('al'): return {w[:-2] + 'ais'}
    if w.endswith('el'): return {w[:-2] + 'éis', w[:-2] + 'eis'}
    if w.endswith('ol'): return {w[:-2] + 'óis'}
    if w.endswith('ul'): return {w[:-2] + 'uis'}
    if w.endswith('il'): return {w[:-2] + 'is', w[:-2] + 'eis'}
    return {w + 's'}


def feminine(w):
    if w.endswith('ão'): return {w[:-2] + 'ã', w[:-2] + 'ona'}
    if w.endswith('o'): return {w[:-1] + 'a'}
    if w.endswith('or'): return {w + 'a'}
    if w.endswith('ês'): return {w[:-2] + 'esa'}
    if w.endswith('eu'): return {w[:-2] + 'eia'}
    return set()


def adjective_forms(w):
    out = {w} | plural_forms(w)
    for f in feminine(w): out |= {f} | plural_forms(f)
    fem = next(iter(feminine(w)), w)
    out.add(strip_accents(fem) + 'mente')                                   # rápido → rapidamente
    stem = w[:-1] if w[-1:] in 'aeo' else w
    if len(stem) > 3:
        out |= {stem + 'íssim' + e for e in ('o', 'a', 'os', 'as')}         # lindíssimo (B1, se acepta igual)
    return out


def noun_forms(term, plural=None):
    """«irmão / irmã», «café da manhã»: cada variante en singular y plural; el plural declarado manda"""
    out = set()
    for part in re.split(r'\s*/\s*', term):
        part = part.strip()
        if not part: continue
        ws = part.split()
        out |= set(ws)
        if plural is None:
            for p in plural_forms(ws[0]): out.add(p); out |= {p + ' ' + ' '.join(ws[1:])} if len(ws) > 1 else set()
    for part in re.split(r'\s*/\s*', plural or ''):
        out |= set(part.split())
    return out


def bare_term(term):
    """sin paréntesis ni signos, con «-se» separado: «gostar (de)» → gostar, «chamar-se» → chamar"""
    t = re.sub(r'\([^)]*\)', '', term).strip().rstrip('?!.').strip()
    return t


def term_forms(t, verb_forms=None):
    """todas las formas (en minúscula) con las que puede aparecer un término del curso.
       verb_forms: infinitivo → formas, calculado por el conjugador de la app"""
    x = t.get('extra') or {}
    pos, term = t.get('pos', ''), bare_term(t['term'])
    forms = set()
    if pos == 'verbo':
        for part in re.split(r'\s*/\s*', term):
            ws = part.split()
            head = ws[0]
            if head.endswith('-se'): head = head[:-3]; forms.add('se')
            forms |= set((verb_forms or {}).get(head, [head]))
            forms |= set(ws[1:])
    elif pos == 'sustantivo':
        forms = noun_forms(term, x.get('plural'))
    elif pos == 'adjetivo':
        for part in re.split(r'\s*/\s*', term):
            ws = part.split()
            if len(ws) == 1: forms |= adjective_forms(ws[0])
            else: forms |= set(ws)
    else:
        for w in words(term):
            forms.add(w)
            if pos in ('interjección', 'pronombre'): forms |= feminine(w) | plural_forms(w)     # obrigado → obrigada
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
        self.lemma = {}          # forma de base.txt o cognados.txt → su lema (para la glosa)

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
            line = re.sub(r'\s#\s.*$', '', line).strip()            # comentario al final: « # ...»
            if not line: continue
            lv, lemma, *rest = [p.strip() for p in line.split('|')]
            kind = None
            m = re.match(r'^(.*?)\s*#(adj|s|v)$', lemma)
            if m: lemma, kind = m.group(1), m.group(2)
            forms = {lemma} | set(' '.join(rest).split())
            if kind == 'adj': forms |= adjective_forms(lemma)
            elif kind == 's': forms |= plural_forms(lemma)
            elif kind == 'v': forms |= set(self.verb_forms.get(lemma, [lemma]))
            for g in forms:
                self.add(g, lv)
                self.free.add(g.lower())
                self.lemma.setdefault(g.lower(), lemma)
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
            parts = w.split('-')
            # pronombre pegado al verbo: chamo-me, dá-me, fazê-lo, encontrá-la
            if parts[-1].lower() in CLITICS and len(parts) >= 2:
                head = '-'.join(parts[:-1])
                cands = [head]
                if parts[-1].lower() in ('lo', 'la', 'los', 'las'):
                    base = head[:-1] + ACCENTS.get(head[-1], head[-1])
                    cands += [base + 'r', head + 'r', head[:-1] + 'ôr']
                for c in cands:
                    rc = self._known(c)
                    if rc is not None: return max(rc, self._known(parts[-1]) or 0), c.lower()
            rs = [self._known(p) for p in parts]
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
