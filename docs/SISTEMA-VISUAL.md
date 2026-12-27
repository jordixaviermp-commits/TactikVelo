# TactikVelo · Guía de interfaz web

**Referencia de diseño 1.11** · [Abrir la demo local](estilo/index.html) · [Paleta y familias](../css/tokens.css) · [Componentes compartidos](../css/identidad.css)

El Planner marca la línea visual. Al cambiar de pestaña, la ruta sigue identificada, los datos se leen en el mismo orden y la acción más útil destaca. La [demo](estilo/index.html) ilustra seis vistas con datos ficticios. El prototipo se mantiene separado de la aplicación publicada y de Connect IQ.

## Probar la referencia

Abre `docs/estilo/index.html` desde la copia del proyecto o ejecuta `node tools/demo-estilo.mjs` en la raíz y abre `TactikVelo-Demo-Estilo.html`. El archivo portátil incorpora los estilos, las licencias y las fuentes. Se regenera a partir del proyecto. Conserva los cambios en los archivos fuente.

En Inicio pulsa «Continuar estrategia» y luego «Revisar bidones». Compara A y B, añade la parada del km 26 y vuelve al Planner. Abre Race Display y pulsa «Simular en la web». El control de posición permite cruzar el avituallamiento. Analytics usa una salida anterior de ejemplo. En «Guía visual» se pueden consultar los colores, la escala y los controles en uso.

## Cómo aplicar esta guía

1. Empieza por la decisión que debe tomar el ciclista. Muestra el dato que la justifica y deja el desglose a un toque.
2. Usa la paleta de `css/tokens.css` y los roles globales de `css/identidad.css`, cargada después de los módulos. Para componentes nuevos utiliza `.tv-ui` en su contenedor; si un diálogo se monta fuera, incluye el ámbito también allí.
3. Usa primero los componentes compartidos. El CSS del módulo organiza la distribución, el mapa o el gráfico. Si falta un patrón reutilizable, añádelo a la hoja común y actualiza aquí su uso, la demo y las pruebas en el mismo cambio.

### Cambios en pantallas existentes

Para cada pestaña y subpestaña que se toque, revisa también su cabecera, filtros, selector de pestaña, estados de carga y error, diálogos y vuelta a la pantalla de origen. Aplica la misma jerarquía al bloque entero. Conserva los datos y las acciones propias de cada módulo. En Bidones el mapa permite elegir una parada. En Analytics los gráficos permiten comprobar dónde cambia el tiempo.

Desde v91, `index.html` carga `css/identidad.css` para toda la web. Los selectores de adaptación conectan las clases que ya existen con los roles de esta guía. Se conservan distribución, funciones, navegación y las representaciones del dispositivo. Las notas históricas de cada módulo siguen explicando su funcionamiento. Si se modifica un criterio compartido, actualiza en el mismo cambio la versión de esta guía, los componentes, los ejemplos y sus pruebas.

### Continuidad de diálogos y subpestañas

Los títulos principales de los diálogos, incluidos perfil y garaje, usan el mismo rol que el título del Planner. Las secciones plegables y la calibración del menú comparten el rol de sección; las etiquetas de estado y los controles conservan Inter. El cierre y el regreso de los diálogos usan botones cuadrados de 44 px como mínimo, con una única tipografía y borde. No se aplica esta regla a mapas, gráficos, indicadores circulares ni a la representación del propio Garmin. Los carruseles de subidas conservan su desplazamiento horizontal intencionado.

### Jerarquía y tipografía

Las tres familias se sirven desde el proyecto. Las medidas de la tabla son referencias con la fuente raíz a 16 px. En el código usa las variables para que los cambios de escala lleguen a todos los módulos.

| Función | Familia | Variable | Referencia |
|---|---|---|---|
| Título de pantalla o nombre de ruta | Saira, `--font-display` | `--tv-title` | 26 px |
| Título de sección | Saira, `--font-display` | `--tv-section` | 19 px |
| Texto principal y acción destacada | Inter, `--font` | `--tv-body` | 16 px |
| Etiqueta, control o pestaña | Inter | `--tv-label` | 14 px |
| Información secundaria | Inter | `--tv-meta` | 13 px |
| Magnitud del resumen | JetBrains Mono, `--mono` | `--tv-value` | 22 px |
| Dato prioritario en marcha | JetBrains Mono | `--tv-ride` | 64 a 84 px |

