import { Tx, levelWord, useImmersionLang, useT } from '@/i18n/Tx';
import { Exam } from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { examScale } from '@/core/gamification/missions';
import { recordSimulacro } from '@/core/gamification/actions';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ScreenSkeleton } from '@/components/ui/Skeleton';
import { buildLevelTest, type SessionItem } from '@/core/lessons';
import { useActiveLanguage } from '@/hooks/useLanguage';
import { hasExam, hasFormatSim, scoreBySkill, type ExamSkill } from '@/core/exams';
import { completeLevelTest, completePractice } from '../session/complete';
import { ExamFlow } from './ExamFlow';
import { SessionPlayer, type SessionSummary } from '../session/SessionPlayer';
import { SessionSummaryView } from '../session/SessionSummaryView';
import { levelVerdict, SkillLevels } from './SkillLevels';

/** fracción de aciertos al primer intento con la que se da el nivel por sabido */
/** el HSK real se aprueba con 60 %; aquí se pide más porque aprobar da el nivel por sabido */
export const PASS_SCORE = 0.8;

const skillNote = (level: string) =>
  `Al primer intento. Con ${Math.round(PASS_SCORE * 100)} % o más en una habilidad, esa habilidad está en ${level}.`;

/** las tres partes de la prueba sin banco (buildLevelTest), en orden */
const SECTION_SKILLS: ExamSkill[] = ['listening', 'reading', 'writing'];

/** nivel por habilidad de la prueba sin banco: cada ejercicio cuenta para la habilidad de su parte */
function skillRows(items: SessionItem[], summary: SessionSummary, levelShort: string) {
  const got = new Map((summary.firstTry ?? []).map((a) => [a.key, a.correct]));
  let section = -1;
  const graded: { skill: ExamSkill; correct: boolean }[] = [];
  for (const it of items) {
    if (it.kind === 'section') section++;
    else if (it.kind === 'exercise' && got.has(it.key))
      graded.push({ skill: SECTION_SKILLS[Math.max(0, section)] ?? 'vocab', correct: got.get(it.key)! });
  }
  return scoreBySkill(graded).map((r) => ({ ...r, ...levelVerdict(r.pct, PASS_SCORE, levelShort) }));
}

