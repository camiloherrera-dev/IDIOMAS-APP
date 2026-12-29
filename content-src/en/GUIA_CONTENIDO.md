# Guía para escribir contenido del curso de inglés

Para quien escriba una tanda de contenido (una persona o un modelo). El curso es para hispanohablantes de
Colombia **desde cero**, y es público. La meta es C1 y después un examen (IELTS o TOEFL). **Inglés de
Estados Unidos** de A1 a B1 (ortografía, vocabulario y audio); desde B2 entran voces británicas. Antes de
escribir, lee entera esta guía, `INVESTIGACION.md` (sobre todo la tabla de gramática 3.2 y las secciones 4 y
5) y el índice del nivel en `PLAN_CURSO_INGLES.md` (sección 5).

## 1. Qué es una tanda

Una carpeta (por ejemplo `content-src/en/_a1/tanda1/`) con:

- `curso.txt`: unidades y lecciones de vocabulario nuevas.
- `frases.txt`: frases en contexto para **todas** las lecciones de la tanda.
- `escucha.txt`: una escucha por unidad, con 4 diálogos.
- `lecturas.txt`: una lectura por unidad, con 3 preguntas y una tarea de escritura.
- `gramatica.txt`: la gramática de cada unidad (tabla 3.2 de `INVESTIGACION.md`).
- `base.txt`, `nombres.txt`, `cognados.txt` (opcionales): palabras gramaticales, nombres propios o cognados
  que hagan falta.

`herramientas/ejemplo/` es una tanda de muestra con todos los archivos: cópiale el formato. **No se toca
ningún otro archivo del repositorio.** Se prueba con:

    python3 content-src/en/herramientas/probar_tanda.py a1 content-src/en/_a1/tanda1

La tanda está terminada cuando esa orden no imprime ninguna línea que empiece por `✗` (error) ni por `!`
(aviso). Un aviso significa casi siempre que una frase usa una palabra que todavía no se ha enseñado. Con
`--aplicar` se integra en las fuentes y cada palabra nueva recibe su id definitivo (`en-a1-0001`…). Para el
AFI automático hace falta el CMUdict: `python3 content-src/en/afi.py --bajar` (una vez).

## 2. `curso.txt`

    @@ NEW
    == en-a1-casa | A1 | La casa | Describe tu casa y dónde están las cosas.

    -- en-a1-casa-l1 | Mi cuarto
    bedroom = habitación, cuarto #s
    chair = silla #s
    under = debajo de #prep
    child, children = niño, niña #s
    go = ir #v
    wake up = despertarse #v
    cheap = barato #adj

`@@ NEW` añade unidades al final del nivel; `@@ <id de unidad>` añade lecciones a una unidad existente.

Reglas:

- Ids: unidad `en-<nivel>-<tema>`, lección `<unidad>-l<n>`. Solo minúsculas, números y guiones. **No escribas
  ids de palabras**: los pone `--aplicar`. Para repasar una palabra de otra lección: `+ en-a1-0005`.
- **Unas 8 palabras por lección** (entre 6 y 9; 6 cuando son difíciles: falsos amigos, pares que se
  confunden) y **entre 5 y 8 lecciones de vocabulario por unidad**.
- Agrupa por **situación**, no por categoría: una lección mezcla sustantivos, verbos y adjetivos de la misma
  escena. Nada de siete colores o siete animales seguidos.
- **Qué palabras:** las de la NGSL por frecuencia que pida la situación de la unidad (cuando esté la copia
  local, `build.py --cobertura` dice cuáles faltan). No gastes tarjetas en cognados transparentes (sección 4).
- La clase va al final: `#s` sustantivo, `#v` verbo, `#adj`, `#adv`, `#prep`, `#conj`, `#pron`, `#det`,
  `#num`, `#expr`, `#interj`.
- **Sustantivos sin artículo** y en singular. Plural irregular tras una coma: `child, children`,
  `person, people`, `knife, knives`. Los regulares (*-s, -es, -ies*) los deduce el generador.
  **Incontables** (*advice, information, bread, homework*): línea `  inc: sí`. El generador rechaza sus
  plurales en las frases.
- **Verbos en infinitivo sin *to***. Los irregulares toman pasado y participio de `irregulares.txt` (la ficha
  los muestra solos). Si un verbo irregular no está en esa lista, el generador avisa al ver su pasado:
  escribe `  formas: pasado participio` en la ficha y dilo en tu informe para agregarlo a la lista. Verbos frasales como **una sola palabra**:
  `wake up`, `look for`, `turn on`. Un verbo con un sentido regular (*lie* «mentir» → *lied*) lleva
  `  reg: sí`.
- **Patrón del verbo** cuando importa: `  pat: + -ing` (*enjoy*), `  pat: + to + inf.` (*want*),
  `  pat: + on` (*depend*).
