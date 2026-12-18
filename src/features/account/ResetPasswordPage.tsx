import { ArrowLeft } from '@phosphor-icons/react';
import { useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { resetPassword } from '@/core/account';
import { FormError, PasswordField } from './fields';

/** llega desde el enlace del correo: /restablecer?token=… (o ?error=INVALID_TOKEN si venció) */
export function ResetPasswordPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const invalid = !token || params.get('error') === 'INVALID_TOKEN';
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password !== repeat) return setError('Las dos contraseñas no coinciden.');
    setBusy(true);
    const r = await resetPassword(token, password);
    setBusy(false);
    if (!r.ok) return setError(r.error);
    toast.success('Contraseña cambiada', { description: 'Inicia sesión con la nueva.' });
    navigate('/cuenta', { replace: true });
  };

  return (
    <div className="pt-safe pb-safe mx-auto flex min-h-[100dvh] max-w-lg flex-col px-5">
      <div className="flex h-12 items-center">
        <IconButton label="Volver" onClick={() => navigate('/cuenta', { replace: true })} className="-ml-2">
          <ArrowLeft size={22} weight="bold" />
        </IconButton>
      </div>
      <h1 className="mt-6 text-[2rem] leading-tight font-bold tracking-tight">Contraseña nueva</h1>
      {invalid ? (
        <>
          <p className="mt-2 text-ink-2" role="alert">
            Este enlace venció o ya se usó. Los enlaces valen una hora y sirven una sola vez.
          </p>
          <Button size="lg" className="mt-6 w-full" onClick={() => navigate('/cuenta', { replace: true })}>
            Pedir otro enlace
          </Button>
        </>
      ) : (
        <form className="mt-6 flex flex-col gap-4" onSubmit={submit}>
          <p className="text-ink-2">Elige la contraseña nueva de tu cuenta. Al guardarla se cierran las demás sesiones.</p>
          <PasswordField
            label="Contraseña nueva"
            required
            minLength={8}
            maxLength={128}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
            hint="Mínimo 8 caracteres."
          />
          <PasswordField
            label="Repítela"
            required
            minLength={8}
            maxLength={128}
            value={repeat}
            onChange={(e) => setRepeat(e.target.value)}
            autoComplete="new-password"
          />
          <FormError>{error}</FormError>
          <Button size="lg" type="submit" disabled={busy}>
            {busy ? 'Guardando…' : 'Guardar contraseña'}
          </Button>
        </form>
      )}
    </div>
  );
}
