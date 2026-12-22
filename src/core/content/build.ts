import { z } from 'zod';
import { examBankSchema } from '../exams';
import { guideFrontmatterSchema, termSchema, unitSchema } from '../schema';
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

/** carga perezosa + validación del contenido de un paquete de idioma */
export async function buildContent(sources: ContentSources): Promise<LanguageContent> {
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
