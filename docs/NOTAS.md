# Notas de TactikVelo

App web estática (sin servidor) para planificar rutas en bici. Es un proyecto propio, aparte de cualquier otra app.

## v210 · Perfil en color en la chuleta de tubo

Las imágenes de tubo y de ruta comparten perfil, horas de paso, kilómetros, altitud y puertos en color. Los tramos rojos indican muros. Los puntos de comida y agua van a distinta altura para distinguirlos cuando coinciden.

Debajo del perfil, la imagen de tubo muestra solo comida y bebida por kilómetro y hora. Incluye los recordatorios de bebida activados, las recargas y los bidones que se recogen. Las tiras para imprimir a 35 mm conservan su formato.

## v209 · Muros y grandes puertos en el perfil del Planner

- Las etiquetas de muro mantienen la selección de los tres más relevantes y llevan una guía discontinua hasta su kilómetro sobre el relieve, también en los extremos del perfil.
- El área en lima comprende todos los puertos completos de 1.ª categoría y especial (HC), calculados con el criterio de Ruta. Se distinguen las categorías en la leyenda. El resto del relieve permanece neutro.
- El viento de cara conserva su contorno rojo por encima de los muros y los puertos. No se modifican los cálculos del motor, Garmin ni el resto de perfiles.

## v208 · Race Display en Compartir

En Inicio, Planner y Mis rutas, «Race Display» ocupa la primera fila de «Llevar y compartir». Abre directamente «Plan y pantalla». Puedes cambiar el diseño y los campos antes de pulsar «Enviar a Garmin». El acceso a Race Display de la portada conserva el editor.

Debajo tienes «Trayecto FIT o GPX» y «Códigos manuales». La referencia TV del plan preparado y los avisos de cambios se ven con los códigos plegados.

## v207 · Mapa + XCM a media pantalla

En Race Display, abre Mapa + XCM para elegir dos datos bajo el mapa. De inicio se muestran potencia de 3 segundos y trabajo acumulado en kJ. Puedes ver el resultado en el simulador. La pantalla principal y la banda de tres datos mantienen sus propios ajustes.

En el Edge, coloca el campo TactikVelo a lo ancho de la mitad inferior de la página de mapa. Desde la v70, el campo detecta el tamaño y usa los ajustes de Connect IQ. Para que el plan indique qué dos datos mostrar, activa «Enviar los dos campos con el plan» y usa la v71 o posterior. Al editar uno de los dos campos se activa el envío. Desmarca la opción para mantener el formato anterior.

El perfil se desplaza al avanzar. La estrella indica la posición prevista y el punto verde, la tuya. GEL y BEBIDA cuentan los avisos del plan que ya has alcanzado. El consumo real queda a tu criterio.

## v206 · Un solo menú para compartir

Inicio, los dos botones de Compartir del Planner y Mis rutas abren «Llevar y compartir» con los mismos grupos y acciones. Comprueba el nombre y la salida junto al trazado. El Planner usa la estrategia en curso. Inicio y Mis rutas usan el plan de la tarjeta elegida.

Los códigos Garmin solo se preparan bajo petición. Si el plan ha cambiado, la ventana avisa antes de copiar la preparación guardada. «Trayecto FIT o GPX» abre las dos opciones. Los botones de WhatsApp distinguen la imagen del texto y el enlace tiene acciones separadas para compartirlo y copiarlo.

## v205 · Reparto del esfuerzo en carreras por etapas

En Mis rutas → Varios días → Carrera por etapas, abre «Reparto del esfuerzo» para comparar dos o más etapas. Pulsa una fila para entrar en Ritmo. Al volver al grupo, se vuelve a leer la estrategia de cada recorrido. Consultar el reparto conserva todos los planes y los códigos Garmin.

- Con una etapa objetivo, se revisan las jornadas consecutivas que la preceden. Se destaca la que suma más kJ. En caso de empate, se prefiere la que deja menos tiempo antes de la siguiente salida. También se revisan la jornada inmediatamente anterior y las que igualan o superan la intensidad relativa del objetivo, calculada con la NP prevista y el FTP confirmado de cada plan.
- Sin objetivo, se compara el trabajo conjunto de las parejas consecutivas. A igualdad de kJ se destaca la de menor intervalo. La propuesta se refiere al ritmo de la primera de las dos.
- Un intervalo de al menos 24 h entre llegada y salida abre otro bloque. Es un criterio de calendario. El total de carrera incluye todos los días y los kJ no indican recuperación fisiológica.
- En Competición se puede comparar con Tempo. Los vatios de subida usan las referencias del Planner solo con FTP confirmado y sin ajustes manuales. Las demás intensidades y las subidas personalizadas se revisan en su propio editor, sin aplicar cambios automáticos.
- Si faltan planes, hay conflictos de horario o faltan datos, el panel permite revisar la etapa correspondiente. Los borradores posteriores al objetivo no impiden preparar los días anteriores. Las salidas de varios días en Z2 conservan su vista.

Pruebas con `node --test tests/varios-dias.test.mjs` y `node tests/varios-dias.browser.mjs`.

## v204 · Una sola configuración para Race Display

- Preparar Race Display abre directamente la selección entre Race Original y Race XCM. Se pueden personalizar los datos de las dos pantallas, de Subida y de la banda del mapa.
- Las estrategias guardadas se abren con sus campos y preferencias. Si faltan campos, se completan para la v66. El código de pantalla también se actualiza al copiar desde Mis rutas, manteniendo el plan y el trayecto FIT.
- El simulador y la guía de envío utilizan la misma configuración que el editor.

## v202 · Race Display 66 en el Edge 850

- En Preparar Race Display, elige la versión del campo instalado. La opción de compatibilidad mantiene los planes anteriores. La v66 añade campos por pantalla y conserva la selección al guardar cada estrategia.
- En el perfil, el círculo lima es el ciclista. La flecha azul sigue la estrategia. Cuando coinciden se ve un aro azul. Subida mantiene el desfase general y calcula el parcial desde el pie, con NP desde la primera ventana completa de 30 segundos.
- Race XCM muestra potencia y trabajo acumulado de forma predeterminada. El FIT y el mapa nativo de Garmin se gestionan por separado. El campo muestra maniobras identificadas del trayecto activo.
- En un desvío confirmado, el aviso de navegación tiene prioridad. El tiempo real sigue contando. El perfil permite abrir la lista de tomas.

## v201 · Resumen del Planner

- Salida, duración, llegada y potencia normalizada se leen sobre el perfil y abren su detalle. El botón de ajustes muestra el modo actual. En «Modificar estrategia» se puede elegir Sencilla, Rápida o Completa.
- El trazo rojo indica viento de cara. Las marcas negras bajo la curva y los porcentajes identifican los muros. Los tramos sin previsión quedan sin resaltar. Desliza sobre la curva para consultar el kilómetro, la pendiente, el viento y la hora de paso.
- «Avisos» y «Tus cambios» comparten espacio debajo del perfil. El historial conserva las modificaciones y el acceso a su detalle. El resumen de Tiempo incluye el ocaso y Avituallamientos muestra los hidratos de los bidones de salida.
- Los datos de la ruta, las etapas, los cálculos del Brífing y la conexión con Garmin conservan su funcionamiento.

## v200 · Consumo de los bidones en el Brífing

- El perfil marca cada cuarto o medio bidón previsto según la fracción elegida. La numeración sigue el orden de uso y vuelve a contar las fracciones con cada carga. Los avisos en marcha conservan el filtro de terreno, paradas y comida.
- Al tocar una fracción se ve el bidón y el volumen acumulado en la ruta. Al deslizar se puede consultar el consumo previsto entre marcas. En meta se indican el último tramo parcial y los sobrantes. Sin recordatorios se conserva el balance sin añadir marcas.
- La demanda y el saldo se muestran al mililitro. Si la necesidad estimada supera lo que se puede beber con el plan, se distingue del consumo previsto. Las alertas de falta de agua siguen usando la simulación original.

## v198 · Carreras por etapas y salidas de varios días

- En Mis rutas → Varios días se puede crear una carrera por etapas o una salida de varios días. Cada grupo reúne los recorridos de una edición concreta. Se pueden elegir rutas guardadas o importar varios GPX y FIT juntos, ordenar las etapas y marcar una como objetivo.
- Los archivos nuevos parten de MTB en competición o de una salida en Z2 según el tipo de grupo. Se propone un día por recorrido a partir del inicio elegido. Las rutas que ya estaban guardadas conservan su fecha y su estrategia.
- Abre cada etapa para preparar su estrategia y ajustar el ritmo, la fecha y el recorrido. Desde el Planner o el Brífing puedes volver al grupo. El resumen compara distancia, desnivel, tiempo, potencia normalizada (NP) y trabajo previsto. El tiempo total suma las etapas sin las noches. Se indican los huecos entre etapas y los horarios que se solapan.
- La etapa objetivo es una elección del ciclista. La marca «Más kJ» identifica la de mayor trabajo previsto cuando hay datos de todas. Ninguna cambia la potencia automáticamente. Los kJ previos son trabajo acumulado, sin estimar fatiga ni recuperación.
- El grupo se guarda en este navegador y se incluye en la copia JSON. Desagrupar mantiene las rutas y sus planes. Cada estrategia conserva su propio envío a Garmin.

## v197 · Tomas y balance de hidratos en el Brífing

- Beber indica el volumen y la mezcla de cada grupo de bidones. Comer mantiene el objetivo por hora entre comida y bebida. El objetivo total usa la duración empleada para preparar el inventario, incluido el margen si se aplica.
- Al salir suma los bidones llenos, el maillot y los sobres de recarga. Recoges cuenta los bidones que te entregan, los hidratos que aporta la mezcla del puesto y la comida que te dan. Los sobres que ya llevas cuentan solo en la salida. Consumo total incluye las tomas de los puestos y solo la parte de los bidones que está previsto beber.
- El perfil sitúa las tomas, los avisos de bebida activados, las paradas, los rellenos y las recogidas. Se conserva la banda de viento. Al tocar una marca se lee el detalle. El listado conserva cada km y hora aunque se agrupen símbolos. En Solo puestos se muestra el objetivo y en una ruta sin nutrición se omiten los totales.
- El detalle de bebida usa la misma simulación de Bidones. Si cambia la mezcla, indica cuánto queda antes del cambio. Si se mantiene, muestra cuánto falta para completar el bidón. El cálculo de los ritmos y los tiempos de parada se conserva.

## v196 · Paradas a elección del ciclista

- Los planes nuevos empiezan con 0 min de parada. En Planner → Ruta → Paradas, «Editar» abre los avituallamientos y permite asignar de 0 a 180 min a cada punto. Marcar agua o comida conserva esos minutos. Al asignar tiempo a una recarga, se fija ese punto en la ruta.
- En MTB, «A rodar» y «A ritmo» ofrecen una estimación opcional. Se añade solo al pulsar «Añadir … min» y se puede quitar sin perder las paradas manuales. Por ejemplo, si la propuesta son 17 min y ya has fijado 5, el botón ofrece añadir 12. También se puede entrar desde el resumen de tiempos del Planner.
- La elección se guarda para ese plan. Al cambiar de objetivo, importar otro recorrido o repetir la salida, la estimación vuelve a estar desactivada. No cambian los motores de marcha ni las referencias que ya se enviaron a Garmin.
- Al abrir planes anteriores, se conservan los minutos guardados en cada punto. Los antiguos ajustes generales de fábrica de 5 min por recarga y 10 min por parada nueva vuelven a cero porque las versiones anteriores guardaban esos valores sin distinguir si los había elegido el ciclista. Se conservan los demás valores personalizados.

## v195 · Nombres de los avituallamientos y horarios del Brífing

- Al importar un GPX, el Brífing conserva el nombre de cada puesto. Si dos nombres empiezan igual, el detalle permite distinguirlos. Las ediciones manuales tienen prioridad. Garmin mantiene su etiqueta de hasta 15 caracteres. Los planes antiguos conservan el nombre guardado.
- Las horas de paso indican el cambio de día con +1, +2 y así sucesivamente. La lista horaria recoge cada ocaso durante el recorrido, incluso durante una parada.
- Cuando la previsión cubre solo parte de la ruta, se indica la cobertura parcial. El viento de cara se calcula sobre los tramos con datos. El perfil y la lista horaria incluyen las faltas de agua que calcula Bidones según el clima.

## v194 · Gravel y ultradistancia

El Brífing se adapta al recorrido que se acaba de planificar. El perfil Gravel destaca la mayor distancia continua de pista o sendero clasificada en el mapa. Los huecos en la cobertura separan tramos. La estimación que el motor utiliza para los kilómetros desconocidos queda fuera del recuento.

Desde ocho horas de duración prevista por el Planner se activa la lectura de ultradistancia en cualquier bicicleta. Es un criterio de presentación provisional. La tarjeta prioriza el primer tramo con un problema de autonomía o que depende de una recarga pendiente de confirmar. En el resto muestra el tramo de mayor duración entre suministros previstos. En Sencilla se utilizan las paradas programadas y se omiten los litros. Los avisos siguen siendo informativos.

Cada hora de paso incluye las pausas anteriores y suma un día al cruzar la medianoche. Las horas sin luz solar usan las estimaciones del recorrido para cada jornada, incluidas las paradas. El calendario, el clima, los cortes y los cálculos de bebida conservan sus referencias originales. La cantidad por tramo es una estimación de consumo hasta el punto indicado, no el volumen que hay que recoger allí. Una fuente del mapa solo interviene si figura en el plan.

Los intervalos de noche se recortan en cada amanecer y ocaso de la ruta. Los totales de bebida se reparten por diferencias de consumo acumulado para que no se sumen máximos de dos escenarios distintos.

Pruebas con `node --test tests/gravel-ultra.test.mjs` y `node tests/gravel-ultra.browser.mjs`.

## v193 · Astra MTB en competición

- En las bajadas sostenidas con pocos giros y sin información del firme, Astra MTB aplica al ritmo de competición el mismo ajuste que ya usaba en Z2. Funciona al elegir la intensidad directamente o desde «A competir».
- Se conservan los límites de velocidad, frenada y paso por curva. El ajuste se desactiva si hay datos del firme, una indicación de sendero, un estilo de bajada, esfuerzos fijados, objetivos de competición contradictorios o señal insuficiente.
- No cambia el cálculo de los demás motores ni la calibración de Analytics.

## v192 · Referencia de Garmin en Inicio

- La última ruta muestra la referencia corta de su preparación de Garmin junto al estado de la salida. Se actualiza al preparar los códigos desde Compartir, incluso antes de volver al Planner.
- Si el horario, la revisión de la estrategia, el sentido o la referencia ya difieren, se conserva el código guardado y se indica «El plan ha cambiado». La tarjeta no confirma la recepción en el Edge.
- Abrir Inicio solo consulta la preparación local de esa ruta. Sin una pareja de plan y pantalla válida, la referencia se omite.

## v191 · Planner, Compartir desde Inicio e hidratos por hora en el Brífing

- «Mis estrategias» se abre desde la cabecera de la ruta. El nombre de la estrategia aparece si se ha personalizado o si hay otras versiones guardadas.
- El perfil queda a la vista. Los tiempos, la potencia y los datos de alimentación de cada modalidad pasan al interior de «¿Por qué este plan?», plegado al entrar.
- El icono de ajustes junto al rayo vuelve a abrir la estrategia. Para consultar el Brífing se usa la barra inferior. Para preparar el Garmin se entra desde Compartir. Se elimina la fila que repetía esos accesos.
- «Nueva ruta · GPX / FIT» permanece en lima con o sin plan. En la tarjeta de la última ruta preparada, «Compartir» abre «Llevar y compartir» para esa ruta en cualquier fecha. Al cerrar se vuelve a Inicio.
- «Comer» muestra el objetivo de hidratos en g/h que aplica la estrategia entre comida y bebida. Debajo se conservan los gramos y las unidades del maillot, o el total previsto en los puestos oficiales.
- Editar, Brífing y En ruta conservan su posición. La comparación sigue disponible en Analytics y en el menú de cada plan en Mis rutas.

## v190 · Táctica XCM por etapa

En Nueva ruta, carga el GPX o FIT de la etapa, elige MTB y «A competir» o intensidad «Competición». Crea la estrategia y abre Brífing en la barra inferior. La lectura XCM funciona también con vatios personalizados si has elegido «A competir».

- Cada archivo se importa como ruta independiente. Si hay otro con el mismo nombre, se comparan las coordenadas ordenadas y las cotas del último track guardado. El aviso distingue un cambio de muestras de uno de altitud. Un cambio de muestreo no demuestra un desvío ni identifica la versión oficial.
- El GPX aporta los puntos que reconoce el lector de avituallamientos. El FIT aporta el trazado. Revisa los puestos y los cortes publicados para ese día. «Repetir otro día» mantiene el recorrido y las paradas de origen, por lo que conviene usar «Nueva ruta» para una etapa distinta.
- La subida clave es la de mayor trabajo mecánico estimado entre las detectadas, con independencia del filtro de la lista de puertos. Si no hay subidas se comparan los muros disponibles. Sin curva de trabajo se usa el desnivel. Sin altitud se indica la carencia. La selección no predice dónde se decidirá la carrera.
- Los kJ se leen del motor activo y los tres parciales suman el total redondeado del Brífing. Los horarios de paso incluyen las pausas anteriores. La duración de la subida y la potencia media se calculan en marcha. Los cortes usan el horario de Objetivos, conservador en automático.
- La fila plegable prioriza el último puesto hasta el pie del tramo clave y el límite con menor margen. Si consta en el mapa, añade el primer paso del mayor grado técnico registrado en el sentido de marcha. Las fuentes y otros servicios del mapa se consultan en su apartado habitual.
- Se recalcula al abrir el Brífing con los datos activos, sin guardar una segunda táctica. Se conservan la navegación, los motores y los códigos Garmin.

Pruebas específicas con `node --test tests/xcm-stage.test.mjs`, `node tests/xcm-stage.browser.mjs` y `node tests/xcm-import.browser.mjs`.

## v187 · Enviar a Garmin con Race Display v64

- En Llevar al Garmin se puede vincular el campo y enviar el plan con su pantalla. Es independiente de la sincronización de la biblioteca. Solo se envían TV1 y TD1 o TD2 al pulsar el botón.
- El aviso de descarga se confirma cuando el campo guarda la pareja en memoria y la vuelve a leer. Una pantalla modificada requiere un nuevo envío aunque el ID del plan coincida. El trayecto FIT conserva la descarga y el reparto de avisos de v63.
- La v63 y la v64 sin vínculo conservan la opción de copia manual. Consulta [instalación y prueba con el Edge 850](GARMIN-SYNC.md).

## v185 · Senderos cortos y viento en Astra MTB

- En un cambio de camino, Astra MTB usa el detalle del firme de OpenStreetMap muestreado cada 25 m. La muestra general de 50 m podía sustituir un paso de roca o un grado técnico por el de la vía contigua. En los mapas actuales un sendero sin grado se muestra como estimado. Los mapas antiguos conservan la información general disponible.
- La dificultad elegida a mano conserva la prioridad. La de subida se usa en su sentido. El material solo modifica la rodadura cuando no hay un grado aplicable.
- El viento se calcula con la hora de paso, incluidas las paradas. Astra MTB descarta las horas sin previsión y los huecos entre datos horarios. El abrigo se calcula sobre los metros de bosque con viento de cara o de cola y previsión actualizada. «Datos y buscadores» distingue el bosque cartografiado de la parte donde se aplicó el ajuste.
- Se mantiene la hipótesis del 10 % de reducción del viento en bosque. La humedad sigue siendo informativa. Los demás motores conservan su cálculo.

## v184 · Crear y consultar una estrategia

- Nueva ruta reúne el tipo de bici, la hora y la intensidad. Los datos del ciclista y el garaje siguen disponibles. Se puede continuar con valores estimados.
- En la creación se explica qué incluye cada modalidad. Sencilla y Automática siguen seleccionadas para una ruta nueva. Los datos incompletos muestran su proporción y el aviso permite revisarlos.
- Al confirmar, el Planner muestra la duración, la llegada y la potencia sobre el perfil interactivo. Rápida añade bebida e hidratos. Completa muestra también los puntos de recarga previstos. Un punto puede requerir confirmación. Los avisos siguen accesibles desde la campana.
- La llegada y el lector de horas del perfil siguen el horario elegido. En Automático se muestra la llegada con margen solo si es posterior. Bebida e hidratos usan la planificación de avituallamiento del Brífing. En el modo de puestos oficiales se indica el objetivo de hidratos. El consumo previsto y la carga de salida son cantidades distintas.
- Modificar abre la estrategia existente. Brífing conserva el punto de regreso. Llevar al Garmin abre la preparación de los códigos y del FIT. El desplegable «¿Por qué este plan?» muestra la selección del motor, los datos de ritmo, la disponibilidad de la previsión y el cálculo de las recargas. Las salidas anteriores solo se citan si justifican la recomendación automática.
- Inicio sugiere Editar, Brífing, En ruta o Comparar salida según las fechas del plan. La hora prevista no registra la actividad como terminada. Al recuperar una ruta sin red se cargan las fuentes guardadas antes del primer cálculo de las paradas automáticas.

### Preparar el Garmin con Race Display v63

- El Planner prepara únicamente Race Display v63. Si la ruta tiene altimetría genera TD2 y, si falta, TD1. En Mis rutas se puede preparar una ruta anterior con su estrategia actual. Abrir la lista conserva los datos y evita copiar un código antiguo.
- En Compartir se copian TV1 y un único TD. El botón Descargar FIT entrega el trayecto de esa misma revisión. El nombre del trayecto empieza por TV y el identificador de tres caracteres del plan. El archivo, los códigos y los avisos se guardan juntos. El GPX y el FIT independiente conservan sus propios puntos.
- En v63 el FIT avisa por defecto. Si se elige Race Display, solo se retiran del FIT vinculado las tomas que puede avisar el campo. Los puntos de agua, recargas, giros y avituallamientos siguen en el trayecto según las casillas del Planner. Las tomas siguen por distancia, como en v144. Para cambiar el reparto hay que volver a enviar la pantalla y el FIT.
- Subida automática está activa de inicio y al restablecer un perfil. En Personalizar → Subida se puede desactivar. El resumen del TD confirma los intervalos enviados y los kilómetros de avituallamiento. Para el aviso flotante en actividad real, activa TactikVelo en Alertas → Connect IQ del perfil del Edge.
- El bloque J de TD1/TD2 transmite quién avisa y el rango de elevación en metros. Las marcas U son los avituallamientos del Planner. El perfil admite hasta 192 muestras y el bloque N indica producto y gramos por toma. Si no caben todos los avisos o una toma quedaría fuera del FIT a cargo de los avisos, se indica cómo corregirlo.
- Las cuatro casillas de Race se cambian en Connect IQ. El simulador refleja la disposición inicial del Edge 850. La NP de tramo queda bajo Plan tramo. La vista web permite probar el desvío, el retorno, las subidas y las distancias a los puestos con datos simulados.

## v183 · Relieve de Astra MTB y viento local de Astra

- «Datos y buscadores» muestra la longitud de sendero y, con Astra MTB, en qué parte se aplicó una dificultad del mapa. Indica por separado los metros de subida con grado específico y los que usan el material para estimar la rodadura. Un material conocido no determina la dificultad. La elección manual tiene prioridad.
- Cuando se elige la altitud del terreno y se obtiene el IGN de 5 m, Astra MTB conserva las cotas intermedias aunque el GPX tenga pocos puntos. Solo se añade a la ruta el perfil de elevación en decímetros. Se comprueba su correspondencia con el recorrido y se admite invertir o recortar la ruta. Los planes antiguos mantienen su altitud hasta que se actualice el terreno.
- En zonas de sube y baja, Astra MTB acorta el suavizado si hay al menos tres rampas breves de signo alterno y suficientes cotas coherentes. Las laderas largas, los huecos de altitud y los picos aislados conservan el filtro habitual. La detección es aproximada y no corrige todas las rampas.
- Astra de carretera y gravel calcula el viento según el rumbo de cada tramo. Corta el cálculo en los límites del mapa y de las muestras meteorológicas para excluir los metros sin datos. El horario compartido y los demás motores mantienen su comportamiento. El límite de personalización de Analytics sigue siendo del ±10 %.
- Las pruebas usan recorridos sintéticos. La consulta del bosque y del terreno no requiere nuevas peticiones para esta versión. Los datos del suelo siguen siendo informativos.

## v182 · Bosque, viento y humedad del suelo

