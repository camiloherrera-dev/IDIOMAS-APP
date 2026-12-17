import { db, type DailyStatRow, type LingoDB } from '@/db';
import { dayKey, recordActivity } from './index';
import { MISSION_FULL_BONUS, MISSION_XP, WEEKLY_XP, mondayOf } from './missions';

const SHIELDS = 'shields';

async function patchDay(langId: string, date: string, patch: Partial<DailyStatRow>, database: LingoDB = db) {
  const key = `${date}:${langId}`;
  const cur = await database.dailyStats.get(key);
  await database.dailyStats.put({
    key,
    date,
    langId,
    xp: 0,
    ms: 0,
    reviews: 0,
    answered: 0,
    correct: 0,
    ...cur,
    ...patch,
  });
}

/** guarda que hoy se cumplió la meta (una vez al día) */
export async function markGoalMet(langId: string, now = new Date(), database: LingoDB = db) {
  const cur = await database.dailyStats.get(`${dayKey(now)}:${langId}`);
  if (cur?.goalMet) return;
  await patchDay(langId, dayKey(now), { goalMet: true }, database);
}

/** guarda que hoy se terminó la cola de repaso (cuenta para la racha) */
export async function markReviewsCleared(langId: string, now = new Date(), database: LingoDB = db) {
  const cur = await database.dailyStats.get(`${dayKey(now)}:${langId}`);
  if (cur?.reviewsCleared) return;
  await patchDay(langId, dayKey(now), { reviewsCleared: true }, database);
}

/** reclama una misión: suma su XP, y el extra si con esta quedan las tres */
export async function claimMission(langId: string, id: string, total: number, now = new Date(), database: LingoDB = db) {
  const key = `${dayKey(now)}:${langId}`;
  const cur = await database.dailyStats.get(key);
  const done = cur?.missions ?? [];
  if (done.includes(id)) return 0;
  const missions = [...done, id];
  const xp = MISSION_XP + (missions.length === total ? MISSION_FULL_BONUS : 0);
  await recordActivity(langId, { xp }, now, database);
  await patchDay(langId, dayKey(now), { missions }, database);
  return xp;
}

export async function getShields(database: LingoDB = db) {
  return (await database.achievements.get(SHIELDS))?.count ?? 0;
}

async function setShields(n: number, database: LingoDB = db) {
  await database.achievements.put({ id: SHIELDS, unlockedAt: Date.now(), count: Math.max(0, n) });
}

/** reto semanal: XP y un escudo para la racha de meta; una vez por semana */
export async function claimWeekly(langId: string, now = new Date(), database: LingoDB = db) {
  const week = mondayOf(now);
  const rows = await database.dailyStats.toArray();
  if (rows.some((r) => r.weekly === week)) return false;
  await recordActivity(langId, { xp: WEEKLY_XP }, now, database);
  await patchDay(langId, dayKey(now), { weekly: week }, database);
  await setShields((await getShields(database)) + 1, database);
  return true;
}

/** gasta un escudo para proteger un día sin meta */
export async function spendShield(langId: string, date: string, database: LingoDB = db) {
  const n = await getShields(database);
  if (n <= 0) return false;
  await setShields(n - 1, database);
  await patchDay(langId, date, { shielded: true }, database);
  return true;
}

/** guarda la nota de un simulacro (0 a 1) */
export async function recordSimulacro(langId: string, level: string, score: number, database: LingoDB = db) {
  const id = `sim:${langId}:${level}`;
  const cur = await database.achievements.get(id);
  await database.achievements.put({ id, unlockedAt: Date.now(), score, best: Math.max(cur?.best ?? 0, score) });
}

/** asciende al rango `n` del idioma (si no lo tenía); `cls` es la clase con la que se asciende */
export async function ascend(langId: string, n: number, database: LingoDB = db, cls?: number) {
  const id = `rank:${langId}:${n}`;
  if (await database.achievements.get(id)) return false;
  await database.achievements.put({ id, unlockedAt: Date.now(), ...(cls === undefined ? {} : { cls }) });
  return true;
}
