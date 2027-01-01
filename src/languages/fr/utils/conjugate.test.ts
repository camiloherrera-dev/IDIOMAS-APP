import { describe, expect, it } from 'vitest';
import {
  agreement,
  allForms,
  auxiliary,
  auxiliaryNote,
  conjugateAll,
  isReliable,
  resolveVerb,
  withSubject,
  withTrigger,
} from './conjugate';

const row = (v: string, t: Parameters<typeof conjugateAll>[1]) => conjugateAll(v, t)?.join(' ');

describe('conjugador del francés', () => {
  it('presente de regulares con cambios de ortografía', () => {
    expect(row('parler', 'present')).toBe('parle parles parle parlons parlez parlent');
    expect(row('manger', 'present')).toBe('mange manges mange mangeons mangez mangent');
    expect(row('commencer', 'imparfait')).toBe('commençais commençais commençait commencions commenciez commençaient');
    expect(row('appeler', 'present')).toBe('appelle appelles appelle appelons appelez appellent');
    expect(row('acheter', 'futur')).toBe('achèterai achèteras achètera achèterons achèterez achèteront');
    expect(row('préférer', 'present')).toBe('préfère préfères préfère préférons préférez préfèrent');
    expect(row('finir', 'subjonctif')).toBe('finisse finisses finisse finissions finissiez finissent');
  });

  it('irregulares y familias', () => {
    expect(row('être', 'present')).toBe('suis es est sommes êtes sont');
    expect(row('aller', 'futur')).toBe('irai iras ira irons irez iront');
    expect(row('faire', 'subjonctif')).toBe('fasse fasses fasse fassions fassiez fassent');
    expect(row('apprendre', 'present')).toBe('apprends apprends apprend apprenons apprenez apprennent');
    expect(row('se souvenir', 'present')).toBe('me souviens te souviens se souvient nous souvenons vous souvenez se souviennent');
    expect(row('conduire', 'present')).toBe('conduis conduis conduit conduisons conduisez conduisent');
    expect(row('craindre', 'present')).toBe('crains crains craint craignons craignez craignent');
    expect(row('recevoir', 'present')).toBe('reçois reçois reçoit recevons recevez reçoivent');
    expect(row('falloir', 'present')).toBe('- - faut - - -');
    expect(row('suffire', 'present')).toBe('suffis suffis suffit suffisons suffisez suffisent');
    expect(row('émouvoir', 'present')).toBe('émeus émeus émeut émouvons émouvez émeuvent');
    expect(row('émouvoir', 'passe-compose')?.startsWith('ai ému')).toBe(true);
  });

  it('tiempos compuestos con el auxiliar correcto', () => {
    expect(auxiliary('aller')).toBe('être');
    expect(auxiliary('se lever')).toBe('être');
    expect(auxiliary('manger')).toBe('avoir');
    expect(row('aller', 'passe-compose')).toBe('suis allé es allé est allé sommes allés êtes allés sont allés');
    expect(row("s'appeler", 'passe-compose')?.startsWith('me suis appelé t’es appelé')).toBe(true);
    expect(row('voir', 'plus-que-parfait')).toBe('avais vu avais vu avait vu avions vu aviez vu avaient vu');
  });

  it('elisión del sujeto y del reflexivo', () => {
    expect(withSubject(0, 'aime', 'aimer')).toBe('j’aime');
    expect(withSubject(0, 'parle', 'parler')).toBe('je parle');
    expect(withSubject(0, 'hais', 'haïr')).toBe('je hais');
    expect(conjugateAll("s'habiller", 'present')?.[0]).toBe('m’habille');
  });

  it('allForms reconoce participios con concordancia y subjuntivo', () => {
    const f = allForms('aller');
    for (const w of ['allée', 'allés', 'aille', 'irions', 'allant', 'va']) expect(f).toContain(w);
    expect(allForms('devoir')).toContain('due');
    expect(allForms('payer')).toEqual(expect.arrayContaining(['paie', 'paye', 'paierai', 'payerai']));
  });
});

