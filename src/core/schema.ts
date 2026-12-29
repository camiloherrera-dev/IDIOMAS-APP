import { z } from 'zod';

/**
 * Esquemas del contenido. Este archivo no importa React para que
 * `scripts/validate-content.ts` pueda usarlo desde Node.
 */

export const exampleSchema = z.object({
  text: z.string().min(1),
  reading: z.string().optional(),
  translation: z.string().min(1),
});

export const termSchema = z.object({
  id: z.string().regex(/^[a-z]{2,3}(-[a-z0-9]+)+$/, 'id con formato <lang>-<nivel>-<nnnn>'),
  term: z.string().min(1),
  reading: z.string().optional(),
  traditional: z.string().optional(),
  meaning: z.object({ es: z.string().min(1) }).catchall(z.string()),
  pos: z.string().optional(),
  examples: z.array(exampleSchema).default([]),
  notes: z.string().optional(),
  tags: z.array(z.string()).default([]),
  level: z.string().optional(),
  extra: z.record(z.string(), z.unknown()).optional(),
});

/** Cualquier ejercicio: el tipo concreto se valida con el esquema de su plugin. */
export const exerciseBaseSchema = z.looseObject({ type: z.string().min(1) });

/**
 * Frase en contexto. `text` lleva las palabras separadas por espacios (también en
 * chino, para poder ordenarlas) y entre [corchetes] las palabras foco de la lección:
 * "我 [已经] 吃饭 了。". Los ejercicios se generan al vuelo a partir de ella.
 */
export const sentenceSchema = z.object({
  text: z.string().min(1),
  tr: z.string().min(1),
  reading: z.string().optional(),
  /** punto de gramática que practica esta frase (en un repaso que mezcla varios puntos) */
  skill: z.string().optional(),
  /** opciones incorrectas escritas a mano para el tramo entre corchetes (banco del repaso de gramática) */
  wrong: z.array(z.string().min(1)).min(2).optional(),
  /** pista para escribir el tramo entre corchetes, p. ej. el infinitivo; sin ella no se pide escribirlo */
  hint: z.string().optional(),
  /** la frase admite más de un orden («hoje», «aqui»…): no se pide ordenarla */
  freeOrder: z.boolean().optional(),
  /** opciones propias del punto para el hueco (banco con el formato fijado en cada frase) */
  choices: z.array(z.string()).optional(),
  /** la frase se pregunta ordenándola */
  order: z.boolean().optional(),
});

export const lessonSchema = z
  .object({
    id: z.string().min(1),
    unit: z.string().min(1),
    title: z.string().min(1),
    level: z.string().min(1),
    /** vocab: palabras nuevas; grammar: un punto gramatical; listening: escucha; reading: lectura con preguntas; review: repaso de la unidad */
    kind: z.enum(['vocab', 'grammar', 'listening', 'reading', 'review']).default('vocab'),
    /** id de una guía de gramática que sirve de introducción */
    intro: z.string().optional(),
    vocab: z.array(z.string()).default([]),
    /** ejercicios escritos a mano, en el orden del autor */
    exercises: z.array(exerciseBaseSchema).default([]),
    /** si true, el motor genera al vuelo los ejercicios de vocabulario (distintos cada vez) */
    drill: z.boolean().default(false),
    /** frases en contexto de las que se generan ejercicios */
    sentences: z.array(sentenceSchema).default([]),
    /** opciones extra para completar huecos (p. ej. otros conectores) */
    choices: z.array(z.string()).default([]),
    /** punto que practica la lección; alimenta el seguimiento de errores */
    skill: z.string().optional(),
    /** lección opcional: la siguiente se desbloquea sin haberla hecho */
    optional: z.boolean().default(false),
    /** repaso de gramática: en cada sesión se elige una frase por punto (el `skill` de cada frase) */
    sampleBySkill: z.boolean().default(false),
    /** cuántas frases de cada punto entran en la sesión; con 2 o más, al menos una es de escribir */
    perSkill: z.number().int().positive().default(1),
    /** cuántas preguntas tiene la sesión de gramática (por defecto 14) */
    questions: z.number().int().positive().optional(),
  })
  .refine((l) => l.exercises.length > 0 || l.drill || l.sentences.length > 0 || l.kind === 'review', {
    message: 'la lección no tiene ejercicios, frases ni drill',
  });

