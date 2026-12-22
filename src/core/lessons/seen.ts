/**
 * Qué frases han salido ya en cada repaso de gramática, para que cada evaluación sea distinta: no se repite una
 * pregunta hasta agotar las de su punto. Vive en este dispositivo; si el navegador no deja guardar, se elige al azar.
 */
const key = (lessonId: string) => `hanko-repaso-${lessonId}`;

export function seenCounts(lessonId: string): Record<string, number> {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(key(lessonId)) ?? '{}');
    if (!raw || typeof raw !== 'object') return {};
    return Object.fromEntries(Object.entries(raw).filter((e): e is [string, number] => typeof e[1] === 'number'));
  } catch {
    return {};
  }
}

export function markSeen(lessonId: string, texts: string[]): void {
  const counts = seenCounts(lessonId);
  for (const t of texts) counts[t] = (counts[t] ?? 0) + 1;
  try {
    localStorage.setItem(key(lessonId), JSON.stringify(counts));
  } catch {
    /* sin almacenamiento: el siguiente repaso se elige al azar */
  }
}
