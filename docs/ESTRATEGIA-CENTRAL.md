# Crear estrategia · primera integración del motor central (v92)

Base: v91. El motor usa los roles, la paleta y las tipografías de la guía de interfaz visual 1.1 publicada.

## Comportamiento
- Los tres modos de visualización llaman a una misma revisión de estrategia. La revisión prepara una copia de la ruta para calcular sin guardar ni modificar sus ajustes originales. Usa los escenarios central y conservador, las paradas oficiales/manuales, el modelo de firme y clima existente, y la evaluación de agua del Planner.
- La hora puede quedar fija. Si la salida original tiene conflictos o falta margen, se comparan hasta ocho horas anteriores dentro del mismo día (tres en tracks de más de 12.000 puntos), con pasos de 15 minutos. Nunca se propone una hora pasada. Se elige una alternativa solo si su estado es revisado y se mantiene el recorrido, el modelo de ritmo y las decisiones manuales. En caso contrario se conserva la salida inicial y se muestran los conflictos.
- La simulación vuelve a calcular horarios y recargas hasta comprobar su estabilidad; si no se estabiliza, indica revisión pendiente. Una previsión incompleta o antigua, datos de altitud ausentes o agua pendiente no se anuncian como cálculo revisado. La revisión no garantiza condiciones seguras.
- Guardar requiere un clic explícito y una nueva comprobación de las entradas. Si cambian los datos, se renueva la propuesta. El plan guarda la identidad de la revisión y el estado. Es posible conservar un borrador con avisos. Deshacer restaura la hora y los ajustes de la revisión cuando no hubo otras ediciones manuales. La revisión no altera objetivos personales ni acelera el ritmo.
- Los módulos ya existentes de avisos, inventario, hoja de ruta, FIT y Analytics leen el plan guardado. Los códigos de Garmin mantienen los protocolos actuales. La preparación muestra la revisión si se creó desde ese plan; los controles de diferencias y el FIT vinculado siguen vigentes.
- Se añade un diagnóstico cronológico de calibración con las actividades comparables existentes. Exige tres predicciones posteriores a las tres actividades iniciales para considerar observada una mejora sobre el modelo sin ajuste. No cambia automáticamente el ritmo, el modelo activo ni las referencias congeladas.

## v97 · Datos en carga y avisos
- La revisión espera las consultas activas de fuentes, firme, previsión y altitud relevantes. Al terminar vuelve a calcular; es posible cerrar el diálogo sin cancelar las consultas o revisar una propuesta provisional. Los servicios cercanos no bloquean la revisión.
- La campana muestra el origen y estado de cada consulta; una descarga en curso no equivale a un fallo de servidor. Si faltan datos al terminar, el cálculo sigue marcado para revisión y los déficits y riesgos conocidos se conservan. Se muestran también los motivos de la última revisión mientras correspondan a la ruta y los datos actuales.

## Alcance posterior
Validar con rutas reales los errores de tiempo por firme y parada; comprobar cobertura de previsiones y consistencia de avisos en dispositivos. Mantener el contrato de exportaciones y las referencias históricas. El sistema no garantiza la disponibilidad de fuentes. La validación no presume que una estimación personal de esfuerzo pueda sustituir los límites y decisiones del ciclista.

## v99 · Pacing y diagnóstico independientes (sustituye la espera de v97)
- La acción calcula inmediatamente con los datos disponibles. La revisión de logística, climatología, altitud y firme no es requisito para guardar el pacing. Si falta un horario conservador se conserva el central si es calculable; se muestra la ausencia y el aviso correspondiente.
- Guardar requiere un clic explícito. Se recalcula con los últimos datos recibidos, conservando el horario elegido y las decisiones manuales. Un riesgo crítico sigue siendo crítico: guardar no lo resuelve ni valida la salida.
- La hora original permanece fija por defecto. Se pueden comparar horas anteriores solo al desmarcar esa opción y si hay un margen insuficiente en un límite de paso configurado. No se propone cambiar el horario por la existencia de un aviso de agua. La comparación no cambia el modelo de ritmo ni certifica la logística.
- La revisión de riesgos conserva su propia identidad; el pacing guardado usa otra identidad basada en las decisiones de ruta del usuario. La llegada de datos no implica que el pacing deje de estar guardado, pero sí que la revisión de riesgos puede necesitar actualizarse.

