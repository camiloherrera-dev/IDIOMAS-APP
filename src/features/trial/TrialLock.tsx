import { ArrowLeft, LockSimple } from '@phosphor-icons/react';
import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { UnlockSheet } from './UnlockSheet';

const ASSET = (f: string) => `${import.meta.env.BASE_URL}hanko/${f}`;

/** aviso de «disponible en la versión completa»; `page` añade la cabecera para volver */
export function TrialLock({ title, body, page = false }: { title: string; body: ReactNode; page?: boolean }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  return (
    <div className={page ? 'min-h-dvh' : undefined}>
      {page && (
        <header className="pt-safe flex items-center gap-1 px-3 pb-1">
          <IconButton label="Volver" onClick={() => navigate(-1)}>
            <ArrowLeft size={22} weight="bold" />
          </IconButton>
        </header>
      )}
      <div className="flex flex-col items-center px-8 py-10 text-center" data-testid="trial-lock">
        <img src={ASSET('mascot-think.webp')} alt="" width={132} height={132} className="size-[8.25rem] object-contain" />
        <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-3 py-1 text-xs font-bold tracking-wide text-accent uppercase">
          <LockSimple size={13} weight="fill" />
          Versión completa
        </p>
        <h1 className="mt-3 text-xl leading-snug font-bold tracking-tight">{title}</h1>
        <div className="mt-1.5 max-w-[34ch] text-[0.95rem] leading-relaxed text-ink-2">{body}</div>
        <div className="mt-6 flex w-full max-w-xs flex-col gap-2">
          <Button size="lg" onClick={() => setOpen(true)}>
            Tengo un código
          </Button>
          {page && (
            <Button size="lg" variant="ghost" onClick={() => navigate('/ruta')}>
              Volver a la ruta
            </Button>
          )}
        </div>
      </div>
      <UnlockSheet open={open} onClose={() => setOpen(false)} />
    </div>
  );
}
