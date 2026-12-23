import { db, type LingoDB } from '@/db';
import type { IeltsAttempt } from './ielts';

const KEY = 'ielts:en:attempts';

export async function getIeltsAttempts(database: LingoDB = db): Promise<IeltsAttempt[]> {
  return ((await database.meta.get(KEY))?.value as IeltsAttempt[] | undefined) ?? [];
}

export async function addIeltsAttempt(a: IeltsAttempt, database: LingoDB = db) {
  const all = await getIeltsAttempts(database);
  await database.meta.put({ key: KEY, value: [...all, a].slice(-60) });
}