## v101 · Acción principal directa
El toque en Crear/Actualizar estrategia confirma el cálculo y guardado con la hora actual, sin abrir la comparación. Los avisos no bloquean la acción si el horario central es calculable; la campana mantiene los motivos. La comparación voluntaria de horarios queda en Información → Detalles de estrategia, donde solo se aplica otra hora si se acepta explícitamente. Se mantiene la opción de deshacer.

## v106 · Configurar y actualizar la estrategia

**Nueva ruta** conserva los ajustes de partida. En **Vamos a crear tu TactikVelo** el ciclista revisa los datos y elige qué incluir antes de guardar. Para cambiar el plan desde el Planner se puede abrir la configuración con el botón de ajustes junto a la acción principal.

### Cobertura de los datos

La lista de **Datos y buscadores** solo muestra fuentes externas y depende de la modalidad elegida. Lo que configura el ciclista (salida, peso, FTP, vatios, nutrición, paradas) se ve en la propia pestaña. El contador incluye las filas disponibles sobre el total de filas activas. La confianza se calcula aparte con la calidad del firme, la altitud, la previsión, la confirmación del ritmo y las salidas comparables. La ventana **Confianza** indica qué aporta cada dato y qué falta para subir de nivel.

| Estado | Consecuencia |
|---|---|
| Disponible | El dato está listo. En una consulta de fuentes, el resultado no confirma el caudal. |
| Buscando | La consulta sigue en curso. El ciclista puede continuar con los datos actuales. |
| Parcial | Falta cobertura o confirmación. El detalle identifica qué se ha podido utilizar. |
| Sin datos | La consulta no aporta datos utilizables. El detalle indica el motivo o la estimación empleada. |
| Desactivado | El ciclista ha excluido la consulta. La fila queda fuera del contador. |
| No se usa | El motor o los ajustes elegidos no necesitan ese dato. La fila queda fuera del contador y explica por qué. |

El porcentaje de firme corresponde a la distancia identificada por OpenStreetMap. Los tramos solapados solo cuentan una vez. Elegir asfalto, pista o sendero a mano completa los huecos sin modificar los tramos identificados ni aumentar el porcentaje atribuido a OpenStreetMap.

### Referencia y actualización

- **Elegir motor** recomienda uno según la bici, el terreno y las salidas incluidas, y compara los demás con el que usa el plan. La recomendación no cambia el motor. El criterio y los errores medidos están en las [notas de la v149](NOTAS.md).
- **Central** aplica el ritmo elegido. **Conservador** añade margen. **Motor GPT-6.3 Astra** revisa los tramos y el viento lateral en asfalto. **Motor Opus 5.6** sirve para carretera, gravel y MTB, y añade inercia, frenadas y estado de las pistas. La referencia elegida se usa en la portada y al compartir. El cálculo de autonomía conserva el margen prudente.
- Si llega información de firme después de guardar, el Planner compara el horario actual y el nuevo. Solo se aplica el cambio si el ciclista acepta la actualización. Mantener el horario actual conserva el plan. La actualización respeta los vatios manuales. En la configuración, el firme aceptado se guarda con la estrategia y se descarta al cancelar.
- Si se definen tomas por kilómetro, los puntos deben ser crecientes y estar dentro del recorrido. Los alimentos existentes se conservan en orden. Las tomas añadidas se completan en el Planner. Volver al reparto automático desde un horario personalizado requiere confirmar su sustitución.
- Los ajustes de bici y ciclista de este paso afectan a la ruta. El garaje y el perfil habitual se conservan.
