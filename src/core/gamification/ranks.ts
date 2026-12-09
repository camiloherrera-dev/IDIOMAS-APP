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

/** clases por XP desde el último ascenso */
export const CLASSES: (Named & { min: number })[] = [
  { en: 'Beast', zh: '野兽', py: 'yěshòu', min: 0 },
  { en: 'Monster', zh: '怪物', py: 'guàiwù', min: 1_500 },
  { en: 'Demon', zh: '恶魔', py: 'èmó', min: 5_000 },
  { en: 'Devil', zh: '魔鬼', py: 'móguǐ', min: 12_000 },
  { en: 'Tyrant', zh: '暴君', py: 'bàojūn', min: 25_000 },
  { en: 'Terror', zh: '恐怖', py: 'kǒngbù', min: 45_000 },
  { en: 'Titan', zh: '泰坦', py: 'tàitǎn', min: 75_000 },
];

/** nota mínima en la prueba de ascenso */
export const ASCENT_SCORE = 0.7;

export const rankMarkId = (langId: string, n: number) => `rank:${langId}:${n}`;

export function classOf(xp: number) {
  let i = 0;
  while (i + 1 < CLASSES.length && xp >= CLASSES[i + 1].min) i++;
  const next = CLASSES[i + 1];
  return {
    index: i,
    cls: CLASSES[i],
    next,
    /** avance hacia la siguiente clase, 0 a 1 (1 en Titán) */
    progress: next ? (xp - CLASSES[i].min) / (next.min - CLASSES[i].min) : 1,
    toNext: next ? next.min - xp : 0,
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
