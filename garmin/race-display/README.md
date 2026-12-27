# TactikVelo Race Display v64 · Garmin

**[Vinculación, envío y prueba con el Edge 850](../../docs/GARMIN-SYNC.md)**

En v64, la clave de vínculo activa la descarga del plan y la pantalla en modo Real antes de iniciar la actividad. Déjala vacía si quieres seguir usando TV1 y TD manualmente. El trayecto FIT se importa aparte. Para distribuir el campo se mantienen las identidades de [Beta y Pública](CANALES.md).

## Referencias de versiones anteriores

**[Compatibilidad ultra y subidas compactas](CAMBIOS-v55.md)**

**[Diseños Race Original, Race kJ y subida automática](CAMBIOS-v54.md)**

**[Trabajo frente al plan y avisos por kJ o por tiempo](CAMBIOS-v53.md)**

**[Banda personalizable y trabajo acumulado en kJ](CAMBIOS-v52.md)**

**[Guía de navegación MTB, capturas y pruebas de la v51](CAMBIOS-v51.md)**

La v51 añade avisos de giro con el FIT vinculado y adapta el espacio libre si no quedan tomas. El mapa lo gestiona el Edge. Si el dispositivo admite un campo Connect IQ bajo el mapa, se puede usar ahí la vista compacta. El código requiere compilar y distribuir una actualización del campo para probarlo en el Edge.


**[Guía del simulador y cambios de la v50](CAMBIOS-v50.md)**

En los ajustes de TactikVelo Race Display, abre **Modo de uso**. El modo predeterminado es **Real · GPS**. Para una prueba en casa, elige **Demostración** o **Simulación · Mi plan**, sincroniza y abre el campo con el cronómetro a cero. Deja START sin pulsar. Para ver el diseño en color del Edge 850 utiliza la página de un único campo 1A.

La guía indica qué texto se pega en cada ajuste, cómo reproducir un plan y cómo compilar una prueba por USB. El proyecto conserva la identidad de la beta. La v50 requiere una nueva compilación y distribución.

## Modo real y navegación

