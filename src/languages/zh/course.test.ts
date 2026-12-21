import { beforeAll, describe, expect, it } from 'vitest';
import { buildContent } from '@/core/content/build';
import { buildExam, hasFormatSim } from '@/core/exams';
import { CORE_PLUGINS } from '@/core/exercises';
import {
  buildLessonSession,
  buildLevelTest,
  buildSkillSession,
  flattenLessons,
  isUnlocked,
  lessonsForSkill,
  nextLesson,
  readingsOf,
  termMap,
  termsOfLevel,
} from '@/core/lessons';
import { readingTokens } from '@/core/exercises/Reading';
import { seeded } from '@/core/lessons/random';
import { parseSentence } from '@/core/lessons/sentences';
import type { LanguageContent } from '@/core/types';
import zh from './language.config';

let content: LanguageContent;
const plugins = new Map([...CORE_PLUGINS, ...(zh.exercises ?? [])].map((p) => [p.type, p]));

beforeAll(async () => {
  content = await buildContent({
    units: import.meta.glob('./content/units/*.json', { import: 'default' }),
    vocab: import.meta.glob('./content/vocab/*.json', { import: 'default' }),
    grammar: import.meta.glob<string>('./content/grammar/*.md', { query: '?raw', import: 'default' }),
    legacy: () => import('./content/legacy.json').then((m) => m.default),
    legacyLessons: () => import('./content/legacy-lessons.json').then((m) => m.default),
  });
});

