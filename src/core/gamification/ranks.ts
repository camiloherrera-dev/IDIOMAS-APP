/**
 * Rangos y clases de Hanko (el sello personal japonés). El título junta los dos: «Escriba de Bambú».
 * - Rango = material del sello: uno por nivel del curso, se sube aprobando la prueba de ascenso.
 * - Clase = oficio con el sello: según el XP ganado desde el último ascenso; vuelve a Aprendiz al ascender.
 * Todo es por idioma: se puede ser Grabador de Bronce en chino y Aprendiz de Madera en alemán.
 * Las traducciones al chino, alemán, portugués, inglés y francés no las ha revisado un nativo todavía. Revisión con
 * IA del 22 dic. 2026: 篆刻师 (el oficio de tallar sellos) en vez de 刻印师; 掌印官 (el cargo) en vez de 掌印; «Mestre do
 * Selo» y «Maître du Sceau», porque «selador» en Brasil es un barniz y «scelleur» casi no se usa.
 */

export interface Named {
  es: string;
  zh: string;
  de: string;
  pt: string;
  en: string;
  fr: string;
}

/** colores del material: cuerpo de la mascota, fondo y borde de la etiqueta, y su texto */
export interface Material extends Named {
  body: string;
  bg: string;
  bd: string;
  fg: string;
}

/** rango n = niveles ascendidos (0 = Madera, el inicial) */
export const RANKS: Material[] = [
  {
    es: 'Madera',
    zh: '木',
    de: 'Holz',
    pt: 'Madeira',
    en: 'Wood',
    fr: 'Bois',
    body: '#E3C9A3',
    bg: '#EBD9BE',
    bd: '#9C7449',
    fg: '#6B4A2B',
  },
  {
    es: 'Bambú',
    zh: '竹',
    de: 'Bambus',
    pt: 'Bambu',
    en: 'Bamboo',
    fr: 'Bambou',
    body: '#DCE6BD',
    bg: '#DDE8C7',
    bd: '#6E8B3D',
    fg: '#3F5A1E',
  },
  {
    es: 'Piedra',
    zh: '石',
    de: 'Stein',
    pt: 'Pedra',
    en: 'Stone',
    fr: 'Pierre',
    body: '#ECE3D2',
    bg: '#E8E1D4',
    bd: '#8A8172',
    fg: '#4A443A',
  },
  {
    es: 'Bronce',
    zh: '铜',
    de: 'Bronze',
    pt: 'Bronze',
    en: 'Bronze',
    fr: 'Bronze',
    body: '#E2BC93',
    bg: '#EBCFB0',
    bd: '#A0622D',
    fg: '#6E3F16',
  },
  {
    es: 'Plata',
    zh: '银',
    de: 'Silber',
    pt: 'Prata',
    en: 'Silver',
    fr: 'Argent',
    body: '#E6EAEE',
    bg: '#ECEFF2',
    bd: '#8E99A4',
    fg: '#4A5560',
  },
  {
    es: 'Oro',
    zh: '金',
    de: 'Gold',
    pt: 'Ouro',
    en: 'Gold',
    fr: 'Or',
    body: '#F3DC94',
    bg: '#F6E3B0',
    bd: '#C8973E',
    fg: '#7A5714',
  },
  {
    es: 'Jade',
    zh: '玉',
    de: 'Jade',
    pt: 'Jade',
    en: 'Jade',
    fr: 'Jade',
    body: '#C3E3D3',
    bg: '#D3EBE1',
    bd: '#2F7D6B',
    fg: '#1D5245',
  },
];

/**
 * Clases por XP desde el último ascenso. Los umbrales no son fijos: son una fracción de la
 * «base» del nivel que estudias (lo que dan sus lecciones bien hechas más el repaso normal).
 * - Solo con lecciones y repaso llegas a Calígrafo, y a Guardasellos si casi no fallas.
 * - Maestro Sellador pide un 25 % por encima de la base: misiones, reto semanal, práctica, lecturas, jefes.
 */
export const CLASSES: (Named & { factor: number })[] = [
  { es: 'Aprendiz', zh: '学徒', de: 'Lehrling', pt: 'Aprendiz', en: 'Apprentice', fr: 'Apprenti', factor: 0 },
  { es: 'Copista', zh: '抄写员', de: 'Kopist', pt: 'Copista', en: 'Copyist', fr: 'Copiste', factor: 0.08 },
  { es: 'Escriba', zh: '书吏', de: 'Schreiber', pt: 'Escriba', en: 'Scribe', fr: 'Scribe', factor: 0.22 },
  { es: 'Grabador', zh: '篆刻师', de: 'Graveur', pt: 'Gravador', en: 'Engraver', fr: 'Graveur', factor: 0.42 },
  { es: 'Calígrafo', zh: '书法家', de: 'Kalligraf', pt: 'Calígrafo', en: 'Calligrapher', fr: 'Calligraphe', factor: 0.65 },
  {
    es: 'Guardasellos',
    zh: '掌印官',
    de: 'Siegelbewahrer',
    pt: 'Guardião do Selo',
    en: 'Sealkeeper',
    fr: 'Gardien du Sceau',
    factor: 0.9,
  },
  {
    es: 'Maestro Sellador',
    zh: '宗师',
    de: 'Siegelmeister',
    pt: 'Mestre do Selo',
    en: 'Seal Master',
    fr: 'Maître du Sceau',
    factor: 1.25,
  },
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
  // en niveles con poco contenido el redondeo dejaría varias clases en 0: cada una pide al menos 10 XP más
  const t = CLASSES.map((c) => Math.round((c.factor * base) / 100) * 100);
  for (let i = 1; i < t.length; i++) t[i] = Math.max(t[i], t[i - 1] + 10);
  return t;
}

