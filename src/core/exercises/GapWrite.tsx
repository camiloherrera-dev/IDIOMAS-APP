import { Tx, useT } from '@/i18n/Tx';
import { Play } from '@phosphor-icons/react';
import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { cn } from '@/components/ui/cn';
import { checkText } from '../answer-check';
import { speak, ttsSupported } from '../audio';
import { gapWriteSchema, type GapWriteData } from '../schema';
import type { CheckResult, ExercisePlugin, ExerciseProps, LanguagePack } from '../types';
import { ExerciseHeading } from './shared';

const GAP = '___';

/** la frase con el hueco marcado */
function GapText({ text, locale }: { text: string; locale: string }) {
  const parts = text.split(GAP);
  return (
    <p lang={locale} className="text-xl leading-relaxed font-medium tracking-tight text-ink">
      {parts.map((p, i) => (
        <Fragment key={i}>
          {p}
          {i < parts.length - 1 && (
            <span
              aria-label="hueco"
              className="mx-1 inline-block min-w-16 translate-y-1 border-b-2 border-accent align-baseline"
              role="img"
            />
          )}
        </Fragment>
      ))}
    </p>
  );
}

/** «könnte» → «koennte», como se escribe sin teclado alemán */
const spelledOut = (w: string) => w.replace(/[äöüÄÖÜ]/g, (c) => `${c.normalize('NFD')[0]}e`);

export function checkGapWrite(data: GapWriteData, answer: unknown, lang: Pick<LanguagePack, 'normalizeAnswer'>): CheckResult {
  const given = typeof answer === 'string' ? answer : '';
  // sin tolerancia de erratas: en una prueba la ortografía cuenta (las tildes se perdonan salvo con `strict`)
  const res = checkText(
    given,
    data.strict ? data.answers.flatMap((a) => [a, spelledOut(a)]) : data.answers,
    { diacritics: data.strict ? 'strict' : 'lenient', typoTolerance: false },
    lang.normalizeAnswer,
  );
  return data.strict ? { ...res, solution: data.answers[0] } : res;
}

/** escribir la respuesta exacta: hueco, forma de la palabra, transformación, corrección o dictado */
function GapWrite({ data, ctx, answer, setAnswer, status, result, submit }: ExerciseProps<GapWriteData>) {
  const tr = useT();
  const { lang } = ctx;
  const inputRef = useRef<HTMLInputElement>(null);
  const value = typeof answer === 'string' ? answer : '';
  const [plays, setPlays] = useState(0);
  const count = useRef(0);
  const checked = status === 'checked';
  const limit = data.maxPlays;

  const play = useCallback(() => {
    if (!data.audioText || (limit && count.current >= limit)) return;
    count.current += 1;
    setPlays(count.current);
    speak(data.audioText, lang.locale, { rate: ctx.prefs.voiceRate });
  }, [data.audioText, lang.locale, ctx.prefs.voiceRate, limit]);

  useEffect(() => {
    count.current = 0;
    // con límite de escuchas no suena solo (en iOS podría no sonar y gastar una escucha)
    if (data.audioText && !limit) play();
    else if (data.audioText) return;
    else if (window.matchMedia('(pointer: fine)').matches) inputRef.current?.focus({ preventScroll: true });
  }, [data.audioText, play, limit]);

  const exhausted = Boolean(limit && plays >= limit);
  return (
    <div className="flex flex-col gap-5">
      <ExerciseHeading>{data.instruction}</ExerciseHeading>

      {data.audioText && (
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={play}
            disabled={!ttsSupported() || (exhausted && !checked)}
            aria-label="Escuchar la frase"
            className="pressable inline-flex size-16 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent disabled:bg-sunken disabled:text-ink-3"
          >
            <Play size={28} weight="fill" />
          </button>
          <p className="text-sm text-ink-2">
            {limit
              ? exhausted
                ? 'Ya no quedan escuchas.'
                : `${plays === 0 ? 'Toca para escuchar. ' : ''}Se puede escuchar ${limit === 1 ? 'una sola vez' : `${limit} veces`}. Llevas ${plays}.`
              : tr('Escúchala las veces que quieras.')}
          </p>
        </div>
      )}

      {data.lead && (
        <p lang={lang.locale} className="rounded-[var(--radius-control)] bg-sunken px-4 py-3 text-lg text-ink">
          {data.lead}
        </p>
      )}

      {data.text && <GapText text={data.text} locale={lang.locale} />}
      {data.tr && <p className="-mt-2 text-ink-3">{data.tr}</p>}

      {data.keyword && (
        <p className="flex items-center gap-2 text-sm text-ink-2">
          {data.strict ? tr('Pista') : data.lead ? tr('Palabra clave') : 'Palabra'}
          <span
            lang={lang.locale}
            className={cn(
              'rounded-md bg-accent-soft px-2.5 py-1 font-bold text-accent',
              data.strict ? 'text-sm' : 'font-mono text-base tracking-wider',
            )}
          >
            {data.keyword}
          </span>
        </p>
      )}

      <label className="flex flex-col gap-2">
        <span className="text-sm font-medium text-ink-2">
          <Tx k="Tu respuesta" />
        </span>
        <input
          ref={inputRef}
          lang={lang.locale}
          value={value}
          readOnly={checked}
          autoCapitalize="off"
          autoCorrect="off"
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="done"
          onChange={(e) => setAnswer(e.target.value.length ? e.target.value : null)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              if (value.trim()) submit();
            }
          }}
          className={cn(
            'w-full rounded-[var(--radius-control)] bg-surface px-4 py-3.5 text-[1.125rem] text-ink outline-none hairline',
            'focus:shadow-[inset_0_0_0_2px_var(--c-accent)]',
            checked && result?.correct && 'shadow-[inset_0_0_0_2px_var(--c-ok)]',
            checked && result && !result.correct && 'shadow-[inset_0_0_0_2px_var(--c-bad)]',
          )}
        />
      </label>

      {checked && data.solution && (
        <p lang={lang.locale} className="text-ink-2">
          {data.solution}
        </p>
      )}
    </div>
  );
}

export const gapWritePlugin: ExercisePlugin<GapWriteData> = {
  type: 'gap-write',
  label: 'Escribir la respuesta exacta',
  schema: gapWriteSchema,
  Component: GapWrite,
  check: (data, answer, { lang }) => checkGapWrite(data, answer, lang),
};
