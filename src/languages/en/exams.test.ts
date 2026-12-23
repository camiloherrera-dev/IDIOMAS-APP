import { beforeAll, describe, expect, it } from 'vitest';
import { buildContent } from '@/core/content/build';
import {
  buildExam,
  buildPlacementBlock,
  nextPlacementLevel,
  PLACEMENT_BLOCKS,
  PLACEMENT_ITEMS,
  PLACEMENT_START,
  placementEstimate,
  placementLevels,
  placementSkillLevels,
  scoreExam,
  type ExamPlan,
} from '@/core/exams';
import { CORE_PLUGINS } from '@/core/exercises';
import { seeded } from '@/core/lessons/random';
import type { LanguageContent } from '@/core/types';
import en from './language.config';

let content: LanguageContent;
const plugins = new Map([...CORE_PLUGINS, ...(en.exercises ?? [])].map((p) => [p.type, p]));
const ctx = () => ({ lang: en, content, prefs: { voiceRate: 1, sounds: false, showPinyin: false } });

beforeAll(async () => {
  content = await buildContent({
    units: import.meta.glob('./content/units/*.json', { import: 'default' }),
    vocab: import.meta.glob('./content/vocab/*.json', { import: 'default' }),
    grammar: import.meta.glob<string>('./content/grammar/*.md', { query: '?raw', import: 'default' }),
    exams: import.meta.glob('./content/exams/*.json', { import: 'default' }),
  });
});

const exercises = (plan: ExamPlan) => plan.items.flatMap((i) => (i.kind === 'exercise' ? [i] : []));
const levels = () => Object.keys(content.exams ?? {});

/** comprueba un ejercicio: formato válido, opciones distintas y que la respuesta marcada sea la única correcta */
function checkItem(item: { key: string; data: Record<string, unknown> & { type: string } }) {
  const plugin = plugins.get(item.data.type);
  expect(plugin, item.key).toBeDefined();
  const parsed = plugin!.schema.safeParse(item.data);
  expect(parsed.success, `${item.key}: ${JSON.stringify(item.data).slice(0, 200)}`).toBe(true);
  const d = item.data as { options?: string[]; answer?: number; answers?: string[] };
  if (Array.isArray(d.options) && typeof d.answer === 'number') {
    expect(new Set(d.options.map((o) => o.toLowerCase().trim())).size, `${item.key}: ${d.options.join(' | ')}`).toBe(
      d.options.length,
    );
    // con el corrector, solo la opción marcada da correcto
    const right = d.options.map((_, i) => plugin!.check(parsed.data, i, ctx()).correct);
    expect(right.filter(Boolean).length, item.key).toBe(1);
    expect(right[d.answer], item.key).toBe(true);
  }
  if (Array.isArray(d.answers)) {
    // la primera respuesta aceptada pasa el corrector
    expect(plugin!.check(parsed.data, d.answers[0], ctx()).correct, `${item.key}: ${d.answers[0]}`).toBe(true);
  }
}

