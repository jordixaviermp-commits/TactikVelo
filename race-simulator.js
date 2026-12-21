// Reproductor web. La pantalla se carga solo al abrir el simulador.
// El plan queda fijado al abrirlo. Los controles no modifican Planner ni Connect IQ.
import { pointAt } from './lib/track.js';

const glyph = path => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
const buttons = (key, options) => options.map(([value, name]) =>
  `<button type="button" data-sim-${key}="${value}" aria-pressed="false">${name}</button>`).join('');
const clock = seconds => [Math.floor(seconds/3600), Math.floor(seconds/60)%60, seconds%60]
  .map((v,i)=>i?String(v).padStart(2,'0'):v).join(':');
const distance = m => m < 1000 ? Math.round(m)+' m' : (m/1000).toFixed(1).replace('.',',')+' km';
const realTime = seconds => {
  const s=Math.max(1,Math.round(seconds));
  return s<60 ? s+' s' : Math.floor(s/60)+' min'+(s%60?' '+s%60+' s':'');
};

function shell(hasRoute) {
  return `<div class="sim-wrap">
    <div class="sim-header">
      <button type="button" data-sim-back aria-label="Volver a Race Display" autofocus>${glyph('M20 12H4m7-7-7 7 7 7')}</button>
      <h2 id="sim-title">Simulador web</h2><span class="sim-id"></span>
    </div>
    <p class="sim-msg" role="status">Preparando el Edge 850…</p>
    <p class="sim-changed" role="status" hidden>Planner ha cambiado. La simulación conserva el plan inicial. Vuelve al menú para actualizarlo.</p>
    <div class="sim-body" hidden>
      ${hasRoute?`<div class="sim-tabs sim-screens" role="group" aria-label="Vista de la simulación">${buttons('pane',[['edge','Pantalla Edge'],['map','Mapa de ruta']])}</div>`:''}
      <div class="sim-stage">
        <div class="sim-bezel"><canvas width="420" height="600"></canvas></div>
      </div>
      <div class="sim-panel">
        <div class="sim-meta"><b class="sim-name"></b><span class="sim-info"></span></div>
        ${hasRoute?`<div class="sim-map" role="region" aria-label="Mapa del recorrido simulado"></div>
        <p class="sim-map-note" hidden>Mapa base incompleto. Puedes seguir viendo el trazado.</p>`:''}
        <div class="sim-tabs" role="group" aria-label="Vista del Edge">${buttons('view',[['start','Salida'],['race','En carrera'],['map','Mapa Edge']])}</div>
        <div class="sim-progress">
          <div class="sim-times"><span class="sim-now"></span><b class="sim-km"></b><span class="sim-end"></span></div>
          ${hasRoute?`<div class="sim-profile" role="slider" aria-label="Posición en el perfil" tabindex="0" aria-valuemin="0" aria-valuenow="0"><canvas aria-hidden="true"></canvas></div>`:''}
          <input type="range" min="0" max="1" step="1" value="0" aria-label="Instante de la simulación">
        </div>
        <div class="sim-player">
          <button type="button" data-sim-play><span class="sim-play-icon"></span><span class="sim-verb"></span></button>
          <button type="button" data-sim-reset aria-label="Reiniciar" title="Reiniciar">${glyph('M4 10a8 8 0 1 1 1 7M4 4v6h6')}</button>
          <select data-sim-speed aria-label="Velocidad de reproducción">${[10,30,60,120].map(v=>`<option value="${v}" ${v===60?'selected':''}>${v}×</option>`).join('')}</select>
        </div>
        ${hasRoute?`<label class="sim-keyframe"><span>Ir a un punto</span><select data-sim-stop></select></label>`:''}
        <button type="button" data-sim-turn hidden>Ir al siguiente cruce</button>
        <div class="sim-length"></div>
        <div class="sim-tabs" role="group" aria-label="Escenario de prueba">${buttons('scene',[[1,'Adelantado'],[0,'En tiempo'],[2,'Retrasado']])}</div>
        <div class="sim-tabs" role="group" aria-label="Aspecto de prueba">${buttons('theme',[['light','Día'],['dark','Noche']])}</div>
        <p class="sim-hint"></p>
        <details class="sim-help"><summary>Cómo probar tu pantalla</summary>
          ${hasRoute?'<p>Toca el perfil o elige un punto para saltar a él. El mapa y el Edge siguen la misma distancia simulada. El mapa base requiere conexión.</p>':''}
          <p>Reproduce o arrastra la barra para visitar cualquier tramo. Al cambiar de escenario, el tiempo en marcha varía un 5 % y las paradas mantienen su duración.</p>
          <p>Los datos de sensores son simulados. Las distancias a los avisos salen del plan. No se graba ninguna actividad ni se cambia la configuración del Garmin.</p>
          <p class="sim-terrain" hidden>Para incluir desnivel y subidas, activa «Incluir desnivel y subidas (TD2)» en Preparar el Garmin, si tu ruta tiene altimetría.</p>
          <label>Señal en carrera<select data-sim-signal>
            <option value="ok">En el trayecto</option><option value="lost">Sin GPS</option>
            <option value="off">Fuera de trayecto</option>
          </select></label>
          <label>Estado de salida<select data-sim-status>
            <option value="PLAN LISTO">Plan listo</option><option value="ESPERANDO GPS">Buscando GPS</option>
            <option value="ACTIVA EL TRAYECTO">Falta activar el trayecto</option><option value="TRAYECTO DISTINTO">Trayecto distinto</option>
            <option value="REVISA TRAYECTO">Revisar el trayecto</option><option value="SIN REFERENCIA">Sin referencia</option>
          </select></label>
        </details>
      </div>
    </div>
  </div>`;
}

