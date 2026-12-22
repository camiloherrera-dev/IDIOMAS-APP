# Voces del audio pregrabado

## Chino

Kokoro v1.1-zh (sherpa-onnx), licencia Apache-2.0. Ver `gen_zh.py`.

## Alemán

Voces de Piper convertidas por sherpa-onnx (`vits-piper-de_DE-*`). Se eligieron a oído el 10 de diciembre de 2026.
La lista que usa el generador está en `voices-de.json`.

| Voz | Uso | Datos de entrenamiento | Licencia |
| --- | --- | --- | --- |
| thorsten-high | hombre | Thorsten-Voice (Thorsten Müller) | CC0 |
| karlsson-low | hombre | M-AILABS Speech Dataset | permite uso comercial; conservar el aviso de abajo |
| kerstin-low | mujer | dataset-voice-kerstin (Rhasspy) | CC0 |

Aviso que pide la licencia de M-AILABS:

> Copyright (c) 2017-2019 by the original creators @ M-AILABS.
> Copyright (c) 2020 I. Celeste Aurora Solak (github.com/i-celeste-aurora).
> Redistribution and use in any form, including any commercial use, with or without modification are permitted.
> THIS DATA IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS".

Descartadas: pavoque (CC BY-NC-SA, no permite uso comercial), css10 de Coqui (no lee números),
eva_k y ramona (se entienden peor), thorsten_emotional (peor que thorsten-high).


## Portugués de Brasil

Kokoro (kokoro-multi-lang-v1_0 de sherpa-onnx, pesos con licencia Apache-2.0), el mismo motor del chino. Piper solo
tiene voces de hombre para pt_BR, y Kokoro trae una de mujer. Camilo eligió a oído pf_dora y pm_alex (11 de dic. de 2026); pm_santa quedó descartada. La lista que usa el generador está en `voices-pt.json`.

| Voz | Uso | id (sid) |
| --- | --- | --- |
| pm_alex | hombre (palabras, frases sueltas y turnos M de los diálogos) | 43 |
| pf_dora | mujer (turnos F de los diálogos) | 42 |

Piper (rhasspy/piper-voices, pt_BR) revisado el 11 de dic. de 2026 y descartado: cadu y jeff (datos CC0, partidas de un
modelo CC0) también serían válidas pero no hay voz de mujer; faber (datos CC0, afinada a partir de una voz de
inglés cuya licencia no se confirmó) y edresson (datos CC BY 4.0, exige atribución y parte de una voz de inglés
sin licencia confirmada). Kokoro evita ese problema y usa el mismo motor que el chino.

La verificación es con Whisper small en portugués. En palabras sueltas muy cortas («rio», «a pé») Whisper alucina
y fallan aunque el audio esté bien: esos textos usan la voz del navegador. No es asesoría legal: revisar la
licencia del modelo antes de comercializar.


## Reparto de voces del alemán (desde dic. 2026)

- Palabras, frases sueltas, guías, tablas y narradores: **thorsten-high** (la de mejor calidad). karlsson-low y
  kerstin-low solo si thorsten no pasa la verificación con Whisper.
- Diálogos: los turnos de hombre van siempre con thorsten-high (karlsson-low de respaldo) y los de mujer con
  kerstin-low (eva_k-x_low de respaldo). Antes la voz se elegía por texto y un mismo personaje cambiaba de voz.
- MP3 a 40 kbps (antes 32).


## Francés

Camilo oyó 9 voces (muestras en la rama `audio-out/muestras-fr`) y le gustaron magpie_sofia, piper_siwis_medium,
kokoro_ff_siwis y magpie_jason (22 de dic. de 2026). Entre esas se eligieron las dos que Whisper entendió perfecto en
las 10 frases de prueba (liaisons, h aspirada en «les haricots», números y «mes fils / des fils»). La lista que usa el
generador está en `voices-fr.json` (`"plain": "female"`: las palabras y frases sueltas van con la voz de mujer).

| Voz | Uso | Licencia |
| --- | --- | --- |
| Piper fr_FR-siwis-medium (sherpa-onnx) | palabras, frases, lecturas y turnos F de los diálogos | CC BY 4.0 (SIWIS French Speech Synthesis Database): atribución en Créditos |
| NVIDIA Magpie TTS Multilingual 357M, hablante 3 («jason») | turnos M de los diálogos | NVIDIA Open Model License (permite uso comercial) |
| Kokoro ff_siwis (sid 30) | respaldo de la voz de mujer | pesos Apache-2.0; voz entrenada con SIWIS (CC BY 4.0) |

Descartada magpie_sofia: Whisper oyó «Arikko» por «haricots» y «Les fils» por «Mes fils». Magpie es lento en CPU
(unos 20 s por frase): por eso solo hace los turnos de hombre. A veces no detecta el final y sigue generando; el
generador corta a los 60 s más 1 s por carácter y descarta audios mucho más largos que su texto.

La verificación con Whisper small compara por sonido aproximado (`fr_sound` en `gen_audio.py`): sin las terminaciones
mudas (-s, -t, -x, -ent del plural verbal), porque *parle / parles / parlent* suenan igual. Whisper no detecta liaisons
mal hechas ni la h aspirada: esos textos hay que oírlos a mano (ver `PLAN_CURSO_FRANCES.md`, sección 8.2).
