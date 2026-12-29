/** Genera las tres variables del recordatorio diario para pegarlas en Vercel. No guarda nada. */
import { randomBytes } from 'node:crypto';
import * as webpush from 'web-push';

const { publicKey, privateKey } = webpush.generateVAPIDKeys();
console.log(`
Vercel → tu proyecto → Settings → Environment Variables (Production):

VAPID_PUBLIC_KEY=${publicKey}
VAPID_PRIVATE_KEY=${privateKey}
CRON_SECRET=${randomBytes(32).toString('hex')}

No las subas a GitHub: el repositorio es público. Después de guardarlas, haz un nuevo despliegue.
`);
