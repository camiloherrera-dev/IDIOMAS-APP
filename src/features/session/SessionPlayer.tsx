import { ArrowCounterClockwise, CheckCircle, Lightning, Timer, WarningCircle, X, XCircle } from '@phosphor-icons/react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/components/ui/cn';
import { IconButton } from '@/components/ui/IconButton';
import { Sheet } from '@/components/ui/Sheet';
import { playCorrect, playWrong, prefetchAudio, stopSpeaking, warmAudio } from '@/core/audio';
import { spokenRefs } from '@/core/audio/warm';
import { getPlugin } from '@/core/exercises';
import { XP } from '@/core/gamification';
import { recordSkill } from '@/core/skills';
import type { SessionItem } from '@/core/lessons';
import type { SessionProgress } from '@/core/lessons/paused';
import type { CheckResult, ExerciseContext, LanguageContent, LanguagePack } from '@/core/types';
import { GuideBody } from '@/features/guides/GuideBody';
import { useProfile } from '@/hooks/useProfile';
import { Tx, useT } from '@/i18n/Tx';
import { useSessionShortcuts, useShortcutHelp } from '@/core/keys';
import { scrollPageTop, useScrollTop } from '@/hooks/useScrollTop';
import { IntroCard } from './IntroCard';

export interface SessionSummary {
  xp: number;
  /** ejercicios distintos respondidos */
  answered: number;
  /** acertados al primer intento */
  correctFirstTry: number;
  ms: number;
  bestCombo: number;
  /** modo examen: cada ejercicio con su resultado (los que se quedaron sin responder por tiempo, como fallados) */
  answers?: { key: string; correct: boolean }[];
  /** fuera del modo examen: cada ejercicio con si se acertó al primer intento (las repeticiones no cuentan) */
  firstTry?: { key: string; correct: boolean }[];
}

/**
 * Modo examen (pruebas de nivel, simulacros y ubicación): no se corrige cada pregunta ni se repiten los
 * errores, y cada parte tiene su tiempo; al acabarse, lo que falta de la parte cuenta como fallado.
 */
export interface ExamMode {
  /** clave del ejercicio → parte */
  partOf: Record<string, string>;
  /** clave de la portada de sección → parte */
  sectionPart: Record<string, string>;
  /** parte → segundos */
  seconds: Record<string, number>;
}

interface Props {
  lang: LanguagePack;
  content: LanguageContent;
  items: SessionItem[];
  onFinish: (summary: SessionSummary) => void;
  onExit: () => void;
  exam?: ExamMode;
  /** retomar donde se dejó (con los mismos `items`) */
  resume?: SessionProgress;
  /** la sesión se puede retomar: recibe el avance tras cada paso. Debe ser estable (useCallback) */
  onProgress?: (progress: SessionProgress) => void;
}

interface QueueEntry {
  item: SessionItem;
  retry: boolean;
}

