# Curso de portugués: investigación previa

Hecha el 11 de diciembre de 2026: es el paso 1 de `PLAN_CURSO_PORTUGUES.md` (sección 5.3), antes de tocar el
generador. Cada dato dice si se **verificó** en la fuente o si queda **por verificar**. Lo que no se pudo
comprobar no se da por cierto.

Punto de partida: el curso tiene 4 unidades y 102 palabras. Camilo ya estudió hasta los tres subjuntivos,
la app es ahora su único curso y la meta es B2. Solo portugués de Brasil.

## 0. Resumen: qué cambia respecto al plan

1. **SUBTLEX-PT-BR no se usa.** Su licencia es CC BY-NC-ND 4.0 (no comercial y sin obras derivadas), y
   Hanko se piensa cobrar. En su lugar se usa la lista `pt_br` de FrequencyWords (subtítulos de
   OpenSubtitles 2018, contenido CC BY-SA 4.0), que además se puede descargar desde el entorno de trabajo.
   Detalle en 3.1.
2. **El Referencial Camões no cambia los temas por nivel.** Sus 9 dominios de vocabulario («noções
   específicas») son los mismos de A1 a B2. Lo que sube de un nivel a otro es la profundidad dentro de
   cada tema. Por eso las unidades de B1 y B2 vuelven a temas de A1 (casa, salud, compras) con más
   vocabulario y más gramática. Detalle en 2.3.
3. **Subjuntivos: se sigue a Brasil, no al Referencial.** El Referencial (portugués europeo) pone el
   presente do conjuntivo en B1, y el imperfeito y el futuro en B2. Los programas brasileños (UFABC)
   ponen los tres en B1. Se quedan los tres en B1, como dice el plan.
4. **Cuatro puntos de gramática cambian de nivel** frente a la tabla 4.2 del plan, para seguir al
   Referencial: el *mais-que-perfeito composto* (*tinha feito*) baja de B1 a A2; el *pretérito perfeito
   composto* (*tenho estudado*) sube de A2 a B1; los participios dobles (*aceito/aceitado*) bajan de B2 a
   B1; *-íssimo* sube de A2 a B1. El futuro do presente se queda en A2 aunque el Referencial lo pone en
   B1 (ver 2.2). La tabla final está en 2.2.
5. **Cognados:** cerca de la mitad de las 10 000 palabras más frecuentes del portugués de Brasil se
   escriben igual en español. Ese grupo incluye falsos amigos y nombres propios, así que la lista de
   cognados aceptados (`cognados.txt`) se revisa a mano, palabra por palabra. Detalle en 3.3.
6. **La cobertura real solo se puede medir con la lematización** (paso 2). Medido por formas exactas, el
   curso tiene 77 de las 1000 formas más frecuentes como palabra de ficha. Esa cifra subestima, porque
   casi todas las formas frecuentes son conjugaciones (*é, tem, vai*) o contracciones (*do, na*).
   Detalle en 4.

## 1. Decisiones que salen de esta investigación

1. **Gramática por nivel:** la tabla de 2.2 sustituye a la tabla 4.2 del plan. Las guías nuevas se
   escriben contra esa tabla.
2. **Vocabulario:** frecuencia de FrequencyWords `pt_br` + los 9 dominios del Referencial + lo que pide el
   Celpe-Bras. La lista de frecuencia se guarda en `content-src/pt/referencia/`, fuera de git (se añade a
   `.gitignore`, como la carpeta de referencias del alemán). El curso escribe su propio vocabulario y el
   generador informa de lo que falta (`build.py --cobertura`).
3. **Bandas de frecuencia por nivel (hipótesis de trabajo, a confirmar en el paso 2):** se miden en
   lemas, no en formas, y sin contar los cognados aceptados.

   | Nivel | Lemas más frecuentes que debería cubrir |
   | --- | --- |
   | A1 | los primeros 800 |
   | A2 | hasta 1800 |
   | B1 | hasta 3500 |
   | B2 | hasta 6000, completados con el vocabulario de los temas del Celpe-Bras |

   Las cifras son estimaciones, igual que las de la sección 4 del plan. Se ajustan cuando el generador
   pueda contar por lemas.
