import { lazy } from 'react';
import { buildContent } from '@/core/content/build';
import type { LanguagePack } from '@/core/types';
import { deArticlePlugin } from './exercises/Article';
import { deGapPlugin } from './exercises/Gap';
import { germanWordGrammar } from './utils/grammar';
import { normalizeGerman } from './utils/normalize';

const de: LanguagePack = {
  id: 'de',
  name: 'Alemán',
  nativeName: 'Deutsch',
  glyph: 'De',
  flag: '🇩🇪',
  locale: 'de-DE',
  direction: 'ltr',
  script: 'latin',
  wordSeparator: ' ',
  features: { conjugation: true, gender: true, romanization: null },
  theme: {
    accent: 'oklch(0.5 0.12 250)',
    accentDark: 'oklch(0.76 0.11 250)',
    secondary: 'oklch(0.84 0.15 85)',
  },
  levels: [
    { id: 'A1', name: 'A1 · Principiante' },
    { id: 'A2', name: 'A2 · Básico' },
    { id: 'B1', name: 'B1 · Intermedio' },
    { id: 'B2', name: 'B2 · Intermedio alto' },
  ],
  // A1 a B1 siguen las listas del Goethe-Zertifikat; B2 no tiene lista oficial y se arma por temas del examen
  coverage: [
    { level: 'A1', label: 'A1' },
    { level: 'A2', label: 'A2' },
    { level: 'B1', label: 'B1' },
    { level: 'B2', label: 'B2' },
  ],
  // una diéresis olvidada (schon/schön) cuenta como "casi correcto"
  answerCheck: { diacritics: 'lenient', typoTolerance: true },
  normalizeAnswer: normalizeGerman,
  loadContent: (parts) =>
    buildContent(
      {
        units: import.meta.glob('./content/units/*.json', { import: 'default' }),
        vocab: import.meta.glob('./content/vocab/*.json', { import: 'default' }),
        grammar: import.meta.glob<string>('./content/grammar/*.md', { query: '?raw', import: 'default' }),
        exams: import.meta.glob('./content/exams/*.json', { import: 'default' }),
        legacy: () => import('./content/legacy.json').then((m) => m.default),
        legacyLessons: () => import('./content/legacy-lessons.json').then((m) => m.default),
      },
      parts,
    ),
  wordGrammar: germanWordGrammar,
  wordFilter: {
    label: 'Artículo',
    options: [
      { value: 'der', label: 'der' },
      { value: 'die', label: 'die' },
      { value: 'das', label: 'das' },
    ],
  },
  exercises: [deArticlePlugin, deGapPlugin],
  // el género se aprende produciéndolo: cada sustantivo trae su ejercicio de der/die/das
  drills: (term) => {
    const x = (term.extra ?? {}) as { gender?: string; plural?: string };
    const m = /^(der|die|das) (.+)$/.exec(term.term);
    if (term.pos !== 'sustantivo' || !m || !['m', 'f', 'n'].includes(x.gender ?? '')) return [];
    const plural = x.plural?.startsWith('die ') ? { plural: x.plural } : {};
    return [{ type: 'de-article', noun: m[2], meaning: term.meaning.es, article: m[1], ...plural }];
  },
  tools: [
    {
      id: 'casos',
      title: 'Tabla de casos',
      description: 'Artículos, pronombres y terminaciones en nominativo, acusativo, dativo y genitivo.',
      Component: lazy(() => import('./tools/CasesTool')),
    },
    {
      id: 'verbos-irregulares',
      title: 'Verbos irregulares',
      description: 'Presente, Präteritum y Perfekt de los verbos fuertes más usados.',
      Component: lazy(() => import('./tools/StrongVerbsTool')),
    },
    {
      id: 'preposiciones',
      title: 'Preposiciones y casos',
      description: 'Qué caso pide cada preposición, con ejemplos.',
      Component: lazy(() => import('./tools/PrepositionsTool')),
    },
  ],
};

export default de;
