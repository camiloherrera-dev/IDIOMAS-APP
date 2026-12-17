import { Crown, LockSimple, Sparkle } from '@phosphor-icons/react';
import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ScreenSkeleton } from '@/components/ui/Skeleton';
import { ascend, recordSimulacro } from '@/core/gamification/actions';
import { ASCENT_SCORE, CLASSES, RANKS, title } from '@/core/gamification/ranks';
import { HankoSeal } from '@/components/hanko/HankoSeal';
import { Mascot } from '@/components/hanko/Mascot';
import { buildLevelTest, type SessionItem } from '@/core/lessons';
import { useActiveLanguage } from '@/hooks/useLanguage';
import { useRank } from '@/hooks/useRank';
import { hasExam } from '@/core/exams';
import { announceAchievements, completePractice } from '../session/complete';
import { ExamFlow } from './ExamFlow';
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
    /** sin resumen ni nota en los sellos de maestría (no hay prueba) */
    summary?: SessionSummary;
    score?: number;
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
    const t = title(result.to, 0, lang.id);
    const prev = title(result.to - 1, result.from, lang.id);
    return (
      <div className="pt-safe mx-auto flex min-h-[100dvh] max-w-lg flex-col items-center justify-center px-6 text-center">
        <motion.div
          initial={reduce ? false : { scale: 0.6, opacity: 0, rotate: -12 }}
          animate={{ scale: 1, opacity: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 160, damping: 14 }}
          className="hanko relative"
        >
          <Mascot rank={result.to} size={120} mood="happy" pose="wave" />
          <HankoSeal size={64} className="absolute -right-12 bottom-0" />
        </motion.div>
        <motion.div initial={reduce ? false : { y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.35 }}>
          <p className="mt-8 text-sm font-semibold tracking-[0.2em] text-accent uppercase">Ascenso</p>
          <h1 className="font-hk-serif mt-2 text-4xl font-bold tracking-tight">Sello de {r.es}</h1>
          {lang.id in { zh: 1, de: 1, pt: 1, en: 1 } && (
            <p className="mt-1 text-lg text-ink-3">{lang.id === 'zh' ? `${r.zh}印` : r[lang.id as 'de' | 'pt' | 'en']}</p>
          )}
          <p className="mx-auto mt-6 max-w-[34ch] text-ink-2">
            {result.score === undefined
              ? 'Dominaste lo que enseña el curso y ascendiste como '
              : `Aprobaste la prueba de ${rank.nextLevel?.name ?? 'nivel'} con ${Math.round(result.score * 100)} % y ascendiste como `}
            <strong className="text-ink">{prev.es}</strong>. Queda guardado en tu perfil.
          </p>
          <p className="mx-auto mt-3 max-w-[34ch] text-sm text-ink-3">
            Ahora eres <strong className="text-ink-2">{t.es}</strong>
            {t.target && <> ({t.target})</>}. Nueva meta: {CLASSES[CLASSES.length - 1].es} de {r.es}, con el XP que ganes en este
            rango.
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

  if (result?.summary && result.score !== undefined) {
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

  // sello de maestría: no hay prueba, se sella al cumplir los requisitos
  if (!rank.nextLevel && rank.nextRank && rank.mastery) {
    const next = rank.nextRank;
    return (
      <div className="pt-safe mx-auto flex min-h-[100dvh] max-w-lg flex-col justify-center px-5">
        <EmptyState
          icon={rank.canAscend ? <Sparkle size={28} weight="fill" /> : <LockSimple size={28} weight="fill" />}
          title={`Sello de ${next.es} (maestría)`}
          body={
            <>
              <span className="block">El curso no tiene más niveles: este sello se gana dominando lo que ya enseña.</span>
              <ul className="mt-3 grid gap-1.5 text-left">
                {rank.mastery.reqs.map((q) => (
                  <li key={q.key} className="flex items-start gap-2 text-sm">
                    <span className={q.done ? 'text-accent' : 'text-ink-3'}>{q.done ? '✓' : '○'}</span>
                    <span className="flex-1 text-ink">{q.label}</span>
                    <span className="text-xs text-ink-3 tabular-nums">{q.progress}</span>
                  </li>
                ))}
              </ul>
            </>
          }
          action={
            rank.canAscend ? (
              <Button
                size="lg"
                onClick={() =>
                  void (async () => {
                    const from = rank.index;
                    const to = rank.rank + 1;
                    const ascended = await ascend(lang.id, to, undefined, from);
                    if (ascended) await announceAchievements();
                    setResult({ ascended, to, from });
                  })()
                }
              >
                Sellar el {next.es}
              </Button>
            ) : (
              <Button onClick={() => navigate('/perfil')}>Ver mi rango</Button>
            )
          }
        />
      </div>
    );
  }

  if (!rank.nextLevel || !rank.nextRank) {
    return (
      <div className="pt-safe">
        <EmptyState
          icon={<Crown size={28} weight="fill" />}
          title="Sello de Jade"
          body="Tienes el sello más alto: dominaste todo lo que enseña este curso."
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
          title={`Prueba de ascenso al Sello de ${rank.nextRank.es}`}
          body={`Se abre cuando termines todas las lecciones de ${rank.nextLevel.name}: llevas ${rank.lessons.done} de ${rank.lessons.total}.`}
          action={<Button onClick={() => navigate('/ruta')}>Ir a la ruta</Button>}
        />
      </div>
    );
  }

  const to = rank.rank + 1;
  // idioma con banco de ítems: la prueba de ascenso es la misma prueba de nivel exigente (plan 6.1)
  if (hasExam(content, rank.nextLevel.id)) {
    const nextRank = rank.nextRank;
    const level = rank.nextLevel;
    return (
      <ExamFlow
        lang={lang}
        content={content}
        level={level.id}
        mode="test"
        heading={`Prueba de ascenso: Sello de ${nextRank.es}`}
        reward={`Si apruebas, asciendes al Sello de ${nextRank.es}.`}
        onDone={async (score, summary) => {
          await recordSimulacro(lang.id, level.id, score.total);
          await completePractice(lang.id, summary, 'test');
          const from = rank.index;
          const ascended = score.passed && (await ascend(lang.id, to, undefined, from));
          if (ascended) await announceAchievements();
          if (ascended || score.passed) {
            return {
              title: `Sello de ${nextRank.es}`,
              subtitle: `Aprobaste la prueba de ${level.name} con ${Math.round(score.total * 100)} %.`,
              primary: { label: 'Ver mi rango', onClick: () => navigate('/perfil', { replace: true }) },
              secondary: { label: 'Ir a Hoy', onClick: () => navigate('/', { replace: true }) },
            };
          }
          return {
            title: 'Todavía no',
            subtitle: `Sacaste ${Math.round(score.total * 100)} %. Hace falta 80 % en total y 65 % en cada parte. Repasa lo que fallaste: podrás repetirla en 24 horas, con otras preguntas.`,
            primary: { label: 'Ir a Hoy', onClick: () => navigate('/', { replace: true }) },
            secondary: { label: 'Ver mi rango', onClick: () => navigate('/perfil', { replace: true }) },
          };
        }}
      />
    );
  }
  if (!items) return <ScreenSkeleton />;

  if (!started) {
    return (
      <div className="pt-safe mx-auto flex min-h-[100dvh] max-w-lg flex-col justify-center px-5">
        <EmptyState
          icon={<Sparkle size={28} weight="fill" />}
          title={`Prueba de ascenso: Sello de ${rank.nextRank.es}`}
          body={`La prueba de ${rank.nextLevel.name}: ${items.filter((i) => i.kind === 'exercise').length} preguntas de escucha, lectura y escritura. Con ${Math.round(ASCENT_SCORE * 100)} % o más al primer intento asciendes al Sello de ${rank.nextRank.es}. No marca lecciones ni cambia tu mazo.`}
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