/** prueba para saltar un nivel: si se aprueba, el nivel queda completo y sus palabras se deciden en el repaso rápido */
export function LevelTestPage() {
  const tr = useT();
  const immersion = useImmersionLang();
  const { level = '' } = useParams();
  const { lang, content } = useActiveLanguage();
  const navigate = useNavigate();
  // simulacro: misma prueba, pero solo mide; no marca lecciones ni toca el mazo
  const sim = useSearchParams()[0].get('simulacro') === '1';
  const [items, setItems] = useState<SessionItem[] | null>(null);
  const [started, setStarted] = useState(false);
  const [result, setResult] = useState<{ summary: SessionSummary; passed: boolean; lessons: number } | null>(null);

  const banked = Boolean(content && (hasExam(content, level) || (sim && hasFormatSim(content, level))));
  useEffect(() => {
    if (lang && content && !items && !banked) setItems(buildLevelTest(content, level, lang));
  }, [lang, content, level, items, banked]);

  const name = levelWord(lang?.levels.find((l) => l.id === level)?.name ?? level, immersion);
  const short = name.split(' · ')[0];
  // idioma con banco de ítems (inglés, portugués): prueba exigente por partes (PLAN_CURSO_INGLES.md, 6.3 y 6.5)
  if (lang && content && banked) {
    return (
      <ExamFlow
        key={`${level}-${sim}`}
        lang={lang}
        content={content}
        level={level}
        mode={sim ? 'sim' : 'test'}
        heading={sim ? tr('Simulacro de {n}', { n: name }) : tr('Prueba de {n}', { n: name })}
        reward={`Si apruebas, ${name} queda completo y haces un repaso rápido de sus palabras.`}
        onDone={async (score, summary) => {
          const pct = `${Math.round(score.total * 100)} %`;
          if (sim) {
            await recordSimulacro(lang.id, level, score.total);
            await completePractice(lang.id, summary, 'test');
            return {
              title: pct,
              subtitle: `Simulacro de ${name}. ${score.passed ? 'Vas por encima de la referencia.' : 'Todavía por debajo de la referencia.'} Tu ruta y tu mazo no cambiaron.`,
              primary: { label: tr('Ir a Hoy'), onClick: () => navigate('/', { replace: true }) },
              secondary: { label: tr('Ir a la ruta'), onClick: () => navigate('/ruta', { replace: true }) },
            };
          }
          if (score.passed) {
            // con banco de ítems las palabras no entran todas al mazo: se decide una por una en el repaso rápido (plan 6.4)
            const r = await completeLevelTest(lang.id, content, level, summary, false);
            return {
              title: tr('{n} superado', { n: name }),
              subtitle: `Sacaste ${pct}. Marcamos ${r.lessons} lecciones como completas. Falta un paso: un repaso rápido de las palabras del nivel, para que solo entren al repaso las que de verdad no sabes.`,
              primary: { label: tr('Hacer el repaso rápido'), onClick: () => navigate(`/barrido/${level}`, { replace: true }) },
              secondary: { label: tr('Ir a la ruta'), onClick: () => navigate('/ruta', { replace: true }) },
            };
          }
          await completePractice(lang.id, summary, 'test');
          const low = score.byPart.filter((p) => score.weak.includes(p.id)).map((p) => p.title.toLowerCase());
          return {
            title: tr('Todavía no'),
            subtitle: `Sacaste ${pct}. ${low.length ? `Quedaron por debajo del 65 %: ${low.join(', ')}. ` : ''}Puedes estudiar el nivel o repetir la prueba en 24 horas, con otras preguntas.`,
            primary: { label: tr('Ir a la ruta'), onClick: () => navigate('/ruta', { replace: true }) },
            secondary: { label: tr('Ir a Hoy'), onClick: () => navigate('/', { replace: true }) },
          };
        }}
      />
    );
  }

  if (!lang || !content || !items) return <ScreenSkeleton />;

  if (items.length === 0) {
    return (
      <div className="pt-safe">
        <EmptyState
          icon={<Exam size={28} weight="fill" />}
          title="No hay prueba para este nivel"
          body="El nivel no existe o todavía no tiene suficientes palabras."
          action={
            <Button onClick={() => navigate('/ruta')}>
              <Tx k="Ir a la ruta" />
            </Button>
          }
        />
      </div>
    );
  }

  if (result && sim) {
    const score = result.summary.correctFirstTry / Math.max(1, result.summary.answered);
    const scale = examScale(lang.id, level);
    const pts = scale ? Math.round(score * scale.max) : 0;
    return (
      <SessionSummaryView
        title={scale ? `${pts} de ${scale.max}` : `${Math.round(score * 100)} %`}
        subtitle={
          scale
            ? `Puntaje estimado para el ${name} (se aprueba con ${scale.pass}). ${pts >= scale.pass ? 'Vas aprobando.' : `Te faltan unos ${scale.pass - pts} puntos.`} Tu ruta y tu mazo no cambiaron.`
            : `Acertaste el ${Math.round(score * 100)} %. Tu ruta y tu mazo no cambiaron.`
        }
        summary={result.summary}
        notice={<SkillLevels rows={skillRows(items, result.summary, short)} note={skillNote(short)} />}
        primary={{ label: tr('Ir a Hoy'), onClick: () => navigate('/', { replace: true }) }}
        secondary={{ label: tr('Ir a la ruta'), onClick: () => navigate('/ruta', { replace: true }) }}
      />
    );
  }

  if (result) {
    const pct = Math.round((result.summary.correctFirstTry / Math.max(1, result.summary.answered)) * 100);
    return (
      <SessionSummaryView
        title={result.passed ? tr('{n} superado', { n: name }) : tr('Todavía no')}
        subtitle={
          result.passed
            ? `Acertaste el ${pct} %. Marcamos ${result.lessons} lecciones como completas. Falta un paso: un repaso rápido de las palabras del nivel, para que solo entren al repaso las que de verdad no sabes.`
            : `Acertaste el ${pct} % y hacen falta ${Math.round(PASS_SCORE * 100)} %. Puedes estudiar el nivel o repetir la prueba cuando quieras.`
        }
        summary={result.summary}
        notice={<SkillLevels rows={skillRows(items, result.summary, short)} note={skillNote(short)} />}
        primary={
          result.passed
            ? { label: tr('Hacer el repaso rápido'), onClick: () => navigate(`/barrido/${level}`, { replace: true }) }
            : { label: tr('Ir a la ruta'), onClick: () => navigate('/ruta', { replace: true }) }
        }
        secondary={
          result.passed
            ? { label: tr('Ir a la ruta'), onClick: () => navigate('/ruta', { replace: true }) }
            : { label: tr('Ir a Hoy'), onClick: () => navigate('/', { replace: true }) }
        }
      />
    );
  }

  if (!started) {
    return (
      <div className="pt-safe mx-auto flex min-h-[100dvh] max-w-lg flex-col justify-center px-5">
        <EmptyState
          icon={<Exam size={28} weight="fill" />}
          title={sim ? tr('Simulacro de {n}', { n: name }) : tr('Prueba de {n}', { n: name })}
          body={`${items.filter((i) => i.kind === 'exercise').length} preguntas en tres partes, como el examen: escucha, lectura y escritura. Unos 10 minutos. ${sim ? 'Solo mide cómo vas: no marca lecciones ni cambia tu mazo.' : `Con ${Math.round(PASS_SCORE * 100)} % o más al primer intento, el nivel queda completo y puedes seguir con el siguiente. Si no, no pasa nada.`}`}
          action={
            <div className="grid gap-2.5">
              <Button size="lg" onClick={() => setStarted(true)}>
                {sim ? tr('Empezar el simulacro') : tr('Empezar la prueba')}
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
        const passed = score >= PASS_SCORE;
        if (sim) {
          void recordSimulacro(lang.id, level, score)
            .then(() => completePractice(lang.id, summary, 'test'))
            .then(() => setResult({ summary, passed, lessons: 0 }));
        } else if (passed)
          void completeLevelTest(lang.id, content, level, summary, false).then((r) =>
            setResult({ summary, passed, lessons: r.lessons }),
          );
        else void completePractice(lang.id, summary, 'test').then(() => setResult({ summary, passed, lessons: 0 }));
      }}
    />
  );
}
