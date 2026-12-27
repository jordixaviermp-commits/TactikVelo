// Interfaz compartida por Planner, Mis rutas y Race Display. Las cadenas del
// plan se insertan como texto, nunca como HTML ni como instrucciones de giro.
import {arrivalClocks} from './logic.js';
import {pointAt} from './lib/track.js';
const decimal = new Intl.NumberFormat('es-ES',{minimumFractionDigits:1,maximumFractionDigits:1});
export const numberKm = d=>decimal.format(d/1000);
export const km = d=>numberKm(d)+' km';
export const gap = d=>d<1?'Aquí':d<1000?Math.max(1,Math.round(d))+' m':km(d);
const shapes={
  close:'M5 5l14 14m0-14L5 19',gps:'M3 11 21 3l-8 18-2-8Z',
  locate:'M12 1v4m0 14v4M1 12h4m14 0h4M4 12a8 8 0 1 0 16 0 8 8 0 0 0-16 0M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
  options:'M3 7h3m5 0h10M3 17h10m5 0h3M6 7a2.5 2.5 0 1 0 5 0 2.5 2.5 0 0 0-5 0M13 17a2.5 2.5 0 1 0 5 0 2.5 2.5 0 0 0-5 0',
  fit:'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5',
  list:'M4 6h1m4 0h11M4 12h1m4 0h11M4 18h1m4 0h11',
  food:'m11 2 10 5-8 15-10-5ZM9 6l10 5M5 13l10 5M14 9l-4 3 3 1-3 3',
  drink:'M12 2C10 6 5 10 5 14a7 7 0 0 0 14 0c0-4-5-8-7-12ZM8 14q0 3 3 4',
  water:'M9 2h6v4H9zM9 6 6 10v10h12V10l-3-4M7 12h10M7 17h10',
  stop:'M5 22V4c6-5 9 4 15 0v10c-6 4-9-5-15 0',start:'M6 3l14 9-14 9Z',
  finish:'M4 22V3h16v12H4M12 3v12M4 9h16M8 3v6m8 0v6',
  left:'M18 21v-9q0-5-5-5H4m5-5L4 7l5 5',right:'M6 21v-9q0-5 5-5h9m-5-5 5 5-5 5',straight:'M12 21V3m-7 7 7-7 7 7',
  history:'M3 4v6h6M3 10a9 9 0 1 1 1 6m8-9v5l3 2',
  climb:'M1 20 10 5l5 9 3-5 5 11Z',up:'M5 16l7-7 7 7',back:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',minus:'M5 12h14',plus:'M5 12h14M12 5v14'
};
export const icon=k=>'<svg class="ic" aria-hidden="true" viewBox="0 0 24 24"><path d="'+shapes[k]+'"/></svg>';
export const badge=k=>'<span class="rm-badge rm-'+k+'">'+icon(k)+'</span>';
const control=(key,label,glyph)=>'<button type="button" class="tv-action" data-rm-'+key+' aria-label="'+label+'" title="'+label+'">'+icon(glyph)+'</button>';
export function makeView(route,canMap,canDownload){
  const el=document.createElement('dialog');
  el.id='race-mobile';el.className='tv-ui';el.setAttribute('aria-labelledby','rm-title');
  el.innerHTML=`
    <header class="rm-top">
      <img alt="" src="icons/mark.svg" width="32" height="32">
      <div><small>En ruta</small><h2 class="tv-title" id="rm-title"></h2></div>
      <button class="tv-action is-primary" data-rm-gps aria-pressed="false">${icon('gps')}<span>Iniciar GPS</span></button>
      <button type="button" class="tv-action" data-rm-back aria-label="Volver" title="Volver">${icon('close')}${icon('back')}<span>Salir</span></button>
    </header>
    <div class="rm-tabs" role="group" aria-label="Modo de En ruta">
      <button class="tv-action is-navy" data-rm-mode="consult" aria-pressed="true">${icon('list')}Consulta</button>
      <button class="tv-action" data-rm-mode="nav" aria-pressed="false">${icon('locate')}Mapa</button>
      ${control('options','Ajustes de En ruta','options')}
    </div>
    <div class="rm-plan-clock" hidden></div>
    <div class="rm-grid">
      <section class="rm-view" aria-label="Recorrido y perfil">
        <div class="rm-mapbox">
          <div class="rm-map" aria-label="Mapa del recorrido"></div>
          <div class="rm-guidance">
            <div class="rm-status" role="status">Vista previa · GPS apagado</div>
            <button type="button" class="rm-resolve tv-action" hidden>Elegir kilómetro</button>
            <div class="rm-cue" hidden></div>
            <div class="rm-meal" role="status" hidden></div>
          </div>
          <div class="rm-map-tools">
            ${control('fit','Ver toda la ruta','fit')}
            <button type="button" class="tv-action rm-compass" data-rm-north aria-label="Orientación del mapa">N</button>
            ${control('locate','Volver a mi posición','locate')}
          </div>
          <div class="rm-mapnote"><span class="rm-offline" hidden></span><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a></div>
          <button type="button" class="rm-peek" hidden><span></span>${icon('close')}</button>
        </div>
        <div class="rm-metrics">
          <div><span class="rm-km-label">Km actual</span><strong class="rm-km"></strong></div>
          <div><span>Hasta meta</span><strong class="rm-left"></strong></div>
          <div><span>D+ restante</span><strong class="rm-gain"></strong></div>
        </div>
        <div class="rm-profile"><div class="rm-elevation"></div>
         <input type="range" min="0" step="any" value="0" aria-label="Explorar la ruta por distancia">
        </div>
        <div class="rm-read"><strong></strong><span></span><b></b></div>
        <div class="rm-upcoming">
          ${[['food','Comida'],['drink','Bebida'],['stop','Parada']].map(([k,label])=>`<button data-next="${k}"><span>${icon(k)}${label}</span><b></b><small></small></button>`).join('')}
        </div>
        <button data-rm-sheet class="rm-handle" aria-expanded="false">${icon('up')}Chuleta de ruta</button>
      </section>
      <section class="rm-sheet" aria-label="Chuleta de ruta">
        <div class="rm-sheet-top">
          <h3 class="tv-section">Chuleta de ruta</h3>
          <select aria-label="Filtrar puntos del plan"><option value="all">Todos</option><option value="intake">Tomas</option><option value="stop">Paradas</option></select>
          ${control('expand','Ampliar chuleta','fit')}
        </div>
        <div class="rm-head"><span>Km</span><span>Punto del plan</span><span>Faltan</span></div>
        <div class="rm-scroll" tabindex="0" aria-label="Puntos anteriores y próximos"><div class="rm-rows"></div></div>
        <div class="rm-bottom">
          <button data-rm-history>${icon('history')}<span>Anteriores</span></button>
          <button data-rm-now>${icon('locate')}Volver a mi km</button>
        </div>
      </section>
    </div>
    <section class="rm-settings" aria-label="Ajustes y datos del recorrido" hidden>
      <h3 class="tv-section">Mapa y seguimiento</h3>
      <div class="rm-select" role="group" aria-label="Vista del mapa">
        <button class="tv-action is-navy" data-rm-layer="track" aria-pressed="true">Recorrido</button>
        <button class="tv-action" data-rm-layer="surface" aria-pressed="false">Pistas y senderos</button>
      </div>
      <div class="rm-legend" hidden></div>
      <label><input type="checkbox" data-rm-local>Usar solo el mapa local</label>
      <p class="tv-meta">Con el mapa en línea, OpenStreetMap recibe solicitudes de la zona visible. El mapa local muestra el track y los caminos guardados.</p>
      <label><input type="checkbox" checked data-rm-points>Puntos del plan en el mapa y el perfil</label>
      <label><input type="checkbox" checked data-rm-heading>Orientar según la marcha al navegar</label>
      <label><input type="checkbox" checked data-rm-zoom>Zoom automático al navegar</label>
      <label><input type="checkbox" checked data-rm-audio>Avisos sonoros de desvío, giros y tomas</label>
      <label><input type="checkbox" checked data-rm-wake>Mantener pantalla encendida al navegar</label>
      <p class="tv-meta rm-device"></p>
      <p class="tv-meta">El seguimiento funciona con la pantalla visible. Tu posición se usa en el móvil y no se graba. Si ocultas la app, el GPS se pausa hasta que vuelvas.</p>
      <h3 class="tv-section">Posición en el recorrido</h3>
      <div class="rm-manual"><input type="text" inputmode="decimal" aria-label="Kilómetro de referencia" placeholder="Km aproximado"><button class="tv-action" data-rm-set>Usar km</button></div>
      <p class="tv-meta rm-manual-note">Si la ruta pasa dos veces por el mismo sitio, indica el kilómetro aproximado para elegir el tramo.</p>
      <p class="rm-fix"></p><button class="tv-action" data-rm-copy hidden>Copiar coordenadas</button>
      <h3 class="tv-section">Sin datos móviles</h3>
      <p class="tv-meta rm-paths"></p>
      ${canDownload?'<button class="tv-action" data-rm-download>Preparar caminos sin conexión</button><p class="tv-meta">Se consulta el entorno del track en OpenStreetMap. No se envía la posición GPS.</p>':''}
      <h3 class="tv-section">Estrategia de la etapa</h3>
      <p class="rm-arrival" hidden></p>
      <div class="rm-work">
        <b></b><small></small><progress aria-label="Trabajo previsto completado"></progress>
        <span></span><small class="rm-protection" hidden></small>
      </div>
      <p class="tv-meta">Horas y kJ previstos según el plan. Tachar un punto solo significa que has pasado su kilómetro. Puedes marcar las tomas manualmente durante esta sesión.</p>
      <div class="rm-climbs"></div>
      ${canMap?'<button class="tv-action" data-rm-planner>Ver capas del Planner</button>':''}
      <button class="tv-action is-navy" data-rm-done>Volver a la ruta</button>
    </section>`;
  el.querySelector('h2').textContent=route.name||'En ruta';
  const arrival=arrivalClocks(route.start,route.timeline?.total,route.timeline?.marginTotal);
  if(arrival.at){
    const row=el.querySelector('.rm-plan-clock');
    row.textContent='Llegada prevista '+arrival.at+(arrival.margin?' · Con margen '+arrival.margin:'');
    row.hidden=false;
  }
  return el;
}

