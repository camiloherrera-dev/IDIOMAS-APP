import type { ExerciseData, LanguagePack, Sentence } from '../types';
import { parseSentence, plainSentence, sentenceWords } from './sentences';
import { shuffleArray } from './random';
import type { SessionItem } from './index';

type Rand = () => number;

/**
 * Preguntas del banco de repaso de gramática: cada frase trae el tramo que se evalúa entre [corchetes] y las
 * opciones malas escritas a mano (`wrong`), que son los errores típicos de ese punto y no palabras sueltas.
 * De una misma frase salen cuatro preguntas distintas:
 * - gap: completar el hueco eligiendo;
 * - write: escribir la forma que falta (solo si la frase trae pista);
 * - correct: reconocer la traducción correcta entre frases con errores típicos;
 * - order: ordenar la frase con palabras de sobra tomadas de los errores.
 */
export const REVIEW_KINDS = ['gap', 'write', 'correct', 'order'] as const;
export type ReviewKind = (typeof REVIEW_KINDS)[number];

/** una opción mala en el sitio de la respuesta: tras un apóstrofo no va espacio y, sin él, sí */
function fill(wrong: string, answer: string, after: string): string {
  const elided = (w: string) => /['’]$/.test(w);
  if (elided(wrong)) return wrong + after.trimStart();
  return elided(answer) && /^\p{L}/u.test(after) ? `${wrong} ${after}` : wrong + after;
}

export function reviewExercise(kind: ReviewKind, s: Sentence, lang: LanguagePack, rand: Rand): ExerciseData | undefined {
  const m = /^([^[]*)\[(.+)\]([^\]]*)$/.exec(s.text.trim());
  if (!m || !s.wrong?.length) return undefined;
  const [before, after] = [m[1], m[3]];
  const answer = m[2].replace(/[[\]]/g, '');
  const plain = plainSentence(s, lang);
  const pick = (right: string, bad: string[]) => {
    const options = shuffleArray([right, ...bad], rand);
    return { options, answer: options.indexOf(right) };
  };

  if (kind === 'gap')
    return {
      type: 'multiple-choice',
      question: 'Completa la frase',
      prompt: `${before}____${after}`,
      targetPrompt: true,
      context: s.hint ? `${s.tr} (${s.hint})` : s.tr,
      reveal: plain,
      ...pick(answer, s.wrong),
    };

  if (kind === 'write') {
    if (!s.hint) return undefined;
    return {
      type: 'translate-write',
      question: 'Escribe lo que falta',
      prompt: `${before}____${after}`,
      context: s.tr,
      hint: `Pista: ${s.hint}`,
      answers: [answer, plain],
      reveal: plain,
      exact: true,
    };
  }

  if (kind === 'correct')
    return {
      type: 'multiple-choice',
      question: '¿Cuál es la traducción correcta?',
      prompt: s.tr,
      reveal: plain,
      ...pick(
        plain,
        s.wrong.map((w) => `${before}${fill(w, answer, after)}`),
      ),
    };

  if (s.freeOrder) return undefined;
  const words = sentenceWords(parseSentence(s));
  // con comas o muy corta hay más de un orden posible, o ninguno que pensar
  if (words.length < 4 || words.length > 9 || /[,;:]|[.?!]\s*\S/.test(plain)) return undefined;
  const has = new Set(words.map((w) => w.toLowerCase()));
  const extra = [...new Set(s.wrong.flatMap((w) => w.split(/\s+/)))].filter((w) => !has.has(w.toLowerCase()));
  if (!extra.length) return undefined;
  return { type: 'word-order', prompt: s.tr, words, distractors: shuffleArray(extra, rand).slice(0, 2) };
}

/** una pregunta por frase, alternando los formatos para que salgan parejos */
export function reviewItems(sentences: Sentence[], lang: LanguagePack, rand: Rand, prefix: string): SessionItem[] {
  const used = new Map<ReviewKind, number>(REVIEW_KINDS.map((k) => [k, 0]));
  return shuffleArray(sentences, rand).flatMap((s, i) => {
    const kinds = shuffleArray([...REVIEW_KINDS], rand).sort((a, b) => used.get(a)! - used.get(b)!);
    for (const kind of kinds) {
      const data = reviewExercise(kind, s, lang, rand);
      if (!data) continue;
      used.set(kind, used.get(kind)! + 1);
      return [{ kind: 'exercise' as const, key: `${prefix}-q${i}`, data: s.skill ? { ...data, skill: s.skill } : data }];
    }
    return [];
  });
}
