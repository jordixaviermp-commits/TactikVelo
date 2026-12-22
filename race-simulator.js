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

// El mismo símbolo en la leyenda, la chuleta, el mapa y el perfil auxiliar.
// Los trazos y el relleno siguen el dibujo del campo en el Edge 850.
const pins={
  gel:['Gel','#ffaf24','M-4 -5H4V5H-4Z M-3 2L2 -3L3 -2L-2 3Z'],
  solid:['Sólido','#ffe062','M0 -6L5 0L0 6L-5 0Z'],
  drink:['Bebida','#31cfff','M0 -6L4 1A4 4 0 1 1 -4 1Z'],
  stop:['Parada','#c099ff','M-4 -5H5V0H-2V6H-4Z'],
  mixed:['Mixto','#ffaf24','M-1.5 -5H1.5V-1.5H5V1.5H1.5V5H-1.5V1.5H-5V-1.5H-1.5Z']
};
function symbol(kind) {
  const [,color,path]=pins[kind]||pins.mixed;
  return `<svg class="sim-symbol" viewBox="-10 -10 20 20" aria-hidden="true"><circle r="9" style="fill:${color};stroke:var(--navy);stroke-width:1.6"/><path d="${path}" fill-rule="evenodd" style="fill:var(--navy);stroke:none"/></svg>`;
}
const dose=p=>(pins[p.kind]?.[0]||'Comida')+(Number.isFinite(p.grams)?' '+p.grams+' g':'');
const legend=()=>`<div class="sim-symbols" aria-label="Símbolos del perfil">${Object.keys(pins).map(k=>`<span>${symbol(k)}${pins[k][0]}</span>`).join('')}</div>`;
const efforts = {
  plan: ['Seguir el plan', 'La potencia sigue el esfuerzo previsto en cada tramo.'],
  attack: ['Atacar en subidas', 'Desde el 3 % de pendiente, un 28 % más de potencia y un 12 % menos de tiempo.'],
  wind: ['Viento de cara', 'En llano, un 20 % más de potencia y un 9 % más de tiempo.'],
  draft: ['Ir a rueda', 'En llano, un 32 % menos de potencia a igual velocidad.'],
  fixed: ['Potencia fija', 'Se mantienen los tiempos del recorrido. Las paradas cuentan a 0 W.'],
  descent: ['Bajada a 0 W · min 15–25', 'Se pedalea hasta el minuto 15 y se baja a 0 W hasta el 25. La NP conserva el esfuerzo anterior.'],
  coast: ['Sin pedalear desde la salida', '0 W durante todo el recorrido. El reloj avanza y el trabajo se mantiene.'],
  lost: ['Sin potenciómetro', 'Sin muestras de potencia. El trabajo no se puede comparar.'],
  gap: ['Corte del sensor', 'Entre los minutos 5 y 6 se pierde la señal. El trabajo queda incompleto.']
};
function workPanel(route) {
  const choices = Object.entries(efforts).filter(([id]) => (id !== 'attack' || route.hasEle) && (id !== 'descent' || !(route.timeline?.total<=900000)));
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
    <p data-sim-effort-note></p>` : '<p>Sin potencia prevista. Los avisos siguen los minutos en marcha.</p>';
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

function shell(hasRoute, route, demo, compare) {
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
        ${compare?`<div class="sim-tabs sim-variants" role="group" aria-label="Versión de la pantalla">${buttons('variant',[['current',demo?'Demo Garmin':'Mi código'],['v62','Probar v62']])}</div>`:''}
        <p data-sim-variant-note class="sim-hint" hidden></p>
        <div class="sim-picks" role="group" aria-label="Saltar a una toma de ejemplo" hidden></div>
        ${hasRoute?`<div class="sim-map" role="region" aria-label="Mapa del recorrido simulado"></div>
        <p class="sim-map-note" hidden>Mapa base incompleto. Puedes seguir viendo el trazado.</p>`:''}
        <div class="sim-symbol-key" hidden>${legend()}<p class="sim-hint">Los gramos indican los hidratos de cada toma.</p></div>
        <div class="sim-tabs sim-layouts" role="group" aria-label="Vista del Edge">${buttons('view',[['start','Salida'],['race','Mi pantalla'],['original','Race Original'],['kj','Race kJ'],['climb','Subida'],['map','Mapa Edge']])}</div>
        <p class="sim-compare-note" role="status" hidden></p>
        <div class="sim-progress">
          <div class="sim-times"><span class="sim-now"></span><b class="sim-km"></b><span class="sim-end"></span></div>
          ${hasRoute?`<div class="sim-profile" role="slider" aria-label="Posición en el perfil" tabindex="0" aria-valuemin="0" aria-valuenow="0"><canvas aria-hidden="true"></canvas></div><div class="sim-bounds" aria-hidden="true" hidden><span></span><span></span></div>`:''}
          <input type="range" min="0" max="1" step="1" value="0" aria-label="Instante de la simulación">
        </div>
        <div class="sim-player">
          <button type="button" data-sim-play><span class="sim-play-icon"></span><span class="sim-verb"></span></button>
          <button type="button" data-sim-reset aria-label="Reiniciar" title="Reiniciar">${glyph('M4 10a8 8 0 1 1 1 7M4 4v6h6')}</button>
          <select data-sim-speed aria-label="Velocidad de reproducción">${[10,30,60,120].map(v=>`<option value="${v}" ${v===60?'selected':''}>${v}×</option>`).join('')}</select>
        </div>
        <label class="sim-keyframe"><span>Trayecto</span>
          <select data-sim-signal>
            <option value="ok">En el trayecto</option>
            <option value="off">Desvío</option>
            <option value="lost">Sin GPS</option>
          </select>
        </label>
        ${demo?'<button type="button" data-sim-descent>Probar bajada a 0 W · min 20</button>':''}
        ${hasRoute && (route.work?.samples?.length || route.strategy?.enabled && route.foodCount) ? workPanel(route) : '<div class="sim-work"></div>'}
        ${hasRoute&&route.drinkReminders?.length?'<p class="sim-hint" data-sim-drink></p>':''}
        ${hasRoute?`<label class="sim-keyframe"><span>Ir a un punto</span><select data-sim-stop></select></label>`:''}
        <button type="button" data-sim-turn hidden>Ir al siguiente cruce</button>
        <div class="sim-length"></div>
        ${hasRoute?'<p class="sim-hint" data-sim-eta hidden></p>':''}
        <div class="sim-tabs" role="group" aria-label="Escenario de prueba">${buttons('scene',[[1,'Adelantado'],[0,'En tiempo'],[2,'Retrasado']])}</div>
        <div class="sim-tabs" role="group" aria-label="Aspecto de prueba">${buttons('theme',[['light','Día'],['dark','Noche']])}</div>
        <p class="sim-hint" data-sim-note></p>
        <details class="sim-help"><summary>Cómo probar tu pantalla</summary>
          ${hasRoute && route.work ? '<p>Compara los kJ al mismo kilómetro. La proyección en meta suma lo simulado y el trabajo que falta según el plan. El llano incluye pendientes entre −3 % y 3 %. Sin altimetría, se supone terreno llano.</p><p>Cambiar de esfuerzo o de ritmo reproduce los avisos desde la salida. Puedes saltar a cada aviso para comprobarlo. No se requiere confirmación ni se registra una ingesta.</p>' : ''}
          ${hasRoute?'<p>Toca el perfil o elige un punto para saltar a él. El mapa y el Edge siguen la misma distancia simulada. El mapa base requiere conexión.</p>':''}
          ${hasRoute?'<p>El perfil muestra hasta 20 km al avanzar. La barra de tiempo recorre toda la ruta. Los puntos dinámicos se estiman según el esfuerzo y el tiempo. «Ir a un punto» muestra el kilómetro previsto en el plan.</p>':''}
          <p>«Mi pantalla» reproduce tu configuración y subida automática. Los botones Race Original, Race kJ y Subida permiten comparar los diseños en el mismo instante sin modificar el Garmin. Reproduce o arrastra la barra para visitar cualquier tramo. Al cambiar de escenario, el tiempo en marcha varía un 5 % y las paradas mantienen su duración.</p>
          <p>Los sensores son simulados. Los avisos dinámicos dependen del trabajo o del tiempo en marcha. Los puntos fijos salen del plan. No se graba ninguna actividad ni se cambia la configuración del Garmin.</p>
          <p class="sim-terrain" hidden>Para incluir desnivel y subidas, activa «Incluir desnivel y subidas (TD2)» en Preparar el Garmin, si tu ruta tiene altimetría.</p>
          <p>Selecciona «Desvío» o «Sin GPS» y avanza. La posición y el desfase se estiman con la distancia recorrida. Los avisos por tiempo o kJ siguen activos. Vuelve a «En el trayecto» para simular la recuperación sin reiniciar.</p>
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

export function showRaceSimulator({ owner, demo, preview62=false, previewCode, previewError, name, planCode, displayCode, mode, displayError, stale, route, navigation }) {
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
  const compare=demo||!!previewCode;
  let preview=compare&&preview62, descent=false;
  modal.innerHTML = shell(hasRoute,route,demo,compare);
  document.body.append(modal);
  const get = selector => modal.querySelector(selector);
  const canvas = get('canvas'), range = get('input[type=range]'), msg = get('.sim-msg');
  const energy = get('.sim-energy') ? mountEnergy(get, route) : null;
  const lifecycle = new AbortController();
  const options = {signal:lifecycle.signal};
  let timer=null, last=0, cursor=0, generation=0, field, dark;
  let start=true, map=false, layout='configured', nextTurn, scenario=0, speed=60, routeView=null, frame;
  let etaObservations=[];
  const etaRaw=route?.timeline?.t;
  const etaTimes=etaRaw&&!etaRaw.dw&&route.timeline.dw?.length?Object.assign(Array.from(etaRaw),{dw:route.timeline.dw}):etaRaw;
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
      etaObservations=etaObservations.filter(o=>ms-o.t<=600000);
      const f=valid?arrivalForecast(route.points,etaTimes,state.progress,ms,etaObservations):null;
      etaBox.hidden=!f;
      if(f)etaBox.textContent='Meta simulada '+clock(Math.round(f.eta/1000))+' · intervalo '+clock(Math.round(f.lower/1000))+'–'+clock(Math.round(f.upper/1000))+(f.adapted?' · según tramo observado':' · según plan restante');
    }
    nextTurn=state.nextTurn;
    get('[data-sim-turn]').hidden=nextTurn==null;
    if (second>=field.duration) pause();
    frame=state;
    routeView?.draw(start?0:state.progress, state, start);
    if(demo&&preview){
      const target=field.profileProducts[state.currentFoodIndex];
      mark('data-sim-pick',!start&&target&&Math.abs(target.d-state.progress)<15?target.d:'');
    }
    const drinkBox=get('[data-sim-drink]');
    if(drinkBox){
      const next=route.drinkReminders.find(q=>q.d>=state.progress-50);
      const near=next && Math.abs(next.d-state.progress)<=50;
      const where=near ? (state.estimated?' · punto estimado':' · AQUÍ') :
        next ? ' en '+distance(next.d-state.progress)+(state.estimated?' aprox.':'') : '';
      drinkBox.textContent=next&&!state.finished?'Bebida prevista · '+next.label+where:'Sin más recordatorios de bebida previstos';
    }
    range.max=field.duration;
    range.value=second;
    range.setAttribute('aria-valuetext',clock(second)+' de '+clock(field.duration));
    if (energy) energy.draw(field, state);
    else get('.sim-work').textContent='Trabajo simulado · '+state.workKj+' kJ';
    get('.sim-now').textContent=clock(second);
    get('.sim-end').textContent=clock(field.duration);
    get('.sim-km').textContent=start ? 'Salida' : state.finished ? 'Meta' :
      (state.estimated?'Est. ':state.stopped?'Parada · ':'')+distance(state.progress);
    get('.sim-verb').textContent=timer!==null?'Pausar':second>=field.duration?'Repetir':second?'Continuar':'Reproducir';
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
    get('[data-sim-note]').textContent=!start&&get('[data-sim-signal]').value!=='ok' ?
      'La posición es aproximada. Los giros vuelven al recuperar el trayecto. Los avisos por tiempo o kJ siguen activos.' : map ?
      (demo?'Esquema de demostración. ':navigation?.turns?.length ?
        'Esquema del track con los giros confirmados del FIT. ' :
        'Esquema del track sin giros confirmados en el FIT. ')+
      'El Edge usa su propia cartografía.' :
      energy && (!route.work || get('[data-sim-effort]')?.value==='lost') ? 'Sin señal de potencia. La NP no está disponible.' :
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
  function updateVersion(){
    const products=field.profileProducts||[];
    const showProducts=products.length>0;
    mark('data-sim-variant',preview?'v62':'current');
    get('.sim-symbol-key').hidden=!showProducts;
    const hint=get('[data-sim-variant-note]');
    hint.textContent=demo ? (preview?'Ejemplo web v62 · elige una toma para verla en el Edge.':'Ejemplo original del Garmin con avisos genéricos.') :
      preview?'Vista previa. Para enviarla, activa «Tomas con gramos · v62» en Personalizar.' :
      showProducts?'Tu código incluye las tomas con gramos de la v62.':
      previewError?'Vista v62 no disponible. '+previewError:
      previewCode?'Tu código conserva los avisos genéricos. Prueba la v62 sin guardar cambios.':'';
    hint.hidden=!hint.textContent;
    const picks=get('.sim-picks');
    picks.hidden=!demo||!preview;
    picks.replaceChildren();
    if(picks.hidden)return;
    for(const p of products){
      const b=document.createElement('button');
      b.type='button';
      b.dataset.simPick=p.d;
      b.innerHTML=symbol(p.kind);
      b.append(dose(p));
      b.setAttribute('aria-label',dose(p)+' de hidratos · '+distance(p.d));
      picks.append(b);
    }
  }
  async function load(scene,seekSecond) {
    etaObservations=[];
    pause();
    const id=++generation;
    modal.setAttribute('aria-busy','true');
    const fraction=field ? cursor/field.duration : 0;
    try {
      const {createEdge850,profileWindow}=await import('./lib/edge850-v50.js');
      if (!modal.open || id!==generation) return;
      const activeCode=preview&&previewCode?previewCode:displayCode;
      const next=await createEdge850(canvas,{planCode,displayCode:activeCode,demo,preview62:preview,scenario:scene,speed,dark,navigation,
        route:hasRoute ? route : null, effort:descent?'descent':energy && !route.work ? 'lost' : get('[data-sim-effort]')?.value,
        watts:get('[data-sim-watts]')?.valueAsNumber});
      if (!modal.open || id!==generation) return;
      // Con una ruta real, no saltar de ubicación ni abandonar una parada
      // al comparar escenarios. La demo conserva el porcentaje del reloj.
      if (seekSecond!=null)cursor=Math.min(next.duration,seekSecond);
      else if (routeView && scene===scenario && field.duration===next.duration)cursor=Math.min(cursor,next.duration);
      else if (routeView) {
        const dwell=frame.stopped ? frame.second-field.arrivalAt(frame.progress) : 0;
        cursor=next.arrivalAt(frame.progress)+dwell;
      } else cursor=Math.round(fraction*next.duration);
      field=next;
      updateVersion();
      if(demo)get('[data-sim-descent]').textContent=descent?'Terminar prueba de bajada':'Probar bajada a 0 W · min 20';
      energy?.reset();
      get('[data-sim-view="map"]').hidden=!field.hasMap;
      if (!field.hasMap) map=false;
      scenario=scene;
      dark=next.dark;
      get('.sim-id').textContent=demo?(preview?'DEMO v62':'DEMO'):'TV'+field.id;
      get('.sim-name').textContent=name;
      get('.sim-info').textContent=[demo?'Demostración':mode==='precision'?'Motor 2.0':mode==='slow'?'Plan conservador':'Plan central',
        distance(field.distance),'Objetivo '+clock(field.total)].join(' · ');
      get('.sim-terrain').hidden=demo || !displayCode?.startsWith('TD1');
      msg.hidden=!displayError;
      if (displayError) msg.textContent='Solo se simula el plan TV1, sin perfil ni avisos. '+displayError;
      get('.sim-body').hidden=false;
      if (hasRoute && !routeView) {
        mark('data-sim-pane','edge');
        routeView=mountRoute(get,route,jumpTo,options,profileWindow);
      }
      routeView?.configure(field);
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
    if ('simVariant' in d){
      if(preview===(d.simVariant==='v62'))return;
      preview=d.simVariant==='v62';
      return void load(scenario);
    }
    if ('simPick' in d){
      map=false;layout='original';
      jumpTo(Number(d.simPick));
      modal.scrollTop=0;
      return;
    }
    if ('simDescent' in d){
      descent=!descent;start=false;map=false;layout='original';
      modal.scrollTop=0;
      return void load(scenario,descent?1200:null);
    }
    if ('simPlay' in d) return play();
    if ('simScene' in d) return void load(Number(d.simScene));
    if ('simAlert' in d) {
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
      if(descent){descent=false;return void load(scenario,0);}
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
    if (state.estimated) {
      at('margin').textContent='Posición estimada. La comparación de kJ se reanuda al recuperar el trayecto.';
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
    at('food').textContent = (route.strategy?.selectedMode==='adaptive'?'Adaptativa':mode==='time' ? 'Por tiempo' : 'Por kJ')+(field.deviceFuel ? ' · Edge' : ' · Solo web');
    at('count').textContent = index+'/'+count+' avisos emitidos';
    let message;
    if (finished) message = 'Meta · '+index+' de '+count+' avisos emitidos.';
    else if (now) message = 'Aviso '+index+' de '+count+' · '+reasons[event.reason]+' · Ahora';
    else if (next.reason === 'complete') message = 'Se han emitido todos los avisos.';
    else if (next.reason === 'blocked') message = 'Aviso pendiente hasta reanudar la marcha.';
    else if (next.remainingKj > 1e-8) message = 'Próximo aviso en '+Math.ceil(next.remainingKj)+' kJ o en '+realTime(next.remainingSec)+' como máximo.';
    else message = 'Próximo aviso en '+realTime(next.remainingSec)+
      (next.reason === 'partial' ? ' · Reloj por falta de potencia.' : mode==='kj' ? ' · Intervalo mínimo.' : '.');
    const product=i=>route.meals?.[i]?.label || (field.profileProducts?.[i]?dose(field.profileProducts[i]):'');
    const meal=product(now?index-1:index);
    at('next').textContent = !finished && meal ? message+' · '+meal : message;
    at('alert').disabled = second>=field.duration || index >= count;
    // No reconstruir una lista larga en cada fotograma.
    const key = alerts.map(a=>[a.second,a.d,a.reason].join(':')).join('|');
    if (log.dataset.key === key) return;
    log.dataset.key = key;
    log.replaceChildren(...alerts.map((a,i)=>{
      const item = document.createElement('li');
      item.textContent = clock(a.second)+' · '+distance(a.d)+' · '+reasons[a.reason]+(product(i)?' · '+product(i):'')+' · Aviso emitido';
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
      at('source').textContent = (field.deviceFuel ? 'El código incluye avisos dinámicos.' :
        'Prueba en la web. Tu código no incluye avisos dinámicos.')+' No requiere pulsaciones. Los avisos no acreditan ingestas.';
      food(field, state);
    }
  };
}

// El recorrido procede de la estrategia fijada. No se lee la ubicación del
// móvil y los cambios de Planner no sustituyen la ruta durante la prueba.
function mountRoute(get, route, jumpTo, options, profileWindow) {
  const {points, hasEle} = route, total = points.at(-1).d;
  const box=get('.sim-map'), note=get('.sim-map-note');
  const select=get('[data-sim-stop]'), profile=get('.sim-profile');
  const canvas=profile.querySelector('canvas'), ctx=canvas.getContext('2d');
  const stops=(route.stops || []).filter(p=>p.d>0 && p.d<total&&!/^Agua (por verificar|no disponible)$/i.test(p.name||'')).sort((a,b)=>a.d-b.d);
  const coords=d=>{
    const p=pointAt(points, Math.min(d,total));
    return [p.lat,p.lon];
  };
  const labels={climb:'Cima',water:'Recarga',stop:'Parada'};
  const valid=p=>Number.isFinite(p.d)&&p.d>=0&&p.d<total;
  const meals=(route.meals||[]).filter(valid).map(p=>({...p,kind:p.kind||'food'}));
  const drinks=(route.drinkReminders||[]).filter(valid).map(p=>({...p,kind:'drink'}));
  const planned=[...meals,...drinks].sort((a,b)=>a.d-b.d);
  const stations=stops.filter(p=>p.kind!=='climb');
  const bounds=get('.sim-bounds');
  let products,plannedProducts,extraDrinks;
  const label=p=>p.label||p.name||labels[p.kind]||dose(p);
  function configure(engine){
    products=engine.profileProducts;
    plannedProducts=products.map((p,i)=>{
      const matches=p.d==null?[meals[i]].filter(Boolean):planned.filter(q=>Math.round(q.d)===p.d&&!q.portion);
      const description=matches.length===1&&p.kind===matches[0].kind?matches[0].label:null;
      return {...p,d:p.d??meals[i]?.d,label:description||dose(p),dynamic:p.d==null};
    });
    const positions=new Set(products.map(p=>p.d));
    extraDrinks=drinks.filter(p=>p.portion||!positions.has(Math.round(p.d)));
    const items=products.length?[...plannedProducts,...extraDrinks]:planned;
    const points=[...stops,...items.filter(valid)].sort((a,b)=>a.d-b.d);
    select.replaceChildren(new Option('Elegir punto',''),new Option('Salida','0'));
    for(const point of points){
      select.add(new Option(label(point)+' · '+(point.dynamic?'prev. ':'')+distance(point.d),String(point.d)));
    }
    select.add(new Option('Meta · '+distance(total),String(total)));
    pinKey=null;
  }
  select.addEventListener('change',()=>{
    if (!select.value) return;
    jumpTo(Number(select.value));
    select.value='';
  }, options);

  let map, marker, pinLayer, pinKey, progress=0, upcoming=[];
  const posColor='#1356bf', ink='#0b111e';
  // La proyección de la próxima toma procede del mismo fotograma del Edge.
  // Los saltos del selector siguen disponibles aunque se agrupe un símbolo.
  function nextPoints(state,atStart){
    const visible=p=>p.d>=Math.floor(progress)&&p.d<=Math.min(progress+20000,total);
    const pins=[];
    const i=state.currentFoodIndex, d=state.nextFoodDistance;
    const current=i==null?null:plannedProducts[i];
    if(current&&d!=null&&visible({d}))pins.push({...current,d:Math.max(d,progress)});
    if(!products.length){
      const meal=meals.find(visible);
      if(meal)pins.push(meal);
    }
    const nextDrink=extraDrinks.find(visible);
    if(nextDrink&&!pins.some(q=>q.kind==='drink'&&Math.abs(q.d-nextDrink.d)<=50))pins.push(nextDrink);
    // Al llegar, el icono se retira. Una fuente prevista es una parada.
    for(const p of stations.filter(visible).slice(0,2))pins.push({...p,kind:'stop',name:label(p)});
    return !atStart&&state.finished?[]:pins;
  }
  function mapPins(){
    if(!pinLayer)return;
    const key=JSON.stringify([map.getZoom(),...upcoming.map(p=>[p.d,p.kind,label(p)])]);
    if(key===pinKey)return;
    pinKey=key;
    pinLayer.clearLayers();
    const seen=[];
    for(const p of upcoming){
      const latlng=coords(p.d),pos=map.latLngToLayerPoint(latlng);
      if(seen.some(q=>q.distanceTo(pos)<26))continue;
      seen.push(pos);
      const tip=document.createElement('span');
      tip.textContent=label(p)+' · '+(p.dynamic?'aprox. ':'')+distance(p.d);
      const icon=window.L.divIcon({className:'sim-map-pin sim-map-'+p.kind,iconSize:[24,24],html:symbol(p.kind)});
      window.L.marker(latlng,{icon,title:tip.textContent,alt:tip.textContent,bubblingMouseEvents:false})
        .bindTooltip(tip).on('click',()=>jumpTo(p.d)).addTo(pinLayer);
    }
  }
  // El mapa móvil se monta al abrir su pestaña para evitar pedir teselas
  // mientras el usuario está mirando únicamente el campo del Edge.
  function sizeMap() {
    if (!box.clientWidth) return;
    if (map) { map.invalidateSize({pan:false}); positionMap(); return; }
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
    pinLayer=L.layerGroup().addTo(map);
    map.on('zoomend',mapPins);
    mapPins();
    marker=L.circleMarker(coords(progress),{radius:8,color:'#fff',weight:3,fillColor:posColor,fillOpacity:1,interactive:false}).addTo(map);
    map.panInside(marker.getLatLng(),{padding:[20,20],animate:false});
  }

  function positionMap(){
    if(!marker||!box.clientWidth)return;
    marker.setLatLng(coords(progress));
    map.panInside(marker.getLatLng(),{padding:[20,20],animate:false});
    mapPins();
  }

  // Medir por píxel evita volver a recorrer un GPX completo en cada fotograma.
  // La ventana del perfil usa las mismas distancias absolutas que el Edge.
  const pathCache=new Map(Object.entries(pins).map(([k,p])=>[k,new Path2D(p[2])]));
  const track=hasEle?points.map(p=>({...p,es:p.es??p.ele})):null;
  const elevation=track?.some(p=>Number.isFinite(p.es));
  let windowD={start:0,end:total}, dragWindow=null, scale=1, w=0, h=0;
  function paintProfile(){
    if(!w||!h)return;
    const {start,end}=windowD;
    const xAt=d=>(d-start)*w/(end-start);
    ctx.setTransform(scale,0,0,scale,0,0);
    ctx.clearRect(0,0,w,h);
    bounds.hidden=total<=20000;
    bounds.firstElementChild.textContent=distance(start);
    bounds.lastElementChild.textContent=distance(end);
    if(elevation){
      const heights=[];
      let low=Infinity,high=-Infinity;
      for(let x=0;x<=w;x++){
        const e=pointAt(track,start+(end-start)*x/w).es;
        const height=Number.isFinite(e)?e:heights.at(-1)??0;
        heights.push(height);low=Math.min(low,height);high=Math.max(high,height);
      }
      ctx.beginPath();
      heights.forEach((v,x)=>ctx.lineTo(x,h-2-(v-low)/Math.max(1,high-low)*(h-27)));
      ctx.strokeStyle=ink;ctx.lineWidth=1.5;ctx.stroke();
      ctx.lineTo(w,h);ctx.lineTo(0,h);ctx.closePath();
      ctx.fillStyle='#ddf584';ctx.fill();
    }else{
      ctx.fillStyle='#4b5870';ctx.font='13px Inter, sans-serif';
      ctx.fillText('Ruta sin altimetría',8,h-7);
    }
    ctx.fillStyle=posColor;
    ctx.fillRect(Math.max(0,Math.min(w-2,xAt(progress)-1)),0,2,h);
    const placed=[];
    for(const p of upcoming){
      if(p.d<start||p.d>end)continue;
      const x=xAt(p.d);
      let best=null,delta=Infinity;
      for(let at=11;at<=w-10;at+=20){
        if(!placed.includes(at)&&Math.abs(at-x)<delta){best=at;delta=Math.abs(at-x);}
      }
      if(best==null)continue;
      placed.push(best);
      ctx.strokeStyle=ink;ctx.lineWidth=1.2;
      ctx.beginPath();ctx.moveTo(best,16);ctx.lineTo(x,23);ctx.stroke();
      ctx.save();ctx.translate(best,10);ctx.beginPath();
      ctx.arc(0,0,8.5,0,Math.PI*2);ctx.fillStyle=(pins[p.kind]||pins.mixed)[1];ctx.fill();ctx.stroke();
      ctx.fillStyle=ink;ctx.fill(pathCache.get(p.kind)||pathCache.get('mixed'),'evenodd');ctx.restore();
    }
  }
  function sizeProfile(){
    w=canvas.clientWidth;h=canvas.clientHeight;
    scale=Math.min(2,window.devicePixelRatio || 1);
    canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
    paintProfile();
  }
  function draw(d,state,atStart){
    progress=Math.min(total,Math.max(0,d));
    windowD=dragWindow||profileWindow(total,progress,atStart||state.finished);
    upcoming=nextPoints(state,atStart);
    profile.setAttribute('aria-valuenow',String(Math.round(progress)));
    profile.setAttribute('aria-valuetext',distance(progress));
    const marks=upcoming.map(p=>label(p)+' · '+distance(p.d)).join(', ');
    profile.setAttribute('aria-description',marks||'Sin puntos próximos');
    paintProfile();
    positionMap();
  }
  profile.setAttribute('aria-valuemax',String(Math.round(total)));
  const seek=e=>{
    const {left,width}=profile.getBoundingClientRect();
    const {start,end}=dragWindow||windowD;
    jumpTo(start+Math.max(0,Math.min(1,(e.clientX-left)/width))*(end-start));
  };
  profile.addEventListener('pointerdown',e=>{
    if (e.button!==0) return;
    profile.setPointerCapture(e.pointerId);
    dragWindow=windowD;
    seek(e);
  },options);
  profile.addEventListener('pointermove',e=>{ if (profile.hasPointerCapture(e.pointerId)) seek(e); },options);
  profile.addEventListener('lostpointercapture',()=>{
    dragWindow=null;windowD=profileWindow(total,progress,progress===0);
    paintProfile();
  },options);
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
  return {draw,configure,destroy(){observer.disconnect();map?.remove();}};
}
