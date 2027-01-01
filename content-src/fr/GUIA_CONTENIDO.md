# Guía para escribir contenido del curso de francés

Para quien escriba una tanda de contenido (una persona o un modelo). El curso es para hispanohablantes de
Colombia que estudian solos, desde cero hasta B2. **Francés estándar de Francia.** Antes de escribir, lee
`PLAN_CURSO_FRANCES.md` (índice de unidades y gramática por nivel), `INVESTIGACION.md` y esta guía entera.
El A1 (`curso/a1.txt`, `frases/a1.txt`…) es el modelo: míralo antes de empezar.

## 1. Qué es una tanda

Una carpeta (por ejemplo `content-src/fr/_a2/tanda1/`) con:

- `curso.txt`: unidades y lecciones de vocabulario nuevas.
- `frases.txt`: frases en contexto para **todas** las lecciones de la tanda.
- `escucha.txt`: una escucha por unidad, con 4 diálogos.
- `lecturas.txt`: una lectura por unidad, con 3 preguntas y una tarea de escritura.
- `gramatica.txt`: las guías de la tanda (ver la tabla de gramática del plan).
- `base.txt`, `nombres.txt`, `cognados.txt` (opcionales): líneas extra para esos archivos.

**No se toca ningún otro archivo del repositorio.** Se prueba con:

    python3 content-src/fr/herramientas/probar_tanda.py a2 content-src/fr/_a2/tanda1

La tanda está terminada cuando esa orden no imprime ninguna línea que empiece por `✗` (error) ni por `!`
(aviso). Un aviso significa casi siempre que una frase usa una palabra que todavía no se ha enseñado. Con
`--aplicar` se integra en las fuentes.

## 2. `curso.txt`

    @@ NEW
    == fr-a2-souvenirs | A2 | Título de la unidad | Qué se aprende, en una frase.

    -- fr-a2-souvenirs-l1 | Título de la lección | intro=imparfait
    la maison = la casa
    l'école (f) = la escuela
    l'œil (m), yeux = el ojo
    les gens (m) = la gente
    parler = hablar #v
    se souvenir (de) = acordarse (de) #v
    heureux = feliz #adj
    le serveur = el mesero
      fem: serveuse

- Ids: unidad `fr-<nivel>-<tema>`, lección `<unidad>-l<n>`. Solo minúsculas, números y guiones.
- **Unas 8 palabras por lección** (entre 6 y 9) y **entre 4 y 7 lecciones por unidad**.
- Agrupa por **situación**, no por categoría: una lección mezcla sustantivos, verbos y adjetivos de la misma
  escena.
- **Sustantivos con su artículo**: `le`, `la`; con `l'` o `les` el género va entre paréntesis: `l'école (f)`,
  `les gens (m)`. Plural irregular tras una coma (`le travail, travaux`). Los plurales regulares (`-s`; `-eau
  → -eaux`; `-al → -aux`) los deduce el generador.
- **Verbos en infinitivo con `#v`**. El conjugador de la app saca todas sus formas, irregulares incluidos.
  Pronominales con `se` o `s'`: `se lever = levantarse #v`. Un verbo en -ir o -re que no esté en `IRREGULAR`,
  `FAMILIES` ni en los regulares comprobados de `conjugate.ts` sale como aviso en el informe: añádelo allí
  después de comprobar su conjugación.
- Lo demás lleva la clase al final: `#adj`, `#adv`, `#prep`, `#conj`, `#expr`, `#pron`, `#num`, `#interj`.
  Los adjetivos van en masculino singular; si el femenino es irregular, `formas:` (`beau` → `formas: bel
  belle beaux belles`). Nombres de persona con femenino: `fem: actrice`.
- **Falsos amigos**: `  ff: sí` y una nota (`  n:`) que diga qué NO significa.
- **Género distinto al español** (*la mer, le lait, la dent*): nota que lo diga.
- `+ fr-w-<palabra>` repasa en esta lección una palabra ya presentada.
- Significados en español de Colombia, cortos: carro, celular, plata, arriendo, bus, tinto, mesero.

## 3. `frases.txt`

    J'[ai=avoir] faim. | Tengo hambre.
    Je me [lève=se lever] tôt. | Me levanto temprano.
    La [maison] est grande. | La casa es grande.

