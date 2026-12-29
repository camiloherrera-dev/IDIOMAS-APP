/** Racha: cálculo puro, sin base de datos. Lo usan la app y el servidor (`api/reminders.ts`). */
import type { DailyStatRow } from '../../db/index';

/** YYYY-MM-DD en hora local */
export function dayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(date: Date, n: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

/** lunes de la semana de `date` como clave, para el congelador semanal */
function weekKey(date: Date): string {
  const d = new Date(date);
  const offset = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - offset);
  return dayKey(d);
}

/**
 * Desde este día, un día cuenta para la racha solo si hubo esfuerzo real: una lección nueva,
 * la meta del día cumplida o la cola de repaso terminada. Antes contaba cualquier XP; esos días
 * se respetan para no romper rachas que ya existían.
 */
export const STREAK_RULE_SINCE = '2026-12-17';

/** ¿este día (de un idioma) suma a la racha? */
export function streakDay(r: DailyStatRow): boolean {
  if (r.goalMet || r.reviewsCleared || (r.counts?.newLesson ?? 0) > 0) return true;
  return r.date < STREAK_RULE_SINCE && r.xp > 0;
}

export interface StreakInfo {
  current: number;
  best: number;
  activeToday: boolean;
  /** días cubiertos por el congelador en la racha actual */
  frozenDays: string[];
}

/**
 * Racha diaria con un "congelador" por semana: un único día sin actividad
 * dentro de una semana no rompe la racha si esa semana aún no usó su congelador.
 * Hoy sin actividad no rompe la racha (el día aún no termina).
 */
export function computeStreak(activeDays: Iterable<string>, today = new Date()): StreakInfo {
  const set = new Set(activeDays);
  const activeToday = set.has(dayKey(today));

  const walk = (from: Date, collectFrozen: boolean) => {
    let count = 0;
    const usedWeeks = new Set<string>();
    const frozen: string[] = [];
    let cursor = from;
    for (;;) {
      const key = dayKey(cursor);
      if (set.has(key)) {
        count++;
      } else {
        const prev = dayKey(addDays(cursor, -1));
        const wk = weekKey(cursor);
        // congelar solo un hueco de un día, con actividad a ambos lados
        if (count > 0 && set.has(prev) && !usedWeeks.has(wk)) {
          usedWeeks.add(wk);
          if (collectFrozen) frozen.push(key);
        } else break;
      }
      cursor = addDays(cursor, -1);
    }
    return { count, frozen };
  };

  const start = activeToday ? today : addDays(today, -1);
  const { count: current, frozen } = walk(start, true);

  let best = current;
  const sorted = [...set].sort();
  for (const day of sorted) {
    const [y, m, d] = day.split('-').map(Number);
    const date = new Date(y, m - 1, d);
    if (set.has(dayKey(addDays(date, 1)))) continue; // solo evaluar finales de racha
    best = Math.max(best, walk(date, false).count);
  }

  return { current, best, activeToday, frozenDays: frozen };
}
