import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { Button } from '@/components/ui/Button';
import { cn } from '@/components/ui/cn';
import { ScreenSkeleton } from '@/components/ui/Skeleton';
import { audioFileUrl } from '@/core/audio';
import { IELTS_C1_ADVICE, IELTS_LISTENING_MIN, IELTS_READING_MIN } from '@/core/exams/ielts';
import { addIeltsAttempt } from '@/core/exams/ielts-attempts';
import { scoreIeltsPart, type IeltsPartScore } from '@/core/exams/ielts-score';
import { partSets, type IeltsExam, type IeltsSet } from '@/core/exams/ielts-schema';
import { useScrollTop } from '@/hooks/useScrollTop';
import { IeltsProduction } from './IeltsProduction';
import { IeltsResult } from './IeltsResult';
import { IeltsSetView, type Answers } from './IeltsSetView';
import { loadIeltsExam } from './exams';

const PREVIEW_S = 30;
const CHECK_S = 30;
const FINAL_CHECK_S = 120;
/** segundos sin que el audio avance para ofrecer una salida */
const STALL_S = 6;

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

function useCountdown(seconds: number | null, onZero: () => void) {
  const [left, setLeft] = useState(seconds ?? 0);
  const zero = useRef(onZero);
  zero.current = onZero;
  useEffect(() => {
    if (seconds === null) return;
    setLeft(seconds);
    const end = Date.now() + seconds * 1000;
    const t = setInterval(() => {
      const l = Math.max(0, Math.round((end - Date.now()) / 1000));
      setLeft(l);
      if (l === 0) {
        clearInterval(t);
        zero.current();
      }
    }, 250);
    return () => clearInterval(t);
  }, [seconds]);
  return left;
}

