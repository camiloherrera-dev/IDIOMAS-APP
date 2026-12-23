import type { CoursePart } from './access/parts';
import type { ComponentType, LazyExoticComponent } from 'react';
import type { ZodType } from 'zod';
import type { ExerciseData, Term, Unit } from './schema';
import type { ExamBank } from './exams';

export type { Example, ExerciseData, Lesson, Sentence, Term, Unit } from './schema';

export interface Guide {
  id: string;
  title: string;
  summary: string;
  level?: string;
  order: number;
  /** cuerpo en Markdown */
  body: string;
}

export interface LanguageContent {
  units: Unit[];
  vocab: Term[];
  guides: Guide[];
  /** forma de una palabra (en minúscula) → significado, para tocar cualquier palabra de una lectura («deixei») */
  glossary?: Record<string, string>;
  /** ids de términos de versiones anteriores del curso → id actual (las tarjetas viejas siguen sirviendo) */
  legacy?: Record<string, string>;
  /** ids de lecciones de versiones anteriores → id actual (para conservar el progreso) */
  legacyLessons?: Record<string, string>;
  /** banco de las pruebas de nivel por nivel (core/exams); sin banco se usa la prueba generada */
  exams?: Record<string, ExamBank>;
  /** niveles del curso que no están cargados (piden la versión completa, o no se pudieron bajar) → cuántas lecciones tienen */
  missing?: Record<string, number>;
}

export interface CheckResult {
  correct: boolean;
  /** correcto con un detalle menor (tilde, errata) */
  partial?: boolean;
  feedback?: string;
  /** forma correcta para mostrar en la hoja de feedback */
  solution?: string;
}

export interface ExerciseContext {
  lang: LanguagePack;
  content: LanguageContent;
  prefs: { voiceRate: number; sounds: boolean; /** mostrar la lectura (pinyin) en frases y lecturas */ showPinyin: boolean };
}

export interface ExerciseProps<TData> {
  data: TData;
  ctx: ExerciseContext;
  /** respuesta actual (null = aún no hay nada que comprobar) */
  answer: unknown;
  setAnswer: (answer: unknown) => void;
  /** 'checked' bloquea la interacción y muestra la corrección */
  status: 'answering' | 'checked';
  result?: CheckResult;
  /** comprobar desde dentro del ejercicio (p. ej. Enter en un input) */
  submit: (answer?: unknown) => void;
}

export interface ExercisePlugin<TData extends ExerciseData = ExerciseData> {
  type: string;
  /** nombre corto para la UI: "Escuchar y elegir" */
  label: string;
  schema: ZodType<TData>;
  Component: ComponentType<ExerciseProps<TData>>;
  check: (data: TData, answer: unknown, ctx: ExerciseContext) => CheckResult;
  /**
   * Ejercicios que se autocorrigen al completarse (emparejar parejas):
   * no muestran el botón "Comprobar".
   */
  autoSubmit?: boolean;
}

export interface LanguageTool {
  id: string;
  title: string;
  description: string;
  Component: LazyExoticComponent<ComponentType<{ lang: LanguagePack }>>;
}

export interface AnswerCheckOptions {
  /** lenient: una tilde mal cuenta como "casi correcto". strict: es un error con pista. */
  diacritics: 'lenient' | 'strict';
  /** mensaje cuando el único fallo son diacríticos y el modo es strict */
  diacriticsFeedback?: string;
  /** distancia de Levenshtein ≤ 1 aceptada en palabras de 6+ letras */
  typoTolerance: boolean;
}

/** datos gramaticales de una palabra para listas y fichas (p. ej. artículo y plural en alemán) */
export interface WordGrammar {
  /** partícula que va delante y se resalta con color (el artículo); siempre va escrita */
  lead?: { text: string; className: string };
  /** la palabra sin la partícula */
  base: string;
  /** forma relacionada que se muestra en gris al lado (el plural) */
  aside?: string;
  /** datos cortos para la ficha, junto al nivel ("Masculino", "Plural: die Tische") */
  facts: string[];
  /** formas extra que también encuentra la búsqueda (el plural) */
  forms: string[];
  /** valor que usa `wordFilter` (en alemán, el artículo) */
  group?: string;
}

export interface LanguagePack {
  id: string;
  /**
   * idioma en preparación: no aparece en la app publicada. Se ve en desarrollo (`npm run dev`) o al
   * compilar con VITE_BORRADORES=1, para revisarlo antes de abrirlo a los usuarios.
   */
  draft?: boolean;
  /**
   * idioma publicado pero incompleto: se ve con la marca «En preparación» y la ruta avisa qué niveles vienen.
   * `levels` solo lista los niveles que ya tienen contenido (así los rangos no esperan niveles vacíos).
   */
  preparing?: {
    /** niveles que todavía no existen, en orden («A2», «B1») */
    upcoming: string[];
    /** aviso corto para la ruta (por ejemplo, que el audio usa la voz del navegador) */
    note?: string;
  };
  name: string;
  nativeName: string;
  /** glifo corto para la insignia del idioma ("Pt", "中") */
  glyph: string;
  flag: string;
  locale: string;
  direction: 'ltr' | 'rtl';
  script: 'latin' | 'hanzi' | 'cyrillic' | 'arabic' | 'other';
  /** separador entre palabras al formar frases ("" en chino) */
  wordSeparator: ' ' | '';
  features: {
    tones?: boolean;
    characters?: boolean;
    romanization?: 'pinyin' | 'romaji' | null;
    conjugation?: boolean;
    gender?: boolean;
  };
  theme: {
    /** color de acento en OKLCH, claro y oscuro */
    accent: string;
    accentDark: string;
    /** acento secundario (detalles, logros) */
    secondary: string;
  };
  levels: { id: string; name: string }[];
  answerCheck: AnswerCheckOptions;
  /** `parts`: los niveles que no van en la compilación y llegaron con permiso (core/access) */
  loadContent: (parts?: CoursePart[]) => Promise<LanguageContent>;
  exercises?: ExercisePlugin<any>[];
  tools?: LanguageTool[];
  normalizeAnswer?: (s: string) => string;
  /** ejercicios propios del idioma generados para una palabra (p. ej. tonos en chino) */
  drills?: (term: Term) => ExerciseData[];
  /** niveles con examen oficial y su tamaño, para mostrar la cobertura de vocabulario */
  coverage?: { level: string; label: string }[];
  /** bloque extra en la ficha de una palabra (p. ej. orden de trazos) */
  termDetail?: LazyExoticComponent<ComponentType<{ term: Pick<Term, 'term' | 'reading'> }>>;
  /** gramática de una palabra para Vocabulario: artículo con color, plural, datos de la ficha, formas para buscar */
  wordGrammar?: (term: Pick<Term, 'term' | 'pos' | 'extra'>) => WordGrammar | undefined;
  /** datos que se muestran en la tarjeta de palabra nueva de las lecciones (p. ej. AFI y pasado en inglés) */
  introFacts?: (term: Pick<Term, 'term' | 'pos' | 'extra'>) => string[];
  /** filtro extra en Vocabulario por `WordGrammar.group` (p. ej. der, die, das) */
  wordFilter?: { label: string; options: { value: string; label: string }[] };
  renderTerm?: ComponentType<{ term: Pick<Term, 'term' | 'reading'>; size?: 'sm' | 'md' | 'lg' | 'xl'; showReading?: boolean }>;
}
