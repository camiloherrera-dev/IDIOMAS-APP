/**
 * Cuentas con Better Auth. Usuarios y sesiones viven en la misma base de Neon que el progreso.
 *
 * Variables de entorno:
 *   DATABASE_URL          cadena de conexión de Neon (la pone Vercel al crear la base en Storage)
 *   BETTER_AUTH_SECRET    32 caracteres aleatorios o más (firma las sesiones)
 *   BETTER_AUTH_URL       opcional: URL pública de la app (por defecto, la de producción de Vercel)
 *   GOOGLE_CLIENT_ID      opcional: activa "Continuar con Google"
 *   GOOGLE_CLIENT_SECRET  opcional
 *   ALLOWED_ORIGINS       opcional: otros orígenes permitidos, separados por coma
 *   SMTP_USER, SMTP_PASS  opcional: correo para recuperar la contraseña (ver mail.ts)
 */
import { betterAuth, type BetterAuthOptions } from 'better-auth';
import { asDb, getPool } from './db.js';
import { waitUntil } from './background.js';
import { hit, RULES } from './limits.js';
import { mailEnabled, sendPasswordReset } from './mail.js';

const env = (name: string) => process.env[name]?.trim() || undefined;

export const googleEnabled = () => Boolean(env('GOOGLE_CLIENT_ID') && env('GOOGLE_CLIENT_SECRET'));
export const accountsEnabled = () => Boolean(env('DATABASE_URL') && env('BETTER_AUTH_SECRET'));

/** hosts de Vercel que llegan como variables de sistema (producción, rama y despliegue) */
function vercelHosts(): string[] {
  return [env('VERCEL_PROJECT_PRODUCTION_URL'), env('VERCEL_BRANCH_URL'), env('VERCEL_URL')].filter((h): h is string =>
    Boolean(h),
  );
}

/** el nombre y la foto son texto libre: se acotan para que no sirvan para guardar otra cosa */
export function cleanUser<T extends { name?: unknown; image?: unknown }>(user: T): T {
  const out = { ...user };
  if (typeof out.name === 'string')
    out.name = out.name
      .replace(/[\p{Cc}\p{Cf}]+/gu, ' ')
      .trim()
      .slice(0, 80);
  if (typeof out.image === 'string' && (out.image.length > 500 || !out.image.startsWith('https://'))) out.image = null;
  return out;
}

/** envía el enlace si ese correo no ha recibido ya varios. Quien lo pide recibe siempre la misma respuesta. */
async function mailReset(email: string, url: string): Promise<void> {
  const db = asDb(getPool());
  if (!(await hit(db, `mail:${email.toLowerCase()}`, RULES.mailTo))) return;
  if (!(await hit(db, 'mail:total', RULES.mailTotal))) return console.error('tope diario de correos alcanzado');
  await sendPasswordReset(email, url);
}

/** al cambiar la contraseña con un enlace, los demás enlaces pendientes dejan de valer y el correo queda comprobado */
async function afterReset(userId: string): Promise<void> {
  const pool = getPool();
  await pool.query(`DELETE FROM "verification" WHERE value = $1 AND identifier LIKE 'reset-password:%'`, [userId]);
  await pool.query(`UPDATE "user" SET "emailVerified" = true WHERE id = $1`, [userId]);
}

export function authOptions(): BetterAuthOptions {
  const explicit = env('BETTER_AUTH_URL');
  const hosts = vercelHosts();
  const extraOrigins = (env('ALLOWED_ORIGINS') ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s && s !== '*');
  const dev = process.env.NODE_ENV !== 'production' && !env('VERCEL_ENV');

  return {
    appName: 'Seki',
    database: getPool(),
    secret: env('BETTER_AUTH_SECRET'),
    basePath: '/api/auth',
    baseURL: explicit ?? {
      allowedHosts: [...hosts, ...(dev ? ['localhost:*', '127.0.0.1:*'] : [])],
      fallback: hosts[0] ? `https://${hosts[0]}` : undefined,
      protocol: dev ? 'auto' : 'https',
    },
    trustedOrigins: [
      ...(explicit ? [explicit] : []),
      ...hosts.map((h) => `https://${h}`),
      ...extraOrigins,
      ...(dev ? ['http://localhost:*', 'http://127.0.0.1:*'] : []),
    ],
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
      autoSignIn: true,
      // recuperar la contraseña: enlace por correo que vale una hora y cierra las demás sesiones al usarse
      sendResetPassword: mailEnabled()
        ? async ({ user, url }) => {
            await mailReset(user.email, url);
          }
        : undefined,
      resetPasswordTokenExpiresIn: 60 * 60,
      revokeSessionsOnPasswordReset: true,
      onPasswordReset: ({ user }) => afterReset(user.id),
    },
    socialProviders: googleEnabled()
      ? { google: { clientId: env('GOOGLE_CLIENT_ID')!, clientSecret: env('GOOGLE_CLIENT_SECRET')!, prompt: 'select_account' } }
      : {},
    // corren dentro de la transacción del registro: aquí no se puede pedir otra conexión a la base
    databaseHooks: {
      user: {
        create: {
          before: async (user) => ({ data: cleanUser(user) }),
        },
        update: { before: async (user) => ({ data: cleanUser(user) }) },
      },
    },
    session: { expiresIn: 60 * 24 * 60 * 60, updateAge: 24 * 60 * 60 },
    user: { deleteUser: { enabled: true } },
    // Google solo se une a una cuenta existente si su correo ya está verificado: evita que alguien
    // registre tu correo con su contraseña y luego herede tu cuenta cuando entras con Google.
    account: { accountLinking: { enabled: true, requireLocalEmailVerified: true, allowDifferentEmails: false } },
    rateLimit: {
      enabled: !dev,
      storage: 'database',
      window: 60,
      max: 120,
      customRules: {
        '/sign-in/email': { window: 60, max: 6 },
        // cuentas nuevas: pocas por hora y por IP, para que no se puedan crear en masa
        '/sign-up/email': { window: 60 * 60, max: 5 },
        '/change-password': { window: 60, max: 5 },
        '/delete-user': { window: 60, max: 5 },
        // pocos correos por hora y por IP, para que nadie llene buzones ajenos
        '/request-password-reset': { window: 60 * 60, max: 5 },
        '/reset-password': { window: 60, max: 10 },
      },
    },
    advanced: {
      ipAddress: { ipAddressHeaders: ['x-real-ip', 'x-forwarded-for'] },
      // el correo se envía después de responder: lo que tarda no dice si la cuenta existe
      backgroundTasks: { handler: waitUntil },
    },
    telemetry: { enabled: false },
  };
}

let instance: ReturnType<typeof betterAuth> | null = null;
export function getAuth() {
  instance ??= betterAuth(authOptions());
  return instance;
}

/** usuario de la sesión de la petición, o null */
export async function sessionUser(request: Request): Promise<{ id: string; email: string; name: string } | null> {
  const s = await getAuth().api.getSession({ headers: request.headers });
  return s?.user ? { id: s.user.id, email: s.user.email, name: s.user.name } : null;
}