export function SessionPlayer({ lang, content, items, onFinish, onExit, exam, resume, onProgress }: Props) {
  const tr = useT();
  const profile = useProfile();
  const reduce = useReducedMotion();
  const [queue, setQueue] = useState<QueueEntry[]>(() =>
    resume ? resume.queue.map((q) => ({ item: items[q.i], retry: q.retry })) : items.map((item) => ({ item, retry: false })),
  );
  const [pos, setPos] = useState(resume?.pos ?? 0);
  const [answer, setAnswer] = useState<unknown>(null);
  const [result, setResult] = useState<CheckResult | null>(null);
  const [done, setDone] = useState<Set<string>>(() => new Set(resume?.done));
  const [confirmExit, setConfirmExit] = useState(false);
  const stats = useRef({
    xp: resume?.xp ?? 0,
    answered: resume?.answered ?? 0,
    correctFirstTry: resume?.correctFirstTry ?? 0,
    combo: resume?.combo ?? 0,
    bestCombo: resume?.bestCombo ?? 0,
    start: Date.now() - (resume?.ms ?? 0),
  });
  const finished = useRef(false);
  const examAnswers = useRef(new Map<string, boolean>());
  const firstTry = useRef(new Map<string, boolean>(resume?.firstTry));
  // modo examen: fin de la parte en curso (ms) y reloj para la cuenta atrás
  const deadlines = useRef(new Map<string, number>());
  const [now, setNow] = useState(() => Date.now());

  const entry = queue[pos];
  useScrollTop(pos);

  // al empezar, deja descargando los audios de toda la sesión; y siempre en memoria los del ejercicio actual y los 2 siguientes
  useEffect(() => {
    void warmAudio(spokenRefs(items, lang.locale), lang.locale);
  }, [items, lang.locale]);
  useEffect(() => {
    const refs = spokenRefs(
      queue.slice(pos, pos + 3).map((e) => e.item),
      lang.locale,
    );
    void prefetchAudio(refs.slice(0, 120), lang.locale);
  }, [queue, pos, lang.locale]);
  const prefs = useMemo(
    () => ({ voiceRate: profile?.voiceRate ?? 0.9, sounds: profile?.sounds ?? true, showPinyin: profile?.showPinyin ?? true }),
    [profile?.voiceRate, profile?.sounds, profile?.showPinyin],
  );
  const ctx: ExerciseContext = useMemo(() => ({ lang, content, prefs }), [lang, content, prefs]);

  const plugin = entry?.item.kind === 'exercise' ? getPlugin(entry.item.data.type, lang) : undefined;
  const parsed = useMemo(() => {
    if (entry?.item.kind !== 'exercise' || !plugin) return null;
    return plugin.schema.safeParse(entry.item.data);
  }, [entry, plugin]);

  const total = items.filter((i) => i.kind !== 'section').length;
  const progress = total ? done.size / total : 0;

  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    stopSpeaking();
    const s = stats.current;
    const answers = exam
      ? items.flatMap((it) =>
          it.kind === 'exercise' ? [{ key: it.key, correct: examAnswers.current.get(it.key) ?? false }] : [],
        )
      : undefined;
    onFinish({
      xp: s.xp,
      answered: exam ? (answers?.length ?? 0) : s.answered,
      correctFirstTry: exam ? (answers?.filter((a) => a.correct).length ?? 0) : s.correctFirstTry,
      ms: Date.now() - s.start,
      bestCombo: s.bestCombo,
      ...(answers ? { answers } : { firstTry: [...firstTry.current].map(([key, correct]) => ({ key, correct })) }),
    });
  }, [onFinish, exam, items]);

  // retomada cuando ya no quedaban tarjetas: directo al resultado
  useEffect(() => {
    if (pos >= queue.length) finish();
  }, [pos, queue.length, finish]);

  // guarda el avance tras cada paso (no al salir: en el teléfono la app se puede cerrar sin avisar).
  // Una tarjeta ya corregida cuenta como hecha, para no poder responderla otra vez al volver
  useEffect(() => {
    if (!onProgress || finished.current || (pos === 0 && !result)) return;
    const { start, ...s } = stats.current;
    onProgress({
      ...s,
      ms: Date.now() - start,
      queue: queue.map((q) => ({ i: items.indexOf(q.item), retry: q.retry })),
      pos: result ? pos + 1 : pos,
      done: [...done],
      firstTry: [...firstTry.current],
    });
  }, [onProgress, items, queue, pos, result, done]);

  const advance = useCallback(() => {
    // lo que siga sonando de esta tarjeta se corta: la siguiente arranca en silencio (o con su propio audio)
    stopSpeaking();
    setAnswer(null);
    setResult(null);
    if (pos + 1 >= queue.length) finish();
    else setPos((p) => p + 1);
  }, [pos, queue.length, finish]);

  const check = useCallback(
    (override?: unknown) => {
      if (!entry || entry.item.kind !== 'exercise' || !plugin || !parsed?.success || result) return;
      const given = override !== undefined ? override : answer;
      if (override !== undefined) setAnswer(override);
      const r = plugin.check(parsed.data, given, ctx);
      if (exam) {
        // examen: se guarda y se sigue, sin decir si estaba bien
        examAnswers.current.set(entry.item.key, r.correct);
        const s = stats.current;
        s.answered++;
        if (r.correct) {
          s.correctFirstTry++;
          s.xp += XP.exerciseCorrect;
        }
        setDone((d) => new Set(d).add(entry.item.key));
        setAnswer(null);
        stopSpeaking();
        if (pos + 1 >= queue.length) finish();
        else setPos((p) => p + 1);
        return;
      }
      setResult(r);

      const skill = entry.item.data.skill;
      if (typeof skill === 'string' && !entry.retry) void recordSkill(lang.id, skill, r.correct);

      const s = stats.current;
      const key = entry.item.key;
      if (!entry.retry) {
        s.answered++;
        firstTry.current.set(key, r.correct);
      }
      if (r.correct) {
        if (!entry.retry) s.correctFirstTry++;
        s.combo++;
        s.bestCombo = Math.max(s.bestCombo, s.combo);
        s.xp += entry.retry ? 3 : r.partial ? XP.exercisePartial : XP.exerciseCorrect;
        if (s.combo > 0 && s.combo % XP.comboEvery === 0) s.xp += XP.comboBonus;
        setDone((d) => new Set(d).add(key));
        if (prefs.sounds) playCorrect();
      } else {
        s.combo = 0;
        if (prefs.sounds) playWrong();
        // se repite una vez al final de la sesión
        if (!entry.retry) setQueue((q) => [...q, { item: entry.item, retry: true }]);
        else setDone((d) => new Set(d).add(key));
      }
    },
    [entry, plugin, parsed, result, answer, ctx, prefs.sounds, lang.id, exam, pos, queue.length, finish],
  );

  // ---- modo examen: tiempo por parte
  const part =
    exam && entry ? (entry.item.kind === 'exercise' ? exam.partOf[entry.item.key] : exam.sectionPart[entry.item.key]) : undefined;
  useEffect(() => {
    if (!exam || !part || entry?.item.kind !== 'exercise' || deadlines.current.has(part)) return;
    deadlines.current.set(part, Date.now() + (exam.seconds[part] ?? 600) * 1000);
    setNow(Date.now()); // que el reloj salga ya, sin esperar al siguiente tic
  }, [exam, part, entry]);
  useEffect(() => {
    if (!exam) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [exam]);
  const deadline = part ? deadlines.current.get(part) : undefined;
  const left = deadline ? Math.max(0, Math.ceil((deadline - now) / 1000)) : undefined;
  useEffect(() => {
    if (!exam || !part || left !== 0) return;
    // se acabó el tiempo de la parte: lo que falta cuenta como fallado y se pasa a la siguiente
    let next = pos;
    while (next < queue.length) {
      const it = queue[next].item;
      const p = it.kind === 'exercise' ? exam.partOf[it.key] : exam.sectionPart[it.key];
      if (p !== part) break;
      if (it.kind === 'exercise' && !examAnswers.current.has(it.key)) examAnswers.current.set(it.key, false);
      next++;
    }
    setAnswer(null);
    stopSpeaking();
    if (next >= queue.length) finish();
    else setPos(next);
  }, [exam, part, left, pos, queue, finish]);

  // Enter = comprobar / continuar (los inputs manejan su propio Enter)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || confirmExit) return;
      const tag = (e.target as HTMLElement).tagName;
      if (tag === 'TEXTAREA' || tag === 'INPUT') {
        if (!result) return;
      }
      if (tag === 'BUTTON') return;
      e.preventDefault();
      if (result || (entry && entry.item.kind !== 'exercise')) advance();
      else if (answer !== null) check();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [result, answer, entry, advance, check, confirmExit]);

  useEffect(() => () => stopSpeaking(), []);

  // 1–9, R, Esc y ? (Enter va arriba); la lista se abre con ? o con el botón de teclado
  const help = useShortcutHelp('lesson');
  // si se puede retomar, avisa en cuanto hay algo guardado (aunque todo lo respondido esté fallado)
  const started = onProgress ? pos > 0 || result !== null : done.size > 0;
  const requestExit = useCallback(() => (started ? setConfirmExit(true) : onExit()), [started, onExit]);
  useSessionShortcuts({ onExit: requestExit, onHelp: help.open });

  if (!entry) return null;

  const isIntro = entry.item.kind !== 'exercise';
  const invalid = entry.item.kind === 'exercise' && (!plugin || !parsed?.success);

  return (
    <div className="mx-auto flex min-h-[100dvh] max-w-lg flex-col">
      <header className="pt-safe sticky top-0 z-10 flex items-center gap-2 bg-bg px-3 pb-2">
        <IconButton label="Salir de la sesión" onClick={requestExit}>
          <X size={22} weight="bold" />
        </IconButton>
        <div
          className="h-3 flex-1 overflow-hidden rounded-full bg-sunken"
          role="progressbar"
          aria-label="Progreso de la sesión"
          aria-valuemin={0}
          aria-valuemax={items.length}
          aria-valuenow={done.size}
        >
          <motion.div
            className="h-full w-full origin-left rounded-full bg-accent"
            initial={false}
            animate={{ transform: `scaleX(${Math.max(0.04, progress)})` }}
            transition={{ duration: reduce ? 0 : 0.4, ease: [0.23, 1, 0.32, 1] }}
          />
        </div>
        {exam ? (
          left !== undefined && (
            <span
              className={cn(
                'flex items-center gap-1 rounded-full px-2.5 py-1 text-sm font-semibold tabular-nums',
                left <= 30 ? 'bg-bad-soft text-bad' : 'bg-sunken text-ink-2',
              )}
              role="timer"
              aria-label={`Quedan ${Math.floor(left / 60)} minutos y ${left % 60} segundos de esta parte`}
            >
              <Timer size={16} weight="bold" />
              {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
            </span>
          )
        ) : (
          <ComboBadge combo={stats.current.combo} />
        )}
        {help.button}
      </header>

      <main className="flex-1 px-5 pt-4 pb-48">
        <h1 className="sr-only">Sesión de estudio</h1>
        {/* la anterior se va antes de que entre la nueva: se sube otra vez cuando ya no está */}
        <AnimatePresence mode="wait" initial={false} onExitComplete={scrollPageTop}>
          <motion.div
            key={`${entry.item.key}-${pos}`}
            initial={reduce ? { opacity: 0 } : { opacity: 0, transform: 'translateX(24px)' }}
            animate={reduce ? { opacity: 1 } : { opacity: 1, transform: 'translateX(0px)' }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, transform: 'translateX(-16px)', transition: { duration: 0.12 } }}
            transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
          >
            {entry.retry && (
              <p className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-warn-soft px-3 py-1 text-sm font-semibold text-ink">
                <ArrowCounterClockwise size={14} weight="bold" />
                <Tx k="Repaso de un error" />
              </p>
            )}
            {entry.item.kind === 'intro' ? (
              <IntroCard term={entry.item.term} lang={lang} />
            ) : entry.item.kind === 'section' ? (
              <div className="card p-6">
                <p className="text-sm font-semibold text-accent">{entry.item.step}</p>
                <h2 className="mt-1 text-2xl leading-tight font-bold tracking-tight">{entry.item.title}</h2>
                <p className="mt-2 text-ink-2">{entry.item.body}</p>
              </div>
            ) : entry.item.kind === 'guide' ? (
              <div>
                <p className="text-sm font-semibold text-accent">
                  <Tx k="Antes de practicar" />
                </p>
                <h1 className="mt-1 text-2xl leading-tight font-bold tracking-tight text-balance">{entry.item.guide.title}</h1>
                <p className="mt-2 text-ink-2">{entry.item.guide.summary}</p>
                <GuideBody body={entry.item.guide.body.split(/\n## Ejemplos\n/)[0]} lang={lang} className="mt-5" keepPage />
              </div>
            ) : invalid ? (
              <div className="card flex gap-3 p-5 text-ink-2">
                <WarningCircle size={22} className="shrink-0 text-warn" />
                <p>Este ejercicio ({entry.item.data.type}) tiene un formato que la app no reconoce. Puedes saltarlo.</p>
              </div>
            ) : (
              plugin &&
              parsed?.success && (
                <plugin.Component
                  data={parsed.data}
                  ctx={ctx}
                  answer={answer}
                  setAnswer={setAnswer}
                  status={result ? 'checked' : 'answering'}
                  result={result ?? undefined}
                  submit={check}
                />
              )
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      <footer className="fixed inset-x-0 bottom-0 z-20">
        <div className="mx-auto max-w-lg">
          <AnimatePresence initial={false}>
            {result && <FeedbackPanel key="fb" result={result} reduce={Boolean(reduce)} />}
          </AnimatePresence>
          <div
            className={cn(
              'pb-safe px-5 pt-3 transition-colors duration-200',
              result ? (result.correct ? 'bg-ok-soft' : 'bg-bad-soft') : 'bg-bg',
            )}
          >
            {isIntro || invalid ? (
              <Button size="lg" onClick={advance}>
                <Tx k={invalid ? 'Saltar' : 'Entendido'} />
              </Button>
            ) : result ? (
              <Button size="lg" variant={result.correct ? 'ok' : 'bad'} onClick={advance} autoFocus>
                <Tx k="Continuar" />
              </Button>
            ) : plugin?.autoSubmit ? (
              <p className="flex h-14 items-center justify-center text-sm text-ink-3">
                <Tx k="Toca una palabra y luego su pareja" />
              </p>
            ) : (
              <Button size="lg" disabled={answer === null} onClick={() => check()}>
                <Tx k={exam ? 'Siguiente' : 'Comprobar'} />
              </Button>
            )}
          </div>
        </div>
      </footer>

      {help.sheet}
      <Sheet
        open={confirmExit}
        onClose={() => setConfirmExit(false)}
        title={exam ? tr('¿Salir de la prueba?') : tr('¿Salir de la sesión?')}
      >
        <p className="px-2 pb-5 text-ink-2">
          {exam
            ? 'La prueba no se guardará y, si es una prueba de nivel, cuenta como un intento.'
            : onProgress
              ? tr('Tu avance queda guardado: al volver puedes retomarla donde ibas.')
              : 'Lo que llevas de esta sesión no se guardará.'}
        </p>
        <div className="grid gap-2.5 pb-2">
          <Button size="lg" onClick={() => setConfirmExit(false)}>
            <Tx k="Seguir estudiando" />
          </Button>
          <Button size="lg" variant={onProgress ? 'secondary' : 'danger'} onClick={onExit}>
            <Tx k="Salir" />
          </Button>
        </div>
      </Sheet>
    </div>
  );
}

function FeedbackPanel({ result, reduce }: { result: CheckResult; reduce: boolean }) {
  const ok = result.correct;
  const title = ok ? (result.partial ? 'Casi perfecto' : '¡Bien hecho!') : 'No es correcto';
  const Icon = ok ? CheckCircle : XCircle;
  return (
    <motion.div
      role="status"
      aria-live="assertive"
      className={cn('px-5 pt-5', ok ? 'bg-ok-soft' : 'bg-bad-soft')}
      initial={reduce ? { opacity: 0 } : { transform: 'translateY(100%)' }}
      animate={reduce ? { opacity: 1 } : { transform: 'translateY(0%)' }}
      exit={reduce ? { opacity: 0 } : { transform: 'translateY(100%)', transition: { duration: 0.15 } }}
      transition={{ duration: 0.28, ease: [0.32, 0.72, 0, 1] }}
    >
      <div className="flex items-start gap-3">
        <Icon size={30} weight="fill" className={cn('shrink-0', ok ? 'text-ok' : 'text-bad')} />
        <div className="min-w-0">
          <p className={cn('text-lg font-bold', ok ? 'text-ok' : 'text-bad')}>
            <Tx k={title} />
          </p>
          {result.feedback && <p className="text-ink">{result.feedback}</p>}
          {result.solution && (!ok || result.partial) && (
            <p className="mt-1 text-ink">
              <span className="text-ink-2">
                <Tx k="Respuesta:" />{' '}
              </span>
              <strong className="font-semibold">{result.solution}</strong>
            </p>
          )}
        </div>
      </div>
    </motion.div>
  );
}

function ComboBadge({ combo }: { combo: number }) {
  const tr = useT();
  const reduce = useReducedMotion();
  return (
    <div className="flex w-14 justify-end" aria-live="polite">
      <AnimatePresence>
        {combo >= 3 && (
          <motion.span
            key={combo}
            initial={reduce ? { opacity: 0 } : { opacity: 0, transform: 'scale(0.85)' }}
            animate={reduce ? { opacity: 1 } : { opacity: 1, transform: 'scale(1)' }}
            exit={{ opacity: 0 }}
            transition={{ type: 'spring', duration: 0.35, bounce: 0.3 }}
            className="flex items-center gap-0.5 text-sm font-bold text-accent tabular-nums"
            aria-label={tr('{n} aciertos seguidos', { n: combo })}
          >
            <Lightning size={16} weight="fill" />
            {combo}
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}
