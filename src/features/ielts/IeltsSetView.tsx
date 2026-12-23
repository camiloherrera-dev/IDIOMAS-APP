import { Fragment } from 'react';
import { cn } from '@/components/ui/cn';
import type { IeltsQuestion, IeltsSet } from '@/core/exams/ielts-schema';
import type { IeltsAnswer } from '@/core/exams/ielts-score';

export type Answers = Record<number, IeltsAnswer>;

const TF = { tf: ['True', 'False', 'Not Given'], yn: ['Yes', 'No', 'Not Given'] } as const;
const TF_ID = ['T', 'F', 'N'] as const;

export const questionRange = (s: IeltsSet) => `${s.questions[0].n}–${s.questions[s.questions.length - 1].n}`;

/** texto con huecos `{n}`: formulario, notas, tabla o resumen. Las líneas con `|` se dibujan como tabla */
function Body({
  set,
  answers,
  onAnswer,
  locked,
}: {
  set: IeltsSet;
  answers: Answers;
  onAnswer: (n: number, v: IeltsAnswer) => void;
  locked?: boolean;
}) {
  const fills = new Map(set.questions.filter((q) => q.kind === 'fill').map((q) => [q.n, q]));
  const renderLine = (line: string) =>
    line.split(/(\{\d+\})/).map((part, i) => {
      const m = /^\{(\d+)\}$/.exec(part);
      if (!m) return <Fragment key={i}>{part}</Fragment>;
      const n = Number(m[1]);
      return (
        <input
          key={i}
          aria-label={`Pregunta ${n}`}
          data-q={n}
          disabled={locked}
          value={typeof answers[n] === 'string' ? (answers[n] as string) : ''}
          onChange={(e) => onAnswer(n, e.target.value)}
          placeholder={String(n)}
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          className="mx-1 inline-block h-9 w-36 rounded-lg bg-sunken px-2 text-center text-[0.95rem] font-medium outline-none focus:ring-2 focus:ring-[var(--c-accent)]"
        />
      );
    });
  void fills;
  const lines = (set.body ?? '').split('\n');
  const rows = lines.filter((l) => l.includes('|'));
  const table = rows.length >= 2 && rows.length === lines.filter((l) => l.trim()).length;
  if (table) {
    const [head, ...rest] = rows.map((r) => r.split('|').map((c) => c.trim()));
    return (
      <div className="card overflow-x-auto p-0">
        <table className="w-full min-w-[28rem] border-collapse text-left text-[0.95rem]">
          <thead>
            <tr>
              {head.map((h, i) => (
                <th key={i} className="border-b border-[var(--c-hairline,#0001)] bg-sunken px-3 py-2 font-semibold">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rest.map((r, ri) => (
              <tr key={ri}>
                {r.map((c, ci) => (
                  <td key={ci} className="border-b border-[var(--c-hairline,#0001)] px-3 py-2 align-top leading-9">
                    {renderLine(c)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  return (
    <div className="card grid gap-1 p-4 text-[0.95rem] leading-9">
      {lines.map((l, i) => (
        <p key={i} className={cn(l.startsWith('# ') && 'font-bold leading-snug')}>
          {renderLine(l.replace(/^# /, ''))}
        </p>
      ))}
    </div>
  );
}

function Choice({
  q,
  set,
  value,
  onAnswer,
  locked,
}: {
  q: Exclude<IeltsQuestion, { kind: 'fill' }>;
  set: IeltsSet;
  value: IeltsAnswer;
  onAnswer: (v: IeltsAnswer) => void;
  locked?: boolean;
}) {
  const opt = (label: string, active: boolean, pick: () => void, key: string) => (
    <button
      key={key}
      type="button"
      disabled={locked}
      aria-pressed={active}
      onClick={pick}
      className={cn(
        'pressable w-full rounded-xl px-3.5 py-2.5 text-left text-[0.95rem] leading-snug hairline',
        active ? 'bg-accent-soft font-semibold text-ink ring-2 ring-[var(--c-accent)]' : 'bg-surface',
      )}
    >
      {label}
    </button>
  );
  if (q.kind === 'mc')
    return (
      <div className="grid gap-2">
        <p className="font-medium leading-snug">{q.stem}</p>
        {q.options.map((o, i) => opt(`${String.fromCharCode(65 + i)}  ${o}`, value === i, () => onAnswer(i), String(i)))}
      </div>
    );
  if (q.kind === 'tfng')
    return (
      <div className="grid gap-2">
        <p className="font-medium leading-snug">{q.statement}</p>
        <div className="grid grid-cols-3 gap-2">
          {TF[q.variant].map((o, i) => opt(o, value === TF_ID[i], () => onAnswer(TF_ID[i]), o))}
        </div>
      </div>
    );
  return (
    <div className="grid gap-2">
      <p className="font-medium leading-snug">{q.item}</p>
      <div className="flex flex-wrap gap-2">
        {(set.pool ?? []).map((p) => (
          <button
            key={p.id}
            type="button"
            disabled={locked}
            aria-pressed={value === p.id}
            aria-label={`Opción ${p.id}`}
            onClick={() => onAnswer(p.id)}
            className={cn(
              'pressable size-11 rounded-xl text-base font-semibold hairline',
              value === p.id ? 'bg-accent-soft ring-2 ring-[var(--c-accent)]' : 'bg-surface',
            )}
          >
            {p.id}
          </button>
        ))}
      </div>
    </div>
  );
}

/** una serie: instrucción, recuadro de opciones, imagen, cuerpo con huecos y preguntas de elección */
export function IeltsSetView({
  set,
  answers,
  onAnswer,
  locked,
  flagged,
  onFlag,
}: {
  set: IeltsSet;
  answers: Answers;
  onAnswer: (n: number, v: IeltsAnswer) => void;
  locked?: boolean;
  flagged?: Set<number>;
  onFlag?: (n: number) => void;
}) {
  const choice = set.questions.filter((q) => q.kind !== 'fill');
  return (
    <section className="grid gap-4" aria-label={`Preguntas ${questionRange(set)}`}>
      <header>
        <h3 className="text-lg font-bold tracking-tight">Questions {questionRange(set)}</h3>
        <p className="mt-1 text-sm leading-relaxed text-ink-2">{set.instructions}</p>
      </header>
      {set.image && (
        <figure className="card overflow-hidden p-2">
          <img
            src={`${import.meta.env.BASE_URL}${set.image}`}
            alt={set.imageAlt ?? ''}
            className="mx-auto max-h-[26rem] w-full object-contain"
          />
        </figure>
      )}
      {set.pool && !set.pool.every((p) => p.text === p.id) && (
        <div className="card grid gap-1.5 p-4 text-[0.95rem]">
          {set.poolTitle && <p className="font-semibold">{set.poolTitle}</p>}
          {set.pool.map((p) => (
            <p key={p.id} className="flex gap-2 leading-snug">
              <b className="w-5 shrink-0">{p.id}</b>
              <span>{p.text}</span>
            </p>
          ))}
        </div>
      )}
      {set.body && <Body set={set} answers={answers} onAnswer={onAnswer} locked={locked} />}
      {choice.map((q) => (
        <div key={q.n} id={`q-${q.n}`} className="card grid gap-2 p-4">
          <div className="flex items-start justify-between gap-3">
            <span className="text-sm font-bold text-accent">{q.n}</span>
            {onFlag && (
              <button
                type="button"
                onClick={() => onFlag(q.n)}
                aria-pressed={flagged?.has(q.n)}
                className="text-xs font-semibold text-ink-3 underline-offset-2 aria-pressed:text-accent aria-pressed:underline"
              >
                {flagged?.has(q.n) ? 'Marcada para revisar' : 'Marcar para revisar'}
              </button>
            )}
          </div>
          <Choice q={q} set={set} value={answers[q.n]} onAnswer={(v) => onAnswer(q.n, v)} locked={locked} />
        </div>
      ))}
    </section>
  );
}
