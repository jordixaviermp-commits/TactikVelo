# TactikVelo Race Display v62 · Tomas con gramos

El perfil conserva el tramo móvil de la [v61](CAMBIOS-v61.md). La próxima toma indica qué producto toca y cuántos gramos de hidratos aporta en total. En el móvil puedes consultar el nombre, las unidades y el desglose de cada producto.

| Gel de 30 g | Gel de 50 g | Sólido de 40 g | Bebida de 20 g |
| --- | --- | --- | --- |
| ![Gel 30](../../docs/race-display-v62/gel30.png) | ![Gel 50](../../docs/race-display-v62/gel50.png) | ![Barrita](../../docs/race-display-v62/solido.png) | ![Bebida](../../docs/race-display-v62/bebida.png) |

Imágenes del simulador web. Tanto las cantidades como los kilómetros son ejemplos de un plan.

## Durante la marcha

- El **sobre naranja** identifica un gel, el **rombo amarillo** un sólido y la **gota azul** una toma líquida. Un aviso de cuarto o medio bidón representa la fracción del bidón. Una cifra en gramos indica los hidratos de esa toma. Si se desconoce la cantidad, se omite la cifra.
- La combinación de productos distintos se identifica como **MIX** con el total de hidratos. Por ejemplo, dos barritas de 15 g de hidratos suman 30 g. La chuleta permite consultar el detalle por unidad.
- La **bandera morada** señala una parada programada, un avituallamiento, una recogida de bidón o una recarga elegida. Una parada con tiempo propio se conserva aunque la fuente deje de funcionar. En ese caso solo se indica la parada.
- Con avisos por tiempo o por trabajo, el punto dibujado es una estimación. La secuencia de productos se mantiene cuando los kJ desplazan el aviso. En un desvío se conserva el plan estimado y el enlace con el track se recupera automáticamente.
- En **En ruta** del móvil aparecen como máximo la próxima comida, la próxima bebida y dos paradas dentro de los siguientes 20 km. Los puntos cercanos se separan de la lista completa para evitar que se solapen en el mapa. El tachado de una fila indica que se ha pasado su kilómetro. El sistema desconoce si se realizó la toma.
- El FIT vinculado conserva giros y avisos de peligro. Se omiten las fuentes secas y los puntos incidentales. Los puntos del mapa base dependen de Garmin. Las exportaciones independientes de GPX y FIT conservan los ajustes elegidos en Planner.

## Preparar el plan

1. Instala el campo v62 y abre **Race Display → Preparar Race Display → Personalizar** en Planner v115. Si la preparación es anterior, vuelve a generarla desde la estrategia.
2. Con las tomas del plan activadas para la exportación, selecciona **Tomas con gramos · v62**. Se activan el perfil detallado y los puntos del plan. Copia el TV1 y el TD1 o TD2 correspondientes a la misma preparación. Si usas navegación, transfiere también el FIT actualizado.
3. En versiones anteriores del campo deja desactivada esta opción. La v62 también lee códigos antiguos, que conservan las etiquetas genéricas. La opción de gramos está desactivada por defecto para conservar la compatibilidad.

## Verificación

El bloque N del código TD mantiene el orden de las tomas fijas o dinámicas. Se comprueba que la cantidad de productos concuerda con los avisos. Cuando varios productos se repiten se comparte una tabla. Si no cabe el plan, se reduce el detalle del perfil antes de devolver un error de capacidad. No se eliminan tomas para hacer sitio.

Se han probado la codificación, las etiquetas, los puntos del FIT, el mapa móvil y el simulador web. Las pruebas de lógica de Garmin adaptadas a JavaScript se complementan con casos en RaceTests.mc. Quedan pendientes la compilación, las pruebas nativas del SDK y la comprobación en el Edge físico.
