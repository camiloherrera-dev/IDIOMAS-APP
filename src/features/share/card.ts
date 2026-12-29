import { APP_HOST, APP_SLOGAN } from '@/core/brand';
import { CLASSES, RANKS, titleEs, titleTarget } from '@/core/gamification/ranks';

/** Tarjeta para compartir en historias: 1080 × 1920, con ~250 px libres arriba y abajo para la interfaz de Instagram. */
export const CARD_W = 1080;
export const CARD_H = 1920;
export const SAFE_TOP = 250;
export const SAFE_BOTTOM = CARD_H - 250;
/** margen lateral del texto */
export const TEXT_MAX = 880;

interface Base {
  /** fecha del logro (o el último día de la semana) */
  date: Date;
  /** solo si la persona marca la casilla; nunca el correo */
  name?: string;
}

export interface SealCard extends Base {
  /** `first`: el primer sello del idioma (al terminar la primera lección) */
  kind: 'rank' | 'class' | 'first';
  langId: string;
  /** «Alemán» */
  langName: string;
  /** «Deutsch» */
  langNative: string;
  rank: number;
  /** clase (0 = Aprendiz) */
  cls: number;
  /** nivel aprobado para ganar este sello («A2»); sin valor en los sellos de maestría y en Madera */
  level?: string;
}

export interface WeekCard extends Base {
  kind: 'week';
  /** lunes de la semana */
  from: Date;
  /** de lunes a domingo: ¿se estudió? */
  days: boolean[];
  minutes: number;
  lessons: number;
  words: number;
  reviews: number;
  /** idiomas estudiados esa semana («Chino», «Alemán») */
  langs: string[];
  /** rango más alto, para la mascota */
  rank: number;
}

export type ShareCard = SealCard | WeekCard;

const MONTHS = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

/** «23 de diciembre de 2026» (sin depender del idioma del dispositivo) */
export const longDate = (d: Date) => `${d.getDate()} de ${MONTHS[d.getMonth()]} de ${d.getFullYear()}`;

/** «15 – 21 de diciembre», «29 de diciembre – 4 de enero» */
export function weekRange(from: Date): string {
  const to = new Date(from.getFullYear(), from.getMonth(), from.getDate() + 6);
  return from.getMonth() === to.getMonth()
    ? `${from.getDate()} – ${to.getDate()} de ${MONTHS[to.getMonth()]}`
    : `${from.getDate()} de ${MONTHS[from.getMonth()]} – ${to.getDate()} de ${MONTHS[to.getMonth()]}`;
}

const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/** «alemán», «chino» (sin «mandarín»: en la tarjeta se lee mejor corto) */
const langWord = (name: string) => lower(name).split(' ')[0];

export interface CardTexts {
  /** arriba, en versalitas: «ALEMÁN · DEUTSCH» */
  eyebrow: string;
  /** lo más grande: el título en el idioma, o «5 de 7 días» */
  title: string;
  /** el título en español, debajo */
  subtitle?: string;
  /** la frase que se entiende sin conocer la app: «Aprobé A2 de alemán» */
  line: string;
  /** «Camilo · 23 de diciembre de 2026» */
  footer: string;
  host: string;
  slogan: string;
  /** «SELLO DE BAMBÚ» */
  tag?: string;
  stats?: { value: string; label: string }[];
}

const plural = (n: number, one: string, many: string) => `${n === 1 ? one : many}`;

export function cardTexts(c: ShareCard): CardTexts {
  const footer = [c.name?.trim(), c.kind === 'week' ? weekRange(c.from) : longDate(c.date)].filter(Boolean).join(' · ');
  if (c.kind === 'week') {
    const n = c.days.filter(Boolean).length;
    // sin ceros: solo lo que sí pasó
    const stats = [
      { n: c.minutes, one: 'minuto', many: 'minutos' },
      { n: c.lessons, one: 'lección', many: 'lecciones' },
      { n: c.words, one: 'palabra nueva', many: 'palabras nuevas' },
      { n: c.reviews, one: 'repaso', many: 'repasos' },
    ]
      .filter((s) => s.n > 0)
      .map((s) => ({ value: s.n.toLocaleString('es-CO'), label: plural(s.n, s.one, s.many) }));
    const langs = c.langs.map(langWord);
    // con tres idiomas o más la lista no cabe en un renglón: se dice cuántos
    const list =
      langs.length > 2 ? `${langs.length} idiomas` : langs.length === 2 ? `${langs[0]} y ${langs[1]}` : (langs[0] ?? '');
    return {
      eyebrow: 'MI SEMANA',
      title: `${n} de 7 días`,
      line: list ? `Estudié ${list} ${n === 7 ? 'todos los días' : plural(n, 'un día', `${n} días`)}` : 'Mi semana de estudio',
      footer,
      host: APP_HOST,
      slogan: APP_SLOGAN,
      stats,
    };
  }
  if (c.kind === 'first')
    return {
      eyebrow: 'MI PRIMER SELLO',
      title: c.langNative || c.langName,
      line: `Empecé a aprender ${langWord(c.langName)}`,
      footer,
      host: APP_HOST,
      slogan: APP_SLOGAN,
    };
  const r = RANKS[Math.min(c.rank, RANKS.length - 1)];
  const es = titleEs(c.rank, c.cls);
  const target = titleTarget(c.rank, c.cls, c.langId);
  const lang = langWord(c.langName);
  const line =
    c.kind === 'class'
      ? `Subí a ${CLASSES[c.cls].es} en ${lang}`
      : c.level
        ? `Aprobé ${c.level} de ${lang}`
        : c.rank === 0
          ? `Empecé a aprender ${lang}`
          : `Gané el Sello de ${r.es} en ${lang}`;
  return {
    eyebrow:
      c.langNative && c.langNative !== c.langName ? `${c.langName} · ${c.langNative}`.toUpperCase() : c.langName.toUpperCase(),
    title: target ?? es,
    subtitle: target ? es : undefined,
    line,
    footer,
    host: APP_HOST,
    slogan: APP_SLOGAN,
    tag: `SELLO DE ${r.es.toUpperCase()}`,
  };
}