Para navegar con las funciones de Garmin, abre una ruta de Planner y entra en **Llevar y compartir → Trayecto FIT**. Descarga el trayecto vinculado si utilizarás Race Display y comprueba su identificador TVxxx. [Importa el trayecto en Garmin Connect](https://support.garmin.com/es-ES/?faq=wKuZXCaZRP4mWPX5aRz5h5) y [envíalo a tu Garmin compatible](https://support.garmin.com/es-ES/?faq=tWx3JQyjlU474jqa91EJs8). Comprueba la duración en el dispositivo tras la importación. La opción de descarga directa admite desactivar Virtual Partner.

## Compatibilidad por función

- **FIT:** dispositivos que admiten trayectos desde Garmin Connect, sin instalación del campo. Consulta la [lista oficial de Garmin](https://support.garmin.com/es-ES/?faq=ZY8vOwxq106cRyPSpiVbQ7). Avisos y Virtual Partner dependen del dispositivo y firmware.
- **Campo personalizado Connect IQ:** objetivos de desarrollo del manifiesto, todavía sin compatibilidad validada. Mantiene el mínimo de API 5.0.0. El [catálogo oficial de dispositivos](https://developer.garmin.com/connect-iq/compatible-devices/) permite consultar los requisitos del SDK.

| Familia de destino | ID del SDK | Resolución de pantalla | Diseño previsto |
| --- | --- | --- | --- |
| Edge 540 / 840 (incl. Solar) | edge540 / edge840 | 246 × 322 | Compacto |
| Edge MTB | edgemtb | 240 × 320 | Compacto |
| Edge Explore 2 | edgeexplore2 | 240 × 400 | Compacto |
| Edge 550 / 850 | edge550 / edge850 | 420 × 600 | Completo |
| Edge 1040 (incl. Solar) | edge1040 | 282 × 470 | Completo |
| Edge Explore 3 / 3 Plus | edgeexplore3 / edgeexplore3plus | 360 × 640 | Completo |
| Edge 1050 / 1060 | edge1050 / edge1060 | 480 × 800 | Completo |

El formato compacto de página completa prioriza el desfase, la potencia, los controles de ruta y el tiempo objetivo; el formato completo añade los campos opcionales y el perfil gráfico. En celdas pequeñas se priorizan el desfase y el aviso de comida si cabe. No se declaran compatibles los Edge anteriores con API inferior a 5.0 ni los relojes para el campo Connect IQ; pueden usar el FIT si admiten trayectos. Antes de publicar el campo, verifica cada modelo y excluye del paquete de tienda los que no superen las pruebas.

## Display Studio · v48

La pantalla combina el objetivo de llegada, el desfase estimado, la potencia de 3 segundos y la media modelada del intervalo. Desde **Race Display → Preparar Race Display → Personalizar pantalla**, elige Race, MTB, Road, Endurance o uno de tres perfiles personales. Se guardan localmente, permiten dos campos opcionales, tema claro/oscuro y perfil de elevación simplificado (24 muestras si existe altitud).

En el modo **Del plan**, los puntos de comida y agua/recarga se transfieren desde la estrategia que ya existe en Planner. Se indica distancia al próximo punto de cada tipo, no cantidad a consumir ni confirmación de ingesta. Cuando se pierde la referencia de navegación, se ocultan los próximos puntos. Los recordatorios siguen el recorrido; no se generan recomendaciones a partir de retrasos ni de los vatios. Los puntos corresponden a la logística conservadora cuando está disponible.

La velocidad media incluye las paradas. La estimación de NP necesita unos 10 minutos de potencia válida. Una pérdida de señal interrumpe la ventana de 30 segundos. Al completar una nueva ventana y alcanzar el mínimo acumulado se indica «NP PARCIAL». La pausa del cronómetro conserva los datos válidos.

**Transferencia del plan y la pantalla**. Usa el FIT y el código TV1 del mismo plan. En los ajustes del campo, pega TV1 en «Código del plan TV1» y el código de Display Studio en «Configuración TD1 / TD2 / TD3». Si solo aparece «Configuracion TD1», mantén TD1. Los cambios se aplican al recibir los ajustes fuera de una actividad. Durante una salida real se aplazan hasta el reinicio. Una configuración inválida o de otro plan muestra «REVISA CONFIG. PANTALLA» y desactiva el perfil y los puntos personalizados.

El campo admite TD3 con bebida y recarga separadas. La demo usa esta variante. Planner v59 genera TD1 o TD2 para las rutas propias.

Planner selecciona TD2 por defecto cuando hay información del terreno. Añade el desnivel positivo estimado y el recuento de cimas pendientes. La vista previa se obtiene del código generado. La versión nueva lee tanto la variante inicial de 24 muestras equidistantes como la de distancias adaptativas. El dibujo del perfil se puede ocultar sin desactivar el cálculo del desnivel. Si el código no cabe, vuelve a TD1 para mantener los avisos.

Para comprobar ambos códigos sin dispositivo:

```sh
python3 build-plan.py --check-only --code /ruta/plan.txt --display /ruta/configuracion.txt
```

Para compilar por USB con ambos fijados en la aplicación, añade `--display /ruta/configuracion.txt` al comando de compilación con `--code`. Se debe generar de nuevo el PRG cuando cambien el plan o la configuración. No es una sincronización automática ni se incluye un PRG distribuible.

## Preparar el campo personalizado

1. Revisa el sentido de la ruta, el tramo, el ritmo y las paradas en Planner. En **Race Display** o **Llevar y compartir**, elige **Preparar Race Display**.
2. Elige la referencia central o conservadora. La previsualización simula la posición y el desfase. El margen indicado corresponde al horario en marcha. Los errores de GPS, navegación y detección de paradas pueden aumentar la diferencia.
3. Copia los códigos TV1 y TD1, TD2 o TD3 directamente en los ajustes de Connect IQ. Para el trayecto, vuelve a **Llevar y compartir → Trayecto FIT** y descarga el archivo vinculado `ruta-TVxxx.fit`. El campo conserva el trazado completo aunque se haya elegido simplificar la descarga directa. No es necesario guardar archivos de texto; si necesitas uno para una comprobación técnica, copia el texto completo manualmente.
4. Si aparece el aviso de recálculo y quieres usar el nuevo horario, pulsa **Actualizar plan y códigos** y vuelve a copiar los dos códigos y a descargar el FIT vinculado. Hasta entonces se conserva el par anterior. El prefijo TV con tres caracteres identifica el horario de forma abreviada. Verifica también el nombre, el sentido y la distancia del recorrido.

Puedes comprobar el fichero de texto con Python 3 desde la carpeta de este proyecto, sin SDK ni clave de firma. La comprobación muestra el identificador, escenario, número de controles y duración. No prueba la compatibilidad con el dispositivo.

```sh
python3 build-plan.py --check-only --code /ruta/a/TACTIKVELO-TVxxx.txt
```

## Construir e instalar el piloto

Instala el [SDK oficial](https://developer.garmin.com/connect-iq/sdk/) e instala los perfiles de los dispositivos de destino desde SDK Manager. Necesitarás una clave local de firma de desarrollador (DER, se conserva en privado). La extensión oficial Monkey C de VS Code permite generarla y seleccionar el SDK.

Para una primera prueba por USB, la variante más fiable a nivel de configuración es compilar el código preparado directamente en la aplicación. Así no se depende de que Garmin Connect reconozca los ajustes de una aplicación instalada manualmente.

```sh
python3 build-plan.py --device edge540 --monkeyc /ruta/al/sdk/bin/monkeyc --key /ruta/a/clave.der --code /ruta/a/TACTIKVELO-TVxxx.txt --out /ruta/salida/RaceDisplay.prg
```

El argumento `--device` es obligatorio al compilar: no hay un PRG común a todos los modelos. La variante sin `--code` usa los ajustes de Connect IQ. Pega el código entero en «Código del plan TV1» cuando la plataforma permita editar ajustes y configura el campo. Los clientes móviles pueden imponer límites diferentes al texto (máx. 967 caracteres generados). El checksum detecta recortes y errores de copia. Si el campo no aparece en los ajustes de una aplicación instalada por USB, usa la variante compilada con plan.

Conecta el modelo para el que has compilado por USB y copia el `.prg` compatible a `GARMIN/APPS`. El procedimiento de prueba usa `GARMIN/NewFiles` para el FIT original si está accesible. También puedes importarlo en Garmin Connect. Desconecta el Garmin de forma segura.

En el perfil de ciclismo, añade una pantalla de un único campo (consulta el [manual de tu modelo](https://support.garmin.com/es-ES/)) y selecciona TactikVelo Race Display. Arranca la navegación con el trayecto correcto. Revisa que el prefijo TV, el tiempo y el escenario coincidan antes de iniciar la actividad. El campo comprueba la posición al inicio y vuelve a verificarla al pulsar START. El calentamiento se graba aparte.

La versión con plan fijo oculta el ajuste de texto. Para reemplazar el plan, recompila el PRG con el nuevo código y la misma clave, y sustituye la instalación de prueba tras finalizar cualquier actividad. El PRG de plan fijo contiene la posición aproximada de salida y debe mantenerse privado.

## Contrato y límites

- El código TV1 contiene modalidad, coordenadas aproximadas del inicio, hasta 73 puntos de control, tiempos acumulados, segundos de parada y potencia media modelada por intervalo. No incluye datos personales de cuenta ni envía datos a servidores. `race-plan.js` reduce los puntos adaptativamente según error temporal y conserva paradas y extremos. No se debe compartir el código si se quiere mantener privada la posición de salida.
- `RacePlan.mc` valida cada campo y el checksum. `RaceView.mc` recibe `Activity.Info` y utiliza la distancia restante y el desvío de Garmin; se exige curso activo, calidad GPS y comprobación del inicio. Si se pierde la referencia, un salto sospechoso o un trayecto incorrecto impiden mostrar diferencia. No se usa odómetro como sustituto del progreso. Se muestra **ESTIM.** porque la API de Garmin no garantiza que la distancia usada refleje el km exacto del FIT en todos los firmwares, cruces ni recálculos. La identificación por nombre se comprueba manualmente; se rechaza un nombre con prefijo TV distinto cuando la API lo devuelve.
- El tiempo transcurrido de la actividad incluye el tiempo parado según la API. Una parada planificada se acredita hasta su presupuesto; fuera del radio y al reanudar el movimiento se aplica el horario de salida. Tolerancia espacial del piloto: 25 m. No es un cronometraje oficial. La potencia se muestra como dato de referencia, sin instrucciones de aumentar esfuerzo.
- La referencia está congelada para la sesión. Se vuelve a leer la propiedad al reiniciar. Se confirma el código, no se hace sincronización automática ni se publica en la Store. Garmin aporta el mapa y la posición. El campo reconoce los giros confirmados si Garmin comunica el identificador de maniobra y la distancia. El perfil de alta resolución, la proyección independiente del GPS, los circuitos multivuelta y la sincronización en un paso son trabajo futuro. TD1 añade el perfil simplificado y los próximos puntos visuales, sin alertas sonoras propias.

## Verificación en simulador y dispositivo

Repite para cada modelo del manifiesto. Con el perfil elegido instalado y el simulador iniciado, ejecuta las pruebas de Monkey C del proyecto configurable. Comprueban lectura de TV1, cambios de sesión, posición, pérdida de GPS, parada y potencia tras pausas.

```sh
monkeyc -f monkey.jungle -d edge540 -y /ruta/a/clave.der -o RaceDisplayTest.prg -l 3 -t -w
monkeydo RaceDisplayTest.prg edge540 -t
```

## Prueba de aceptación

- Ruta de control de 20 km, 40 min para los primeros 10 km y 20 min para los siguientes. A los 39:18 en el km 10, obtener -00:42. Una parada de 90 s no prevista debe devolver +00:48. Con parada de 60 s prevista, -00:12 al salir. Repetir con Auto Pause, sin sensor y sin móvil.
- Comparar el campo con Virtual Partner usando el FIT generado. Reiniciar el Garmin y comprobar TVxxx, kilometraje y objetivo sin red. Probar ruta explícitamente equivocada, cruce compartido, desviación y recuperación; si la API da una distancia no fiable en estas condiciones, mantener el piloto como estimación y no utilizarlo como referencia de carrera.
- Probar página completa para cada resolución de la tabla y los campos pequeños en luminosidad exterior, siempre en parado al configurar. Ensayar una ruta larga de 60 km y comprobar memoria, signos, tiempo de llegada y legibilidad.

Referencias oficiales: [DataField](https://developer.garmin.com/connect-iq/api-docs/Toybox/WatchUi/DataField.html), [Activity.Info](https://developer.garmin.com/connect-iq/api-docs/Toybox/Activity/Info.html), [Referencia por dispositivo](https://developer.garmin.com/connect-iq/device-reference/), [ajustes](https://developer.garmin.com/connect-iq/articles/core-topics/Persisting_Data.html).
