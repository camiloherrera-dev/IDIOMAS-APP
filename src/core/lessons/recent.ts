/**
 * Frases que salieron en las últimas sesiones de un repaso, para no repetirlas enseguida.
 * Solo vive en este dispositivo: si se pierde, el repaso vuelve a elegir al azar.
 */
const KEY = 'hanko-repaso:';
const SESSIONS = 3;

function read(lessonId: string): string[][] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(KEY + lessonId) ?? '[]');
    return Array.isArray(v) ? (v.filter(Array.isArray) as string[][]) : [];
  } catch {
    return [];
  }
}

export function recentSentences(lessonId: string): Set<string> {
  return new Set(read(lessonId).flat());
}

export function rememberSentences(lessonId: string, texts: string[]) {
  try {
    localStorage.setItem(KEY + lessonId, JSON.stringify([...read(lessonId), texts].slice(-SESSIONS)));
  } catch {
    // sin almacenamiento disponible no pasa nada
  }
}
