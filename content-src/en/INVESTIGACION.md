# Curso de inglés: investigación previa

Hecha el 16 de diciembre de 2026. Es el paso 1 del orden de trabajo de `PLAN_CURSO_INGLES.md` (versión 2,
sección 9), antes de escribir contenido. Cada dato dice si se **verificó** en la fuente o si queda **por
verificar**. Lo que no se pudo comprobar no se da por cierto.

## 0. Resumen: qué cambia respecto al plan

1. **NGSL y NAWL: licencia confirmada, CC BY-SA 4.0** (verificado en sus páginas, 2.1 y 2.2). La parte
   «ShareAlike» obliga a publicar con la misma licencia cualquier material adaptado de ellas. Por eso las
   listas solo se usan para **elegir y ordenar** las palabras y para medir cobertura; **las definiciones en
   inglés sencillo de la NAWL no se copian** (el plan decía usarlas en las fichas). Las definiciones de B1 en
   adelante se escriben con palabras propias.
2. **No se pudieron bajar las listas desde el entorno de trabajo**: la red de la sesión no deja entrar a
   newgeneralservicelist.com. Hay que bajarlas a mano (2.5). Mientras tanto no hay cifras de cobertura.
3. **Core Inventory: solo consulta.** Sus derechos son del British Council y de Eaquals, y Eaquals pide
   permiso escrito para reproducirlo o adaptarlo (verificado, 2.3). Sirve para decidir en qué nivel va cada
   punto; las guías se escriben con palabras propias, como decía el plan.
4. **Academic Collocation List (Pearson): solo consulta.** Su página no da ninguna licencia abierta
   (verificado, 2.4). Las colocaciones de B2 y C1 son selección propia, como ya decía el plan.
5. **Once puntos de gramática cambian de nivel o se agregan** para seguir al Core Inventory (tabla 3.2).
   Los más importantes: el condicional cero y *used to* bajan a A2, el tercer condicional baja a B1, y se
   agregan las *question tags* y la deducción con *must/can't* (B1) y el futuro perfecto (B2), que el plan
   no tenía.
6. **Cognados:** lista inicial de 141 en `cognados.txt` (A1 y A2) con criterios de la sección 4. Las palabras
   parecidas al español con trampa de pronunciación o de gramática llevan tarjeta (4.2).
7. **Falsos amigos:** 88 en la sección 5, con el nivel en que conviene enseñarlos. Son la base de la
   herramienta (plan: unos 80) y de los distractores de las pruebas difíciles.
8. **AFI automático** con el CMU Pronouncing Dictionary (licencia BSD), en vez de escribirlo de memoria
   (2.6). El plan no decía de dónde salía.

## 1. Decisiones que salen de esta investigación

1. **Vocabulario:** la NGSL 1.2 por frecuencia elige las palabras de A1 a B1; la NAWL 1.2, las académicas de
   B2 y C1. Cada palabra se reparte en la unidad cuya situación la pide (como en portugués). El generador
   informa la cobertura con `--cobertura` en cuanto estén las copias locales.
2. **Fichas:** significado, frases, notas y definiciones en inglés son propios (el AFI sale del CMUdict, decisión 4). No se copia ningún texto
   de NGSL, NAWL, Core Inventory, Cambridge, Oxford ni Pearson.
3. **Créditos en la app** (cuando se publique inglés): «Selección de vocabulario guiada por la NGSL 1.2 y la
   NAWL 1.2 (Browne, Culligan y Phillips, CC BY-SA 4.0)». No es obligatorio si no se publica material
   adaptado, pero es lo correcto y evita dudas. Y el del CMUdict (2.6), que sí es obligatorio.
4. **AFI:** sale del CMU Pronouncing Dictionary (2.6), no de memoria.
5. **Gramática:** la tabla 3.2 sustituye a las columnas de gramática del índice del plan (sección 5).
6. **Ortografía:** el término de la ficha va en inglés estadounidense de A1 a C1 (también en B2 y C1, donde el
   plan escribió las listas en británico: *urbanisation, behaviour, labour market*). La forma británica va
   en `uk:` y se acepta en todos los ejercicios escritos y en la lematización.
