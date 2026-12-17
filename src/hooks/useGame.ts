import { effectiveCardKinds, isTrial } from '@/core/plan';
import { useLiveQuery } from 'dexie-react-hooks';
import { dayKey } from '@/core/gamification';
import { WEEKLY_DAYS, dailyMissions, goalStreak, mondayOf, shieldNeeded, weekDays } from '@/core/gamification/missions';
import { readingsOf } from '@/core/lessons';
import type { LanguageContent } from '@/core/types';
import { db, type Profile } from '@/db';

/** misiones del día, racha de meta, reto semanal, escudos y simulacros de un idioma */
export function useGame(
  langId: string | undefined,
  content: LanguageContent | undefined,
  profile: Profile | undefined,
  hasWeak: boolean,
) {
  return useLiveQuery(async () => {
    if (!langId || !content || !profile) return undefined;
    const now = new Date();
    const midnight = new Date(now);
    midnight.setHours(0, 0, 0, 0);
    const [rows, logs, marks] = await Promise.all([
      db.dailyStats.toArray(),
      db.reviewLogs
        .where('reviewedAt')
        .aboveOrEqual(midnight.getTime())
        .filter((r) => r.langId === langId)
        .toArray(),
      db.achievements.toArray(),
    ]);
    const today = rows.find((r) => r.key === `${dayKey(now)}:${langId}`);
    const kinds = effectiveCardKinds(profile.cardKinds, isTrial(profile));
    const missions = dailyMissions(
      {
        langId,
        hasListen: kinds.includes('listen'),
        hasProduce: kinds.includes('produce'),
        hasReadings: readingsOf(content).length > 0,
        hasWeak,
      },
      now,
    );
    const metrics = {
      reviews: logs.length,
      listen: logs.filter((l) => l.cardId.endsWith('#listen')).length,
      produce: logs.filter((l) => l.cardId.endsWith('#produce')).length,
      counts: today?.counts ?? {},
    };
    const claimed = new Set(today?.missions ?? []);
    const list = missions.map((m) => {
      const value = Math.min(m.target, m.value(metrics));
      return { ...m, value, done: value >= m.target, claimed: claimed.has(m.id) };
    });

    // racha de meta: cualquier idioma cuenta
    const goalDays = new Set(rows.filter((r) => r.goalMet || r.shielded).map((r) => r.date));
    const streak = goalStreak(goalDays, now);
    const week = weekDays(now);
    const weekMet = week.filter((d) => goalDays.has(d)).length;
    const weeklyClaimed = rows.some((r) => r.weekly === mondayOf(now));
    const shields = marks.find((m) => m.id === 'shields')?.count ?? 0;
    const sims = new Map(
      marks
        .filter((m) => m.id.startsWith(`sim:${langId}:`))
        .map((m) => [m.id.split(':')[2], { score: m.score ?? 0, best: m.best ?? 0, at: m.unlockedAt }]),
    );
    const bosses = new Set(marks.filter((m) => m.id.startsWith('boss:')).map((m) => m.id.slice(5)));
    return {
      missions: list,
      goalStreak: streak,
      goalToday: goalDays.has(dayKey(now)),
      weekly: { met: weekMet, target: WEEKLY_DAYS, daysLeft: 7 - week.length, claimed: weeklyClaimed },
      shields,
      shieldFor: shields > 0 ? shieldNeeded(goalDays, now) : undefined,
      sims,
      bosses,
    };
  }, [langId, content, profile?.cardKinds, hasWeak]);
}