- **AFI:** no hace falta escribirlo: sale del CMUdict y el informe lo lista para revisarlo. Escríbelo con
  `  ipa:` (sin barras, estadounidense) solo si el generador lo pide: homógrafos (*read, live, lead*) o
  palabras que el diccionario no tiene.
- **Falsos amigos** (tabla 5 de `INVESTIGACION.md`): añade `  ff: sí` y una nota (`  n:`) que diga qué NO
  significa y cómo se dice eso en inglés.
- **Ortografía británica** distinta: `  uk: colour`. Se acepta en los ejercicios.
- **Notas** (`  n:`) cortas y útiles para un hispanohablante: trampas de pronunciación («suena “yúyuali”»),
  diferencias con el español, a quién se le dice.
- Desde B1: `  def:` (definición corta en inglés sencillo, **escrita por ti**; nunca copies las de la NAWL ni
  de diccionarios) y `  col:` (una colocación frecuente).
- Significados en español de Colombia, cortos: carro, celular, plata, apartamento, bus, mesero, jugo.

## 3. `frases.txt`

    She [woke up=wake up] [late] today. | Hoy ella se despertó tarde.
    My [children=child] [ate=eat] [bread] in the [kitchen]. | Mis hijos comieron pan en la cocina.

- **Entre 4 y 6 frases por lección, y cada palabra de la lección debe ser foco de al menos una frase.**
- La palabra foco va entre corchetes tal como aparece. Si la forma no es la de la ficha o es ambigua, se
  indica la palabra: `[went=go]`, `[saw=see]` (*saw* también es «serrucho»), `[left=leave]`. Un verbo frasal
  junto va en un solo corchete: `[woke up=wake up]`; separado, cada pieza con su pista:
  `[Turn=turn on] it [on=turn on].`
