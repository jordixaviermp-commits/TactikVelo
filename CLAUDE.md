# TactikVelo

App web estática (sin servidor) para planificar rutas en bici. Responde siempre en español.

- Antes de tocar nada, lee `docs/NOTAS.md`.
- Antes de modificar la interfaz, consulta `AGENTS.md` y `docs/SISTEMA-VISUAL.md`. Conserva las distribuciones y funciones existentes, y usa los roles compartidos de `css/identidad.css`.
- Pruebas: `node --test tests/*.test.mjs`. Deben pasar antes de dar nada por terminado.
- No dependas de nada fuera de este repositorio: sin `../` ni enlaces a otros proyectos.
- Si cambias algo visible, comprueba el resultado en un navegador (Playwright) antes de darlo por bueno.
- No publiques en `main` sin que el usuario lo pida.

- En cada nueva entrega de la web, incrementa conjuntamente `APP_VERSION` en `app.js` y `CACHE` en `sw.js` (por ejemplo `v37` / `tv-v37`). La versión se muestra en Inicio y en el menú, y la prueba PWA exige que ambas coincidan.
