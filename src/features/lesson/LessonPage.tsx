import { Tx, useT } from '@/i18n/Tx';
import { warmLesson } from '@/core/audio/warm';
import { useLiveQuery } from 'dexie-react-hooks';
import { useCallback, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Sheet } from '@/components/ui/Sheet';
import { ScreenSkeleton } from '@/components/ui/Skeleton';
import { buildLessonSession, flattenLessons, type SessionItem } from '@/core/lessons';
import { clearPaused, loadPaused, savePaused, type PausedLesson, type SessionProgress } from '@/core/lessons/paused';
import { markSeen, seenCounts } from '@/core/lessons/seen';
import { withCard } from '@/core/cognates';
import { termsInDeck } from '@/core/srs';
import { db, updateProfile } from '@/db';
import { getLanguage, languages } from '@/languages';
import { useContentStore } from '@/stores/content';
import { useEffect } from 'react';
import { MapTrifold } from '@phosphor-icons/react';
import { StudyLoadNotice } from '@/components/StudyLoadNotice';
import { useStudyLoad } from '@/hooks/useStudyLoad';
import { completeLesson, type CompletionResult } from '../session/complete';
import { SessionPlayer, type SessionSummary } from '../session/SessionPlayer';
import { FirstSeal } from '../session/FirstSeal';
import { SessionSummaryView } from '../session/SessionSummaryView';

