import { Tx, useT } from '@/i18n/Tx';
import { Microphone, Stop } from '@phosphor-icons/react';
import { useEffect, useRef, useState } from 'react';
import { SpeakButton } from '@/components/SpeakButton';
import { cn } from '@/components/ui/cn';
import { speakRecordSchema, type SpeakRecordData } from '../schema';
import type { ExercisePlugin, ExerciseProps } from '../types';
import { ExerciseHeading } from './shared';

type Rating = 'ok' | 'again';

/** grabarse y compararse con el modelo; la grabación no sale del dispositivo ni se guarda */
function SpeakRecord({ data, ctx, answer, setAnswer, status }: ExerciseProps<SpeakRecordData>) {
  const tr = useT();
  const han = ctx.lang.script === 'hanzi';
  const [state, setState] = useState<'idle' | 'recording' | 'done' | 'denied'>('idle');
  const [url, setUrl] = useState<string | null>(null);
  const rec = useRef<MediaRecorder | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const checked = status === 'checked';
  const canRecord =
    typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia) && typeof MediaRecorder !== 'undefined';

  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
      rec.current?.stream.getTracks().forEach((t) => t.stop());
      if (url) URL.revokeObjectURL(url);
    },
    [url],
  );

  async function start() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chunks: Blob[] = [];
      const r = new MediaRecorder(stream);
      r.ondataavailable = (e) => chunks.push(e.data);
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        setUrl(URL.createObjectURL(new Blob(chunks, { type: r.mimeType })));
        setState('done');
      };
      rec.current = r;
      r.start();
      setState('recording');
      timer.current = window.setTimeout(() => r.state === 'recording' && r.stop(), data.seconds * 1000);
    } catch {
      setState('denied');
    }
  }

  function stop() {
    window.clearTimeout(timer.current);
    if (rec.current?.state === 'recording') rec.current.stop();
  }

  const text = cn('leading-relaxed', han ? 'font-han text-2xl font-medium' : 'text-2xl font-semibold');
  return (
    <div className="flex flex-col gap-5">
      <ExerciseHeading>{data.mode === 'read' ? tr('Lee en voz alta') : tr('Responde en voz alta')}</ExerciseHeading>
      <div className="flex items-start gap-3 rounded-[var(--radius-control)] bg-surface p-4 hairline">
        <SpeakButton text={data.prompt} locale={ctx.lang.locale} />
        <p lang={ctx.lang.locale} className={text}>
          {data.prompt}
        </p>
      </div>

      <div className="grid gap-2.5">
        {canRecord && state !== 'denied' ? (
          state === 'recording' ? (
            <button
              type="button"
              onClick={stop}
              className="pressable flex min-h-14 items-center justify-center gap-2 rounded-[var(--radius-control)] bg-bad text-white font-semibold"
            >
              <Stop size={20} weight="fill" /> <Tx k="Parar la grabación" />
            </button>
          ) : (
            <button
              type="button"
              data-record
              disabled={checked}
              onClick={() => void start()}
              className="pressable flex min-h-14 items-center justify-center gap-2 rounded-[var(--radius-control)] bg-accent-soft font-semibold text-accent"
            >
              <Microphone size={20} weight="fill" /> {state === 'done' ? tr('Grabar otra vez') : tr('Grabarme')}
            </button>
          )
        ) : (
          <p className="text-sm text-ink-2">
            {state === 'denied'
              ? 'No hay permiso para el micrófono: dilo en voz alta sin grabar y valórate igual.'
              : 'Este navegador no puede grabar: dilo en voz alta y valórate igual.'}
          </p>
        )}
        {url && <audio controls src={url} className="w-full" aria-label={tr('Tu grabación')} />}
      </div>

      {/* valorarse no exige grabar: se puede decir en voz alta (o saltarlo) y seguir */}
      {state !== 'recording' && (
        <div className="flex flex-col gap-2" role="group" aria-label="Cómo te salió">
          <p className="text-sm text-ink-2">
            {state === 'done'
              ? 'Compárate con el modelo y valórate con sinceridad.'
              : 'Grábate o dilo en voz alta, y valórate para seguir.'}
          </p>
          {(
            [
              ['ok', tr('Se entendía bien')],
              ['again', tr('Tengo que repetirlo')],
            ] as [Rating, string][]
          ).map(([v, label]) => (
            <button
              key={v}
              type="button"
              data-rate={v}
              disabled={checked}
              aria-pressed={answer === v}
              onClick={() => setAnswer(v)}
              className={cn(
                'pressable min-h-12 rounded-[var(--radius-control)] px-4 text-left font-medium hairline',
                answer === v ? 'bg-accent-soft shadow-[inset_0_0_0_2px_var(--c-accent)]' : 'bg-surface',
              )}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {(checked || state === 'done') && (
        <div className="rounded-[var(--radius-control)] bg-sunken p-3">
          <div className="flex items-start gap-3">
            <SpeakButton text={data.model} locale={ctx.lang.locale} size="sm" label={tr('Escuchar el modelo')} />
            <p lang={ctx.lang.locale} className={cn(han ? 'font-han text-lg' : 'text-lg', 'font-medium')}>
              {data.model}
            </p>
          </div>
          <p className="mt-1 text-sm text-ink-2">{data.tr}</p>
        </div>
      )}
    </div>
  );
}

export const speakRecordPlugin: ExercisePlugin<SpeakRecordData> = {
  type: 'speak-record',
  label: 'Hablar',
  schema: speakRecordSchema,
  Component: SpeakRecord,
  check: (data, answer) => ({
    correct: answer === 'ok',
    feedback: answer === 'ok' ? undefined : 'Escucha el modelo, repítelo con calma y vuelve a grabarte cuando quieras.',
    solution: data.model,
  }),
};
