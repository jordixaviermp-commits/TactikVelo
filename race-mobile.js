// Una sola sesión de recorrido por diálogo. Las pestañas cambian la
// distribución, no la suscripción GPS, la distancia o el estado de las tomas.
import {mtbArrival} from './mtb-route.js';
import {mtbPositionOK} from './mtb-navigation.js';
import {arrivalForecast} from './precision-engine.js';
import {pointAt,timeAt,clockTime} from './logic.js';
import {workAt} from './work-plan.js';
import {createRouteReminders} from './route-reminders.js';
import {mobilePlan,gainProfile} from './en-ruta-plan.js';
import {routeTurns,turnAt,matchFix} from './en-ruta-nav.js';
import {makeRideMap} from './en-ruta-map.js';
import {makeView,makeSheet,drawProfile,icon,km,gap,numberKm} from './en-ruta-view.js';

const clock=clockTime;
const workLabel=kj=>Math.round(kj)+' kJ';
const directions={IZQ:['left','Izquierda'],DER:['right','Derecha'],RECTO:['straight','Recto']};
const isIntake=p=>p.kind==='food'||p.kind==='drink';
const cleanTurns=turns=>{
  const all=Array.isArray(turns)?turns.filter(t=>Number.isFinite(t?.d)&&Object.hasOwn(directions,t.dir)):[];
  const count=new Map();
  for(const t of all)count.set(Math.round(t.d),(count.get(Math.round(t.d))||0)+1);
  return all.filter(t=>count.get(Math.round(t.d))===1).sort((a,b)=>a.d-b.d);
};

// Atrás siempre deshace una sola capa. La sesión solo se termina desde el
// recorrido, y con el GPS encendido necesita una segunda acción explícita.
export function rideBackAction({settings,expanded,inspecting,tracking,armed}){
  if(settings)return 'settings';
  if(expanded)return 'sheet';
  if(inspecting)return 'locate';
  return tracking&&!armed?'confirm':'exit';
}

