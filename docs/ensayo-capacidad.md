# Ensayo de capacidad de sincronización (v80)

Herramienta sin red ni credenciales. Usa el cálculo de manifest y delta real de la web sobre rutas ficticias. Ejecutar Node 22+:

```sh
node tools/cloud-capacity.mjs --routes=10 --points=10000 --users=100 --edits=8
node --test tests/cloud-capacity.test.mjs
```

Escenarios ilustrativos: una primera copia y ocho ediciones de una misma ruta por usuario; cada punto tiene latitud, longitud y altura, sin informes ni planes adicionales. MB decimales (1 MB = 1.000.000 bytes). Las cifras son cuerpos JSON antes de compresión, sin cabeceras, respuestas ni reintentos.

| Rutas por cuenta | Cuentas hipotéticas | JSON inicial agregado | Subida completa acumulada | Subida incremental acumulada | Ahorro por edición |
|---:|---:|---:|---:|---:|---:|
| 10 | 100 | 237,85 MB | 2.140,71 MB | 428,38 MB | 89,99 % |
| 20 | 100 | 475,68 MB | 4.281,23 MB | 666,22 MB | 94,99 % |

Con una sola ruta el delta no aporta ahorro y se mantiene el protocolo completo. Cambios de varias rutas, informes o conflictos pueden reducir el ahorro. Los tamaños no son almacenamiento físico PostgreSQL ni egress facturado; la instantánea completa aún queda almacenada. Tampoco indican capacidad concurrente ni un número máximo de cuentas gratuitas.

## Siguiente control operativo
- Medir en panel del proveedor espacio real, egress, latencia/errores y cuotas Auth/SMTP. Los envíos iniciales y la recepción de una biblioteca cambiada siguen pudiendo ser completos.
- Revisar al 60 % de cuota, preparar alternativas al 80 %; consultar cuotas reales en el panel. No activar facturación automática ni eliminar rutas para liberar espacio.
- Para validar concurrencia: preparar un entorno de ensayo separado con datos sintéticos, probar escrituras simultáneas y recuperación, y medir percentiles de latencia y errores. No lanzar carga sobre el proyecto público.
- Vigilar los límites de correo de registro y mantener alternativa de trabajo local cuando no haya conexión; verificar aislamiento de cuentas tras cambios de esquema.
