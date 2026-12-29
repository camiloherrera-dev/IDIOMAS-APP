/**
 * Pruebas de nivel exigentes con banco de ítems (PLAN_CURSO_INGLES.md, sección 6). Las usa el idioma que
 * trae `content.exams` (inglés, alemán y portugués); los demás siguen con `buildLevelTest`.
 *
 * - Prueba de nivel (salto y ascenso son la misma): cinco partes con tiempo, 80 % en total y 65 % en cada parte.
 *   Cada intento toma otro tramo del banco (el banco tiene al menos 4 veces lo que usa una prueba).
 * - Simulacro: tareas con la forma del examen de Cambridge del nivel (A2 Key, B1 Preliminary, B2 First). En los demás
 *   idiomas son las mismas tareas sin nombrar partes de ningún examen: con los textos de
 *   `SIM_TEXTS` si los hay (alemán) o quitando la referencia a Cambridge (portugués).
 * - Ubicación: cuatro bloques de 14 ítems; empieza en B1, sube con 75 % y baja con menos de 50 %. El nivel se estima
 *   con todos los bloques juntos y el nivel más alto del idioma pide haberlo pisado.
 */
import { z } from 'zod';
import {
  contentIndex,
  drillFor,
  flattenLessons,
  pickDistractors,
  sentenceExercise,
  shuffleChoices,
  type SentenceCtx,
  type SessionItem,
} from '../lessons';
import { seeded, shuffleArray } from '../lessons/random';
import { plainSentence } from '../lessons/sentences';
import { isCognate } from '../cognates';
import { exerciseBaseSchema } from '../schema';
import type { ExerciseData, LanguageContent, LanguagePack, Term } from '../types';

type Rand = () => number;

// ---------------------------------------------------------------- banco

export const examItemSchema = z.object({
  id: z.string(),
  task: z.string(),
  ex: exerciseBaseSchema,
  guide: z.string().optional(),
  tr: z.string().optional(),
});
export const examTextSchema = z.object({
  id: z.string(),
  title: z.string(),
  text: z.string(),
  tr: z.string(),
  words: z.number(),
  questions: z.array(z.object({ question: z.string(), options: z.array(z.string()).min(2), answer: z.number().int() })).min(1),
});
export const examBankSchema = z.object({
  level: z.string(),
  items: z.array(examItemSchema),
  texts: z.array(examTextSchema),
  /** frases del curso sin grabación propia: no salen en la escucha ni en los dictados */
  noAudio: z.array(z.string()).optional(),
});
export type ExamItem = z.infer<typeof examItemSchema>;
export type ExamText = z.infer<typeof examTextSchema>;
export type ExamBank = z.infer<typeof examBankSchema>;

// ---------------------------------------------------------------- reglas

/** para aprobar la prueba de nivel: total y cada parte (plan 6.3) */
export const PASS_TOTAL = 0.8;
export const PASS_PART = 0.65;
/** referencia del simulacro (no da nada: solo mide) */
export const SIM_REFERENCE = 0.6;
/** horas de espera para repetir una prueba de nivel no aprobada */
export const RETRY_HOURS = 24;
/** ubicación */
export const PLACEMENT_START = 'B1';
export const PLACEMENT_BLOCKS = 4;
/** preguntas por bloque: 3 de vocabulario, 4 de gramática, 3 de lectura y 4 de escucha (3 diálogos y un dictado) */
export const PLACEMENT_ITEMS = 14;
export const PLACEMENT_UP = 0.75;
export const PLACEMENT_DOWN = 0.5;

export type ExamMode = 'test' | 'sim' | 'placement';

export interface ExamPart {
  id: string;
  title: string;
  body: string;
  /** tiempo de la parte, en segundos */
  seconds: number;
}

/** habilidades con las que se da el nivel por separado al final de una prueba */
export type ExamSkill = 'listening' | 'reading' | 'writing' | 'grammar' | 'vocab';
export const SKILL_ORDER: ExamSkill[] = ['listening', 'reading', 'writing', 'grammar', 'vocab'];
export const SKILL_LABEL: Record<ExamSkill, string> = {
  listening: 'Comprensión auditiva',
  reading: 'Comprensión de lectura',
  writing: 'Expresión escrita',
  grammar: 'Gramática',
  vocab: 'Vocabulario',
};

/** partes de las pruebas y simulacros y la habilidad que miden */
const PART_SKILL: Record<string, ExamSkill> = {
  vocab: 'vocab',
  grammar: 'grammar',
  reading: 'reading',
  listening: 'listening',
  writing: 'writing',
  listen: 'listening',
  escucha: 'listening',
  read: 'reading',
  lectura1: 'reading',
  lectura2: 'reading',
  notice: 'reading',
  orden: 'reading',
  write: 'writing',
  mc: 'grammar',
  open: 'grammar',
  form: 'grammar',
  trans: 'grammar',
};
/** tareas del banco (en la ubicación, donde las partes son bloques mezclados) */
const TASK_SKILL: Record<string, ExamSkill> = {
  vocabulario: 'vocab',
  traduccion: 'vocab',
  gramatica: 'grammar',
  hueco: 'grammar',
  error: 'writing',
  dictado: 'listening',
  forma: 'grammar',
  transformacion: 'grammar',
};

