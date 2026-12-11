import { PT_PERSONS, PT_TENSES } from '../exercises/schemas';

/**
 * Conjugador del portugués de Brasil. Es la única fuente de formas verbales del curso:
 * la app lo usa en la herramienta y en los ejercicios, y el generador del curso
 * (content-src/pt) le pide todas las formas de cada verbo para reconocerlas en las frases.
 *
 * Personas de Brasil: eu · você/ele/ela · nós · vocês/eles/elas. «Tu» y «vós» no se conjugan
 * (solo `allForms` añade las formas de «tu» para reconocerlas en citas).
 */

export type PtPerson = (typeof PT_PERSONS)[number];
export type PtTense = (typeof PT_TENSES)[number];

/** formas: [eu, você/ele/ela, nós, vocês/eles/elas] */
export type Forms = [string, string, string, string];

export const TENSE_LABELS: Record<PtTense, string> = {
  presente: 'Presente',
  'preterito-perfeito': 'Pretérito perfeito',
  'preterito-imperfeito': 'Pretérito imperfeito',
  futuro: 'Futuro do presente',
  'futuro-do-preterito': 'Futuro do pretérito (condicional)',
  'perfeito-composto': 'Pretérito perfeito composto',
  'mais-que-perfeito': 'Mais-que-perfeito (tinha + participio)',
  'presente-subjuntivo': 'Presente do subjuntivo',
  'imperfeito-subjuntivo': 'Imperfeito do subjuntivo',
  'futuro-subjuntivo': 'Futuro do subjuntivo',
  imperativo: 'Imperativo',
  'infinitivo-pessoal': 'Infinitivo pessoal',
};

export const TENSE_GROUPS: { id: string; label: string; tenses: PtTense[] }[] = [
  {
    id: 'indicativo',
    label: 'Indicativo',
    tenses: [
      'presente',
      'preterito-perfeito',
      'preterito-imperfeito',
      'futuro',
      'futuro-do-preterito',
      'perfeito-composto',
      'mais-que-perfeito',
    ],
  },
  { id: 'subjuntivo', label: 'Subjuntivo', tenses: ['presente-subjuntivo', 'imperfeito-subjuntivo', 'futuro-subjuntivo'] },
  { id: 'otras', label: 'Otras', tenses: ['imperativo', 'infinitivo-pessoal'] },
];

/** la palabra que suele ir antes del verbo y cuándo se usa: la herramienta la muestra delante de cada forma */
export const TENSE_TRIGGERS: Partial<Record<PtTense, { word: string; hint: string }>> = {
  'presente-subjuntivo': {
    word: 'que',
    hint: 'Después de espero que, quero que, é importante que, talvez, embora, para que, caso, duvido que.',
  },
  'imperfeito-subjuntivo': {
    word: 'se',
    hint: 'Después de se (condición irreal: se eu tivesse…, eu faria), queria que, como se, talvez (pasado).',
  },
  'futuro-subjuntivo': {
    word: 'quando',
    hint: 'Después de quando, se (futuro posible), assim que, logo que, enquanto, sempre que, quem, onde. No existe en español: «cuando tenga» = quando tiver.',
  },
  'infinitivo-pessoal': {
    word: 'para',
    hint: 'Después de para, antes de, depois de, até, sem y de é importante… cuando el verbo tiene su propio sujeto: para nós entendermos.',
  },
  'futuro-do-preterito': {
    word: '',
    hint: 'El «-ría» del español: eu viajaria. Va con se + imperfeito do subjuntivo y en pedidos corteses (gostaria).',
  },
  imperativo: {
    word: '',
    hint: 'Con você: la misma forma del presente do subjuntivo (fale, coma). Al hablar también se oye la forma corta (fala, come). Negativo: não + la misma forma.',
  },
  'perfeito-composto': {
    word: '',
    hint: 'Falso amigo: tenho estudado = «he venido estudiando» (algo repetido hasta hoy), no «he estudiado» (= estudei).',
  },
  'mais-que-perfeito': {
    word: '',
    hint: 'Algo anterior a otro pasado: quando cheguei, o filme já tinha começado.',
  },
};

