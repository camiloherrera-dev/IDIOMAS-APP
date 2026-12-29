import { DownloadSimple, Export } from '@phosphor-icons/react';
import { useEffect, useMemo, useState } from 'react';
import { Button, type ButtonProps } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { Sheet } from '@/components/ui/Sheet';
import { useProfile } from '@/hooks/useProfile';
import { useT } from '@/i18n/Tx';
import type { ShareCard } from './card';
import { canShareFile, downloadFile, prepareCard, shareFile, type Prepared } from './prepare';

type Status = 'idle' | 'saved' | 'error';

/** Hoja con la vista previa de la tarjeta, la casilla del nombre y el botón que abre el menú de compartir del teléfono. */
export function ShareSheet({ open, onClose, card }: { open: boolean; onClose: () => void; card: ShareCard }) {
  const t = useT();
  const name = useProfile()?.name?.trim();
  const [withName, setWithName] = useState(false);
  const [ready, setReady] = useState<Prepared>();
  const [status, setStatus] = useState<Status>('idle');
  const key = JSON.stringify(card);
  const current = useMemo<ShareCard>(
    () => (withName && name ? { ...card, name } : card),
    // la tarjeta se compara por contenido: quien la pasa suele crear un objeto nuevo en cada render
    [key, withName, name],
  );

  useEffect(() => {
    if (!open) return;
    let alive = true;
    setReady(undefined);
    setStatus('idle');
    prepareCard(current).then(
      (p) => alive && setReady(p),
      () => alive && setStatus('error'),
    );
    return () => {
      alive = false;
    };
  }, [open, current]);

  const native = ready ? canShareFile(ready.file) : false;
  const save = () => {
    if (!ready) return;
    downloadFile(ready);
    setStatus('saved');
  };
  const share = () => {
    if (!ready) return;
    // dentro del mismo toque: la imagen ya está lista
    shareFile(ready.file).catch(save);
  };

  return (
    <Sheet open={open} onClose={onClose} title={t(card.kind === 'week' ? 'Compartir mi semana' : 'Compartir sello')}>
      <div className="grid gap-4 px-2 pb-4">
        <div className="mx-auto aspect-[9/16] w-44 overflow-hidden rounded-[1rem] bg-sunken hairline" aria-busy={!ready}>
          {ready ? (
            <img
              src={ready.url}
              alt={t(card.kind === 'week' ? 'Compartir mi semana' : 'Compartir sello')}
              className="size-full object-cover"
            />
          ) : (
            <p className="flex size-full items-center justify-center px-4 text-center text-sm text-ink-3" role="status">
              {status === 'error' ? t('No se pudo crear la imagen. Inténtalo de nuevo.') : t('Preparando la imagen…')}
            </p>
          )}
        </div>
        {name && (
          <label className="flex min-h-11 cursor-pointer items-center gap-3 px-2">
            <input
              type="checkbox"
              className="size-5 accent-[var(--c-accent)]"
              checked={withName}
              onChange={(e) => setWithName(e.target.checked)}
            />
            <span>
              {t('Agregar mi nombre')} <span className="text-ink-3">({name})</span>
            </span>
          </label>
        )}
        <div className="grid gap-2">
          {native && (
            <Button size="lg" onClick={share} disabled={!ready}>
              <Export size={20} weight="bold" className="mr-2" aria-hidden />
              {t('Compartir')}
            </Button>
          )}
          <Button size="lg" variant={native ? 'ghost' : 'primary'} onClick={save} disabled={!ready}>
            <DownloadSimple size={20} weight="bold" className="mr-2" aria-hidden />
            {t('Guardar imagen')}
          </Button>
        </div>
        <p className="px-2 text-center text-sm text-ink-3" role="status" aria-live="polite">
          {status === 'saved'
            ? t('La imagen se guardó. Súbela a tu historia desde la galería.')
            : native
              ? t('Elige Instagram y luego «Historia».')
              : ''}
        </p>
      </div>
    </Sheet>
  );
}

interface Props extends Pick<ButtonProps, 'variant' | 'size' | 'className' | 'disabled'> {
  card: ShareCard;
  /** dibuja la imagen desde ya (al terminar una animación), para que la hoja abra con ella lista */
  eager?: boolean;
  /** solo el icono (para filas del perfil) */
  icon?: boolean;
}

/** Botón «Compartir»: abre la hoja con la tarjeta de 1080 × 1920 lista para la historia. */
export function ShareButton({ card, eager, icon, variant = 'ghost', size = 'lg', className, disabled }: Props) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const key = JSON.stringify(card);
  useEffect(() => {
    if (eager) void prepareCard(card).catch(() => {});
  }, [eager, key]);
  return (
    <>
      {icon ? (
        <IconButton label={t('Compartir sello')} className={className} onClick={() => setOpen(true)}>
          <Export size={18} weight="bold" aria-hidden />
        </IconButton>
      ) : (
        <Button variant={variant} size={size} className={className} disabled={disabled} onClick={() => setOpen(true)}>
          <Export size={18} weight="bold" className="mr-2" aria-hidden />
          {t('Compartir')}
        </Button>
      )}
      <ShareSheet open={open} onClose={() => setOpen(false)} card={card} />
    </>
  );
}