/** habilidad de una pregunta: por la parte; si la parte mezcla, por la tarea del banco o el tipo de ejercicio */
export function skillOf(part: string, data: { type: string }, task?: string): ExamSkill {
  const byPart = PART_SKILL[part];
  if (byPart) return byPart;
  if (task && TASK_SKILL[task]) return TASK_SKILL[task];
  switch (data.type) {
    case 'dialogue':
    case 'listen-choose':
      return 'listening';
    case 'reading':
    case 'cloze-box':
      return 'reading';
    case 'gap-write':
    case 'word-order':
      return 'writing';
    default:
      return 'vocab';
  }
}

/** lo que hace falta para mostrar un ítem en el resultado */
export interface ExamQuestion {
  key: string;
  part: string;
  skill: ExamSkill;
  prompt: string;
  solution: string;
  guide?: string;
  tr?: string;
}

export interface ExamPlan {
  level: string;
  mode: ExamMode;
  parts: ExamPart[];
  items: SessionItem[];
  questions: Record<string, ExamQuestion>;
}

export const hasExam = (content: LanguageContent, level: string) => Boolean(content.exams?.[level]);

/** lecciones de examen de escucha y de lectura de un nivel (chino: ids `-x1…` y `-xr1…`) */
const formatLessons = (content: LanguageContent, level: string, re: RegExp) =>
  flattenLessons(content)
    .map((r) => r.lesson)
    .filter((l) => l.level === level && re.test(l.id));

/** ¿hay material para un simulacro con el formato del examen (escucha + lectura)? */
export const hasFormatSim = (content: LanguageContent, level: string) =>
  formatLessons(content, level, /-x\d+$/).length > 0 && formatLessons(content, level, /-xr\d+$/).length > 0;

/**
 * Simulacro con el formato del examen (HSK): escucha de una sola vez con la pregunta a la vista, y lectura
 * (cloze con recuadro y comprensión de textos). La escritura no se puntúa aquí: no hay corrector automático,
 * se practica en las lecciones de «Examen de escritura».
 */
function buildFormatSim(content: LanguageContent, level: string, rand: Rand): ExamPlan | null {
  if (!hasFormatSim(content, level)) return null;
  const listen = formatLessons(content, level, /-x\d+$/).flatMap((l) => l.exercises);
  const readExams = formatLessons(content, level, /-xr\d+$/).flatMap((l) => l.exercises);
  const cloze = readExams.filter((e) => e.type !== 'word-order');
  const ordering = pick(
    readExams.filter((e) => e.type === 'word-order'),
    4,
    rand,
  );
  const texts = flattenLessons(content)
    .map((r) => r.lesson)
    .filter((l) => l.level === level && l.kind === 'reading' && l.exercises.some((e) => e.type === 'reading'));
  const comprehension = pick(texts, 3, rand).flatMap((l) => l.exercises.filter((e) => e.type === 'reading').slice(0, 4));
  const part = (id: string, title: string, body: string, perItem: number, ex: ExerciseData[]) => ({
    part: { id, title, body, seconds: Math.max(120, Math.round((ex.length * perItem) / 30) * 30) },
    exercises: ex.map((data) => ({ data })),
  });
  return assemble(
    level,
    'sim',
    [
      part(
        'escucha',
        '听力 · Escucha',
        'Como en el examen: cada audio suena una sola vez y la pregunta con sus opciones está a la vista antes de oírlo.',
        50,
        listen,
      ),
      part(
        'lectura1',
        '阅读 · Completar con el recuadro',
        'Como las partes 1 y 3 de lectura: elige para cada hueco la palabra o la frase del recuadro.',
        45,
        cloze,
      ),
      ...(ordering.length
        ? [
            part(
              'orden',
              '阅读 · Ordenar oraciones',
              'Como la parte 2 de lectura: toca las oraciones en el orden que forma un texto coherente.',
              75,
              ordering,
            ),
          ]
        : []),
      part(
        'lectura2',
        '阅读 · Comprensión de textos',
        'Como la parte 2 de lectura: lee el texto y responde.',
        60,
        comprehension.map((e) => ({ ...e, seconds: undefined }) as ExerciseData),
      ),
    ],
    rand,
  );
}

const BASIC = new Set(['A1', 'A2']);

// ---------------------------------------------------------------- utilidades

function hash(s: string) {
  let h = 2166136261;
  for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
}

/**
 * `n` elementos de `list` para el intento `attempt`: el orden es fijo por nivel y tarea, y cada intento
 * empieza en otro tramo; con un banco de 4 veces `n`, cuatro intentos seguidos no repiten nada.
 */
export function rotate<T>(list: readonly T[], salt: string, attempt: number, n: number): T[] {
  if (!list.length) return [];
  const order = shuffleArray(list, seeded(hash(salt)));
  const step = Math.max(n, Math.floor(order.length / 4));
  const start = (attempt * step) % order.length;
  return [...order.slice(start), ...order.slice(0, start)].slice(0, Math.min(n, order.length));
}

const pick = <T>(list: readonly T[], n: number, rand: Rand) => shuffleArray(list, rand).slice(0, n);

