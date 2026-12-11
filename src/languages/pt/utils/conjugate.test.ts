import { describe, expect, it } from 'vitest';
import { allForms, conjugate, conjugateAll, gerund, isIrregular, participle } from './conjugate';

describe('conjugador portugués: indicativo', () => {
  it('regulares en presente', () => {
    expect(conjugateAll('falar', 'presente')).toEqual(['falo', 'fala', 'falamos', 'falam']);
    expect(conjugateAll('comer', 'presente')).toEqual(['como', 'come', 'comemos', 'comem']);
    expect(conjugateAll('partir', 'presente')).toEqual(['parto', 'parte', 'partimos', 'partem']);
  });
  it('pretérito perfeito con cambios ortográficos', () => {
    expect(conjugate('ficar', 'eu', 'preterito-perfeito')).toBe('fiquei');
    expect(conjugate('chegar', 'eu', 'preterito-perfeito')).toBe('cheguei');
    expect(conjugate('começar', 'eu', 'preterito-perfeito')).toBe('comecei');
    expect(conjugate('falar', 'ele/ela', 'preterito-perfeito')).toBe('falou');
    expect(conjugate('comer', 'eles/elas', 'preterito-perfeito')).toBe('comeram');
  });
  it('presente con cambios de raíz y de ortografía', () => {
    expect(conjugate('conhecer', 'eu', 'presente')).toBe('conheço');
    expect(conjugate('dirigir', 'eu', 'presente')).toBe('dirijo');
    expect(conjugate('esquecer', 'eu', 'presente')).toBe('esqueço');
    expect(conjugateAll('conseguir', 'presente')).toEqual(['consigo', 'consegue', 'conseguimos', 'conseguem']);
    expect(conjugateAll('vestir', 'presente')).toEqual(['visto', 'veste', 'vestimos', 'vestem']);
    expect(conjugateAll('sentir', 'presente')).toEqual(['sinto', 'sente', 'sentimos', 'sentem']);
    expect(conjugateAll('preferir', 'presente')).toEqual(['prefiro', 'prefere', 'preferimos', 'preferem']);
    expect(conjugateAll('dormir', 'presente')).toEqual(['durmo', 'dorme', 'dormimos', 'dormem']);
    expect(conjugateAll('subir', 'presente')).toEqual(['subo', 'sobe', 'subimos', 'sobem']);
    expect(conjugateAll('fugir', 'presente')).toEqual(['fujo', 'foge', 'fugimos', 'fogem']);
    expect(conjugateAll('sair', 'presente')).toEqual(['saio', 'sai', 'saímos', 'saem']);
    expect(conjugateAll('incluir', 'presente')).toEqual(['incluo', 'inclui', 'incluímos', 'incluem']);
    expect(conjugateAll('passear', 'presente')).toEqual(['passeio', 'passeia', 'passeamos', 'passeiam']);
    expect(conjugateAll('traduzir', 'presente')).toEqual(['traduzo', 'traduz', 'traduzimos', 'traduzem']);
    expect(conjugateAll('doer', 'presente')).toEqual(['doo', 'dói', 'doemos', 'doem']);
  });
  it('imperfeito, futuro y condicional', () => {
    expect(conjugate('falar', 'nós', 'preterito-imperfeito')).toBe('falávamos');
    expect(conjugate('abrir', 'nós', 'preterito-imperfeito')).toBe('abríamos');
    expect(conjugateAll('sair', 'preterito-imperfeito')).toEqual(['saía', 'saía', 'saíamos', 'saíam']);
    expect(conjugate('falar', 'eles/elas', 'futuro')).toBe('falarão');
    expect(conjugateAll('fazer', 'futuro-do-preterito')).toEqual(['faria', 'faria', 'faríamos', 'fariam']);
    expect(conjugate('viajar', 'eu', 'futuro-do-preterito')).toBe('viajaria');
    expect(conjugate('dizer', 'eu', 'futuro-do-preterito')).toBe('diria');
    expect(conjugate('trazer', 'nós', 'futuro-do-preterito')).toBe('traríamos');
    expect(conjugate('pôr', 'eu', 'futuro')).toBe('porei');
  });
  it('irregulares en indicativo', () => {
    expect(conjugate('ser', 'eu', 'presente')).toBe('sou');
    expect(conjugate('estar', 'vocês', 'presente')).toBe('estão');
    expect(conjugate('ir', 'nós', 'presente')).toBe('vamos');
    expect(conjugate('ter', 'eles/elas', 'presente')).toBe('têm');
    expect(conjugate('fazer', 'eu', 'futuro')).toBe('farei');
    expect(conjugate('ser', 'nós', 'futuro')).toBe('seremos');
    expect(conjugate('ir', 'você', 'preterito-imperfeito')).toBe('ia');
    expect(conjugateAll('sair', 'preterito-perfeito')).toEqual(['saí', 'saiu', 'saímos', 'saíram']);
    expect(conjugateAll('haver', 'preterito-perfeito')?.[1]).toBe('houve');
    expect(conjugate('ler', 'ele/ela', 'preterito-perfeito')).toBe('leu');
    expect(conjugate('rir', 'eu', 'preterito-perfeito')).toBe('ri');
  });
  it('tiempos compuestos', () => {
    expect(conjugateAll('estudar', 'perfeito-composto')).toEqual([
      'tenho estudado',
      'tem estudado',
      'temos estudado',
      'têm estudado',
    ]);
    expect(conjugate('fazer', 'eu', 'mais-que-perfeito')).toBe('tinha feito');
    expect(conjugate('começar', 'nós', 'mais-que-perfeito')).toBe('tínhamos começado');
    expect(conjugate('pagar', 'eu', 'mais-que-perfeito')).toBe('tinha pago');
  });
});

