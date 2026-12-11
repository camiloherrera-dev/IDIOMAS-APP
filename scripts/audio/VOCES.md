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


## Reparto de voces (desde dic. 2026)

- Palabras, frases sueltas, guías, tablas y narradores: **thorsten-high** (la de mejor calidad). karlsson-low y
  kerstin-low solo si thorsten no pasa la verificación con Whisper.
- Diálogos: los turnos de hombre van siempre con thorsten-high (karlsson-low de respaldo) y los de mujer con
  kerstin-low (eva_k-x_low de respaldo). Antes la voz se elegía por texto y un mismo personaje cambiaba de voz.
- MP3 a 40 kbps (antes 32).
