// Rutómetro: copia de la pantalla Consulta de En ruta, con el plan editable y sin GPS.
// En ruta no depende de este archivo: es la pantalla de respaldo durante la marcha y se mantiene aparte.
import {pointAt} from './lib/track.js';
import {icon as shared,numberKm,km,gap} from './en-ruta-view.js';
const added={
  share:'M12 15V3M8 7l4-4 4 4M5 11v10h14V11',
  edit:'M4 20l1-5L16 4l4 4L9 19ZM13 7l4 4',
  wind:'M3 8h10a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h7a2.5 2.5 0 1 1-2.5 2.5',
  map:'M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2ZM9 4v14M15 6v14',
  wall:'M2 20h20V4Z',layers:'m12 3 9 5-9 5-9-5ZM3 12l9 5 9-5M3 16l9 5 9-5',surf:'M8 3 4 21M16 3l4 18M12 4v3M12 11v3M12 18v3',undo:'M9 5 4 10l5 5M4 10h10a5 5 0 0 1 0 10h-3',
  // Pantallas de detalle: agua, esfuerzo, gráfica y acciones de fila.
  bottle:'M10 2h4v3h-4zM8 9q0-4 4-4t4 4v13H8zM8 13h8',salt:'M8 8h8l2 13H6ZM8 8a4 4 0 0 1 8 0M10 5v.1M14 5v.1M12 12v5',bag:'M5 8h14l1 13H4ZM9 8a3 3 0 0 1 6 0',trash:'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5',
  mark:'M12 21c5-6 7-9 7-12a7 7 0 1 0-14 0c0 3 2 6 7 12ZM12 8v3',km:'M5 21V4M5 5h12l-3 4 3 4H5',wide:'M2 12h20M6 8l-4 4 4 4M18 8l4 4-4 4',zoom:'M10 4a6 6 0 1 0 0 12a6 6 0 1 0 0-12M15 15l6 6M10 7v6M7 10h6',clock:'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 7v5l3 3',
  flat:'M2 16h20M5 11h9',down:'M2 5v15h20Z',tired:'M3 8h15v9H3zM21 11v3M6 11v3',bolt:'M13 2 5 14h6l-1 8 9-13h-6Z',speed:'M4 18a9 9 0 1 1 16 0M12 14l4-5',move:'M12 3v18M7 8l5-5 5 5M7 16l5 5 5-5',dry:'M12 2C10 6 5 10 5 14a7 7 0 0 0 14 0c0-4-5-8-7-12ZM4 3l16 18',
  // Tiempo y avisos
  sun:'M12 7a5 5 0 1 0 0 10a5 5 0 1 0 0-10M12 1v3M12 20v3M1 12h3M20 12h3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1',cold:'M12 2v20M3.3 7l17.4 10M20.7 7 3.3 17M9 3l3 3 3-3M9 21l3-3 3 3',rain:'M7 14a4 4 0 1 1 1-7.9A5 5 0 0 1 18 8a3.5 3.5 0 0 1-1 6M8 17l-1.5 4M13 17l-1.5 4M18 17l-1.5 4',moon:'M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5Z',temp:'M9.5 14V5a2.5 2.5 0 0 1 5 0v9a4.5 4.5 0 1 1-5 0M12 9v8',shirt:'M8 3 2 7l3 5 2-1v10h10V11l2 1 3-5-6-4q-4 4-8 0Z',alert:'M12 3 1.5 21h21ZM12 9v6M12 18v.1',data:'M7 17a4 4 0 0 1 0-8 5 5 0 0 1 9.6 1.2A3.4 3.4 0 0 1 17 17M12 11v9M9 17l3 3 3-3',bell:'M18 9a6 6 0 0 0-12 0c0 7-3 8-3 8h18s-3-1-3-8M10 21h4',check:'M4 12.5l5.5 5.5L20 6.5',next:'M9 5l7 7-7 7',flow:'M2 7h9M2 12h14M2 17h7M13 7h6M18 12h4M12 17h8'
};
const POINTS=['mark','left','clock','dry'];
export const icon=k=>Object.hasOwn(added,k)?'<svg class="ic" aria-hidden="true" viewBox="0 0 24 24"><path d="'+added[k]+'"/></svg>':shared(k);
const pathOf=k=>/ d="([^"]+)"/.exec(icon(k))[1];
const badge=k=>'<span class="rm-badge rm-'+k+'">'+icon(k)+'</span>';
const control=(key,label,glyph)=>'<button type="button" class="tv-action" data-rm-'+key+' aria-label="'+label+'" title="'+label+'">'+icon(glyph)+'</button>';
const layers=[['wind','Viento'],['surface','Firme'],['grade','Pendiente']],places=[['water','Fuentes'],['service','Servicios']];
const links=[['pace','Ritmo de toda la ruta'],['f-bidones','Bidones y agua'],['!llevar','Garmin y compartir']];
export function makeView(route){
  const el=document.createElement('dialog');
  // El mismo identificador que En ruta: comparten hoja de estilos y nunca están abiertas a la vez.
  el.id='race-mobile';el.className='tv-ui';el.dataset.book='';el.dataset.mode='consult';el.setAttribute('aria-labelledby','rm-title');
  el.innerHTML=`
    <header class="rm-top">
      <img alt="" src="icons/mark.svg" width="32" height="32">
      <div><h2 class="tv-title" id="rm-title">Rutómetro</h2><small></small></div>
      ${control('options','Más opciones del rutómetro','options')}
      <button type="button" class="tv-action" data-rm-back aria-label="Volver" title="Volver">${icon('close')}${icon('back')}<span>Atrás</span></button>
    </header>
    <div class="rm-grid">
      <section class="rm-view" aria-label="Recorrido y perfil">
        <div class="rm-mapbox">
          <div class="rm-map" aria-label="Mapa del recorrido"></div>
          <div class="rm-guidance">
            <div class="rm-status" role="status"></div>
          </div>
          <div class="rm-map-tools">
            ${control('fit','Ampliar mapa','fit')}
            ${control('layers','Ajustes del mapa','layers')}
          </div>
          <div class="rm-layers" role="group" aria-label="Ajustes del mapa" hidden>
            ${layers.map(([k,label])=>`<button type="button" data-rm-layer="${k}" aria-pressed="false">${label}</button>`).join('')}
            <div class="rm-layer-info"></div>
            ${places.map(([k,label])=>`<button type="button" data-rm-poi="${k}" aria-pressed="false">${label}</button>`).join('')}
          </div>
          <div class="rm-mapnote"><span class="rm-offline" hidden></span><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a></div>
          <div class="rm-foot">
            <button type="button" class="rm-peek" hidden><span></span>${icon('close')}</button>
            <div class="rm-legend" aria-label="Leyenda del mapa"></div>
          </div>
        </div>
        <div class="rm-metrics rm-glance">
          <div><span>Llegada</span><strong class="rm-eta"></strong><small></small></div>
          ${[['wall','Muros'],['wind','Viento de cara']].map(([k,label])=>`<button type="button" data-rm-show="${k}" aria-pressed="false"><span>${icon(k)}${label}</span><strong></strong><small></small></button>`).join('')}
        </div>
        <div class="rm-profile"><div class="rm-elevation"></div>
         <input type="range" min="0" step="any" value="0" aria-label="Explorar la ruta por distancia">
        </div>
        <div class="rm-read"><strong></strong><span></span><b></b><em></em></div>
      </section>
      <section class="rm-sheet" aria-label="Chuleta de ruta">
        <div class="rm-sheet-top">
          <h3 class="tv-section">Chuleta de ruta</h3>
          <select aria-label="Filtrar puntos del plan"><option value="all">Todos</option><option value="intake">Tomas</option><option value="stop">Paradas</option><option value="climb">Subidas</option><option value="wall">Muros</option><option value="surf">Firme</option><option value="wind">Viento de cara</option><option value="point">Objetivos y puntos</option><option value="km">Cada kilómetro</option></select>
          ${control('expand','Ampliar chuleta','fit')}
        </div>
        <div class="rm-head"><span>Km</span><span>Punto del plan</span><span>Hora</span></div>
        <div class="rm-scroll" tabindex="0" aria-label="Puntos del plan"><div class="rm-rows"></div></div>
        <div class="rm-bottom">
          <button type="button" data-rm-add>${icon('plus')}<span></span></button>
        </div>
      </section>
      <section class="rm-here" aria-label="Punto elegido en el mapa" hidden></section>
    </div>
    <section class="rm-settings" aria-label="Opciones del rutómetro" hidden>
      <h3 class="tv-section">Plan de la ruta</h3>
      <button type="button" class="tv-action" data-rm-undo disabled>${icon('undo')}Deshacer el último cambio</button>
      ${links.map(([k,label])=>`<button type="button" class="tv-action" data-rm-link="${k}">${label}</button>`).join('')}
      <h3 class="tv-section">Mapa</h3>
      <label><input type="checkbox" data-rm-local>Usar solo el mapa local</label>
      <p class="tv-meta">Con el mapa en línea, OpenStreetMap recibe solicitudes de la zona visible.</p>
      <label><input type="checkbox" checked data-rm-points>Puntos del plan en el mapa y el perfil</label>
      <button type="button" class="tv-action is-navy" data-rm-done>Volver al rutómetro</button>
    </section>`;
  el.querySelector('.rm-top small').textContent=route.name||'';
  return el;
}

