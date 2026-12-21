# TactikVelo · Sistema visual compartido (v87)

El Planner v81 es la referencia de jerarquía, no una pantalla que haya que copiar literalmente.
- Título de pantalla: Saira condensada 78%, peso 800, 18–24 px.
- Encabezado de bloque: Saira condensada, peso 800, 16–19 px.
- Texto, controles y etiquetas: Inter (14 px cuerpo, 13 px acción, 12 px metadato).
- Magnitudes: JetBrains Mono, cifras tabulares. Escala adaptada a cada rejilla.
- Superficies blancas sobre fondo técnico, filetes de 1 px, radio 2 px, sin sombras.
- La paleta existente conserva su significado y se mantienen los estados activos, avisos y foco.
- El simulador conserva el contenido y diseño del Edge; solo se unifica el marco web. No se toca el firmware Garmin ni sus códigos.

`css/tokens.css` contiene la escala compartida; `css/design-system.css` reúne los adaptadores visuales de los módulos existentes. Las nuevas pantallas deben utilizar esos mismos roles, no declarar otra escala ni fuente. La hoja se carga al final y se incluye en el precache.

Revisión antes de publicar: Inicio, Nueva ruta, Planner y cada detalle, Mis rutas, Race Display/preparación/simulador/móvil, Analytics y Cuenta; tamaños 360, 390, 768 y 1180 px, con títulos largos y estados abiertos/cerrados. Comprobar navegación y foco, ausencia de desbordamiento y avisos legibles; mantener el significado de todos los datos. No cambiar el estado, textos ni cálculos.
