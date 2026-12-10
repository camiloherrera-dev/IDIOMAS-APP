import { Keyboard } from '@phosphor-icons/react';
import { useEffect, useState, type ReactNode } from 'react';
import { IconButton } from '@/components/ui/IconButton';
import { Sheet } from '@/components/ui/Sheet';

/** ¿el foco está en un campo de texto? Ahí las letras y números se escriben, no son atajos */
export function isTyping(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el) return false;
  if (el.isContentEditable || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT') return true;
  if (el.tagName !== 'INPUT') return false;
  const type = (el as HTMLInputElement).type;
  return !['checkbox', 'radio', 'button', 'submit', 'range'].includes(type);
}

const plain = (e: KeyboardEvent) => !e.metaKey && !e.ctrlKey && !e.altKey;
const dialogOpen = () => document.querySelector('[role="dialog"][aria-modal="true"]') !== null;

/** pulsa la opción numerada n (1 = la primera) que todavía se pueda elegir */
export function pressChoice(n: number): boolean {
  const el = document.querySelector<HTMLButtonElement>(`[data-choice="${n - 1}"]:not(:disabled)`);
  el?.click();
  return Boolean(el);
}

/** vuelve a sonar el primer audio de la pantalla */
export function pressSpeak(): boolean {
  const el = document.querySelector<HTMLButtonElement>('[data-speak]:not(:disabled)');
  el?.click();
  return Boolean(el);
}

/**
 * Atajos de las lecciones (Enter lo maneja SessionPlayer): 1–9 eligen opción, R repite el audio,
 * Esc sale y ? muestra la lista. No hacen nada mientras se escribe o hay un diálogo abierto.
 */
export function useSessionShortcuts({ onExit, onHelp }: { onExit: () => void; onHelp: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!plain(e) || e.defaultPrevented || dialogOpen()) return;
      if (e.key === 'Escape') {
        if (isTyping(e.target)) (e.target as HTMLElement).blur();
        else onExit();
        return;
      }
      if (isTyping(e.target)) return;
      if (e.key === '?') {
        e.preventDefault();
        onHelp();
      } else if (/^[1-9]$/.test(e.key)) {
        if (pressChoice(Number(e.key))) e.preventDefault();
      } else if (e.key.toLowerCase() === 'r') {
        if (pressSpeak()) e.preventDefault();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onExit, onHelp]);
}

type Row = [keys: string[], what: string];

const LESSON: Row[] = [
  [['Enter'], 'Comprobar y seguir'],
  [['1', '…', '9'], 'Elegir la opción con ese número'],
  [['R'], 'Repetir el audio'],
  [['Esc'], 'Salir de la lección'],
];

const REVIEW: Row[] = [
  [['Espacio'], 'Voltear la tarjeta'],
  [['1', '2', '3', '4'], 'Otra vez · Difícil · Bien · Fácil'],
  [['Enter'], 'Usar la calificación sugerida'],
  [['R'], 'Escuchar'],
  [['Z'], 'Deshacer la última'],
  [['Esc'], 'Terminar el repaso'],
];

const LIBRARY: Row[] = [
  [['↑', '↓'], 'Palabra anterior o siguiente'],
  [['R'], 'Escuchar la palabra'],
  [['Esc'], 'Cerrar la ficha'],
];

export function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="inline-flex h-6 min-w-6 items-center justify-center rounded-[0.4rem] border border-line border-b-2 bg-surface px-1.5 font-sans text-xs font-semibold text-ink-2 tabular-nums">
      {children}
    </kbd>
  );
}

function Table({ title, rows }: { title: string; rows: Row[] }) {
  return (
    <section className="pb-4">
      <h3 className="px-2 pb-1.5 text-xs font-semibold tracking-wide text-ink-3 uppercase">{title}</h3>
      <dl className="divide-y divide-line">
        {rows.map(([keys, what]) => (
          <div key={what} className="flex items-center justify-between gap-4 px-2 py-2">
            <dt className="text-[0.95rem] text-ink">{what}</dt>
            <dd className="flex shrink-0 items-center gap-1">
              {keys.map((k) =>
                k === '…' ? (
                  <span key={k} className="text-ink-3">
                    –
                  </span>
                ) : (
                  <Kbd key={k}>{k}</Kbd>
                ),
              )}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** lista de atajos; `context` pone primero los de la pantalla actual */
export function ShortcutsSheet({
  open,
  onClose,
  context = 'lesson',
}: {
  open: boolean;
  onClose: () => void;
  context?: 'lesson' | 'review';
}) {
  const lesson = <Table key="l" title="Lecciones" rows={LESSON} />;
  const review = <Table key="r" title="Repaso de tarjetas" rows={REVIEW} />;
  const library = <Table key="b" title="Biblioteca de palabras" rows={LIBRARY} />;
  return (
    <Sheet open={open} onClose={onClose} title="Atajos de teclado">
      {context === 'review' ? [review, lesson, library] : [lesson, review, library]}
      <p className="px-2 pb-3 text-sm text-ink-3">
        Pulsa <Kbd>?</Kbd> en cualquier lección o repaso para volver a ver esta lista.
      </p>
    </Sheet>
  );
}

/** botón de teclado (solo con ratón o trackpad) + hoja de atajos */
export function useShortcutHelp(context: 'lesson' | 'review') {
  const [open, setOpen] = useState(false);
  const button = (
    <IconButton label="Atajos de teclado" onClick={() => setOpen(true)} className="hidden pointer-fine:inline-flex">
      <Keyboard size={20} />
    </IconButton>
  );
  const sheet = <ShortcutsSheet open={open} onClose={() => setOpen(false)} context={context} />;
  return { open: () => setOpen(true), button, sheet };
}
