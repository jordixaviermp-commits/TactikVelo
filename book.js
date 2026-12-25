// Rutómetro: la Consulta de En ruta con todo el plan resumido y editable. No usa GPS, sonido ni avisos.
// Un cambio no se guarda aquí: `onChange` lo aplica al plan y el plan recalculado vuelve por `refresh`.
import {scrollRail} from './scroll-rail.js';
import {pointAt,timeAt,clockTime} from './logic.js';
import {mobilePlan} from './en-ruta-plan.js';
import {km,numberKm} from './en-ruta-view.js';
import {makeBookMap} from './book-map.js';
import {makeView,makeSheet,drawProfile,icon} from './book-view.js';
import {editorFor,poiEditor,box,info,link,choice} from './book-edit.js';
import {gradeCells,legendOf,cellAt,GRADE_ORDER} from './book-layers.js';

// La capa elegida se recuerda mientras la app está abierta.
let layerChoice='wind';
const isIntake=p=>p.kind==='food'||p.kind==='drink';
/** Los puntos de En ruta más subidas, muros y viento. Cada toma conserva su posición en el plan para poder editarla. */
export function bookEvents(route){
  const meals=route.mobileMeals??route.meals??[],{climbs=[],walls=[],wind,setup,marks=[],kms=[]}=route.book,plan=mobilePlan({...route,mobileMeals:[]});
  return [
    ...plan.map(p=>p.kind==='start'&&setup?{...p,note:setup.note}:p),
    ...meals.flatMap(m=>mobilePlan({points:route.points,mobileMeals:[m]}).filter(isIntake).map(p=>Number.isInteger(m.i)?{...p,i:m.i}:p)),
    ...climbs.map(c=>({kind:'climb',d:c.start,end:c.end,label:c.name,note:c.note,detail:c.detail,c:c.i})),
    ...walls.map(w=>({kind:'wall',d:w.start,end:w.end,label:w.name,note:w.note,detail:w.detail,c:w.i})),
    ...(route.book.layers?.surface.rows||[]).map(s=>({kind:'surf',d:s.from,end:s.to,label:s.label+' hasta km\u00a0'+numberKm(s.to),note:s.note,detail:s.detail})),
    // Un punto que ya sale como parada o relleno no se repite.
    ...marks.filter(m=>!['mark','left'].includes(m.kind)||!plan.some(p=>['stop','water'].includes(p.kind)&&Math.abs(p.d-m.d)<1)),...kms,
    ...(wind?.stretches||[]).map(s=>({kind:'wind',d:s.from,end:s.to,label:'Viento de cara hasta km\u00a0'+numberKm(s.to),note:s.note,detail:s.detail}))
  ].sort((a,b)=>a.d-b.d||(b.kind==='start')-(a.kind==='start')).map((e,i)=>({...e,id:e.kind+'-'+i}));
}

