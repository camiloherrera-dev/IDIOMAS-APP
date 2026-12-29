# Guía para escribir contenido del curso de portugués

Para quien escriba una tanda de contenido (una persona o un modelo). El curso es para hispanohablantes de
Colombia que estudian solos. La meta es B2. **Solo portugués de Brasil.** Antes de escribir, lee
`INVESTIGACION.md` (sobre todo la tabla de gramática 2.2) y esta guía entera.

## 1. Qué es una tanda

Una carpeta (por ejemplo `content-src/pt/_a1/tanda1/`) con:

- `curso.txt`: unidades y lecciones de vocabulario nuevas.
- `frases.txt`: frases en contexto para **todas** las lecciones de la tanda.
- `escucha.txt`: una escucha por unidad, con 4 diálogos.
- `lecturas.txt`: una lectura por unidad, con 3 preguntas y una tarea de escritura.
- `gramatica.txt`: solo si la tanda lo pide.
- `base.txt`, `nombres.txt` (opcionales): palabras gramaticales o nombres propios que hagan falta.
- `cognados.txt` (opcional): cognados transparentes que se usan sin tarjeta (ver 4).

**No se toca ningún otro archivo del repositorio.** Se prueba con:

    python3 content-src/pt/herramientas/probar_tanda.py a1 content-src/pt/_a1/tanda1

La tanda está terminada cuando esa orden no imprime ninguna línea que empiece por `✗` (error) ni por `!`
(aviso). Un aviso significa casi siempre que una frase usa una palabra que todavía no se ha enseñado. Con
`--aplicar` se integra en las fuentes.

## 2. `curso.txt`

    @@ NEW
    == pt-a1-casa | A1 | Título de la unidad | Qué se aprende, en una frase.

    -- pt-a1-casa-l1 | Título de la lección
    a cadeira = la silla
    o pão, pães = el pan
    morar = vivir (residir) #v
    cansado = cansado #adj

`@@ NEW` añade unidades al final del nivel; `@@ <id de unidad>` añade lecciones a una unidad existente.

Reglas:

- Ids: unidad `pt-<nivel>-<tema>`, lección `<unidad>-l<n>`. Solo minúsculas, números y guiones.
- **Unas 8 palabras por lección** (entre 6 y 9; 6 cuando son difíciles: falsos amigos, pares como
  *avô/avó*) y **entre 5 y 8 lecciones por unidad**.
- Agrupa por **situación**, no por categoría: una lección mezcla sustantivos, verbos y adjetivos de la misma
  escena. Nada de siete colores o siete animales seguidos.
- **Sustantivos con su artículo**: `a casa`, `o problema`, `a viagem`. El artículo da el género y no queda
  en la ficha. Plural irregular tras una coma: `o pão, pães`, `o cidadão, cidadãos`, `o papel, papéis`.
  Los plurales regulares (`-s`, `-ão → -ões`, `-m → -ns`, `-l → -is`) los deduce el generador; las palabras
  en `-ão` **siempre** llevan su plural escrito.
- **Verbos en infinitivo con `#v`**. El conjugador de la app saca todas sus formas: no hace falta escribir
  irregulares. Pronominales con `-se`: `chamar-se = llamarse #v`. Régimen entre paréntesis:
  `gostar (de) = gustar #v`.
- Lo demás lleva la clase al final: `#adj`, `#adv`, `#prep`, `#conj`, `#expr`, `#pron`, `#num`, `#interj`.
  Los adjetivos van en masculino singular (`bonito`, `alemão`, `português`).
- **Falsos amigos**: añade debajo `  ff: sí` y una nota (`  n:`) que diga qué NO significa.
- Formas que el generador no deduce: línea `  formas: ...` bajo la palabra.
- Significados en español de Colombia, cortos: carro, celular, plata, arriendo, bus, tinto, mesero.

## 3. `frases.txt`

    Eu [tive=ter] uma ideia ótima. | Tuve una idea buenísima.
    A [cadeira] está na sala. | La silla está en la sala.

- **Entre 4 y 6 frases por lección, y cada palabra de la lección debe ser foco de al menos una frase.**
- La palabra foco va entre corchetes tal como aparece. Si la forma es ambigua (`vimos`: ver o vir; `fui`:
  ir o ser; `vir`: venir o futuro do subjuntivo de ver), se indica la palabra: `[vimos=ver]`.
- Una frase solo puede usar palabras **ya enseñadas**, gramática de su nivel o inferior y las palabras de
  `base.txt` y `cognados.txt`. La herramienta lo comprueba.
- Frases naturales, de entre 4 y 10 palabras, que alguien diría en Brasil. Varía sujetos y tiempos según
  el nivel (tabla 2.2 de `INVESTIGACION.md`): en A1 casi todo en presente, con *ir* + infinitivo y
  *estar* + gerundio.
- Traducción al español de Colombia, natural, no palabra por palabra.
- Nada de guiones largos (— o –).

## 4. Cognados (decisión 3 del plan)

Una palabra que un hispanohablante entiende sin estudiarla (*hospital, hotel, universidade, inteligente,
decidir*) **no lleva tarjeta**: va en `cognados.txt` y se puede usar en frases y lecturas.

    A1 | hospital #s
    A1 | inteligente #adj
    A1 | decidir #v

- Solo si se escribe igual o casi igual **y significa lo mismo**. Los falsos amigos (*polvo, salsa, largo,
  venda, esquisito*) llevan tarjeta siempre, con `ff: sí`.
- Las palabras con trampa de sonido o de ortografía también llevan tarjeta (*avô/avó, pais/país, ônibus*).
- La lista sale en el informe (`cognados aceptados sin tarjeta`) para revisarla.

