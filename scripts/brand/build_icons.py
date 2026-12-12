"""Genera el logo y los íconos de Hanko a partir de los trazos de src/components/hanko/HankoSeal.tsx.

Uso:  python3 scripts/brand/build_icons.py
Necesita rsvg-convert (librsvg) e ImageMagick (convert) para los PNG y el .ico.

Salidas:
  public/icons/logo.svg          sello B (vetas), el logo principal
  public/icons/logo-presion.svg  sello C (presión), versión sin vetas
  public/icons/favicon.svg       sello C sin borde irregular, para la pestaña del navegador
  public/icons/favicon.ico       16, 32 y 48 px (C)
  public/icons/apple-touch-icon-180.png, icon-192.png, icon-512.png, icon-maskable-512.png
"""
import os
import re
import subprocess

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SRC = open(os.path.join(ROOT, 'src/components/hanko/HankoSeal.tsx'), encoding='utf-8').read()
OUT = os.path.join(ROOT, 'public/icons')

RED, PAPER = '#D63F2C', '#F7F2E8'


def const(name):
    return re.search(name + r"\s*=\s*'([^']+)'", SRC).group(1)


STEMS = re.findall(r"'(M6[^']+|M14[^']+)'", SRC.split('HANKO_STEMS')[1].split('];')[0])
TILDE_B, TILDE_C = const('HANKO_TILDE_B'), const('HANKO_TILDE_C')
STREAKS = re.findall(r"d: '([^']+)', w: ([\d.]+)", SRC)
assert len(STEMS) == 2 and len(STREAKS) == 6, 'no se encontraron los trazos en HankoSeal.tsx'

EDGE = ('<filter id="e" x="-5%" y="-5%" width="110%" height="110%">'
        '<feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="3" seed="7"/>'
        '<feDisplacementMap in="SourceGraphic" scale="6"/></filter>')


def seal(variant, rough=True):
    f = ' filter="url(#e)"' if rough else ''
    s = f'<g{f}><rect x="28" y="28" width="200" height="200" rx="30" fill="{RED}"/>'
    s += f'<rect x="44" y="44" width="168" height="168" rx="17" fill="none" stroke="{PAPER}" stroke-width="4.5"/></g>'
    tr = ' transform="translate(128 128) scale(1.04) translate(-128 -128)"' if variant == 'C' else ''
    s += f'<g fill="{PAPER}"{tr}>' + ''.join(f'<path d="{d}"/>' for d in STEMS)
    s += f'<path d="{TILDE_C if variant == "C" else TILDE_B}"/></g>'
    if variant == 'B':
        s += f'<g fill="none" stroke="{RED}" stroke-linecap="round">'
        s += ''.join(f'<path d="{d}" stroke-width="{w}"/>' for d, w in STREAKS) + '</g>'
    return s


def svg(body, title='Hanko', rough=True, bg=None, scale=1.0):
    defs = f'<defs>{EDGE}</defs>' if rough else ''
    back = f'<rect width="256" height="256" fill="{bg}"/>' if bg else ''
    tr = f' transform="translate(128 128) scale({scale}) translate(-128 -128)"' if scale != 1 else ''
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256">'
            f'<title>{title}</title>{defs}{back}<g{tr}>{body}</g></svg>\n')


def write(name, text):
    with open(os.path.join(OUT, name), 'w', encoding='utf-8') as fh:
        fh.write(text)


def png(svg_text, name, px):
    tmp = os.path.join(OUT, '_tmp.svg')
    with open(tmp, 'w', encoding='utf-8') as fh:
        fh.write(svg_text)
    subprocess.run(['rsvg-convert', '-w', str(px), '-h', str(px), tmp, '-o', os.path.join(OUT, name)], check=True)
    os.remove(tmp)


write('logo.svg', svg(seal('B'), 'Hanko'))
write('logo-presion.svg', svg(seal('C'), 'Hanko'))
fav = svg(seal('C', rough=False), 'Hanko', rough=False, scale=1.18)
write('favicon.svg', fav)

# íconos de la app: el sello estampado sobre papel
app = svg(seal('B'), 'Hanko', bg=PAPER, scale=1.1)
png(app, 'icon-512.png', 512)
png(app, 'icon-192.png', 192)
png(app, 'apple-touch-icon-180.png', 180)
# maskable: el sello dentro de la zona segura (círculo del 80 %)
png(svg(seal('B'), 'Hanko', bg=PAPER, scale=0.84), 'icon-maskable-512.png', 512)

# favicon.ico (16, 32, 48) con la versión C, sin borde irregular
for px in (16, 32, 48):
    png(fav, f'_fav{px}.png', px)
parts = [os.path.join(OUT, f'_fav{px}.png') for px in (16, 32, 48)]
subprocess.run(['convert', *parts, os.path.join(OUT, 'favicon.ico')], check=True)
for p in parts:
    os.remove(p)
print('Íconos de Hanko generados en public/icons')
