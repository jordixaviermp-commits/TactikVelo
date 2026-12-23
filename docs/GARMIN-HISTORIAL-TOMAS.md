# Historial de tomas en el Edge · evaluación

Evaluación del punto 4 de «Mejoras de Mi Roadbook». No hay cambios en el código de Connect IQ.

## Qué permite Connect IQ

- Un campo de datos no recibe deslizamientos. Según Garmin, [solo puede saber si se ha tocado](https://developer.garmin.com/connect-iq/core-topics/input-handling/) (`onTap`). Deslizar cambia de página.
- Por tanto, **marcar una toma con un toque sí es posible dentro del campo**, sin una app aparte. Hoy `RaceApp.getInitialView` devuelve solo la vista, sin `InputDelegate`.
- En un [hilo antiguo del foro](https://forums.garmin.com/developer/connect-iq/f/discussion/7392/datafield-ontap), Garmin confirmó que en relojes el toque no llegaba al campo aunque el simulador lo aceptara. Hay que probarlo en un Edge real.
- Edge 540 y 550 no tienen pantalla táctil: ahí la lista solo puede ser de consulta.

## Qué datos hay ya

`DisplaySettings.cues` conserva todos los puntos del plan, también los pasados: `nextCue` solo busca el siguiente. La lista se puede dibujar **sin cambiar TD1, TD2 ni TD3**. El código lleva tipo y km, no el nombre del producto: se leería «COMIDA · km 23,3», no «Gominolas». Mostrar nombres exigiría un formato nuevo, con el límite de 967 caracteres del texto.

## Opciones

| Opción | A favor | En contra |
|---|---|---|
| **A. Página lateral con el mismo campo en modo «Tomas»** | Reutiliza el plan cargado. Funciona sin pantalla táctil | «Pasada» significa que has superado el km, no que has comido |
| **B. A + toque para marcar** | Distingue pasada de tomada | Depende de `onTap` en cada modelo. Con guantes o lluvia puede marcar por error |
| **C. Widget o app aparte** | Entrada táctil completa | No comparte almacenamiento con el campo: habría que cargar el plan dos veces. Hay que salir de la pantalla de carrera |

## Recomendación

Hacer A y añadir B solo si `onTap` funciona en un Edge 840 u 850 real. Descartar C.

Una página que se cruza por km no debe tachar como «tomada»: la web ya separa ambas cosas en En ruta. Propuesta: pasada en gris con «PASADA», tachada solo tras un toque.

**Por comprobar en el dispositivo:** si el Edge permite dos instancias del mismo campo con modos distintos (los ajustes de Connect IQ son por app, no por página), el consumo de memoria y la lectura en 246 × 322. Si la primera falla, el modo tendría que cambiar con un toque o publicarse como un segundo campo.
