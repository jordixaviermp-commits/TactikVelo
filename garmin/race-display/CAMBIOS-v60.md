# TactikVelo Race Display v60 · Desvíos y puntos del perfil

**El plan sigue en pantalla durante un desvío.** Una franja inferior indica «DESVIO - PLAN ESTIMADO» o «SIN GPS - PLAN ESTIMADO». El cursor pasa a ámbar y el desfase a gris. Al recuperar el recorrido vuelven los colores habituales y se corrigen las distancias. El ciclista puede dejar las manos en el manillar.

| Desvío en el minuto 14 | Vuelta al recorrido | Toma durante un desvío |
| --- | --- | --- |
| ![Plan y perfil](../../docs/race-display-v60/desvio.png) | ![Misma sesión](../../docs/race-display-v60/recuperado.png) | ![Aviso por kJ](../../docs/race-display-v60/desvio-comida.png) |

Estas capturas corresponden al simulador web. En las dos primeras se conservan los 188 kJ y los 14 min 6 s de la misma salida ficticia. En una ruta real, la distancia puede corregirse en ambos sentidos.

## Qué sigue funcionando

- Potencia, NP, trabajo acumulado y reloj siguen las muestras de la actividad. Los avisos de comida por kJ o tiempo continúan durante el desvío y respetan las pausas. Si falla el potenciómetro, sigue vigente el respaldo por tiempo del plan.
- El perfil avanza según los metros registrados desde el último enlace válido. Cuando faltan metros fiables conserva la posición disponible. Los puntos fijos y las tomas por distancia son orientativos. «EST.» evita anunciar que el ciclista está en una fuente solo porque coincide el kilometraje.
- Durante la estimación se suspenden los giros del campo, la comparación de kJ con el plan y la entrada automática en subida. El odómetro por sí solo no confirma una parada ni la meta. El mapa y la navegación los gestiona el Garmin.
- El código TV1, los ajustes TD1, TD2 y TD3, la curva K1 y los identificadores de beta y pública se conservan. Se mantiene la carga diferida de la [v58](CAMBIOS-v58.md).

## Puntos en la gráfica

En **Race Display → Personalizar**, activa **Puestos y recargas en el perfil · v59+** con una estrategia que tenga altimetría y paradas. Si la preparación es antigua, vuelve a generarla desde Planner. Envía el código de pantalla TD1 o TD2 actualizado junto con el TV1 del mismo plan. Con la v58 deja esta opción desactivada.

| Marca | Lectura |
| --- | --- |
| Bandera morada | Avituallamiento |
| Gota verde con cruz | Recarga prevista y confirmada en el plan |
| Aro ámbar | Disponibilidad pendiente de confirmar |
| Aspa roja | Fuente marcada sin agua |
| Naranja y azul | Próxima comida y bebida |

Los puntos fijos se ven desde la salida. Los que quedan por delante se recalculan al volver al track. Una marca omitida durante la estimación puede reaparecer si el rodeo ha sumado kilómetros. Los recordatorios no registran una ingesta o recarga. Ver el [detalle de las marcas y la compatibilidad](CAMBIOS-v59.md).

## Cómo recupera el recorrido

En versiones anteriores, si el campo perdía la comprobación inicial de 150 m, seguía exigiendo volver al origen. Además, dejaba de actualizar el reloj de las tomas al perder la referencia. La v60 separa ambos cálculos.

El inicio normal conserva su comprobación rápida. Para recuperar el recorrido en marcha, el campo contrasta la señal GPS, el desvío comunicado por Garmin (hasta 35 m), la distancia a destino, la distancia registrada y el identificador TV si está disponible. Busca tres lecturas coherentes en al menos dos segundos y un avance mínimo de tres metros. Descarta repeticiones, saltos incompatibles y muestras separadas por más de cinco segundos. Un prefijo TV distinto mantiene el aviso «OTRA RUTA» y evita enlazar al trayecto equivocado.

El tiempo de recuperación depende de los datos que devuelva el Edge. Si falta el trayecto, Garmin sigue recalculando o la señal vuelve justo en meta sin muestras de avance, el campo puede seguir en estimación. No hay un trazado GPS completo dentro de TV1. En cruces y recorridos de ida y vuelta conviene comprobar el mapa nativo.

## Verificación

1. **Simulador web.** En «Trayecto», alterna «Desvío», «Sin GPS» y «En el trayecto». El selector permite comprobar cada pantalla y los avisos. Fuerza esos estados y no reproduce la recepción de satélites.
2. **Lógica de navegación.** Desde la raíz, ejecuta `node --test tests/race-nav-v60.test.mjs`. La prueba adapta las funciones de cálculo de Monkey C a JavaScript. Incluye la salida desviada durante dos minutos, doce minutos de vuelta, un atajo y un rodeo en el km 30, el paso por una recarga, cuatro horas sin GPS, pausas, pérdida de potencia y rechazo de una meta falsa.
3. **Beta en Garmin, pendiente.** Compilar y firmar en el entorno de desarrollo, ejecutar las pruebas Monkey C y revisar memoria y pila en el simulador oficial y en el Edge 850. Probar cinco reaperturas del perfil con los códigos guardados y alternar mapa y página completa. Comprobar la vuelta al mismo FIT tras una salida alternativa, el paso por una parada y un trayecto incorrecto. Validar la beta antes de actualizar la pública.

[Preparación de canales](CANALES.md) · [Guía de Race Display](README.md)
