import { effectiveCardKinds } from '@/core/plan';
import { useTrial } from '@/hooks/useTrial';
import { TrialCard } from '@/features/trial/TrialCard';
import { ArrowLeft, DownloadSimple, ShieldCheck, Trash, UploadSimple, Warning } from '@phosphor-icons/react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { LangBadge } from '@/components/LangBadge';
import { Button } from '@/components/ui/Button';
import { cn } from '@/components/ui/cn';
import { IconButton } from '@/components/ui/IconButton';
import { Segmented } from '@/components/ui/Segmented';
import { Sheet } from '@/components/ui/Sheet';
import { ScreenSkeleton } from '@/components/ui/Skeleton';
import { Switch } from '@/components/ui/Switch';
import { hasVoiceFor, speak, ttsSupported } from '@/core/audio';
import { requestPersistence, updateProfile, type CardKind } from '@/db';
import { downloadBackup, importData, MAX_BACKUP_BYTES, wipeData } from '@/db/backup';
import { disableSync, useSyncStore } from '@/db/sync';
import { useAccount } from '@/core/account/store';
import { useProfile } from '@/hooks/useProfile';
import { getLanguage, languages } from '@/languages';
import { AccountRow } from './AccountRow';
import { DEFAULT_EXTRA_PER_DAY } from '@/core/srs';
import { DEFAULT_HAND_PER_DAY } from '@/core/handwriting';
import { OPCIONES } from '@/core/opciones';
import { HabitGroup } from './HabitGroup';
import { PalettePicker } from './PalettePicker';
import { SyncSection } from './SyncSection';
import { applyTheme, themeChoice, type ThemeChoice } from './theme';

const VOICE_SAMPLES: Record<string, string> = {
  pt: 'Olá, tudo bem? Muito prazer.',
  zh: '你好，很高兴认识你。',
  de: 'Hallo, wie geht es dir? Freut mich.',
  fr: 'Bonjour, comment ça va ? Enchanté.',
};

/** por defecto, seis semanas desde hoy */
function defaultGoalDate(): string {
  const d = new Date(Date.now() + 42 * 86_400_000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title}>
      <h2 className="mb-2 px-1 text-sm font-semibold text-ink-3">{title}</h2>
      <div className="card divide-y divide-line overflow-hidden">{children}</div>
    </section>
  );
}

