# TactikVelo Race Display v50 · Simulador

## Dónde está

El simulador forma parte del campo de datos **TactikVelo Race Display** para Garmin. Se mantiene la identidad de la beta. Para ver los ajustes nuevos hay que instalar una compilación de la v50. Esta entrega contiene el código y una vista previa independiente para el navegador. La web de Planner sigue generando los códigos del plan y la pantalla.

## Primera prueba en el Edge 850

1. Con la v50 instalada, abre los ajustes del campo **TactikVelo Race Display** en Connect IQ.
2. En **Modo de uso**, selecciona **Demostración · Ruta ficticia**. Puedes dejar tus códigos guardados tal como están. La demo conserva los ajustes del plan personal.
3. En **Escenario de prueba**, elige **Adelantado**. En **Velocidad de simulación**, elige **60x**. Guarda y sincroniza los ajustes.
4. Abre en el Edge un perfil de ciclismo con Race Display en una página de un único campo, en formato 1A. Muestra esa página con el cronómetro a cero. **Deja START sin pulsar**. Una actividad pausada o detenida que todavía está abierta sigue tratándose como una actividad real.
5. Comprueba el distintivo ámbar **DEMO 60X** en la cabecera. La potencia aparece después de tres segundos virtuales y la NP estimada después de diez minutos virtuales, unos diez segundos de pantalla a 60×. Para observar con detalle una parada o un aviso, elige 10×.
6. La llegada queda fija. Para volver a empezar, cambia el escenario o la velocidad y sincroniza. Cuando termines, vuelve a **Real · GPS**.

## Probar tu ruta desde casa

En Planner, abre tu ruta y prepara los códigos para Race Display. Pega el texto completo de cada uno en el ajuste correspondiente. Puedes probar el recorrido sin navegar el trayecto FIT.

| Ajuste en Connect IQ | Qué se introduce |
| --- | --- |
| Modo de uso | Simulación · Mi plan |
| Código del plan TV1 | El texto que comienza por TV1. Contiene el horario, las distancias, las paradas y los objetivos de potencia por tramo. |
| Configuración TD1 / TD2 | El texto que comienza por TD1 o TD2 del mismo plan. Para ver todo, activa el perfil y exporta TD2 con desnivel y subidas. |
| Escenario de prueba | En tiempo, Adelantado o Retrasado |
| Velocidad de simulación | 10×, 30×, 60× o 120× |

Guarda, sincroniza y abre la página del campo con el cronómetro a cero. La etiqueta **SIM** identifica el recorrido personal. TV1 basta para simular posición, tiempos y vatios. El perfil y los avisos visuales dependen de los datos incluidos en TD1 o TD2. TD2 añade el desnivel positivo y las cimas pendientes si el plan dispone de ellos. Una configuración de pantalla incompatible activa un aviso y se omiten los datos de esa pantalla. Si falta el TV1 o está dañado, el campo solicita corregirlo.

## Qué simula la v50

- El reloj interno recorre los controles en orden. Los escenarios adelantado y retrasado reducen o amplían un 5 % el tiempo en movimiento. Las paradas conservan su duración y el desfase se mantiene durante la parada. El margen de «En tiempo» va de −10 a +10 segundos.
- Los vatios, la cadencia y el pulso son ficticios. La potencia varía alrededor del objetivo de tramo. En tramos sin objetivo se usa una base ficticia de 180 W. El panel del objetivo sigue indicando que no hay objetivo. Las paradas producen ceros. El cálculo de potencia de tres segundos y NP utiliza las mismas ventanas que el campo real.
- En el Edge 850 a página completa, el perfil diferencia la parte recorrida y la pendiente. Los hitos de comida y agua muestran «AQUI» temporalmente al cruzarlos. Son recordatorios visuales del plan. El campo no registra consumos ni emite alarmas sonoras. Las vistas compactas mantienen la selección reducida de campos de la v49.
- El simulador funciona en memoria y no inicia una sesión de grabación ni escribe un FIT. Si el Edge arranca una actividad, se descartan el tiempo, la potencia, la NP y el progreso virtuales. El campo recupera el plan personal y las comprobaciones normales de GPS y navegación. Los cambios recibidos durante la actividad se aplican al reiniciarla. El botón START sigue iniciando la actividad de Garmin.

## Recorrido de demostración

La demo incluye 18 km, 670 m positivos, tres subidas, ocho avisos y una parada de un minuto en el km 8,2. Los archivos de ejemplo están en la carpeta `ejemplo`. Se pueden cargar también como plan personal en el simulador del navegador.

| Escenario | Duración virtual | Desfase final |
| --- | --- | --- |
| Adelantado | 34 min 15 s | −1 min 45 s |
| En tiempo | 36 min | 0 s |
| Retrasado | 37 min 45 s | +1 min 45 s |

## Vista previa en el navegador

En el ZIP, abre `TactikVelo-v50-Simulador.html` en Chrome o en otro navegador moderno. La vista arranca en un punto intermedio para que ya se vean la NP y el desfase. Pulsa la flecha de reinicio para volver al inicio y después **Reproducir**. Puedes pausar, arrastrar la barra de tiempo, cambiar el escenario o cargar tus propios códigos en **Mi plan**. Los códigos se procesan en el dispositivo. Esta vista no cambia la configuración del Edge. El PNG adjunto reconstruye la pantalla en tres situaciones con las fuentes del proyecto.

## Compilación y pruebas

El proyecto configurable se compila con `monkey.jungle`, el SDK de Garmin, el perfil instalado del modelo y la clave privada del desarrollador de la beta. Para una copia USB del Edge 850 con demo fija, disponible aunque el móvil no permita editar ajustes, ejecuta desde la carpeta del proyecto una vez configurado el SDK.

```sh
python3 build-plan.py --device edge850 --monkeyc monkeyc --key /ruta/clave.der --mode demo --scenario ahead --speed 60 --out Demo50.prg
```

Para simular un plan propio por USB, sustituye `--mode demo` por `--mode simulation --code plan.txt --display pantalla.txt`. Los escenarios son `on-time`, `ahead` y `behind`. Estas compilaciones fijan los ajustes de prueba. Para recuperar los selectores de Connect IQ, compila e instala la versión configurable omitiendo los argumentos de prueba y de plan fijo. La identidad coincide con la beta, por lo que la copia de prueba puede sustituir la instalada. Conserva tu configuración y tu clave privada.

Se han compilado de forma genérica las dos variantes y sus pruebas con Connect IQ SDK 9.3.1. La comprobación de la vista previa usa una adaptación del código de dibujo. Falta compilar con los perfiles oficiales, ejecutar las pruebas nativas en el simulador Garmin y verificar en el Edge 850 la memoria, el refresco sin START, la entrega de ajustes y la salida automática a modo real. El ZIP no contiene claves ni una aplicación firmada para instalar.