/** tabla maestra de la guía de la Prova 3: eu/ele · nós · eles en los tres subjuntivos */
const PROFE: [string, string, string, string][] = [
  ['ter', 'tenha tenhamos tenham', 'tivesse tivéssemos tivessem', 'tiver tivermos tiverem'],
  ['fazer', 'faça façamos façam', 'fizesse fizéssemos fizessem', 'fizer fizermos fizerem'],
  ['trazer', 'traga tragamos tragam', 'trouxesse trouxéssemos trouxessem', 'trouxer trouxermos trouxerem'],
  ['vir', 'venha venhamos venham', 'viesse viéssemos viessem', 'vier viermos vierem'],
  ['ver', 'veja vejamos vejam', 'visse víssemos vissem', 'vir virmos virem'],
  ['saber', 'saiba saibamos saibam', 'soubesse soubéssemos soubessem', 'souber soubermos souberem'],
  ['querer', 'queira queiramos queiram', 'quisesse quiséssemos quisessem', 'quiser quisermos quiserem'],
  ['ler', 'leia leiamos leiam', 'lesse lêssemos lessem', 'ler lermos lerem'],
  ['ser', 'seja sejamos sejam', 'fosse fôssemos fossem', 'for formos forem'],
  ['estar', 'esteja estejamos estejam', 'estivesse estivéssemos estivessem', 'estiver estivermos estiverem'],
  ['poder', 'possa possamos possam', 'pudesse pudéssemos pudessem', 'puder pudermos puderem'],
  ['dizer', 'diga digamos digam', 'dissesse disséssemos dissessem', 'disser dissermos disserem'],
  ['ir', 'vá vamos vão', 'fosse fôssemos fossem', 'for formos forem'],
  ['dar', 'dê demos deem', 'desse déssemos dessem', 'der dermos derem'],
  ['pôr', 'ponha ponhamos ponham', 'pusesse puséssemos pusessem', 'puser pusermos puserem'],
  ['vestir', 'vista vistamos vistam', 'vestisse vestíssemos vestissem', 'vestir vestirmos vestirem'],
  ['sair', 'saia saiamos saiam', 'saísse saíssemos saíssem', 'sair sairmos saírem'],
  ['viajar', 'viaje viajemos viajem', 'viajasse viajássemos viajassem', 'viajar viajarmos viajarem'],
  ['começar', 'comece comecemos comecem', 'começasse começássemos começassem', 'começar começarmos começarem'],
  ['estudar', 'estude estudemos estudem', 'estudasse estudássemos estudassem', 'estudar estudarmos estudarem'],
  ['sentir', 'sinta sintamos sintam', 'sentisse sentíssemos sentissem', 'sentir sentirmos sentirem'],
  ['haver', 'haja hajamos hajam', 'houvesse houvéssemos houvessem', 'houver houvermos houverem'],
  ['chover', 'chova chovamos chovam', 'chovesse chovêssemos chovessem', 'chover chovermos choverem'],
];

