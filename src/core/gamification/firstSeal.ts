import { db, type LingoDB } from '@/db';
import { OPCIONES } from '../opciones';

/**
 * Primer sello: al terminar la primera lección de cada idioma, una sola vez. Se guarda en `achievements`
 * (`seal:<idioma>`), así que viaja con la cuenta. No da XP ni cambia el rango.
 */
export const firstSealId = (langId: string) => `seal:${langId}`;

/** imagen del sello según el diseño elegido en `opciones.ts` */
export const firstSealImage = (langId: string) =>
  OPCIONES.primerSello.diseno === 'idioma' ? `imprint-lang-${langId}.webp` : 'imprint-rank-0.webp';

/**
 * Llamar ANTES de guardar la lección. Devuelve true si acaba de ganar el sello.
 * Las lecciones marcadas por una prueba de nivel (`bestScore` 0) no cuentan: no se estudiaron aquí.
 */
export async function claimFirstSeal(langId: string, database: LingoDB = db, now = Date.now()): Promise<boolean> {
  if (!OPCIONES.primerSello.activo) return false;
  if (await database.achievements.get(firstSealId(langId))) return false;
  const studied = await database.lessonProgress
    .where('langId')
    .equals(langId)
    .filter((l) => l.bestScore > 0)
    .count();
  if (studied > 0) return false;
  await database.achievements.put({ id: firstSealId(langId), unlockedAt: now });
  return true;
}
