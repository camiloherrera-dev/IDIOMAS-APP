/**
 * Normalización de las respuestas escritas en francés. Se aplica igual a lo escrito y a la solución (la puntuación,
 * las mayúsculas y los apóstrofos ya los iguala `checkText`):
 *  - œ = oe y æ = ae, porque el teclado español no tiene esas letras;
 *  - la ortografía de 1990 no pone circunflejo en i ni u (connaitre, plait, aout, diner, couter). Se conserva donde
 *    distingue palabras: dû, sûr, mûr, jeûne y las formas de croître.
 */
const KEEPS_CIRCUMFLEX = /^(dû$|sûr|mûr|jeûn|croî|crû|fût$)/;

export function frenchNormalizeAnswer(text: string): string {
  return text
    .normalize('NFC')
    .replace(/œ/gi, 'oe')
    .replace(/æ/gi, 'ae')
    .replace(/\p{L}+/gu, (w) =>
      KEEPS_CIRCUMFLEX.test(w.toLowerCase()) ? w : w.replace(/î/g, 'i').replace(/û/g, 'u').replace(/Î/g, 'I').replace(/Û/g, 'U'),
    );
}
