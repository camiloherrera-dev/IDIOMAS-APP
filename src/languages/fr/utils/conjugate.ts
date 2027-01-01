/**
 * Conjugador del francés. Es la única fuente de formas verbales del curso: la app lo usa en la herramienta
 * de conjugación y el generador del curso (content-src/fr) le pide todas las formas de cada verbo para
 * reconocerlas en las frases («allé» es aller, «sachez» es savoir, «reçoivent» es recevoir).
 *
 * Personas: je · tu · il/elle/on · nous · vous · ils/elles.
 * Verbos pronominales: «se lever», «s'appeler». Los tiempos compuestos usan être con ellos.
 */

export const FR_PERSONS = ['je', 'tu', 'il/elle/on', 'nous', 'vous', 'ils/elles'] as const;
export const FR_TENSES = [
  'present',
  'passe-compose',
  'imparfait',
  'plus-que-parfait',
  'futur',
  'futur-anterieur',
  'conditionnel',
  'conditionnel-passe',
  'subjonctif',
  'subjonctif-passe',
  'imperatif',
  'passe-simple',
] as const;

export type FrPerson = (typeof FR_PERSONS)[number];
export type FrTense = (typeof FR_TENSES)[number];
/** formas: [je, tu, il/elle/on, nous, vous, ils/elles]; en el imperativo solo tu, nous y vous tienen forma */
export type Forms = [string, string, string, string, string, string];

export const TENSE_LABELS: Record<FrTense, string> = {
  present: 'Présent',
  'passe-compose': 'Passé composé',
  imparfait: 'Imparfait',
  'plus-que-parfait': 'Plus-que-parfait',
  futur: 'Futur simple',
  'futur-anterieur': 'Futur antérieur',
  conditionnel: 'Conditionnel présent',
  'conditionnel-passe': 'Conditionnel passé',
  subjonctif: 'Subjonctif présent',
  'subjonctif-passe': 'Subjonctif passé',
  imperatif: 'Impératif',
  'passe-simple': 'Passé simple (solo para leer)',
};

export const TENSE_GROUPS: { id: string; label: string; tenses: FrTense[] }[] = [
  {
    id: 'indicatif',
    label: 'Indicativo',
    tenses: ['present', 'passe-compose', 'imparfait', 'plus-que-parfait', 'futur', 'futur-anterieur', 'passe-simple'],
  },
  { id: 'conditionnel', label: 'Condicional', tenses: ['conditionnel', 'conditionnel-passe'] },
  { id: 'subjonctif', label: 'Subjuntivo', tenses: ['subjonctif', 'subjonctif-passe'] },
  { id: 'imperatif', label: 'Imperativo', tenses: ['imperatif'] },
];

/** la palabra que suele ir antes del verbo y cuándo se usa: la herramienta la muestra como pista */
export const TENSE_TRIGGERS: Partial<Record<FrTense, { word: string; hint: string }>> = {
  subjonctif: {
    word: 'que',
    hint: 'Después de il faut que, je veux que, bien que, pour que, avant que, je ne pense pas que, c’est dommage que. No va después de espérer que ni de quand.',
  },
  'subjonctif-passe': {
    word: 'que',
    hint: 'Lo mismo que el subjuntivo presente, con una acción ya terminada: bien qu’il soit parti.',
  },
  conditionnel: {
    word: 'si',
    hint: 'Si + imparfait → conditionnel: si j’avais le temps, je viendrais. También para pedir con cortesía: je voudrais.',
  },
  'conditionnel-passe': { word: 'si', hint: 'Si + plus-que-parfait → conditionnel passé: si j’avais su, je serais venu.' },
};

const VOWEL = /^[aeiouyhâàäéèêëîïôöûùüœæ]/i;
/** verbos con h aspirada: no hay elisión (je hais, je me hâte) */
const H_ASPIREE = new Set([
  'haïr',
  'hurler',
  'hausser',
  'heurter',
  'hâter',
  'hanter',
  'harceler',
  'hacher',
  'hisser',
  'hocher',
  'honnir',
]);

/** verbos que forman los tiempos compuestos con être (además de todos los pronominales) */
export const ETRE_VERBS = new Set([
  'aller',
  'venir',
  'arriver',
  'partir',
  'entrer',
  'sortir',
  'monter',
  'descendre',
  'naître',
  'mourir',
  'rester',
  'tomber',
  'retourner',
  'devenir',
  'revenir',
  'rentrer',
  'repartir',
  'redescendre',
  'remonter',
  'retomber',
  'intervenir',
  'parvenir',
  'survenir',
  'décéder',
  'apparaître',
  'passer',
  'redevenir',
  'ressortir',
  'renaître',
]);
/** verbos que también se usan con avoir (con complemento directo): j’ai sorti la poubelle, j’ai passé un examen */
export const BOTH_AUX = new Set([
  'passer',
  'sortir',
  'monter',
  'descendre',
  'rentrer',
  'retourner',
  'apparaître',
  'remonter',
  'redescendre',
  'ressortir',
]);
/** ejemplo con complemento directo (y por tanto con avoir) de cada verbo de BOTH_AUX */
const WITH_OBJECT: Record<string, string> = {
  passer: 'j’ai passé un examen',
  sortir: 'j’ai sorti la poubelle',
  monter: 'j’ai monté les valises',
  descendre: 'j’ai descendu la poubelle',
  rentrer: 'j’ai rentré la voiture',
  retourner: 'j’ai retourné la crêpe',
  remonter: 'j’ai remonté les valises',
  redescendre: 'j’ai redescendu les cartons',
  ressortir: 'j’ai ressorti mes vieux cours',
};

/** «se lever» → { verb: 'lever', pronominal: true } */
export function splitPronominal(input: string): { verb: string; pronominal: boolean } {
  const v = input.trim().toLowerCase().replace(/’/g, "'");
  if (v.startsWith('se ')) return { verb: v.slice(3).trim(), pronominal: true };
  if (v.startsWith("s'")) return { verb: v.slice(2).trim(), pronominal: true };
  return { verb: v, pronominal: false };
}

// ---------------------------------------------------------------------------------------------------- irregulares

