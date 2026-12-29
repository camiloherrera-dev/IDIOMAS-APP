import type { Lesson } from '@/core/types';
import type { LessonProgressRow } from '@/db';

const DAY = 86_400_000;

function startOfDay(d: Date) {
  const s = new Date(d);
  s.setHours(0, 0, 0, 0);
  return s.getTime();
}

/**
 * Lecciones hechas de verdad: quita las que marcó una prueba de nivel aprobada,
 * que se guardan todas en el mismo instante (a 1 ms de distancia) y no son ritmo.
 */
export function studiedLessons(progress: Pick<LessonProgressRow, 'completedAt'>[]): number[] {
  const times = progress.map((p) => p.completedAt).sort((a, b) => a - b);
  return times.filter(
    (t, i) => !(times[i - 1] !== undefined && t - times[i - 1] <= 2) && !(times[i + 1] !== undefined && times[i + 1] - t <= 2),
  );
}

/** lecciones hechas hoy (sin contar pruebas de nivel) */
export function lessonsToday(progress: Pick<LessonProgressRow, 'completedAt'>[], now = new Date()): number {
  const from = startOfDay(now);
  return studiedLessons(progress).filter((t) => t >= from).length;
}

/**
 * Ritmo real: lecciones por día en los últimos `windowDays` días, contando los días sin estudiar.
 * Si empezaste hace menos, divide entre los días que llevas. Hoy solo cuenta si ya no baja el promedio:
 * un día a medias no es un día flojo (por la mañana, la fecha estimada se alejaba sola).
 */
export function lessonPace(progress: Pick<LessonProgressRow, 'completedAt'>[], now = new Date(), windowDays = 14): number {
  const end = now.getTime();
  const today = startOfDay(now);
  const from = startOfDay(new Date(end - (windowDays - 1) * DAY));
  const recent = studiedLessons(progress).filter((t) => t >= from && t <= end);
  if (recent.length === 0) return 0;
  const before = recent.filter((t) => t < today).length;
  // días completos desde la primera lección de la ventana hasta ayer
  const days = Math.min(windowDays - 1, Math.round((today - startOfDay(new Date(recent[0]))) / DAY));
  const doneToday = recent.length - before;
  if (days <= 0) return doneToday;
  const avg = before / days;
  return doneToday >= avg ? recent.length / (days + 1) : avg;
}

/** lecciones que hay que hacer para terminar `level`: las de ese nivel y los anteriores, sin las opcionales */
export function requiredUpTo<T extends { lesson: Pick<Lesson, 'level' | 'optional'> }>(
  all: T[],
  levels: string[],
  level: string,
): T[] {
  const idx = levels.indexOf(level);
  return all.filter((r) => !r.lesson.optional && levels.indexOf(r.lesson.level) <= idx);
}

/** suma la cobertura de `level` y los niveles anteriores: «sabes 658 de 2.007 palabras hasta HSK 4» */
export function wordsUpTo(coverage: { level: string; known: number; total: number }[], levels: string[], level: string) {
  const idx = levels.indexOf(level);
  const upTo = coverage.filter((c) => levels.includes(c.level) && levels.indexOf(c.level) <= idx);
  return { known: upTo.reduce((s, c) => s + c.known, 0), total: upTo.reduce((s, c) => s + c.total, 0) };
}

/** fecha estimada para terminar `left` lecciones a `perDay` por día (undefined si no hay ritmo) */
export function projectFinish(left: number, perDay: number, now = new Date()): Date | undefined {
  if (left <= 0) return now;
  if (perDay <= 0) return undefined;
  return new Date(startOfDay(now) + Math.ceil(left / perDay) * DAY);
}

/**
 * Niveles por XP total. Empiezas en el nivel 1 y llegar al nivel n cuesta 50·(n−1)² XP
 * en total (nivel 11 = 5000, 21 = 20 000, 51 = 125 000, 101 = 500 000).
 */
export function playerLevel(totalXp: number) {
  const k = Math.floor(Math.sqrt(Math.max(0, totalXp) / 50));
  const level = k + 1;
  const base = 50 * k * k;
  const next = 50 * (k + 1) * (k + 1);
  return { level, into: totalXp - base, span: next - base, toNext: next - totalXp };
}
