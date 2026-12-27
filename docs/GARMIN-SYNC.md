# TactikVelo · Enviar a Garmin

## Qué cambia

Race Display v64 puede descargar el plan y la pantalla con el móvil antes de iniciar la actividad. El Edge necesita Garmin Connect y conexión a Internet para recibir un envío nuevo. Después puede abrir la última pareja guardada sin red.

El trayecto FIT se gestiona aparte. Si el FIT se encarga de los avisos de tomas, también hay que importarlo y activarlo en el Edge para recibirlos. Cambiar el reparto de avisos exige volver a enviar la pantalla y descargar su FIT correspondiente.

## Primera vinculación

1. Actualiza el campo de datos de la [ficha pública de Connect IQ](https://apps.garmin.com/es-ES/apps/f030a7ea-f528-4350-86db-d3f24d58a42a) y sincroniza el Edge. Si ya usabas la v63 pública, conserva la misma pantalla. Si es la primera instalación, añade **TactikVelo v64 Race Display** al perfil de ciclismo.
2. En la web, abre una estrategia y pulsa **Llevar al Garmin**. Inicia sesión en TactikVelo si se solicita. Se puede mantener en pausa la copia de la biblioteca.
3. Pulsa **Vincular mi Garmin**. Copia la clave privada antes de salir de esa pantalla. En Connect IQ abre el campo instalado, entra en Configuración y pega el valor en **Clave de vínculo**. Guarda y sincroniza. Conserva la clave en privado.
4. Si pierdes la clave antes de configurar el campo, usa **Gestionar vínculo → Desvincular Garmin** y genera otra. La revocación impide futuras descargas. Para borrar los datos sincronizados en el Edge, vacía la clave en Connect IQ, sincroniza y abre el campo con el cronómetro a cero.

La clave vincula una cuenta a un destino. Todos los dispositivos que utilicen la misma clave podrán leer y confirmar el último envío. Evita reutilizarla en varios dispositivos. La sesión web puede caducar o terminar al cerrar la pestaña. Volver a iniciar sesión con la misma cuenta conserva el vínculo.

## Para cada salida

1. Abre **Llevar al Garmin** y revisa quién emite los avisos.
2. Pulsa **Enviar a Garmin**. Si el Planner ha cambiado, comprueba qué versión vas a usar. Un nuevo envío sustituye al anterior en el servidor.
3. Abre Race Display en modo **Real · GPS** con el móvil conectado, antes de pulsar START. Si ya tenías la página abierta, sal de ella y vuelve a entrar.
4. Espera el mensaje **PLAN GUARDADO** y comprueba el identificador TV, la distancia y el tiempo. En la web, **Pendiente de descarga** significa que falta la confirmación. **Guardado en el Edge** refleja la recepción del plan y la pantalla, sin confirmar el FIT, la navegación ni el GPS.
5. Con **LOCAL SIN RED** revisa el identificador antes de salir. Podrías estar viendo la estrategia anterior. Un cambio enviado durante una actividad, incluso en pausa, queda pendiente para después de terminarla y restablecer el cronómetro.

La opción **Códigos manuales** sigue disponible para v63 y v64 sin clave. La simulación del campo utiliza la copia local. Para probar una nueva entrega hay que abrir primero el modo Real.

## Validación de la edición

| Prueba | Resultado esperado |
|---|---|
| A. Abrir la ruta de ejemplo y enviar con el Edge apagado | La web queda pendiente y el FIT se puede descargar por separado. |
| B. Abrir la página de datos con el móvil conectado | El Edge muestra el mismo TV, objetivo y perfil. La web actualiza el estado. |
| C. Apagar la conexión del móvil y reiniciar el Edge | Se recupera A con su pantalla y una indicación de copia local. |
| D. Cambiar solo el reparto de avisos y enviar otra vez | La confirmación anterior deja de valer aunque coincida el TV. |
| E. Enviar otra estrategia durante una actividad de prueba o pausa | Sigue activa la anterior hasta terminar y reiniciar. |
| F. Revocar el vínculo desde la web | El campo deja de recibir entregas. Al vaciar la clave y sincronizar, vuelve al modo manual. |

Las pruebas del navegador usan una cuenta y un servidor simulados. Las pruebas SQL usan usuarios sintéticos en una transacción revertida. Las pruebas de almacenamiento y comunicaciones con dobles de prueba no validan por sí solas el enlace Bluetooth. Para aceptar la versión en un Edge 850 físico, registrar las comprobaciones A–F con versión de firmware, modelo de móvil, aplicación Garmin Connect y modo de avisos, sin anotar la clave.

## Despliegue técnico

- La web requiere los cambios de v187 y la configuración pública del mismo proyecto Supabase que utiliza el campo. Aplicar `supabase/migrations/20261227105420_tactikvelo_edge_sync_v1.sql` una sola vez, en una transacción. Mantener `tactikvelo_edge` fuera de los esquemas expuestos. En la API pública, la cuenta gestiona su entrega con `tactikvelo_edge_web_v1` y el campo solo puede solicitarla o confirmarla con `tactikvelo_edge_pull_v1`.
- El servidor conserva una huella de la clave aleatoria de 128 bits y una única pareja TV1 y TD. Un UUID distingue cada envío. La confirmación se aplica solo al UUID vigente. El navegador compara también la huella de ambos textos. El servidor no recibe el FIT, la actividad grabada ni la biblioteca a través de estas funciones.
- Ejecutar `supabase/tests/tactikvelo_edge_sync_v1.sql` en el entorno de prueba con la migración aplicada. El script revierte los registros de prueba al terminar.
- Ejecutar `node --test tests/edge-sync.test.mjs tests/garmin-channels.test.mjs` y, con Playwright, `node tests/edge-sync.browser.mjs`. Las pruebas nativas están en `garmin/race-display/source/EdgeSyncTests.mc`.
- Compilar con el SDK Connect IQ y la clave de firma del proyecto. Subir el paquete PUBLICA como actualización de la misma ficha que la v63 pública. El archivo IQ es un paquete para Connect IQ. No se copia directamente en la carpeta de actividades del Edge.
- Antes de promover a producción, comprobar la prueba física, confirmar que la versión web y la caché coinciden y revisar que el nuevo permiso de comunicaciones se haya concedido en Garmin.
