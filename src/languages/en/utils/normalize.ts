/**
 * Normalización de respuestas en inglés (decisión 8 del plan: se aceptan las dos ortografías).
 * Llega en minúsculas y sin puntuación (el corrector ya convirtió «don't» en «don t»):
 * - las contracciones sin ambigüedad se expanden: «don t» = «do not», «I m» = «I am», «cannot» = «can not».
 *   «'s» (is, has o posesivo) y «'d» (had o would) no se tocan: dependen de la frase;
 * - la ortografía británica pasa a la estadounidense: colour = color, travelled = traveled, organise = organize.
 * Las listas son las mismas que usa el generador (content-src/en/lemas.py): si se amplían allá, aquí también.
 */

const NEGATIVES: Record<string, string> = {
  don: 'do',
  doesn: 'does',
  didn: 'did',
  isn: 'is',
  aren: 'are',
  wasn: 'was',
  weren: 'were',
  haven: 'have',
  hasn: 'has',
  hadn: 'had',
  won: 'will',
  wouldn: 'would',
  can: 'can',
  couldn: 'could',
  shouldn: 'should',
  mustn: 'must',
  needn: 'need',
  shan: 'shall',
};
const CLITICS: Record<string, string> = { m: 'am', re: 'are', ve: 'have', ll: 'will' };
/** palabras que pueden llevar «'m», «'re», «'ve», «'ll» pegado; así «7 a.m.» («a m») o «re-read» no se expanden */
const CLITIC_HOSTS = new Set([
  'i',
  'you',
  'we',
  'they',
  'he',
  'she',
  'it',
  'that',
  'there',
  'here',
  'who',
  'what',
  'where',
  'how',
  'this',
  'these',
  'those',
  'everyone',
  'everybody',
  'somebody',
  'someone',
  'nobody',
]);

/** raíces con -or (EE. UU.) / -our (Reino Unido) */
const OUR = [
  'color',
  'favor',
  'honor',
  'humor',
  'labor',
  'neighbor',
  'behavior',
  'flavor',
  'harbor',
  'rumor',
  'vapor',
  'armor',
  'endeavor',
  'vigor',
  'rigor',
  'tumor',
  'odor',
  'glamor',
  'savior',
  'parlor',
  'clamor',
  'valor',
];
/** raíces con -er (EE. UU.) / -re (Reino Unido) */
const RE_ENDING = ['center', 'theater', 'meter', 'liter', 'fiber', 'somber', 'caliber', 'centimeter', 'kilometer', 'millimeter'];
/** británica → estadounidense (palabra entera o raíz) */
const PAIRS: Record<string, string> = {
  grey: 'gray',
  programme: 'program',
  tyre: 'tire',
  aluminium: 'aluminum',
  mum: 'mom',
  aeroplane: 'airplane',
  jewellery: 'jewelry',
  pyjamas: 'pajamas',
  cosy: 'cozy',
  plough: 'plow',
  sceptical: 'skeptical',
  mould: 'mold',
  maths: 'math',
  enrol: 'enroll',
  fulfil: 'fulfill',
  judgement: 'judgment',
  defence: 'defense',
  offence: 'offense',
  licence: 'license',
  practise: 'practice',
  catalogue: 'catalog',
  dialogue: 'dialog',
  analogue: 'analog',
  cheque: 'check',
  kerb: 'curb',
  draught: 'draft',
  artefact: 'artifact',
  ageing: 'aging',
  instalment: 'installment',
  towards: 'toward',
  afterwards: 'afterward',
};
/** verbos en -ise / -yse (británico) que en EE. UU. van con z; los que se escriben con s en los dos (advise, exercise, surprise…) no están */
const ISE = [
  'organis',
  'realis',
  'recognis',
  'apologis',
  'specialis',
  'criticis',
  'emphasis',
  'summaris',
  'memoris',
  'minimis',
  'maximis',
  'prioritis',
  'categoris',
  'customis',
  'familiaris',
  'finalis',
  'globalis',
  'modernis',
  'normalis',
  'optimis',
  'personalis',
  'socialis',
  'standardis',
  'symbolis',
  'utilis',
  'visualis',
  'authoris',
  'characteris',
  'civilis',
  'colonis',
  'urbanis',
  'privatis',
  'stabilis',
  'legalis',
  'mobilis',
  'immunis',
  'hospitalis',
  'industrialis',
  'centralis',
  'harmonis',
  'sympathis',
  'analys',
  'paralys',
];
const ISE_END = /^(e|es|ed|ing|ation|ations|er|ers)$/;

function toUs(word: string): string {
  if (PAIRS[word]) return PAIRS[word];
  for (const root of OUR) {
    const uk = root.slice(0, -2) + 'our';
    if (word.startsWith(uk)) return root + word.slice(uk.length);
  }
  for (const root of RE_ENDING) {
    const uk = root.slice(0, -2) + 're';
    if (word.startsWith(uk) && word.length - uk.length <= 1) {
      const rest = word.slice(uk.length);
      return root + (rest === 'd' ? 'ed' : rest); // centred → centered (no «centerd»)
    }
    if (word === uk.slice(0, -1) + 'ing') return root + 'ing'; // centring → centering
  }
  for (const stem of ISE) {
    if (word.startsWith(stem) && ISE_END.test(word.slice(stem.length))) return stem.slice(0, -1) + 'z' + word.slice(stem.length);
  }
  // travelled, cancelled, labelling: la l doble británica en verbos de dos sílabas o más
  const ll = /^(\w*[aeiou]\w*[aeiou])ll(ed|ing|er|ers)$/.exec(word);
  // se prueba la raíz con la «ll» ya puesta (recalled → recall): las que doblan también en EE. UU. se quedan como están
  if (
    ll &&
    !/(fill|kill|spill|call|fall|sell|tell|roll|pull|well|full|install|enroll|fulfill|appall|compell|expell|propell|rebell|excell)$/.test(
      ll[1] + 'll',
    )
  )
    return `${ll[1]}l${ll[2]}`;
  return word;
}

export function normalizeEnglish(input: string): string {
  const out: string[] = [];
  const ws = input.split(' ');
  for (let i = 0; i < ws.length; i++) {
    const w = ws[i];
    const next = ws[i + 1];
    if (next === 't' && NEGATIVES[w]) {
      out.push(NEGATIVES[w], 'not');
      i++;
    } else if ((w === 'a' || w === 'p') && next === 'm') {
      out.push(w + 'm'); // «a.m.» / «p.m.» llegan como «a m» / «p m»
      i++;
    } else if (next && CLITICS[next] && CLITIC_HOSTS.has(w)) {
      out.push(toUs(w), CLITICS[next]);
      i++;
    } else if (w === 'cannot') out.push('can', 'not');
    else out.push(toUs(w));
  }
  return out.join(' ');
}
