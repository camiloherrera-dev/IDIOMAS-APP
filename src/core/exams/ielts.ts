/**
 * Motor del simulacro con el formato del IELTS Academic (Listening y Academic Reading).
 * Exámenes propios de Seki: no son material oficial. La tabla de bandas es un promedio: los puntos de referencia (16, 23, 30 y 35 aciertos para las bandas 5, 6, 7 y 8) coinciden con lo que publica ielts.org y el número exacto varía ligeramente entre versiones del examen.
 * Writing y Speaking no se certifican aquí: solo orientan (ver IELTS_C1_RULE).
 */

export const IELTS_QUESTIONS = 40;
export const IELTS_LISTENING_MIN = 30;
export const IELTS_READING_MIN = 60;

/** [mínimo de aciertos, banda] de mayor a menor; con menos de 11 aciertos no hay banda publicada */
const BANDS: [number, number][] = [
  [39, 9],
  [37, 8.5],
  [35, 8],
  [32, 7.5],
  [30, 7],
  [26, 6.5],
  [23, 6],
  [18, 5.5],
  [16, 5],
  [13, 4.5],
  [11, 4],
];

/** banda de una parte de 40 preguntas; `null` = «menos de 4» (sin tabla publicada) */
export function bandFromCorrect(correct: number): number | null {
  if (!Number.isFinite(correct) || correct < 0 || correct > IELTS_QUESTIONS)
    throw new RangeError(`aciertos fuera de 0–${IELTS_QUESTIONS}`);
  const c = Math.floor(correct);
  return BANDS.find(([min]) => c >= min)?.[1] ?? null;
}

export const bandLabel = (b: number | null) => (b === null ? 'menos de 4' : b.toFixed(1).replace('.', ','));

/** aciertos que faltan para la siguiente media banda (null si ya está en 9 o sin tabla) */
export function correctToNextBand(correct: number): { needed: number; band: number } | null {
  const now = bandFromCorrect(correct);
  const next = [...BANDS].reverse().find(([min, b]) => b > (now ?? 0) && min > correct);
  return next ? { needed: next[0] - correct, band: next[1] } : null;
}

/**
 * Banda general: promedio de las cuatro partes redondeado a la media banda. Regla publicada:
 * .25 sube a .5 y .75 sube al entero siguiente; .125 y .625 bajan.
 */
export function overallBand(parts: [number, number, number, number]): number {
  const avg = parts.reduce((a, b) => a + b, 0) / 4;
  const whole = Math.floor(avg);
  const frac = avg - whole;
  if (frac < 0.25) return whole;
  if (frac < 0.75) return whole + 0.5;
  return whole + 1;
}

/** C1 equivale a las bandas 7 a 8; por encima de 8 sería C2, que Seki no ofrece */
export type IeltsCefr = 'por debajo de C1' | 'C1' | 'C1, techo del curso';
export function cefrOfBand(band: number | null): IeltsCefr {
  if (band === null || band < 7) return 'por debajo de C1';
  return band > 8 ? 'C1, techo del curso' : 'C1';
}

export const IELTS_C1_BAND = 7;
export const IELTS_C1_EXAMS = 2;

export interface IeltsAttempt {
  /** id del examen (distinto en cada uno) */
  exam: string;
  skill: 'listening' | 'reading';
  at: number;
  correct: number;
  /** false si se salió del examen o se interrumpió el audio: el intento no cuenta para C1 */
  clean: boolean;
}

/**
 * Regla de C1: banda 7 o más en Listening y en Reading POR SEPARADO, en dos exámenes distintos (un examen
 * repetido no suma) y sin intentos «sucios». De cada parte de un examen vale su mejor intento limpio.
 */
export function c1Status(attempts: IeltsAttempt[]) {
  const best = new Map<string, { listening?: number; reading?: number }>();
  for (const a of attempts) {
    if (!a.clean) continue;
    const cur = best.get(a.exam) ?? {};
    cur[a.skill] = Math.max(cur[a.skill] ?? 0, a.correct);
    best.set(a.exam, cur);
  }
  const passedExams = [...best]
    .filter(([, v]) => v.listening !== undefined && v.reading !== undefined)
    .filter(
      ([, v]) => (bandFromCorrect(v.listening!) ?? 0) >= IELTS_C1_BAND && (bandFromCorrect(v.reading!) ?? 0) >= IELTS_C1_BAND,
    )
    .map(([id]) => id);
  return {
    passedExams,
    reached: passedExams.length >= IELTS_C1_EXAMS,
    missing: Math.max(0, IELTS_C1_EXAMS - passedExams.length),
  };
}

/** Writing y Speaking: cuatro criterios de 25 %; la banda es el promedio redondeado a la media banda */
export function criteriaBand(criteria: [number, number, number, number]): number {
  return overallBand(criteria);
}

export const IELTS_C1_ADVICE =
  'Este simulacro es muy exigente. Se aconseja haber completado antes el nivel C1 del curso para tener resultados satisfactorios.';
export const IELTS_NOT_OFFICIAL =
  'Simulacro propio con el formato del IELTS Academic. No es material oficial. La conversión de aciertos a banda es un promedio (en el examen real varía un poco de una versión a otra) y en Writing y Speaking la banda es solo una estimación.';
