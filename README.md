# Seki

Web app instalable (PWA) para estudiar **chino** (HSK 1 a 5), **inglés** (A1 a C1), **alemán**, **portugués de Brasil** y **francés** (A1 a B2) a diario, pensada primero para iPhone. Funciona sin internet, guarda todo en el dispositivo y, con una cuenta, lo sincroniza entre dispositivos (Neon). Antes se llamó Lingo Lab y Hanko: esos nombres siguen en algunas rutas y claves internas (`public/hanko/`, `lingo-*`), que no se cambian para no perder el progreso guardado.

Los documentos están en [`docs/`](./docs/README.md).

## Qué incluye

- **Hoy**: la meta diaria con su anillo de XP, la racha (con un congelador por semana) y un botón que decide qué toca: repasar, seguir la ruta o practicar.
- **Ruta**: organizada por niveles, con una pestaña por nivel. Se puede entrar a cualquier nivel o saltarlo con una **prueba de nivel** (25 preguntas, 85 % para pasar).

    | Curso | Niveles | Unidades | Lecciones | Palabras | Guías |
    |---|---|---|---|---|---|
    | Chino | HSK 1 a 5 (HSK 3.0) | 169 | 906 | 3.607 | 117 |
    | Inglés | A1 a C1 + 3 simulacros IELTS | 70 | 802 | 3.462 | 119 |
    | Alemán | A1 a B2 | 83 | 730 | 3.585 | 41 |
    | Francés | A1 a B2 (en preparación) | 61 | 588 | 2.252 | 99 |
    | Portugués | A1 a B2 | 57 | 490 | 1.913 | 68 |

    _Contado en el repositorio el 28 de diciembre de 2026._
- **Lecciones generadas**: en chino cada lección indica solo sus palabras y frases; los ejercicios se arman al abrirla (reconocer, escuchar, significado → palabra, tonos, escribir el pinyin, parejas, completar la frase, ordenar, dictado). Hay cuatro tipos de lección: vocabulario, gramática (abre con la explicación), escucha (diálogos a dos voces con la pregunta al final, como en el HSK) y repaso de unidad.
- **Puntos débiles**: cada ejercicio de gramática o escucha cuenta para su tema. Con 3 fallos el tema aparece en Hoy como «Refuerza: …» y se limpia con 5 aciertos seguidos. Cada guía tiene «Practicar este punto».
- **Ejercicios**:
  - Del núcleo: opción múltiple (también como hueco en una frase), escuchar y elegir, traducir escribiendo, ordenar palabras (también de oído), emparejar y diálogo de escucha.
  - Del portugués: conjugar verbos.
  - Del chino: identificar tonos.
  - Del alemán: elegir der/die/das y completar huecos (casos, terminaciones, conjugación).
- **Repaso con FSRS** (`ts-fsrs`), al estilo Anki:
  - Tres tarjetas por palabra: reconocer (sin pinyin en el frente), **escuchar** (solo audio) y **escribir** (del español al chino, con la nota sugerida según lo que escribas). Las dos últimas nacen cuando reconocer ya aguanta unos días, y nunca salen dos de la misma palabra el mismo día.
  - Deshacer la última nota (botón o tecla `z`), apartar una tarjeta, y **sanguijuelas**: una tarjeta fallada 6 veces se aparta sola y queda en «Palabras difíciles» con espacio para un truco.
  - Retención objetivo configurable (85, 90 o 93 %), cupos separados de palabras nuevas y de repasos, intervalos previstos en cada botón.
  - **Cobertura por nivel** (palabras vistas y consolidadas de HSK 1 a 4) y meta con fecha: Hoy calcula cuántas lecciones al día hacen falta.
- **Corrección tolerante**:
  - Portugués: una tilde faltante cuenta como "casi correcto", y se acepta una errata en palabras largas.
  - Chino: se acepta hanzi o pinyin con números (`ni3 hao3`), y si fallas el tono te lo dice.
- **Guías de gramática** en Markdown, con ejemplos que se pueden escuchar.
- **Herramientas**:
  - Portugués: tabla de conjugación y falsos amigos.
  - Chino: números al oído (hora con 差 y 刻, precios, descuentos, cifras), entrenador de tonos, orden de trazos (hanzi-writer) y radicales.
  - Alemán: tabla de casos, verbos irregulares y preposiciones con su caso.
