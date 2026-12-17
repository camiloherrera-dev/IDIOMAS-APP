import { isTrial } from '@/core/plan';
import { useProfile } from './useProfile';

/** ¿versión de prueba? undefined mientras carga el perfil */
export function useTrial(): boolean | undefined {
  const profile = useProfile();
  return profile ? isTrial(profile) : undefined;
}
