import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { Sheet } from '@/components/ui/Sheet';
import { checkUnlockCode, CONTACT_URL } from '@/core/plan';
import { updateProfile } from '@/db';

/** hoja para pasar de la versión de prueba a la completa con un código */
export function UnlockSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [code, setCode] = useState('');
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    const ok = await checkUnlockCode(code);
    setBusy(false);
    if (!ok) return setError(true);
    await updateProfile({ plan: 'full' });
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
        <label htmlFor="unlock-code" className="mt-4 block text-sm font-semibold">
          Código
        </label>
        <input
          id="unlock-code"
          value={code}
          onChange={(e) => {
            setCode(e.target.value);
            setError(false);
          }}
          autoCapitalize="characters"
          autoCorrect="off"
          autoComplete="off"
          spellCheck={false}
          placeholder="XXXX-XXXX-XXXX-XXXX"
          aria-invalid={error}
          aria-describedby={error ? 'unlock-error' : undefined}
          className="mt-1.5 h-12 w-full rounded-[var(--radius-control)] bg-sunken px-4 font-mono text-base tracking-wider uppercase outline-none placeholder:text-ink-3 focus:shadow-[inset_0_0_0_2px_var(--c-accent)]"
        />
        {error && (
          <p id="unlock-error" role="alert" className="mt-1.5 text-sm font-medium text-bad">
            Ese código no es válido. Revísalo e inténtalo otra vez.
          </p>
        )}
        <Button type="submit" size="lg" className="mt-4" disabled={busy || code.trim().length < 12}>
          Desbloquear
        </Button>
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
      </form>
    </Sheet>
  );
}