describe('conjugador portugués: los tres subjuntivos (verbos de la profe)', () => {
  for (const [verb, pres, imp, fut] of PROFE) {
    it(verb, () => {
      const pick = (f: string[] | null) => f && [f[0], f[2], f[3]].join(' ');
      expect(pick(conjugateAll(verb, 'presente-subjuntivo'))).toBe(pres);
      expect(pick(conjugateAll(verb, 'imperfeito-subjuntivo'))).toBe(imp);
      expect(pick(conjugateAll(verb, 'futuro-subjuntivo'))).toBe(fut);
    });
  }
  it('los 5 verbos con cambio de ortografía', () => {
    expect(conjugate('ficar', 'eu', 'presente-subjuntivo')).toBe('fique');
    expect(conjugate('chegar', 'eu', 'presente-subjuntivo')).toBe('chegue');
    expect(conjugate('conseguir', 'eles/elas', 'presente-subjuntivo')).toBe('consigam');
    expect(conjugate('dirigir', 'eu', 'presente-subjuntivo')).toBe('dirija');
    expect(conjugate('esquecer', 'eu', 'presente-subjuntivo')).toBe('esqueça');
    expect(conjugate('passear', 'nós', 'presente-subjuntivo')).toBe('passeemos');
  });
});

describe('conjugador portugués: imperativo, infinitivo pessoal y formas no personales', () => {
  it('imperativo con você (formas del subjuntivo)', () => {
    expect(conjugateAll('falar', 'imperativo')).toEqual(['—', 'fale', 'falemos', 'falem']);
    expect(conjugate('fazer', 'você', 'imperativo')).toBe('faça');
    expect(conjugate('ir', 'vocês', 'imperativo')).toBe('vão');
  });
  it('infinitivo pessoal', () => {
    expect(conjugateAll('falar', 'infinitivo-pessoal')).toEqual(['falar', 'falar', 'falarmos', 'falarem']);
    expect(conjugateAll('sair', 'infinitivo-pessoal')).toEqual(['sair', 'sair', 'sairmos', 'saírem']);
    expect(conjugateAll('pôr', 'infinitivo-pessoal')).toEqual(['pôr', 'pôr', 'pormos', 'porem']);
  });
  it('gerundio y participio', () => {
    expect(gerund('falar')).toBe('falando');
    expect(gerund('pôr')).toBe('pondo');
    expect(gerund('ir')).toBe('indo');
    expect(participle('fazer')).toEqual(['feito']);
    expect(participle('sair')).toEqual(['saído']);
    expect(participle('aceitar')).toEqual(['aceito', 'aceitado']);
    expect(participle('abrir')).toEqual(['aberto']);
  });
});

describe('conjugador portugués: verbos compuestos', () => {
  it('se conjugan como su base', () => {
    expect(conjugateAll('manter', 'presente')).toEqual(['mantenho', 'mantém', 'mantemos', 'mantêm']);
    expect(conjugate('compor', 'ele/ela', 'preterito-perfeito')).toBe('compôs');
    expect(conjugate('propor', 'eu', 'futuro')).toBe('proporei');
    expect(conjugate('prever', 'eu', 'presente')).toBe('prevejo');
    expect(conjugate('satisfazer', 'eu', 'presente')).toBe('satisfaço');
    expect(conjugate('obter', 'eu', 'imperfeito-subjuntivo')).toBe('obtivesse');
    expect(participle('compor')).toEqual(['composto']);
    expect(gerund('manter')).toBe('mantendo');
  });
});

describe('conjugador portugués: utilidades', () => {
  it('allForms reúne todas las formas, también las de tu', () => {
    const f = new Set(allForms('ter'));
    for (const x of ['tenho', 'têm', 'tive', 'tinha', 'tenha', 'tivesse', 'tiver', 'tendo', 'tido', 'tens', 'tiveste', 'teria'])
      expect(f.has(x), x).toBe(true);
    const g = new Set(allForms('falar'));
    for (const x of ['falas', 'falaste', 'falada', 'faladas', 'falarmos']) expect(g.has(x), x).toBe(true);
    expect(new Set(allForms('ser')).has('és')).toBe(true);
  });
  it('marca los irregulares', () => {
    expect(isIrregular('fazer')).toBe(true);
    expect(isIrregular('dormir')).toBe(true);
    expect(isIrregular('falar')).toBe(false);
  });
  it('rechaza lo que no es verbo', () => {
    expect(conjugateAll('casa', 'presente')).toBeNull();
    expect(allForms('casa')).toEqual([]);
  });
});