/**
 * Sellos de maestría: los rangos que el curso todavía no cubre con niveles no se ganan con
 * contenido nuevo, sino dominando el que ya existe. Así Jade significa lo mismo en todos los
 * idiomas: «dominaste todo lo que este curso enseña». Si el curso crece, la prueba del nivel
 * nuevo da el sello que tocaba y los de maestría se corren un lugar (nadie baja de rango).
 */
export interface MasteryGoal {
  /** fracción del vocabulario del curso que debe estar «sabida» (la memoria la sostiene 3 semanas o más) */
  vocab: number;
  /** nota mínima en el simulacro del último nivel del curso */
  sim?: number;
  /** vencer a todos los jefes de unidad */
  bosses?: boolean;
  /** tener la clase más alta (Maestro Sellador) en el rango actual */
  maxClass?: boolean;
}

/** requisitos del sello `rank` cuando el curso tiene `levels` niveles; undefined si se gana con un nivel */
export function masteryGoal(rank: number, levels: number): MasteryGoal | undefined {
  const top = RANKS.length - 1;
  if (rank <= levels || rank > top) return undefined;
  const fromTop = top - rank; // 0 = Jade
  if (fromTop === 0) return { vocab: 0.95, bosses: true, maxClass: true };
  if (fromTop === 1) return { vocab: 0.8, sim: 0.8 };
  if (fromTop === 2) return { vocab: 0.6, sim: 0.7 };
  return { vocab: 0.4, sim: 0.6 };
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

/** «de Bois», «d’Or» */
const deFr = (w: string) => `${/^[AEIOUÉ]/.test(w) ? 'd’' : 'de '}${w}`;

/** «Escriba de Bambú» */
export function titleEs(rank: number, classIndex: number) {
  return `${CLASSES[classIndex].es} de ${RANKS[Math.min(rank, RANKS.length - 1)].es}`;
}

/**
 * El título en el idioma que se estudia: 竹印书吏 · Bambus-Schreiber · Escriba de Bambu · Bamboo Scribe.
 * Para un idioma sin traducción de títulos devuelve undefined (se muestra solo el español).
 */
export function titleTarget(rank: number, classIndex: number, langId: string): string | undefined {
  const r = RANKS[Math.min(rank, RANKS.length - 1)];
  const c = CLASSES[classIndex];
  switch (langId) {
    case 'zh':
      return `${r.zh}印${c.zh}`;
    case 'de':
      return `${r.de}-${c.de}`;
    case 'pt':
      return `${c.pt} de ${r.pt}`;
    case 'en':
      return `${r.en} ${c.en}`;
    case 'fr':
      return `${c.fr} ${deFr(r.fr)}`;
    default:
      return undefined;
  }
}

/** el sello en el idioma que se estudia: 竹印 · Bambussiegel · Selo de Bambu · Bamboo Seal · Sceau de Bambou */
export function materialTarget(rank: number, langId: string): string | undefined {
  const r = RANKS[Math.min(rank, RANKS.length - 1)];
  switch (langId) {
    case 'zh':
      return `${r.zh}印`;
    case 'de':
      return `${r.de}siegel`;
    case 'pt':
      return `Selo de ${r.pt}`;
    case 'en':
      return `${r.en} Seal`;
    case 'fr':
      return `Sceau ${deFr(r.fr)}`;
    default:
      return undefined;
  }
}

/** nombre del material («Bambú»), en el idioma que se estudia si la inmersión está encendida */
export function rankName(rank: Named, langId: string, immersion = false): string {
  return (immersion && rank[langId as keyof Named]) || rank.es;
}

/** «Sello de Bambú», o en el idioma que se estudia si la inmersión está encendida */
export const sealName = (rank: number, langId: string, immersion = false): string =>
  (immersion && materialTarget(rank, langId)) || `Sello de ${RANKS[Math.min(rank, RANKS.length - 1)].es}`;

/** «Sello de Bambú» (+ «· 竹印» en chino) */
export function materialLabel(rank: number, langId: string) {
  const r = RANKS[Math.min(rank, RANKS.length - 1)];
  return `Sello de ${r.es}${langId === 'zh' ? ` · ${r.zh}印` : ''}`;
}

/** título completo para mostrar */
export function title(rank: number, classIndex: number, langId: string) {
  return { es: titleEs(rank, classIndex), target: titleTarget(rank, classIndex, langId) };
}
