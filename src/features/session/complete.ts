import { markReviewsCleared } from '@/core/gamification/actions';
import { toast } from 'sonner';
import { evaluateAchievements, recordActivity, XP } from '@/core/gamification';
import { claimFirstSeal } from '@/core/gamification/firstSeal';
import { checkClassUp } from '@/core/gamification/classUp';
import { useClassUp } from '@/stores/classUp';
import { withCard } from '@/core/cognates';
import { addKnownTerms, addTermsToDeck } from '@/core/srs';
import { startSweep } from '@/core/sweep';
import type { LanguageContent, Lesson } from '@/core/types';
import { db } from '@/db';
import { getLanguage, languages } from '@/languages';
import { useContentStore } from '@/stores/content';
import type { SessionSummary } from './SessionPlayer';

export interface CompletionResult {
  xp: number;
  newWords: number;
  /** acaba de terminar la primera lección de este idioma: toca estampar su primer sello */
  firstSeal?: boolean;
}

function unitsByLang(): Record<string, LanguageContent['units']> {
  const byLang = useContentStore.getState().byLang;
  return Object.fromEntries(
    languages.flatMap((l) => {
      const e = byLang[l.id];
      return e?.status === 'ready' ? [[l.id, e.content.units]] : [];
    }),
  );
}

export async function announceAchievements() {
  const fresh = await evaluateAchievements(unitsByLang());
  for (const a of fresh) toast.success(`Logro: ${a.title}`, { description: a.description });
}

/**
 * ¿Subiste de clase en este idioma? Si sí, deja pendiente la animación (la muestra `ClassUpOverlay`).
 * No se llama en las pruebas (de nivel ni de ascenso): si al ascender la clase vuelve a Aprendiz, ahí ya está
 * la pantalla de ascenso; si no ascendiste, la animación sale al terminar la siguiente sesión.
 */
export async function announceClassUp(langId: string) {
  try {
    const lang = getLanguage(langId);
    const entry = useContentStore.getState().byLang[langId];
    if (!lang || entry?.status !== 'ready') return;
    const up = await checkClassUp(lang, entry.content);
    if (up) useClassUp.getState().show(up);
  } catch {
    // la animación es un extra: si algo falla, la sesión se guarda igual
  }
}

/** tras ascender de rango: logros y la clase del rango nuevo anotada como vista (sin animación de clase) */
export async function afterAscend(langId: string) {
  await announceAchievements();
  try {
    const lang = getLanguage(langId);
    const entry = useContentStore.getState().byLang[langId];
    if (lang && entry?.status === 'ready') await checkClassUp(lang, entry.content, undefined, { silent: true });
  } catch {
    // ver announceClassUp
  }
}

export async function completeLesson(
  langId: string,
  lesson: Lesson,
  summary: SessionSummary,
  content: LanguageContent,
): Promise<CompletionResult> {
  const score = summary.answered ? summary.correctFirstTry / summary.answered : 1;
  const perfect = summary.answered > 0 && summary.correctFirstTry === summary.answered;
  const xp = summary.xp + XP.lessonComplete + (perfect ? XP.perfectBonus : 0);

  const firstSeal = await claimFirstSeal(langId);
  const prev = await db.lessonProgress.get(lesson.id);
  await db.lessonProgress.put({
    lessonId: lesson.id,
    langId,
    status: 'completed',
    bestScore: Math.max(prev?.bestScore ?? 0, score),
    completedAt: Date.now(),
  });
  const newWords = await addTermsToDeck(langId, withCard(content, lesson.vocab), new Date(), db, content.legacy);
  await recordActivity(langId, {
    xp,
    ms: summary.ms,
    answered: summary.answered,
    correct: summary.correctFirstTry,
    // newLesson: primera vez que se completa (cuenta para la racha); repetir una lección no
    counts: { lesson: 1, ...(perfect ? { perfect: 1 } : {}), ...(prev ? {} : { newLesson: 1 }) },
  });
  await announceAchievements();
  await announceClassUp(langId);
  return { xp, newWords, firstSeal };
}

/** sesión fuera de la ruta; `kind` alimenta las misiones (reading, drill, practice, test, boss) */
export async function completePractice(langId: string, summary: SessionSummary, kind = 'practice'): Promise<CompletionResult> {
  await recordActivity(langId, {
    xp: summary.xp,
    ms: summary.ms,
    answered: summary.answered,
    correct: summary.correctFirstTry,
    counts: { [kind]: 1 },
  });
  await announceAchievements();
  if (kind !== 'test') await announceClassUp(langId);
  return { xp: summary.xp, newWords: 0 };
}

/**
 * al terminar un repaso; `clearedLang`: la cola del día quedó vacía en ese idioma (cuenta para la racha);
 * `langId`: el idioma repasado (para la animación de clase)
 */
export async function afterReviewSession(clearedLang?: string, langId = clearedLang) {
  if (clearedLang) await markReviewsCleared(clearedLang);
  await announceAchievements();
  if (langId) await announceClassUp(langId);
}

/**
 * Prueba de nivel aprobada: marca completas todas las lecciones del nivel. Sus palabras no entran solas al mazo: * con `addWords = false` se deciden una por una en el repaso rápido (`/barrido/:nivel`), en todos los idiomas.
 */
export async function completeLevelTest(
  langId: string,
  content: LanguageContent,
  level: string,
  summary: SessionSummary,
  /** false: las palabras no entran todas al mazo; se decide una por una en el repaso rápido (`/barrido/:nivel`) */
  addWords = true,
) {
  const lessons = content.units.filter((u) => u.level === level).flatMap((u) => u.lessons);
  const now = Date.now();
  const done = new Set((await db.lessonProgress.where('langId').equals(langId).toArray()).map((p) => p.lessonId));
  await db.lessonProgress.bulkPut(
    lessons
      .filter((l) => !done.has(l.id))
      .map((l, i) => ({ lessonId: l.id, langId, status: 'completed' as const, bestScore: 0, completedAt: now + i })),
  );
  const words = addWords
    ? await addKnownTerms(
        langId,
        withCard(content, [...new Set(lessons.flatMap((l) => l.vocab))]),
        new Date(),
        db,
        content.legacy,
      )
    : 0;
  if (!addWords) await startSweep(langId, level);
  await recordActivity(langId, { xp: summary.xp, ms: summary.ms, answered: summary.answered, correct: summary.correctFirstTry });
  await announceAchievements();
  return { lessons: lessons.length, words };
}
