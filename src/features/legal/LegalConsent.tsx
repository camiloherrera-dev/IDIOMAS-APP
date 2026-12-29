import { useState } from 'react';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { Sheet } from '@/components/ui/Sheet';
import { signOut } from '@/core/account';
import { acceptLegal, useLegal } from '@/core/account/legal';

const link = 'font-semibold text-accent underline underline-offset-2';

/** el texto que se acepta, con los documentos a un toque */
export function ConsentText() {
  return (
    <>
      Acepto los{' '}
      <Link to="/legal/terminos" className={link}>
        Términos de uso
      </Link>{' '}
      y autorizo el tratamiento de mis datos según la{' '}
      <Link to="/legal/privacidad" className={link}>
        Política de privacidad
      </Link>
      . Soy mayor de edad, o lo autoriza mi madre, mi padre o mi representante.
    </>
  );
}

/** casilla del registro: nunca viene marcada */
export function ConsentCheckbox({ checked, onChange }: { checked: boolean; onChange: (on: boolean) => void }) {
  return (
    <label className="flex items-start gap-3 text-sm leading-relaxed text-ink-2">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 size-5 shrink-0 accent-[var(--c-accent)]"
      />
      <span>
        <ConsentText />
      </span>
    </label>
  );
}

/** para cuentas que aún no han aceptado la versión vigente: las que entran con Google y las anteriores a estos documentos */
export function LegalConsent() {
  const pending = useLegal((s) => s.pending);
  const [later, setLater] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <Sheet open={pending && !later} onClose={() => setLater(true)} title="Términos y privacidad">
      <div className="px-2 pb-2">
        <p className="leading-relaxed text-ink-2">
          Tu progreso se guarda en tu cuenta. Para seguir guardándolo necesitamos tu autorización.
        </p>
        <p className="mt-3 leading-relaxed text-ink-2">
          <ConsentText />
        </p>
        <div className="mt-5 grid gap-2.5">
          <Button
            size="lg"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              const ok = await acceptLegal();
              setBusy(false);
              if (!ok) toast.error('No se pudo guardar. Revisa tu conexión e inténtalo de nuevo.');
            }}
          >
            Aceptar y continuar
          </Button>
          <Button size="lg" variant="secondary" disabled={busy} onClick={() => void signOut(false)}>
            No acepto: cerrar sesión
          </Button>
        </div>
        <p className="mt-3 text-sm text-ink-3">
          Al cerrar sesión, tu progreso sigue en este dispositivo. Si prefieres borrar también la copia de la nube, cierra este
          aviso y hazlo en Tu cuenta.
        </p>
      </div>
    </Sheet>
  );
}