7. **No se trae ninguna lista a git.** Las copias de NGSL y NAWL van en `content-src/en/referencia/`, que
   está en `.gitignore`.

No soy abogado: esto es una lectura prudente de las licencias. Si más adelante se quieren usar las
definiciones de la NAWL, el autor ofrece permisos aparte en charlie-browne.com.

## 2. Licencias y fuentes

### 2.1 NGSL 1.2 (verificado el 16 de diciembre de 2026)

- Autores: Browne, C., Culligan, B. y Phillips, J. Licencia: **Creative Commons Attribution-ShareAlike 4.0
  International**, según la página de la lista. La página general dice que las listas son abiertas «incluso
  para uso comercial».
- 2.809 palabras. La versión pasó de 1.01 a 1.2 en 2023.
- Archivos que ofrece: CSV con estadísticas (el único con el orden de frecuencia), TXT alfabético, CSV
  lematizado para enseñanza y para investigación, XLSX con definiciones en inglés sencillo y un CSV de 52
  **palabras suplementarias sin frecuencia** (días, meses, números). Esas 52 hay que meterlas en A1 a mano.
- La NGSL agrupa por *flemmas* (lema con sus formas, sin separar la clase de palabra). Por eso el generador
  compara con las formas que reconoce la lematización, no solo con el término de la ficha.

### 2.2 NAWL 1.2 (verificado)

- Mismos autores y misma licencia (CC BY-SA 4.0). 957 palabras. Está hecha para usarse con la NGSL 1.2 y
  reemplaza a la AWL de Coxhead.
- La página dice que NGSL y NAWL juntas cubren cerca del 92 % de un corpus académico de 288 millones de
  palabras.
- Trae un CSV de definiciones en inglés sencillo. **No se usa** (decisión 1.2): copiarlas volvería BY-SA
  el vocabulario de la app.

### 2.3 Core Inventory for General English (verificado)

- British Council y Eaquals (North, Ortega y Sheehan, 2010; edición de 2011). Hay un folleto completo y unos
  pósteres de A1 a C1 (actualizados en 2018).
- Derechos: «Copyright British Council/EAQUALS». La página de derechos de Eaquals dice que su material no se
  puede reproducir, distribuir, modificar ni publicar en otro sitio sin permiso escrito.
- Uso en Hanko: se consulta para decidir el nivel de cada punto (eso es un dato, no un texto). Las guías y las
  tablas de la app se escriben con palabras propias.
- Se leyeron los pósteres completos (gramática y expresiones por nivel) y el apéndice E del folleto desde A2
  (los puntos por nivel). Del apéndice E no se pudo ver la cursiva que marca los puntos menos centrales: **por
  verificar** si se quiere afinar.
- El propio documento advierte que un punto puede salir en varios niveles (por ejemplo, la predicción en B1,
  B2 y C1) y que el acuerdo entre fuentes es mayor de A1 a B2 que en C1.

### 2.4 Academic Collocation List (verificado)

- Pearson; Ackermann y Chen (2013). 2.469 colocaciones del inglés académico escrito, sacadas de un corpus de
  más de 25 millones de palabras.
- La página de Pearson ofrece el PDF y el Excel, pero no menciona ninguna licencia abierta. Se trata como
  «todos los derechos reservados»: se puede consultar, no copiar. Las colocaciones del plan (B2 y C1) ya son
  selección propia.

### 2.5 Descargas pendientes (Camilo)

La red de esta sesión no deja entrar a newgeneralservicelist.com. Para medir cobertura hay que bajar a mano,
desde https://www.newgeneralservicelist.com:

1. «NGSL 1.2 with basic statistics» (CSV) → guardarlo como `content-src/en/referencia/ngsl.csv`.
2. «NGSL supplementary words» (CSV) → `content-src/en/referencia/ngsl-suplemento.csv` (solo para consulta).
3. «NAWL 1.2 basic statistics» (CSV) → `content-src/en/referencia/nawl.csv`.

Alternativa: permitir ese dominio en claude.ai (Ajustes → Capacidades, o el administrador en un plan Team) y
la siguiente sesión los baja sola. El generador lee la primera columna con letras como lema y usa la columna
«rank» si existe; si el formato real es otro, se ajusta `read_list` en `build.py` (es una función corta).

