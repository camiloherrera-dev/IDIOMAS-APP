#!/usr/bin/env python3
"""Tiñe la mascota ilustrada (arte/) con el material de cada rango y deja las capas en public/hanko/.

Uso: python3 scripts/mascota/tenir.py   (necesita numpy y Pillow)

Por cada rango n (0 = Madera … 6 = Jade): mascot-body-n, mascot-feet-n, mascot-happy-n y mascot-n-s (miniatura).
Los colores son los `body` de RANKS (src/core/gamification/ranks.ts): si cambian ahí, cambiarlos aquí y repetir.
Solo cambia la piel del sello; la pañoleta, la tinta, las mejillas y el contorno quedan iguales.
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
def lin(c): c=c/255.; return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
def unlin(c): c=np.clip(c,0,1); return np.where(c<=.0031308,c*12.92,1.055*c**(1/2.4)-.055)*255
M1=np.array([[.4122214708,.5363325363,.0514459929],[.2119034982,.6806995451,.1073969566],[.0883024619,.2817188376,.6299787005]])
M2=np.array([[.2104542553,.793617785,-.0040720468],[1.9779984951,-2.428592205,.4505937099],[.0259040371,.7827717662,-.808675766]])
def oklab(rgb): return np.cbrt(lin(rgb)@M1.T)@M2.T
def rgb(lab): return unlin(((lab@np.linalg.inv(M2).T)**3)@np.linalg.inv(M1).T)
RANKS=['#E3C9A3','#DCE6BD','#ECE3D2','#E2BC93','#E6EAEE','#F3DC94','#C3E3D3']
hx=lambda h:np.array([int(h[i:i+2],16) for i in(1,3,5)],float)
BASE=oklab(hx('#EADCC4')[None])[0]
def tint(im,rank):
    a=np.array(im.convert('RGBA')).astype(float); lab=oklab(a[...,:3]); L,A,B=lab[...,0],lab[...,1],lab[...,2]
    h=np.degrees(np.arctan2(B,A))%360; C=np.hypot(A,B)
    # piel del sello: tonos crema (matiz 55-105, croma baja); se excluyen verde, tinta, mejillas y contorno
    hue=np.clip((h-48)/10,0,1)*np.clip((112-h)/8,0,1); hue=np.maximum(hue,np.clip((.02-C)/.01,0,1))
    w=hue*np.clip((L-.5)/.15,0,1)*np.clip((.13-C)/.03,0,1)
    w=np.array(Image.fromarray((w*255).astype('uint8')).filter(ImageFilter.GaussianBlur(.6))).astype(float)/255
    t=oklab(hx(RANKS[rank])[None])[0]; d=t-BASE
    # más croma en la sombra que en la luz, para que no quede plano
    out=lab.copy(); out[...,0]+=w*d[0]*.9
    k=1+.5*np.clip(.9-L,0,.4)/.4
    out[...,1]+=w*d[1]*1.05*k; out[...,2]+=w*d[2]*1.05*k
    r=a.copy(); r[...,:3]=np.where(w[...,None]>0,rgb(out),a[...,:3]); return Image.fromarray(np.clip(r,0,255).astype('uint8'),'RGBA')


ART = Path(__file__).parent / 'arte'
OUT = Path(__file__).parents[2] / 'public/hanko'


def grow(mask, n):
    im = Image.fromarray((mask * 255).astype('uint8'))
    return np.array(im.filter(ImageFilter.MaxFilter(2 * n + 1))) > 127


def clean(im):
    """Quita lo que quedó del fondo al recortar el dibujo: el retazo claro entre las piernas, los puntitos
    claros por fuera del contorno y la sombra. Sigue el contorno oscuro, así no toca las piernas."""
    a = np.array(im.convert('RGBA'))
    lab = oklab(a[..., :3].astype(float))
    L, C = lab[..., 0], np.hypot(lab[..., 1], lab[..., 2])
    solid = a[..., 3] >= 200
    pale = solid & (L > 0.72) & (C < 0.1)
    # 1) relleno desde fuera por lo claro, con el contorno engrosado para cerrar sus huecos
    wall = grow(solid & (L < 0.62), 3)
    out = ~solid
    while True:
        more = grow(out, 1) & pale & ~wall & ~out
        if not more.any():
            break
        out |= more
    # 2) lo claro que quedó pegado al contorno por fuera
    for _ in range(5):
        out |= grow(out, 1) & pale
    lost = (out & solid).sum() / solid.sum()
    assert lost < 0.04, f'la limpieza se metió al cuerpo ({lost:.1%})'
    # 3) restos sueltos: solo queda la figura (la pieza o piezas grandes)
    keep = ~out
    seen = np.zeros_like(keep)
    final = np.zeros_like(keep)
    for y, x in zip(*np.nonzero(keep)):
        if seen[y, x]:
            continue
        stack, piece = [(y, x)], []
        seen[y, x] = True
        while stack:
            j, i = stack.pop()
            piece.append((j, i))
            for v, u in ((j + 1, i), (j - 1, i), (j, i + 1), (j, i - 1)):
                if 0 <= v < keep.shape[0] and 0 <= u < keep.shape[1] and keep[v, u] and not seen[v, u]:
                    seen[v, u] = True
                    stack.append((v, u))
        if len(piece) > 400:
            ys, xs = zip(*piece)
            final[ys, xs] = True
    # borde suavizado
    alpha = Image.fromarray((final * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(0.7))
    a[..., 3] = np.where(grow(~final, 2), np.minimum(np.array(alpha), final * 255), 255 * final)
    return Image.fromarray(a, 'RGBA')


def close_hem(im):
    """repasa el contorno de la base donde el dibujo lo dejó cortado, encima de las piernas"""
    a = np.array(im)
    H, W = a.shape[:2]
    r, g, b = (a[..., k].astype(int) for k in range(3))
    red = (a[..., 3] > 200) & (r > 150) & (r - g > 60) & (g < 130)
    red[: int(H * 0.72)] = False
    xs = [x for x in range(W) if red[:, x].any()]
    ys = [int(np.nonzero(red[:, x])[0].max()) for x in xs]
    cut = (xs[-1] - xs[0]) * 0.17
    pts = [(x, y) for x, y in zip(xs, ys) if xs[0] + cut < x < xs[-1] - cut]
    for _ in range(3):  # ajuste sin los puntos que se salen
        fit = np.polyfit(*zip(*pts), 2)
        pts = [(x, y) for x, y in pts if abs(np.polyval(fit, x) - y) < 3]
    lum = 0.3 * r + 0.59 * g + 0.11 * b
    ink = Image.new('L', (W * 4, H * 4), 0)
    line = [(x * 4, (np.polyval(fit, x) + 3) * 4) for x in range(int(xs[0] + cut), int(xs[-1] - cut))]
    ImageDraw.Draw(ink).line(line, fill=255, width=18, joint='curve')
    ink = np.array(ink.resize((W, H), Image.LANCZOS)).astype(float) / 255
    ink = np.where((lum > 90) & (a[..., 3] > 0), ink, 0)[..., None]
    a[..., :3] = (a[..., :3] * (1 - ink) + np.array([72, 47, 30]) * ink).astype('uint8')
    return Image.fromarray(a, 'RGBA')


def with_shadow(im, x0=0.24, x1=0.76):
    W, H = im.size
    sh = Image.new('RGBA', im.size, (0, 0, 0, 0))
    ImageDraw.Draw(sh).ellipse((W * x0, H * 0.925, W * x1, H * 0.985), fill=(73, 58, 42, 75))
    sh = sh.filter(ImageFilter.GaussianBlur(3))
    sh.alpha_composite(im)
    return sh


def save(im, name, height, quality=86):
    w = round(im.width * height / im.height)
    im.resize((w, height), Image.LANCZOS).save(OUT / f'{name}.webp', 'WEBP', quality=quality, method=6)


if __name__ == '__main__':
    art = {n: clean(Image.open(ART / f'mascot-{n}.webp')) for n in ('body', 'happy', 'think', 'front', 'calm', 'side')}
    # los pies sueltos salen de la figura entera ya limpia
    front, feet = np.array(art['front']), np.array(Image.open(ART / 'mascot-feet.webp').convert('RGBA'))
    front[..., 3] = np.minimum(front[..., 3], feet[..., 3])
    art['feet'] = Image.fromarray(front, 'RGBA')
    for n in ('happy', 'think', 'front', 'calm'):
        art[n] = close_hem(art[n])
    for n in range(len(RANKS)):
        b, f = tint(art['body'], n), tint(art['feet'], n)
        save(b, f'mascot-body-{n}', 500)
        save(f, f'mascot-feet-{n}', 500)
        save(with_shadow(tint(art['happy'], n)), f'mascot-happy-{n}', 480)
        mini = f.copy()
        mini.alpha_composite(b)
        save(mini, f'mascot-{n}-s', 130)
    # poses sueltas, en su crema original
    for n in ('think', 'front', 'calm', 'side'):
        save(with_shadow(art[n]), f'mascot-{n}', art[n].height)
