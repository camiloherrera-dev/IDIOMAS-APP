/**
 * Los archivos de un curso repartidos por nivel. Lo usan la función que sirve los niveles de la versión completa
 * (api/content.ts) y la compilación, que los deja fuera del paquete (scripts/vite-course.ts): las dos leen el
 * nivel del propio archivo, así que no pueden discrepar.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseFrontmatter } from '../../src/core/content/frontmatter.js';

/** contenido de un nivel, con las mismas claves que da import.meta.glob en language.config.ts */
export interface CoursePart {
  units: Record<string, unknown>;
  vocab: Record<string, unknown[]>;
  grammar: Record<string, string>;
  exams: Record<string, unknown>;
  /** simulacros del IELTS (solo inglés): van con el último nivel */
  ielts: Record<string, unknown>;
}

export interface Course {
  /** en el orden de la ruta; el primero es el abierto */
  levels: string[];
  parts: Record<string, CoursePart>;
}

const LANGUAGES = 'src/languages';
const json = (file: string): unknown => JSON.parse(readFileSync(file, 'utf8'));
const files = (dir: string, ext: string) =>
  existsSync(dir)
    ? readdirSync(dir)
        .filter((f) => f.endsWith(ext))
        .sort((a, b) => a.localeCompare(b))
    : [];

export const courseIds = (root: string): string[] =>
  readdirSync(join(root, LANGUAGES), { withFileTypes: true })
    .filter((d) => d.isDirectory() && /^[a-z]{2}$/.test(d.name))
    .map((d) => d.name)
    .sort();

export const contentDir = (root: string, lang: string) => join(root, LANGUAGES, lang, 'content');

export function readCourse(root: string, lang: string): Course {
  const dir = contentDir(root, lang);
  const parts: Course['parts'] = {};
  const part = (level: unknown, where: string): CoursePart => {
    if (typeof level !== 'string' || !level) throw new Error(`${lang}/${where}: falta el nivel`);
    return (parts[level] ??= { units: {}, vocab: {}, grammar: {}, exams: {}, ielts: {} });
  };

  for (const f of files(join(dir, 'units'), '.json')) {
    const unit = json(join(dir, 'units', f)) as { level?: string };
    part(unit.level, f).units[`./content/units/${f}`] = unit;
  }
  // la ruta sigue el orden de los archivos de unidades: de ahí sale el orden de los niveles
  const levels = Object.keys(parts);
  for (const f of files(join(dir, 'vocab'), '.json')) {
    const byLevel = new Map<string, unknown[]>();
    for (const t of json(join(dir, 'vocab', f)) as { level?: string }[]) {
      part(t.level, f);
      byLevel.set(t.level!, [...(byLevel.get(t.level!) ?? []), t]);
    }
    for (const [level, terms] of byLevel) {
      const key = `./content/vocab/${f}`;
      parts[level].vocab[level === levels[0] || byLevel.size === 1 ? key : `${key}#${level}`] = terms;
    }
  }
  for (const f of files(join(dir, 'grammar'), '.md')) {
    const raw = readFileSync(join(dir, 'grammar', f), 'utf8');
    part(parseFrontmatter(raw).data.level, f).grammar[`./content/grammar/${f}`] = raw;
  }
  for (const f of files(join(dir, 'exams'), '.json')) {
    const bank = json(join(dir, 'exams', f)) as { level?: string };
    part(bank.level, f).exams[`./content/exams/${f}`] = bank;
  }
  for (const f of files(join(dir, 'ielts'), '.json'))
    part(levels.at(-1), f).ielts[`./content/ielts/${f}`] = json(join(dir, 'ielts', f));
  const unknown = Object.keys(parts).filter((l) => !levels.includes(l));
  if (unknown.length) throw new Error(`${lang}: contenido de un nivel sin unidades: ${unknown.join(', ')}`);
  return { levels, parts };
}

/** lo que no es de un nivel concreto: el glosario de formas y la lista de audios, completos */
export function readExtra(root: string, lang: string): { glossary?: unknown; audio?: unknown } {
  const glossary = join(contentDir(root, lang), 'glossary.json');
  const audio = join(root, 'public/audio', lang, 'manifest.json');
  return { glossary: existsSync(glossary) ? json(glossary) : undefined, audio: existsSync(audio) ? json(audio) : undefined };
}
