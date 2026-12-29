import { Tx, useT } from '@/i18n/Tx';
import { Crown } from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ScreenSkeleton } from '@/components/ui/Skeleton';
import { BOSS_SIZE, buildBossSession, type SessionItem } from '@/core/lessons';
import { db } from '@/db';
import { useActiveLanguage } from '@/hooks/useLanguage';
import { completePractice } from '../session/complete';
import { SessionPlayer, type SessionSummary } from '../session/SessionPlayer';
import { SessionSummaryView } from '../session/SessionSummaryView';

/** jefe de unidad: una mini prueba de la unidad terminada; sin errores se gana la medalla */
export function BossPage() {
  const tr = useT();
  const { unitId = '' } = useParams();
  const { lang, content } = useActiveLanguage();
  const navigate = useNavigate();
  const [items, setItems] = useState<SessionItem[] | null>(null);
  const [started, setStarted] = useState(false);
  const [result, setResult] = useState<{ summary: SessionSummary; perfect: boolean; first: boolean } | null>(null);

  useEffect(() => {
    if (lang && content && !items) setItems(buildBossSession(content, unitId, lang));
  }, [lang, content, unitId, items]);

  if (!lang || !content || !items) return <ScreenSkeleton />;
  const unit = content.units.find((u) => u.id === unitId);

  if (!unit || items.length === 0) {
    return (
      <div className="pt-safe">
        <EmptyState
          icon={<Crown size={28} weight="fill" />}
          title="No hay jefe para esta unidad"
          body="La unidad no existe o tiene muy pocas palabras."
          action={
            <Button onClick={() => navigate('/ruta')}>
              <Tx k="Ir a la ruta" />
            </Button>
          }
        />
      </div>
    );
  }

  if (result) {
    const wrong = result.summary.answered - result.summary.correctFirstTry;
    return (
      <SessionSummaryView
        title={result.perfect ? (result.first ? tr('¡Medalla ganada!') : 'Otra vez perfecto') : tr('Casi')}
        subtitle={
          result.perfect
            ? `Venciste al jefe de «${unit.title}» sin un solo error.`
            : `Fallaste ${wrong} ${wrong === 1 ? 'vez' : 'veces'}. La medalla pide cero errores: repásalo y vuelve a intentarlo.`
        }
        summary={result.summary}
        primary={{ label: tr('Ir a la ruta'), onClick: () => navigate('/ruta', { replace: true }) }}
        secondary={{ label: tr('Intentar otra vez'), onClick: () => window.location.reload() }}
      />
    );
  }

  if (!started) {
    return (
      <div className="pt-safe mx-auto flex min-h-[100dvh] max-w-lg flex-col justify-center px-5">
        <EmptyState
          icon={<Crown size={28} weight="fill" />}
          title={`Jefe: ${unit.title}`}
          body={`${BOSS_SIZE} ejercicios con todo lo de la unidad: escucha, significado, escritura y frases, sin pinyin. Para ganar la medalla, cero errores.`}
          action={
            <div className="grid gap-2.5">
              <Button size="lg" onClick={() => setStarted(true)}>
                <Tx k="Enfrentar al jefe" />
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
        const perfect = summary.answered > 0 && summary.correctFirstTry === summary.answered;
        void (async () => {
          const id = `boss:${unitId}`;
          const first = perfect && !(await db.achievements.get(id));
          if (first) await db.achievements.put({ id, unlockedAt: Date.now() });
          await completePractice(lang.id, summary, 'boss');
          if (first) toast.success('Medalla de unidad', { description: unit.title });
          setResult({ summary, perfect, first });
        })();
      }}
    />
  );
}