### 2.6 AFI: CMU Pronouncing Dictionary (verificado)

- Diccionario de pronunciación del inglés estadounidense de Carnegie Mellon (más de 130.000 palabras en
  ARPAbet). Licencia BSD de dos cláusulas: se puede usar y redistribuir, también con fines comerciales,
  conservando el aviso de derechos. Se baja desde su repositorio oficial (github.com/cmusphinx/cmudict), al
  que sí llega la red de esta sesión.
- Uso: `afi.py` convierte su ARPAbet a AFI y el generador llena el AFI de las fichas que no lo traen escrito.
  Es más fiable que escribir el AFI de memoria. Avisa cuando la palabra no está o es un homógrafo (*read,
  live, lead*): ahí el AFI se escribe a mano con `ipa:`.
- Créditos en la app: «Pronunciación (AFI) basada en el CMU Pronouncing Dictionary, © Carnegie Mellon
  University». El diccionario no va a git (`referencia/`): `python3 content-src/en/afi.py --bajar`.
- Limitaciones: es solo estadounidense (sirve de A1 a B1; desde B2 la ficha sigue mostrando la
  estadounidense), y a veces marca acentos secundarios que un diccionario escolar no pone (*thirty*
  /ˈθɜrˌdi/ con la *t* sonorizada). El informe del generador lista el AFI automático para revisarlo.

### 2.7 Lo que sigue sin usarse

AWL de Coxhead (la reemplaza la NAWL), Oxford 3000/5000 y English Vocabulary Profile (derechos de Oxford y
Cambridge), pruebas y listas de Cambridge, ETS y los libros Cambridge IELTS. Sin cambios respecto al plan.

## 3. Gramática por nivel

### 3.1 Qué dice el Core Inventory (resumen propio)

- **A1:** *to be*; presente simple y continuo; pasado simple (también de *to be*); *going to*; *I'd like*;
  *can/could*; imperativos; *there is/are*; posesivos y *'s*; preposiciones de lugar y de tiempo; preguntas;
  adverbios de frecuencia; comparativos y superlativos; *how much/how many* con incontables comunes;
  intensificadores básicos; *have got*.
- **A2:** pasado simple y continuo; *used to*; *going to*, *will* y presente continuo con valor de futuro;
  presente perfecto; gerundios y verbo + *-ing* o infinitivo; *to* + infinitivo de finalidad; condicionales
  cero y primero; verbos frasales comunes; *can/could*, *might/may*, *must/mustn't*, *have to*, *should*;
  contables e incontables, *much/many*; pronombres posesivos; artículos; adjetivos en *-ed/-ing*;
  comparativos y superlativos; conectores de secuencia (*first, then, after that, finally*).
- **B1:** *question tags*; *used to* y *would* para hábitos; pasado perfecto; *will* para predecir; futuro
  continuo; presente perfecto frente a pasado simple y presente perfecto continuo; condicionales segundo y
  **tercero**; pasiva simple; estilo indirecto; modales de posibilidad, **deducción** y obligación;
  *ought to*, *need to*; modales en pasado (*should have*, *might have*); conectores de causa, efecto y
  contraste.
- **B2:** tiempos narrativos (incluido el pasado perfecto continuo); **futuro perfecto** y futuro perfecto
  continuo; condicionales mixtos; *wish*; pasivas en todas sus formas; estilo indirecto; relativos; modales de
  deducción y especulación, *can't have*, *needn't have*; artículos con sustantivos abstractos; adverbios de
  actitud (*obviously, surprisingly*); conectores concesivos (*although, despite*) y de estructura formal
  (*furthermore, moreover, consequently, in conclusion*).
- **C1:** repaso de futuros; inversión tras adverbios negativos; condicionales mixtos en pasado, presente y
  futuro; modales en pasado; *wish / if only* para lamentos; todas las pasivas; verbos frasales separables;
  colocaciones, registro e idiomatismos; marcadores formales (*nevertheless, whereas*) e informales
  (*mind you, on top of that*).

### 3.2 Tabla final (sustituye a las columnas de gramática del índice del plan)

