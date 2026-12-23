import { db, type LingoDB } from '@/db';
import { RETRY_HOURS, type SkillScore } from '.';

/** intentos de la prueba de nivel (en `meta`, no se sincroniza): cuántos, el último y si se aprobó */
export interface ExamAttempts {
  attempts: number;
  /** cuándo empezó el último intento (ms) */
  last: number;
  passed: boolean;
  best?: number;
}

const key = (langId: string, level: string) => `exam:${langId}:${level}`;

export async function getAttempts(langId: string, level: string, database: LingoDB = db): Promise<ExamAttempts | undefined> {
  return (await database.meta.get(key(langId, level)))?.value as ExamAttempts | undefined;
}

/** empieza un intento: cuenta aunque se abandone a mitad (así no se puede mirar la prueba y salir). Devuelve su número (0, 1…) */
export async function startAttempt(langId: string, level: string, database: LingoDB = db): Promise<number> {
  const cur = await getAttempts(langId, level, database);
  const n = cur?.attempts ?? 0;
  await database.meta.put({ key: key(langId, level), value: { ...cur, attempts: n + 1, last: Date.now(), passed: false } });
  return n;
}

export async function finishAttempt(langId: string, level: string, score: number, passed: boolean, database: LingoDB = db) {
  const cur = await getAttempts(langId, level, database);
  await database.meta.put({
    key: key(langId, level),
    value: { attempts: cur?.attempts ?? 1, last: cur?.last ?? Date.now(), passed, best: Math.max(cur?.best ?? 0, score) },
  });
}

/** milisegundos que faltan para poder repetir la prueba (0 si ya se puede) */
export function retryWait(a: ExamAttempts | undefined, now = Date.now()): number {
  if (!a || a.passed) return 0;
  return Math.max(0, a.last + RETRY_HOURS * 3600_000 - now);
}

const PLACEMENT = (langId: string) => `placement:${langId}`;

export interface PlacementRecord {
  level: string;
  top: boolean;
  at: number;
  /** bySkill: aciertos de cada habilidad en el bloque (desde dic. 2026; las ubicaciones viejas no lo tienen); n: preguntas del bloque */
  path: { level: string; score: number; n?: number; bySkill?: SkillScore[] }[];
}

export async function getPlacement(langId: string, database: LingoDB = db) {
  return (await database.meta.get(PLACEMENT(langId)))?.value as PlacementRecord | undefined;
}

export async function savePlacement(langId: string, rec: PlacementRecord, database: LingoDB = db) {
  await database.meta.put({ key: PLACEMENT(langId), value: rec });
}
