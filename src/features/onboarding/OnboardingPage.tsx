import { hankoAsset, stampImages } from '@/components/hanko/SealStamp';
import { preloadAudio } from '@/core/audio';
import { warmLesson } from '@/core/audio/warm';
import { flattenLessons } from '@/core/lessons';
import { preloadImages } from '@/core/preload';
import { useContentStore } from '@/stores/content';
import { ArrowLeft, Check, Export, PlusSquare } from '@phosphor-icons/react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import { LangBadge } from '@/components/LangBadge';
import { PreparingTag } from '@/components/PreparingTag';
import { SekiLogo } from '@/components/brand/SekiLogo';
import { Button } from '@/components/ui/Button';
import { cn } from '@/components/ui/cn';
import { IconButton } from '@/components/ui/IconButton';
import { Segmented } from '@/components/ui/Segmented';
import { DEFAULT_PALETTE } from '@/core/palettes';
import { db, DEFAULT_PROFILE, requestPersistence, type ThemePref } from '@/db';
import { useApplyTheme } from '@/hooks/useTheme';
import { PaletteGrid } from '@/features/settings/PalettePicker';
import { useAccount } from '@/core/account/store';
import { useProfile } from '@/hooks/useProfile';
import { getLanguage, languages } from '@/languages';
import { isIOS, isStandalone } from '@/app/InstallBanner';
import { useScrollTop } from '@/hooks/useScrollTop';
import { PactStep } from './PactStep';

const GOALS = [
  { n: 1, label: 'Suave', detail: 'Unos 5 minutos al día' },
  { n: 3, label: 'Normal', detail: 'Unos 10–15 minutos al día' },
  { n: 5, label: 'Serio', detail: 'Unos 20–25 minutos al día' },
  { n: 8, label: 'Intenso', detail: '35 minutos o más' },
];

