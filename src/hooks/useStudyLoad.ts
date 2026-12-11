import { useLiveQuery } from 'dexie-react-hooks';
import { studyLoad } from '@/core/srs/load';
import { db } from '@/db';

/** palabras nuevas de hoy y repasos atrasados de un idioma, para el aviso de carga de estudio */
export function useStudyLoad(langId: string | undefined) {
  return useLiveQuery(async () => {
    if (!langId) return undefined;
    const cards = await db.cards
      .where('langId')
      .equals(langId)
      .filter((c) => c.kind !== 'hand')
      .toArray();
    return studyLoad(cards);
  }, [langId]);
}
