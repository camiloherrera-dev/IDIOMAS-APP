import { beforeEach, describe, expect, it } from 'vitest';
import type { LanguageContent } from '@/core/types';
import { LingoDB } from '@/db';
import { mergeSnapshots } from '@/db/sync/merge';
import zh from '@/languages/zh/language.config';
import { ascend } from './actions';
import { checkClassUp, classMarkId, classUpDecision } from './classUp';
import { dayKey } from './index';

// sin lecciones la base del nivel es 0: los umbrales de clase quedan en 0, 10, 20, 30… XP
const content = { units: [] } as unknown as LanguageContent;

let db: LingoDB;
let n = 0;
beforeEach(() => {
  db = new LingoDB(`clase-${n++}`);
});

async function setXp(xp: number, date = dayKey(new Date())) {
  await db.dailyStats.put({ key: `${date}:zh`, date, langId: 'zh', xp, ms: 0, reviews: 0, answered: 0, correct: 0 });
}

describe('cuándo se celebra una clase nueva', () => {
  it('decide con la última clase celebrada', () => {
    expect(classUpDecision({ rank: 1, cls: 3 }, 2, true)).toEqual({ show: true, from: 2, write: true });
    expect(classUpDecision({ rank: 1, cls: 2 }, 2, true)).toEqual({ show: false, from: 2, write: false });
    // sin marca en un rango ascendido (la función ya estaba activa): se parte de Aprendiz
    expect(classUpDecision({ rank: 2, cls: 1 }, undefined, true)).toEqual({ show: true, from: 0, write: true });
    // primera vez que corre (p. ej. tras actualizar la app): se anota la clase actual sin celebrar
    expect(classUpDecision({ rank: 1, cls: 4 }, undefined, false)).toEqual({ show: false, from: 4, write: true });
  });

  it('sube de clase una vez y no lo repite', async () => {
    await setXp(5);
    expect(await checkClassUp(zh, content, db)).toBeUndefined();
    expect((await db.achievements.get(classMarkId('zh', 0)))?.cls).toBe(0);

    await setXp(25);
    expect(await checkClassUp(zh, content, db)).toEqual({ langId: 'zh', rank: 0, cls: 2, from: 0 });
    expect((await db.achievements.get(classMarkId('zh', 0)))?.cls).toBe(2);
    expect(await checkClassUp(zh, content, db)).toBeUndefined();

    await setXp(31);
    expect(await checkClassUp(zh, content, db)).toEqual({ langId: 'zh', rank: 0, cls: 3, from: 2 });
  });

  it('no celebra al ascender de rango aunque el XP del día ya dé clase en el rango nuevo', async () => {
    await setXp(5);
    await checkClassUp(zh, content, db);
    await setXp(25);
    await ascend('zh', 1, db, 2);
    // lo que hace la pantalla de ascenso: anotar la clase del rango nuevo sin animación
    expect(await checkClassUp(zh, content, db, { silent: true })).toBeUndefined();
    expect(await checkClassUp(zh, content, db)).toBeUndefined();
    // la siguiente clase del rango nuevo sí se celebra
    await setXp(32);
    expect(await checkClassUp(zh, content, db)).toEqual({ langId: 'zh', rank: 1, cls: 3, from: 2 });
  });

  it('en otro dispositivo gana la clase celebrada más alta', () => {
    const snap = (cls: number, at: number) => ({
      v: 1,
      deleted: [],
      tables: {
        profile: [],
        cards: [],
        reviewLogs: [],
        lessonProgress: [],
        customTerms: [],
        dailyStats: [],
        achievements: [{ id: classMarkId('zh', 1), unlockedAt: at, cls }],
      },
    });
    const merged = mergeSnapshots(snap(1, 100) as never, snap(3, 200) as never);
    expect(merged.tables.achievements[0].cls).toBe(3);
  });
});