export function showRaceSimulator({ owner, demo, name, planCode, displayCode, mode, displayError, stale, route, navigation }) {
  // Un diálogo independiente conserva el scroll, los códigos y la referencia al volver.
  if (document.getElementById('race-simulator')) return;
  const modal = document.createElement('dialog');
  modal.id = 'race-simulator';
  modal.setAttribute('aria-labelledby','sim-title');
  const hasRoute = !demo && route?.points?.length > 1 && route.points.at(-1).d > 0;
  if (hasRoute) {
    modal.classList.add('sim-route');
    modal.dataset.pane = 'edge';
  }
  modal.innerHTML = shell(hasRoute);
  document.body.append(modal);
  const get = selector => modal.querySelector(selector);
  const canvas = get('canvas'), range = get('input'), msg = get('.sim-msg');
  const lifecycle = new AbortController();
  const options = {signal:lifecycle.signal};
  let timer=null, last=0, cursor=0, generation=0, field, dark;
  let start=true, map=false, nextTurn, scenario=0, speed=60, routeView=null, frame;
  function jumpTo(meters) {
    pause();
    cursor=field.arrivalAt(Math.round(meters));
    start=!map && cursor===0;
    controls();
  }
  const mark = (attr,value) => {
    for (const b of modal.querySelectorAll('['+attr+']')) {
      const pressed=String(b.getAttribute(attr)===String(value));
      if (b.getAttribute('aria-pressed')!==pressed) b.setAttribute('aria-pressed',pressed);
    }
  };
  function setPane(value) {
    if (!hasRoute) return;
    modal.dataset.pane=value;
    mark('data-sim-pane',value);
  }
  function pause() {
    clearInterval(timer);
    timer=null;
  }
  function fail() {
    pause();
    get('.sim-body').hidden=true;
    msg.hidden=false;
    msg.textContent='No se ha podido abrir el simulador. Vuelve al menú, comprueba el plan y reinténtalo.';
  }
  function draw() {
    const second=Math.min(field.duration,Math.floor(cursor));
    const state=field.render(second,{start,map,dark,speed,
      status:get('[data-sim-status]').value,signal:get('[data-sim-signal]').value});
    nextTurn=state.nextTurn;
    get('[data-sim-turn]').hidden=nextTurn==null;
    if (state.finished) pause();
    frame=state;
    routeView?.draw(state.progress);
    range.max=field.duration;
    range.value=second;
    range.setAttribute('aria-valuetext',clock(second)+' de '+clock(field.duration));
    get('.sim-now').textContent=clock(second);
    get('.sim-end').textContent=clock(field.duration);
    get('.sim-km').textContent=start ? 'Salida' : state.finished ? 'Meta' :
      (state.stopped?'Parada · ':'')+distance(state.progress);
    get('.sim-verb').textContent=timer!==null?'Pausar':state.finished?'Repetir':second?'Continuar':'Reproducir';
    get('.sim-play-icon').classList.toggle('playing',timer!==null);
  }
  function controls() {
    mark('data-sim-view',map?'map':start?'start':'race');
    mark('data-sim-theme',dark?'dark':'light');
    mark('data-sim-scene',scenario);
    get('.sim-length').textContent='Recorrido completo a '+speed+'× · '+realTime(field.duration/speed);
    get('.sim-hint').textContent=map ?
      (demo?'Esquema de demostración. ':navigation?.turns?.length ?
        'Esquema del track con los giros confirmados del FIT. ' :
        'Esquema del track sin giros confirmados en el FIT. ')+
      'El Edge usa su propia cartografía.' :
      'Potencia simulada. La NP aparece tras 10 min virtuales ('+600/speed+' s a '+speed+'×).';
    draw();
  }
  function tick() {
    if (!modal.open || timer===null) return;
    const now=performance.now(), elapsed=now-last;
    last=now;
    // Si la pestaña se suspende, no saltar paradas o avisos al regresar.
    if (elapsed>3000 || document.hidden) pause();
    else cursor=Math.min(field.duration,cursor+elapsed*speed/1000);
    try { draw(); } catch { fail(); }
  }
  function play() {
    if (timer!==null) pause();
    else {
      start=false;
      if (cursor>=field.duration) cursor=0;
      last=performance.now();
      timer=setInterval(tick,200);
    }
    controls();
  }
  async function load(scene) {
    pause();
    const id=++generation;
    const fraction=field ? cursor/field.duration : 0;
    try {
      const {createEdge850}=await import('./lib/edge850-v50.js');
      if (!modal.open || id!==generation) return;
      const next=await createEdge850(canvas,{planCode,displayCode,demo,scenario:scene,speed,dark,navigation});
      if (!modal.open || id!==generation) return;
      // Con una ruta real, no saltar de ubicación ni abandonar una parada
      // al comparar escenarios. La demo conserva el porcentaje del reloj.
      if (routeView && !start) {
        const dwell=frame.stopped ? frame.second-field.arrivalAt(frame.progress) : 0;
        cursor=next.arrivalAt(frame.progress)+dwell;
      } else cursor=Math.round(fraction*next.duration);
      field=next;
      get('[data-sim-view="map"]').hidden=!field.hasMap;
      if (!field.hasMap) map=false;
      scenario=scene;
      dark=next.dark;
      get('.sim-id').textContent=demo?'DEMO':'TV'+field.id;
      get('.sim-name').textContent=name;
      get('.sim-info').textContent=[demo?'Demostración':mode==='slow'?'Plan conservador':'Plan central',
        distance(field.distance),'Objetivo '+clock(field.total)].join(' · ');
      get('.sim-terrain').hidden=demo || !displayCode?.startsWith('TD1');
      msg.hidden=!displayError;
      if (displayError) msg.textContent='Solo se simula el plan TV1, sin perfil ni avisos. '+displayError;
      get('.sim-body').hidden=false;
      if (hasRoute && !routeView) {
        mark('data-sim-pane','edge');
        routeView=mountRoute(get,route,jumpTo,options);
      }
      controls();
    } catch { if (modal.open && id===generation) fail(); }
  }

  modal.addEventListener('click',e=>{
    if (e.target===modal || e.target.closest('[data-sim-back]')) return modal.close();
    const b=e.target.closest('button');
    if (!b || !field) return;
    const d=b.dataset;
    if ('simPane' in d) return setPane(d.simPane);
    if ('simPlay' in d) return play();
    if ('simScene' in d) return void load(Number(d.simScene));
    if ('simView' in d) {
      pause(); setPane('edge');
      start=d.simView==='start';
      map=d.simView==='map' && field.hasMap;
    }
    if ('simTurn' in d && nextTurn!=null) {
      pause(); cursor=nextTurn; start=false; modal.scrollTop=0;
    }
    if ('simReset' in d) {
      pause(); cursor=0; start=true; map=false;
      get('[data-sim-signal]').value='ok';
    }
    if ('simTheme' in d) dark=d.simTheme==='dark';
    controls();
  });
  range.addEventListener('input',()=>{
    pause(); cursor=range.valueAsNumber; start=false; controls();
  });
  get('[data-sim-speed]').addEventListener('change',e=>{
    if (timer!==null) tick();
    speed=Number(e.target.value);
    controls();
  });
  get('[data-sim-status]').addEventListener('change',()=>{
    pause(); setPane('edge'); start=true; map=false; controls(); modal.scrollTop=0;
  });
  get('[data-sim-signal]').addEventListener('change',()=>{
    pause(); setPane('edge'); start=false; controls(); modal.scrollTop=0;
  });
  document.addEventListener('visibilitychange',()=>{
    if (document.hidden && timer!==null) { pause(); draw(); }
  },options);
  window.addEventListener('pagehide',()=>modal.close(),options);
  owner.addEventListener('close',()=>{ if (!owner.open) modal.close(); },options);
  const monitor=new MutationObserver(()=>{
    if (stale) get('.sim-changed').hidden=stale.hidden;
    if (!owner.open || (stale && !stale.isConnected)) modal.close();
  });
  if (stale) {
    get('.sim-changed').hidden=stale.hidden;
    monitor.observe(stale,{attributes:true,attributeFilter:['hidden']});
  }
  monitor.observe(owner,{childList:true});
  modal.addEventListener('close',()=>{
    pause();
    generation++;
    lifecycle.abort();
    monitor.disconnect();
    routeView?.destroy();
    modal.remove();
  },{once:true});
  modal.showModal();
  void load(scenario);
}