interface Irregular {
  /** presente completo */
  present: Forms;
  /** raíz del futuro y del condicional, sin terminación: ir, ser, aur… */
  futur?: string;
  /** participio pasado (masculino singular) */
  pp: string;
  /** subjuntivo completo, si no se deduce del presente */
  subj?: Forms;
  /** imperativo tu/nous/vous, si no se deduce del presente */
  imp?: [string, string, string];
  /** raíz del imparfait, si no sale de «nous» del presente */
  imparfait?: string;
  /** passé simple: raíz y tipo de terminación */
  ps: [string, 'a' | 'i' | 'u' | 'in'];
  /** passé simple escrito entero, cuando las terminaciones no son las del tipo; null si el verbo no lo tiene */
  psForms?: Forms | null;
  /** femenino del participio, si no es pp + e (dissous → dissoute) */
  ppFem?: string;
  /** participio presente, si no sale de «nous» */
  ppres?: string;
  /** verbo impersonal (solo il) */
  impersonal?: boolean;
}

const F = (s: string) => s.split(' ') as Forms;

const IRREGULAR: Record<string, Irregular> = {
  être: {
    present: F('suis es est sommes êtes sont'),
    futur: 'ser',
    pp: 'été',
    subj: F('sois sois soit soyons soyez soient'),
    imp: ['sois', 'soyons', 'soyez'],
    imparfait: 'ét',
    ps: ['f', 'u'],
    ppres: 'étant',
  },
  avoir: {
    present: F('ai as a avons avez ont'),
    futur: 'aur',
    pp: 'eu',
    subj: F('aie aies ait ayons ayez aient'),
    imp: ['aie', 'ayons', 'ayez'],
    ps: ['e', 'u'],
    ppres: 'ayant',
  },
  aller: {
    present: F('vais vas va allons allez vont'),
    futur: 'ir',
    pp: 'allé',
    subj: F('aille ailles aille allions alliez aillent'),
    imp: ['va', 'allons', 'allez'],
    ps: ['all', 'a'],
  },
  faire: {
    present: F('fais fais fait faisons faites font'),
    futur: 'fer',
    pp: 'fait',
    subj: F('fasse fasses fasse fassions fassiez fassent'),
    ps: ['f', 'i'],
  },
  dire: { present: F('dis dis dit disons dites disent'), pp: 'dit', ps: ['d', 'i'] },
  pouvoir: {
    present: F('peux peux peut pouvons pouvez peuvent'),
    futur: 'pourr',
    pp: 'pu',
    subj: F('puisse puisses puisse puissions puissiez puissent'),
    imp: ['', '', ''],
    ps: ['p', 'u'],
  },
  vouloir: {
    present: F('veux veux veut voulons voulez veulent'),
    futur: 'voudr',
    pp: 'voulu',
    subj: F('veuille veuilles veuille voulions vouliez veuillent'),
    imp: ['veuille', 'veuillons', 'veuillez'],
    ps: ['voul', 'u'],
  },
  devoir: {
    present: F('dois dois doit devons devez doivent'),
    futur: 'devr',
    pp: 'dû',
    subj: F('doive doives doive devions deviez doivent'),
    ps: ['d', 'u'],
  },
  savoir: {
    present: F('sais sais sait savons savez savent'),
    futur: 'saur',
    pp: 'su',
    subj: F('sache saches sache sachions sachiez sachent'),
    imp: ['sache', 'sachons', 'sachez'],
    ps: ['s', 'u'],
    ppres: 'sachant',
  },
  voir: {
    present: F('vois vois voit voyons voyez voient'),
    futur: 'verr',
    pp: 'vu',
    subj: F('voie voies voie voyions voyiez voient'),
    ps: ['v', 'i'],
  },
  prévoir: {
    present: F('prévois prévois prévoit prévoyons prévoyez prévoient'),
    futur: 'prévoir',
    pp: 'prévu',
    subj: F('prévoie prévoies prévoie prévoyions prévoyiez prévoient'),
    ps: ['prév', 'i'],
  },
  croire: {
    present: F('crois crois croit croyons croyez croient'),
    pp: 'cru',
    subj: F('croie croies croie croyions croyiez croient'),
    ps: ['cr', 'u'],
  },
  boire: {
    present: F('bois bois boit buvons buvez boivent'),
    pp: 'bu',
    subj: F('boive boives boive buvions buviez boivent'),
    ps: ['b', 'u'],
  },
  recevoir: {
    present: F('reçois reçois reçoit recevons recevez reçoivent'),
    futur: 'recevr',
    pp: 'reçu',
    subj: F('reçoive reçoives reçoive recevions receviez reçoivent'),
    ps: ['reç', 'u'],
  },
  envoyer: { present: F('envoie envoies envoie envoyons envoyez envoient'), futur: 'enverr', pp: 'envoyé', ps: ['envoy', 'a'] },
  renvoyer: {
    present: F('renvoie renvoies renvoie renvoyons renvoyez renvoient'),
    futur: 'renverr',
    pp: 'renvoyé',
    ps: ['renvoy', 'a'],
  },
  courir: { present: F('cours cours court courons courez courent'), futur: 'courr', pp: 'couru', ps: ['cour', 'u'] },
  mourir: {
    present: F('meurs meurs meurt mourons mourez meurent'),
    futur: 'mourr',
    pp: 'mort',
    subj: F('meure meures meure mourions mouriez meurent'),
    ps: ['mour', 'u'],
  },
  naître: { present: F('nais nais naît naissons naissez naissent'), futur: 'naîtr', pp: 'né', ps: ['naqu', 'i'] },
  vivre: { present: F('vis vis vit vivons vivez vivent'), pp: 'vécu', ps: ['véc', 'u'] },
  lire: { present: F('lis lis lit lisons lisez lisent'), pp: 'lu', ps: ['l', 'u'] },
  plaire: { present: F('plais plais plaît plaisons plaisez plaisent'), pp: 'plu', ps: ['pl', 'u'] },
  taire: { present: F('tais tais tait taisons taisez taisent'), pp: 'tu', ps: ['t', 'u'] },
  rire: { present: F('ris ris rit rions riez rient'), pp: 'ri', ps: ['r', 'i'] },
  sourire: { present: F('souris souris sourit sourions souriez sourient'), pp: 'souri', ps: ['sour', 'i'] },
  suivre: { present: F('suis suis suit suivons suivez suivent'), pp: 'suivi', ps: ['suiv', 'i'] },
  fuir: {
    present: F('fuis fuis fuit fuyons fuyez fuient'),
    pp: 'fui',
    subj: F('fuie fuies fuie fuyions fuyiez fuient'),
    ps: ['fu', 'i'],
  },
  asseoir: {
    present: F('assieds assieds assied asseyons asseyez asseyent'),
    futur: 'assiér',
    pp: 'assis',
    subj: F('asseye asseyes asseye asseyions asseyiez asseyent'),
    ps: ['ass', 'i'],
  },
  falloir: {
    present: F('- - faut - - -'),
    futur: 'faudr',
    pp: 'fallu',
    subj: F('- - faille - - -'),
    imparfait: 'fall',
    ps: ['fall', 'u'],
    impersonal: true,
  },
  pleuvoir: {
    present: F('- - pleut - - -'),
    futur: 'pleuvr',
    pp: 'plu',
    subj: F('- - pleuve - - -'),
    imparfait: 'pleuv',
    ps: ['pl', 'u'],
    impersonal: true,
  },
  valoir: {
    present: F('vaux vaux vaut valons valez valent'),
    futur: 'vaudr',
    pp: 'valu',
    subj: F('vaille vailles vaille valions valiez vaillent'),
    ps: ['val', 'u'],
  },
  conclure: { present: F('conclus conclus conclut concluons concluez concluent'), pp: 'conclu', ps: ['concl', 'u'] },
  inclure: { present: F('inclus inclus inclut incluons incluez incluent'), pp: 'inclus', ps: ['incl', 'u'] },
  résoudre: { present: F('résous résous résout résolvons résolvez résolvent'), pp: 'résolu', ps: ['résol', 'u'] },
  vaincre: { present: F('vaincs vaincs vainc vainquons vainquez vainquent'), pp: 'vaincu', ps: ['vainqu', 'i'] },
  convaincre: {
    present: F('convaincs convaincs convainc convainquons convainquez convainquent'),
    pp: 'convaincu',
    ps: ['convainqu', 'i'],
  },
  suffire: {
    present: F('suffis suffis suffit suffisons suffisez suffisent'),
    pp: 'suffi',
    ps: ['suff', 'i'],
  },
  émouvoir: {
    present: F('émeus émeus émeut émouvons émouvez émeuvent'),
    futur: 'émouvr',
    pp: 'ému',
    subj: F('émeuve émeuves émeuve émouvions émouviez émeuvent'),
    ps: ['ém', 'u'],
  },
  promouvoir: {
    present: F('promeus promeus promeut promouvons promouvez promeuvent'),
    futur: 'promouvr',
    pp: 'promu',
    subj: F('promeuve promeuves promeuve promouvions promouviez promeuvent'),
    ps: ['prom', 'u'],
  },
  haïr: {
    present: F('hais hais hait haïssons haïssez haïssent'),
    pp: 'haï',
    ps: ['ha', 'i'],
    // con diéresis no lleva circunflejo
    psForms: F('haïs haïs haït haïmes haïtes haïrent'),
  },
  bouillir: { present: F('bous bous bout bouillons bouillez bouillent'), pp: 'bouilli', ps: ['bouill', 'i'] },
  exclure: { present: F('exclus exclus exclut excluons excluez excluent'), pp: 'exclu', ps: ['excl', 'u'] },
  traire: {
    present: F('trais trais trait trayons trayez traient'),
    pp: 'trait',
    subj: F('traie traies traie trayions trayiez traient'),
    ps: ['', 'i'],
    psForms: null,
  },
  coudre: { present: F('couds couds coud cousons cousez cousent'), pp: 'cousu', ps: ['cous', 'i'] },
  croître: {
    present: F('croîs croîs croît croissons croissez croissent'),
    futur: 'croîtr',
    pp: 'crû',
    ps: ['cr', 'u'],
    psForms: F('crûs crûs crût crûmes crûtes crûrent'),
  },
  accroître: {
    present: F('accrois accrois accroît accroissons accroissez accroissent'),
    futur: 'accroîtr',
    pp: 'accru',
    ps: ['accr', 'u'],
  },
  décroître: {
    present: F('décrois décrois décroît décroissons décroissez décroissent'),
    futur: 'décroîtr',
    pp: 'décru',
    ps: ['décr', 'u'],
  },
  dissoudre: {
    present: F('dissous dissous dissout dissolvons dissolvez dissolvent'),
    pp: 'dissous',
    ppFem: 'dissoute',
    ps: ['dissol', 'u'],
    psForms: null,
  },
  absoudre: {
    present: F('absous absous absout absolvons absolvez absolvent'),
    pp: 'absous',
    ppFem: 'absoute',
    ps: ['absol', 'u'],
    psForms: null,
  },
  maudire: { present: F('maudis maudis maudit maudissons maudissez maudissent'), pp: 'maudit', ps: ['maud', 'i'] },
  vêtir: { present: F('vêts vêts vêt vêtons vêtez vêtent'), pp: 'vêtu', ps: ['vêt', 'i'] },
  pourvoir: { present: F('pourvois pourvois pourvoit pourvoyons pourvoyez pourvoient'), pp: 'pourvu', ps: ['pourv', 'u'] },
  mouvoir: {
    present: F('meus meus meut mouvons mouvez meuvent'),
    futur: 'mouvr',
    pp: 'mû',
    subj: F('meuve meuves meuve mouvions mouviez meuvent'),
    ps: ['m', 'u'],
  },
  acquérir: {
    present: F('acquiers acquiers acquiert acquérons acquérez acquièrent'),
    futur: 'acquerr',
    pp: 'acquis',
    subj: F('acquière acquières acquière acquérions acquériez acquièrent'),
    ps: ['acqu', 'i'],
  },
};