Regla: un punto va **en su nivel del Core Inventory o antes**, nunca después. Si el plan lo ponía antes y la
unidad lo pide (por ejemplo *should* en A1 para la salud), se queda antes como frase hecha y se estudia a
fondo en su nivel. «Igual» = el plan ya lo tenía bien.

| Punto | Core Inventory | Plan v2 | Queda en | Motivo |
|---|---|---|---|---|
| *to be*, pronombres, *a/an*, posesivos, *have/has*, *'s* | A1 | A1 U1–U3 | Igual | |
| *have got* | A1 | No está | B2 U11 (nota) | Es británico; la base de A1 a B1 es estadounidense. Se reconoce en una nota de A1 U3 |
| Preposiciones de tiempo y lugar, *there is/are* | A1 | A1 U4, U6 | Igual | |
| Presente simple, *-s*, frecuencia | A1 | A1 U5 | Igual | |
| Contables e incontables básicos, *some/any*, *I'd like* | A1 | A1 U7 | Igual | |
| *this/that*, *How much…?* | A1 | A1 U8 | Igual | |
| Imperativo | A1 | A1 U9 | Igual | |
| *like/love/hate* + *-ing*, *can* | A1 | A1 U10 | Igual | |
| Presente continuo | A1 | A1 U11 | Igual | |
| *should* básico | A2 | A1 U13 | Igual (frase hecha) | Lo pide la situación (salud); a fondo en A2 U7 |
| Pasado simple y *was/were* | A1 | A1 U14 | Igual | |
| Intensificadores básicos (*very, really, quite*) | A1 | No está | A1 U3 | Descripciones |
| *going to* | A1 | A2 U3 | Igual | El Core Inventory lo trae desde A1; con 14 unidades llenas, A2 U3 es el primer sitio natural |
| Comparativos y superlativos | A1 | A2 U5 | Igual | Igual que *going to* |
| ***used to*** | **A2** | B1 U2 | **A2 U1** (reconocer) y B1 U2 (a fondo) | Sube un nivel en el plan |
| ***might/may* de posibilidad** | **A2** | B1 U8 | **A2 U3** | Va con los planes (*I might go*) |
| Presente perfecto | A2 | A2 U2 | Igual | |
| *have to / must* | A2 | A2 U4 | Igual | |
| Gerundio y verbo + *-ing* o *to* | A2 | A2 U8 | Igual | |
| ***to* + infinitivo de finalidad** | A2 | No está | **A2 U8** | Con los patrones verbales |
| ***Condicional cero*** | **A2** | B1 U13 | **A2 U12** (con el primero) | Se repasa en B1 U13 con la ciencia |
| Primer condicional | A2 | A2 U12 | Igual | |
| Pasado continuo | A2 | A2 U11 | Igual | |
| ***Pronombres posesivos*** (*mine, yours*) | A2 | No está | **A2 U6** | *Is this bag yours?* |
| ***Adjetivos en -ed/-ing*** (*bored/boring*) | A2 | No está | **A2 U11** | Error típico del hispanohablante («estoy aburrido» = *I'm bored*) |
| Verbos frasales comunes y **cómo se separan** (*turn it off*) | A2 (separar: C1) | A2 | A2 desde el principio | Sin la regla del pronombre en medio se aprenden mal; C1 solo agrega los de tres piezas y los idiomáticos |
| Conectores de secuencia | A2 | A2 U13 | Igual | |
| *used to* / *would* para hábitos | B1 / B2 | B1 U2 | Igual | *would* se adelanta: va con *used to* |
| Presente perfecto con *for/since* y continuo | B1 | B1 U3 | Igual | |
| *too/enough* | B1 | B1 U4 | Igual | |
| Pasado perfecto | B1 | B1 U5 | Igual | |
| ***Tercer condicional*** | **B1** | B2 U6 | **B1 U5** | Va con el pasado perfecto y los imprevistos (*If I had checked…*) |
| Segundo condicional | B1 | B1 U6 | Igual | |
| Pasiva simple | B1 | B1 U7 | Igual | |
| *will/may/might* para predecir | B1 | B1 U8 | Igual | |
| Relativos especificativos | B2 | B1 U9 | Igual | Antes del Core Inventory, pero lo piden las descripciones de B1 |
| Estilo indirecto | B1 | B1 U11 | Igual | |
| ***Deducción con must/can't*** | **B1** | No está | **B1 U13** | *It must be…*, *It can't be…* |
| Modales de permiso, obligación, *ought to*, *need to* | B1 | B1 U14 | Igual, con *ought to* y *need to* | |
| ***Modales en pasado*** (*should have, might have*) | B1 | No está | **B1 U14** | Con los demás modales |
| ***Question tags*** | **B1** | No está | **B1 U15** | Al opinar (*It's expensive, isn't it?*) |
| Conectores de causa y contraste | B1 | B1 U15 | Igual | |
| Futuro continuo | B1 | B1 U16 | Igual | |
| Artículos a fondo (sustantivos abstractos) | B2 | B2 U1 | Igual | |
| Contables e incontables a fondo | B2 | B2 U2 | Igual | |
| ***Futuro perfecto y futuro perfecto continuo*** | **B2** | No está | **B2 U2** (segunda lección de gramática) | *By 2030, robots will have replaced…* |
| Patrones verbales | B2 | B2 U3 | Igual | |
| Modales para matizar, ***can't have, needn't have*** | B2 | B2 U4 | Igual, con *can't have* y *needn't have* explícitos | |
| Condicionales (repaso de los cuatro y mixtos) | B2 | B2 U6 | Igual (el tercero ya viene de B1) | |
| Pasiva y verbos para citar | B2 | B2 U7 | Igual | |
| Relativos explicativos | B2 | B2 U8 | Igual | |
| *wish / if only* | B2 / C1 | B2 U9 | Igual | Para lamentos se repasa en C1 U7 |
| Pasado perfecto continuo, tiempos narrativos | B2 | B2 U10 | Igual | |
| Registro formal e informal | C1 | B2 U11 | Igual | |
| Conectores concesivos y de estructura, ***adverbios de actitud*** | B2 | B2 U12 | Igual, con adverbios de actitud | |
| Lenguaje matizado e impersonal | C1 | C1 U1 | Igual | |
| Sustantivación | C1 | C1 U2 | Igual | |
| Contraste y concesión formal | C1 | C1 U3 | Igual | |
| Causa y efecto formal | C1 | C1 U4 | Igual | |
| Cláusulas de participio, todas las pasivas | C1 | C1 U5 | Igual | |
| Tiempos narrativos C1 | C1 | C1 U6 | Igual | |
| Inversión y oraciones escindidas | C1 | C1 U7 | Igual | |
| Oraciones complejas y puntuación | C1 | C1 U8 | Igual | |
| Repaso de futuros y condicionales mixtos en los tres tiempos | C1 | No está | C1 U9 (escribir para la universidad) | |

Las unidades de A2 y B1 que reciben un punto nuevo pueden necesitar una segunda lección de gramática (el
plan admite 1 o 2 por unidad).

## 4. Cognados

### 4.1 Criterios para `cognados.txt`

Una palabra va a `cognados.txt` (sin tarjeta, usable en frases y lecturas) solo si cumple las cuatro:

1. **Se escribe casi igual** que en español, con los cambios regulares que un hispanohablante reconoce sin
   estudiar: *-tion/-ción, -ity/-idad, -ous/-oso, -ic/-ico, -ent/-ente, -ary/-ario, -ize/-izar*.
2. **Significa lo mismo** en el uso más común. Si no, es falso amigo (sección 5) y lleva tarjeta.
3. **No tiene trampa de pronunciación** que un principiante vaya a decir mal (4.2).
4. **No cambia de gramática** respecto al español (4.3).

Ejemplos: *hotel, hospital, university, problem, important, possible, visit, decide*. La lista inicial
(A1 y A2, 141 palabras) está en `cognados.txt`; cada tanda agrega los de su nivel, y el informe del generador
dice cuáles se usaron. Sin la NGSL no se pudo medir qué parte del vocabulario frecuente son cognados (en
portugués era casi la mitad; en inglés será mucho menos en A1 y bastante más en B2 y C1).

### 4.2 Parecidos al español pero con tarjeta por la pronunciación

*chocolate* (/ˈtʃɔklɪt/), *vegetable* (/ˈvɛdʒtəbəl/), *comfortable* (/ˈkʌmftərbəl/), *tomato*, *minute*
(/ˈmɪnɪt/, y homógrafo de *minute* «diminuto»), *island* (s muda), *muscle* (c muda), *salmon* (l muda),
*receipt* (p muda; además falso amigo), *debt* (b muda), *hour* y *honest* (h muda), *chaos*, *chemistry*,
*architect* y *technique* (*ch* = /k/), *psychology* (p muda), *Europe* (/ˈjʊrəp/), *vehicle*.

### 4.3 Parecidos al español pero con tarjeta por la gramática

Incontables que en español se cuentan: *information*, *advice*, *news*, *furniture*, *equipment*, *research*,
*homework*, *luggage*, *evidence*. *People* (plural de *person*). Llevan `inc: sí` y el generador rechaza
sus plurales (*informations*).

## 5. Falsos amigos

Base de la herramienta de falsos amigos (desde A2) y de los distractores de las pruebas difíciles
(sección 6.3 del plan). «Nivel» es el nivel en que conviene darlos como tarjeta.

| Inglés | Parece | Significa | Lo que parece se dice | Nivel |
|---|---|---|---|---|
| actually | actualmente | en realidad | currently, nowadays | A2 |
| actual | actual | real, verdadero | current | B1 |
| eventually | eventualmente | al final, con el tiempo | possibly, occasionally | B1 |
| eventual | eventual | final | possible | B2 |
| embarrassed | embarazada | avergonzado | pregnant | A2 |
| library | librería | biblioteca | bookstore | A1 |
| sensible | sensible | sensato | sensitive | B1 |
| carpet | carpeta | alfombra | folder | A2 |
| exit | éxito | salida | success | A1 |
| success | suceso | éxito | event | A2 |
| assist | asistir | ayudar | attend | B1 |
| attend | atender | asistir a | serve, deal with | A2 |
| realize | realizar | darse cuenta | carry out | A2 |
| career | carrera (universitaria) | trayectoria profesional | degree, major | A2 |
| argument | argumento | discusión, pelea; razonamiento | plot | B1 |
| discussion | discusión (pelea) | conversación, debate | argument | B1 |
| college | colegio | universidad, facultad | school | A2 |
| professor | profesor | profesor universitario | teacher | A2 |
| fabric | fábrica | tela | factory | B1 |
| lecture | lectura | conferencia, clase magistral | reading | B1 |
| sympathetic | simpático | comprensivo | nice, friendly | B1 |
| sympathy | simpatía | compasión, pésame | liking | B2 |
| pretend | pretender | fingir | intend | B1 |
| parents | parientes | padres | relatives | A1 |
| large | largo | grande | long | A1 |
| record | recordar | grabar; récord | remember | A2 |
| compromise | compromiso | acuerdo en que todos ceden | commitment | B2 |
| notice | noticia | notar; aviso | news | B1 |
| constipated | constipado | estreñido | have a cold | A2 |
| casualty | casualidad | víctima, herido | coincidence | B2 |
| casual | casual | informal | accidental | B1 |
| introduce | introducir | presentar (a alguien) | insert | A2 |
| molest | molestar | abusar sexualmente de alguien | bother, annoy | B2 |
| resume | resumen | reanudar | summary | B2 |
| rope | ropa | cuerda | clothes | A2 |
| soap | sopa | jabón | soup | A1 |
| terrific | terrorífico | estupendo | terrifying | B1 |
| vicious | vicioso | feroz, cruel | depraved | B2 |
| deception | decepción | engaño | disappointment | B1 |
| disgust | disgusto | asco | displeasure, upset | B1 |
| education | educación (modales) | formación, estudios | manners | A2 |
| exciting | excitante | emocionante | arousing | A2 |
| facility | facilidad | instalación | ease | B2 |
| advertise | advertir | anunciar, hacer publicidad | warn | B1 |
| billion | billón | mil millones | trillion | B1 |
| camp | campo | campamento | countryside, field | A2 |
| commodity | comodidad | materia prima, mercancía | comfort | C1 |
| contest | contestar | concurso | answer | B1 |
| costume | costumbre | disfraz | custom | A2 |
| demand | demandar | exigir | sue | B2 |
| diversion | diversión | desvío | fun | B2 |
| effective | efectivo (dinero) | eficaz | cash | B1 |
| gracious | gracioso | amable, cortés | funny | C1 |
| ignore | ignorar | no hacer caso | not know | B1 |
| injury | injuria | lesión | insult | B1 |
| involve | envolver | implicar, incluir | wrap | B1 |
| mayor | mayor | alcalde | older, bigger | B1 |
| miserable | miserable | muy triste, desdichado | stingy, mean | B1 |
| once | once | una vez | eleven | A1 |
| preservative | preservativo | conservante | condom | B2 |
| quit | quitar | renunciar, dejar | remove, take off | A2 |
| rare | raro | poco común; poco cocido (carne) | strange, weird | B1 |
| recipe | recibo | receta (de cocina) | receipt | A2 |
| receipt | receta | recibo | recipe, prescription | A2 |
| sane | sano | cuerdo | healthy | B2 |
| support | soportar | apoyar | put up with | B1 |
| sentence | sentencia | oración, frase; condena | ruling | A2 |
| suburb | suburbio | barrio residencial de las afueras | slum | B2 |
| tuna | tuna | atún | prickly pear | A2 |
| ultimately | últimamente | al final, en última instancia | lately | B2 |
| agenda | agenda | orden del día | diary, planner | B2 |
| apology | apología | disculpa | defense, praise | B1 |
| balloon | balón | globo | ball | A2 |
| bizarre | bizarro | extraño | brave | B2 |
| conductor | conductor | director de orquesta; cobrador | driver | B2 |
| dormitory | dormitorio | residencia estudiantil | bedroom | B1 |
| estate | estado | finca, propiedad | state | B2 |
| grocery | grosería | tienda de víveres | rudeness | A2 |
| jubilation | jubilación | júbilo | retirement | C1 |
| petrol | petróleo | gasolina (británico) | oil | B2 |
| topic | tópico | tema | cliché | B1 |
| mark | marca | nota, calificación; señal | brand | B1 |
| stranger | extranjero | desconocido | foreigner | A2 |
| assume | asumir | suponer | take on | B2 |
| remove | remover | quitar | stir | B1 |
| pie | pie | pastel, tarta | foot | A2 |
| collar | collar | cuello (de la camisa) | necklace | B1 |
| attempt | atentar | intentar | attack | B2 |

## 6. Lo que queda para las siguientes sesiones

- Bajar NGSL y NAWL (2.5) y correr `build.py --cobertura` antes de repartir las palabras de A1.
- Meter las 52 palabras suplementarias de la NGSL (días, meses, números) en A1 a mano.
- Al escribir guías de A1, releer los pósteres del Core Inventory de A1 y la tabla 3.2.
- Si se quiere afinar C1: ver en el folleto qué puntos están en cursiva (menos centrales).

## Fuentes

1. NGSL 1.2, página de la lista y licencia: https://www.newgeneralservicelist.com/new-general-service-list
2. NGSL Project, por qué funciona y licencia general: https://www.newgeneralservicelist.com/why-it-works
3. NAWL 1.2: https://www.newgeneralservicelist.com/new-academic-word-list
4. Core Inventory (folleto): https://www.teachingenglish.org.uk/sites/teacheng/files/media/documents/pub-british-council-eaquals-core-inventoryv2.pdf
5. Core Inventory (pósteres A1–C1): https://www.teachingenglish.org.uk/sites/teacheng/files/core_inventory_posters_2.pdf
6. Eaquals, página del Core Inventory y derechos: https://www.eaquals.org/resources/the-core-inventory-for-general-english/ y https://www.eaquals.org/copyright-disclaimer/
7. Pearson, Academic Collocation List: https://pearsonpte.com/organizations/researchers/academic-collocation-list/
8. CMU Pronouncing Dictionary y su licencia: https://github.com/cmusphinx/cmudict
