import { Tx } from '@/i18n/Tx';
import { useEffect } from 'react';
import { SpeakButton } from '@/components/SpeakButton';
import { TermText } from '@/components/TermText';
import { speak } from '@/core/audio';
import { isCognate } from '@/core/cognates';
import type { LanguagePack, Term } from '@/core/types';
import { ExerciseHeading } from '@/core/exercises/shared';
import { useProfile } from '@/hooks/useProfile';

/** presentación de una palabra nueva antes de los ejercicios */
export function IntroCard({ term, lang }: { term: Term; lang: LanguagePack }) {
  const profile = useProfile();
  const rate = profile?.voiceRate ?? 0.9;

  useEffect(() => {
    speak(term.term, lang.locale, { rate, reading: term.reading });
  }, [term.term, term.reading, lang.locale, rate]);

  const example = term.examples[0];
  const facts = lang.introFacts?.(term) ?? [];
  return (
    <div className="flex flex-col gap-6">
      <ExerciseHeading>
        <Tx k="Palabra nueva" />
      </ExerciseHeading>

      <div className="card flex flex-col items-center gap-5 px-6 pt-10 pb-8 text-center">
        <TermText lang={lang} term={term} size="xl" />
        <SpeakButton text={term.term} reading={term.reading} locale={lang.locale} size="md" />
        <div>
          <p className="text-2xl font-semibold tracking-tight">{term.meaning.es}</p>
          {term.pos && <p className="mt-1 text-sm text-ink-3">{term.pos}</p>}
        </div>
        {facts.length > 0 && (
          <ul className="flex flex-wrap justify-center gap-2" aria-label="Datos de la palabra">
            {facts.map((f) => (
              <li key={f} className="rounded-full bg-sunken px-3 py-1 text-sm text-ink-2">
                {f}
              </li>
            ))}
          </ul>
        )}
      </div>

      {example && (
        <div className="flex items-start gap-3 rounded-[var(--radius-control)] bg-sunken p-4">
          <SpeakButton text={example.text} locale={lang.locale} size="sm" label="Escuchar el ejemplo" />
          <div className="min-w-0">
            <p lang={lang.locale} className="text-lg leading-snug font-medium">
              {example.text}
            </p>
            {example.reading && <p className="text-sm text-ink-2">{example.reading}</p>}
            <p className="mt-0.5 text-ink-2">{example.translation}</p>
          </div>
        </div>
      )}

      {isCognate(term) && (
        <p className="text-sm text-ink-3">Casi igual que en español: la oyes aquí, pero no crea tarjeta de repaso.</p>
      )}

      {term.notes && <p className="text-[0.95rem] leading-relaxed text-ink-2">{term.notes}</p>}
    </div>
  );
}