// Ventana deslizante de 14 km. Antes de activar el GPS se puede explorar todo el perfil.
export function drawProfile(box,points,hasEle,events,d,live,selected){
  const total=points.at(-1).d,span=live?Math.min(total,14000):total;
  const from=Math.min(total-span,Math.max(0,d-.24*span)),end=from+span;
  const width=Math.max(270,box.clientWidth||360);
  const x=v=>15+(width-30)*(v-from)/span;
  const sample=Array.from({length:161},(_,i)=>hasEle?pointAt(points,from+i*span/160).es:0);
  const lo=Math.min(...sample),high=Math.max(1,Math.max(...sample)-lo);
  const y=h=>hasEle?57-27*(h-lo)/high:53;
  const line=sample.map((h,i)=>x(from+span*i/160).toFixed(1)+','+y(h).toFixed(1)).join(' ');
  const last=[-100,-100];
  const marks=[];
  for(const p of events){
    if(p.d<Math.max(from,d-1)||p.d>end||p.kind==='start')continue;
    const px=x(p.d);
    const lane=px-last[0]>=22?0:1;
    const py=y(hasEle?pointAt(points,p.d).es:0),cy=lane?11:34;
    if(px-last[lane]<22){
      marks.push(`<circle class="rm-${p.kind}" cx="${px}" cy="${py}" r="3" fill="var(--pin)"/>`);
      continue;
    }
    last[lane]=px;
    marks.push(`<g transform="translate(${px} ${cy})" class="rm-${p.kind}"><path stroke="var(--pin)" stroke-width="1.5" d="M0 0V${py-cy}"/><circle r="10" fill="var(--pin)"/><path transform="translate(-7 -7) scale(.58)" stroke="var(--glyph)" fill="none" stroke-width="2.5" stroke-linejoin="round" d="${shapes[p.kind]}"/></g>`);
  }
  const ticks=width<450?4:6;
  const axis=Array.from({length:ticks+1},(_,i)=>{
    const v=from+span*i/ticks;
    return '<text x="'+x(v)+'" text-anchor="'+(i===0?'start':i===ticks?'end':'middle')+'" y="76">'+numberKm(v)+'</text>';
  }).join('');
  const px=x(d),py=y(hasEle?pointAt(points,d).es:0);
  const hint=Number.isFinite(selected)&&selected>=from&&selected<=end?'<path stroke="var(--navy)" stroke-dasharray="3 3" d="M'+x(selected)+' 2V61"/>':'';
  box.innerHTML=`<svg viewBox="0 0 ${width} 79" preserveAspectRatio="none" aria-hidden="true">
    <defs><clipPath id="rm-covered"><rect width="${px}" height="63"/></clipPath></defs>
    <polygon points="15,61 ${line} ${width-15},61" fill="var(--rm-hill)" stroke="var(--tick)" stroke-width="1.3"/>
    <polygon clip-path="url(#rm-covered)" points="15,61 ${line} ${width-15},61" fill="var(--line)" stroke="var(--muted)" stroke-width="1.3"/>
    ${axis}${hint}<path d="M${px} 4V61" stroke="var(--k-lluvia)" stroke-width="2"/>
    <circle cx="${px}" cy="${py}" r="5" fill="var(--k-lluvia)" stroke="white" stroke-width="2"/>
    ${marks.join('')}</svg>`;
  return {from,span};
}

