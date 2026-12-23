import { useLiveQuery } from 'dexie-react-hooks';
import { buildReviewQueue, newSeenToday, DEFAULT_EXTRA_PER_DAY } from '@/core/srs';
import type { Profile } from '@/db';
import { useContentStore } from '@/stores/content';

/** tarjetas pendientes hoy (lo que muestra el contador de Repasar) */
export function useDueCount(langId: string | undefined, profile: Profile | undefined): number | undefined {
  // al cargar el curso se sabe qué tarjetas tienen su palabra
  const course = useContentStore((s) => (langId ? s.byLang[langId] : undefined));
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
  }, [langId, profile?.reviewCap, profile?.newPerDay, profile?.extraPerDay, profile?.nextDayNew, course]);
}