const PERSON_SLOT: Record<PtPerson, 0 | 1 | 2 | 3> = {
  eu: 0,
  você: 1,
  'ele/ela': 1,
  nós: 2,
  vocês: 3,
  'eles/elas': 3,
};

/* -------------------------------------------------------------------- datos de los irregulares */

interface Irregular {
  pres?: Forms; // presente do indicativo
  perf?: Forms; // pretérito perfeito (raíz fuerte: el subjuntivo imperfeito y futuro salen de «eles»)
  imp?: Forms; // pretérito imperfeito
  subj?: Forms; // presente do subjuntivo cuando no sale de «eu» del presente
  fut?: string; // raíz del futuro y del condicional (far-, dir-, trar-)
  part?: string; // participio irregular
  partReg?: boolean; // además vale el participio regular (aceito / aceitado)
  ger?: string;
}

const IRR: Record<string, Irregular> = {
  ser: {
    pres: ['sou', 'é', 'somos', 'são'],
    perf: ['fui', 'foi', 'fomos', 'foram'],
    imp: ['era', 'era', 'éramos', 'eram'],
    subj: ['seja', 'seja', 'sejamos', 'sejam'],
  },
  estar: {
    pres: ['estou', 'está', 'estamos', 'estão'],
    perf: ['estive', 'esteve', 'estivemos', 'estiveram'],
    subj: ['esteja', 'esteja', 'estejamos', 'estejam'],
  },
  ter: {
    pres: ['tenho', 'tem', 'temos', 'têm'],
    perf: ['tive', 'teve', 'tivemos', 'tiveram'],
    imp: ['tinha', 'tinha', 'tínhamos', 'tinham'],
  },
  haver: {
    pres: ['hei', 'há', 'havemos', 'hão'],
    perf: ['houve', 'houve', 'houvemos', 'houveram'],
    subj: ['haja', 'haja', 'hajamos', 'hajam'],
  },
  ir: {
    pres: ['vou', 'vai', 'vamos', 'vão'],
    perf: ['fui', 'foi', 'fomos', 'foram'],
    subj: ['vá', 'vá', 'vamos', 'vão'],
  },
  vir: {
    pres: ['venho', 'vem', 'vimos', 'vêm'],
    perf: ['vim', 'veio', 'viemos', 'vieram'],
    imp: ['vinha', 'vinha', 'vínhamos', 'vinham'],
    part: 'vindo',
  },
  ver: {
    pres: ['vejo', 'vê', 'vemos', 'veem'],
    perf: ['vi', 'viu', 'vimos', 'viram'],
    part: 'visto',
  },
  fazer: {
    pres: ['faço', 'faz', 'fazemos', 'fazem'],
    perf: ['fiz', 'fez', 'fizemos', 'fizeram'],
    fut: 'far',
    part: 'feito',
  },
  dizer: {
    pres: ['digo', 'diz', 'dizemos', 'dizem'],
    perf: ['disse', 'disse', 'dissemos', 'disseram'],
    fut: 'dir',
    part: 'dito',
  },
  trazer: {
    pres: ['trago', 'traz', 'trazemos', 'trazem'],
    perf: ['trouxe', 'trouxe', 'trouxemos', 'trouxeram'],
    fut: 'trar',
  },
  poder: {
    pres: ['posso', 'pode', 'podemos', 'podem'],
    perf: ['pude', 'pôde', 'pudemos', 'puderam'],
  },
  querer: {
    pres: ['quero', 'quer', 'queremos', 'querem'],
    perf: ['quis', 'quis', 'quisemos', 'quiseram'],
    subj: ['queira', 'queira', 'queiramos', 'queiram'],
  },
  saber: {
    pres: ['sei', 'sabe', 'sabemos', 'sabem'],
    perf: ['soube', 'soube', 'soubemos', 'souberam'],
    subj: ['saiba', 'saiba', 'saibamos', 'saibam'],
  },
  caber: {
    pres: ['caibo', 'cabe', 'cabemos', 'cabem'],
    perf: ['coube', 'coube', 'coubemos', 'couberam'],
  },
  dar: {
    pres: ['dou', 'dá', 'damos', 'dão'],
    perf: ['dei', 'deu', 'demos', 'deram'],
    subj: ['dê', 'dê', 'demos', 'deem'],
  },
  pôr: {
    pres: ['ponho', 'põe', 'pomos', 'põem'],
    perf: ['pus', 'pôs', 'pusemos', 'puseram'],
    imp: ['punha', 'punha', 'púnhamos', 'punham'],
    fut: 'por',
    part: 'posto',
    ger: 'pondo',
  },
  ler: { pres: ['leio', 'lê', 'lemos', 'leem'] },
  crer: { pres: ['creio', 'crê', 'cremos', 'creem'] },
  rir: { pres: ['rio', 'ri', 'rimos', 'riem'] },
  sorrir: { pres: ['sorrio', 'sorri', 'sorrimos', 'sorriem'] },
  ouvir: { pres: ['ouço', 'ouve', 'ouvimos', 'ouvem'] },
  pedir: { pres: ['peço', 'pede', 'pedimos', 'pedem'] },
  medir: { pres: ['meço', 'mede', 'medimos', 'medem'] },
  impedir: { pres: ['impeço', 'impede', 'impedimos', 'impedem'] },
  despedir: { pres: ['despeço', 'despede', 'despedimos', 'despedem'] },
  perder: { pres: ['perco', 'perde', 'perdemos', 'perdem'] },
  valer: { pres: ['valho', 'vale', 'valemos', 'valem'] },
  doer: { pres: ['doo', 'dói', 'doemos', 'doem'] },
  moer: { pres: ['moo', 'mói', 'moemos', 'moem'] },
  construir: { pres: ['construo', 'constrói', 'construímos', 'constroem'] },
  destruir: { pres: ['destruo', 'destrói', 'destruímos', 'destroem'] },
  odiar: { pres: ['odeio', 'odeia', 'odiamos', 'odeiam'], subj: ['odeie', 'odeie', 'odiemos', 'odeiem'] },
  progredir: { pres: ['progrido', 'progride', 'progredimos', 'progridem'] },
  prevenir: { pres: ['previno', 'previne', 'prevenimos', 'previnem'] },
  agredir: { pres: ['agrido', 'agride', 'agredimos', 'agridem'] },
  // participios irregulares de verbos regulares (los dobles admiten también la forma regular)
  escrever: { part: 'escrito' },
  descrever: { part: 'descrito' },
  inscrever: { part: 'inscrito' },
  abrir: { part: 'aberto' },
  cobrir: { part: 'coberto' },
  descobrir: { part: 'descoberto' },
  ganhar: { part: 'ganho', partReg: true },
  gastar: { part: 'gasto', partReg: true },
  pagar: { part: 'pago', partReg: true },
  aceitar: { part: 'aceito', partReg: true },
  entregar: { part: 'entregue', partReg: true },
  matar: { part: 'morto', partReg: true },
  morrer: { part: 'morto', partReg: true },
  prender: { part: 'preso', partReg: true },
  acender: { part: 'aceso', partReg: true },
  eleger: { part: 'eleito', partReg: true },
  imprimir: { part: 'impresso', partReg: true },
  salvar: { part: 'salvo', partReg: true },
  limpar: { part: 'limpo', partReg: true },
  soltar: { part: 'solto', partReg: true },
  suspender: { part: 'suspenso', partReg: true },
  expulsar: { part: 'expulso', partReg: true },
};