function describe(data: ExerciseData): { prompt: string; solution: string } {
  const d = data as Record<string, unknown> & { options?: string[]; answer?: number; answers?: string[] };
  const opt = d.options && typeof d.answer === 'number' ? d.options[d.answer] : '';
  switch (data.type) {
    case 'gap-write':
      return {
        prompt: [d.lead, d.text ?? 'Dictado', d.keyword ? `(${String(d.keyword)})` : ''].filter(Boolean).join(' · '),
        solution: String(d.solution ?? d.answers?.[0] ?? ''),
      };
    case 'cloze-box': {
      const o = (d.options as string[]) ?? [];
      return {
        prompt: String(d.instruction),
        solution: ((d.answers as unknown as number[]) ?? []).map((a, i) => `${i + 1}: ${o[a]}`).join(' · '),
      };
    }
    case 'dialogue':
    case 'reading':
      return { prompt: String(d.question), solution: opt };
    case 'listen-choose':
      return { prompt: `Escucha: ${String(d.audioText)}`, solution: opt };
    case 'word-order':
      return { prompt: String(d.prompt), solution: ((d.words as string[]) ?? []).join(' ') };
    case 'translate-write':
      return { prompt: String(d.prompt), solution: String(d.answers?.[0] ?? '') };
    default:
      return { prompt: String(d.prompt ?? d.question ?? ''), solution: String(d.reveal ?? opt) };
  }
}

/** arma el plan a partir de partes con sus ejercicios */
function assemble(
  level: string,
  mode: ExamMode,
  sections: { part: ExamPart; exercises: { data: ExerciseData; guide?: string; tr?: string; task?: string }[] }[],
  rand: Rand,
  stepLabel: (i: number, n: number) => string = (i, n) => `Parte ${i} de ${n}`,
): ExamPlan {
  const items: SessionItem[] = [];
  const questions: Record<string, ExamQuestion> = {};
  const parts: ExamPart[] = [];
  const live = sections.filter((s) => s.exercises.length);
  live.forEach(({ part, exercises }, si) => {
    parts.push(part);
    const minutes = Math.round(part.seconds / 60);
    items.push({
      kind: 'section',
      key: `exam-${level}-${part.id}`,
      step: `${stepLabel(si + 1, live.length)} · ${minutes} min`,
      title: part.title,
      body: part.body,
    });
    exercises.forEach((x, i) => {
      const key = `exam-${level}-${part.id}-${i}`;
      const data = shuffleChoices(x.data, rand);
      items.push({ kind: 'exercise', key, data });
      questions[key] = { key, part: part.id, skill: skillOf(part.id, data, x.task), ...describe(data), guide: x.guide, tr: x.tr };
    });
  });
  return { level, mode, parts, items, questions };
}

const fromItem = (it: ExamItem) => ({ data: it.ex as ExerciseData, guide: it.guide, tr: it.tr, task: it.task });

function textExercises(t: ExamText, n?: number) {
  const qs = n ? t.questions.slice(0, n) : t.questions;
  return qs.map((q, i) => ({
    data: { type: 'reading', title: t.title, text: t.text, tr: t.tr, ...q, part: [i + 1, qs.length] } as ExerciseData,
  }));
}

interface Course {
  words: Term[];
  known: Term[];
  dialogues: ExerciseData[];
  ctx: SentenceCtx;
  dictations: string[];
}

function courseOf(content: LanguageContent, level: string, lang: LanguagePack, rand: Rand): Course {
  const index = contentIndex(content);
  const order = [...index.byLevel.keys()];
  const known = order.slice(0, Math.max(0, order.indexOf(level)) + 1).flatMap((lv) => index.byLevel.get(lv) ?? []);
  const sentences = index.sentencesByLevel.get(level) ?? [];
  const lessons = flattenLessons(content)
    .map((r) => r.lesson)
    .filter((l) => l.level === level);
  const noAudio = new Set(content.exams?.[level]?.noAudio);
  const dialogues = lessons
    .filter((l) => l.kind === 'listening')
    .flatMap((l) => l.exercises.filter((e) => e.type === 'dialogue'))
    .filter((e) => !(e as unknown as { turns: { text: string }[] }).turns.some((t) => noAudio.has(t.text)));
  const dictations = [
    ...new Set(
      sentences
        .map((s) => plainSentence(s, lang))
        .filter((p) => {
          if (noAudio.has(p)) return false;
          const n = p.split(/\s+/).length;
          return n >= (BASIC.has(level) ? 4 : 6) && n <= (BASIC.has(level) ? 8 : 12);
        }),
    ),
  ];
  return {
    words: index.byLevel.get(level) ?? [],
    known,
    dialogues,
    dictations,
    ctx: {
      lang,
      others: sentences,
      fillers: known.map((t) => t.term),
      showReading: false,
      rand,
      hard: true,
      termByWord: new Map(known.map((t) => [t.term, t])),
    },
  };
}

/** alemán: la pista es de la palabra, no del artículo ni del «sich» («der Tisch» no puede decir «empieza por d») */
function germanHint(term: string, lang: LanguagePack): string | undefined {
  const m = lang.id === 'de' && /^(der|die|das|sich) (\S+)$/.exec(term);
  if (!m) return undefined;
  return `${m[1] === 'sich' ? 'Con «sich»' : 'Con su artículo'} · la palabra empieza por «${m[2][0]}» · ${m[2].length} letras`;
}

