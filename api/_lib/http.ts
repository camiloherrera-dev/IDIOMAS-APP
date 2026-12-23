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

/** lee el cuerpo contando bytes: al pasar el límite deja de leer, sin guardar el resto en memoria */
export async function readBytes(request: Request, maxBytes: number): Promise<Uint8Array<ArrayBuffer>> {
  const tooBig = () => new HttpError(413, 'Datos demasiado grandes.');
  if (Number(request.headers.get('content-length') ?? 0) > maxBytes) throw tooBig();
  if (!request.body) return new Uint8Array();
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel().catch(() => {});
      throw tooBig();
    }
    chunks.push(value);
  }
  const out = new Uint8Array(total);
  let at = 0;
  for (const c of chunks) {
    out.set(c, at);
    at += c.byteLength;
  }
  return out;
}

/** lee un cuerpo JSON con límite de tamaño (en bytes) */
export async function readJson(request: Request, maxBytes: number): Promise<Record<string, unknown>> {
  const text = new TextDecoder().decode(await readBytes(request, maxBytes));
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
