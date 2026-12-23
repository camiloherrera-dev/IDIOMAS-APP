import { lazy } from 'react';
import { buildContent } from '@/core/content/build';
import type { LanguagePack } from '@/core/types';
import { frGenderPlugin } from './exercises/Gender';
import { frenchIntroFacts, frenchWordGrammar } from './utils/grammar';

/**
 * Francés para hispanohablantes, de A1 a B2 (PLAN_CURSO_FRANCES.md). El contenido se genera con
 * content-src/fr/build.py. Publicado «en preparación» (pedido de Camilo, 21 dic. 2026): A1 a B2 con contenido, sin audio
 * grabado todavía (usa la voz del dispositivo). Cuando haya audio y revisión, se quita `preparing`.
 */
const fr: LanguagePack = {
  id: 'fr',
  preparing: {
    upcoming: [],
    note: 'El audio ya está grabado; falta la revisión completa del contenido y las pruebas de nivel.',
  },
  name: 'Francés',
  nativeName: 'Français',
  glyph: 'Fr',
  flag: '🇫🇷',
  locale: 'fr-FR',
  direction: 'ltr',
  script: 'latin',
  wordSeparator: ' ',
  features: { conjugation: true, gender: true, romanization: null },
  theme: {
    // frambuesa: el azul quedaba igual al del alemán (250) en la lista de idiomas
    accent: 'oklch(0.5 0.15 355)',
    accentDark: 'oklch(0.75 0.12 355)',
    secondary: 'oklch(0.8 0.1 245)',
  },
  levels: [
    { id: 'A1', name: 'A1 · Principiante' },
    { id: 'A2', name: 'A2 · Básico' },
    { id: 'B1', name: 'B1 · Intermedio' },
    { id: 'B2', name: 'B2 · Intermedio alto' },
  ],
  // en francés las tildes cambian el sentido (a / à, ou / où): una tilde mal es un error con pista
  answerCheck: {
    diacritics: 'strict',
    diacriticsFeedback: 'Revisa las tildes: en francés cambian la palabra (a / à, ou / où).',
    typoTolerance: true,
  },
  normalizeAnswer: (s) => s.replace(/[’‘]/g, "'").replace(/\s+([?!:;])/g, '$1'),
  loadContent: (parts) =>
    buildContent(
      {
        units: import.meta.glob('./content/units/*.json', { import: 'default' }),
        vocab: import.meta.glob('./content/vocab/*.json', { import: 'default' }),
        grammar: import.meta.glob<string>('./content/grammar/*.md', { query: '?raw', import: 'default' }),
        legacy: () => import('./content/legacy.json').then((m) => m.default),
        legacyLessons: () => import('./content/legacy-lessons.json').then((m) => m.default),
      },
      parts,
    ),
  wordGrammar: frenchWordGrammar,
  introFacts: frenchIntroFacts,
  wordFilter: {
    label: 'Género',
    options: [
      { value: 'm', label: 'masculino' },
      { value: 'f', label: 'femenino' },
    ],
  },
  exercises: [frGenderPlugin],
  // el género se aprende produciéndolo: cada sustantivo trae un ejercicio de un / une (también los de l')
  drills: (term) => {
    const x = (term.extra ?? {}) as { gender?: string; plural?: string };
    const m = /^(le |la |l')(.+)$/.exec(term.term);
    if (term.pos !== 'sustantivo' || !m || !['m', 'f'].includes(x.gender ?? '') || x.plural === 'solo plural') return [];
    const differs = /En francés es (masculino|femenino)/.test(term.notes ?? '');
    return [
      {
        type: 'fr-gender',
        noun: m[2],
        meaning: term.meaning.es,
        article: x.gender === 'm' ? 'un' : 'une',
        shown: term.term,
        ...(differs ? { differs } : {}),
      },
    ];
  },
  tools: [
    {
      id: 'conjugacion',
      title: 'Tabla de conjugación',
      description: 'Todos los tiempos, con el auxiliar del passé composé y lo que pide el subjuntivo.',
      Component: lazy(() => import('./tools/ConjugationTool')),
    },
    {
      id: 'falsos-amigos',
      title: 'Falsos amigos',
      description: 'Palabras que se parecen al español pero significan otra cosa.',
      Component: lazy(() => import('./tools/FalseFriendsTool')),
    },
  ],
};

export default fr;