- Una frase solo puede usar palabras **ya enseñadas**, gramática de su nivel o inferior y las palabras de
  `base.txt` y `cognados.txt`. La herramienta lo comprueba, también las contracciones (*don't, it's, I'm*) y
  el posesivo (*Ana's*, *the students'*).
- Frases naturales, de entre 4 y 10 palabras, que alguien diría en Estados Unidos. Varía sujetos y tiempos
  según el nivel (tabla 3.2): en A1 casi todo en presente, y el pasado solo desde la unidad 14.
- Usa contracciones como un hablante real (*I'm, don't, it's*) desde A1: es lo que se va a oír.
- Traducción al español de Colombia, natural, no palabra por palabra.
- Nada de guiones largos (— o –). Comillas dobles, nunca simples (el apóstrofo es parte de la palabra).

## 4. Cognados (decisión 4 del plan)

Una palabra que un hispanohablante entiende sin estudiarla (*hotel, hospital, university, important,
visit*) **no lleva tarjeta**: va en `cognados.txt` y se puede usar en frases y lecturas.

    A1 | hospital #s
    A1 | important #adj
    A1 | visit #v

Criterios en `INVESTIGACION.md`, 4.1: se escribe casi igual, significa lo mismo, no tiene trampa de
pronunciación (*chocolate, vegetable, comfortable* llevan tarjeta) y no cambia de gramática (*information*
es incontable: tarjeta). La lista sale en el informe (`cognados aceptados sin tarjeta`) para revisarla.

## 5. `escucha.txt`

    == Escucha: en la cafetería | @en-a1-comida
    F: Hi! What can I get you?
    M: A coffee and a sandwich, please.
    Q: ¿Qué pide el hombre?
    + Un café y un sándwich
    - Un jugo y un sándwich
    - Solo un café
    = Un cliente pide en una cafetería.

- Una escucha por unidad, anclada con `@<id de unidad>`, con **4 diálogos** separados por una línea vacía.
- `F:` y `M:` son dos voces (mujer y hombre); `N:` es un aviso o un mensaje grabado. `Q:` pregunta (**en
  español en A1**, en inglés desde A2), `+` respuesta correcta, `-` dos distractores verosímiles (que no
  sean también correctos), `=` de qué trata.
- El título debe ser único en todo el curso.

## 6. `lecturas.txt`

    == My new apartment | @en-a1-casa
    T: Primer párrafo.
    = Traducción completa al español.
    Q: Pregunta (en español en A1; en inglés desde A2)
    + correcta
    - falsa
    - falsa
    W: Consigna en español | bedroom, chair, under | 25 | Texto modelo en inglés. | Traducción del modelo.

- Una lectura por unidad: A1 entre 50 y 80 palabras; A2 entre 70 y 100; B1 entre 90 y 130; B2 entre 130 y
  200; C1 entre 200 y 300. Desde B1 la app pone límite de tiempo.
- `W:` es la tarea de escritura: consigna, tres palabras del curso que hay que usar **separadas por comas**
  (tal como están en la ficha; un verbo frasal entero: `wake up`), mínimo de palabras (A1: 20 a 30; A2: 30 a
  40; B1: 40 a 60; B2: 80 o más), un texto modelo que cumpla todo eso y su traducción. Todo en una línea.

## 7. `gramatica.txt`

    == presente-simple | Presente simple | Rutinas y la -s de tercera persona | @en-a1-rutina-l2
    > ## La regla
    > Con *he*, *she* e *it* el verbo lleva **-s**: *she works*, *he goes*.
    c: work works go goes
    She [works] in a bank. | Ella trabaja en un banco.

- Encabezado: `== id | título | resumen | @lección o unidad`. Con `keep` en vez de título, la guía ya existe
  en `src/languages/en/content/grammar/<id>.md`: léela antes.
- Las líneas `>` son la explicación (markdown, en español, con ejemplos en inglés). **Escrita con tus
  palabras**: el Core Inventory dice qué va en cada nivel, no se copia nada de él ni de ningún libro.
- Entre 6 y 8 frases con la forma que se practica entre corchetes; `c:` son las opciones del hueco.
- `c:` sin ` | ` se parte por espacios: una palabra por opción (`c: work works go goes`). Para opciones de **varias
  palabras** sepáralas con ` | ` (con un espacio a cada lado): `c: should have | could have | might have`. Si la
  línea lleva ` | `, solo cuenta ese separador y los espacios dentro de cada opción se conservan. Ojo: los huecos
  son de una palabra y los distractores salen de `c:` más todas las palabras entre corchetes de la guía; una
  opción de varias palabras solo sirve si los huecos que la usan también son de varias palabras. Para huecos de
  una palabra deja `c:` con palabras sueltas.
- El generador cuenta cuántas frases de cada guía pueden dar un hueco de «Completa la frase» (hacen falta al
  menos 2 distractores: `c:` más las demás palabras entre corchetes). Si una guía da menos de 4 (o menos de las
  que tiene), `build.py --report` lo cuenta en una línea que empieza por `i` (informativa, no es error ni aviso):
  amplía `c:` con 2 a 4 alternativas del mismo grupo (formas del mismo verbo, otras preposiciones…).
- `pl: children` (plural irregular, se muestra en la ficha) y `formas:` (solo para que el comprobador acepte la
  forma) son distintos: el plural que se debe ver en la ficha va en `pl:`.
- El título de una lectura sale como «Lectura: <título>»; si el encabezado ya empieza por «Lectura:» no se repite.
- Explica lo que le cuesta a un hispanohablante: sujeto obligatorio (*It is raining*), adjetivo antes del
  sustantivo, adjetivos sin plural, *-s* de tercera persona, *make/do*, *say/tell*, preposiciones
  (*depend on, married to, good at*), *the* en generalizaciones (*Life is hard*, no *The life*).

## 8. Calidad: inglés de Estados Unidos

- **Vocabulario de EE. UU.:** apartment, cell phone, elevator, subway, truck, vacation, check (la cuenta),
  fall (otoño), soccer, French fries, cookie, line (fila), restroom. No flat, mobile, lift, holiday, bill,
  autumn, football (fútbol), chips (papas fritas), queue, toilet (en un restaurante).
- **Ortografía de EE. UU.:** color, center, favorite, traveled, organize, gray. La británica va en `uk:`.
- **Mayúsculas:** *I* siempre; días, meses, idiomas y nacionalidades (*Monday, May, Spanish*).
- **Hora:** *at 7:30*, *at seven*, *7:30 a.m.*; nada de *pm* pegado a la cifra.
- Es mejor una frase sencilla y segura que una vistosa y dudosa. No inventes datos: los textos son casos
  claramente ficticios.
- Di en tu informe final qué probaste, qué no y de qué frases o palabras no estás seguro.

## Unidad 0 de A1: pronunciación

`pronunciacion.txt` (formato al inicio del archivo) → `units/a1-u00.json` (lo escribe `build.py`); las guías son `grammar/pron-*.md`. Ocho lecciones: siete con guía y un repaso de oído. El audio de las palabras lo hace `scripts/audio/gen_pares_en.py` (Kokoro en-us, la voz del curso; compara cada palabra con su pareja con Whisper y un parecido acústico; lo que no se distingue se cambia, no se publica). Para rehacerlo: `python3 -I scripts/audio/gen_pares_en.py en /tmp/models-en --cache /tmp/pcache`.
- Solo parejas que la voz y Whisper distinguen. Fallaron y se quitaron: think/sink, thin/sin, thank/sank (th/s), vest/best.
- La sílaba fuerte no se puede puntuar de forma automática: solo se comprueba que se entienda la palabra. Se revisa de oído.
- Dictados: nada de homófonos (right/write, two/to…).
