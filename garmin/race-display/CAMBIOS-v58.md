# TactikVelo Race Display v58 · Pública

## Corrección de arranque

Al volver al perfil con el plan y la pantalla guardados, el Edge 850 podía mostrar IQ! antes de presentar la ruta. En v56 fallaba al crear WorkPlan en el constructor. En v57 el desbordamiento se trasladó a DisplaySettings.load, llamado desde la variante de dibujo para un tamaño distinto de 420 × 600.

La v58 prepara el plan una sola vez por instancia desde onLayout, con respaldo en compute y en los eventos del temporizador. Las vistas genérica y específica del Edge 850 ya no leen códigos al dibujar. Un cambio de tamaño conserva las medidas de la actividad. El lector separa cabecera, ascensiones, estrategia, avisos, terreno y cimas. Solo sustituye la configuración cuando todas las secciones son válidas.

El nombre interno pasa a **TactikVelo v58 Race Display** para distinguir la versión pública del campo anterior. Se mantienen los identificadores, la clave de firma, TV1, TD1, TD2, TD3 y K1. El Planner y el diseño de las pantallas permanecen iguales.

## Verificación

- Paquete público compilado con el SDK 9.3.1. Comprobados integridad, identidad y clave pública frente al paquete anterior en los 12 destinos de compilación. El compilador adapta el icono a las dimensiones de algunos modelos.
- En el mapa de depuración release del Edge 850, el mayor índice de variable local de DisplaySettings.load baja de 73 a 4. El mayor de las etapas del lector es 16. Son índices del compilador, no una medición de memoria libre del GPS.
- Equivalencia local mediante transcripción de la lógica a JavaScript. Coinciden 4.448 cargas entre v57 y v58, incluidas 4.022 inválidas que preservan el estado anterior. Una segunda prueba con propiedades y pantallas simuladas cubrió 130 reaperturas y alternancia de tamaños en 13 configuraciones.
- La prueba Monkey C raceProfileReentry compila para Edge 850. Windows no permitió conectar el cliente del simulador Garmin, por lo que queda pendiente ejecutarla en él y validar el dispositivo físico.

## Prueba en el Edge 850

1. Identificar la pública actualizada y seleccionar solo ese campo en el perfil. El otro identificador registrado el 22 de diciembre correspondía a una instalación independiente.
2. Conservar los dos códigos que provocaban el fallo. Salir del perfil y volver a entrar cinco veces, comprobando que aparece el identificador de ruta correcto sin volver a sincronizar.
3. Probar primero la vista previa y después la pantalla completa. Comprobar el segundo trayecto y una pausa y reanudación. Si aparece IQ!, conservar la entrada más reciente de CIQ_LOG.YML con el identificador de tienda y la traza.
