import { describe, expect, it } from 'vitest';
import { CORE_PLUGINS } from '@/core/exercises';
import type { Lesson } from '@/core/schema';
import type { LanguagePack, Term } from '@/core/types';
import { buildPracticeSession, isUnlocked, onePerSkill, shuffleChoices, type LessonRef } from './index';
import { seeded } from './random';

const lang = {
  id: 'pt',
  wordSeparator: ' ',
  features: {},
  answerCheck: { diacritics: 'lenient', typoTolerance: true },
} as unknown as LanguagePack;
const term = (i: number): Term => ({
  id: `pt-a1-${i}`,
  term: `palavra${i}`,
  meaning: { es: `palabra${i}` },
  examples: [],
  tags: [],
});

describe('motor de lecciones', () => {
  it('barajar opciones conserva la respuesta correcta', () => {
    const data = { type: 'multiple-choice', prompt: 'x', options: ['a', 'b', 'c', 'd'], answer: 2 };
    for (let s = 0; s < 20; s++) {
      const out = shuffleChoices(data, seeded(s)) as typeof data;
      expect(out.options[out.answer]).toBe('c');
    }
  });

  it('sin 4 palabras no genera práctica', () => {
    expect(buildPracticeSession([term(1), term(2)], lang)).toEqual([]);
  });

  it('la práctica generada es válida para los esquemas del núcleo', () => {
    const items = buildPracticeSession(
      Array.from({ length: 8 }, (_, i) => term(i)),
      lang,
      10,
      seeded(7),
    );
    expect(items).toHaveLength(10);
    const plugins = new Map(CORE_PLUGINS.map((p) => [p.type, p]));
    for (const item of items) {
      if (item.kind !== 'exercise') continue;
      const plugin = plugins.get(item.data.type);
      expect(plugin, item.data.type).toBeDefined();
      expect(plugin!.schema.safeParse(item.data).success).toBe(true);
    }
    expect(new Set(items.map((i) => (i.kind === 'exercise' ? i.data.type : ''))).size).toBeGreaterThanOrEqual(4);
  });
});

describe('repaso de gramática', () => {
  it('elige una sola frase por punto y conserva las que no tienen punto', () => {
    const s = (text: string, skill?: string) => ({ text, tr: text, skill });
    const sentences = [s('a1', 'a'), s('a2', 'a'), s('a3', 'a'), s('b1', 'b'), s('b2', 'b'), s('suelta')];
    for (let seed = 0; seed < 20; seed++) {
      const out = onePerSkill(sentences, seeded(seed));
      expect(out).toHaveLength(3);
      expect(out.filter((x) => x.skill === 'a')).toHaveLength(1);
      expect(out.filter((x) => x.skill === 'b')).toHaveLength(1);
      expect(out.some((x) => x.text === 'suelta')).toBe(true);
    }
  });

  it('con otra semilla puede salir otra frase del mismo punto', () => {
    const sentences = Array.from({ length: 8 }, (_, i) => ({ text: `a${i}`, tr: 'x', skill: 'a' }));
    const seen = new Set(Array.from({ length: 30 }, (_, seed) => onePerSkill(sentences, seeded(seed))[0].text));
    expect(seen.size).toBeGreaterThan(1);
  });
});

describe('lecciones opcionales', () => {
  const lesson = (id: string, level: string, optional = false) =>
    ({ id, unit: 'u', title: id, level, kind: 'grammar', optional }) as unknown as Lesson;
  const refs = (ls: Lesson[]): LessonRef[] => ls.map((l, order) => ({ lesson: l, unitIndex: 0, lessonIndex: order, order }));

  it('el repaso está siempre abierto y no bloquea la primera lección del nivel', () => {
    const all = refs([
      lesson('h1-l1', 'H1'),
      lesson('h2-r1', 'H2', true),
      lesson('h2-r2', 'H2', true),
      lesson('h2-l1', 'H2'),
      lesson('h2-l2', 'H2'),
    ]);
    const done = new Set<string>();
    expect(all.map((r) => isUnlocked(r, all, done))).toEqual([true, true, true, true, false]);
    expect(isUnlocked(all[4], all, new Set(['h2-l1']))).toBe(true);
  });
});