/** escribir la palabra a partir del significado, con la primera letra y el largo para que haya una sola respuesta */
function writeWord(t: Term, known: Term[], lang: LanguagePack): ExerciseData {
  const same = known.filter((x) => x.meaning.es === t.meaning.es).map((x) => x.term);
  const pieces = t.term.split(/\s+/).length;
  return {
    type: 'translate-write',
    prompt: t.meaning.es,
    answers: [...new Set([t.term, ...same])],
    direction: 'to-target',
    hint:
      germanHint(t.term, lang) ??
      (pieces > 1 ? `Empieza por «${t.term[0]}» · ${pieces} palabras` : `Empieza por «${t.term[0]}» · ${t.term.length} letras`),
  };
}

/** definición en inglés → palabra (B1 en adelante) */
function definitionItem(t: Term, known: Term[], rand: Rand): ExerciseData | undefined {
  const def = t.extra?.def;
  if (typeof def !== 'string') return undefined;
  const d = pickDistractors(t, known, 3, rand, (x) => x.term, true);
  if (d.length < 3) return undefined;
  return {
    type: 'multiple-choice',
    question: '¿Qué palabra corresponde a la definición?',
    prompt: def,
    targetPrompt: true,
    options: [t.term, ...d.map((x) => x.term)],
    answer: 0,
  };
}

function dictation(text: string, plays: number, lang: LanguagePack): ExerciseData {
  return {
    type: 'gap-write',
    instruction: 'Escucha y escribe la frase completa',
    audioText: text,
    maxPlays: plays,
    // en alemán la diéresis cambia la palabra (konnte/könnte); se acepta «koennte»
    ...(lang.id === 'de' && { strict: true }),
    answers: [text],
    solution: text,
  };
}

const withPlays = (d: ExerciseData, plays: number): ExerciseData => ({ ...d, maxPlays: plays });

