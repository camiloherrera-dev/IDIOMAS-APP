/**
 * Cobertura del audio pregrabado del alemán: junta todo lo que la app puede leer en voz alta (lecciones
 * generadas de verdad, repasos, diccionario, guías, herramientas y palabras de las lecturas) y lo compara con
 * public/audio/de/manifest.json. Lo que falte suena con la voz del navegador, que es la robótica.
 *
 * Con WRITE_SPEAKABLES=1 escribe scripts/audio/extra-de.json: los textos que el generador de audio no saca de
 * las unidades (guías, herramientas, lecturas, ejercicios armados en la app). gen_audio.py los lee como «extra».
 */
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { clipKey } from '@/core/audio';
import { buildContent } from '@/core/content/build';
import { readingTokens } from '@/core/exercises/Reading';
import { buildLessonSession, flattenLessons } from '@/core/lessons';
import { seeded } from '@/core/lessons/random';
import { plainSentence } from '@/core/lessons/sentences';
import { listenText } from '@/core/listen';
import type { LanguageContent } from '@/core/types';
import { parseGuide } from '@/features/guides/GuideBody';
import de from '@/languages/de/language.config';
import CasesTool from '@/languages/de/tools/CasesTool';
import PrepositionsTool from '@/languages/de/tools/PrepositionsTool';
import StrongVerbsTool from '@/languages/de/tools/StrongVerbsTool';

const spoken = new Set<string>();
vi.mock('@/components/SpeakButton', () => ({
  SpeakButton: ({ text }: { text: string }) => {
    spoken.add(text);
    return null;
  },
}));

let content: LanguageContent;
beforeAll(async () => {
  content = await buildContent({
    units: import.meta.glob('../src/languages/de/content/units/*.json', { import: 'default' }),
    vocab: import.meta.glob('../src/languages/de/content/vocab/*.json', { import: 'default' }),
    grammar: import.meta.glob<string>('../src/languages/de/content/grammar/*.md', { query: '?raw', import: 'default' }),
    legacy: () => import('../src/languages/de/content/legacy.json').then((m) => m.default),
    legacyLessons: () => import('../src/languages/de/content/legacy-lessons.json').then((m) => m.default),
  });
});

type Data = Record<string, unknown>;
const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v : undefined);

/** lo que cada tipo de ejercicio puede leer (los diálogos los genera gen_audio.py con su voz) */
function exerciseTexts(d: Data): string[] {
  const out: (string | undefined)[] = [];
  const answers = (d.answers as string[] | undefined) ?? [];
  switch (d.type) {
    case 'multiple-choice':
      if (d.speakPrompt) out.push(str(d.prompt));
      out.push(str(d.reveal));
      break;
    case 'translate-write':
      out.push(d.direction === 'to-target' ? answers[0] : str(d.prompt));
      break;
    case 'compose':
      out.push(str(d.model));
      break;
    case 'match-pairs':
      for (const p of (d.pairs as [string, string][]) ?? []) out.push(p[0]);
      break;
    case 'listen-choose':
      for (const w of (d.compare as { text: string }[]) ?? []) out.push(w.text);
      out.push(str(d.audioText));
      break;
    case 'gap-write':
    case 'word-order':
      out.push(str(d.audioText));
      break;
    case 'de-gap':
      if (answers[0]) out.push(String(d.sentence).replace('___', answers[0]));
      break;
    case 'de-article':
      out.push(str(d.noun), `${d.article} ${d.noun}`);
      break;
    case 'reading':
      for (const p of readingTokens(d as { text: string })) for (const t of p) out.push(str(t.word));
      break;
  }
  return out.filter((t): t is string => Boolean(t));
}

describe('audio pregrabado del alemán', () => {
  it('cubre lo que la app lee en voz alta', () => {
    const texts = new Set<string>();
    const add = (t: string | undefined) => t && /\p{L}/u.test(t) && texts.add(clipKey(t, de.locale));

    // lecciones como las arma la app (varias semillas: los ejercicios se eligen al azar)
    // los bancos de repaso se sortean: aquí van todas sus frases, no solo las que salgan con estas semillas
    for (const { lesson } of flattenLessons(content))
      if (lesson.sampleBySkill) lesson.sentences.forEach((s) => add(plainSentence(s, de)));
    for (const ref of flattenLessons(content))
      for (const seed of [1, 2, 3, 4, 5])
        for (const item of buildLessonSession(ref.lesson, content, { introduce: true, lang: de, rand: seeded(seed) }))
          if (item.kind === 'exercise') exerciseTexts(item.data as Data).forEach(add);
          else if (item.kind === 'intro') {
            add(item.term.term);
            item.term.examples.forEach((e) => add(e.text));
          }
    // repasos y diccionario
    for (const t of content.vocab) {
      add(t.term);
      add(listenText(t, de));
      t.examples.forEach((e) => add(e.text));
      for (const d of de.drills?.(t) ?? []) exerciseTexts(d as Data).forEach(add);
    }
    // guías
    for (const g of content.guides)
      for (const b of parseGuide(g.body)) if (b.kind === 'examples') b.rows.forEach((r) => add(r.text));
    // herramientas: se recorren todas sus pestañas
    for (const Tool of [CasesTool, PrepositionsTool, StrongVerbsTool]) {
      render(<Tool lang={de} />);
      for (const group of screen.queryAllByRole('radiogroup'))
        for (const radio of group.querySelectorAll('[role="radio"]')) fireEvent.click(radio);
      cleanup();
    }
    spoken.forEach(add);
    add('Hallo, wie geht es dir? Freut mich.'); // muestra de voz en Ajustes

    const manifest = JSON.parse(readFileSync('public/audio/de/manifest.json', 'utf-8')) as Record<string, string>;
    const have = new Set(Object.keys(manifest).map((k) => k.split('|p')[0]));
    const missing = [...texts].filter((t) => !have.has(t)).sort();
    const share = 1 - missing.length / texts.size;
    console.info(`audio alemán: ${texts.size} textos, ${missing.length} sin audio (${(share * 100).toFixed(1)} %)`);

    if (process.env.WRITE_SPEAKABLES) {
      // los de las unidades ya los saca gen_audio.py; aquí van todos para que el resultado no dependa del orden
      const path = 'scripts/audio/extra-de.json';
      writeFileSync(path, JSON.stringify([...texts].sort(), null, 2) + '\n'); // formato que acepta prettier
      console.info(`escrito ${path}${existsSync(path) ? '' : ' (nuevo)'}`);
    }
    // lo que no pasa la verificación con Whisper sigue con la voz del navegador; no debería ser más del 6 %
    expect(share).toBeGreaterThan(Number(process.env.AUDIO_MIN_SHARE ?? 0.94));
  }, 300_000);
});