- **Diccionario personal**: búsqueda, filtros, ficha de cada palabra (en chino, con sus trazos) y palabras propias.
- **Progreso**: estadísticas, mapa de actividad, previsión de repasos, cobertura por nivel y logros. El botón **Copiar contexto para el tutor** resume tu estado (lección, cobertura, palabras recientes y difíciles, puntos débiles) para pegarlo en una conversación con Claude; el prompt del tutor está en [`docs/TUTOR_CHINO.md`](./docs/TUTOR_CHINO.md).
- **Ajustes**: tema claro, oscuro o del sistema; velocidad de voz; meta; límites diarios; exportar o importar el progreso en JSON; proteger el almacenamiento.
- **Cuenta (opcional)**: correo y contraseña o Google; el progreso se sincroniza entre dispositivos (Vercel + Neon). Ver más abajo.
- **PWA**: funciona offline, se instala en iOS (con instrucciones dentro de la app) y respeta las zonas seguras de la pantalla.

## Stack

React 19, TypeScript 7, Vite 8, Tailwind CSS 4, Motion, React Router 8, Zustand, Dexie (IndexedDB), ts-fsrs, Zod 4, hanzi-writer, Phosphor Icons, Sonner y vite-plugin-pwa. La sincronización usa una función serverless de Vercel (`api/sync.ts`) con `@neondatabase/serverless`. Las pruebas usan Vitest y Playwright (WebKit con perfil de iPhone y Chromium).

## Comandos

```bash
npm install
npm run dev               # servidor de desarrollo
npm run build             # typecheck + build de producción (dist/)
npm run preview           # sirve dist/ en local
npm test                  # tests unitarios (Vitest)
npm run test:e2e          # flujo completo en iPhone/WebKit y Chromium (requiere build)
npm run test:e2e:cuentas  # cuentas y sincronización entre dos dispositivos (requiere build)
npm run test:e2e:permisos # niveles con permiso y demo (compila las dos)
npm run serve:full        # app + API + base en memoria, para probar cuentas en local
npm run validate-content  # valida todos los paquetes de idioma (también corre en CI)
npm run new-language fr "Francés" fr-FR Français   # crea un idioma desde la plantilla
npm run lint              # revisa el formato con Prettier
```

## Probar en el iPhone

La app se publica sola en **GitHub Pages** con cada push a `main` (workflow `.github/workflows/pages.yml`):

**https://camiloherrera-dev.github.io/IDIOMAS-APP/**

Ábrela en Safari, toca **Compartir** y elige **Agregar a inicio**. Para compilar con la misma subruta en local: `BASE_PATH=/IDIOMAS-APP/ npm run build`. Sin `BASE_PATH` la app se sirve en la raíz (útil para Vercel; `vercel.json` ya está listo).

## Cuentas y sincronización (Vercel + Neon)

Sin cuenta, la app guarda todo en el dispositivo (IndexedDB) y funciona sin internet. Con una cuenta (correo y contraseña, o Google), el progreso se guarda en Neon y llega a cada dispositivo donde inicies sesión. La guía paso a paso está en [`docs/CONFIGURAR_CUENTAS.md`](./docs/CONFIGURAR_CUENTAS.md); en resumen:

1. En Vercel, pestaña **Storage → Create → Neon**, conecta la base al proyecto (agrega `DATABASE_URL`).
2. En **Settings → Environment Variables**, agrega `BETTER_AUTH_SECRET` (32+ caracteres aleatorios) y vuelve a desplegar.
3. Opcional: `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET` para "Continuar con Google".

Las tablas se crean solas con la primera petición. **Probar en local sin Vercel ni Neon:** `npm run build && npm run serve:full` levanta la app con la API y una base Postgres en memoria (PGlite) en http://localhost:4174.

Cómo funciona:

- **Sesión:** Better Auth en `/api/auth`, en el mismo dominio que la app (cookie `httpOnly`, 60 días, se renueva sola). Así la sesión se mantiene también en la app instalada del iPhone.
- **Sincronización por filas** (`/api/rows`): cada fila sincronizada lleva una marca `_ts` que pone un hook de Dexie al cambiarla. Se suben solo las filas con marca mayor que lo ya subido y se bajan solo las del servidor con `seq` mayor que el último visto. Un ciclo normal pesa unos pocos kilobytes.
- **Fusión:** la misma regla en el servidor y en la app (`src/db/sync/merge.ts`): gana el repaso más reciente de cada tarjeta, el historial se suma sin duplicados, se guarda el mejor puntaje de cada lección y los borrados son definitivos.
- **Cuándo:** al abrir la app, al volver a ella, al recuperar internet, 15 segundos después de estudiar y cada 5 minutos.
- **Dueño de los datos:** si inicias sesión con otra cuenta en un dispositivo que ya tiene progreso de alguien, no se mezclan: la app pide borrar los datos locales o cerrar la sesión.
- **Código de sincronización (sistema anterior):** sigue funcionando sin cuenta. Con la sesión iniciada, en **Cuenta → Importar un código** ese progreso pasa a la cuenta y el código deja de funcionar.
- **GitHub Pages** solo sirve archivos estáticos, así que ahí no hay cuentas. Si defines la variable de repositorio `APP_URL` con la URL de Vercel, la pantalla de cuenta enlaza a ella.