/** Listening: cada parte suena una sola vez, sin pausa ni volver atrás */
function Listening({ exam, onDone }: { exam: IeltsExam; onDone: (a: Answers, clean: boolean) => void }) {
  const parts = exam.listening;
  const [answers, setAnswers] = useState<Answers>({});
  const [part, setPart] = useState(0);
  const [stage, setStage] = useState<'intro' | 'preview' | 'audio' | 'check'>('intro');
  const [blocked, setBlocked] = useState(false);
  useScrollTop(`${part}:${stage === 'intro'}`);
  const [stalled, setStalled] = useState(false);
  const audio = useRef<HTMLAudioElement | null>(null);
  const answersRef = useRef(answers);
  answersRef.current = answers;
  const finished = useRef(false);
  const set = parts[part];
  const last = part === parts.length - 1;
  const nums = partSets([set]).flatMap((x) => x.questions.map((q) => q.n));

  const playAudio = useCallback(() => {
    setStage('audio');
    const a = audio.current;
    if (!a) return;
    setBlocked(false);
    setStalled(false);
    // tras un fallo de red hay que volver a cargarlo; sigue desde donde se cortó, no desde el principio
    if (a.error) {
      const at = a.currentTime;
      a.load();
      if (at) a.currentTime = at;
    }
    a.play().catch(() => setBlocked(true));
  }, []);
  // si el audio se corta (red, dispositivo sin sonido), nadie debe quedarse atrapado en «Escuchando…»
  useEffect(() => {
    if (stage !== 'audio') return;
    let pos = -1;
    let still = 0;
    const t = setInterval(() => {
      const now = audio.current?.currentTime ?? 0;
      still = now === pos ? still + 1 : 0;
      pos = now;
      setStalled(still >= STALL_S);
    }, 1000);
    return () => clearInterval(t);
  }, [stage, part]);
  const left = useCountdown(stage === 'preview' ? PREVIEW_S : stage === 'check' ? (last ? FINAL_CHECK_S : CHECK_S) : null, () => {
    if (stage === 'preview') playAudio();
    else next();
  });
  function next() {
    if (last) {
      finished.current = true;
      onDone(answersRef.current, true);
    } else {
      setPart((p) => p + 1);
      setStage('preview');
    }
  }
  // salirse a mitad pierde el intento
  useEffect(
    () => () => {
      if (!finished.current)
        void addIeltsAttempt({ exam: exam.id, skill: 'listening', at: Date.now(), correct: 0, clean: false });
    },
    [exam.id],
  );

  if (stage === 'intro')
    return (
      <div className="mx-auto grid max-w-xl gap-5 px-5 py-10">
        <h1 className="text-3xl font-bold tracking-tight">Listening</h1>
        <ul className="grid gap-2 text-[0.95rem] leading-relaxed text-ink-2">
          <li>
            4 partes de 10 preguntas. Cada audio suena <b>una sola vez</b>, sin pausa ni subtítulos.
          </li>
          <li>
            Antes de cada audio tienes {PREVIEW_S} segundos para leer las preguntas; después, {CHECK_S} segundos para revisar (
            {FINAL_CHECK_S / 60} minutos tras la última).
          </li>
          <li>No se puede volver a una parte anterior. Si sales del examen, el intento se pierde.</li>
          <li>
            Voces con acento británico y norteamericano. Los acentos australiano y neozelandés del examen real no están
            disponibles.
          </li>
          <li>Usa auriculares y un lugar en silencio. Duración: unos {IELTS_LISTENING_MIN} minutos.</li>
        </ul>
        <p className="rounded-xl bg-accent-soft p-3 text-sm">{IELTS_C1_ADVICE}</p>
        <Button size="lg" onClick={() => setStage('preview')}>
          Empezar
        </Button>
      </div>
    );

  return (
    <div className="mx-auto grid max-w-2xl gap-4 px-5 py-6">
      <audio ref={audio} src={audioFileUrl(`en/ielts/${set.audio}`)} preload="auto" onEnded={() => setStage('check')} />
      <div className="sticky top-0 z-10 -mx-5 flex items-center justify-between gap-3 bg-[var(--c-bg,inherit)] px-5 py-2 backdrop-blur">
        <p className="font-semibold">
          Part {set.part} · Questions {nums[0]}–{nums[nums.length - 1]}
        </p>
        <p className="tabular-nums text-sm text-ink-2" data-testid="ielts-clock">
          {stage === 'preview' && `El audio empieza en ${fmt(left)}`}
          {stage === 'audio' && 'Escuchando…'}
          {stage === 'check' && `Revisa tus respuestas · ${fmt(left)}`}
        </p>
      </div>
      {stage === 'preview' && (
        <Button variant="secondary" onClick={playAudio}>
          Empezar el audio ya
        </Button>
      )}
      {stage === 'audio' && blocked && !stalled && <Button onClick={playAudio}>Toca para empezar el audio</Button>}
      {stage === 'audio' && stalled && (
        <div className="grid gap-3 rounded-xl bg-accent-soft p-4" role="alert">
          <p className="text-sm">
            <b>El audio no avanza.</b> Revisa tu conexión y el volumen. Tus respuestas siguen aquí.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={playAudio}>
              Reintentar
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setStage('check')}>
              Seguir sin el audio
            </Button>
          </div>
        </div>
      )}
      {stage === 'check' && (
        <Button variant="secondary" onClick={next}>
          {last ? 'Terminar el examen' : 'Pasar a la siguiente parte'}
        </Button>
      )}
      {set.sets.map((x) => (
        <IeltsSetView
          key={x.id}
          set={x}
          answers={answers}
          onAnswer={(n, v) => setAnswers((a) => ({ ...a, [n]: v }))}
          locked={stage === 'check' && left === 0}
        />
      ))}
    </div>
  );
}

