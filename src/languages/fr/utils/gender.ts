import type { ExerciseData, Term } from '@/core/types';

/** nombres de persona que valen para los dos géneros: «un collègue» y «une collègue» son correctos */
const BOTH_GENDERS = new Set(
  (
    'enfant élève collègue propriétaire locataire stagiaire responsable colocataire bénévole journaliste fonctionnaire ' +
    'généraliste garagiste convive sans-abri porte-parole maire peintre destinataire mécène'
  ).split(' '),
);
/** femeninos españoles que llevan «el» delante: el agua, el alma */
const EL_FEMININE = /^(agua|alma|aula|área|acta|ala|alza|arma|asma|hambre|hacha|águila|ancla|alba|ave)(?![\p{L}])/u;

/** género de la traducción según su artículo («el mar» → m); nada si no lo trae */
export function spanishGender(meaning: string): 'm' | 'f' | undefined {
  const m = /^(el|la|los|las) (.+)$/i.exec(meaning.trim());
  if (!m) return undefined;
  const article = m[1].toLowerCase();
  if (article === 'el') return EL_FEMININE.test(m[2].toLowerCase()) ? 'f' : 'm';
  return article === 'los' ? 'm' : 'f';
}

/** ejercicio de un / une de un sustantivo común; nada para nombres propios, siglas y nombres de los dos géneros */
export function genderDrill(term: Term): ExerciseData[] {
  const x = (term.extra ?? {}) as { gender?: string; plural?: string };
  const m = /^(le |la |l')(.+)$/.exec(term.term);
  if (term.pos !== 'sustantivo' || !m || !['m', 'f'].includes(x.gender ?? '') || x.plural === 'solo plural') return [];
  const noun = m[2];
  // con mayúscula: países, fiestas y siglas (la France, le Nouvel An, le CV); «un France» no existe
  if (/^\p{Lu}/u.test(noun) || BOTH_GENDERS.has(noun)) return [];
  const es = spanishGender(term.meaning.es);
  const differs = es ? es !== x.gender : /En francés es (masculino|femenino)/.test(term.notes ?? '');
  return [
    {
      type: 'fr-gender',
      noun,
      meaning: term.meaning.es,
      article: x.gender === 'm' ? 'un' : 'une',
      shown: term.term,
      ...(differs ? { differs } : {}),
    },
  ];
}
