import { CaretRight, LockSimpleOpen } from '@phosphor-icons/react';
import { useState } from 'react';
import { TRIAL_LESSONS_PER_DAY } from '@/core/plan';
import { UnlockSheet } from './UnlockSheet';

/** fila «Versión de prueba» (Hoy y Ajustes): abre la hoja para poner el código */
export function TrialCard({ firstLevel, className }: { firstLevel?: string; className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        data-testid="trial-card"
        className={`pressable flex w-full items-center gap-3.5 px-4 py-3.5 text-left ${className ?? ''}`}
      >
        <span className="flex size-10 shrink-0 items-center justify-center rounded-[0.8rem] bg-accent-soft text-accent">
          <LockSimpleOpen size={22} weight="fill" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">Versión de prueba</span>
          <span className="block text-sm text-ink-3">
            {firstLevel ? `${firstLevel} abierto` : 'Primer nivel abierto'} · hasta {TRIAL_LESSONS_PER_DAY} lecciones nuevas al
            día. Toca si tienes un código.
          </span>
        </span>
        <CaretRight size={18} weight="bold" className="shrink-0 text-ink-3" />
      </button>
      <UnlockSheet open={open} onClose={() => setOpen(false)} />
    </>
  );
}