## Seguridad

- **Datos por usuario:** cada consulta de `/api/rows` filtra por el usuario de la sesión (Better Auth, cookie httpOnly). Todo el SQL usa parámetros.
- **Cupo en la nube:** cada cuenta puede guardar hasta 200 000 filas y 40 MB (`ROWS_MAX_PER_USER`, `ROWS_MAX_BYTES_PER_USER`). Si un lote lo pasa, se deshace completo y la app muestra el aviso.
- **Registro:** máximo 5 cuentas nuevas por hora y por IP. Google solo se une a una cuenta existente si su correo ya está verificado (evita el robo de cuenta "pre-hijacking").
- **CSRF y CORS:** las escrituras exigen `Origin` de la propia app (o `Sec-Fetch-Site: same-origin`); otros orígenes solo con `ALLOWED_ORIGINS`. No hay CORS abierto.
- **Códigos antiguos (`/api/sync`):** ya no se crean códigos nuevos; solo se pueden vincular los existentes y pasarlos a una cuenta.
- **Cabeceras:** `vercel.json` envía CSP estricta (sin `unsafe-eval` ni scripts en línea salvo el del tema, por hash), `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy` y HSTS. **Si cambias el `<script>` de `index.html`, actualiza su hash en la CSP**: `tests/csp.test.ts` falla si no coincide.
- **HTML de las guías:** el Markdown pasa por DOMPurify antes de insertarse.

## Arquitectura

```
src/
├─ app/            rutas, shell con barra de pestañas, banner de instalación
├─ core/           núcleo sin idiomas concretos
│  ├─ schema.ts    esquemas Zod del contenido y de los ejercicios genéricos
│  ├─ types.ts     contratos LanguagePack y ExercisePlugin
│  ├─ exercises/   los 6 ejercicios genéricos y su registro
│  ├─ lessons/     arma sesiones de lección, genera ejercicios, pruebas de nivel y refuerzos
│  ├─ skills/      seguimiento de puntos débiles
│  ├─ srs/         FSRS: mazo, tarjetas hermanas, cola de repaso, deshacer, cobertura
│  ├─ gamification XP, racha con congelador, logros
│  ├─ answer-check normalización y comparación de respuestas
│  └─ audio/       TTS (Web Speech) y sonidos de feedback sintetizados
├─ languages/
│  ├─ index.ts     registro automático (import.meta.glob)
│  ├─ _template/   plantilla para un idioma nuevo
│  ├─ pt/          config, contenido, conjugador, ejercicio de conjugar, herramientas
│  ├─ zh/          config, contenido, pinyin, ejercicio de tonos, trazos, radicales
│  ├─ de/          config, contenido, ejercicios der/die/das y huecos, tablas
│  ├─ en/          config, contenido y simulacros IELTS
│  └─ fr/          config y contenido
├─ db/             esquema Dexie, marcas de cambio, export/import
│  └─ sync/        fusión, sincronización con la cuenta y por código
├─ features/       pantallas
└─ components/     UI base
api/
├─ auth.ts         Better Auth (registro, inicio de sesión, Google, sesión)
├─ rows.ts         sincronización por filas de la cuenta
├─ config.ts       qué ofrece el servidor (cuentas, Google)
├─ legacy-import.ts pasa un código de sincronización antiguo a la cuenta
├─ sync.ts         sistema anterior de sincronización por código
└─ _lib/           conexión a Neon, configuración de Better Auth, almacén de filas
content-src/       fuentes de cada curso y su generador (build.py): zh, de, pt, en, fr
public/            audio, iconos y arte de la mascota
scripts/           validador, servidor local, audio/ (voces) y mascota/
tests/             pruebas de conjunto; e2e/, e2e-cuentas/ y e2e-permisos/ con Playwright
docs/              guías y planes anteriores
```

**Agregar un idioma**: ejecuta `npm run new-language <id> "<Nombre>" <locale>`, escribe el contenido en `content/` y corre `npm run validate-content`. El idioma aparece solo en el selector y el núcleo no se toca. Si el idioma necesita ejercicios propios, regístralos en `exercises` del `language.config.ts` y declara su esquema en `exercises/schemas.ts`.

### Formato del contenido

