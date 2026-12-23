import { buildContent } from '@/core/content/build';
import type { LanguagePack } from '@/core/types';
import { englishWordGrammar } from './utils/grammar';
import { normalizeEnglish } from './utils/normalize';

/**
 * Inglés para hispanohablantes, de A1 a C1 (PLAN_CURSO_INGLES.md, versión 2). El contenido se genera con
 * content-src/en/build.py. La pista de examen (IELTS o TOEFL) se agrega como nivel cuando se elija; ese nivel
 * no debe dar sello (con cinco niveles de curso los sellos llegan hasta Oro y Jade es de maestría).
 */
const en: LanguagePack = {
  id: 'en',
  name: 'Inglés',
  nativeName: 'English',
  glyph: 'En',
  flag: '🇺🇸',
  locale: 'en-US',
  direction: 'ltr',
  script: 'latin',
  wordSeparator: ' ',
  features: { conjugation: false, gender: false, romanization: null },
  // en preparación: no se muestra en la app publicada hasta que A1 esté completo (ver src/languages/index.ts)
  theme: {
    accent: 'oklch(0.48 0.12 290)',
    accentDark: 'oklch(0.75 0.11 290)',
    secondary: 'oklch(0.82 0.13 75)',
  },
  levels: [
    { id: 'A1', name: 'A1 · Principiante' },
    { id: 'A2', name: 'A2 · Básico' },
    { id: 'B1', name: 'B1 · Intermedio' },
    { id: 'B2', name: 'B2 · Intermedio alto' },
    { id: 'C1', name: 'C1 · Avanzado' },
  ],
  // A1 a B1 siguen la NGSL y B2 y C1 la NAWL (listas por frecuencia, no por nivel oficial)
  coverage: [
    { level: 'A1', label: 'A1' },
    { level: 'A2', label: 'A2' },
    { level: 'B1', label: 'B1' },
    { level: 'B2', label: 'B2' },
    { level: 'C1', label: 'C1' },
  ],
  answerCheck: { diacritics: 'lenient', typoTolerance: true },
  normalizeAnswer: normalizeEnglish,
  loadContent: (parts) =>
    buildContent(
      {
        units: import.meta.glob('./content/units/*.json', { import: 'default' }),
        vocab: import.meta.glob('./content/vocab/*.json', { import: 'default' }),
        grammar: import.meta.glob<string>('./content/grammar/*.md', { query: '?raw', import: 'default' }),
        legacy: () => import('./content/legacy.json').then((m) => m.default),
        legacyLessons: () => import('./content/legacy-lessons.json').then((m) => m.default),
        exams: import.meta.glob('./content/exams/*.json', { import: 'default' }),
      },
      parts,
    ),
  wordGrammar: englishWordGrammar,
  introFacts: (t) => englishWordGrammar(t)?.facts ?? [],
};

export default en;
