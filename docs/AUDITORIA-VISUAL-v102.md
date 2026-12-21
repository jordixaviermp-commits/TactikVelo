# Auditoría de continuidad visual · v102

Auditoría: v100, commit 995f3af157bf0616c801505ee069feae99e2f06f. Los cambios de identidad se adaptaron a v101 sin sobrescribir las modificaciones de estrategia. Se mantienen las pantallas, los datos, los motores y la navegación. No se toca Connect IQ.

## Recorrido real

Se recorrieron Inicio, perfil, garaje, Mis rutas, guía Race Display, alta de ruta, Planner, menú, guía, bicicleta y ritmo, Ruta, mapa, perfil de altitud, subidas, previsión, gráficas, tiempo por km, ropa, paradas, bidones y fuentes, servicios, nutrición sin plan, roadbook, brífing, Crear estrategia, avisos, compartir, preparación Garmin y Analytics sin actividad. Se usó la ruta de ejemplo en un navegador limpio, sin GPS ni peticiones externas. Tamaños comprobados: 320, 390 y 1280 px.

## Hallazgos / corrección

| Zona | Hallazgo | Cambio |
|---|---|---|
| Perfil y garaje | Regla local con prioridad forzada, título sin condensar | Eliminarla y aplicar rol principal |
| Menú | Calibración con otra condensación y tamaño | Rol de sección y estado Inter |
| Recorrido / avituallamientos | Cabeceras de plegables 0,88 rem, distintas de las secciones nuevas | Rol de sección compartido; respetar subtítulos y datos |
| Guía Garmin | Encabezado de producto sin condensar | Rol de sección, conservar nombre de producto |
| Diálogos | Botones de cierre heredaban Saira y distintas marcas de texto | Inter, borde de 1 px, radio 2 px y objetivo tactil mínimo de 44 px |

Los carruseles de subidas tienen desplazamiento horizontal deliberado; el pseudo-elemento de los iconos de información amplía su área pulsable. No se confunden con desbordamiento de contenido. Se conserva la paleta semántica de gráficos y mapas.

## Regresión

`tests/visual-continuity.browser.mjs` en la aplicación real comprueba títulos, cierre, navegación de 15 destinos del Planner, menú, Garmin y Analytics a tres tamaños. Complementa la prueba del prototipo y el control estático de estilos. Se añade al flujo CI antes del recorrido funcional general.

Limitaciones: esta auditoría no garantiza todos los estados con datos externos, cuenta sincronizada, rutas privadas guardadas, análisis completo de un FIT y hardware Garmin. La identidad compartida no implica ausencia de excepciones cromáticas de datos heredadas. Se deben validar esos estados al tocar cada módulo.
