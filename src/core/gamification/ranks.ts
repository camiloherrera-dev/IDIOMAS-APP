/**
 * Rangos y clases. El título junta los dos: «Diablo Trascendente».
 * - Rango: uno por nivel del curso, y se sube aprobando la prueba de ascenso del nivel.
 * - Clase: según el XP ganado desde el último ascenso; vuelve a Bestia con cada rango nuevo.
 */

export interface Named {
  es: string;
  zh: string;
  py: string;
}

/** rango n = niveles ascendidos (0 = ninguno) */
/** `adj`/`adjF`: el rango como adjetivo, en masculino y femenino (para «Bestia Despertada») */
export const RANKS: (Named & { adj: string; adjF: string })[] = [
  { es: 'Durmiente', adj: 'Durmiente', adjF: 'Durmiente', zh: '沉睡者', py: 'chénshuìzhě' },
  { es: 'Despertado', adj: 'Despertado', adjF: 'Despertada', zh: '觉醒者', py: 'juéxǐngzhě' },
  { es: 'Ascendido', adj: 'Ascendido', adjF: 'Ascendida', zh: '飞升者', py: 'fēishēngzhě' },
  { es: 'Trascendente', adj: 'Trascendente', adjF: 'Trascendente', zh: '超凡者', py: 'chāofánzhě' },
  { es: 'Supremo', adj: 'Supremo', adjF: 'Suprema', zh: '至尊', py: 'zhìzūn' },
  { es: 'Sagrado', adj: 'Sagrado', adjF: 'Sagrada', zh: '神圣者', py: 'shénshèngzhě' },
  { es: 'Divino', adj: 'Divino', adjF: 'Divina', zh: '神', py: 'shén' },
];

/** clases por XP desde el último ascenso */
export const CLASSES: (Named & { min: number; fem?: boolean })[] = [
  { es: 'Bestia', zh: '野兽', py: 'yěshòu', min: 0, fem: true },
  { es: 'Monstruo', zh: '怪物', py: 'guàiwù', min: 1_500 },
  { es: 'Demonio', zh: '恶魔', py: 'èmó', min: 5_000 },
  { es: 'Diablo', zh: '魔鬼', py: 'móguǐ', min: 12_000 },
  { es: 'Tirano', zh: '暴君', py: 'bàojūn', min: 25_000 },
  { es: 'Terror', zh: '恐怖', py: 'kǒngbù', min: 45_000 },
  { es: 'Titán', zh: '泰坦', py: 'tàitǎn', min: 75_000 },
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

/** «Diablo Trascendente» / «超凡魔鬼» */
export function title(rank: number, classIndex: number) {
  const r = RANKS[Math.min(rank, RANKS.length - 1)];
  const c = CLASSES[classIndex];
  return {
    es: `${c.es} ${c.fem ? r.adjF : r.adj}`,
    zh: `${r.zh.replace(/者$/, '')}${c.zh}`,
    py: `${r.py.replace(/zhě$/, '')} ${c.py}`,
  };
}
