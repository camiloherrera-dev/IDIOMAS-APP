/**
 * Trabajo que sigue después de responder. Vercel mantiene viva la función hasta que termine la promesa.
 * Es lo mismo que hace `waitUntil` de @vercel/functions, sin sus 15 dependencias. En local la promesa sigue sola.
 */
interface RequestContext {
  get?: () => { waitUntil?: (p: Promise<unknown>) => void } | undefined;
}

export function waitUntil(promise: Promise<unknown>): void {
  const safe = promise.catch((err: unknown) => console.error('tarea en segundo plano:', err));
  const context = (globalThis as Record<symbol, RequestContext | undefined>)[Symbol.for('@vercel/request-context')];
  context?.get?.()?.waitUntil?.(safe);
}
