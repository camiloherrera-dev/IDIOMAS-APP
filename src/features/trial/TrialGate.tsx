import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, type ReactNode } from 'react';
import { useParams, useSearchParams } from 'react-router';
import { ScreenSkeleton } from '@/components/ui/Skeleton';
import { flattenLessons, readingsOf } from '@/core/lessons';
import { lessonsToday } from '@/core/lessons/pace';
import { levelLocked, TRIAL_LESSONS_PER_DAY } from '@/core/plan';
import { db } from '@/db';
import { useTrial } from '@/hooks/useTrial';
import { getLanguage } from '@/languages';
import { useActiveLanguage } from '@/hooks/useLanguage';
import { useContentStore } from '@/stores/content';
import { TrialLock } from './TrialLock';

export type TrialRule = 'feature' | 'level' | 'unit' | 'reading' | 'lesson';

const FEATURE_COPY: Record<string, { title: string; body: string }> = {
  escritura: {
    title: 'La escritura a mano está en la versión completa',
    body: 'Practica los caracteres trazo a trazo con el dedo, con corrección del orden de los trazos.',
  },
  caracteres: {
    title: 'El álbum de caracteres está en la versión completa',
    body: 'Todos los caracteres que vas aprendiendo, con sus trazos, componentes y palabras.',
  },
  ascenso: {
    title: 'El ascenso de rango está en la versión completa',
    body: 'En la prueba puedes ganar sellos; la prueba de ascenso para subir de rango llega con la versión completa.',
  },
  ubicacion: {
    title: 'La prueba de ubicación está en la versión completa',
    body: 'La versión de prueba empieza desde el primer nivel.',
  },
  simulacro: {
    title: 'Los simulacros de examen están en la versión completa',
    body: 'Exámenes completos con tiempo y el formato real, para saber si ya estás listo.',
  },
};

/**
 * Envuelve una ruta: en la versión de prueba muestra el aviso de versión completa
 * si esa pantalla (o su nivel) no está incluida. Fuera de la prueba no hace nada.
 */
export function TrialGate({ rule, feature, children }: { rule: TrialRule; feature?: string; children: ReactNode }) {
  const trial = useTrial();
  if (trial === undefined) return <ScreenSkeleton />;
  if (!trial) return <>{children}</>;
  return (
    <Gate rule={rule} feature={feature}>
      {children}
    </Gate>
  );
}

function Gate({ rule, feature, children }: { rule: TrialRule; feature?: string; children: ReactNode }) {
  const params = useParams();
  const [search] = useSearchParams();
  const active = useActiveLanguage();
  // una lección puede ser de otro idioma: se reconoce por el prefijo de su id
  const lessonLang = rule === 'lesson' ? getLanguage((params.lessonId ?? '').split('-')[0]) : undefined;
  const lang = lessonLang ?? active.lang;
  const entry = useContentStore((s) => (lang ? s.byLang[lang.id] : undefined));
  const load = useContentStore((s) => s.load);
  const content = entry?.status === 'ready' ? entry.content : undefined;
  useEffect(() => {
    if (lang) void load(lang.id);
  }, [lang, load]);
  const progress = useLiveQuery(
    async () => (rule === 'lesson' && lang ? db.lessonProgress.where('langId').equals(lang.id).toArray() : []),
    [rule, lang?.id],
  );

  if (rule === 'feature') {
    const copy = FEATURE_COPY[feature ?? ''] ?? { title: 'Disponible en la versión completa', body: '' };
    return <TrialLock page title={copy.title} body={copy.body} />;
  }
  if (!lang) return <ScreenSkeleton />;
  if (entry?.status === 'error') return <>{children}</>;
  const levelName = (id: string) => lang.levels.find((l) => l.id === id)?.name ?? id;
  const lockedLevel = (level: string | undefined) =>
    levelLocked(lang, level, true) ? (
      <TrialLock
        page
        title={`${levelName(level!)} está en la versión completa`}
        body={`La versión de prueba incluye ${levelName(lang.levels[0].id)} completo: lecciones, guías, lecturas y repaso.`}
      />
    ) : null;

  if (rule === 'level') {
    if (search.get('simulacro') === '1') {
      return <TrialLock page title={FEATURE_COPY.simulacro.title} body={FEATURE_COPY.simulacro.body} />;
    }
    return lockedLevel(params.level) ?? <>{children}</>;
  }

  if (!content) return <ScreenSkeleton />;
  // en esta compilación faltan los demás niveles: lo que no aparece es de alguno de ellos
  const notHere = () =>
    content.missing ? (
      <TrialLock
        page
        title="Disponible en la versión completa"
        body={`La versión de prueba incluye ${levelName(lang.levels[0].id)} completo: lecciones, guías, lecturas y repaso.`}
      />
    ) : (
      <>{children}</>
    );
  if (rule === 'unit') {
    const unit = content.units.find((u) => u.id === params.unitId);
    return unit ? (lockedLevel(unit.level) ?? <>{children}</>) : notHere();
  }
  if (rule === 'reading') {
    const reading = readingsOf(content).find((r) => r.id === params.id);
    return reading ? (lockedLevel(reading.level) ?? <>{children}</>) : notHere();
  }

  // lección: nivel y tope diario (repetir una lección ya hecha siempre se puede)
  const ref = flattenLessons(content).find((r) => r.lesson.id === params.lessonId);
  if (!ref) return notHere();
  const locked = lockedLevel(ref.lesson.level);
  if (locked) return locked;
  if (!progress) return <ScreenSkeleton />;
  const done = progress.some((p) => p.lessonId === ref.lesson.id);
  if (!done && lessonsToday(progress) >= TRIAL_LESSONS_PER_DAY) {
    return (
      <TrialLock
        page
        title="Ya hiciste las lecciones de hoy"
        body={`La versión de prueba tiene ${TRIAL_LESSONS_PER_DAY} lecciones nuevas al día. Mañana puedes seguir; hoy puedes repasar o repetir lecciones.`}
      />
    );
  }
  return <>{children}</>;
}
