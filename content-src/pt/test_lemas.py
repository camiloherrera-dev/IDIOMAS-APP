"""Casos difíciles de la lematización del portugués. Uso: python3 content-src/pt/test_lemas.py"""
import json, os, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from lemas import term_forms, Lexicon

VERBS = ['ir', 'ser', 'ver', 'vir', 'pôr', 'ter', 'fazer', 'dar', 'saber', 'falar', 'chamar', 'gostar', 'sair', 'compor', 'conseguir']
verb_forms = json.loads(subprocess.run(['npx', 'tsx', os.path.join(HERE, 'herramientas', 'formas-verbos.ts')], input=json.dumps(VERBS),
                                       capture_output=True, text=True, check=True, cwd=os.path.join(HERE, '..', '..')).stdout)


def T(term, pos, **x): return {'term': term, 'pos': pos, 'level': 'A1', 'extra': x}


CASES = [
    (T('ir', 'verbo'), 'fui foi fomos foram vou vai vão ia fosse for formos indo'),
    (T('ser', 'verbo'), 'fui foi sou é são era fosse for seja sido és'),
    (T('ver', 'verbo'), 'vimos vi viu veja visse vir virmos visto'),        # vir = futuro do subjuntivo de ver
    (T('vir', 'verbo'), 'vimos venho vem vêm veio viesse vier vindo'),      # vimos = presente de vir
    (T('pôr', 'verbo'), 'pôs pus ponho põe punha posto pondo puser'),
    (T('ter', 'verbo'), 'tive teve tenho têm tinha tiver tivesse tido'),
    (T('fazer', 'verbo'), 'fiz fez faço farei faria feito fizer fizesse'),
    (T('dar', 'verbo'), 'dei deu dou dá dê desse der'),
    (T('saber', 'verbo'), 'sei soube soubesse souber saiba'),
    (T('sair', 'verbo'), 'saio sai saímos saí saiu saía saísse saírem saído'),
    (T('chamar-se', 'verbo'), 'chamo chama chamou se'),
    (T('gostar (de)', 'verbo'), 'gosto gostei gostaria'),
    (T('compor', 'verbo'), 'componho compôs comporei composto'),
    (T('conseguir', 'verbo'), 'consigo consegue consiga conseguiu'),
    (T('pão', 'sustantivo', plural='pães'), 'pão pães'),
    (T('irmão', 'sustantivo'), 'irmão irmãos'),
    (T('alemão', 'adjetivo'), 'alemão alemã alemães alemãs'),
    (T('papel', 'sustantivo'), 'papel papéis'),
    (T('jovem', 'adjetivo'), 'jovem jovens'),
    (T('mês', 'sustantivo'), 'mês meses'),
    (T('país', 'sustantivo'), 'país países'),
    (T('ônibus', 'sustantivo'), 'ônibus'),
    (T('animal', 'sustantivo'), 'animais'),
    (T('fácil', 'adjetivo'), 'fácil fáceis'),
    (T('português', 'adjetivo'), 'português portuguesa portugueses portuguesas'),
    (T('trabalhador', 'adjetivo'), 'trabalhadora trabalhadores'),
    (T('bonito', 'adjetivo'), 'bonita bonitos bonitas bonitíssimo'),
    (T('rápido', 'adjetivo'), 'rápida rapidamente'),
    (T('feliz', 'adjetivo'), 'felizes'),
    (T('irmão / irmã', 'sustantivo'), 'irmão irmã irmãos irmãs'),
    (T('obrigado', 'interjección'), 'obrigado obrigada'),
    (T('café da manhã', 'sustantivo'), 'café cafés manhã'),
]
NOT = [
    (T('pão', 'sustantivo', plural='pães'), 'pãos'),          # el plural declarado manda
    (T('falar', 'verbo'), 'falo-se'),
]

bad = 0
for t, expect in CASES:
    forms = term_forms(t, verb_forms)
    miss = [f for f in expect.split() if f not in forms]
    if miss: bad += 1; print('✗', t['term'], 'faltan:', miss)
for t, f in NOT:
    if f in term_forms(t, verb_forms): bad += 1; print('✗', t['term'], 'no debería aceptar', f)

# contracciones, pronombres pegados y palabras de base.txt
lx = Lexicon(['A1', 'A2', 'B1', 'B2'])
lx.verb_forms = verb_forms
lx.load_base(os.path.join(HERE, 'base.txt'))
for t in [T('chamar-se', 'verbo'), T('dar', 'verbo'), T('fazer', 'verbo'), T('casa', 'sustantivo')]: lx.add_term(t)
for w, ok in [('do', True), ('naquela', True), ('pelo', True), ('num', True), ('àquele', True), ('chamo-me', True), ('dá-me', True),
              ('fazê-lo', True), ('dê-lhe', True), ('segunda-feira', False), ('gatos', False)]:
    r, _ = lx.rank_of(w)
    if (r is not None) != ok: bad += 1; print('✗ forma', w, r)
if lx.rank_of('àquele')[0] != 1: bad += 1; print('✗ àquele debería ser de A2')

n = len(CASES) + len(NOT) + 12
print('lematización:', 'bien' if not bad else f'{bad} fallos', f'({n} casos)')
sys.exit(1 if bad else 0)
