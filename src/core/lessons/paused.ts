import type { LingoDB } from '@/db';
import type { Lesson } from '../types';
import type { SessionItem } from './index';

/** por dónde va una sesión: con esto y sus tarjetas se sigue exactamente donde se dejó */
export interface SessionProgress {
  /** cola de tarjetas (índice en `items`), con los errores que se repiten al final */
  queue: { i: number; retry: boolean }[];
  /** siguiente tarjeta por hacer; igual al largo de la cola si solo falta ver el resultado */
  pos: number;
  done: string[];
  firstTry: [string, boolean][];
  xp: number;
  answered: number;
  correctFirstTry: number;
  combo: number;
  bestCombo: number;
  /** tiempo de estudio acumulado, sin contar la pausa */
  ms: number;
}

export interface PausedLesson {
  savedAt: number;
  /** huella de la lección: si el curso la cambió, lo guardado ya no sirve */
  sig: string;
  /** las mismas tarjetas, en el mismo orden (las lecciones se barajan al armarse) */
  items: SessionItem[];
  progress: SessionProgress;
}

const PREFIX = 'lesson:';
export const PAUSED_DAYS = 60;

export function lessonSignature(lesson: Lesson): string {
  const s = JSON.stringify(lesson);
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return `${s.length}:${h}`;
}

function valid(p: PausedLesson | undefined, lesson: Lesson, now: number): p is PausedLesson {
  if (!p || p.sig !== lessonSignature(lesson) || now - p.savedAt > PAUSED_DAYS * 86_400_000) return false;
  const { items, progress } = p;
  if (!Array.isArray(items) || !Array.isArray(progress?.queue)) return false;
  return progress.pos > 0 && progress.pos <= progress.queue.length && progress.queue.every((q) => Boolean(items[q.i]));
}

/** Vive solo en este dispositivo (tabla `meta`). Si falla el almacenamiento, la lección simplemente empieza de cero. */
export async function savePaused(database: LingoDB, lesson: Lesson, items: SessionItem[], progress: SessionProgress) {
  const value: PausedLesson = { savedAt: Date.now(), sig: lessonSignature(lesson), items, progress };
  try {
    await database.meta.put({ key: PREFIX + lesson.id, value });
  } catch {
    /* sin espacio o sin permiso: se sigue estudiando igual */
  }
}

export async function loadPaused(database: LingoDB, lesson: Lesson, now = Date.now()): Promise<PausedLesson | null> {
  try {
    const p = (await database.meta.get(PREFIX + lesson.id))?.value as PausedLesson | undefined;
    if (valid(p, lesson, now)) return p;
    if (p) await clearPaused(database, lesson.id);
  } catch {
    /* sin almacenamiento */
  }
  return null;
}

export async function clearPaused(database: LingoDB, lessonId: string) {
  try {
    await database.meta.delete(PREFIX + lessonId);
  } catch {
    /* sin almacenamiento */
  }
}

/** al borrar el progreso del dispositivo */
export const clearAllPaused = (database: LingoDB) => database.meta.where('key').startsWith(PREFIX).delete();
