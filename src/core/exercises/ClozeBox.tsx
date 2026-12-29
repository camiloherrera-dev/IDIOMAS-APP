import { Tx } from '@/i18n/Tx';
import { useState } from 'react';
import { cn } from '@/components/ui/cn';
import { clozeBoxSchema, type ClozeBoxData } from '../schema';
import type { ExercisePlugin, ExerciseProps } from '../types';
import { ExerciseHeading } from './shared';

const LETTERS = 'ABCDEFGH';

/** respuesta: opción elegida para cada hueco (-1 = vacío); solo se entrega cuando no queda ninguno vacío */
function ClozeBox({ data, ctx, answer, setAnswer, status, result }: ExerciseProps<ClozeBoxData>) {
  const han = ctx.lang.script === 'hanzi';
  const [picked, setPicked] = useState<number[]>(() => data.answers.map(() => -1));
  const [active, setActive] = useState(0);
  const checked = status === 'checked';
  const shown = checked && Array.isArray(answer) ? (answer as number[]) : picked;
  const parts = data.text.split(/\{(\d+)\}/);

  function place(opt: number) {
    if (checked) return;
    const next = picked.map((p) => (p === opt ? -1 : p));
    next[active] = opt;
    setPicked(next);
    setAnswer(next.every((p) => p >= 0) ? next : null);
    const free = next.findIndex((p, i) => p < 0 && i !== active);
    if (free >= 0) setActive(free);
  }

  const text = cn('leading-loose', han ? 'font-han text-xl' : 'text-lg');
  return (
    <div className={cn('flex flex-col gap-5', checked && 'pb-40')}>
      <ExerciseHeading>{data.instruction}</ExerciseHeading>
      <p
        lang={ctx.lang.locale}
        className={cn(text, 'rounded-[var(--radius-control)] bg-surface p-4 whitespace-pre-line hairline')}
      >
        {parts.map((part, i) => {
          if (i % 2 === 0) return <span key={i}>{part}</span>;
          const n = Number(part) - 1;
          const ok = checked ? shown[n] === data.answers[n] : null;
          return (
            <button
              key={i}
              type="button"
              data-blank={n + 1}
              aria-label={`Hueco ${n + 1}`}
              disabled={checked}
              onClick={() => setActive(n)}
              className={cn(
                'mx-1 inline-flex min-w-14 items-center justify-center rounded-lg px-2 py-0.5 align-baseline text-base font-semibold',
                !checked && active === n ? 'shadow-[inset_0_0_0_2px_var(--c-accent)] bg-accent-soft' : 'bg-sunken',
                ok === true && 'bg-ok-soft shadow-[inset_0_0_0_2px_var(--c-ok)]',
                ok === false && 'bg-bad-soft shadow-[inset_0_0_0_2px_var(--c-bad)]',
              )}
            >
              <span className="mr-1 text-xs text-ink-3 tabular-nums">{n + 1}</span>
              {shown[n] >= 0 ? LETTERS[shown[n]] : '＿'}
            </button>
          );
        })}
      </p>

      <ul className="grid gap-2" aria-label="Opciones">
        {data.options.map((opt, i) => {
          const used = shown.includes(i);
          return (
            <li key={i}>
              <button
                type="button"
                data-option={i}
                disabled={checked}
                onClick={() => place(i)}
                className={cn(
                  'pressable flex w-full items-center gap-3 rounded-[var(--radius-control)] px-3 py-2.5 text-left hairline',
                  used ? 'bg-sunken text-ink-3' : 'bg-surface text-ink',
                )}
              >
                <span
                  aria-hidden
                  className="flex size-7 shrink-0 items-center justify-center rounded-[0.6rem] bg-sunken text-xs font-bold"
                >
                  {LETTERS[i]}
                </span>
                <span lang={ctx.lang.locale} className={han ? 'font-han text-lg' : undefined}>
                  {opt}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      {checked && data.tr && <p className="text-sm text-ink-2">{data.tr}</p>}
      {checked && result && !result.correct && result.solution && (
        <p className="text-sm font-medium text-ink-2">
          <Tx k="Respuestas:" /> {result.solution}
        </p>
      )}
    </div>
  );
}

export const clozeBoxPlugin: ExercisePlugin<ClozeBoxData> = {
  type: 'cloze-box',
  label: 'Completar con el recuadro',
  schema: clozeBoxSchema,
  Component: ClozeBox,
  check: (data, answer) => {
    const a = Array.isArray(answer) ? (answer as number[]) : [];
    return {
      correct: data.answers.every((x, i) => a[i] === x),
      solution: data.answers.map((x, i) => `${i + 1}${LETTERS[x]}`).join('  '),
    };
  },
};