/** familias que se conjugan como un modelo: «apprendre» como «prendre» */
/** terminan como «partir» o «sortir» pero son regulares en -ir: je répartis, nous répartissons */
const NOT_LIKE_PARTIR = new Set(['répartir', 'assortir', 'désassortir', 'réassortir', 'asservir', 'impartir']);

const FAMILIES: [RegExp, string][] = [
  [/^(.*)prendre$/, 'prendre'],
  [/^(.*)mettre$/, 'mettre'],
  [/^(.*)(venir|tenir)$/, 'venir'],
  [/^(.*)(connaître|paraître)$/, 'connaître'],
  [/^(.*)(écrire|crire)$/, 'écrire'],
  [/^(.*)(duire|struire|truire|cuire|nuire|luire)$/, 'conduire'],
  [/^(.*)(eindre|aindre|oindre)$/, 'peindre'],
  [/^(.*)(ouvrir|offrir|souffrir|couvrir|cueillir)$/, 'ouvrir'],
  [/^(.*)(partir|sortir|dormir|sentir|servir|mentir)$/, 'partir'],
  [/^(.*)(cevoir)$/, 'cevoir'],
  [/^(.*)(battre)$/, 'battre'],
  [/^(.*)(rompre)$/, 'rompre'],
  [/^(.*)(dire)$/, 'dire'],
  [/^(.*)(voir)$/, 'voir'],
  [/^(.*)(faire)$/, 'faire'],
  [/^(.*)(lire)$/, 'lire'],
  [/^(.*)(suivre)$/, 'suivre'],
  [/^(.*)(vivre)$/, 'vivre'],
  [/^(.*)(courir)$/, 'courir'],
  [/^(.*)(plaire)$/, 'plaire'],
  [/^(.*)(envoyer)$/, 'envoyer'],
  [/^(.*)(fuir)$/, 'fuir'],
  [/^(.*)(bouillir)$/, 'bouillir'],
  [/^(.*)(traire)$/, 'traire'],
  [/^(.*)(coudre)$/, 'coudre'],
  [/^(.*)(vêtir)$/, 'vêtir'],
  [/^(.*)(naître)$/, 'naître'],
  [/^(.*)(quérir)$/, 'quérir'],
];

