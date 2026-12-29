import { useT } from '@/i18n/Tx';
import { SpeakButton } from '@/components/SpeakButton';
import { listenChooseSchema, type ListenChooseData } from '../schema';
import type { ExercisePlugin, ExerciseProps } from '../types';
import { ListenControls } from './ListenControls';
import { choiceState } from './MultipleChoice';
import { ChoiceButton, ExerciseHeading } from './shared';

function ListenChoose({ data, ctx, answer, setAnswer, status }: ExerciseProps<ListenChooseData>) {
  const tr = useT();
  const { lang } = ctx;

  const rate = ctx.prefs.voiceRate;

  return (
    <div className="flex flex-col gap-6">
      <ExerciseHeading>{data.question ?? tr('Escucha y elige')}</ExerciseHeading>

      <ListenControls
        text={data.audioText}
        locale={lang.locale}
        rate={rate}
        reveal={status === 'checked'}
        noSubtitle={Boolean(data.compare)}
        subtitleClassName={lang.script === 'hanzi' ? 'font-han text-xl' : undefined}
      />
      {status === 'checked' && data.tr && <p className="-mt-5 text-center text-ink-2">{data.tr}</p>}

      <div className="grid gap-2.5" role="group" aria-label="Opciones">
        {data.options.map((opt, i) => (
          <ChoiceButton
            key={`${i}-${opt}`}
            index={i}
            state={choiceState(i, { answer, status, data })}
            disabled={status === 'checked'}
            onClick={() => setAnswer(i)}
          >
            <span
              lang={data.targetOptions ? lang.locale : 'es'}
              className={data.targetOptions && lang.script === 'hanzi' ? 'font-han text-xl' : undefined}
            >
              {opt}
            </span>
          </ChoiceButton>
        ))}
      </div>

      {data.compare && status === 'checked' && (
        <section aria-label={tr('Compáralas')} className="card divide-y divide-line px-4">
          <h3 className="py-3 text-sm font-semibold text-ink-2">Óyelas seguidas</h3>
          {data.compare.map((w) => (
            <div key={w.text} className="flex items-center gap-3 py-2.5">
              <SpeakButton text={w.text} locale={lang.locale} size="sm" label={`Escuchar ${w.text}`} />
              <span className="min-w-0">
                <span lang={lang.locale} className="font-semibold text-ink">
                  {w.text}
                </span>
                <span className="text-ink-2"> · {w.tr}</span>
              </span>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}

export const listenChoosePlugin: ExercisePlugin<ListenChooseData> = {
  type: 'listen-choose',
  label: 'Escuchar y elegir',
  schema: listenChooseSchema,
  Component: ListenChoose,
  check: (data, answer) => ({ correct: answer === data.answer, solution: data.options[data.answer] }),
};
