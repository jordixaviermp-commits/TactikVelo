// Menú del logo: buscar cualquier función del plan y lo que se hace después de rodar. Para usar el plan está la barra de abajo.
// También pinta la página «Después de la salida». Aquí solo se pinta: los botones los atiende app.js.
import {esc} from './sheet-rows.js';

/** Todo lo que se puede abrir. [destino, nombre, qué hay, otras palabras con las que se busca]. Con «@» es una acción. */
export const MENU_INDEX=[
  ['Ruta',[
    ['ruta','Ruta','Llegada, distancia y duración','recorrido estimación'],
    ['!range','Tramo y sentido','Planificar solo una parte o invertir la ruta','invertir reverse vuelta recortar'],
    ['!deadlines','Horarios objetivo','Hora límite de llegada y controles de paso','corte cierre control margen'],
    ['climbs','Subidas y muros','Puertos, repechos, pendientes y nombres','puerto categoría'],
    ['profbox','Perfil de altitud','Eje, color y pantalla completa','desnivel altimetría'],
    ['firme','Firme','Carretera, pista y sendero','superficie gravel asfalto tierra'],
    ['altitud','Altitud','Del archivo o del terreno','ruido gps barómetro'],
    ['puntos','Giros y puntos','Cruces, peligros y marcas','waypoint poi'],
    ['mapcard','Mapa','Colores, capas y añadir puntos','satélite viento'],
    ['analisis','Análisis','Trabajo en kJ, confianza y motor','kilojulios intensidad if precisión porqué'],
    ['@strategies','Mis estrategias','Guardar varias para esta ruta, compararlas o empezar de cero','comparar versiones reiniciar resetear copia nueva'],
    ['@recent','Mis rutas','Abrir una ruta guardada','biblioteca rutas guardadas recientes'],
    ['@change-route','Cambiar de ruta','Volver al inicio y abrir otra','gpx nueva inicio']]],
  ['Ritmo',[
    ['pace','Bicicleta y ritmo','FTP, vatios e intensidad','potencia zonas z2 tempo carrera'],
    ['tramos','Tramos','La ruta por horas y cada subida con sus vatios',''],
    ['bici','Bici','Tipo, pesos, neumáticos y postura','garaje peso cubiertas cda'],
    ['fatiga','Fatiga','Bajar los vatios con las horas','cansancio deriva'],
    ['!engine','Motor','Comparar los motores con tu ruta','automático prudente calibración'],
    ['cambios','Tus cambios e historial','Lo tuyo frente al motor y qué has tocado, por hora o por km','deshacer volver modificaciones último registro']]],
  ['Tiempo',[
    ['!start-calendar','Fecha y hora de salida','Calendario','día'],
    ['!best','Mejor hora de salida','Comparar horas y días',''],
    ['tiempo','Previsión','Viento, lluvia y temperatura','cielo meteo'],
    ['wx-chart','Gráficas del tiempo','Viento, temperatura, humedad y UV',''],
    ['wx-table','Tiempo por kilómetro','Previsión a la hora de paso','tabla'],
    ['wx-kit','Ropa y luz','Qué ponerte, amanecer y ocaso','noche sol manguitos'],
    ['f-equipo','Equipo','Material y lista de comprobación','luces herramientas']]],
  ['Avituallamiento',[
    ['f-bidones','Bidones y sodio','Tamaño, contenido, sales y autonomía','sudoración sudor'],
    ['f-paradas','Paradas y rellenos','Dónde paras, cuánto y puestos oficiales','recarga avituallamiento'],
    ['f-agua','Fuentes','Agua en la ruta','beber'],
    ['f-serv','Servicios','Bares, tiendas y talleres','comida café']]],
  ['Nutrición',[
    ['sec-avit','Plan de nutrición','Tomas, totales y cafeína','comer comida'],
    ['f-hidratos','Hidratos por hora','Tu objetivo y el del motor','carbohidratos g/h'],
    ['f-reparto','Reparto de las tomas','Automático o cada cierto tiempo','intervalo'],
    ['f-hora','Mi hora tipo','Qué comes en una hora normal','patrón'],
    ['f-avisos','Avisos de comida','Por tiempo, kJ o adaptativos','alertas garmin'],
    ['f-despensa','Despensa','Alimentos, gramos, sodio y cafeína','geles barritas productos'],
    ['f-lista','Qué llevar','Lista de salida y bolsillos','inventario maillot']]],
  ['Usar y compartir',[
    ['!notices','Avisos del plan','Lo que conviene revisar','campana problemas'],
    ['roadbook','Rutómetro','La ruta paso a paso','roadbook'],
    ['briefing','Brífing','Lo importante antes de salir','resumen chuleta'],
    ['@er-open','En ruta','Consultar la chuleta o seguir el GPS del móvil','navegar navegación seguimiento sin conexión offline mapa local preparar caminos'],
    ['@nav-garmin','Códigos Garmin','Copiar plan y pantalla de Race Display','connect iq edge código tv1 td1 td2 td3'],
    ['!llevar','Llevar y compartir','Grupeta, ficha, enlace e imágenes','whatsapp pdf tarjeta'],
    ['!fit','Al ciclocomputador','Trayecto FIT y GPX','garmin edge wahoo descargar exportar'],
    ['@ride-pick','Comparar actividad','Subir mi salida en FIT o GPX','importar entreno entrenamiento recorrido grabado comparar con el plan'],
    ['sec-compare','Después de la salida','Tu actividad frente al plan y calibración','analytics comparar strava registrar']]],
  ['Tú',[
    ['@rider-edit','Mis datos','FTP, peso y forma de bajar','perfil'],
    ['@garage-open','Mi garaje','Tus bicicletas','bici'],
    ['@habits-edit','Mi comida y bebida','Bidón, geles, despensa, hora tipo y sudoración','habituales costumbre']]]
];
const attrs=to=>typeof to==='object'?Object.entries(to).map(([k,v])=>`data-${k}="${esc(v)}"`).join(' '):to[0]==='@'?`data-act="${to.slice(1)}"`:`data-act="planner-link" data-pv="${to}"`;
export const plain=t=>t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
/** Todas las palabras escritas tienen que estar; da igual el orden y los acentos. */
export function menuMatch(text,query){const t=plain(text);return plain(query).trim().split(/\s+/).every(w=>t.includes(w))}

