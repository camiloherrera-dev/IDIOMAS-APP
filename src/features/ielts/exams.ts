import { LOCKED_EDITION, LOCKED_LEVELS } from '@/core/access';
import { loadParts } from '@/core/access/parts';
import { ieltsExam, type IeltsExam } from '@/core/exams/ielts-schema';

/** los simulacros propios (src/languages/en/content/ielts/*.json), cargados cuando se piden */
const files: Record<string, () => Promise<unknown>> = import.meta.glob('@/languages/en/content/ielts/*.json', {
  import: 'default',
});

/** con los niveles cerrados no van en la app: llegan con el último nivel del inglés, a quien tiene permiso */
async function rawExams(): Promise<unknown[]> {
  const last = Object.keys(LOCKED_LEVELS.en ?? {}).at(-1);
  if (last && LOCKED_EDITION) return Object.values((await loadParts('en', [last])).get(last)?.ielts ?? {});
  return Promise.all(Object.values(files).map((load) => load()));
}

const allExams = async (): Promise<IeltsExam[]> => (await rawExams()).map((e) => ieltsExam.parse(e));

export async function listIeltsExams(): Promise<{ id: string; title: string }[]> {
  return (await allExams()).map(({ id, title }) => ({ id, title })).sort((a, b) => a.id.localeCompare(b.id));
}

export const loadIeltsExam = async (id: string): Promise<IeltsExam | null> => (await allExams()).find((e) => e.id === id) ?? null;
