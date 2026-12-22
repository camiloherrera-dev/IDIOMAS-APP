# Curso de francés: investigación previa

Hecha el 21 de diciembre de 2026 (paso 1 de `PLAN_CURSO_FRANCES.md`). Cada dato dice si se **verificó** en la
fuente ese día o si queda **por verificar**.

## 1. Referencias de contenido

| Necesidad | Referencia | Estado |
|---|---|---|
| Gramática y funciones por nivel | *Inventaire linguistique des contenus clés des niveaux du CECRL* (Eaquals y CIEP, 2015), gratis en eaquals.org y france-education-international.fr | Encontrado. **Pendiente:** leerlo entero y comparar la tabla de gramática del plan (sección 5.3) antes de cerrar A2 y B1. Términos de uso por confirmar. |
| Vocabulario por nivel | FLELex (UCLouvain), unos 14.000 lemas con frecuencia por nivel | El repositorio de UCLouvain lo marca CC BY-NC 4.0: **no comercial**. Solo consulta local, nunca en el repo. No se pudo descargar desde este entorno. |
| Frecuencia (cobertura) | FrequencyWords `fr_50k.txt` (subtítulos, CC BY-SA 4.0), en `referencia/` fuera de git | Verificado y en uso: `build.py --cobertura`. |
| Lematización (oráculo de pruebas) | Lexique 3.83 / 4 (CC BY-SA 4.0) | Por usar: comparar `lemas.py` con sus formas. |
| Examen | DELF A1 a B2 (FEI): cuatro pruebas de 25 puntos, aprobado con 50/100 y mínimo 5/25 por prueba; comprensiones solo con opción múltiple en el formato nuevo | Verificado en fuentes secundarias y en el kit de evoluciones de FEI. Tiempos por parte de A1, A2 y B2 por verificar en los ejemplos de sujetos de FEI. |

**Cobertura medida con A1 terminado:** el curso reconoce 364 de las 500 formas más frecuentes de los
subtítulos, 612 de las 1000 y 921 de las 2000. Las más frecuentes que faltan (lista en `referencia/faltan.txt`)
son de A2: *chose, juste, vraiment, besoin, vie, monde, croire, penser, vrai, gens, raison, seul, aider, peur,
nouveau, laisser, longtemps, donner, endroit*.

## 2. Decisiones de diseño tomadas al construir A1

- **Sustantivos con artículo en la ficha** (*la maison*, *l'école (f)*), como en alemán: el artículo se colorea
  por género y, con *l'* y *les*, la ficha dice el género.
- **Elisión:** en las frases la partícula va pegada a la palabra foco (*[J'habite]*). El ejercicio de hueco pide
  la forma completa.
- **Tildes estrictas** al corregir (`answerCheck.diacritics: 'strict'`): *a/à*, *ou/où*, *du/dû* cambian el
  sentido.
- **Pronunciación:** la app no tiene un tipo de lección de pronunciación. Mientras tanto, cada guía de A1 trae
  una sección «Pronunciación» y las escuchas trabajan los pares difíciles. **Pendiente:** ejercicio «¿cuál
  oíste?» (pares mínimos) y «¿hay liaison?», que necesitan audio pregrabado.
- **Ejercicio de género (le/la)** como el `de-article` del alemán: pendiente.

## 3. Voces (texto a voz) con uso comercial

Revisado el 21 de diciembre de 2026. Ninguna se ha oído todavía: **Camilo elige a oído**, como en los otros
idiomas. No es asesoría legal: revisar la licencia de cada modelo y voz antes de vender la app.

| Motor | Voces de francés | Licencia | Calidad y costo | Recomendación |
|---|---|---|---|---|
| **Kyutai Pocket TTS** (versión francesa, 24 capas, ~300 M parámetros) | Se le da una grabación de referencia. Kyutai publica voces francesas sacadas de **CML-TTS (CC BY 4.0)**; las de **Expresso son CC BY-NC** (no usar) | Pesos **CC BY 4.0** (atribución) | Hecho en Francia por un laboratorio francés; corre en CPU (unas 3 veces tiempo real según un port) | **Primera candidata**: probable mejor naturalidad en CPU. Usar solo voces de CML-TTS o donadas con licencia libre. |
| **NVIDIA Magpie TTS Multilingual 357M** | fr-FR con voces de hombre y de mujer (en la NIM aparece *Louise*) | **NVIDIA Open Model License**: uso comercial permitido | En la última versión el error de caracteres en francés bajó de 2,70 % a 1,54 %. Pensado para GPU; hay port a CPU (lento) | **Segunda candidata.** Generar en GitHub Actions podría ser lento sin GPU. |
| **Qwen3-TTS** (0.6B y 1.7B) | Nueve hablantes que leen francés | Apache-2.0 | Una prueba de nueve frases en francés salió casi palabra por palabra en Whisper (ocho de nueve), pero necesita GPU | Opción si se consigue GPU gratis. Las voces no son nativas francesas: oír el acento. |
| **Piper** (sherpa-onnx, como el alemán) | siwis y mls (CC BY 4.0), upmc (CC BY-SA 4.0), gilles (CC0), tom (AGPLv3) | Por voz | Rápido en CPU, menos natural | **Respaldo seguro**: gilles (CC0) y siwis (CC BY 4.0). Evitar tom (AGPL) y revisar upmc. |
| **Kokoro** (el del chino y el portugués) | Solo `ff_siwis` (mujer), con menos de 11 horas de datos en francés | Pesos Apache-2.0 | No hay voz de hombre | Solo como complemento. |
| Descartados | Phonon 40M (CC BY-NC), voces Expresso de Kyutai (CC BY-NC), NeuTTS Nano (limita ingresos de la empresa) | | | |

**Siguiente paso:** un flujo de Actions que genere 10 frases de prueba con Pocket TTS (voces CML-TTS), Magpie y
Piper (gilles, siwis) para que Camilo las oiga. Desde este entorno no se puede descargar de Hugging Face.

**Verificación propia del francés:** Whisper en francés + comparación por fonética (no por ortografía, por los
homófonos *parle/parlent*), y escucha manual de liaisons, h aspirada, números y homógrafos (*les fils*, *ils
président*, *est / l'est*). Ver sección 8 del plan.

## Fuentes

- Eaquals, Inventaire: https://www.eaquals.org/resources/inventaire-des-contenus-cles-aux-niveaux-du-cecr/
- FLELex: https://cental.uclouvain.be/cefrlex/flelex/download/ y licencia en https://oer.uclouvain.be/jspui/handle/20.500.12279/582
- FrequencyWords: https://github.com/hermitdave/FrequencyWords
- FEI, evoluciones del DELF: https://france-education-international.fr/document/kit-evolutions-dd
- Kyutai TTS voices: https://huggingface.co/kyutai/tts-voices ; Pocket TTS: https://github.com/kyutai-labs/pocket-tts
- NVIDIA Magpie: https://build.nvidia.com/nvidia/magpie-tts-multilingual/modelcard y https://huggingface.co/blog/nvidia/magpie-tts-multilingual-voice-agents
- Comparativa de TTS en francés (licencias de Piper por voz): https://micdrop.dev/blog/french-text-to-speech-voice-agent
