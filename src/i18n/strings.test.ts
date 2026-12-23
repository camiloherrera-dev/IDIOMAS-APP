import { describe, expect, it } from 'vitest';
import { render, STRINGS } from './strings';

/** misiones y pantallas que solo existen en chino */
const ONLY_ZH = [
  'Escribe 5 caracteres con el orden de trazos',
  'Acierta en el entrenador de tonos 10 veces',
  'Álbum de caracteres',
];
const holes = (s: string) => [...s.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort();

describe('modo inmersión', () => {
  it('cada texto está en los cinco idiomas y conserva sus huecos', () => {
    for (const [k, t] of Object.entries(STRINGS)) {
      if (ONLY_ZH.includes(k)) continue;
      const all = { zh: t.zh?.[0], pinyin: t.zh?.[1], de: t.de, pt: t.pt, en: t.en, fr: t.fr };
      for (const [lang, text] of Object.entries(all)) {
        expect(text, `${k} (${lang})`).toBeTruthy();
        expect(holes(text!), `${k} (${lang})`).toEqual(holes(k));
      }
    }
  });

  it('traduce al idioma que se estudia y, sin inmersión, deja el español', () => {
    expect(render('Repasar {n} tarjetas', 'en', { n: 5 }).text).toBe('Review 5 cards');
    expect(render('Repasar {n} tarjetas', 'fr', { n: 5 })).toMatchObject({ text: 'Réviser 5 cartes', translated: true });
    expect(render('Hoy', undefined)).toMatchObject({ text: 'Hoy', translated: false });
    expect(render('Álbum de caracteres', 'en').text).toBe('Álbum de caracteres');
  });
});
