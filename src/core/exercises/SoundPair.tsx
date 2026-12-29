import { useT } from '@/i18n/Tx';
import { useCallback, useEffect, useRef } from 'react';
import { SpeakButton } from '@/components/SpeakButton';
import { speak } from '../audio';
import { soundPairSchema, type SoundPairData } from '../schema';
import type { ExercisePlugin, ExerciseProps } from '../types';
import { ListenControls } from './ListenControls';
import { choiceState } from './MultipleChoice';
import { ChoiceButton, ExerciseHeading } from './shared';

const answerOf = (data: SoundPairData) => data.answer ?? 0;

/** «¿Cuál oyes?»: palabras que solo cambian en un sonido; al comprobar suenan todas, una tras otra */
function SoundPair({ data, ctx, answer, setAnswer, status }: ExerciseProps<SoundPairData>) {
  const tr = useT();
  const { lang } = ctx;
  const rate = ctx.prefs.voiceRate;
  const correct = answerOf(data);
  const checked = status === 'checked';

  // la comparación se corta al pasar de tarjeta o al tocar cualquier botón de audio
  const playing = useRef(false);
  const stop = useCallback(() => {
    playing.current = false;
  }, []);
  useEffect(() => {
    if (!checked) return;
    playing.current = true;
    const play = (i: number) => {
      if (!playing.current || i >= data.words.length) return;
      speak(data.words[i].text, lang.locale, { rate, onEnd: () => play(i + 1) });
    };
    const wait = window.setTimeout(() => play(0), 600);
    return () => {
      window.clearTimeout(wait);
      stop();
    };
  }, [checked, data.words, lang.locale, rate, stop]);

  return (
    <div className="flex flex-col gap-6">
      <ExerciseHeading>{data.question ?? tr('¿Cuál oyes?')}</ExerciseHeading>

      <div onClickCapture={stop}>
        {/* sin subtítulo antes de responder: diría la respuesta */}
        <ListenControls text={data.words[correct].text} locale={lang.locale} rate={rate} reveal={checked} noSubtitle />
      </div>

      <div className="grid gap-2.5" role="group" aria-label="Opciones">
        {data.words.map((w, i) => (
          <div key={w.text} className="flex items-center gap-2.5">
            <ChoiceButton
              index={i}
              state={choiceState(i, { answer, status, data: { answer: correct } })}
              disabled={checked}
              onClick={() => setAnswer(i)}
            >
              <span lang={lang.locale} className="text-lg">
                {w.text}
              </span>
              {checked && <span className="block text-sm font-normal text-ink-2">{w.tr}</span>}
            </ChoiceButton>
            {checked && (
              <span onClickCapture={stop}>
                <SpeakButton text={w.text} locale={lang.locale} />
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export const soundPairPlugin: ExercisePlugin<SoundPairData> = {
  type: 'sound-pair',
  label: '¿Cuál oyes?',
  schema: soundPairSchema,
  Component: SoundPair,
  check: (data, answer) => ({ correct: answer === answerOf(data), solution: data.words[answerOf(data)].text }),
};
