import { ieltsExam, type IeltsExam } from '@/core/exams/ielts-schema';

/** los simulacros propios (src/languages/en/content/ielts/*.json), cargados cuando se piden */
const files = import.meta.glob('@/languages/en/content/ielts/*.json', { import: 'default' });

export async function listIeltsExams(): Promise<{ id: string; title: string }[]> {
  const out: { id: string; title: string }[] = [];
  for (const load of Object.values(files)) {
    const e = ieltsExam.parse(await load());
    out.push({ id: e.id, title: e.title });
  }
  return out.sort((a, b) => a.id.localeCompare(b.id));
}

export async function loadIeltsExam(id: string): Promise<IeltsExam | null> {
  for (const load of Object.values(files)) {
    const e = ieltsExam.parse(await load());
    if (e.id === id) return e;
  }
  return null;
}
