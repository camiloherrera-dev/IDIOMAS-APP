import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router';
import { ScreenSkeleton } from '@/components/ui/Skeleton';
import { CLASSES, RANKS } from '@/core/gamification/ranks';
import { useActiveLanguage } from '@/hooks/useLanguage';
import { ClassUp } from './ClassUp';

/** solo en desarrollo (ver App.tsx): la subida de clase sin estudiar; /_demo/clase/2?rango=1. «Seguir» la repite. */
export function ClassUpDemo() {
  const { cls = '2' } = useParams();
  const [params] = useSearchParams();
  const { lang } = useActiveLanguage();
  const [run, setRun] = useState(0);
  useEffect(() => {
    // para grabar la animación desde una prueba o la consola
    (window as { __replay?: () => void }).__replay = () => setRun((r) => r + 1);
  }, []);
  if (!lang) return <ScreenSkeleton />;
  const n = Math.max(1, Math.min(CLASSES.length - 1, Number(cls) || 1));
  const rank = Math.max(0, Math.min(RANKS.length - 1, Number(params.get('rango') ?? 1) || 0));
  return (
    <ClassUp key={`${n}:${rank}:${run}`} langId={lang.id} rank={rank} cls={n} from={n - 1} onClose={() => setRun((r) => r + 1)} />
  );
}
