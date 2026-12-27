# TactikVelo en Connect IQ

## Descripción para la ficha en español

Prepara tu estrategia y pruébala en el simulador de Race Display sin registrarte.

https://tactikvelo.pages.dev/?origen=garmin

Importa tu GPX o FIT, calcula el ritmo y la potencia por tramos y planifica la comida y la bebida. En un Garmin Edge compatible, Race Display te muestra si vas por delante o por detrás del plan y cuándo toca la próxima toma.

Para empezar, añade TactikVelo como campo de datos en una pantalla de un solo campo. En la web, abre «Configurar mi Garmin». El envío automático requiere una cuenta de TactikVelo y vincular el Edge una vez desde los ajustes de Connect IQ. Con Garmin Connect e Internet, abre la pantalla antes de iniciar la actividad y comprueba el código del plan. Para navegar, importa el trayecto FIT por separado.

## Otros campos

- Dirección general de la web [TactikVelo](https://tactikvelo.pages.dev/).
- Política de privacidad [TactikVelo y Race Display](https://tactikvelo.pages.dev/privacy).
- Retirar el enlace al planificador de la casilla de hardware complementario. La web es el planificador, no un accesorio.

## Panel de administración

Abre Mi perfil, entra con la cuenta de administración mediante el código de un solo uso y pulsa «Panel privado · Uso de TactikVelo». No hace falta sincronizar la biblioteca. El servidor comprueba el permiso y la verificación del correo en cada consulta. Las cifras no se guardan en la caché del navegador.

- El filtro Hoy, 7 días o 30 días usa la fecha de Madrid y empieza en la activación del panel. Actualizar vuelve a consultar el servidor.
- Las visitas y las acciones web dependen del permiso voluntario del navegador. Se cuenta una visita por carga y un regreso si la aceptación se produjo en una fecha anterior. Pulsar varias veces o volver a cargar la página puede generar varios recuentos. Los contadores son orientativos, no identifican a personas únicas y pueden verse afectados por automatismos, cortes de red o bloqueos.
- El enlace de Connect IQ etiqueta una entrada, incluso si se comparte por otro medio. El enlace anterior mide accesos a la web nueva desde el aviso. La v80.1 no mide quién sigue en la antigua.
- Los envíos, las altas verificadas vigentes, los vínculos creados y las confirmaciones se cuentan en el servidor para todos los orígenes, sin asociarlos con la navegación. No se computan las descargas de la tienda. Una confirmación del Edge acredita la recepción del plan y la pantalla, no la carga del trayecto FIT ni una salida real.
- Los totales actuales de cuentas, vínculos y últimas entregas pueden incluir los anteriores al panel. Una nueva entrega sustituye el estado de la anterior, pero se mantienen sus contadores por día.

## Operación

La migración de uso se aplica después de la de sincronización del Edge. La configuración de acceso se realiza en privado en la fila única de tactikvelo_usage.settings, con el correo autorizado en minúsculas. Sin esa configuración, nadie obtiene el informe. Para retirar el permiso guarda NULL en owner_email. Nunca publiques correos de administración ni claves en el código.

La prueba tests/usage-sql.integration.mjs ejecuta las migraciones del Edge y de uso en PostgreSQL local mediante @electric-sql/pglite. Las pruebas de navegador requieren Playwright y Chrome. No usan cuentas reales.
