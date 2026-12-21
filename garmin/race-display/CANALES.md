# Canales de Race Display

TactikVelo tiene dos aplicaciones Connect IQ independientes, con el mismo código y clave de desarrollador. **No se debe cambiar su identidad ni registrar una aplicación nueva para actualizarla.**

| Canal | ID | Destino |
|---|---|---|
| Beta | `695a242852eb4ed2b639cc1770ce47ac` | Pruebas privadas |
| Pública | `cabd7dafb68046b9846413fcc0d7c790` | Versión para usuarios, después de validar la beta |

Los identificadores y la huella SHA-256 de la clave pública están registrados en `release-channels.json`. La clave privada permanece exclusivamente bajo control del desarrollador; nunca se incluye en el repositorio ni se distribuye. El manifest base se mantiene como pública. El compilador prepara una copia separada para cada canal; no edita el manifest original.

## Flujo de lanzamiento
1. Preparar una versión desde un único punto de Git.
2. Generar los dos paquetes, subir solamente **BETA** y comprobarlo en el Edge.
3. Tras aprobar la prueba, subir **PUBLICA** como actualización de la aplicación pública, no como una aplicación nueva.
4. Si hay correcciones de código, volver a generar los dos paquetes desde la revisión corregida y volver a probar beta.

## Compilación en Windows
Desde este directorio, con Java y Connect IQ SDK configurados:

```powershell
node build-channels.mjs --version 56 --channel ambas --sdk '<ruta SDK>' --key '<clave original>' --out '<directorio de salida>'
```

También se puede seleccionar `--channel beta` o `--channel publica` individualmente. `--prepare-only` permite comprobar los manifest sin compilar ni usar la clave. Para la compilación real se requiere 7-Zip; si no está en la ruta habitual, indicar `--seven-zip`. El script valida el ID y la huella de firma del paquete empaquetado antes de entregarlo, y no sobrescribe un paquete existente. Los directorios de compilación intermedios quedan en la carpeta de salida y no incluyen la clave privada.

La aprobación y la publicación en Connect IQ son siempre pasos separados.