4. **B2 sin lista oficial:** se arma con la banda de frecuencia de arriba, los 9 dominios a fondo y los
   temas que circulan en el Celpe-Bras (medios brasileños, sociedad, trabajo, medio ambiente, educación,
   tecnología). La correspondencia entre los niveles del Celpe-Bras y el MCER no es oficial: se toma
   solo como orientación.
5. **Pruebas de nivel:** desde B1, la tarea de escritura de la prueba imita una tarea del Celpe-Bras (un
   texto de entrada, un propósito y un lector definidos). Ver 5.
6. **Herramienta de conjugación (paso 3):** se conservan las 4 personas de Brasil (*eu, você/ele,
   nós, vocês/eles*). *Tu* y *vós* no se conjugan, como dice la decisión 7 del plan.

## 2. Gramática: Referencial Camões PLE

### 2.1 Qué es y cómo se leyó

- **Qué es (verificado):** documento del Camões, I.P. para enseñar portugués como lengua extranjera.
  Sigue el MCER, describe los niveles A1 a C2 y tiene inventarios de funciones, nociones y gramática por
  nivel. Se presenta en pares de niveles (A1-A2, A2-B1…). Se puede descargar gratis como ebook en la
  Biblioteca Digital Camões.
- **Variante:** la página no lo dice de forma explícita, pero los ejemplos son de portugués europeo
  (*pequeno-almoço*, *autocarro*, *tu*, *estar a* + infinitivo). Hay que adaptarlo a Brasil (ver 2.2).
- **Cómo se leyó:** la página completa tiene unos 910 000 caracteres y desde la terminal no hay acceso a
  instituto-camoes.pt. Se leyó por tramos con la herramienta web, que da resúmenes. Los inventarios de
  A1, B1 y B2 salieron claros. El de A2 salió mezclado en dos tramos: los puntos que dependen de esa
  lectura van marcados como **por verificar en el ebook**.
- **Pendiente:** descargar el ebook a `content-src/pt/referencia/` y confirmar los puntos marcados antes
  de escribir las guías de A2 (paso 3).

### 2.2 Tabla final de gramática por nivel (adaptada a Brasil)

Columna «Referencial»: el nivel que le da el Referencial. **=** coincide con el plan; **⇄** el nivel cambia
respecto al plan.

