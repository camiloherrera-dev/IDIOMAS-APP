/** «Tu semana»: resumen de lunes a domingo en la hora del dispositivo, y cuándo toca mostrarlo. */
import { db, type AchievementRow, type CardRow, type DailyStatRow, type LingoDB } from '@/db';
import { OPCIONES } from '../opciones';
import { addDays, dayKey } from './index';
import { mondayOf } from './missions';
import { RANKS } from './ranks';

/** marca de «ya la vio», sincronizada: no se repite en otro dispositivo */
export const weekMarkId = (monday: string) => `week:${monday}`;

/** mediodía de una fecha YYYY-MM-DD: sumar días nunca salta uno por el cambio de hora */
export const atNoon = (key: string) => new Date(`${key}T12:00:00`);
export const shiftWeek = (monday: string, weeks: number) => dayKey(addDays(atNoon(monday), weeks * 7));

export interface WeekTotals {
  minutes: number;
  lessons: number;
  words: number;
  reviews: number;
}

export interface WeekPrize {
  kind: 'rank' | 'class' | 'first';
  langId: string;
  rank: number;
  cls: number;
  at: number;
}

export interface WeekSummary {
  /** lunes, YYYY-MM-DD */
  monday: string;
  /** de lunes a domingo: ¿se estudió? */
  days: boolean[];
  total: WeekTotals;
  /** el día con más minutos (0 = lunes); solo si hubo dos días o más */
  best?: { day: number; minutes: number };
  /** cuánto más que la semana anterior; sin valor si no fue más (no se compara para mal) */
  more?: { minutes?: number; days?: number };
  /** por idioma, del más estudiado al menos */
  byLang: (WeekTotals & { langId: string; days: number })[];
  prizes: WeekPrize[];
  /** meta para la semana que viene, en días */
  nextGoal: number;
  /** rango más alto en cualquier idioma, para la mascota */
  rank: number;
}

/** ¿hubo estudio ese día? (una fila con solo un escudo no cuenta) */
const studied = (r: DailyStatRow) => r.xp > 0 || r.ms > 0 || r.answered > 0 || r.reviews > 0;
const toMinutes = (ms: number) => (ms > 0 ? Math.max(1, Math.round(ms / 60_000)) : 0);

/** más tarjetas que estas creadas en el mismo instante: las metió una prueba de nivel, no son palabras nuevas */
const BULK = 60;

export function newWords(cards: Pick<CardRow, 'langId' | 'createdAt' | 'kind' | 'retired'>[], from: number, to: number) {
  const batches = new Map<string, number>();
  for (const c of cards) {
    if (c.createdAt < from || c.createdAt >= to || (c.kind && c.kind !== 'recog') || c.retired) continue;
    const k = `${c.langId}:${c.createdAt}`;
    batches.set(k, (batches.get(k) ?? 0) + 1);
  }
  const byLang: Record<string, number> = {};
  for (const [k, n] of batches) {
    if (n > BULK) continue;
    const lang = k.slice(0, k.lastIndexOf(':'));
    byLang[lang] = (byLang[lang] ?? 0) + n;
  }
  return byLang;
}

const rankIn = (marks: AchievementRow[]) =>
  Math.min(
    RANKS.length - 1,
    Math.max(0, ...marks.filter((m) => m.id.startsWith('rank:')).map((m) => Number(m.id.split(':')[2]) || 0)),
  );

