/**
 * Rangos y clases, en inglés y en chino. El título junta los dos: «Transcendent Devil» (超凡魔鬼).
 * - Rango: uno por nivel del curso, y se sube aprobando la prueba de ascenso del nivel.
 * - Clase: según el XP ganado desde el último ascenso; vuelve a Beast con cada rango nuevo.
 */

export interface Named {
  /** nombre en inglés (como en las novelas de este estilo) */
  en: string;
  zh: string;
  py: string;
}

/** rango n = niveles ascendidos (0 = ninguno) */
export const RANKS: Named[] = [
  { en: 'Sleeper', zh: '沉睡者', py: 'chénshuìzhě' },
  { en: 'Awakened', zh: '觉醒者', py: 'juéxǐngzhě' },
  { en: 'Ascended', zh: '飞升者', py: 'fēishēngzhě' },
  { en: 'Transcendent', zh: '超凡者', py: 'chāofánzhě' },
  { en: 'Supreme', zh: '至尊', py: 'zhìzūn' },
  { en: 'Sacred', zh: '神圣者', py: 'shénshèngzhě' },
  { en: 'Divine', zh: '神', py: 'shén' },
];

/**
 * Clases por XP desde el último ascenso. Los umbrales no son fijos: son una fracción de la
 * «base» del nivel que estudias (lo que dan sus lecciones bien hechas más el repaso normal).
 * - Solo con lecciones y repaso llegas a Tyrant, y a Terror si casi no fallas.
 * - Titan pide un 25 % por encima de la base: misiones, reto semanal, práctica, lecturas, jefes.
 */
export const CLASSES: (Named & { factor: number })[] = [
  { en: 'Beast', zh: '野兽', py: 'yěshòu', factor: 0 },
  { en: 'Monster', zh: '怪物', py: 'guàiwù', factor: 0.08 },
  { en: 'Demon', zh: '恶魔', py: 'èmó', factor: 0.22 },
  { en: 'Devil', zh: '魔鬼', py: 'móguǐ', factor: 0.42 },
  { en: 'Tyrant', zh: '暴君', py: 'bàojūn', factor: 0.65 },
  { en: 'Terror', zh: '恐怖', py: 'kǒngbù', factor: 0.9 },
  { en: 'Titan', zh: '泰坦', py: 'tàitǎn', factor: 1.25 },
];

/** XP por ejercicio acertado contando el bono de racha (10 + 5 cada 5), y por lección completa y perfecta */
const XP_PER_EXERCISE = 11;
const XP_PER_LESSON = 25;
/** el repaso de tarjetas mientras estudias un nivel suma más o menos un 20 % sobre las lecciones */
const REVIEW_SHARE = 0.2;

/** base de un nivel a partir de cuántos ejercicios tienen sus lecciones */
export function levelBase(lessons: number, exercises: number): number {
  return Math.round((exercises * XP_PER_EXERCISE + lessons * XP_PER_LESSON) * (1 + REVIEW_SHARE));
}

/** XP mínimo de cada clase para una base (redondeado a centenas) */
export function classThresholds(base: number): number[] {
  return CLASSES.map((c) => Math.round((c.factor * base) / 100) * 100);
}

/** nota mínima en la prueba de ascenso */
export const ASCENT_SCORE = 0.7;

export const rankMarkId = (langId: string, n: number) => `rank:${langId}:${n}`;

export function classOf(xp: number, thresholds: number[]) {
  let i = 0;
  while (i + 1 < CLASSES.length && xp >= thresholds[i + 1]) i++;
  const next = i + 1 < CLASSES.length ? { ...CLASSES[i + 1], min: thresholds[i + 1] } : undefined;
  return {
    index: i,
    cls: { ...CLASSES[i], min: thresholds[i] },
    next,
    /** avance hacia la siguiente clase, 0 a 1 (1 en Titan) */
    progress: next ? (xp - thresholds[i]) / (next.min - thresholds[i]) : 1,
    toNext: next ? next.min - xp : 0,
    thresholds,
  };
}

/** «Transcendent Devil» / «超凡魔鬼» */
export function title(rank: number, classIndex: number) {
  const r = RANKS[Math.min(rank, RANKS.length - 1)];
  const c = CLASSES[classIndex];
  return {
    en: `${r.en} ${c.en}`,
    zh: `${r.zh.replace(/者$/, '')}${c.zh}`,
    py: `${r.py.replace(/zhě$/, '')} ${c.py}`,
  };
}