| Punto | Nivel | Referencial | Nota |
| --- | --- | --- | --- |
| **A1** | | | |
| Pronunciación; pronombres, *você*, *a gente*, *o senhor* | A1 | A1 | = |
| Artículos y **contracciones** (*do, na, pelo, num*) | A1 | A1 | = |
| Género y plural (*-ão → -ões/-ães/-ãos*, *-l → -is*) | A1 | A1 | = |
| Presente regular, irregular y con alternancia vocálica (*durmo, sinto, visto, prefiro*) | A1 | A1 | La alternancia vocálica es del Referencial; no estaba en el plan |
| *ser / estar / ficar*; *ter* como «haber»; *estar com* | A1 | A1 | = |
| *ir* + infinitivo; *estar* + gerundio; *ter que*; *costumar*, *começar a*, *acabar de*, *poder*, *dever* + infinitivo | A1 | A1 | En Brasil, *estar* + gerundio sustituye a *estar a* + infinitivo |
| Imperativo afirmativo con *você* | A1 | A1 | Solo como frases hechas (*Fale devagar*, *Pode repetir?*); la regla va en A2 |
| Posesivos (*seu* frente a *dele/dela*), demostrativos, interrogativos | A1 | A1 | = |
| Preposiciones de lugar y tiempo; números, hora y fechas | A1 | A1 | = |
| **A2** | | | |
| Pretérito perfeito regular e irregular; pretérito imperfeito (con *queria* de cortesía) | A2 | A2 | = |
| Perfeito frente a imperfeito | A2 | A2 | = |
| Imperativo afirmativo y negativo con *você* | A2 | A2 | En Brasil usa las formas del subjuntivo (*fale, não fale*): se enseña como formas fijas |
| Participio y ***mais-que-perfeito composto*** (*tinha feito*) | A2 | A2 (por verificar) | ⇄ el plan lo tenía en B1 |
| Futuro do presente (*farei, direi, trarei*) | A2 | B1 | Se queda en A2 como en el plan: en Brasil se usa poco al hablar y solo tiene 3 irregulares |
| Comparativos (*mais… do que, tão… quanto*) y superlativo relativo; *melhor, pior, maior, menor* | A2 | A1 o A2 (por verificar) | = |
| Pronombres de objeto y su posición en Brasil (antes del verbo; *ele* como objeto al hablar) | A2 | A1-A2 (por verificar) | = |
| Reflexivos; *já / ainda*; *há / faz / desde* | A2 | A2 | = |
| Verbos con preposición (*pensar em, precisar de, gostar de*) | A2 | A2 | = |
| Pasiva con *estar* + participio (*a porta está fechada*) | A2 | A2 | Nuevo frente al plan |
| Coordinación (*nem, logo, por isso, pois*) y subordinadas con indicativo (*enquanto, desde que, como, se*) | A2 | A2 | Nuevo frente al plan |
| Adverbios en *-mente*; diminutivo *-inho* para reconocer (*cafezinho*) | A2 | B1 (diminutivo) | El diminutivo es tan común en Brasil que se reconoce desde A2; se estudia en B1 |
| **B1** | | | |
| ***Pretérito perfeito composto*** (*tenho estudado* = «he venido estudiando») | B1 | B1 | ⇄ el plan lo tenía en A2 |
| Presente do subjuntivo (*talvez*, expresiones impersonales, deseo, duda, *embora, para que, caso*) | B1 | B1 | = |
| Imperfeito y **futuro do subjuntivo** (*quando, se, assim que, enquanto*) | B1 | B2 | Se sigue a Brasil (UFABC, B1) y a lo que ya estudió Camilo |
| Condicional (*futuro do pretérito*) y *se* + imperfeito + *-ria* | B1 | B1 | = |
| Infinitivo pessoal | B1 | B1 | = |
| Voz pasiva con *ser* | B1 | B1 | = |
| Relativos (*que, quem, onde, cujo*) | B1 | B1 | = |
| Participios dobles (*aceito/aceitado, pago/pagado*) | B1 | B1 | ⇄ el plan lo tenía en B2 |
| Superlativo en *-íssimo*; diminutivos y aumentativos | B1 | B1 | ⇄ el plan tenía *-íssimo* en A2 |
| Discurso indirecto básico; conectores (*embora, caso, a não ser que, já que, até que*) | B1 | B1 | = |
| *acabar de*, *deixar de*, *continuar* + gerundio | B1 | B1 | El Referencial usa *continuar a*; en Brasil es *continuar* + gerundio |
| **B2** | | | |
| Subjuntivos compuestos (*tenha feito, tivesse feito, tiver feito*) y condicional compuesto (*teria feito*) | B2 | B2 | = |
| Condicionales irreales en pasado (*se tivesse estudado, teria passado*) | B2 | B2 | = |
| Infinitivo compuesto (*ter falado*); oraciones reducidas de gerundio, participio e infinitivo | B2 | B2 | = |
| Pasiva con *se* (*vendem-se casas*) | B2 | B2 | = |
| Correlación de tiempos en el discurso indirecto | B2 | B2 | = |
| Conectores argumentativos (*no entanto, contudo, todavia, portanto, por conseguinte, se bem que, por mais que, conforme*) | B2 | B2 | = |
| Regencia verbal y **crase**; registro formal frente a informal; nominalización | B2 | — | Propio de Brasil (escritura formal y Celpe-Bras); el Referencial no lo trata igual |
| Colocación del pronombre en la escritura formal (*ênclise*); *mesóclise* solo para reconocer | B2 | B2 | Las formas contraídas de Portugal (*mo, lho*) no se enseñan: van en una nota |

