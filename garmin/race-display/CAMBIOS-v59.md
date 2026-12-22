# TactikVelo Race Display v59 · Puestos y recargas en el perfil

## Qué cambia en el Edge 850

Al cargar el plan ya se ven los avituallamientos y los puntos de agua incluidos en la estrategia. Al avanzar, las marcas superadas desaparecen y se actualizan la posición, la próxima comida y la próxima bebida. La banda inferior conserva los avisos y las distancias. En salida indica el kilómetro de la ruta y en marcha indica cuánto falta.

| Marca | Significado |
| --- | --- |
| Bandera morada | Avituallamiento. Puede coincidir con una recarga. |
| Gota verde con cruz | Agua confirmada en el plan. |
| Aro ámbar | Agua sin confirmar. No genera aviso de recarga. |
| Aspa roja | Fuente marcada como no disponible. |
| Naranja | Próxima comida. |
| Gota azul | Próxima bebida o punto de agua de un código antiguo. |

Si el plan usa kJ o tiempo, el icono de comida indica una estimación. Se recalcula con el trabajo o el tiempo pendiente y se excluyen las paradas previstas. El aviso lo sigue dando el contador de la actividad. El paso por una marca no confirma que hayas comido o rellenado el bidón.

En Race Original, Race kJ y subida automática se reserva una fila sobre la altimetría. Cuando hay demasiados puntos próximos se desplazan o agrupan los iconos y se conserva la referencia al kilómetro. En otros modelos se usan símbolos compactos donde ya había perfil. La banda bajo el mapa nativo se mantiene igual.

## Vista previa

Simulación web de una ruta de ejemplo de 63,1 km. Los puestos, las recargas y el esfuerzo son datos de prueba. En el km 18 coinciden un puesto y una recarga. En la segunda imagen ya se han superado ambos.

| Antes de salir | En el km 21 | Race kJ en el km 30 |
| --- | --- | --- |
| ![Salida](../../docs/race-display-v59/salida.png) | ![En ruta](../../docs/race-display-v59/en-ruta.png) | ![Trabajo](../../docs/race-display-v59/race-kj.png) |

## Preparar el plan

1. Con la v58 instalada deja desactivada la nueva opción. Los códigos anteriores siguen siendo válidos. Sin las nuevas marcas resulta imposible distinguir todos los tipos de punto de agua.
2. Con la v59 instalada, abre el plan con altimetría en **Race Display → Personalizar** y activa **Puestos y recargas en el perfil · v59+**. Si la preparación se guardó con una versión anterior, regenera desde Planner.
3. Comprueba el perfil en la vista de salida y en **Simular en la web**. Copia el código de pantalla TD1 o TD2 actualizado y usa el TV1 del mismo plan. El identificador del plan y el FIT se mantienen al cambiar solo esta opción.
4. Si el código supera el límite, prueba TD1 sin los datos de desnivel y cimas. Si sigue sin caber, desactiva los puestos y recargas. No se descartan puntos en silencio.

## Validación antes de publicar

Se conserva la carga por etapas y fuera del dibujo de la [v58](CAMBIOS-v58.md). Los dos canales mantienen sus identificadores. Los avisos y las marcas comparten el máximo de 160 puntos y el código completo admite hasta 837 caracteres. La demostración TD3 mantiene su codificación.

- Compilar y firmar primero la beta con el SDK y la clave habitual. Ejecutar las pruebas Monkey C, incluida la de reentrada, y comprobar en el Edge 850 cinco reaperturas del perfil con los códigos guardados.
- Comprobar un plan de la v58 y después otro con las marcas nuevas, en claro y oscuro, en la vista previa y en página completa. Probar posiciones coincidentes, pausa, pérdida de potencia, subida automática y meta.
- Verificar la versión pública con su propio identificador después de probar la beta. Las capturas son del simulador web y no acreditan una prueba en hardware.