/** verbos compuestos que se conjugan como su base (mantenho, compus, prevejo, satisfaço) */
const COMPOUND: Record<string, string> = {
  manter: 'ter',
  obter: 'ter',
  conter: 'ter',
  deter: 'ter',
  reter: 'ter',
  entreter: 'ter',
  abster: 'ter',
  convir: 'vir',
  intervir: 'vir',
  provir: 'vir',
  advir: 'vir',
  compor: 'pôr',
  propor: 'pôr',
  supor: 'pôr',
  dispor: 'pôr',
  expor: 'pôr',
  opor: 'pôr',
  impor: 'pôr',
  repor: 'pôr',
  depor: 'pôr',
  pressupor: 'pôr',
  prever: 'ver',
  rever: 'ver',
  antever: 'ver',
  desfazer: 'fazer',
  refazer: 'fazer',
  satisfazer: 'fazer',
  contradizer: 'dizer',
  desdizer: 'dizer',
  conseguir: 'seguir',
  perseguir: 'seguir',
  prosseguir: 'seguir',
};

/** -ir con o → u en «eu» (durmo / dorme) y -ir con u → o en «ele» y «eles» (subo / sobe) */
const O_TO_U = new Set(['dormir', 'cobrir', 'descobrir', 'encobrir', 'recobrir', 'tossir', 'engolir']);
const U_TO_O = new Set(['subir', 'fugir', 'consumir', 'sumir', 'acudir', 'sacudir', 'cuspir', 'entupir']);
/** -ir con e en la raíz que pasa a i en «eu» y en el presente do subjuntivo (sinto, visto, prefiro, sigo) */
const E_TO_I = new Set([
  'sentir',
  'consentir',
  'ressentir',
  'mentir',
  'desmentir',
  'vestir',
  'despir',
  'investir',
  'servir',
  'seguir',
  'preferir',
  'referir',
  'transferir',
  'conferir',
  'interferir',
  'inferir',
  'sugerir',
  'digerir',
  'ingerir',
  'repetir',
  'competir',
  'refletir',
  'ferir',
  'divertir',
  'advertir',
  'aderir',
  'inserir',
  'convergir',
  'divergir',
]);