### 2.3 Temas de vocabulario («noções específicas»)

Los mismos 9 dominios en A1, A2, B1 y B2 (verificado en los tramos de cada nivel):

1. Identificación y caracterización personal
2. Casa y entorno
3. Vida diaria
4. Tiempo libre
5. Viajes y desplazamientos
6. Salud e higiene
7. Compras
8. Alimentación
9. Servicios

Las 10 situaciones nuevas de A1 del plan (4.1) caben todas en estos dominios. Para B1 y B2 las unidades
repiten dominios con situaciones más exigentes: alquilar un apartamento, una cita médica, un reclamo, un
trámite. A eso se suman los temas de opinión del Celpe-Bras.

## 3. Vocabulario

### 3.1 SUBTLEX-PT-BR: por qué no se usa

- **Qué es (verificado):** corpus de frecuencias de portugués de Brasil hecho con subtítulos: 61 millones
  de palabras y 136 147 formas distintas. Hay una versión filtrada con corrector ortográfico (78 908
  formas).
- **Licencia (verificado):** en OSF dice «Other». La página de herramientas del autor (Kevin Tang) indica
  **Creative Commons Attribution-NonCommercial-NoDerivatives 4.0**.
- **Por qué choca:** Camilo quiere cobrar por Hanko (pago único para desbloquear niveles). Usar la lista
  solo como consulta local probablemente no es redistribuirla, pero «no comercial» deja una duda que no
  hace falta tener: hay una alternativa libre. No soy abogado; si algún día se quiere usar SUBTLEX, lo
  seguro es pedirle permiso al autor.
- **Acceso:** osf.io está bloqueado desde la terminal del entorno de trabajo.

### 3.2 Alternativa elegida: FrequencyWords `pt_br`

- **Qué es (verificado):** listas de frecuencia de Hermit Dave hechas con OpenSubtitles 2018. La de
  `pt_br` tiene 50 000 formas con su número de apariciones. Es portugués de Brasil conversacional, como
  SUBTLEX.
- **Licencia (verificado):** código MIT y contenido CC BY-SA 4.0. Permite uso comercial. La condición
  «compartir igual» aplica si se redistribuye la lista o una adaptación de ella. El curso no la copia: solo
  la consulta para decidir qué palabras enseñar, y la lista queda fuera de git.
- **Acceso (verificado):** se descarga de GitHub desde el entorno de trabajo
  (`content/2018/pt_br/pt_br_50k.txt`).
- **Limitaciones:** son formas, no lemas (*é, era, foi, sou* cuentan aparte), y traen ruido de subtítulos
  (nombres en inglés como *josh*, *walter*). El generador tiene que agrupar por lema (paso 2) y filtrar
  nombres propios con una lista, como `nombres.txt` en alemán.
- **Respaldo:** `wordfreq` (paquete de Python, datos CC BY-SA 4.0) tiene portugués, pero sin separar
  Brasil de Portugal. Sirve para contrastar, no como fuente principal.

### 3.3 Cognados (para la decisión 3 del plan)

Comparando la lista `pt_br` con las 50 000 palabras más frecuentes del español (`wordfreq`), solo letras:

| Rango de frecuencia en portugués | Se escriben igual en español | Igual sin contar tildes |
| --- | --- | --- |
| 1 a 500 | 48 % | 52 % |
| 501 a 2000 | 45 % | 50 % |
| 2001 a 5000 | 47 % | 52 % |
| 5001 a 10 000 | 48 % | 52 % |

Lectura: la regla de cognados ahorra mucho, pero esas cifras son un techo, no el número real de cognados
útiles, por tres razones:

- Incluyen **falsos amigos** que el español también tiene escritos igual (*venda* es «venta» en
  portugués y «vendaje» en español; *polvo*, *salsa*, *largo*).
- Incluyen **formas** que coinciden por casualidad (*chamo* es «llamo»; *pode* sin tilde es «puede»,
  no «poda»).
