/**
 * Distractores difíciles para pruebas de nivel, de ascenso y simulacros.
 * En vez de opciones al azar (que se descartan solas: «¿ropa? 是, 衣服, 然后, 篮球»), se eligen
 * las que más se parecen a la respuesta: misma categoría gramatical, caracteres o lectura en
 * común (chino), escritura parecida o mismo artículo (alemán, portugués).
 */
import type { Term } from '../types';

const HAN = /[一-鿿]/;

/** «nǐ hǎo» / «ni3 hao3» → ['ni', 'hao'] */
const syllables = (reading?: string) =>
  (reading ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[0-9]/g, '')
    .toLowerCase()
    .split(/[\s'·-]+/)
    .filter(Boolean);

function editDistance(a: string, b: string): number {
  const d = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let prev = d[0];
    d[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cur = d[j];
      d[j] = Math.min(d[j] + 1, d[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
  }
  return d[b.length];
}

/** cuánto se parecen dos palabras a simple vista (y al oído, si hay lectura) */
export function formSimilarity(a: string, b: string, ra?: string, rb?: string): number {
  if (HAN.test(a) && HAN.test(b)) {
    const shared = [...new Set(a)].filter((ch) => HAN.test(ch) && b.includes(ch)).length;
    const sa = syllables(ra);
    const sb = new Set(syllables(rb));
    const sound = sa.filter((x) => sb.has(x)).length;
    return shared * 3 + sound * 1.5 + (a.length === b.length ? 1 : 0);
  }
  const x = a.toLowerCase();
  const y = b.toLowerCase();
  const wx = x.split(/\s+/);
  const wy = y.split(/\s+/);
  let s = 3 * (1 - editDistance(x, y) / Math.max(x.length, y.length, 1));
  if (x[0] === y[0]) s += 1;
  if (x.slice(-2) === y.slice(-2)) s += 1;
  if (Math.abs(x.length - y.length) <= 2) s += 1;
  // mismo artículo o primera palabra (der/die/das, o/a, um/uma)
  if (wx.length > 1 && wy.length > 1 && wx[0] === wy[0]) s += 1.5;
  return s;
}

/**
 * Clases cerradas (conjunciones, partículas, preposiciones): entre ellas suele haber varias que
 * caben en el mismo hueco (尽管…还是 / 尽管…但是), así que en «completar la frase» no se usan
 * como distractores de una palabra de su misma clase.
 */
const CLOSED = /conjunci|part[ií]cula|preposici|art[ií]culo|clasificador/;
export const isClosedClass = (t?: Term) => !!t?.pos && CLOSED.test(t.pos);

/** ¿comparten categoría? («verbo / sustantivo» comparte con «verbo») */
const sharePos = (a?: string, b?: string) => {
  if (!a || !b) return false;
  const pb = new Set(b.split('/').map((x) => x.trim()));
  return a.split('/').some((x) => pb.has(x.trim()));
};
export const samePos = (a: Term, b: Term) => sharePos(a.pos, b.pos);

/** qué tan fácil es confundir `cand` con `target` */
export function confusability(target: Term, cand: Term): number {
  const pos = sharePos(target.pos, cand.pos) ? 4 : 0;
  return pos + formSimilarity(target.term, cand.term, target.reading, cand.reading);
}

/** los `n` candidatos con más puntaje, con algo de azar entre los mejores para que la prueba cambie */
export function hardest<T>(cands: T[], score: (x: T) => number, n: number, rand: () => number): T[] {
  return cands
    .map((c) => ({ c, s: score(c) + rand() * 1.5 }))
    .sort((a, b) => b.s - a.s)
    .slice(0, n)
    .map((x) => x.c);
}

/** palabras en común entre dos frases (para elegir traducciones parecidas como distractores) */
export function sharedWords(a: string[], b: string[]): number {
  const set = new Set(a);
  return b.filter((w) => set.has(w)).length;
}

/** acepciones de una palabra: «pregunta; ejercicio (de examen)» → ['pregunta', 'ejercicio'] */
const glossCache = new WeakMap<Term, string[]>();
function glosses(t: Term): string[] {
  const cached = glossCache.get(t);
  if (cached) return cached;
  const out = t.meaning.es
    .toLowerCase()
    .replace(/\([^)]*\)/g, '')
    .split(/[;,/]/)
    .map((g) => g.trim())
    .filter(Boolean);
  glossCache.set(t, out);
  return out;
}

/**
 * ¿Se podrían dar por buenas las dos? (comparten una acepción: 题 y 问题 son «pregunta»,
 * 但 y 但是 son «pero»). Esas no sirven como distractor: habría dos respuestas correctas.
 */
export function sameSense(a: Term, b: Term): boolean {
  const ga = glosses(a);
  // misma acepción, o una contenida en la otra («inscribirse» / «inscribirse a un examen», «frente a» / «al frente»)
  return glosses(b).some((gb) => ga.some((g) => g === gb || sameMeaning(g, gb)));
}

/**
 * ¿Comparten una acepción escrita igual, aclaración incluida? Es más estricto que `sameSense`: sirve para
 * aceptar una respuesta escrita («la carretera»: estrada o rodovia, pero «el bus (Portugal)» no es ônibus).
 */
export function sharesGloss(a: Term, b: Term): boolean {
  const ga = exactGlosses(a);
  return exactGlosses(b).some((g) => ga.includes(g));
}
const exactCache = new WeakMap<Term, string[]>();
function exactGlosses(t: Term): string[] {
  const cached = exactCache.get(t);
  if (cached) return cached;
  const out = t.meaning.es
    .toLowerCase()
    .split(/[;,](?![^(]*\))/)
    .map((g) => g.trim())
    .filter(Boolean);
  exactCache.set(t, out);
  return out;
}

const STOP = new Set(
  'el la los las un una unos unas de del a al en y o que es me te se lo le mi tu su por con para no ya hay'.split(' '),
);
const wordCache = new Map<string, string[]>();
const contentWords = (s: string): string[] => {
  let words = wordCache.get(s);
  if (!words) wordCache.set(s, (words = splitWords(s)));
  return words;
};
const splitWords = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zñ\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w && !STOP.has(w));

/**
 * ¿Dos traducciones dicen casi lo mismo? («¡Hasta mañana!» y «¡Adiós, hasta mañana!»).
 * Se descartan como distractor para que no haya dos respuestas válidas.
 */
export function sameMeaning(a: string, b: string): boolean {
  const wa = contentWords(a);
  const wb = new Set(contentWords(b));
  if (!wa.length || !wb.size) return a.trim().toLowerCase() === b.trim().toLowerCase();
  const shared = wa.filter((w) => wb.has(w)).length;
  return shared / Math.min(wa.length, wb.size) >= 0.75;
}
