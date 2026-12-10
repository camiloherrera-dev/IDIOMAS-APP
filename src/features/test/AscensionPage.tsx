import { Crown, LockSimple, Sparkle } from '@phosphor-icons/react';
import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ScreenSkeleton } from '@/components/ui/Skeleton';
import { ascend, recordSimulacro } from '@/core/gamification/actions';
import { ASCENT_SCORE, CLASSES, RANKS, title } from '@/core/gamification/ranks';
import { buildLevelTest, type SessionItem } from '@/core/lessons';
import { useActiveLanguage } from '@/hooks/useLanguage';
import { useRank } from '@/hooks/useRank';
import { announceAchievements, completePractice } from '../session/complete';
import { SessionPlayer, type SessionSummary } from '../session/SessionPlayer';
import { SessionSummaryView } from '../session/SessionSummaryView';

/** prueba de ascenso: la prueba del nivel con 70 % para subir al rango siguiente */
export function AscensionPage() {
  const { lang, content } = useActiveLanguage();
  const rank = useRank(lang, content);
  const navigate = useNavigate();
  const reduce = useReducedMotion();
  const [items, setItems] = useState<SessionItem[] | null>(null);
  const [started, setStarted] = useState(false);
  const [result, setResult] = useState<{
    summary: SessionSummary;
    score: number;
    ascended: boolean;
    to: number;
    /** clase con la que se ascendió */
    from: number;
  } | null>(null);

  const level = rank?.nextLevel?.id;
  useEffect(() => {
    if (lang && content && level && !items && !result) setItems(buildLevelTest(content, level, lang));
  }, [lang, content, level, items, result]);

  if (!lang || !content || !rank) return <ScreenSkeleton />;

  if (result?.ascended) {
    const r = RANKS[result.to];
    const t = title(result.to, 0);
    return (
      <div className="pt-safe mx-auto flex min-h-[100dvh] max-w-lg flex-col items-center justify-center px-6 text-center">
        <motion.div
          initial={reduce ? false : { scale: 0.6, opacity: 0, rotate: -12 }}
          animate={{ scale: 1, opacity: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 160, damping: 14 }}
          className="flex size-28 items-center justify-center rounded-full bg-accent text-accent-ink shadow-[0_0_0_10px_var(--c-accent-soft)]"
        >
          <Crown size={56} weight="fill" />
        </motion.div>
        <motion.div initial={reduce ? false : { y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.35 }}>
          <p className="mt-8 text-sm font-semibold tracking-[0.2em] text-accent uppercase">Ascenso</p>
          <h1 className="mt-2 text-4xl font-bold tracking-tight">{r.en}</h1>
          <p className="mt-1 text-2xl font-han" lang="zh-CN">
            {r.zh}
          </p>
          <p className="text-ink-3">{r.py}</p>
          <p className="mx-auto mt-6 max-w-[34ch] text-ink-2">
            Aprobaste la prueba de {rank.nextLevel?.name ?? 'nivel'} con {Math.round(result.score * 100)} % y ascendiste como{' '}
            <strong className="text-ink">
              {RANKS[result.to - 1].en} {CLASSES[result.from].en}
            </strong>
            . Queda guardado en tu perfil.
          </p>
          <p className="mx-auto mt-3 max-w-[34ch] text-sm text-ink-3">
            Ahora eres <strong className="text-ink-2">{t.en}</strong>. Nueva meta: {r.en} {CLASSES[CLASSES.length - 1].en}, con el
            XP que ganes en este rango.
          </p>
        </motion.div>
        <Button size="lg" className="mt-8 w-full" onClick={() => navigate('/perfil', { replace: true })}>
          Ver mi rango
        </Button>
        <Button size="lg" variant="ghost" className="mt-2 w-full" onClick={() => navigate('/', { replace: true })}>
          Ir a Hoy
        </Button>
      </div>
    );
  }

  if (result) {
    return (
      <SessionSummaryView
        title={`${Math.round(result.score * 100)} %`}
        subtitle={`Para ascender hace falta ${Math.round(ASCENT_SCORE * 100)} %. Repasa lo que fallaste y vuelve a intentarlo cuando quieras: la prueba cambia cada vez.`}
        summary={result.summary}
        primary={{ label: 'Ir a Hoy', onClick: () => navigate('/', { replace: true }) }}
        secondary={{ label: 'Ver mi rango', onClick: () => navigate('/perfil', { replace: true }) }}
      />
    );
  }

  if (!rank.nextLevel || !rank.nextRank) {
    return (
      <div className="pt-safe">
        <EmptyState
          icon={<Crown size={28} weight="fill" />}
          title="Rango máximo del curso"
          body="Ya ascendiste con todos los niveles que tiene el curso. Los rangos siguientes llegan con los niveles nuevos."
          action={<Button onClick={() => navigate('/perfil')}>Ver mi rango</Button>}
        />
      </div>
    );
  }

  if (!rank.canAscend) {
    return (
      <div className="pt-safe">
        <EmptyState
          icon={<LockSimple size={28} weight="fill" />}
          title={`Prueba de ascenso a ${rank.nextRank.en}`}
          body={`Se abre cuando termines todas las lecciones de ${rank.nextLevel.name}: llevas ${rank.lessons.done} de ${rank.lessons.total}.`}
          action={<Button onClick={() => navigate('/ruta')}>Ir a la ruta</Button>}
        />
      </div>
    );
  }

  if (!items) return <ScreenSkeleton />;
  const to = rank.rank + 1;

  if (!started) {
    return (
      <div className="pt-safe mx-auto flex min-h-[100dvh] max-w-lg flex-col justify-center px-5">
        <EmptyState
          icon={<Sparkle size={28} weight="fill" />}
          title={`Prueba de ascenso: ${rank.nextRank.en} ${rank.nextRank.zh}`}
          body={`La prueba de ${rank.nextLevel.name}: ${items.filter((i) => i.kind === 'exercise').length} preguntas de escucha, lectura y escritura. Con ${Math.round(ASCENT_SCORE * 100)} % o más al primer intento asciendes a ${rank.nextRank.en}. No marca lecciones ni cambia tu mazo.`}
          action={
            <div className="grid gap-2.5">
              <Button size="lg" onClick={() => setStarted(true)}>
                Empezar la prueba
              </Button>
              <Button size="lg" variant="ghost" onClick={() => navigate(-1)}>
                Volver
              </Button>
            </div>
          }
        />
      </div>
    );
  }

  return (
    <SessionPlayer
      lang={lang}
      content={content}
      items={items}
      onExit={() => navigate(-1)}
      onFinish={(summary) => {
        const score = summary.correctFirstTry / Math.max(1, summary.answered);
        const level = rank.nextLevel!.id;
        void (async () => {
          await recordSimulacro(lang.id, level, score);
          await completePractice(lang.id, summary, 'test');
          const from = rank.index;
          const ascended = score >= ASCENT_SCORE && (await ascend(lang.id, to, undefined, from));
          if (ascended) await announceAchievements();
          setResult({ summary, score, ascended, to, from });
        })();
      }}
    />
  );
}