- Incluyen **nombres propios** de los subtítulos.

Por eso `cognados.txt` se arma a mano y el generador lo muestra en el informe, para poder revisarlo.

### 3.4 Lo que aporta nuestro material

Las guías del proyecto son contenido propio y sirven de borrador para las guías de A2 y B1 (paso 3):

| Guía del proyecto | Puntos de la tabla 2.2 que cubre |
| --- | --- |
| `PORTUGUES_PARCIAL_2_Vocabulario_y_Verbos` | Perfeito, imperfeito y su contraste, futuro, *ir* + infinitivo, *estar* + gerundio, contracciones, posesivos, demostrativos, comparativos y superlativos, *ter / estar com / fazer*, marcadores de tiempo, conectores, *brincar/jogar*, *ver/olhar*; vocabulario de clima, animales, juegos, deportes, lugares, comida, familia, números |
| `PORTUGUES_PROVA_3_Subjuntivo_y_Vocabulario` | Los tres subjuntivos con la palabra que los dispara, condicional, *se tivesse… teria*, participios irregulares, los verbos con cambio de ortografía (*fique, chegue, consiga, dirija, esqueça*), *doer*, *haver*; vocabulario de música, colores, compras y restaurante, números grandes |

No cubren y hay que escribir desde cero: pronunciación ampliada, plurales en *-ão*, pronombres de objeto y
su posición, infinitivo pessoal, pasiva, relativos con *cujo*, *pretérito perfeito composto*, y todo B2.

## 4. Cobertura del curso actual (medida)

Medido sobre los archivos de `src/languages/pt/content/` de `main` (`62096b3`):

| Dato | Valor |
| --- | --- |
| Fichas | 102 (76 A1, 26 A2, 0 B1) |
| Clases de palabra | 32 sustantivos, 17 adjetivos, 15 números, 14 expresiones, 11 verbos, 6 adverbios, 5 interjecciones, 2 pronombres |
| Unidades y lecciones | 4 unidades de 3 lecciones; la unidad 4 (comida) está marcada A2 |
| Ejercicios escritos a mano | 141: 32 de opción múltiple, 31 de traducir, 30 de escuchar, 18 de ordenar, 18 de conjugar, 12 de emparejar |
| Guías de gramática | **6**, no 7 como dice el plan: saludos, pronunciación, números, ser/estar, presente regular, falsos amigos |
| Falsos amigos (herramienta) | 25 |
| Conjugación | 4 tiempos (presente, perfeito, imperfeito, futuro) y 4 personas |
| Niveles declarados | A1, A2, B1 (falta B2) |

Rango de frecuencia de cada ficha en la lista `pt_br` (para fichas de varias palabras, la menos frecuente):

| Rango | Fichas |
| --- | --- |
| 1 a 500 | 47 |
| 501 a 1000 | 15 |
| 1001 a 2000 | 17 |
| 2001 a 5000 | 14 |
| más de 5000 | 7 (*colombiano, brasileiro, onze, simpático, feijão, fruta, cardápio*) |
| sin dato | 2 (*meio-dia, segunda-feira*: el guion parte la palabra en la lista) |

Las fichas raras son razonables para un colombiano que estudia portugués de Brasil (*colombiano*,
*cardápio*), así que no se quitan.

**Cobertura por formas exactas** (cuántas de las formas más frecuentes son palabra de alguna ficha):
24 de las 100 primeras, 62 de las 500 primeras, 77 de las 1000 primeras y 94 de las 2000 primeras.
Esto **no** es la cobertura real: falta contar las conjugaciones, las contracciones y los plurales como
la misma palabra. Se mide de nuevo en el paso 2, con la lematización.

## 5. Forma del examen: Celpe-Bras

Verificado en el edital del Inep de 2024 y en artículos sobre el examen:

