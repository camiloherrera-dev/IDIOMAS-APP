import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { Sheet } from '@/components/ui/Sheet';
import { LEGAL_READY } from '@/core/legal';
import { redeemCode } from '@/core/access';
import { useAccount } from '@/core/account/store';
import { APP_URL, CONTACT_URL, DEMO_EDITION, initDemoFlag } from '@/core/plan';

/** hoja para pasar de la versión de prueba a la completa con un código */
export function UnlockSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const user = useAccount((s) => (s.status === 'signedIn' ? s.user : null));
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!user) return;
    setBusy(true);
    const r = await redeemCode(user.id, code);
    setBusy(false);
    if (!r.ok) return setError(r.error);
    initDemoFlag('?demo=0');
    toast.success('Versión completa desbloqueada');
    setCode('');
    onClose();
  }

  return (
    <Sheet open={open} onClose={onClose} title="Versión completa">
      <form
        className="px-5 pt-1 pb-5"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <p className="text-[0.95rem] leading-relaxed text-ink-2">
          Con la versión completa se abren todos los niveles, los simulacros de examen, el ascenso de rango, la escritura a mano y
          las tarjetas de escuchar y escribir, sin tope de lecciones al día.
        </p>
        {user ? (
          <>
            <label htmlFor="unlock-code" className="mt-4 block text-sm font-semibold">
              Código
            </label>
            <input
              id="unlock-code"
              value={code}
              onChange={(e) => {
                setCode(e.target.value);
                setError(null);
              }}
              autoCapitalize="characters"
              autoCorrect="off"
              autoComplete="off"
              spellCheck={false}
              placeholder="XXXX-XXXX-XXXX-XXXX"
              aria-invalid={Boolean(error)}
              aria-describedby={error ? 'unlock-error' : undefined}
              className="mt-1.5 h-12 w-full rounded-[var(--radius-control)] bg-sunken px-4 font-mono text-base tracking-wider uppercase outline-none placeholder:text-ink-3 focus:shadow-[inset_0_0_0_2px_var(--c-accent)]"
            />
            {error && (
              <p id="unlock-error" role="alert" className="mt-1.5 text-sm font-medium text-bad">
                {error}
              </p>
            )}
            <Button type="submit" size="lg" className="mt-4" disabled={busy || code.trim().length < 12}>
              Desbloquear
            </Button>
          </>
        ) : DEMO_EDITION ? (
          <>
            <p className="mt-3 text-[0.95rem] leading-relaxed text-ink-2">
              Esta es la demo: solo trae el primer nivel de cada idioma. Los códigos se usan en la app completa, con tu cuenta.
            </p>
            {APP_URL && (
              <Button type="button" size="lg" className="mt-4" onClick={() => window.location.assign(APP_URL!)}>
                Abrir la app completa
              </Button>
            )}
          </>
        ) : (
          <>
            <p className="mt-3 text-[0.95rem] leading-relaxed text-ink-2">
              El código queda en tu cuenta y vale en todos tus dispositivos. Entra o crea una cuenta para usarlo.
            </p>
            <Button type="button" size="lg" className="mt-4" onClick={() => navigate('/cuenta')}>
              Ir a mi cuenta
            </Button>
          </>
        )}
        {CONTACT_URL && (
          <a
            href={CONTACT_URL}
            target="_blank"
            rel="noreferrer"
            className="mt-3 block text-center text-sm font-semibold text-accent"
          >
            No tengo código: pedir la versión completa
          </a>
        )}
        {LEGAL_READY && (
          <p className="mt-4 text-center text-xs text-ink-3">
            <Link to="/legal/terminos" className="underline underline-offset-2">
              Términos de uso
            </Link>
            {' · '}
            <Link to="/legal/reembolsos" className="underline underline-offset-2">
              Reembolsos: 5 días hábiles para arrepentirte
            </Link>
          </p>
        )}
      </form>
    </Sheet>
  );
}
