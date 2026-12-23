import { useEffect } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router';
import { cn } from '@/components/ui/cn';
import { Tx } from '@/i18n/Tx';
import { retireCognateCards } from '@/core/cognates';
import { retireListenCards } from '@/core/listen';
import { useActiveLanguage } from '@/hooks/useLanguage';
import { LIBRARY, Sidebar, TABS } from './Sidebar';
import { useDueCount } from './useDueCount';

/** pantallas con diseño propio para escritorio: usan todo el ancho; el resto (guías, herramientas) se lee en columna */
const WIDE = /^\/(ruta|repasar|palabras|perfil|guias|lecturas|caracteres|ajustes)?\/?$/;

export function AppShell() {
  const { lang, profile, content } = useActiveLanguage();
  const { pathname } = useLocation();
  // una vez por idioma cargado: retira las tarjetas de escuchar que sonarían ambiguas y las de cognados obvios
  useEffect(() => {
    if (lang && content) void retireListenCards(lang, content).then(() => retireCognateCards(lang, content));
  }, [lang, content]);
  const due = useDueCount(lang?.id, profile);

  return (
    <div className="min-h-[100dvh] lg:pl-60">
      <Sidebar lang={lang} profile={profile} due={due} />
      <div
        className={cn('pb-tabbar mx-auto max-w-lg lg:pt-4', WIDE.test(pathname) ? 'lg:max-w-[68rem] lg:px-4' : 'lg:max-w-2xl')}
      >
        <Outlet />
      </div>
      <nav
        aria-label="Principal"
        className="fixed inset-x-0 bottom-0 z-30 border-t lg:hidden border-line bg-[color-mix(in_oklab,var(--c-bg)_94%,transparent)] backdrop-blur-xl backdrop-saturate-150 supports-[not(backdrop-filter:blur(1px))]:bg-bg"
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
