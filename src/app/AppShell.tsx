import { Books, Cards, House, Path, UserCircle, type Icon } from '@phosphor-icons/react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router';
import { cn } from '@/components/ui/cn';
import { buildReviewQueue, newSeenToday, DEFAULT_EXTRA_PER_DAY } from '@/core/srs';
import { Tx } from '@/i18n/Tx';
import { retireListenCards } from '@/core/listen';
import { useActiveLanguage } from '@/hooks/useLanguage';

/** la pestaña Biblioteca agrupa palabras, guías, herramientas y lecturas */
const LIBRARY = /^\/(palabras|guias|herramientas|lecturas|caracteres)(\/|$)/;

const TABS: { to: string; label: string; icon: Icon; end?: boolean }[] = [
  { to: '/', label: 'Hoy', icon: House, end: true },
  { to: '/ruta', label: 'Ruta', icon: Path },
  { to: '/repasar', label: 'Repasar', icon: Cards },
  { to: '/palabras', label: 'Biblioteca', icon: Books },
  { to: '/perfil', label: 'Perfil', icon: UserCircle },
];

export function AppShell() {
  const { lang, profile, content } = useActiveLanguage();
  const { pathname } = useLocation();
  // una vez por idioma cargado: retira las tarjetas de escuchar que sonarían ambiguas
  useEffect(() => {
    if (lang && content) void retireListenCards(lang, content);
  }, [lang, content]);
  const due = useLiveQuery(async () => {
    if (!lang || !profile) return 0;
    const seen = await newSeenToday(lang.id);
    const q = await buildReviewQueue(lang.id, {
      reviewCap: profile.reviewCap,
      newPerDay: profile.newPerDay,
      extraPerDay: profile.extraPerDay ?? DEFAULT_EXTRA_PER_DAY,
      nextDayNew: profile.nextDayNew ?? true,
      seen,
    });
    return q.length;
  }, [lang?.id, profile?.reviewCap, profile?.newPerDay, profile?.extraPerDay, profile?.nextDayNew]);

  return (
    <div className="mx-auto min-h-[100dvh] max-w-lg">
      <div className="pb-tabbar">
        <Outlet />
      </div>
      <nav
        aria-label="Principal"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-[color-mix(in_oklab,var(--c-bg)_94%,transparent)] backdrop-blur-xl backdrop-saturate-150 supports-[not(backdrop-filter:blur(1px))]:bg-bg"
      >
        <ul className="mx-auto grid h-[var(--tabbar-h)] max-w-lg grid-cols-5 px-1" style={{ marginBottom: 'var(--safe-bottom)' }}>
          {TABS.map(({ to, label, icon: TabIcon, end }) => (
            <li key={to} className="flex">
              <NavLink
                to={to}
                end={end}
                className={({ isActive: active }) => {
                  const isActive = active || (to === '/palabras' && LIBRARY.test(pathname));
                  return cn(
                    'pressable relative flex flex-1 flex-col items-center justify-center gap-0.5 text-[0.7rem] font-semibold',
                    isActive ? 'text-accent' : 'text-ink-3',
                  );
                }}
              >
                {({ isActive: active }) => {
                  const isActive = active || (to === '/palabras' && LIBRARY.test(pathname));
                  return (
                    <>
                      {isActive && (
                        <span
                          aria-hidden
                          className="absolute top-0 left-1/2 h-[3px] w-6 -translate-x-1/2 rounded-b-full bg-[var(--c-rule)]"
                        />
                      )}
                      <span className="relative">
                        <TabIcon size={26} weight={isActive ? 'fill' : 'regular'} />
                        {to === '/repasar' && Boolean(due) && (
                          <span className="absolute -top-1 -right-2.5 min-w-[1.15rem] rounded-full bg-accent px-1 text-center text-[0.65rem] leading-[1.15rem] font-bold text-accent-ink tabular-nums">
                            {due! > 99 ? '99+' : due}
                            <span className="sr-only"> por repasar</span>
                          </span>
                        )}
                      </span>
                      <Tx k={label} />
                    </>
                  );
                }}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