- Aplica el ancho condensado `--tv-condensed` (78 %) a los títulos. Reserva las mayúsculas para secciones breves. Conserva «Serra del Vent», «Font del Molí» y las mayúsculas propias de cada unidad.
- Usa cifras tabulares. Separa visualmente la unidad del número y mantenlos juntos al ajustar una línea. En español se leen «54,0 km», «1.120 m+» y «3:30 h». Una medida desconocida se representa con «—». Un cero implica una medida conocida.
- Si una fila se queda sin espacio, permite que crezca o coloca el estado en la línea siguiente. Mantén visibles el valor decisivo y su unidad.

### Color con significado

| Uso | Variable y color de referencia | Regla |
|---|---|---|
| Fondo y superficie | `--bg` #F4F6F8, `--surface` #FFFFFF | El fondo separa grupos. Dentro de un grupo bastan divisores. |
| Tinta y selección | `--navy` #0B111E | Títulos, pestaña activa y acciones de alto contraste. |
| Texto secundario y filete | `--muted` #4B5870, `--line` #CBD5E1 | La ayuda sigue siendo legible. Usa un borde más fuerte para controles que lo necesiten. |
| Acción principal | `--volt` #D2FF00 | Un botón lima por vista, con tinta y borde marino. Inicio permite dos cuando hay un plan preparado, uno para importar y otro para compartir. En marcha se puede destacar la distancia sobre marino. |
| Meteorología y referencias | `--cyan` #00E5FF, `--meteo` #006B82 | Cian sobre oscuro o como relleno. Sobre blanco, usa la variante oscura para textos y trazos. |
| Confirmación | `--tv-ok` #115C42 sobre `--tv-ok-bg` #DEF6E9 | Indica qué está confirmado. «Guardado» solo significa que se ha guardado. |
| Revisión | `--tv-warn` #774100, `--warn-bg` #FFF6DB | Explica la causa y ofrece la acción. |
| Error o conflicto | `--bad` #B42318 sobre `--tv-error-bg` #FFE8E5 | Indica el problema en texto. El contador de la campana pertenece al conjunto de avisos. |

Conserva el significado de `--k-*` y `--w-*` en mapas, perfiles y leyendas, y los usos de dato existentes del lima. No uses lima, cian o ámbar puros como texto fino sobre blanco. Acompaña el color con una palabra, un símbolo o una trama. Comprueba contraste de al menos 4,5:1 para texto normal y 3:1 para elementos gráficos esenciales y controles.

### Geometría y componentes

- Usa `--tv-step` (4 px) como base, `--tv-gap` (12 px) entre bloques y `--tv-pad` (16 px) como margen de referencia. Los paneles y controles usan bordes de 1 px, radio `--tv-radius` (2 px) y fondo plano. Los controles de dispositivo, iconos circulares y cuadros de mapa conservan su forma funcional. Evita sombras y degradados decorativos.
- Usa iconos de línea de la aplicación. Mantén una zona táctil de al menos `--tv-hit` (44 px) aunque el símbolo sea pequeño. Añade nombre accesible a botones sin texto y conserva un foco de teclado visible.
- La navegación móvil existente conserva las entradas y su posición. Bidones pertenece al Planner. Las barras dejan espacio para la última acción y el área segura. Los avisos generales van en la cabecera. En el Planner, Inicio, Compartir y Cuenta son tres botones cuadrados de `--tv-hit` por `--tv-hit`, con radio `--tv-radius`. La campana del plan va a la derecha del nombre de ruta y fecha, con símbolo y contador de 16 px y zona táctil de 44 px, sin sumar una fila. La guía funcional se abre solo desde el menú de marca, también en los detalles. La ayuda «i» acompaña solo al campo que explica.