export const unitSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  description: z.string().min(1),
  level: z.string().min(1),
  /** false en las unidades de repaso: no tienen jefe ni cuentan para los jefes del sello de maestría */
  boss: z.boolean().default(true),
  lessons: z.array(lessonSchema).min(1),
});

export const guideFrontmatterSchema = z.object({
  title: z.string().min(1),
  summary: z.string().min(1),
  level: z.string().optional(),
  order: z.coerce.number().optional(),
});

// ---------- Ejercicios genéricos del núcleo ----------

export const multipleChoiceSchema = z.object({
  type: z.literal('multiple-choice'),
  question: z.string().optional(),
  prompt: z.string().min(1),
  promptReading: z.string().optional(),
  /** si true, el prompt está en el idioma meta y se puede escuchar */
  speakPrompt: z.boolean().optional(),
  /** el prompt está en el idioma meta pero no se lee en voz alta (p. ej. una frase con hueco) */
  targetPrompt: z.boolean().optional(),
  /** pista bajo el prompt (p. ej. la traducción de la frase con hueco) */
  context: z.string().optional(),
  /** frase completa en el idioma meta que se muestra, con audio, al comprobar */
  reveal: z.string().optional(),
  options: z.array(z.string().min(1)).min(2).max(6),
  answer: z.number().int().nonnegative(),
});

export const listenChooseSchema = z.object({
  type: z.literal('listen-choose'),
  question: z.string().optional(),
  audioText: z.string().min(1),
  /** si true, las opciones están en el idioma meta (escuchar y elegir lo que se dijo) */
  targetOptions: z.boolean().optional(),
  /** significado de lo que se oye: se muestra al comprobar */
  tr: z.string().optional(),
  /**
   * pronunciación: palabras que se distinguen por un solo sonido, en el mismo orden que `options`. En cada sesión se
   * sortea cuál suena (`shuffleChoices`) y, al comprobar, se pueden oír todas seguidas con su significado.
   */
  compare: z
    .array(z.object({ text: z.string().min(1), tr: z.string().min(1) }))
    .min(2)
    .max(4)
    .optional(),
  options: z.array(z.string().min(1)).min(2).max(6),
  answer: z.number().int().nonnegative(),
});

/**
 * Pares mínimos («¿Cuál oyes?»): dos o tres palabras que solo cambian en un sonido. Cuál suena se sortea al armar
 * la sesión (`answer`); al comprobar se oyen todas y se ve qué significa cada una.
 */
export const soundPairSchema = z
  .object({
    type: z.literal('sound-pair'),
    question: z.string().optional(),
    words: z
      .array(z.object({ text: z.string().min(1), tr: z.string().min(1) }))
      .min(2)
      .max(3),
    answer: z.number().int().nonnegative().optional(),
  })
  .refine((d) => new Set(d.words.map((w) => w.text)).size === d.words.length, { message: 'palabras repetidas' });

export const translateWriteSchema = z.object({
  type: z.literal('translate-write'),
  prompt: z.string().min(1),
  answers: z.array(z.string().min(1)).min(1),
  /** to-target: escribir en el idioma que se estudia; to-native: escribir en español */
  direction: z.enum(['to-target', 'to-native']).default('to-target'),
  hint: z.string().optional(),
  /** título propio del ejercicio (p. ej. «Escribe la forma que falta») */
  question: z.string().optional(),
  /** el enunciado está en el idioma meta (una frase con hueco) y esta es su traducción */
  context: z.string().optional(),
  /** frase completa que se muestra, con audio, al comprobar */
  reveal: z.string().optional(),
  /** una letra de más o de menos cuenta como error: se evalúa la forma («fiz», no «fez») */
  exact: z.boolean().optional(),
  /** dictado: en lugar de leer `prompt` se oye este texto; `prompt` (el significado) se muestra al comprobar */
  audioText: z.string().optional(),
});

