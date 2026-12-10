import { describe, expect, it } from 'vitest';
import { CLASSES, RANKS, classOf, classThresholds, levelBase, title } from './ranks';

describe('rangos y clases', () => {
  it('los umbrales escalan con la base del nivel', () => {
    const t = classThresholds(10_000);
    expect(t).toEqual([0, 800, 2_200, 4_200, 6_500, 9_000, 12_500]);
    expect(classOf(0, t).cls.en).toBe('Beast');
    expect(classOf(4_200, t).cls.en).toBe('Devil');
    expect(classOf(5_000, t)).toMatchObject({ toNext: 1_500 });
    expect(classOf(1_000_000, t)).toMatchObject({ cls: { en: 'Titan' }, progress: 1, toNext: 0 });
  });

  it('solo con lecciones se llega a Terror; Titan pide extra', () => {
    // HSK 3 del curso: 136 lecciones, 2448 ejercicios
    const base = levelBase(136, 2448);
    const t = classThresholds(base);
    const lessonsOnly = 2448 * 11 + 136 * 25; // todo perfecto, sin repaso
    expect(classOf(lessonsOnly, t).cls.en).toBe('Tyrant');
    expect(classOf(base, t).cls.en).toBe('Terror');
    expect(classOf(base * 1.2, t).cls.en).toBe('Terror');
    expect(classOf(base * 1.26, t).cls.en).toBe('Titan');
  });

  it('el título junta rango y clase', () => {
    expect(title(3, 3)).toEqual({ en: 'Transcendent Devil', zh: '超凡魔鬼', py: 'chāofán móguǐ' });
    expect(title(0, 0).en).toBe('Sleeper Beast');
    expect(title(1, 6).en).toBe('Awakened Titan');
    expect(RANKS).toHaveLength(7);
    expect(CLASSES).toHaveLength(7);
  });
});

describe('ascenso', () => {
  it('guarda la clase con la que se asciende y no repite el ascenso', async () => {
    const { LingoDB } = await import('@/db');
    const { ascend } = await import('./actions');
    const database = new LingoDB(`ascend-${Math.random()}`);
    expect(await ascend('zh', 1, database, 4)).toBe(true);
    expect(await database.achievements.get('rank:zh:1')).toMatchObject({ cls: 4 });
    expect(await ascend('zh', 1, database, 6)).toBe(false);
    expect((await database.achievements.get('rank:zh:1'))?.cls).toBe(4);
    // sin clase (versiones anteriores): la fila no lleva el campo
    await ascend('zh', 2, database);
    expect(await database.achievements.get('rank:zh:2')).not.toHaveProperty('cls');
  });
});