function family(verb: string): { model: string; prefix: string; root?: string } | null {
  for (const [re, model] of FAMILIES) {
    const m = re.exec(verb);
    if (m && !(model === 'partir' && NOT_LIKE_PARTIR.has(verb))) return { model, prefix: m[1], root: m[2] };
  }
  return null;
}

/** irregular de familia: genera la tabla desde el modelo */
function familyIrregular(verb: string): Irregular | null {
  const f = family(verb);
  if (!f) return null;
  const p = f.prefix;
  const P = (s: string) =>
    F(
      s
        .split(' ')
        .map((w) => p + w)
        .join(' '),
    );
  switch (f.model) {
    case 'prendre':
      return {
        present: P('prends prends prend prenons prenez prennent'),
        pp: p + 'pris',
        subj: P('prenne prennes prenne prenions preniez prennent'),
        ps: [p + 'pr', 'i'],
      };
    case 'mettre':
      return { present: P('mets mets met mettons mettez mettent'), pp: p + 'mis', ps: [p + 'm', 'i'] };
    case 'venir': {
      const r = f.root === 'tenir' ? 't' : 'v';
      const Q = (s: string) =>
        F(
          s
            .split(' ')
            .map((w) => p + r + w)
            .join(' '),
        );
      return {
        present: Q('iens iens ient enons enez iennent'),
        futur: p + r + 'iendr',
        pp: p + r + 'enu',
        subj: Q('ienne iennes ienne enions eniez iennent'),
        ps: [p + r, 'in'],
      };
    }
    case 'connaître': {
      const r = f.root === 'paraître' ? 'par' : 'conn';
      const Q = (s: string) =>
        F(
          s
            .split(' ')
            .map((w) => p + r + w)
            .join(' '),
        );
      return { present: Q('ais ais aît aissons aissez aissent'), futur: p + r + 'aîtr', pp: p + r + 'u', ps: [p + r, 'u'] };
    }
    case 'écrire': {
      const r = p + f.root!.slice(0, -2); // écri / (dé)cri
      return { present: F(`${r}s ${r}s ${r}t ${r}vons ${r}vez ${r}vent`), pp: r + 't', ps: [r + 'v', 'i'] };
    }
    case 'conduire': {
      const r = p + f.root!.slice(0, -3); // condu
      // nuire y luire: participio sin t (j’ai nui, il a lui)
      const pp = /(nuire|luire)$/.test(verb) ? r + 'i' : r + 'it';
      return { present: F(`${r}is ${r}is ${r}it ${r}isons ${r}isez ${r}isent`), pp, ps: [r + 'is', 'i'] };
    }
    case 'peindre': {
      const r = p + f.root!.slice(0, -4); // pei / crai / rejoi
      return { present: F(`${r}ns ${r}ns ${r}nt ${r}gnons ${r}gnez ${r}gnent`), pp: r + 'nt', ps: [r + 'gn', 'i'] };
    }
    case 'ouvrir': {
      const root = p + f.root!;
      if (f.root === 'cueillir') {
        const r = p + 'cueill';
        return { present: F(`${r}e ${r}es ${r}e ${r}ons ${r}ez ${r}ent`), futur: r + 'er', pp: r + 'i', ps: [r, 'i'] };
      }
      const r = root.slice(0, -2); // ouvr
      const pp = root.slice(0, -3) + 'ert'; // ouvert
      return { present: F(`${r}e ${r}es ${r}e ${r}ons ${r}ez ${r}ent`), pp, ps: [r, 'i'] };
    }
    case 'partir': {
      const root = p + f.root!;
      const r = root.slice(0, -2); // part
      const short = r.slice(0, -1); // par
      return { present: F(`${short}s ${short}s ${short}t ${r}ons ${r}ez ${r}ent`), pp: r + 'i', ps: [r, 'i'] };
    }
    case 'cevoir': {
      const r = p + 'ce';
      return {
        present: F(`${p}çois ${p}çois ${p}çoit ${r}vons ${r}vez ${p}çoivent`),
        futur: r + 'vr',
        pp: p + 'çu',
        subj: F(`${p}çoive ${p}çoives ${p}çoive ${r}vions ${r}viez ${p}çoivent`),
        ps: [p + 'ç', 'u'],
      };
    }
    case 'battre':
      return { present: P('bats bats bat battons battez battent'), pp: p + 'battu', ps: [p + 'batt', 'i'] };
    case 'rompre':
      return { present: P('romps romps rompt rompons rompez rompent'), pp: p + 'rompu', ps: [p + 'romp', 'i'] };
    case 'dire': {
      // contredire, interdire, prédire: vous …disez; redire: vous redites
      const vous = p === 're' ? 'dites' : 'disez';
      return { present: F(`${p}dis ${p}dis ${p}dit ${p}disons ${p}${vous} ${p}disent`), pp: p + 'dit', ps: [p + 'd', 'i'] };
    }
    case 'quérir':
      return {
        present: P('quiers quiers quiert quérons quérez quièrent'),
        futur: p + 'querr',
        pp: p + 'quis',
        subj: P('quière quières quière quérions quériez quièrent'),
        ps: [p + 'qu', 'i'],
      };
    default: {
      const base = IRREGULAR[f.model];
      if (!base || !p) return base ?? null;
      const add = (s: string) => (s === '-' || !s ? s : p + s);
      return {
        ...base,
        present: base.present.map(add) as Forms,
        subj: base.subj?.map(add) as Forms | undefined,
        imp: base.imp?.map(add) as [string, string, string] | undefined,
        futur: base.futur ? p + base.futur : undefined,
        imparfait: base.imparfait ? p + base.imparfait : undefined,
        pp: p + base.pp,
        ps: [p + base.ps[0], base.ps[1]],
        psForms: base.psForms ? (base.psForms.map(add) as Forms) : base.psForms,
        ppres: base.ppres ? p + base.ppres : undefined,
      };
    }
  }
}

