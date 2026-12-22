import { lazy } from 'react';
import { buildContent } from '@/core/content/build';
import type { LanguagePack } from '@/core/types';
import { frenchIntroFacts, frenchWordGrammar } from './utils/grammar';

/**
 * Francés para hispanohablantes, de A1 a B2 (PLAN_CURSO_FRANCES.md). El contenido se genera con
 * content-src/fr/build.py. En preparación: no se muestra en la app publicada hasta que A1 tenga audio y esté
 * revisado (ver src/languages/index.ts).
 */
const fr: LanguagePack = {
  id: 'fr',
  draft: true,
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
    accent: 'oklch(0.5 0.13 255)',
    accentDark: 'oklch(0.76 0.11 255)',
    secondary: 'oklch(0.7 0.16 25)',
  },
  levels: [
    { id: 'A1', name: 'A1 · Principiante' },
    { id: 'A2', name: 'A2 · Básico' },
    { id: 'B1', name: 'B1 · Intermedio' },
  ],
  // en francés las tildes cambian el sentido (a / à, ou / où): una tilde mal es un error con pista
  answerCheck: {
    diacritics: 'strict',
    diacriticsFeedback: 'Revisa las tildes: en francés cambian la palabra (a / à, ou / où).',
    typoTolerance: true,
  },
  normalizeAnswer: (s) => s.replace(/[’‘]/g, "'").replace(/\s+([?!:;])/g, '$1'),
  loadContent: () =>
    buildContent({
      units: import.meta.glob('./content/units/*.json', { import: 'default' }),
      vocab: import.meta.glob('./content/vocab/*.json', { import: 'default' }),
      grammar: import.meta.glob<string>('./content/grammar/*.md', { query: '?raw', import: 'default' }),
      legacy: () => import('./content/legacy.json').then((m) => m.default),
      legacyLessons: () => import('./content/legacy-lessons.json').then((m) => m.default),
    }),
  wordGrammar: frenchWordGrammar,
  introFacts: frenchIntroFacts,
  wordFilter: {
    label: 'Género',
    options: [
      { value: 'm', label: 'masculino' },
      { value: 'f', label: 'femenino' },
    ],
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
