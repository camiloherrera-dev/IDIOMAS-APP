import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it } from 'vitest';
import { LingoDB } from '@/db';
import { wipeData } from '@/db/backup';
import type { Lesson } from '../types';
import type { SessionItem } from './index';
import { clearPaused, loadPaused, PAUSED_DAYS, savePaused, type SessionProgress } from './paused';

const lesson = { id: 'xx-1', title: 'Prueba', kind: 'vocab', vocab: ['a'] } as unknown as Lesson;
const items = [{ kind: 'section', key: 's', step: '', title: '', body: '' }] as SessionItem[];
const at = (pos: number, i = 0): SessionProgress => ({
  queue: [
    { i, retry: false },
    { i, retry: true },
  ],
  pos,
  done: [],
  firstTry: [['s', false]],
  xp: 5,
  answered: 1,
  correctFirstTry: 0,
  combo: 0,
  bestCombo: 0,
  ms: 1000,
});

let n = 0;
let db = new LingoDB('paused-0');
afterEach(() => {
  db = new LingoDB(`paused-${++n}`);
});

describe('lección a medias', () => {
  it('se guarda, se recupera igual y se borra', async () => {
    await savePaused(db, lesson, items, at(1));
    expect(await loadPaused(db, lesson)).toMatchObject({ items, progress: at(1) });
    await clearPaused(db, lesson.id);
    expect(await loadPaused(db, lesson)).toBeNull();
  });

  it('no se ofrece si el curso cambió la lección, si es muy vieja o si está dañada', async () => {
    await savePaused(db, lesson, items, at(1));
    expect(await loadPaused(db, { ...lesson, vocab: ['a', 'b'] })).toBeNull();
    await savePaused(db, lesson, items, at(1));
    expect(await loadPaused(db, lesson, Date.now() + (PAUSED_DAYS + 1) * 86_400_000)).toBeNull();
    await savePaused(db, lesson, items, at(1, 7));
    expect(await loadPaused(db, lesson)).toBeNull();
  });

  it('se va al borrar el progreso, sin tocar los demás datos del dispositivo', async () => {
    await db.meta.put({ key: 'deviceId', value: 'abc' });
    await savePaused(db, lesson, items, at(2));
    await wipeData(db);
    expect(await loadPaused(db, lesson)).toBeNull();
    expect((await db.meta.get('deviceId'))?.value).toBe('abc');
  });
});
