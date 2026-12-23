import { useLiveQuery } from 'dexie-react-hooks';
import { dayKey, getStreak } from '@/core/gamification';
import { lessonPace, lessonsToday } from '@/core/lessons/pace';
import { buildReviewQueue, newSeenToday, DEFAULT_EXTRA_PER_DAY } from '@/core/srs';
import { db, type Profile } from '@/db';
import { useContentStore } from '@/stores/content';

/** estado reactivo de estudio para un idioma: progreso, repasos, racha y XP de hoy */
export function useStudyState(langId: string | undefined, profile: Profile | undefined) {
  // al cargar el curso se sabe qué tarjetas tienen su palabra
  const course = useContentStore((s) => (langId ? s.byLang[langId] : undefined));
  return useLiveQuery(async () => {
    if (!langId || !profile) return undefined;
    const now = new Date();
    const midnight = new Date(now);
    midnight.setHours(0, 0, 0, 0);
    const [progress, cards, seen, today, streak, reviewedToday, allStats] = await Promise.all([
      db.lessonProgress.where('langId').equals(langId).toArray(),
      db.cards
        .where('langId')
        .equals(langId)
        .filter((c) => c.kind !== 'hand')
        .toArray(),
      newSeenToday(langId, now),
      db.dailyStats.where('date').equals(dayKey(now)).toArray(),
      getStreak(now),
      db.reviewLogs
        .where('reviewedAt')
        .aboveOrEqual(midnight.getTime())
        .filter((r) => r.langId === langId)
        .count(),
      db.dailyStats.toArray(),
    ]);
    const queue = await buildReviewQueue(
      langId,
      {
        reviewCap: profile.reviewCap,
        newPerDay: profile.newPerDay,
        extraPerDay: profile.extraPerDay ?? DEFAULT_EXTRA_PER_DAY,
        nextDayNew: profile.nextDayNew ?? true,
        seen,
      },
      now,
    );
    const last = progress.reduce<(typeof progress)[number] | undefined>(
      (a, b) => (!a || b.completedAt > a.completedAt ? b : a),
      undefined,
    );
    return {
      completed: new Set(progress.map((p) => p.lessonId)),
      /** última lección completada: la ruta continúa desde ahí */
      lastCompletedId: last?.lessonId,
      /** palabras distintas en el mazo */
      deckSize: new Set(cards.map((c) => c.termId)).size,
      suspended: cards.filter((c) => c.suspended).length,
      dueCount: queue.length,
      /** tarjetas pendientes, en orden: para estimar cuánto se tarda y adelantar sus audios */
      dueCards: queue.map((c) => ({ kind: c.kind, termId: c.termId })),
      todayXp: today.reduce((s, r) => s + r.xp, 0),
      todayXpLang: today.find((r) => r.langId === langId)?.xp ?? 0,
      streak,
      /** lecciones hechas hoy (sin las que marca una prueba de nivel) */
      lessonsToday: lessonsToday(progress, now),
      /** ritmo real: lecciones por día en los últimos 14 días */
      pace: lessonPace(progress, now),
      reviewedToday,
      /** XP de siempre, todos los idiomas (para el nivel) */
      totalXp: allStats.reduce((s, r) => s + r.xp, 0),
    };
  }, [langId, profile?.reviewCap, profile?.newPerDay, profile?.extraPerDay, profile?.nextDayNew, course]);
}