- «Datos y buscadores» separa el mapa de bosque y la humedad como datos complementarios. El porcentaje de mapa se refiere a toda la ruta. El de humedad se refiere solo a las pistas y senderos identificados o indicados por el ciclista. Ninguno bloquea el plan ni cambia el contador de fuentes principales.
- En «Tiempo → Horas» se puede saltar al punto con mayor humedad estimada. Open-Meteo da una fracción volumétrica de agua en el primer centímetro de suelo. Se indica posible barro desde un 30 % y al menos 1 mm en las seis horas completas anteriores, salvo indicios de hielo o nieve. Es una heurística informativa, sin penalización de tiempo ni aprendizaje automático.
- El mapa usa la capa de bosque de OpenStreetMap distribuida por [VersaTiles](https://versatiles.org/) en el [formato Shortbread](https://shortbread-tiles.org/schema/1.0/). Solo se consulta con el firme y la previsión activos. El muestreo se hace cada 50 m en cuadros del nivel 11, hasta 16 por recorrido. Se conservan intervalos por ruta y sentido. Los huecos quedan sin clasificar.
- El abrigo es exclusivo de GPT 6.3 Astra y GPT 6.3 Astra Mountain Bike. El viento estimado a la altura de la bici se multiplica por 0,90 en bosque cartografiado. Astra calcula la diferencia sobre el horario central sin modificarlo, en asfalto y en pistas con datos fiables. Solo en asfalto se contempla la resistencia lateral. Astra Mountain Bike aplica el factor en su propia simulación. Para los demás motores el bosque es informativo. No hay un descuento directo de tiempo. Se conservan las rachas, los avisos y el límite independiente de aprendizaje de Analytics. Falta validar el factor con salidas reales.
- Si el mapa llega al confirmar una estrategia y modifica el abrigo estimado, se puede comparar y aceptar el cambio. La consulta opcional respeta el horario confirmado.
- El garaje conserva lo que se escribe en peso o FTP al marcar si se aplicará a la ruta.

## v180 · Recomendación y comparación de motores

- En «Elegir motor», la primera vista explica la recomendación y muestra duración, llegada, kJ y NP disponibles. «Comparar motores» abre los demás horarios de esa bicicleta. El acceso desde Análisis abre la comparación directamente. La selección manual prevalece sobre la recomendación.
- El margen conservador se puede aplicar sobre cualquier motor o sobre Automático. El tiempo de marcha aumenta con el factor existente de la ruta. Se mantienen los minutos de cada parada. Las estrategias con margen conservan el identificador de horario `slow` para el Garmin y guardan el motor elegido en `exp.marginBase`. Las anteriores sin esa propiedad siguen al automático. En Tiempo puede consultarse el escenario conservador.
- Al guardar una referencia de Analytics o preparar una para Garmin, FIT o GPX con horas, se conservan también los tiempos en marcha de los motores compatibles. Cada alternativa añade solo tiempos por segmento, sin duplicar la geometría. Se admite la restauración de planes anteriores. Las referencias reconstruidas quedan fuera de la comparación.
- Al importar una actividad con esas previsiones, el Balance presenta el error absoluto porcentual de cada motor y el desfase firmado respecto al tiempo de marcha real. Se recortan todos los horarios a los mismos intervalos fiables. Las paradas, los huecos y los desvíos no suman. La potencia se contrasta con la referencia en los intervalos con señal y se muestra su cobertura. No se modifican las predicciones con los vatios posteriores.
- El informe se puede consultar sin incluir la actividad en Calibrar. Para personalizar la recomendación se exige una salida incluida, individual, sin duplicar y con referencia previa, como mínimo 2 km, 10 minutos en movimiento y el 50 % de la distancia en común fiable. Con al menos un 70 % de cobertura de potencia y un objetivo disponible, una diferencia de más del 20 % de potencia media deja la salida solo para consulta.
- Se emparejan los resultados por tipo de recorrido. Carretera y gravel tienen sus propios historiales. En MTB se distinguen rutas con poco sendero, mixtas y técnicas por senderos confirmados marcados como difíciles, curvas enlazadas o muros cortos repartidos. Con pocas señales se mantiene la recomendación general. Para cambiarla se necesitan cinco salidas anteriores comparables de todos los motores y una ventaja de al menos un punto porcentual de error medio frente al segundo. Si otro motor supera así al MTB original, se conserva como histórico en la comparación completa y en las estrategias que lo usaban. Estos umbrales son criterios iniciales, pendientes de validación en campo.

### Límite del aprendizaje personal
- Las mediciones reales y los informes guardados conservan todos sus valores. Al calcular una estrategia, los ajustes de Analytics tienen un margen compartido de ±10 % del tiempo en marcha y de los kJ de ese mismo motor sin aprendizaje. Se compara con la misma bicicleta, ruta, potencia configurada y condiciones de cálculo. Cambiar de motor o de ritmo puede dar una diferencia mayor. Las paradas y el margen conservador se tratan por separado.
- La calibración general y la del firme se combinan antes de limitar su efecto. Los motores que parten de un horario ya corregido conservan la referencia sin aprendizaje para evitar volver a aplicar el 10 %. El factor de kJ adicional solo aprovecha el margen que deja la personalización de marcha y esfuerzo. La potencia introducida a mano permanece intacta. Las comprobaciones de precisión respetan los mismos topes.
- Esta versión sustituye los márgenes de calibración descritos en notas anteriores. Los cocientes observados siguen disponibles para analizar errores de cualquier magnitud.

## v179 · Una sola opción Astra por bicicleta

- En MTB, «GPT 6.3 Astra Mountain Bike» ocupa el lugar del motor Astra anterior. Carretera y gravel conservan «Motor GPT-6.3 Astra». `selectableEngines` define las opciones de configuración, elección rápida, tiempo, referencia de Analytics y recomendaciones. Central sigue como base de cálculo y respaldo interno.
- Al recalcular una estrategia editable, el motor y la referencia de exportación se adaptan por separado a la bicicleta. Una referencia alternativa sigue siendo independiente. El modo de consulta y los planes congelados conservan su cálculo original. Las claves `precision` y `astra` permiten distinguirlos en el historial.
- El mapa de precisión y la validación del ajuste general siguen disponibles. En MTB, Analytics identifica esa validación por su función para distinguirla del cálculo de tiempo del nuevo Astra.

### GPT 6.3 Astra Mountain Bike

- Se elige a mano en una estrategia MTB con la clave `astra`. Se mantienen la recomendación automática, el motor general `precision` y las estrategias guardadas. Se puede seleccionar para calcular o como referencia.
- `astra-engine.js` remuestrea la ruta cada 8 m aproximadamente, hasta 80 000 celdas, y añade cortes en las paradas, los cambios de firme y los esfuerzos manuales. Suaviza la pendiente en dos escalas y mide tanto la curva inmediata como los giros enlazados. Cuando falta el mapa, el relieve y los giros modulan el tiempo y los metros quedan sin clasificar.
- Primero propaga hacia atrás los límites de velocidad por frenada. Después resuelve el balance de trabajo de cada celda con inercia, tracción, rodadura, viento y pérdidas entre obstáculos. Los muros cortos consumen una reserva de esfuerzo que se recupera progresivamente. Los vatios manuales y los de las subidas elegidas limitan la potencia. Las paradas cuentan para la hora de paso y el descanso.
- El horario conserva tiempo y trabajo al volver a los puntos del GPX. El Planner aplica su factor de gasto una sola vez. La estimación distingue los minutos de sendero y la parte técnica. El selector de dificultad solo afecta a los senderos identificados.
- Motor experimental. Sus coeficientes y margen son orientativos. La simulación se puede comprobar con `node --test tests/astra-engine.test.mjs`. En cualquier comparación hay que separar los recorridos usados para ajustar de los reservados, descontar las pausas y medir el error por tramos además del total.
## v178 · Navegabilidad y comparación

- Inicio permite editar el último plan, consultar el Brífing, abrir En ruta con el GPS apagado y comparar la salida. Race Display identifica la ruta si hay otra fijada.
- La llegada prevista se calcula con el mismo motor en Inicio, Planner, Brífing y En ruta. En Automático se enseña también el margen si añade tiempo. Se conserva la reserva para calcular las provisiones. El resumen separa marcha, paradas, recargas y pausas estimadas.
- En ruta cierra primero la capa visible al volver atrás y pide confirmar la salida si el GPS está activo. El buscador reconoce GPS, Garmin y «subir mi salida».
- Mis rutas respeta la fecha guardada. Repetir otro día pide fecha y crea una copia independiente, sin arrastrar horas de corte, exportaciones ni el historial del original.
- La comparación usa la referencia guardada al crear la estrategia. Cuando falta, la app identifica el cálculo reconstruido. Analytics permite escoger otra estrategia.

## v175: factor de gasto personal (kJ)
- `energyFactor` (motion-learning.js): kJ medidos / previstos en las últimas 12 salidas incluidas con potenciómetro, separando competición. Mínimo 3, tope 0,85–1,2; con vatios a mano no se aplica. Desde v176 solo en bici de montaña: en 12 salidas de carretera no mejoraba (error en kJ 3,5 → 3,9 %).
- Se marca en `seg.energy`: solo cambian kJ (carga, curva de trabajo, avisos por kJ, Race Display). Ni horas ni vatios. El plan guardado conserva su `energy`.
- Medido con un ciclista (76 salidas, solo con las anteriores): error típico en kJ de 6,1 a 4,4 %.

## v174: motor «MTB 2.0 Opus»
- Se elige a mano en bici de montaña. No es el recomendado ni el de Automático.
- `mtb2-engine.js`: corrige el Opus 5.6 cada 200 m con árboles de decisión (`mtb2-model.js`, generado; no se edita) y promedia con el Motor MTB. La corrección se calcula con el ritmo de referencia (Z2, o Competición) y se aplica sobre el ritmo del plan.
- Entrenado con 86 salidas de un ciclista. Prediciendo cada una solo con las anteriores (72), sin sus vatios: error típico 4,5 % (Opus 5.6: 5,5; Motor MTB: 4,8) y 80 % dentro del 8,6 %, que es su margen. Con Tempo o Sweet spot no está medido.
- No usa el ajuste personal de las salidas importadas: corregiría dos veces.
- Cambiar rasgos o su orden invalida el modelo: hay que volver a entrenar.

## v173: «A competir» ya no marca bajadas rápidas
- Con 50 salidas de montaña de un ciclista, sin usar sus vatios: en las 13 competiciones el error típico de Opus sube de 3,9 a 4,7 % con «Rápido». En las otras 37, «Prudente» lo baja de 6,3 a 5,7 % y se mantiene.
- Compitiendo se baja un 10 % más deprisa en pista y asfalto, pero un 3 % más despacio en sendero; el ajuste «en tierra» no distingue.

## v172: el foco vuelve al botón que abrió la ventana
- Al redibujarse el Planner, el foco saltaba al primer botón con el mismo `data-pv` (la llegada en vez del título). Ahora se restaura el mismo de la lista. Era el fallo intermitente de `work-app.browser.mjs`.

## v171: cuándo usar cada opción de «¿Cómo vas?»
- Cada opción de compañía (`COMPANY.when`) explica debajo cuándo usarla. No cambia el cálculo.
- Comprobado con 14 salidas de carretera y sus vatios reales (Road 2.0): «Solo» acierta en entrenos (1,1 %) y grupetas (2,5 %). En la Quebrantahuesos 2023, «Pelotón» deja la hora un 2,8 % lenta y «Solo» un 9,3 %; en la Montsec-Montsec 2022, con el grupo roto, acierta «Solo». Son dos marchas: falta confirmarlo.

## v170 · «¿A qué vas?» en bici de montaña

- En Nueva ruta («Cómo la haces») y en Ritmo: A rodar, A ritmo o A competir. `applyGoal` (`logic.js`) rellena intensidad (Z2, Tempo, Competición), bajadas en tierra, fatiga y paradas (`pace.goal`); no pisa lo cambiado a mano (`pace.goalFill`).
- Las paradas (7, 3,5 y 0 min por hora de marcha) se suman a la llegada, descontando las del plan. Solo lo de «a rodar» y «a competir» está medido (25 salidas de un ciclista); «a ritmo», las bajadas y la fatiga son suposiciones.

## v167 · Automático usa el motor recomendado

- En Automático las horas son las del motor recomendado para la bici y la ruta (`activeEngine`, `S.autoKey`). Antes eran las del Central.
- El Conservador (y el agua y la comida en Automático) sale de ese mismo horario, con el mismo margen de marcha que antes.
- El Central no se puede elegir. Sigue siendo la base del Motor MTB y del GPT-6.3 Astra, y el respaldo. Los planes que lo tenían pasan a Automático.
- El GPT-6.3 Astra sigue igual y se puede elegir: se calcula sobre el Central y su margen (`S.tlSlowCentral`).
- v168: el selector de Tiempo ya no ofrece el Central, y los avisos del tiempo y el texto del Conservador usan el motor recomendado (`S.alongAuto`).
- Con motores que simulan el movimiento, añadir una parada suma sus minutos y unos segundos de frenar y arrancar.

## v166 · Reparto de vatios en bici de montaña

- Con un ritmo preparado (Z2, Tempo, Sweet Spot, Competición) y bici MTB, la subida no cambia y el llano y la bajada bajan (`R.intentShares`): Z2 45/10 % del FTP, Tempo 52/11, Sweet Spot 55/11, Competición 59/12. Los vatios escritos a mano y las demás bicis no cambian.
- En Opus 5.6 las rampas fuertes conservan los vatios de antes (`ref` en `powerAtGrade`).
- Lo aprendido con el reparto anterior no se aplica (`w2` en `mtbProfileKey`, `preset:2` en la previsión de Opus).
- Origen: 21 salidas de MTB con potenciómetro de **un solo ciclista**. Error mediano del tiempo en marcha en las 14 de montaña (28 m de desnivel por km o más), con Z2, antes → después: Opus 7,9 → 7,6 %, MTB 8,6 → 6,6 %, Central 12,5 → 10,5 %. En las 7 rodadoras, hechas más fuerte que Z2, Z2 empeora (Opus 9,4 → 14,6 %). Pendiente de comprobar con otros ciclistas.

## v156 · La portada, tus cambios y Ritmo más corto

- La pestaña Ritmo empieza por el estado del plan, los datos por confirmar y quién decide. Siguen los **vatios** de llano, subida y bajada, con el FTP debajo, y después la **intensidad del día**, que es un desplegable: plegado enseña la elegida y la hora de llegada.

- La franja «Sigues al motor…» dice qué motor es y abre el comparador y el porqué, en Ruta › Análisis.
- **Portada del Planner** (`css/portada.css`, `pvGlance` y `pvDock` en `app.js`): arriba, toda la ruta en una gráfica que se recorre con el dedo (perfil, viento, tomas, agua, paradas y tramo sin agua) con la hora de llegada; después, cinco apartados con sus accesos: Ruta, Ritmo, Tiempo, Avituallamientos y Nutrición (en Sencilla, los tres primeros). Ritmo (`pvPace`, `pvPaceStep`) reúne la bici, la intensidad, los vatios y el motor, que antes estaban dentro de Ruta, y su insignia cuenta los datos por confirmar; la de Ruta ya solo habla de altitud y horarios objetivo. Rutómetro, Mapa, Brífing, Compartir y En ruta van en una barra fija abajo. Con la estrategia al día desaparece el botón grande de compartir, que repetía el de la barra, y sus dos ajustes pasan a la línea de los modos. El conflicto se dice una vez en la cabecera.
- **Símbolos de la gráfica del Planner y del Brífing (v157):** usan los colores `--pin` de las demás gráficas (toma ámbar, relleno verde, parada morada, bidón azul petróleo). `glanceKey` pone debajo qué es cada uno y cuántos hay; los que no caben con icono quedan como un punto (`more`).
- **Menú del logo (v160):** `menu.js` lleva el índice (`MENU_INDEX`), el buscador y la página «Después de la salida». Sustituye a la Guía del Planner y a las acciones que ya estaban en la barra fija o en su ventana. Una función nueva que se pueda abrir se añade al índice, con las palabras con las que alguien la buscaría. El menú solo se cierra al cambiar el ancho: el teclado del móvil cambia el alto.
- **Barra de abajo (v159):** la pinta `sheet-view.js` (`pointBar`). Cada cara declara con `adds()` lo que se puede poner donde está la línea; con un punto elegido, la barra pasa a moverlo de 0,5 en 0,5 km, quitarlo o darlo por listo. Quien no declara `adds` sigue usando `bottom()`.
- **Horarios es una pestaña de Ruta (v159):** sustituye al diálogo «Horarios objetivo». Los controles son puntos de la gráfica (`RUTA_OPS.goal` y `RUTA_OPS.control`), entran en Deshacer y se pueden editar. Los márgenes siguen usando `planTime()`, el paso prudente, y la pestaña lo dice porque la gráfica enseña el previsto.
- **Despensa es una pestaña de Nutrición (v158):** Tomas, Ajustes, Despensa y Llevar. Reúne lo que estaba partido entre el final de Llevar y la ventana «Alimentos y gramos» (`pantrySheet`, retirada): casilla de «lo llevo», nombre, hidratos, sodio, cafeína y ml de cada alimento, unidades, alimentos propios y valores de fábrica, ahora también de uno en uno (`pantry-factory`). Funciona sin plan creado. Los datos salen de `D.pantry`; los alimentos que sustituyen los geles habituales de la ruta se ven con su motivo.
- **Una sola ventana para los avisos de comida (v157):** la guía, el icono de la estrategia y el Rutómetro abrían todavía «Estrategia nutricional», que repetía Nutrición › Ajustes › Avanzado. Con el plan creado, `foodAlerts` lleva siempre allí; `workSettings` queda solo para elegir los avisos antes de crear la nutrición. Una toma tocada en el perfil a pantalla completa se edita también en su ventana.
- **Accesos rápidos del Planner:** el título abre la primera pestaña de su ventana y ningún botón la repite; cada botón va a un ajuste distinto. Ruta: Subidas, Firme, Puntos y Análisis (antes Subidas, Perfil y Precisión abrían lo mismo). Ritmo: Intensidad, Tramos, Bici y Fatiga. Tiempo: Mejor hora, Gráficas, Ropa y luz, y Equipo. Avituallamientos: Bidones, Paradas, Fuentes y Servicios (desde la v157; Paradas es la única excepción a la regla, porque es de lo más usado). Nutrición: Reparto, Avisos, Despensa y Llevar. También cambian las cifras: Distancia abre el tramo y el sentido; Desnivel, la altitud; Duración, la confianza; la línea de media y kJ, el trabajo. `tests/portada.browser.mjs` comprueba el destino de cada uno.
- **Tus cambios** (`cambios.js`, `cambiosView` en `app.js`): el botón del lápiz de todas las ventanas de detalle abre la lista de lo que ha decidido el ciclista frente a lo que pone el motor. Cada fila lleva a su sitio y se puede devolver al motor. El Planner enseña «N cambios tuyos».
  - Las tomas y los rellenos se comparan con la propuesta que había al empezar a editarlos (`fuel().tomasMotor` y `rellenosMotor`), no con la de ahora: si no, un relleno añadido haría pasar por movidas tomas que nadie ha tocado. En los planes anteriores no existe esa copia y sale una fila con los totales.
  - Si se abre desde el Planner, al cerrar se vuelve al Planner (`direct` en `sheet-view.js`).
- **Ruta** se abre en Datos.
- **Mapa en ordenador:** solo el mapa, los colores y el perfil. Las capas y los datos están en Ajustes; con el panel abierto se esconde la barra de colores, que repetía lo mismo.
- Pendiente de decidir: añadir o quitar una parada con minutos rehace las tomas y descarta las puestas a mano, con aviso previo.
- Pruebas: `tests/portada.browser.mjs`, `tests/cambios.browser.mjs` y `tests/cambios.test.mjs`.

## v155 · Una sola versión de cada pantalla

- **Fuera las vistas antiguas.** Ruta, Ritmo, Tiempo, Nutrición, Avituallamiento, la lista antigua de avisos, Vista rápida y «Exportar y compartir» ya no existen como páginas. Lo anterior al rediseño (v147) está en la rama `archivo/v147-antes-del-rediseno`. `goTo` solo abre el Brífing y «Después de la salida»; lo demás pasa por `openAt`.
- `tests/controles-v154.json` guarda los controles que tenían las páginas antiguas y `tests/paridad.browser.mjs` exige que sigan todos en las ventanas.
- **Mapa** (`mapa.js`) es una cara más, junto a Ruta, Ritmo y Tiempo, a pantalla completa. Colores, capas y datos se cambian en su botón Ajustes, con el mapa a la vista. En el móvil las demás caras no llevan mapa y ganan ese alto; desde 861 × 561 px el mapa acompaña a todas (`mapped` en `sheet-view.js`), cada una con su `layer`. El botón «Mapa» del Planner lo abre directamente.
- **Añadir desde el Mapa:** «Añadir» pone en el km de la línea una parada, un relleno, un bidón, una toma, un giro, un peligro u otro punto. Se elige el sitio tocando el mapa o la gráfica. Lo elegido se puede mover y quitar en su ficha. Los giros no se mueven: su dirección es la del cruce donde se marcaron. Sin plan de nutrición no salen relleno, bidón ni toma. Prueba: `tests/mapa-anadir.browser.mjs`.
- **Análisis** (`analisis.js`) es la segunda pestaña de Ruta: kJ e intensidad, motor, confianza y porqués.
- **Brífing** (`briefing.js`): la primera pantalla es una chuleta con Beber, Comer, Viento de cara y Parar. Debajo, por este orden: el perfil con el viento, la bebida de salida, lo que va en el maillot, el sol con la ropa y el equipo y, después, lo que pasa a cada hora y el resto.
- **Inicio** (`home.js`): la última ruta es una tarjeta con perfil que se recorre y accesos a Brífing, Ruta, Tiempo y Nutrición. «Probar una ruta de ejemplo» ya no sale, salvo en el piloto cerrado; `ejemplo.gpx` se conserva para las pruebas (`openExample`). `glance.js` es ese perfil, compartido con el Brífing.
- **Llevar y compartir** reúne el ciclocomputador, las chuletas, la grupeta y el enlace. El equipo está en Tiempo, en la pestaña «Luz»: primero la ropa km a km, la luz, y el cielo y el suelo; después lo que hay que llevar por la previsión y la luz, y lo de siempre.
- **Bebida en la gráfica de Avituallamiento:** gotas donde se bebe (con ¼ o ½ de bidón elegido) y marcas donde se rellena.
- **Gráficas de Tiempo** (`wx-charts.js`): una por dato, y el dedo mueve la línea. En «Mejor hora» temperatura, viento y lluvia van en franjas separadas.
- **Calculando:** los cálculos largos van por partes, no bloquean el gesto y enseñan un aviso (`busy` en `sheet-view.js`).
- **La lista antigua de avisos ya no existe ni como reserva.** Salía si se abrían los avisos mientras otra ventana se estaba cerrando. `afterClose` espera a que termine.
- **Barrita de posición** (`scroll-rail.js`) en las listas largas.
- **Corregido:** el tramo se marca pasando el dedo por el perfil; un aviso crítico de luz ya no queda tapado por «Sin previsión»; volver a Inicio justo después de cerrar una ventana ya no da error.
- Pruebas: `tests/inicio-brifing.browser.mjs` con toques reales. `tests/ventanas.mjs` tiene las ayudas para abrir ventanas.

## v154 · Las horas de luz no dependen de la previsión

- **«Ropa y luz» se abre siempre.** Sin previsión (sin conexión, fuera de plazo o desactivada) enseña amanecer, ocaso y la lista de equipo, y explica qué falta. La v153 desactivaba la pestaña y escondía la fila «Luz» que la pantalla antigua sí mantenía.
- `tests/tiempo.browser.mjs` lo comprueba con la previsión desactivada.

## v153 · Tiempo y Avisos con la ventana de detalle

- **Tiempo** (`tiempo.js`: Horas, Mejor hora, Ropa y luz) es la tercera cara de la ventana de Ruta y Ritmo. Viento, Aire y Lluvia colorean el mapa y la franja de la gráfica. Previsión, gráficas, tabla por km, ropa y el diálogo de la mejor hora están ahora en un solo sitio.
- **Probar otra salida no cambia el plan.** Se arrastra la ruta por el día, o se elige una hora o un día, y el mapa, las cifras y la comparación enseñan esa salida. Al dejar la pestaña vuelve el plan. Solo «Salir a las…» lo cambia (`depart`), y se puede deshacer. Mientras se prueba, `api.live` repinta el resumen con `D.wx.at(hora)`.
- Las reglas son las de siempre: `departureCandidate`, `bestOfDay`, `weekDays` y `VERDICT_LIMITS`. `tiempoView` en `app.js` prepara los datos y la cara solo pinta.
- **Ruta tiene dentro lo que faltaba:** viento animado, tu ubicación (con el mapa ampliado), perfil a pantalla completa y el tramo arrastrando dos marcas en la gráfica. `wind-flow.js` es el mismo dibujo para el mapa completo y el de la ventana.
- **Avisos** (`avisos.js`: Revisar, Vistos, Qué avisa) sustituye a la lista de la campana. Una línea por tema, lo crítico delante y desplegado, y cada aviso en su km del mapa y del perfil. Ir a arreglar algo y volver devuelve a los avisos.
- **Las descargas que fallan son un solo tema**, con «Reintentar» y el error técnico plegado. En la campana cuentan una vez entre todas, y las que están en marcha no cuentan (`R.noticeCount`).
- **La misma falta de agua ya no sale dos veces.** Si el plan y el escenario conservador la sitúan en km distintos, hay un aviso con el que llega antes y el otro queda en su nota (`riskListPlan`).
- Con siete avisos, la lista ocupaba 1990 px de alto en un móvil de 390 px; ahora, unos 600.
- `noticeOpen()` conserva la lista antigua como reserva: se usa sin mapa y fuera del Planner. Qué es un aviso y cuándo caduca lo leído no ha cambiado (`noticeEntries`).
- **Ganchos nuevos de una cara** (`sheet-view.js`): `quit()` al dejar su pestaña, `fresh()` al llegar otro plan, `explored()` al mover la línea, `holds()` para que la gráfica no se esconda y `flow()` para animar el viento.
- Las páginas de siempre siguen en Opciones. `tests/paridad.browser.mjs` compara también Tiempo y el diálogo de la mejor hora; con un nombre (`node tests/paridad.browser.mjs tiempo`) revisa solo esa ventana.
- Pruebas: `tests/tiempo.test.mjs`, y `tests/tiempo` y `tests/avisos` (`.browser.mjs`). `openPlan` acepta `sky(hora)` para simular la previsión.

## v152 · Dos ventanas de detalle: Ruta y Ritmo, Nutrición y Avituallamiento

- **Una ventana, dos caras** (`sheet-view.js`): Nutrición (`nutri.js`: Tomas, Ajustes, Llevar) es la comida; Avituallamiento (`agua.js`: Paradas, Bidones, Fuentes) es el agua. Comparten mapa y gráfica, y el botón de arriba pasa de una a otra.
- **Bicicleta y ritmo** (`ritmo.js`: Ritmo, Tramos, Bici) usa la misma ventana. Los vatios de cada subida se cambian arrastrando su mando en la gráfica. Neumáticos, postura y forma de bajar se editan también con la ruta ya creada.
- **Ruta** (`ruta.js`: Datos, Análisis, Subidas, Horarios) comparte ventana con Ritmo. Subidas lleva la ficha, el nombre y los vatios; Mapa, el color (viento, rachas, temperatura, firme, precisión), las capas, los giros y los puntos; Datos, el horario, los objetivos de paso, el tramo, el sentido, el firme, la altitud y cuánto fiarse del cálculo.
- **Sin repetir entre Ruta y Ritmo:** la altitud se cambia en Ruta y la hora de salida en Ritmo. La otra cara la enlaza.
- **Escape** en una página de siempre hace lo mismo que su botón de volver: abre la ventana de la que se venía.
- **Reparto:** cada cara solo pinta. Los controles que ya existían llevan sus mismos `data-*` y los atiende `app.js`; lo propio está en `NUTRI_OPS`, `RITMO_OPS` y `RUTA_OPS`. Una cara nueva exporta `{key,label,glyph,title,list,make}`; mira `ritmo.js` como ejemplo.
- **Gráfica corrediza** (`strip.js`): relieve por horas con subidas, pendiente y pueblos. Se desliza, se amplía y sus puntos se arrastran.
- **Lo que se toca no se mueve:** si al cambiar un valor aparece o desaparece una fila encima, `flow.hold` compensa el desplazamiento.
- **«Mi hora tipo»** se edita dentro, sin pasar por la página antigua. Los bidones se quitan desde su fila, con el contador o desde la gráfica.
- **Recuperado:** el aviso «Ya lo he revisado» y «Deshacer» la última estrategia no estaban en la ventana desde la v148. El modo de solo avituallamientos oficiales vuelve a tenerlo todo.
- **Nombre de las subidas:** se escribe en la fila de la subida, en Rutómetro y en Ritmo (`climbRename`). Vacío, vuelve el de OpenStreetMap. Vale en los dos sentidos, en las hojas y en lo que se exporta.
- **Corregido:** Ritmo fallaba con rutas antiguas guardadas en km/h.
- Las páginas de siempre siguen en Opciones. `tests/paridad.browser.mjs` las compara con las ventanas en veinte situaciones: falla si falta un control, un tope o una opción, si un ajuste sale dos veces o si algo manda al menú antiguo.
- `css/sheet.css` sustituye a `css/nutri.css`. Toda regla suya con `.rm-*` va bajo `#race-mobile[data-sheet]`.
- Pruebas: `tests/nutricion`, `avituallamiento`, `ruta`, `ritmo`, `detalle-deslizante` y `paridad` (`.browser.mjs`), con las ayudas de `tests/detalle.mjs`. Las que siguen comprobando las páginas de siempre entran con `tests/nutri-anterior.mjs`. La descarga `.fit` de `dashboard` y `mtb-planner` necesita `LC_ALL=C.UTF-8`.

### La tierra no frena igual a todas las bicis

- El motor Central, y con él el Conservador y GPT-6.3 Astra, sumaba en pista y sendero la misma rodadura a las cuatro bicis. Solo las distinguía la aerodinámica, así que la de carretera ganaba a la Gravel los mismos minutos en tierra que en asfalto.
- **Ahora pesa el ancho del neumático** (`GROUND_LOAD` en `lib/track.js`). La rodadura que añade el suelo se multiplica por 1,3 en pista y 2 en sendero con bici de carretera, y por 1,1 y 1,35 con Gravel. MTB es la referencia y no cambia. Tampoco cambia ninguna bici en asfalto.
- **Fuente:** medidas de campo de [John Karrasch](https://www.johnkarrasch.com/articles), con potenciómetro y método Chung: 43 cubiertas de 34 a 61 mm en asfalto y tres clases de grava. Lo que añade el suelo crece al estrechar la cubierta con exponente 0,25 ± 0,09 en grava fácil, 0,51 ± 0,07 en media y 1,00 ± 0,08 en rota. Coincide con la física de [Turner, 2024](https://arxiv.org/abs/2405.00019): en firme rugoso la resistencia depende de la rigidez vertical, es decir, del neumático y su presión. Los factores que ya usaba Opus 5.6 (1,6 y 1,25) quedan en medio.
- **Bajando por tierra** el tope de velocidad se multiplica por 0,72 en carretera y 0,9 en Gravel, igual que en Opus 5.6. Entra poco a poco del −1 al −5 %. Es una suposición: no hay medidas.
- **Curvas enlazadas:** el recorte del 15–30 % se aplicaba a Gravel y MTB, pero no a la bici de carretera. Ahora también, solo en la parte de tierra.
- En la ruta de ejemplo (69,6 km, Z2, FTP 250), Fondo pasa de 180,6 a 188,2 min con todo en pista y Gravel, de 185,2 a 187,5. Con un 38 % de pista, Fondo sigue saliendo 0,9 min más rápida, no 4,3: es lo que gana en el asfalto.
- **Límites:** la cubierta de 28 mm es una extrapolación (la más estrecha medida en grava es de 34) y no hay salidas propias de carretera ni de Gravel por tierra para comprobarlo. No se ha vuelto a medir la tabla de motores de la v149: sus salidas de carretera apenas tienen tierra.
- El asfalto no se ha tocado a propósito: en las mismas medidas, la rodadura media va de 0,0037 a 0,0046 hasta 57 mm de ancho (0,0052 con 60–61 mm). El 0,0045 del motor queda dentro.
- La calibración guardada se conserva con su misma clave. Una salida por pista anterior a la v152 puede corregir un poco de más hasta que entren salidas nuevas.
- Prueba: `tests/firme-bici.test.mjs`.

## v151 · Nutrición: el detalle ocupa la pantalla

- En el móvil, Tomas, Ajustes y Llevar solo tenían entre 110 y 165 px en un teléfono de 640–664 px de alto. Ahora la pantalla es **una sola página que se desliza** (`sheet-flow.js`): el detalle sube por encima del mapa y del perfil, y las cifras y las pestañas se van pegando arriba. La primera vista no cambia.
- **Tocar una pestaña o una cifra** abre ese detalle con todo el alto. La flecha junto a las pestañas va y vuelve entre el resumen y el detalle. **Deshacer** pasa a esa misma barra para estar siempre a mano.
- **Con un punto elegido desde el mapa o el perfil**, el perfil también se queda pegado (`nt-pin`) para arrastrarlo mientras se edita. Si se elige en la lista, no: se conserva el sitio. Por debajo de 600 px de alto no se pega nunca.
- **Añadir** enseña el perfil. En la salida o en la meta, los tres botones se cambian por «Elige en el perfil dónde añadir».
- Un dedo sobre el mapa pequeño mueve la página; para recorrer el mapa está «Ampliar mapa». Dos dedos lo siguen ampliando. Un dedo vertical sobre el perfil o sobre una toma también mueve la página, y el cursor no cambia.
- El aviso «Plan actualizado» solo sale en Nutrición si cambia la hora de llegada: las cifras ya se ven y el aviso tapaba el detalle.
- Dónde se activa lo decide `css/sheet.css` (`css/nutri.css` hasta la v151): hasta 860 px de ancho y con más de 560 px de alto. En horizontal, tableta ancha y escritorio siguen las dos columnas.
- El contenedor que se desplaza es `.rm-grid` en el móvil y `.nt-body` en dos columnas. No leas `scrollTop` de ninguno de los dos: usa `flow`.
- Prueba: `tests/detalle-deslizante.browser.mjs`, con gestos de dedo a 320 × 568, 390 × 664 y 390 × 844.

## v150 · Configuración de la estrategia más compacta en móvil

- En móvil, la ficha de la ruta queda en nombre, una línea de cifras y un perfil bajo sin eje. Salida, bici y previsión muestran solo su valor; el nombre de cada dato sigue disponible para lectores de pantalla. En escritorio la ficha no cambia.
- La descripción de la modalidad deja de ser un párrafo: cada botón dice lo que añade a la anterior («Ruta y ritmo», «+ Nutrición», «+ Agua y paradas»). Nutrición incluye comida y bidones.
- Solo cambia la presentación. `tests/strategy-step.browser.mjs` comprueba que Elegir motor y Ritmo se ven sin desplazarse a 390 px.

## v149 · Comparador de motores y confianza en la configuración

- **Actualiza tu estrategia** tiene dos ventanas que antes estaban en Ruta: **Elegir motor** (era «Precisión y escenarios») y **Confianza**. Se abren en la propia pantalla (`.ss-fold`), empiezan cerradas, se calculan al abrirlas y nada se guarda hasta pulsar «Crear estrategia» o «Actualizar estrategia».
- **Elegir motor** (`engine-compare.js`) recomienda un motor con su motivo y compara cada uno con el que usa el plan: si la diferencia importa, pros y contras, cifras y dónde cambia el tiempo (pendiente, firme y paradas). El círculo elige y la fila abre el detalle. La app nunca cambia de motor por su cuenta.
- **Criterio:** Road 2.0 en carretera y Opus 5.6 en gravel. En MTB, Opus 5.6 si el 20 % o más del tiempo en marcha va por sendero o fuera de los caminos del mapa; con menos, o si falta el firme de media ruta, Motor MTB. El reparto se mide con el Central para que no dependa del motor elegido.
- Las salidas del ciclista mandan sobre ese criterio con 5 o más de esa clase de bici y un punto de ventaja sobre el recomendado.
- **Confianza** (`confidence-panel.js`) dice qué datos hay, qué aporta cada uno y qué falta para subir de nivel. El nivel lo sigue decidiendo `estimationConfidence`. Ruta, la vista rápida y la configuración comparten la misma lectura.
- **Ruta → Motor y precisión** enseña el motor del plan (en automático, Central y Conservador), el plan A, la horquilla y la calidad de los datos. La elección rápida de la portada se conserva, señala el recomendado y enlaza con la comparación.
- El firme que llega con un plan ya guardado se puede comparar y aplicar también desde estas ventanas. Es un borrador (`stepSession.surface`): se guarda con la estrategia, y al cancelar vuelven el firme anterior y la propuesta.
- Para cambiar solo de motor, `retime({engineOnly:true})` reutiliza el horario central. Cualquier otro cambio debe llamar a `retime()` sin opciones: vacía esa memoria.

### Motores medidos con salidas reales

Error medio del tiempo en marcha al recalcular salidas de un solo ciclista con la v146, el viento previsto de cada día y sus vatios medios. Las tres cifras son con vatios por pendiente, reparto de Z2 y reparto de Tempo.

| Motor | Carretera (33 salidas, 2.347 km) | MTB (41 salidas, 1.016 km) |
|---|---|---|
| Central | 5,3 · 4,2 · 3,8 % | 7,5 · 6,2 · 6,0 % |
| GPT-6.3 Astra | 5,1 · 4,0 · 3,6 % | igual que el Central |
| Road 2.0 | 2,9 · 2,3 · 2,0 % | — |
| Motor MTB | — | 5,0 · 4,8 · 4,9 % |
| Opus 5.6 | 3,4 · 2,7 · 2,3 % | 4,6 · 5,2 · 5,4 % |

- `MEASURED` lleva la media redondeada a medio punto. Si cambia un motor, vuelve a medir antes de tocar esas cifras o los pros y contras de `TRAITS`.
- En MTB la diferencia entre Motor MTB y Opus 5.6 no es concluyente. Repartirlos con el 20 % de sendero baja el error a cerca del 4,5 % en los tres casos, una mejora pequeña obtenida con las mismas salidas.
- Límites: un ciclista, vatios conocidos (en un plan previo se suma el error de estimar el ritmo) y algunas salidas de carretera ya usadas para ajustar Opus 5.6 y Road 2.0. De gravel no hay ninguna. El Conservador no se mide porque no busca acertar la hora.

## v148 · Nutrición con la pantalla del Rutómetro

- Tocar Nutrición en el Planner abre `nutri.js`: aviso principal, mapa, cifras y perfil siempre a la vista, y debajo tres pestañas (Tomas, Ajustes, Llevar). Reutiliza el puente del Rutómetro (`BOOK`, `bookChange`, `bookLeave`) y `book-map.js`.
- Sus controles llevan los mismos `data-act`, `data-fuel`… que las páginas anteriores: los atienden los manejadores de `app.js`, sin duplicar reglas. Solo lo propio de la pantalla está en `NUTRI_OPS`.
- **Deshacer** compara la huella del plan al repintar (`nutriTrack`), así que cubre cualquier control. La previsión y las fuentes que llegan solas no cuentan.
- **Motor y ciclista:** cada valor lleva «Motor» o «Tú» y, si es tuyo, la propuesta con «Usar». Cambiar el ritmo no toca los g/h fijados: solo cambian la propuesta y el mensaje.
- Las cantidades salen del horario conservador; las horas son las de paso, iguales que en Rutómetro.
- La **vista anterior** sigue en Opciones. Dentro de ella, sus pestañas llevan a sus páginas (`plannerLink`).
- El inventario ya no dice «Sin cubrir 0 g · todo cuadra» cuando faltan unos gramos: muestra cuántos.
- Prueba: `tests/nutricion.browser.mjs`.

## v147 · Nutrición propia del motor MTB

- Solo con el **motor MTB** elegido. Los demás motores no cambian, tampoco con bici de MTB.
- **Objetivo:** en 2,5 h o más en marcha, Z2 pasa de 55 a 70 g/h y Tempo de 75 a 85, en proporción a la parte sin asfalto. Sweet Spot y Competición ya estaban en 90 y 95. Un objetivo puesto a mano se respeta y la sugerencia muestra el nuevo. En automático, las rutas guardadas con motor MTB se actualizan al abrirlas; las tomas manuales no.
- **Actualizar estrategia:** en automático los g/h se ajustan solos cuando llega el firme o cambia la duración. La huella de la estrategia (`carbChoice`) guarda la elección, no los gramos, y la portada no pide actualizar por eso.
- **Reparto:** si unos bidones cargados dejan más de 60 min sin comer, la comida se reparte pareja por toda la salida con el mismo objetivo. Con pocas unidades el hueco puede seguir pasando de 60 min.
- **Gasto de manejo:** la sugerencia muestra las kcal que los vatios no miden (0,24 kcal por kg y km sin asfalto). Es informativo: no se convierte en gramos.
- **Fuente:** Oosthuyse, Muros y Zabala, [Nutrition for Mountain Biking and Cyclocross](https://doi.org/10.1123/ijsnem.2025-0036), proyecto de nutrición de la UCI: 60–90 g/h en maratón MTB. Los +15 y +10 g/h y el límite de 60 min son criterio propio dentro de ese rango.

## v144 · Un solo aviso entre el FIT y Race Display

- El **FIT** es quien avisa y lleva todo el plan: comida, bebida, agua y giros, también el vinculado (`-TVxxx.fit`). Navega y avisa igual si Race Display no funciona.
- **Race Display** es un complemento: muestra la distancia a esos mismos puntos. Ya no recibe un contador propio de comida por kJ o por tiempo, que podía avisar en otro km. Sustituye el reparto de v63 y v78. La curva de kJ previstos se conserva.
- Los recordatorios de bebida llegan siempre a la pantalla. Sin la casilla de v56 salen en la columna **Agua**, junto con las recargas; con ella, como bebida ¼ o ½.
- Las modalidades por kJ, tiempo y adaptativa siguen repartiendo las tomas en el Planner. En el Garmin quedan en su km previsto, sin ajustarse al esfuerzo real.
- Las preparaciones guardadas antes no cambian solas: al descargar el FIT se renuevan y hay que volver a copiar los códigos.
- Al FIT y al GPX solo llegan las fuentes marcadas en el Planner, un aviso por cada una. Se retira la opción «Todas las fuentes del track», también en las rutas que la tenían activada.
- Al recoger un bidón a 300 m o menos de una fuente en la que no se rellena, FIT y GPX llevan solo «Coger bidón».
- De serie, el FIT y el GPX llevan todo lo del Planner, también las subidas. Las rutas guardadas antes de v144 las activan al abrirse.
- **Trayecto FIT** permite, en un desplegable cerrado que solo se abre solo al llegar al límite, elegir los avisos donde se descarga: comida y recargas, bebida, fuentes donde rellenas, puntos y giros, subidas y muros. Las subidas se pueden limitar por categoría. Muestra el total y la media de minutos entre avisos; al llegar a 200 sale un recordatorio para quitar los que sobren.
- **Trayecto FIT** tiene una sola descarga: el archivo `-TVxxx.fit`, que sirve con y sin Race Display y lleva siempre el Planner actual. Si el plan cambió desde la última preparación, la renueva y pide copiar otra vez los códigos. Lo pendiente del plan queda en una línea que lleva al Planner.
- El FIT lleva 200 avisos como máximo (antes 250), el [límite habitual de los Edge según Garmin](https://support.garmin.com/en-US/?faq=aisqGZTLwH5LvbExSdO6L6). Si no caben, se quitan por este orden: muros, subidas, bebida y resto del plan. Los giros son los últimos. Antes se perdían los del final de la ruta.
- El campo Connect IQ no cambia.

## v132 · Compartir sin selector de motor

- **Llevar y compartir** (desde Mis rutas y desde el Planner) ya no ofrece «Horario para compartir». Se comparte lo configurado en el Planner, que es el único sitio donde se elige el motor.
- **Trayecto FIT** y **Race Display** tampoco eligen motor: usan el horario del Planner. En el FIT queda una casilla para activar o desactivar el Virtual Partner. Una preparación guardada con otro horario se puede conservar o actualizar al del Planner.

## v131 · Bidones y comida, aparte

- Mi perfil tiene tres entradas: **Mis datos** (FTP y peso), **Mi garaje** y **Bidones y comida**.
- **Bidones y comida** pregunta los bidones de salida (dos por defecto) y admite hasta 10 geles y barritas. Al usar mis bidones salen siempre los indicados, aunque la ruta pida menos. Los productos sustituyen en el reparto solo a las categorías que incluyen.
- El perfil añade `count` y `kind: 'solido'`; los perfiles anteriores no cambian. Una versión antigua en caché ignora los hábitos con más de tres productos hasta actualizarse.
- En Mi garaje, Editar y Eliminar tienen el mismo tamaño y posición en todas las bicicletas.
- En Personalizada, **Usar mis bidones** se puede marcar aunque Mi perfil esté sin tocar: aplica 600 ml con los hidratos en automático y lo indica como «tamaño estándar». El formato del perfil y su sincronización no cambian.

## v130 · Mis rutas en una línea

- Cada ruta ocupa una tarjeta con recorrido, nombre, **Compartir** y **⋮**. El desplegable de ⋮ reúne Mi roadbook y En ruta (si hay plan guardado), Abrir en Planner, Renombrar y Eliminar ruta.
- Se retiran Favorita, Duplicar y el estado Pendiente / Competición / Realizada, con sus filtros. Quedan «Todas» y «Próximas». Los datos ya guardados no se borran.

## v128 · Mi perfil en la cabecera

- El icono de la cabecera se llama **Mi perfil** y reúne **Mis datos** (FTP, peso, bidones y geles), **Mi garaje** y la sincronización. Inicio ya no tiene los botones sueltos.
- El icono está disponible sin cuenta y sin servicio de nube: los datos del ciclista son locales.

## v114 · En ruta desde el móvil

- **Planner → En ruta**, **Mis rutas → En ruta** en las rutas con estrategia y **Race Display → En ruta con el móvil** abren la misma pantalla. Consulta es la vista inicial. Cambiar a Navegación mantiene la posición, la suscripción al GPS y las tomas marcadas en esta sesión. El acceso desde Planner o Mis rutas funciona sin Garmin.
- En **Consulta**, el mapa y el perfil permiten inspeccionar puntos de la estrategia. La chuleta tacha los kilómetros pasados y destaca el próximo punto. Pasar por una toma no la confirma. Toca una fila para consultarla, verla en el mapa o marcar una toma que ya tocaba. Usa **Volver a mi km** para recuperar el seguimiento.
- En **Navegación**, el mapa se orienta y ajusta el zoom según la marcha. Los giros de Planner son los que ha confirmado el ciclista. Una curva deducida de la geometría se identifica con «GPX». La app sigue el trazado y avisa de desvíos, sin recalcular el itinerario. Desliza la chuleta hacia arriba o tócala para ver el listado.
- **Seguir GPS** pide permiso al navegador. Si faltan lecturas fiables o te desvías, el plan se queda en el último km conocido. En los cruces con varias pasadas puedes indicar el km aproximado en Ajustes. Allí también puedes consultar la precisión y copiar las coordenadas. Al ocultar la app se pausa el GPS. El sonido y la pantalla siempre encendida dependen del dispositivo y sus permisos.
- **Antes de salir**, abre la web con conexión y conserva la estrategia en el móvil. En Ajustes puedes preparar caminos y comprobar el resultado con **Usar solo el mapa local**. Si falta el fondo de mapa, quedan el track, el perfil, la chuleta y las vías cercanas que se hayan podido guardar. Los caminos se obtienen de las consultas de firme o de la preparación explícita. El esquema tiene cobertura parcial y depende de que el navegador conserve los datos del sitio.
- Las rutas MTB conservan el filtro de precisión de la v113 y la estimación de llegada por terreno similar en los tres accesos. La estrategia de alimentación sigue el horario elegido.
- Esta entrega afecta a la web. Conserva los códigos y el formato de transferencia de Race Display.

## v112 · Planificación automática o personalizada

- En **Mi perfil**, un desplegable guarda los bidones y geles habituales junto con el FTP y el peso. No modifica rutas guardadas. Se conserva la sincronización del perfil.
- El paso previo a crear estrategia no contiene el editor de hábitos. Automática es la opción inicial y usa el perfil de potencia como referencia sin imponer los hábitos. Personalizada muestra casillas independientes para fijar FTP y ritmo, bidones y alimentos habituales; los dos últimos solo se muestran en Rápida y Completa.
- El motor existente calcula con las restricciones elegidas. Volver a Automática en el borrador desactiva los hábitos y devuelve el ritmo a un objetivo automático; los datos del perfil no se borran. Las decisiones explícitas ya fijadas en el Planner (por ejemplo, tomas y bidones manuales) conservan sus propios controles. Las excepciones se editan en cada ruta, sin cambiar el perfil.
- No se cambia el formato de transferencia Garmin.

## v111 · Bidón y geles habituales (comportamiento histórico)

- Entre Nueva ruta y Crear estrategia, **Bidón y geles** reúne el tamaño del bidón de salida, sus gramos de hidratos y hasta tres geles con nombre y gramos por unidad. Los nombres de la despensa se pueden reutilizar. Marca los que entran hoy en el reparto. Deja el campo del bidón vacío para calcular la mezcla automáticamente o escribe 0 para salir sin hidratos en la bebida.
- En Sencilla, **Usar en Rápida** activa la nutrición. Rápida y Completa aplican los habituales al crear una ruta nueva. **Guardar también en mi perfil** se confirma al crear o actualizar la estrategia. Volver atrás descarta el borrador. Con un perfil ya guardado, los cambios afectan solo a esa ruta salvo que vuelvas a marcar la casilla.
- Las nuevas rutas GPX y FIT reciben una copia de los valores del perfil. Las rutas guardadas conservan su propia configuración. En el Planner se puede editar en **Nutrición → Existencias → Bidón y geles** o volver a los ajustes de estrategia. El perfil se sincroniza con el permiso de Mi perfil y Mi garaje.
- Los bidones automáticos adaptan la cantidad de agua a la ruta y mantienen la carga elegida por unidad. El reparto descuenta solo los hidratos que se prevé beber hasta cada toma, incluido un relleno de agua sin hidratos. Las tomas manuales, la hora tipo, las existencias limitadas, los bidones manuales y los puestos oficiales conservan sus ajustes. El Brífing muestra los productos y las cantidades del plan.
- Race Display y el FIT reciben las tomas recalculadas por el flujo habitual. Se mantienen los formatos de transferencia y la versión de Connect IQ. Las preparaciones ya fijadas se conservan hasta que se actualicen.

## v110 · Brífing de salida

- El Brífing separa la bebida de salida del consumo previsto hasta el primer suministro y en toda la ruta. Respeta las fuentes pendientes, el cálculo conservador, las decisiones manuales y los puestos oficiales.
- La lista agrupa bidones, comida y sobres. Comparte las marcas con Nutrición y deja las recogidas de camino fuera del contador de preparación. Una cantidad modificada vuelve a quedar pendiente.
- Los hidratos y el sodio al salir corresponden a los bidones llenos y a la comida del maillot. El consumo en ruta se calcula con el plan existente. Se mantienen los códigos, las exportaciones y Race Display.

## v107 · Previsión y avisos del Planner

- El resumen identifica el horario elegido y muestra aire, sensación mínima, viento sostenido máximo y rachas máximas. En Tiempo → Por km se pueden comparar horarios sin cambiar la estrategia.
- La campana reúne los avisos meteorológicos moderados en una tarjeta por ruta. «Ver tramos y horas» explica los datos que la activan. Un cambio de minuto por sí solo conserva la lectura. Los riesgos críticos siguen destacados individualmente.
- Los horarios central y conservador, y el Motor GPT-6.3 Astra si se elige, conservan sus propios puntos y horas. Se utiliza la mayor gravedad aplicable. La sensación inferior a 5 °C merece revisión. Una sensación de 1 °C por sí sola no activa el nivel crítico. Bajo cero en subida o en los 6 km siguientes a la cima se mantiene el criterio crítico existente.
- Las rachas usan el máximo de la hora correspondiente. Sin datos se indica el hueco. Una previsión incompleta o guardada queda pendiente de revisión. Si falta sensación, el aviso por frío identifica la temperatura del aire que utilizó.
- El cambio se limita a la web. Los códigos, el formato de exportación y Race Display se mantienen.

## Imagen (lo único que cambia respecto a la versión anterior)
- Nombre y logotipo: TactikVelo. El signo está en `icons/mark.svg` (y `brand.js` lo dibuja en el lienzo con los mismos trazos). Los PNG se generan con `NODE_PATH=<node_modules globales> node tools/iconos.mjs` (necesita Playwright; solo para desarrollo).
- Paleta de marca (`css/tokens.css`): Peloton Navy `#0B111E`, Tactical Volt `#D2FF00`, Aero Cyan `#00E5FF`, Topo Slate `#233044`. **El color es siempre un dato; los controles van en blanco o neutros.** El volt marca el track, los avituallamientos críticos y el objetivo de comida; el cian, la meteorología; el rojo, el error. El viento, la temperatura, la lluvia y las subidas conservan sus colores (`--k-*`, `--w-*`, y las categorías en `R.CAT_COLOR`), y las flechas del mapa usan el mismo color que la leyenda. Como texto sobre blanco se usan `--tick` y `--meteo`, porque el volt y el cian puros no se leen; el volt, el cian y el ámbar van de relleno con tinta marino.
- **Un solo aspecto: blanco técnico** (no hay variante oscura ni «Modo sol»; la clave antigua `tv-theme` se borra al arrancar). Fondo `#F4F6F8`, celdas blancas, tinta y botones primarios marino `#0B111E`, líneas rectas de 1 px (`#CBD5E1`; marino para jerarquía), radios de 2–4 px, cero degradados, cero sombras con desenfoque y cero cristal (`backdrop-filter`); lo vigilan los tests de `tests/marca.test.mjs`. El volt, el cian y el ámbar `#FF9900` solo van como **relleno con tinta y filete marino** (en blanco no llegan a 3:1): el texto y las líneas finas de dato usan `--tick` (oliva), `--meteo` y `--warn`. El track del mapa es volt con carcasa marino. La cabecera es blanca con una línea marino de 1 px.
- **Dónde estás:** la sección abierta lleva la cabecera en marino, se queda pegada bajo la cabecera mientras la recorres y oculta su descripción; el bloque abierto de dentro lleva una regla marino a la izquierda. Cerrado es blanco con «+».
- Tipografía local, sin servicios externos: Inter (texto y controles), Saira condensada (títulos y logotipo) y JetBrains Mono (cifras), en `fonts/` con sus licencias.
- Mapa: teselas normales de OpenStreetMap, sin filtro (también en la ficha para compartir).
- La ficha para compartir (`card.js`) y la chuleta son claras. Ninguna pantalla pinta emojis (ver «Ficha y despensa sin emojis»).
- Las claves de `localStorage` son `tv-*`. La primera vez se copian las antiguas `ruta-*` sin borrarlas.

La [guía de interfaz web](SISTEMA-VISUAL.md) define los roles actuales compartidos. La adaptación de v91 conserva la estructura de las vistas.

## Lo que falta (ideas ya pensadas)
**Vista rápida** (`openQuick`/`renderQuick`, un `<dialog>` propio con id `qv`): consulta de solo lectura con salida y llegada, alertas, la hoja de ruta sin repechos (con «siguiente» si la salida está en marcha, según el plan y no por GPS), comida y agua, y el tiempo hora a hora. Las funciones puras son `rideAlerts`, `hourlyRows` y `quickView` (`logic.js`). Mantener la pantalla encendida usa Wake Lock y se guarda en `tv-wake`. No guarda una copia sin conexión: si se recarga sin red, no hay previsión. Al reabrir una ruta con la salida de hace menos de 8 h, no se mueve a mañana. Menú desplegable en la cabecera (la marca abre acciones, secciones, bloques y ajustes; «Llevar y compartir» va a la derecha; `goTo()` abre y lleva a cada entrada), iconos de línea en vez de emojis en pantalla, avituallamiento como línea de tiempo, tarjetas de subida con minigráfico y brújula de viento. Sin tocar la lógica.

## Notas técnicas heredadas

## Qué es
App estática, sin servidor, para planificar una salida en bici: se sube un .gpx/.fit y calcula hora de paso, viento, tiempo, luz, subidas, muros, avituallamiento, ficha y chuleta para compartir, y exporta un .gpx con avisos para el Garmin. Está en la raíz del repositorio.

## Archivos
- `app.js`: interfaz y estado (`S`). Plantillas en cadenas, eventos con `data-act` y delegación. Guarda por ruta en `localStorage`.
- `logic.js`: funciones puras (se prueban con `node`): subidas con categoría, muros, mejor hora y mejor día, plan de comida (`fuelPlan`), enlace del plan (`encodePlan`/`decodePlan`), comparar con lo real (`compareRide`), exportar GPX.
- `timeline`, `findClimbs` y los lectores de GPX/FIT viven en `lib/track.js` (`logic.js` solo los reexporta).
- `card.js` (ficha PNG), `chuleta.js` (imagen estrecha de puertos y comida), `css/app.css`, `ejemplo.gpx` (ruta inventada para probar), `vendor/` (Leaflet).
- Pruebas: `tests/logic.test.mjs`, `tests/robustez.test.mjs`, `tests/pwa.test.mjs`, `tests/marca.test.mjs`.

## Servicios externos (todos gratuitos y pueden fallar)
Open-Meteo (tiempo y altitud del terreno), Overpass/OpenStreetMap (fuentes, nombres de puertos, superficie; 3 servidores con reintento) y teselas de OpenStreetMap. **Desde el sandbox de Claude están bloqueados**: se prueban con respuestas simuladas.

## Cómo probar
- `node --test tests/*.test.mjs` (todas deben pasar).
- En el navegador: `python3 -m http.server 8765` desde la raíz, y Playwright (ya instalado) contra `http://localhost:8765/`, interceptando Open-Meteo, Overpass y las teselas.

## Cómo se publica
- GitHub Pages desde `main` (carpeta raíz). El repositorio tiene que ser público para tener Pages gratis.
- Antes de publicar: `node --test tests/*.test.mjs` y repasar en el navegador. Solo se publica cuando el usuario dice que sí.
- Comparte origen (`*.github.io`) con otros proyectos de la misma cuenta, por eso las claves de `localStorage` empiezan por `tv-` y no hay service worker (un SW de otro proyecto podría borrar su caché). Se instala igualmente desde Chrome o Safari.

## Independencia
- No depende de nada fuera de este repositorio ni nombra a otros proyectos: lo comprueba `tests/pwa.test.mjs`.
- `lib/track.js` (lectores GPX/FIT, `timeline`, `findClimbs`) es el original; `logic.js` lo reexporta.
- `config.js`: `PACING_URL` en `null` oculta los botones que llevaban a otra app.
- Manifest (`manifest.webmanifest`): `id`, `scope` y `start_url` «./».
- Botón «Instalar» en la pantalla inicial (`installRow`, `installApp`): usa `beforeinstallprompt` si el navegador lo da; si no, pasos para Chrome o Safari.

## Decisiones y trampas
- **Strava aparcado a petición del usuario:** se construyó y se revirtió. Strava solo deja conectar a la cuenta de quien registra la app hasta que la revisan. No rehacerlo salvo que se pida.
- **.gpx con horas de paso:** se escriben con fecha del 1 de enero de 2020, porque Garmin Connect rechaza horas futuras. Solo cuenta el tiempo entre puntos.
- **Altitud:** la del archivo (por defecto) o la del terreno (Copernicus vía Open-Meteo, 90 m, no ve puentes ni túneles). Los avisos de muro solo se calculan con la del archivo y poco ruido.
- **Subidas:** detección a dos escalas (puertos y repechos) sobre altitud limpiada; categoría por longitud × pendiente media. Los nombres vienen de OpenStreetMap y se pueden cambiar a mano.
- **Entradas ajenas** (enlaces #p=, archivos subidos): se validan y acotan; nunca confiar en ellas.
- **Avituallamientos de la carrera:** son waypoints de tipo `oficial` (`S.wps`) con `water` (rellenar bidones) y `food` (`no` | `mio` | `suyo`). Vienen de los `<wpt>` del .gpx que parecen avituallamientos (`stationsFromWpts`) o de km escritos a mano (`parseKmList`). `fuelPlan` recibe `stations`: `stationTomas` mueve o añade una toma allí y quita las vecinas; con `suyo` la toma es `AVIT_FOOD` (no sale de la despensa ni de la lista para llevar). El relleno entra en `drinkObj`. El tiempo parado no se suma a las horas de paso. `parseGPX` devuelve `wpts`.
- **Poblaciones en el perfil:** `townsAlong` y `placeTowns`, de la misma consulta de Overpass que las fuentes (caché `tv-osm3`, ahora con ciudades y habitantes).

## Perfil a pantalla completa
Botón del perfil → `<dialog id="pfull">` con la misma `profileSvg` en una ventana `S.pfv = [d0, d1]` (m). Pellizco, arrastre, toque (doble toque = ×2), rueda y teclado (flechas, +, −, Inicio). El eje es siempre en km. La escala vertical y las tomas se fijan durante un gesto (`PF.yr`, `PF.feeds`). Los plegables se recuerdan entre rutas en `tv-open`.

## Vista rápida, sin conexión y GPS

> Vista rápida se retiró en la v155. Se conserva como historial.
- **Vista rápida** (`renderQuick`, `<dialog id="qv">`): la hoja de ruta entera por horas, con los hidratos de cada hora frente a su objetivo, lo próximo («Ahora»), agua, totales, puertos y el tiempo resumido en una línea. La tabla hora a hora y «Qué llevas» van en `<details>` cerrados. Las funciones puras están en `logic.js` (`quickView`, `qvHours`, `wxSummary`, `nextUp`, `routePos`).
- **GPS** («Ver dónde voy»): solo se enciende al pulsar el botón, se apaga al cerrar o al ocultar la página y no envía nada fuera del móvil. Con una posición válida manda el GPS sobre el reloj (ir más lento que el plan es lo normal). `routePos` busca la posición cerca de donde se esperaba para no confundir la ida con la vuelta; una lectura de más de 2 min no se muestra.
- **Previsión guardada** (`tv-prevision`, una sola entrada: la última ruta): clave = coordenadas de las muestras + día, así que no vale para otro sentido, tramo o día. Sin red se usa y se avisa («Previsión guardada el…»); con red se cambia por la nueva. Una respuesta que llega tarde (la clave ya cambió) se descarta.
- **Firme (superficie)**: si falla un trozo de la consulta, los buenos se guardan y el reintento pide solo los que faltan (`miss:1`).
- **Service worker** (`sw.js`): guarda todo lo que carga la app (`PRECACHE`; una prueba exige que no falte nada) y la sirve sin red. Con red va primero la red (3 s para la página, 12 s para el resto) y la copia es el respaldo; un 404/503 pasajero no se entrega si hay copia buena; las páginas con `?parámetros` comparten la copia de `index.html`. No guarda mapas ni peticiones de otros orígenes. **Al publicar cambios que añadan archivos, súbele el número a `CACHE` (`tv-v1` → `tv-v2`)**; las cachés `tv-` antiguas se borran solas. Riesgo conocido: con una conexión muy lenta puede mezclar un módulo nuevo con otro viejo hasta la siguiente carga.

## Plan inteligente (tomas, agua, sodio) y ropa
- **Terreno minuto a minuto** (`terrainMinutes`, `terrainIn`): pendiente y velocidad de ese minuto y del siguiente (vale el peor). Clases en carretera: `ok` (−5…+5 % y ≤ 45 km/h: una bajada suave es buen sitio para comer rodando, con las manos libres), `regular` (solo gel o bebida: −5…−6,5 %, o 45–47 km/h en bajada), `malo` (bajada < −6,5 % o > 47 km/h, rampa > 8 %), `prohibido` (bajada < −8 % o > 50 km/h, rampa > 12 %) y `parada`. En gravel y MTB los umbrales son los estrictos de antes (`ok` solo hasta −1,5 %, `malo` desde −3 % o 40 km/h). Los sólidos se admiten hasta −4 % y 45 km/h. `before`: `'puerto'` si en los próximos 5–45 min hay una subida de ≥ 150 m y > 4 % medida desde el punto más bajo de la ventana (coste −20, el texto de la toma dice «antes del puerto: llegas con energía»), `true` si es una subida de > 5 % (−8). Es la única medida de terreno para colocar tomas, elegir alimento y mostrar el contexto de cada toma.
- **Tomas** (`smartTomaTimes`, en `feedingPlan` con `smart`): programación dinámica por tramos. Parte del reparto ideal (primera a los 25 min, luego cada `every`), huecos entre 0,6 y 1,4 veces el intervalo, última ≥ 5 min antes de llegar. Las paradas con comida son puntos fijos y cada tramo se resuelve aparte. Sin altitud sale el reparto uniforme. Cada toma lleva `why` (por qué se movió) o `stuck` (sin sitio mejor).
- **Cantidades de cada toma** (`fuelPlan`): el reparto es por objetivo ACUMULADO hasta la mitad del tramo hasta la siguiente toma (comida y bebida en el mismo instante), con redondeo a la unidad más cercana, no «hasta la siguiente toma» entero (eso cargaba la primera toma y dejaba huecos). La cadencia se ajusta al tamaño de lo que llevas (`unitCadence`: unidades enteras por toma, entre 0,75 y 1,5 veces la pedida, 20–45 min, y las que no dividen la hora pierden un poco). Ninguna toma se queda sin alimento mientras el total de la salida no esté cubierto; una parada «lo que dan» o «te lo traen» cuenta al mismo ritmo y las tomas siguen después. Con «mi hora tipo» nada de esto se aplica. `fuelPlan` devuelve la cadencia real en `.cadence` (la app la guarda en `S.fuelCad` y la enseña en «Cómo hace el plan»). El ajuste solo se hace con la cadencia por defecto (`autoCadence: S.every === 30`): si eliges tú otra, se respeta tal cual. Con ≤ 50 g/h de comida el techo sube de 45 a 60 min, y los hidratos de la bebida se restan como media de toda la salida (no de la primera hora). Una toma que el redondeo deja vacía solo se salta si ya vas por delante del objetivo de la SIGUIENTE toma; si no, una unidad como mínimo. Se añade una toma final (a `endGapMin` de la meta) si queda sitio tras la última ideal. `fuelTotals`: una hora es «floja» (`hours[i].low`) solo si baja del 80 % Y las dos horas seguidas tampoco llegan al 80 %, porque con cadencias de 35 min unas horas llevan una toma y otras dos.
- **Agua** (`smartRefills`, `drinkMode()`): en «Inteligente» (por defecto si no hay rellenos a mano) los rellenos salen de la simulación de bidones: el último punto de agua antes de quedarse seco con 15 min de reserva, preferencia por justo antes de una subida larga. `refillsNow()` devuelve los calculados; editar a mano pasa a «Manual» copiándolos (`drinkToManual`). Las fuentes de OSM solo valen en el paso más cercano del track (ida y vuelta: solo la ida).
- **Sodio**: con objetivo (`naTargetNow`), las pastillas de sales se añaden cuando lo acumulado (comida + bebida) va por debajo del 90 % de lo que toca, con tope de 2 por toma y de stock.
- **«Crear tu TactikVelo»** (antes llamado «Crear táctica»; ahora todos los textos dicen TactikVelo: «TactikVelo creado hh:mm», «Deshacer TactikVelo». Y antes «Plan inteligente» y «Refrescar el plan»; un solo botón fijo en la cabecera del plan, y otro en la barra de la sección 4, que ya no es fija). Sin nada a mano lo hace todo sin preguntar; con algo a mano (tomas, hora tipo, rellenos, bidones, ml/h, sodio) abre un diálogo con «Solo las tomas» (rehace las tomas y mantiene lo demás; solo sale si hay tomas a mano), «Todo» (lo de abajo) y «Cancelar». Desde la cabecera, al terminar baja a «Qué ha decidido el plan». La barra de estado dice la verdad: «Táctica creada HH:MM», «Plan al día» o «Editado a mano: tus cambios de despensa y de objetivo no llegan a las tomas hasta que crees la táctica» (con las tomas a mano, el plan no se rehace solo). «Deshacer» tiene un solo nivel (la última acción de la táctica) y restaura también la hora de «Táctica creada». Los bolsillos del inventario son opcionales (preferencia `tv-bolsillos`, apagada); al cambiar el interruptor se pierden las marcas de las casillas del día, porque sus ids llevan el bolsillo. **El botón de la cabecera es el único control con relleno volt (borde y tinta marino); no extender a otros botones.** Por debajo de 400 px solo lleva el icono. Lo que hacía el «Plan inteligente»: activa tomas, agua y sodio orientativo, avisa de lo que se pierde (tus tomas, tu hora tipo, tus rellenos) y guarda en memoria una instantánea para «Deshacer» (no sobrevive a recargar). **Decide** tomas, ml/h (orientativos por temperatura y sudor), bidones (`R.smartBottles`: nº al salir = min(sitios, ceil(necesidad/tamaño); hidratos en bebida 35 % del objetivo, 50 % con ≥25 °C, tope 80 g/L; sodio hasta 800 mg/L), rellenos (de agua) y sodio; **respeta** la despensa, el tamaño de tus bidones (`F.bottleMl`), los sitios de la bici y las fuentes que descartes (`F.avoid`). Los bidones del plan (`F.bottlesMode='smart'`) se recalculan solos en `syncBottles()` (al empezar `update()`, nunca al pintar) cuando cambian agua, temperatura, objetivo, sodio, sitios o tamaño; tocar un bidón los pasa a manual (`bottlesManual()`) y «Que los decida el plan» los devuelve. Las rutas guardadas antes arrancan en manual. Los rellenos son de agua por defecto (`F.refillWith='agua'`); la casilla «Los rellenos llevan polvo» (`F.refillPowder`, `refillWith='igual'`) los hace como los bidones de salida y la lista para llevar añade los sobres (`powderSachets()`: un sobre por bidón rellenado). Tras pulsarlo sale el bloque «Qué ha decidido el plan» (`planReportHtml`, con `R.planSummary`) al principio de la sección 4: hidratos g/h frente al objetivo, tomas, agua y sodio con los mismos números que el resto de la sección, y lo que no ha tocado. Solo se ve mientras el plan sea automático (sin tomas propias, hora tipo ni rellenos a mano).
- **Qué ponerse** (`clothingTips`): solo salidas de 2 h o más. Frío al salir, caída brusca de sensación térmica (chaleco antes de bajar), frío en la cima, lluvia, viento fuerte, calor, UV y noche. Orientativo. Sale en la sección 3 y en la vista rápida; no hay detección de costa o montaña: solo lo que dicen la previsión y la altitud.

## Cuánto dura cada bidón (barra de tomas, sección 4)
- `drinkPlan` da un `id` a cada llenado y marca en cada tramo si el bidón se vacía (`empty`) o cómo acaba (`ends`: relleno, cambio, meta). `bottleSpans(drink, total)` los agrupa en barras y calcula los tramos sin agua (puede haber varios).
- La barra de tomas (`waterLaneHtml`) dibuja un carril entre las tomas y el perfil: una barra por bidón con «600 ml · 2 h» y «se acaba HH:MM» si cabe, y rayado en `--bad` donde no hay agua. Neutro, sin color nuevo; es `aria-hidden`, el texto accesible es la línea de «Bidones y agua» («A 300 ml/h, un bidón de 600 ml te dura 2 h»).
- Los avituallamientos con agua (`stationRefills`) también salen como relleno en la barra.

## Cabecera
- El disparador del menú es la marca (`#menubtn`) con un icono de tres líneas a la izquierda (`.burger`, solo CSS, 20 px dentro de un botón de 44 px); con el menú abierto pasa a aspa y el chevrón ya no existe.

## Roadbook de la vista rápida (tabla)
- La hoja de ruta de la vista rápida es una tabla de 4 columnas: `KM TOTAL` (con la hora de paso debajo) · `PARC.` · icono · `DETALLE / NUTRICIÓN / PACING`. La cabecera es pegajosa y está dentro de `.qv-table`, que solo envuelve la tabla.
- **Km parcial:** `R.qvPartial(filas, { from })` sobre las filas que se ven (tras ocultar las de sin acción). `from` lo da `quickView`: tu posición con GPS; si no, la última fila ya pasada; antes de salir, 0.
- **Barra de color por tipo** (`R.qvTone`): volt = comer, cian = agua, rojo = muro, color de categoría = subida, gris = salida/meta/otros. El volt y el cian van como relleno con filete marino. El color nunca es lo único: cada fila lleva icono con `aria-label` con el tipo.
- **Muros** (`R.wallRows`, dentro de `hojaRutaRows({ walls })`): solo ≥ 12 % de media; los que están a menos de 1 km se juntan en una fila (largo sumado, pendiente media ponderada); como mucho 8, los más duros. Un muro dentro de un puerto con categoría no tiene fila: se anota en el detalle del puerto («incluye 180 m al 12,9 % en el km 12,0»). Sin altitud fiable no hay filas y se avisa («Sin avisos de muro: …»). El texto es solo dato, sin consejos.
- **Interruptor** «Ocultar tramos sin acción (N)»: activado por defecto; con 0 filas que ocultar sale desactivado. Sustituye al botón «Mostrar puntos sin acción».
- **Barra fija de abajo** (`.qv-wakebar`, hermana de `.qv-body`): «Ver dónde voy» (GPS) y «Pantalla encendida [ON/OFF]» al 50 %; si falta uno, el otro ocupa todo. Solo sale si hay GPS o Wake Lock.

## Divulgación progresiva (tiempo y vista rápida)
- Sección 03: la leyenda del fondo de viento sale una sola vez arriba de las gráficas (dentro de `chartsHtml()`, solo con «Perfil de fondo»); cada gráfica solo nombra sus series. Por defecto viento, temperatura y lluvia/nubes; «Más datos (humedad, UV)» añade las otras dos.
- Vista rápida: se esconden los puntos sin acción (`R.qvActionable`: toma sin alimentos, parada sin parada/agua/comida). Se agrupa por horas con todas las filas y se filtra después, así una hora floja sigue viéndose; la marca «siguiente» pasa a la primera fila visible. Botón «Mostrar puntos sin acción (N)» (`QVS.all`, en memoria). `nextUp` ya no cuenta tomas vacías.


## Avisos de seguridad, km compartido y plantillas (diciembre)
- **Reglas de riesgo** (`R.riskRules`, pura): rachas (>50 km/h aviso, >75 peligro), sensación bajo cero (peligro en una subida o en los 6 km tras la cima), rachas laterales en la cima de un puerto con categoría (≥65), tramo sin agua con ≥28 °C (usa `bottleSpans`, no recalcula), muro con viento de cara ≥35 y sodio del plan por debajo del rango con ≥30 °C. Solo datos y una acción; no repiten «Qué ponerse» (`ref: 'ropa'` enlaza ahí). Se ven bajo el título de la sección 1 (3 y «N más»), en el resumen cerrado (la más grave) y en la vista rápida; «Ocultar» se guarda por ruta (`S.riskOff`) y vuelve si sube la gravedad.
- **Km compartido:** tocar una gráfica del tiempo, el perfil, el mapa o una fila de la vista rápida fija `S.cursorD` (`focusAt`); la vista rápida marca la fila más cercana y baja a ella al abrir (solo antes de salir). `reverse` limpia el cursor.
- **Etiquetas de km del mapa:** el paso sale de los metros por píxel (no de las curvas): alejado, cada 40 u 80 km; se apartan de puertos, tomas, fuentes y waypoints (al otro lado del track antes de quitarlas).
- **Hidratos:** tres plantillas (Rodaje suave 40, Ritmo de marcha 80, Competición/Ultra 100 g/h) más «Manual»; un toque rehace el plan. El sodio sale de la temperatura, no de la intensidad.
- **.gpx:** por defecto solo las fuentes en las que rellenas según el plan (`usedFountains`, ≤300 m de un relleno o de recoger un bidón; un solo aviso por sitio), con la opción secundaria de todas las demás.
- **.FIT (curso nativo)** (`fit.js`, `buildCourseFit`, módulo puro con CRC y mensajes file_id, course, lap, event, record y course_point): los records llevan `timestamp`, lat/lon, altitud y distancia; con «Horas de paso» activo van con el ritmo previsto y la fecha de 2020 (la misma `pastStart` que el .gpx) y la capacidad «tiempo»; sin ellas, 25 km/h constantes y sin esa capacidad. Cada aviso del .gpx pasa a `course_point` en su coordenada y distancia con su icono: comida `food`, agua y fuentes `water`, muros `danger`, waypoints propios `generic`, inicio de subida con la categoría del puerto (`fourth_category`…`hors_category`) o `summit` si no la tiene. Nombres de ≤15 caracteres ASCII y como mucho 250 avisos (límite del Edge). `exportData()` es la fuente común del .gpx y del .fit.
- **Mejor hora: viento por salida** (`R.windKm`, `R.windInsight`): para cada hora candidata del día (con luz y con previsión para toda la ruta) se cruza el rumbo de cada tramo con el viento previsto a su hora de paso: km de cara, a favor y racha máxima (cada muestra manda sobre el tramo que la rodea). Arriba sale «Optimización de viento» si otra hora ahorra >10 km de cara (o >5 km/h de media) frente a la tuya, con «Aplicar hora recomendada». «Riesgo rachas» (ámbar ≥65, rojo ≥80 km/h) se marca con cualquier racha de ese valor en la ruta: no se conoce la exposición del terreno.

## Equipo para la salida (checklist)
- `R.gearList` (logic.js) saca los ítems de la ruta y la previsión: sensación mínima de **toda la ruta** (<10 °C manguitos y chaleco, <5 °C guantes largos y braga/gorro), «Cerrar el chaleco en la cima» (bajada de más de 12 min con menos de 12 °C, medida con `R.longDescents`), luces (margen al ocaso <45 min, llegada de noche o salida antes del amanecer), lluvia ≥40 %, UV ≥7. Sin previsión solo salen las luces y la base.
- «Qué ponerse» (`clothingTips`) nombra las prendas con los mismos umbrales de frío al salir: <10 °C manguitos y chaleco, <5 °C guantes largos; de 10 a 12 °C avisa de que no hacen falta manguitos (hay un test que lo vigila).
- «Ruedas de perfil alto» no es un ítem: es un aviso y ya lo da `riskRules`.
- Estado en `tv-equipo-<idRuta>` (`{day, done, manual}`): las marcas valen solo para ese día (`R.mergeGear`); los ítems de la base ocultos van en `tv-equipo-base` (por usuario). Al borrar una ruta reciente se borra su clave. No va en el enlace del plan.
- Se pinta solo en la sección 05 (bloque `f-equipo`). La vista rápida muestra «Equipo clave» con los ítems críticos sin marcar y un botón a ese bloque.

## Inventario de salida
- `R.inventory` (logic.js) convierte el plan en «En la bici» (bidones que salen contigo y los que coges) y dos bolsillos del maillot por horas reales (corte por la mitad de los gramos, en el hueco más grande cercano). No cuenta lo que te dan en un avituallamiento ni las tomas solo de bebida. Resumen «Total cargado … | Objetivo ruta …» y aviso ámbar si hasta el primer avituallamiento no llegan los hidratos.
- Una sola fuente para el bloque `f-lista` de la sección 4 y para «Qué llevas» de la vista rápida (`invData`, `invHtml`). Las marcas van en `tv-inv-<idRuta>` (`{day, done}`) con la misma regla del día que el equipo; se borran con la ruta.
- El tamaño del bidón y la bebida se cambian en «Bidones y agua» (no hay selector duplicado). El sodio va en mg.

## Chuleta de tubo a escala real
- `R.tubeStrips` reparte las filas de la chuleta en tiras de 6; `tubo-tiras.js` dibuja cada una a 300 ppp (413 × 1772 px = 35 × 150 mm) con el texto como se lee desde el sillín, y `pdf.js` (puro, probado en Node) las coloca en un A4 con regla de 5 cm para comprobar que se imprimió al 100 %. Botón «Imprimir tiras a tamaño real (PDF)» en la hoja de la chuleta de tubo. El PNG no lleva tamaño fiable, por eso el PDF.
- Los dos ficheros nuevos están en `sw.js` (`CACHE` = `tv-v4`).

## Sección 4: orden y grupos
- Tres grupos con cabecera de una línea (`FA(..., group)` la pinta entre el cierre del bloque anterior y el siguiente; no lleva la clase `fsub`, así no entra en la numeración): **Ajustes del plan** (hidratos por hora, despensa, mi hora tipo, reparto de las tomas), **En la ruta** (paradas, bidones y agua) y **Resultado** (totales y sodio, tomas, inventario). `MENU_BLOCKS` sigue el mismo orden.
- Las gráficas del tiempo ya no se amplían ni tienen la casilla «Perfil de la ruta de fondo»: el fondo siempre se pinta y la leyenda del viento sale una vez.

## Agua orientativa sin tope
- `R.fluidRange` ya no limita el máximo (antes 1000 ml/h con sudor normal y 1200 con mucho, y el punto medio a 900): solo queda el mínimo de 250 ml/h. A 38 °C con mucho sudor sale hasta 1250 ml/h. Lo que escribe el usuario en «Bebes … ml/h» sigue acotado entre 200 y 1500.

## Avisos de la salida en una línea
- En el resumen de arriba mandan los datos de la ruta (salida, llegada, duración, desnivel, viento, media). Los avisos de seguridad van debajo, en una sola línea plegable (`details.riskbar`, clave `risk`): contador de peligros y avisos + el más grave; al abrir salen todos con «Ocultar» y el enlace a su bloque. Después, «Vista rápida».

## Veredicto de la salida y riesgo de barro
- `rideVerdict` (logic.js) junta los umbrales en `VERDICT_LIMITS`: **PRECAUCIÓN** (ámbar) con rachas > 50 km/h, sensación < 5 °C, lluvia > 40 %, ocaso a < 45 min de la llegada, salir antes del amanecer o «posible tormenta» (un solo tramo con código 95). **NO-GO** (rojo) con rachas > 75 km/h a menos de 3 km de una cima con categoría, tormenta prevista (código 96/99, o 95 con lluvia ≥ 50 % o en 2 tramos o más) o llegar de noche.
- **Sin previsión no hay veredicto**: `rideVerdict` devuelve `null` y la tarjeta no sale (no se puede decir «GO» sin datos). Con previsión guardada, la línea lo dice («previsión guardada del …»).
- Los avisos `safetyAlerts` y `riskRules` usan los mismos umbrales (50 aviso, 75 peligro), para que la tarjeta y los avisos no se contradigan.
- La tarjeta (`verdictHtml`) sale bajo los datos de la ruta de la sección 1 y arriba de la vista rápida.
- **Barro** (solo gravel y MTB, `S.pace.terrain`): lluvia de los 3 días anteriores y, desde la v146, del **día de la salida** hasta la hora de salir (`mudTotal`), en el centro de la ruta (`mudUrl`/`parseMud`/`mudRisk`: < 5 mm bajo, 5–20 medio, > 20 alto). Solo se calcula si la salida está entre hoy y 6 días vista; con días futuros incluye la previsión y lo pone («incluye previsión»). Es una petición aparte de la previsión horaria (`past_days` desplazaría los índices horarios) y se guarda en `tv-barro` con clave `id|día`, con 10 s de espera máxima y reintento al volver la conexión.
- «Disciplina»: el selector Carretera/Gravel/MTB ya existía (`S.pace.terrain`, `TERRAIN` en lib/track.js: velocidad, rodadura y aerodinámica). El aviso de rachas laterales en la cima habla de ruedas de perfil alto (> 45 mm) solo en carretera; en gravel y MTB el barro sustituye a ese aviso.

## Hoja de ruta por horas, y limpieza al exportar
- **Hoja de ruta de las tomas** (`hojaRutaHtml`): las filas se agrupan por hora de salida con `R.hojaRutaHours`. Cada hora lleva una barra: relleno sólido = hidratos de la comida, rayado = hidratos de la bebida, raya blanca = objetivo (`fuelTotals().hours[]` trae `food`, `drink`, `hc` y `target`). Una hora sin tomas sale igual y dice por qué («sin tomas» o «la bebida ya cubre la hora»). En esta lista **solo van las tomas** (y las paradas donde se come), con su hora y su kilómetro: nada de subidas, repechos, rellenos, waypoints ni viento; eso se ve en el perfil y en la barra de arriba. `hojaRutaRows` sigue devolviendo todo (la usa la vista rápida) y los repechos solo con `repechos: true`.
- **Por qué puede haber horas sin comida:** el plan resta de lo que toca comer lo que ya aportan los bidones (`drink.hcAt`). Con bidones muy cargados (p. ej. 400 g cada uno) la bebida sola pasa del objetivo y no hay tomas; la barra por horas lo deja a la vista.
- **Waypoints propios:** con 3 o más, la sección 5 ofrece «Quitar todos los de» por tipo (sin las paradas oficiales, que son datos del plan y se quitan una a una).
- **Simplificar al exportar:** selector «Puntos del track en el archivo» (3.000, 2.000 o 1.000; solo si el track tiene más). Usa `simplifyRoute` (Douglas–Peucker con altitud ×3) y solo cambia el .gpx y el .fit: el track de la pantalla no se toca. Los avisos conservan su posición, y las horas de paso se recortan con los mismos puntos.
- **La bebida y el reparto de comida** (`fuelPlan`): la bebida resta de lo que toca comer, pero como mucho el 50 % del objetivo (`drinkCredit`). Sin ese tope, unos bidones muy cargados (p. ej. 60–90 g/h) dejaban 2–3 horas seguidas sin comida y nada al final de la salida. Con él, ningún hueco pasa de ~60 min. El total de hidratos puede quedar por encima del objetivo si los bidones son muy cargados; la pantalla ya avisa («la bebida sola pasa del objetivo»).
- **Fuentes de agua** (ya no hay tarjeta aparte en el mapa): viven dentro de «Bidones y agua» (`fountainsPickerHtml`, plegable `f-agua`). Cada fila: km, nombre, hora, distancia a la ruta y «Rellenar aquí» (o «Quitar relleno» si ya hay uno a ≤ 300 m) y «No usar». Ver las fuentes en el mapa y el perfil es la capa «Fuentes» del panel de capas. La carga y los errores repintan con `renderRest()` (guarda el scroll de la lista, `#fpick`). «Otro km» sigue en `#refill-km`.

## Vista rápida (salidas de 2-3 h)

> Retirada en la v155. Se conserva como historial.
- Tercer botón del selector de vista: **Sencilla · Rápida · Completa** (`S.view`: `sencilla`, `rapida`, `completa`; lo guardado como `sencilla` sigue valiendo). La vista rápida **no cambia ningún ajuste**: solo esconde por CSS (`#rest[data-vista="rapida"]`, en `css/estilo.css`) lo pesado. La lista de bloques escondidos es `QUICK_HIDDEN` en `logic.js` y hay una prueba que comprueba que el CSS la cubre.
- **Se queda a la vista:** veredicto y avisos de la sección 1, mapa y perfil, «Qué ponerse», hidratos por hora, bidones y agua (con la lista de fuentes plegada), «Qué llevas», los botones de descarga (.fit/.gpx), el equipo y «Pásasela a tu grupeta». **Se esconde:** gráficas y tabla del tiempo, despensa, mi hora tipo, reparto, paradas, totales, tomas una por una, enlace del plan y «Después de la salida». Un bloque con un aviso dentro (`.warn-inline`) se queda a la vista.
- Con menos de 2 h «Qué ponerse» solía salir vacío: en la vista rápida el mínimo baja a 60 min.
- Ir desde el menú a un bloque escondido pasa a la vista completa y avisa («Pasamos a la vista completa para ver eso»).
- **Cuidado:** no pongas `data-view` en ningún contenedor: el manejador de los botones de vista (`closest('[data-view]')`) se tragaría todos los clics de dentro. El contenedor usa `data-vista` (hay una prueba).

## Servicios cerca de la ruta (puntos offline)
- **Qué son:** bares y cafeterías, tiendas, talleres de bici, baños y refugios a ≤ 400 m del track (OpenStreetMap). `logic.js`: `serviceKind(tags)`, `servicesQuery(points)` (una consulta por cada 40 km, con la polilínea en `around`, un punto cada 500 m), `trimServices` (guarda solo lo justo, con tope por tipo) y `parseServices` (km, desvío, nombre o el tipo si no tiene).
- **Consulta aparte de las fuentes y caché propia** (`tv-servicios`, hasta 10 rutas): si esta búsqueda falla no se pierde nada de lo otro, y viceversa. `fetchServices` va después de fuentes y firme, trozo a trozo con 1,5 s de pausa; si falla un trozo se guarda lo demás con `partial` y los índices que faltan (`miss`, `n`) y «Volver a buscar» pide solo esos. Lo guardado se ve siempre, también sin conexión. El tope por tipo (`capServices`) se aplica una vez a toda la ruta, y `parseServices` descarta lo que queda a más de 450 m del tramo elegido. Una búsqueda en marcha se anula al abrir otra ruta (`SV_TOK`). Ojo: volver a subir el mismo GPX crea una ruta nueva (id nuevo) y no reutiliza la caché; para recuperarla hay que usar «Seguir con la última» o las recientes. Una vez guardados, la lista y las marcas del mapa funcionan sin conexión.
- **Dónde se ve:** bloque plegable «Servicios cerca de la ruta» (`f-serv`) dentro de «Bidones y agua», con filtro por tipo, buscador por nombre (solo oculta filas: no se rehace la lista, así no se pierde el foco) y «Rellenar aquí» solo en bares y tiendas (el relleno lleva su nombre). En el mapa, capa «Servicios» (apagada de serie): puntos pequeños sin texto para no pisar los km.
- **Lo que no hace:** los bares y las tiendas nunca entran en los rellenos automáticos del plan inteligente (no sabemos si están abiertos). `opening_hours` se muestra tal cual viene de OpenStreetMap, sin interpretarlo.
- **Cancelación y paralelo:** `ROUTE_CTL` es un `AbortController` por ruta abierta (`openRoute` aborta el anterior y reinicia `fLoading`, `sLoading` y `svLoading`). `overpass(query, timeout, signal)` y `sleep(ms, signal)` son cancelables: una consulta cancelada devuelve `{ aborted: true }`, sin reintento ni servidor de respaldo. Fuentes, firme y servicios guardan la señal al empezar y, tras cada `await`, salen sin tocar estado ni caché si se canceló (así las fuentes de una ruta no se guardan con el id de otra). Firme y servicios tienen un controlador hijo (`SURF_CTL`, `SV_CTL`, enlazado a mano porque `AbortSignal.any` no existe en iOS 16): invertir y «Volver a buscar» el firme abortan el suyo y ponen `sLoading=false` antes de pedir de nuevo. Al arrancar, fuentes va primero y, al acabar, firme y servicios salen a la vez (dos consultas simultáneas a Overpass; si dice «ocupado» hay reintento a los 4 s y servidor de respaldo).

## Perfil y mapa: línea dura, quiebros y etiquetas de muro
- **Perfil** (`profileSvg`): contorno de 2 px en `--prof-line` (marino), unión en ángulo con `stroke-miterlimit` 2. Los puntos van solo en los quiebros: `R.simplifyIdx` (Douglas–Peucker en píxeles, tolerancia 2 px en el perfil entero y 1,6 en la lupa, como mucho 40 y 60 puntos) sobre la misma línea que se pinta; no se repiten los de la cima de un puerto con número.
- **Etiquetas `MURO 14 %`** (pegatina blanca, filete marino, barra roja a la izquierda; solo datos): salen de `R.wallRows`, las mismas filas que la hoja de ruta de la vista rápida. En el perfil entero, los muros fuera de puertos; los de dentro de un puerto con categoría, solo en la lupa y en pantalla completa con detalle. Se colocan con `R.placeTowns` (de más a menos duro) y se apartan de los números de subida. El trazo rojo de los muros sigue en bruto (`--bad`).
- **Mapa** (`drawWallTags`, capa propia `wallLayer`, se rehace en `zoomend`): la misma etiqueta con zoom ≥ 12 (los de dentro de un puerto, con zoom ≥ 14), apartada 30 px de los números de subida y 64 px de otra etiqueta. Es un marcador con `title`/`alt` y `tabindex` (teclado); el popup solo lleva km, hora, largo y pendiente media y máxima.
- En modo Track las flechas de viento miden 20 px; la zona táctil sigue en 40 px.


## Ficha y despensa sin emojis (iconos de línea)
- **Ficha para compartir (`card.js`):** en claro, como la app. Fondo `#F4F6F8`, tinta marino, títulos en mayúsculas condensadas (Saira), marca sobre un cuadrado marino, mapa sin filtro nocturno ni velo, track con borde marino y los colores de viento de la app (`#d92d20`, `#e07a14`, `#16a34a`, `#7a8594`). Series de las gráficas: `#006B82` y `#C2600C` a trazos.
- **Alimentos:** ninguna plantilla lee ya el campo `icon` de un alimento (se conserva en los datos por compatibilidad con despensas y enlaces guardados). El icono sale del tipo con `R.foodGlyph(food)` (gel = rayo, sólido = cubiertos, bebida = bidón, agua = gota, sales y cafeína = pastilla). El editor de la despensa ya no pide icono.
- **Tomas:** `tomaIcons(f)` devuelve claves de icono (`['bolt','fork']`), no texto; cada sitio las pinta a su manera (HTML con `ic`, trazo SVG en el perfil con `pIcon`). El marcador del mapa lleva `title` con la hora y el km.
- **Chuleta de comida:** sin icono por línea. La prueba de `tests/marca.test.mjs` impide emojis (rangos 1F300-1FAFF y 2600-27BF) en `card.js`, `chuleta.js` y `tubo.js`.
- **Sin emojis en la interfaz:** los tipos de waypoint (`WP_TYPES`, la segunda posición es la clave del icono de línea y `wpIc(id)` lo pinta), la tabla del tiempo (`R.weatherLabel` devuelve `[clave, texto]`), el texto de compartir (solo texto) y los avisos (⚠ ✂ ✔). La prueba de `tests/marca.test.mjs` cubre también `app.js` y `logic.js`; solo permite los campos de datos `icon: '…'` de los alimentos, que se conservan por compatibilidad con lo guardado y no se leen.

## Exportación al ciclocomputador
- Los muros del .gpx/.fit son los mismos que la vista rápida: `exportWalls()` = filas de `R.wallRows` (juntos si están a menos de 1 km, como mucho 8) más el más duro de cada puerto. Antes se exportaba cada tramo suelto y el recuento no cuadraba.
- La nota bajo «Descargar .FIT» (`fitNote()`) cuenta lo que lleva el archivo por tipo (comida, agua, subidas, muros, tuyos) con la misma lista que `exportFIT`, y avisa si pasa del límite (200 desde v144).
- La caché de la simplificación (`exportIdx`) depende también de `S.reversed` y `S.range`: invertir la ruta ya no reutiliza índices del otro sentido.
- Línea técnica del briefing (`.tline`): `duración // km // +desnivel // disciplina`, y «tramo de N km» si hay un tramo elegido.

## Inventario de salida: cuadra con el plan de ingesta
- «Llevas» suma lo que bebes de cada origen según `drinkPlan` (cada bidón y cada tramo `leg` llevan `src`: `start` al salir, `refill` en recargas, `pick` si lo coges por el camino) más el maillot, y las paradas aparte. `invData()` calcula `drinkBySrc` desde `drinkObj().legs` y se lo pasa a `R.inventory`. Así el total coincide con lo que dice el plan de hidratos (comprobado: 449 = 449 g y 463 = 463 g).
- La barra tiene dos trozos nuevos: «En recargas» y «Bidones que coges». La fila del bidón que coges muestra sus hidratos y su sodio. Una nota avisa de que bidones y recargas son lo que da tiempo a beber, no lo que llevan.
- `warn` («cubres X g hasta el primer avituallamiento») sigue usando solo lo cargado al salir. Sin `drinkBySrc` (pruebas o plan sin activar) `inventory()` se comporta como antes.
- Las tomas de tipo bebida (isotónica, energética) también suman a «Llevas» (trozo «Bebida en tomas»), como en `fuelTotals`. El aviso de falta de carga habla de lo cargado al salir hasta la primera parada o recarga con hidratos (`firstStopMs` incluye esas recargas). La nota explicativa sale también cuando un bidón al salir no se termina.

## Gráficas del tiempo apiladas
- Las gráficas van en un solo bloque (`#wstack`): una leyenda de viento arriba, las horas solo en la primera gráfica y **un solo eje de km** bajo la última (`chartKmAxis`, 4 marcas como mucho y la última siempre es el total).
- El cursor es **una línea de 1 px superpuesta** (`#wcross`), no un dibujo dentro de cada SVG. `focusAt` llama a `chartCursorUpdate()`, que solo mueve la línea y cambia los valores (`data-wval`), sin repintar los SVG. Si el bloque no existe, cae a `renderCharts()`.
- Los valores de cada serie salen de `valueAt` en el instante del cursor y llevan su muestra de color: sustituyen a la leyenda de cada gráfica.
- `.wstack` usa `touch-action: pan-y`: el arrastre horizontal marca el punto y el vertical sigue moviendo la página.

## Vista histórica de capas del Planner

Desde v114 esta vista se abre desde los ajustes de En ruta en Planner con el seguimiento detenido. Las notas siguientes documentan el funcionamiento anterior.

- Entrada: menú de la cabecera → «En ruta», o el botón «En ruta · mapa y panel» bajo «Vista rápida». Salida: botón «Salir», Escape o «atrás» (se añade una entrada de historial al entrar). No se guarda: al recargar se vuelve a la página.
- **La página de secciones no cambia.** El mapa Leaflet (`#mapwrap`) se **mueve** a `#er-map` y vuelve a su sitio con un marcador de comentario (`ER.ph`); después se llama a `invalidateSize()`, `windAnimToggle()` y `windCanvasReset()`. Las gráficas y la hoja de ruta **no se mueven**: se pintan otra vez en `#er-charts` y `#er-road` (ids únicos; las gráficas se identifican por clase, `.wroot`, y `chartCursorUpdate` actualiza todas las que haya).
- `renderHome`, `renderSetup` y `renderPlan` llaman antes a `enrutaExit({ silent: true })` (hacen `map.remove()` y reescriben `main`), y `goTo` sale del modo antes de ir a una sección.
- Panel inferior de tres alturas (`collapsed` 136 px, `half` ≈50 %, `expanded` ≈90 % o lo que deja la barra superior). Solo el tirador arrastra (`touch-action: none`, captura de puntero, snap con `R.sheetSnap`); Intro/Espacio y las flechas lo cambian con el teclado. El mapa ocupa lo que deja libre el panel colapsado, así que la atribución de OpenStreetMap se ve en ese estado y se repite en el tirador.
- Colapsado: línea de datos del km marcado (`R.kpiLine`) y un perfil mínimo arrastrable. Medio: gráficas apiladas. Expandido: la hoja de ruta de la vista rápida (`renderQuick` pinta en `#er-road` cuando el panel está abierto y `qvLive()` mantiene vivos el reloj, el GPS y la pantalla encendida).
- `selectedKm` es `S.cursorD` y solo se escribe en `focusAt`. Desde el perfil mínimo y desde las filas de la hoja de ruta, el mapa se centra en el punto por encima del panel (`mapCenterOn`).
- Dentro del modo no está el panel «Más» de capas (los cuatro chips sí) ni se tocan las secciones.

## Tipografía
- Títulos: Saira; texto: Inter; **cifras: JetBrains Mono** (`--mono`, fichero variable `fonts/jetbrains-mono-latin-wght-normal.woff2`, licencia OFL en `fonts/LICENSE-JetBrainsMono.txt`, tomado del paquete npm `@fontsource-variable/jetbrains-mono` 5.3.1). Los tres van en local y en la caché sin conexión (`sw.js`, `CACHE` = `tv-v7`).
- Los lienzos de la ficha, la chuleta y las tiras usan Inter y Saira; ninguno dibuja con la monoespaciada.

- «En ruta» también se abre desde la tarjeta del mapa (sección 02): botón «En ruta · mapa y panel» bajo los chips de capas y un icono en la barra de herramientas del mapa (junto a pantalla completa y «Dónde estoy»). Dentro del modo ese icono se oculta.
- Los botones de los chips y «Salir» declaran `font-family`, `font-weight` y `font-size` por separado: un `font:` abreviado con `var(--x, inherit)` es inválido y se ignora entero.

- Los chips de capas son el mismo control segmentado de siempre (`.seg.mini.chips`, activo = `--accent`), sin clase propia: antes tenían un `.chipbtn` que pisaba el `.chipbtn` que ya usan «Cambiar nombre», «Quitar», «+ Añadir…» y otros, y los hacía enormes. No vuelvas a definir `.chipbtn` en bloques nuevos.
- Medidas de los controles nuevos: 40 px de alto, texto de .85–.9rem en peso 600, sin mayúsculas ni espaciado de letras. Las barras de herramientas de Leaflet siguen en 44 px.

## Cabecera del plan y «Ritmo» (dic 2026)
- **Cabecera en dos pestañas** (`renderTop`; se recuerda en `tv-toptab`, por defecto «Ruta»; botones `data-toptab`, no `data-view`): **Ruta** = rejilla 2×4 de cifras grandes (distancia, desnivel, salida editable, llegada, duración, media, bici y ritmo; la bici y el ritmo son botones que abren el bloque «Cambiar ritmo»; bajo el título, una línea técnica «Z2 // 155 W llano · 185 W subida · FTP 250») → línea de veredicto si no es GO → «Cambiar ritmo» (cerrado de serie; clave `ritmo3`, las viejas `ritmo` y `ritmo2` se ignoran). **Tiempo y avisos** = cielo, lluvia, temperatura y viento + veredicto + avisos + sugerencia de hora (sin sugerencia de hora, que está en la caja «Mejor hora», ni enlaces sueltos a otras secciones). El contador de la pestaña lleva el color del peor aviso.
- Un veredicto que no es «GO» nunca se esconde en la otra pestaña: en «Ruta» sale una línea (`.vmini`) con su color que lleva a «Tiempo y avisos». El ámbar no se usa como relleno (test de marca): el contador de avisos es un contorno.
- Cifras: tamaño `clamp(1.3rem, 6.2vw, 1.7rem)` con la unidad aparte en `<small class="u">`, y la potencia como «155/185 W» (sin espacios) para que quepa a 320 px. Las celdas con palabras (Cielo, Lluvia) bajan a `clamp(1rem, 4.6vw, 1.2rem)`.
- **«Mejor hora»**: caja fija bajo el título, visible en las dos pestañas. `bestHourState()` usa `bestOfDay` (el mismo «Recomendado» del diálogo; el bloque «Optimización de viento» del diálogo es solo de viento y puede proponer otra hora). Estados: calculando, mejor hora con motivo (`R.startReasons`: solo km de cara, lluvia o noche que mejoran de verdad), ya sales a la mejor, previsión que no llega a ese día, ese día ya no cabe, sin previsión. Solo propone si su puntuación es de verdad menor que la de la hora actual. Se guarda entera, con clave que incluye los puntos (sentido y tramo), el ritmo y la previsión.
- Ya no hay −15/+15 (la hora se cambia en la celda «Salida» o con «Aplicar»), ni «Plegar/Abrir todo» en la cabecera (siguen en el menú ≡). «Invertir sentido» está en el pie de la tarjeta del mapa y pide confirmación si hay un tramo elegido, porque lo quita.
- Debajo de las pestañas, fijo: «Vista rápida» y «En ruta», y el selector «¿Qué TactikVelo quieres?» con una frase que cambia con la vista (Sencilla: resumen, mapa y perfil; Rápida: avituallamiento resumido, sin gráficas del tiempo ni ajustes finos de comida; Completa: todo). Las frases salen de lo que de verdad esconde `renderRest0` y el CSS `#rest[data-vista="rapida"]`: si cambia `QUICK_HIDDEN`, hay que revisarlas. `renderTop` devuelve el foco al botón que lo tenía (vista, pestaña o acción).
- «Para afinar el tiempo» sale de `R.paceQuality` (pura, con pruebas). Pide el FTP (o los vatios, si la intención es «Personalizado»), los dos pesos y el tipo de bici; viento, rebufo y calor aún no entran en el cálculo y no se listan.
- «Confirmado» no es «distinto del valor de fábrica»: `S.pace.ok` guarda qué ha tocado o aceptado el usuario (editar un campo, elegir un perfil de bici, «Está bien así», aplicar una calibración). Ajustes guardados sin `ok` y enlaces de otra persona cuentan como confirmados (`R.paceOk(undefined)`), así que no marcan «sin afinar» a quien ya tenía su ritmo.
- Se sugiere Gravel si ≥30 % del firme conocido (≥50 % del track con datos) es pista o sendero y la bici es de carretera (Aero o Fondo).
- `paceQuality` devuelve `items` (lo que falta confirmar: decide `allOk` y la etiqueta «sin afinar») y `tips` (consejos que no se resuelven confirmando: hoy solo el aviso de que una media de antes se pasó a vatios). Ya no hay consejo de «subir una salida» en el Ritmo: calibrar con una salida solo vale en la misma ruta y la app se usa sobre todo para rutas nuevas; queda la sección 06 «Después de la salida». Los consejos no cuentan: si no, la etiqueta no se quitaría nunca.
- La etiqueta «sin afinar» es gris, no ámbar: no es una alerta.

## Tarjeta del mapa
- «En ruta» solo está una vez en la tarjeta: botón propio en el mapa (`.ertoolbar`, con su palabra). Más el de la sección 1 y el del menú. No volver a poner un botón grande en la tarjeta.
- La leyenda no lleva frases explicativas; en modo Track muestra también los colores de las flechas si la capa «Flechas» está activa.
- Al probar en Playwright, el arnés fija 412 px: usar `page.setViewportSize` para comprobar 390 y 320 px de verdad.

## Explicaciones tras una «i»
- Solo se esconde lo marcado a mano con `<p class="hint info" data-info="clave">`: `infoWrap` lo convierte en `<details class="info">` con un botón «i» (24 px, zona táctil ampliada). **Se marca por inclusión**: los datos del plan («Llevas 120 g…», «Faltan 79 g»), los estados (cargando, sin datos), los errores y los avisos se quedan a la vista; si no, la «i» esconde justo lo que hay que ver.
- La clase `.tip` ya existe (consejos de ropa y «Recomendado»): por eso estas se llaman `info`. `data-info` es la clave estable con la que se recuerda que la «i» estaba abierta tras un repintado.
- Los textos dentro de `details.more` (ya plegados) no se marcan: sería un doble plegado.

## Cabecera del plan: un solo aspecto
- Veredicto, avisos (`.riskbar`), Ritmo y sugerencia comparten caja (línea de 1 px, radio 2 px, sin franja de color en el lateral), etiqueta (estilo `.eyebrow`) y letra del valor (600 .9rem). Lo único con color es el estado en la etiqueta (precaución, peligro, ok) y las etiquetas de «N avisos». No volver a poner `border-left` de color en estos bloques: se hizo uniforme a petición del usuario.

## Cielo y lluvia en la cabecera
- La rejilla de datos lleva «Cielo» (palabra por la media de nubes de día + % de nubes + UV máx., `R.skySummary`) y «Lluvia» (probabilidad máxima y hora) en lugar de Duración y Desnivel, que ya salen en la línea de arriba. La noche no cuenta para «¿hay sol?».
- `sw.js`: las peticiones de la app van con `cache: 'no-cache'` (revalidan con el servidor): GitHub Pages permite guardar 10 min y los cambios no se veían tras recargar. Al cambiar de versión, subir `CACHE`.

## Ritmo en vatios (dic 2026, fase 1 del motor de pacing)
- **Ya no existe «Velocidad media».** Todo el tiempo sale de vatios: `S.pace = { ftp, rider, bike, profile, intent, pFlat/pClimb/pDown (solo «Personalizado»), drift:{on,afterH,afterKm,pct}, terrain (derivado del perfil), ok }`. La media que se enseña («29,2 km/h») es resultado, no ajuste.
- **Perfiles de bici** (`R.BIKE_PROFILES`): Aero (CdA 0,28, Crr 0,0040), Fondo (0,32, 0,0045), Gravel (0,36, 0,0065), MTB (0,42, 0,0090). Tope de bajada: carretera **60** km/h (la especificación decía 65; en bajadas que no se conocen una llegada optimista falsea el margen de ocaso), Gravel 48, MTB 40. `terrain` ('road'|'gravel'|'mtb') se deriva del perfil porque lo leen el barro, los riesgos, `terrainMinutes` y la caché del agua.
- **Intenciones** (`R.INTENTS`, % del FTP llano/subida/bajada): Z2 62/74/25, Tempo 76/84/30, Sweet Spot 72/90/25, Competición 80/96/35. «Personalizado» usa las casillas (parte de lo que ya se ve). `R.paceWatts(pace)` es el único sitio que convierte el ritmo en vatios; `R.paceTimeline(pace, dwells)` el único que arma las opciones de `timeline` (la app, `fitPace` y las pruebas lo usan). En la app, `watts()`.
- **Deriva de fatiga**: opcional, −5 % de vatios (1–30 %) desde las 4 h **pedaleando** (tiempo en marcha, sin paradas) o el km 100, lo que ocurra antes.
- **`lib/track.js` es compartido con Pacing**: `timeline` solo ganó opciones opcionales (`cda`, `crr`, `pDown`, `drift`); sin ellas el resultado es idéntico (la prueba fija totales y tiempos medios sacados del `track.js` anterior, commit 5906b1c) y el modo `speed` sigue ahí para Pacing. `TERRAIN` no se tocó: los topes nuevos entran por `vmaxKmh`. La densidad del aire sigue fija en 1,2 (el motor compartido); calcularla por altitud y temperatura queda para la fase 2.
- **Migración** (`R.migratePace`, la usan los ajustes guardados y `decodePlan`): una media de X km/h pasa a vatios en **dos puntos** (`pFlat` da esa media en llano con el peso y el perfil nuevos; `pClimb` da la velocidad que el modo velocidad tenía en un 5 %; `pDown = pFlat`), intención «Personalizado». Así se conservan el llano y las subidas de antes (subida constante del 4 %: −0,6 % carretera, −1,2 % Gravel, −1,9 % MTB; ruta ondulada: +2–3 %). Aviso una vez («Hemos pasado tu media…», `S.pace.migrated`, se conserva al recargar y se borra al tocar FTP, intención o vatios). Un enlace antiguo NO trae ese aviso: «tu media» sería la de quien lo creó. Vatios sueltos de antes se conservan con 100 W en bajada. Sin nada que migrar sale el ritmo de fábrica (Z2, FTP 250, «sin afinar»); una intención válida sin FTP conserva la intención y deja el FTP sin confirmar.
- **Primer cambio de tiempos**: con FTP 250 y Z2 salen 155 W en llano, por debajo de los 200 W de antes: quien no toque nada verá llegadas más tardías; la etiqueta «sin afinar» lo hace visible.
- **`fitPace`** (sección 06) escala el FTP o, en «Personalizado», los tres vatios con un factor común, con el mismo modelo que la app. El historial `tv-calibrado` guarda ahora `{profile, ftp, watts}`; las entradas de antes (con `mode`/`kmh`) no coinciden con ningún perfil y se ignoran.
- Los botones de perfil usan `aria-pressed` (como los chips de capas). Tras repintar, el foco vuelve al control de Ritmo que lo tenía, en la cabecera y en la pantalla previa (`paceFocusKey`). «Usar calibrado» conserva los vatios de bajada si el historial no los trae.

## Paradas en el tiempo (dic 2026, fase 2a del motor de pacing)
- **Dos recorridos por `retime()`**: `S.tlBase` (solo las paradas que ya tienen su rato: bares, avituallamientos de carrera) y `S.tl` (el que se ve: la base más una parada de `refillMin` minutos en cada relleno de agua). Las decisiones de agua (`smartWaterNow`, `refillStopList`) se toman SIEMPRE con el contexto base (`withBase`, que cambia `S.tl`, `S.etas` y `S.along` por sus versiones base): con el tiempo final, cada parada alargaría la ruta, adelantaría el «me quedo sin agua» y movería el relleno, en bucle. `refillsNow()` devuelve los km de esa decisión con la hora del `S.tl` final.
- `update()` compara `JSON.stringify(refillStopList())` con `S.stopsKey` y rehace `retime()` si cambió (otro relleno = otra parada). Sin avituallamiento activo o con `refillMin` 0 no hay paradas de relleno y `S.tl === S.tlBase`.
- `R.refillDwells(ds, base, min)` (pura, con pruebas): una parada por km de relleno, sin repetir donde ya hay una parada con su rato a menos de 300 m ni entre dos rellenos juntos. No se paran los bidones que se cogen (`picks`): pueden dártelos en marcha.
- **Ajustes** (`S.pace.refillMin`, 5 por defecto; `S.pace.stopMin`, 10): selectores en Ritmo («Paradas»). `stopMin` solo es el valor inicial de las paradas manuales que se añaden con «+ Paradas» (las que ya existen y las importadas siguen con el suyo). Cambiar `refillMin` con tomas a mano pide confirmación, como cambiar el ritmo.
- Un waypoint de parada con agua sustituye a un relleno: al añadir paradas el plan inteligente necesita menos rellenos.
- **Sección 01**: fila `.trow` «EN MOVIMIENTO / PARADAS / TOTAL» solo si las paradas suman ≥ 1 min. Duración, llegada y margen de ocaso usan el total. `S.tCursor` se recalcula en `retime()` para que el cursor de las gráficas siga en el mismo km.
- **Tomas editadas a mano** guardan su hora, no su km: si cambian las paradas o llega el viento, la hora se mantiene y el km se mueve (lo dice el aviso «Editado a mano»). Las tomas automáticas se recalculan solas.
- El .FIT y la chuleta leen `S.tl` al exportar: las paradas salen como un salto de hora entre dos puntos, así que el compañero virtual se para ese rato.

## Viento y aire en el tiempo (dic 2026, fase 2b del motor de pacing)
- **`timeline(..., { envAt })`** (`lib/track.js`): `envAt(d, tMs, heading, ele) → { wind (m/s, + = de cara), rho }` se pide una vez por tramo con la **hora de reloj** a la que sale (tiempo en marcha + las paradas ya hechas, no las de después). La fatiga sigue contando solo el tiempo en marcha. Sin `envAt` el resultado es el de siempre (prueba con los valores de 5906b1c: Pacing comparte este archivo). `powerFor` acepta `wind` y `rho`; sin viento usa la misma fórmula de antes.
- **`R.airEnv(samples, response, startMs)`**: lee la previsión de la muestra más cercana a la hora de paso. Solo cuenta la componente de cara o de cola (`windRelative(...).head`); el viento lateral no frena. El de 10 m se multiplica por `WIND_AT_RIDER` = 0,45 desde la v144 (a 1-2 m del suelo sopla menos). `R.airDensity(ele, tempC)`: presión de la atmósfera estándar a esa altitud y la temperatura de la previsión (a 1.500 m, ~16 % menos que a nivel del mar).
- **Solo con previsión**: `envFor(start)` devuelve `envAt` únicamente si `S.wx` es de estos puntos y de este día (`S.wxKey === wxKeyNow()`); sin ella, aire fijo (1,2 kg/m³) y sin viento. Por eso **la llegada cambia cuando llega la previsión**: la celda Media dice «con viento previsto» o «sin previsión de viento».
- **`tl0` de la salida grabada y `R.fitPace` van sin viento ni densidad** a propósito: comparan vatios con el tiempo real y el viento de ese día no es el previsto de ahora.
- **Mejor hora (`bestOfDay`)**: cada cuarto de hora se puntúa con el tiempo de la salida actual desplazado (rápido) y las 3 mejores se recalculan con su propio tiempo y su propio aire (`tlFor(st)`), para que lo que se propone sea lo que saldría al aplicarlo. Se guarda por clave y por la identidad de `S.wx`. La tabla «Viento según la hora de salida» (`windCands`) sigue con el tiempo desplazado: es aproximada (unos km de diferencia) y se calcula solo para ordenar.
- **Coste**: `airEnv` guarda una vez por muestra los componentes u/v del viento y memoiza por (muestra, hueco de 5 min, rumbo a 5°, altitud a 50 m); sin eso se interpolaba la previsión entera en cada punto. Una salida resuelve ~3 timelines con aire (2 de `retime` y hasta 3 de `bestOfDay`).
- **Cifras de viento**: el tiempo usa `WIND_AT_RIDER` (0,45); la insignia, los km de cara y la rachas de la interfaz muestran el viento de la previsión (10 m). La diferencia es a propósito: no «corregirla».
- Con previsión la calma ya no es igual que sin ella: la densidad sale de la altitud y la temperatura (≈1,225 a nivel del mar y 15 °C frente a 1,2 fijo): la llegada cambia ~1 % al llegar la previsión aunque no haya viento. Si la ruta acaba después de la última hora de la previsión, se repite el último valor (igual que `weatherAlong`).
- «OPTIMIZACIÓN DE VIENTO» del diálogo: la hora se elige con la tabla aproximada y sus km (y los de la hora actual) se rehacen con `windOfReal`, que usa el tiempo y el aire propios de cada salida. `tlFor` reutiliza los rellenos de agua de la salida actual (`S.stopsKey`): tras «Aplicar» se recalculan y la llegada puede moverse unos minutos.
- Resolución: `speedFor` biseca entre 0 y 40 m/s; con viento de cola fuerte `P(v)` baja y luego sube, pero solo cruza una vez un valor positivo, así que la bisección encuentra siempre la raíz.
- La memoria de velocidades por pendiente añade el viento (pasos de 0,5 m/s) y la densidad (0,01 kg/m³) a la clave: pocas combinaciones por salida.

## Carga y sugerencia de hidratos (dic 2026, fase 3 del motor de pacing)
- **`timeline(...).seg`** (`lib/track.js`, solo modo potencia): por tramo, `dt` (ms **en marcha**: sin paradas ni `stopsMin`/`stopsPerHour`), `w` (vatios de pedal) y `tired` (si ya iba cansado). `t`/`total` no cambian (prueba con los valores de 5906b1c). `w` es el nominal del perfil con la fatiga; en una bajada que topa con `vmax` se pedalea menos: `clamp(P(vmax)/0,97, 0, nominal)` con el viento y la densidad de ese tramo (misma memoria que la velocidad). Con `vmin` (rampa durísima) se cuenta el nominal para no inflar el gasto.
- **`R.rideLoad(seg, ftp)`**: kJ (≈ kcal gastadas, dato no consejo), vatios medios, NP (media móvil de 30 s de la energía acumulada, a la 4.ª, raíz cuarta; solo tiempo en marcha) e IF = NP/FTP. `S.load` se recalcula en `retime()` y cambia al llegar la previsión (viento y densidad).
- **IF y «% FTP» no se muestran con «Personalizado» sin FTP confirmado** (`ftpShown()`): valdría el de fábrica. Con una intención de FTP y el FTP sin confirmar se marca «FTP sin confirmar».
- **`R.carbSuggest(pace, load)`**: bandas por intención (`CARB_BANDS`: z2 50–60, tempo 70–80, sweet y race 85–100+; el botón aplica `mid` 55/75/90/95). «Personalizado» solo con FTP confirmado y por el IF (<0,70 z2, <0,85 tempo, si no sweet); sin FTP dice «Pon tu FTP…». **No hay tope por duración** (se probó y se quitó: contradecía las bandas pedidas); solo una nota neutra bajo 1 h de marcha. «Aplicar» pasa por `keepOwn()` y pone `fuel().tomas = null` como los botones de g/h; no cambia nada solo. «Ya está en el rango» compara con la banda, no con las opciones del selector.
- **`R.climbWatts(points, seg, c)`**: media de `seg.w` entre el inicio y la cima ponderada por el tiempo en marcha (no la regla del 3 %: dentro de un puerto hay tramos a vatios de llano). Sale en el detalle de la fila de inicio de puerto de la hoja de ruta (vista rápida y sección 4): «184 W · 74 % FTP» (el % solo con el FTP confirmado). La fatiga viene del tiempo en marcha, no de la hora de reloj.
- Ritmo muestra «Carga estimada» bajo la línea de vatios de la intención; la sección 4 muestra «Sugerido para Z2» encima de los botones de g/h.

## Pacing por firme y escenario conservador
- En TactikVelo se activa el modelo por superficie en las llamadas a `paceTimeline` con `surfaces: surfSegs()`. `lib/track.js` conserva la opción histórica si no se le pasa ese modelo (compatibilidad con Pacing y la migración). La física usa Crr 0,0045/0,009/0,018; multiplicador 1/0,90/0,70 y topes de 60/36/22 km/h para asfalto/pista/sendero. Desde la v152 la tierra castiga más a los neumáticos estrechos (`GROUND_LOAD`); esos valores son los de MTB. La estimación de OSM se aplica por tramo y se recalcula al llegar datos nuevos o al invertir/recortar la ruta.
- Si falta firme, se usa la mezcla de los tramos conocidos o porcentajes recibidos; sin datos se muestra la hipótesis usada (carretera asfalto, gravel pista, MTB 80 % pista y 20 % sendero), no se presenta como firme comprobado. El ratoneo se mide con rumbos sobre muestras de 15 m, dos o más giros de 45° en 100 m, y reducción 15–30 % en MTB/Gravel.
- `paceRange` aplica las bandas al tiempo en marcha: carretera −4/+6 %, gravel −6/+12 %, MTB −6/+15 % (+18 % si sendero estimado >15 %); +5 puntos en el límite lento si la previsión central o la lenta supera 45 km/h de racha o 40 % de lluvia. Las paradas se suman sin penalizarlas. `conservativeTimeline` conserva exactamente las posiciones y saltos de las paradas. No es un intervalo estadístico ni una garantía de llegada.
- `S.tl` sigue representando la marcha y la llegada centrales del mapa/exportación. `S.tlSlow` alimenta la logística (tomas, inventario, cálculos de agua, parada, hoja por horas y vista rápida) mediante `withPlan`; la vista rápida distingue el resumen central del roadbook conservador. La luz y el equipo se evalúan con la llegada lenta. Sin previsión no se da GO; se muestran problemas de agua o luz si ya se conocen.
- Los rellenos automáticos se deciden con la línea conservadora base y el tiempo añadido de cada relleno anterior. Se excluyen puntos dudosos y no se simulan recargas ficticias: la falta de agua se informa. Las fuentes mapeadas y los puntos manuales requieren confirmación de disponibilidad/potabilidad. Se muestra demanda y déficit por tramo entre suministros y meta, usando los parámetros de consumo ya elegidos; no se modifican las tasas de consumo.
- `sw.js` sube a tv-v9. Pruebas específicas en `tests/pacing-conservador.test.mjs`.

### Revisión del escenario conservador (tv-v10)
- Amanecer en origen y ocaso en destino. En ausencia de datos diarios, el cálculo usa el día solar local, también por la tarde. El veredicto compara por separado la meteorología central y lenta con el mismo fin conservador, conserva los avisos de agua y luz y evita GO con previsión incompleta.
- El reparto de firme descuenta los tramos conocidos cuando se aportan porcentajes globales. La línea lenta no amplifica las paradas distribuidas ni las puntuales. La previsión semanal se invalida cuando cambia la línea de tiempos.
- Se descartan puntos privados o no potables. Las sugerencias excluyen grifos sin potabilidad indicada, accesos restringidos, fuentes estacionales, descartadas o posteriores al primer déficit. Los datos del mapa no confirman disponibilidad real.

### Calibración y fiabilidad (tv-v11)
- Se registra explícitamente una actividad FIT/GPX comparable con el cálculo sin calibrar. Se deduplica por inicio y configuración; mediana de hasta cinco registros, mínimo tres, factor acotado 0,85–1,25, independiente del FTP. El motor lo aplica al movimiento conservando topes y paradas.
- Confianza alta/media/baja es una clasificación heurística de cobertura de firme, altitud, previsión, configuración y calibración, no una probabilidad de acierto.
- Estado de fuente local por ID OSM: operativa (caduca a los 30 días), sin agua (hasta nueva comprobación) y sin confirmar. No acredita potabilidad; puntos secos excluidos de rellenos, incluso manuales.
- Simulación de fallo de cada recarga con la misma línea lenta y paradas; prueba otras fuentes junto al track antes del déficit, sin garantizar desvío, acceso ni operación. Si se usa dos veces el mismo ID se simula la pérdida de ambas recargas.

### Ayuda contextual compacta (tv-v12)
- Todas las ayudas `p.info` tienen un anclaje explícito en el título, texto o control relacionado. El botón «i» ocupa la misma línea; el párrafo solo se muestra al pulsarlo, justo bajo su anclaje. Si pertenece a una sección cerrada se abre esa sección sin cerrar otras ni activar el control vecino. El estado se conserva al repintar. Los avisos y estados importantes siguen visibles.

### Portada de salida (tv-v13)
- El selector de modo aparece bajo el nombre de la ruta. Bici, zona, potencias, FTP y deriva comparten el desplegable de ritmo. Los motivos de confianza y la cobertura del firme se consultan en Detalles, también en Vista rápida. Los avisos de riesgo se muestran completos antes del ritmo. Sin cambios en los cálculos.


### Creación de estrategia en portada (tv-v14)
- Modo y ritmo aparecen antes del botón principal, común a las pestañas. Usa la acción de creación existente y respeta su confirmación de ajustes manuales y Deshacer. El estado se deriva del plan activo, incluidas rutas restauradas; las estimaciones automáticas se actualizan con la ruta. En Sencilla se ofrece un resumen de bidones y recargas, sin ocultar alertas ni asumir que las fuentes están verificadas.

### Servicios guardados, navegación y portada compacta (tv-v15)
- Fuentes y servicios se pueden añadir directamente desde sus marcadores o los listados. El punto conserva su identificador, coordenadas, parada y recarga explícita, incluso sin caché OSM; el desvío no se añade al tiempo. Puntos secos no se cuentan como recarga.
- Puntos de agua, servicios y bidones tienen secciones independientes. Inicio conserva el plan por identificador de ruta y Recientes lo restaura.
- La portada separa los vatios y FTP con líneas finas, muestra el sendero estimado junto al ritmo, compacta Confianza y Mejor hora y presenta el aviso después de las métricas. La ayuda de creación se abre con «i», sin texto permanente de estrategia pendiente. Solo En ruta amplía el mapa.
- Pruebas de guardado, restauración, parada central y conservadora, fuente seca y diseño móvil.


### Portada sin redundancias (tv-v16)
- NO-GO y Precaución muestran el nivel de riesgo en una sola fila; sus motivos y barro se despliegan en Ruta, Tiempo y avisos y Vista rápida. No se modifican los criterios de riesgo.
- La ayuda de modos se abre con «i» y explica Sencilla, Rápida y Completa. La ayuda de creación describe qué apartados recalcula, qué conserva y los límites.
- Se quitan los botones duplicados de creación de Avituallamiento; se mantienen los controles manuales, el estado y Deshacer.
- En ruta, el acceso directo Firme conmuta la coloración del recorrido y muestra su leyenda (incluido firme desconocido). Flechas se mantiene en Más capas.
- La pestaña Tiempo usa un contador circular rojo para los avisos activos, con etiqueta accesible; se oculta si no hay avisos.
- Brífing es la tercera pestaña de portada. Comparte las filas y las marcas del inventario de salida conservador, separa material de salida de recogidas en ruta y no crea otra estrategia. La navegación por teclado recorre las tres pestañas.
- Salida abre un calendario mensual propio (inicio y portada) con hora/minutos escritos mediante teclado numérico; solo aplica al confirmar, sin ruleta nativa.

### Menú de acciones (tv-v17)
- Sin «Ir a»: siete acciones, descarga FIT directa, compartir en marino e iconos alineados. Ajustes al pie con scroll en pantallas bajas, conservando instalación y acceso opcional a Pacing.
- Calibración: reutiliza el factor real, las actividades comparables del perfil y la última fecha. Registrar actividad lleva a Después de la salida (abre la vista completa si es necesario), sin alterar la calibración por sí solo.

### Salida y brífing compactos (tv-v18)
- La cabecera plegada de Salida conserva horario, nivel de riesgo y número de avisos; los motivos completos siguen en Tiempo. Las filas meteorológicas muestran los valores clave y los detalles al abrirlas, con un único aviso de previsión no disponible.
- Brífing muestra cantidades del inventario existente y su desglose desplegable, sin recalcular la estrategia. Los sobres de recarga tienen un grupo separado independiente de los bolsillos del maillot; sus identificadores y marcas se mantienen.
- El veredicto general queda en Ruta y Tiempo, no se duplica en Brífing; los avisos propios del inventario siguen en su lista.

### Alineación de Salida (tv-v19)
- Todas las filas de 01 comparten tres columnas: etiqueta, valor y expansión. Mismo tamaño de texto, cifras mono y ajuste de valores largos sin variar la alineación.

### Registro de actividades (tv-v20)
- El menú abre directamente el selector FIT/GPX. El input permanece fuera del contenido que se repinta para no perder la selección del móvil durante una actualización. Tras importar, se abre Después de la salida en modo Completa.
- Registrar muestra el motivo exacto si no se cumplen las condiciones, confirma el guardado y evita duplicados; conserva el criterio de comparabilidad y no modifica los vatios.

### Compartir y chuleta de tubo (tv-v21)
- Acciones de exportación en filas compactas, manteniendo las seis opciones existentes.
- Chuleta móvil con perfil y registros del plan, sin puertos. Tiras PDF de 35 × 150/200 mm, sin perfil ni horas, a 300 ppp. El paginado conserva las filas y las divide si el texto es demasiado largo.

### Cabecera simplificada (tv-v22)
- Eliminado el botón de rayo duplicado: se conserva Compartir en la cabecera y el control principal de la estrategia en el panel.
- La primera acción de Llevar y compartir descarga directamente el FIT mediante el exportador existente, con los ajustes actuales. GPX y ajustes de exportación siguen disponibles en 05.

### Bienvenida de TactikVelo (tv-v23)
- Nueva entrada con ilustración topográfica esquemática, carga GPX/FIT destacada y accesos compactos a recientes y ejemplo.
- La última ruta aparece solo si existe un plan recuperable; muestra su distancia calculada desde sus puntos guardados, conserva continuar y ocultar, sin borrar rutas ni modificar planes.
- Se mantienen los flujos de importación, instalación y atribuciones.

- Vista rápida: los botones GPS y pantalla encendida se concentran en el panel En ruta. El diálogo independiente ofrece un acceso directo al mapa y conserva bloqueo/foco al cambiar de vista.
- En el mapa normal, el acceso a En ruta es únicamente el símbolo de ampliación (44 × 44 px, como zoom), con nombre accesible. Se oculta al abrir el mapa completo.
- Eliminado Invertir sentido de la tarjeta del mapa; sigue en el menú general y en la configuración inicial.

### Virtual Partner FIT (tv-v24)
- Referencia central por defecto; conservadora o desactivada desde Compartir y 05, con preferencia local sincronizada. El GPX conserva su propia casilla.
- El FIT usa la línea temporal elegida, incluidos tiempos de parada. Se añaden registros de llegada/salida en la misma posición y anclajes de los avisos aunque se simplifique el track. El formato se verifica por pruebas; el comportamiento exacto del Edge 850 debe comprobarse en el equipo físico.

## v26 · Inicio del ecosistema
La portada enlaza los tres momentos de la misma ruta. **Planner** abre el planificador existente con las opciones y estrategia guardadas, o importa GPX/FIT. **Race Display** recupera una ruta y permite abrir el piloto Race Display del Edge 850, exportar el FIT con el Virtual Partner actual o abrir En ruta; no implica que el campo Connect IQ esté instalado o validado. **Analytics** abre la comparación existente (se necesita importar una actividad real). El inicio muestra resúmenes locales de actividades reconocidas, no una comparación histórica con el FIT exportado. No se altera la lógica de planificación. El relieve de fondo es ilustrativo; el trazado y perfil superpuestos proceden del archivo guardado.


### Race Display para Garmin Edge 850 (tv-v25, piloto)
- Compartir conserva el FIT directo y añade Preparar Edge 850. El diálogo prepara una instantánea del plan central o conservador, con código TV1 y FIT con el mismo identificador. Se simulan posición y desfase en el navegador; se expresa el error de compresión y el código se puede copiar o descargar. El modo FIT habitual queda intacto.
- race-plan.js simplifica el horario por error temporal (hasta 73 controles, incluidas todas las paradas) y verifica integridad, orden y límites del código. El campo Monkey C está en garmin/race-display, con guía y compilador local de un plan de prueba. No añade servidor ni cuentas, ni envía rutas desde el navegador.
- La navegación nativa aporta distancia restante y separación del trayecto; el campo etiqueta la diferencia como estimada, comprueba el inicio y oculta la cifra al perder referencia. Sin contribución del odómetro a la comparación. Los vatios de tramo son una media del modelo. El SDK básico permite compilación genérica; falta verificar con el perfil oficial del 850, el simulador y el dispositivo físico. No se distribuye un PRG generado para un objetivo genérico.

### Guía de instalación Garmin (tv-v27)
- «Cómo ponerlo en tu Garmin» está disponible en Race Display desde Inicio, aunque todavía no haya una ruta, y al preparar el Edge 850. Distingue la transferencia FIT disponible de la instalación técnica del campo Connect IQ en piloto. Enlaza la ayuda oficial de importación, envío y pantallas de datos, y la guía de compilación del repositorio. Con el plan preparado muestra su identificador real, código copiable y comprobaciones previas. No promete un PRG ni una publicación en Store; no altera la exportación FIT ni el cálculo de referencia.

### Revisión de Planner, Race Display y Analytics (tv-v28)
- Las opciones de nombre, avisos y simplificación se conservan por ruta. Los descartes de riesgo se reinician al abrir una ruta nueva. Se cancelan las consultas de previsión y altitud al cambiar de recorrido. La portada se actualiza al quitar la última ruta.
- Al regresar de Preparar Edge 850 se restaura la hoja de origen. Las referencias central y conservadora permanecen sincronizadas con la descarga directa cuando Virtual Partner está activo. Su opción desactivada se respeta en la descarga directa. El FIT del piloto conserva el recorrido completo y avisa si supera los 250 avisos. Cuando cambia el horario, se conserva el par FIT y TV1 hasta que se solicite actualizarlo.
- La simulación muestra la hora de llegada al control siguiente. La guía separa la navegación FIT del campo experimental y ofrece ayuda de instalación y resolución de avisos. El código se puede seleccionar manualmente si falla el portapapeles.
- FIT y TV1 detectan horarios incoherentes y conservan paradas que caen en el mismo metro que una muestra GPS. Analytics rechaza los FIT identificados como trayecto u otro tipo ajeno a la actividad y los GPX de Planner. Las entradas antiguas del historial carecen de tipo de origen y se mantienen.
- Se puede validar TV1 en local antes de compilar con build-plan.py --check-only. El campo vuelve a comprobar la salida al arrancar, evita arrastrar potencia entre pausas y oculta datos sin referencia fiable. Tres pruebas nativas en source/RaceTests.mc pendientes de ejecución con el perfil Edge 850. La compilación genérica no valida la instalación física.

## v29 · Analytics
- Acceso independiente desde Inicio. Conserva informes completos en IndexedDB (`tv-analytics-v2`) y permite reabrirlos sin recargar la ruta en Planner. Los resúmenes históricos v26 siguen accesibles mediante el registro anterior.
- Guardar referencia en Planner, exportar FIT con Virtual Partner, exportar GPX con horas o preparar el código/FIT de Race Display congela el trazado (incluido sentido/tramo), horario central o conservador, paradas, ritmo, firme, potencia prevista y modelo sin calibrar. El identificador de contenido distingue versiones aunque coincida el identificador corto de Garmin. Un cambio posterior del Planner no modifica un informe. El horario completo es la referencia de Analytics; el horario simplificado del Edge puede diferir en su interpolación.
- Importación local de FIT de actividad o GPX con horas. Rechaza FIT tipo trayecto y GPX exportado por TactikVelo. Se elige explícitamente la referencia. Para rutas antiguas se ofrece una referencia reconstruida claramente marcada, excluida de calibración. Identidad de actividad independiente del nombre de archivo, un solo informe por registro (se puede borrar para comparar con otra versión).
- Resumen con diferencia total del tramo común, tiempo de marcha, pausas estimadas por posiciones casi inmóviles y tiempo sin clasificar. Los huecos, puntos fuera del recorrido y saltos no fiables se excluyen del tramo común y cortan la gráfica. El cronómetro de la actividad permanece visible. La simulación sustituye las pausas estimadas por las previstas sin alterar el registro ni el gráfico histórico.
- Perfil, firme, subidas y trazado esquemático sincronizados por km. La potencia medida se calcula solo con muestras disponibles. Las pausas próximas a una parada prevista son coincidencias estimadas, con anotación manual de motivo/recarga; no se infiere ingesta. Los huecos de autopausa se muestran como tiempo no clasificado.
- El ajuste del tiempo es independiente del FTP y usa el modelo base del plan guardado. Conserva reglas de v26; además se excluyen referencias reconstruidas, cobertura inferior al 98 %, huecos y puntos fuera del recorrido por encima del criterio anterior. Confirmación manual y retirada individual; se usa la misma muestra y clave que el registro de tiempo existente.
- Sin sincronización externa, validación física del Edge ni ajuste automático por firme. Los informes se guardan en el dispositivo y se pueden borrar individualmente. No se eliminan por falta de espacio.
- Planner vuelve a la portada del ecosistema con el icono de casa en la cabecera; conserva la estrategia y elimina el acceso redundante del resumen.

## v30 · Mis rutas
- La lista de recientes usa tres columnas estables para nombre y fecha, Abrir y Quitar. Los títulos largos se ajustan sin desplazar controles, con áreas táctiles de al menos 44 px.

## v31 · Garmin desde Race Display

- Inicio separa la instalación del campo Connect IQ del envío del trayecto, también sin rutas guardadas. Si falta la ficha pública, muestra el estado «En pruebas». La guía de uso está en Inicio → Race Display.
- El FIT se puede descargar desde la cabecera del plan y, si el navegador lo admite, compartir con el selector del móvil. Se muestran el nombre del archivo y los pasos para Garmin Connect. La web no puede confirmar la recepción en el Edge.
- Compartir conserva los mismos bytes, nombre e instantánea de Analytics que Descargar FIT. Si el usuario cancela o el sistema rechaza compartir, se mantiene la descarga manual y se evita guardar la referencia.
- Caché `tv-v31` con `garmin-transfer.js`. Sin publicación en la tienda ni verificación física del Edge 850.

## v32 · Portada compacta de Planner
- Estrategia queda inmediatamente encima de Ruta, Tiempo y Brífing, en los tres modos. Los estados de fuentes y previsión, los ajustes manuales, el resumen de Sencilla y Deshacer están disponibles en la información de la estrategia.

## v33 · Display Studio
- En Preparar Edge 850, se personalizan dos campos (pulso, cadencia, velocidad, altitud, distancia restante, tiempo transcurrido u ocultar), el tema y el perfil simplificado. Race, MTB, Road, Endurance y tres perfiles personales se guardan por separado en `tv-display-studio-v1`; el botón Restablecer afecta al perfil actual.
- Tiempo objetivo, desfase, potencia medida y media prevista de tramo, comida y próxima agua/recarga están presentes; sin datos de sensores se muestra un guion. Los puntos existentes de Planner se congelan con el plan, sin calcular nuevas recomendaciones, cantidades ni ingestas. Se indica distancia, no instrucciones de esfuerzo ni consumo. La logística sigue el escenario conservador cuando existe.
- TD1 es independiente de TV1/FIT: identidad del plan, checksum, campos, aspecto, hasta 24 alturas relativas y hasta 160 puntos existentes. Validador web, Monkey C y Python. El código se copia/descarga aparte y se pega en ajustes Connect IQ o se integra al compilar con `--display`. Un código de otro plan falla de forma explícita, y sin GPS fiable no se muestran próximas acciones. Se conservan las comprobaciones y la congelación de sesión del piloto.
- Cache `tv-v33`. La compilación genérica no valida la compatibilidad con el Edge 850; pendiente probar dispositivo oficial y Store.

## v34 · Actualizar Analytics
- El botón de actualizar del diálogo vuelve a leer las actividades y referencias guardadas sin recargar la web. En un informe conserva pestaña, posición, detalles abiertos y criterios seleccionados.
- La importación muestra progreso y errores dentro de Analytics, permite repetir el archivo y evita controles simultáneos durante el análisis. No cambia la referencia histórica ni duplica los informes.
- La simulación de paradas queda en Paradas como detalle opcional si la referencia tiene duración de paradas prevista. Resumen y gráfica siempre muestran la actividad reconocida. Se distinguen los desfases de la duración de las pausas y se evitan etiquetas solapadas en la gráfica.

## v35 · Preparar para Garmin
- Race Display, Llevar y compartir y su guía llaman a la acción «Preparar para Garmin». La portada y la guía de envío FIT son independientes del modelo. El campo Connect IQ sigue en desarrollo, con 11 perfiles Edge modernos como destinos de compilación; aún no se ha validado ni publicado. El compilador requiere seleccionar el modelo y la pantalla dispone de un modo compacto para resoluciones pequeñas. El FIT no requiere instalar el campo.


## Race Display · Refuerzo de validación local
- Elige diseño mínimo, compacto o completo a partir del tamaño real del campo. Se añaden casos de prueba de las resoluciones y los umbrales de selección. Para cifras y tiempos, intenta encajar el valor entero; si no cabe muestra un guion o no lo dibuja. No se altera el cálculo de ritmo, los datos FIT ni la interfaz web.
- SDK oficial 9.3.1: compilación genérica de desarrollo y pruebas realizada. Los perfiles de los 11 dispositivos no están instalados en el entorno: el compilador devuelve «Invalid device id specified» para cada uno. La simulación y las pruebas físicas siguen pendientes; la compilación genérica no demuestra compatibilidad por modelo.

### Táctica: viento de retorno, paradas oficiales y resumen WhatsApp
- El retorno muestra la componente longitudinal media ponderada por distancia de los últimos 25 km (ruta entera si es más corta), interpolada a las horas de paso centrales, con las pausas incluidas. Datos faltantes o fuera del horizonte: sin datos, no calma.
- El modo oficial, guardado por ruta, usa solo waypoints oficiales sin origen OSM para abastecimiento y pausas. Los objetivos configurados y la capacidad se pueden editar; el presupuesto de líquido y HC se calcula por tramos con el tiempo conservador. Un oficial sin agua no reinicia el presupuesto de líquido. Desactivar el modo recupera los ajustes automáticos/manuales anteriores.
- El resumen WhatsApp es independiente de la ficha con mapa. Genera PNG de 1080×1350; si hay más de 18 recargas explícitas, se crean varias fichas numeradas sin perder ninguna parada. Comparte con el selector de archivos del móvil o descarga PNG. No envía nada automáticamente.

## v37 · Versión de la aplicación visible
- La cabecera de Inicio (también en la pantalla de preparación) y la cabecera del menú del plan muestran la versión del código JavaScript cargado, en monoespaciado discreto y sin añadir otra fila al dashboard. La caché sin conexión usa la misma numeración; debe incrementarse junto a APP_VERSION en cada nueva entrega.

## v38 · Fiabilidad del pacing
- El firme desconocido combina el reparto observado con la hipótesis de la disciplina, ponderada por la cobertura medida. Los tramos etiquetados y los porcentajes explícitos se respetan. Gravel y MTB suman hasta cinco puntos porcentuales al límite lento según la fracción sin etiqueta.
- Mejor hora evalúa previsión y luz en el horario central y conservador de cada candidato. Solo recomienda franjas con veredicto meteorológico GO y datos completos, sin usar datos de respaldo. Busca más alternativas si las de menor puntuación tienen avisos. La logística se comprueba al aplicar la hora. Las tablas de comparación meteorológica siguen siendo orientativas.
- Interpolación del viento por componentes en el motor y en el viento relativo de la previsión. Una dirección ausente no se convierte en norte y la previsión incompleta se indica en el veredicto.
- Analytics congela una referencia con las mismas paradas y meteorología del plan, sin factor de tiempo aprendido. Solo compara marcha para el factor. Se excluyen referencias anteriores a v38, reconstruidas, sin previsión completa, con huecos o con hora real desplazada más de 30 min. Registrar desde Planner reutiliza la elegibilidad de Analytics cuando la salida coincide con la fecha y está a menos de 15 min de la hora planificada. Se mantiene la comparación orientativa anterior.
- La clave de calibración del modelo está versionada. Los informes y muestras históricos se conservan, pero los factores v37 no se aplican. El nuevo factor comienza tras tres muestras válidas. Pendientes las pruebas en campo y la validación con Garmin físico.

## v40 · Auditoría de precisión y continuidad (v39 + v40)

- Se conserva el GPX/FIT importado sin descarte uniforme de puntos ni redondeo de coordenadas antes de calcular distancia, desnivel y ratoneo. Límite explícito de 60.000 puntos; si la ruta no cabe en Recientes, se avisa sin borrar las rutas guardadas. La reducción del dibujo de bienvenida no altera el motor.
- El recorte conserva fuera de tramo los avisos, paradas, rellenos, descartes de agua y recogidas de bidones (también al guardar y volver a abrir). Recuperar el recorrido completo no sobrescribe las ediciones del tramo activo. Invertir recupera primero todos los puntos.
- La recomendación semanal emplea el mismo veredicto de meteorología y luz que la diaria, con la resolución inferior de la previsión semanal; no promete que la logística sea viable. Navegar entre días no cambia la fecha del plan hasta aplicar.
- La potencia del modelo Planner interpola entre llano y subida/bajada, eliminando el salto del 3 %. El reloj conservador recorre el camino con su propia previsión meteorológica y el margen correspondiente, sin reducir la reserva de ningún tramo respecto al central ni multiplicar la duración de paradas. Mantiene separado el factor de calibración. La opción de compatibilidad antigua del motor queda intacta fuera de Planner.
- Los enlaces conservan el modo oficial, origen de los puntos de servicio, paradas y rellenos fijados; buscan una representación que quepa en el lector. Si no se puede mantener la distancia dentro del 1 % y los puntos tácticos dentro de 50 m, se pide exportar el archivo. No incluyen despensa ni historial personal. La previsión y demás ajustes deben comprobarse al abrir.
- Analytics reconoce puntos proyectándolos sobre segmentos, no solo sobre vértices. La comparación rápida usa su mismo motor y guarda el informe en el mismo historial sin sobrescribir informes existentes. Se retira el ajuste de FTP/vatios inferido de la velocidad. Los datos históricos siguen guardados, pero los factores de versiones anteriores no se aplican al modelo nuevo (clave de calibración 3).
- Al simplificar un FIT con Virtual Partner se conservan también los quiebros temporales con error de interpolación de marcha de hasta 10 s; se pueden exportar más puntos que el objetivo geométrico seleccionado.
- Se incorporan regresiones de pendiente, viento cambiante, paradas, recorte/restauración, enlaces, reconocimiento GPS disperso, horario FIT y recomendación semanal. No sustituye a la validación con rutas y ciclocomputadores reales.

## v45 · Proyecto de dirección (v41–v45)

- Biblioteca de rutas en IndexedDB, con migración de recientes sin eliminar los datos existentes. Búsqueda, favoritos, estado, duplicación y renombrado. Las estimaciones históricas en Analytics permanecen separadas de la estrategia editable.
- Horarios objetivo: meta y controles con fecha/hora, comparación con el reloj conservador y búsqueda de una salida compatible en el día seleccionado. No altera el ritmo ni recorta las paradas. Sin previsión completa, un cálculo orientativo no equivale a un GO.
- Deriva gradual opcional durante el tiempo previsto en marcha; la calibración v45 conserva muestras nuevas y añade ajustes limitados por firme confirmado (tres actividades distintas por clase como mínimo), además de desviación histórica descriptiva. No se reutiliza el factor de modelos físicos previos. La geometría del GPX no identifica obstáculos ni dificultad real del terreno.
- Aviso de FIT desactualizado si cambia la configuración o el horario; predicción de llegada web desplazada por la posición GPS y margen del siguiente control; campo opcional de tiempo restante previsto en Display Studio/TD1. El código Connect IQ requiere compilación con SDK y validación en dispositivos compatibles antes de distribuirlo. El campo no predice la velocidad real futura.
- Exportación/importación privada de rutas, estrategias, referencias, informes y calibración en JSON. La restauración de las cuatro tablas IndexedDB es transaccional y no sobrescribe registros existentes; la calibración se guarda aparte. Es una copia portable manual, no sincronización automática ni cuenta en la nube. El archivo incluye posiciones y datos privados, por lo que conviene guardarlo con cuidado.


## v48 · Calidad de importación FIT en Analytics
- El lector comprueba los límites de las definiciones, los campos de desarrollador y los mensajes frente al tamaño de datos declarado; no puede usar el CRC o bytes posteriores como datos de una actividad.
- Rechaza arquitecturas inválidas y marcas de tiempo comprimidas que carezcan de referencia previa. Conserva los valores válidos, incluidos 0 W y la distinción de sensor ausente.
- Seis casos de regresión sintéticos nuevos, además de las pruebas existentes de Analytics y exportación. No se ha contrastado aún con FIT reales de diferentes fabricantes ni se ha añadido verificación CRC.
- Race Display: cambio limitado a la importación posterior de actividades en Analytics; no cambia el protocolo TV1/TD1, la vista previa ni el firmware. La validación física de la beta Garmin sigue pendiente.
- Sincronización privada: sin cambios, permanece desactivada. No modifica datos guardados ni publica en las tiendas.

## v49 · Recuperación de nube
- La recuperación requiere una confirmación vinculada a la revisión y generación remota; no pierde metadatos por cerrar el diálogo ni antes de completar la escritura. El resto de registros se combina; los conflictos se muestran.
- Race Display no cambia. Sincronización pública pendiente de validar SMTP de producción.
## v48 · Race Display de alto contraste
- Nueva presentación: objetivo en cabecera, desfase estimado destacado, potencia 3 s frente a plan del tramo, NP acumulada estimada, velocidad media, distancia y terreno pendientes, avisos y control. Tipografía reforzada y separadores marcados en ambos temas; dos campos opcionales, perfil Race limpio por defecto. Los perfiles guardados se conservan.
- La vista previa decodifica el mismo texto que se copia. Simula posición y tiempo, incluye las paradas en la media y deja en blanco las cifras que necesitan sensores. El control se muestra en metros por debajo de un kilómetro.
- TD1 permanece por defecto y muestra guiones en los dos campos de terreno. TD2 experimental incorpora cimas y de 2 a 56 muestras de ascenso acumulado. Se añaden puntos donde el error de interpolación es mayor, hasta alcanzar una desviación de 2 m o agotar el espacio disponible. El desnivel es estimado. Se mantiene la lectura de TD2 con 24 muestras equidistantes. Se comprueban vínculo al plan, integridad, longitud máxima de 837 caracteres, límites y orden. La beta anterior solo admite TD1.
- La NP estimada usa ventanas válidas de 30 segundos y media de cuartas potencias. Se muestra a partir de 571 ventanas, unos 10 minutos continuos. Tras un corte de señal, al recuperar una ventana completa y alcanzar ese mínimo se indica «NP PARCIAL». Las pausas del cronómetro conservan las muestras válidas.
- Se incluyen pruebas de transferencia, terreno, interfaz en Playwright y casos nativos en RaceTests.mc. Pendientes de validar la compilación, las pruebas nativas y la lectura física en el Edge. El cambio de código fuente no actualiza el campo instalado.

## v49 · Beta privada de sincronización
- Alta pública deshabilitada en la interfaz; lista de membresías administrada por el servidor con RLS restrictiva. Conserva la última versión de Race Display incorporada a main. SMTP de producción pendiente para ampliación.
## v50 · Cabeceras y paradas
- Todas las secciones del plan mantienen su cabecera dentro del flujo; solo queda fija la barra superior. Los destinos de navegación reservan su altura y las cabeceras largas pueden ocupar dos líneas sin desplazar el control.
- Ruta → Paradas reúne el selector de modo oficial y los editores de paradas. Avituallamiento muestra primero objetivo y total, conserva los desplegables individuales y elimina los dos controles generales de plegado. El modo oficial mantiene los cálculos por tramos. Sin cambios en el código de Garmin.

## v51 · Transferencia Race Display independiente
- Llevar y compartir → Trayecto FIT contiene la descarga normal y la vinculada a Race Display (identificador TVxxx), con los pasos de Garmin Connect y compartir cuando el móvil lo admite. El módulo Race Display muestra exclusivamente el plan TV1, configuración TD1/TD2 y los ajustes/previa plegables; los botones TXT desaparecen y se conserva la copia manual si el portapapeles falla.
- Instantánea compartida por ruta durante la sesión: ambos menús reutilizan el mismo plan y los mismos bytes del FIT vinculado; si se recalcula la ruta, se mantiene y avisa hasta actualizar explícitamente. La descarga normal sigue siendo independiente. La elección TD2 se guarda localmente junto a los perfiles; TD1 continúa como opción de compatibilidad.
- Imagen de referencia v49 facilitada por el usuario, con color y campos completos, y paleta a color en la simulación web. No se modifican los formatos de intercambio ni el campo Connect IQ instalado; sigue pendiente comprobar la beta instalada (TV1/TD2) y el dispositivo físico.

## v54 · Capacidad de sincronización (corrección sobre la versión publicada v51)
- Biblioteca local completa con contador de rutas y aviso si falla el almacenamiento. La copia de nube pasa de 6 a 48 MiB de JSON; migración de 8 a 64 MiB de JSONB en servidor preservando estructura y acceso privado. Se mantienen los controles de revisión y las copias existentes.
- Caso de prueba de diez rutas largas preparadas con sus estrategias y referencias de Analytics. El número de rutas no es un cupo fijo.
- Garmin v50 es independiente: no se cambia pantalla, firmware o formato de transferencia.

## Guía del Garmin v50 incluida en la web v56
- Race Display abre la guía del simulador Garmin v50 junto a los códigos del plan. La vista web manual se identifica por separado.
- Las duraciones de referencia utilizan el total del plan seleccionado y el escenario En tiempo. Los ajustes se aplican desde Connect IQ. Se mantienen los códigos, el campo Garmin y el menú de trayecto.

## v56 · Simulador web de Race Display

- Desde Inicio → Race Display, abre un plan guardado y pulsa «Simular en la web». También está disponible en «Preparar Race Display» después de elegir referencia y personalizar la pantalla. «Demo en la web» usa una ruta ficticia de 18 km con una parada y funciona sin plan.
- La reproducción usa el mismo TV1 y la configuración TD1 o TD2 que se copiarían a Connect IQ. Respeta las preferencias de perfil y terreno. La demo incluye avisos separados de bebida y recarga mediante TD3. El botón «Probar en el Garmin» conserva las instrucciones para el campo v50. El FIT sigue en «Llevar y compartir».
- Se abre en la salida. «Reproducir» pasa a carrera. Arrastrar la barra pausa, volver a la salida conserva el instante y reiniciar lo lleva a cero. Hay velocidades 10×, 30×, 60× y 120×. Adelantado y retrasado modifican un 5 % el tiempo en marcha. Los tiempos de parada se mantienen.
- Se reutilizan el diseño completo de 420 × 600, los glifos y los cálculos del simulador v50. Los vatios y sensores son ficticios. La NP comienza a los 600 segundos virtuales. No se emula el firmware ni se graban actividades, cambian preferencias o envían datos al dispositivo.
- El motor y las fuentes de la pantalla se cargan al abrir el simulador y se incluyen en la caché local. Si cambia el horario en segundo plano, la prueba conserva la referencia inicial y avisa para que se actualice al volver. No requiere actualizar el campo Garmin v50.
- Verificación de integración con Playwright en tests/race-simulator.browser.mjs, incluida en tests/dashboard.browser.mjs.

## v57 · Menú Race Display
- Inicio abre el último plan completo cuando está disponible; «Cambiar» muestra las rutas guardadas. Sección Garmin con preparación y prueba en casa separadas, y accesos al simulador web, demo y seguimiento móvil.
- La guía de prueba permite elegir Mi plan o Demo y calcular la duración a 10×, 30×, 60× y 120×. Los valores se aplican manualmente en Connect IQ. Volver desde los códigos conserva la selección de la prueba; no envía datos ni modifica el campo.
- Preparación distingue las dos casillas, conserva personalización, copia real y respaldo manual. FIT permanece en Llevar y compartir. Se mantienen los protocolos TV1 y TD1/TD2 de la web v56; TD3 es un formato del campo v50, no un nuevo exportador en esta entrega.

## v58 · Transferencia Garmin clara
- TV1 lleva la estrategia y TD1/TD2 son alternativas de personalización en la segunda casilla. TD2 añade desnivel positivo estimado y subidas restantes; TD1 permite compatibilidad con versiones anteriores o rutas sin altimetría. Se explica TD3 (demo), sin generar un tercer código para rutas.
- TD2 y perfil activos por defecto; selector de terreno junto al código. Se conserva la elección explícita TD1. Restablecer recupera los valores predeterminados.
- Desde Cambiar → planes guardados, «Códigos Garmin» accede directamente al plan, sin el menú intermedio. Se conserva el acceso a la guía de simulación v57 y a más opciones de la ruta; no se modifica el firmware.

## v59 · Giros MTB y espacio adaptativo en Race Display v51

- En el mapa de Planner, **Marcar giro** proyecta el toque sobre el recorrido. Si hay varias pasadas por el mismo lugar, se puede elegir el kilómetro. El sentido se confirma a mano. Los cruces anteriores siguen sin flecha hasta que se editen.
- Al invertir la ruta hay que confirmar otra vez la dirección. El plan guardado conserva la confirmación y sus metros. Los enlaces simplificados conservan un cruce genérico.
- En **Llevar y compartir → Trayecto FIT**, el archivo vinculado incluye los giros confirmados si «Tus waypoints» está activo. El nombre del próximo punto contiene el identificador TV del plan y la dirección. El FIT normal usa el tipo Garmin y la dirección legible.
- El simulador comparte la misma copia del track y la lista final de giros del FIT vinculado. La vista **Mapa** dibuja el recorrido localmente y permite saltar al próximo cruce. Las curvas del GPX no generan órdenes de giro.
- En el Edge, la página de mapa la gestiona Garmin. El nuevo campo muestra una banda compacta cuando la celda lo permite. En la página completa, sin tomas pendientes se aprovecha el espacio para el giro, el perfil o el tiempo restante.
- [Preparación, capturas y validación de Race Display v51](../garmin/race-display/CAMBIOS-v51.md). La actualización web y la distribución de Connect IQ se hacen por separado.

## v60 · Race Display para el día de la carrera

- Inicio → Race Display abre la estrategia fijada en el dispositivo. Si todavía no hay una, propone la última estrategia terminada. «Cambiar» permite fijar otra o abrir sus códigos sin modificar la última sesión de Planner. La guía para probar el campo en casa queda en Ayuda y el ejemplo es secundario.
- «Preparar el Garmin» muestra TV1, TD2 por defecto cuando hay altimetría, TD1 compatible, la vista de salida y la opción de compartir ambos códigos con un gesto explícito. El FIT de navegación se mantiene aparte. La comprobación del Edge es manual y queda ligada a la preparación. El campo Connect IQ conserva la versión v51. Los giros del simulador proceden del FIT vinculado. Si cambian las indicaciones en Planner, se debe confirmar el cambio antes de reemplazar el FIT guardado, aunque TV1 sea idéntico.
- Cada preparación se guarda por ruta en IndexedDB, base tv-analytics-v2 versión 4, tabla local races, fuera de las cuatro tablas de sincronización. Conserva trazado, perfil, horas, paradas, TV1, configuración de pantalla, FIT vinculado y referencia de Analytics. Si falla el almacenamiento se muestra una advertencia. La selección de otra ruta no modifica el plan fijado. Los cambios de Planner se comparan antes de actualizar la preparación.
- El simulador comparte posición entre la pantalla del Edge, el mapa y el perfil. «En ruta con el móvil» ofrece trazado, rutómetro, hora prevista, puntos de interés y firme conocido. El GPS es opcional, se detiene al ocultar o cerrar y no se graba. Las teselas requieren conexión. Sin mapa base se mantienen la geometría y los puntos.
- Comprobación local con node --test tests/*.test.mjs y node tests/dashboard.browser.mjs. Para la prueba física, confirmar que TV1 y TD2 de la misma referencia se sincronizan en Connect IQ, que el Edge muestra el objetivo y el trayecto correcto en Real · GPS y que el perfil y los avisos concuerdan. Sin validación física en esta entrega.

## v61 · Analytics después de la salida

- En **Analytics**, elige una salida guardada o compara el plan de referencia con la actividad FIT o GPX con horas. El informe abre en meta o en el último punto comparable. **Refrescar** conserva la pestaña, el kilómetro y el tramo elegido.
- **Resumen** separa el desfase en marcha y en paradas. Un valor positivo indica retraso y uno negativo, ventaja. Toca una pérdida o recuperación para ver el tiempo de ese tramo y el acumulado al final del mismo. El perfil, la gráfica y el mapa comparten la selección.
- El mapa usa la geometría del plan. Cada color corresponde a la diferencia en ese tramo, con una banda neutra de ±30 s. La línea discontinua marca la parte sin comparar. Si faltan las teselas, el trazado sigue disponible. El tiempo sin señal queda sin clasificar.
- **Tramos** permite ordenar por kilómetro o por pérdida. Los parciales se calculan antes de reducir la gráfica. En rutas habituales se usan cortes cada 5 km en MTB o gravel y 10 km en carretera, adaptados a la longitud, a las subidas y a los huecos de GPS. Subidas y firmes son desgloses alternativos en marcha.
- La potencia prevista y la medida se muestran cuando están disponibles. NP, pulso y cadencia del resumen FIT se refieren a la sesión completa, incluso si solo coincide parte de la ruta.
- **Paradas** conserva las anotaciones y permite simular la duración prevista. Una pausa detectada no confirma una ingesta. **Calibrar** explica la elegibilidad y pide confirmación para ajustar futuras estimaciones de tiempo.
- Los informes anteriores pueden completarse con su actividad original. Se comprueban identidad, plan y totales antes de añadir los parciales y la curva detallada en una sola transacción. Las copias anteriores siguen siendo compatibles.
- Esta entrega afecta a la web. El plan enviado a Race Display, los códigos Garmin y la versión de Connect IQ se mantienen.

## v62 · Display Studio y Race Display v52

- Dos campos opcionales en pantalla completa, sin duplicar la distancia restante. Tres posiciones independientes para el mapa y vistas previas con el plan activo.
- Trabajo mecánico simulado en la web y medido con potenciómetro en la banda v52. La banda clásica conserva los códigos anteriores.
- [Configuración y compatibilidad](../garmin/race-display/CAMBIOS-v52.md).
- Race Display v52.1 permite seleccionar el trabajo acumulado en cualquiera de los dos campos de Race Original. Conserva los ajustes de mapa y las configuraciones guardadas.

## v63 · Estrategia por kJ y Race Display v53

**Planner → Ruta → Ajustar kJ y avisos.** Define un objetivo de trabajo y, si hay una última subida, una reserva. En una ruta nueva el formulario propone avisos por kJ. Para conservar el reparto anterior, elige «Del plan». «Por tiempo» usa minutos en marcha y mantiene el seguimiento de kJ. Al guardar la preferencia para carretera, gravel o MTB se reutilizan los intervalos y la compatibilidad Garmin en nuevas rutas de ese deporte. El objetivo y la reserva se quedan en la ruta actual.

- **Antes de salir.** Compara los horarios central y conservador, el coste en kJ y los cambios de ritmo por sector. El cálculo usa los vatios y la duración en marcha de cada segmento. El perfil, la ficha de subida, el brífing y el rutómetro muestran referencias de trabajo. Las opciones de ritmo son simulaciones. El último puerto queda protegido y las alternativas evitan acelerar en descensos y senderos identificados.
- **Comida.** La cesta de la salida sigue definiendo el número de tomas. El nuevo reparto ajusta los avisos y deja el agua por separado. Se mantiene el plan original cuando hay tomas manuales, reparto fijo, hora tipo o avituallamientos de comida anclados, o si no hay huecos adecuados para todas las tomas. Revisa el resultado de cada horario antes de aplicar cambios. Las cantidades de comida no se calculan a partir de los kJ.
- **Garmin.** Con el campo v53 instalado, marca la casilla de compatibilidad. Actualiza la preparación y envía el FIT vinculado y los dos códigos de esa misma revisión. La curva va dentro de TD1 o TD2. Cuando el campo gestiona las tomas, el FIT vinculado conserva giros y agua y omite los puntos de comida automáticos. El FIT normal mantiene sus puntos. Con versiones anteriores, deja desmarcada la casilla y usa los avisos por distancia. Las preparaciones guardadas se conservan hasta aceptar una revisión.
- **Simulador web.** Los escenarios permiten comparar tiempo y trabajo a la misma distancia. Puedes probar un cambio de ritmo, una potencia fija, cero vatios y pérdida de señal. El registro simulado no modifica el plan guardado.
- **Móvil.** El GPS localiza la posición sobre el plan. Los kJ son previstos. El registro permite marcar, omitir y deshacer tomas y guardarlas localmente si se activa esa opción.
- **Analytics.** En «Ver kJ» compara trabajo previsto y medido sobre la parte coincidente del recorrido. Los cortes de potencia quedan marcados con cobertura y subtotal. La comparación completa con otra salida exige el mismo trazado y potencia completa. Para completar un informe antiguo hace falta su actividad original.

El trabajo mecánico medido suma los vatios de cada intervalo válido multiplicados por los segundos activos y divididos por 1000. Un minuto a 300 W suma 18 kJ. El pulso aporta contexto sobre el esfuerzo. Un tramo a 0 W conserva el acumulado y una pérdida de señal deja la medición incompleta.

[Guía de Race Display v53 y pruebas en el Edge](../garmin/race-display/CAMBIOS-v53.md) · [Pantalla del simulador web](../icons/race-display-v53.png)

## v64 · Race Display v54

- Display Studio permite Race Original o Race kJ, con subida automática independiente y banda de mapa sin cambios. Race Original conserva los campos y el diseño de desfase, potencia, NP y velocidad media.
- Race kJ utiliza la curva de trabajo si existe. La vista automática se activa solo en rangos de subida del plan y con la navegación válida. Muestra trabajo previsto hasta cima y datos de trabajo total y referencia, sin inferir trabajo de un tramo que no se haya medido.
- El formato V conserva los códigos antiguos y requiere v54 cuando se usa. [Guía](../garmin/race-display/CAMBIOS-v54.md).

## v66 · Comparador de Race Display en la web

- Cuatro vistas del recorrido en Display Studio y selector directo en el simulador: Race Original, Race kJ, Subida y Mapa. «Mi pantalla» respeta la selección enviada, incluida la subida automática.
- Cambiar de vista conserva el instante, la reproducción y las muestras acumuladas. No modifica los códigos, los campos guardados ni el FIT. Las vistas forzadas de trabajo pueden mostrar estimaciones del Planner aunque no se hayan incorporado al código; en el Edge real se necesita el código correspondiente. Garmin sigue en v54.

## v67 · Coherencia de referencias y registros

- Planner, mapa y documentos de ruta muestran el horario conservador del plan logístico. GPX con horas guarda esa misma referencia en Analytics; FIT y Race Display conservan la referencia elegida para cada preparación. Las tomas fijas mantienen su posición, con las horas de la referencia correspondiente. La exportación desactivada de comida también se respeta en los avisos fijos TD.
- El margen de trabajo de cada escenario usa su propio coste previsto de la última subida. No se modifican las cantidades ni el reparto nutricional.
- El registro móvil muestra los eventos previstos también en modo fijo, identifica los pendientes y solo registra una toma por confirmación. El simulador no añade nuevos avisos durante la pérdida de referencia.
- Analytics admite completar una actividad sin potencia con el mismo registro que sí contiene potencia, tras comprobar referencia y tiempos y preservando anotaciones.
- Se conserva el formato y el campo Connect IQ v54. La validación del campo físico y sus avisos durante navegación real quedan pendientes.

## v68 · Tactik Engine 2.0 (estudio experimental)

- Planner → Ruta → Precisión y comparar escenarios: comparación de referencias central y conservadora, estudio de sensibilidad física y horquilla por sectores. «Fijar plan A» guarda únicamente una comparación en memoria para contrastar cambios de configuración en la misma ruta. No modifica ni sustituye ninguna preparación, el horario de logística o el reparto de tomas.
- El estudio distingue la duración en marcha de la incertidumbre temporal. En asfalto confirmado, con altitud y previsión disponibles, muestra una sensibilidad a la componente lateral del viento y estima el trabajo necesario a la velocidad del modelo; cuando no se requiere empuje se contabiliza un tramo compatible con inercia. No infiere trabajo medido ni extrapola estas hipótesis al sendero. No modifica la curva enviada al Garmin.
- El mapa y el perfil ofrecen una capa «Precisión», con calidad de datos local (firme, altitud, previsión y validación). Los colores no son garantías de seguridad ni bandas estadísticas. El terreno técnico sigue siendo una hipótesis; no se conocen obstáculos ni el estado de cada sendero.
- Analytics → Calibrar añade validación cronológica general y por firme: cada salida de prueba se evalúa con las anteriores, sin reutilizar el dato de prueba. Muestra el error antes y después; solo el estudio experimental utiliza un factor validado, evitando aplicar de nuevo el factor que ya lleva el plan.
- En ruta con el móvil y simulador web muestran una previsión orientativa de llegada cuando existe horario y referencia GPS. El ajuste usa movimiento observado suficientemente continuo, conservando las paradas previstas; se oculta ante pérdida de referencia. El estudio experimental no altera los códigos TV/TD; la mejora de códigos compactos de v55 se describe abajo.
- El motor experimental no se promociona al cálculo principal antes de validar comparaciones reales. Sin ajustes nutricionales automáticos nuevos. Sigue pendiente probar el dispositivo físico.

## v68 · Race Display v55, subidas compactas para ultras

- V4/5/6 compactan intervalos; TD2 E compacta cimas y G comparte las de los rangos. Se mantienen los códigos anteriores, la capacidad de 837 caracteres y la integridad de todas las ascensiones; la resolución adaptativa se anuncia.
- Vista Race kJ sin cambio automático evita duplicar cimas cuando coinciden con el TD2. La banda del mapa web marca el subtotal de potencia incompleto incluso sin K1. [Guía v55](../garmin/race-display/CAMBIOS-v55.md).

## v69 · Planner y paradas

- Ruta reúne los kJ previstos, los avisos, el gráfico y la explicación del cálculo en un recuadro. Precisión y escenarios y Confianza se consultan por separado. El control Detalles cambia de + a − al abrir.
- Se recupera el orden del apartado 04 de la v49. Ajustes del plan, En la ruta y Resultado son grupos plegables. En la ruta reúne Paradas y avituallamientos, Bidones, Puntos de agua y Servicios. Sin estrategia, Bidones permite activar el plan de forma explícita. Consultar el grupo no lo activa. El modo oficial mantiene únicamente las paradas oficiales.
- El apartado 04 ofrece un único editor de paradas en Sencilla, Rápida y Completa, incluso antes de crear la estrategia. Cuando hay un resumen de Objetivo y Total, aparece primero. El modo oficial se activa dentro de Paradas y avituallamientos.
- Los recuadros cerrados muestran un dato del plan junto a «Detalles +». Por ejemplo, se ve el trabajo medio por kilómetro, el tiempo del Motor GPT-6.3 Astra o la causa del nivel de confianza.
- En Ruta → Precisión y escenarios, «Usar este resultado» selecciona el horario experimental del Motor GPT-6.3 Astra para compartir esa ruta. También se puede elegir en Compartir → Horario para compartir. La opción queda guardada por ruta. «Restaurar ajustes originales» la desactiva. Se mantiene la comparación del plan central con el plan A.
- El horario seleccionado conserva las paradas y se aplica al FIT con Virtual Partner, al GPX con horas, a las chuletas, a la ficha y a los resúmenes. El mensaje que acompaña al enlace incluye la estimación del remitente. El enlace sigue llevando los ajustes y recalcula la ruta en el dispositivo de destino.
- Race Display v55 y su vista previa utilizan los nuevos tiempos de paso. El código TV1C transporta el horario del Motor GPT-6.3 Astra con el formato existente. Analytics identifica la referencia elegida. Si ya hay una preparación distinta, compara ambas versiones y acepta la de Planner para actualizar el FIT vinculado y los códigos. Vuelve a enviarlos al Garmin.

## v70 · Códigos Garmin en Mis rutas

- En Mis rutas, cada preparación guardada muestra el identificador de Garmin, la referencia y la hora de salida. Toca «Copiar plan» y pega el código en la casilla 1 de Connect IQ. Después toca «Copiar pantalla» y pégalo en la casilla 2. Si el navegador bloquea la copia, queda seleccionado el código en la misma fila.
- La lista recupera los códigos guardados en este dispositivo sin abrir Planner ni recalcular el horario. Si detecta un cambio de hora, sentido o referencia, avisa de que se copiará la versión guardada.
- En las rutas planificadas que todavía no tienen códigos locales, «Preparar códigos Garmin» crea el primer par con la estrategia de esa ruta, los datos disponibles en el dispositivo y la configuración de pantalla actual. Revisa la hora y la referencia antes de copiar. Los borradores deben completarse primero en Planner.
- Race Display v55 conserva sus códigos, vista previa y pantallas. Esta actualización no requiere reinstalar el campo de Garmin. Las preparaciones siguen siendo locales y no se incluyen en la sincronización de rutas.

## v71 · Configurador Race Display paso a paso

- Compartir → Preparar el Garmin presenta primero las cuatro vistas del simulador: Original, Race kJ, Subida automática y Mapa. Distingue pantalla principal, activación automática en subida y vista de mapa.
- En Personalizar puedes elegir campos y tema. Las letras A/B/C de la vista previa corresponden a los selectores y marcan el rectángulo real de cada campo visible. Los datos fijos y las bandas temporales se distinguen de los campos editables.
- En Compartir códigos se muestra el diseño elegido y se copia TV1 en la casilla 1 y TD1 o TD2 en la casilla 2. Toda modificación de pantalla vuelve a generar su código con el mismo formato y actualiza la preparación local. Mis rutas conserva la copia rápida.
- Cambia Planner y el simulador web. Race Display v55 mantiene la compatibilidad; no hay cambio de firmware ni del formato de transferencia.

## v90 · Actualización de la aplicación instalada (sustituye la estrategia de caché anterior)
- El service worker prepara todos los recursos de la nueva entrega y valida la versión antes de instalar. Los archivos precargados se sirven de esa misma caché, sin mezclar versiones por una conexión lenta. Las demás peticiones no se guardan en la caché del worker.
- Se comprueba al abrir, volver al primer plano, recuperar conexión y cada cinco minutos mientras esté visible. Una actualización lista se ofrece con «Actualizar ahora» o «Más tarde». No se recarga sola. Se bloquea la recarga durante vistas en ruta, diálogos, sincronización y guardados pendientes; la biblioteca y la cuenta no se borran.
- Las versiones antiguas que todavía no incluyen el aviso deben cerrarse completamente y abrirse una vez con conexión. La actualización pendiente también puede activarse al cerrar todas las pestañas controladas.


## v92 · Revisión central de estrategia

La acción Crear estrategia compara horarios y revisa conjuntamente ruta, meteorología, paradas y cobertura de agua mediante los cálculos existentes. Guarda una propuesta explícitamente, conserva los ajustes manuales, permite fijar la salida, y presenta las dudas antes de exportar. Véase [motor central](ESTRATEGIA-CENTRAL.md). No cambia el protocolo Garmin ni el cálculo de esfuerzo personal.


## v95 · Continuidad de Race Display

La portada y preparación web presentan el estado de revisión asociado al plan guardado. La revisión se conserva en las preparaciones locales, sin modificar TV1/TD ni FIT. Si cambia, se compara antes de sustituir la preparación. La guía usa una vista generada por el simulador, real para el plan seleccionado o de ejemplo sin ruta, y enlaza la identidad pública registrada en los canales de publicación. La versión instalada y los mínimos de compatibilidad se distinguen de la versión web. No se cambia el firmware Garmin.

## v98 · Compatibilidad de avisos y sincronización
- Las lecturas de avisos utilizan claves codificadas, compatibles con el validador de copias. Las claves antiguas válidas del diccionario riskOff se convierten al validar la copia, localmente al consultar la ruta y sin eliminar rutas ni estrategias. El resto del validador se conserva.
- La propuesta distingue motivos críticos y avisos de revisión por separado. Evita duplicar el déficit de agua y enlaza las causas desde el Centro de avisos. Se mantienen los estados de descarga de v97 y los ajustes manuales.
- No se cambia el formato de Race Display, TV/TD, FIT ni el esquema de Supabase.

## v99 · Pacing independiente de los avisos
- Crear estrategia calcula inmediatamente con los datos disponibles, incluso si hay consultas externas pendientes o avisos críticos de logística. El botón guarda el pacing cuando existe un horario calculable; no certifica que la salida sea segura. Los riesgos y su gravedad siguen visibles y se actualizan por separado.
- La hora elegida queda fija por defecto. Si el usuario decide permitir otra hora, solo se comparan alternativas cuando un límite de paso configurado tiene margen insuficiente. La disponibilidad de agua no cambia la selección de horario ni el ritmo por sí sola. Se conservan las paradas y ajustes manuales.
- La propuesta muestra tiempos, potencia media y NP previstas, velocidad en marcha y trabajo mecánico estimado. Los datos no disponibles se muestran como —. Al guardar se vuelve a calcular con los datos disponibles más recientes sin exigir repetir la revisión por cambios de consultas externas.
- El estado de pacing guardado se distingue de la revisión de riesgos. Race Display conserva el formato y muestra el estado de avisos; no requiere cambios de firmware.

## v100 · Acción de estrategia compacta
- Crear/Actualizar estrategia utiliza el componente compartido tv-strategy-bar, con icono de tamaño explícito y ayuda alineada. Los textos largos de proveedores y conflictos ya no viven dentro del botón; solo se muestra un estado corto debajo y los motivos completos continúan en la campana. El cálculo y la lógica de v99 se mantienen.

## v101 · Crear estrategia en un toque
- El botón de portada calcula y guarda inmediatamente con los datos disponibles. No abre un formulario intermedio ni propone cambiar la hora elegida. Solo se indica el cálculo en curso y la confirmación breve. Los avisos siguen en la campana; el estado guardado no valida la salida. Se puede deshacer desde la ayuda. Los detalles de horarios y precisión quedan disponibles de forma opcional desde la «i» y las alertas correspondientes.


## v104 · Compartir códigos Garmin
- Los códigos TV1 y TD aparecen antes de los avisos de planificación: agua, revisión, curva de trabajo y precisión temporal se consultan en un desplegable cerrado por defecto, sin borrar avisos ni alterar los códigos. La revisión de compatibilidad de pantalla queda tras su botón de copia; los errores reales de generación y los cambios pendientes de Planner se mantienen visibles. No requiere actualizar Race Display de Garmin.

## v106 · Vamos a crear tu TactikVelo

Después de configurar el GPX o FIT en **Nueva ruta**, revisa el resumen de la salida antes de abrir el Planner. Puedes volver a Nueva ruta para corregir los datos. En el Planner, el botón de ajustes junto a **Actualizar estrategia** permite revisar una ruta ya planificada.

| Modalidad | Qué puedes ajustar |
|---|---|
| Sencilla, seleccionada al empezar | Ruta, salida, ciclista, bici, ritmo, potencia en llano, subida y bajada, horario y previsión. |
| Rápida | Lo anterior más nutrición y bidones. |
| Completa | Lo anterior más paradas, fuentes y servicios. |

El ritmo y los avisos de comida se eligen por separado. Puedes fijar tus vatios en **Manual** y recibir avisos por kJ, por tiempo o adaptativos. Para indicar las tomas por kilómetro, escribe los puntos en orden y separados por espacios, por ejemplo `12 24,5 38`. Completa en el Planner los alimentos de las tomas nuevas.

En **Datos y buscadores** puedes revisar la cobertura, activar consultas y completar el firme que falta. Si OpenStreetMap aún está buscando, puedes crear la estrategia con la estimación disponible. Cuando llegue el firme, el Planner permite comparar el cambio de duración y decidir si aplicarlo. Los avisos de agua siguen visibles y no impiden guardar un horario calculable.

En **Motores y escenarios**, compara duración, llegada y trabajo en kJ. Central, Conservador y Motor GPT-6.3 Astra son referencias para la portada y para compartir. **Precisión y confianza** explica qué datos afectan a la estimación. Véanse las [reglas de cálculo y actualización](ESTRATEGIA-CENTRAL.md).

**Race Display.** Los códigos TV1 y TD conservan su formato. Si cambias el horario, la potencia o las tomas de una ruta ya preparada, revisa los códigos de Compartir y vuelve a enviar al Garmin los que hayan cambiado. Este paso web no requiere instalar otra versión del campo.

## v108 · Prioridades en los detalles del Planner

El resumen de cada pestaña muestra el resultado actual. Los ajustes principales se sitúan antes de listas largas. El menú, las pestañas locales y el regreso al Planner mantienen sus destinos.

- **Bidones y fuentes.** «Ver plan» abre la información del cálculo. El aviso de cobertura indica si el recorrido depende de puntos sin verificar o si hay tramos sin cubrir. La elección de fuentes y la revisión de rellenos siguen siendo opcionales.
- **Autonomía.** El selector directo guarda la sudoración habitual. El modo manual conserva los ml/h fijados. «Comparar autonomía» simula los cinco perfiles con la carga y las paradas actuales. Al aplicar un perfil se reactiva el consumo automático y se recalcula la estrategia de agua. La pestaña de consumo permite simular cantidades concretas. Sin previsión completa conserva la comparación relativa sin aplicar estimaciones.
- **Ruta, ritmo, recorrido y tiempo.** Los datos de la ruta y los controles de ritmo preceden a la calibración. La previsión distingue los datos disponibles de los pendientes. El mapa, el perfil y las subidas conservan sus filtros.
- **Paradas, servicios y nutrición.** Se puede añadir una parada antes de recorrer la lista, filtrar servicios antes de consultar los guardados y revisar el objetivo o el inventario antes de editar. La planificación oficial mantiene sus reglas.
- **Salida y exportación.** El Roadbook prioriza los filtros, el equipo muestra el material pendiente y los controles de descarga preceden al listado de waypoints. El acceso desde Analytics abre la comparación rápida.

**Race Display.** La reorganización web conserva el campo y los formatos de transferencia. Simular o cerrar el comparador mantiene el plan. Si se aplican ajustes que cambian las tomas o los horarios de una ruta ya enviada, revisa los códigos actualizados en Compartir.

## v113 · Motor MTB en paralelo

- Con la bicicleta MTB, **Crear estrategia → Motores y escenarios** muestra una estimación adicional. **Planner → Ruta → Motor MTB** compara duración, llegada, kJ y NP. El horario elegido sigue gobernando Garmin, la alimentación y el agua. La prueba funciona en Sencilla, Rápida y Completa.
- La simulación conserva las pausas y parte del horario central. Si el GPX tiene altitud y suficientes muestras, busca rampas breves y estima cambios de esfuerzo, frenadas y relanzamientos. Con vatios personalizados respeta los límites del plan. Las curvas y los cruces conectados en el mapa son indicios. La dificultad real del sendero sigue sin verificarse.
- Los márgenes de terreno son provisionales. Se suma el 4 %, 11 % o 20 % del tiempo en marcha por sector según la confianza alta, media o baja. El margen de navegación requiere tres salidas comparables de longitud similar y al menos dos con desvíos. Ningún margen genera trabajo mecánico.
- En **Race Display → En ruta** del móvil, la estimación de llegada usa el horario elegido y solo traslada el ritmo observado a terreno similar con suficientes datos. Una posición dudosa interrumpe el ajuste y conserva el último punto fiable. El campo Connect IQ se mantiene sin cambios.
- Guarda la referencia antes de salir. Al importar la actividad en **Analytics**, el tiempo de desvíos reconocidos con regreso cuenta en el total y se separa de la marcha en el recorrido. Los dos motores se comparan sobre los mismos metros fiables. Las pérdidas de señal no se interpretan automáticamente como errores de navegación.
- En **Calibrar**, el ciclista puede incluir o retirar una salida individual comparable. El ajuste personal por terreno solo se activa si mejora el error en al menos tres comprobaciones cronológicas en conjunto y no empeora el peor caso. Se limita al 10 % en cada sentido. La calibración general queda separada.
- Las pruebas sintéticas cubren una rampa de 50 m al 15 %, curvas enlazadas, señal irregular, paradas y dos desvíos con regreso a 120 y 240 m del trazado. Queda por contrastar el error de ambos motores con salidas reales de MTB.

## v115 · Elegir el motor de cada ruta

**En una ruta abierta** pulsa **Motor de estrategia**, encima del ritmo y la potencia. Revisa duración, llegada, trabajo y potencia normalizada de las opciones disponibles. Al pulsar **Aplicar y actualizar estrategia** se recalcula la ruta. Cerrar el cuadro conserva el plan. También puedes volver al modo automático o deshacer la actualización desde la información de la estrategia.

**Al crear o editar** entra en **Elegir motor**, aplica la selección y confirma la estrategia. Funciona en Sencilla, Rápida y Completa. El motor queda guardado por ruta, independiente del modo manual o automático del ciclista y sus bidones.

| Motor | Criterio |
| --- | --- |
| Central | Sigue el ritmo y los ajustes de la ruta. |
| Conservador | Incorpora el margen de tiempo al horario y al cálculo de los consumos. |
| Motor GPT-6.3 Astra | Ajusta tramos y viento lateral cuando hay datos. |
| Motor MTB | Disponible con bicicleta MTB. Estima rampas breves, frenadas y relanzamientos. |

- **Automático** conserva el funcionamiento anterior. El horario de referencia se mantiene y la logística reserva el margen conservador. La apertura de una ruta anterior no activa un motor nuevo.
- **Con un motor elegido**, su horario rige el ritmo por tramo, la llegada, controles, trabajo, hoja de ruta, avisos, En ruta y exportaciones. Las tomas y el agua usan esa previsión si están activas. Se conservan las decisiones manuales. Las paradas de relleno se calculan sobre la versión sin esos rellenos y se incorporan una sola vez. Las alertas meteorológicas pueden seguir comparando otros escenarios.
- El motor MTB conserva por separado los márgenes de terreno y navegación. Al cambiar de MTB a carretera o gravel se pasa al Central con un aviso. El cálculo MTB sigue disponible para analizar el error aunque se haya elegido otro motor en la misma bicicleta.
- **Compartir** permite enviar un horario alternativo sin cambiar la estrategia. La preparación de Garmin conserva el par de código y FIT ya guardado hasta que se acepte el cambio. Se mantienen los formatos de Connect IQ. Analytics guarda el motor asociado a cada referencia.
- Se han probado cambios sucesivos de motor, cancelación, reapertura, ajuste manual, paradas, En ruta, FIT y TV1 con recorridos de prueba. Sigue pendiente contrastar las estimaciones del motor MTB en salidas reales.

## v116 · Analytics por tramos

- **Resumen** mantiene la distancia común y el reloj de la comparación original. El porcentaje mide la coincidencia del GPS con el trazado. El tipo de firme se comprueba por separado.
- **Calibrar** permite registrar los firmes fiables de una actividad parcial y retirar la muestra. Por firme se requieren al menos 2 km, 10 minutos previstos y una relación entre tiempo en marcha y base de 0,6 a 1,8. Se descartan paradas, huecos, desvíos y posiciones dudosas. Se exige una referencia compatible, previsión completa, viento de cara de hasta 15 km/h y salida en el margen de 30 minutos, medido al minuto visible en los parciales. El ciclista confirma que rodó en solitario en condiciones comparables.
- El ajuste por firme utiliza hasta cinco muestras por perfil y firme y se aplica desde la tercera, limitado al 10 % por sentido. Los parciales tienen su propia clave, se descuentan los ajustes generales ya aplicados y se deduplica cada actividad. El ajuste general y la validación cronológica del Motor GPT-6.3 Astra mantienen las salidas completas.
- Si una circular MTB comienza a mitad del recorrido y termina cerca de esa salida, se revisa el final que quedó sin clasificar. Solo se recuperan para los firmes intervalos verificados en el sentido del plan anteriores al punto inicial. Se indica cuánto procede del regreso y se conserva la gráfica original.
- **Motor MTB** admite sectores completos fiables aunque coincida menos del 80 % del plan. La navegación mantiene su requisito de cobertura del 98 % sin tiempo desconocido. Las referencias anteriores sin estimación MTB permiten una simulación orientativa sobre los mismos metros comunes, independiente de la calibración. Solo se estudian rampas cortas si se conservan las cotas originales y coinciden con la geometría guardada.
- Vuelve a abrir la salida en Analytics. Si faltan los datos para separar posiciones dudosas, **Calibrar → Elegir actividad original** añade los agregados tras comprobar que el archivo y la referencia coinciden. Se mantienen las notas, el informe y la aprobación individual. El cambio afecta a la web y conserva el campo Garmin.

## v116 · Muros y senderos en el motor MTB

En **Motor de estrategia → Motor MTB** elige la dificultad predominante de los senderos de la ruta. Se puede revisar la previsión antes de aplicar el cambio. **Auto** conserva la configuración de las rutas anteriores. **Fluido** permite rodar más en secciones pedaleables. **Técnico** y **Muy técnico** limitan la velocidad estimada en bajadas y curvas de senderos identificados. Cada dificultad mantiene su serie de calibración. La elección se guarda por ruta y se puede deshacer.

En **Ruta → Motor MTB** se muestran los kilómetros y la marcha estimada de todos los senderos identificados. Los muros incluyen sectores con pendiente estimada de al menos el 10 %. Un mismo tramo puede aparecer en ambos datos. Cuando el archivo no permite verificar una rampa breve, las cotas disponibles aún pueden respaldar una pendiente sostenida. El motor conserva el aviso sobre la resolución del track.

- El ritmo automático estima el esfuerzo en función de la pendiente, el FTP, la duración y la recuperación entre repechos. En modo personalizado se respetan los vatios manuales. Las estimaciones de potencia y velocidad sirven para planificar la marcha y el trabajo mecánico.
- Los giros aislados y las curvas enlazadas afectan a la frenada y al relanzamiento. Se aprovecha la geometría aunque falte la etiqueta de firme. Estos tramos permanecen sin identificar y fuera del aprendizaje por firme.
- En **Analytics → Resumen → Motor MTB**, las referencias anteriores a la estimación MTB permiten probar distintas dificultades cuando el tramo común incluye senderos. La simulación es temporal. Se conserva la referencia y el registro de la actividad. Los ajustes personales requieren confirmación en **Calibrar**.
- El motor sigue en prueba. Una comprobación retrospectiva sobre una sola actividad permite detectar errores de modelado, pero hace falta contrastar los resultados en otros recorridos. Las pruebas del repositorio usan geometrías sintéticas.

## v117 · Analytics y estado del aprendizaje

- La portada separa informes, salidas distintas, posibles duplicados, incluidas y pendientes de confirmar. Una coincidencia de relojes y distancia solo identifica posibles copias, sin borrar archivos ni cambiar la estrategia original.
- Elige un perfil para ver muestras y factor general, muestras por firme (incluidos parciales), validación del Motor GPT-6.3 Astra y aprendizaje MTB por clase y navegación. Cada informe explica sus propias contribuciones y motivos de exclusión.
- La lista permite editar el nombre visible y las observaciones, abrir la ficha de análisis o Calibrar y borrar con confirmación. Al borrar una muestra vinculada se retira su aportación; se mantienen las ambiguas de versiones antiguas hasta retirarlas expresamente. Los planes permanecen.
- El resumen prioriza desfase, perfil y mapa, ganancia/pérdida por pendiente y firme, trabajo mecánico medido y observaciones de tomas. Un FIT no verifica las ingestas.

## v118 · Menú de Analytics
- Portada con última salida y perfil real del plan, colores de los mejores/peores parciales y distinción de intervalos no comparables. Los accesos a los parciales abren el explorador en la posición correspondiente.
- Importación, historial agrupado por posibles copias y detalle de calibración se desplegan desde el menú. Se conserva la confirmación de las muestras y el borrado individual de informes.
- El resumen de calibración sigue el perfil seleccionado, muestra muestras reales por firme y el progreso general. Los detalles de cada motor y los motivos de exclusión siguen accesibles.
- La ficha tiene pestañas de balance, tramos, paradas, calibración y nutrición. Las observaciones de tomas permanecen voluntarias; los kJ son trabajo mecánico, no comida consumida.

## v119 · Aprendizaje por evidencia disponible

- Analytics vuelve a evaluar los informes guardados con los nuevos criterios. La hora prevista ya no excluye una salida. Una referencia reconstruida, sin previsión compatible o con viento fuerte permite calibrar los firmes fiables, sin alterar el factor global; MTB admite sus sectores fiables. La navegación requiere una referencia previa y cobertura casi completa sin cortes.
- Se conserva la confirmación de bicicleta/esfuerzo, la exclusión de actividades en grupo y la identificación de copias. Marcar grupo conserva la decisión en el informe y retira sus aportaciones individuales. La portada muestra salidas distintas, incluidas y pendientes, y las muestras MTB por tipo.
- Se conservan los mínimos de distancia/tiempo, los límites robustos y las pruebas de mejora cronológica. No se infiere potencia ni pulso no registrados, no se modifica FTP ni los planes guardados.

## v120 · Aprendizaje independiente del motor elegido

- Las nuevas importaciones MTB generan una comparación posterior de terreno si el plan original no tenía previsión MTB. En un informe antiguo, **Calibrar → Preparar comparación MTB** solicita una vez el archivo grabado original; añade únicamente la comparación, preserva las notas, estrategia y muestras ya confirmadas.
- La previsión usa el horario base guardado y la geometría del plan, sin ajustar con la propia actividad. Se excluyen sectores incompletos, posiciones dudosas y desvíos; se rescata el regreso circular fiable cuando no se solapa. No se usa para calibrar navegación retrospectiva. Se señala el origen posterior y se conserva la confirmación independiente MTB.
- Motor GPT-6.3 Astra usa también las muestras parciales de firme ya confirmadas: convierte completas y parciales a cocientes absolutos compatibles, desduplica por salida y descuenta el factor ya aplicado al horario. Se conserva la validación cronológica y el ajuste global solo con salidas completas.

## v121 · Un solo dato en todas las pantallas

- **Horas previstas.** Todas las vistas, las chuletas y la ficha usan `R.clockTime`, que redondea al minuto más cercano igual que las duraciones. Antes unas pantallas redondeaban y otras cortaban los segundos: la misma llegada salía como 11:43 y 11:42. El horario conservador sigue la misma regla. No usar `toLocaleTimeString` en otro módulo.
- **Llegada provisional.** Nueva ruta se calcula sin firme y ahora lo dice. En el paso siguiente se indica cuántos minutos suma o resta el firme identificado, también mientras llegan los tramos. No cambian ni el cálculo ni el momento de la consulta a OpenStreetMap.
- **Hidratos de partida.** Una ruta nueva empieza en el objetivo recomendado para su intensidad (`CARB_BANDS`) y lo sigue hasta que el ciclista elige el suyo (`gphAuto`). Personalizado conserva el último. Las rutas guardadas mantienen su cifra, y una ruta nueva ya no hereda la de la ruta anterior.
- **Mejor hora.** La tarjeta del día elegido enseña la misma salida que «Recomendado». Los demás días siguen con la previsión semanal.
- **Portada.** Con la estrategia al día, la acción principal es **Llevar y compartir**. **Actualizar estrategia** vuelve cuando el ciclista cambia un ajuste. La previsión y las consultas de OSM se recalculan solas y no la piden.
- Las huellas de los ajustes (`pacingInputStamp` y `strategyUndoStamp`) normalizan el ritmo. Antes, reabrir la primera ruta de un dispositivo la marcaba como cambiada sin estarlo. `strategyStamp` no cambia: Race Display la guarda con cada preparación.
- No cambian los códigos ni el formato de Race Display.

## v122 · Circulares que empiezan antes de la salida

- Si el ciclocomputador empieza a grabar poco antes del punto de salida de una circular, los primeros puntos caen sobre el final del recorrido y la salida entera se descartaba («No hay suficiente distancia común fiable»). `matchRide` detecta ese caso (hasta 5 km grabados antes, o un cuarto de las rutas cortas), repite la lectura desde el paso por la salida y conserva la que reconoce más puntos. Lo grabado antes queda sin clasificar. Empezar a mitad de la circular se lee como antes.

## v124 · Dificultad de OpenStreetMap en el motor MTB

- La consulta de firme ya recibía `mtb:scale`, `smoothness` y `tracktype`. `R.wayDifficulty` los lee y `matchSurface` los devuelve aparte (`S.surf.quality`, tramos `{d0,d1,q}`). Los tramos de firme no cambian: Central, Conservador, Motor GPT-6.3 Astra, Analytics y los códigos de Garmin reciben lo mismo que antes. No hay consultas nuevas.
- **Senderos.** `mtb:scale` 0 es fluido, 1 medio (el modelo de siempre), 2 técnico y 3 o más muy técnico. Sin esa etiqueta se usa `smoothness`. `sac_scale` es de senderismo y no se usa. En **Auto** se aplica por tramo donde hay dato. Una dificultad elegida a mano manda en todos los senderos.
- **Pistas.** Un piso blando (`grade4`, `very_bad`) o roto (`grade5`, `horrible` o peor) usa una rodadura de 0,012 o 0,016, entre la pista normal (0,009) y el sendero (0,018). Son valores orientativos, pendientes de contrastar con salidas reales. Se aplica también con la dificultad de sendero elegida a mano.
- La dificultad de sendero solo actúa en bajadas, curvas enlazadas y sendero fluido, como el selector. Una subida técnica no se penaliza.
- El firme guardado por versiones anteriores no tiene este dato. El panel MTB lo dice y ofrece volver a buscar. Con el motor MTB activo, un cambio de dificultad se propone con «Comparar» y no mueve solo el horario guardado.
- **Tramos sin camino en el mapa.** Si OSM responde y no hay ninguna vía a 25 m, el motor MTB calcula el tramo como sendero (`q:'unmapped'`). La dificultad elegida a mano también se aplica ahí. Siguen contando como firme sin confirmar y no aprenden. Un trozo que OSM no llegó a contestar (`miss`) conserva la mezcla de siempre.
- **Carretera en MTB.** `MTB_ROAD` usa rodadura 0,0105, un 3 % menos de velocidad y un máximo de 45 km/h.
- **Subidas por sendero.** El recorte fijo del 30 % se retira de forma gradual entre el 1,5 % y el 9 % de pendiente. Sustituye al alivio anterior del 6 %.
- Contraste con 11 salidas reales con potenciómetro en tres comarcas. El error medio del tiempo en marcha baja del 6,3 al 3,0 % en las cinco usadas para ajustar y del 9,8 al 6,2 % en las seis reservadas. Son de un solo ciclista, sin viento y con los vatios medios de cada salida. Las bajadas extremas siguen saliendo optimistas en Auto.
- Auto conserva su clave de calibración. Su historial mezcla salidas previstas con la física anterior y con la nueva, y un ajuste de carretera ya aprendido puede corregir dos veces (como mucho un 10 %) hasta que entren salidas nuevas.

## v125 · Motor Opus 5.6 en prueba

- Motor único para carretera, gravel y MTB (`motion-engine.js`), elegible en **Elegir motor** y comparado con el central en Ruta. No sustituye a Central, Motor GPT-6.3 Astra ni Motor MTB, ni cambia planes guardados.
- Simula celdas de 10 m con inercia y frenada anticipada. Usa el viento y el aire de la hora de paso y el estado de cada pista que ya llega en la consulta de OpenStreetMap (`detail` en `tv-superficie`). No añade servicios externos. El firme guardado antes de esta versión solo tiene tres clases: hay que actualizarlo. En MTB, lo que no está en el mapa se trata como sendero, salvo si pasa de un tercio de lo consultado: entonces el trazado no sigue el mapa y queda sin confirmar.
- El plan guardado lleva la previsión por sectores. Analytics compara real, Motor Opus 5.6 y central en los mismos metros (**Balance**). Las salidas que incluye el ciclista ajustan por separado los vatios y el tiempo (`motion-learning.js`), y **Calibrar** muestra ese ajuste. Si se añade después el archivo con potencia, la comparación incorpora los vatios.
- Medido con 33 salidas reales de un solo ciclista. Las 16 de carretera y 9 de MTB sirvieron también para ajustarlo; 8 de MTB de montaña quedaron fuera. A igual potencia media, error medio del total: carretera 1,3 % (Motor GPT-6.3 Astra 1,5 %), MTB de ajuste 1,6 % (Motor MTB de la v124 2,2 %) y MTB de montaña 4,5 % (4,8 %). Solo con FTP y objetivo, MTB de ajuste 2,3 % (2,9 %) y montaña 5,3 % (5,9 %): con tan pocas salidas, la ventaja sobre el Motor MTB es pequeña. En carretera el total es algo peor que el del Motor GPT-6.3 Astra (2,8 % frente a 2,3 %). Gravel no tiene medidas: es una interpolación.
- Tiempo de cálculo en un ordenador, mediana de 33 rutas: 8–9 ms. Central y Conservador juntos tardan 38–42 ms, y el Motor MTB de la v122 añadía 21 ms.
- **Guardar referencia** no guardaba el plan y cambiaba el color del mapa: el selector de color del mapa recogía cualquier `data-mode`. Ahora solo atiende a `#modes`.

## v126 · Base común y altitud del IGN

- La base de los motores se configura para cualquier ciclista. Las salidas incluidas en Analytics mueven el Motor Opus 5.6 como mucho un 10 %, en vatios y en tiempo. Al llegar al tope se pide revisar el FTP y el peso.
- Con vatios propios, el Motor Opus 5.6 los supera solo en rampas donde no bastan para mantener 5 km/h, hasta 1,2 veces el FTP. Si ni así alcanza, sube más despacio.
- La altitud del terreno sale del MDT de 25 m del IGN en España (`terrain-ign.js`). Si falta algún cuadro o la ruta sale de España, se usa Open-Meteo para toda la ruta. Los planes que ya usaban la altitud del terreno conservan la suya hasta pulsar **Actualizar altitud del terreno**.
- Error medio del total con las 33 salidas de comprobación, a igual potencia media y cambiando solo la altitud: carretera 3,0 % con el modelo de 90 m y 1,4 % con el del IGN; MTB del Segrià 1,8 y 1,9 %; montaña 7,1 y 3,8 %. Si el archivo ya trae buena altitud, no hace falta cambiarla.

## v127 · Mi roadbook: la Consulta de En ruta, editable

- **Dos pantallas separadas.** En ruta (`race-mobile.js`, `en-ruta-*.js`, `css/race-mobile.css`) es la pantalla de respaldo cuando falla el GPS de la bici: no cambia. Mi roadbook es una copia de su pestaña Consulta con archivos propios: `book.js` (control), `book-view.js`, `book-map.js`, `book-edit.js` y `css/book.css`. Puede leer utilidades de En ruta, pero no al revés; lo vigila `tests/potencia-subidas.test.mjs`. No tiene GPS, sonido ni avisos de toma.
- **Es un resumen del Planner, sin parámetros propios.** Usa su mismo reloj (`plannerTimeline`, `withPlanner`): el motor elegido y, en Automático, el central. No usar `withPlan` ni el horario conservador para sus horas. Las tomas son las de la lista del Planner, en sus mismos km; las subidas, las de su filtro más las que tengan potencia propia. La fila **Salida** muestra lo configurado: motor, ritmo, vatios, FTP, bici, hidratos y bebida. En Automático, la lista de tomas del Planner lleva horas del horario conservador; el roadbook conserva el km y escribe la hora de paso del Planner. Con un motor elegido coinciden km y hora. La hoja completa sigue la misma regla. Lo comprueba `tests/roadbook-planner.browser.mjs`.
- **De un vistazo.** Llegada, Muros y Viento de cara. Al tocar Muros o Viento de cara se filtran la chuleta, el mapa y el perfil; otro toque lo deshace. El rato de viento y el de cada subida o muro es en marcha, sin paradas. Subidas y muros indican con qué parte del trabajo previsto se llega; no es una medida de la reserva de glucógeno.
- **Muros.** Son los de `R.findWalls` (12 % en 200 m o 14 % en 100 m). Si la altitud del archivo no sirve (`wallsWhy`) se muestra «—» y el motivo, nunca «0».
- **Edición.** `bookChange` aplica el cambio a `S`, recalcula con `update()` (que lo guarda) y devuelve el plan nuevo con `refresh`. Deshacer recupera ritmo, tomas y paradas de esa sesión. En una subida solo se ven **Intensidad** (Plan, zonas o A medida) y **Vatios**; no volver a una fila de zonas. Se cambian la potencia de cada subida, el producto, los gramos, las unidades y el momento de cada toma, y los minutos de parada.
- **Sin botones.** Cada dato se cambia tocándolo (`editorFor`): producto, hidratos, unidades, hora, ritmo, FTP, vatios, pesos y g/h, en la misma fila. Escribir vatios de llano, subida o bajada pasa el ritmo a Personalizado. Motor, salida, bidones y demás abren su página o diálogo con `bookLeave`, y **Mi roadbook** vuelve a la fila de origen (`BOOK_BACK`).
- **Potencia por subida.** `S.pace.climbs=[{d0,d1,rev,k|w}]`, en metros de la ruta completa y según el sentido. `k` es una zona y sigue al FTP; `w` son vatios fijos. `R.resolveClimbs` la convierte en `pace.efforts` para los motores. Todos la respetan, también el de `motion-engine.js` (v125): ni la fatiga ni lo aprendido la cambian. Los motores reciben siempre `paceNow()`, nunca `S.pace`. No aumenta la fatiga prevista en el resto de la ruta: el modelo no la calcula. Una ruta nueva no hereda estos valores.
- **Datos que llegan solos.** Una previsión o una altitud que llega mientras se escribe o se toca un control espera a que se termine.
- **Viento.** `R.headwindStretches` recorre la ruta cada 500 m con su dirección real y la previsión de la muestra más cercana. Une tramos separados por 1 km o menos y omite de la lista los de menos de 1 km, aunque los suma en el total. «Donde más te perjudica» es el mayor producto de componente frontal por distancia. La previsión se consulta en 40 puntos como máximo, así que los límites son aproximados. Sin previsión, o con previsión parcial, se indica: no se da por calma. `headShare` usa el mismo cálculo.
- **Hoja completa.** La vista larga (`pvRoadbook`) sigue disponible en las opciones de la pantalla.
- **Mis rutas.** Las rutas con plan guardado muestran **Mi roadbook** y **En ruta** en una fila propia. «Solo ruta» no cambia.
- **Altitud al reabrir.** `openRoute` pide el relieve después de pintar. Lo cubre `tests/altitud-reabrir.browser.mjs`.
- El historial de tomas en el Edge está evaluado en [su propio documento](GARMIN-HISTORIAL-TOMAS.md). Esta entrega no cambia Connect IQ, los códigos ni su formato.

## v129 · Respaldo del mapa

- Si ningún servidor de Overpass contesta en 90 s, el firme sale de las teselas vectoriales de OpenStreetMap de VersaTiles (`surface-tiles.js`). El resto de la ruta usa ya el respaldo, sin volver a esperar.
- El respaldo trae tipo de vía, superficie y `tracktype`. No trae `smoothness`, `mtb:scale` ni los cruces de la navegación MTB. Los tramos quedan en `S.surf.lite` y la app lo indica. «Volver a buscar» pide otra vez los datos completos.
- Si ya había firme completo guardado, un fallo al actualizar no lo sustituye.
- Comprobación en 8 rutas genéricas (172 km, sin salidas de usuarios): misma clase de firme en el 99,9 % y mismo estado detallado en el 92 %. El tiempo en MTB del Motor Opus 5.6 cambia un 0,45 % de media (máximo 2,3 %). Sin mapa cambia un 4,3 % (máximo 12,3 %).

## v133 · Margen de llegada con la duda del viento

- El margen del Motor Opus 5.6 suma la duda del viento (`windDoubt`). La hora prevista no cambia.
- Con la previsión cargada se piden a Open-Meteo unas 40 previsiones posibles en 8 puntos como máximo (`wind-ensemble.js`): ICON hasta 6,5 días y ECMWF hasta 14. Solo si se usa el motor o se abre su panel. No se guardan. Sin ellas se aplica el error típico según los días que faltan.
- El margen base no se reduce los días claros: mide el error del motor con el viento real, no el de la previsión.
- Comprobación con 60 días de previsiones pasadas en 5 rutas genéricas: el tiempo falla un 1,2–1,6 % de punto a punto a un día y un 4,2–5,0 % a siete; en circulares, 0,3–0,9 % y 0,8–1,6 %. De uno a tres días las previsiones del conjunto se parecen demasiado, por eso se les añade el error de un día.

## v133 · Motor Road 2.0 en prueba

- Motor nuevo (`road`), solo para bicis de carretera. Usa el simulador del Motor Opus 5.6 con el asfalto ajustado aparte (`ROAD` en `motion-engine.js`): algo más de rodadura y más prudencia en bajadas empinadas. No parte del Central ni lo cambia.
- Opción «Vas a rodar»: solo, en grupo o en pelotón (`pace.company`). Pertenece a la ruta. Baja la resistencia del aire (`COMPANY`) y amplía el margen. Con una bici que no es de carretera se borra.
- Ajustado con 29 salidas en solitario de Segrià, Prelitoral, Prepirineo y Pirineo. Error medio del tiempo total en 8 salidas reservadas, con la misma potencia media: Central 3,4 %, Motor GPT-6.3 Astra 3,1 %, Opus 5.6 2,1 %, Road 2.0 1,9 %.
- El efecto del grupo sale de solo tres salidas (dos de equipo y una marcha), sin otras para comprobarlo.
- No mejoraron el error, y no se añadieron: rodadura según la temperatura, otra resistencia al subir o bajar y otro factor de viento.
- Una salida quedó fuera porque su potenciómetro se desvió: subiendo, los vatios medidos no explicaban la velocidad. Otra acaba en pista.
- El plan guardado con este motor lleva `engine:'road'` en `motion`. El aprendizaje de Analytics es común con el Opus 5.6 y conserva el tope del 10 %.

## v134 · Datos y buscadores, solo con fuentes externas

- La lista deja de repetir lo que se configura en la misma pestaña (recorrido, salida, ciclista, vatios, nutrición, bidones y paradas) y la calibración, que sigue en **Precisión y confianza**. Una toma sin alimentos se avisa en la línea inferior.
- La lista añade **Altitud del terreno** (IGN u Open-Meteo), **Detalle del firme** y **Duda del viento**. Cada fila dice si el dato se ha descargado y si lo usa el motor elegido. Si no lo usa, pone **No se usa** y no cuenta en el total.
- El plan guarda de dónde salió la altitud (`demFrom`). En los planes anteriores se muestra «Modelo del terreno» hasta que se actualice.
- **Aplicar** vuelve a pedir la duda del viento que haya fallado y el detalle del firme que falte al motor elegido.

## v135 · Nuevo nombre del Motor 2.0

- El Motor 2.0 pasa a llamarse **Motor GPT-6.3 Astra** en toda la app. Solo cambia el nombre: el cálculo (`precision-engine.js`), la clave interna `precision`, los planes guardados y los códigos de Garmin siguen igual. El **Motor Road 2.0** es otro motor y conserva el suyo.
- Los motores ya no llevan la etiqueta «En prueba» en ninguna pantalla. Los márgenes y los errores medidos se siguen mostrando.

## v136 · Por qué elegir cada motor

- En **Elegir motor**, cada opción añade «En esta ruta:» con los datos que ese motor aprovecha (`engine-reasons.js`): sendero y rampas (MTB), carretera, puertos y compañía (Road 2.0), reparto del firme y viento (Opus 5.6), asfalto con viento lateral (GPT-6.3 Astra) y margen añadido (Conservador).
- Los motivos salen del estudio ya calculado. No recomiendan un motor ni cambian horarios. Si falta un dato, lo dicen. La recomendación llega en la v149.
- **Avisos de comida** (antes «Objetivo y avisos») solo pide la modalidad: Por kilojulios (por defecto en rutas nuevas sin preferencia guardada), Adaptativa, Por tiempo o Según el terreno. `autoCadence` calcula los intervalos y `syncWork` los rehace con cada cambio de horario (`strategy.auto`). Editarlos en el Planner los fija. Cantidades, bidones y tomas por kilómetro se ajustan en el Planner.
- Salida, Ciclista y bici y Previsión comparten una fila compacta para que motor, potencia y datos queden más arriba. La previsión muestra temperatura y viento; el resto, al tocarla.
- `crossM` en el estudio de precisión suma el asfalto donde el viento lateral retrasa al menos un 0,5 %.

## v137 · La bebida sigue el esfuerzo

- `drink-effort.js` reparte los ml por hora en tramos de unos 15 min según la potencia prevista: más en los duros (hasta +30 %) y menos en los suaves (hasta −25 %). El total no cambia: lo deciden la temperatura y el sudor. Es una estimación prudente, no una medida de sudoración.
- `drinkPlan` acepta `effort` y lo usan bidones, recargas automáticas, mapa del agua, fallo de fuentes, recordatorios de bebida, tomas y códigos de Garmin. Con previsión completa se combina con el reparto por calor.
- Consumo constante, como antes, sin potencia prevista, en salidas de menos de 30 min y con «Solo avituallamientos oficiales». Bidones y recargas fijados a mano se conservan; cambia cuándo se vacían.

## v138 · Todos los motores en Precisión y escenarios

- Ruta ya no tiene tarjetas sueltas de Motor MTB, Road 2.0 u Opus 5.6. **Precisión y escenarios** lista todos los motores disponibles con la bici elegida (`engine-fold.js`): cerrada, cada fila da duración, diferencia con el Central, llegada y el porqué en esta ruta; abierta, lo que suma o resta tiempo, senderos, muros, firme o márgenes.
- En carretera salen a la vez Road 2.0 y Opus 5.6. Un solo botón cambia de motor. Debajo quedan el plan A, la horquilla y la calidad de los datos.
- No cambia ningún cálculo ni el motor guardado.
- Desde la v149 la lista está en la configuración de la estrategia y Ruta enseña solo el motor del plan.

## Pruebas en grupos

- `node tests/run-browser.mjs` pasa todas las pruebas de navegador; con `2/4` pasa un grupo. GitHub lanza los cuatro a la vez, aparte de las de cálculo. Un fallo no detiene a las demás y su motivo queda como aviso de la ejecución.
- Un archivo `*.browser.mjs` nuevo entra solo. `dashboard.browser.mjs` ya no carga a los demás.

## v139 · Neumáticos, postura y forma de bajar

- Cada bici del garaje guarda el tipo de neumático y la postura habitual. **Mis datos** guarda cómo se baja en asfalto y en tierra. Todo es opcional. Con «Normal» los motores Central, MTB, Road 2.0 y Opus 5.6 dan el mismo resultado que en la v138, y el perfil guardado no cambia.
- Los valores y sus fuentes están solo en `bike-setup.js`. El neumático suma rodadura, la postura multiplica el CdA y la forma de bajar multiplica los topes de velocidad con pendiente inferior al −1 %. Los de neumáticos salen de ensayos en tambor y los de postura, de rangos publicados. Los dos escalones de bajada (−12 % y +10 %) son una suposición.
- La ruta copia los datos al elegir la bici (`pace.tyre`, `pace.position`, `pace.descent`). Las rutas guardadas no cambian. Al cambiar el tipo de bici a mano se quitan los neumáticos y la postura de la anterior.
- El modelo y la medida del neumático siguen siendo una nota sin efecto en el cálculo. El «Tipo de bicicleta» tampoco cambia el tiempo.
- La calibración de Central y MTB lleva la configuración en su clave (`gearKey`). Los motores Opus 5.6 y Road 2.0 aprovechan los vatios de salidas con otra configuración, pero no sus tiempos.

## v140 · Agua y sales en Bidones y fuentes

- **Bidones y fuentes** empieza por «Plan de agua calculado» y sigue con «Tu sudoración: agua y sales»: sudoración habitual, sal en el sudor, ml/h y mg/h de sodio, con lo que lleva el plan. Es el único sitio donde se editan.
- **Totales** (Nutrición) se queda con hidratos, cafeína y tomas. El aviso de sodio abre Bidones y fuentes.
- La referencia de sodio ahora también depende de cuánto se suda (`sodiumRange`, cuarto parámetro), con los mismos multiplicadores que el agua (`FL_SWEAT`). Con sudoración media no cambia. El sodio puesto a mano se respeta.

## v141 · Roadbook, pantalla propia

- La cabecera lleva el título **Roadbook**, el nombre de la ruta, las opciones y cerrar. Se retiran las pestañas, el acceso a En ruta y el botón de ubicación, que son de En ruta. **Deshacer el último cambio** está en las opciones.
- **Ampliar mapa** lo abre a pantalla completa (`rm-bigmap`), igual que la chuleta. El mismo botón o Escape vuelven. Cerrar el punto elegido devuelve la vista de toda la ruta.

## v142 · Rutómetro

- **Mi roadbook** pasa a llamarse **Rutómetro** en toda la interfaz. Solo cambian los textos: las claves internas (`roadbook`, `book*.js`), los planes guardados y los códigos siguen igual. En las notas anteriores se conserva el nombre de entonces.

## v143 · Capas y cambios en el mapa del Rutómetro

- Sobre el mapa ampliado solo hay dos botones: cerrar y **Ajustes del mapa**, un desplegable con las capas, los km de cada tipo, Fuentes y Servicios. No añadas controles sueltos encima del mapa.
- El mapa colorea el recorrido por **Viento**, **Firme** o **Pendiente** (`book-layers.js`), con los datos y colores del Planner. La leyenda se queda en una línea y la franja del perfil sigue la misma capa. Tocar la capa activa la quita. Donde se pasa dos veces queda encima el viento de cara o la rampa más dura.
- En el mapa ampliado, tocar el recorrido abre los datos de ese punto (viento, firme, pendiente, vatios previstos) y permite añadir una parada o una toma. Los iconos abren la misma ficha editable que la chuleta. **Fuentes** y **Servicios** se añaden a la ruta con `savePoi`, igual que en el Planner.
- Confirmar el plan corta la búsqueda de firme en curso. La capa **Firme** pide los trozos que falten. El firme nuevo se ve en el mapa, pero el horario no lo usa hasta aceptarlo en **Comparar**.
- La chuleta filtra por **Firme**: tramos de 200 m o más. El mapa dibuja también los más cortos.
- Una parada creada aquí (`type:'otro'`, «Parada») se borra al ponerla en «Sin parar».

## v144 · El mismo viento para todos los motores

- `WIND_AT_RIDER` pasa de 0,7 a 0,45. Central, Conservador, Astra y MTB cambian de tiempo cuando hay previsión de viento; Opus 5.6 y Road 2.0 ya usaban 0,45 y no cambian. Astra tenía su propio 0,7 escrito a mano para el viento lateral. Ahora hay una sola constante, en `logic.js`; no escribas el valor en otro sitio.
- Medido con potenciómetro en 33 salidas de carretera de un solo ciclista (2024-2026; Segrià, Garrigues, Alt Camp, Conca, Penedès, Prades, Noguera y Pirineo), con el viento previsto de cada día. Error por tramo de 400 m con AROME: 7,0 % con 0,45 y 8,8 % con 0,7. El mejor valor es 0,40, con un intervalo del 95 % de 0,40 a 0,45; con ICON-EU es 0,45 (0,40 a 0,50).
- Sin comprobar: costa, llanuras muy abiertas y otros ciclistas. En MTB (9 carreras) y en el Pirineo (casi sin viento) los datos no permiten afinarlo.
- Cambio de tiempo en llano con 10 y 20 km/h de viento: −0,5 % y −1,6 % en una ruta circular; −7 % y −10 % con todo de cara; +7 % y +9 % con todo de cola.
- La calibración aprendida se conserva, con la misma clave. En rutas circulares el desfase con la física anterior es pequeño y se corrige al entrar salidas nuevas (mediana de las cinco últimas). Una referencia de ida sin vuelta guardada antes de la v144 en un día de viento puede desviar más esa muestra: conviene no incluirla.
- AROME acierta algo más que la previsión actual en carretera (7,1 % frente a 7,4 %, en 31 salidas) y no mejora en MTB. Se añade en la v145.

## v145 · Viento de AROME en más zonas de España

- `wind-arome.js` pide aparte el viento y las rachas de AROME (2,5 km) y los pone sobre la previsión general, hora a hora. Temperatura, lluvia y cielo no cambian. El resultado va a `S.wx`: todos los motores, el mapa y los avisos usan el mismo viento, y se guarda para usarlo sin cobertura.
- Solo entre las latitudes 38 y 42,1 y al este de la longitud −8, Baleares incluidas. Más al sur y en el oeste de Portugal AROME no trae datos (comprobado en su archivo público). Al norte de 42,10 la previsión normal de Open-Meteo ya lleva AROME; no amplíes la zona sin comprobar qué modelo usa allí Open-Meteo.
- AROME llega a unos dos días. Más allá se usa la previsión general, con un paso gradual de tres horas. Si la consulta falla o tarda más de 5 s, el plan sigue con la previsión general.
- Se aplica a todas las bicis para que haya un solo viento por ruta. La mejora está medida en carretera (7,1 % frente a 7,4 % por tramo); en 9 carreras de MTB no mejoró (11,1 % frente a 10,8 %).
- «Mejor hora» compara los días con la previsión general, sin AROME.

### Barro: medido y sin penalización

- 38 salidas de MTB de un ciclista en el Segrià y las Garrigues, comparando el mismo tramo de 100 m y sentido entre días, con vatios y viento de AROME. Tras 8 mm o más en tres días, la rodadura sube 7 diezmilésimas en pista y sendero, con un intervalo del 90 % de −6 a +20: cerca de un 1 % del tiempo en llano y sin diferencia clara con cero.
- La lluvia de tres días que usa el aviso casi no predice nada (correlación 0,12). Hay indicios de más efecto con lluvia fuerte en las últimas 24 horas (2 salidas) y con el suelo muy húmedo (8 salidas): faltan datos para fijar un valor.
- Por eso el barro sigue siendo un aviso y no cambia la llegada. No añadas una penalización sin más salidas en mojado. Sesgo probable: con mucho barro no se sale o se eligen caminos que drenan.

## v146 · El aviso de barro cuenta la lluvia del mismo día

- A los 3 días anteriores se suman las horas del día de la salida ya terminadas al salir. La hora en curso y las siguientes no cuentan. Al cambiar la hora de salida se recalcula sin otra consulta.
- Los umbrales no cambian (5 y 20 mm) y la llegada tampoco: sigue siendo un aviso. «Incluye previsión» sale también si parte de la lluvia de ese día aún no había caído al consultarla.
- Las horas llegan en la zona de la ruta y se guardan en ms con `utc_offset_seconds`. Los datos de más de 3 horas se vuelven a pedir aunque la ruta siga abierta.

## v161 · Tus ajustes en las copias y varias estrategias por ruta

- **Copias:** `user-settings.js` lleva despensa, hora tipo, sudoración, equipo base y demás ajustes al archivo y a la nube, con un permiso aparte. No entran las marcas de preparación de cada ruta (`tv-equipo-<id>`, `tv-inv-<id>`).
- **Tomas y paradas:** al añadir, quitar o cambiar una parada, cada toma a mano se queda en su km (`holdMeals`, `placeMeals`, `settleMeals`). Solo cambia la toma de esa parada.
- **Mi comida y bebida:** `comida.js` pinta bidón, geles, despensa, hora tipo y sudoración, igual en Mi perfil y en Nutrición.
- **Varias estrategias:** `estrategias.js`. La que se usa es el plan de siempre; las demás van enteras en `versions`, dentro de la misma ficha, hasta 8, con sus cifras de cuando se guardaron. «Crear otra de cero» (`clearStrategy`) conserva recorrido, puestos del archivo (`file:true`), bici, intensidad, salida y nombres de subidas. «Usar esta» intercambia las dos y vuelve a abrir la ruta.
- **Historial de la ruta** (`historial.js`, `recordHistory` en `saveLast`): compara el plan guardado con el anterior y apunta cada cambio con hora y km, venga de donde venga. Hasta 60 por estrategia; los seguidos sobre lo mismo se juntan. Se ve en «Tus cambios», por hora o por km, y en la pestaña Historial de Avisos, donde lo que sigue en el plan se marca en la gráfica (`historyPins`). No cuenta en la campana; el Planner dice el último.
- **El rayo** siempre recalcula (`tacticaStart`): al día vuelve a pedir la previsión y dice qué cambia, sin perder el punto de «Deshacer». La ventana de información desapareció: estado, deshacer, detalles y ayuda están en Mis estrategias.
- **«Actualizar estrategia»** queda pegado bajo la cabecera al bajar por el Planner (`watchStrategyButton`).
- **Gráfica del Planner:** todas las marcas llevan su símbolo; las que se pisan bajan a otra fila.

## v162 · Mis datos y Mi garaje

- `garaje.js` sustituye a los tres formularios antiguos (`riderEdit`, `garageOpen`, `garageEdit`) por una ventana con dos pestañas. Cada cambio se guarda al momento, con los límites de `normalizeGarage`.
- La bici marcada es la predeterminada en rutas nuevas. Al tocar una se despliegan todos sus campos.
- Con el plan creado, cambiar el perfil no toca la ruta: «Usar los míos» y «Usarla en esta ruta» lo aplican. Al preparar una ruta nueva se aplica al momento, salvo que se quite la marca.
- Desde una ventana del plan (`!mine-yo`, `!mine-bicis`), esa ventana se cierra y vuelve en la misma pestaña al terminar.
- **Avisos en globos:** ya no hay franja encima de las cifras. Cada ventana da sus avisos en `notices()` y `sheet-view.js` pinta el globo de la pestaña (rojo si es crítico) y su línea dentro, salvo que la pestaña ya lo diga (`shown`).
- **«Nueva ruta»** (`renderSetup`, `css/setup.css`): resumen con perfil arriba, filas, opciones plegadas y barra fija con la llegada y «Continuar a estrategia».
- `css/sheet.css`: las ventanas sin gráfica (`data-comida`) ya no heredan el desplazamiento de las que la tienen; las pestañas tapaban el principio de la lista en el móvil.
- **«¿Cómo vas?»** (`setupCompany`) sustituye a Tipo de salida y Prioridad, que ningún motor leía. Solo sale con bici de carretera; en grupo o en pelotón elige el Motor Road 2.0, el único que cuenta el rebufo, y al volver a «Solo» o cambiar de bici se recupera el motor anterior. `outing` y `priority` se siguen guardando para no cambiar la huella de los planes existentes.

## v163 · Calendario, Detalles de estrategia y campana

- **«Fecha y hora de salida»** (`salida.js`, `css/salida.css`) sustituye al calendario en `#dialog`: días a un toque, hora con ±15 min, llegada y luz arriba; el mes, debajo, marca los días con previsión. Solo se aplica con el botón.
- **Detalles de estrategia** es ahora una pestaña de «Mis estrategias» (`detailsHtml` en `estrategias.js`; `strategyCheck` y `strategyView` en app.js). Mirarla no guarda nada. Desaparecen `css/strategy.css`, el diálogo «Crear tu TactikVelo» y `tacticWorkHtml`; rehacer las tomas o todo el avituallamiento está al final de la pestaña y avisa de lo que se pierde.
- **Vuelta entre ventanas:** `leaveBook` guarda el «Deshacer» de la ventana que se cierra y `bookReturn` lo devuelve. Vale para el calendario, los detalles y Mis datos.
- **Campana:** `foodRisks` avisa de los hidratos que faltan (menos del 85 % del objetivo) y de la cafeína de más, con la regla compartida `foodIssues` de `nutri.js`.

## v164 · «Mejor hora» antes del plan y «Nueva ruta»

- **«Mejor hora»** en Nueva ruta es la segunda pestaña de «Fecha y hora de salida» (`salida.js`, `bestHtml`). Las piezas (`mejor-hora.js`) son las mismas que en Tiempo, y los cálculos llegan por `bestView`. La hora probada vale en las dos pestañas y solo se aplica con el botón. Con el plan creado sigue estando en Tiempo. Desaparecen el diálogo antiguo, `dayChart` y sus estilos.
- **«¿Con qué vas?»** es lo primero de Nueva ruta: el archivo no dice la bici. Hasta elegirla (o tenerla en el garaje) no hay ninguna marcada y se dice con cuál está calculada la hora.
- **Tipos de bici:** `road_endurance` se llama «Carretera» y `road_aero`, «Carretera aero». «Fondo» se confundía con la intensidad. Las claves y las cifras del motor no cambian. La postura es otro ajuste y también está ahí.
- **«Personalizado»** enseña los tres vatios bajo Intensidad; antes quedaban dentro de «Ritmo avanzado».
- **Altitud** ocupa una línea. Invertir el sentido está en Ruta › Datos y la explicación de la altitud, también.
- **Gráfica del Planner:** es un recordatorio visual, sin leyenda e igual en las tres vistas. Arriba, una fila de símbolos por clase (paradas y agua, comida, muros con su pendiente). Bajo el perfil, una línea con el viento de cara y otra con los tragos y el tramo sin agua, escritos dentro. Lo demás se lee al pasar el dedo. Los tragos salen cada medio bidón si no se ha elegido otra porción.
- **Historial:** un valor que aparece o desaparece entero (activar la comida, otra altitud) no se apunta. `normalizeHistory` limpia lo que se apuntó así hasta la v163.

## v165 · Los botones de las ventanas, abajo en el móvil

- En una columna, la cabecera de Ruta, Ritmo, Tiempo, Mapa, Nutrición, Avituallamiento y Avisos es una barra inferior: «Atrás», los apartados y «Cambios». Es el mismo elemento (`.rm-top`) con otro sitio en `css/sheet.css`; en pantallas anchas sigue arriba.
- Con un punto elegido (`nt-acting`), moverlo y quitarlo ocupan el sitio de los apartados. «Atrás» no se mueve nunca. Vuelven con «Listo».
- **Gráfica del Planner:** lleva escala de kilómetros. Todos los muros van en rojo sobre el perfil, pero solo tienen cartel los tres más duros que no se pisen: en MTB puede haber decenas.
- **Historial:** activar la comida ya no se apunta.
- **Una sola ventana de detalle:** Ruta, Ritmo, Tiempo, Avituallamiento («Agua» en el móvil) y Nutrición están siempre en la barra, en el orden del Planner. Mapa y Avisos son caras de esa misma ventana sin sitio en la barra (`aside`). `trail` en `sheet-view.js` recuerda de dónde se llega: «Atrás», a la derecha, vuelve ahí; tocar un apartado empieza de nuevo. Nutrición y Avituallamiento leen `D.food()`; el resto, los datos generales. Lo que rehace el recorrido (`!range`, `!reverse`) sí cierra la ventana y la vuelve a abrir.

## v166 · Volver, abajo en todas las ventanas
- **Móvil:** Rutómetro, Mi comida, Mis datos, Mis estrategias y la salida bajan su cabecera, con «Atrás» en la misma esquina derecha. En ruta junta en una fila Consulta, Navegación, GPS, Ajustes y «Salir». En pantallas anchas no cambia nada.
- **En ruta:** con el GPS en marcha, «Salir» necesita dos toques en 4 segundos. El gesto de atrás del teléfono sale directamente.
- **Mapa:** el lápiz de tus cambios va debajo de los otros botones del mapa; arriba tapaba los colores.
- **«Tus cambios»:** con el panel abierto, la barra lo cierra y va al apartado tocado. El historial anota también la vuelta a los vatios de la intensidad.
- **Llevar:** el progreso cuenta unidades y no filas, y una diferencia pequeña de hidratos dice «Suficiente».
- **Marcas:** lo que no tiene color propio (giros, peligros) sale en pizarra. Antes salía negro sobre negro.

## v177 · Sudoración por ruta
- **Perfil:** `tv-sudor-ml` y `tv-sudor` son la habitual, con calor. Solo se cambian en Mi comida y bebida.
- **Ruta:** `fuel.sweat` vale `auto` o un nivel, y `fuel.saltSweat`, la sal si es distinta. Los planes anteriores no tienen `sweat`: siguen con la habitual y ven la propuesta con «Usar».
- **Propuesta (`sweatAdvice`):** por debajo de 10 °C de media, quien suda más de lo normal baja dos niveles, sin pasar de «Media»; entre 10 y 18 °C, uno. Desde 18 °C o sin previsión, la habitual. Es un criterio prudente, no una medida: la referencia de ml/h ya baja sola con la temperatura.
- **Sal:** no se propone otra por el frío. El sodio por hora baja con la temperatura y con la sudoración.
