import { z } from 'zod';
import { clearAllPaused } from '@/core/lessons/paused';
import { db, type LingoDB } from './index';
import { cleanRow, ROW_LIMITS, rowKey } from './sync/merge';

const TABLES = [
  'profile',
  'cards',
  'reviewLogs',
  'lessonProgress',
  'customTerms',
  'dailyStats',
  'achievements',
  'skills',
] as const;
/** tablas que pueden faltar en respaldos de versiones anteriores */
const OPTIONAL: readonly string[] = ['skills'];

const backupSchema = z.object({
  // «lingo-lab» es el nombre de los respaldos hechos antes de llamarse Hanko (hoy Seki)
  app: z.enum(['hanko', 'lingo-lab']),
  version: z.number().int().positive(),
  exportedAt: z.string(),
  tables: z.object(
    Object.fromEntries(
      TABLES.map((t) => [
        t,
        OPTIONAL.includes(t)
          ? z.array(z.record(z.string(), z.unknown())).default([])
          : z.array(z.record(z.string(), z.unknown())),
      ]),
    ) as Record<(typeof TABLES)[number], z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>,
  ),
});

export type Backup = z.infer<typeof backupSchema>;

export async function exportData(database: LingoDB = db): Promise<Backup> {
  const tables = {} as Backup['tables'];
  for (const name of TABLES) {
    // la marca _ts es solo de este dispositivo
    tables[name] = ((await database.table(name).toArray()) as Record<string, unknown>[]).map(({ _ts: _drop, ...row }) => row);
  }
  return { app: 'hanko' as const, version: database.verno, exportedAt: new Date().toISOString(), tables };
}

export async function downloadBackup(): Promise<void> {
  const data = await exportData();
  const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `hanko-${data.exportedAt.slice(0, 10)}.json`;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** tamaño máximo de un respaldo: años de estudio ocupan unos pocos MB */
export const MAX_BACKUP_BYTES = 100 * 1024 * 1024;

/**
 * Un respaldo es un archivo que pudo cambiar cualquiera: solo pasan las filas con una clave válida y un tamaño
 * normal (las mismas que aceptaría el servidor), y el perfil con los campos que la app necesita para abrir.
 */
function safeRows(name: (typeof TABLES)[number], rows: Record<string, unknown>[]): Record<string, unknown>[] {
  const out: Record<string, unknown>[] = [];
  for (const raw of rows) {
    const row = cleanRow(name, raw);
    const keyFields = name === 'reviewLogs' ? [row.cardId, row.reviewedAt] : [rowKey(name, row)];
    if (keyFields.some((k) => k === undefined || k === null || k === '' || k === 'undefined')) continue;
    if (JSON.stringify(row).length > ROW_LIMITS.rowBytes) continue;
    if (name === 'profile') {
      if (typeof row.activeLang !== 'string' || !Array.isArray(row.langs)) continue;
      out.push({ ...row, id: 'me', langs: row.langs.filter((l) => typeof l === 'string') });
      break;
    }
    out.push(row);
  }
  return out;
}

/** reemplaza todos los datos locales por los del respaldo */
export async function importData(raw: unknown, database: LingoDB = db): Promise<{ cards: number }> {
  const parsed = backupSchema.safeParse(raw);
  if (!parsed.success) throw new Error('El archivo no es un respaldo válido de Seki.');
  const tables = Object.fromEntries(TABLES.map((t) => [t, safeRows(t, parsed.data.tables[t])])) as Backup['tables'];
  await database.transaction(
    'rw',
    TABLES.map((t) => database.table(t)),
    async () => {
      for (const name of TABLES) {
        const table = database.table(name);
        await table.clear();
        if (tables[name].length) await table.bulkPut(tables[name]);
      }
    },
  );
  return { cards: tables.cards.length };
}

export async function wipeData(database: LingoDB = db): Promise<void> {
  await database.transaction('rw', [...TABLES.map((t) => database.table(t)), database.meta], async () => {
    for (const name of TABLES) await database.table(name).clear();
    await clearAllPaused(database); // y las lecciones a medias
  });
}
