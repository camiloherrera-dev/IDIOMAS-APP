import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { Button } from '@/components/ui/Button';
import { bandFromCorrect, bandLabel, c1Status, IELTS_C1_ADVICE, IELTS_NOT_OFFICIAL, type IeltsAttempt } from '@/core/exams/ielts';
import { getIeltsAttempts } from '@/core/exams/ielts-attempts';
import { listIeltsExams } from './exams';

export function IeltsHome() {
  const navigate = useNavigate();
  const [exams, setExams] = useState<{ id: string; title: string }[] | null>(null);
  const [attempts, setAttempts] = useState<IeltsAttempt[]>([]);
  useEffect(() => {
    void listIeltsExams().then(setExams);
    void getIeltsAttempts().then(setAttempts);
  }, []);
  const c1 = c1Status(attempts);
  const bestOf = (exam: string, skill: 'listening' | 'reading') => {
    const v = attempts.filter((a) => a.exam === exam && a.skill === skill && a.clean).map((a) => a.correct);
    return v.length ? bandLabel(bandFromCorrect(Math.max(...v))) : null;
  };
  return (
    <div className="pt-safe mx-auto grid max-w-xl gap-6 px-5 pb-safe py-8">
      <div>
        <p className="text-sm font-semibold text-accent">Examen de inglés</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight">Simulacro IELTS Academic</h1>
        <p className="mt-2 text-[0.95rem] leading-relaxed text-ink-2">
          Mismo formato y misma tabla de notas: Listening de 40 preguntas, Academic Reading de 40, Writing y Speaking.{' '}
          {IELTS_NOT_OFFICIAL}
        </p>
      </div>
      <p className="rounded-xl bg-accent-soft p-3 text-sm leading-relaxed" data-testid="ielts-advice">
        {IELTS_C1_ADVICE}
      </p>
      <div className="card grid gap-1 p-4 text-sm">
        <p className="font-semibold">Banda 7 (C1) en escucha y lectura</p>
        <p className="text-ink-2">
          Se pide banda 7 o más en Listening y en Reading por separado, en dos exámenes distintos.{' '}
          {c1.reached
            ? 'Ya lo lograste.'
            : `Te falta${c1.missing === 1 ? '' : 'n'} ${c1.missing} examen${c1.missing === 1 ? '' : 'es'}.`}
        </p>
      </div>
      {exams?.map((e) => (
        <div key={e.id} className="card grid gap-3 p-5">
          <p className="text-lg font-bold">{e.title}</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {(['listening', 'reading'] as const).map((s) => (
              <Button key={s} variant="secondary" onClick={() => navigate(`/ielts/${e.id}/${s}`)}>
                {s === 'listening' ? 'Listening' : 'Reading'}
                {bestOf(e.id, s) ? ` · mejor ${bestOf(e.id, s)}` : ''}
              </Button>
            ))}
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {(['writing', 'speaking'] as const).map((s) => (
              <Button key={s} variant="ghost" onClick={() => navigate(`/ielts/${e.id}/${s}`)}>
                {s === 'writing' ? 'Writing (con el tutor)' : 'Speaking (con el tutor)'}
              </Button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
