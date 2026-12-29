// @vitest-environment node
import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { seeded } from '@/core/lessons/random';
import {
  controlQuestion,
  applyGroup,
  finishSweep,
  groupsOf,
  levelTerms,
  startSweep,
  sweepPending,
  sweepPendingLevels,
} from '@/core/sweep';
import { LingoDB } from '@/db';
import { languages } from '@/languages';

/** el repaso rápido al saltar un nivel, en todos los idiomas */
describe.each(languages.map((l) => [l.id, l] as const))('repaso rápido: %s', (id, lang) => {
  it('cada nivel tiene palabras y sus controles traen cuatro significados distintos', async () => {
    const content = await lang.loadContent();
    for (const level of lang.levels) {
      const pool = levelTerms(content, level.id);
      expect(pool.length, level.id).toBeGreaterThan(100);
      pool.forEach((t, i) => {
        if (i % 9) return;
        const q = controlQuestion(t, pool, seeded(i + 1));
        expect(new Set(q.options).size, `${level.id} ${t.term}`).toBe(4);
        expect(q.options[q.answer]).toBe(t.meaning.es);
      });
    }
  }, 60_000);

  it('en otro dispositivo se deduce qué nivel quedó sin repasar, y deja de avisar al terminarlo', async () => {
    const content = await lang.loadContent();
    const db = new LingoDB(`sweep-otro-${id}`);
    const [first, second] = lang.levels.map((l) => l.id);
    expect(await sweepPendingLevels(id, content, db)).toEqual([]);
    const lessons = content.units.filter((u) => u.level === first).flatMap((u) => u.lessons);
    await db.lessonProgress.bulkPut(
      lessons.map((l) => ({ lessonId: l.id, langId: id, status: 'completed' as const, bestScore: 0, completedAt: 1 })),
    );
    expect(await sweepPendingLevels(id, content, db)).toEqual([first]);
    // las palabras llegan al mazo (por la cuenta) y el aviso se va solo
    const all = (await sweepPending(id, content, first, db)).map((t) => t.id);
    for (const g of groupsOf(all, 400))
      await applyGroup(id, first, { known: g, unknown: [], failed: [], controls: [] }, content, new Date(), db);
    await finishSweep(id, first, db);
    expect(await sweepPendingLevels(id, content, db)).toEqual([]);
    await startSweep(id, second, db);
    expect(await sweepPendingLevels(id, content, db)).toEqual([second]);
  }, 60_000);
});
