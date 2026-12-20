# Sincronización privada opcional (v47)

La biblioteca conserva su funcionamiento completamente local. El módulo de nube
está desactivado (`SUPABASE_SYNC.enabled=false`) hasta verificar el acceso por correo. El proyecto y sus políticas ya se han comprobado.

## Estado de infraestructura

- Proyecto independiente: `tmubzjoozqrkszrailbc` (TactikVelo, Irlanda), separado de cc-monzon.
- Migración `tactikvelo_sync_v1` aplicada; cuatro políticas RLS; comprobación SQL de dos cuentas y acceso anónimo superada con rollback. Sin usuarios ni copias de prueba en la base.
- Asesores de seguridad y rendimiento sin avisos en el momento de la comprobación.
- La URL y la clave publicable están configuradas; no se ha verificado el correo ni la API autenticada extremo a extremo.
- No activar hasta completar las pruebas restantes.

## Activación (lista de verificación)

1. [Hecho] Comprobar el proyecto Supabase de TactikVelo y que no existe ya la tabla
   `public.tactikvelo_sync_v1`. Revisar y aplicar
   `supabase/migrations/20261220_tactikvelo_sync_v1.sql`.
2. [Hecho] Validar las políticas RLS con `supabase/tests/tactikvelo_sync_rls.sql` en un
   entorno de prueba. Verificar acceso cruzado denegado (dos cuentas), acceso
   anónimo denegado y borrado de la copia propia. No usar usuarios reales
   como datos de prueba. La tabla almacena una copia por cuenta.
3. [Pendiente] En Authentication, configurar las plantillas de correo de confirmación de
   registro y acceso por código para incluir `{{ .Token }}` (seis dígitos).
   Verificar entrega y renovación de sesión; revisar límites de envío. El SMTP de Supabase por defecto tiene destinatarios y volumen restringidos: antes de servir al público configurar SMTP de producción y comprobar ambos tipos de correo.
4. [Hecho] En `config.js`, configurar únicamente la URL HTTPS del proyecto y la
   clave pública `sb_publishable_...`. Nunca utilizar claves secretas ni
   service-role en el cliente.
5. [Pendiente] Probar en dos perfiles de navegador con rutas de ejemplo: registro,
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
- Límite de copia JSON: 6 MiB (sin compresión). Las bibliotecas mayores pueden
  seguir utilizando copia local. No es un servicio de copias históricas.
- La primera sincronización consentida asocia la biblioteca local al identificador de cuenta. En el mismo perfil del navegador se bloquea la sincronización con otra cuenta **antes** de acceder a rutas remotas. Esto evita mezclar bibliotecas: no sustituye al aislamiento del navegador o del sistema operativo. Usar un perfil independiente para cada persona. No se elimina el vínculo al cerrar sesión ni al borrar la copia de nube.
- Pausar o cerrar sesión no borra el contenido local. Eliminar copia de nube
  no elimina los dispositivos; una copia eliminada por otro dispositivo se
  detecta y requiere confirmación para restaurarla. Pausar otros equipos si
  se quiere eliminar la copia definitivamente.

El protocolo está probado con un servidor simulado en tests. La activación
real exige validar RLS, autenticación, correo y configuración del proyecto.
