import { isCognate } from '@/core/cognates';
import { addKnownTerms, addTermsToDeck, termsInDeck } from '@/core/srs';
import { pickDistractors, termMap } from '@/core/lessons';
import { shuffleArray } from '@/core/lessons/random';
import type { LanguageContent, Term } from '@/core/types';
import { db, type LingoDB } from '@/db';

/**
 * Repaso rápido tras saltar un nivel (PLAN_CURSO_INGLES.md, 6.4): las palabras del nivel saltado se muestran en
 * grupos y el usuario marca «la sé» o «no la sé». Una de cada cinco marcadas como sabidas sale de sorpresa como
 * pregunta de significado. Si falla más del 20 % de esos controles se le avisa y se le recomienda hacer el nivel.
 * Las que no sabe (y las que dijo saber pero falló) entran al mazo como nuevas; las que sabe, como ya aprendidas.
 */
export const SWEEP_GROUP = 20;
/** una de cada tantas palabras sabidas se comprueba */
export const SWEEP_CONTROL_EVERY = 5;
/** si falla más de esta fracción de los controles, se avisa */
export const SWEEP_FAIL_LIMIT = 0.2;
/** con menos controles que estos no se avisa: una sola falla no dice nada */
export const SWEEP_MIN_CONTROLS = 5;

type Rand = () => number;

/** palabras del nivel, sin repetir y en el orden de las lecciones */
export function levelTerms(content: LanguageContent, level: string): Term[] {
  const map = termMap(content);
  const seen = new Set<string>();
  const out: Term[] = [];
  for (const u of content.units) {
    if (u.level !== level) continue;
    for (const l of u.lessons) {
      for (const id of l.vocab) {
        const t = map.get(id);
        if (!t || seen.has(t.id) || isCognate(t)) continue;
        seen.add(t.id);
        out.push(t);
      }
    }
  }
  return out;
}

/** las palabras del nivel que todavía no están en el mazo (así el barrido se puede dejar y retomar) */
export async function sweepPending(
  langId: string,
  content: LanguageContent,
  level: string,
  database: LingoDB = db,
): Promise<Term[]> {
  const terms = levelTerms(content, level);
  const inDeck = await termsInDeck(langId, content.legacy, database);
  return terms.filter((t) => !inDeck.has(t.id));
}

export function groupsOf<T>(items: readonly T[], size = SWEEP_GROUP): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

/** cuáles de las palabras marcadas como sabidas se comprueban: una de cada cinco (al menos una desde tres) */
export function pickControls<T>(known: readonly T[], rand: Rand = Math.random): T[] {
  if (known.length < 3) return [];
  const n = Math.max(1, Math.round(known.length / SWEEP_CONTROL_EVERY));
  return shuffleArray(known, rand).slice(0, n);
}

export interface ControlQuestion {
  term: Term;
  options: string[];
  answer: number;
}

/** pregunta de significado con distractores parecidos, que no comparten sentido con la respuesta */
export function controlQuestion(term: Term, pool: Term[], rand: Rand = Math.random): ControlQuestion {
  const meaning = (t: Term) => t.meaning.es;
  const wrong = pickDistractors(term, pool, 3, rand, meaning, true).map(meaning);
  const options = shuffleArray([...new Set([meaning(term), ...wrong])], rand);
  return { term, options, answer: options.indexOf(meaning(term)) };
}

export interface SweepRecord {
  /** quedó pendiente después de saltar el nivel */
  pending: boolean;
  /** palabras marcadas como sabidas, como no sabidas y controles hechos y fallados */
  known: number;
  unknown: number;
  controls: number;
  failed: number;
  done?: boolean;
}

const key = (langId: string, level: string) => `sweep:${langId}:${level}`;

const EMPTY: SweepRecord = { pending: true, known: 0, unknown: 0, controls: 0, failed: 0 };

export async function getSweep(langId: string, level: string, database: LingoDB = db): Promise<SweepRecord | undefined> {
  return (await database.meta.get(key(langId, level)))?.value as SweepRecord | undefined;
}

/** el nivel se saltó con una prueba: el repaso rápido queda pendiente (no pisa uno que ya empezó) */
export async function startSweep(langId: string, level: string, database: LingoDB = db) {
  if (await getSweep(langId, level, database)) return;
  await database.meta.put({ key: key(langId, level), value: { ...EMPTY } });
}

export async function finishSweep(langId: string, level: string, database: LingoDB = db) {
  const cur = (await getSweep(langId, level, database)) ?? EMPTY;
  await database.meta.put({ key: key(langId, level), value: { ...cur, pending: false, done: true } });
}

/**
 * Niveles con repaso rápido pendiente (para avisarlo en la ruta). El registro del repaso solo vive en el dispositivo
 * donde se saltó el nivel; en los demás se deduce: lecciones dadas por hechas con la prueba (nota 0) cuyas palabras
 * todavía no están en el mazo.
 */
export async function sweepPendingLevels(langId: string, content?: LanguageContent, database: LingoDB = db): Promise<string[]> {
  const rows = await database.meta.where('key').startsWith(`sweep:${langId}:`).toArray();
  const known = new Set(rows.map((r) => r.key.split(':')[2]));
  const out = rows.filter((r) => (r.value as SweepRecord).pending).map((r) => r.key.split(':')[2]);
  if (!content) return out;
  const skipped = new Set(
    (await database.lessonProgress.where('langId').equals(langId).toArray())
      .filter((p) => p.bestScore === 0)
      .map((p) => p.lessonId),
  );
  if (!skipped.size) return out;
  const map = termMap(content);
  const inDeck = await termsInDeck(langId, content.legacy, database);
  for (const u of content.units) {
    if (known.has(u.level) || out.includes(u.level)) continue;
    const missing = u.lessons.some(
      (l) =>
        skipped.has(l.id) &&
        l.vocab.some((id) => {
          const t = map.get(id);
          return t && !isCognate(t) && !inDeck.has(t.id);
        }),
    );
    if (missing) out.push(u.level);
  }
  return out;
}

export interface GroupResult {
  /** ids marcados «la sé» */
  known: string[];
  /** ids marcados «no la sé» */
  unknown: string[];
  /** ids de controles fallados (dijo que la sabía y no) */
  failed: string[];
  /** ids de controles hechos */
  controls: string[];
}

/** guarda un grupo: las sabidas entran como aprendidas, las demás (y los controles fallados) como nuevas */
export async function applyGroup(
  langId: string,
  level: string,
  r: GroupResult,
  content?: LanguageContent,
  now = new Date(),
  database: LingoDB = db,
): Promise<SweepRecord> {
  const failed = new Set(r.failed);
  const solid = r.known.filter((id) => !failed.has(id));
  await addKnownTerms(langId, solid, now, database, content?.legacy);
  await addTermsToDeck(langId, [...r.unknown, ...failed], now, database, content?.legacy);
  const cur = (await getSweep(langId, level, database)) ?? EMPTY;
  const next: SweepRecord = {
    ...cur,
    known: cur.known + solid.length,
    unknown: cur.unknown + r.unknown.length + failed.size,
    controls: cur.controls + r.controls.length,
    failed: cur.failed + failed.size,
  };
  await database.meta.put({ key: key(langId, level), value: next });
  return next;
}

/** ¿conviene avisar de que quizá no sabe tanto como marcó? */
export function sweepWarning(rec: Pick<SweepRecord, 'controls' | 'failed'>): boolean {
  return rec.controls >= SWEEP_MIN_CONTROLS && rec.failed / rec.controls > SWEEP_FAIL_LIMIT;
}
