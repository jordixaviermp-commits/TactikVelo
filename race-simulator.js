import { mtbArrival } from './mtb-route.js';
import { arrivalForecast } from './precision-engine.js';
// Reproductor web. La pantalla se carga solo al abrir el simulador.
// El plan queda fijado al abrirlo. Los controles no modifican Planner ni Connect IQ.
import { pointAt } from './lib/track.js';
import { workAt } from './work-plan.js';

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

const efforts = {
  plan: ['Seguir el plan', 'La potencia sigue el esfuerzo previsto en cada tramo.'],
  attack: ['Atacar en subidas', 'Desde el 3 % de pendiente, un 28 % más de potencia y un 12 % menos de tiempo.'],
  wind: ['Viento de cara', 'En llano, un 20 % más de potencia y un 9 % más de tiempo.'],
  draft: ['Ir a rueda', 'En llano, un 32 % menos de potencia a igual velocidad.'],
  fixed: ['Potencia fija', 'Se mantienen los tiempos del recorrido. Las paradas cuentan a 0 W.'],
  coast: ['Sin pedalear · 0 W', 'Cero medido. El reloj avanza y el trabajo se mantiene.'],
  lost: ['Sin potenciómetro', 'Sin muestras de potencia. El trabajo no se puede comparar.'],
  gap: ['Corte del sensor', 'Entre los minutos 5 y 6 se pierde la señal. El trabajo queda incompleto.']
};
function workPanel(route) {
  const choices = Object.entries(efforts).filter(([id]) => id !== 'attack' || route.hasEle);
  const effortControls = route.work ? `<div class="sim-heading"><strong>Trabajo · kJ</strong><span data-sim-power></span></div>
    <dl>
      <div><dt>Simulado</dt><dd data-sim-kj></dd></div>
      <div><dt>Plan aquí</dt><dd data-sim-plan></dd></div>
      <div><dt>Diferencia</dt><dd data-sim-delta></dd></div>
      <div><dt>En meta</dt><dd data-sim-projection></dd></div>
    </dl>
    <p data-sim-margin></p>
    <label class="sim-keyframe"><span>Esfuerzo</span><select data-sim-effort>
      ${choices.map(([value, [name]]) => `<option value="${value}">${name}</option>`).join('')}
    </select></label>
    <label class="sim-keyframe" hidden><span>Potencia fija (W)</span>
      <input data-sim-watts type="number" inputmode="numeric" min="0" max="1000" value="200" step="1">
    </label>
    <p data-sim-effort-note></p>` : '<p>Sin potencia prevista. Los avisos salen en su km del plan.</p>';
  return `<section class="sim-energy" aria-label="Trabajo y tomas simuladas">
    ${effortControls}
    <div class="sim-fuel" hidden>
      <div class="sim-heading"><strong data-sim-food></strong><span data-sim-count></span></div>
      <p data-sim-next></p>
      <div class="sim-food-actions">
        <button type="button" data-sim-alert>Ir al aviso</button>
      </div>
      <details class="sim-log"><summary>Avisos emitidos</summary>
        <p data-sim-source></p><ol></ol>
      </details>
    </div>
  </section>`;
}

