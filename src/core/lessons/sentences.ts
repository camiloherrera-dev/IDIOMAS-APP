import type { LanguagePack, Sentence } from '../types';

/** puntuación que puede ir pegada a una palabra dentro de una frase */
const EDGE = /^[\s，。！？、；：,.!?;:"“”«»()（）…—-]+|[\s，。！？、；：,.!?;:"“”«»()（）…—-]+$/g;

export interface SentenceToken {
  /** tal como se escribe, con su puntuación ("下雨，") */
  text: string;
  /** solo la palabra ("下雨") */
  word: string;
  focus: boolean;
  /** va pegada a la siguiente, sin separador («[n']habite») */
  glue?: boolean;
}

/** palabras separadas por espacios; un hueco de varias palabras («[il y a]») es una sola */
const CHUNK = /(?:\[[^\]]*\]|[^\s[\]]|[[\]])+/g;
/** hueco pegado por elisión a lo que sigue («[n']habite») o a lo de antes («J'[ai]»): se corta en el apóstrofo */
const ELIDED = /(?<=['’]\])(?=[\p{L}[])|(?<=\p{L}['’])(?=\[)/u;

export function parseSentence(s: Pick<Sentence, 'text'>): SentenceToken[] {
  return (s.text.match(CHUNK) ?? [])
    .flatMap((chunk) => {
      const parts = chunk.split(ELIDED);
      return parts.map((raw, i) => {
        const focus = raw.includes('[');
        const text = raw.replace(/[[\]]/g, '');
        const token: SentenceToken = { text, word: text.replace(EDGE, ''), focus };
        if (i < parts.length - 1) token.glue = true;
        return token;
      });
    })
    .filter((t) => t.text.length > 0);
}

function join(tokens: SentenceToken[], texts: string[], separator: string): string {
  return texts.map((t, i) => (i === texts.length - 1 ? t : t + (tokens[i].glue ? '' : separator))).join('');
}

/** las palabras sueltas de la frase, para ordenarlas: lo pegado va junto y un hueco de varias, separado */
export function sentenceWords(tokens: SentenceToken[]): string[] {
  return join(
    tokens,
    tokens.map((t) => t.word),
    '\n',
  )
    .split(/\s+/)
    .filter(Boolean);
}

/** la frase tal como se lee, sin corchetes y con el separador del idioma */
export function plainSentence(s: Pick<Sentence, 'text'>, lang: Pick<LanguagePack, 'wordSeparator'>): string {
  const tokens = parseSentence(s);
  return join(
    tokens,
    tokens.map((t) => t.text),
    lang.wordSeparator,
  );
}

/** la frase con un hueco en la posición `index` */
export function gapSentence(tokens: SentenceToken[], index: number, lang: Pick<LanguagePack, 'wordSeparator'>): string {
  return join(
    tokens,
    tokens.map((t, i) => (i === index ? t.text.replace(t.word, lang.wordSeparator === '' ? '＿＿' : '____') : t.text)),
    lang.wordSeparator,
  );
}
