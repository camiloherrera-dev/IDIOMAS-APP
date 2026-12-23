import { describe, expect, it } from 'vitest';
import {
  CLASSES,
  RANKS,
  classOf,
  classThresholds,
  levelBase,
  masteryGoal,
  materialLabel,
  materialTarget,
  rankName,
  title,
} from './ranks';

describe('rangos y clases', () => {
  it('los umbrales escalan con la base del nivel', () => {
    const t = classThresholds(10_000);
    expect(t).toEqual([0, 800, 2_200, 4_200, 6_500, 9_000, 12_500]);
    // nivel muy corto: ninguna clase queda regalada en 0
    expect(classThresholds(300)).toEqual([0, 10, 100, 110, 200, 300, 400]);
    expect(classOf(0, t).cls.es).toBe('Aprendiz');
    expect(classOf(4_200, t).cls.es).toBe('Grabador');
    expect(classOf(5_000, t)).toMatchObject({ toNext: 1_500 });
    expect(classOf(1_000_000, t)).toMatchObject({ cls: { es: 'Maestro Sellador' }, progress: 1, toNext: 0 });
  });

  it('solo con lecciones se llega a Guardasellos; Maestro Sellador pide extra', () => {
    // HSK 3 del curso: 136 lecciones, 2448 ejercicios
    const base = levelBase(136, 2448);
    const t = classThresholds(base);
    const lessonsOnly = 2448 * 11 + 136 * 25; // todo perfecto, sin repaso
    expect(classOf(lessonsOnly, t).cls.es).toBe('Calígrafo');
    expect(classOf(base, t).cls.es).toBe('Guardasellos');
    expect(classOf(base * 1.2, t).cls.es).toBe('Guardasellos');
    expect(classOf(base * 1.26, t).cls.es).toBe('Maestro Sellador');
  });

  it('el título junta rango y clase', () => {
    expect(title(1, 2, 'zh')).toEqual({ es: 'Escriba de Bambú', target: '竹印书吏' });
    expect(title(1, 2, 'de').target).toBe('Bambus-Schreiber');
    expect(title(1, 2, 'fr').target).toBe('Scribe de Bambou');
    expect(title(4, 5, 'fr').target).toBe('Gardien du Sceau d’Argent');
    expect(title(1, 2, 'pt').target).toBe('Escriba de Bambu');
    expect(title(0, 0, 'it')).toEqual({ es: 'Aprendiz de Madera', target: undefined });
    expect(title(6, 6, 'pt').target).toBe('Mestre do Selo de Jade');
    expect(title(1, 2, 'en').target).toBe('Bamboo Scribe');
    expect(title(0, 0, 'en').target).toBe('Wood Apprentice');
    expect(title(6, 6, 'en').target).toBe('Jade Seal Master');
    expect(materialLabel(1, 'en')).toBe('Sello de Bambú');
    expect(materialLabel(1, 'zh')).toBe('Sello de Bambú · 竹印');
    expect(materialLabel(1, 'de')).toBe('Sello de Bambú');
    expect(title(2, 3, 'zh').target).toBe('石印篆刻师');
    expect(['zh', 'de', 'pt', 'en', 'fr', 'it'].map((l) => materialTarget(1, l))).toEqual([
      '竹印',
      'Bambussiegel',
      'Selo de Bambu',
      'Bamboo Seal',
      'Sceau de Bambou',
      undefined,
    ]);
    expect(materialTarget(5, 'fr')).toBe('Sceau d’Or');
    expect([rankName(RANKS[4], 'fr', true), rankName(RANKS[4], 'fr'), rankName(RANKS[4], 'it', true)]).toEqual([
      'Argent',
      'Plata',
      'Plata',
    ]);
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

describe('sellos de maestría', () => {
  it('los niveles del curso dan sellos; lo que falta hasta Jade es maestría', () => {
    // chino y alemán: 4 niveles → Oro y Jade de maestría
    expect(masteryGoal(4, 4)).toBeUndefined();
    expect(masteryGoal(5, 4)).toEqual({ vocab: 0.8, sim: 0.8 });
    expect(masteryGoal(6, 4)).toEqual({ vocab: 0.95, bosses: true, maxClass: true });
    // portugués: 3 niveles → Plata, Oro y Jade
    expect(masteryGoal(4, 3)).toEqual({ vocab: 0.6, sim: 0.7 });
    // un curso de 6 niveles no tiene maestría
    expect(masteryGoal(6, 6)).toBeUndefined();
    expect(masteryGoal(7, 4)).toBeUndefined();
  });
});
