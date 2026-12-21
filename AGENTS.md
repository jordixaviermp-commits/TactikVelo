# TactikVelo · Interfaz web

- Antes de cambiar una pantalla, consulta [la guía visual](docs/SISTEMA-VISUAL.md) y [la demo](docs/estilo/index.html). Revisa las particularidades del módulo en [las notas](docs/NOTAS.md).
- Reutiliza los colores y las familias de `css/tokens.css` y los roles de `css/identidad.css`. Si falta un patrón, defínelo una vez en la capa compartida, documéntalo y muéstralo en la demo. Evita redefinir controles comunes desde una subpestaña.
- Conserva la escritura de los nombres de ruta, las unidades y los colores de datos. Distingue los estados también mediante texto o iconos. Mantén separadas la interfaz web y la representación del dispositivo Garmin.
- Comprueba el cambio y el regreso a la pantalla anterior en móvil y escritorio. Revisa foco, textos largos, avisos y barras fijas. Ejecuta `node --test tests/identidad.test.mjs tests/coherencia-css.test.mjs tests/marca.test.mjs` y `node tests/identidad.browser.mjs` y `node tests/visual-continuity.browser.mjs` con Playwright.
