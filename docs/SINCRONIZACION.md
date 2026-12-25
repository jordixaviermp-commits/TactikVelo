# Sincronización privada opcional (v49)

> Histórico de activación. Desde v73 el registro es público, y v74 incluye privacidad. Para estado actual y límites de lanzamiento, consulta [v75 · Preparación del lanzamiento público](v75-lanzamiento-publico.md).

La biblioteca conserva su funcionamiento completamente local. El módulo de nube
está habilitado en beta cerrada (`SUPABASE_SYNC.enabled=true, beta=true`). El proyecto y sus políticas ya se han comprobado.

## Estado de infraestructura

- Proyecto independiente: `tmubzjoozqrkszrailbc` (TactikVelo, Irlanda), separado de cc-monzon.
- Migración `tactikvelo_sync_v1` aplicada; cuatro políticas RLS; comprobación SQL de dos cuentas y acceso anónimo superada con rollback. El piloto real completó creación, actualización y eliminación de una copia ficticia; quedan cero copias.
- Asesores de seguridad y rendimiento sin avisos en el momento de la comprobación.
- La URL y la clave publicable están configuradas; Correo, OTP de ocho cifras y transporte autenticado real verificados.
- No activar el servicio público hasta validar el correo de producción y las pruebas restantes.

## Activación (lista de verificación)

1. [Hecho] Comprobar el proyecto Supabase de TactikVelo y que no existe ya la tabla
   `public.tactikvelo_sync_v1`. Revisar y aplicar
   `supabase/migrations/20261220_tactikvelo_sync_v1.sql`.
2. [Hecho] Validar las políticas RLS con `supabase/tests/tactikvelo_sync_rls.sql` en un
   entorno de prueba. Verificar acceso cruzado denegado (dos cuentas), acceso
   anónimo denegado y borrado de la copia propia. No usar usuarios reales
   como datos de prueba. La tabla almacena una copia por cuenta.
3. [Correo y OTP verificados; renovación real pendiente] En Authentication, configurar las plantillas de correo de confirmación de
   registro y acceso por código para incluir `{{ .Token }}`. El piloto ha recibido ocho cifras; el cliente conserva el código como texto y acepta de 6 a 10 dígitos sin truncarlo.
   Verificar entrega y renovación de sesión; revisar límites de envío. El SMTP de Supabase por defecto tiene destinatarios y volumen restringidos: antes de servir al público configurar SMTP de producción y comprobar ambos tipos de correo.
4. [Hecho] En `config.js`, configurar únicamente la URL HTTPS del proyecto y la
   clave pública `sb_publishable_...`. Nunca utilizar claves secretas ni
   service-role en el cliente.
5. [Transporte real verificado; el usuario confirma transferencia de ejemplo en piloto integrado v48] Probar en dos perfiles de navegador con rutas de ejemplo: registro,
   sincronización explícita, edición simultánea, eliminación, reimportación
   y pausa. Solo después cambiar `enabled` a `true` y publicar la configuración. No transferir datos de
   usuarios reales como parte de las pruebas.

## Funcionamiento

- Mis rutas → Sincronizar dispositivos. Código de correo y consentimiento
  explícito antes de transferir la biblioteca. Incluye ubicaciones de rutas,
  estrategias, referencias de Analytics, informes y calibración. Excluye
  ubicación en directo, credenciales y preferencias globales del dispositivo.
- Se sincroniza a petición y, con el consentimiento de la sesión, en Inicio
  cuando la app está visible (cada 60 s o al recuperar conexión). No durante
  la navegación de una ruta. La sesión se conserva en sessionStorage; puede
  requerir volver a identificarse al cerrar la pestaña.
- Las ediciones independientes se combinan. Edición simultánea o borrado
  frente a edición se muestra como conflicto. Exportar las copias antes
  de priorizar una versión; la elección se aplica a los registros conflictivos,
  no a toda la biblioteca.
- Las escrituras remotas verifican la revisión y generación anteriores (también si una copia se elimina y se crea de nuevo). El reemplazo local de
  las cuatro tablas IndexedDB es transaccional; la calibración local tiene su
  comprobación y escritura separadas. Un error debe mantenerse visible.
- Límite de copia JSON en v54: 48 MiB (sin compresión); el servidor admite hasta 64 MiB de JSONB serializado. 8 veces el espacio anterior en la práctica según el contenido. Las bibliotecas mayores pueden
  seguir utilizando copia local. No es un servicio de copias históricas.
- La primera sincronización consentida asocia la biblioteca local al identificador de cuenta. En el mismo perfil del navegador se bloquea la sincronización con otra cuenta **antes** de acceder a rutas remotas. Esto evita mezclar bibliotecas: no sustituye al aislamiento del navegador o del sistema operativo. Usar un perfil independiente para cada persona. No se elimina el vínculo al cerrar sesión ni al borrar la copia de nube.
- Pausar o cerrar sesión no borra el contenido local. Eliminar copia de nube
  no elimina los dispositivos; una copia eliminada por otro dispositivo se
  detecta y requiere confirmación para restaurarla. Pausar otros equipos si
  se quiere eliminar la copia definitivamente.

