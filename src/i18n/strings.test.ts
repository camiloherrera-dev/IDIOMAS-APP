import { ACHIEVEMENTS } from '@/core/gamification';
import { describe, expect, it } from 'vitest';
import { MORE } from './more';
import { render, STRINGS } from './strings';

/** misiones y pantallas que solo existen en chino */
const ONLY_ZH = [
  'Escribe 5 caracteres con el orden de trazos',
  'Acierta en el entrenador de tonos 10 veces',
  'Álbum de caracteres',
];
const holes = (s: string) => [...s.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort();

const SOURCES = import.meta.glob<string>(['/src/**/*.tsx', '/src/core/**/*.ts', '!/src/**/*.test.*', '!/src/i18n/*'], {
  query: '?raw',
  import: 'default',
  eager: true,
});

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

  it('todo texto marcado para traducir está en el diccionario', () => {
    const missing: string[] = [];
    for (const [file, text] of Object.entries(SOURCES)) {
      for (const m of text.matchAll(/<Tx\s+k="([^"]+)"|\btr?\(\s*'([^']+)'/g)) {
        const k = m[1] ?? m[2];
        if (!STRINGS[k]) missing.push(`${file}: ${k}`);
      }
    }
    expect(missing).toEqual([]);
  });

  it('ninguna fila se repite y todas se usan en alguna pantalla', () => {
    const keys = MORE.map((r) => r[0]);
    expect(new Set(keys).size).toBe(keys.length);
    const code = Object.values(SOURCES).join('\n');
    expect(keys.filter((k) => !code.includes(k))).toEqual([]);
  });

  it('los logros tienen su nombre en los cinco idiomas', () => {
    for (const a of ACHIEVEMENTS)
      for (const l of ['zh', 'de', 'pt', 'en', 'fr']) expect(render(a.title, l).translated, a.title).toBe(true);
  });

  it('traduce al idioma que se estudia y, sin inmersión, deja el español', () => {
    expect(render('Repasar {n} tarjetas', 'en', { n: 5 }).text).toBe('Review 5 cards');
    expect(render('Repasar {n} tarjetas', 'fr', { n: 5 })).toMatchObject({ text: 'Réviser 5 cartes', translated: true });
    expect(render('Hoy', undefined)).toMatchObject({ text: 'Hoy', translated: false });
    expect(render('Álbum de caracteres', 'en').text).toBe('Álbum de caracteres');
  });
});
