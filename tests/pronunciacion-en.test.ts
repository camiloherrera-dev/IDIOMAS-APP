import { existsSync, readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { getPlugin } from '@/core/exercises';
import { buildLessonSession, flattenLessons, isUnlocked } from '@/core/lessons';
import { seeded } from '@/core/lessons/random';
import type { ExerciseContext, ExerciseData, LanguageContent, Unit } from '@/core/types';
import en from '@/languages/en/language.config';

/** unidad 0 de A1: pronunciación (content-src/en/pronunciacion.txt) */
let content: LanguageContent;
let unit: Unit;
beforeAll(async () => {
  content = await en.loadContent();
  unit = content.units[0];
});

const exercises = (rand: () => number) =>
  unit.lessons.flatMap((l) =>
    buildLessonSession(l, content, { introduce: true, lang: en, rand }).flatMap((i) => (i.kind === 'exercise' ? [i.data] : [])),
  );
const ctx = { lang: en } as ExerciseContext;
const words = (d: ExerciseData) => (d.words as { text: string; tr: string }[]).map((w) => w.text);

describe('inglés: unidad de pronunciación', () => {
  it('abre A1, sin jefe, opcional y sin bloquear la primera lección', () => {
    expect(unit).toMatchObject({ id: 'en-a1-u00', level: 'A1', boss: false });
    expect(unit.lessons).toHaveLength(8);
    const all = flattenLessons(content);
    for (const ref of all.filter((r) => r.lesson.unit === unit.id)) expect(isUnlocked(ref, all, new Set())).toBe(true);
    expect(
      isUnlocked(
        all.find((r) => r.lesson.id === 'en-a1-hola-l1')!,
        all,
        new Set(),
      ),
    ).toBe(true);
  });

  it('siete lecciones con guía y un repaso, de 15 a 18 ejercicios', () => {
    const guides = unit.lessons.map((l) => l.intro);
    expect(new Set(guides.slice(0, 7)).size).toBe(7);
    expect(guides[7]).toBeUndefined();
    for (const l of unit.lessons) {
      expect(l.exercises.length, l.id).toBeGreaterThanOrEqual(15);
      expect(l.exercises.length, l.id).toBeLessThanOrEqual(18);
      if (l.intro) expect(content.guides.some((g) => g.id === l.intro)).toBe(true);
    }
  });

  it('en cada sesión se sortea cuál de las palabras suena', () => {
    const pick = (seed: number) =>
      exercises(seeded(seed))
        .filter((d) => d.type === 'sound-pair')
        .map((d) => d.answer as number);
    expect(pick(1)).not.toEqual(pick(2));
    for (const seed of [1, 2, 3]) {
      const share = pick(seed).filter((a) => a === 0).length / pick(seed).length;
      expect(share).toBeGreaterThan(0.25);
      expect(share).toBeLessThan(0.75);
    }
  });

  it('cada pareja se corrige por la palabra que sonó', () => {
    const plugin = getPlugin('sound-pair', en)!;
    for (const d of exercises(seeded(5)).filter((x) => x.type === 'sound-pair')) {
      const answer = d.answer as number;
      words(d).forEach((w, i) => {
        const res = plugin.check(d, i, ctx);
        expect(res.correct, w).toBe(i === answer);
        expect(res.solution).toBe(words(d)[answer]);
      });
    }
  });

  it('el dictado exige las tildes y nunca pide una palabra con un homófono', () => {
    const plugin = getPlugin('gap-write', en)!;
    const dictations = exercises(seeded(1)).filter((d) => d.type === 'gap-write');
    const homophones = [
      'right',
      'write',
      'two',
      'to',
      'too',
      'their',
      'there',
      'hour',
      'our',
      'know',
      'no',
      'see',
      'sea',
      'son',
      'sun',
      'one',
      'won',
      'by',
      'buy',
      'knight',
      'night',
      'wood',
      'would',
      'weak',
      'week',
    ];
    for (const d of dictations) {
      const [w] = d.answers as string[];
      expect(homophones).not.toContain(w);
      expect(plugin.check(d, w, ctx).correct).toBe(true);
      const bare = w.normalize('NFD').replace(/\p{M}/gu, '');
      if (bare !== w) expect(plugin.check(d, bare, ctx).correct, bare).toBe(false);
    }
  });

  it('en el dictado, las palabras con tilde no existen: el inglés se escribe sin acentos', () => {
    for (const d of exercises(seeded(1)).filter((x) => x.type === 'gap-write'))
      expect((d.answers as string[])[0]).toMatch(/^[a-z]+$/);
  });

  it('la sílaba fuerte: una sola en mayúsculas y la correcta es la de la guía', () => {
    const strong: Record<string, string> = {
      hotel: 'ho·TEL',
      police: 'po·LICE',
      banana: 'ba·NA·na',
      important: 'im·POR·tant',
      photographer: 'pho·TOG·ra·pher',
      economy: 'e·CON·o·my',
      education: 'ed·u·CA·tion',
      together: 'to·GETH·er',
    };
    const asked = exercises(seeded(1)).filter((x) => x.question === '¿Dónde va la fuerza?');
    expect(asked.length).toBeGreaterThanOrEqual(8);
    for (const d of asked) {
      const options = d.options as string[];
      const word = d.audioText as string;
      expect(options[d.answer as number], word).toBe(strong[word]);
      for (const o of options) {
        expect(o.replace(/·/g, '').toLowerCase(), word).toBe(word);
        expect(
          o.split('·').filter((sy) => sy !== sy.toLowerCase()),
          o,
        ).toHaveLength(1);
      }
    }
  });

  it('todo lo que suena tiene audio propio', () => {
    const clips = JSON.parse(readFileSync('public/audio/en/manifest.json', 'utf8')) as Record<string, string>;
    const spoken = exercises(seeded(1)).flatMap((d) =>
      d.type === 'sound-pair' ? words(d) : [d.audioText, d.reveal].filter((t): t is string => typeof t === 'string'),
    );
    const guides = unit.lessons.flatMap((l) => content.guides.filter((g) => g.id === l.intro));
    for (const g of guides)
      for (const block of g.body.matchAll(/```ejemplos\n([\s\S]*?)```/g))
        for (const line of block[1].trim().split('\n')) spoken.push(line.split('|')[0].trim());
    // las palabras de las parejas salen todas de gen_pares_en.py: así las dos suenan con el mismo método
    const pares = new Set(JSON.parse(readFileSync('scripts/audio/pares-en.json', 'utf8')) as string[]);
    for (const d of exercises(seeded(1)).filter((x) => x.type === 'sound-pair'))
      for (const w of words(d)) expect(pares.has(w), w).toBe(true);
    const missing = [...new Set(spoken)].filter((t) => !clips[t] || !existsSync(`public/audio/en/${clips[t]}.mp3`));
    expect(missing).toEqual([]);
  });
});