/* -------------------------------------------------------------------- ayudas */

const STRIP: Record<string, string> = { á: 'a', â: 'a', é: 'e', ê: 'e', í: 'i', ó: 'o', ô: 'o', ú: 'u' };
const stripLast = (s: string) => (s ? s.slice(0, -1) + (STRIP[s.slice(-1)] ?? s.slice(-1)) : s);
const isVowel = (c: string | undefined) => !!c && 'aeiouáéíóúâêô'.includes(c);
/** raíz acabada en vocal que suena (sa-ir, inclu-ir), no en gu / qu (segu-ir) */
const vowelStem = (stem: string) => isVowel(stem.slice(-1)) && !/[gq]u$/.test(stem);

function split(verb: string): { stem: string; v: 'a' | 'e' | 'i' } | null {
  if (verb === 'pôr' || COMPOUND[verb] === 'pôr') return { stem: verb.replace(/[oô]r$/, ''), v: 'e' };
  const m = verb.match(/^(.*)([aei])r$/);
  if (!m || (!m[1] && verb !== 'ir')) return null;
  return { stem: m[1], v: m[2] as 'a' | 'e' | 'i' };
}

/** ajusta la ortografía de la raíz delante de e / i (fic → fiqu, cheg → chegu, começ → comec) */
function beforeE(stem: string): string {
  if (stem.endsWith('c')) return `${stem.slice(0, -1)}qu`;
  if (stem.endsWith('g')) return `${stem}u`;
  if (stem.endsWith('ç')) return `${stem.slice(0, -1)}c`;
  return stem;
}

/** ajusta la ortografía de la raíz delante de a / o (conhec → conheç, dirig → dirij, segu → sig) */
function beforeA(stem: string): string {
  if (stem.endsWith('gu')) return stem.slice(0, -1);
  if (stem.endsWith('c')) return `${stem.slice(0, -1)}ç`;
  if (stem.endsWith('g')) return `${stem.slice(0, -1)}j`;
  return stem;
}

/** cambia la última e de la raíz por i (sent → sint, prefer → prefir, segu → sigu) */
function eToI(stem: string): string {
  const i = stem.lastIndexOf('e');
  return i < 0 ? stem : `${stem.slice(0, i)}i${stem.slice(i + 1)}`;
}

