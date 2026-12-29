import { useEffect } from 'react';
import { useNavigate } from 'react-router';
import { useAccount } from '@/core/account/store';
import { pendingWeek } from '@/core/gamification/week';
import type { Profile } from '@/db';
import { useAccountSync } from '@/db/sync/account';
import { useClassUp } from '@/stores/classUp';

/**
 * Abre «Tu semana» cuando toca. Solo se usa en Hoy: así nunca aparece en medio de una lección.
 * Espera a que termine de sincronizar, por si ya se vio en otro dispositivo, y a que se cierre la subida de clase.
 */
export function useWeekPrompt(profile: Profile | undefined) {
  const navigate = useNavigate();
  const waiting = useAccount((s) => s.status === 'loading' || s.status === 'conflict');
  const syncing = useAccountSync((s) => s.state === 'syncing' && s.lastSyncAt === null);
  const classUp = useClassUp((s) => s.pending !== null);
  const ready = Boolean(profile?.onboarded) && profile?.weekRecap !== false && !waiting && !syncing && !classUp;

  useEffect(() => {
    if (!ready) return;
    let alive = true;
    const check = () => {
      if (document.visibilityState !== 'visible') return;
      void pendingWeek().then(
        (monday) => alive && monday && navigate(`/semana?de=${monday}`),
        () => undefined,
      );
    };
    check();
    // la app instalada puede llevar horas abierta: se mira de nuevo al volver a ella
    document.addEventListener('visibilitychange', check);
    return () => {
      alive = false;
      document.removeEventListener('visibilitychange', check);
    };
  }, [ready, navigate]);
}
