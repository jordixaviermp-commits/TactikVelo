import { arrivalForecast } from './precision-engine.js';
// Mapa de consulta. No toca el mapa, el cursor ni los ajustes de la ruta abierta en Planner.
import { indexAt, pointAt, timeAt, routePos, nearestD } from './logic.js';
import { workAt } from './work-plan.js';
import { createRouteReminders } from './route-reminders.js';

const decimal = new Intl.NumberFormat('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const km = d => decimal.format(d / 1000) + ' km';
const surfaceTypes = {
  carretera: ['Carretera', '#4b5563'], pista: ['Pista', '#a65413'],
  sendero: ['Sendero', '#167239'], '': ['Sin datos', '#8793a0']
};
const symbols = {
  gel:'M5 4h14l-2 4v9l2 3H5l2-3V8ZM9 15l6-6',
  solid:'M3 9h18v7H3ZM8 9v7M15 9v7',
  drink:'M12 2C10 6 5 10 5 14a7 7 0 0 0 14 0c0-4-5-8-7-12Z',
  mixed:'M4 12h16M12 4v16', food:'M4 3v6q4 5 8 0V3M8 3v18M20 3q-6 2-4 10h4V3v18',
  climb: 'M2 19 10 5 15 13 18 9 23 19Z', water: 'M12 2C10 6 5 10 5 14a7 7 0 0 0 14 0c0-4-5-8-7-12Z',
  stop: 'M12 21S5 14 5 9a7 7 0 1 1 14 0c0 5-7 12-7 12ZM10 9a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  flag: 'M5 22V3h14l-4 5 4 5H5', gps: 'M2 10 22 2 14 22 11 13Z', full: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6'
};
const icon = kind => `<svg class="ic" aria-hidden="true" viewBox="0 0 24 24"><path d="${symbols[kind]}"/></svg>`;
const ll = p => [p.lat, p.lon];

// Recorta a la distancia exacta. Agrupa por firme para no crear una capa Leaflet por tramo.
function surfaceLines(points, segments) {
  const groups = new Map();
  for (const {d0, d1, cls} of segments) {
    if (!cls || !Object.hasOwn(surfaceTypes, cls) || !(d0 >= 0 && d1 > d0 && d1 <= points.at(-1).d)) continue;
    const line = [ll(pointAt(points, d0))];
    for (let i = indexAt(points, d0); i < points.length && points[i].d < d1; i++) line.push(ll(points[i]));
    line.push(ll(pointAt(points, d1)));
    if (!groups.has(cls)) groups.set(cls, []);
    groups.get(cls).push(line);
  }
  return groups;
}

// Un GPX simplificado puede separar los vértices varios cientos de metros.
// Muestrear solo esos segmentos evita saltos y falsos avisos fuera de ruta.
function samples(points, total) {
  const step = Math.max(40, total / 30000);
  const out = [points[0]];
  for (let i=1; i<points.length; i++) {
    for (let d=points[i-1].d+step; d<points[i].d; d+=step) out.push(pointAt(points,d));
    out.push(points[i]);
  }
  return out;
}

function profile(points, total, hasEle) {
  const elev = Array.from({length: 241}, (_,i) => hasEle ? pointAt(points, total * i / 240).es : 0);
  const min = Math.min(...elev), span = Math.max(1, Math.max(...elev) - min);
  const y = h => Math.max(16, Math.min(61, 61 - (h - min) / span * 44)).toFixed(1);
  const line = elev.map((h,i) => (1.5 * i) + ',' + y(h)).join(' ');
  return `<div class="rm-profile"><svg viewBox="0 0 360 64" aria-hidden="true" preserveAspectRatio="none">
    <polygon points="0,64 ${line} 360,64" fill="#d9ed9d" stroke="#22344a" stroke-width="1" vector-effect="non-scaling-stroke"/>
    <g class="rm-marks"></g></svg>
    <i></i><input aria-label="Explorar la ruta por distancia" type="range" min="0" max="${total}" step="any" value="0">
  </div><div class="rm-axis">${[0,.25,.5,.75,1].map(f => '<span>'+(f ? decimal.format(total*f/1000) : '0')+(f===1?' km':'')+'</span>').join('')}</div>`;
}

const workLabel = kj => Math.round(kj) + ' kJ';

export function openRaceMobile({route, focusD, onExit}) {
  if (document.getElementById('race-mobile')) return;
  const total = route?.points?.at(-1)?.d;
  if (!Number.isFinite(total) || total <= 0 || !window.L) { onExit?.(); return; }
  const points = route.points.map(p => ({lat:p.lat, lon:p.lon, d:p.d, es:p.es ?? p.ele}));
  const hasEle = route.hasEle && points.every(p=>Number.isFinite(p.es));
  const stops = [{d:0, name:'Salida', kind:'flag'}, ...(route.stops || [])
    .filter(s => s.d > 0 && s.d < total && Number.isFinite(s.d) && !/^Agua (por verificar|no disponible)$/i.test(s.name||''))
    .map(s => ({...s, kind:['water','climb'].includes(s.kind) ? s.kind : 'stop'}))
    .sort((a,b) => a.d-b.d), {d:total, name:'Meta', kind:'flag'}];
  const raw = route.timeline?.t, dw = route.timeline?.dw;
  const times = raw && !raw.dw && dw?.length ? Object.assign(Array.from(raw),{dw}) : raw;
  const work = route.work?.samples?.length && Number.isFinite(route.work.total) ? route.work : null;
  const meals = Array.isArray(route.meals)
    ? route.meals.filter(m => Number.isFinite(m?.d) && m.d >= 0 && m.d <= total).sort((a,b)=>a.d-b.d) : [];
  const drinks=(route.drinkReminders||[]).filter(m=>Number.isFinite(m?.d)&&m.d>0&&m.d<total).map(m=>({...m,drink:true}));
  const hasWork = work || meals.length || drinks.length;
  const combined=[...meals,...drinks].sort((a,b)=>a.d-b.d||Number(!!a.drink)-Number(!!b.drink));
  const book=[...stops,...combined.map(m=>({
    d:m.d,kind:m.drink?'drink':['solid','mixed','gel'].includes(m.kind)?m.kind:'food',
    name:m.label||(m.drink?'Bebida':'Comida'),action:true
  }))].sort((a,b)=>a.d-b.d);
  const reminders = createRouteReminders(combined);
  const waterStops = stops.filter(s=>s.kind==='water');
  const last = work && route.last?.start >= 0 && route.last.start < route.last.end && route.last.end <= total
    && Number.isFinite(route.protection) && route.protection > 0 ? route.last : null;
  const planned = d => {
    if (times?.length !== points.length || !Number.isFinite(route.start)) return '';
    const ms = timeAt(points,times,d);
    return Number.isFinite(ms) ? new Date(route.start + ms).toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'}) : '';
  };
  const modal = document.createElement('dialog');
  modal.id = 'race-mobile';
  modal.setAttribute('aria-labelledby','rm-title');
  modal.innerHTML = `<div class="rm-top">
    <div><small id="rm-title">En ruta con el móvil</small><h2></h2></div>
    <button class="btn small" data-rm-back autofocus>Volver</button></div>
    <div class="rm-grid"><section class="rm-view" aria-label="Trazado y perfil">
      <div class="rm-mapbox"><div class="rm-map" aria-label="Mapa del recorrido"></div>
        <button class="btn" data-rm-fit aria-label="Ver toda la ruta">${icon('full')}</button>
      </div>
      <small class="rm-offline" role="status" hidden>Falta cartografía · Trazado disponible</small>
      <div class="rm-read"><strong></strong><span></span><b></b></div>
      <div class="rm-next"></div>
      ${waterStops.length ? '<div class="rm-next-water"></div>' : ''}
      <p class="hint rm-arrival" hidden></p>
      ${hasWork ? `<div class="rm-work">
        ${work ? '<b></b><small></small><progress aria-label="Trabajo previsto completado"></progress>' : ''}
        ${combined.length ? '<span class="rm-meal" role="status" aria-live="polite"></span>' : ''}
        ${last ? '<small class="rm-protection"></small>' : ''}
      </div>` : ''}
      ${profile(points,total,hasEle)}
    </section>
    <aside><div class="rm-select" role="group" aria-label="Vista del mapa">
      <button class="btn small" data-rm-layer="track" aria-pressed="true">Recorrido</button>
      <button class="btn small" data-rm-layer="surface" aria-pressed="false">Pistas y senderos</button>
    </div>
    <div class="rm-legend" hidden></div>
    <div class="rm-tools"><label class="check"><input type="checkbox" checked>Puntos del plan</label>
      <button class="btn small" data-rm-gps aria-pressed="false">${icon('gps')}Seguir GPS</button>
    </div>
    <p class="rm-status hint" role="status">Desliza el perfil o elige un punto. El GPS es opcional.</p>
    ${combined.length ? '<p class="hint rm-intake-info">El tachado indica que has pasado el kilómetro de la toma. El móvil no registra si has comido o bebido.</p>' : ''}
    <h3>Chuleta de ruta</h3><div class="rm-stops"></div>
    <p class="hint">${work ? 'Los kJ son los previstos en este punto del plan. El GPS indica tu posición. ' : ''}Las horas son las previstas en el plan. El mapa de fondo requiere conexión. El seguimiento se detiene al salir u ocultar la pantalla.</p>
    </aside></div>`;
  const find = sel => modal.querySelector(sel);
  find('h2').textContent = route.name;
  document.body.append(modal);
  modal.showModal();
  const map = L.map(find('.rm-map'), {zoomAnimation:false, fadeAnimation:false, maxZoom:18});
  map.attributionControl.setPrefix(false);
  const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom:18, attribution:'© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'
  }).addTo(map);
  let failed = false;
  tiles.on('loading',()=>{failed=false;});
  tiles.on('tileerror',()=>{failed=true;find('.rm-offline').hidden=false;});
  tiles.on('load',()=>{find('.rm-offline').hidden=!failed;});

  const coords = points.map(ll);
  const outer = L.polyline(coords,{color:'#0b111e',weight:8,interactive:false}).addTo(map);
  const track = L.polyline(coords,{color:'#d2ff00',weight:5,interactive:false}).addTo(map);
  const fit = () => map.fitBounds(outer.getBounds(),{padding:[35,35],maxZoom:16,animate:false});
  fit();
  const markers = L.layerGroup().addTo(map);
  const cursor = L.circleMarker(coords[0],{radius:8,color:'white',weight:3,fillColor:'#125bc4',fillOpacity:1,interactive:false}).addTo(map);
  const slider = find('[type=range]'), read = find('.rm-read'), notice = find('.rm-status');
  const buttons = [];
  let distance = 0, lines, samplesCache;
  const sampled = () => samplesCache ??= samples(points,total);
  const reminderBox = find('.rm-meal');
  let reminderTimer;
  function paintReminder(state, d, kj, ms, following) {
    if(!reminderBox)return;
    const item=state.meal;
    let label='Sin más avisos previstos';
    if(item) {
      const delta=route.strategy?.mode==='time' && Number.isFinite(item.ms)&&Number.isFinite(ms)
        ? Math.ceil(Math.max(0,item.ms-ms)/60000)+' min previstos'
        : route.strategy?.enabled && Number.isFinite(item.kj)&&Number.isFinite(kj)
          ? workLabel(Math.max(0,item.kj-kj))+' previstos'
          : km(Math.max(0,item.d-d));
      label=item.drink?(state.active?'AVISO DE BEBIDA · '+item.label:item.label+' · en '+km(Math.max(0,item.d-d))):
        state.active?'AVISO DE COMIDA · '+(item.label||'Punto del plan'):
        'Toma '+(combined.slice(0,state.index+1).filter(x=>!x.drink).length)+(item.d<=d?' · aquí':' en '+delta)+(item.label?' · '+item.label:'');
    }
    if(reminderBox.textContent!==label)reminderBox.textContent=label;
    reminderBox.classList.toggle('rm-meal-active',!!state.active&&following);
  }
  function refreshReminder(d,kj,ms,following) {
    clearTimeout(reminderTimer);
    const now=Date.now();
    const state=following?reminders.update(d,now):reminders.preview(d);
    paintReminder(state,d,kj,ms,following);
    if(state.active)reminderTimer=setTimeout(()=>{
      if(!modal.open)return;
      paintReminder(reminders.current(d,Date.now()),d,kj,ms,true);
    },Math.max(1,state.expiresAt-now+10));
  }
  function suspendReminders() {
    clearTimeout(reminderTimer);
    reminders.suspend();
    const d=distance;
    paintReminder(reminders.preview(d),d,workAt(work,d),times?.length===points.length?timeAt(points,times,d):null,false);
  }
  function show(d, center = false, zoom = false) {
    distance = Math.min(total,Math.max(0,d));
    const pos = pointAt(points,distance), stamp = planned(distance);
    slider.value = distance;
    const kj = workAt(work,distance);
    if (work) {
      find('.rm-work b').textContent = 'Plan · ' + workLabel(kj);
      find('.rm-work small:first-of-type').textContent = 'Quedan ' + workLabel(Math.max(0,work.total-kj));
      find('.rm-work progress').max = work.total || 1;
      find('.rm-work progress').value = kj;
      if (last) {
        const protection = find('.rm-protection');
        protection.hidden = distance >= last.end;
        protection.textContent = distance < last.start
          ? 'Reserva para la última subida · ' + workLabel(route.protection)
          : 'Hasta la última cima · ' + workLabel(Math.max(0,workAt(work,last.end)-kj));
      }
    }
    refreshReminder(distance,kj,times?.length === points.length ? timeAt(points,times,distance) : null,gps.getAttribute('aria-pressed') === 'true');
    const water=waterStops.find(s=>s.d>=distance);
    if(waterStops.length)find('.rm-next-water').textContent=water?'Agua prevista · '+km(water.d-distance)+' · '+water.name:'Sin más puntos de agua en el plan';
    slider.setAttribute('aria-valuetext',km(distance) + (work ? ' · ' + workLabel(kj) + ' previstos' : ''));
    find('.rm-profile i').style.left = (distance/total*100)+'%';
    read.querySelector('strong').textContent = km(distance);
    read.querySelector('span').textContent = stamp ? 'Plan ' + stamp : '';
    read.querySelector('b').textContent = hasEle ? Math.round(pos.es) + ' m' : 'Sin altitud';
    const currentStop = book.find(s=>s.kind!=='climb'&&Math.abs(s.d-distance)<1);
    const next = stops.find(s=>s.kind!=='climb'&&s.d>distance+1);
    find('.rm-next').textContent = currentStop && currentStop.d>0 ? currentStop.name
      : next ? next.name + ' en ' + km(next.d-distance) : 'Meta';
    cursor.setLatLng(ll(pos)).setRadius(currentStop && toggle.checked ? 16 : 8);
    if (center) map.setView(ll(pos),zoom ? Math.max(map.getZoom(),15) : map.getZoom(),{animate:false});
    let upcoming=false;
    for(const [i,button] of buttons.entries()){
      const delta=book[i].d-distance;
      const next=!upcoming&&delta>=1&&book[i].kind!=='climb'&&book[i].kind!=='flag';
      const stage=delta< -1?'past':Math.abs(delta)<1?'here':next?'next':'future';
      if(next)upcoming=true;
      if(button.dataset.stage===stage)continue;
      button.dataset.stage=stage;
      button.setAttribute('aria-current',String(stage==='here'));
      const status=stage==='past'?'Punto pasado':stage==='here'?'Aquí':stage==='next'?'Siguiente':'';
      button.setAttribute('aria-label',[status,book[i].name,km(book[i].d),planned(book[i].d)].filter(Boolean).join(' · '));
    }
    showMarkers();
  }
  function select(s) {
    stopGps();
    show(s.d,true,true);
    find('.rm-view').scrollIntoView({block:'nearest'});
    notice.textContent = s.name + ' · ' + km(s.d);
  }
  book.forEach(s => {
    const btn = document.createElement('button');
    btn.className = 'rm-point rm-' + s.kind;
    btn.innerHTML = icon(s.kind)+'<span></span><b>'+km(s.d)+'</b><small>'+planned(s.d)+'</small>';
    btn.querySelector('span').textContent = s.name;
    if (work) {
      const energy = document.createElement('small');
      energy.textContent = workLabel(workAt(work,s.d));
      btn.append(energy);
      btn.classList.add('rm-point-work');
    }
    btn.addEventListener('click',()=>select(s));
    buttons.push(btn);
    find('.rm-stops').append(btn);
  });
  const toggle = find('.rm-tools [type=checkbox]');
  // Al avanzar solo se proyecta la próxima comida, la próxima bebida y
  // dos paradas. Mantener el resto de la lista evita perder una toma en un grupo.
  let previousPins='';
  function showMarkers(){
    if(!toggle.checked)return;
    const ahead=book.filter(s=>s.d>=distance&&s.d-distance<=20000&&s.kind!=='climb'&&s.kind!=='flag');
    const chosen=[ahead.find(s=>s.action&&s.kind!=='drink'),ahead.find(s=>s.kind==='drink'),
      ...ahead.filter(s=>!s.action).slice(0,2)].filter(Boolean);
    const key=map.getZoom()+'/'+chosen.map(s=>book.indexOf(s)).join('/');
    if(previousPins===key)return;
    previousPins=key;
    markers.clearLayers();
    const pins=[],ticks=[];
    for(const s of chosen){
      const latlng=ll(pointAt(points,s.d)),pt=map.latLngToLayerPoint(latlng);
      if(!pins.some(q=>q.distanceTo(pt)<28)){
        pins.push(pt);
        L.marker(latlng,{
          icon:L.divIcon({className:'rm-pin rm-'+s.kind,iconSize:[25,25],html:icon(s.kind)}),
          title:s.name,alt:s.name,bubblingMouseEvents:false
        }).on('click',()=>select(s)).addTo(markers);
      }
      const x=Math.round(s.d/total*360);
      if(!ticks.some(t=>Math.abs(t.x-x)<12))ticks.push({x,s});
    }
    find('.rm-marks').innerHTML=ticks.map(({x,s})=>{
      const shape=s.kind==='solid'?'M0 -7L5 -2 0 3 -5 -2Z':s.kind==='drink'?'M0 -9Q-9 2 0 2Q9 2 0 -9Z':
        s.action?'M-4 -7h8v9h-8Z':'M-4 2v-11h9v6h-7v5Z';
      return `<path class="rm-${s.kind}" transform="translate(${x} 12)" d="${shape}"/>`;
    }).join('');
  }
  map.on('zoomend',showMarkers);
  toggle.addEventListener('change',()=>{
    if (toggle.checked) markers.addTo(map); else markers.remove();
    find('.rm-marks').style.display = toggle.checked ? '' : 'none';
    show(distance);
  });
  const segments = route.surface || [];
  function setSurface(on) {
    for (const b of modal.querySelectorAll('[data-rm-layer]')) b.setAttribute('aria-pressed',String((b.dataset.rmLayer==='surface')===on));
    const legend = find('.rm-legend');
    legend.hidden = !on;
    if (!on) { lines?.remove(); track.setStyle({color:'#d2ff00'}); return; }
    if (!lines) {
      lines = L.layerGroup();
      const groups = surfaceLines(points,segments);
      for (const [cls, paths] of groups) L.polyline(paths,{color:surfaceTypes[cls][1],weight:5,interactive:false}).addTo(lines);
      if (!groups.size) legend.textContent = 'Este plan no incluye datos de firme. Se muestra el recorrido.';
      else legend.innerHTML = Object.values(surfaceTypes).map(([c,color])=>`<span><i style="background:${color}"></i>${c}</span>`).join('');
    }
    if (lines.getLayers().length) {
      track.setStyle({color:surfaceTypes[''][1]});
      lines.addTo(map);
      cursor.bringToFront();
    }
  }
  for (const b of modal.querySelectorAll('[data-rm-layer]')) b.onclick = () => setSurface(b.dataset.rmLayer==='surface');

  // El punto azul siempre indica una distancia sobre la ruta. Si el GPS no es fiable
  // se conserva el último punto consultado y se explica el motivo.
  const gps = find('[data-rm-gps]');
  let watch = null, generation = 0, stale, previous, lastFix;
  let observations=[];
  const etaBox=find('.rm-arrival');
  const etaTime=ms=>new Date(ms).toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'});
  function clearArrival(){observations=[];etaBox.hidden=true;}
  function updateArrival(d,now,timestamp){
    if(!observations.length||now-observations.at(-1).t>=10000)observations.push({d,t:now});
    observations=observations.filter(o=>now-o.t<=600000);
    const f=arrivalForecast(points,times,d,now,observations,timestamp);
    if(!f){etaBox.hidden=true;return;}
    etaBox.hidden=false;etaBox.textContent='Llegada orientativa '+etaTime(f.eta)+' · '+etaTime(f.lower)+'–'+etaTime(f.upper)+(f.adapted?' · según tramo observado':' · según horario pendiente');
  }
  function stopGps(message = 'Seguimiento detenido.') {
    if (watch === null && gps.getAttribute('aria-pressed') === 'false') return;
    generation++;
    clearArrival();
    clearTimeout(stale);
    if (watch !== null) {
      navigator.geolocation.clearWatch(watch);
      notice.textContent = message;
      watch = null;
    }
    gps.setAttribute('aria-pressed','false');
    suspendReminders();
    gps.innerHTML = icon('gps') + 'Seguir GPS';
  }
  gps.onclick = () => {
    if (watch !== null) return stopGps();
    if (!navigator.geolocation) { notice.textContent='GPS no disponible. Puedes explorar el perfil.'; return; }
    const current = ++generation;
    previous = null;clearArrival();
    notice.textContent = 'Buscando señal GPS…';
    gps.setAttribute('aria-pressed','true');
    gps.innerHTML = icon('gps') + 'Parar GPS';
    try {
      watch = navigator.geolocation.watchPosition(({coords,timestamp})=>{
        if (generation !== current || !modal.open) return;
        clearTimeout(stale);
        const now = Date.now();
        if (coords.accuracy > 100 || !Number.isFinite(coords.latitude) || !Number.isFinite(coords.longitude) || now - timestamp > 30000) {
          clearArrival();suspendReminders();notice.textContent = 'Señal GPS imprecisa. Se conserva el último punto.';
          return;
        }
        const pos = routePos(sampled(),coords.latitude,coords.longitude,{prevD:previous,dtMs:previous===null ? 0 : now-lastFix,maxOff:100});
        if (!pos || pos.outside) { clearArrival();suspendReminders();notice.textContent='Fuera del recorrido. Se conserva el último punto.'; return; }
        show(pos.d,true,previous===null);
        previous = pos.d; lastFix = now;updateArrival(pos.d,now,timestamp);
        notice.textContent = 'GPS activo · Quedan ' + km(total-pos.d);
        stale = setTimeout(()=>{clearArrival();suspendReminders();notice.textContent='Sin señal GPS reciente. Se conserva el último punto.';},30000);
      }, e=>{
        if (generation !== current) return;
        stopGps(e.code===1 ? 'Ubicación denegada. Puedes consultar el mapa sin GPS.' : 'GPS sin señal. Puedes volver a intentarlo.');
      },{enableHighAccuracy:true,maximumAge:5000,timeout:25000});
    } catch { stopGps(); notice.textContent='No se pudo activar el GPS. Puedes consultar el mapa.'; }
  };
  slider.oninput = () => { stopGps(); show(slider.valueAsNumber,true); notice.textContent='Punto del perfil · '+km(distance); };
  map.on('dragstart',()=>stopGps());
  map.on('click', e=>{ stopGps(); show(nearestD(sampled(),e.latlng.lat,e.latlng.lng)); notice.textContent='Punto del trazado · '+km(distance); });
  find('[data-rm-fit]').onclick = () => { stopGps(); fit(); notice.textContent='Recorrido completo · '+km(total); };
  show(Number.isFinite(focusD) ? focusD : 0, Number.isFinite(focusD), Number.isFinite(focusD));
  const observer = new ResizeObserver(()=>map.invalidateSize({pan:true, animate:false}));
  observer.observe(find('.rm-map'));
  const life = new AbortController(), options = {signal:life.signal};
  document.addEventListener('visibilitychange',()=>{if (document.hidden) stopGps('GPS en pausa. Pulsa Seguir GPS para reanudar.');},options);
  window.addEventListener('pagehide',()=>stopGps(),options);
  let pushed = false;
  try { history.pushState({raceMobile:true},''); pushed = true; } catch { /* sigue funcionando el botón Volver */ }
  window.addEventListener('popstate',()=>{pushed=false;modal.close();},options);
  const back = () => { if (pushed && history.state?.raceMobile) history.back(); else modal.close(); };
  find('[data-rm-back]').onclick = back;
  modal.addEventListener('cancel',e=>{ e.preventDefault(); back(); });
  modal.addEventListener('close',()=>{
    life.abort(); stopGps(); clearTimeout(reminderTimer); observer.disconnect(); map.remove(); modal.remove(); onExit?.();
  },{once:true});
}
