# Publicación gratuita de TactikVelo

El repositorio principal alimenta la instalación existente en GitHub Pages y permite publicar un segundo sitio estático en Cloudflare Pages. No se crea otra base de datos. No hay un servicio de pago en el paquete. La configuración del repositorio por sí sola no reserva un nombre ni autoriza a Cloudflare.

## Activación única en la cuenta del propietario

1. En [Workers y Pages](https://dash.cloudflare.com/), crear un proyecto de **Pages** con integración Git. Autorizar solo el repositorio `jordixaviermp-commits/TactikVelo`. Elegir la modalidad gratuita. No usar la carga manual si se quieren actualizaciones automáticas.
2. Elegir el nombre disponible que se vaya a conservar y comprobar que coincida con `name` en `wrangler.toml`. Usar la rama `main`, la raíz del repositorio, sin framework, Node 22 o superior, la orden `node tools/publicar.mjs` y la salida `dist`. No añadir claves a Pages. Solo se usa la configuración pública ya existente.
3. Activar despliegues automáticos de producción desde `main` y desactivar los de ramas de prueba. Verificar que la primera compilación finaliza correctamente. El nombre asignado por Pages es el enlace estable. No compartir direcciones de vista previa o de una revisión concreta.
4. Antes de difundirlo, ejecutar `node tools/verificar-publicacion.mjs https://NOMBRE.pages.dev/` desde la revisión publicada. Comprobar Inicio, instalación móvil, modo sin conexión, correo con una cuenta de prueba y recepción y reapertura de un envío en el Edge. El trayecto FIT se importa aparte.
5. Conservar la dirección antigua durante la transición. Un cambio de origen no traslada las cookies, IndexedDB, preferencias ni la aplicación instalada. No redirigir automáticamente a quienes puedan tener rutas solo en el dispositivo.

## Actualización y recuperación

El comando de compilación bloquea la entrega si las pruebas del paquete, la versión y los archivos de la aplicación no coinciden. El directorio de salida contiene los archivos de la caché sin conexión, las licencias, las cabeceras, la página de error y un inventario de la versión. No incluye las migraciones, carpetas de desarrollo, pruebas ni actividades personales. La única ruta publicada es el ejemplo del proyecto. En Pages el aviso de privacidad identifica el alojamiento efectivo. El instalador solo conserva los archivos de la aplicación, nunca respuestas de la cuenta.

- **Antes de cambiar de dirección**, en el dispositivo anterior usar Mis rutas → Copia y recuperación y descargar la copia local. Guardarla en privado. Importarla desde la misma sección en la dirección nueva y comprobar rutas, planes y garaje antes de quitar el icono anterior. Si la sincronización estaba activada, iniciar sesión con la misma cuenta y revisar la copia remota antes de resolver cualquier conflicto. La sesión web no se traslada. Mantener el proyecto Supabase conserva la vinculación del Edge.
- **Si falla una entrega**, detener publicaciones automáticas si es necesario y seleccionar el último despliegue correcto en Pages. Para instalaciones que ya aceptaron una versión defectuosa, volver a publicar el código bueno con un número superior en `APP_VERSION` y `CACHE`. Comprobar la actualización y la reapertura sin red. No borrar el almacenamiento de los ciclistas.
- **Si la nube falla**, conservar la biblioteca local y su copia. No eliminar ni recrear el proyecto, no pedir que se borren datos y no reiniciar las revisiones de las bibliotecas. Mantener la sincronización voluntaria. No confundir revertir la web con restaurar la base de datos.

## Capacidad y continuidad

La planificación local no requiere cuenta. Envío al Edge y sincronización de toda la biblioteca son operaciones distintas. Abrir la portada no implica almacenar una biblioteca en la nube. El uso del servidor depende de las bibliotecas sincronizadas y de la frecuencia de transferencia. El límite por copia de la aplicación no reserva espacio en el servidor.

Revisar el consumo real del proyecto y la cuota de transferencia compartida de la organización en Supabase. Al 70 % revisar crecimiento y tráfico. Al 85 % priorizar la continuidad y valorar capacidad adicional en el mismo proyecto antes de que haya errores. No activar un plan de pago ni borrar rutas como medida automática. Revisar también el envío de códigos, los rechazos por exceso de peticiones y la disponibilidad de los proveedores cartográficos y meteorológicos. Los límites de estos servicios son independientes de las visitas a Pages.

Para medir ocupación sin leer datos personales, ejecutar la consulta en el editor privado del proyecto. El límite de 500 MB corresponde al plan gratuito actual. Confirmar el valor del panel si cambia el plan.

```sql
select pg_database_size(current_database()) as bytes,
       round(100.0 * pg_database_size(current_database()) / 500000000, 1) as porcentaje_orientativo;
```

El plan gratuito no garantiza disponibilidad continua. Para recuperación global, mantener copias privadas externas de la base de datos y ensayar su restauración en un entorno aislado antes de depender de ellas. Nunca guardar una copia real en el repositorio, en los artefactos públicos ni en Pages. La copia de un ciclista y la sincronización no sustituyen esa recuperación global.

[Publicación con Git](https://developers.cloudflare.com/pages/get-started/git-integration/) · [Límites de Pages](https://developers.cloudflare.com/pages/platform/limits/) · [Recuperación de versiones](https://developers.cloudflare.com/pages/configuration/rollbacks/) · [Copias de Supabase](https://supabase.com/docs/guides/platform/backups) · [Cuotas de Supabase](https://supabase.com/pricing)
