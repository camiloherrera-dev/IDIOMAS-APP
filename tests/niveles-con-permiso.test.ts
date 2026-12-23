// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { courseIds, readCourse, readExtra } from '../api/_lib/course-files';
import { openAudio, splitFiles } from '../scripts/vite-course';
import { languages } from '../src/languages';

const root = process.cwd();
/** Vercel no deja responder más de 4,5 MB desde una función */
const MAX = 4_300_000;

describe.each(courseIds(root))('niveles con permiso: %s', (lang) => {
  const course = readCourse(root, lang);
  const pack = languages.find((l) => l.id === lang)!;

  it('los niveles de los archivos son los del idioma, en el mismo orden', () => {
    expect(course.levels).toEqual(pack.levels.map((l) => l.id));
  });

  it('el nivel abierto más las partes con permiso dan el curso completo', async () => {
    const whole = await pack.loadContent();
    const count = (f: (p: (typeof course.parts)[string]) => number) => Object.values(course.parts).reduce((n, p) => n + f(p), 0);
    expect(count((p) => Object.keys(p.units).length)).toBe(whole.units.length);
    expect(count((p) => Object.values(p.vocab).flat().length)).toBe(whole.vocab.length);
    expect(count((p) => Object.keys(p.grammar).length)).toBe(whole.guides.length);
    // sumar una parte dos veces no duplica nada
    const again = await pack.loadContent(course.levels.slice(1).map((l) => course.parts[l]));
    expect(again.units.map((u) => u.id)).toEqual(whole.units.map((u) => u.id));
    expect(again.guides.map((g) => g.id)).toEqual(whole.guides.map((g) => g.id));
  });

  it('cada respuesta cabe en una función', () => {
    for (const part of [...Object.values(course.parts), readExtra(root, lang)])
      expect(Buffer.byteLength(JSON.stringify(part))).toBeLessThan(MAX);
  });

  it('la lista de audios abierta no trae frases de los demás niveles y sí las del primero', () => {
    const all = readExtra(root, lang).audio as Record<string, string>;
    const open = openAudio(root, lang, all);
    const n = Object.keys(open).length;
    expect(n).toBeGreaterThan(500);
    expect(n).toBeLessThan(Object.keys(all).length / 2);
    const s = splitFiles(root, lang);
    expect(s.closedFiles.size).toBeGreaterThan(10);
    const first = JSON.stringify(course.parts[course.levels[0]]);
    const others = course.levels.slice(1).flatMap((l) => Object.values(course.parts[l].vocab).flat()) as {
      examples?: { text: string }[];
    }[];
    const sentences = others.flatMap((t) => t.examples ?? []).map((e) => e.text.replace(/[[\]]/g, ''));
    const leaked = sentences.filter((t) => t.length > 25 && t in open && !first.includes(t));
    // coincidencias por un marcador en medio de la frase del primer nivel, no frases ajenas
    expect(leaked.length).toBeLessThan(sentences.length * 0.002);
  });
});

it('los simulacros del IELTS van con el último nivel del inglés y quedan fuera del paquete', () => {
  const { parts, levels } = readCourse(root, 'en');
  const own = Object.keys(parts[levels.at(-1)!].ielts);
  expect(own.length).toBeGreaterThan(0);
  expect(splitFiles(root, 'en').closed).toEqual(expect.arrayContaining(own));
});

it('la función lleva los archivos de los cursos', () => {
  const cfg = JSON.parse(readFileSync('vercel.json', 'utf8')) as { functions: Record<string, { includeFiles: string }> };
  expect(cfg.functions['api/content.ts'].includeFiles).toContain('src/languages/*/content/**');
});