// Las búsquedas concretas van a la acción, aunque también coincidan con el
// nombre de una ruta o con una opción secundaria como la altitud por GPS.
const shortcuts=[
  ['er-open',['gps','seguir gps','en ruta','navegar','navegacion','seguimiento','sin conexion','offline','mapa local']],
  ['nav-garmin',['garmin','codigos','codigo','codigos garmin','garmin connect','connect iq','race display','edge','tv1','td1','td2','td3']],
  ['ride-pick',['subir','subir mi salida','subir salida','subir actividad','importar actividad','comparar actividad','comparar salida']],
  ['recent',['mis rutas','rutas guardadas','biblioteca']]
];
export function menuShortcut(query){
  const q=plain(query).trim().replace(/\s+/g,' ');
  return shortcuts.find(([,words])=>words.includes(q))?.[0];
}

const row=(at,name,note,arrow,cls='')=>`<button type="button" class="mn-row ${cls}" ${at}><span><b>${name}</b>${note?`<small>${note}</small>`:''}</span>${arrow}</button>`;
/** Cuántas salidas lleva la calibración y qué cambia en los tiempos. */
export function calibrationHtml(c){
  return `<div class="mn-cal"><p><b>${c.active?'Tiempos ajustados a ti':`${c.n} de 3 salidas`}</b><span>Factor ${c.factor} · ${c.pct}</span></p>
    <div class="mn-steps" aria-hidden="true">${[1,2,3].map(i=>`<i class="${c.n>=i?'is-on':''}"></i>`).join('')}</div>
    <small>${c.active?`${c.n} actividades comparables${c.last?' · última, '+esc(c.last):''}`:'Con tres salidas de esta bici y este ritmo, las horas del plan se ajustan a cómo ruedas'}</small></div>`;
}
const entry=(title,arrow)=>([to,name,note,more])=>`<div class="mn-item" data-find="${esc(title+' '+name+' '+note+' '+more)}">${row(attrs(to),name,note,arrow)}</div>`;
/** `mine`: lo que el ciclista conoce por su nombre (puertos, paradas, tomas, rutas…), con los textos ya escapados. */
export function menuPanel({head,cal,install,extra='',arrow,mine=[]}){
  return head+`<div class="mn-find"><input type="search" id="pv-search" aria-label="Buscar en el plan" placeholder="Un puerto, una parada, sodio, Garmin…" autocomplete="off" enterkeyhint="go"></div>
    <p class="mn-none" id="pv-empty" role="status" hidden>Sin resultados. Prueba con otra palabra.</p>
    <div class="mn-index">${mine.length?`<details name="mn" class="mn-mine"><summary><span><b>Por su nombre</b><small>Puertos, paradas, tomas, alimentos y rutas</small></span>${arrow}</summary>${mine.map(entry('',arrow)).join('')}</details>`:''}${MENU_INDEX.map(([title,items])=>`<details name="mn"><summary><span><b>${title}</b><small>${items.length} apartados</small></span>${arrow}</summary>${items.map(entry(title,arrow)).join('')}</details>`).join('')}</div>
    <div class="mn-rest"><h3 class="mn-h">Después de la salida</h3>${calibrationHtml(cal)}
      ${row('data-act="ride-pick"','Subir mi salida','Archivo .fit o .gpx',arrow)}${row('data-act="planner-link" data-pv="sec-compare"','Comparar con el plan','Resultado, calibración y Analytics',arrow)}
      ${install||extra?`<h3 class="mn-h">La app</h3>${install}${extra}`:''}</div>`;
}
/** Filtra el índice mientras se escribe. Sin texto, los apartados vuelven a quedar plegados. */
export function menuSearch(nav,query){
  const on=!!query.trim(),index=nav.querySelector('.mn-index'),action=menuShortcut(query);
  // Mover la fila real mantiene el orden de lectura, tabulación e Intro.
  // Al cambiar la búsqueda se devuelve a su apartado antes de filtrar.
  const slot=index.querySelector('template.mn-slot');
  if(slot)slot.replaceWith(index.querySelector(':scope > .mn-item'));
  const hit=action&&index.querySelector('details:not(.mn-mine) [data-act="'+action+'"]')?.closest('.mn-item');
  if(hit){
    const place=document.createElement('template');place.className='mn-slot';
    hit.replaceWith(place);hit.hidden=false;index.prepend(hit);
  }
  let n=hit?1:0;
  nav.classList.toggle('is-finding',on);
  for(const d of nav.querySelectorAll('.mn-index details')){
    // El mismo «name» deja abierto solo uno: al buscar hacen falta todos.
    if(on)d.removeAttribute('name');
    let some=0;
    for(const e of d.querySelectorAll('.mn-item')){const ok=!on||menuMatch(e.dataset.find,query);e.hidden=!ok;some+=ok}
    d.hidden=!some;d.open=on;n+=some;
    if(!on)d.setAttribute('name','mn');
  }
  nav.querySelector('#pv-empty').hidden=n>0;
  return n;
}