- **Parte escrita, 3 horas, cuatro tareas integradas:** cada una parte de un texto de entrada y pide un
  texto escrito.

  | Tarea | Entrada | Tiempo |
  | --- | --- | --- |
  | I | vídeo | 30 minutos |
  | II | audio | 30 minutos |
  | III | texto escrito | 1 hora |
  | IV | texto escrito | 1 hora |

  El vídeo y el audio se ponen dos veces seguidas.
- **Parte oral, 20 minutos:** 5 minutos sobre los datos personales del formulario y 15 sobre temas de la
  vida diaria y de los medios brasileños, a partir de materiales cortos.
- **Niveles que certifica:** Intermediário, Intermediário Superior, Avançado y Avançado Superior. No hay
  nivel básico.

**Cómo se lleva a la app:**

- **Prueba de nivel B1:** escucha de un audio (como la tarea II), lectura de un texto (como las tareas III
  y IV) y una escritura con propósito y lector definidos, por ejemplo: «escribe un correo a la
  administración del edificio para pedir…». Sin vídeo.
- **Prueba de nivel B2:** igual, con textos más largos, opinión argumentada y registro formal.
- La parte oral no se puede evaluar en la app; queda fuera, como en el HSK.
- La app no da niveles del Celpe-Bras: solo imita la forma de sus tareas.

## 6. Lo que hay que llevar al paso 2

- Copiar `pt_br_50k.txt` a `content-src/pt/referencia/` y añadir esa carpeta al `.gitignore`.
- Lista de nombres propios para filtrar el ruido de los subtítulos (como `nombres.txt` en alemán).
- La lematización tiene que reconocer las 4 personas de Brasil en todos los tiempos de la tabla 2.2, más
  las formas de *tu* que aparezcan en citas (para no marcarlas como palabra no enseñada).
- `--cobertura` cuenta por lema y por banda de frecuencia (decisión 3), y muestra aparte los cognados
  aceptados.
- Los casos difíciles del plan (5.1) siguen igual: *fui, vimos, pôs, vir* (futuro do subjuntivo de *ver*),
  *pães, alemães, papéis, naquela, pelo*.

## 7. Por verificar

| Qué | Cómo |
| --- | --- |
| Inventario de A2 del Referencial (posición de comparativos, pronombres de objeto y *mais-que-perfeito composto*) | Descargar el ebook de la Biblioteca Digital Camões y leer la sección de A2 |
| Bandas de frecuencia de la decisión 3 | Medir en el paso 2 con el generador, por lemas |
| Lista de cognados aceptados | Armarla a mano en el paso 2 y revisarla en el informe |
| Programa de B2 de una universidad brasileña (como el de B1 de la UFABC) | Buscarlo antes de empezar B2 (paso 7) |

## Fuentes

1. Instituto Camões, Referencial Camões PLE: <https://www.instituto-camoes.pt/activity/centro-virtual/referencial-camoes-ple>
2. UFABC, CPFOL, programa de los módulos intermedios B1: <https://site.ufabc.edu.br/images/docs/idiomas/cpfol/ementas/ementa_modulos_intermediarios_b1_cpfol.pdf>
3. SUBTLEX-PT-BR en OSF: <https://osf.io/vb5yp/>
4. Kevin Tang, herramientas y licencia de SUBTLEX-PT-BR: <https://tang-kevin.github.io/Tools.html>
5. FrequencyWords (Hermit Dave), licencias: <https://github.com/hermitdave/FrequencyWords>
6. Inep, edital del Celpe-Bras 2024: <https://cui.edu.ar/pdf/2.%20Edital%20Celpe-Bras%202024-02.pdf?c=1>
7. Edital del Celpe-Bras 2026 (DOU), parte oral de 20 minutos: <https://www.ufrgs.br/acervocelpebras/wp-content/uploads/2026/05/EDITAL-No-8-DE-20-DE-FEVEREIRO-DE-2026-EDITAL-No-8-DE-20-DE-FEVEREIRO-DE-2026-DOU-Imprensa-Nacional.pdf>
8. Revista da Abralin, estructura y niveles del Celpe-Bras: <https://revista.abralin.org/index.php/abralin/article/download/1749/1948>
