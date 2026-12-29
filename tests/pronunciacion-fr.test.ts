/**
 * Unidad 0 de A1 del francés: pronunciación (sonidos y letras). Comprueba que va antes de «Bonjour !», que no cierra
 * nada, que en cada sesión se sortea qué palabra del par suena y que todas las palabras tienen el audio de
 * scripts/audio/gen_pares_fr.py (el mismo método para las dos de cada par).
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { clipKey } from '@/core/audio';
import { buildContent } from '@/core/content/build';
import { CORE_PLUGINS } from '@/core/exercises';
import { buildLessonSession, flattenLessons, isUnlocked } from '@/core/lessons';
import { seeded } from '@/core/lessons/random';
import type { LanguageContent } from '@/core/types';
import fr from '@/languages/fr/language.config';

let content: LanguageContent;
const plugins = new Map([...CORE_PLUGINS, ...(fr.exercises ?? [])].map((p) => [p.type, p]));
const manifest = JSON.parse(readFileSync('public/audio/fr/manifest.json', 'utf-8')) as Record<string, string>;
const parId = (key: string) => createHash('sha1').update(`v1:fr:${key}|par`).digest('hex').slice(0, 10);

beforeAll(async () => {
  content = await buildContent({
    units: import.meta.glob('../src/languages/fr/content/units/*.json', { import: 'default' }),
    vocab: import.meta.glob('../src/languages/fr/content/vocab/*.json', { import: 'default' }),
    grammar: import.meta.glob<string>('../src/languages/fr/content/grammar/*.md', { query: '?raw', import: 'default' }),
  });
});

const unit = () => content.units.find((u) => u.id === 'fr-a1-u00')!;

describe('francés: unidad de pronunciación', () => {
  it('va primero, sin jefe, con 7 lecciones con guía y un repaso de oído, todas opcionales', () => {
    expect(content.units[0].id).toBe('fr-a1-u00');
    const u = unit();
    expect(u.title).toBe('Pronunciación: sonidos y letras');
    expect(u.boss).toBe(false);
    expect(u.lessons.map((l) => l.intro ?? null)).toEqual([
      'pron-muettes',
      'pron-u-ou',
      'pron-e',
      'pron-nasales',
      'pron-consonnes',
      'pron-liaison',
      'pron-lettres',
      null,
    ]);
    for (const l of u.lessons) {
      expect(l.optional, l.id).toBe(true);
      if (l.intro) expect(content.guides.some((g) => g.id === l.intro)).toBe(true);
    }
    // la primera lección de «Bonjour !» sigue abierta aunque no se haga la unidad
    const all = flattenLessons(content);
    const first = all.find((r) => r.lesson.level === 'A1' && !r.lesson.optional)!;
    expect(first.lesson.unit).not.toBe('fr-a1-u00');
    expect(isUnlocked(first, all, new Set())).toBe(true);
  });

  it('cada lección da una sesión válida de 15 a 19 ejercicios', () => {
    for (const l of unit().lessons) {
      const items = buildLessonSession(l, content, { introduce: true, lang: fr, rand: seeded(1) }).filter(
        (i) => i.kind === 'exercise',
      );
      expect(items.length, l.id).toBeGreaterThanOrEqual(15);
      expect(items.length, l.id).toBeLessThanOrEqual(19);
      for (const item of items) {
        if (item.kind !== 'exercise') continue;
        const plugin = plugins.get(item.data.type)!;
        expect(plugin.schema.safeParse(item.data).success, `${l.id}: ${JSON.stringify(item.data)}`).toBe(true);
      }
    }
  });

  it('en cada sesión se sortea qué palabra del par suena, y la respuesta es la que suena', () => {
    const l = unit().lessons.find((x) => x.id === 'fr-a1-p8')!;
    const heard = new Map<string, Set<string>>();
    for (let seed = 1; seed <= 12; seed++) {
      for (const item of buildLessonSession(l, content, { introduce: false, lang: fr, rand: seeded(seed) })) {
        if (item.kind !== 'exercise' || item.data.type !== 'listen-choose') continue;
        const d = item.data as { options: string[]; compare: { text: string; tr: string }[]; answer: number; audioText: string };
        expect(d.options[d.answer]).toBe(d.audioText);
        expect(d.compare.map((w) => w.text).sort()).toEqual([...d.options].sort());
        const key = [...d.options].sort().join('/');
        heard.set(key, (heard.get(key) ?? new Set()).add(d.audioText));
      }
    }
    // en 12 sesiones cada par sonó con más de una de sus palabras
    for (const [pair, words] of heard) expect(words.size, pair).toBeGreaterThan(1);
  });

  it('el significado va con su palabra aunque se barajen las opciones', () => {
    const p2 = unit().lessons.find((x) => x.id === 'fr-a1-p2')!;
    const src = p2.exercises.find((e) => e.type === 'listen-choose' && (e.options as string[]).includes('dessus'))!;
    for (let seed = 1; seed <= 6; seed++) {
      const items = buildLessonSession(p2, content, { introduce: false, lang: fr, rand: seeded(seed) });
      const d = items.find(
        (i) => i.kind === 'exercise' && i.data.type === 'listen-choose' && (i.data.options as string[]).includes('dessus'),
      )!;
      if (d.kind !== 'exercise') continue;
      const means = Object.fromEntries((d.data.compare as { text: string; tr: string }[]).map((w) => [w.text, w.tr]));
      expect(means).toEqual({ dessus: 'encima', dessous: 'debajo' });
    }
    expect(src.options).toEqual(['dessus', 'dessous']);
  });

  it('los dictados son de una sola palabra o grupo y piden la escritura exacta', () => {
    for (const l of unit().lessons)
      for (const e of l.exercises.filter((x) => x.type === 'translate-write')) {
        expect(e.audioText, l.id).toBe((e.answers as string[])[0]);
        expect(e.exact).toBe(true);
      }
    const dic = plugins.get('translate-write')!;
    const ex = unit().lessons[2].exercises.find((e) => e.audioText === 'café')!;
    const ctx = { lang: fr } as Parameters<typeof dic.check>[2];
    expect(dic.check(ex, 'café', ctx).correct).toBe(true);
    expect(dic.check(ex, 'cafe', ctx).correct).toBe(false);
  });

  it('todas las palabras de la unidad tienen el audio de gen_pares_fr.py', () => {
    const missing: string[] = [];
    for (const l of unit().lessons)
      for (const e of l.exercises) {
        const texts =
          e.type === 'listen-choose' ? (e.options as string[]) : e.type === 'translate-write' ? [e.audioText as string] : [];
        for (const t of texts) if (manifest[clipKey(t, fr.locale)] !== parId(clipKey(t, fr.locale))) missing.push(t);
      }
    expect(missing).toEqual([]);
  });
});