| Componente | Aplicación |
|---|---|
| `.tv-title`, `.tv-section` | Jerarquía de encabezados. Usa títulos semánticos en orden. |
| `.tv-label`, `.tv-meta`, `.tv-value` | Identifica el dato, explica el contexto y destaca su valor. |
| `.tv-panel`, `.tv-row` | Agrupa elementos relacionados. Si la fila abre un detalle, toda la fila es un botón, un enlace o el `summary` de un `details`. |
| `.tv-state` | Estado textual breve. Usa `.is-ok`, `.is-warn` o `.is-error` según el significado. Una fuente «Sin verificar» queda neutral. |
| `.tv-notice` | Aviso contextual. Un dato, una consecuencia y acceso a la decisión. Una consulta en curso se muestra como información, una consulta fallida como aviso y un conflicto comprobado como crítico. La campana identifica el origen y permite consultar la sección correspondiente. |
| `.tv-action` | Acción secundaria por defecto. Añade `.is-primary` para la prioridad en lima o `.is-navy` para la variante marino. |
| `.tv-strategy-bar` | El rayo crea o actualiza la estrategia. A su derecha, el icono de ajustes permite modificarla. Con el plan al día, los dos iconos quedan junto al selector de modos. Cada control tiene un nombre accesible y una zona táctil de al menos 44 px. Los avisos se consultan en la campana. |
| `.tv-check-group` y etiquetas con checkbox | Casilla nativa de 18 px a la izquierda, texto a su lado y fila pulsable de al menos 44 px. Agrupa consultas con divisores discretos, sin cajas ni espacios verticales redundantes. Los chips del mapa y las listas de equipo conservan su patrón propio. |
| `.tv-action-pair` | Dos acciones en la misma fila, con prioridad de anchura 2:1, altura alineada, icono y texto. El detalle de la acción principal puede aparecer debajo de su nombre. |

## Prioridades en los detalles del Planner · v108

1. **Resultado actual.** Muestra las cifras que justifican la decisión. Conserva el resumen nativo cuando ya exista. En otro caso, usa `.tv-ui.tv-panel.pv-priority`, una fila `.pv-priority-line` para el acceso al plan y una rejilla `.pv-priority-metrics` para dos o tres valores. En Bidones las cuatro cifras se distribuyen en dos filas en móvil.
2. **Qué se puede cambiar.** Sitúa los ajustes que alteran el resultado antes del mapa o de la lista. Por ejemplo, la intención y los vatios en Ritmo, el alta por km en Paradas, los filtros en Servicios y el objetivo en Nutrición. Las vistas de lectura conservan sus gráficos y sus controles de selección.
3. **Consecuencia.** Mantén visibles los avisos y la acción para revisarlos. Un check de cálculo indica que hay plan, aunque falte agua. Los datos desconocidos y el estado de carga deben distinguirse del cero.
4. **Desglose.** Reserva `.pv-secondary` para ajustes secundarios y listados extensos. Conserva el orden de teclado y los controles originales. Los cambios directos actualizan el plan. Al simular, solo una acción explícita lo modifica.

En Bidones prueba la sudoración y el consumo por separado. Sin previsión completa, compara consumos relativos sin aplicar estimaciones. En modo manual, cambiar la sudoración mantiene los ml/h. Elegir un perfil automático en el comparador exige aplicarlo. Conserva la política de agua sin verificar y el flujo específico de avituallamientos oficiales.

## Paso de configuración del Planner · v112

En la cabecera, «Mis estrategias» y el título de la ruta comparten una zona táctil. El nombre del plan aparece cuando hay alternativas guardadas o un nombre personalizado. La fecha y los avisos conservan sus propios controles.

En la portada del Planner, el perfil queda a la vista. Duración, llegada, potencia, nutrición y recargas según la modalidad se consultan al desplegar «¿Por qué este plan?». La edición se mantiene junto al rayo, el Brífing en la barra inferior y el acceso al Garmin en Compartir. Los conflictos conservan su acceso por encima del perfil.

En la chuleta del Brífing, «Comer» destaca el objetivo de hidratos en g/h y su origen. Los gramos y unidades del maillot se leen debajo, separados de ese objetivo. Sin plan de alimentación no se muestran cifras.

**Vamos a crear tu TactikVelo** se abre entre **Nueva ruta** y el Planner. La vista usa los componentes compartidos en `.strategy-step`. La distribución de esta pantalla se encuentra en `css/strategy-step.css`.