El protocolo está probado con un servidor simulado en tests. La activación
real exige validar RLS, autenticación, correo y configuración del proyecto.

## Piloto integrado v48
- El despliegue aislado con `pilot:true` solo permite cuentas existentes y la ruta de ejemplo con ID fijo; bloquea copias con otros registros, planes, informes o calibración. No se habilita el modo piloto en producción.
- El botón de renovación solo aparece en el piloto; fuerza la renovación de sesión y prueba una lectura autenticada.
- Race Display no cambia: misma vista previa, TV1/TD1 y firmware.

## v49 · Recuperación segura
- La recuperación de una copia remota eliminada o recreada no depende del texto de estado. Se confirma la versión remota observada; si cambia, se vuelve a pedir revisión. Los metadatos de la sincronización se mantienen hasta completar la nueva sincronización. Se prueba el cierre y reapertura del diálogo.
- Registro público no disponible: falta SMTP propio y entrega a cuentas ajenas al equipo Supabase. La beta cerrada permite solo las cuentas autorizadas. Tras el piloto se observaron cero copias en la tabla. El usuario confirmó la transferencia de la ruta de ejemplo.
- Race Display: sin cambios de pantalla, protocolo ni código Connect IQ.

## Beta cerrada (v49)
- Acceso sin alta de cuentas desde la app (`create_user:false`); no es un registro público. El servidor aplica una política RLS restrictiva adicional para todos los accesos a la copia, junto con las políticas de propietario. La tabla `tactikvelo_beta_members` permite leer solo la propia membresía y no permite aprobarse a sí mismo.
- Activación inicial: un administrador ha aprobado la única cuenta confirmada ya existente. Para ampliar, crear o invitar una cuenta de forma administrativa y aprobar su UUID en esa tabla; no se debe compartir el acceso administrativo al proyecto con los probadores. El correo integrado de Supabase puede impedir la entrega a destinatarios externos; cuando haya más probadores se configura SMTP propio antes de abrir el acceso.
- No se ha modificado la opción global de altas de Supabase Auth; aunque alguien obtenga una cuenta por su API, no podrá utilizar la sincronización sin membresía. Se recomienda deshabilitar las altas públicas en el panel de autenticación.
- El acceso sigue siendo opcional, con consentimiento explícito y exportación local. Antes de probar con rutas personales, exportar una copia privada y pausar la antigua página piloto.
- Se conserva íntegra la versión de Race Display incorporada en main con el PR 32; la sincronización no modifica los formatos ni el firmware.

## v54 · Capacidad de biblioteca
- Se amplía la capacidad de sincronización de 6 a 48 MiB. Se conserva el formato y protocolo de revisión V1, las políticas RLS y la membresía. Las rutas y estrategias locales no se eliminan por tamaño. El navegador puede necesitar más tiempo para bibliotecas grandes.
- Mis rutas incluye un contador y advierte si no se ha podido leer toda la biblioteca local. La caché de recientes sigue siendo solo una caché; IndexedDB es la biblioteca completa.
- Los equipos deben actualizar la web antes de sincronizar una copia superior a 6 MiB. Los clientes anteriores la rechazan sin sustituir sus datos.
- Prueba de 10 recorridos de 30.000 puntos con estrategias y referencias; se conserva el historial separado. La capacidad depende del tamaño de los datos, no de un número fijo de rutas.
- Sin cambios en Race Display ni códigos Garmin, ni apertura de la beta.

## v55 · Corrección de timeout en escritura
- Incidencia confirmada: el POST de una copia de 9,1 MB falló por PostgreSQL 57014 (statement timeout). La autorización y la lectura de revisiones funcionaban y el límite de JSONB de 64 MiB seguía activo.
- La nueva RPC `tactikvelo_sync_write_v2` utiliza SECURITY INVOKER, RLS de propietario y membresía, y un timeout de 60 s exclusivo de esta función. El rol autenticado y el anónimo conservan sus límites previos. Aplicar la migración antes de publicar v55.
- Las escrituras utilizan la misma revisión y generación optimistas; ninguna escritura ambigua se reintenta a ciegas. El cliente conserva la biblioteca local y pide volver a sincronizar leyendo primero la revisión. El límite local de 48 MiB no cambia.
- No se cambia el firmware, los códigos ni la vista de Race Display.
- Prueba SQL con datos sintéticos y rollback, prueba unitaria de timeout y conflicto. Validar también la transferencia real entre dispositivos con una copia local exportada.

## v161

- Los ajustes del ciclista (`user-settings.js`) viajan junto al garaje, con su propio permiso, y se combinan ajuste a ajuste.
- Las estrategias guardadas de una ruta (`versions`) van dentro de su estrategia: no hay tabla nueva. `readProjectBackup` las valida como la principal.
