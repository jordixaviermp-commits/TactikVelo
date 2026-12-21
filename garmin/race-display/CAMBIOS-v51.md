# Race Display v51 · Navegación MTB

La pantalla se adapta a los avisos pendientes, con independencia de la duración de la ruta. Al acabar la última toma se libera su espacio. Cerca de un cruce confirmado aparece la dirección con la distancia en metros. Entre cruces se amplía el perfil o se indica el tiempo restante si no hay perfil. Si quedan tomas, se mantienen y el giro ocupa el pie.

## Vista previa en el simulador web

Las capturas son de pruebas en Chromium. La primera usa la demostración y las otras dos muestran una ruta de prueba sin tomas.

![Demostración con mapa esquemático y banda de datos](../../docs/race-display-v51/mapa.png)

| Faltan 205 m para el cruce | Faltan 80 m para el cruce |
| --- | --- |
| ![Perfil ampliado](../../docs/race-display-v51/perfil.png) | ![Aviso a la izquierda](../../docs/race-display-v51/giro.png) |

## Preparar el recorrido

1. Abre la ruta en el mapa de Planner, pulsa **Marcar giro** y toca la bifurcación. Comprueba el kilómetro y el sentido de marcha. Si hay más de una pasada, selecciona la que corresponda. Elige izquierda, recto o derecha. Con **Sin indicación** se guarda solo el punto.
2. Mantén activada la opción **Tus waypoints**. En **Preparar el Garmin → Mapa y giros MTB** comprueba cuántos giros se incluyen. Abre **Simular en la web → Mapa** y pulsa **Ir al siguiente cruce**. Usa el selector de señal para probar la pérdida de GPS o una salida de ruta.
3. En Connect IQ, copia TV1 en la casilla del plan y TD2 o TD1 en la casilla de pantalla. Guarda y sincroniza. Usa **Real · GPS** para salir.
4. Abre **Llevar y compartir → Trayecto FIT**. Envía el archivo vinculado al mismo identificador TV del plan y activa su navegación en el Edge. Si modificas un giro, actualiza el plan y vuelve a enviar y activar el FIT, aunque TV1 sea idéntico.
5. Con el campo v51 instalado, conserva una página de un único campo para Race Display. Si el perfil admite un campo Connect IQ de ancho completo bajo el mapa, elige TactikVelo en esa celda. Aparecerán desfase, potencia de 3 segundos y kilómetros restantes cuando haya referencia. Si el perfil no lo permite, alterna entre el mapa de Garmin y la página de Race Display.

## Qué necesita el campo del Edge

El Edge se encarga de la cartografía y de la navegación. El campo se adapta al tamaño disponible y no cambia de página. Para la banda necesita 220 px de ancho o más, entre 56 y 289 px de alto, formato apaisado y espacio para dos líneas. En una celda menor se conserva el indicador compacto.

El FIT vinculado marca el punto con el tipo Garmin de maniobra y un nombre exacto como `TV3P9-IZQ`, `TV3P9-DER` o `TV3P9-RECTO`. Solo se usan giros interiores, únicos por metro y presentes entre los 250 primeros avisos. El nombre libre de otro punto no puede activar una flecha. TV1 y TD1/TD2 conservan su formato.

La indicación del campo exige actividad iniciada, salida verificada, GPS utilizable, referencia de trayecto y un punto coincidente a 0–200 m. Desaparece en pausa, parada planificada, meta o pérdida de referencia. El Edge puede comunicar otro punto antes del giro, omitirlo o cambiar su nombre al importar el archivo. Sin nombre y distancia válidos, el campo suprime la flecha. El mapa de Garmin sigue siendo la referencia para navegar.

El simulador web dibuja el track del plan preparado. El modo de prueba del campo Garmin, con el cronómetro a cero, reproduce los códigos y no recibe los puntos del FIT. Para validar una maniobra real hay que navegar el trayecto. Véase [Activity.Info de Connect IQ](https://developer.garmin.com/connect-iq/api-docs/Toybox/Activity/Info.html).

## Verificación antes de distribuir

- Ejecutar las pruebas web de la raíz y la suite de navegador. Incluyen la lectura de mensajes FIT y el ciclo de edición, conservación y actualización del plan.
- Compilar con el perfil de cada Edge admitido y ejecutar las pruebas de Monkey C del [proyecto Garmin](README.md). La compilación genérica por sí sola no comprueba memoria, fuentes y celdas del dispositivo.
- En el Edge 850, comprobar una ruta corta con cruces marcados, sin tomas y con una toma pendiente. Comparar el nombre y la distancia del próximo punto después de importar el FIT. Probar también el mapa con campo de ancho completo, una pausa, pérdida de referencia y recuperación. Si no se preservan los puntos, verificar el proceso de transferencia antes de distribuir.
