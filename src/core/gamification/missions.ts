import { addDays, computeStreak, dayKey } from './index';

/** lo que se puede medir del día para las misiones */
export interface DayMetrics {
  reviews: number;
  listen: number;
  produce: number;
  counts: Record<string, number>;
}

export interface MissionContext {
  langId: string;
  hasListen: boolean;
  hasProduce: boolean;
  hasReadings: boolean;
  hasWeak: boolean;
}

export interface MissionDef {
  id: string;
  title: string;
  target: number;
  /** a dónde ir para hacerla */
  to: string;
  /** misión de habilidad (escucha, lectura, escritura…): siempre sale al menos una */
  skill?: boolean;
  available: (c: MissionContext) => boolean;
  value: (m: DayMetrics) => number;
}

export const MISSION_XP = 30;
/** extra por completar las tres */
export const MISSION_FULL_BONUS = 50;
export const WEEKLY_XP = 200;
/** días de la semana con la meta cumplida para ganar el reto semanal */
export const WEEKLY_DAYS = 5;

const count = (k: string) => (m: DayMetrics) => m.counts[k] ?? 0;

export const MISSIONS: MissionDef[] = [
  { id: 'review30', title: 'Repasa 30 tarjetas', target: 30, to: '/repasar', available: () => true, value: (m) => m.reviews },
  {
    id: 'listen15',
    title: 'Repasa 15 tarjetas de escucha',
    target: 15,
    to: '/repasar',
    skill: true,
    available: (c) => c.hasListen,
    value: (m) => m.listen,
  },
  {
    id: 'produce10',
    title: 'Escribe 10 respuestas en el repaso',
    target: 10,
    to: '/repasar',
    skill: true,
    available: (c) => c.hasProduce,
    value: (m) => m.produce,
  },
  {
    id: 'reading1',
    title: 'Haz una lectura',
    target: 1,
    to: '/lecturas',
    skill: true,
    available: (c) => c.hasReadings,
    value: count('reading'),
  },
  {
    id: 'stroke5',
    title: 'Escribe 5 caracteres con el orden de trazos',
    target: 5,
    to: '/herramientas/trazos',
    skill: true,
    available: (c) => c.langId === 'zh',
    value: count('stroke'),
  },
  {
    id: 'tone10',
    title: 'Acierta en el entrenador de tonos 10 veces',
    target: 10,
    to: '/herramientas/tonos',
    skill: true,
    available: (c) => c.langId === 'zh',
    value: count('tone'),
  },
  { id: 'drill1', title: 'Refuerza tu punto débil', target: 1, to: '/', available: (c) => c.hasWeak, value: count('drill') },
  {
    id: 'perfect1',
    title: 'Termina una lección sin errores',
    target: 1,
    to: '/ruta',
    available: () => true,
    value: count('perfect'),
  },
  {
    id: 'practice1',
    title: 'Haz una práctica rápida',
    target: 1,
    to: '/practica',
    available: () => true,
    value: count('practice'),
  },
];

/** número pseudoaleatorio estable a partir de un texto */
function seeded(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

/** las 3 misiones del día: cambian cada día, y al menos una es de habilidad si hay */
export function dailyMissions(ctx: MissionContext, date = new Date(), defs = MISSIONS): MissionDef[] {
  const rand = seeded(`${dayKey(date)}:${ctx.langId}`);
  const pool = defs.filter((d) => d.available(ctx));
  const shuffled = pool
    .map((d) => ({ d, r: rand() }))
    .sort((a, b) => a.r - b.r)
    .map((x) => x.d);
  const pick: MissionDef[] = [];
  const skill = shuffled.find((d) => d.skill);
  if (skill) pick.push(skill);
  for (const d of shuffled) if (pick.length < 3 && !pick.includes(d)) pick.push(d);
  return pick;
}

/** lunes de la semana de `date`, YYYY-MM-DD */
export function mondayOf(date: Date): string {
  const d = new Date(date);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return dayKey(d);
}

/** días (YYYY-MM-DD) de la semana de `date` hasta hoy */
export function weekDays(date: Date): string[] {
  const start = new Date(`${mondayOf(date)}T12:00:00`);
  const today = dayKey(date);
  const out: string[] = [];
  for (let i = 0; i < 7; i++) {
    const k = dayKey(addDays(start, i));
    out.push(k);
    if (k === today) break;
  }
  return out;
}

/**
 * Racha de meta: días con la meta cumplida (o protegidos por un escudo).
 * Usa la misma regla que la racha normal: un hueco suelto por semana no la rompe.
 */
export function goalStreak(goalDays: Iterable<string>, today = new Date()) {
  return computeStreak(goalDays, today);
}

/**
 * ¿Hay que gastar un escudo en ayer? Sí si ayer no se cumplió la meta, anteayer sí (o estaba
 * protegido) y el congelador semanal no basta: contando ayer, la racha sería más larga que
 * con ayer vacío (suponiendo que hoy sí se cumple).
 */
export function shieldNeeded(goalDays: Set<string>, today = new Date()): string | undefined {
  const t = dayKey(today);
  const y = dayKey(addDays(today, -1));
  const yy = dayKey(addDays(today, -2));
  if (goalDays.has(y) || !goalDays.has(yy)) return undefined;
  const without = computeStreak([...goalDays, t], today).current;
  const withY = computeStreak([...goalDays, t, y], today).current;
  return withY > without + 1 ? y : undefined;
}

export interface Readiness {
  /** 0 a 1 */
  value: number;
  lessons: { done: number; total: number };
  words: { known: number; total: number };
  sim?: { score: number; best: number; at: number };
}

/** preparación para el examen: 35 % lecciones, 40 % palabras sabidas, 25 % mejor simulacro */
export function readiness(lessons: Readiness['lessons'], words: Readiness['words'], sim?: Readiness['sim']): Readiness {
  const l = lessons.total ? lessons.done / lessons.total : 0;
  const w = words.total ? words.known / words.total : 0;
  const s = sim?.best ?? 0;
  return { value: 0.35 * l + 0.4 * w + 0.25 * s, lessons, words, sim };
}

/** escala del examen oficial para una nota de simulacro (0 a 1); de momento solo HSK */
export function examScale(langId: string, level: string): { max: number; pass: number } | undefined {
  if (langId !== 'zh') return undefined;
  const n = Number(level.replace(/\D/g, ''));
  if (!n) return undefined;
  return n <= 2 ? { max: 200, pass: 120 } : { max: 300, pass: 180 };
}
