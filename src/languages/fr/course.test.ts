import { marked } from 'marked';
import { beforeAll, describe, expect, it } from 'vitest';
import { buildContent } from '@/core/content/build';
import { CORE_PLUGINS } from '@/core/exercises';
import { buildLessonSession, flattenLessons, isUnlocked } from '@/core/lessons';
import { gapSentence, parseSentence, plainSentence, sentenceWords } from '@/core/lessons/sentences';
import { seeded } from '@/core/lessons/random';
import type { LanguageContent } from '@/core/types';
import fr from './language.config';

let content: LanguageContent;
const plugins = new Map([...CORE_PLUGINS, ...(fr.exercises ?? [])].map((p) => [p.type, p]));

beforeAll(async () => {
  content = await buildContent({
    units: import.meta.glob('./content/units/*.json', { import: 'default' }),
    vocab: import.meta.glob('./content/vocab/*.json', { import: 'default' }),
    grammar: import.meta.glob<string>('./content/grammar/*.md', { query: '?raw', import: 'default' }),
    legacy: () => import('./content/legacy.json').then((m) => m.default),
    legacyLessons: () => import('./content/legacy-lessons.json').then((m) => m.default),
  });
});

describe('curso de francés', () => {
  it('las unidades van en orden de nivel', () => {
    const order = fr.levels.map((l) => l.id);
    const ranks = content.units.map((u) => order.indexOf(u.level));
    expect(ranks.every((r) => r >= 0)).toBe(true);
    expect([...ranks].sort((a, b) => a - b)).toEqual(ranks);
  });

  it('todas las lecciones generan una sesión válida', () => {
    const empty: string[] = [];
    for (const ref of flattenLessons(content)) {
      const items = buildLessonSession(ref.lesson, content, { introduce: true, lang: fr, rand: seeded(3) });
      const exercises = items.filter((i) => i.kind === 'exercise');
      if (exercises.length < (ref.lesson.kind === 'reading' ? 2 : 4)) empty.push(`${ref.lesson.id} (${exercises.length})`);
      for (const item of exercises) {
        if (item.kind !== 'exercise') continue;
        const plugin = plugins.get(item.data.type);
        expect(plugin, `${ref.lesson.id}: ${item.data.type}`).toBeDefined();
        const r = plugin!.schema.safeParse(item.data);
        expect(r.success, `${ref.lesson.id}: ${JSON.stringify(item.data).slice(0, 200)}`).toBe(true);
        const d = item.data as { options?: string[]; answer?: number };
        if (Array.isArray(d.options) && typeof d.answer === 'number') {
          expect(d.answer, ref.lesson.id).toBeLessThan(d.options.length);
          expect(new Set(d.options).size, `${ref.lesson.id}: ${d.options.join('|')}`).toBe(d.options.length);
        }
      }
    }
    expect(empty).toEqual([]);
  });

  it('cada palabra se enseña en alguna lección', () => {
    const taught = new Set(content.units.flatMap((u) => u.lessons.flatMap((l) => l.vocab)));
    expect(content.vocab.filter((t) => !taught.has(t.id)).map((t) => t.term)).toEqual([]);
  });

  it('toda palabra tiene un nivel del curso y los sustantivos con artículo muestran artículo y género', () => {
    const levels = new Set(fr.levels.map((l) => l.id));
    expect(content.vocab.filter((t) => !t.level || !levels.has(t.level)).map((t) => t.term)).toEqual([]);
    const bad = content.vocab.filter((t) => {
      if (t.pos !== 'sustantivo' || !/^(le |la |les |l')/.test(t.term)) return false;
      const x = (t.extra ?? {}) as { gender?: string };
      const g = fr.wordGrammar?.(t);
      return !['m', 'f'].includes(x.gender ?? '') || !g?.lead || g.facts.length === 0;
    });
    expect(bad.map((t) => t.term)).toEqual([]);
  });

  it('las frases llevan palabra foco', () => {
    for (const { lesson } of flattenLessons(content))
      for (const s of lesson.sentences)
        expect(
          parseSentence(s).some((t) => t.focus),
          `${lesson.id}: ${s.text}`,
        ).toBe(true);
  });

  it('el repaso de gramática de niveles anteriores: una pregunta por punto, distinta cada vez y sin bloquear', () => {
    const all = flattenLessons(content);
    const repaso = all.filter((r) => r.lesson.sampleBySkill);
    expect(repaso.map((r) => r.lesson.title)).toEqual([
      'Repaso de gramática: A1',
      'Repaso de gramática: A1',
      'Repaso de gramática: A2',
      'Repaso de gramática: A1',
      'Repaso de gramática: A2',
      'Repaso de gramática: B1',
    ]);
    const none = new Set<string>();
    for (const r of repaso) {
      expect(r.lesson.optional).toBe(true);
      expect(isUnlocked(r, all, none)).toBe(true);
      // ninguna frase usa gramática de un nivel posterior al que repasa
      const reviewed = r.lesson.title.slice(-2);
      const points = new Set(r.lesson.sentences.map((s) => s.skill));
      const own = all.filter(
        (x) => x.lesson.level === reviewed && x.lesson.kind === 'grammar' && !x.lesson.sampleBySkill && !x.lesson.optional,
      );
      expect(points).toEqual(new Set(own.map((x) => x.lesson.skill)));
    }
    // la primera lección de B1 sigue abierta aunque el repaso no se haga
    const firstB1 = all.find((r) => r.lesson.level === 'B1' && !r.lesson.optional)!;
    expect(isUnlocked(firstB1, all, none)).toBe(true);

    const b2a1 = repaso.find((r) => r.lesson.level === 'B2' && r.lesson.title.endsWith('A1'))!.lesson;
    const sessions = [1, 2, 3, 4].map((seed) =>
      buildLessonSession(b2a1, content, { introduce: false, lang: fr, rand: seeded(seed) }).filter((i) => i.kind === 'exercise'),
    );
    const points = new Set(b2a1.sentences.map((s) => s.skill)).size;
    for (const items of sessions) {
      // una pregunta por punto de A1, cada una de un punto distinto
      expect(items).toHaveLength(points);
      const skills = items.map((i) => (i.kind === 'exercise' ? i.data.skill : ''));
      expect(new Set(skills).size).toBe(points);
    }
    // cada intento es distinto: otras frases y otros tipos de ejercicio
    const sig = sessions.map((items) => items.map((i) => (i.kind === 'exercise' ? JSON.stringify(i.data) : '')).join('|'));
    expect(new Set(sig).size).toBe(4);
    // completar, elegir la traducción, escribir y ordenar, con palabras de sobra al ordenar
    const kinds = new Set(
      sessions.flat().map((i) => {
        if (i.kind !== 'exercise') return '';
        const d = i.data as { type: string; question?: string; audioText?: string };
        return `${d.type} ${d.question ?? ''} ${d.audioText ? 'audio' : ''}`;
      }),
    );
    expect(kinds.size).toBe(4);
    const orders = sessions.flat().filter((i) => i.kind === 'exercise' && i.data.type === 'word-order');
    expect(orders.every((i) => i.kind === 'exercise' && (i.data as { distractors?: string[] }).distractors?.length)).toBe(true);
  });

  it('los huecos de gramática salen bien escritos: apóstrofo pegado y expresiones enteras en un solo hueco', () => {
    const grammar = flattenLessons(content).filter((r) => r.lesson.kind === 'grammar');
    const all = grammar.flatMap((r) => r.lesson.sentences);
    for (const s of all) {
      const plain = plainSentence(s, fr);
      expect(plain, s.text).not.toMatch(/['’]\s/);
      expect(s.text).not.toContain('[il] [y] [a]');
    }
    const elided = parseSentence({ text: "Elle [n']habite [pas] à Paris." });
    expect(plainSentence({ text: "Elle [n']habite [pas] à Paris." }, fr)).toBe("Elle n'habite pas à Paris.");
    expect(gapSentence(elided, 1, fr)).toBe('Elle ____habite pas à Paris.');
    const before = parseSentence({ text: "J'[ai] vingt ans." });
    expect(before[1].word).toBe('ai');
    expect(gapSentence(before, 1, fr)).toBe("J'____ vingt ans.");
    const phrase = parseSentence({ text: 'Je suis arrivé [il y a] trois jours.' });
    expect(phrase.find((t) => t.focus)?.word).toBe('il y a');
    expect(sentenceWords(phrase)).toEqual(['Je', 'suis', 'arrivé', 'il', 'y', 'a', 'trois', 'jours']);
  });

  it('las guías no dejan asteriscos sueltos en pantalla', () => {
    const loose = content.guides.flatMap((g) =>
      String(marked.parse(g.body.replace(/```[\s\S]*?```/g, ''), { async: false }))
        .replace(/<[^>]+>/g, '')
        .split('\n')
        .filter((l) => l.includes('*') || /(^|\s)_|_(\s|$)/.test(l))
        .map((l) => `${g.id}: ${l}`),
    );
    expect(loose).toEqual([]);
  });

  it('las guías enlazadas existen', () => {
    const guides = new Set(content.guides.map((g) => g.id));
    for (const { lesson } of flattenLessons(content)) {
      if (lesson.intro) expect(guides.has(lesson.intro), lesson.id).toBe(true);
      if (lesson.skill) expect(guides.has(lesson.skill), `${lesson.id}: ${lesson.skill}`).toBe(true);
    }
  });
});
