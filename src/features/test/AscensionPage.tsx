import { Tx, levelWord, useImmersionLang, useT } from '@/i18n/Tx';
import { hankoAsset, stampImages } from '@/components/hanko/SealStamp';
import { preloadImages } from '@/core/preload';
import { Crown, LockSimple, Sparkle } from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ScreenSkeleton } from '@/components/ui/Skeleton';
import { ascend, recordSimulacro } from '@/core/gamification/actions';
import { ASCENT_SCORE, RANKS, sealName } from '@/core/gamification/ranks';
import { buildLevelTest, type SessionItem } from '@/core/lessons';
import { useActiveLanguage } from '@/hooks/useLanguage';
import { useRank } from '@/hooks/useRank';
import { hasExam } from '@/core/exams';
import { afterAscend, completePractice } from '../session/complete';
import { ExamFlow } from './ExamFlow';
import { RankUp } from './RankUp';
import { SessionPlayer, type SessionSummary } from '../session/SessionPlayer';
import { SessionSummaryView } from '../session/SessionSummaryView';

/** prueba de ascenso: la prueba del nivel con 70 % para subir al rango siguiente */
export function AscensionPage() {
  const immersion = Boolean(useImmersionLang());
  const tr = useT();
  const { lang, content } = useActiveLanguage();
  const rank = useRank(lang, content);
  const navigate = useNavigate();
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
    /** nombre del nivel aprobado (se guarda: tras ascender, el «nivel siguiente» ya es otro) */
    level?: string;
  } | null>(null);

  // la animación del ascenso, lista desde que se abre la prueba
  const nextSeal = rank ? Math.min(rank.rank + 1, RANKS.length - 1) : undefined;
  useEffect(() => {
    if (nextSeal !== undefined)
      void preloadImages(stampImages(hankoAsset(`imprint-rank-${nextSeal}.webp`), nextSeal - 1, nextSeal));
  }, [nextSeal]);

  const level = rank?.nextLevel?.id;
  useEffect(() => {
    if (lang && content && level && !items && !result) setItems(buildLevelTest(content, level, lang));
  }, [lang, content, level, items, result]);

  if (!lang || !content || !rank) return <ScreenSkeleton />;

  if (result?.ascended) {
    return (
      <RankUp
        lang={lang}
        to={result.to}
        from={result.from}
        reason={
          result.score === undefined
            ? tr('Dominaste lo que enseña el curso')
            : tr('Aprobaste la prueba de {n} con {p} %', {
                n: levelWord(result.level ?? rank.nextLevel?.name ?? 'nivel', immersion),
                p: Math.round(result.score * 100),
              })
        }
        level={result.score === undefined ? undefined : (result.level ?? rank.nextLevel?.name)?.split(' · ')[0]}
        onProfile={() => navigate('/perfil', { replace: true })}
        onToday={() => navigate('/', { replace: true })}
      />
    );
  }

  if (result?.summary && result.score !== undefined) {
    return (
      <SessionSummaryView
        title={`${Math.round(result.score * 100)} %`}
        subtitle={`Para ascender hace falta ${Math.round(ASCENT_SCORE * 100)} %. Repasa lo que fallaste y vuelve a intentarlo cuando quieras: la prueba cambia cada vez.`}
        summary={result.summary}
        primary={{ label: tr('Ir a Hoy'), onClick: () => navigate('/', { replace: true }) }}
        secondary={{ label: tr('Ver mi rango'), onClick: () => navigate('/perfil', { replace: true }) }}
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
          title={`${sealName(rank.rank + 1, lang.id, immersion)} (maestría)`}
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
                    if (ascended) await afterAscend(lang.id);
                    setResult({ ascended, to, from });
                  })()
                }
              >
                Sellar el {next.es}
              </Button>
            ) : (
              <Button onClick={() => navigate('/perfil')}>
                <Tx k="Ver mi rango" />
              </Button>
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
          title={sealName(RANKS.length - 1, lang.id, immersion)}
          body="Tienes el sello más alto: dominaste todo lo que enseña este curso."
          action={
            <Button onClick={() => navigate('/perfil')}>
              <Tx k="Ver mi rango" />
            </Button>
          }
        />
      </div>
    );
  }

  if (!rank.canAscend) {
    return (
      <div className="pt-safe">
        <EmptyState
          icon={<LockSimple size={28} weight="fill" />}
          title={`${tr('Prueba de ascenso')}: ${sealName(rank.rank + 1, lang.id, immersion)}`}
          body={`Se abre cuando termines todas las lecciones de ${rank.nextLevel.name}: llevas ${rank.lessons.done} de ${rank.lessons.total}.`}
          action={
            <Button onClick={() => navigate('/ruta')}>
              <Tx k="Ir a la ruta" />
            </Button>
          }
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
        heading={`${tr('Prueba de ascenso')}: ${sealName(rank.rank + 1, lang.id, immersion)}`}
        reward={`Si apruebas, asciendes al Sello de ${nextRank.es}.`}
        onDone={async (score, summary) => {
          await recordSimulacro(lang.id, level.id, score.total);
          await completePractice(lang.id, summary, 'test');
          const from = rank.index;
          const ascended = score.passed && (await ascend(lang.id, to, undefined, from));
          if (ascended) {
            await afterAscend(lang.id);
            setResult({ ascended, to, from, score: score.total, level: level.name });
          }
          if (ascended || score.passed) {
            return {
              title: sealName(rank.rank + 1, lang.id, immersion),
              subtitle: `Aprobaste la prueba de ${level.name} con ${Math.round(score.total * 100)} %.`,
              primary: { label: tr('Ver mi rango'), onClick: () => navigate('/perfil', { replace: true }) },
              secondary: { label: tr('Ir a Hoy'), onClick: () => navigate('/', { replace: true }) },
            };
          }
          return {
            title: tr('Todavía no'),
            subtitle: `Sacaste ${Math.round(score.total * 100)} %. Hace falta 80 % en total y 65 % en cada parte. Repasa lo que fallaste: podrás repetirla en 24 horas, con otras preguntas.`,
            primary: { label: tr('Ir a Hoy'), onClick: () => navigate('/', { replace: true }) },
            secondary: { label: tr('Ver mi rango'), onClick: () => navigate('/perfil', { replace: true }) },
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
          title={`${tr('Prueba de ascenso')}: ${sealName(rank.rank + 1, lang.id, immersion)}`}
          body={`La prueba de ${rank.nextLevel.name}: ${items.filter((i) => i.kind === 'exercise').length} preguntas de escucha, lectura y escritura. Con ${Math.round(ASCENT_SCORE * 100)} % o más al primer intento asciendes al Sello de ${rank.nextRank.es}. No marca lecciones ni cambia tu mazo.`}
          action={
            <div className="grid gap-2.5">
              <Button size="lg" onClick={() => setStarted(true)}>
                <Tx k="Empezar la prueba" />
              </Button>
              <Button size="lg" variant="ghost" onClick={() => navigate(-1)}>
                <Tx k="Volver" />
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
          if (ascended) await afterAscend(lang.id);
          setResult({ summary, score, ascended, to, from, level: rank.nextLevel?.name });
        })();
      }}
    />
  );
}
