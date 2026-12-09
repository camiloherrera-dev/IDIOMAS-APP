import { describe, expect, it } from 'vitest';
import { CLASSES, RANKS, classOf, title } from './ranks';

describe('rangos y clases', () => {
  it('la clase sube con el XP del rango', () => {
    expect(classOf(0).cls.es).toBe('Bestia');
    expect(classOf(1_499).cls.es).toBe('Bestia');
    expect(classOf(12_000).cls.es).toBe('Diablo');
    expect(classOf(6_000)).toMatchObject({ toNext: 6_000 });
    expect(classOf(1_000_000)).toMatchObject({ cls: { es: 'Titán' }, progress: 1, toNext: 0 });
  });

  it('el título junta clase y rango', () => {
    expect(title(3, 3)).toEqual({ es: 'Diablo Trascendente', zh: '超凡魔鬼', py: 'chāofán móguǐ' });
    expect(title(0, 0).es).toBe('Bestia Durmiente');
    expect(title(1, 0).es).toBe('Bestia Despertada');
    expect(title(1, 2).es).toBe('Demonio Despertado');
    expect(RANKS).toHaveLength(7);
    expect(CLASSES).toHaveLength(7);
  });
});
