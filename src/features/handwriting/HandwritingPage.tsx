import {
  ArrowCounterClockwise,
  Eye,
  HandPointing,
  NotePencil,
  PencilSimpleLine,
  Play,
  WifiSlash,
  X,
} from '@phosphor-icons/react';
import HanziWriter from 'hanzi-writer';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ScreenSkeleton } from '@/components/ui/Skeleton';
import { cn } from '@/components/ui/cn';
import { countActivity } from '@/core/gamification';
import {
  DEFAULT_HAND_PER_DAY,
  HAND_LEVEL_NAME,
  buildHandQueue,
  charOfHandCard,
  ensureHandCard,
  handChars,
  handRating,
  unlockedHand,
  type HandChar,
  type HandListEntry,
} from '@/core/handwriting';
import { flattenLessons } from '@/core/lessons';
import { gradeCard, Rating } from '@/core/srs';
import { db } from '@/db';
import { useActiveLanguage } from '@/hooks/useLanguage';
import { useScrollTop } from '@/hooks/useScrollTop';

/** hanzi-writer solo entiende hex/rgb: resolvemos el token CSS (oklch) a rgb pintando 1px */
function cssVarToRgb(name: string, fallback: string): string {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const ctx = canvas.getContext('2d');
  if (!value || !ctx) return fallback;
  ctx.fillStyle = fallback;
  ctx.fillStyle = value;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
  return `rgb(${r}, ${g}, ${b})`;
}

type Step = 'see' | 'trace' | 'memory' | 'paper';

interface Item {
  char: HandChar;
  /** nuevo: pasa por ver y calcar antes de escribir de memoria */
  fresh: boolean;
}

/**
 * Cuadro de escritura. `see`: anima el orden de trazos; `trace`: se calca sobre el carácter
 * en gris; `memory`: cuadro vacío, pista tras 3 fallos en un trazo; `paper`: solo muestra.
 */
function WritingBox({
  char,
  step,
  size,
  onDone,
  reveal,
}: {
  char: string;
  step: Step;
  size: number;
  onDone?: (mistakes: number, hint: boolean) => void;
  reveal?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const writer = useRef<HanziWriter | null>(null);
  const [error, setError] = useState(false);
  const [mistakes, setMistakes] = useState(0);
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => {
    if (!ref.current) return;
    ref.current.innerHTML = '';
    setError(false);
    setMistakes(0);
    const ink = cssVarToRgb('--c-ink', '#222');
    const accent = cssVarToRgb('--c-accent', '#c33');
    const line = cssVarToRgb('--c-line', '#ddd');
    const w = HanziWriter.create(ref.current, char, {
      width: size,
      height: size,
      padding: 14,
      strokeColor: ink,
      radicalColor: accent,
      outlineColor: line,
      highlightColor: accent,
      drawingColor: ink,
      drawingWidth: 6,
      strokeAnimationSpeed: 1,
      delayBetweenStrokes: 250,
      showCharacter: step === 'see' || (step === 'paper' && !!reveal),
      showOutline: step === 'see' || step === 'trace' || (step === 'paper' && !!reveal),
      onLoadCharDataError: () => setError(true),
    });
    writer.current = w;
    if (step === 'see') void w.loopCharacterAnimation();
    if (step === 'paper' && reveal) void w.animateCharacter();
    if (step === 'trace' || step === 'memory') {
      let miss = 0;
      let hint = false;
      void w.quiz({
        leniency: step === 'trace' ? 1.2 : 1,
        showHintAfterMisses: step === 'trace' ? 2 : 3,
        highlightOnComplete: true,
        onMistake: (s) => {
          miss++;
          setMistakes(miss);
          if (s.mistakesOnStroke >= 3) hint = true;
        },
        onComplete: () => window.setTimeout(() => done.current?.(miss, hint), 450),
      });
    }
    return () => {
      writer.current = null;
    };
  }, [char, step, size, reveal]);

  return (
    <div className="flex flex-col items-center gap-2">
      <div
        className="relative rounded-[var(--radius-card)] bg-surface hairline"
        style={{
          width: size,
          height: size,
          backgroundImage:
            'linear-gradient(var(--c-line) 1px, transparent 1px), linear-gradient(90deg, var(--c-line) 1px, transparent 1px)',
          backgroundSize: `${size / 2}px ${size / 2}px`,
          backgroundPosition: 'center',
        }}
      >
        <div
          ref={ref}
          lang="zh-CN"
          aria-label={`Cuadro para escribir ${step === 'memory' ? 'el carácter' : char}`}
          className="touch-none"
        />
        {error && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-[var(--radius-card)] bg-surface px-6 text-center text-sm text-ink-2">
            <WifiSlash size={28} />
            No hay datos de trazos para «{char}». Necesitas conexión la primera vez que abres un carácter.
          </div>
        )}
      </div>
      <p className="min-h-5 text-sm text-ink-3 tabular-nums" aria-live="polite">
        {(step === 'trace' || step === 'memory') &&
          (mistakes ? `${mistakes} ${mistakes === 1 ? 'fallo' : 'fallos'}` : 'Escribe trazo a trazo')}
      </p>
    </div>
  );
}

