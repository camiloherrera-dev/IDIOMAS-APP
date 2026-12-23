import { buildLessonSession, termMap } from '../lessons';
import { listenText } from '../listen';
import type { LanguageContent, LanguagePack, Lesson } from '../types';
import { warmAudio, type ClipRef } from './index';

/** todo lo que puede leerse en voz alta dentro de un ejercicio, una tarjeta o una lista de ellos */
export function spokenRefs(source: unknown, locale: string): ClipRef[] {
  const zh = locale.startsWith('zh');
  const out: ClipRef[] = [];
  const speaks = (s: string) => (zh ? /[\u4e00-\u9fff]/.test(s) : s.length > 1 && s.length < 400);
  const walk = (o: unknown) => {
    if (typeof o === 'string') {
      if (speaks(o)) out.push(o);
    } else if (Array.isArray(o)) o.forEach(walk);
    else if (o && typeof o === 'object') {
      const { term, reading } = o as { term?: unknown; reading?: unknown };
      if (typeof term === 'string' && typeof reading === 'string') out.push({ text: term, reading });
      Object.values(o).forEach(walk);
    }
  };
  walk(source);
  return out;
}

/** deja descargados los audios de una lección entera, antes de abrirla */
export function warmLesson(lesson: Lesson | undefined, content: LanguageContent, lang: LanguagePack): void {
  if (!lesson) return;
  void warmAudio(spokenRefs(buildLessonSession(lesson, content, { introduce: true, lang }), lang.locale), lang.locale);
}

/** deja descargados los audios de unas tarjetas de repaso (palabra y frase de ejemplo) */
export function warmCards(termIds: string[], content: LanguageContent, lang: LanguagePack): void {
  const terms = termMap(content);
  void warmAudio(
    termIds.flatMap((id) => cardRefs(terms.get(id), lang)),
    lang.locale,
  );
}

export function cardRefs(t: LanguageContent['vocab'][number] | undefined, lang: LanguagePack): ClipRef[] {
  if (!t) return [];
  const example = t.examples?.[0]?.text;
  return [{ text: t.term, reading: t.reading }, listenText(t, lang), ...(example ? [example] : [])];
}