export function summarizeWeek(
  monday: string,
  data: { stats: DailyStatRow[]; cards: Parameters<typeof newWords>[0]; marks: AchievementRow[] },
): WeekSummary {
  const keys = Array.from({ length: 7 }, (_, i) => dayKey(addDays(atNoon(monday), i)));
  const from = new Date(`${monday}T00:00:00`).getTime();
  const to = new Date(`${shiftWeek(monday, 1)}T00:00:00`).getTime();
  const rows = data.stats.filter((r) => keys.includes(r.date) && studied(r));
  const words = newWords(data.cards, from, to);

  const msByDay = keys.map((k) => rows.filter((r) => r.date === k).reduce((s, r) => s + r.ms, 0));
  const days = keys.map((k) => rows.some((r) => r.date === k));
  const n = days.filter(Boolean).length;
  const totals = (rs: DailyStatRow[], w: number): WeekTotals => ({
    minutes: toMinutes(rs.reduce((s, r) => s + r.ms, 0)),
    lessons: rs.reduce((s, r) => s + (r.counts?.lesson ?? 0), 0),
    words: w,
    reviews: rs.reduce((s, r) => s + r.reviews, 0),
  });
  const total = totals(
    rows,
    Object.values(words).reduce((s, w) => s + w, 0),
  );

  const prevMonday = shiftWeek(monday, -1);
  const prev = data.stats.filter((r) => r.date >= prevMonday && r.date < monday && studied(r));
  const prevMinutes = toMinutes(prev.reduce((s, r) => s + r.ms, 0));
  const moreMinutes = total.minutes - prevMinutes;
  const moreDays = n - new Set(prev.map((r) => r.date)).size;
  const more =
    prev.length === 0
      ? undefined
      : moreMinutes >= OPCIONES.semana.minutosMasParaComparar
        ? { minutes: moreMinutes }
        : moreDays > 0
          ? { days: moreDays }
          : undefined;

  const top = msByDay.indexOf(Math.max(...msByDay));
  const langs = [...new Set(rows.map((r) => r.langId))];

  return {
    monday,
    days,
    total,
    best: n >= 2 && msByDay[top] > 0 ? { day: top, minutes: toMinutes(msByDay[top]) } : undefined,
    more,
    byLang: langs
      .map((langId) => {
        const rs = rows.filter((r) => r.langId === langId);
        return { langId, days: new Set(rs.map((r) => r.date)).size, ...totals(rs, words[langId] ?? 0) };
      })
      .sort((a, b) => b.minutes - a.minutes || b.lessons - a.lessons),
    prizes: data.marks
      .filter((m) => m.unlockedAt >= from && m.unlockedAt < to)
      .flatMap((m): WeekPrize[] => {
        const [kind, langId, num] = m.id.split(':');
        if (kind === 'rank') return [{ kind, langId, rank: Number(num), cls: 0, at: m.unlockedAt }];
        if (kind === 'class' && (m.cls ?? 0) > 0) return [{ kind, langId, rank: Number(num), cls: m.cls!, at: m.unlockedAt }];
        if (kind === 'seal') return [{ kind: 'first', langId, rank: 0, cls: 0, at: m.unlockedAt }];
        return [];
      })
      .sort((a, b) => a.at - b.at),
    nextGoal: Math.min(7, n + 1),
    rank: rankIn(data.marks),
  };
}

export async function loadWeek(monday: string, database: LingoDB = db): Promise<WeekSummary> {
  const [stats, cards, marks] = await Promise.all([
    database.dailyStats.toArray(),
    database.cards.toArray(),
    database.achievements.toArray(),
  ]);
  return summarizeWeek(monday, { stats, cards, marks });
}

/**
 * ¿Qué semana toca mostrar ahora? El lunes de esa semana, o undefined.
 * - Domingo: después de estudiar, o desde `horaDomingo` aunque no se haya estudiado.
 * - Los `diasDespues` siguientes: la semana que terminó, si no se vio.
 * - En cero, solo si estudió la semana anterior.
 * - Nunca a quien empezó hoy, ni una semana anterior a su primer día de estudio.
 */
export function weekDue(now: Date, stats: DailyStatRow[], seen: Iterable<string>): string | undefined {
  if (!OPCIONES.semana.activo) return undefined;
  const today = dayKey(now);
  const first = stats
    .filter(studied)
    .map((r) => r.date)
    .sort()[0];
  if (!first || first === today) return undefined;
  const sinceSunday = now.getDay(); // 0 = domingo
  if (sinceSunday === 0) {
    const did = stats.some((r) => r.date === today && studied(r));
    if (!did && now.getHours() < OPCIONES.semana.horaDomingo) return undefined;
  } else if (sinceSunday > OPCIONES.semana.diasDespues) return undefined;
  const monday = sinceSunday === 0 ? mondayOf(now) : shiftWeek(mondayOf(now), -1);
  if (first >= shiftWeek(monday, 1)) return undefined;
  // en cero solo si la anterior sí estudió: a quien lleva semanas sin venir no se le recuerda cada domingo
  const since = shiftWeek(monday, -1);
  if (!stats.some((r) => studied(r) && r.date >= since)) return undefined;
  return new Set(seen).has(weekMarkId(monday)) ? undefined : monday;
}

export async function pendingWeek(now = new Date(), database: LingoDB = db): Promise<string | undefined> {
  const [stats, marks] = await Promise.all([
    database.dailyStats.toArray(),
    database.achievements.where('id').startsWith('week:').primaryKeys(),
  ]);
  return weekDue(now, stats, marks as string[]);
}

export async function markWeekSeen(monday: string, database: LingoDB = db) {
  if (await database.achievements.get(weekMarkId(monday))) return;
  await database.achievements.put({ id: weekMarkId(monday), unlockedAt: Date.now() });
}