describe('curso de chino', () => {
  for (const lv of [4, 5]) {
    it(`los exámenes de escucha de HSK ${lv}: una sola escucha, pregunta a la vista y repartidos tras el primer tercio`, () => {
      const exams = flattenLessons(content).filter((r) => new RegExp(`^zh-h${lv}-x\\d+$`).test(r.lesson.id));
      expect(exams).toHaveLength(4);
      const units = content.units.filter((u) => u.level === `HSK${lv}`);
      exams.forEach((r) => {
        expect(r.lesson.kind).toBe('listening');
        expect(r.lesson.exercises).toHaveLength(6);
        r.lesson.exercises.forEach((e) => {
          expect(e.type).toBe('dialogue');
          expect(e.maxPlays).toBe(1);
          expect(e.questionFirst).toBe(true);
          expect((e.options as string[]).length).toBe(3);
        });
        expect(units.findIndex((u) => u.id === r.lesson.unit)).toBeGreaterThanOrEqual(Math.floor(units.length / 3));
      });
    });

    it(`los exámenes de lectura y escritura de HSK ${lv}: respuestas válidas y repartidos`, () => {
      const rs = flattenLessons(content).filter((r) => new RegExp(`^zh-h${lv}-xr\\d+$`).test(r.lesson.id));
      const ws = flattenLessons(content).filter((r) => new RegExp(`^zh-h${lv}-xw\\d+$`).test(r.lesson.id));
      expect(rs).toHaveLength(3);
      expect(ws).toHaveLength(2);
      rs.forEach((r) => {
        const types = r.lesson.exercises.map((e) => e.type);
        expect(types.filter((x) => x === 'cloze-box')).toHaveLength(2);
        expect(types.filter((x) => x === 'word-order')).toHaveLength(lv === 5 ? 2 : 0);
        r.lesson.exercises
          .filter((e) => e.type === 'cloze-box')
          .forEach((e) => {
            const p = plugins.get('cloze-box')!;
            expect(p.check(e, e.answers, {} as never).correct).toBe(true);
            expect(p.check(e, [...(e.answers as number[])].reverse(), {} as never).correct).toBe(
              (e.answers as number[]).length === 1,
            );
          });
      });
      ws.forEach((r) => {
        expect(r.lesson.exercises).toHaveLength(6);
        expect(r.lesson.exercises.every((e) => e.type === 'compose')).toBe(true);
        expect((r.lesson.exercises[5] as unknown as { minChars: number }).minChars).toBe(80);
      });
    });

    it(`el simulacro de HSK ${lv} sigue el formato del examen: escucha, cloze y comprensión`, () => {
      expect(hasFormatSim(content, `HSK${lv}`)).toBe(true);
      expect(hasFormatSim(content, 'HSK3')).toBe(false);
      const plan = buildExam(content, `HSK${lv}`, zh, { mode: 'sim', rand: seeded(5) })!;
      expect(plan.parts.map((p) => p.id)).toEqual(
        lv === 5 ? ['escucha', 'lectura1', 'orden', 'lectura2'] : ['escucha', 'lectura1', 'lectura2'],
      );
      const count = (id: string) => Object.values(plan.questions).filter((q) => q.part === id).length;
      expect(count('escucha')).toBe(24);
      expect(count('lectura1')).toBe(6);
      expect(count('lectura2')).toBeGreaterThan(5);
      expect(count('orden')).toBe(lv === 5 ? 4 : 0);
      expect(buildExam(content, `HSK${lv}`, zh, { mode: 'test' })).toBeNull();
    });

    it(`los exámenes orales de HSK ${lv}: 3 lecciones de leer y responder en voz alta`, () => {
      const os = flattenLessons(content).filter((r) => new RegExp(`^zh-h${lv}-xo\\d+$`).test(r.lesson.id));
      expect(os).toHaveLength(3);
      const p = plugins.get('speak-record')!;
      os.forEach((r) => {
        expect(r.lesson.exercises.map((e) => e.mode)).toEqual(['read', 'read', 'read', 'answer', 'answer']);
        r.lesson.exercises.forEach((e) => {
          expect(p.check(e, 'ok', {} as never).correct).toBe(true);
          expect(p.check(e, 'again', {} as never).correct).toBe(false);
        });
      });
    });
  }

  it('cubre las listas oficiales HSK 1 a 5', () => {
    const sizes = ['HSK1', 'HSK2', 'HSK3', 'HSK4', 'HSK5'].map((lv) => termsOfLevel(content, lv).length);
    expect(sizes[0]).toBeGreaterThanOrEqual(300);
    expect(sizes[1]).toBeGreaterThanOrEqual(200);
    expect(sizes[2]).toBeGreaterThanOrEqual(500);
    expect(sizes[3]).toBeGreaterThanOrEqual(1000);
    expect(sizes[4]).toBeGreaterThanOrEqual(1500);
  });

  it('HSK 5: toda lección de vocabulario tiene al menos 2 frases', () => {
    const lessons = content.units
      .flatMap((u) => u.lessons)
      .filter((l) => l.level === 'HSK5' && l.kind === 'vocab' && l.vocab.length > 0);
    expect(lessons.length).toBeGreaterThan(150);
    for (const l of lessons) expect(l.sentences?.length ?? 0, l.id).toBeGreaterThanOrEqual(2);
  });

  it('cada palabra de las listas se enseña en alguna lección', () => {
    const taught = new Set(content.units.flatMap((u) => u.lessons.flatMap((l) => l.vocab)));
    const missing = content.vocab.filter((t) => /^zh-w-/.test(t.id) && !taught.has(t.id));
    expect(missing.map((t) => t.term)).toEqual([]);
  });

  it('todas las lecciones generan una sesión válida', () => {
    const empty: string[] = [];
    for (const ref of flattenLessons(content)) {
      const items = buildLessonSession(ref.lesson, content, { introduce: true, lang: zh, rand: seeded(3) });
      const exercises = items.filter((i) => i.kind === 'exercise');
      // una lectura son sus preguntas y la tarea de escritura
      if (exercises.length < (/-x[rw]\d+$/.test(ref.lesson.id) ? 2 : ref.lesson.kind === 'reading' ? 3 : 4))
        empty.push(`${ref.lesson.id} (${exercises.length})`);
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

  it('las frases marcan palabras que existen', () => {
    const words = new Set(content.vocab.map((t) => t.term));
    const bad: string[] = [];
    for (const { lesson } of flattenLessons(content)) {
      if (lesson.kind !== 'vocab') continue;
      for (const s of lesson.sentences)
        for (const tok of parseSentence(s)) if (tok.focus && !words.has(tok.word)) bad.push(`${lesson.id}: ${tok.word}`);
    }
    expect(bad).toEqual([]);
  });

  it('los ids antiguos siguen resolviendo a un término', () => {
    const map = termMap(content);
    for (const old of Object.keys(content.legacy ?? {})) expect(map.get(old), old).toBeDefined();
  });

  it('cada nivel empieza desbloqueado y el resto sigue el orden', () => {
    const all = flattenLessons(content);
    const none = new Set<string>();
    // la unidad 0 (repaso de gramática) es opcional: está abierta y no bloquea la primera lección del nivel
    const repaso = all.filter((r) => r.lesson.level === 'HSK3' && r.lesson.optional);
    expect(repaso).toHaveLength(2);
    repaso.forEach((r) => expect(isUnlocked(r, all, none)).toBe(true));
    const firstOfH3 = all.find((r) => r.lesson.level === 'HSK3' && !r.lesson.optional)!;
    const secondOfH3 = all[all.indexOf(firstOfH3) + 1];
    expect(isUnlocked(firstOfH3, all, none)).toBe(true);
    expect(isUnlocked(secondOfH3, all, none)).toBe(false);
    expect(isUnlocked(secondOfH3, all, new Set([firstOfH3.lesson.id]))).toBe(true);
    // tras completar una lección de HSK 3, la siguiente sugerida continúa ahí y no vuelve a HSK 1
    expect(nextLesson(content, new Set([firstOfH3.lesson.id]), firstOfH3.lesson.id)?.lesson.id).toBe(secondOfH3.lesson.id);
    expect(nextLesson(content, none)?.lesson.level).toBe('HSK1');
  });

  it('la prueba de nivel y el refuerzo de un punto débil tienen ejercicios', () => {
    const test = buildLevelTest(content, 'HSK2', zh, seeded(1));
    expect(test.filter((i) => i.kind === 'section').map((i) => (i.kind === 'section' ? i.title : ''))).toEqual([
      'Escucha',
      'Lectura',
      'Escritura',
    ]);
    const n = test.filter((i) => i.kind === 'exercise').length;
    expect(n).toBeGreaterThanOrEqual(18);
    expect(n).toBeLessThanOrEqual(26);
    expect(test.some((i) => i.kind === 'exercise' && i.data.type === 'reading')).toBe(true);
    expect(test.some((i) => i.kind === 'exercise' && i.data.type === 'dialogue')).toBe(true);
    for (const skill of ['conectores-cambio', 'ba-oracion', 'numeros-escucha', 'cortesia-respuestas']) {
      expect(lessonsForSkill(content, skill).length, skill).toBeGreaterThan(0);
      expect(buildSkillSession(content, skill, zh, 10, seeded(2)).length, skill).toBeGreaterThanOrEqual(6);
    }
  });

  it('las lecciones de gramática apuntan a una guía existente', () => {
    const guides = new Set(content.guides.map((g) => g.id));
    for (const { lesson } of flattenLessons(content)) {
      if (lesson.intro) expect(guides.has(lesson.intro), lesson.id).toBe(true);
      if (lesson.skill) expect(guides.has(lesson.skill), `${lesson.id}: ${lesson.skill}`).toBe(true);
    }
  });
});

describe('lecturas, escritura y lecciones estables', () => {
  it('hay lecturas en los cinco niveles y desde HSK 3 llevan límite de tiempo', () => {
    for (const level of ['HSK1', 'HSK2', 'HSK3', 'HSK4', 'HSK5']) {
      const sets = readingsOf(content, level);
      expect(sets.length, level).toBeGreaterThanOrEqual(6);
      for (const set of sets) {
        const qs = set.exercises.filter((e) => e.type === 'reading');
        expect(qs.length, set.id).toBeGreaterThanOrEqual(2);
        expect(
          qs.every((q) => Boolean(q.seconds) === (level === 'HSK3' || level === 'HSK4' || level === 'HSK5')),
          `${set.id}: tiempo`,
        ).toBe(true);
        expect(set.exercises.filter((e) => e.type === 'compose').length, set.id).toBe(1);
      }
    }
  });

  it('el pinyin de las lecturas va alineado palabra por palabra', () => {
    for (const set of readingsOf(content, 'HSK1')) {
      const data = set.exercises.find((e) => e.type === 'reading') as unknown as { text: string; py: string };
      for (const line of readingTokens(data)) expect(line.every((t) => !t.word || t.py)).toBe(true);
      expect(data.text.split(' ').length).toBe(data.py.split(' ').length);
    }
  });

  it('los ids antiguos de lecciones apuntan a lecciones que existen', () => {
    const ids = new Set(flattenLessons(content).map((r) => r.lesson.id));
    const map = content.legacyLessons ?? {};
    expect(Object.keys(map).length).toBeGreaterThan(100);
    expect(Object.values(map).filter((id) => !ids.has(id))).toEqual([]);
    expect(new Set(ids).size).toBe(flattenLessons(content).length);
  });

  it('la gramática oficial de HSK 1 a 3 que faltaba ya tiene lección', () => {
    const level = new Map(flattenLessons(content).map((r) => [r.lesson.skill, r.lesson.level]));
    expect(level.get('zhengzai-accion')).toBe('HSK1');
    expect(level.get('posicion-you')).toBe('HSK1');
    expect(level.get('resultado-basico')).toBe('HSK2');
    expect(level.get('shi-de')).toBe('HSK2');
    expect(level.get('duracion-veces')).toBe('HSK2');
    expect(level.get('direccion-compuesta')).toBe('HSK2');
    expect(level.get('direccion-figurada')).toBe('HSK3');
    expect(level.get('interrogativos-indefinidos')).toBe('HSK3');
  });
});
