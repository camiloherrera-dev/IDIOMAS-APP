import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { buildContent } from '@/core/content/build';
import { seeded } from '@/core/lessons/random';
import { State, buildReviewQueue } from '@/core/srs';
import {
  SWEEP_GROUP,
  applyGroup,
  controlQuestion,
  getSweep,
  groupsOf,
  levelTerms,
  pickControls,
  startSweep,
  sweepPending,
  sweepPendingLevels,
  sweepWarning,
} from '@/core/sweep';
import type { LanguageContent } from '@/core/types';
import { LingoDB } from '@/db';

let content: LanguageContent;
let db: LingoDB;
let n = 0;

beforeAll(async () => {
  content = await buildContent({
    units: import.meta.glob('./content/units/*.json', { import: 'default' }),
    vocab: import.meta.glob('./content/vocab/*.json', { import: 'default' }),
    grammar: import.meta.glob<string>('./content/grammar/*.md', { query: '?raw', import: 'default' }),
    exams: import.meta.glob('./content/exams/*.json', { import: 'default' }),
  });
});
beforeEach(() => {
  db = new LingoDB(`sweep-${n++}`);
});

describe('repaso rápido tras saltar un nivel', () => {
  it('toma las palabras del nivel, sin repetir, y las parte en grupos de 20', () => {
    const terms = levelTerms(content, 'B1');
    expect(terms.length).toBeGreaterThan(500);
    expect(new Set(terms.map((t) => t.id)).size).toBe(terms.length);
    expect(terms.every((t) => t.id.startsWith('en-b1-'))).toBe(true);
    const groups = groupsOf(terms);
    expect(groups.slice(0, -1).every((g) => g.length === SWEEP_GROUP)).toBe(true);
    expect(groups.flat()).toHaveLength(terms.length);
  });

  it('comprueba una de cada cinco sabidas, y ninguna si hay muy pocas', () => {
    const ids = Array.from({ length: 20 }, (_, i) => i);
    expect(pickControls(ids, seeded(1))).toHaveLength(4);
    expect(pickControls(ids.slice(0, 10), seeded(1))).toHaveLength(2);
    expect(pickControls(ids.slice(0, 3), seeded(1))).toHaveLength(1);
    expect(pickControls(ids.slice(0, 2), seeded(1))).toHaveLength(0);
    // sin repetir
    expect(new Set(pickControls(ids, seeded(2))).size).toBe(4);
  });

  it('la pregunta de control tiene cuatro significados distintos y una sola respuesta', () => {
    const pool = levelTerms(content, 'A2');
    for (const t of pool.slice(0, 120)) {
      const q = controlQuestion(t, pool, seeded(7));
      expect(q.options).toHaveLength(4);
      expect(new Set(q.options).size).toBe(4);
      expect(q.options[q.answer]).toBe(t.meaning.es);
    }
  });

  it('las sabidas entran como aprendidas, las demás como nuevas y las falladas como nuevas', async () => {
    const [g] = groupsOf(levelTerms(content, 'A2'));
    const ids = g.map((t) => t.id);
    const known = ids.slice(0, 12);
    const unknown = ids.slice(12);
    const failed = [known[0]];
    await startSweep('en', 'A2', db);
    const rec = await applyGroup(
      'en',
      'A2',
      { known, unknown, failed, controls: [known[0], known[1]] },
      content,
      new Date(2026, 11, 1, 9),
      db,
    );
    expect(rec).toMatchObject({ known: 11, unknown: 9, controls: 2, failed: 1 });
    const rows = await db.cards.toArray();
    const by = new Map(rows.map((r) => [r.termId, r.state]));
    expect(by.get(known[1])).toBe(State.Review);
    expect(by.get(known[0])).toBe(State.New);
    expect(unknown.every((id) => by.get(id) === State.New)).toBe(true);
    expect(rows).toHaveLength(20);
    // lo nuevo respeta el límite diario: no inunda el día
    const q = await buildReviewQueue('en', { reviewCap: 50, newPerDay: 5, seen: 0 }, new Date(2026, 11, 1, 9), db);
    expect(q.length).toBeLessThanOrEqual(5);
  });

  it('se puede dejar y retomar: lo guardado ya no vuelve a salir', async () => {
    const all = levelTerms(content, 'A1');
    const [g1] = groupsOf(all);
    await applyGroup('en', 'A1', { known: g1.map((t) => t.id), unknown: [], failed: [], controls: [] }, content, new Date(), db);
    const rest = await sweepPending('en', content, 'A1', db);
    expect(rest).toHaveLength(all.length - g1.length);
    expect(rest.some((t) => g1.some((x) => x.id === t.id))).toBe(false);
  });

  it('avisa solo con suficientes controles y más de un 20 % de fallas', () => {
    expect(sweepWarning({ controls: 4, failed: 4 })).toBe(false);
    expect(sweepWarning({ controls: 10, failed: 2 })).toBe(false);
    expect(sweepWarning({ controls: 10, failed: 3 })).toBe(true);
    expect(sweepWarning({ controls: 5, failed: 2 })).toBe(true);
  });

  it('el nivel queda pendiente hasta que se termina y no se pisa un repaso empezado', async () => {
    await startSweep('en', 'B1', db);
    expect(await sweepPendingLevels('en', undefined, db)).toEqual(['B1']);
    const [g] = groupsOf(levelTerms(content, 'B1'));
    await applyGroup('en', 'B1', { known: g.map((t) => t.id), unknown: [], failed: [], controls: [] }, content, new Date(), db);
    await startSweep('en', 'B1', db);
    expect((await getSweep('en', 'B1', db))?.known).toBe(g.length);
    expect(await sweepPendingLevels('zh', undefined, db)).toEqual([]);
  });
});