function irregular(verb: string): Irregular | null {
  return IRREGULAR[verb] ?? familyIrregular(verb);
}

// ---------------------------------------------------------------------------------------------------- regulares

/**
 * Verbos en -ir y -re comprobados como regulares. Un -ir o -re que no esté aquí ni en IRREGULAR o FAMILIES no se da
 * por bueno: `allForms` no devuelve nada, el generador avisa y la herramienta lo advierte. Los -er son regulares.
 */
const REGULAR_IR = new Set(
  (
    'abolir aboutir accomplir accroupir adoucir affaiblir affranchir agir agrandir alourdir alunir amaigrir amerrir amincir ' +
    'amortir anéantir aplatir appauvrir applaudir approfondir arrondir assainir asservir assombrir assortir assoupir ' +
    'assouplir assourdir attendrir atterrir avertir bâtir bénir blanchir blêmir blottir bondir brandir brunir chérir ' +
    'choisir compatir convertir définir démolir désassortir désobéir désunir divertir durcir éblouir éclaircir élargir ' +
    'embellir endurcir enfouir engloutir enhardir enlaidir enrichir ensevelir envahir épaissir épanouir établir évanouir ' +
    'faiblir farcir finir fleurir flétrir fournir fraîchir franchir frémir garantir garnir gémir grandir gravir grossir ' +
    'guérir impartir intervertir invertir investir jaillir jaunir jouir maigrir meurtrir mincir moisir mugir munir mûrir ' +
    'noircir nourrir obéir obscurcir pâlir périr pervertir pétrir polir pourrir punir raccourcir raffermir rafraîchir ' +
    'raidir rajeunir ralentir ravir réagir réassortir rebondir reconvertir refroidir réfléchir réjouir rejaillir remplir répartir ' +
    'resplendir rétablir retentir rétrécir réunir réussir rôtir rougir rugir saisir salir sévir subir subvertir surgir ' +
    'tapir tarir ternir trahir unir verdir vernir vieillir vomir'
  ).split(' '),
);
const REGULAR_RE = new Set(
  (
    'attendre condescendre confondre correspondre défendre démordre dépendre descendre détendre distendre entendre étendre ' +
    'fendre fondre mordre morfondre pendre perdre pondre pourfendre prétendre redescendre refondre rendre répandre ' +
    'répondre revendre sous-entendre suspendre tendre tondre tordre vendre'
  ).split(' '),
);

/** verbos en -eler y -eter que cambian la e por è (los demás doblan la consonante: appelle, jette) */
const E_GRAVE = new Set([
  'acheter',
  'racheter',
  'geler',
  'dégeler',
  'congeler',
  'surgeler',
  'peler',
  'modeler',
  'haleter',
  'harceler',
  'marteler',
  'ciseler',
  'écarteler',
  'fureter',
  'corseter',
  'crocheter',
  'démanteler',
]);

/** raíz del verbo en -er delante de una terminación muda (-e, -es, -ent, y todo el futuro) */
function muteStem(verb: string): string[] {
  const stem = verb.slice(0, -2);
  // e + consonante + er: lever → lèv-, appeler → appell-
  let m = /^(.*)e([bcdfgjklmnpqstvz]|ch)$/.exec(stem);
  if (m && !stem.endsWith('é')) {
    const [, head, c] = m;
    if ((c === 'l' || c === 't') && !E_GRAVE.has(verb)) return [head + 'e' + c + c];
    return [head + 'è' + c];
  }
  // é + consonante(s) + er: préférer → préfèr-, célébrer → célèbr-
  m = /^(.*)é([bcdfgjklmnpqrstvz]|ch|gn|qu|gu|[bcdfgptv][rl])$/.exec(stem);
  if (m) return [m[1] + 'è' + m[2]];
  // -oyer, -uyer: y → i (nettoie, essuie); -ayer: las dos (paie, paye)
  if (/[ou]y$/.test(stem) && verb !== 'envoyer') return [stem.slice(0, -1) + 'i'];
  if (/ay$/.test(stem)) return [stem.slice(0, -1) + 'i', stem];
  return [stem];
}

/** el futuro de los verbos en é…er conserva la é (préférerai); se acepta también la è de la ortografía de 1990 */
function futurStems(verb: string): string[] {
  const ir = irregular(verb);
  if (ir?.futur) return [ir.futur];
  if (verb.endsWith('er')) {
    const stem = verb.slice(0, -2);
    if (/é([bcdfgjklmnpqrstvz]|ch|gn|qu|gu|[bcdfgptv][rl])$/.test(stem)) return [verb, muteStem(verb)[0] + 'er'];
    return muteStem(verb).map((s) => s + 'er');
  }
  if (verb.endsWith('re')) return [verb.slice(0, -1)];
  return [verb];
}

