// Mi roadbook: la Consulta de En ruta con todo el plan resumido y editable. No usa GPS, sonido ni avisos.
// Un cambio no se guarda aquí: `onChange` lo aplica al plan y el plan recalculado vuelve por `refresh`.
import {pointAt,timeAt,clockTime} from './logic.js';
import {mobilePlan} from './en-ruta-plan.js';
import {km,numberKm} from './en-ruta-view.js';
import {makeBookMap} from './book-map.js';
import {makeView,makeSheet,drawProfile,icon} from './book-view.js';
import {editorFor} from './book-edit.js';

const isIntake=p=>p.kind==='food'||p.kind==='drink';
/** Los puntos de En ruta más subidas, muros y viento. Cada toma conserva su posición en el plan para poder editarla. */
export function bookEvents(route){
  const meals=route.mobileMeals??route.meals??[],{climbs=[],walls=[],wind,setup}=route.book;
  return [
    ...mobilePlan({...route,mobileMeals:[]}).map(p=>p.kind==='start'&&setup?{...p,note:setup.note}:p),
    ...meals.flatMap(m=>mobilePlan({points:route.points,mobileMeals:[m]}).filter(isIntake).map(p=>Number.isInteger(m.i)?{...p,i:m.i}:p)),
    ...climbs.map(c=>({kind:'climb',d:c.start,end:c.end,label:c.name,note:c.note,detail:c.detail,c:c.i})),
    ...walls.map(w=>({kind:'wall',d:w.start,end:w.end,label:w.name,note:w.note,detail:w.detail,c:w.i})),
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
  let d=Number.isFinite(focusD)?clamp(focusD):0,look=null,expanded=false,bigMap=false,waiting=null,changed=false,next=null,committed=false;
  const origin=document.activeElement;
  document.body.append(modal);
  modal.showModal();
  const sheet=makeSheet(modal,events,select,{hour:at=>planned(at)||'—',editor:p=>editorFor(p,route.book,onChange,leave),
    none:kind=>kind==='wall'?route.book.noWalls:route.book.wind.empty});
  const map=makeBookMap(modal,route,points,p=>{sheet.choose(p,false);select(p)},explore,signal);
  map.setEvents(shown());map.setInitial(focusD);map.setWind(route.book.wind.stretches);

  function message(text,kind='preview'){notice.textContent=text;notice.dataset.state=kind}
  // El filtro de la chuleta también elige los puntos del mapa y del perfil.
  function shown(){return sheet.filter()==='all'?events.filter(p=>p.kind!=='wind'):events.filter(sheet.matches)}
  function redrawProfile(){
    const at=look?.d??d;
    drawProfile(profile,points,hasEle,pointSwitch.checked?shown():[],d,look?.d,{cells:route.book.wind.cells,walls:route.book.walls,stretch:look?.end>look?.d?look:null});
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
    const c=book.wind.cells.find(c=>at>=c.from&&at<=c.to),wind=find('.rm-read em');
    wind.textContent=c?.label||'Viento sin datos';
    wind.style.setProperty('--dot',c&&c.kind!=='sin'?'var(--w-'+c.kind+')':'var(--line-strong)');
    const add=find('[data-rm-add]');
    add.querySelector('span').textContent=book.canFeed?'Toma en km '+numberKm(at):'Crear tomas';
    add.disabled=book.official||book.canFeed&&(at<1||at>total-1);
    sheet.update(d);redrawProfile();map.update(d);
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
    b.title=bigMap?'Volver al roadbook':'Ampliar mapa';b.setAttribute('aria-label',b.title);
    b.innerHTML=icon(bigMap?'close':'fit');
    if(!look)map.fit();
    if(!bigMap){redrawProfile();sheet.align()}
  }
  function select(p){
    look=p;peek.hidden=!p;
    if(p)peek.querySelector('span').textContent='Km '+numberKm(p.d)+' · '+p.label;
    map.inspect(p);draw();
  }
  function clear(){look=null;peek.hidden=true;sheet.reset()}
  function closePoint(){clear();map.fit();draw()}
  function explore(meters){
    if(!Number.isFinite(meters))return;
    d=clamp(meters);clear();map.locate();draw();message(route.book.wind.summary);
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
  find('.rm-sheet select').addEventListener('change',()=>{map.setEvents(shown());map.fit();draw()});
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
  try{history.pushState({raceMobile:true},'');committed=true}catch{}
  window.addEventListener('popstate',()=>{committed=false;modal.close()},{signal});
  const back=()=>{if(committed&&history.state?.raceMobile)history.back();else modal.close()};
  find('[data-rm-back]').onclick=()=>controls.hidden?back():setSettings(false);
  // Primero se cierra esta pantalla (y su entrada del historial) y después se abre el destino.
  function leave(id){const from=look;next=()=>onLink(id,from);back()}
  modal.addEventListener('cancel',e=>{
    e.preventDefault();
    if(!controls.hidden)setSettings(false);else if(bigMap)setBigMap(false);else if(expanded)setExpanded(false);else back();
  });
  modal.addEventListener('close',()=>{
    observer.disconnect();life.abort();modal.remove();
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
    times=readTimes(route);events=bookEvents(route);
    // La toma cambia de km si cambia el ritmo: se busca por su identidad y, si no, por cercanía.
    const near=!held?null:events.filter(p=>p.kind===held.kind&&(held.c===undefined||p.c===held.c)&&(held.i===undefined||p.i===held.i))
      .sort((a,b)=>Math.abs(a.d-held.d)-Math.abs(b.d-held.d))[0]||null;
    sheet.setEvents(events,near);
    map.setEvents(shown());map.setWind(route.book.wind.stretches);
    find('[data-rm-undo]').disabled=!undo;
    if(near)select(near);else if(look)closePoint();else draw();
    if(text){changed=true;message(text,'active')}else if(!changed)message(route.book.wind.summary);
    if(key||row)find(key?'[data-rm-edit="'+key+'"]':'.rm-point[aria-expanded=true]')?.focus({preventScroll:true});
  }
  message(route.book.wind.summary);
  setSettings(false);setExpanded(false);
  return {refresh};
}
