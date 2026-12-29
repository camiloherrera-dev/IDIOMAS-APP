import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { useProfile } from '@/hooks/useProfile';
import { render } from './strings';

const Immersion = createContext<string | undefined>(undefined);

/** lee el perfil una sola vez y lo reparte: hay cientos de textos por pantalla y cada uno no debe consultar la base */
export function ImmersionProvider({ children }: { children: ReactNode }) {
  const profile = useProfile();
  return <Immersion value={profile?.immersion ? profile.activeLang : undefined}>{children}</Immersion>;
}

/** idioma de la interfaz: el que estudias si activaste la inmersión; si no, undefined (español) */
export const useImmersionLang = () => useContext(Immersion);

/** traducción como texto plano (para aria-label, toasts, títulos) */
export function useT() {
  const lang = useImmersionLang();
  return useCallback((k: string, vars?: Record<string, string | number>) => render(k, lang, vars).text, [lang]);
}

const HOLD_MS = 420;

/**
 * Texto de la interfaz. Con la inmersión activa se muestra en el idioma que estudias:
 * al pasar el mouse, o al mantener presionado en el celular, aparece el pinyin y el español.
 */
export function Tx({ k, vars }: { k: string; vars?: Record<string, string | number> }) {
  const lang = useImmersionLang();
  const r = render(k, lang, vars);
  const [open, setOpen] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const held = useRef(false);

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    const t = window.setTimeout(close, 2600);
    window.addEventListener('scroll', close, { passive: true, once: true });
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('scroll', close);
    };
  }, [open]);

  if (!r.translated) return <>{r.text}</>;

  const help = r.reading ? `${r.reading} · ${r.es}` : r.es;
  const down = (e: PointerEvent) => {
    if (e.pointerType === 'mouse') return;
    held.current = false;
    timer.current = window.setTimeout(() => {
      held.current = true;
      setOpen(true);
    }, HOLD_MS);
  };
  const up = () => window.clearTimeout(timer.current);
  // si fue un toque largo para ver la ayuda, no activa el botón o enlace que lo contiene
  const click = (e: MouseEvent) => {
    if (held.current) {
      e.preventDefault();
      e.stopPropagation();
      held.current = false;
    }
  };

  return (
    <span
      className="relative"
      lang={lang}
      title={help}
      onPointerDown={down}
      onPointerUp={up}
      onPointerCancel={up}
      onPointerLeave={up}
      onClickCapture={click}
      onContextMenu={(e) => e.preventDefault()}
    >
      {r.text}
      {open && (
        <span
          role="tooltip"
          className="absolute bottom-[calc(100%+6px)] left-1/2 z-50 w-max max-w-[16rem] -translate-x-1/2 rounded-[0.6rem] bg-ink px-2.5 py-1.5 text-left text-xs leading-snug font-medium whitespace-normal text-surface shadow-lg"
        >
          {r.reading && <span className="block font-semibold">{r.reading}</span>}
          <span className="block opacity-80">{r.es}</span>
        </span>
      )}
    </span>
  );
}

/** el idioma dentro de una frase: «alemán», o «Deutsch», «português»… con la inmersión */
export function langWord(lang: { id: string; name: string; nativeName: string }, immersion: string | undefined): string {
  if (!immersion) return lang.name.toLowerCase();
  return lang.id === 'pt' || lang.id === 'fr' ? lang.nativeName.toLowerCase() : lang.nativeName;
}

/** «A1 · Principiante»; con la inmersión solo «A1», que se entiende en cualquier idioma */
export const levelWord = (name: string, immersion: string | boolean | undefined) => (immersion ? name.split(' · ')[0] : name);