// ---------- Después de la salida ----------
const tile=(name,value,small,cls='')=>`<div class="${cls}"><span>${name}</span><b>${value}</b><small>${small}</small></div>`;
/** Resultado de la actividad subida y si vale para calibrar. Se repinta al marcar sus casillas. */
export function rideHtml(r,reference=null){
  if(!r)return `<div class="sl-say"><b>${reference?'Comparar con '+esc(reference.name):'¿Acertó el plan?'}</b>
    ${reference?`<p>${esc(reference.details)}</p>`:''}
    <p>${reference&&!reference.frozen?'Sin copia de la estrategia original. Se reconstruirá con los ajustes actuales.':'Sube el FIT de la actividad o un GPX con horas para comparar el tiempo en marcha.'}</p></div>`;
  return `<div class="sl-say"><b>${r.diffMin===0?'Clavado, el mismo tiempo que el plan':`${esc(r.diffText)} ${r.diffMin>0?'más lento':'más rápido'} que el plan`}</b>
    ${r.reference?`<p>${esc(r.reference.name)} · ${esc(r.reference.details)}</p>`:''}
    <p>${esc(r.name)} · ${esc(r.day)} · ${r.km} km reconocidos</p></div>
    <div class="sl-tiles">${tile('Plan',r.plan,'mismos km')}${tile('Tú',r.real,'en movimiento')}${tile('Diferencia',r.delta,'sobre el plan','is-key')}</div>
    <p class="sl-note">Paradas reconocidas: <b>${r.stopped}</b> · Sin clasificar: <b>${r.unknown}</b></p>
    ${r.warn.map(w=>`<p class="sl-warn">${esc(w)}</p>`).join('')}
    <h3 class="mn-h">Usarla para calibrar</h3>
    <label class="check"><input type="checkbox" id="cmpcomparable" ${r.comparable?'checked':''}> Misma bicicleta y esfuerzo comparable; actividad sin ayudas externas</label>
    <label class="check"><input type="checkbox" id="cmpgroup" ${r.group?'checked':''}> Fue en grupo</label>
    <p class="time-registration-state sl-note ${r.saved?'ok':''}" role="status">${r.saved?'Actividad registrada':esc(r.reason||'Actividad lista para registrar')} · <span class="num">${r.count}/3</span></p>
    <button type="button" class="btn block ${r.ready?'primary':''}" data-act="time-cal-save" ${r.saved?'disabled':''}>${r.saved?'Registrada':'Registrar para calibrar tiempo'}</button>
    <p class="sl-note">${r.rebuilt?'La referencia reconstruida solo puede aportar datos por firme.':'Se ha usado la estrategia que confirmaste.'} Registrar no cambia tu FTP ni tus vatios.</p>`;
}
export function afterRideHtml({ride,reference,cal,rows,arrow}){
  return `<section class="sl" id="sec-compare" data-sec="compare"><div id="cmpres">${rideHtml(ride,reference)}</div>
    <button type="button" class="btn block ${ride?'':'primary'}" data-act="ride-pick">${ride?'Subir otra salida':'Subir mi salida (.fit o .gpx)'}</button>
    ${row('data-act="analytics-open"','Abrir Analytics','Elegir otra estrategia o consultar informes',arrow)}
    <h3 class="mn-h">Calibración de tiempo</h3>${calibrationHtml(cal)}${rows?row('data-act="time-cal-clear"','Borrar la calibración','Los tiempos vuelven a ser los del motor',arrow):''}
    <h3 class="mn-h">Otras referencias</h3>${row('data-act="analytics-save"','Guardar referencia','Guardar otra versión del plan actual',arrow)}${row('data-act="analytics-legacy"','Reconstruir referencia','Para una ruta antigua, con los ajustes actuales',arrow)}</section>`;
}