export const wordOrderSchema = z.object({
  type: z.literal('word-order'),
  prompt: z.string().min(1),
  /** si está, la frase se escucha (dictado por orden) en lugar de leerse la traducción */
  audioText: z.string().optional(),
  /** palabras en el orden correcto */
  words: z.array(z.string().min(1)).min(2),
  distractors: z.array(z.string().min(1)).default([]),
});

export const matchPairsSchema = z.object({
  type: z.literal('match-pairs'),
  pairs: z
    .array(z.tuple([z.string().min(1), z.string().min(1)]))
    .min(3)
    .max(6),
});

/** diálogo que solo se escucha, con una pregunta al final (formato de los exámenes de escucha) */
export const dialogueSchema = z.object({
  type: z.literal('dialogue'),
  /** F y M alternan dos voces; N es el narrador */
  turns: z.array(z.object({ s: z.enum(['F', 'M', 'N']), text: z.string().min(1) })).min(1),
  /** pregunta en el idioma meta: se oye tras el diálogo */
  question: z.string().min(1),
  options: z.array(z.string().min(1)).min(2).max(4),
  answer: z.number().int().nonnegative(),
  /** de qué va, en español: se muestra al comprobar */
  tr: z.string().optional(),
  /** pruebas: cuántas veces se puede escuchar (sin subtítulo antes de responder) */
  maxPlays: z.number().int().positive().optional(),
  /** como el cuadernillo del examen: la pregunta se ve desde el principio y no se lee en voz alta */
  questionFirst: z.boolean().optional(),
});

/**
 * Lectura con una pregunta de comprensión. Varias preguntas sobre el mismo texto son
 * ejercicios seguidos con el mismo `text`. `text` lleva las palabras separadas por
 * espacios y los párrafos por saltos de línea; `py`, el pinyin palabra por palabra.
 */
export const readingSchema = z.object({
  type: z.literal('reading'),
  title: z.string().min(1),
  text: z.string().min(1),
  py: z.string().optional(),
  tr: z.string().min(1),
  question: z.string().min(1),
  options: z.array(z.string().min(1)).min(2).max(4),
  answer: z.number().int().nonnegative(),
  /** [número de pregunta, total] sobre este texto */
  part: z.tuple([z.number().int(), z.number().int()]).optional(),
  /** límite de tiempo en segundos (desde HSK 3) */
  seconds: z.number().positive().optional(),
});

/**
 * Escribir la respuesta exacta (pruebas de nivel): una palabra en el hueco `___`, la forma de una palabra
 * (`keyword`), la segunda frase de una transformación (`lead` + `keyword`), la frase corregida o, con
 * `audioText`, un dictado. Sin tolerancia de erratas: la ortografía cuenta.
 */
export const gapWriteSchema = z
  .object({
    type: z.literal('gap-write'),
    instruction: z.string().min(1),
    lead: z.string().optional(),
    text: z.string().optional(),
    keyword: z.string().optional(),
    /** traducción de la frase con el hueco */
    tr: z.string().optional(),
    /** las tildes y diéresis cuentan («konnte» no vale por «könnte»); ae, oe y ue sí valen */
    strict: z.boolean().optional(),
    audioText: z.string().optional(),
    /** cuántas veces se puede escuchar el dictado (sin límite si falta) */
    maxPlays: z.number().int().positive().optional(),
    answers: z.array(z.string().min(1)).min(1),
    /** la frase completa y correcta, para el resultado */
    solution: z.string().optional(),
  })
  .refine((d) => d.text || d.audioText, { message: 'falta text o audioText' });

/**
 * Escribir un texto corto con palabras obligatorias y un mínimo de longitud: `minChars`
 * cuenta caracteres chinos y `minWords`, palabras (idiomas con espacios).
 */
