# TactikVelo Race Display v61 · Perfil móvil y NP de ruta

**La salida muestra el recorrido completo.** Al pulsar START, la gráfica acompaña al ciclista durante la marcha. Conserva la recuperación automática del trayecto de la [v60](CAMBIOS-v60.md).

| Salida de una ultra de 230 km | Bajada a 0 W | Mitad del recorrido |
| --- | --- | --- |
| ![Ruta de 15 horas](../../docs/race-display-v61/salida.png) | ![NP de ruta de 175 W](../../docs/race-display-v61/bajada.png) | ![Perfil en marcha](../../docs/race-display-v61/mitad.png) |

Imágenes del simulador web. La ruta y las potencias son de ejemplo.

## Cómo se lee el perfil

- **Gota azul** para la siguiente bebida. **Gel naranja** para la siguiente comida. La posición de una toma por tiempo o trabajo es una estimación que se actualiza al avanzar.
- **Bandera morada** para un avituallamiento, una recogida de bidón, una parada prevista o una fuente elegida para rellenar. Si coinciden varios motivos en el mismo sitio hay una sola bandera. La bandera indica una parada prevista y no acredita que haya agua.
- Las fuentes de referencia, su estado y los puntos sin programar se quedan en Planner. El número de subidas pendientes sigue en su campo. Desaparecen los triángulos de cimas sobre el perfil.
- El tramo visible mide hasta **20 km**. En la parte central de la ruta se ven los 4 km anteriores y los 16 siguientes. En el km 80, por ejemplo, los extremos indican 76 y 96 km. Al aproximarse a meta, el borde derecho se fija en la llegada. En rutas de hasta 20 km, antes de salir y al terminar se ve el recorrido completo.
- En marcha aparecen hasta cuatro banderas próximas dentro del tramo visible. Los puntos muy juntos se agrupan y la línea de cada icono señala el kilómetro de referencia. Los avisos del plan siguen siendo independientes de la agrupación.
- Si hay un desvío, el cursor ámbar y el aviso de estimación se mantienen hasta recuperar el enlace. El mapa y la navegación siguen a cargo del Garmin.

## Potencia de toda la actividad

En Race Original, **Potencia 3 s** responde al esfuerzo inmediato. **NP RUTA** es la estimación acumulada del campo desde la salida. Se calcula con las medias móviles de 30 muestras a un segundo, elevadas a la cuarta potencia. La cuarta raíz de su media da la cifra acumulada. Se muestra tras 571 ventanas válidas, unos diez minutos continuos. El campo solo conoce las muestras que ha recibido y puede diferir del cálculo final del dispositivo.

- Una lectura de **0 W** cuenta en la media. En una bajada larga la NP puede disminuir gradualmente.
- Si faltan lecturas, **NP PARC.** conserva la última cifra calculada. El hueco queda fuera del cálculo. Tras 30 muestras consecutivas vuelve a incorporar ventanas, manteniendo el esfuerzo anterior.
- La pausa conserva el acumulado. El reinicio de la actividad comienza otra sesión.

## Cómo preparar la pantalla

1. En Planner v114 abre **Race Display → Preparar Race Display → Personalizar** y elige **Perfil detallado · v61**. Esta opción incluye las paradas. Para una preparación antigua, vuelve a generarla desde la estrategia.
2. Vuelve a copiar el código TD1 o TD2 junto con el TV1 del mismo plan. El campo v61 sigue desplazando los perfiles anteriores de 24 alturas, con el detalle disponible en ellos. Las paradas con tiempo del TV1 también se reconocen aunque falten las marcas adicionales.
3. En v59 o v60 usa solo **Paradas y avituallamientos · v59+**. Antes de v59 deja ambas casillas desactivadas. El formato detallado está desactivado por defecto para conservar la compatibilidad.

La cabecera TD1/TD2 mantiene los indicadores 0 y 1. El indicador 2 añade dos dígitos en base 36 con la cantidad de alturas equidistantes, entre 25 y 192. El emisor reserva espacio para las tomas, paradas, cimas y curvas antes de ampliar el relieve. Si el resto del plan ya ocupa el límite de 837 caracteres, mantiene el formato clásico cuando cabe. Si tampoco cabe, informa del error. TD3 se mantiene sin cambios.

## Comprobaciones de la beta

En la prueba de referencia de 15 h, dos horas a 240 W dan una NP de 240 W. Tras bajar diez minutos a 0 W quedan 235 W. Al terminar el tiempo restante a 180 W, la NP acumulada es de 191 W. Se ensayan también la pérdida de potencia, la pausa, el reinicio, los desvíos, las posiciones en los extremos del perfil y la combinación de paradas de TV1 y TD.

Las comprobaciones de cálculo adaptadas a JavaScript y las capturas web se complementan con pruebas de Monkey C en el proyecto. Queda pendiente compilar y firmar la beta con el SDK y la clave original, ejecutar las pruebas nativas y verificar en Edge 850 la memoria, la pila, la fluidez con 192 alturas y la continuidad de la NP al bajar. Los dos identificadores de Connect IQ siguen separados.