function shell(hasRoute, route) {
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
        <div class="sim-tabs sim-layouts" role="group" aria-label="Vista del Edge">${buttons('view',[['start','Salida'],['race','Mi pantalla'],['original','Race Original'],['kj','Race kJ'],['climb','Subida'],['map','Mapa Edge']])}</div>
        <p class="sim-compare-note" role="status" hidden></p>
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
        ${hasRoute && (route.work?.samples?.length || route.strategy?.enabled && route.foodCount) ? workPanel(route) : '<div class="sim-work"></div>'}
        ${hasRoute&&route.drinkReminders?.length?'<p class="sim-hint" data-sim-drink></p>':''}
        ${hasRoute?`<label class="sim-keyframe"><span>Ir a un punto</span><select data-sim-stop></select></label>`:''}
        <button type="button" data-sim-turn hidden>Ir al siguiente cruce</button>
        <div class="sim-length"></div>
        ${hasRoute?'<p class="sim-hint" data-sim-eta hidden></p>':''}
        <div class="sim-tabs" role="group" aria-label="Escenario de prueba">${buttons('scene',[[1,'Adelantado'],[0,'En tiempo'],[2,'Retrasado']])}</div>
        <div class="sim-tabs" role="group" aria-label="Aspecto de prueba">${buttons('theme',[['light','Día'],['dark','Noche']])}</div>
        <p class="sim-hint" data-sim-hint></p>
        <details class="sim-help"><summary>Cómo probar tu pantalla</summary>
          ${hasRoute && route.work ? '<p>Compara los kJ al mismo kilómetro. La proyección en meta suma lo simulado y el trabajo que falta según el plan. El llano incluye pendientes entre −3 % y 3 %. Sin altimetría, se supone terreno llano.</p><p>Cambiar de esfuerzo o de ritmo reproduce los avisos desde la salida. Puedes saltar a cada aviso para comprobarlo. No se requiere confirmación ni se registra una ingesta.</p>' : ''}
          ${hasRoute?'<p>Toca el perfil o elige un punto para saltar a él. El mapa y el Edge siguen la misma distancia simulada. El mapa base requiere conexión.</p>':''}
          <p>«Mi pantalla» reproduce tu configuración y subida automática. Los botones Race Original, Race kJ y Subida permiten comparar los diseños en el mismo instante sin modificar el Garmin. Reproduce o arrastra la barra para visitar cualquier tramo. Al cambiar de escenario, el tiempo en marcha varía un 5 % y las paradas mantienen su duración.</p>
          <p>Los sensores son simulados. Las tomas proceden de la configuración de pantalla. No se graba ninguna actividad ni se cambia la configuración del Garmin.</p>
          <p data-sim-v63 hidden>Race muestra las cuatro casillas predeterminadas de la v63. Las puedes cambiar en Connect IQ. Las banderas lima indican avituallamientos y las violetas, otras paradas o recargas. El simulador muestra el cambio de vista en subida. La ventana flotante y el sonido se comprueban en el Edge.</p>
          <p data-sim-detours hidden>Elige «Fuera de trayecto» y reproduce unos segundos. Al volver al trayecto, la franja superior conserva el tiempo de desvío y el desfase ajustado. En esta prueba el recorrido simulado sigue avanzando.</p>
          <p data-sim-fit hidden>Has elegido los avisos del FIT. El perfil conserva las marcas de las tomas. La banda de avisos del campo queda libre al iniciar la marcha.</p>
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

export function showRaceSimulator({ owner, demo, edge63 = false, name, planCode, displayCode, mode, displayError, stale, route, navigation }) {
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
  modal.innerHTML = shell(hasRoute, route);
  document.body.append(modal);
  const get = selector => modal.querySelector(selector);
  const canvas = get('canvas'), range = get('input[type=range]'), msg = get('.sim-msg');
  const energy = get('.sim-energy') ? mountEnergy(get, route) : null;
  const lifecycle = new AbortController();
  const options = {signal:lifecycle.signal};
  let timer=null, last=0, cursor=0, generation=0, field, dark;
  let start=true, map=false, layout='configured', nextTurn, scenario=0, speed=60, routeView=null, frame;
  if (demo && edge63) {
    speed=30;
    get('[data-sim-speed]').value=String(speed);
  }
  let etaObservations=[];
  const etaRaw=route?.timeline?.t;
  const etaTimes=etaRaw&&!etaRaw.dw&&route.timeline.dw?.length?Object.assign(Array.from(etaRaw),{dw:route.timeline.dw}):etaRaw;
  const mtbSectors=mode==='mtb'&&route?.mtb?.sectors?.length?route.mtb.sectors:null;
  const etaWindow=mtbSectors?(etaTimes?.dw||[]).reduce((max,q)=>Math.max(max,q.ms+30000),600000):600000;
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
    const state=field.render(second,{start,map,layout,dark,speed,
      status:get('[data-sim-status]').value,signal:get('[data-sim-signal]').value});
    const etaBox=get('[data-sim-eta]');
    if(etaBox){
      const valid=etaTimes&&route?.points&&get('[data-sim-signal]').value==='ok'&&!start;
      const ms=second*1000;
      if(!valid||etaObservations.at(-1)?.t>ms)etaObservations=[];
      if(valid&&(!etaObservations.length||ms-etaObservations.at(-1).t>=10000))etaObservations.push({d:state.progress,t:ms});
      etaObservations=etaObservations.filter(o=>ms-o.t<=etaWindow);
      const f=!valid?null:mtbSectors
        ?mtbArrival(route.points,etaTimes,mtbSectors,state.progress,ms,etaObservations)
        :arrivalForecast(route.points,etaTimes,state.progress,ms,etaObservations);
      etaBox.hidden=!f;
      if(f)etaBox.textContent='Meta simulada '+clock(Math.round(f.eta/1000))+' · intervalo '+clock(Math.round(f.lower/1000))+'–'+clock(Math.round(f.upper/1000))+(f.adapted?(mtbSectors?' · según terreno similar':' · según tramo observado'):' · según plan restante');
    }
    nextTurn=state.nextTurn;
    get('[data-sim-turn]').hidden=nextTurn==null;
    if (state.finished) pause();
    frame=state;
    routeView?.draw(state.progress);
    const drinkBox=get('[data-sim-drink]');
    if(drinkBox){const next=route.drinkReminders.find(q=>q.d>=state.progress-50);drinkBox.textContent=get('[data-sim-signal]').value!=='ok'?'Bebida prevista · sin referencia de navegación':next&&!state.finished?'Bebida prevista · '+next.label+(Math.abs(next.d-state.progress)<=50?' · AQUÍ':' en '+distance(next.d-state.progress)):'Sin más recordatorios de bebida previstos';}
    range.max=field.duration;
    range.value=second;
    range.setAttribute('aria-valuetext',clock(second)+' de '+clock(field.duration));
    if (energy) energy.draw(field, state);
    else get('.sim-work').textContent='Trabajo simulado · '+state.workKj+' kJ';
    get('.sim-now').textContent=clock(second);
    get('.sim-end').textContent=clock(field.duration);
    get('.sim-km').textContent=start ? 'Salida' : state.finished ? 'Meta' :
      (state.stopped?'Parada · ':'')+distance(state.progress);
    get('.sim-verb').textContent=timer!==null?'Pausar':state.finished?'Repetir':second?'Continuar':'Reproducir';
    get('.sim-play-icon').classList.toggle('playing',timer!==null);
  }
  function controls() {
    mark('data-sim-view',map?'map':start?'start':layout==='configured'?'race':layout);
    const comparison=!start&&!map&&layout!=='configured',note=get('.sim-compare-note');
    note.hidden=!comparison;
    if(comparison) note.textContent='Vista de comparación. No cambia tu configuración.'+
      (layout==='kj'||layout==='climb' ? (!field.hasEncodedWork&&field.hasPreviewWork?' Estimaciones del Planner; inclúyelas en el código seleccionando el diseño en Display Studio.':!field.hasEncodedWork?' Sin curva de trabajo: las estimaciones quedan en blanco.':''):'')+
      (layout==='climb'?' Subida forzada para comparar; «Mi pantalla» recupera el cambio automático.':'');
    mark('data-sim-theme',dark?'dark':'light');
    mark('data-sim-scene',scenario);
    get('.sim-length').textContent='Recorrido completo a '+speed+'× · '+realTime(field.duration/speed);
    get('[data-sim-hint]').textContent=map ?
      (demo?'Esquema de demostración. ':navigation?.turns?.length ?
        'Esquema del track con los giros confirmados del FIT. ' :
        'Esquema del track sin giros confirmados en el FIT. ')+
      'El Edge usa su propia cartografía.' :
      energy && (!route.work || get('[data-sim-effort]')?.value==='lost') ? 'Sin señal de potencia. La NP no está disponible.' :
      field.edge63 ? 'Potencia simulada. La NP de tramo aparece tras 30 segundos seguidos de potencia y se reinicia al cambiar de tramo.' :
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
      if (cursor>=field.duration) { cursor=0; energy?.reset(); }
      last=performance.now();
      timer=setInterval(tick,200);
    }
    controls();
  }
  async function load(scene) {
    etaObservations=[];
    pause();
    const id=++generation;
    modal.setAttribute('aria-busy','true');
    const fraction=field ? cursor/field.duration : 0;
    try {
      const {createEdge850}=await import('./lib/edge850-v50.js');
      if (!modal.open || id!==generation) return;
      const next=await createEdge850(canvas,{planCode,displayCode,demo,edge63,scenario:scene,speed,dark,navigation,
        route:hasRoute ? route : null, effort:energy && !route.work ? 'lost' : get('[data-sim-effort]')?.value,
        watts:get('[data-sim-watts]')?.valueAsNumber});
      if (!modal.open || id!==generation) return;
      // Con una ruta real, no saltar de ubicación ni abandonar una parada
      // al comparar escenarios. La demo conserva el porcentaje del reloj.
      if (routeView) {
        const dwell=frame.stopped ? frame.second-field.arrivalAt(frame.progress) : 0;
        cursor=next.arrivalAt(frame.progress)+dwell;
      } else cursor=Math.round(fraction*next.duration);
      field=next;
      get('[data-sim-v63]').hidden=!field.edge63;
      get('[data-sim-detours]').hidden=!field.edge63;
      get('[data-sim-fit]').hidden=!field.fitAlerts;
      energy?.reset();
      get('[data-sim-view="map"]').hidden=!field.hasMap;
      if (!field.hasMap) map=false;
      scenario=scene;
      dark=next.dark;
      get('.sim-id').textContent=demo?'DEMO':'TV'+field.id;
      get('.sim-name').textContent=name;
      get('.sim-info').textContent=[demo?'Demostración':mode==='mtb'?'Motor MTB':mode==='mtb2'?'MTB 2.0 Opus':mode==='precision'?'Motor GPT-6.3 Astra':mode==='road'?'Motor Road 2.0':mode==='motion'?'Motor Opus 5.6':mode==='slow'?'Plan conservador':'Plan central',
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
    finally { if (id===generation) modal.removeAttribute('aria-busy'); }
  }

  modal.addEventListener('click',e=>{
    if (e.target===modal || e.target.closest('[data-sim-back]')) return modal.close();
    const b=e.target.closest('button');
    if (!b || !field) return;
    const d=b.dataset;
    if ('simPane' in d) return setPane(d.simPane);
    if ('simPlay' in d) return play();
    if ('simScene' in d) return void load(Number(d.simScene));
    if ('simAlert' in d) {
      if(!field.edge63 && get('[data-sim-signal]').value!=='ok')return;
      pause(); cursor=field.advanceToAlert(); start=false;
    }
    if ('simView' in d) {
      setPane('edge');
      start=d.simView==='start';
      map=d.simView==='map' && field.hasMap;
      if(start) pause();
      // Cambiar la vista no reconstruye el estado ni modifica el código.
      if(['original','kj','climb'].includes(d.simView)) layout=d.simView;
      else if(d.simView==='race') layout='configured';
    }
    if ('simTurn' in d && nextTurn!=null) {
      pause(); cursor=nextTurn; start=false; modal.scrollTop=0;
    }
    if ('simReset' in d) {
      pause(); cursor=0; start=true; map=false; layout='configured';
      energy?.reset();
      get('[data-sim-signal]').value='ok';
    }
    if ('simTheme' in d) dark=d.simTheme==='dark';
    controls();
  });
  range.addEventListener('input',()=>{
    pause(); cursor=range.valueAsNumber; start=false; controls();
  });
  get('[data-sim-effort]')?.addEventListener('change',()=>load(scenario));
  get('[data-sim-watts]')?.addEventListener('change',e=>{
    const watts=e.target;
    watts.value=String(Number.isFinite(watts.valueAsNumber) ? Math.min(1000,Math.max(0,Math.round(watts.valueAsNumber))) : 200);
    void load(scenario);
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
    etaObservations=[];
    lifecycle.abort();
    monitor.disconnect();
    routeView?.destroy();
    modal.remove();
  },{once:true});
  modal.showModal();
  void load(scenario);
}

// Los avisos se reconstruyen al rebobinar. No se infieren ingestas.
function mountEnergy(get, route) {
  const at = name => get('[data-sim-'+name+']');
  const effort = at('effort'), watts = at('watts'), log = get('.sim-log ol');
  const signed = n => (n > 0 ? '+' : '') + n;
  const round = n => n == null ? '—' : String(Math.round(n));
  const reasons = {time:'tiempo', kj:'kJ', backup:'tiempo máximo', partial:'reloj sin señal'};
  const last = route.last;
  const finalCost = last ? workAt(route.work, last.end) - workAt(route.work, last.start) : 0;
  const extra = Math.max(0, (route.protection || 0) - finalCost);
  const budget = route.strategy?.budget || (route.work?.total ?? 0) + extra;
  function summary(state) {
    at('power').textContent = state.watts == null ? state.second ? 'Sin señal' : 'Salida' :
      state.watts+' W · '+(state.watts*.06).toFixed(1).replace('.',',')+' kJ/min';
    at('kj').textContent = round(state.workKj);
    at('plan').textContent = round(state.plannedKj);
    at('delta').textContent = state.deltaKj == null ? '—' : signed(state.workKj - Math.round(state.plannedKj));
    at('projection').textContent = round(state.projectedKj);
    if (state.partial) {
      at('margin').textContent = state.workKj == null ? 'Sin potencia no hay proyección.' :
        'Trabajo parcial. Faltan muestras de potencia.';
      return;
    }
    const reserved = last && state.progress < last.start ? extra : 0;
    const margin = Math.round(budget - state.projectedKj - reserved);
    at('margin').textContent = 'Presupuesto '+round(budget)+' kJ · '+
      (margin < 0 ? 'exceso de '+(-margin) : 'margen de '+margin)+' kJ'+(reserved ? ' con reserva' : '');
  }
  function food(field, state) {
    const {alerts, nextAlert:next, second, finished} = state;
    const {mode, count} = field.fuel, index = alerts.length;
    const event = alerts.at(-1), now = event && state.moving - event.moving < 3 * Number(at('speed').value);
    at('food').textContent = (route.strategy?.selectedMode==='adaptive'?'Adaptativa':mode==='time' ? 'Por tiempo' : 'Por kJ')+' · Edge';
    at('count').textContent = index+'/'+count+' avisos emitidos';
    let message;
    if (finished) message = 'Meta · '+index+' de '+count+' avisos emitidos.';
    else if (now) message = 'Aviso '+index+' de '+count+' · '+reasons[event.reason]+' · Ahora';
    else if (next.reason === 'complete') message = 'Se han emitido todos los avisos.';
    else if (!field.edge63 && get('[data-sim-signal]').value!=='ok') message = 'Avisos en espera por falta de referencia de navegación.';
    else if (next.reason === 'blocked') message = 'Aviso pendiente hasta reanudar la marcha.';
    else if (next.remainingKj > 1e-8) message = 'Próximo aviso en '+Math.ceil(next.remainingKj)+' kJ o en '+realTime(next.remainingSec)+' como máximo.';
    else message = 'Próximo aviso en '+realTime(next.remainingSec)+
      (next.reason === 'partial' ? ' · Reloj por falta de potencia.' : mode==='kj' ? ' · Intervalo mínimo.' : '.');
    const meal = route.meals?.[now ? index - 1 : index];
    at('next').textContent = !finished && meal?.label ? message+' · '+meal.label : message;
    at('alert').disabled = finished || index >= count || (!field.edge63 && get('[data-sim-signal]').value!=='ok');
    // No reconstruir una lista larga en cada fotograma.
    const key = alerts.map(a=>[a.second,a.d,a.reason].join(':')).join('|');
    if (log.dataset.key === key) return;
    log.dataset.key = key;
    log.replaceChildren(...alerts.map((a,i)=>{
      const item = document.createElement('li');
      item.textContent = clock(a.second)+' · '+distance(a.d)+' · '+reasons[a.reason]+' · Aviso emitido';
      return item;
    }));
  }
  return {
    reset() {
      delete log.dataset.key;
      if (!effort) return;
      watts.parentElement.hidden = effort.value !== 'fixed';
      at('effort-note').textContent = efforts[effort.value][1];
    },
    draw(field, state) {
      if (route.work) summary(state);
      get('.sim-fuel').hidden = !field.fuel;
      if (!field.fuel) return;
      at('source').textContent = 'El código incluye avisos dinámicos. No requiere pulsaciones. Los avisos no acreditan ingestas.';
      food(field, state);
    }
  };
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
