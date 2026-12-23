import { describe, expect, it } from 'vitest';
import { bandFromCorrect, bandLabel, c1Status, cefrOfBand, correctToNextBand, overallBand } from './ielts';

describe('IELTS: tabla de bandas', () => {
  const edges: [number, number | null][] = [
    [40, 9],
    [39, 9],
    [38, 8.5],
    [37, 8.5],
    [36, 8],
    [35, 8],
    [34, 7.5],
    [32, 7.5],
    [31, 7],
    [30, 7],
    [29, 6.5],
    [26, 6.5],
    [25, 6],
    [23, 6],
    [22, 5.5],
    [18, 5.5],
    [17, 5],
    [16, 5],
    [15, 4.5],
    [13, 4.5],
    [12, 4],
    [11, 4],
    [10, null],
    [0, null],
  ];
  it.each(edges)('%i aciertos → %s', (c, b) => expect(bandFromCorrect(c)).toBe(b));
  it('rechaza valores fuera de rango', () => {
    expect(() => bandFromCorrect(41)).toThrow();
    expect(() => bandFromCorrect(-1)).toThrow();
  });
  it('etiqueta', () => {
    expect(bandLabel(6.5)).toBe('6,5');
    expect(bandLabel(null)).toBe('menos de 4');
  });
  it('aciertos para la siguiente media banda', () => {
    expect(correctToNextBand(29)).toEqual({ needed: 1, band: 7 });
    expect(correctToNextBand(30)).toEqual({ needed: 2, band: 7.5 });
    expect(correctToNextBand(40)).toBeNull();
    expect(correctToNextBand(5)).toEqual({ needed: 6, band: 4 });
  });
});

describe('IELTS: banda general', () => {
  it.each([
    [[6, 6, 6.5, 6.5], 6.5], // 6,25 → sube a ,5
    [[6.5, 6.5, 6.5, 7], 6.5], // 6,625 → ,5
    [[6.5, 7, 7, 7], 7], // 6,875 → 7
    [[6.5, 6.5, 7, 7], 7], // 6,75 → entero siguiente
  ] as [[number, number, number, number], number][])('%j → %s', (p, o) => {
    expect(overallBand(p)).toBe(o);
  });
  it('6,125 baja a 6,0 y 6,375 sube a 6,5', () => {
    expect(overallBand([6, 6, 6, 6.5])).toBe(6);
    expect(overallBand([6, 6.5, 6.5, 6.5])).toBe(6.5);
  });
});

describe('IELTS: C1', () => {
  it('banda 7–8 es C1, más de 8 es el techo, menos de 7 no llega', () => {
    expect(cefrOfBand(6.5)).toBe('por debajo de C1');
    expect(cefrOfBand(null)).toBe('por debajo de C1');
    expect(cefrOfBand(7)).toBe('C1');
    expect(cefrOfBand(8)).toBe('C1');
    expect(cefrOfBand(8.5)).toBe('C1, techo del curso');
  });
  const at = (exam: string, skill: 'listening' | 'reading', correct: number, clean = true) => ({
    exam,
    skill,
    at: 1,
    correct,
    clean,
  });
  const both = (exam: string, l: number, r: number, clean = true) => [
    at(exam, 'listening', l, clean),
    at(exam, 'reading', r, clean),
  ];
  it('pide 7 en Listening y en Reading por separado, en dos exámenes distintos', () => {
    expect(c1Status(both('e1', 40, 29)).passedExams).toEqual([]); // 29 → 6,5 en lectura aunque el promedio sea alto
    expect(c1Status(both('e1', 31, 30)).reached).toBe(false);
    expect(c1Status([...both('e1', 31, 30), ...both('e1', 33, 33)]).reached).toBe(false); // el mismo examen no suma
    const s = c1Status([...both('e1', 31, 30), ...both('e2', 30, 35)]);
    expect(s.reached).toBe(true);
    expect(s.missing).toBe(0);
  });
  it('un examen con solo una parte hecha no cuenta, y un intento sucio tampoco', () => {
    expect(c1Status([at('e1', 'listening', 35)]).missing).toBe(2);
    expect(c1Status([...both('e1', 35, 35, false), ...both('e2', 35, 35)]).missing).toBe(1);
  });
  it('vale el mejor intento limpio de cada parte', () => {
    expect(c1Status([at('e1', 'listening', 20), at('e1', 'listening', 31), at('e1', 'reading', 30)]).passedExams).toEqual(['e1']);
  });
});