- El nombre de la ruta, la distancia, el desnivel y los puertos acompañan al perfil. Si faltan cotas, se indica que el perfil no está disponible. Debajo se agrupan salida, ciclista, bicicleta y previsión.
- En móvil la ficha se reduce a nombre, cifras y perfil sin eje. Salida, Ciclista y bici y Previsión conservan sus etiquetas y sus accesos de edición.
- «¿Qué quieres planificar?» describe el alcance de cada modalidad. La selección lleva marca y fondo marino. El indicador de datos completos solo aparece si todas las consultas activas están listas.
- Los dos selectores independientes muestran la modalidad y el control del ritmo. Solo una opción de cada grupo tiene `aria-pressed="true"`. Los vatios en llano, subida y bajada se ven también en Sencilla.
- Automática / Personalizada es independiente de Sencilla / Rápida / Completa. Solo Personalizada muestra el grupo compartido de casillas: FTP y ritmo, bidones y alimentos habituales (los dos últimos en Rápida y Completa). Los datos persistentes se editan en el desplegable de Mi perfil. La pantalla previa muestra resúmenes y elecciones, no formularios de productos.
- La fila de datos abre el detalle con toda su superficie. La cobertura se expresa en texto. El detalle distingue las consultas en curso de las que han terminado sin datos.
- **Elegir motor** y **Confianza** se abren en la propia página (`details.ss-fold` con un `summary.tv-row`). Cerradas son una fila más: el valor actual a la derecha y, debajo, el motor recomendado o lo que falta para subir la confianza.
- En **Elegir motor**, el círculo de cada fila elige y el resto de la fila abre la comparación. Cada zona mide al menos 44 px. «Elegido» y «Recomendado» son etiquetas de texto. Los botones «Usar…» son secundarios: el único lima es el de la barra inferior.
- La lista de confianza (`.confidence-list`) sirve también en Ruta y en la vista rápida: nombre y estado en la primera línea, después el dato que hay y lo que aporta.
- La barra inferior reúne el aviso, la duración, la llegada y una acción principal. En pantallas de poca altura la barra se desplaza con el contenido. El botón de regreso permite volver a Nueva ruta o cancelar la edición.
- En la portada del Planner, el control de ajustes junto a la acción principal reabre la configuración. Los cambios de horario por nuevos datos de firme requieren una decisión del ciclista.

Para comprobar este paso, carga `ejemplo.gpx` con «Nueva ruta», continúa desde Nueva ruta y cambia entre Sencilla, Rápida y Completa. Prueba Personalizada y vuelve al modo automático. Con una consulta en curso, comprueba que el aviso y la acción principal se leen a la vez. Revisa el regreso a Nueva ruta y la edición desde el Planner.

En la portada del Planner, las etiquetas de muro tienen una guía discontinua hasta su kilómetro sobre la curva. Solo se colorea en lima el área completa de los puertos de 1.ª categoría y especial (HC), según la categoría de Ruta; la leyenda distingue ambas categorías. El contorno rojo sigue reservado al viento de cara, incluso si coincide con un puerto o un muro. Los descensos y los puertos restantes mantienen el relieve neutro.

## Las seis vistas de referencia

| Vista | Qué debe entenderse de un vistazo |
|---|---|
| Inicio | La primera fila ofrece «Nueva ruta · GPX / FIT» como acción principal ancha y «Mis rutas» como secundaria estrecha, ambas visibles sin desplazarse. En la última salida preparada, «Compartir» también va en lima y abre las opciones de la ruta visible. Junto al estado de la salida se lee «Garmin» y la referencia corta en monoespaciada si hay una preparación guardada para esa ruta. Cuando el plan difiere, indícalo en texto. |
| Planner | Qué queda por resolver. «Agua hasta el km 32» conduce al detalle de Bidones. |
| Bidones y fuentes | Dónde está cada opción respecto al tramo afectado. Usa la misma referencia en mapa y lista, distingue la distancia en línea recta del desvío por camino e indica si el punto está verificado. |
| Race Display | En Compartir, prioriza el envío del plan y la pantalla. «Pendiente de descarga» y «Guardado en el Edge» se distinguen en texto y color. Solo usa el segundo si el campo confirma la revisión de ambos códigos. El FIT es independiente. Conserva TV1 y TD1 o TD2 en «Códigos manuales», plegado con el campo vinculado. Mantén visibles los errores y los cambios de versión. Agrupa avisos y precisión en su desplegable, identificado si hay riesgo crítico. |
| En ruta | Qué viene a continuación y cuánto falta. La acción y la distancia ganan tamaño. Se retira la navegación general y se mantienen accesibles los controles de marcha. |
| Analytics | Dónde cambió el tiempo frente al plan. Alinea perfil y desfase por kilómetro y explica el tramo seleccionado. |