- `content/vocab/*.json`: lista de términos con `id`, `term`, `reading`, `meaning.es`, `level`, `examples` y `extra`.
- `content/units/*.json`: una unidad con sus lecciones. Una lección puede traer ejercicios escritos a mano (`exercises`) o pedir que se generen (`drill: true` con `vocab`, y `sentences` con frases en contexto). `kind` es `vocab`, `grammar`, `listening` o `review`; `skill` enlaza los fallos con una guía.
- Una frase es `{ "text": "我 [本来] 想 去。", "tr": "…" }`: palabras separadas por espacios y la palabra que se practica entre corchetes.
- `content/grammar/*.md`: una guía con frontmatter (`title`, `summary`, `level`, `order`). Los ejemplos con audio van en un bloque `ejemplos` con una línea por ejemplo: `texto | traducción` o, en chino, `hanzi | pinyin | traducción`.
- `content/legacy.json` (opcional): ids de términos antiguos → ids actuales, para conservar el progreso al regenerar un curso.

### El curso de alemán se genera

`src/languages/de/content/` (menos las guías escritas a mano en `grammar/`) sale de `content-src/de/` con `python3 content-src/de/build.py`. No necesita librerías. La investigación previa y lo que falta están en `content-src/de/INVESTIGACION.md`.

| Fuente | Contenido |
| --- | --- |
| `curso/a1.txt`… | esqueleto del curso: unidades, lecciones de vocabulario y cada palabra con sus campos (artículo y plural, formas del verbo, ejemplo, nota). El formato está al principio de `build.py` |
| `manual/<lección>.json` | ejercicios escritos a mano de las lecciones del curso anterior |
| `frases/a1.txt`… | frases en contexto: `Ich [rufe=anrufen] dich [an=anrufen]. \| Te llamo.` |
| `gramatica/`, `escucha/`, `lecturas/` | igual que en chino; `@unidad` o `@lección` en la cabecera fija dónde va el bloque |
| `base.txt`, `nombres.txt` | palabras gramaticales con sus formas y nombres propios, que las frases pueden usar sin ser tarjetas |
| `referencia/` | listas oficiales para comparar (`--cobertura`); no se suben al repositorio |

`--report` muestra las palabras de frases, diálogos y lecturas que no se han enseñado o son de un nivel superior, reconociendo formas flexionadas (`lemas.py`, con sus casos de prueba en `test_lemas.py`); `--strict` avisa además si una frase usa una palabra de una lección posterior.

### El curso de chino se genera

`src/languages/zh/content/` no se edita a mano: sale de `content-src/zh/` con `python3 content-src/zh/build.py` (necesita `pip install pypinyin`).

| Fuente | Contenido |
| --- | --- |
| `listas-hsk.json` | las listas oficiales HSK 3.0, niveles 1 a 5 (3.600 palabras) |
| `es/h1.txt`…`h4.txt` | significado en español y tema de cada palabra: `汉字 significado #tema` |
| `frases/h1.txt`…`h4.txt` | frases en contexto: `我[本来]想去。\| traducción` |
| `gramatica/h1.txt`…`h4.txt` | puntos gramaticales: explicación en Markdown, opciones de hueco y frases |
| `escucha/h1.txt`…`h4.txt` | diálogos con pregunta, respuesta correcta y distractores |
| `lecturas/h1.txt`…`h4.txt` | textos con preguntas de comprensión y una tarea de escritura (palabras obligatorias, mínimo de caracteres y texto modelo) |
| `legacy-lecciones.json` | ids de lecciones de versiones anteriores, para conservar el progreso guardado |

El generador agrupa las palabras por tema en lecciones de unas 8, coloca cada frase en la lección de su palabra más tardía, reparte la gramática y la escucha entre las unidades y avisa si una frase usa palabras de un nivel superior (`--report`). `--lessons` muestra la agrupación y `--missing=4` las palabras que aún no tienen frase. Cada lectura va en la primera unidad en la que casi todas sus palabras ya se enseñaron, y desde HSK 3 lleva límite de tiempo. Las lecciones de gramática, escucha, lectura y repaso tienen ids propios (`zh-g-<punto>`, `zh-h3-e2`, `zh-h3-r1`, `<unidad>-rep`), así que añadir o mover una no desplaza el progreso de las demás.

La gramática de HSK 1 a 3 sigue la lista oficial del programa HSK 3.0 (2025); la de HSK 4 está pendiente de comparar. El plan del modo de escritura a mano está en `docs/historico/PLAN_ESCRITURA_A_MANO.md`.

## Diseño

- **Color**: neutros fríos y un acento por idioma (bermellón para el chino, violeta para el inglés, azul para el alemán, verde para el portugués y frambuesa para el francés), definidos como tokens OKLCH en `src/styles/index.css`. Hay modo claro y oscuro.
- **Forma**: las tarjetas tienen esquinas de 22 px, los controles de 16 px y los chips son píldoras.
- **Tipografía**: Plus Jakarta Sans. Para el chino se usa Noto Sans SC, que solo se descarga si estudias chino.
- **Movimiento**: animaciones cortas que solo usan `transform` y `opacity`, y que respetan `prefers-reduced-motion`.
