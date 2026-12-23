import { useAccess } from '@/core/access';
import { isTrial } from '@/core/plan';

/** ¿versión de prueba? undefined mientras se lee el permiso guardado */
export function useTrial(): boolean | undefined {
  const { ready, full } = useAccess();
  return ready ? isTrial({ full }) : undefined;
}