export function LessonPage() {
  const tr = useT();
  const { lessonId = '' } = useParams();
  const navigate = useNavigate();
  const langId = lessonId.split('-')[0];
  const lang = getLanguage(langId) ?? languages[0];
  const entry = useContentStore((s) => s.byLang[lang.id]);
  const load = useContentStore((s) => s.load);
  const content = entry?.status === 'ready' ? entry.content : undefined;

  const [items, setItems] = useState<SessionItem[] | null>(null);
  /** lección a medias guardada: undefined = aún buscando; null = no hay o ya se eligió */
  const [paused, setPaused] = useState<PausedLesson | null | undefined>(undefined);
  const [resume, setResume] = useState<SessionProgress>();
  const [result, setResult] = useState<{ summary: SessionSummary; completion: CompletionResult } | null>(null);
  const studyLoad = useStudyLoad(result ? lang.id : undefined);

  useEffect(() => {
    void load(lang.id);
    // abrir una lección de otro idioma lo activa
    void db.profile.get('me').then((p) => {
      if (p && p.activeLang !== lang.id) void updateProfile({ activeLang: lang.id, langs: [...new Set([...p.langs, lang.id])] });
    });
  }, [lang.id, load]);

  const ref = content ? flattenLessons(content).find((r) => r.lesson.id === lessonId) : undefined;

  const lesson = ref?.lesson;
  useEffect(() => {
    if (!lesson) return;
    let alive = true;
    void loadPaused(db, lesson).then((p) => alive && setPaused(p));
    return () => {
      alive = false;
    };
  }, [lesson]);
  const onProgress = useCallback(
    (progress: SessionProgress) => {
      if (lesson && items) void savePaused(db, lesson, items, progress);
    },
    [lesson, items],
  );
  // sin historial (la app se abrió directamente aquí) no hay a dónde volver: a la ruta
  const leave = () => ((window.history.state as { idx?: number } | null)?.idx ? navigate(-1) : navigate('/ruta'));

  // presentar solo las palabras que aún no están en el mazo
  const known = useLiveQuery(async () => {
    if (!ref || !content) return undefined;
    const deck = await termsInDeck(lang.id, content.legacy);
    return withCard(content, ref.lesson.vocab).every((t) => deck.has(t));
  }, [ref?.lesson.id]);

  useEffect(() => {
    if (!ref || !content || known === undefined || items || paused !== null) return;
    setItems(
      buildLessonSession(ref.lesson, content, {
        introduce: !known,
        lang,
        seen: ref.lesson.sampleBySkill ? seenCounts(ref.lesson.id) : undefined,
        onChosen: (texts) => markSeen(ref.lesson.id, texts),
      }),
    );
  }, [ref, content, known, items, lang, paused]);

  // al terminar, deja descargando los audios de la lección siguiente
  const finishedOrder = result ? ref?.order : undefined;
  useEffect(() => {
    if (finishedOrder !== undefined && content) warmLesson(flattenLessons(content)[finishedOrder + 1]?.lesson, content, lang);
  }, [finishedOrder, content, lang]);

  if (entry?.status === 'error' || (content && !ref)) {
    return (
      <div className="pt-safe">
        <EmptyState
          icon={<MapTrifold size={28} weight="fill" />}
          title="Lección no encontrada"
          body="Puede que el enlace sea de una versión anterior del curso."
          action={
            <Button onClick={() => navigate('/ruta')}>
              <Tx k="Ir a la ruta" />
            </Button>
          }
        />
      </div>
    );
  }
  if (!content || !ref || !items)
    return (
      <>
        <ScreenSkeleton />
        <Sheet open={Boolean(paused)} onClose={leave} title={tr('¿Retomar la lección?')}>
          {paused && ref && (
            <ResumeChoice
              title={ref.lesson.title}
              progress={paused.progress}
              onResume={() => {
                setResume(paused.progress);
                setItems(paused.items);
                setPaused(null);
              }}
              onRestart={() => {
                void clearPaused(db, ref.lesson.id);
                setPaused(null);
              }}
            />
          )}
        </Sheet>
      </>
    );

  if (result) {
    const all = flattenLessons(content);
    const following = all[ref.order + 1];
    const accuracy = result.summary.answered ? result.summary.correctFirstTry / result.summary.answered : 1;
    return (
      <SessionSummaryView
        title={accuracy === 1 ? tr('Lección perfecta') : tr('Lección completada')}
        subtitle={ref.lesson.title}
        summary={{ ...result.summary, xp: result.completion.xp }}
        newWords={result.completion.newWords}
        celebration={result.completion.firstSeal ? <FirstSeal lang={lang} /> : undefined}
        notice={following?.lesson.kind === 'vocab' ? <StudyLoadNotice load={studyLoad} /> : undefined}
        primary={
          following
            ? { label: tr('Siguiente lección'), onClick: () => navigate(`/leccion/${following.lesson.id}`, { replace: true }) }
            : { label: tr('Volver a la ruta'), onClick: () => navigate('/ruta') }
        }
        secondary={{ label: tr('Ir a Hoy'), onClick: () => navigate('/') }}
      />
    );
  }

  return (
    <SessionPlayer
      key={lessonId}
      lang={lang}
      content={content}
      items={items}
      resume={resume}
      onProgress={onProgress}
      onExit={leave}
      onFinish={(summary) => {
        void completeLesson(lang.id, ref.lesson, summary, content).then((completion) => {
          void clearPaused(db, ref.lesson.id);
          setResult({ summary, completion });
        });
      }}
    />
  );
}

function ResumeChoice({
  title,
  progress,
  onResume,
  onRestart,
}: {
  title: string;
  progress: SessionProgress;
  onResume: () => void;
  onRestart: () => void;
}) {
  const tr = useT();
  const { pos, queue } = progress;
  return (
    <>
      <div className="px-2 pb-5">
        <p className="font-semibold">{title}</p>
        <p className="mt-0.5 text-ink-2">
          {pos < queue.length
            ? tr('Ibas en la tarjeta {a} de {b}.', { a: pos + 1, b: queue.length })
            : tr('Ya la respondiste toda: falta ver el resultado.')}
        </p>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-sunken" aria-hidden>
          <div className="h-full rounded-full bg-accent" style={{ width: `${Math.max(4, (pos / queue.length) * 100)}%` }} />
        </div>
      </div>
      <div className="grid gap-2.5 pb-2">
        <Button size="lg" onClick={onResume}>
          <Tx k="Retomar donde iba" />
        </Button>
        <Button size="lg" variant="secondary" onClick={onRestart}>
          <Tx k="Empezar de nuevo" />
        </Button>
      </div>
    </>
  );
}
