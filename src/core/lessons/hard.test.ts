import { describe, expect, it } from 'vitest';
import type { Term } from '../types';
import { confusability, formSimilarity, hardest, isClosedClass, sameMeaning, samePos, sameSense } from './hard';

const t = (term: string, es: string, pos?: string, reading?: string): Term =>
  ({ id: `zh-x-${term}`, term, reading, meaning: { es }, pos, examples: [], tags: [] }) as Term;

describe('distractores difíciles', () => {
  it('en chino pesan los caracteres y la lectura en común', () => {
    expect(formSimilarity('时间', '小时', 'shíjiān', 'xiǎoshí')).toBeGreaterThan(
      formSimilarity('时间', '篮球', 'shíjiān', 'lánqiú'),
    );
    expect(formSimilarity('和', '喝', 'hé', 'hē')).toBeGreaterThan(formSimilarity('和', '狗', 'hé', 'gǒu'));
  });

  it('en alemán y portugués pesan la escritura y el artículo', () => {
    expect(formSimilarity('der Tisch', 'der Fisch')).toBeGreaterThan(formSimilarity('der Tisch', 'die Lampe'));
    expect(formSimilarity('obrigado', 'ocupado')).toBeGreaterThan(formSimilarity('obrigado', 'mesa'));
  });

  it('la misma categoría gramatical suma', () => {
    const ropa = t('衣服', 'ropa', 'n', 'yīfu');
    expect(confusability(ropa, t('裤子', 'pantalones', 'n', 'kùzi'))).toBeGreaterThan(
      confusability(ropa, t('然后', 'después', 'conj', 'ránhòu')),
    );
  });

  it('elige los más parecidos', () => {
    const r = hardest(
      ['a', 'bb', 'ccc', 'dddd'],
      (x) => x.length * 10,
      2,
      () => 0,
    );
    expect(r).toEqual(['dddd', 'ccc']);
  });

  it('descarta sinónimos y traducciones casi iguales', () => {
    expect(sameSense(t('但', 'pero'), t('但是', 'pero; sin embargo'))).toBe(true);
    expect(sameSense(t('题', 'pregunta; ejercicio (de examen)'), t('问题', 'pregunta; problema'))).toBe(true);
    expect(sameSense(t('衣服', 'ropa'), t('裤子', 'pantalones'))).toBe(false);
    expect(sameMeaning('¡Hasta mañana!', '¡Adiós, hasta mañana!')).toBe(true);
    expect(sameMeaning('Tengo un hermano mayor.', 'Tengo dos hermanos mayores.')).toBe(false);
  });
});

describe('sin dos respuestas válidas', () => {
  it('acepciones contenidas una en otra cuentan como la misma', () => {
    expect(sameSense(t('报名', 'inscribirse; apuntarse'), t('报考', 'inscribirse a un examen'))).toBe(true);
    expect(sameSense(t('前面', 'delante de; frente a (alguien)'), t('前方', 'al frente; adelante'))).toBe(true);
    expect(sameSense(t('留学生', 'estudiante internacional'), t('大学生', 'estudiante universitario'))).toBe(false);
  });

  it('las conjunciones no compiten entre sí por un hueco', () => {
    expect(isClosedClass(t('还是', 'aun así', 'conjunción'))).toBe(true);
    expect(isClosedClass(t('衣服', 'ropa', 'sustantivo'))).toBe(false);
    expect(samePos(t('a', 'x', 'verbo / sustantivo'), t('b', 'y', 'verbo'))).toBe(true);
  });
});
