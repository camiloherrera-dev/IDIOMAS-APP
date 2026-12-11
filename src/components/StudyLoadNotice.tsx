import { Info } from '@phosphor-icons/react';
import { Link } from 'react-router';
import type { StudyLoad } from '@/core/srs/load';
import { Tx } from '@/i18n/Tx';
import { cn } from './ui/cn';

/**
 * Aviso de que ya se metieron muchas palabras nuevas hoy o de que el repaso está atrasado.
 * Solo informa: no cambia el botón principal ni impide seguir con la lección.
 */
export function StudyLoadNotice({ load, className }: { load: StudyLoad | undefined; className?: string }) {
  if (!load?.reason) return null;
  const many = load.reason === 'new' || load.reason === 'both';
  const late = load.reason === 'backlog' || load.reason === 'both';
  return (
    <div role="note" className={cn('flex gap-3 rounded-[var(--radius-control)] bg-warn-soft p-3.5 text-sm text-ink', className)}>
      <Info size={20} weight="fill" className="mt-0.5 shrink-0 text-warn" />
      <div className="min-w-0">
        <p className="font-semibold">
          {many && <Tx k="Hoy ya sumaste {n} palabras nuevas" vars={{ n: load.newWordsToday }} />}
          {many && late && ' · '}
          {late && <Tx k="Tienes {n} repasos atrasados" vars={{ n: load.backlog }} />}
        </p>
        <p className="mt-1 text-ink-2">
          <Tx k="Para que se queden, te rinde más repasar o seguir con gramática, escucha o lectura, que no traen palabras nuevas. Puedes seguir igual." />
        </p>
        {late && (
          <Link to="/repasar" className="mt-2 inline-flex min-h-11 items-center font-semibold text-accent">
            <Tx k="Ir al repaso" />
          </Link>
        )}
      </div>
    </div>
  );
}
