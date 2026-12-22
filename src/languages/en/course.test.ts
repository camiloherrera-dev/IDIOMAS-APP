import { beforeAll, describe, expect, it } from 'vitest';
import { buildContent } from '@/core/content/build';
import { CORE_PLUGINS } from '@/core/exercises';
import { buildLessonSession, flattenLessons, isUnlocked } from '@/core/lessons';
import { seeded } from '@/core/lessons/random';
import { parseSentence } from '@/core/lessons/sentences';
import type { LanguageContent } from '@/core/types';
import en from './language.config';

let content: LanguageContent;
const plugins = new Map([...CORE_PLUGINS, ...(en.exercises ?? [])].map((p) => [p.type, p]));

beforeAll(async () => {
  content = await buildContent({
    units: import.meta.glob('./content/units/*.json', { import: 'default' }),
    vocab: import.meta.glob('./content/vocab/*.json', { import: 'default' }),
    grammar: import.meta.glob<string>('./content/grammar/*.md', { query: '?raw', import: 'default' }),
    legacy: () => import('./content/legacy.json').then((m) => m.default),
    legacyLessons: () => import('./content/legacy-lessons.json').then((m) => m.default),
  });
});

describe('curso de inglés', () => {
  it('las unidades van en orden de nivel', () => {
    const order = en.levels.map((l) => l.id);
    const ranks = content.units.map((u) => order.indexOf(u.level));
    expect(ranks.every((r) => r >= 0)).toBe(true);
    expect([...ranks].sort((a, b) => a - b)).toEqual(ranks);
  });

  it('todas las lecciones generan una sesión válida', () => {
    const empty: string[] = [];
    for (const ref of flattenLessons(content)) {
      const items = buildLessonSession(ref.lesson, content, { introduce: true, lang: en, rand: seeded(3) });
      const exercises = items.filter((i) => i.kind === 'exercise');
      if (exercises.length < (ref.lesson.kind === 'reading' ? 2 : 4)) empty.push(`${ref.lesson.id} (${exercises.length})`);
      for (const item of exercises) {
        if (item.kind !== 'exercise') continue;
        const plugin = plugins.get(item.data.type);
        expect(plugin, `${ref.lesson.id}: ${item.data.type}`).toBeDefined();
        const r = plugin!.schema.safeParse(item.data);
        expect(r.success, `${ref.lesson.id}: ${JSON.stringify(item.data).slice(0, 200)}`).toBe(true);
        const d = item.data as { options?: string[]; answer?: number };
        if (Array.isArray(d.options) && typeof d.answer === 'number') {
          expect(d.answer, ref.lesson.id).toBeLessThan(d.options.length);
          expect(new Set(d.options).size, `${ref.lesson.id}: ${d.options.join('|')}`).toBe(d.options.length);
        }
      }
    }
    expect(empty).toEqual([]);
  });

  it('cada palabra se enseña en alguna lección y tiene id estable y nivel del curso', () => {
    const taught = new Set(content.units.flatMap((u) => u.lessons.flatMap((l) => l.vocab)));
    expect(content.vocab.filter((t) => !taught.has(t.id)).map((t) => t.term)).toEqual([]);
    const levels = new Set(en.levels.map((l) => l.id));
    expect(content.vocab.filter((t) => !t.level || !levels.has(t.level)).map((t) => t.term)).toEqual([]);
    const ids = content.vocab.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.filter((id) => !/^en-(a1|a2|b1|b2|c1|ex)-\d{4}$/.test(id))).toEqual([]);
  });

  it('los verbos irregulares muestran pasado y participio en la ficha', () => {
    const go = content.vocab.find((t) => t.term === 'go');
    expect(go).toBeDefined();
    const facts = en.wordGrammar?.(go!)?.facts ?? [];
    expect(facts).toContain('Pasado: went');
    expect(facts).toContain('Participio: gone');
  });

  it('las frases llevan palabra foco', () => {
    for (const { lesson } of flattenLessons(content))
      for (const s of lesson.sentences)
        expect(
          parseSentence(s).some((t) => t.focus),
          `${lesson.id}: ${s.text}`,
        ).toBe(true);
  });

  it('las guías enlazadas existen', () => {
    const guides = new Set(content.guides.map((g) => g.id));
    for (const { lesson } of flattenLessons(content)) {
      if (lesson.intro) expect(guides.has(lesson.intro), lesson.id).toBe(true);
      if (lesson.skill) expect(guides.has(lesson.skill), `${lesson.id}: ${lesson.skill}`).toBe(true);
    }
  });

  it.each(['A1', 'A2'])('%s tiene sus 14 unidades y ninguna lección de vocabulario está vacía', (level) => {
    const units = content.units.filter((u) => u.level === level && !u.id.endsWith('-u00'));
    expect(units).toHaveLength(14);
    for (const u of units)
      for (const l of u.lessons) if (l.kind === 'vocab') expect(l.vocab.length, l.id).toBeGreaterThanOrEqual(4);
  });

  it('B1: tiene sus 16 unidades, lecciones con 4 o más palabras y cada ficha trae definición y colocación', () => {
    const units = content.units.filter((u) => u.level === 'B1' && !u.id.endsWith('-u00'));
    expect(units).toHaveLength(16);
    for (const u of units)
      for (const l of u.lessons) if (l.kind === 'vocab') expect(l.vocab.length, l.id).toBeGreaterThanOrEqual(4);
    const b1 = content.vocab.filter((x) => x.level === 'B1');
    expect(b1.length).toBeGreaterThan(0);
    for (const t of b1) {
      expect(t.extra?.def, t.term).toBeTruthy();
      expect(t.extra?.collocation, t.term).toBeTruthy();
    }
    expect(content.vocab.find((x) => x.term === 'sensible')?.extra?.falseFriend).toBe(true);
  });

  it('B2: tiene sus 12 unidades, lecciones con 4 o más palabras y cada ficha trae definición y colocación', () => {
    const units = content.units.filter((u) => u.level === 'B2' && !u.id.endsWith('-u00'));
    expect(units).toHaveLength(12);
    for (const u of units)
      for (const l of u.lessons) if (l.kind === 'vocab') expect(l.vocab.length, l.id).toBeGreaterThanOrEqual(4);
    const b2 = content.vocab.filter((x) => x.level === 'B2');
    expect(b2.length).toBeGreaterThan(0);
    for (const t of b2) {
      expect(t.extra?.def, t.term).toBeTruthy();
      expect(t.extra?.collocation, t.term).toBeTruthy();
    }
  });

  it('C1: tiene sus unidades, lecciones con 4 o más palabras y cada ficha trae definición y colocación', () => {
    const units = content.units.filter((u) => u.level === 'C1');
    expect(units.length).toBeGreaterThanOrEqual(10);
    for (const u of units)
      for (const l of u.lessons) if (l.kind === 'vocab') expect(l.vocab.length, l.id).toBeGreaterThanOrEqual(4);
    const c1 = content.vocab.filter((x) => x.level === 'C1');
    expect(c1.length).toBeGreaterThan(300);
    for (const t of c1) {
      expect(t.extra?.def, t.term).toBeTruthy();
      expect(t.extra?.collocation, t.term).toBeTruthy();
    }
  });

  it.each([
    ['A2', ['A1']],
    ['B1', ['A1', 'A2']],
    ['B2', ['A1', 'A2', 'B1']],
    ['C1', ['A1', 'A2', 'B1', 'B2']],
  ])(
    '%s abre con la unidad 0: repaso opcional de la gramática de %j, una pregunta por punto y distinta cada vez',
    (level, before) => {
      const u0 = content.units.find((u) => u.id === `en-${level.toLowerCase()}-u00`)!;
      expect(u0, 'unidad 0').toBeDefined();
      expect(u0.boss).toBe(false);
      expect(content.units.filter((u) => u.level === level)[0]).toBe(u0);
      for (const prev of before)
        expect(
          u0.lessons.some((l) => l.title.includes(`: ${prev}`)),
          prev,
        ).toBe(true);
      const all = flattenLessons(content);
      for (const l of u0.lessons) {
        expect(l.optional, l.id).toBe(true);
        expect(l.sampleBySkill, l.id).toBe(true);
        expect(
          isUnlocked(
            all.find((r) => r.lesson.id === l.id)!,
            all,
            new Set(),
          ),
        ).toBe(true);
        const skills = new Set(l.sentences.map((x) => x.skill));
        expect(l.questions, l.id).toBe(skills.size);
        // cada punto aporta al menos 4 frases para que las sesiones no se repitan, y su guía existe
        for (const sk of skills) {
          expect(l.sentences.filter((x) => x.skill === sk).length, sk).toBeGreaterThanOrEqual(4);
          expect(
            content.guides.some((g) => g.id === sk),
            sk,
          ).toBe(true);
        }
        const a = buildLessonSession(l, content, { introduce: false, lang: en, rand: seeded(1) });
        const b = buildLessonSession(l, content, { introduce: false, lang: en, rand: seeded(2) });
        expect(a.length, l.id).toBe(l.questions);
        expect(a.map((i) => i.key).join()).not.toBe(b.map((i) => i.key).join());
      }
    },
  );

  it('A2: verbos frasales y falsos amigos quedan bien en la ficha', () => {
    const find = (t: string) => content.vocab.find((x) => x.term === t);
    expect(find('grow up')?.id).toMatch(/^en-a2-\d{4}$/);
    expect(find('take off')?.level).toBe('A2');
    expect(find('carpet')?.extra?.falseFriend).toBe(true);
    expect(find('exit')?.extra?.falseFriend).toBe(true);
  });
});
