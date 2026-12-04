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
 * Ritmo real: lecciones por día en los últimos `windowDays` días.
 * Si empezaste hace menos, divide entre los días que llevas (mínimo 1).
 */
export function lessonPace(progress: Pick<LessonProgressRow, 'completedAt'>[], now = new Date(), windowDays = 14): number {
  const end = now.getTime();
  const from = startOfDay(new Date(end - (windowDays - 1) * DAY));
  const recent = studiedLessons(progress).filter((t) => t >= from && t <= end);
  if (recent.length === 0) return 0;
  const days = Math.min(windowDays, Math.floor((startOfDay(now) - startOfDay(new Date(recent[0]))) / DAY) + 1);
  return recent.length / Math.max(1, days);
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
