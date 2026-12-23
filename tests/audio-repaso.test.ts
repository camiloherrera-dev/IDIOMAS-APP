import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { clipKey } from '@/core/audio';
import { flattenLessons } from '@/core/lessons';
import { plainSentence } from '@/core/lessons/sentences';
import de from '@/languages/de/language.config';
import en from '@/languages/en/language.config';
import fr from '@/languages/fr/language.config';
import pt from '@/languages/pt/language.config';

/** la cobertura general no nota que falten los repasos: son pocas frases entre miles de textos */
describe('audio de los repasos de gramática', () => {
  it.each([de, en, fr, pt])('$id: casi todas las frases de los repasos tienen audio', async (lang) => {
    const content = await lang.loadContent();
    const clips = JSON.parse(readFileSync(`public/audio/${lang.id}/manifest.json`, 'utf8')) as Record<string, unknown>;
    const texts = new Set(
      flattenLessons(content)
        .filter((r) => r.lesson.sampleBySkill)
        .flatMap((r) => r.lesson.sentences.map((s) => clipKey(plainSentence(s, lang), lang.locale))),
    );
    const missing = [...texts].filter((t) => !clips[t]);
    expect(texts.size).toBeGreaterThan(200);
    expect(missing.length / texts.size, missing.slice(0, 10).join(' · ')).toBeLessThan(0.05);
  });
});
