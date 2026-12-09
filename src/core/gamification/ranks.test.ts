import { describe, expect, it } from 'vitest';
import { CLASSES, RANKS, classOf, title } from './ranks';

describe('rangos y clases', () => {
  it('la clase sube con el XP del rango', () => {
    expect(classOf(0).cls.en).toBe('Beast');
    expect(classOf(1_499).cls.en).toBe('Beast');
    expect(classOf(12_000).cls.en).toBe('Devil');
    expect(classOf(6_000)).toMatchObject({ toNext: 6_000 });
    expect(classOf(1_000_000)).toMatchObject({ cls: { en: 'Titan' }, progress: 1, toNext: 0 });
  });

  it('el título junta rango y clase', () => {
    expect(title(3, 3)).toEqual({ en: 'Transcendent Devil', zh: '超凡魔鬼', py: 'chāofán móguǐ' });
    expect(title(0, 0).en).toBe('Sleeper Beast');
    expect(title(1, 6).en).toBe('Awakened Titan');
    expect(RANKS).toHaveLength(7);
    expect(CLASSES).toHaveLength(7);
  });
});