export function makeSheet(modal,events,onSelect,planned=()=> ''){
  const find=s=>modal.querySelector(s),scroll=find('.rm-scroll'),list=find('.rm-rows');
  const select=find('.rm-sheet select'),history=find('[data-rm-history]'),taken=new Set();
  let selected=null,visible=[],position=0,follow=true,anchor=null;
  const intake=p=>p.kind==='food'||p.kind==='drink';
  const detail=document.createElement('div');detail.className='rm-detail';
  const rows=new Map(events.map(p=>{
    const row=document.createElement('button');
    row.className='rm-point rm-'+p.kind;
    row.dataset.rmRow=p.id;
    row.innerHTML='<span class="rm-number"></span><span class="rm-label">'+badge(p.kind)+'<span><small>Siguiente</small><b></b></span></span><strong></strong>';
    row.firstChild.textContent=numberKm(p.d);
    row.querySelector('b').textContent=p.label;
    const at=intake(p)&&planned(p.d);
    if(at){
      const time=document.createElement('span');
      time.className='rm-water-note';
      time.textContent='Plan '+at;
      row.querySelector('b').after(time);
    }
    if(p.refill&&!p.pickup){
      const water=document.createElement('span');
      water.className='rm-water-note';
      water.textContent=p.confirmed?'Recarga confirmada':'Agua sin verificar';
      row.querySelector('b').after(water);
    }
    row.onclick=()=>choose(selected===p?null:p);
    return [p,row];
  }));
  function showInfo(){
    detail.remove();
    if(!selected)return;
    const p=selected;
    detail.replaceChildren();
    const text=document.createElement('span');
    text.textContent=[p.detail,intake(p)&&!taken.has(p.id)?'Toma prevista, sin confirmar.':'',p.d<position-1?'Hace '+gap(position-p.d):''].filter(Boolean).join(' · ');
    detail.append(text);
    function action(label,fn){
      const b=document.createElement('button');b.textContent=label;b.className='tv-action';b.onclick=fn;detail.append(b);
    }
    if(intake(p)&&p.d<=position+1)action(taken.has(p.id)?'Deshacer toma':'Marcar toma',()=>{
      if(taken.has(p.id))taken.delete(p.id);else taken.add(p.id);
      update(position);showInfo();
    });
    action('Ver en mapa',()=>onSelect(p,true));
    rows.get(p).after(detail);
  }
  function choose(p,notify=true){
    if(selected)rows.get(selected).setAttribute('aria-expanded','false');
    selected=p;
    if(p){
      if(!visible.includes(p)){select.value='all';filter();}
      follow=false;rows.get(p).setAttribute('aria-expanded','true');
    }else follow=true;
    if(notify)onSelect(p);
    showInfo();align();
  }
  function filter(){
    visible=events.filter(p=>select.value==='all'||(select.value==='intake'?intake(p):['stop','water','finish'].includes(p.kind)));
    list.replaceChildren(...visible.map(p=>rows.get(p)));
    if(!visible.length){
      const empty=document.createElement('p');empty.className='rm-empty';empty.textContent='Sin tomas previstas en esta estrategia.';list.append(empty);
    }
    anchor=null;update(position);
  }
  function align(){
    if(!scroll.clientHeight||!visible.length)return;
    const i=visible.indexOf(selected||anchor);
    const target=selected?i:i===-1?visible.length-1:Math.max(0,i-(scroll.clientHeight>=211?2:1));
    const el=rows.get(visible[Math.max(0,target)]);
    if(el)scroll.scrollTop=el.getBoundingClientRect().top-list.getBoundingClientRect().top;
  }
  function update(d){
    position=d;
    const next=visible.find(p=>p.d>=d-1&&p.kind!=='start');
    let count=0;
    for(const p of visible){
      const row=rows.get(p),past=p.d<d-1;
      if(past)count++;
      row.classList.toggle('is-past',past);row.classList.toggle('is-next',p===next);
      const value=taken.has(p.id)?(p.kind==='drink'?'Tomada':'Tomado'):past?'Pasado':gap(p.d-d);
      if(row.lastChild.textContent!==value)row.lastChild.textContent=value;
    }
    history.disabled=!count;history.querySelector('span').textContent='Anteriores ('+count+')';
    if(anchor!==next){anchor=next;if(follow)align();else if(selected)showInfo()}
  }
  select.onchange=()=>{choose(null);filter();align()};
  history.onclick=()=>{choose(null);follow=false;scroll.scrollTop=0};
  for(const type of ['touchstart','wheel','pointerdown','keydown'])scroll.addEventListener(type,()=>{follow=false},{passive:true});
  filter();
  return {choose,update,align,reset:()=>choose(null,false)};
}