export function openRaceMobile({route,focusD,onExit,onPlannerMap,turns,preparePaths}){
  if(document.getElementById('race-mobile'))return;
  const total=route?.points?.at(-1)?.d;
  if(!Number.isFinite(total)||total<=0||!window.L){onExit?.();return}
  const points=route.points.map(p=>({lat:p.lat,lon:p.lon,d:p.d,es:p.es??p.ele}));
  const hasEle=route.hasEle&&points.every(p=>Number.isFinite(p.es));
  const ascent=gainProfile(hasEle?points:[]);
  const events=mobilePlan(route),meals=events.filter(isIntake);
  const reminders=createRouteReminders(meals,{grace:45});
  const work=Number.isFinite(route.work?.total)&&route.work.samples?.length?route.work:null;
  const arrows=cleanTurns(route.turns??turns);
  const bends=routeTurns(points);
  const raw=route.timeline?.t,dw=route.timeline?.dw;
  const times=raw&&!raw.dw&&dw?.length?Object.assign(Array.from(raw),{dw}):raw;
  // La ventana de ritmo es de 10 min. Una parada planificada puede ser más larga.
  const memory=route.mtb?(times?.dw||[]).reduce((max,q)=>Math.max(max,q.ms+30000),600000):600000;
  const planned=d=>times?.length===points.length&&Number.isFinite(route.start)?clock(route.start+timeAt(points,times,d)):'';
  const clamp=d=>Math.min(total,Math.max(0,d));
  const life=new AbortController(),{signal}=life;
  const modal=makeView(route,!!onPlannerMap,!!preparePaths&&!!route.pathKey);
  const find=s=>modal.querySelector(s),all=s=>modal.querySelectorAll(s);
  const gps=find('[data-rm-gps]'),notice=find('.rm-status'),eta=find('.rm-arrival');
  const controls=find('.rm-settings'),slider=find('input[type=range]'),profile=find('.rm-elevation');
  const bar=find('[data-rm-sheet]'),peek=find('.rm-peek'),alarm=find('.rm-meal');
  const pointSwitch=find('[data-rm-points]'),orientation=find('[data-rm-heading]');
  const sound=find('[data-rm-audio]'),screen=find('[data-rm-wake]');
  let d=Number.isFinite(focusD)?clamp(focusD):0,look=null,nav=false,expanded=false;
  let previous=null,lastFix=null,latest=null,nearD=null,hintD=null,off=false,uncertain=false,stale=false;
  let watch=null,wanted=false,generation=0,staleTimer,reminderTimer,view,deviceLock=null;
  let pendingLock=false,lockProblem=false,audio=null,lastTone=null,lastTurn=null,observations=[];
  let lastMode='preview',toPlanner=false,committed=false;
  const origin=document.activeElement;
  document.body.append(modal);
  modal.showModal();
  const sheet=makeSheet(modal,events,select,planned);
  const map=makeRideMap(modal,route,points,events,p=>{sheet.choose(p,false);select(p)},explore,signal);
  map.setInitial(focusD);
  function message(text,kind='preview'){
    if(notice.textContent!==text)notice.textContent=text;
    lastMode=kind;notice.dataset.state=kind;
    find('.rm-resolve').hidden=kind!=='uncertain';
    find('.rm-head span:last-child').textContent=['lost','off','uncertain'].includes(kind)?'Desde km '+numberKm(d):'Faltan';
  }
  function showDevices(){
    const flags=[];
    if(screen.checked)flags.push(!navigator.wakeLock?'Pantalla fija no disponible':lockProblem?'El móvil no permite mantener la pantalla activa':deviceLock?'Pantalla activa':'Pantalla fija al navegar');
    if(sound.checked)flags.push(!window.AudioContext&&!window.webkitAudioContext?'Sonido no disponible':audio&&audio.state!=='running'?'Sonido en pausa':'Sonido según los permisos del teléfono');
    find('.rm-device').textContent=flags.join(' · ');
  }
  function wantsLock(){return modal.open&&nav&&screen.checked&&!document.hidden&&!signal.aborted}
  async function wake(){
    if(!wantsLock()){
      const old=deviceLock;deviceLock=null;
      try{await old?.release()}catch{}
    }else if(!deviceLock&&!pendingLock&&navigator.wakeLock){
      pendingLock=true;
      try{
        const lock=await navigator.wakeLock.request('screen');
        if(!wantsLock())await lock.release();
        else{
          deviceLock=lock;lockProblem=false;
          lock.addEventListener('release',()=>{if(deviceLock===lock){deviceLock=null;lockProblem=wantsLock();showDevices()}},{once:true});
        }
      }catch{lockProblem=true}
      finally{pendingLock=false}
    }
    showDevices();
  }
  function unlockAudio(){
    if(!sound.checked)return;
    try{
      const Engine=window.AudioContext||window.webkitAudioContext;
      if(Engine)audio??=new Engine();
      if(audio?.state==='suspended')audio.resume().then(showDevices,showDevices);
    }catch{}
  }
  function tone(kind){
    if(!sound.checked||audio?.state!=='running'||document.hidden)return;
    const now=audio.currentTime;
    if(lastTone!==null&&now-lastTone<2&&kind!=='off')return;
    lastTone=now;
    try{
      (kind==='off'?[650,440,330]:kind==='turn'?[720,980]:[920]).forEach((hz,i)=>{
        const t=now+i*.21,osc=audio.createOscillator(),gain=audio.createGain();
        osc.frequency.value=hz;gain.gain.setValueAtTime(.001,t);gain.gain.linearRampToValueAtTime(.11,t+.018);
        gain.gain.exponentialRampToValueAtTime(.001,t+.17);
        osc.connect(gain);gain.connect(audio.destination);osc.start(t);osc.stop(t+.18);
      });
    }catch{}
  }
  function updateArrival(timestamp){
    if(times?.length!==points.length)return;
    const now=Date.now();
    if(!observations.length||now-observations.at(-1).t>=10000)observations.push({d,t:now});
    observations=observations.filter(o=>now-o.t<=memory);
    const terrain=route.mtb?.sectors?.length;
    const f=terrain?mtbArrival(points,times,route.mtb.sectors,d,now,observations,timestamp)
      :arrivalForecast(points,times,d,now,observations,timestamp);
    eta.hidden=!f;
    if(f)eta.textContent='Llegada orientativa '+clock(f.eta)+' · '+clock(f.lower)+'–'+clock(f.upper)+(f.adapted?(terrain?' · según terreno similar':' · según tramo observado'):' · según horario pendiente');
  }
  function suspend(){
    clearTimeout(staleTimer);clearTimeout(reminderTimer);
    reminders.suspend();alarm.hidden=true;eta.hidden=true;observations=[];
  }
  function notifyIntake(){
    const state=reminders.update(d,Date.now());
    if(!state.active)return;
    if(state.emitted!==null)tone('meal');
    alarm.hidden=false;
    const rows=meals.filter(p=>Math.abs(p.d-state.meal.d)<1);
    alarm.textContent=rows.map(p=>p.label).join(' + ');
    clearTimeout(reminderTimer);
    reminderTimer=setTimeout(()=>{
      alarm.hidden=true;
      if(modal.open)drawWork(look?.d??d,!look);
    },Math.max(1,state.expiresAt-Date.now()+10));
  }
  // El perfil se puede consultar sin mover el GPS ni consumir avisos.
  // Los kJ y minutos se calculan sobre la estrategia, no sobre sensores del teléfono.
  function drawWork(at,following){
    const box=find('.rm-work'),kj=workAt(work,at);
    box.hidden=!work&&!meals.length;
    const label=box.querySelector('b'),remaining=box.querySelector('small'),bar=box.querySelector('progress');
    const reserve=box.querySelector('.rm-protection'),next=box.querySelector('span');
    label.hidden=remaining.hidden=bar.hidden=!work;
    if(work){
      label.textContent='Plan · '+workLabel(kj)+' en el km '+numberKm(at);
      remaining.textContent='Quedan '+workLabel(Math.max(0,work.total-kj));
      bar.max=work.total||1;bar.value=kj;
      const last=route.last;
      reserve.hidden=!(last&&last.start>=0&&last.start<last.end&&last.end<=total&&route.protection>0&&at<last.end);
      if(!reserve.hidden)reserve.textContent=at<last.start?'Reserva para la última subida · '+workLabel(route.protection):
        'Hasta la última cima · '+workLabel(Math.max(0,workAt(work,last.end)-kj));
    }
    next.hidden=!meals.length;
    if(!meals.length)return;
    const state=following?reminders.current(at,Date.now()):reminders.preview(at);
    const item=state.meal;
    if(!item){next.textContent='Sin más avisos previstos';return}
    if(state.active){
      next.textContent=(item.drink?'AVISO DE BEBIDA':'AVISO DE COMIDA')+' · '+item.label;
      return;
    }
    const labelMeal=item.drink?item.label:'Toma '+meals.slice(0,state.index+1).filter(p=>!p.drink).length;
    let delta=gap(item.d-at);
    if(!item.drink&&route.strategy?.mode==='time'&&Number.isFinite(item.ms)&&times?.length===points.length){
      delta=Math.ceil(Math.max(0,item.ms-timeAt(points,times,at))/60000)+' min previstos';
    }else if(!item.drink&&route.strategy?.enabled&&Number.isFinite(item.kj)&&Number.isFinite(kj)){
      delta=workLabel(Math.max(0,item.kj-kj))+' previstos';
    }
    next.textContent=labelMeal+(item.d<=at?' · aquí':' en '+delta);
  }
  function drawCue(live){
    const cue=find('.rm-cue'),arrow=arrows.find(t=>t.d>=d-1&&t.d<=total);
    const bend=turnAt(bends,d);
    const next=arrow&&(!bend||arrow.d-d<=300)?arrow:bend;
    cue.hidden=!nav||!live||!next;
    if(!cue.hidden){
      const [k,label]=next.dir?directions[next.dir]:[next.side,'Curva '+(next.side==='left'?'izquierda':'derecha')+' · GPX'];
      cue.innerHTML=icon(k)+'<span>'+label+'</span><b>'+gap(next.d-d)+'</b>';
      if(next.dir&&next.d-d<=100&&lastTurn!==next){tone('turn');lastTurn=next}
    }
    return next;
  }
  function redrawProfile(){
    view=drawProfile(profile,points,hasEle,pointSwitch.checked?events:[],d,wanted,look?.d);
    slider.min=view.from;slider.max=view.from+view.span;slider.value=look?Math.min(+slider.max,Math.max(+slider.min,look.d)):d;
    slider.setAttribute('aria-valuetext',km(+slider.value));
  }
  const slots=[...all('[data-next]')];
  function draw(){
    const live=!!(wanted&&latest&&!stale&&!off&&!uncertain&&lastMode==='active');
    const invalid=off||stale||uncertain;
    const next=drawCue(live);
    const at=look?.d??d,pos=pointAt(points,at);
    find('.rm-km-label').textContent=invalid?(previous===null?'Referencia':'Último km'):live?'Km actual':'Km del plan';
    find('.rm-km').textContent=numberKm(d);
    find('.rm-left').textContent=km(total-d);
    find('.rm-gain').textContent=hasEle?ascent(d)+' m':'—';
    find('.rm-read strong').textContent=km(at);
    find('.rm-read span').textContent=planned(at)?'Plan '+planned(at):'Sin horario';
    find('.rm-read b').textContent=hasEle?Math.round(pos.es)+' m':'Sin altitud';
    drawWork(at,live&&!look);
    for(const slot of slots){
      const k=slot.dataset.next;
      const p=events.find(p=>p.d>=d-1&&(k==='stop'?p.kind==='stop'||p.kind==='water':p.kind===k));
      slot.disabled=!p;
      slot.querySelector('b').textContent=p?gap(p.d-d):'—';
      slot.querySelector('small').textContent=p?.refill&&!p.confirmed&&!p.pickup?'Sin verificar':p?p.label:'Sin previsión';
      slot.title=p?.label||'';
      slot.onclick=()=>{if(p){setExpanded(true);sheet.choose(p)}};
    }
    sheet.update(d);redrawProfile();
    if(onPlannerMap)find('[data-rm-planner]').hidden=wanted;
    map.update({d,nav,live,nearD,actual:latest?[latest.coords.latitude,latest.coords.longitude]:null,hasProgress:previous!==null,
      off:off||uncertain,stale,heading:latest?.coords.heading,speed:latest?.coords.speed,turn:next});
  }
  function layout(){
    modal.dataset.mode=nav?'nav':'consult';
    modal.classList.toggle('rm-expanded',expanded);
    for(const btn of all('[data-rm-mode]')){
      const active=btn.dataset.rmMode===modal.dataset.mode;
      btn.setAttribute('aria-pressed',String(active));btn.classList.toggle('is-navy',active);
    }
    bar.setAttribute('aria-expanded',String(expanded));
    const b=find('[data-rm-expand]');
    b.title=expanded?'Volver al mapa':'Ampliar chuleta';b.setAttribute('aria-label',b.title);
    b.innerHTML=icon(expanded?'close':'fit');
    draw();sheet.align();
  }
  function setExpanded(value){expanded=value;layout()}
  function setMode(value){
    nav=value;expanded=false;setSettings(false);
    if(nav&&wanted){unlockAudio();locate()}
    void wake();layout();
  }
  for(const b of all('[data-rm-mode]'))b.onclick=()=>setMode(b.dataset.rmMode==='nav');
  let startY,swiped=false;
  bar.onclick=e=>{
    if(e.detail&&swiped){swiped=false;return}
    setExpanded(!expanded);
  };
  find('[data-rm-expand]').onclick=()=>setExpanded(!expanded);
  bar.onpointerdown=e=>{swiped=false;startY=e.clientY;bar.setPointerCapture(e.pointerId)};
  bar.onpointerup=e=>{
    swiped=startY-e.clientY>25;
    if(swiped)setExpanded(true);
  };
  function select(p,openMap=false){
    look=p;peek.hidden=!p;
    if(p)peek.querySelector('span').textContent='Km '+numberKm(p.d)+' · '+p.label;
    if(openMap)setExpanded(false);
    map.inspect(p);draw();
  }
  function locate(){
    look=null;peek.hidden=true;sheet.reset();map.locate();draw();
  }
  peek.onclick=find('[data-rm-locate]').onclick=find('[data-rm-now]').onclick=locate;
  function explore(meters){
    if(!Number.isFinite(meters))return;
    sheet.reset();
    if(wanted||previous!==null){select({d:clamp(meters),label:'Punto del perfil'});return}
    d=clamp(meters);locate();message('Vista previa · '+km(d));
  }
  slider.oninput=()=>explore(slider.valueAsNumber);
  function setSettings(open){
    controls.hidden=!open;
    find('.rm-grid').inert=open;
    const b=find('[data-rm-options]');
    b.setAttribute('aria-expanded',String(open));b.classList.toggle('is-navy',open);
    b.innerHTML=icon(open?'close':'options');
    if(open){controls.scrollTop=0;showDevices()}
    else if(controls.contains(document.activeElement))b.focus({preventScroll:true});
  }
  find('[data-rm-options]').onclick=()=>setSettings(controls.hidden);
  find('[data-rm-done]').onclick=()=>setSettings(false);
  pointSwitch.onchange=draw;
  orientation.addEventListener('change',()=>{if(!look)draw()});
  sound.onchange=()=>{unlockAudio();showDevices()};
  screen.onchange=wake;
  for(const p of route.stops||[]){
    if(p.kind!=='climb'||!Number.isFinite(p.d)||p.d<0||p.d>total)continue;
    const btn=document.createElement('button');btn.className='tv-row rm-climb';
    btn.textContent=km(p.d)+' · '+p.name+(work?' · '+workLabel(workAt(work,p.d))+' previstos':'');
    btn.onclick=()=>{setSettings(false);setExpanded(false);select({d:p.d,label:p.name})};
    find('.rm-climbs').append(btn);
  }
  const manual=find('.rm-manual input'),note=find('.rm-manual-note');
  find('.rm-resolve').onclick=()=>{setSettings(true);manual.focus()};
  find('[data-rm-set]').onclick=()=>{
    const n=manual.value.trim().replace(',','.');
    if(!/^\d+(?:\.\d+)?$/.test(n)||Number(n)*1000>total+1){
      note.textContent='Indica un kilómetro entre 0 y '+numberKm(total)+'.';manual.focus();return;
    }
    hintD=clamp(Number(n)*1000);
    setSettings(false);manual.value='';
    if(wanted){
      const check=latest;
      previous=null;lastFix=null;
      if(check)receive(check);else message('Esperando GPS con referencia en '+km(hintD));
    }else{
      d=hintD;previous=null;latest=null;stale=false;off=false;uncertain=false;
      message('Referencia manual · '+km(d));
    }
    locate();
  };
  function displayFix(){
    const box=find('.rm-fix'),copy=find('[data-rm-copy]');
    copy.hidden=!latest;
    box.textContent=latest?(stale?'Última posición':'GPS')+' · '+latest.coords.latitude.toFixed(6)+', '+latest.coords.longitude.toFixed(6)+' · ±'+Math.ceil(latest.coords.accuracy)+' m · '+clock(latest.timestamp):'Sin posición GPS';
  }
  find('[data-rm-copy]').onclick=async e=>{
    if(!latest)return;
    const b=e.currentTarget;
    try{await navigator.clipboard.writeText(find('.rm-fix').textContent);b.textContent='Copiado'}
    catch{b.textContent='Selecciona las coordenadas para copiar'}
    setTimeout(()=>{b.textContent='Copiar coordenadas'},2500);
  };
  const download=find('[data-rm-download]');
  if(download)download.onclick=async()=>{
    download.disabled=true;const original=download.textContent;
    try{
      const result=await preparePaths(route,signal,t=>download.textContent=t);
      if(!signal.aborted){await map.loadPaths();find('.rm-paths').textContent=result}
    }catch{find('.rm-paths').textContent='No se pudieron guardar caminos. El track sigue disponible.'}
    finally{download.disabled=false;download.textContent=original}
  };
  function signalLost(reason){
    suspend();stale=true;off=false;uncertain=false;displayFix();
    message(reason+(previous===null?'':' · Último km '+numberKm(d)),'lost');
    draw();
  }
  function receive(fix){
    const {coords,timestamp}=fix,now=Date.now();
    if(latest&&timestamp<latest.timestamp)return;
    if(!Number.isFinite(timestamp)||now-timestamp>30000||!Number.isFinite(coords.accuracy)||coords.accuracy>80||coords.accuracy<0){
      signalLost('Señal GPS imprecisa');return;
    }
    const dtMs=lastFix==null?0:now-lastFix;
    const pos=matchFix(points,coords,{prevD:previous,dtMs,hintD});
    if(!pos){signalLost('Sin posición fiable');return}
    if(route.mtb&&!pos.outside&&!pos.ambiguous&&!mtbPositionOK(points,coords,pos,previous,dtMs)){
      signalLost('Posición MTB dudosa');return;
    }
    if(route.mtb&&dtMs>30000)observations=[];
    const wasOff=off;
    latest=fix;nearD=pos.nearestD??null;stale=false;off=pos.outside;uncertain=pos.ambiguous;
    clearTimeout(staleTimer);
    if(off||uncertain){
      suspend();
      if(off&&!wasOff)tone('off');
      message(off?'Fuera del recorrido · '+gap(pos.off):'Varias pasadas · Progreso en pausa',off?'off':'uncertain');
    }else{
      d=clamp(pos.d);previous=d;lastFix=now;hintD=null;
      message(total-d<1?'En meta':'GPS · Km '+numberKm(d)+' · Quedan '+km(total-d),'active');
      notifyIntake();updateArrival(timestamp);
    }
    displayFix();draw();
    staleTimer=setTimeout(()=>signalLost('Sin señal GPS reciente'),Math.max(1,30000-(now-timestamp)));
  }
  function stop(messageText,pause=false){
    generation++;
    if(watch!==null){navigator.geolocation.clearWatch(watch);watch=null}
    wanted=pause;
    suspend();
    gps.setAttribute('aria-pressed',String(wanted));
    gps.classList.toggle('is-primary',!wanted);gps.querySelector('span').textContent=wanted?'Parar GPS':'Iniciar GPS';
    if(messageText)signalLost(messageText);
  }
  function start(){
    if(!navigator.geolocation){stop('GPS no disponible');return}
    if(watch!==null)return;
    wanted=true;const current=++generation;
    gps.setAttribute('aria-pressed','true');gps.classList.remove('is-primary');gps.querySelector('span').textContent='Parar GPS';
    message('Buscando señal GPS…','waiting');locate();
    try{
      const id=navigator.geolocation.watchPosition(fix=>{
        if(current===generation&&modal.open&&!document.hidden)receive(fix);
      },e=>{
        if(current!==generation||!modal.open)return;
        if(e.code===1)stop('Ubicación denegada');
        else signalLost('Buscando señal GPS…');
      },{enableHighAccuracy:true,maximumAge:5000,timeout:25000});
      if(current===generation)watch=id;else navigator.geolocation.clearWatch(id);
    }catch{stop('No se pudo activar el GPS')}
  }
  gps.onclick=()=>{
    if(wanted){stop('Seguimiento detenido');return}
    unlockAudio();start();
  };
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&wanted)stop('GPS en pausa',true);
    else if(!document.hidden&&wanted)start();
    void wake();
  },{signal});
  window.addEventListener('pagehide',()=>{if(wanted)stop('GPS en pausa',true)},{signal});
  window.addEventListener('pageshow',()=>{if(wanted&&!document.hidden)start()},{signal});
  const observer=new ResizeObserver(()=>{redrawProfile();sheet.align()});
  observer.observe(profile);observer.observe(find('.rm-scroll'));
  const exit=find('[data-rm-back]');let armed=0,closing=false;
  const disarm=()=>{clearTimeout(armed);armed=0;exit.classList.remove('is-sure');exit.querySelector('span').textContent='Salir';exit.setAttribute('aria-label','Volver')};
  signal.addEventListener('abort',()=>clearTimeout(armed),{once:true});
  modal.addEventListener('click',e=>{if(armed&&!exit.contains(e.target))disarm()},{capture:true,signal});
  function remember(){
    try{history.pushState({raceMobile:true},'');committed=true}catch{}
  }
  function finish(){
    if(closing)return;
    closing=true;
    if(committed&&history.state?.raceMobile)history.back();else modal.close();
  }
  function back(){
    if(closing||!modal.open)return;
    const action=rideBackAction({settings:!controls.hidden,expanded,inspecting:!!look,tracking:wanted,armed});
    if(action==='exit')return finish();
    // El navegador ya consumió la entrada. Reponerla solo si seguimos en ruta
    // mantiene el siguiente Atrás dentro de la sesión, sin acumular entradas.
    if(!committed)remember();
    disarm();
    if(action==='settings')return setSettings(false);
    if(action==='sheet'){setExpanded(false);(nav?bar:find('[data-rm-expand]')).focus({preventScroll:true});return}
    if(action==='locate')return locate();
    exit.classList.add('is-sure');exit.querySelector('span').textContent='¿Salir?';
    exit.setAttribute('aria-label','Pulsa otra vez para salir y parar el GPS');
    exit.focus({preventScroll:true});armed=setTimeout(disarm,4000);
  }
  remember();
  window.addEventListener('popstate',()=>{
    committed=false;
    if(closing)modal.close();else back();
  },{signal});
  exit.onclick=back;
  if(onPlannerMap)find('[data-rm-planner]').onclick=()=>{if(!wanted){toPlanner=true;finish()}};
  // El cierre nativo puede dejar de admitir preventDefault tras varios
  // Escape seguidos. Consumir la tecla antes de que el diálogo se cierre.
  modal.addEventListener('keydown',e=>{
    if(e.key!=='Escape'||e.defaultPrevented)return;
    e.preventDefault();
    if(!e.repeat)back();
  },{signal});
  modal.addEventListener('cancel',e=>{e.preventDefault();back()});
  modal.addEventListener('close',()=>{
    observer.disconnect();life.abort();stop();void wake();audio?.close().catch(()=>{});
    modal.remove();
    if(origin?.isConnected)origin.focus({preventScroll:true});
    onExit?.();
    if(toPlanner)onPlannerMap();
  },{once:true});
  setSettings(false);displayFix();layout();
}
