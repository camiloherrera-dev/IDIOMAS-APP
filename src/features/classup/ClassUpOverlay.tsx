import { lazy, Suspense } from 'react';
import { getLanguage } from '@/languages';
import { useClassUp } from '@/stores/classUp';

const ClassUp = lazy(() => import('./ClassUp').then((m) => ({ default: m.ClassUp })));

/** la subida de clase pendiente, sobre cualquier pantalla (va en App; el componente se carga solo cuando hace falta) */
export function ClassUpOverlay() {
  const pending = useClassUp((s) => s.pending);
  const dismiss = useClassUp((s) => s.dismiss);
  if (!pending || !getLanguage(pending.langId)) return null;
  return (
    <Suspense fallback={null}>
      <ClassUp
        key={`${pending.langId}:${pending.rank}:${pending.cls}`}
        langId={pending.langId}
        rank={pending.rank}
        cls={pending.cls}
        from={pending.from}
        onClose={dismiss}
      />
    </Suspense>
  );
}