## 5. `escucha.txt`

    == Escucha: no restaurante | @pt-a1-comida
    F: Boa noite! Vocês já escolheram?
    M: Sim, eu quero o frango com arroz.
    Q: O que o homem pede?
    + frango com arroz
    - peixe com arroz
    - só arroz
    = Un cliente pide la comida en un restaurante.

- Una escucha por unidad, anclada con `@<id de unidad>`, con **4 diálogos** separados por una línea vacía.
- `F:` y `M:` son dos voces; `N:` es un aviso o un mensaje grabado. `Q:` pregunta en portugués, `+`
  respuesta correcta, `-` dos distractores verosímiles (que no sean también correctos), `=` de qué trata.
- El título debe ser único en todo el curso.

## 6. `lecturas.txt`

    == Minha casa nova | @pt-a1-casa
    T: Primer párrafo.
    = Traducción completa al español.
    Q: Pregunta (en español en A1; en portugués desde A2)
    + correcta
    - falsa
    - falsa
    W: Consigna en español | palavra1 palavra2 palavra3 | 25 | Texto modelo en portugués. | Traducción del modelo.

- Una lectura por unidad: A1 entre 50 y 80 palabras; A2 entre 70 y 100; B1 entre 90 y 130; B2 entre 130 y
  200. Desde B1 la app pone límite de tiempo.
- `W:` es la tarea de escritura: consigna, tres palabras del curso que hay que usar (tal como están en el
  curso, sin artículo), mínimo de palabras (A1: 20 a 30; A2: 30 a 40; B1: 40 a 60; B2: 80 o más), un texto
  modelo que cumpla todo eso y su traducción. Todo en una sola línea.
- **Desde B1 la consigna imita el Celpe-Bras**: propósito y lector definidos («escribe un correo a la
  administración del edificio para…»), no solo una lista de palabras.

## 7. `gramatica.txt`

    == contracoes | Contracciones | de, em, a y por con el artículo | @pt-a1-casa-l2
    > ## La regla
    > **de + o = do**, **em + a = na** …
    c: do da no na ao à pelo pela
    Eu moro [na] rua Augusta. | Vivo en la calle Augusta.

- Encabezado: `== id | título | resumen | @lección o unidad`. Con `keep` en vez de título, la guía ya
  existe en `src/languages/pt/content/grammar/<id>.md`: léela antes.
- Las líneas `>` son la explicación (markdown). Entre 6 y 8 frases con la forma que se practica entre
  corchetes; `c:` son las opciones del hueco.

## 8. Calidad: portugués de Brasil

- **Pronombres:** *você* con verbo en 3.ª persona; *a gente* = nosotros, con verbo en 3.ª del singular.
  *Tu* no se usa en las frases. El pronombre de objeto va **antes** del verbo al hablar (*me chamo*,
  *te amo*, *ela me ligou*), no *chamo-me*.
- **Vocabulario de Brasil:** ônibus, trem, café da manhã, celular, geladeira, banheiro, legal, você. No
  autocarro, comboio, pequeno-almoço, telemóvel, frigorífico, casa de banho, fixe.
- **Gerundio:** *estou estudando*, nunca *estou a estudar*.
- **Contracciones obligatorias:** *no*, *na*, *do*, *da*, *ao*, *pelo*. Nunca *em o* ni *de a*.
- **Tildes:** *você, está, avó, ônibus, três*: revisa cada una. Las mayúsculas solo en nombres propios
  (los días y los meses van en minúscula).
- Es mejor una frase sencilla y segura que una vistosa y dudosa. No inventes datos: los textos son casos
  claramente ficticios.
- Di en tu informe final qué probaste, qué no y de qué frases o palabras no estás seguro.

## Pronunciación (`pronunciacion.txt`)

Unidad 0 de A1. El formato está explicado al inicio del archivo; las guías `pron-*.md` se escriben a mano en `content/grammar`.

- Una pareja solo entra si el audio la distingue. Tras cambiar palabras: `python3 content-src/pt/build.py` y
  `python3 -I scripts/audio/gen_pares_pt.py pt MODELOS --prueba` (mide sin escribir); sin `--prueba` deja los MP3.
- La voz dice mal las palabras sueltas («tapa» suena «sapo», «pau» suena «paus»): por eso `gen_pares_pt.py` las dice dentro
  de una frase y las recorta. `gen_audio.py` no toca las palabras de `scripts/audio/pares-pt.json`.
- El dictado (`dic:`) solo lleva palabras con una única escritura posible.

## Banco de las pruebas (`pruebas/<nivel>.txt`)

Lo usan la prueba de ubicación, la prueba de nivel (salto y ascenso) y el simulacro. El formato está explicado, con un
ejemplo de cada tarea, al comienzo de `pruebas.py`, que genera `src/languages/pt/content/exams/<nivel>.json`.

- La primera opción es la correcta; la app las baraja. `~guía` enlaza el ítem con su guía y `= …` es la traducción.
- `*forma` en una opción: error puesto a propósito (*fazo*, *vido*); no se busca en el vocabulario.
- Tamaño mínimo: cuatro veces lo que usa una prueba. `build.py` avisa si falta. No bajar esos números.
- Solo puede haber **una** respuesta posible sin ver la traducción, porque en la prueba la traducción no sale.
  «Eles ___ a casa no sábado» admite *limparam*, *limpavam* y *limparão*; «**Ontem** eles ___ a casa» sin *limpavam*, no.
- La correcta no puede ser casi siempre la opción más larga, sobre todo en las lecturas.
- `pruebas/transparentes.txt`: palabras que el curso no enseña y que un hispanohablante entiende igual. Solo valen aquí.
