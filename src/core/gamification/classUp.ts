import { db, type LingoDB } from '@/db';
import { dayKey } from './index';
import { CLASSES, RANKS, classOf, classThresholds, levelBase, rankMarkId } from './ranks';
import { levelSize } from '@/core/lessons';
import type { LanguageContent, LanguagePack } from '@/core/types';

/**
 * Animación al subir de clase. Por idioma y por rango se guarda la última clase que ya se celebró
 * (`class:<idioma>:<rango>` en `achievements`, con `cls`), así se sincroniza con la cuenta y no se repite
 * en otro dispositivo. Al ascender de rango la clase vuelve a Aprendiz y el rango nuevo empieza sin marca:
 * ahí no hay nada que celebrar (ya está la pantalla de ascenso).
 */
export const classMarkId = (langId: string, rank: number) => `class:${langId}:${rank}`;

export interface ClassUp {
  langId: string;
  rank: number;
  /** clase nueva */
  cls: number;
  /** clase que se tenía (la última celebrada) */
  from: number;
}

/**
 * Decide si toca celebrar. `seen`: la última clase celebrada en este rango (undefined si no hay marca);
 * `hasMarks`: el idioma ya tiene marcas de clase en otros rangos (la función ya estaba activa).
 * Sin marca: en un rango ascendido con la función activa se parte de Aprendiz; si no (primera vez que
 * corre, p. ej. tras actualizar la app), se toma la clase actual sin animación, para no celebrar lo viejo.
 */
export function classUpDecision(
  current: { rank: number; cls: number },
  seen: number | undefined,
  hasMarks: boolean,
): { show: boolean; from: number; write: boolean } {
  const base = seen ?? (current.rank > 0 && hasMarks ? 0 : current.cls);
  if (current.cls > base) return { show: true, from: base, write: true };
  return { show: false, from: base, write: seen === undefined };
}

/** rango del idioma (por pruebas de ascenso), XP desde el último ascenso y la clase que da */
export async function rankAndClass(lang: LanguagePack, content: LanguageContent, database: LingoDB = db) {
  const [marks, stats] = await Promise.all([
    database.achievements.where('id').startsWith(`rank:${lang.id}:`).toArray(),
    database.dailyStats.where('langId').equals(lang.id).toArray(),
  ]);
  const levels = Math.min(lang.levels.length, RANKS.length - 1);
  const max = RANKS.length - 1;
  let rank = 0;
  for (let n = 1; n <= max; n++) if (marks.some((m) => m.id === rankMarkId(lang.id, n))) rank = n;
  const since = rank > 0 ? marks.find((m) => m.id === rankMarkId(lang.id, rank))!.unlockedAt : 0;
  const sinceDay = since ? dayKey(new Date(since)) : '';
  const xp = stats.filter((s) => s.date >= sinceDay).reduce((a, s) => a + s.xp, 0);
  // los umbrales de clase salen del nivel que estudias en este rango
  const studying = lang.levels[Math.min(rank, levels - 1)];
  const size = levelSize(content, studying.id, lang);
  const c = classOf(xp, classThresholds(levelBase(size.lessons, size.exercises)));
  return { rank, xp, c, marks, stats, levels, max };
}

/**
 * Mira si se subió de clase; si toca, guarda la marca y devuelve qué celebrar.
 * `silent`: solo deja anotada la clase actual como vista, sin celebrar (justo después de ascender de rango:
 * el XP del día del ascenso ya cuenta para el rango nuevo y no debe salir una animación de clase encima).
 */
export async function checkClassUp(
  lang: LanguagePack,
  content: LanguageContent,
  database: LingoDB = db,
  { silent = false } = {},
): Promise<ClassUp | undefined> {
  const { rank, c } = await rankAndClass(lang, content, database);
  const cls = Math.min(c.index, CLASSES.length - 1);
  const marks = await database.achievements.where('id').startsWith(`class:${lang.id}:`).toArray();
  const seen = marks.find((m) => m.id === classMarkId(lang.id, rank))?.cls;
  const d = silent
    ? { show: false, from: seen ?? cls, write: seen === undefined || cls > seen }
    : classUpDecision({ rank, cls }, seen, marks.length > 0);
  if (d.write) await database.achievements.put({ id: classMarkId(lang.id, rank), unlockedAt: Date.now(), cls });
  return d.show ? { langId: lang.id, rank, cls, from: d.from } : undefined;
}
