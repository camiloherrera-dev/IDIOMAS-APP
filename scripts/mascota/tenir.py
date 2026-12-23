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


def clean_legs(im, top):
    """quita el retazo claro entre las piernas y la sombra recortada del dibujo original"""
    a = np.array(im.convert('RGBA'))
    lab = oklab(a[..., :3].astype(float))
    region = np.zeros(a.shape[:2], bool)
    region[int(a.shape[0] * top) :] = True
    x = np.arange(a.shape[1]) / a.shape[1]
    middle = (x > 0.41) & (x < 0.59)
    pale = region & middle[None, :] & (lab[..., 0] > 0.6)
    shadow = region & (a[..., 3] < 200)
    a[..., 3] = np.where(pale | shadow, 0, a[..., 3])
    return Image.fromarray(a, 'RGBA')


def save(im, name, height, quality=86):
    w = round(im.width * height / im.height)
    im.resize((w, height), Image.LANCZOS).save(OUT / f'{name}.webp', 'WEBP', quality=quality, method=6)


if __name__ == '__main__':
    body = Image.open(ART / 'mascot-body.webp').convert('RGBA')
    feet = clean_legs(Image.open(ART / 'mascot-feet.webp'), 0.86)
    raw = clean_legs(Image.open(ART / 'mascot-happy.webp'), 0.865)
    for n in range(len(RANKS)):
        b, f, h = tint(body, n), tint(feet, n), tint(raw, n)
        save(b, f'mascot-body-{n}', 500)
        save(f, f'mascot-feet-{n}', 500)
        # la pose de celebración lleva su sombra dibujada
        sh = Image.new('RGBA', h.size, (0, 0, 0, 0))
        W, H = h.size
        ImageDraw.Draw(sh).ellipse((W * 0.24, H * 0.925, W * 0.76, H * 0.985), fill=(73, 58, 42, 75))
        sh = sh.filter(ImageFilter.GaussianBlur(3))
        sh.alpha_composite(h)
        save(sh, f'mascot-happy-{n}', 480)
        mini = f.copy()
        mini.alpha_composite(b)
        save(mini, f'mascot-{n}-s', 130)
