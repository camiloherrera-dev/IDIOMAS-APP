import { expect, it } from 'vitest';
import { exportData, importData } from '@/db/backup';
import { LingoDB } from '@/db';
import type { IeltsAttempt } from './ielts';
import { addIeltsAttempt, getIeltsAttempts } from './ielts-attempts';

it('los intentos del IELTS se guardan y sobreviven a un respaldo', async () => {
  const a = new LingoDB('ielts-a');
  const b = new LingoDB('ielts-b');
  const tries: IeltsAttempt[] = [
    { exam: 'e1', skill: 'reading', at: 1000, correct: 31, clean: true },
    { exam: 'e1', skill: 'listening', at: 2000, correct: 12, clean: false },
  ];
  for (const t of tries) await addIeltsAttempt(t, a);
  expect(await getIeltsAttempts(a)).toEqual(tries);
  await importData(await exportData(a), b);
  expect(await getIeltsAttempts(b)).toEqual(tries);
});
