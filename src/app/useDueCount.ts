import { useLiveQuery } from 'dexie-react-hooks';
import { buildReviewQueue, newSeenToday, DEFAULT_EXTRA_PER_DAY } from '@/core/srs';
import type { Profile } from '@/db';

/** tarjetas pendientes hoy (lo que muestra el contador de Repasar) */
export function useDueCount(langId: string | undefined, profile: Profile | undefined): number | undefined {
  return useLiveQuery(async () => {
    if (!langId || !profile) return 0;
    const seen = await newSeenToday(langId);
    const q = await buildReviewQueue(langId, {
      reviewCap: profile.reviewCap,
      newPerDay: profile.newPerDay,
      extraPerDay: profile.extraPerDay ?? DEFAULT_EXTRA_PER_DAY,
      nextDayNew: profile.nextDayNew ?? true,
      seen,
    });
    return q.length;
  }, [langId, profile?.reviewCap, profile?.newPerDay, profile?.extraPerDay, profile?.nextDayNew]);
}