/** Reading: 60 minutos, tres textos, navegación libre y marcar para revisar */
function Reading({ exam, onDone }: { exam: IeltsExam; onDone: (a: Answers, clean: boolean) => void }) {
  const sets = exam.reading;
  const [answers, setAnswers] = useState<Answers>({});
  const [flagged, setFlagged] = useState<Set<number>>(new Set());
  const [part, setPart] = useState(0);
  const [view, setView] = useState<'text' | 'questions'>('text');
  const [started, setStarted] = useState(false);
  useScrollTop(`${part}:${started}`);
  const [confirm, setConfirm] = useState(false);
  const answersRef = useRef(answers);
  answersRef.current = answers;
  const finished = useRef(false);
  const finish = useCallback(() => {
    finished.current = true;
    onDone(answersRef.current, true);
  }, [onDone]);
  const left = useCountdown(started ? IELTS_READING_MIN * 60 : null, finish);
  useEffect(
    () => () => {
      if (!finished.current && started)
        void addIeltsAttempt({ exam: exam.id, skill: 'reading', at: Date.now(), correct: 0, clean: false });
    },
    [exam.id, started],
  );
  const set = sets[part];
  const answered = (n: number) => answers[n] !== undefined && answers[n] !== '';
  const total = partSets(sets).flatMap((s) => s.questions.map((q) => q.n));
  const unanswered = total.filter((n) => !answered(n)).length;

  if (!started)
    return (
      <div className="mx-auto grid max-w-xl gap-5 px-5 py-10">
        <h1 className="text-3xl font-bold tracking-tight">Academic Reading</h1>
        <ul className="grid gap-2 text-[0.95rem] leading-relaxed text-ink-2">
          <li>
            3 textos y 40 preguntas en {IELTS_READING_MIN} minutos. Puedes ir y volver entre textos y preguntas, y marcar las
            dudosas.
          </li>
          <li>Los huecos se escriben: la ortografía cuenta y hay que respetar el límite de palabras de la instrucción.</li>
          <li>Un error no resta puntos. Si sales del examen, el intento no cuenta para C1.</li>
        </ul>
        <p className="rounded-xl bg-accent-soft p-3 text-sm">{IELTS_C1_ADVICE}</p>
        <Button size="lg" onClick={() => setStarted(true)}>
          Empezar
        </Button>
      </div>
    );

  const passage = (
    <article key={part} className="card grid gap-3 p-5 lg:max-h-[calc(100dvh-9rem)] lg:overflow-y-auto" aria-label="Texto">
      <h2 className="text-xl font-bold leading-tight">{set.passage.title}</h2>
      {set.passage.paragraphs.map((p, i) => (
        <p key={i} className="text-[0.95rem] leading-relaxed">
          {p.label && <b className="mr-2">{p.label}</b>}
          {p.text}
        </p>
      ))}
    </article>
  );
  const questions = (
    <div key={part} className="grid gap-8 lg:max-h-[calc(100dvh-9rem)] lg:overflow-y-auto lg:pr-1">
      {set.sets.map((x) => (
        <IeltsSetView
          key={x.id}
          set={x}
          answers={answers}
          onAnswer={(n, v) => setAnswers((a) => ({ ...a, [n]: v }))}
          flagged={flagged}
          onFlag={(n) => setFlagged((f) => (f.has(n) ? new Set([...f].filter((y) => y !== n)) : new Set(f).add(n)))}
        />
      ))}
    </div>
  );

  return (
    <div className="mx-auto grid max-w-6xl gap-4 px-4 py-4 pb-28">
      <div className="flex items-center justify-between gap-3">
        <div className="flex gap-1.5" role="tablist">
          {sets.map((s, i) => (
            <button
              key={s.part}
              role="tab"
              aria-selected={i === part}
              onClick={() => setPart(i)}
              className={cn(
                'pressable h-10 rounded-xl px-3 text-sm font-semibold hairline',
                i === part ? 'bg-accent text-accent-ink' : 'bg-surface',
              )}
            >
              Passage {s.part}
            </button>
          ))}
        </div>
        <p className={cn('tabular-nums font-semibold', left < 300 && 'text-bad')} data-testid="ielts-clock">
          {fmt(left)}
        </p>
      </div>
      <div className="flex gap-2 lg:hidden" role="tablist" aria-label="Vista">
        {(['text', 'questions'] as const).map((v) => (
          <button
            key={v}
            role="tab"
            aria-selected={view === v}
            onClick={() => setView(v)}
            className={cn(
              'pressable h-10 flex-1 rounded-xl text-sm font-semibold hairline',
              view === v ? 'bg-accent-soft' : 'bg-surface',
            )}
          >
            {v === 'text' ? 'Texto' : 'Preguntas'}
          </button>
        ))}
      </div>
      <div className="hidden gap-4 lg:grid lg:grid-cols-2">
        {passage}
        {questions}
      </div>
      <div className="lg:hidden">{view === 'text' ? passage : questions}</div>
      <nav
        aria-label="Preguntas"
        className="fixed inset-x-0 bottom-0 z-20 border-t border-[var(--c-hairline,#0002)] bg-[var(--c-bg,white)] px-3 pt-2 pb-safe"
      >
        <div className="mx-auto flex max-w-6xl items-center gap-2">
          <div className="flex min-w-0 flex-1 flex-wrap gap-1">
            {total.map((n) => (
              <button
                key={n}
                aria-label={`Ir a la pregunta ${n}`}
                onClick={() => {
                  const i = sets.findIndex((p) => p.sets.some((s) => s.questions.some((q) => q.n === n)));
                  setPart(i);
                  setView('questions');
                  setTimeout(
                    () =>
                      document.getElementById(`q-${n}`)?.scrollIntoView({ block: 'center' }) ??
                      document.querySelector<HTMLElement>(`[data-q="${n}"]`)?.focus(),
                    50,
                  );
                }}
                className={cn(
                  'size-6 rounded text-[0.65rem] font-semibold tabular-nums',
                  flagged.has(n)
                    ? 'bg-[var(--c-secondary,orange)] text-black'
                    : answered(n)
                      ? 'bg-accent text-accent-ink'
                      : 'bg-sunken text-ink-3',
                )}
              >
                {n}
              </button>
            ))}
          </div>
          <Button size="sm" onClick={() => setConfirm(true)}>
            Entregar
          </Button>
        </div>
      </nav>
      {confirm && (
        <div role="dialog" aria-label="Entregar" className="fixed inset-0 z-30 grid place-items-center bg-black/40 p-5">
          <div className="card grid max-w-sm gap-4 p-6">
            <p className="font-semibold">¿Entregar el examen?</p>
            <p className="text-sm text-ink-2">
              {unanswered ? `Te faltan ${unanswered} preguntas por contestar.` : 'Contestaste todas las preguntas.'} No se puede
              volver atrás.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="secondary" onClick={() => setConfirm(false)}>
                Seguir
              </Button>
              <Button onClick={finish}>Entregar</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function IeltsExamPage() {
  const { exam: examId = '', skill = '' } = useParams();
  const navigate = useNavigate();
  const [exam, setExam] = useState<IeltsExam | null | undefined>(undefined);
  const [done, setDone] = useState<{ answers: Answers; clean: boolean } | null>(null);
  useEffect(() => {
    void loadIeltsExam(examId).then(setExam);
  }, [examId]);
  const sets: IeltsSet[] = useMemo(
    () => (exam ? partSets(skill === 'listening' ? exam.listening : exam.reading) : []),
    [exam, skill],
  );
  const score: IeltsPartScore | null = useMemo(() => (done ? scoreIeltsPart(sets, done.answers) : null), [done, sets]);

  if (exam === undefined) return <ScreenSkeleton />;
  if (exam && (skill === 'writing' || skill === 'speaking')) return <IeltsProduction exam={exam} skill={skill} />;
  if (!exam || (skill !== 'listening' && skill !== 'reading'))
    return <div className="p-8 text-center">Examen no encontrado.</div>;

  const finish = (answers: Answers, clean: boolean) => {
    const s = scoreIeltsPart(sets, answers);
    void addIeltsAttempt({ exam: exam.id, skill, at: Date.now(), correct: s.correct, clean });
    setDone({ answers, clean });
  };
  if (done && score)
    return (
      <IeltsResult
        skill={skill}
        parts={skill === 'listening' ? exam.listening : exam.reading}
        answers={done.answers}
        score={score}
        clean={done.clean}
        onExit={() => navigate('/ielts')}
      />
    );
  return skill === 'listening' ? <Listening exam={exam} onDone={finish} /> : <Reading exam={exam} onDone={finish} />;
}
