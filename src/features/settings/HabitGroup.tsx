import { useLiveQuery } from 'dexie-react-hooks';
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { Switch } from '@/components/ui/Switch';
import { useAccount } from '@/core/account/store';
import { OPCIONES } from '@/core/opciones';
import { clearReminder, pushSupport, REMINDER_KEY, setReminder, testReminder, type ReminderState } from '@/core/reminders';
import { db, updateProfile, type Profile } from '@/db';

const R = OPCIONES.recordatorio;
const HOURS = Array.from({ length: R.ultimaHora - R.primeraHora + 1 }, (_, i) => R.primeraHora + i);
/** «8 p. m.», «12 m.» como se dice en Colombia */
const hourLabel = (h: number) => (h === 12 ? '12 m.' : `${h % 12 || 12} ${h < 12 ? 'a. m.' : 'p. m.'}`);

/** Ajustes: el recordatorio diario y el resumen de los domingos */
export function HabitGroup({ profile, trial }: { profile: Profile; trial: boolean }) {
  return (
    <>
      {R.activo && <Reminder trial={trial} />}
      {OPCIONES.semana.activo && (
        <Switch
          checked={profile.weekRecap ?? true}
          onChange={(weekRecap) => void updateProfile({ weekRecap })}
          label="Tu semana"
          description="El domingo, un resumen de lo que estudiaste. También está siempre en tu perfil."
        />
      )}
    </>
  );
}

function Reminder({ trial }: { trial: boolean }) {
  const status = useAccount((s) => s.status);
  const vapid = useAccount((s) => s.push);
  const state = useLiveQuery(async () => ((await db.meta.get(REMINDER_KEY))?.value as ReminderState | undefined) ?? null);
  const [busy, setBusy] = useState(false);
  const [denied, setDenied] = useState(false);

  // el servidor no tiene las claves (o no hay servidor): no se ofrece algo que no va a llegar
  if (trial || !vapid || status === 'loading' || status === 'unavailable' || state === undefined) return null;

  if (status !== 'signedIn')
    return (
      <Note title="Recordatorio diario">
        Para avisarte aunque la app esté cerrada hace falta una cuenta.{' '}
        <Link to="/cuenta" className="font-semibold text-accent underline underline-offset-2">
          Crear cuenta o entrar
        </Link>
      </Note>
    );

  const support = pushSupport();
  if (support === 'install')
    return (
      <Note title="Recordatorio diario">
        En iPhone los avisos solo llegan a la app instalada. En Safari toca Compartir → Agregar a inicio, abre Seki desde ese
        ícono y vuelve a esta pantalla.
      </Note>
    );
  if (support === 'unsupported')
    return (
      <Note title="Recordatorio diario">Este navegador no admite avisos. En iPhone hace falta iOS 16.4 o más reciente.</Note>
    );

  const run = async (job: () => Promise<void>) => {
    setBusy(true);
    try {
      await job();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo guardar el recordatorio.');
    } finally {
      setBusy(false);
    }
  };
  const save = (hour: number) =>
    run(async () => {
      const r = await setReminder(vapid, hour);
      setDenied(r === 'denied');
      if (r === 'on') toast.success(`Te avisamos cada día a las ${hourLabel(hour)}`);
    });
  const blocked = support === 'denied' || denied;

  return (
    <div>
      <Switch
        checked={Boolean(state) && !blocked}
        onChange={(on) => !busy && void (on ? save(state?.hour ?? R.horaPropuesta) : run(() => clearReminder()))}
        label="Recordatorio diario"
        description="Un aviso corto si ese día aún no has estudiado. Solo en este dispositivo."
      />
      {blocked && (
        <p role="status" className="px-4 pb-3.5 text-sm text-ink-2">
          Los avisos de Seki están bloqueados. Actívalos en los ajustes del teléfono o del navegador, en Notificaciones, y vuelve
          a intentarlo.
        </p>
      )}
      {state && !blocked && (
        <div className="flex flex-wrap items-center gap-3 px-4 pb-3.5">
          <label className="flex items-center gap-3">
            <span className="font-semibold">Hora</span>
            <select
              value={state.hour}
              disabled={busy}
              onChange={(e) => void save(Number(e.target.value))}
              className="h-11 rounded-[0.8rem] bg-sunken px-3 text-ink"
            >
              {HOURS.map((h) => (
                <option key={h} value={h}>
                  {hourLabel(h)}
                </option>
              ))}
            </select>
          </label>
          <Button
            size="sm"
            variant="secondary"
            className="h-11"
            disabled={busy}
            onClick={() => void run(async () => (await testReminder(), void toast.success('Aviso de prueba enviado')))}
          >
            Probar ahora
          </Button>
          <p className="w-full text-sm text-ink-3">
            Llega durante esa hora. Si pasan {R.pausaTrasDias} días sin estudiar, se pausa hasta que vuelvas.
          </p>
        </div>
      )}
    </div>
  );
}

function Note({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="px-4 py-3.5">
      <p className="font-semibold">{title}</p>
      <p className="text-sm text-ink-3">{children}</p>
    </div>
  );
}
