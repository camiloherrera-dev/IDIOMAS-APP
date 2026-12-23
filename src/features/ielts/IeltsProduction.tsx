import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Button } from '@/components/ui/Button';
import { cn } from '@/components/ui/cn';
import type { IeltsExam } from '@/core/exams/ielts-schema';

const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

const CRITERIA = {
  writing: 'Task Achievement/Response, Coherence and Cohesion, Lexical Resource y Grammatical Range and Accuracy',
  speaking: 'Fluency and Coherence, Lexical Resource, Grammatical Range and Accuracy y Pronunciation',
};

/** Writing y Speaking no se certifican: se hacen con tiempo y se pasan al tutor con IA, que da una banda orientativa */
export function IeltsProduction({ exam, skill }: { exam: IeltsExam; skill: 'writing' | 'speaking' }) {
  const navigate = useNavigate();
  const [t1, setT1] = useState('');
  const [t2, setT2] = useState('');
  const [copied, setCopied] = useState(false);
  const tutorText =
    skill === 'writing'
      ? `Califica estos dos textos como un examinador del IELTS Academic Writing. Da una banda (de 0 a 9, en medias bandas) para cada criterio (${CRITERIA.writing}), la banda de cada tarea (la Task 2 vale el doble) y 5 correcciones concretas. Aclara que es una estimación.\n\nTASK 1\n${exam.writing.task1.prompt}\n\nMi texto (${words(t1)} palabras):\n${t1}\n\nTASK 2\n${exam.writing.task2.prompt}\n\nMi texto (${words(t2)} palabras):\n${t2}`
      : `Hazme este Speaking como un examinador del IELTS, una parte a la vez, esperando mi respuesta. Al final da una banda orientativa por criterio (${CRITERIA.speaking}).\n\nParte 1: ${exam.speaking.part1.join(' | ')}\nParte 2: ${exam.speaking.part2.topic} (${exam.speaking.part2.points.join('; ')}; ${exam.speaking.part2.closing})\nParte 3: ${exam.speaking.part3.join(' | ')}`;

  return (
    <div className="pt-safe mx-auto grid max-w-2xl gap-5 px-5 pb-safe py-8">
      <h1 className="text-3xl font-bold tracking-tight">{skill === 'writing' ? 'Academic Writing' : 'Speaking'}</h1>
      <p className="rounded-xl bg-accent-soft p-3 text-sm leading-relaxed">
        La app no puede calificar esto como un examinador. Hazlo con tiempo, cópialo al tutor con IA y toma la banda como una
        estimación: no cuenta para el sello de C1.
      </p>
      {skill === 'writing' ? (
        <>
          {(
            [
              ['Task 1 · 20 minutos · mínimo 150 palabras', exam.writing.task1.prompt, t1, setT1],
              ['Task 2 · 40 minutos · mínimo 250 palabras', exam.writing.task2.prompt, t2, setT2],
            ] as const
          ).map(([h, p, v, set]) => (
            <section key={h} className="card grid gap-2 p-4">
              <h2 className="font-bold">{h}</h2>
              <p className="whitespace-pre-line text-[0.95rem] leading-relaxed">{p}</p>
              <textarea
                value={v}
                onChange={(e) => set(e.target.value)}
                rows={9}
                aria-label={h}
                className="w-full rounded-xl bg-sunken p-3 text-[0.95rem] outline-none focus:ring-2 focus:ring-[var(--c-accent)]"
              />
              <p
                className={cn('text-xs tabular-nums', words(v) < (h.startsWith('Task 1') ? 150 : 250) ? 'text-ink-3' : 'text-ok')}
              >
                {words(v)} palabras
              </p>
            </section>
          ))}
        </>
      ) : (
        <>
          <section className="card grid gap-2 p-4 text-[0.95rem]">
            <h2 className="font-bold">Parte 1 · preguntas personales (4 a 5 minutos)</h2>
            {exam.speaking.part1.map((q) => (
              <p key={q}>• {q}</p>
            ))}
          </section>
          <section className="card grid gap-2 p-4 text-[0.95rem]">
            <h2 className="font-bold">Parte 2 · tarjeta (1 minuto para pensar, hasta 2 para hablar)</h2>
            <p className="font-medium">{exam.speaking.part2.topic}</p>
            <p>You should say:</p>
            {exam.speaking.part2.points.map((p) => (
              <p key={p}>• {p}</p>
            ))}
            <p>{exam.speaking.part2.closing}</p>
          </section>
          <section className="card grid gap-2 p-4 text-[0.95rem]">
            <h2 className="font-bold">Parte 3 · discusión (4 a 5 minutos)</h2>
            {exam.speaking.part3.map((q) => (
              <p key={q}>• {q}</p>
            ))}
          </section>
        </>
      )}
      <Button
        onClick={() => {
          void navigator.clipboard?.writeText(tutorText).then(() => setCopied(true));
        }}
      >
        {copied ? 'Copiado: pégalo en el tutor' : 'Copiar para el tutor con IA'}
      </Button>
      <Button variant="ghost" onClick={() => navigate('/ielts')}>
        Volver
      </Button>
    </div>
  );
}
