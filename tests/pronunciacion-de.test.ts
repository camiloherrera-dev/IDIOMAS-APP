import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { clipKey } from '@/core/audio';
import { checkGapWrite } from '@/core/exercises/GapWrite';
import { buildLessonSession } from '@/core/lessons';
import { seeded } from '@/core/lessons/random';
import type { GapWriteData, ListenChooseData } from '@/core/schema';
import de from '@/languages/de/language.config';

const content = await de.loadContent();

const unit = () => content.units.find((u) => u.id === 'de-a1-u00')!;
const session = (id: number, seed: number) =>
  buildLessonSession(unit().lessons[id], content, { introduce: true, lang: de, rand: seeded(seed) }).flatMap((i) =>
    i.kind === 'exercise' ? [i.data] : [],
  );

describe('unidad de pronunciación del alemán', () => {
  it('abre el curso, sin jefe y sin bloquear nada', () => {
    expect(content.units[0].id).toBe('de-a1-u00');
    expect(unit().boss).toBe(false);
    expect(unit().lessons).toHaveLength(8);
    expect(unit().lessons.every((l) => l.optional && l.exercises.length >= 12)).toBe(true);
  });

  it('en los pares suena cualquiera de las palabras y la respuesta es la que suena', () => {
    const heard = new Map<string, Set<string>>();
    for (let seed = 1; seed <= 20; seed++)
      for (const l of unit().lessons.keys())
        for (const d of session(l, seed) as ListenChooseData[]) {
          if (d.type !== 'listen-choose' || !d.compare) continue;
          expect(d.options[d.answer]).toBe(d.audioText);
          expect([...d.options].sort()).toEqual(d.compare.map((w) => w.text).sort());
          const key = d.compare.map((w) => w.text).join('/');
          heard.set(key, (heard.get(key) ?? new Set()).add(d.audioText));
        }
    expect(heard.size).toBeGreaterThan(50);
    for (const [key, words] of heard) expect([...words].sort(), key).toEqual(key.split('/').sort());
  });

  it('en los dictados las diéresis cuentan', () => {
    const data = unit()
      .lessons.flatMap((l) => l.exercises as unknown as GapWriteData[])
      .find((e) => e.type === 'gap-write' && e.answers[0] === 'schön')!;
    expect(checkGapWrite(data, 'schön', de).correct).toBe(true);
    expect(checkGapWrite(data, 'schoen', de).correct).toBe(true);
    expect(checkGapWrite(data, 'schon', de).correct).toBe(false);
  });

  it('todas sus palabras tienen el audio hecho para la unidad', () => {
    const pairs = JSON.parse(readFileSync('scripts/audio/pares-de.json', 'utf-8')) as Record<string, string>;
    const manifest = JSON.parse(readFileSync('public/audio/de/manifest.json', 'utf-8')) as Record<string, string>;
    for (const l of unit().lessons)
      for (const e of l.exercises as unknown as (ListenChooseData & GapWriteData)[]) {
        const words = e.compare?.map((w) => w.text) ?? (e.audioText ? [e.audioText] : []);
        for (const w of words) {
          expect(pairs[w], w).toBeTruthy();
          expect(manifest[clipKey(w, de.locale)], w).toBe(pairs[w]);
        }
      }
  });
});
