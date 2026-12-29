import { create } from 'zustand';
import { LEGAL_READY, LEGAL_VERSION } from '@/core/legal';

/** ¿falta que esta cuenta acepte la versión vigente de los documentos? */
export const useLegal = create<{ pending: boolean }>(() => ({ pending: false }));

const URL_ = `${import.meta.env.BASE_URL}api/legal`;

/** guarda en el servidor que la cuenta aceptó la versión vigente (la ley pide conservar la prueba) */
export async function acceptLegal(): Promise<boolean> {
  if (!LEGAL_READY) return true;
  try {
    const res = await fetch(URL_, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ version: LEGAL_VERSION }),
    });
    if (res.ok) useLegal.setState({ pending: false });
    return res.ok;
  } catch {
    return false;
  }
}

/** al entrar: pregunta al servidor. Sin red o si falla no molesta; se vuelve a mirar la próxima vez */
export async function checkLegal(): Promise<void> {
  if (!LEGAL_READY) return;
  try {
    const res = await fetch(URL_, { credentials: 'same-origin' });
    if (!res.ok) return;
    const { version } = (await res.json()) as { version: string | null };
    useLegal.setState({ pending: version !== LEGAL_VERSION });
  } catch {
    /* sin conexión */
  }
}

export const clearLegal = () => useLegal.setState({ pending: false });