export function drawProfile(box,points,hasEle,events,d,selected,{cells=[],walls=[],stretch=null}={}){
  const total=points.at(-1).d,span=total;
  const from=0,end=total;
  const width=Math.max(270,box.clientWidth||360);
  const x=v=>15+(width-30)*(v-from)/span;
  const sample=Array.from({length:161},(_,i)=>hasEle?pointAt(points,from+i*span/160).es:0);
  const lo=Math.min(...sample),high=Math.max(1,Math.max(...sample)-lo);
  const y=h=>hasEle?57-27*(h-lo)/high:53;
  const line=sample.map((h,i)=>x(from+span*i/160).toFixed(1)+','+y(h).toFixed(1)).join(' ');
  let last=-100;
  const marks=[];
  for(const p of events){
    if(p.d<Math.max(from,d-1)||p.d>end||p.kind==='start')continue;
    const px=x(p.d);
    if(px-last<24)continue;
    last=px;
    const py=y(hasEle?pointAt(points,p.d).es:0),cy=Math.max(11,py-16);
    marks.push(`<g transform="translate(${px} ${cy})" class="rm-${p.kind}"><path stroke="var(--pin)" stroke-width="1.5" d="M0 9V${py-cy}"/><circle r="10" fill="var(--pin)"/><path transform="translate(-7 -7) scale(.58)" stroke="var(--glyph)" fill="none" stroke-width="2.5" stroke-linejoin="round" d="${pathOf(p.kind)}"/></g>`);
  }
  const ticks=width<450?4:6;
  const axis=Array.from({length:ticks+1},(_,i)=>{
    const v=from+span*i/ticks;
    return '<text x="'+x(v)+'" text-anchor="'+(i===0?'start':i===ticks?'end':'middle')+'" y="76">'+numberKm(v)+'</text>';
  }).join('');
  const px=x(d),py=y(hasEle?pointAt(points,d).es:0);
  const hint=Number.isFinite(selected)&&selected>=from&&selected<=end?'<path stroke="var(--navy)" stroke-dasharray="3 3" d="M'+x(selected)+' 2V61"/>':'';
  // La capa elegida en el mapa va también en su franja, bajo el perfil.
  let wind='';
  for(let i=0;i<cells.length;){
    let k=i;
    while(k+1<cells.length&&cells[k+1].key===cells[i].key)k++;
    const a=Math.max(from,cells[i].from),b=Math.min(end,cells[k].to);
    if(b>a&&cells[i].key!=='sin')wind+='<rect x="'+x(a).toFixed(1)+'" y="62" width="'+(x(b)-x(a)).toFixed(1)+'" height="4" fill="'+cells[i].color+'"/>';
    i=k+1;
  }
  // Los muros se marcan sobre el propio perfil, aunque su icono no quepa.
  const steep=walls.filter(w=>w.end>from&&w.start<end).map(w=>{
    const a=Math.max(from,w.start),b=Math.min(end,w.end),grow=Math.max(0,3-(x(b)-x(a)))/2;
    return '<path d="M'+(x(a)-grow).toFixed(1)+' 61V'+y(hasEle?pointAt(points,a).es:0).toFixed(1)+'L'+(x(b)+grow).toFixed(1)+' '+y(hasEle?pointAt(points,b).es:0).toFixed(1)+'V61Z" fill="var(--bad)"/>';
  }).join('');
  const zone=stretch?'<rect x="'+x(stretch.d).toFixed(1)+'" y="2" width="'+Math.max(2,x(stretch.end)-x(stretch.d)).toFixed(1)+'" height="59" fill="none" stroke="var(--navy)" stroke-width="1.5"/>':'';
  box.innerHTML=`<svg viewBox="0 0 ${width} 79" preserveAspectRatio="none" aria-hidden="true">
    <defs><clipPath id="rb-covered"><rect width="${px}" height="63"/></clipPath></defs>
    <polygon points="15,61 ${line} ${width-15},61" fill="var(--rm-hill)" stroke="var(--tick)" stroke-width="1.3"/>
    <polygon clip-path="url(#rb-covered)" points="15,61 ${line} ${width-15},61" fill="var(--line)" stroke="var(--muted)" stroke-width="1.3"/>
    ${axis}${steep}${wind}${zone}${hint}<path d="M${px} 4V61" stroke="var(--k-lluvia)" stroke-width="2"/>
    <circle cx="${px}" cy="${py}" r="5" fill="var(--k-lluvia)" stroke="white" stroke-width="2"/>
    ${marks.join('')}</svg>`;
  return {from,span};
}

