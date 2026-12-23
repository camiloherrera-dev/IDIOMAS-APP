import { z } from 'zod';
import { examBankSchema } from '../exams';
import { guideFrontmatterSchema, termSchema, unitSchema } from '../schema';
import type { CoursePart } from '../access/parts';
import type { Guide, LanguageContent } from '../types';
import { idFromPath, parseFrontmatter } from './frontmatter';

type Loader<T> = Record<string, () => Promise<T>>;

export interface ContentSources {
  units: Loader<unknown>;
  vocab: Loader<unknown>;
  grammar: Loader<string>;
  legacy?: () => Promise<unknown>;
  legacyLessons?: () => Promise<unknown>;
  /** significado de las formas que salen en las lecturas (idiomas con flexión) */
  glossary?: () => Promise<unknown>;
  /** banco de las pruebas de nivel (un archivo por nivel) */
  exams?: Loader<unknown>;
}

const byPath = <T>(loader: Loader<T>) =>
  Promise.all(
    Object.entries(loader)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(async ([path, load]) => [path, await load()] as const),
  );

const loaded = <T>(files: Record<string, unknown> | undefined): Loader<T> =>
  Object.fromEntries(Object.entries(files ?? {}).map(([path, raw]) => [path, () => Promise.resolve(raw as T)]));

/** suma a los archivos de la compilación los de los niveles que llegaron con permiso */
function withParts(sources: ContentSources, parts: CoursePart[]): ContentSources {
  const all = <T>(kind: 'units' | 'vocab' | 'grammar' | 'exams'): Loader<T> =>
    Object.assign({}, ...parts.map((p) => loaded<T>(p[kind])));
  const glossary = parts.find((p) => p.glossary)?.glossary;
  return {
    ...sources,
    units: { ...sources.units, ...all('units') },
    vocab: { ...sources.vocab, ...all('vocab') },
    grammar: { ...sources.grammar, ...all<string>('grammar') },
    exams: sources.exams && { ...sources.exams, ...all('exams') },
    glossary: glossary ? () => Promise.resolve(glossary) : sources.glossary,
  };
}

/** carga perezosa + validación del contenido de un paquete de idioma */
export async function buildContent(base: ContentSources, parts: CoursePart[] = []): Promise<LanguageContent> {
  const sources = parts.length ? withParts(base, parts) : base;
  const [units, vocab, grammar, legacy, legacyLessons, glossary, exams] = await Promise.all([
    byPath(sources.units),
    byPath(sources.vocab),
    byPath(sources.grammar),
    sources.legacy?.() ?? Promise.resolve(undefined),
    sources.legacyLessons?.() ?? Promise.resolve(undefined),
    sources.glossary?.() ?? Promise.resolve(undefined),
    sources.exams ? byPath(sources.exams) : Promise.resolve([]),
  ]);

  const guides: Guide[] = grammar.map(([path, raw]) => {
    const { data, body } = parseFrontmatter(raw);
    const fm = guideFrontmatterSchema.parse(data);
    return { id: idFromPath(path), title: fm.title, summary: fm.summary, level: fm.level, order: fm.order ?? 999, body };
  });
  guides.sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));

  return {
    units: units.map(([, u]) => unitSchema.parse(u)),
    vocab: vocab.flatMap(([, list]) => termSchema.array().parse(list)),
    guides,
    legacy: legacy ? z.record(z.string(), z.string()).parse(legacy) : undefined,
    glossary: glossary ? z.record(z.string(), z.string()).parse(glossary) : undefined,
    legacyLessons: legacyLessons ? z.record(z.string(), z.string()).parse(legacyLessons) : undefined,
    ...(exams.length
      ? {
          exams: Object.fromEntries(
            exams.map(([, raw]) => {
              const bank = examBankSchema.parse(raw);
              return [bank.level, bank];
            }),
          ),
        }
      : {}),
  };
}