export const composeSchema = z
  .object({
    type: z.literal('compose'),
    prompt: z.string().min(1),
    must: z.array(z.string().min(1)).default([]),
    /** formas flexionadas que también valen para cada palabra de `must` (mismo orden) */
    mustForms: z.array(z.array(z.string().min(1))).optional(),
    minChars: z.number().int().positive().optional(),
    minWords: z.number().int().positive().optional(),
    model: z.string().min(1),
    modelTr: z.string().optional(),
  })
  .refine((d) => d.minChars != null || d.minWords != null, { message: 'falta minChars o minWords' });

/**
 * Texto con huecos numerados `{1}`, `{2}`… y un recuadro de opciones A, B, C… (lectura del examen, partes 1 y 3):
 * cada hueco se rellena con una opción distinta. Puede haber opciones de sobra.
 */
export const clozeBoxSchema = z
  .object({
    type: z.literal('cloze-box'),
    instruction: z.string().min(1),
    text: z.string().min(1),
    options: z.array(z.string().min(1)).min(2).max(8),
    /** índice de la opción correcta de cada hueco, en orden */
    answers: z.array(z.number().int().nonnegative()).min(1),
    /** el texto completo en español, para el resultado */
    tr: z.string().optional(),
  })
  .refine((d) => new Set(d.answers).size === d.answers.length && d.answers.every((a) => a < d.options.length), {
    message: 'respuestas repetidas o fuera de rango',
  })
  .refine((d) => d.answers.every((_, i) => d.text.includes(`{${i + 1}}`)), { message: 'faltan huecos {n} en el texto' });

/**
 * Expresión oral (como el HSKK): leer en voz alta una frase o contestar una pregunta, grabándose para
 * compararse con el modelo. No hay corrector de voz: la persona se valora a sí misma.
 */
export const speakRecordSchema = z.object({
  type: z.literal('speak-record'),
  mode: z.enum(['read', 'answer']),
  /** lo que hay que leer o la pregunta, en el idioma meta */
  prompt: z.string().min(1),
  /** respuesta modelo (en `read` es el mismo texto) */
  model: z.string().min(1),
  tr: z.string().min(1),
  /** segundos máximos de grabación */
  seconds: z.number().int().positive().default(30),
});

export const coreExerciseSchemas = {
  'speak-record': speakRecordSchema,
  'cloze-box': clozeBoxSchema,
  reading: readingSchema,
  compose: composeSchema,
  'multiple-choice': multipleChoiceSchema,
  'listen-choose': listenChooseSchema,
  'sound-pair': soundPairSchema,
  'translate-write': translateWriteSchema,
  'word-order': wordOrderSchema,
  'match-pairs': matchPairsSchema,
  dialogue: dialogueSchema,
  'gap-write': gapWriteSchema,
} as const;

export type SpeakRecordData = z.infer<typeof speakRecordSchema>;
export type ClozeBoxData = z.infer<typeof clozeBoxSchema>;
export type Example = z.infer<typeof exampleSchema>;
export type Sentence = z.infer<typeof sentenceSchema>;
export type Term = z.infer<typeof termSchema>;
export type ExerciseData = z.infer<typeof exerciseBaseSchema>;
export type Lesson = z.infer<typeof lessonSchema>;
export type Unit = z.infer<typeof unitSchema>;
export type MultipleChoiceData = z.infer<typeof multipleChoiceSchema>;
export type ListenChooseData = z.infer<typeof listenChooseSchema>;
export type SoundPairData = z.infer<typeof soundPairSchema>;
export type TranslateWriteData = z.infer<typeof translateWriteSchema>;
export type WordOrderData = z.infer<typeof wordOrderSchema>;
export type GapWriteData = z.infer<typeof gapWriteSchema>;
export type MatchPairsData = z.infer<typeof matchPairsSchema>;
export type DialogueData = z.infer<typeof dialogueSchema>;
export type ReadingData = z.infer<typeof readingSchema>;
export type ComposeData = z.infer<typeof composeSchema>;
