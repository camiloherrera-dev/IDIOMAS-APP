# Tarea para Sonnet: pruebas y capturas del alemán (antes de la revisión con Fable)

Repo `camiloherrera-dev/idiomas-app`, rama `feat/aleman-audio-y-revision`. Responde en español. No subas nada a
`main`. Aquí no se pueden bajar los navegadores de Playwright: todo lo que usa navegador corre en GitHub Actions,
y los resultados se leen con `gh` (el repo está conectado a la sesión).

## 1. Comprobaciones locales (sin navegador)

    npm ci && npm run lint && npm run typecheck && npm test && npm run validate-content && npm run build
    python3 content-src/de/build.py --report --strict 2>&1 | grep -E '^[✗!]'    # debe salir vacío

## 2. Pruebas de navegador (CI)

Abre un PR en borrador de la rama hacia `main` (`gh pr create --draft`, sin pedir revisión): el flujo «CI» corre
todas las pruebas de Playwright, incluidas las de audio en alemán (`tests/e2e/audio.spec.ts`), en iPhone (WebKit)
y en escritorio (Chromium). Si algo falla, baja el artefacto `playwright-report`, mira la causa y corrige solo
lo que sea de esta rama. Lo que falle también en `main` se anota, no se arregla aquí.

## 3. Capturas a 390 y 1440 px

Sube una rama `capturas/de` desde la rama de trabajo (o lanza «Capturas» con `idioma=de`). Baja el artefacto
`capturas` y mira cada imagen. Busca, sin opinar sobre el diseño:
- textos cortados o que se salen de su caja (sobre todo títulos largos en alemán: «Siegelbewahrer»,
  nombres de unidades y lecciones de B2, el menú lateral a 1440);
- botones tapados, superposiciones, barras de desplazamiento horizontales a 390;
- texto en alemán donde debería ir español o al revés.

## 4. Audio (si ya está unido a la rama)

En `public/audio/de/` debe haber un `manifest.json` y los MP3. Comprueba con un script que cada valor del
manifest tenga su MP3 y que no haya MP3 huérfanos. Cuenta cuántos textos quedaron sin audio en
`scripts/audio/failed-de.json` y de qué tipo son (palabras sueltas, abreviaturas, números…).

## Qué entregar

Un informe corto, una línea por problema: `pantalla o archivo | ancho | problema | arreglo propuesto`.
Corrige tú solo lo mecánico (pruebas rotas por esta rama, un `truncate` que falte); lo demás déjalo en el informe.
No revises el idioma alemán: eso es la tarea de Fable (`REVISION_FABLE.md`).

Pendiente para después: cuando se una `feat/maestria-y-pruebas-dificiles` (pruebas de nivel con distractores
parecidos), generar unas pruebas de A1 a B2 y comprobar que ninguna pregunta tenga dos respuestas correctas.
