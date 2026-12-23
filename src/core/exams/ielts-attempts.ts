import { db, type LingoDB } from '@/db';
import type { IeltsAttempt } from './ielts';

/**
 * Un intento por fila en `achievements` (`ielts:en:<examen>:<parte>:<momento>`): así se sincroniza con la cuenta y
 * entra en el respaldo. `score` son los aciertos y `count` vale 1 si el intento fue limpio.
 */
const PREFIX = 'ielts:en:';

export async function getIeltsAttempts(database: LingoDB = db): Promise<IeltsAttempt[]> {
  const rows = await database.achievements.where('id').startsWith(PREFIX).toArray();
  return rows
    .map((r) => {
      const [exam, skill] = r.id.slice(PREFIX.length).split(':');
      return { exam, skill: skill as IeltsAttempt['skill'], at: r.unlockedAt, correct: r.score ?? 0, clean: r.count === 1 };
    })
    .sort((a, b) => a.at - b.at);
}

export async function addIeltsAttempt(a: IeltsAttempt, database: LingoDB = db) {
  await database.achievements.put({
    id: `${PREFIX}${a.exam}:${a.skill}:${a.at}`,
    unlockedAt: a.at,
    score: a.correct,
    count: a.clean ? 1 : 0,
  });
}
