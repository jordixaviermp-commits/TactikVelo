# TACTIKVELO Race Display · Edge 850

Piloto Connect IQ (`datafield`). Comparte la página de actividad con Garmin, sin grabador ni navegador propio. **Pendiente de compilación con el perfil oficial del Edge 850 y de ensayo físico.** La compilación genérica de Monkey C es una comprobación de código, no garantiza compatibilidad con el dispositivo. Este repositorio no incluye una aplicación publicada en Connect IQ Store.

## Preparar el plan desde la web

1. Abre una ruta y configura su sentido, tramo, ritmo y paradas.
2. En **Llevar y compartir → Preparar Edge 850**, selecciona central o conservador. La vista previa muestra datos simulados y el margen máximo estimado de la simplificación temporal.
3. Descarga el FIT `...-TVxxx.fit` y el código `TACTIKVELO-TVxxx.txt`. El identificador de tres caracteres coincide con el prefijo del nombre del trayecto y la cabecera del campo. Los dos archivos se crean a partir de una misma instantánea; si cambia la estrategia, genera ambos otra vez.

## Construir e instalar el piloto

Instala el [SDK oficial](https://developer.garmin.com/connect-iq/sdk/) e instala el dispositivo **Edge 850** desde SDK Manager. Necesitarás una clave local de firma de desarrollador (DER, se conserva en privado). La extensión oficial Monkey C de VS Code permite generarla y seleccionar el SDK.

Para una primera prueba por USB, la variante más fiable a nivel de configuración es compilar el código preparado directamente en la aplicación. Así no se depende de que Garmin Connect reconozca los ajustes de una aplicación instalada manualmente.

```sh
python3 build-plan.py --monkeyc /ruta/al/sdk/bin/monkeyc --key /ruta/a/clave.der --code /ruta/a/TACTIKVELO-TVxxx.txt --out /ruta/salida/RaceDisplay.prg
```

La variante sin `--code` usa los ajustes de Connect IQ. Pega el código entero en «Codigo del plan TV1» cuando la plataforma permita editar ajustes y configura el campo. Los clientes móviles pueden imponer límites diferentes al texto (máx. 967 caracteres generados). El checksum detecta recortes y errores de copia. Si el campo no aparece en los ajustes de una aplicación instalada por USB, usa la variante compilada con plan.

Conecta el 850 por USB y copia el `.prg` a `GARMIN/APPS`, y el `.fit` a `GARMIN/NewFiles` (o importa el FIT a Garmin Connect como trayecto). Selecciona una página de un solo campo en el perfil de ciclismo y añade TactikVelo Race Display. Selecciona el trayecto con prefijo TV correcto. La cabecera debe coincidir; en reposo debe mostrar objetivo y plan central o conservador. No pulses START hasta la salida real. El calentamiento se graba aparte. Cuando cambie el plan incrustado, recompila con el nuevo código usando la misma clave y sustituye la instalación de prueba al finalizar cualquier actividad.

## Contrato y límites

- El código TV1 contiene modalidad, coordenadas aproximadas del inicio, hasta 73 puntos de control, tiempos acumulados, segundos de parada y potencia media modelada por intervalo. No incluye datos personales de cuenta ni envía datos a servidores. `race-plan.js` reduce los puntos adaptativamente según error temporal y conserva paradas y extremos. No se debe compartir el código si se quiere mantener privada la posición de salida.
- `RacePlan.mc` valida cada campo y el checksum. `RaceView.mc` recibe `Activity.Info` y utiliza la distancia restante y el desvío de Garmin; se exige curso activo, calidad GPS y comprobación del inicio. Si se pierde la referencia, un salto sospechoso o un trayecto incorrecto impiden mostrar diferencia. No se usa odómetro como sustituto del progreso. Se muestra **ESTIM.** porque la API de Garmin no garantiza que la distancia usada refleje el km exacto del FIT en todos los firmwares, cruces ni recálculos. La identificación por nombre se comprueba manualmente; se rechaza un nombre con prefijo TV distinto cuando la API lo devuelve.
- El tiempo transcurrido de la actividad incluye el tiempo parado según la API. Una parada planificada se acredita hasta su presupuesto; fuera del radio y al reanudar el movimiento se aplica el horario de salida. Tolerancia espacial del piloto: 25 m. No es un cronometraje oficial. La potencia se muestra como dato de referencia, sin instrucciones de aumentar esfuerzo.
- La referencia está congelada para la sesión. Se vuelve a leer la propiedad al reiniciar. Se confirma el código, no se hace sincronización automática ni se publica en la Store. Se deja el mapa y los avisos a Garmin. El perfil completo, la proyección independiente del GPS, los circuitos multivuelta y la sincronización en un paso son trabajo futuro.

## Prueba de aceptación

- Ruta de control de 20 km, 40 min para los primeros 10 km y 20 min para los siguientes. A los 39:18 en el km 10, obtener -00:42. Una parada de 90 s no prevista debe devolver +00:48. Con parada de 60 s prevista, -00:12 al salir. Repetir con Auto Pause, sin sensor y sin móvil.
- Comparar el campo con Virtual Partner usando el FIT generado. Reiniciar el Edge y comprobar TVxxx, kilometraje y objetivo sin red. Probar ruta explícitamente equivocada, cruce compartido, desviación y recuperación; si la API da una distancia no fiable en estas condiciones, mantener el piloto como estimación y no utilizarlo como referencia de carrera.
- Probar página completa de 420 × 600 y campo compacto en luminosidad exterior, siempre en parado al configurar. Ensayar una ruta larga de 60 km y comprobar memoria, signos, tiempo de llegada y legibilidad.

Referencias oficiales: [DataField](https://developer.garmin.com/connect-iq/api-docs/Toybox/WatchUi/DataField.html), [Activity.Info](https://developer.garmin.com/connect-iq/api-docs/Toybox/Activity/Info.html), [Edge 850](https://developer.garmin.com/connect-iq/device-reference/edge850/), [ajustes](https://developer.garmin.com/connect-iq/articles/core-topics/Persisting_Data.html).
