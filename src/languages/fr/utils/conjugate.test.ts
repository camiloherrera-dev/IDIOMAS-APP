import { describe, expect, it } from 'vitest';
import { allForms, auxiliary, conjugateAll, withSubject } from './conjugate';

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