/** antes de -a y -o: commenç-, mange- */
function softStem(stem: string, ending: string): string {
  if (!/^[aoâ]/.test(ending)) return stem;
  if (stem.endsWith('c')) return stem.slice(0, -1) + 'ç';
  if (stem.endsWith('g')) return stem + 'e';
  return stem;
}

function regularPresent(verb: string): Forms | null {
  if (verb.endsWith('er')) {
    const stem = verb.slice(0, -2);
    const mute = muteStem(verb)[0];
    return [mute + 'e', mute + 'es', mute + 'e', softStem(stem, 'ons') + 'ons', stem + 'ez', mute + 'ent'];
  }
  if (verb.endsWith('ir')) {
    const s = verb.slice(0, -2);
    return [s + 'is', s + 'is', s + 'it', s + 'issons', s + 'issez', s + 'issent'];
  }
  if (verb.endsWith('re')) {
    // attendre, vendre, répondre, perdre
    const s = verb.slice(0, -2);
    return [s + 's', s + 's', s, s + 'ons', s + 'ez', s + 'ent'];
  }
  return null;
}

/** variantes de -ayer en presente (paie / paye) */
function presentVariants(verb: string): Forms[] {
  const p = present(verb);
  if (!p) return [];
  if (verb.endsWith('ayer')) {
    const stem = verb.slice(0, -2);
    return [p, [stem + 'e', stem + 'es', stem + 'e', p[3], p[4], stem + 'ent']];
  }
  return [p];
}

function present(verb: string): Forms | null {
  return irregular(verb)?.present ?? regularPresent(verb);
}

function feminineParticiple(verb: string, pp: string): string {
  const own = irregular(verb)?.ppFem;
  if (own) return own;
  return (pp.endsWith('û') ? pp.slice(0, -1) + 'u' : pp) + 'e'; // dû → due, crû → crue
}

function pluralParticiple(pp: string): string {
  if (pp.endsWith('s')) return pp;
  // dû → dus, mû → mus: el circunflejo solo va en el masculino singular (crû conserva «crûs»)
  if (/(^|re)(dû|mû)$/.test(pp)) return pp.slice(0, -1) + 'us';
  return pp + 's';
}

function pastParticiple(verb: string): string | null {
  const ir = irregular(verb);
  if (ir) return ir.pp;
  if (verb.endsWith('er')) return verb.slice(0, -2) + 'é';
  if (verb.endsWith('ir')) return verb.slice(0, -2) + 'i';
  if (verb.endsWith('re')) return verb.slice(0, -2) + 'u';
  return null;
}

/** raíz de «nous» sin -ons, para el imparfait y el participio presente */
function nousStem(verb: string): string | null {
  const p = present(verb);
  if (!p || p[3] === '-') return null;
  return p[3].slice(0, -3);
}

function imparfaitStem(verb: string): string | null {
  return irregular(verb)?.imparfait ?? nousStem(verb);
}

const IMP_END = ['ais', 'ais', 'ait', 'ions', 'iez', 'aient'];
const FUT_END = ['ai', 'as', 'a', 'ons', 'ez', 'ont'];
const PS_END: Record<'a' | 'i' | 'u' | 'in', string[]> = {
  a: ['ai', 'as', 'a', 'âmes', 'âtes', 'èrent'],
  i: ['is', 'is', 'it', 'îmes', 'îtes', 'irent'],
  u: ['us', 'us', 'ut', 'ûmes', 'ûtes', 'urent'],
  in: ['ins', 'ins', 'int', 'înmes', 'întes', 'inrent'],
};

function imparfait(verb: string): Forms | null {
  const s = imparfaitStem(verb);
  if (!s) return null;
  // mange- / commenç- solo delante de a; delante de i vuelve la raíz normal (mangions, commencions)
  const plain = verb.endsWith('er') && !irregular(verb) ? verb.slice(0, -2) : s;
  return IMP_END.map((e) => (e.startsWith('a') ? softStem(plain, e) : plain) + e) as Forms;
}

function futur(verb: string, stemIndex = 0): Forms {
  const s = futurStems(verb)[stemIndex] ?? futurStems(verb)[0];
  return FUT_END.map((e) => s + e) as Forms;
}

function conditionnel(verb: string, stemIndex = 0): Forms {
  const s = futurStems(verb)[stemIndex] ?? futurStems(verb)[0];
  return IMP_END.map((e) => s + e) as Forms;
}

function subjonctif(verb: string): Forms | null {
  const ir = irregular(verb);
  if (ir?.subj) return ir.subj;
  const p = present(verb);
  const imp = imparfait(verb);
  if (!p || !imp) return null;
  const s = p[5].slice(0, -3); // ils parl-ent
  return [s + 'e', s + 'es', s + 'e', imp[3], imp[4], s + 'ent'];
}

function imperatif(verb: string): [string, string, string] | null {
  const ir = irregular(verb);
  if (ir?.impersonal) return null;
  if (ir?.imp) return ir.imp[0] ? ir.imp : null;
  const p = present(verb);
  if (!p) return null;
  let tu = p[1];
  // verbos en -er (y ouvrir, offrir, cueillir…) pierden la s: parle, ouvre, va
  if (tu.endsWith('es') || verb === 'aller') tu = tu.slice(0, -1);
  return [tu, p[3], p[4]];
}

function passeSimple(verb: string): Forms | null {
  const ir = irregular(verb);
  if (ir) {
    if (ir.psForms !== undefined) return ir.psForms;
    const [stem, kind] = ir.ps;
    return PS_END[kind].map((e) => stem + e) as Forms;
  }
  if (verb.endsWith('er')) {
    const s = verb.slice(0, -2);
    return PS_END.a.map((e, i) => (i === 5 ? s : softStem(s, e)) + e) as Forms;
  }
  return PS_END.i.map((e) => verb.slice(0, -2) + e) as Forms;
}

export function participle(verb: string): string | null {
  return pastParticiple(splitPronominal(verb).verb);
}

