import { Button } from '@/components/ui/Button';
import { bandFromCorrect, bandLabel, cefrOfBand, correctToNextBand, IELTS_QUESTIONS } from '@/core/exams/ielts';
import type { IeltsSet, ListeningPart, ReadingPart } from '@/core/exams/ielts-schema';
import { questionSolution, type IeltsPartScore, type IeltsAnswer } from '@/core/exams/ielts-score';
import type { Answers } from './IeltsSetView';

const shown = (a: IeltsAnswer, q: IeltsSet['questions'][number]) => {
  if (a === undefined || a === '') return '— sin respuesta —';
  if (q.kind === 'mc' && typeof a === 'number') return String.fromCharCode(65 + a);
  if (q.kind === 'tfng')
    return a === 'T' ? (q.variant === 'tf' ? 'True' : 'Yes') : a === 'F' ? (q.variant === 'tf' ? 'False' : 'No') : 'Not Given';
  return String(a);
};

export function IeltsResult({
  skill,
  parts,
  answers,
  score,
  clean,
  onExit,
}: {
  skill: 'listening' | 'reading';
  parts: (ListeningPart | ReadingPart)[];
  answers: Answers;
  score: IeltsPartScore;
  clean: boolean;
  onExit: () => void;
}) {
  const band = bandFromCorrect(score.correct);
  const next = correctToNextBand(score.correct);
  const ok = new Map(score.results.map((r) => [r.n, r.ok]));
  return (
    <div className="pt-safe mx-auto grid max-w-2xl gap-6 px-5 pb-safe py-8" data-testid="ielts-result">
      <div>
        <p className="text-sm font-semibold text-accent">{skill === 'listening' ? 'Listening' : 'Academic Reading'}</p>
        <h1 className="mt-1 text-[2.5rem] leading-[1.05] font-bold tracking-tight">Banda {bandLabel(band)}</h1>
        <p className="mt-2 text-lg text-ink-2">
          {score.correct} de {IELTS_QUESTIONS} aciertos · {cefrOfBand(band)}
        </p>
        {next && (
          <p className="mt-1 text-sm text-ink-3">
            Con {next.needed} {next.needed === 1 ? 'acierto' : 'aciertos'} más tendrías la banda {bandLabel(next.band)}.
          </p>
        )}
        {!clean && (
          <p className="mt-3 rounded-xl bg-bad-soft p-3 text-sm text-bad">
            Este intento no cuenta para C1: saliste del examen o se interrumpió.
          </p>
        )}
        <p className="mt-3 text-xs leading-relaxed text-ink-3">
          La tabla de bandas es un promedio; en un examen oficial puede variar un poco. Simulacro propio con el formato del IELTS
          Academic, no material oficial.
        </p>
      </div>
      <div className="card grid gap-2 p-5 text-sm">
        <p className="font-semibold">Por tipo de pregunta</p>
        {Object.entries(score.byKind).map(([k, v]) => (
          <div key={k} className="flex justify-between gap-3">
            <span>{{ mc: 'Opción múltiple', match: 'Emparejar', fill: 'Completar (se escribe)' }[k] ?? k}</span>
            <span className="text-ink-2 tabular-nums">
              {v.correct} de {v.total}
            </span>
          </div>
        ))}
      </div>
      {parts.map((p) => (
        <section key={p.part} className="grid gap-3">
          <h2 className="text-lg font-bold">
            {'title' in p ? `Part ${p.part} · ${p.title}` : `Passage ${p.part} · ${p.passage.title}`}
          </h2>
          {p.sets.flatMap((s) =>
            s.questions.map((q) => (
              <div key={q.n} className="card grid gap-1 p-4 text-sm" data-ok={ok.get(q.n) ? '1' : '0'}>
                <p>
                  <b className={ok.get(q.n) ? 'text-ok' : 'text-bad'}>
                    {q.n} · {ok.get(q.n) ? 'Correcta' : 'Incorrecta'}
                  </b>
                </p>
                {!ok.get(q.n) && (
                  <p className="text-ink-2">
                    Tu respuesta: {shown(answers[q.n], q)} · Correcta: <b>{questionSolution(q, s as IeltsSet)}</b>
                  </p>
                )}
                <p className="text-ink-2">
                  {skill === 'listening' ? 'En el audio' : 'En el texto'}: <i>{q.evidence}</i>
                </p>
                {q.why && !ok.get(q.n) && <p className="text-ink-3">{q.why}</p>}
              </div>
            )),
          )}
          {'transcript' in p && (
            <details className="card p-4 text-sm">
              <summary className="cursor-pointer font-semibold">Guion del audio</summary>
              <p className="mt-2 whitespace-pre-line leading-relaxed text-ink-2">{p.transcript}</p>
            </details>
          )}
        </section>
      ))}
      <Button onClick={onExit}>Volver</Button>
    </div>
  );
}