const STEP_LABEL: Record<Step, string> = {
  see: 'Mira el orden de los trazos',
  trace: 'Cálcalo encima',
  memory: 'Escríbelo de memoria',
  paper: 'Escríbelo en papel',
};

/** sesión de escritura a mano con la lista oficial de caracteres del HSK */
export function HandwritingPage() {
  const { lang, profile, content } = useActiveLanguage();
  const navigate = useNavigate();
  const [list, setList] = useState<HandListEntry[] | null>(null);
  const [items, setItems] = useState<Item[] | null>(null);
  const [idx, setIdx] = useState(0);
  const [step, setStep] = useState<Step>('see');
  const [paper, setPaper] = useState(false);
  useScrollTop(`${idx}:${step}`);
  const [reveal, setReveal] = useState(false);
  // si miró los trazos mientras escribía de memoria, cuenta como «Otra vez»
  const [peeked, setPeeked] = useState(false);
  const [results, setResults] = useState<{ char: string; rating: number }[]>([]);
  const started = useRef(Date.now());
  const size = Math.min(300, typeof window !== 'undefined' ? window.innerWidth - 56 : 300);

  useEffect(() => {
    void import('@/languages/zh/content/handwriting.json').then((m) => setList(m.default.chars as HandListEntry[]));
  }, []);

  const chars = useMemo(() => (list && content ? handChars(list, content) : null), [list, content]);

  useEffect(() => {
    if (!lang || !content || !chars || items) return;
    void (async () => {
      const done = new Set((await db.lessonProgress.where('langId').equals(lang.id).toArray()).map((p) => p.lessonId));
      const all = flattenLessons(content);
      const courseDone = all.length > 0 && all.every((r) => done.has(r.lesson.id));
      const q = await buildHandQueue(lang.id, unlockedHand(chars, done, courseDone), profile?.handPerDay ?? DEFAULT_HAND_PER_DAY);
      const byChar = new Map(chars.map((c) => [c.char, c]));
      const due = q.due.map((c) => byChar.get(charOfHandCard(c))).filter((c): c is HandChar => Boolean(c));
      setItems([...due.map((char) => ({ char, fresh: false })), ...q.fresh.map((char) => ({ char, fresh: true }))]);
    })();
  }, [lang, content, chars, items, profile?.handPerDay]);

  const item = items?.[idx];
  useEffect(() => {
    if (!item) return;
    setStep(paper ? 'paper' : item.fresh ? 'see' : 'memory');
    setReveal(false);
    setPeeked(false);
    started.current = Date.now();
  }, [item, paper]);

  if (!lang || !content || !items) return <ScreenSkeleton />;

  if (lang.id !== 'zh') {
    return (
      <EmptyState
        icon={<PencilSimpleLine size={28} weight="fill" />}
        title="Solo para chino"
        body="La escritura a mano usa la lista oficial de caracteres del HSK."
        action={<Button onClick={() => navigate('/repasar')}>Volver</Button>}
      />
    );
  }

  if (items.length === 0 || idx >= items.length) {
    const good = results.filter((r) => r.rating >= Rating.Good).length;
    return (
      <div className="pt-safe mx-auto flex min-h-[100dvh] max-w-lg flex-col justify-center px-5">
        <EmptyState
          icon={<PencilSimpleLine size={28} weight="fill" />}
          title={results.length ? 'Escritura lista por hoy' : 'Nada que escribir por ahora'}
          body={
            results.length
              ? `Escribiste ${results.length} ${results.length === 1 ? 'carácter' : 'caracteres'}; ${good} a la primera sin fallos.`
              : 'Los caracteres de la lista oficial se abren cuando terminas la lección donde aparecen. Vuelve mañana o avanza en la ruta.'
          }
          action={<Button onClick={() => navigate('/repasar', { replace: true })}>Volver a Repasar</Button>}
        />
      </div>
    );
  }

  const c = item!.char;
  const word = c.term?.term ?? c.example?.w ?? c.char;
  const reading = c.term?.reading ?? c.example?.py ?? '';
  const meaning = c.term?.meaning.es ?? c.example?.en ?? '';
  // en la pista se tapa el carácter que hay que escribir
  const masked =
    step === 'memory' || (step === 'paper' && !reveal) ? [...word].map((ch) => (ch === c.char ? '＿' : ch)).join('') : word;

  const grade = async (rating: 1 | 2 | 3) => {
    const id = await ensureHandCard(lang.id, c.char);
    await gradeCard(id, rating, Date.now() - started.current, new Date(), db, { retention: profile?.retention });
    void countActivity('zh', 'stroke');
    setResults((r) => [...r, { char: c.char, rating }]);
    setIdx((i) => i + 1);
  };

  return (
    <div className="pt-safe mx-auto flex min-h-[100dvh] max-w-lg flex-col px-5 pb-8">
      <header className="flex items-center gap-3 py-3">
        <button
          type="button"
          onClick={() => navigate(-1)}
          aria-label="Salir"
          className="pressable -ml-2 rounded-full p-2 text-ink-2"
        >
          <X size={22} weight="bold" />
        </button>
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-sunken" aria-hidden>
          <div className="h-full rounded-full bg-accent transition-[width]" style={{ width: `${(idx / items.length) * 100}%` }} />
        </div>
        <span className="text-sm text-ink-3 tabular-nums">
          {idx + 1}/{items.length}
        </span>
      </header>

      <div className="mt-2 flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-accent">
          {STEP_LABEL[step]}
          {item!.fresh && !paper && (
            <span className="ml-2 font-medium text-ink-3">{step === 'see' ? '1' : step === 'trace' ? '2' : '3'} de 3</span>
          )}
        </p>
        <button
          type="button"
          onClick={() => setPaper((p) => !p)}
          className={cn(
            'pressable flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium',
            paper ? 'bg-accent text-accent-ink' : 'bg-sunken text-ink-2',
          )}
          aria-pressed={paper}
        >
          <NotePencil size={16} weight="bold" />
          Modo papel
        </button>
      </div>

      <section className="card mt-3 p-4 text-center">
        <p className="text-sm text-ink-3">{HAND_LEVEL_NAME[c.level]} · lista oficial de escritura</p>
        <p className="mt-1 text-[2rem] leading-tight font-semibold" lang="zh-CN">
          {masked}
        </p>
        <p className="text-ink-2">{reading}</p>
        <p className="text-sm text-ink-3">{meaning}</p>
      </section>

      <div className="mt-5 flex justify-center">
        {step === 'paper' && !reveal ? (
          <div
            className="flex flex-col items-center justify-center gap-2 rounded-[var(--radius-card)] border-2 border-dashed border-line px-8 text-center text-sm text-ink-3"
            style={{ width: size, height: size }}
          >
            <NotePencil size={30} />
            Escríbelo en tu cuaderno y luego toca «Ver el carácter» para comparar.
          </div>
        ) : (
          <WritingBox
            key={`${c.char}-${step}-${reveal}`}
            char={c.char}
            step={step}
            size={size}
            reveal={reveal}
            onDone={(m, hint) => {
              if (step === 'trace') setStep('memory');
              else if (step === 'memory') void grade(handRating(m, hint || peeked));
            }}
          />
        )}
      </div>

      <div className="mt-auto grid gap-2.5 pt-4">
        {step === 'see' && (
          <Button size="lg" onClick={() => setStep('trace')}>
            <HandPointing size={20} weight="fill" />
            Ya lo vi, a calcar
          </Button>
        )}
        {step === 'trace' && (
          <Button size="lg" variant="ghost" onClick={() => setStep('memory')}>
            Saltar a escribir de memoria
          </Button>
        )}
        {step === 'memory' && (
          <div className="grid grid-cols-2 gap-2.5">
            <Button
              variant="secondary"
              onClick={() => {
                setPeeked(true);
                setStep('see');
              }}
            >
              <Play size={18} weight="fill" />
              Ver trazos
            </Button>
            <Button variant="ghost" onClick={() => void grade(1)}>
              <ArrowCounterClockwise size={18} weight="bold" />
              No me sale
            </Button>
          </div>
        )}
        {step === 'paper' &&
          (reveal ? (
            <div className="grid grid-cols-3 gap-2">
              <Button variant="secondary" onClick={() => void grade(1)}>
                Otra vez
              </Button>
              <Button variant="secondary" onClick={() => void grade(2)}>
                Con dudas
              </Button>
              <Button onClick={() => void grade(3)}>Bien</Button>
            </div>
          ) : (
            <Button size="lg" onClick={() => setReveal(true)}>
              <Eye size={20} weight="bold" />
              Ver el carácter
            </Button>
          ))}
      </div>
    </div>
  );
}