El marco web puede evolucionar por separado. Mantén el diseño del campo Garmin en las vistas previas y el simulador, los códigos de transferencia y la lógica de los cálculos. Las cifras de ejemplo pertenecen a la demo.

### Rutómetro · v127

Rutómetro es una pantalla propia, con el título **Rutómetro** y el nombre de la ruta debajo. No muestra pestañas, accesos a En ruta, ubicación ni Deshacer en la cabecera. Ampliar abre a pantalla completa el mapa o la chuleta. Copia de la Consulta de En ruta el mapa, franja de cifras, perfil, chuleta e interacción. Sus estilos son los de `css/race-mobile.css`; `css/book.css` solo contiene lo que añade. **En ruta no se modifica para cambiar Rutómetro.**

- **Cifras de un vistazo.** Llegada, Muros y Viento de cara. Una cifra que se puede tocar filtra; activa lleva la cifra y el subrayado en lima.
- **Puntos nuevos.** Subida en `--tick`, muro en `--bad` y viento de cara en `--w-cara`, siempre con icono y texto. El perfil marca los muros sobre el relieve y el viento en la franja inferior con los colores `--w-*`.
- **Configuración.** La fila Salida indica motor y ritmo; al abrirla, una lista de nombre y valor con los términos y cifras del Planner.
- **Edición.** Se toca el propio dato. La fila abierta es una lista de nombre y valor (`rm-set`, 44 px) sin botones: `⌄` se elige, una cifra se escribe y `›` abre su página del Planner, que al volver regresa a la misma fila. Tras un cambio, el aviso del mapa indica la nueva llegada y Deshacer queda disponible en las opciones.
- **Duraciones.** Se escriben con su unidad («59 min»); `HH:MM` queda reservado a las horas del día.

### Resumen con detalle deslizante · v152

Es el patrón de las pantallas con resumen visual arriba y mucho que ajustar debajo. Lo usan Ruta, Bicicleta y ritmo, Tiempo, Nutrición, Avituallamiento y Avisos. La ventana está en `sheet-view.js`, el movimiento en `sheet-flow.js`, la gráfica en `strip.js`, las filas en `sheet-rows.js` y los estilos en `css/sheet.css`. La demo enseña sus filas en Componentes.

- **Primera vista:** cifras, perfil y pestañas. El detalle asoma.
- **Al subir:** el perfil queda por debajo. Las cifras y las pestañas se pegan arriba, en ese orden, y las acciones de añadir abajo. El detalle ocupa unos dos tercios del alto en el móvil más pequeño y tres cuartos en los demás.
- **Atajos:** tocar una pestaña o una cifra lleva al detalle desde el principio. La flecha de la barra de pestañas (46 px) va y vuelve.
- **Al editar un punto elegido en el mapa o en el perfil**, el perfil se queda a la vista.
- **Un solo desplazamiento:** ninguna lista se mueve dentro de otra. El dedo vertical mueve siempre la página, también sobre el perfil.
- **Con sitio a los lados** (horizontal, tableta ancha y escritorio) hay dos columnas y no se pega nada.
- **Mapa, dos maneras según la pantalla:** en el móvil (también tumbado) ninguna ventana lleva mapa pequeño, solo la gráfica; el mapa es una cara propia, junto a Ruta, Ritmo y Tiempo. Desde 861 × 561 px el mapa acompaña además a todas las caras, encima de la gráfica y con sus mismos colores, y va hasta el punto que se elige o se mueve. Todo lo que cambia cómo se ve está en su botón Ajustes, sin salir del mapa.
- **Orden fijo:** aviso principal, tres cifras, gráfica, lectura de la línea y tres pestañas. El número de una pestaña cuenta lo que falta por mirar en ella.
- **Varias caras:** si dos o tres temas comparten mapa y gráfica, van en la misma ventana con un selector en la cabecera. Un ajuste vive en una sola cara; la otra lo enlaza.
- **Gráfica:** subidas, pendiente y pueblos siempre; debajo, una franja propia de cada cara. Lo que se puede mover lleva icono redondo de 44 px y también se edita en su fila.
- **Motor o Tú:** un valor recomendado lleva la etiqueta «Motor». Si lo cambia el ciclista, «Tú», y debajo queda la propuesta con «Usar».
- **Esfuerzo:** un solo tono, de claro a marino (`--k-esf-0` a `--k-esf-3`). Más oscuro es más.
- **Probar antes de elegir:** una alternativa se enseña en el mapa y en las cifras sin tocar el plan. Un único botón lima la aplica y al lado está «Dejar…».
- **Lista de avisos:** una línea por tema, lo grave delante y desplegado, el resto plegado con su resumen. El error técnico, siempre plegado.
- **Calculando:** si un cálculo tarda, sale un aviso con giro que no tapa controles y el gesto sigue respondiendo.
- **Barrita de posición:** en listas largas, a la derecha, indica cuánto queda.
- **Franjas:** datos con unidades distintas van en franjas con su propia escala, nunca superpuestos.
- **Chuleta:** lo que hay que saber de un vistazo son cuatro cuadros con icono, nombre, una cifra grande y una nota. Caben sin deslizar a 320 × 568; el desglose va debajo.
- **Lo que se toca no se mueve:** el control usado sigue bajo el dedo aunque cambie lo que tiene encima.

