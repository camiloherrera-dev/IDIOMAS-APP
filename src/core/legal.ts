/**
 * Datos de quien responde por la app y versión de los documentos legales (src/features/legal/).
 *
 * Los datos NO van en el repositorio: se ponen como variables de entorno en Vercel y salen en las páginas legales, que
 * son públicas. Mientras falte alguno, los documentos se ven como borrador en /legal, pero la app no los enlaza ni pide
 * aceptarlos: un documento sin responsable no sirve.
 */
const env = import.meta.env as Record<string, string | undefined>;
const get = (name: string) => env[name]?.trim() || undefined;

/** fecha de la versión vigente. Al cambiar algo de fondo en los textos, cámbiala: la app vuelve a pedir la aceptación */
export const LEGAL_VERSION = '2026-12-29';

export const LEGAL = {
  /** nombre completo o razón social */
  name: get('VITE_LEGAL_NAME'),
  /** NIT o identificación tributaria (hace falta para vender) */
  taxId: get('VITE_LEGAL_TAX_ID'),
  /** dirección de notificaciones, con ciudad */
  address: get('VITE_LEGAL_ADDRESS'),
  phone: get('VITE_LEGAL_PHONE'),
  email: get('VITE_LEGAL_EMAIL'),
};

/** lo mínimo que pide la política de tratamiento de datos: nombre, dirección, teléfono y correo */
export const LEGAL_READY = Boolean(LEGAL.name && LEGAL.address && LEGAL.phone && LEGAL.email);
