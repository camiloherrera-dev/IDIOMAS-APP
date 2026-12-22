import { z } from 'zod';
import { SpeakButton } from '@/components/SpeakButton';
import { ChoiceButton, ExerciseHeading, type ChoiceState } from '@/core/exercises/shared';
import type { CheckResult, ExercisePlugin, ExerciseProps } from '@/core/types';

export const FR_INDEFINITE = ['un', 'une'] as const;

/**
 * El género de un sustantivo, produciéndolo con el artículo indefinido (un / une): sirve también para las
 * palabras con l', donde el artículo definido no muestra el género (l'école → une école).
 */
export const frGenderSchema = z.object({
  type: z.literal('fr-gender'),
  /** sustantivo sin artículo: "école" */
  noun: z.string().min(1),
  meaning: z.string().min(1),
  article: z.enum(FR_INDEFINITE),
  /** la forma del curso, para mostrar tras corregir: "l'école" */
  shown: z.string().optional(),
  /** el género no coincide con el español (la mer = el mar) */
  differs: z.boolean().optional(),
});

export type FrGenderData = z.infer<typeof frGenderSchema>;

function state(a: string, answer: unknown, status: string, correct: string): ChoiceState {
  if (status === 'checked') {
    if (a === correct) return 'correct';
    if (a === answer) return 'wrong';
    return 'dim';
  }
  return a === answer ? 'selected' : 'idle';
}

function Gender({ data, ctx, answer, setAnswer, status }: ExerciseProps<FrGenderData>) {
  const checked = status === 'checked';
  const spoken = checked ? `${data.article} ${data.noun}` : data.noun;
  return (
    <div className="flex flex-col gap-6">
      <ExerciseHeading>¿Un o une?</ExerciseHeading>
      <div className="flex items-center gap-4 py-2">
        <SpeakButton text={spoken} locale={ctx.lang.locale} label={`Escuchar ${spoken}`} />
        <div className="min-w-0">
          <p lang="fr-FR" className="text-4xl leading-tight font-bold tracking-tight break-words">
            {checked && <span className="text-accent">{data.article} </span>}
            {data.noun}
          </p>
          <p className="mt-1 text-ink-2">{data.meaning}</p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2.5" role="group" aria-label="Artículos">
        {FR_INDEFINITE.map((a) => (
          <ChoiceButton
            key={a}
            state={state(a, answer, status, data.article)}
            disabled={checked}
            onClick={() => setAnswer(a)}
            className="min-h-16 justify-center text-center text-xl font-bold"
          >
            <span lang="fr-FR">{a}</span>
          </ChoiceButton>
        ))}
      </div>
    </div>
  );
}

export function checkGender(data: FrGenderData, answer: unknown): CheckResult {
  const parts: string[] = [];
  parts.push(data.article === 'un' ? 'Es masculino.' : 'Es femenino.');
  if (data.shown && data.shown.startsWith("l'")) parts.push(`Con artículo definido: ${data.shown}.`);
  if (data.differs) parts.push('Ojo: en español tiene el otro género.');
  return { correct: answer === data.article, solution: `${data.article} ${data.noun}`, feedback: parts.join(' ') };
}

export const frGenderPlugin: ExercisePlugin<FrGenderData> = {
  type: 'fr-gender',
  label: 'Género',
  schema: frGenderSchema,
  Component: Gender,
  check: (data, answer) => checkGender(data, answer),
};