// El recorrido procede de la estrategia fijada. No se lee la ubicación del
// móvil y los cambios de Planner no sustituyen la ruta durante la prueba.
function mountRoute(get, route, jumpTo, options) {
  const {points, hasEle} = route, total = points.at(-1).d;
  const box=get('.sim-map'), note=get('.sim-map-note');
  const select=get('[data-sim-stop]'), profile=get('.sim-profile');
  const canvas=profile.querySelector('canvas'), ctx=canvas.getContext('2d');
  const stops=(route.stops || []).filter(p=>p.d>0 && p.d<total).sort((a,b)=>a.d-b.d);
  const coords=d=>{
    const p=pointAt(points, Math.min(d,total));
    return [p.lat,p.lon];
  };
  const labels={climb:'Cima',water:'Agua',stop:'Parada'};
  const POIs=[{d:0,name:'Salida'}, ...stops, {d:total,name:'Meta'}];
  select.add(new Option('Elegir punto',''));
  for (const point of POIs) {
    const name=point.name || labels[point.kind] || 'Control';
    select.add(new Option(name+' · '+distance(point.d),String(point.d)));
  }
  select.addEventListener('change',()=>{
    if (!select.value) return;
    jumpTo(Number(select.value));
    select.value='';
  }, options);

  let map, marker, progress=0;
  const posColor='#1356bf', ink='#0b111e';
  const pointColor=p=>p.kind==='water'?'#006b82':ink;
  // El mapa móvil se monta al abrir su pestaña para evitar pedir teselas
  // mientras el usuario está mirando únicamente el campo del Edge.
  function sizeMap() {
    if (!box.clientWidth) return;
    if (map) { map.invalidateSize({pan:false}); draw(progress); return; }
    const L=window.L;
    if (!L) {
      note.textContent='Mapa no disponible. El perfil sigue activo.';
      note.hidden=false;
      box.hidden=true;
      return;
    }
    map=L.map(box,{preferCanvas:true,scrollWheelZoom:false,zoomAnimation:false,attributionControl:false});
    L.control.attribution({prefix:false}).addTo(map);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
      maxZoom:18, attribution:'© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'
    }).on('tileerror',()=>{note.hidden=false;}).addTo(map);
    const line=points.map(p=>[p.lat,p.lon]);
    const track=L.polyline(line,{weight:7,color:ink,interactive:false}).addTo(map);
    L.polyline(line,{weight:3.5,color:'#d2ff00',interactive:false}).addTo(map);
    map.fitBounds(track.getBounds(),{padding:[18,18],animate:false,maxZoom:16});
    for (const point of stops) {
      const title=document.createElement('span');
      title.textContent=(point.name || labels[point.kind] || 'Control')+' · '+distance(point.d);
      L.circleMarker(coords(point.d),{radius:6,color:'#fff',weight:2,fillOpacity:1,fillColor:pointColor(point)})
        .bindTooltip(title).on('click',()=>jumpTo(point.d)).addTo(map);
    }
    marker=L.circleMarker(coords(progress),{radius:8,color:'#fff',weight:3,fillColor:posColor,fillOpacity:1,interactive:false}).addTo(map);
    map.panInside(marker.getLatLng(),{padding:[20,20],animate:false});
  }

  // El perfil se traza una sola vez por tamaño. Al avanzar, solo se mueve
  // el cursor en la misma escala de metros del mapa.
  const background=document.createElement('canvas');
  let low=Infinity, high=-Infinity;
  for (const p of points) {
    const h=p.es ?? p.ele;
    if (Number.isFinite(h)) { low=Math.min(low,h); high=Math.max(high,h); }
  }
  const elevation=hasEle && Number.isFinite(low);
  const sizeProfile=()=>{
    const w=canvas.clientWidth,h=canvas.clientHeight, scale=Math.min(2,window.devicePixelRatio || 1);
    if (!w || !h) return;
    background.width=canvas.width=Math.round(w*scale);
    background.height=canvas.height=Math.round(h*scale);
    const g=background.getContext('2d');
    g.scale(scale,scale);
    const y=e=>h-3-(e-low)/Math.max(1,high-low)*(h-16);
    if (elevation) {
      g.beginPath();
      for (const p of points) g.lineTo(w*p.d/total,y(p.es ?? p.ele ?? low));
      g.strokeStyle=ink;g.stroke();
      g.lineTo(w,h);g.lineTo(0,h);g.closePath();
      g.fillStyle='#ddf584';g.fill();
    } else {
      g.fillStyle='#4b5870';g.font='13px Inter, sans-serif';
      g.fillText('Ruta sin altimetría',8,20);
    }
    for (const stop of stops) {
      const x=w*stop.d/total;
      const top=elevation?y(pointAt(points,stop.d).es ?? low)-6:h-10;
      g.beginPath();
      if (stop.kind==='climb') {
        g.moveTo(x-4,top+3);g.lineTo(x,top-4);g.lineTo(x+4,top+3);
      } else g.arc(x,top,3.3,0,Math.PI*2);
      g.fillStyle=pointColor(stop);g.fill();
    }
    draw(progress);
  };
  const draw=d=>{
    progress=Math.min(total,Math.max(0,d));
    profile.setAttribute('aria-valuenow',String(Math.round(progress)));
    profile.setAttribute('aria-valuetext',distance(progress));
    const {width:w,height:h}=canvas;
    const k=2*(window.devicePixelRatio || 1);
    ctx.clearRect(0,0,w,h);
    ctx.drawImage(background,0,0);
    ctx.fillStyle=posColor;
    ctx.fillRect(Math.max(0,Math.min(w-k,w*progress/total-k/2)),0,k,h);
    if (!marker || !box.clientWidth) return;
    marker.setLatLng(coords(progress));
    map.panInside(marker.getLatLng(),{padding:[20,20],animate:false});
  };
  profile.setAttribute('aria-valuemax',String(Math.round(total)));
  const seek=e=>{
    const {left,width}=profile.getBoundingClientRect();
    jumpTo(Math.max(0,Math.min(1,(e.clientX-left)/width))*total);
  };
  profile.addEventListener('pointerdown',e=>{
    if (e.button!==0) return;
    profile.setPointerCapture(e.pointerId);
    seek(e);
  },options);
  profile.addEventListener('pointermove',e=>{ if (profile.hasPointerCapture(e.pointerId)) seek(e); },options);
  profile.addEventListener('keydown',e=>{
    const delta=Math.min(500,total/100);
    const dest={Home:0,End:total,ArrowLeft:progress-delta,ArrowRight:progress+delta,ArrowUp:progress+delta,ArrowDown:progress-delta};
    if (!Object.hasOwn(dest,e.key)) return;
    e.preventDefault();
    jumpTo(dest[e.key]);
  },options);
  const observer=new ResizeObserver(entries=>{
    for (const entry of entries) entry.target===box?sizeMap():sizeProfile();
  });
  observer.observe(box);
  observer.observe(profile);
  return {draw, destroy(){observer.disconnect();map?.remove();}};
}
