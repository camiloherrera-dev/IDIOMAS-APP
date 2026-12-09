import { NavLink } from 'react-router';
import { useProfile } from '@/hooks/useProfile';
import { Tx } from '@/i18n/Tx';
import { cn } from './ui/cn';

const ITEMS = [
  { to: '/palabras', label: 'Palabras' },
  { to: '/guias', label: 'Guías' },
  { to: '/lecturas', label: 'Lecturas' },
  // solo en idiomas con caracteres (chino)
  { to: '/caracteres', label: 'Caracteres', only: 'zh' },
];

/** Biblioteca: palabras, guías y lecturas comparten una pestaña de la barra inferior */
export function LibraryTabs() {
  const active = useProfile()?.activeLang;
  return (
    <nav aria-label="Biblioteca" className="px-5 pt-2">
      <ul className="flex gap-1 rounded-[0.9rem] bg-sunken p-1 lg:w-fit">
        {ITEMS.filter((i) => !i.only || i.only === active).map((i) => (
          <li key={i.to} className="flex flex-1">
            <NavLink
              to={i.to}
              replace
              className={({ isActive }) =>
                cn(
                  'flex min-h-11 flex-1 items-center justify-center rounded-[0.7rem] text-sm font-semibold transition-colors lg:min-h-9 lg:px-5',
                  isActive ? 'bg-surface text-ink shadow-[0_1px_2px_oklch(0_0_0/0.08)]' : 'text-ink-3 hover:text-ink-2',
                )
              }
            >
              <Tx k={i.label} />
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