export function presentParticiple(verb: string): string | null {
  const v = splitPronominal(verb).verb;
  const ir = irregular(v);
  if (ir?.ppres) return ir.ppres;
  const s = nousStem(v);
  if (!s) return null;
  return softStem(s, 'ant') + 'ant';
}

/** [masculino, femenino, masculino plural, femenino plural] del participio */
export function agreement(input: string): string[] {
  const { verb } = splitPronominal(input);
  const pp = pastParticiple(verb);
  if (!pp) return [];
  const fem = feminineParticiple(verb, pp);
  return [pp, fem, pluralParticiple(pp), fem + 's'];
}

/** auxiliar de los tiempos compuestos */
export function auxiliary(verb: string): 'être' | 'avoir' {
  const { verb: v, pronominal } = splitPronominal(verb);
  return pronominal || ETRE_VERBS.has(v) ? 'être' : 'avoir';
}

/** lo que la herramienta dice del passé composé del verbo */
export function auxiliaryNote(input: string): string {
  const { verb, pronominal } = splitPronominal(input);
  const base = `passé composé con ${auxiliary(input)}`;
  if (pronominal || !BOTH_AUX.has(verb)) return base;
  const example = WITH_OBJECT[verb];
  return example ? `${base}; con avoir si lleva complemento directo (${example})` : `${base}; a veces también con avoir`;
}

const REFLEXIVE = ['me', 'te', 'se', 'nous', 'vous', 'se'];

function elide(word: string, next: string, verb?: string): string {
  // la h aspirada es la del propio verbo: ante el auxiliar sí hay elisión (j’ai haï, il s’est hâté)
  const blocked = verb && H_ASPIREE.has(verb) && /^h/i.test(next);
  if (!blocked && VOWEL.test(next) && /^(je|me|te|se)$/.test(word)) return word.slice(0, -1) + '’';
  return word + ' ';
}

function compound(verb: string, auxTense: 'present' | 'imparfait' | 'futur' | 'conditionnel' | 'subjonctif'): Forms | null {
  const aux = auxiliary(verb);
  const v = splitPronominal(verb).verb;
  const pp = pastParticiple(v);
  if (!pp) return null;
  const a = rawConjugate(aux, auxTense);
  if (!a) return null;
  return a.map((x, i) => {
    if (x === '-') return '-';
    // con être el participio concuerda: se muestra la forma masculina con la marca del plural
    const part = aux === 'être' && i >= 3 ? pluralParticiple(pp) : pp;
    return `${x} ${part}`;
  }) as Forms;
}

function rawConjugate(verb: string, tense: FrTense): Forms | null {
  const ir = irregular(verb);
  const only3 = (f: Forms | null): Forms | null => (f && ir?.impersonal ? (f.map((x, i) => (i === 2 ? x : '-')) as Forms) : f);
  switch (tense) {
    case 'present':
      return present(verb);
    case 'imparfait':
      return only3(imparfait(verb));
    case 'futur':
      return only3(futur(verb));
    case 'conditionnel':
      return only3(conditionnel(verb));
    case 'subjonctif':
      return subjonctif(verb);
    case 'passe-simple':
      return only3(passeSimple(verb));
    case 'imperatif': {
      const i = imperatif(verb);
      return i ? ['-', i[0], '-', i[1], i[2], '-'] : null;
    }
    case 'passe-compose':
      return only3(compound(verb, 'present'));
    case 'plus-que-parfait':
      return only3(compound(verb, 'imparfait'));
    case 'futur-anterieur':
      return only3(compound(verb, 'futur'));
    case 'conditionnel-passe':
      return only3(compound(verb, 'conditionnel'));
    case 'subjonctif-passe':
      return only3(compound(verb, 'subjonctif'));
  }
}

/** formas del verbo (sin pronombre sujeto); en los pronominales con su pronombre: «me lève», «nous sommes levés» */
export function conjugateAll(input: string, tense: FrTense): Forms | null {
  const { verb, pronominal } = splitPronominal(input);
  const isCompound = tense !== 'passe-simple' && tense.includes('-');
  let forms = isCompound ? compound(input, tenseAux(tense)) : rawConjugate(verb, tense);
  if (!forms) return null;
  if (irregular(verb)?.impersonal) forms = forms.map((x, i) => (i === 2 ? x : '-')) as Forms;
  if (!pronominal) return forms;
  if (tense === 'imperatif') {
    const i = imperatif(verb);
    if (!i) return null;
    return ['-', `${i[0]}-toi`, '-', `${i[1]}-nous`, `${i[2]}-vous`, '-'];
  }
  return forms.map((f, i) => (f === '-' ? f : (elide(REFLEXIVE[i], f, verb) + f).replace('’ ', '’'))) as Forms;
}

function tenseAux(t: FrTense): 'present' | 'imparfait' | 'futur' | 'conditionnel' | 'subjonctif' {
  return (
    {
      'passe-compose': 'present',
      'plus-que-parfait': 'imparfait',
      'futur-anterieur': 'futur',
      'conditionnel-passe': 'conditionnel',
      'subjonctif-passe': 'subjonctif',
    } as const
  )[t as 'passe-compose'];
}

/** pronombre sujeto con elisión: «j’aime», «je parle», «il/elle/on parle» */
export function withSubject(person: number, form: string, verb: string): string {
  if (!form || form === '-') return '';
  const subj = person === 2 && isImpersonal(verb) ? 'il' : FR_PERSONS[person];
  if (subj === 'je') return elide('je', form, splitPronominal(verb).verb).endsWith('’') ? `j’${form}` : `je ${form}`;
  return `${subj} ${form}`;
}

/** falloir, pleuvoir: solo se conjugan con «il» */
export function isImpersonal(input: string): boolean {
  return Boolean(irregular(splitPronominal(input).verb)?.impersonal);
}

/** «que je parle», «qu’il vienne». El condicional va sin «si»: nunca se dice «si je serais» */
export function withTrigger(full: string, tense: FrTense): string {
  if (!full || !tense.startsWith('subjonctif')) return full;
  return (VOWEL.test(full) ? 'qu’' : 'que ') + full;
}

export function conjugate(verb: string, person: FrPerson, tense: FrTense): string | null {
  const f = conjugateAll(verb, tense);
  if (!f) return null;
  const v = f[FR_PERSONS.indexOf(person)];
  return v === '-' ? null : v;
}

