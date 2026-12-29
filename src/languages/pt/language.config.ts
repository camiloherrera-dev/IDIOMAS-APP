import { lazy } from 'react';
import { buildContent } from '@/core/content/build';
import type { LanguagePack } from '@/core/types';
import { ptConjugatePlugin } from './exercises/Conjugate';

const pt: LanguagePack = {
  id: 'pt',
  name: 'Portugués',
  nativeName: 'Português',
  glyph: 'Pt',
  flag: '🇧🇷',
  locale: 'pt-BR',
  direction: 'ltr',
  script: 'latin',
  wordSeparator: ' ',
  features: { conjugation: true, gender: true, romanization: null },
  theme: {
    accent: 'oklch(0.5 0.115 160)',
    accentDark: 'oklch(0.76 0.13 160)',
    secondary: 'oklch(0.86 0.15 95)',
  },
  levels: [
    { id: 'A1', name: 'A1 · Principiante' },
    { id: 'A2', name: 'A2 · Básico' },
    { id: 'B1', name: 'B1 · Intermedio' },
    { id: 'B2', name: 'B2 · Intermedio alto' },
  ],
  answerCheck: { diacritics: 'lenient', typoTolerance: true },
  loadContent: (parts) =>
    buildContent(
      {
        units: import.meta.glob('./content/units/*.json', { import: 'default' }),
        vocab: import.meta.glob('./content/vocab/*.json', { import: 'default' }),
        grammar: import.meta.glob<string>('./content/grammar/*.md', { query: '?raw', import: 'default' }),
        legacy: () => import('./content/legacy.json').then((m) => m.default),
        glossary: () => import('./content/glossary.json').then((m) => m.default),
        legacyLessons: () => import('./content/legacy-lessons.json').then((m) => m.default),
        exams: import.meta.glob('./content/exams/*.json', { import: 'default' }),
      },
      parts,
    ),
  exercises: [ptConjugatePlugin],
  tools: [
    {
      id: 'conjugacion',
      title: 'Tabla de conjugación',
      description: 'Todos los tiempos, con los tres subjuntivos y la palabra que los pide.',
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

export default pt;