- **Entre 4 y 8 frases por lección, y cada palabra de la lección debe ser foco de al menos una frase.**
- La palabra foco va entre corchetes tal como aparece. Si la forma es de varios términos (`suis`: être y
  suivre; `est`; `appelle`: appeler y s'appeler), indica la palabra: `[suis=être]`. Para un término repetido
  con otra clase, usa su id: `[déjeuner=fr-w-dejeuner]`.
- Con elisión, el corchete va después de la partícula: `J'[habite]`; el generador lo junta (`[J'habite]`).
- Una frase va a la lección de su palabra foco **más tardía** y solo puede usar palabras ya enseñadas antes,
  más `base.txt`, `cognados.txt` y `nombres.txt`. Si una frase repasa una palabra vieja y usa una nueva, pon
  también la nueva entre corchetes.
- Frases naturales, de 4 a 12 palabras, que alguien diría en Francia. Traducción natural al español de
  Colombia, no palabra por palabra.
- Apóstrofo recto (`'`). Nada de guiones largos (— o –). Espacio antes de `? ! :` como en francés.

## 4. Cognados

Una palabra que un hispanohablante entiende **por escrito y al oído** (*hôtel, musique, important,
décider*) no lleva tarjeta: va en `cognados.txt` y se puede usar en frases y lecturas.

    A2 | situation #s
    A2 | différent #adj
    A2 | expliquer #v

- Solo si se escribe casi igual **y significa lo mismo**. Los falsos amigos llevan tarjeta siempre.
- Las que se leen bien pero suenan muy distinto (*oiseau, monsieur, août*) llevan tarjeta.

## 5. `escucha.txt`

    == Escucha: au restaurant | @fr-a2-cuisine
    F: Bonsoir ! Vous avez choisi ?
    M: Oui, je voudrais le poisson.
    Q: Qu'est-ce que l'homme commande ?
    + le poisson
    - la viande
    - une soupe
    = Un cliente pide la comida.

- Una escucha por unidad, anclada con `@<id de unidad>`, con **4 diálogos** separados por una línea vacía.
- `F:` y `M:` son dos voces; `N:` un aviso. `Q:` en francés, `+` correcta, `-` dos distractores verosímiles
  que no sean también correctos, `=` de qué trata (español). El título debe ser único en todo el curso.

## 6. `lecturas.txt`

    == Mon enfance | @fr-a2-souvenirs
    T: Texto.
    = Traducción completa.
    Q: Pregunta (en español en A1; en francés desde A2)
    + correcta
    - falsa
    - falsa
    W: Consigna en español | mot1 mot2 mot3 | 35 | Texto modelo en francés. | Traducción del modelo.

- Una lectura por unidad: A1 50 a 80 palabras; A2 70 a 110; B1 100 a 140; B2 140 a 200.
- `W:` es la tarea de escritura: consigna, **tres palabras sueltas del curso** (sin artículo; nada de
  expresiones de varias palabras), mínimo de palabras (A2: 30 a 40; B1: 50 a 70; B2: 100 o más), un modelo
  que las use y cumpla el mínimo, y su traducción. Todo en una línea.
- Desde B1 la consigna imita el DELF: propósito y lector definidos (correo a un amigo, mensaje a un vecino,
  opinión en un foro).

## 7. `gramatica.txt`

    == imparfait | El imparfait | Hábitos y descripciones en pasado | @fr-a2-souvenirs-l2
    > ## Cuándo se usa
    > …
    c: étais avais faisais allais
    Quand j'[étais] petit, j'habitais à Cali. | Cuando era pequeño, vivía en Cali.

- Encabezado: `== id | título | resumen | @lección o unidad`. Las líneas `>` son la explicación (markdown,
  en español, con tablas cortas y una sección «Pronunciación» cuando ayude).
- Un corchete con varias palabras (`[il y a]`) es un solo hueco; `[n'] habite` y `[n']habite` dan «n'habite». Si alguna
  opción de `c:` tiene varias palabras, se separan todas con ` | ` (`c: depuis | pendant | il y a`).
- Entre 6 y 8 frases con la forma practicada entre corchetes; `c:` son las opciones del hueco.

## 8. Calidad

- **Sujeto siempre**: *il pleut*, *c'est*. Negación completa al escribir (*ne… pas*).
- **Partitivo y contracciones obligatorios**: *du pain*, *au cinéma*, *de l'eau*. Nunca *à le* ni *de le*.
- **Tildes**: revisa *à, où, été, très, être, déjà, ça*. Las mayúsculas solo en nombres propios y al inicio;
  días, meses, idiomas y nacionalidades (adjetivo) en minúscula.
- **Passé composé con être** y concordancia del participio (*elle est partie*).
- Es mejor una frase sencilla y segura que una vistosa y dudosa. Los textos son casos claramente ficticios.
- Di en tu informe final qué probaste, qué no y de qué frases o palabras no estás seguro.

## Repaso de gramática (`repaso/<nivel>.txt`)

Banco propio de la unidad 0 (igual en inglés, `content-src/en/repaso/`). Al menos 5 preguntas por guía:

```
== id-de-la-guía
frase con [el tramo que se evalúa] | traducción | mal / mal / mal | pista opcional
```

- Las opciones malas son errores típicos del hispanohablante, nunca otra respuesta válida para esa traducción.
- La pista (el infinitivo) solo se pone si la respuesta es única: con ella la app puede pedir que se escriba.
- El lector y sus comprobaciones están en `content-src/en/banco.py`.
