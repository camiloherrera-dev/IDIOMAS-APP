import { Export, PlusSquare, X } from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';

const KEY = 'lingo-install-dismissed';

export const isStandalone = () =>
  typeof window !== 'undefined' &&
  (window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true);

export const isIOS = () =>
  typeof navigator !== 'undefined' &&
  (/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

/** evento de Chrome y Edge para instalar la app; llega pronto, así que se guarda al cargar el módulo */
interface InstallPrompt extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}
let deferred: InstallPrompt | null = null;
const listeners = new Set<() => void>();
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e as InstallPrompt;
    listeners.forEach((l) => l());
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    listeners.forEach((l) => l());
  });
}

/** Safari de Mac (17 o más) instala con Archivo → Agregar al Dock; no avisa por su cuenta */
export const isMacSafari = () =>
  typeof navigator !== 'undefined' &&
  /Macintosh/.test(navigator.userAgent) &&
  navigator.maxTouchPoints === 0 &&
  /Version\/(1[7-9]|[2-9]\d)[.\d]* Safari/.test(navigator.userAgent) &&
  !/Chrome|Chromium|Edg|Firefox/.test(navigator.userAgent);

const isWide = () => typeof window !== 'undefined' && window.matchMedia?.('(min-width: 64rem)').matches;

/**
 * Aviso para instalar la app. iPhone: Compartir → Agregar a inicio. Mac con Safari: Archivo →
 * Agregar al Dock. Chrome o Edge en el computador: botón que abre su diálogo de instalación.
 */
export function InstallBanner() {
  const [dismissed, setDismissed] = useState(() => {
    try {
      return localStorage.getItem(KEY) === '1';
    } catch {
      return false;
    }
  });

  const [, rerender] = useState(0);
  useEffect(() => {
    const l = () => rerender((n) => n + 1);
    listeners.add(l);
    return () => void listeners.delete(l);
  }, []);

  const kind = isIOS() ? 'ios' : isMacSafari() ? 'mac' : deferred && isWide() ? 'chrome' : null;
  if (dismissed || isStandalone() || !kind) return null;

  const close = () => {
    setDismissed(true);
    try {
      localStorage.setItem(KEY, '1');
    } catch {
      /* sin almacenamiento */
    }
  };

  return (
    <div className="mt-4 rounded-[var(--radius-card)] bg-surface p-4 pr-2 hairline" role="region" aria-label="Instalar la app">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-bold">Instala Lingo Lab</p>
          {kind === 'ios' && (
            <p className="mt-1 text-sm leading-relaxed text-ink-2">
              Toca <Export size={16} weight="bold" className="inline -translate-y-px text-accent" aria-label="Compartir" /> y
              luego <PlusSquare size={16} weight="bold" className="inline -translate-y-px text-accent" aria-hidden />{' '}
              <strong className="font-semibold text-ink">Agregar a inicio</strong>. Se abrirá a pantalla completa y funcionará sin
              internet.
            </p>
          )}
          {kind === 'mac' && (
            <p className="mt-1 text-sm leading-relaxed text-ink-2">
              En la barra de menús de Safari elige <strong className="font-semibold text-ink">Archivo → Agregar al Dock</strong>.
              Se abrirá en su propia ventana y funcionará sin internet.
            </p>
          )}
          {kind === 'chrome' && (
            <>
              <p className="mt-1 text-sm leading-relaxed text-ink-2">
                Ábrela en su propia ventana, desde el Dock o el menú de inicio, y úsala sin internet.
              </p>
              <Button
                size="sm"
                variant="secondary"
                className="mt-3"
                onClick={async () => {
                  const e = deferred;
                  if (!e) return;
                  await e.prompt();
                  const { outcome } = await e.userChoice;
                  deferred = null;
                  if (outcome === 'accepted') close();
                  else rerender((n) => n + 1);
                }}
              >
                Instalar
              </Button>
            </>
          )}
        </div>
        <IconButton label="Cerrar aviso" onClick={close} className="-mt-2">
          <X size={18} />
        </IconButton>
      </div>
    </div>
  );
}
