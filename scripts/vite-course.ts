/**
 * Deja fuera de la compilación los niveles que piden permiso (con VITE_LOCKED=1 y en la demo).
 *
 * - Las unidades, el vocabulario, las guías y los bancos de examen de los demás niveles no entran al paquete.
 * - Del glosario y de la lista de audios solo queda lo que aparece en el nivel abierto.
 * - Si aun así se cuela un archivo de otro nivel, la compilación falla.
 * Los niveles los sirve api/content.ts a quien tiene permiso.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Plugin } from 'vite';
import { contentDir, courseIds, readCourse, readExtra, type Course } from '../api/_lib/course-files.ts';

const strings = (x: unknown, out: string[] = []): string[] => {
  if (typeof x === 'string') out.push(x);
  else if (x && typeof x === 'object') for (const v of Object.values(x)) strings(v, out);
  return out;
};

/** texto comparable con las claves de la lista de audios (ver clipKey en src/core/audio) */
const flat = (s: string, lang: string) =>
  lang === 'zh' ? s.replace(/[\s[\]]+/g, '') : s.replace(/[[\]*]/g, '').replace(/\s+/g, ' ');

/** todo el texto que lleva la aplicación de un idioma con solo el primer nivel */
function openText(root: string, lang: string, course: Course): string {
  const dir = contentDir(root, lang);
  const tools = ['false-friends', 'radicals', 'tone-drills', 'handwriting']
    .map((f) => join(dir, `${f}.json`))
    .filter(existsSync)
    .flatMap((f) => strings(JSON.parse(readFileSync(f, 'utf8'))));
  return [...strings(course.parts[course.levels[0]]), ...tools].map((s) => flat(s, lang)).join('\n');
}

export function openAudio(root: string, lang: string, manifest: Record<string, string>): Record<string, string> {
  const text = openText(root, lang, readCourse(root, lang));
  return Object.fromEntries(Object.entries(manifest).filter(([k]) => text.includes(flat(k.replace(/\|[pr][^|]*$/, ''), lang))));
}

export function openGlossary(root: string, lang: string, glossary: Record<string, string>): Record<string, string> {
  const words = new Set(
    openText(root, lang, readCourse(root, lang))
      .toLowerCase()
      .split(/[^\p{L}\p{M}'’-]+/u),
  );
  return Object.fromEntries(Object.entries(glossary).filter(([k]) => words.has(k)));
}

/** los archivos que no pueden ir en el paquete, y los que van recortados */
export function splitFiles(root: string, lang: string) {
  const { levels, parts } = readCourse(root, lang);
  const abs = (key: string) => resolve(root, 'src/languages', lang, key).replace(/\\/g, '/');
  const open = parts[levels[0]];
  const closed = new Set<string>();
  const trimmed = new Map<string, unknown>();
  for (const level of levels.slice(1)) {
    for (const kind of ['units', 'vocab', 'grammar', 'exams', 'ielts'] as const) {
      for (const k of Object.keys(parts[level][kind])) {
        const key = k.split('#')[0];
        if (key in open[kind]) trimmed.set(abs(key), open[kind][key]);
        else closed.add(key);
      }
    }
  }
  return { levels, parts, closed: [...closed], closedFiles: new Set([...closed].map(abs)), trimmed };
}

export function lockedCourse(on: boolean): Plugin {
  const root = process.cwd();
  const langs = on ? courseIds(root) : [];
  const split = new Map(langs.map((l) => [l, splitFiles(root, l)]));
  const closedFiles = new Set([...split.values()].flatMap((s) => [...s.closedFiles]));
  const trimmed = new Map([...split.values()].flatMap((s) => [...s.trimmed]));
  let outDir = 'dist';

  // cuántas lecciones hay en cada nivel cerrado: es lo único que la app sabe de ellos
  const info: Record<string, Record<string, number>> = {};
  for (const [lang, s] of split) {
    info[lang] = Object.fromEntries(
      s.levels
        .slice(1)
        .map((l) => [l, (Object.values(s.parts[l].units) as { lessons: unknown[] }[]).reduce((n, u) => n + u.lessons.length, 0)]),
    );
  }

  return {
    name: 'niveles-con-permiso',
    enforce: 'pre',
    config: () => ({ define: { __COURSE_LOCKED__: JSON.stringify(info) } }),
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    transform(code, id) {
      // los simulacros del IELTS se cargan aparte del curso: con los niveles cerrados no va ninguno
      if (on && /\/src\/features\/ielts\/exams\.ts$/.test(id.replace(/\\/g, '/'))) {
        const glob = /import\.meta\.glob\(\s*'@\/languages\/en\/content\/ielts\/\*\.json'[^)]*\)/;
        if (!glob.test(code)) this.error('no encuentro la lista de simulacros del IELTS en exams.ts');
        return { code: code.replace(glob, '{}'), map: null };
      }
      const lang = /\/src\/languages\/([a-z]{2})\/language\.config\.ts$/.exec(id)?.[1];
      const s = lang && split.get(lang);
      if (!s) return;
      const out = code.replace(/'(\.\/content\/(?:units|vocab|grammar|exams)\/)\*\.(json|md)'/g, (glob, dir: string) => {
        const not = s.closed.filter((f) => f.startsWith(dir)).map((f) => `'!${f}'`);
        return `[${[glob, ...not].join(', ')}]`;
      });
      return { code: out, map: null };
    },
    load(id) {
      const file = id.split('?')[0].replace(/\\/g, '/');
      if (trimmed.has(file)) return JSON.stringify(trimmed.get(file));
      const lang = /\/src\/languages\/([a-z]{2})\/content\/glossary\.json$/.exec(file)?.[1];
      if (lang && split.has(lang))
        return JSON.stringify(openGlossary(root, lang, JSON.parse(readFileSync(file, 'utf8')) as Record<string, string>));
      return;
    },
    generateBundle(_options, bundle) {
      const leaked = Object.values(bundle)
        .flatMap((c) => (c.type === 'chunk' ? c.moduleIds : []))
        .map((id) => id.split('?')[0].replace(/\\/g, '/'))
        .filter((id) => closedFiles.has(id));
      if (leaked.length) this.error(`contenido con permiso dentro del paquete: ${leaked.slice(0, 5).join(', ')}`);
    },
    closeBundle() {
      for (const lang of langs) {
        const file = join(outDir, 'audio', lang, 'manifest.json');
        if (!existsSync(file)) continue;
        writeFileSync(file, JSON.stringify(openAudio(root, lang, readExtra(root, lang).audio as Record<string, string>)));
      }
    },
  };
}