function lastVowelSwap(stem: string, from: string, to: string): string {
  const i = stem.lastIndexOf(from);
  return i < 0 ? stem : `${stem.slice(0, i)}${to}${stem.slice(i + 1)}`;
}

/* -------------------------------------------------------------------- tiempos simples */

function presente(verb: string): Forms | null {
  const irr = IRR[verb]?.pres;
  if (irr) return irr;
  const s = split(verb);
  if (!s) return null;
  const { stem, v } = s;
  if (v === 'a') {
    if (stem.endsWith('e')) {
      // passear → passeio, passeia, passeamos, passeiam
      return [`${stem}io`, `${stem}ia`, `${stem}amos`, `${stem}iam`];
    }
    return [`${stem}o`, `${stem}a`, `${stem}amos`, `${stem}am`];
  }
  if (vowelStem(stem)) {
    // sair, cair: saio, sai, saímos, saem · incluir, atribuir: incluo, inclui, incluímos, incluem
    if (v === 'i') return [stem.endsWith('a') ? `${stem}io` : `${stem}o`, `${stem}i`, `${stem}ímos`, `${stem}em`];
    return [`${stem}o`, `${stem}e`, `${stem}emos`, `${stem}em`];
  }
  let eu = `${beforeA(stem)}o`;
  let third = `${stem}e`;
  let plural = `${stem}em`;
  if (v === 'i' && E_TO_I.has(verb)) eu = `${beforeA(eToI(stem))}o`;
  if (O_TO_U.has(verb)) eu = `${lastVowelSwap(stem, 'o', 'u')}o`;
  if (U_TO_O.has(verb)) {
    eu = `${beforeA(stem)}o`;
    third = `${lastVowelSwap(stem, 'u', 'o')}e`;
    plural = `${lastVowelSwap(stem, 'u', 'o')}em`;
  }
  if (stem.endsWith('uz')) third = stem; // produzir → produz, traduzir → traduz
  return [eu, third, `${stem}${v}mos`, plural];
}

function perfeito(verb: string): Forms | null {
  const irr = IRR[verb]?.perf;
  if (irr) return irr;
  const s = split(verb);
  if (!s) return null;
  const { stem, v } = s;
  if (v === 'a') return [`${beforeE(stem)}ei`, `${stem}ou`, `${stem}amos`, `${stem}aram`];
  if (v === 'e') {
    if (vowelStem(stem)) return [`${stem}í`, `${stem}eu`, `${stem}emos`, `${stem}eram`];
    return [`${stem}i`, `${stem}eu`, `${stem}emos`, `${stem}eram`];
  }
  if (vowelStem(stem)) return [`${stem}í`, `${stem}iu`, `${stem}ímos`, `${stem}íram`];
  return [`${stem}i`, `${stem}iu`, `${stem}imos`, `${stem}iram`];
}

function imperfeito(verb: string): Forms | null {
  const irr = IRR[verb]?.imp;
  if (irr) return irr;
  const s = split(verb);
  if (!s) return null;
  const { stem, v } = s;
  if (v === 'a') return [`${stem}ava`, `${stem}ava`, `${stem}ávamos`, `${stem}avam`];
  // sair, cair, incluir, doer: saía, saíamos (tilde en la i tras vocal)
  const i = vowelStem(stem) ? 'í' : 'i';
  return [`${stem}${i}a`, `${stem}${i}a`, `${stem}íamos`, `${stem}${i}am`];
}

function futStem(verb: string): string {
  return IRR[verb]?.fut ?? verb;
}

function futuro(verb: string): Forms {
  const st = futStem(verb);
  return [`${st}ei`, `${st}á`, `${st}emos`, `${st}ão`];
}

function condicional(verb: string): Forms {
  const st = futStem(verb);
  return [`${st}ia`, `${st}ia`, `${st}íamos`, `${st}iam`];
}