describe('verbos que salían mal', () => {
  it.each([
    ['bouillir', 'bous bous bout bouillons bouillez bouillent', 'ai bouilli'],
    ['répartir', 'répartis répartis répartit répartissons répartissez répartissent', 'ai réparti'],
    ['assortir', 'assortis assortis assortit assortissons assortissez assortissent', 'ai assorti'],
    ['asservir', 'asservis asservis asservit asservissons asservissez asservissent', 'ai asservi'],
    ['nuire', 'nuis nuis nuit nuisons nuisez nuisent', 'ai nui'],
    ['luire', 'luis luis luit luisons luisez luisent', 'ai lui'],
    ['conduire', 'conduis conduis conduit conduisons conduisez conduisent', 'ai conduit'],
    ['fuir', 'fuis fuis fuit fuyons fuyez fuient', 'ai fui'],
    ['exclure', 'exclus exclus exclut excluons excluez excluent', 'ai exclu'],
    ['distraire', 'distrais distrais distrait distrayons distrayez distraient', 'ai distrait'],
    ['coudre', 'couds couds coud cousons cousez cousent', 'ai cousu'],
    ['croître', 'croîs croîs croît croissons croissez croissent', 'ai crû'],
    ['dissoudre', 'dissous dissous dissout dissolvons dissolvez dissolvent', 'ai dissous'],
    ['conquérir', 'conquiers conquiers conquiert conquérons conquérez conquièrent', 'ai conquis'],
    ['maudire', 'maudis maudis maudit maudissons maudissez maudissent', 'ai maudit'],
    ['revêtir', 'revêts revêts revêt revêtons revêtez revêtent', 'ai revêtu'],
    ['haïr', 'hais hais hait haïssons haïssez haïssent', 'ai haï'],
  ])('%s', (verb, present, pc) => {
    expect(row(verb, 'present')).toBe(present);
    expect(conjugateAll(verb, 'passe-compose')?.[0]).toBe(pc);
  });

  it('s’enfuir y renaître', () => {
    expect(row("s'enfuir", 'present')).toBe('m’enfuis t’enfuis s’enfuit nous enfuyons vous enfuyez s’enfuient');
    expect(conjugateAll('renaître', 'passe-compose')?.[0]).toBe('suis rené');
  });

  it('passé simple de haïr, traire y participio de dissoudre', () => {
    expect(row('haïr', 'passe-simple')).toBe('haïs haïs haït haïmes haïtes haïrent');
    expect(conjugateAll('distraire', 'passe-simple')).toBeNull();
    expect(allForms('dissoudre')).toContain('dissoute');
  });

  it('con h aspirada hay elisión ante el auxiliar, no ante el verbo', () => {
    expect(withSubject(0, 'ai haï', 'haïr')).toBe('j’ai haï');
    expect(row('se hâter', 'present')?.startsWith('me hâte te hâtes se hâte')).toBe(true);
    expect(row('se hâter', 'passe-compose')?.startsWith('me suis hâté t’es hâté s’est hâté')).toBe(true);
  });

  it('falloir y pleuvoir solo con «il»', () => {
    expect(row('pleuvoir', 'present')).toBe('- - pleut - - -');
    expect(withSubject(2, 'faut', 'falloir')).toBe('il faut');
    expect(withSubject(2, 'a plu', 'pleuvoir')).toBe('il a plu');
    expect(withSubject(2, 'parle', 'parler')).toBe('il/elle/on parle');
  });

  it('passer, repasser y ressortir', () => {
    expect(auxiliary('passer')).toBe('être');
    expect(auxiliary('repasser')).toBe('avoir');
    expect(auxiliary('ressortir')).toBe('être');
    expect(auxiliary('revenir')).toBe('être');
    expect(row('ressortir', 'present')).toBe('ressors ressors ressort ressortons ressortez ressortent');
    expect(auxiliaryNote('passer')).toContain('con avoir si lleva complemento directo (j’ai passé un examen)');
    expect(auxiliaryNote('manger')).toBe('passé composé con avoir');
  });

  it('plural de dû y concordancia del participio', () => {
    expect(allForms('devoir')).toEqual(expect.arrayContaining(['dû', 'due', 'dus', 'dues']));
    expect(allForms('devoir')).not.toContain('dûs');
    expect(agreement('venir')).toEqual(['venu', 'venue', 'venus', 'venues']);
  });

  it('asseoir admite sus dos conjugaciones', () => {
    expect(allForms('s’asseoir')).toEqual(expect.arrayContaining(['assieds', 'assois', 'assoyons', 'assoient', 'assoirai']));
  });

  it('el condicional va sin «si»', () => {
    expect(withTrigger('je serais', 'conditionnel')).toBe('je serais');
    expect(withTrigger('il/elle/on serait venu', 'conditionnel-passe')).toBe('il/elle/on serait venu');
    expect(withTrigger('il/elle/on vienne', 'subjonctif')).toBe('qu’il/elle/on vienne');
    expect(withTrigger('je parte', 'subjonctif')).toBe('que je parte');
  });

  it('un -ir o -re sin comprobar no se da por bueno', () => {
    expect(isReliable('finir')).toBe(true);
    expect(isReliable('mourir')).toBe(true);
    expect(isReliable('moudre')).toBe(false);
    expect(allForms('moudre')).toEqual([]);
  });

  it('encuentra el verbo escrito sin tildes o con otro apóstrofo', () => {
    const known = ['être', 'préférer', 's’appeler'];
    expect(resolveVerb('etre', known)).toBe('être');
    expect(resolveVerb('preferer', known)).toBe('préférer');
    expect(resolveVerb("s'appeler", known)).toBe('s’appeler');
    expect(resolveVerb('voyager', known)).toBe('voyager');
  });
});