export function openRouteBook({route,focusD,onExit,onChange,onLink}){
  if(document.getElementById('race-mobile'))return;
  const total=route?.points?.at(-1)?.d;
  if(!Number.isFinite(total)||total<=0||!window.L)return;
  const points=route.points.map(p=>({lat:p.lat,lon:p.lon,d:p.d,es:p.es??p.ele}));
  const readTimes=({timeline})=>timeline?.t&&!timeline.t.dw&&timeline.dw?.length?Object.assign(Array.from(timeline.t),{dw:timeline.dw}):timeline?.t;
  let hasEle=route.hasEle&&points.every(p=>Number.isFinite(p.es)),times=readTimes(route),events=bookEvents(route);
  const planned=d=>times?.length===points.length&&Number.isFinite(route.start)?clockTime(route.start+timeAt(points,times,d)):'';
  const clamp=d=>Math.min(total,Math.max(0,d));
  const life=new AbortController(),{signal}=life;
  const modal=makeView(route),find=s=>modal.querySelector(s),all=s=>modal.querySelectorAll(s);
  const notice=find('.rm-status'),controls=find('.rm-settings'),slider=find('input[type=range]'),profile=find('.rm-elevation');
  const peek=find('.rm-peek'),pointSwitch=find('[data-rm-points]');
  let d=Number.isFinite(focusD)?clamp(focusD):0,look=null,spot=null,expanded=false,bigMap=false,waiting=null,changed=false,next=null,committed=false;
  const origin=document.activeElement;
  document.body.append(modal);
  modal.showModal();
  const sheet=makeSheet(modal,events,select,{hour:at=>planned(at)||'—',editor:p=>editorFor(p,route.book,onChange,leave),
    none:kind=>kind==='wall'?route.book.noWalls:kind==='surf'?route.book.layers.surface.note||'Sin tramos de firme.':route.book.wind.empty});
  const places=new Set();let grade=null;
  const map=makeBookMap(modal,route,points,p=>{sheet.choose(p,false);select(p)},explore,signal);
  map.setEvents(shown());map.setInitial(focusD);paintLayer();

  // El aviso de un cambio se retira solo para dejar libre el mapa.
  let fade=0;
  function message(text,kind='preview'){
    clearTimeout(fade);notice.textContent=text;notice.dataset.state=kind;
    if(kind==='active')fade=setTimeout(()=>{notice.dataset.state='preview'},8000);
  }
  // El filtro de la chuleta también elige los puntos del mapa y del perfil.
  function shown(){return events.filter(p=>sheet.matches(p)&&p.kind!=='km'&&(p.kind!=='wind'||sheet.filter()==='wind'))}
  function layerData(name=layerChoice){
    if(name!=='grade')return route.book.layers[name]||{cells:[],order:[],note:''};
    if(!hasEle)return {cells:[],order:[],note:'Sin altitud: no se puede calcular la pendiente.'};
    grade??=gradeCells(points);
    return {cells:grade,order:GRADE_ORDER,note:''};
  }
  // Mapa, leyenda y franja del perfil enseñan siempre la misma capa.
  function paintLayer(){
    const data=layerData(),legend=find('.rm-legend');
    modal.dataset.layer=layerChoice||'none';
    map.setLayer(data.cells,data.order);
    for(const b of all('[data-rm-layer]'))b.setAttribute('aria-pressed',String(b.dataset.rmLayer===layerChoice));
    const line=(text,color,m)=>{
      const el=document.createElement('span'),i=document.createElement('i'),b=document.createElement('b');
      if(color){i.style.background=color;el.append(i)}
      el.append(text);
      if(m!==undefined){b.textContent=numberKm(m)+' km';el.append(b)}
      return el;
    };
    // Sobre el mapa, solo los colores. Los km de cada tipo y los avisos van en los ajustes del mapa.
    const parts=legendOf(data.cells,data.order),note=data.note?[line(data.note)]:[],more=find('.rm-layer-info');
    legend.replaceChildren(...parts.map(s=>line(s.label,s.color)),...note);
    more.replaceChildren(...parts.map(s=>line(s.label,s.color,s.m)),...note.map(x=>x.cloneNode(true)));
    if(data.pending){
      const b=document.createElement('button');
      b.type='button';b.textContent='El horario aún no usa este firme · Comparar ›';b.onclick=()=>leave('!surface');more.append(b);
    }
    find('[data-rm-layer="'+layerChoice+'"]')?.after(more);
    more.hidden=!layerChoice;
    find('[data-rm-layers]').classList.toggle('is-new',!!data.pending);
    legend.hidden=!legend.childNodes.length;
    const list=[];
    for(const b of all('[data-rm-poi]')){
      const on=places.has(b.dataset.rmPoi);b.setAttribute('aria-pressed',String(on));
      if(on)list.push(...route.book.pois[b.dataset.rmPoi].list);
    }
    map.setPois(list);
  }
  function setMenu(open){
    const b=find('[data-rm-layers]');
    find('.rm-layers').hidden=!open;b.setAttribute('aria-expanded',String(open));
  }
  function setLayer(name){
    layerChoice=name;
    if(name&&layerData().load)onChange({type:'load',what:name});
    paintLayer();redrawProfile();draw();
  }
  function redrawProfile(){
    const at=look?.d??d;
    drawProfile(profile,points,hasEle,pointSwitch.checked?shown():[],d,look?.d,{cells:layerData(layerChoice||'wind').cells,walls:route.book.walls,stretch:look?.end>look?.d?look:null});
    slider.max=total;slider.value=at;slider.setAttribute('aria-valuetext',km(at));
  }
  function draw(){
    const at=look?.d??d,book=route.book;
    find('.rm-eta').textContent=planned(total)||'—';
    find('.rm-glance small').textContent='Quedan '+Math.round((total-at)/1000)+' km';
    for(const b of all('[data-rm-show]')){
      const {value,text}=book.tiles[b.dataset.rmShow];
      b.querySelector('strong').textContent=value;b.querySelector('small').textContent=text;
      b.setAttribute('aria-pressed',String(sheet.filter()===b.dataset.rmShow));
    }
    find('.rm-read strong').textContent=km(at);
    find('.rm-read span').textContent=planned(at)?'Plan '+planned(at):'Sin horario';
    find('.rm-read b').textContent=hasEle?Math.round(pointAt(points,at).es)+' m':'Sin altitud';
    const c=cellAt(layerData(layerChoice||'wind').cells,at),read=find('.rm-read em');
    read.textContent=c?.label||(layerChoice==='surface'?'Firme sin datos':layerChoice==='grade'?'Sin pendiente':'Viento sin datos');
    read.style.setProperty('--dot',c?.color||'var(--line-strong)');
    const add=find('[data-rm-add]');
    add.querySelector('span').textContent=book.canFeed?'Toma en km '+numberKm(at):'Crear tomas';
    add.disabled=book.official||book.canFeed&&(at<1||at>total-1);
    sheet.update(d);redrawProfile();showSpot();map.update(d,!!spot);
  }
  // Mapa ampliado: todo lo del punto tocado, y desde aquí se cambia.
  function showSpot(){
    const panel=find('.rm-here'),open=bigMap&&!!spot&&!look;
    modal.classList.toggle('rm-picked',bigMap&&!!look);modal.classList.toggle('rm-spot',open);
    panel.hidden=!open;
    if(look)return;
    peek.hidden=!open;
    if(!open)return;
    const {poi,passes=[]}=spot,book=route.book;
    peek.querySelector('span').textContent='Km '+numberKm(d)+(planned(d)?' · '+planned(d):'')+(poi?' · '+poi.name:'');
    if(poi){panel.replaceChildren(poiEditor(poi,book.stopMin,onChange));return}
    const cover=kind=>events.find(p=>p.kind===kind&&p.end>p.d&&d>=p.d&&d<=p.end);
    const go=(label,key,value,p)=>link(label,key,value,()=>{sheet.choose(p,false);select(p)});
    const wind=cellAt(book.layers.wind.cells,d),ground=cellAt(book.layers.surface.cells,d),slope=cellAt(layerData('grade').cells,d);
    const gust=cover('wind'),surf=cover('surf'),watts=book.wattsAt(d),again=passes.find(x=>Math.abs(x-d)>50);
    const near=events.filter(p=>!p.end&&p.kind!=='start'&&p.kind!=='finish'&&Math.abs(p.d-d)<300);
    panel.replaceChildren(box(
      ...['climb','wall'].map(k=>[k,cover(k)]).filter(([,p])=>p).map(([k,p])=>go(p.label,'go-'+k,p.note,p)),
      ...near.map((p,i)=>go(p.label,'go-near-'+i,'Km '+numberKm(p.d),p)),
      gust?go('Viento','go-wind',(wind?.label||'De cara')+' · hasta km '+numberKm(gust.end),gust):info('Viento',wind?.label||'Sin datos',wind?.color),
      surf?go('Firme','go-surf',(ground?.label||'')+' · hasta km '+numberKm(surf.end),surf):info('Firme',ground?.label||book.layers.surface.note||'Sin datos',ground?.color),
      hasEle?info('Pendiente',(slope?.label||'—')+' · '+Math.round(pointAt(points,d).es)+' m',slope?.color):null,
      Number.isFinite(watts)?info('Vatios previstos',Math.round(watts)+' W'):null,
      again!==undefined?link('Vuelves a pasar','go-again','Km '+numberKm(again),()=>explore(again,passes)):null,
      d>1&&d<total-1?choice('Parada','stop-add',[['','Añadir aquí'],...book.stopMin.filter(Boolean).map(m=>[m,m+' min'])],'',m=>onChange({type:'stop-add',d,min:Number(m)})):null,
      book.canFeed&&!book.official&&d>1&&d<total-1?link('Toma','meal-add','Añadir aquí',()=>onChange({type:'add',d})):null
    ));
  }
  function setExpanded(value){
    expanded=value;modal.classList.toggle('rm-expanded',expanded);
    const b=find('[data-rm-expand]');
    b.title=expanded?'Volver al mapa':'Ampliar chuleta';b.setAttribute('aria-label',b.title);
    b.innerHTML=icon(expanded?'close':'fit');
    draw();sheet.align();
  }
  // Como la chuleta: el mapa ocupa la pantalla y el mismo botón lo devuelve a su sitio.
  function setBigMap(value){
    bigMap=value;modal.classList.toggle('rm-bigmap',bigMap);
    const b=find('[data-rm-fit]');
    b.title=bigMap?'Volver al rutómetro':'Ampliar mapa';b.setAttribute('aria-label',b.title);
    b.innerHTML=icon(bigMap?'close':'fit');
    if(!bigMap)spot=null;
    setMenu(false);
    showSpot();
    if(!look)map.fit();
    if(!bigMap){redrawProfile();sheet.align()}
  }
  function select(p){
    look=p;spot=null;peek.hidden=!p;
    if(p)peek.querySelector('span').textContent='Km '+numberKm(p.d)+' · '+p.label;
    map.inspect(p);draw();
  }
  function clear(){look=null;spot=null;peek.hidden=true;sheet.reset()}
  function closePoint(){clear();draw();map.fit()}
  function explore(meters,passes,poi){
    if(!Number.isFinite(meters))return;
    d=clamp(meters);clear();
    if(bigMap)spot={passes,poi};else map.locate();
    draw();message(route.book.wind.summary);
  }
  function setSettings(open){
    controls.hidden=!open;find('.rm-grid').inert=open;
    const b=find('[data-rm-options]');
    // Con las opciones abiertas solo queda una equis en la cabecera, y cierra las opciones.
    b.setAttribute('aria-expanded',String(open));b.hidden=open;
    if(open){controls.scrollTop=0;find('[data-rm-back]').focus({preventScroll:true})}
    else if(controls.contains(document.activeElement))b.focus({preventScroll:true});
  }
  for(const b of all('[data-rm-show]'))b.onclick=()=>sheet.show(b.dataset.rmShow);
  find('.rm-sheet select').addEventListener('change',()=>{
    // Mirar los tramos de un dato en la lista también enseña su capa.
    const layer={wind:'wind',surf:'surface',climb:'grade',wall:'grade'}[sheet.filter()];
    if(layer&&layer!==layerChoice)setLayer(layer);
    map.setEvents(shown());draw();map.fit();
  });
  for(const b of all('[data-rm-layer]'))b.onclick=()=>{setLayer(b.dataset.rmLayer===layerChoice?null:b.dataset.rmLayer);setMenu(false)};
  find('[data-rm-layers]').onclick=()=>setMenu(find('.rm-layers').hidden);
  find('.rm-map').addEventListener('pointerdown',()=>setMenu(false));
  for(const b of all('[data-rm-poi]'))b.onclick=()=>{
    const kind=b.dataset.rmPoi,data=route.book.pois[kind];
    if(!places.delete(kind)){places.add(kind);if(data.load)onChange({type:'load',what:kind})}
    const now=route.book.pois[kind];
    paintLayer();message(places.has(kind)&&!now.list.length?now.note:route.book.wind.summary,places.has(kind)&&!now.list.length?'note':'preview');
  };
  find('[data-rm-undo]').onclick=()=>{setSettings(false);onChange({type:'undo'})};
  find('[data-rm-add]').onclick=()=>onChange({type:'add',d:look?.d??d});
  for(const b of all('[data-rm-link]'))b.onclick=()=>leave(b.dataset.rmLink);
  find('[data-rm-done]').onclick=()=>setSettings(false);
  find('[data-rm-options]').onclick=()=>setSettings(true);
  find('[data-rm-expand]').onclick=()=>setExpanded(!expanded);
  find('[data-rm-fit]').onclick=()=>setBigMap(!bigMap);
  peek.onclick=closePoint;
  slider.oninput=()=>explore(slider.valueAsNumber);
  pointSwitch.onchange=draw;

  const observer=new ResizeObserver(()=>{redrawProfile();sheet.align()});
  observer.observe(profile);observer.observe(find('.rm-scroll'));
  scrollRail(modal,signal,()=>find('.rm-scroll'));
  try{history.pushState({raceMobile:true},'');committed=true}catch{}
  window.addEventListener('popstate',()=>{committed=false;modal.close()},{signal});
  const back=()=>{if(committed&&history.state?.raceMobile)history.back();else modal.close()};
  find('[data-rm-back]').onclick=()=>controls.hidden?back():setSettings(false);
  // Primero se cierra esta pantalla (y su entrada del historial) y después se abre el destino.
  function leave(id){const from=look;next=()=>onLink(id,from);back()}
  modal.addEventListener('cancel',e=>{
    e.preventDefault();
    if(!controls.hidden)setSettings(false);else if(!find('.rm-layers').hidden){setMenu(false);find('[data-rm-layers]').focus()}else if(bigMap)setBigMap(false);else if(expanded)setExpanded(false);else back();
  });
  modal.addEventListener('close',()=>{
    clearTimeout(fade);observer.disconnect();life.abort();modal.remove();
    if(origin?.isConnected)origin.focus({preventScroll:true});
    onExit?.(!!next);
    next?.();
  },{once:true});
  // Repintar en mitad de un toque o de una cifra perdería ese toque o esa cifra.
  let pressing=false;
  const resume=()=>setTimeout(()=>{if(waiting&&modal.open){const {fresh,undo}=waiting;refresh(fresh,{undo})}});
  modal.addEventListener('focusout',e=>{if(e.target.matches?.('.rm-edit :is(input,select)'))resume()});
  modal.addEventListener('pointerdown',()=>{pressing=true},true);
  for(const type of ['pointerup','pointercancel'])window.addEventListener(type,()=>{pressing=false;resume()},{capture:true,signal});
  function refresh(fresh,{open,text,undo}={}){
    if(!modal.open||fresh.points.length!==points.length)return;
    // Un dato que llega solo (previsión, altitud) espera.
    if(!text&&(pressing||document.activeElement?.matches?.('.rm-edit :is(input,select)'))){waiting={fresh,undo};return}
    waiting=null;
    const held=open||look,key=document.activeElement?.closest?.('[data-rm-edit]')?.dataset.rmEdit;
    const row=document.activeElement?.matches?.('.rm-point');
    route=fresh;
    fresh.points.forEach((p,i)=>{points[i].es=p.es??p.ele});
    hasEle=route.hasEle&&points.every(p=>Number.isFinite(p.es));
    times=readTimes(route);events=bookEvents(route);grade=null;
    const pending=notice.dataset.state==='note';
    // La toma cambia de km si cambia el ritmo: se busca por su identidad y, si no, por cercanía.
    const near=!held?null:events.filter(p=>p.kind===held.kind&&(held.c===undefined||p.c===held.c)&&(held.i===undefined||p.i===held.i))
      .sort((a,b)=>Math.abs(a.d-held.d)-Math.abs(b.d-held.d))[0]||null;
    sheet.setEvents(events,near);
    map.setEvents(shown());paintLayer();
    // El punto elegido puede ser una fuente que ya se ha añadido o que ha desaparecido.
    if(spot?.poi){const poi=route.book.pois[spot.poi.kind].list.find(v=>v.id===spot.poi.id);spot=poi?{...spot,poi}:null}
    find('[data-rm-undo]').disabled=!undo;
    if(near)select(near);else if(look)closePoint();else draw();
    if(text){changed=true;message(text,'active')}else if(pending){
      const empty=[...places].map(k=>route.book.pois[k]).find(x=>!x.list.length);
      empty?message(empty.note,'note'):message(route.book.wind.summary);
    }else if(!changed)message(route.book.wind.summary);
    if(key||row)find(key?'[data-rm-edit="'+key+'"]':'.rm-point[aria-expanded=true]')?.focus({preventScroll:true});
  }
  message(route.book.wind.summary);
  setSettings(false);setExpanded(false);
  return {refresh,leave};
}