// palabras con tarjeta que vale la pena preguntar: no las expresiones largas ni las que llevan comodín
// («let someone know», «lose one's temper»: la respuesta exigida sería literalmente «someone»; tampoco «weder ... noch»)
// ni los cognados obvios, que se aciertan sin saber el idioma
const askable = (t: Term) =>
  !isCognate(t) &&
  t.term.split(/\s+/).length <= 3 &&
  t.term.length >= 3 &&
  !/\b(someone|something|somebody|one's|oneself)\b|…|\.\.\./i.test(t.term);

// ---------------------------------------------------------------- prueba de nivel

export function buildExam(
  content: LanguageContent,
  level: string,
  lang: LanguagePack,
  opts: { mode?: 'test' | 'sim'; attempt?: number; rand?: Rand } = {},
): ExamPlan | null {
  const bank = content.exams?.[level];
  if (!bank) return opts.mode === 'sim' ? buildFormatSim(content, level, opts.rand ?? Math.random) : null;
  const rand = opts.rand ?? Math.random;
  const mode = opts.mode ?? 'test';
  const attempt = opts.attempt ?? 0;
  const course = courseOf(content, level, lang, rand);
  const basic = BASIC.has(level);
  const plays = level === 'B2' || level === 'C1' ? 1 : 2;
  const of = (...tasks: string[]) => bank.items.filter((i) => tasks.includes(i.task));
  // en la prueba, cada intento toma otro tramo del banco; en el simulacro, al azar
  const take = (list: readonly ExamItem[], task: string, n: number) =>
    mode === 'test' ? rotate(list, `${level}-${task}`, attempt, n) : pick(list, n, rand);
  const takeTexts = (n: number) =>
    mode === 'test' ? rotate(bank.texts, `${level}-lectura`, attempt, n) : pick(bank.texts, n, rand);
  const words = shuffleArray(course.words.filter(askable), rand);
  let w = 0;
  const nextWord = () => words[w++ % Math.max(1, words.length)];
  const sentenceEx = (kind: 'order', n: number) => {
    const out: ExerciseData[] = [];
    for (const s of shuffleArray(course.ctx.others, rand)) {
      if (out.length >= n) break;
      const d = sentenceExercise(kind, s, course.ctx);
      if (d) out.push(d);
    }
    return out;
  };
  // dictados y diálogos también rotan por intento en la prueba (antes salían al azar y podían repetirse)
  const takeFrom = <T>(list: readonly T[], task: string, n: number) =>
    mode === 'test' ? rotate(list, `${level}-${task}`, attempt, n) : pick(list, n, rand);
  const dictations = (n: number) => takeFrom(course.dictations, 'dictado', n).map((t) => ({ data: dictation(t, 2, lang) }));
  const dialogues = (n: number) => takeFrom(course.dialogues, 'dialogo', n).map((d) => ({ data: withPlays(d, plays) }));

  if (mode === 'sim') return buildSim(level, bank, lang, { take, takeTexts, dictations, dialogues, sentenceEx }, rand);

  // 1) vocabulario: 5 del banco (trampas del hispanohablante), 5 escritos y 5 de reconocimiento difícil
  const vocab = [
    ...take(of('vocabulario', 'traduccion'), 'vocab', 5).map(fromItem),
    ...Array.from({ length: 5 }, () => ({ data: writeWord(nextWord(), course.known, lang) })),
    ...Array.from({ length: 5 }, (_, i) => {
      const t = nextWord();
      const data = basic
        ? drillFor(i < 3 ? 'meaning' : 'listen', t, course.known, course.ctx.lang, rand, true)
        : (definitionItem(t, course.known, rand) ?? drillFor('meaning', t, course.known, course.ctx.lang, rand, true));
      return data ? { data } : null;
    }).filter((x): x is { data: ExerciseData } => Boolean(x)),
  ];
  // 2) gramática: 8 de opción múltiple y 4 escritas
  const grammar = [...take(of('gramatica'), 'gram', 8).map(fromItem), ...take(of('hueco'), 'hueco', 4).map(fromItem)];
  // 3) lectura: un texto de 5 preguntas (A1–A2), dos de 4 (B1) o dos de 5 (B2 y C1)
  const texts = takeTexts(basic ? 1 : 2);
  const upper = level === 'B2' || level === 'C1';
  const reading = texts.flatMap((t) => textExercises(t, basic ? 5 : upper ? 5 : 4));
  const readWords = texts.reduce((a, t) => a + t.words, 0);
  // 4) escucha: diálogos del nivel, con 2 escuchas (1 desde B2): casi una cuarta parte de la prueba
  const listening = dialogues(basic ? 8 : 10);
  // 5) escritura cerrada: dictado, corregir el error, formación de palabras, transformación, ordenar con palabras de sobra
  const writing = [
    ...dictations(3),
    ...take(of('error'), 'error', 2).map(fromItem),
    ...(level === 'B1' || level === 'B2' || level === 'C1' ? take(of('forma'), 'forma', 2).map(fromItem) : []),
    ...(level === 'B2' || level === 'C1'
      ? take(of('transformacion'), 'trans', 4).map(fromItem)
      : sentenceEx('order', 2).map((data) => ({ data }))),
  ];

  const sections = [
    {
      part: {
        id: 'vocab',
        title: 'Vocabulario',
        body: 'Palabras del nivel. Las que se escriben no admiten erratas.',
        seconds: vocab.length * 30,
      },
      exercises: vocab,
    },
    {
      part: {
        id: 'grammar',
        title: 'Gramática',
        body: 'Elige o escribe la forma correcta. Solo una opción es correcta.',
        seconds: grammar.length * 45,
      },
      exercises: grammar,
    },
    {
      part: {
        id: 'reading',
        title: 'Lectura',
        body: 'Lee con atención: el tiempo corre para toda la parte.',
        seconds: Math.round((readWords * 0.9 + reading.length * 35) / 30) * 30,
      },
      exercises: reading,
    },
    {
      part: {
        id: 'listening',
        title: 'Escucha',
        body:
          plays === 1
            ? `Cada diálogo suena una sola vez${lang.id === 'en' ? ', como en el examen' : ''}. No hay texto.`
            : 'Cada diálogo se puede escuchar dos veces. No hay texto.',
        seconds: listening.length * 75,
      },
      exercises: listening,
    },
    {
      part: {
        id: 'writing',
        title: 'Escritura',
        body: 'Respuestas escritas: la ortografía cuenta.',
        seconds: writing.length * 75,
      },
      exercises: writing,
    },
  ];
  return assemble(level, 'test', sections, rand);
}

interface Takers {
  take: (list: readonly ExamItem[], task: string, n: number) => ExamItem[];
  takeTexts: (n: number) => ExamText[];
  dictations: (n: number) => { data: ExerciseData }[];
  dialogues: (n: number) => { data: ExerciseData }[];
  sentenceEx: (kind: 'order', n: number) => ExerciseData[];
}

/**
 * Título y texto de cada parte del simulacro en los idiomas que no siguen a Cambridge. El Goethe no tiene una parte de
 * gramática: esas tareas son del curso, y por eso no se dice «como la parte N».
 */
const SIM_TEXTS: Record<string, Record<string, [title: string, body: string]>> = {
  de: {
    notice: ['Lesen · avisos y mensajes', 'Qué dice cada aviso, nota o mensaje.'],
    read: ['Lesen · textos', 'Lee el texto y responde: detalle, opinión y lo que se deduce.'],
    mc: ['Gramática y vocabulario · elegir', 'La palabra o la forma exacta para cada hueco: casos, verbos y matices.'],
    open: ['Gramática · completar', 'Una sola palabra por hueco, sin opciones. Las diéresis cuentan (vale ae, oe, ue).'],
    form: ['Vocabulario · familias de palabras', 'Cambia la palabra en mayúsculas para que encaje en la frase.'],
    trans: ['Gramática · transformaciones', 'Di lo mismo de otra forma: de 2 a 5 palabras, con la palabra clave sin cambiarla.'],
    write: ['Schreiben · escribir bien', 'Corrige errores, escribe lo que oyes y completa frases. La ortografía cuenta.'],
    listen: ['Hören · diálogos', 'Cada diálogo {veces}. No hay texto.'],
  },
};

/** «Como la parte 1 del B2 First: la palabra…» → «La palabra…»: en otros idiomas no hay examen de Cambridge que nombrar */
const withoutCambridge = (body: string) => {
  const text = body.replace(/^Como (?:las? partes?|el Listening)[^:]*:\s*/, '');
  return text.charAt(0).toUpperCase() + text.slice(1);
};

/** simulacro con las tareas del examen de Cambridge del nivel (sin copiar sus pruebas) */
function buildSim(level: string, bank: ExamBank, lang: LanguagePack, t: Takers, rand: Rand): ExamPlan {
  const of = (...tasks: string[]) => bank.items.filter((i) => tasks.includes(i.task));
  const texts = (n: number) => t.takeTexts(n).flatMap((x) => textExercises(x));
  const part = (
    id: string,
    title: string,
    body: string,
    perItem: number,
    exercises: { data: ExerciseData; guide?: string; tr?: string }[],
  ) => ({
    part: {
      id,
      title: lang.id === 'en' ? title : title.replace('Uso del inglés', 'Uso del idioma'),
      body: lang.id === 'en' ? body : withoutCambridge(body),
      seconds: Math.max(120, Math.round((exercises.length * perItem) / 30) * 30),
    },
    exercises,
  });
  let sections;
  if (level === 'B2' || level === 'C1') {
    // como el B2 First: Reading and Use of English (partes 1 a 5) y Listening
    const read = texts(2);
    sections = [
      part(
        'mc',
        'Uso del inglés · opción múltiple',
        'Como la parte 1 del B2 First: la palabra exacta para cada hueco (colocaciones y matices).',
        45,
        t.take(of('vocabulario', 'gramatica'), 'mc', 8).map(fromItem),
      ),
      part(
        'open',
        'Uso del inglés · hueco abierto',
        'Como la parte 2: una sola palabra por hueco, sin opciones.',
        50,
        t.take(of('hueco'), 'open', 8).map(fromItem),
      ),
      part(
        'form',
        'Uso del inglés · formación de palabras',
        'Como la parte 3: cambia la palabra en mayúsculas para que encaje.',
        50,
        t.take(of('forma'), 'form', 8).map(fromItem),
      ),
      part(
        'trans',
        'Uso del inglés · transformaciones',
        'Como la parte 4: de 2 a 5 palabras, con la palabra clave sin cambiarla.',
        90,
        t.take(of('transformacion'), 'trans', 6).map(fromItem),
      ),
      part('read', 'Lectura', 'Como la parte 5: textos largos con preguntas de detalle, opinión e inferencia.', 75, read),
      part('listen', 'Escucha', 'Como el Listening: cada grabación suena una sola vez.', 75, t.dialogues(8)),
    ];
  } else if (level === 'B1') {
    // como el B1 Preliminary: Reading (partes 1, 5 y 6 y un texto largo), Writing cerrado y Listening
    sections = [
      part(
        'notice',
        'Lectura · mensajes cortos',
        'Como la parte 1 del B1 Preliminary: avisos, notas y mensajes.',
        50,
        t.take(of('aviso'), 'notice', 5).map(fromItem),
      ),
      part('read', 'Lectura · texto largo', 'Como la parte 3: un texto con preguntas de opinión y detalle.', 75, texts(1)),
      part(
        'mc',
        'Lectura · completar con opciones',
        'Como la parte 5: la palabra que encaja en cada hueco.',
        45,
        t.take(of('vocabulario', 'gramatica'), 'mc', 6).map(fromItem),
      ),
      part(
        'open',
        'Lectura · completar escribiendo',
        'Como la parte 6: una palabra por hueco, sin opciones.',
        50,
        t.take(of('hueco'), 'open', 6).map(fromItem),
      ),
      part('write', 'Escritura', 'Forma de las palabras, corrección de errores y dictado.', 70, [
        ...t.take(of('forma'), 'form', 3).map(fromItem),
        ...t.take(of('error'), 'error', 3).map(fromItem),
        ...t.dictations(2),
      ]),
      part('listen', 'Escucha', 'Como el Listening: cada grabación se oye dos veces.', 75, t.dialogues(6)),
    ];
  } else {
    // como el A2 Key: Reading and Writing (partes 1 a 5) y Listening
    sections = [
      part(
        'notice',
        'Lectura · avisos y mensajes',
        'Como la parte 1 del A2 Key: qué dice cada aviso o mensaje.',
        50,
        t.take(of('aviso'), 'notice', 6).map(fromItem),
      ),
      part('read', 'Lectura · texto', 'Como las partes 2 y 3: un texto con varias preguntas.', 70, texts(1)),
      part(
        'mc',
        'Lectura · completar con opciones',
        'Como la parte 4: la palabra que falta.',
        40,
        t.take(of('vocabulario', 'gramatica', 'traduccion'), 'mc', 6).map(fromItem),
      ),
      part(
        'open',
        'Lectura · completar escribiendo',
        'Como la parte 5: una palabra por hueco.',
        45,
        t.take(of('hueco'), 'open', 6).map(fromItem),
      ),
      part('write', 'Escritura', 'Corrige errores, ordena frases y escribe lo que oyes.', 70, [
        ...t.take(of('error'), 'error', 3).map(fromItem),
        ...t.sentenceEx('order', 2).map((data) => ({ data })),
        ...t.dictations(2),
      ]),
      part('listen', 'Escucha', 'Como el Listening: cada diálogo se oye dos veces.', 75, t.dialogues(5)),
    ];
  }
  const own = SIM_TEXTS[lang.id];
  if (own)
    for (const { part: p } of sections) {
      const [title, body] = own[p.id] ?? [p.title, p.body];
      p.title = title;
      p.body = body.replace('{veces}', level === 'B2' || level === 'C1' ? 'suena una sola vez' : 'se puede oír dos veces');
    }
  return assemble(level, 'sim', sections, rand);
}

// ---------------------------------------------------------------- ubicación

export function placementLevels(content: LanguageContent): string[] {
  const order = [...contentIndex(content).byLevel.keys()];
  return order.filter((lv) => content.exams?.[lv]);
}

/**
 * un bloque de 14 ítems del nivel: 3 de vocabulario, 4 de gramática (en B2 y C1 una es transformación), 3 de lectura
 * y 4 de escucha (3 diálogos y un dictado). Cada ítem lleva su habilidad para dar el perfil al final.
 */
export function buildPlacementBlock(
  content: LanguageContent,
  level: string,
  lang: LanguagePack,
  block: number,
  rand: Rand = Math.random,
): ExamPlan | null {
  const bank = content.exams?.[level];
  if (!bank) return null;
  const course = courseOf(content, level, lang, rand);
  const of = (...tasks: string[]) => bank.items.filter((i) => tasks.includes(i.task));
  // cada bloque toma otro tramo del banco: si el alumno se queda en el mismo nivel no ve dos veces lo mismo
  const turn = Math.max(0, block - 1);
  const take = <T>(list: readonly T[], task: string, n: number) => rotate(list, `placement-${level}-${task}`, turn, n);
  const plays = level === 'B2' || level === 'C1' ? 1 : 2;
  const upper = level === 'B2' || level === 'C1';
  const text = take(bank.texts, 'lectura', 1)[0];
  const exercises = [
    ...take(of('vocabulario', 'traduccion'), 'vocab', 3).map(fromItem),
    ...take(of('gramatica'), 'gram', upper ? 2 : 3).map(fromItem),
    ...(upper ? take(of('transformacion'), 'trans', 1).map(fromItem) : []),
    ...take(of('hueco'), 'hueco', 1).map(fromItem),
    ...(text ? textExercises(text, 3) : []),
    ...take(course.dialogues, 'dialogo', 3).map((d) => ({ data: withPlays(d, plays) })),
    // el dictado se oye y se escribe: en el perfil cuenta como escucha
    ...take(course.dictations, 'dictado', 1).map((t) => ({ data: dictation(t, 2, lang), task: 'dictado' })),
  ];
  return assemble(
    level,
    'placement',
    [
      {
        part: {
          id: `block${block}`,
          title: `Bloque ${block} de ${PLACEMENT_BLOCKS}`,
          body: 'Responde lo que sepas; si no sabes, elige o escribe tu mejor intento y sigue.',
          seconds: 15 * 60,
        },
        exercises,
      },
    ],
    rand,
    () => 'Ubicación',
  );
}

/** nivel del siguiente bloque según el resultado del anterior */
export function nextPlacementLevel(levels: string[], level: string, score: number): string {
  const i = levels.indexOf(level);
  if (score >= PLACEMENT_UP && i < levels.length - 1) return levels[i + 1];
  if (score < PLACEMENT_DOWN && i > 0) return levels[i - 1];
  return level;
}

/** probabilidad de acertar un ítem de nivel `k` (índice) para quien domina hasta el nivel `a` (índice, fraccionario) */
const pCorrect = (a: number, k: number) => 0.25 + 0.7 / (1 + Math.exp(-2.5 * (a - k + 0.5)));

export interface PlacementBlockResult {
  level: string;
  score: number;
  /** preguntas del bloque (por defecto PLACEMENT_ITEMS) */
  n?: number;
}

/**
 * Nivel recomendado con todos los bloques juntos, no solo el último. Se busca el nivel dominado `a` (fraccionario) que
 * mejor explica los aciertos de cada bloque (probabilidad de acierto de 4 opciones: 25 % de azar y 80 % si se domina el
 * nivel) y se recomienda empezar en el siguiente al dominado. Dos reglas protegen los extremos:
 * - no se recomienda un nivel sin haber visto un bloque con 60 % o más del nivel anterior, así que C1 no sale de un
 *   solo buen bloque de B1;
 * - «C1 o más» (`top`) pide al menos dos bloques de C1 con 75 % o más de media.
 */
export function placementEstimate(levels: string[], path: PlacementBlockResult[]): { level: string; top: boolean } {
  const blocks = path.filter((b) => levels.includes(b.level));
  if (!blocks.length) return { level: levels[0], top: false };
  const topIdx = levels.length - 1;
  let best = { a: 0, ll: -Infinity };
  for (let a = -1.5; a <= topIdx + 1; a += 0.05) {
    let ll = 0;
    for (const b of blocks) {
      const n = b.n ?? PLACEMENT_ITEMS;
      const k = levels.indexOf(b.level);
      const p = Math.min(0.995, Math.max(0.005, pCorrect(a, k)));
      const c = Math.round(b.score * n);
      ll += c * Math.log(p) + (n - c) * Math.log(1 - p);
    }
    if (ll > best.ll + 1e-9) best = { a, ll };
  }
  // dominar el nivel i ⇒ empezar en i + 1 (con 75 % en un bloque de i ya se empieza en i + 1)
  let start = Math.floor(best.a + 0.13) + 1;
  const proven = Math.max(-1, ...blocks.filter((b) => b.score >= 0.6).map((b) => levels.indexOf(b.level)));
  start = Math.min(start, proven + 1);
  const top = blocks.filter((b) => levels.indexOf(b.level) === topIdx);
  const mastered = top.length >= 2 && top.reduce((acc, b) => acc + b.score, 0) / top.length >= PLACEMENT_UP;
  if (start > topIdx) return { level: levels[topIdx], top: mastered };
  return { level: levels[Math.max(0, start)], top: false };
}

// ---------------------------------------------------------------- nota

export interface ExamAnswer {
  key: string;
  correct: boolean;
}

export interface ExamScore {
  total: number;
  correct: number;
  count: number;
  byPart: { id: string; title: string; correct: number; total: number; pct: number }[];
  /** la misma nota por habilidad (solo las que salieron en la prueba) */
  bySkill: SkillScore[];
  passed: boolean;
  /** partes por debajo del 65 % */
  weak: string[];
  missed: ExamQuestion[];
}

export interface SkillScore {
  skill: ExamSkill;
  label: string;
  correct: number;
  total: number;
  pct: number;
}

/** aciertos por habilidad a partir de cada pregunta y si se acertó */
export function scoreBySkill(items: { skill: ExamSkill; correct: boolean }[]): SkillScore[] {
  return SKILL_ORDER.flatMap((skill) => {
    const of = items.filter((i) => i.skill === skill);
    if (!of.length) return [];
    const correct = of.filter((i) => i.correct).length;
    return [{ skill, label: SKILL_LABEL[skill], correct, total: of.length, pct: correct / of.length }];
  });
}

/**
 * nivel por habilidad en la ubicación: el más alto de los bloques en que esa habilidad llegó al 65 %.
 * Si en ninguno llegó, queda por debajo del nivel más bajo que se presentó.
 */
export function placementSkillLevels(
  levels: string[],
  blocks: { level: string; bySkill?: SkillScore[] }[],
): { skill: ExamSkill; label: string; level: string | null; below?: string; correct: number; total: number }[] {
  return SKILL_ORDER.flatMap((skill) => {
    const rows = blocks.flatMap((b) => {
      const s = b.bySkill?.find((x) => x.skill === skill);
      return s ? [{ level: b.level, ...s }] : [];
    });
    if (!rows.length) return [];
    const rank = (lv: string) => levels.indexOf(lv);
    const passed = rows.filter((r) => r.pct >= PASS_PART).sort((a, b) => rank(b.level) - rank(a.level));
    const lowest = [...rows].sort((a, b) => rank(a.level) - rank(b.level))[0].level;
    return [
      {
        skill,
        label: SKILL_LABEL[skill],
        level: passed[0]?.level ?? null,
        ...(passed.length ? {} : { below: lowest }),
        correct: rows.reduce((n, r) => n + r.correct, 0),
        total: rows.reduce((n, r) => n + r.total, 0),
      },
    ];
  });
}

export function scoreExam(plan: ExamPlan, answers: ExamAnswer[]): ExamScore {
  const got = new Map(answers.map((a) => [a.key, a.correct]));
  const keys = Object.keys(plan.questions);
  const byPart = plan.parts.map((p) => {
    const ks = keys.filter((k) => plan.questions[k].part === p.id);
    const correct = ks.filter((k) => got.get(k)).length;
    return { id: p.id, title: p.title, correct, total: ks.length, pct: ks.length ? correct / ks.length : 0 };
  });
  const correct = keys.filter((k) => got.get(k)).length;
  const total = keys.length ? correct / keys.length : 0;
  const weak = byPart.filter((p) => p.pct < PASS_PART).map((p) => p.id);
  const passed =
    plan.mode === 'test' ? total >= PASS_TOTAL && weak.length === 0 : plan.mode === 'sim' ? total >= SIM_REFERENCE : true;
  return {
    total,
    correct,
    count: keys.length,
    byPart,
    bySkill: scoreBySkill(keys.map((k) => ({ skill: plan.questions[k].skill, correct: Boolean(got.get(k)) }))),
    passed,
    weak,
    missed: keys.filter((k) => !got.get(k)).map((k) => plan.questions[k]),
  };
}

/** partes de un plan para el reproductor: a qué parte pertenece cada ejercicio y cuánto dura */
export function examTiming(plan: ExamPlan) {
  return {
    partOf: Object.fromEntries(Object.values(plan.questions).map((q) => [q.key, q.part])),
    sectionPart: Object.fromEntries(plan.parts.map((p) => [`exam-${plan.level}-${p.id}`, p.id])),
    seconds: Object.fromEntries(plan.parts.map((p) => [p.id, p.seconds])),
  };
}
