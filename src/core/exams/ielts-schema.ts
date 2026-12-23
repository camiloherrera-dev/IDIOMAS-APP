import { z } from 'zod';

/**
 * Formato de un simulacro con el formato del IELTS Academic. Contenido propio de Seki (nada copiado de exámenes
 * publicados). Las preguntas se numeran de 1 a 40 en Listening y de 1 a 40 en Reading.
 */

const base = {
  /** número de pregunta dentro de la parte (1 a 40) */
  n: z.number().int().min(1).max(40),
  /** frase del texto o del audio que prueba la respuesta (se muestra en la corrección) */
  evidence: z.string().min(1),
  /** por qué las otras opciones no valen (opcional) */
  why: z.string().optional(),
};

export const mcQuestion = z
  .object({
    ...base,
    kind: z.literal('mc'),
    stem: z.string().min(1),
    options: z.array(z.string().min(1)).min(3).max(5),
    answer: z.number().int().nonnegative(),
  })
  .refine((q) => q.answer < q.options.length, { message: 'respuesta fuera de las opciones' });

/** Verdadero/Falso/No dado (`tf`) o Sí/No/No dado (`yn`: opinión del autor) */
export const tfngQuestion = z.object({
  ...base,
  kind: z.literal('tfng'),
  variant: z.enum(['tf', 'yn']),
  statement: z.string().min(1),
  answer: z.enum(['T', 'F', 'N']),
});

/** emparejar con un recuadro compartido (`pool` de la serie): títulos, información, rasgos o lugares de un plano */
export const matchQuestion = z.object({
  ...base,
  kind: z.literal('match'),
  item: z.string().min(1),
  answer: z.string().regex(/^[A-Z]$/),
});

/** hueco dentro del `body` de la serie (formulario, notas, tabla, resumen, frases): se escribe la respuesta */
export const fillQuestion = z.object({
  ...base,
  kind: z.literal('fill'),
  /** respuestas válidas (variantes de ortografía británica/norteamericana, cifra o palabra) */
  answers: z.array(z.string().min(1)).min(1),
  /** límite de palabras de la instrucción (NO MORE THAN TWO WORDS = 2); un número cuenta como una palabra */
  maxWords: z.number().int().min(1).max(4),
});

export const ieltsQuestion = z.union([mcQuestion, tfngQuestion, matchQuestion, fillQuestion]);
export type IeltsQuestion = z.infer<typeof ieltsQuestion>;

export const poolItem = z.object({ id: z.string().regex(/^[A-Z]$/), text: z.string().min(1) });

export const ieltsSet = z
  .object({
    id: z.string().min(1),
    title: z.string().min(1),
    /** lo que dice la instrucción oficial de la serie, en inglés (p. ej. «Write NO MORE THAN TWO WORDS…») */
    instructions: z.string().min(1),
    /** plano o diagrama (ruta dentro de public/) */
    image: z.string().optional(),
    imageAlt: z.string().optional(),
    /** recuadro de opciones compartido (títulos, párrafos, lugares de un plano) */
    pool: z.array(poolItem).optional(),
    poolTitle: z.string().optional(),
    /** formulario, notas, tabla o resumen con huecos `{n}`; las preguntas `fill` van aquí */
    body: z.string().optional(),
    questions: z.array(ieltsQuestion).min(1),
  })
  .superRefine((s, ctx) => {
    const fills = s.questions.filter((q) => q.kind === 'fill');
    for (const q of fills)
      if (!s.body?.includes(`{${q.n}}`)) ctx.addIssue({ code: 'custom', message: `falta el hueco {${q.n}} en body` });
    if (s.questions.some((q) => q.kind === 'match') && !s.pool) ctx.addIssue({ code: 'custom', message: 'match sin pool' });
    if (s.questions.some((q) => q.kind === 'match')) {
      const ids = new Set(s.pool?.map((p) => p.id));
      for (const q of s.questions)
        if (q.kind === 'match' && !ids.has(q.answer))
          ctx.addIssue({ code: 'custom', message: `pregunta ${q.n}: letra fuera del pool` });
    }
  });
export type IeltsSet = z.infer<typeof ieltsSet>;

/** una parte de Listening: un audio que suena una sola vez y una o más series de preguntas (10 en total) */
export const listeningPart = z.object({
  part: z.number().int().min(1).max(4),
  title: z.string().min(1),
  /** archivo en public/audio/en/ielts/ */
  audio: z.string().min(1),
  /** acentos de las voces, para avisar en la app */
  accents: z.array(z.enum(['uk', 'us'])),
  /** el guion completo, solo para la corrección */
  transcript: z.string().min(1),
  sets: z.array(ieltsSet).min(1),
});
export type ListeningPart = z.infer<typeof listeningPart>;

/** un texto de Reading con sus series de preguntas */
export const readingPart = z.object({
  part: z.number().int().min(1).max(3),
  passage: z.object({
    title: z.string().min(1),
    paragraphs: z.array(z.object({ label: z.string().optional(), text: z.string().min(1) })).min(3),
  }),
  sets: z.array(ieltsSet).min(1),
});
export type ReadingPart = z.infer<typeof readingPart>;

export const partSets = (parts: { sets: IeltsSet[] }[]) => parts.flatMap((p) => p.sets);

export const ieltsExam = z
  .object({
    id: z.string().min(1),
    title: z.string().min(1),
    /** aviso de que el contenido es inventado (personas, lugares y cifras) */
    note: z.string().optional(),
    listening: z.array(listeningPart).length(4),
    reading: z.array(readingPart).length(3),
    writing: z.object({
      task1: z.object({ prompt: z.string().min(1), image: z.string().optional(), imageAlt: z.string().optional() }),
      task2: z.object({ prompt: z.string().min(1) }),
    }),
    speaking: z.object({
      part1: z.array(z.string().min(1)).min(6),
      part2: z.object({ topic: z.string().min(1), points: z.array(z.string().min(1)).length(3), closing: z.string().min(1) }),
      part3: z.array(z.string().min(1)).min(4),
    }),
  })
  .superRefine((e, ctx) => {
    for (const skill of ['listening', 'reading'] as const) {
      const ns = partSets(e[skill]).flatMap((s) => s.questions.map((q) => q.n));
      if (!(ns.length === 40 && ns.every((n, i) => n === i + 1)))
        ctx.addIssue({ code: 'custom', message: `${skill}: las preguntas deben ser 1 a 40, en orden (hay ${ns.length})` });
    }
    e.listening.forEach((p, i) => {
      if (p.part !== i + 1) ctx.addIssue({ code: 'custom', message: `listening ${i + 1}: part debe ser ${i + 1}` });
      if (partSets([p]).flatMap((s) => s.questions).length !== 10)
        ctx.addIssue({ code: 'custom', message: `listening ${i + 1}: deben ser 10 preguntas` });
    });
    e.reading.forEach((p, i) => {
      if (p.part !== i + 1) ctx.addIssue({ code: 'custom', message: `reading ${i + 1}: part debe ser ${i + 1}` });
    });
    // al menos 24 de las 80 preguntas se escriben, sin opciones
    const written = [...partSets(e.listening), ...partSets(e.reading)]
      .flatMap((s) => s.questions)
      .filter((q) => q.kind === 'fill').length;
    if (written < 24) ctx.addIssue({ code: 'custom', message: `solo ${written} de 80 preguntas se escriben (mínimo 24)` });
  });
export type IeltsExam = z.infer<typeof ieltsExam>;