export function SettingsPage() {
  const profile = useProfile();
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const [confirmWipe, setConfirmWipe] = useState(false);
  const [name, setName] = useState<string | null>(null);
  const accountStatus = useAccount((s) => s.status);
  const trial = useTrial() ?? false;
  const legacyCode = useSyncStore((s) => s.code);

  useEffect(() => {
    void navigator.storage
      ?.persisted?.()
      .then(setPersisted)
      .catch(() => setPersisted(null));
  }, []);

  if (!profile) return <ScreenSkeleton />;
  const lang = getLanguage(profile.activeLang) ?? languages[0];
  const kinds: CardKind[] = effectiveCardKinds(profile.cardKinds, trial);
  const goal = profile.goals?.[lang.id];

  return (
    <div>
      <header className="pt-safe flex items-center gap-1 px-3 pb-1 lg:hidden">
        <IconButton label="Volver" onClick={() => navigate(-1)}>
          <ArrowLeft size={22} weight="bold" />
        </IconButton>
      </header>
      {/* en escritorio los grupos se reparten en dos columnas */}
      <div className="flex flex-col gap-7 px-5 pb-6 lg:block lg:columns-2 lg:gap-x-6 lg:[&>section]:mb-7 lg:[&>section]:break-inside-avoid">
        <h1 className="text-[2rem] leading-tight font-bold tracking-tight lg:mb-6 lg:pt-3 lg:[column-span:all]">Ajustes</h1>

        {trial && (
          <Group title="Tu versión">
            <TrialCard firstLevel={lang.levels[0]?.name} />
          </Group>
        )}

        <Group title="Tú">
          <label className="flex flex-col gap-1.5 px-4 py-3.5">
            <span className="font-semibold">Nombre</span>
            <input
              value={name ?? profile.name}
              onChange={(e) => setName(e.target.value)}
              onBlur={() => name !== null && void updateProfile({ name: name.trim() })}
              placeholder="Cómo quieres que te salude"
              className="h-11 rounded-[0.8rem] bg-sunken px-3 text-ink outline-none placeholder:text-ink-3 focus:shadow-[inset_0_0_0_2px_var(--c-accent)]"
            />
          </label>
          <div className="px-4 py-3.5">
            <p className="mb-2 font-semibold">Tema</p>
            <Segmented<ThemeChoice>
              label="Tema"
              value={themeChoice(profile)}
              onChange={(choice) => void updateProfile(applyTheme(choice, profile))}
              options={[
                { value: 'system', label: 'Sistema' },
                { value: 'light', label: 'Claro' },
                { value: 'dark', label: 'Oscuro' },
                { value: 'forest', label: 'Bosque' },
              ]}
            />
          </div>
          <PalettePicker value={profile.palette} lang={lang} />
        </Group>

        <Group title="Estudio">
          <div className="px-4 py-3.5">
            <p className="font-semibold">Lecciones al día</p>
            <p className="mb-2 text-sm text-ink-3">
              La meta de hoy es hacer estas lecciones y dejar el repaso al día. «Auto» usa las que pide tu meta de nivel.
            </p>
            <Segmented
              label="Lecciones al día"
              value={String(profile.dailyLessons ?? 0)}
              onChange={(v) => void updateProfile({ dailyLessons: Number(v) })}
              options={[
                { value: '0', label: 'Auto' },
                { value: '3', label: '3' },
                { value: '5', label: '5' },
                { value: '8', label: '8' },
                { value: '10', label: '10' },
              ]}
            />
          </div>
          <Switch
            checked={profile.immersion ?? false}
            onChange={(immersion) => void updateProfile({ immersion })}
            label={`Interfaz en ${lang.name.toLowerCase()}`}
            description={
              lang.id === 'zh'
                ? 'Botones, menús y metas en chino. Pasa el mouse o mantén presionado cualquier texto para ver el pinyin y el español.'
                : 'Botones, menús y metas en el idioma que estudias. Pasa el mouse o mantén presionado un texto para verlo en español.'
            }
          />
          <Switch
            checked={profile.nextDayNew ?? true}
            onChange={(nextDayNew) => void updateProfile({ nextDayNew })}
            label="Repasar las palabras al día siguiente"
            description="Las palabras de cada lección salen todas en el repaso desde la medianoche, sin límite diario."
          />
          {profile.nextDayNew === false && (
            <div className="px-4 py-3.5">
              <p className="font-semibold">Palabras nuevas por día</p>
              <p className="mb-2 text-sm text-ink-3">Cuántas tarjetas nuevas entran al repaso diario.</p>
              <Segmented
                label="Palabras nuevas por día"
                value={String(profile.newPerDay)}
                onChange={(v) => void updateProfile({ newPerDay: Number(v) })}
                options={['5', '8', '12', '16', '20'].map((v) => ({ value: v, label: v }))}
              />
            </div>
          )}
          <div className="px-4 py-3.5">
            <p className="font-semibold">Escucha y escritura nuevas por día</p>
            <p className="mb-2 text-sm text-ink-3">
              Cuántas tarjetas de escucha y de escritura entran al repaso cada día. Si se acumulan muchas en espera, súbelo.
            </p>
            <Segmented
              label="Escucha y escritura nuevas por día"
              value={String(profile.extraPerDay ?? DEFAULT_EXTRA_PER_DAY)}
              onChange={(v) => void updateProfile({ extraPerDay: Number(v) })}
              options={['8', '15', '25', '40'].map((v) => ({ value: v, label: v }))}
            />
          </div>
          {lang.id === 'zh' && (
            <div className="px-4 py-3.5">
              <p className="font-semibold">Escribir a mano: caracteres nuevos por día</p>
              <p className="mb-2 text-sm text-ink-3">
                De la lista oficial de escritura del HSK (400 hasta HSK 4, 550 con HSK 5). Van en su propia sesión, fuera del tope
                de repasos.
              </p>
              <Segmented
                label="Caracteres a mano nuevos por día"
                value={String(profile.handPerDay ?? DEFAULT_HAND_PER_DAY)}
                onChange={(v) => void updateProfile({ handPerDay: Number(v) })}
                options={[
                  { value: '0', label: 'Apagado' },
                  { value: '5', label: '5' },
                  { value: '10', label: '10' },
                  { value: '15', label: '15' },
                ]}
              />
            </div>
          )}
          <div className="px-4 py-3.5">
            <p className="font-semibold">Tope de repasos por día</p>
            <Segmented
              className="mt-2"
              label="Tope de repasos"
              value={String(profile.reviewCap)}
              onChange={(v) => void updateProfile({ reviewCap: Number(v) })}
              options={['50', '100', '200', '300'].map((v) => ({ value: v, label: v }))}
            />
          </div>
          <Switch
            checked={profile.showPinyin ?? true}
            onChange={(showPinyin) => void updateProfile({ showPinyin })}
            label="Mostrar pinyin en frases y lecturas"
            description="Aparece en HSK 1 y 2. Apagado, lees solo caracteres, como en el examen desde HSK 3; en las lecturas puedes tocar cualquier palabra para verla."
          />
          <Switch
            checked={profile.hideReading}
            onChange={(hideReading) => void updateProfile({ hideReading })}
            label="Ocultar la lectura en el repaso"
            description="En chino el frente de la tarjeta ya muestra solo el hanzi; el pinyin va en el reverso."
          />
        </Group>

        {(OPCIONES.recordatorio.activo || OPCIONES.semana.activo) && (
          <Group title="Hábito">
            <HabitGroup profile={profile} trial={trial} />
          </Group>
        )}

        <Group title="Tarjetas de repaso">
          {trial && (
            <p className="px-4 py-3 text-sm text-ink-2">Las tarjetas de escucha y de escritura llegan con la versión completa.</p>
          )}
          <Switch
            checked={kinds.includes('listen')}
            onChange={(on) =>
              !trial && void updateProfile({ cardKinds: on ? [...kinds, 'listen'] : kinds.filter((k) => k !== 'listen') })
            }
            label="Tarjetas de escucha"
            description="Oyes la palabra sin verla y recuerdas qué significa."
          />
          <Switch
            checked={kinds.includes('produce')}
            onChange={(on) =>
              !trial && void updateProfile({ cardKinds: on ? [...kinds, 'produce'] : kinds.filter((k) => k !== 'produce') })
            }
            label="Tarjetas de escritura"
            description="Ves el significado y escribes la palabra. Cuesta más y fija más."
          />
          <div className="px-4 py-3.5">
            <p className="font-semibold">Retención deseada</p>
            <p className="mb-2 text-sm text-ink-3">
              Qué tanto quieres recordar al repasar. Más alto son más repasos al día; 90 % es el equilibrio habitual.
            </p>
            <Segmented
              label="Retención deseada"
              value={String(Math.round((profile.retention ?? 0.9) * 100))}
              onChange={(v) => void updateProfile({ retention: Number(v) / 100 })}
              options={['85', '90', '93'].map((v) => ({ value: v, label: `${v} %` }))}
            />
          </div>
          <p className="px-4 py-3 text-sm text-ink-3">
            Las tarjetas de escucha y de escritura nacen solas cuando ya reconoces la palabra. De cada palabra sale como mucho una
            tarjeta al día.
          </p>
        </Group>

        {lang.levels.length > 1 && (
          <Group title={`Meta de ${lang.name.toLowerCase()}`}>
            <div className="px-4 py-3.5">
              <p className="font-semibold">Terminar el nivel</p>
              <Segmented
                className="mt-2"
                label="Nivel meta"
                value={goal?.level ?? ''}
                onChange={(level) =>
                  void updateProfile({ goals: { ...profile.goals, [lang.id]: { level, date: goal?.date ?? defaultGoalDate() } } })
                }
                options={lang.levels.map((l) => ({ value: l.id, label: l.name }))}
              />
            </div>
            <label className="flex items-center justify-between gap-4 px-4 py-3.5">
              <span className="font-semibold">Antes del</span>
              <input
                type="date"
                value={goal?.date ?? ''}
                disabled={!goal}
                onChange={(e) =>
                  goal &&
                  e.target.value &&
                  void updateProfile({ goals: { ...profile.goals, [lang.id]: { ...goal, date: e.target.value } } })
                }
                className="rounded-[0.7rem] bg-sunken px-3 py-2 text-ink disabled:text-ink-3"
              />
            </label>
            {goal && (
              <div className="px-4 py-3">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    const goals = { ...profile.goals };
                    delete goals[lang.id];
                    void updateProfile({ goals });
                  }}
                >
                  Quitar la meta
                </Button>
              </div>
            )}
          </Group>
        )}

        <Group title="Audio">
          <div className="px-4 py-3.5">
            <div className="flex items-center justify-between">
              <label htmlFor="rate" className="font-semibold">
                Velocidad de la voz
              </label>
              <span className="text-sm font-semibold text-ink-2 tabular-nums">{profile.voiceRate.toFixed(2)}×</span>
            </div>
            <input
              id="rate"
              type="range"
              min={0.5}
              max={1.2}
              step={0.05}
              value={profile.voiceRate}
              onChange={(e) => void updateProfile({ voiceRate: Number(e.target.value) })}
              className="mt-3 w-full accent-[var(--c-accent)]"
            />
            <Button
              size="sm"
              variant="secondary"
              className="mt-3"
              disabled={!ttsSupported()}
              onClick={() =>
                speak(VOICE_SAMPLES[lang.id] ?? 'Olá, tudo bem? Muito prazer.', lang.locale, {
                  rate: profile.voiceRate,
                })
              }
            >
              Probar voz
            </Button>
            {ttsSupported() && !hasVoiceFor(lang.locale) && (
              <p className="mt-3 flex gap-2 text-sm text-ink-2">
                <Warning size={18} weight="fill" className="shrink-0 text-warn" />
                Este dispositivo no tiene voz para {lang.name.toLowerCase()}. En iPhone: Ajustes, Accesibilidad, Contenido leído,
                Voces.
              </p>
            )}
          </div>
          <Switch
            checked={profile.sounds}
            onChange={(sounds) => void updateProfile({ sounds })}
            label="Sonidos de acierto y error"
          />
        </Group>

        <Group title="Idiomas">
          {languages.map((l) => {
            const active = profile.langs.includes(l.id);
            return (
              <div key={l.id} className="flex items-center gap-3 px-4 py-3">
                <LangBadge lang={l} />
                <span className="flex-1 font-semibold">{l.name}</span>
                <button
                  type="button"
                  disabled={active && profile.langs.length === 1}
                  onClick={() => {
                    const langs = active ? profile.langs.filter((x) => x !== l.id) : [...profile.langs, l.id];
                    void updateProfile({ langs, activeLang: langs.includes(profile.activeLang) ? profile.activeLang : langs[0] });
                  }}
                  className={cn(
                    'pressable h-9 rounded-full px-4 text-sm font-semibold disabled:opacity-50',
                    active ? 'bg-sunken text-ink-2' : 'bg-accent-soft text-accent',
                  )}
                >
                  {active ? 'Quitar' : 'Añadir'}
                </button>
              </div>
            );
          })}
        </Group>

        <Group title="Cuenta y nube">
          <AccountRow />
          {(accountStatus !== 'signedIn' || legacyCode) && <SyncSection />}
        </Group>

        <Group title="Tus datos">
          <div className="flex items-start gap-3 px-4 py-3.5">
            <ShieldCheck size={22} weight="fill" className={persisted ? 'text-ok' : 'text-ink-3'} />
            <div className="flex-1">
              <p className="font-semibold">{persisted ? 'Almacenamiento protegido' : 'Almacenamiento sin proteger'}</p>
              <p className="text-sm text-ink-3">
                Tu progreso vive en este dispositivo. Safari puede borrarlo si no usas la app; instalarla, activar la nube o
                exportar copias lo evita.
              </p>
              {!persisted && (
                <Button
                  size="sm"
                  variant="secondary"
                  className="mt-2"
                  onClick={async () => {
                    const ok = await requestPersistence();
                    setPersisted(ok);
                    toast(ok ? 'Almacenamiento protegido' : 'El navegador no lo permitió. Instala la app y vuelve a intentarlo.');
                  }}
                >
                  Proteger
                </Button>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => void downloadBackup().then(() => toast.success('Copia descargada'))}
            className="flex w-full items-center gap-3 px-4 py-3.5 text-left hover:bg-sunken"
          >
            <DownloadSimple size={22} weight="bold" className="text-accent" />
            <span className="flex-1 font-semibold">Exportar progreso (JSON)</span>
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex w-full items-center gap-3 px-4 py-3.5 text-left hover:bg-sunken"
          >
            <UploadSimple size={22} weight="bold" className="text-accent" />
            <span className="flex-1">
              <span className="block font-semibold">Importar progreso</span>
              <span className="block text-sm text-ink-3">Reemplaza todos los datos de este dispositivo.</span>
            </span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (!file) return;
              try {
                if (file.size > MAX_BACKUP_BYTES) throw new Error('El archivo es demasiado grande para ser un respaldo de Seki.');
                const { cards } = await importData(JSON.parse(await file.text()));
                toast.success(`Progreso importado: ${cards} tarjetas`);
              } catch (err) {
                toast.error(err instanceof Error ? err.message : 'No se pudo importar el archivo.');
              }
            }}
          />
          <button
            type="button"
            onClick={() => setConfirmWipe(true)}
            className="flex w-full items-center gap-3 px-4 py-3.5 text-left text-bad hover:bg-bad-soft"
          >
            <Trash size={22} weight="bold" />
            <span className="flex-1 font-semibold">Borrar todos los datos</span>
          </button>
        </Group>
      </div>

      <Sheet open={confirmWipe} onClose={() => setConfirmWipe(false)} title="¿Borrar todo?">
        <p className="px-2 pb-5 text-ink-2">
          Se eliminan tu progreso, tu mazo, tus palabras y tus estadísticas en este dispositivo. No se puede deshacer. Exporta una
          copia antes si la quieres conservar. Si tienes cuenta, se cierra la sesión aquí y tu cuenta conserva todo.
        </p>
        <div className="grid gap-2.5 pb-2">
          <Button size="lg" variant="secondary" onClick={() => setConfirmWipe(false)}>
            Cancelar
          </Button>
          <Button
            size="lg"
            variant="bad"
            onClick={async () => {
              if (accountStatus === 'signedIn' || accountStatus === 'conflict')
                await (await import('@/core/account')).signOut(true);
              else await wipeData();
              disableSync();
              setConfirmWipe(false);
              navigate('/bienvenida', { replace: true });
            }}
          >
            Borrar todo
          </Button>
        </div>
      </Sheet>
    </div>
  );
}
