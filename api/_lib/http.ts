/** utilidades HTTP comunes a las funciones */
export const json = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers },
  });

export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

/** lee un cuerpo JSON con límite de tamaño */
export async function readJson(request: Request, maxBytes: number): Promise<Record<string, unknown>> {
  const text = await request.text();
  if (text.length > maxBytes) throw new HttpError(413, 'Datos demasiado grandes.');
  try {
    const body = JSON.parse(text);
    if (body && typeof body === 'object' && !Array.isArray(body)) return body;
  } catch {
    /* sigue abajo */
  }
  throw new HttpError(400, 'Datos inválidos.');
}

/** convierte cualquier error en una respuesta JSON sin filtrar detalles internos */
export function fail(err: unknown): Response {
  if (err instanceof HttpError) return json(err.status, { error: err.message });
  console.error(err);
  return json(500, { error: 'Error del servidor.' });
}

/**
 * Defensa contra CSRF en escrituras: el navegador siempre manda `Origin` en POST/DELETE,
 * así que una petición sin `Origin` solo se acepta si `Sec-Fetch-Site` dice que es del mismo sitio.
 * `extra` permite otros orígenes explícitos (ALLOWED_ORIGINS).
 */
export function sameOrigin(request: Request, extra: string[] = allowedOrigins()): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return request.headers.get('sec-fetch-site') === 'same-origin';
  try {
    const host = new URL(origin).host;
    if (host === new URL(request.url).host || host === request.headers.get('host')) return true;
    return extra.includes(new URL(origin).origin);
  } catch {
    return false;
  }
}

/** orígenes adicionales permitidos (ALLOWED_ORIGINS, separados por coma; nunca "*") */
export function allowedOrigins(env: Record<string, string | undefined> = process.env): string[] {
  return (env.ALLOWED_ORIGINS ?? '')
    .split(',')
    .map((s) => s.trim().replace(/\/$/, ''))
    .filter((s) => s && s !== '*');
}
