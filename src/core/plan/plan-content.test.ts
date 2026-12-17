import { describe, expect, it } from 'vitest';
import { flattenLessons, readingsOf } from '@/core/lessons';
import { languages } from '@/languages';
import { freeLevel } from './index';

/**
 * La versión de prueba decide por el nivel de cada lección o lectura y reconoce el idioma de una lección
 * por el prefijo de su id. Esto comprueba que el contenido de todos los idiomas cumple esas dos cosas.
 */
describe.each(languages.map((l) => [l.id, l] as const))('versión de prueba con el contenido de %s', (_id, lang) => {
  it('cada lección tiene el prefijo del idioma y un nivel conocido, y el primer nivel tiene lecciones', async () => {
    const content = await lang.loadContent();
    const ids = new Set(lang.levels.map((l) => l.id));
    const refs = flattenLessons(content);
    expect(refs.filter((r) => !r.lesson.id.startsWith(`${lang.id}-`)).map((r) => r.lesson.id)).toEqual([]);
    expect(refs.filter((r) => !ids.has(r.lesson.level)).map((r) => `${r.lesson.id}:${r.lesson.level}`)).toEqual([]);
    expect(content.units.filter((u) => !ids.has(u.level)).map((u) => u.id)).toEqual([]);
    expect(refs.filter((r) => r.lesson.level === freeLevel(lang)).length).toBeGreaterThan(0);
    // la ruta empieza por el nivel abierto
    expect(refs[0].lesson.level).toBe(freeLevel(lang));
  });

  it('las lecturas tienen un nivel conocido', async () => {
    const content = await lang.loadContent();
    const ids = new Set(lang.levels.map((l) => l.id));
    expect(
      readingsOf(content)
        .filter((r) => !ids.has(r.level))
        .map((r) => r.id),
    ).toEqual([]);
  });
});