export function isIrregular(verb: string): boolean {
  const v = splitPronominal(verb).verb;
  return Boolean(irregular(v)) || (v.endsWith('er') && muteStem(v)[0] !== v.slice(0, -2));
}

export function isKnownVerb(verb: string): boolean {
  const v = splitPronominal(verb).verb;
  return Boolean(irregular(v)) || /(er|ir|re)$/.test(v);
}

/** las formas del conjugador son de fiar: irregular conocido, -er o regular comprobado */
export function isReliable(input: string): boolean {
  const v = splitPronominal(input).verb;
  return Boolean(irregular(v)) || v.endsWith('er') || REGULAR_IR.has(v) || REGULAR_RE.has(v);
}

const plain = (s: string) => s.trim().toLowerCase().replace(/’/g, "'").normalize('NFD').replace(/\p{M}/gu, '');

/** el verbo de `known` que alguien quiso escribir sin tildes o con otro apóstrofo («etre», «s'appeler») */
export function resolveVerb(input: string, known: Iterable<string>): string {
  const typed = input.trim().toLowerCase().replace(/’/g, "'");
  const list = [...known];
  const match = list.find((v) => v.replace(/’/g, "'") === typed) ?? list.find((v) => plain(v) === plain(typed));
  if (match) return match;
  const { verb, pronominal } = splitPronominal(typed);
  if (!pronominal) return typed;
  const base = list.find((v) => plain(v) === plain(verb));
  return base ? typed.slice(0, -verb.length) + base : typed;
}

/** infinitivos que el conjugador conoce por su nombre, para buscarlos sin tildes */
export function listedVerbs(): string[] {
  return [...new Set([...Object.keys(IRREGULAR), ...REGULAR_IR, ...REGULAR_RE, ...E_GRAVE, ...H_ASPIREE, ...ETRE_VERBS])];
}

/** todas las formas simples del verbo, más el participio con su concordancia y el participio presente.
 *  Sirve para reconocerlo en un texto: «allées» es aller, «fassiez» es faire. */
export function allForms(input: string): string[] {
  const { verb } = splitPronominal(input);
  if (!isKnownVerb(verb) || !isReliable(verb)) return [];
  const out = new Set<string>([verb]);
  const add = (f: Forms | null) => f?.forEach((x) => x && x !== '-' && out.add(x));
  for (const p of presentVariants(verb)) add(p);
  add(imparfait(verb));
  futurStems(verb).forEach((_, i) => {
    add(futur(verb, i));
    add(conditionnel(verb, i));
  });
  if (verb.endsWith('ayer')) {
    const stem = verb.slice(0, -2);
    add(FUT_END.map((e) => stem + 'er' + e) as Forms);
    add(IMP_END.map((e) => stem + 'er' + e) as Forms);
  }
  add(subjonctif(verb));
  if (verb.endsWith('ayer')) {
    const stem = verb.slice(0, -2);
    [stem + 'e', stem + 'es', stem + 'ent'].forEach((x) => out.add(x));
  }
  const imp = imperatif(verb);
  imp?.forEach((x) => x && out.add(x));
  add(passeSimple(verb));
  // asseoir tiene una segunda conjugación igual de corriente: j’assois, nous assoyons, j’assoirai
  if (verb.endsWith('asseoir')) {
    const head = verb.slice(0, -'eoir'.length);
    for (const end of ['ois', 'oit', 'oyons', 'oyez', 'oient', 'oie', 'oies', 'oyions', 'oyiez']) out.add(head + end);
    for (const e of IMP_END) out.add(head + 'oy' + e);
    for (const e of [...FUT_END, ...IMP_END]) out.add(head + 'oir' + e);
  }
  agreement(verb).forEach((x) => out.add(x));
  const ppres = presentParticiple(verb);
  if (ppres) out.add(ppres);
  out.delete('-');
  return [...out].filter(Boolean);
}

/** verbos para la lista de la herramienta (los más frecuentes del curso) */
export const COMMON_VERBS: { verb: string; meaning: string }[] = [
  { verb: 'être', meaning: 'ser, estar' },
  { verb: 'avoir', meaning: 'tener; auxiliar' },
  { verb: 'aller', meaning: 'ir' },
  { verb: 'faire', meaning: 'hacer' },
  { verb: 'dire', meaning: 'decir' },
  { verb: 'pouvoir', meaning: 'poder' },
  { verb: 'vouloir', meaning: 'querer' },
  { verb: 'devoir', meaning: 'deber, tener que' },
  { verb: 'savoir', meaning: 'saber' },
  { verb: 'voir', meaning: 'ver' },
  { verb: 'venir', meaning: 'venir' },
  { verb: 'prendre', meaning: 'tomar, coger' },
  { verb: 'mettre', meaning: 'poner' },
  { verb: 'parler', meaning: 'hablar' },
  { verb: 'manger', meaning: 'comer' },
  { verb: 'commencer', meaning: 'empezar' },
  { verb: 'acheter', meaning: 'comprar' },
  { verb: 'appeler', meaning: 'llamar' },
  { verb: 'préférer', meaning: 'preferir' },
  { verb: 'payer', meaning: 'pagar' },
  { verb: 'finir', meaning: 'terminar' },
  { verb: 'choisir', meaning: 'escoger' },
  { verb: 'partir', meaning: 'irse, salir' },
  { verb: 'sortir', meaning: 'salir' },
  { verb: 'dormir', meaning: 'dormir' },
  { verb: 'attendre', meaning: 'esperar' },
  { verb: 'répondre', meaning: 'responder' },
  { verb: 'connaître', meaning: 'conocer' },
  { verb: 'croire', meaning: 'creer' },
  { verb: 'boire', meaning: 'beber' },
  { verb: 'écrire', meaning: 'escribir' },
  { verb: 'lire', meaning: 'leer' },
  { verb: 'vivre', meaning: 'vivir' },
  { verb: 'recevoir', meaning: 'recibir' },
  { verb: 'ouvrir', meaning: 'abrir' },
  { verb: 'se lever', meaning: 'levantarse' },
  { verb: 's’appeler', meaning: 'llamarse' },
  { verb: 'falloir', meaning: 'ser necesario (il faut)' },
];