describe('pruebas de nivel de inglés', () => {
  it('hay banco de A1 a C1', () => {
    expect(levels().sort()).toEqual(['A1', 'A2', 'B1', 'B2', 'C1']);
  });

  it('20 pruebas por nivel: ejercicios válidos, una sola respuesta correcta y las cinco partes', () => {
    for (const level of levels()) {
      for (let k = 0; k < 20; k++) {
        const plan = buildExam(content, level, en, { attempt: k, rand: seeded(100 + k) })!;
        expect(
          plan.parts.map((p) => p.id),
          level,
        ).toEqual(['vocab', 'grammar', 'reading', 'listening', 'writing']);
        const ex = exercises(plan);
        expect(ex.length, level).toBeGreaterThanOrEqual(level === 'A1' || level === 'A2' ? 42 : 48);
        for (const item of ex) checkItem(item);
        // al menos un tercio se responde escribiendo
        const written = ex.filter((i) => ['gap-write', 'translate-write', 'word-order'].includes(i.data.type)).length;
        expect(written / ex.length, level).toBeGreaterThanOrEqual(1 / 3);
      }
    }
  }, 60_000);

  it('el banco alcanza para cuatro intentos sin repetir preguntas del banco', () => {
    for (const level of levels()) {
      const seen = new Set<string>();
      for (let k = 0; k < 4; k++) {
        const plan = buildExam(content, level, en, { attempt: k, rand: seeded(7) })!;
        // las del banco se reconocen por el texto que muestran (las generadas del curso cambian solas)
        const fromBank = Object.values(plan.questions).filter((q) => ['grammar', 'reading'].includes(q.part));
        for (const q of fromBank) {
          const id = `${q.part}|${q.prompt}|${q.solution}`;
          expect(seen.has(id), `${level} intento ${k + 1}: ${q.prompt}`).toBe(false);
          seen.add(id);
        }
      }
    }
  });

  it('con 79 % no se aprueba; con 80 % y una parte bajo 65 % tampoco', () => {
    const plan = buildExam(content, 'B1', en, { rand: seeded(1) })!;
    const keys = Object.keys(plan.questions);
    // 79 %: falla una de cada cinco preguntas en todas las partes (y algo más), sin que ninguna parte baje del 65 %
    const n = Math.floor(keys.length * 0.79);
    const wrong = new Set(keys.filter((_, i) => i % 5 === 4));
    for (const k of keys) if (keys.length - wrong.size > n && !wrong.has(k) && plan.questions[k].part === 'vocab') wrong.add(k);
    const s79 = scoreExam(
      plan,
      keys.map((key) => ({ key, correct: !wrong.has(key) })),
    );
    expect(s79.total).toBeLessThan(0.8);
    expect(s79.weak).toEqual([]);
    expect(s79.passed).toBe(false);
    // todo bien menos la escucha entera: más de 80 % en total pero una parte en 0 %
    const noListening = keys.map((key) => ({ key, correct: plan.questions[key].part !== 'listening' }));
    const s = scoreExam(plan, noListening);
    expect(s.total).toBeGreaterThanOrEqual(0.8);
    expect(s.weak).toEqual(['listening']);
    expect(s.passed).toBe(false);
    // todo bien: aprueba
    expect(
      scoreExam(
        plan,
        keys.map((key) => ({ key, correct: true })),
      ).passed,
    ).toBe(true);
    // sin responder (se acabó el tiempo): cuenta como fallado
    expect(scoreExam(plan, []).total).toBe(0);
  });

  it('da la nota por habilidad: escucha, lectura, escritura, gramática y vocabulario', () => {
    const plan = buildExam(content, 'B1', en, { rand: seeded(1) })!;
    const keys = Object.keys(plan.questions);
    const s = scoreExam(
      plan,
      keys.map((key) => ({ key, correct: plan.questions[key].part !== 'listening' })),
    );
    expect(s.bySkill.map((r) => r.skill)).toEqual(['listening', 'reading', 'writing', 'grammar', 'vocab']);
    expect(s.bySkill.find((r) => r.skill === 'listening')!.pct).toBe(0);
    expect(s.bySkill.find((r) => r.skill === 'reading')!.pct).toBe(1);
    // cada pregunta cuenta una sola vez
    expect(s.bySkill.reduce((n, r) => n + r.total, 0)).toBe(keys.length);
    // en los simulacros también: las partes del examen se reparten entre las habilidades
    for (const level of levels()) {
      const sim = buildExam(content, level, en, { mode: 'sim', rand: seeded(3) })!;
      const skills = new Set(Object.values(sim.questions).map((q) => q.skill));
      expect(skills.has('listening'), level).toBe(true);
      expect(skills.has('reading'), level).toBe(true);
    }
  });

  it('la ubicación da un nivel por habilidad', () => {
    const lv = placementLevels(content);
    const block = buildPlacementBlock(content, 'B1', en, 1, seeded(9))!;
    const skills = new Set(Object.values(block.questions).map((q) => q.skill));
    for (const sk of ['listening', 'reading', 'grammar', 'vocab'] as const) expect(skills.has(sk), sk).toBe(true);
    const row = (skill: 'listening' | 'reading', pct: number) => ({ skill, label: skill, correct: pct * 4, total: 4, pct });
    const out = placementSkillLevels(lv, [
      { level: 'B1', bySkill: [row('listening', 0.75), row('reading', 0.25)] },
      { level: 'B2', bySkill: [row('listening', 0.5), row('reading', 0.5)] },
      { level: 'B1', bySkill: [row('listening', 1), row('reading', 0.5)] },
    ]);
    expect(out.find((r) => r.skill === 'listening')).toMatchObject({ level: 'B1', correct: 9, total: 12 });
    expect(out.find((r) => r.skill === 'reading')).toMatchObject({ level: null, below: 'B1' });
    // ubicaciones guardadas antes (sin habilidades): nada que mostrar
    expect(placementSkillLevels(lv, [{ level: 'B1' }])).toEqual([]);
  });

  it('los simulacros tienen la forma del examen de Cambridge del nivel', () => {
    const ids = (level: string) => buildExam(content, level, en, { mode: 'sim', rand: seeded(3) })!.parts.map((p) => p.id);
    expect(ids('A1')).toEqual(['notice', 'read', 'mc', 'open', 'write', 'listen']);
    expect(ids('A2')).toEqual(['notice', 'read', 'mc', 'open', 'write', 'listen']);
    expect(ids('B1')).toEqual(['notice', 'read', 'mc', 'open', 'write', 'listen']);
    expect(ids('B2')).toEqual(['mc', 'open', 'form', 'trans', 'read', 'listen']);
    expect(ids('C1')).toEqual(['mc', 'open', 'form', 'trans', 'read', 'listen']);
    for (const level of levels())
      for (let k = 0; k < 5; k++)
        for (const item of exercises(buildExam(content, level, en, { mode: 'sim', rand: seeded(50 + k) })!)) checkItem(item);
  }, 60_000);

  it('la prueba rota dictados y diálogos entre intentos y no pregunta expresiones con comodín', () => {
    const audio = (a: number) =>
      exercises(buildExam(content, 'B1', en, { attempt: a, rand: seeded(3) })!)
        .map((i) => i.data as { type: string; audioText?: string; prompt?: string; answers?: string[] })
        .filter((d) => d.type === 'gap-write' && d.audioText)
        .map((d) => d.audioText);
    const first = audio(0);
    expect(first.length).toBeGreaterThan(0);
    expect(audio(1).some((t) => first.includes(t))).toBe(false);
    for (const level of levels())
      for (let a = 0; a < 3; a++)
        for (const i of exercises(buildExam(content, level, en, { attempt: a, rand: seeded(a + 1) })!)) {
          const d = i.data as { type: string; answers?: string[]; direction?: string };
          if (d.type === 'translate-write' && d.direction === 'to-target')
            expect(d.answers!.join('|'), `${level}: ${i.key}`).not.toMatch(/\b(someone|something|one's)\b/);
        }
  });

  it('los bloques de la ubicación no repiten ítems en el mismo nivel', () => {
    for (const level of placementLevels(content)) {
      const keys = (b: number) =>
        exercises(buildPlacementBlock(content, level, en, b, seeded(b))!).map((i) => JSON.stringify(i.data).slice(0, 120));
      const [b1, b2] = [keys(1), keys(2)];
      expect(b1.filter((k) => b2.includes(k)).length, level).toBeLessThan(b1.length / 2);
    }
  });

  it('la ubicación sube, baja y estima el nivel con todos los bloques', () => {
    const lv = placementLevels(content);
    expect(lv).toEqual(['A1', 'A2', 'B1', 'B2', 'C1']);
    expect(nextPlacementLevel(lv, 'B1', 0.75)).toBe('B2');
    expect(nextPlacementLevel(lv, 'B1', 0.49)).toBe('A2');
    expect(nextPlacementLevel(lv, 'B1', 0.6)).toBe('B1');
    expect(nextPlacementLevel(lv, 'A1', 0.1)).toBe('A1');
    const est = (...p: [string, number][]) =>
      placementEstimate(
        lv,
        p.map(([level, score]) => ({ level, score })),
      );
    // dominar B1 y rozar B2: se empieza en B2
    expect(est(['B1', 0.85], ['B2', 0.6], ['B2', 0.65], ['B2', 0.6])).toEqual({ level: 'B2', top: false });
    // un buen bloque de B1 y uno justo de B2 no bastan para C1
    expect(est(['B1', 0.8], ['B2', 0.8]).level).toBe('B2');
    expect(est(['B1', 0.8], ['B2', 0.9], ['C1', 0.5]).level).toBe('C1');
    expect(est(['B1', 0.95]).level).toBe('B2');
    // dominar B2 y quedarse en el 40 % de C1: se empieza en C1, pero no es «C1 o más»
    expect(est(['B1', 0.9], ['B2', 0.85], ['C1', 0.4], ['C1', 0.45])).toEqual({ level: 'C1', top: false });
    // B2 a medias: se queda en B2 aunque haya visto C1
    expect(est(['B1', 0.9], ['B2', 0.55], ['B2', 0.6], ['B2', 0.55])).toEqual({ level: 'B2', top: false });
    expect(est(['B1', 0.9], ['B2', 0.85], ['C1', 0.6], ['C1', 0.6])).toEqual({ level: 'C1', top: false });
    // «C1 o más» pide dos bloques de C1 con 75 % o más de media
    expect(est(['B1', 0.9], ['B2', 0.9], ['C1', 0.85], ['C1', 0.8])).toEqual({ level: 'C1', top: true });
    expect(est(['B2', 0.9], ['C1', 0.9], ['B2', 0.9])).toEqual({ level: 'C1', top: false });
    // abajo
    expect(est(['B1', 0.3], ['A2', 0.3], ['A1', 0.4], ['A1', 0.35])).toEqual({ level: 'A1', top: false });
    expect(est(['B1', 0.3], ['A2', 0.8], ['B1', 0.4], ['A2', 0.7]).level).toBe('A2');
    // el último bloque no manda solo: uno malo después de tres buenos no hunde el resultado
    expect(est(['B1', 0.9], ['B2', 0.85], ['C1', 0.7], ['C1', 0.5]).level).toBe('C1');
    for (const level of lv) {
      const block = buildPlacementBlock(content, level, en, 1, seeded(9))!;
      const ex = exercises(block);
      expect(ex.length, level).toBe(PLACEMENT_ITEMS);
      // casi un tercio es audio y cada ítem lleva su habilidad
      const skills = Object.values(block.questions).map((q) => q.skill);
      expect(skills.every(Boolean), level).toBe(true);
      expect(skills.filter((x) => x === 'listening').length, level).toBe(4);
      expect(skills.filter((x) => x === 'vocab').length).toBe(3);
      expect(skills.filter((x) => x === 'reading').length).toBe(3);
      for (const item of ex) checkItem(item);
    }
  });

  it('la ubicación distingue un B2 de un C1 (simulación con un alumno que domina su nivel al 80 %)', () => {
    const lv = placementLevels(content);
    const p = (a: number, k: number) => 0.25 + 0.7 / (1 + Math.exp(-2.5 * (a - k + 0.5)));
    const rand = seeded(11);
    const run = (mastered: number) => {
      let i = lv.indexOf(PLACEMENT_START);
      const path: { level: string; score: number }[] = [];
      for (let b = 0; b < PLACEMENT_BLOCKS; b++) {
        let c = 0;
        for (let q = 0; q < PLACEMENT_ITEMS; q++) if (rand() < p(mastered, i)) c++;
        const score = c / PLACEMENT_ITEMS;
        path.push({ level: lv[i], score });
        i = lv.indexOf(nextPlacementLevel(lv, lv[i], score));
      }
      return placementEstimate(lv, path);
    };
    const hits = (mastered: number, want: (e: { level: string; top: boolean }) => boolean) =>
      Array.from({ length: 400 }, () => run(mastered)).filter(want).length / 400;
    // domina B2 (empezaría en C1) y domina C1 («C1 o más»): hay que separarlos
    expect(hits(3, (e) => e.level === 'C1' && !e.top)).toBeGreaterThan(0.65);
    expect(hits(4, (e) => e.level === 'C1' && e.top)).toBeGreaterThan(0.5);
    expect(hits(4, (e) => e.level === 'C1')).toBeGreaterThan(0.95);
    expect(hits(2, (e) => e.level === 'B2')).toBeGreaterThan(0.7);
    expect(hits(0, (e) => e.level === 'A2')).toBeGreaterThan(0.6);
  });
});