### Brífing XCM por etapa · v190

En MTB con objetivo «A competir» o intensidad «Competición», el Brífing conserva sus cuatro cuadros iniciales. La tarjeta de Táctica XCM va entre esos cuadros y el perfil. Reutiliza `.tv-panel`, `.tv-section`, `.tv-value`, `.tv-state` y `.tv-row`. No añade una pestaña ni repite las acciones del Planner.

El km y la hora sitúan el esfuerzo. Los tres valores de trabajo corresponden a la aproximación, la subida y el resto. El tramo central y su línea sobre el perfil usan `--meteo` con texto y leyenda. El desplegable resume los puntos y el margen más ajustado. Se conserva abierto al actualizar la página con nuevos cálculos. Las acciones llevan a la pantalla de origen del dato. Sin perfil, la tarjeta explica la limitación sin asignar una dificultad.

### Gravel y ultradistancia en el Brífing

La tarjeta comparte la posición y los roles de Táctica XCM. La cifra principal marca los kilómetros del tramo resaltado en el perfil. A su lado aparece el tiempo del Planner con las pausas incluidas. El detalle está plegado de entrada y conserva el foco al recalcular. En gravel se distingue el firme del tramo del total de la ruta. Si también es una ultra, hay una sola tarjeta. En una XCM larga se mantiene la subida destacada y se pliega la lectura de ultradistancia.

El resumen del desplegable muestra los tramos y la llegada o las horas sin luz solar. El sufijo «+1» identifica el día siguiente. Las filas enlazan con las ventanas de firme, fecha, horarios, paradas y bidones. La lista muestra el destino a la izquierda y la hora y el consumo previsto para llegar a él a la derecha. Un tramo pendiente de revisión lleva texto además de fondo ámbar.

## Comprobación antes de entregar

Un rediseño puede sumar configuración, nunca quitarla. Compara los controles, topes y opciones de la versión publicada con los de la nueva: no puede faltar ninguno.

Desde la raíz, ejecuta las pruebas de identidad y marca, y después la prueba de navegador con Playwright.

```sh
node --test tests/identidad.test.mjs tests/coherencia-css.test.mjs tests/marca.test.mjs
node tests/identidad.browser.mjs
node tests/visual-continuity.browser.mjs
node tests/bidones-autonomia.browser.mjs
```

Las pruebas comprueban familias, medidas, contraste y navegación. También detectan si aumentan las excepciones de color o tipografía en las hojas de `css/`. Las excepciones corresponden a estilos previos a esta guía. Los colores de datos y los diseños del dispositivo conservan sus significados específicos. Al eliminarlas, reduce su límite en la prueba. Para incorporar un color con un significado nuevo, defínelo en la paleta compartida.

Revisa también el módulo modificado junto a su pantalla de origen en 320, 390, 768 y 1280 px. Comprueba el recorrido de ida y vuelta, un nombre largo, un dato ausente, un aviso activo, el teclado y el aumento del tamaño del texto. Confirma que las barras fijas dejan accesible el último botón y que la vista no obliga a desplazar toda la página en horizontal.

### Analytics · v117

La portada empieza por el estado del aprendizaje. Los contadores se agrupan en un panel y cada motor usa filas compactas con el estado textual compartido. En las salidas se conserva la fila de acceso al informe y se añaden acciones visibles para calibrar, editar y borrar. El resumen mantiene los gráficos de comparación como centro del análisis y añade el balance por pendiente y firme.