export function OnboardingPage() {
  const navigate = useNavigate();
  const accountsOn = useAccount((s) => s.status !== 'unavailable' && s.status !== 'loading');
  const existing = useProfile();
  const reduce = useReducedMotion();
  const showInstall = isIOS() && !isStandalone();
  const [step, setStep] = useState(0);
  useScrollTop(step);
  const [name, setName] = useState('');
  const [langs, setLangs] = useState<string[]>([]);
  const [goal, setGoal] = useState(3);
  const [palette, setPalette] = useState(DEFAULT_PALETTE);
  const [theme, setTheme] = useState<ThemePref>('light');
  // pasos: 0 nombre · 1 idiomas · 2 tema · 3 meta · (4 instalar en iPhone) · último, el pacto (se sella para entrar)
  const steps = showInstall ? 6 : 5;
  const pactStep = steps - 1;
  const firstLang = getLanguage(langs[0]) ?? languages[0];
  // la bienvenida se ve desde el principio con el tema que quedará (la identidad de Seki en claro, si no se cambia)
  useApplyTheme(theme, firstLang, palette);

  // mientras se responde la bienvenida se adelanta lo que viene: la animación del pacto, el curso elegido y,
  // desde el paso de la meta, los audios de la primera lección
  useEffect(() => {
    void preloadImages(stampImages(hankoAsset('imprint.webp')));
  }, []);
  const loadContent = useContentStore((s) => s.load);
  const picked = getLanguage(langs[0]);
  const entry = useContentStore((s) => (picked ? s.byLang[picked.id] : undefined));
  const content = entry?.status === 'ready' ? entry.content : undefined;
  useEffect(() => {
    if (step < 2 || !picked) return;
    void loadContent(picked.id);
    void preloadAudio(picked.locale);
  }, [step, picked, loadContent]);
  const almostThere = step >= 3;
  useEffect(() => {
    if (almostThere && picked && content) warmLesson(flattenLessons(content)[0]?.lesson, content, picked);
  }, [almostThere, picked, content]);

  const finish = async () => {
    await db.profile.put({
      ...DEFAULT_PROFILE,
      name: name.trim(),
      langs,
      activeLang: langs[0],
      dailyLessons: goal,
      palette,
      theme,
      onboarded: true,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
    void requestPersistence();
    navigate('/', { replace: true });
  };

  const next = () => step + 1 < steps && setStep(step + 1);
  const canNext = step === 1 ? langs.length > 0 : true;

  // al iniciar sesión en un dispositivo nuevo, el perfil llega de la cuenta: no hace falta la bienvenida
  if (existing?.onboarded) return <Navigate to="/" replace />;
  return (
    <div className="pt-safe pb-safe mx-auto flex min-h-[100dvh] max-w-lg flex-col px-5">
      <div className="flex h-12 items-center gap-3">
        {step > 0 ? (
          <IconButton label="Atrás" onClick={() => setStep(step - 1)} className="-ml-2">
            <ArrowLeft size={22} weight="bold" />
          </IconButton>
        ) : (
          <span className="w-9" />
        )}
        <div className="flex flex-1 gap-1.5" aria-label={`Paso ${step + 1} de ${steps}`} role="img">
          {Array.from({ length: steps }, (_, i) => (
            <span
              key={i}
              className={cn('h-1.5 flex-1 rounded-full transition-colors duration-300', i <= step ? 'bg-accent' : 'bg-line')}
            />
          ))}
        </div>
        <span className="w-9" />
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={step}
          className={cn('flex flex-1 flex-col', step === pactStep ? 'pt-4' : 'pt-10')}
          initial={reduce ? { opacity: 0 } : { opacity: 0, transform: 'translateX(20px)' }}
          animate={reduce ? { opacity: 1 } : { opacity: 1, transform: 'translateX(0px)' }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, transform: 'translateX(-12px)', transition: { duration: 0.12 } }}
          transition={{ duration: 0.26, ease: [0.23, 1, 0.32, 1] }}
        >
          {step === 0 && (
            <>
              <SekiLogo size={64} className="mb-8" />
              <h1 className="text-[2.5rem] leading-[1.05] font-bold tracking-tight text-balance">Aprende un poco cada día.</h1>
              <p className="mt-4 max-w-[34ch] text-lg text-ink-2">
                Lecciones cortas, repaso espaciado y práctica para escuchar, escribir y hablar. Funciona sin internet.
              </p>
              <label className="mt-10 flex flex-col gap-2">
                <span className="text-sm font-medium text-ink-2">¿Cómo te llamas? (opcional)</span>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="given-name"
                  enterKeyHint="next"
                  onKeyDown={(e) => e.key === 'Enter' && next()}
                  className="h-14 rounded-[var(--radius-control)] bg-surface px-4 text-lg text-ink outline-none hairline focus:shadow-[inset_0_0_0_2px_var(--c-accent)]"
                />
              </label>
              {accountsOn && (
                <Link to="/cuenta" className="mt-6 self-start text-sm font-semibold text-accent hover:underline">
                  ¿Ya tienes una cuenta? Inicia sesión para recuperar tu progreso
                </Link>
              )}
            </>
          )}

          {step === 1 && (
            <>
              <h1 className="text-[2rem] leading-tight font-bold tracking-tight">¿Qué quieres aprender?</h1>
              <p className="mt-2 text-ink-2">Puedes elegir varios y cambiar con un toque.</p>
              <div className="mt-8 grid gap-3">
                {languages.map((l) => {
                  const on = langs.includes(l.id);
                  return (
                    <button
                      key={l.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setLangs(on ? langs.filter((x) => x !== l.id) : [...langs, l.id])}
                      className={cn(
                        'pressable flex items-center gap-4 rounded-[var(--radius-card)] bg-surface p-4 text-left',
                        on ? 'shadow-[inset_0_0_0_2px_var(--c-ink)]' : 'hairline',
                      )}
                    >
                      <LangBadge lang={l} size="lg" />
                      <span className="flex-1">
                        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="text-lg font-bold">{l.name}</span>
                          <PreparingTag lang={l} />
                        </span>
                        <span lang={l.locale} className="block text-ink-3">
                          {l.nativeName} · {l.levels[0].name}
                        </span>
                      </span>
                      <span
                        className={cn(
                          'flex size-7 items-center justify-center rounded-full',
                          on ? 'bg-ink text-bg' : 'bg-sunken',
                        )}
                      >
                        {on && <Check size={16} weight="bold" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <h1 className="text-[2rem] leading-tight font-bold tracking-tight">Elige tu tema</h1>
              <p className="mt-2 text-ink-2">Colores para estudiar a gusto. Puedes cambiarlos cuando quieras en Ajustes.</p>
              <div className="mt-6">
                <Segmented<ThemePref>
                  label="Modo"
                  value={theme}
                  onChange={setTheme}
                  options={[
                    { value: 'system', label: 'Como el teléfono' },
                    { value: 'light', label: 'Claro' },
                    { value: 'dark', label: 'Oscuro' },
                  ]}
                />
              </div>
              <div className="mt-5 pb-2">
                <PaletteGrid value={palette} lang={firstLang} onChange={setPalette} />
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <h1 className="text-[2rem] leading-tight font-bold tracking-tight">Tu meta diaria</h1>
              <p className="mt-2 text-ink-2">
                Lecciones nuevas al día, más tu repaso. Lo importante es la constancia; puedes cambiarla luego.
              </p>
              <div className="mt-8 grid gap-2.5" role="radiogroup" aria-label="Meta diaria">
                {GOALS.map((g) => (
                  <button
                    key={g.n}
                    type="button"
                    role="radio"
                    aria-checked={goal === g.n}
                    onClick={() => setGoal(g.n)}
                    className={cn(
                      'pressable flex items-center justify-between rounded-[var(--radius-control)] bg-surface px-4 py-4 text-left',
                      goal === g.n ? 'shadow-[inset_0_0_0_2px_var(--c-ink)]' : 'hairline',
                    )}
                  >
                    <span>
                      <span className="block font-bold">{g.label}</span>
                      <span className="block text-sm text-ink-3">{g.detail}</span>
                    </span>
                    <span className="text-sm font-semibold text-ink-2 tabular-nums">
                      {g.n} {g.n === 1 ? 'lección' : 'lecciones'}
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}

          {step === pactStep && <PactStep onDone={() => void finish()} />}

          {step === 4 && step !== pactStep && (
            <>
              <h1 className="text-[2rem] leading-tight font-bold tracking-tight">Instálala en tu iPhone</h1>
              <p className="mt-2 text-ink-2">
                Así se abre a pantalla completa, funciona sin internet y Safari no borra tu progreso.
              </p>
              <ol className="mt-8 grid gap-3">
                <li className="card flex items-center gap-4 p-4">
                  <Export size={28} weight="bold" className="shrink-0 text-accent" />
                  <span>
                    Toca <strong>Compartir</strong> en la barra de Safari.
                  </span>
                </li>
                <li className="card flex items-center gap-4 p-4">
                  <PlusSquare size={28} weight="bold" className="shrink-0 text-accent" />
                  <span>
                    Elige <strong>Agregar a inicio</strong> y confirma.
                  </span>
                </li>
              </ol>
            </>
          )}
        </motion.div>
      </AnimatePresence>

      {step !== pactStep && (
        // en el paso del tema la lista de paletas es larga: el botón queda fijo abajo para no tener que bajar
        <div
          className={cn(
            'pt-6 pb-2',
            step === 2 &&
              'sticky bottom-0 z-10 -mx-5 bg-gradient-to-t from-bg from-80% to-transparent px-5 pt-8 pb-[max(0.75rem,env(safe-area-inset-bottom))]',
          )}
        >
          <Button size="lg" onClick={next} disabled={!canNext}>
            Continuar
          </Button>
        </div>
      )}
    </div>
  );
}