export function makeSheet(modal,events,onSelect,book){
  const find=s=>modal.querySelector(s),scroll=find('.rm-scroll'),list=find('.rm-rows');
  const select=find('.rm-sheet select');
  let selected=null,visible=[],position=0,follow=true,anchor=null;
  const intake=p=>p.kind==='food'||p.kind==='drink';
  const detail=document.createElement('div');detail.className='rm-detail';
  // Cada fila se crea al verse: con «Cada kilómetro», una ruta larga tiene cientos.
  let made=new Map();
  const rows={get:p=>{if(!made.has(p))made.set(p,line(p));return made.get(p)}};
  function line(p){
    const row=document.createElement('button');
    row.className='rm-point rm-'+p.kind;
    row.dataset.rmRow=p.id;
    row.innerHTML='<span class="rm-number"></span><span class="rm-label">'+badge(p.kind)+'<span><small>Siguiente</small><b></b></span></span><strong></strong>';
    row.firstChild.textContent=numberKm(p.d);
    row.querySelector('b').textContent=p.label;
    const note=p.refill&&!p.pickup?(p.confirmed?'Recarga confirmada':'Agua sin verificar'):p.note;
    if(note){
      const extra=document.createElement('span');
      extra.className='rm-water-note';extra.textContent=note;
      row.querySelector('b').after(extra);
    }
    row.classList.toggle('is-late',!!p.late);
    row.onclick=()=>choose(selected===p?null:p);
    return row;
  }
  function showInfo(){
    detail.remove();
    if(!selected)return;
    const p=selected;
    detail.replaceChildren();
    const text=document.createElement('span');
    text.textContent=p.detail||'';
    detail.append(text);
    const editor=book.editor(p);
    if(editor)detail.append(editor);
    rows.get(p).after(detail);
  }
  function choose(p,notify=true){
    if(selected)rows.get(selected).setAttribute('aria-expanded','false');
    selected=p;
    if(p){
      if(!visible.includes(p)){select.value=['surf','km'].includes(p.kind)?p.kind:'all';filter();}
      follow=false;rows.get(p).setAttribute('aria-expanded','true');
    }else follow=true;
    if(notify)onSelect(p);
    showInfo();align();
  }
  const matches=p=>(select.value==='all'&&!['surf','km'].includes(p.kind))||(['climb','wall','wind','surf','km'].includes(select.value)?p.kind===select.value:select.value==='point'?POINTS.includes(p.kind):select.value==='intake'?intake(p):['stop','water','finish'].includes(p.kind));
  function filter(){
    visible=events.filter(matches);
    list.replaceChildren(...visible.map(p=>rows.get(p)));
    if(!visible.length){
      const empty=document.createElement('p');empty.className='rm-empty';empty.textContent=select.value==='climb'?'Sin subidas destacadas.':['wall','wind','surf'].includes(select.value)?book.none(select.value):select.value==='stop'?'Sin paradas previstas.':select.value==='point'?'Sin objetivos, giros ni puntos. Se añaden en Ruta.':'Sin tomas previstas en esta estrategia.';list.append(empty);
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
    for(const p of visible){
      const row=rows.get(p),past=(p.end??p.d)<d-1;
      row.classList.toggle('is-past',past);row.classList.toggle('is-next',p===next);
      const value=book.hour(p.d);
      if(row.lastChild.textContent!==value)row.lastChild.textContent=value;
    }
    if(anchor!==next){anchor=next;if(follow)align();else if(selected)showInfo()}
  }
  select.onchange=()=>{choose(null);filter();align()};
  for(const type of ['touchstart','wheel','pointerdown','keydown'])scroll.addEventListener(type,()=>{follow=false},{passive:true});
  filter();
  // Tras un cambio del plan se rehacen las filas sin perder el filtro ni la fila abierta.
  function setEvents(list,open){
    const top=scroll.scrollTop;
    events=list;selected=null;detail.remove();made=new Map();filter();
    if(open)choose(open,false);else scroll.scrollTop=top;
  }
  // Los datos de un vistazo filtran la chuleta; otro toque la devuelve completa.
  function show(kind){select.value=select.value===kind?'all':kind;select.dispatchEvent(new Event('change'))}
  return {choose,update,align,setEvents,show,matches,filter:()=>select.value,reset:()=>choose(null,false)};
}
