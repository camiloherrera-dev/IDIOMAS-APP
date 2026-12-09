import { Books, Cards, Flame, GearSix, House, Keyboard, Path, UserCircle, type Icon } from '@phosphor-icons/react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { NavLink, useLocation } from 'react-router';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { cn } from '@/components/ui/cn';
import { getStreak } from '@/core/gamification';
import { ShortcutsSheet } from '@/core/keys';
import type { LanguagePack } from '@/core/types';
import type { Profile } from '@/db';
import { Tx } from '@/i18n/Tx';

/** la pestaña Biblioteca agrupa palabras, guías, herramientas y lecturas */
export const LIBRARY = /^\/(palabras|guias|herramientas|lecturas|caracteres)(\/|$)/;

export const TABS: { to: string; label: string; icon: Icon; end?: boolean }[] = [
  { to: '/', label: 'Hoy', icon: House, end: true },
  { to: '/ruta', label: 'Ruta', icon: Path },
  { to: '/repasar', label: 'Repasar', icon: Cards },
  { to: '/palabras', label: 'Biblioteca', icon: Books },
  { to: '/perfil', label: 'Perfil', icon: UserCircle },
];

const base = (import.meta.env.BASE_URL as string | undefined) ?? '/';

function Item({
  to,
  icon: ItemIcon,
  label,
  end,
  active,
  count,
}: {
  to: string;
  icon: Icon;
  label: string;
  end?: boolean;
  active?: boolean;
  count?: number;
}) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) => {
        const on = active ?? isActive;
        return cn(
          'group flex h-9 items-center gap-3 rounded-[0.6rem] px-2.5 text-[0.925rem] transition-colors duration-150',
          on ? 'bg-surface font-semibold text-ink hairline' : 'text-ink-2 hover:bg-sunken hover:text-ink',
        );
      }}
    >
      {({ isActive }) => {
        const on = active ?? isActive;
        return (
          <>
            <ItemIcon
              size={19}
              weight={on ? 'fill' : 'regular'}
              className={on ? 'text-accent' : 'text-ink-3 group-hover:text-ink-2'}
            />
            <span className="min-w-0 flex-1 truncate">
              <Tx k={label} />
            </span>
            {Boolean(count) && (
              <span className={cn('text-xs font-semibold tabular-nums', on ? 'text-accent' : 'text-ink-3')}>
                {count! > 999 ? '999+' : count}
                <span className="sr-only"> por repasar</span>
              </span>
            )}
          </>
        );
      }}
    </NavLink>
  );
}

/** menú lateral fijo para pantallas anchas (≥ 1024 px); en el celular se usa la barra inferior */
export function Sidebar({ lang, profile, due }: { lang?: LanguagePack; profile?: Profile; due?: number }) {
  const { pathname } = useLocation();
  const streak = useLiveQuery(() => getStreak(), []);
  const [keys, setKeys] = useState(false);

  return (
    <aside
      aria-label="Menú lateral"
      className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-line bg-bg px-3 pt-5 pb-4 lg:flex"
    >
      <div className="flex items-center gap-2.5 px-2.5 pb-5">
        <img src={`${base}icons/logo.svg`} alt="" className="size-6 rounded-[0.4rem]" />
        <span className="text-[0.95rem] font-bold tracking-tight">Lingo Lab</span>
      </div>

      {lang && profile && (
        <div className="pb-4">
          <LanguageSwitcher lang={lang} profile={profile} variant="row" />
        </div>
      )}

      {/* mismo nombre que la barra inferior: solo una de las dos se ve a la vez */}
      <nav aria-label="Principal" className="grid gap-0.5">
        {TABS.map((t) => (
          <Item
            key={t.to}
            {...t}
            active={t.to === '/palabras' ? LIBRARY.test(pathname) : undefined}
            count={t.to === '/repasar' ? due : undefined}
          />
        ))}
      </nav>

      <div className="mt-4 border-t border-line pt-4">
        <Item to="/ajustes" icon={GearSix} label="Ajustes" />
      </div>

      <div className="mt-auto grid gap-1 px-2.5 text-sm text-ink-2">
        {streak && (
          <p className="flex items-center gap-2 py-1.5">
            <Flame size={17} weight="fill" className={streak.activeToday ? 'text-[var(--c-flame)]' : 'text-ink-3'} />
            <span>
              <span className="font-semibold text-ink tabular-nums">{streak.current}</span>{' '}
              {streak.current === 1 ? 'día' : 'días'} de racha
            </span>
          </p>
        )}
        <button
          type="button"
          onClick={() => setKeys(true)}
          className="-mx-2.5 flex items-center gap-2 rounded-[0.6rem] px-2.5 py-1.5 text-left text-ink-3 transition-colors hover:bg-sunken hover:text-ink-2"
        >
          <Keyboard size={17} />
          Atajos de teclado
        </button>
      </div>
      <ShortcutsSheet open={keys} onClose={() => setKeys(false)} />
    </aside>
  );
}
