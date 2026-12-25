import { AnimatePresence, motion, useDragControls, useReducedMotion } from 'motion/react';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useDesktop } from '@/hooks/useMediaQuery';
import { useEscapeOnTop } from './dialogStack';

interface SheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}

/**
 * Hoja inferior modal estilo iOS: arrastrar hacia abajo o tocar el fondo la cierra.
 * En escritorio (≥ 1024 px) es un diálogo centrado, sin asa de arrastre.
 */
export function Sheet({ open, onClose, title, children }: SheetProps) {
  const reduce = useReducedMotion();
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const dragControls = useDragControls();
  const desk = useDesktop();
  const slide = !reduce && !desk;

  useEscapeOnTop(open, onClose);
  // al abrir, el foco entra en la hoja; al cerrar, vuelve a donde estaba
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();
    return () => prev?.focus?.();
  }, [open]);

  return createPortal(
    <AnimatePresence>
      {/* por encima de todo, también de la subida de clase (z-50), que abre la hoja de compartir */}
      {open && (
        <div className="fixed inset-0 z-60 flex items-end justify-center lg:items-center lg:p-6">
          <motion.div
            className="absolute inset-0 bg-[oklch(0.15_0.01_262/0.4)]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.15 } }}
            transition={{ duration: 0.25 }}
            onClick={onClose}
          />
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
            className="relative w-full max-w-lg rounded-t-[1.75rem] bg-surface pb-safe outline-none shadow-[var(--shadow-lift)] lg:max-w-md lg:rounded-[1.25rem] lg:pb-2 lg:hairline"
            initial={
              slide
                ? { transform: 'translateY(100%)' }
                : desk && !reduce
                  ? { opacity: 0, transform: 'translateY(8px)' }
                  : { opacity: 0 }
            }
            animate={slide ? { transform: 'translateY(0%)' } : { opacity: 1, transform: 'translateY(0px)' }}
            exit={
              slide
                ? { transform: 'translateY(100%)', transition: { duration: 0.2, ease: [0.32, 0.72, 0, 1] } }
                : { opacity: 0, transition: { duration: 0.12 } }
            }
            transition={{ duration: slide ? 0.38 : 0.18, ease: [0.32, 0.72, 0, 1] }}
            drag={slide ? 'y' : false}
            dragListener={false}
            dragControls={dragControls}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.05, bottom: 0.6 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 120 || info.velocity.y > 500) onClose();
            }}
          >
            <div className="cursor-grab touch-none lg:cursor-auto" onPointerDown={(e) => slide && dragControls.start(e)}>
              <div className="flex justify-center pt-2.5 pb-1 lg:hidden" aria-hidden>
                <div className="h-1.5 w-10 rounded-full bg-line" />
              </div>
              <h2 id={titleId} className="px-6 pt-2 pb-3 text-lg font-bold tracking-tight lg:pt-5">
                {title}
              </h2>
            </div>
            <div className="max-h-[70dvh] overflow-y-auto px-4 pb-2">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