function subjuntivoPresente(verb: string): Forms | null {
  const irr = IRR[verb]?.subj;
  if (irr) return irr;
  const pres = presente(verb);
  const s = split(verb);
  if (!pres || !s) return null;
  const eu = pres[0];
  if (!eu.endsWith('o')) return null;
  const root = eu.slice(0, -1);
  if (s.v === 'a') {
    if (s.stem.endsWith('e') && root.endsWith('ei')) {
      // passear → passeie, passeemos, passeiem
      return [`${root}e`, `${root}e`, `${s.stem}emos`, `${root}em`];
    }
    const r = beforeE(root);
    return [`${r}e`, `${r}e`, `${r}emos`, `${r}em`];
  }
  return [`${root}a`, `${root}a`, `${root}amos`, `${root}am`];
}

/** raíz del subjuntivo imperfeito y futuro: «eles» del perfeito sin -ram (falaram → fala, tiveram → tive) */
function strongBase(verb: string): string | null {
  const p = perfeito(verb);
  if (!p || !p[3].endsWith('ram')) return null;
  return p[3].slice(0, -3);
}

function accentNos(base: string, verb: string): string {
  const last = base.slice(-1);
  if ('áíôéê'.includes(last)) return base;
  const strong = !!IRR[verb]?.perf;
  const acc: Record<string, string> = { a: 'á', i: 'í', o: 'ô', u: 'ú', e: strong ? 'é' : 'ê' };
  return base.slice(0, -1) + (acc[last] ?? last);
}

function subjuntivoImperfeito(verb: string): Forms | null {
  const b = strongBase(verb);
  if (!b) return null;
  return [`${b}sse`, `${b}sse`, `${accentNos(b, verb)}ssemos`, `${b}ssem`];
}

function subjuntivoFuturo(verb: string): Forms | null {
  const b = strongBase(verb);
  if (!b) return null;
  // saíram → sair, sairmos, saírem (la tilde se va cuando la r cierra la sílaba)
  const plain = b.endsWith('í') && isVowel(b.slice(-2, -1)) ? stripLast(b) : b;
  return [`${plain}r`, `${plain}r`, `${plain}rmos`, `${b}rem`];
}

function infinitivoPessoal(verb: string): Forms {
  const base = verb === 'pôr' || verb.endsWith('por') ? verb.replace(/pôr$/, 'por') : verb;
  const s = split(verb);
  // saírem, incluírem: tilde en la i cuando va tras vocal
  const plural = s && s.v === 'i' && vowelStem(s.stem) ? `${s.stem}írem` : `${base}em`;
  return [verb, verb, `${base}mos`, plural];
}

function imperativo(verb: string): Forms | null {
  const sp = subjuntivoPresente(verb);
  if (!sp) return null;
  return ['—', sp[1], sp[2], sp[3]];
}

/* -------------------------------------------------------------------- formas no personales */

export function participle(verb: string): string[] {
  const v = verb.trim().toLowerCase();
  const cp = compound(v);
  if (cp) return participle(cp.base).map((p) => cp.prefix + p);
  const irr = IRR[v];
  const s = split(v);
  if (!s) return [];
  const regular = s.v === 'a' ? `${s.stem}ado` : vowelStem(s.stem) ? `${s.stem}ído` : `${s.stem}ido`;
  if (irr?.part) return irr.partReg ? [irr.part, regular] : [irr.part];
  return [regular];
}

export function gerund(verb: string): string | null {
  const v = verb.trim().toLowerCase();
  const cp = compound(v);
  if (cp) return cp.prefix + gerund(cp.base);
  if (IRR[v]?.ger) return IRR[v].ger!;
  const s = split(v);
  return s ? `${s.stem}${s.v}ndo` : null;
}

/* -------------------------------------------------------------------- compuestos y verbos derivados */

