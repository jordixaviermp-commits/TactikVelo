# Sincronización privada opcional (v46)

La biblioteca conserva su funcionamiento completamente local. El módulo de nube
está desactivado (`SUPABASE_SYNC=null`) hasta comprobar el proyecto y sus políticas.

## Activación

1. Comprobar el proyecto Supabase de TactikVelo y que no existe ya la tabla
   `public.tactikvelo_sync_v1`. Revisar y aplicar
   `supabase/migrations/20261220_tactikvelo_sync_v1.sql`.
2. Validar las políticas RLS con `supabase/tests/tactikvelo_sync_rls.sql` en un
   entorno de prueba. Verificar acceso cruzado denegado (dos cuentas), acceso
   anónimo denegado y borrado de la copia propia. No usar usuarios reales
   como datos de prueba. La tabla almacena una copia por cuenta.
3. En Authentication, configurar las plantillas de correo de confirmación de
   registro y acceso por código para incluir `{{ .Token }}` (seis dígitos).
   Verificar entrega y renovación de sesión; revisar límites de envío.
4. En `config.js`, configurar únicamente la URL HTTPS del proyecto y la
   clave pública `sb_publishable_...`. Nunca utilizar claves secretas ni
   service-role en el cliente.
5. Probar en dos perfiles de navegador con rutas de ejemplo: registro,
   sincronización explícita, edición simultánea, eliminación, reimportación
   y pausa. Solo después publicar la configuración. No transferir datos de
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
- Pausar o cerrar sesión no borra el contenido local. Eliminar copia de nube
  no elimina los dispositivos; una copia eliminada por otro dispositivo se
  detecta y requiere confirmación para restaurarla. Pausar otros equipos si
  se quiere eliminar la copia definitivamente.

El protocolo está probado con un servidor simulado en tests. La activación
real exige validar RLS, autenticación, correo y configuración del proyecto.