function withPrefix(prefix: string, base: string, f: Forms | null): Forms | null {
  if (!f) return null;
  return f.map((x) => {
    if (x === '—') return x;
    let y = prefix + x;
    // mantém, intervém (pero têm / vêm se quedan igual)
    if ((base === 'ter' || base === 'vir') && /^(tem|vem)$/.test(x)) y = `${prefix}${x.replace('em', 'ém')}`;
    if (base === 'pôr' && x === 'pôr') y = `${prefix}por`;
    return y;
  }) as Forms;
}

function compound(verb: string): { prefix: string; base: string } | null {
  const base = COMPOUND[verb];
  if (!base) return null;
  const plainBase = base === 'pôr' ? 'por' : base;
  return { prefix: verb.slice(0, verb.length - plainBase.length), base };
}

function simple(verb: string, tense: PtTense): Forms | null {
  switch (tense) {
    case 'presente':
      return presente(verb);
    case 'preterito-perfeito':
      return perfeito(verb);
    case 'preterito-imperfeito':
      return imperfeito(verb);
    case 'futuro':
      return split(verb) ? futuro(verb) : null;
    case 'futuro-do-preterito':
      return split(verb) ? condicional(verb) : null;
    case 'presente-subjuntivo':
      return subjuntivoPresente(verb);
    case 'imperfeito-subjuntivo':
      return subjuntivoImperfeito(verb);
    case 'futuro-subjuntivo':
      return subjuntivoFuturo(verb);
    case 'imperativo':
      return imperativo(verb);
    case 'infinitivo-pessoal':
      return split(verb) ? infinitivoPessoal(verb) : null;
    default:
      return null;
  }
}

/* -------------------------------------------------------------------- API */

export function conjugateAll(verb: string, tense: PtTense): Forms | null {
  const v = verb.trim().toLowerCase();
  if (!split(v)) return null;
  if (tense === 'perfeito-composto' || tense === 'mais-que-perfeito') {
    const aux = tense === 'perfeito-composto' ? presente('ter') : imperfeito('ter');
    const part = participle(v)[participle(v).length > 1 ? 1 : 0];
    // con participio doble, el compuesto con ter usa el regular (tinha aceitado); ganho, gasto y pago son comunes también
    const p = ['ganhar', 'gastar', 'pagar'].includes(v) ? participle(v)[0] : part;
    return aux!.map((a) => `${a} ${p}`) as Forms;
  }
  const c = compound(v);
  if (c) {
    if (tense === 'infinitivo-pessoal') return infinitivoPessoal(v);
    return withPrefix(c.prefix, c.base, simple(c.base, tense));
  }
  return simple(v, tense);
}

export function conjugate(verb: string, person: PtPerson, tense: PtTense): string | null {
  const forms = conjugateAll(verb, tense);
  return forms ? forms[PERSON_SLOT[person]] : null;
}

export function isIrregular(verb: string): boolean {
  const v = verb.trim().toLowerCase();
  const irr = IRR[v];
  return (
    !!(irr && (irr.pres || irr.perf || irr.imp || irr.subj || irr.fut || irr.part)) ||
    v in COMPOUND ||
    O_TO_U.has(v) ||
    U_TO_O.has(v) ||
    E_TO_I.has(v)
  );
}

/**
 * Todas las formas de un verbo, en minúscula: las de los 12 tiempos, gerundio, participio (con género y
 * número) y, para reconocerlas en citas, las de «tu» del presente y del perfeito. Las usa el generador.
 */
export function allForms(verb: string): string[] {
  const v = verb.trim().toLowerCase();
  if (!split(v)) return [];
  const out = new Set<string>([v]);
  for (const t of PT_TENSES) {
    if (t === 'perfeito-composto' || t === 'mais-que-perfeito') continue;
    for (const f of conjugateAll(v, t) ?? []) if (f !== '—') out.add(f);
  }
  const ger = gerund(v);
  if (ger) out.add(ger);
  for (const p of participle(v)) {
    const stem = p.replace(/[oe]$/, '');
    out.add(p);
    if (p.endsWith('o')) [`${stem}a`, `${stem}os`, `${stem}as`].forEach((x) => out.add(x));
    else out.add(`${p}s`);
  }
  // «tu»: presente (falas, tens, és, vais, pões) y perfeito (falaste, fizeste, foste)
  const pres = conjugateAll(v, 'presente');
  if (pres) {
    const third = pres[1];
    const tu: Record<string, string> = {
      é: 'és',
      está: 'estás',
      vai: 'vais',
      vê: 'vês',
      dá: 'dás',
      põe: 'pões',
      há: 'hás',
      lê: 'lês',
      crê: 'crês',
    };
    const last = third.split(' ').pop()!;
    if (tu[last]) out.add(tu[last]);
    else if (last.endsWith('m')) out.add(`${last.slice(0, -1)}ns`.replace('éns', 'ens'));
    else if (/[zrl]$/.test(last)) out.add(`${last}es`);
    else out.add(`${last}s`);
  }
  const perf = conjugateAll(v, 'preterito-perfeito');
  if (perf?.[3].endsWith('ram')) out.add(`${perf[3].slice(0, -3)}ste`.replace(/íste$/, 'iste'));
  return [...out].map((f) => f.toLowerCase());
}

/** verbos que la herramienta ofrece por defecto: irregulares, los de las guías y regulares frecuentes */
export const COMMON_VERBS: { verb: string; meaning: string }[] = [
  { verb: 'ser', meaning: 'ser' },
  { verb: 'estar', meaning: 'estar' },
  { verb: 'ter', meaning: 'tener' },
  { verb: 'ir', meaning: 'ir' },
  { verb: 'fazer', meaning: 'hacer' },
  { verb: 'poder', meaning: 'poder' },
  { verb: 'querer', meaning: 'querer' },
  { verb: 'dizer', meaning: 'decir' },
  { verb: 'ver', meaning: 'ver' },
  { verb: 'vir', meaning: 'venir' },
  { verb: 'dar', meaning: 'dar' },
  { verb: 'saber', meaning: 'saber' },
  { verb: 'pôr', meaning: 'poner' },
  { verb: 'trazer', meaning: 'traer' },
  { verb: 'haver', meaning: 'haber' },
  { verb: 'ler', meaning: 'leer' },
  { verb: 'ouvir', meaning: 'oír, escuchar' },
  { verb: 'pedir', meaning: 'pedir' },
  { verb: 'dormir', meaning: 'dormir' },
  { verb: 'sair', meaning: 'salir' },
  { verb: 'vestir', meaning: 'vestir, ponerse ropa' },
  { verb: 'sentir', meaning: 'sentir' },
  { verb: 'conseguir', meaning: 'lograr, poder' },
  { verb: 'perder', meaning: 'perder' },
  { verb: 'rir', meaning: 'reír' },
  { verb: 'doer', meaning: 'doler' },
  { verb: 'chover', meaning: 'llover' },
  { verb: 'falar', meaning: 'hablar' },
  { verb: 'gostar', meaning: 'gustar (gostar de)' },
  { verb: 'morar', meaning: 'vivir (residir)' },
  { verb: 'trabalhar', meaning: 'trabajar' },
  { verb: 'estudar', meaning: 'estudiar' },
  { verb: 'viajar', meaning: 'viajar' },
  { verb: 'comer', meaning: 'comer' },
  { verb: 'beber', meaning: 'beber' },
  { verb: 'aprender', meaning: 'aprender' },
  { verb: 'escrever', meaning: 'escribir' },
  { verb: 'abrir', meaning: 'abrir' },
  { verb: 'partir', meaning: 'partir, salir' },
  { verb: 'decidir', meaning: 'decidir' },
  { verb: 'ficar', meaning: 'quedarse, quedar' },
  { verb: 'chegar', meaning: 'llegar' },
  { verb: 'começar', meaning: 'empezar' },
  { verb: 'jogar', meaning: 'jugar' },
  { verb: 'conhecer', meaning: 'conocer' },
  { verb: 'esquecer', meaning: 'olvidar' },
  { verb: 'dirigir', meaning: 'conducir, dirigir' },
];

export { PT_PERSONS, PT_TENSES };
