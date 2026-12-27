// Lectura del Brífing. Los horarios de paso son del Planner. Los cálculos de
// agua y controles mantienen el mismo margen que Bidones y Objetivos.
import {clockTime, toMinute, timeAt, distAtTime} from './logic.js';
import {esc, n1, plural} from './sheet-rows.js';

const H=3600000, DAY=24*H;
export const isUltra=ms=>Number.isFinite(ms)&&ms>=8*H;
const km=d=>n1(d/1000);
const length=d=>d<1000?Math.round(d)+' m':km(d)+' km';
const where=d=>d===0?'Salida':'Km '+km(d);
const between=(a,b)=>where(a)+(a===0?'–km ':'–')+km(b);
const duration=ms=>{
  const min=Math.round(ms/60000);
  if(min<60)return min===0&&ms>0?'<1 min':min+' min';
  return Math.floor(min/60)+' h'+(min%60?' '+min%60+' min':'');
};
const calendar=ms=>{
  const d=new Date(toMinute(ms));
  return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate());
};
export function dayClock(start,ms){
  const n=(calendar(ms)-calendar(start))/DAY;
  return clockTime(ms)+(n>0?' +'+n:'');
}

// No se prolonga la primera noche hasta meta si vuelve a amanecer.
// Anclamos al mediodía solar para que el día de la consulta sea inequívoco.
export function nightWindows(start,end,longitude,sunAt){
  if(![start,end,longitude].every(Number.isFinite)||end<start)return null;
  const shift=longitude*DAY/360,midday=(Math.floor((start+shift)/DAY)+.5)*DAY-shift;
  let cursor=start;
  const spans=[];
  for(let day=midday;day-DAY/2<end;day+=DAY){
    const sun=sunAt(day);
    if(!Number.isFinite(sun?.rise)||!Number.isFinite(sun?.set)||sun.set<=sun.rise)return null;
    if(sun.rise>cursor)spans.push({from:cursor,to:Math.min(end,sun.rise)});
    cursor=Math.max(cursor,sun.set);
    if(cursor>=end||sun.rise>=end)return spans;
  }
  if(cursor<end)spans.push({from:cursor,to:end});
  return spans;
}

// Las vistas comparten los mismos límites solares. Un tramo de noche
// sigue contando aunque la llegada ya sea después del amanecer.
export function routeLight(start,end,longitude,sunAt){
  if(![start,end,longitude].every(Number.isFinite)||end<start)return null;
  const first=sunAt(start);
  if(!first)return null;
  const nights=nightWindows(start,end,longitude,sunAt);
  if(!nights)return null;
  const finish=sunAt(end);
  if(!finish)return null;
  return {...first,nights,minutes:nights.reduce((s,n)=>s+(n.to-n.from)/60000,0),
    startsDark:start<first.rise||start>=first.set,endsDark:end<finish.rise||end>finish.set};
}

// En una salida que cambia de día, la referencia útil son los amaneceres
// y ocasos que realmente se cruzan, en su orden de paso.
export function lightLabels(start,end,sun){
  if(!sun)return [];
  if(calendar(start)===calendar(end))return [['Amanece',clockTime(sun.rise)],['Se pone el sol',clockTime(sun.set)]];
  const labels=[];
  for(const n of sun.nights){
    if(n.from>start)labels.push(['Se pone el sol',dayClock(start,n.from)]);
    if(n.to<end)labels.push(['Amanece',dayClock(start,n.to)]);
  }
  return labels;
}

// El total del Brífing y la primera recarga usan la mayor demanda acumulada
// entre esfuerzo y clima. Restamos acumulados redondeados, sin sumar máximos
// de escenarios distintos ni añadir redondeos por cada parada.
export function segmentDemand(cumulative,from,to,total,official){
  const amount=ms=>{
    const step=official&&ms<total?1:10;
    return Math.ceil(cumulative(ms)/step)*step;
  };
  return Math.max(0,amount(to)-amount(from));
}

// Solo vías identificadas. Un hueco de cobertura separa dos pistas.
export function gravelGround(segs,total){
  let known=0,pista=0,sendero=0,last=0;
  const runs=[];
  for(const s of [...segs].sort((a,b)=>a.d0-b.d0)){
    const a=Math.max(0,last,s.d0),b=Math.min(s.d1,total);
    if(!(a<b))continue;
    last=b;
    if(!['carretera','pista','sendero'].includes(s.cls)||s.miss)continue;
    known+=b-a;
    if(s.cls==='carretera')continue;
    if(s.cls==='pista')pista+=b-a;else sendero+=b-a;
    if(runs.at(-1)?.to!==a)runs.push({from:a,to:a,pista:0,sendero:0});
    const run=runs.at(-1);
    run.to=b;run[s.cls]+=b-a;
  }
  const key=runs.reduce((v,r)=>!v||r.to-r.from>v.to-v.from?r:v,null);
  return {known,pista,sendero,key};
}

// Reunir recogidas y recargas en el mismo km. Un suministro previsto
// no implica que haya agua verificada ni que se vaya a parar.
export function supplyLegs({total,water,stops=[],elapsed}){
  const items=water?water.points:stops;
  const ends=[];
  for(const p of items.filter(x=>!x.unavailable&&x.d>0&&x.d<total).sort((a,b)=>a.d-b.d)){
    const prev=ends.at(-1);
    if(prev&&prev.d===p.d){
      prev.confirmed=prev.confirmed&&p.confirmed;
      prev.name||=p.name||p.font;
    }else ends.push({d:p.d,name:p.name||p.font||(water?(p.ml!=null?'Recogida':'Recarga'):'Parada'),ms:p.ms,confirmed:p.confirmed});
  }
  ends.push({d:total,name:'Meta',ms:water?.total,finish:true});
  return ends.map((end,i)=>{
    const from=ends[i-1]?.d||0,ms0=ends[i-1]?.ms||0;
    return {...end,from,to:end.d,fromName:ends[i-1]?.name||'Salida',span:elapsed(end.d)-elapsed(from),
      need:water?.demand(ms0,end.ms),ms0};
  });
}

export function distancePlan({pace,points,tl,start,water,segments=[],sunAt,controls=[],stops=[],waterEnd}){
  const gravel=pace?.profile==='gravel',ultra=isUltra(tl.total);
  if(!gravel&&!ultra)return null;
  const total=points.at(-1).d,end=start+tl.total;
  const elapsed=d=>d===total?tl.total:timeAt(points,tl.t,d);
  const at=d=>dayClock(start,start+elapsed(d));
  const dw=tl.t.dw||[],paused=dw.reduce((s,p)=>s+p.ms,0);
  const ground=gravel?gravelGround(segments,total):null;
  // Las pausas del motor solo conservan distancia y tiempo. En Sencilla
  // identifica las que corresponden a un puesto sin dar por hecho que hay agua.
  const names=new Map(stops.filter(s=>s.stop>0&&s.name).map(s=>[s.d,s.name]));
  const legs=supplyLegs({total,water,stops:dw.filter(s=>s.ms>0).map(s=>({...s,name:names.get(s.d)||s.name})),elapsed});
  const w=water?.assessment;
  const out=w?.state==='pending'?w.confirmedRunOut:w?.state==='deficit'&&!w.over?w.runOut:null;
  const problem=Number.isFinite(out)?legs.find(l=>out>=l.ms0&&out<l.ms):null;
  const longest=legs.reduce((a,b)=>a.span>=b.span?a:b);
  const key=problem||longest;
  const track=!ultra&&ground?.key;
  const highlight=track||(legs.length>1?key:null);
  const nights=nightWindows(start,end,points[0].lon,sunAt)?.map(n=>({...n,
    a:distAtTime(points,tl.t,n.from-start),b:distAtTime(points,tl.t,n.to-start)}))??null;
  const dark=nights?.reduce((s,n)=>s+n.to-n.from,0)??null;
  const limit=controls.filter(c=>Number.isFinite(c.margin)).sort((a,b)=>a.margin-b.margin)[0];
  return {gravel,ultra,start,end,total,at,elapsed,paused,ground,legs,water,key,track,highlight,nights,dark,limit,
    outD:Number.isFinite(out)?waterEnd(out):null,problem};
}

const action=(go,title,detail,warning=false)=>`<button type="button" class="tv-row" data-act="planner-link" data-pv="${go}"><span>
  <b class="tv-label${warning?' distance-warn':''}">${esc(title)}</b><span class="tv-meta">${esc(detail)}</span></span><span aria-hidden="true">›</span></button>`;

export function distanceHtml(plan,{open=false,volume,prudent=false,compact=false}={}){
  if(!plan)return '';
  const {start,end,ground,ultra,total,water,legs,track,key,at,nights,dark,paused,limit,outD,problem}=plan;
  const label=ultra?(ground?'Gravel · Ultradistancia':'Ultradistancia'):'Gravel';
  const w=water?.assessment,deficit=w?.state==='deficit',focus=track||key;
  const heading=track?'Tramo continuo más largo de pista o sendero':
    !water?(legs.length>1?'Más tiempo entre paradas':'Sin paradas programadas'):problem?'Primer tramo a revisar':legs.length>1?'Más tiempo entre recargas':'Sin recargas previstas';
  const groundInfo=ground?.known?[
    length(ground.pista)+' de pista',length(ground.sendero)+' de sendero',
    total-ground.known>=1?length(total-ground.known)+' sin clasificar':''
  ].filter(Boolean).join(' · '):'Sin datos de firme del mapa';
  const waterNote=!water?'Autonomía sin calcular':w.over?'Revisa los portabidones':
    outD!=null?(deficit?'Faltaría agua desde el km ':'Sin las recargas por confirmar, faltaría agua desde el km ')+km(outD):
    legs.length>1?'Primera recarga en el km '+km(legs[0].to)+' · '+at(legs[0].to):'Sin recargas previstas';
  const keyInfo=track?[track.pista?length(track.pista)+' de pista':'',track.sendero?length(track.sendero)+' de sendero':''].filter(Boolean).join(' · '):
    legs.length>1?key.fromName+' → '+key.name+(Number.isFinite(key.need)?' · '+volume(key.need)+' previstos':''):
    ground?groundInfo:!water?'Sin plan de bebida':volume(key.need)+' previstos en ruta';
  const next=track&&water?legs.find(l=>!l.finish&&l.to>=track.from&&l.to<=track.to):null;
  const shortfall=deficit&&problem&&outD!=null&&outD<problem.to;
  const cue=shortfall?'El agua se agotaría '+length(problem.to-outD)+' antes de '+(problem.finish?'meta':track?problem.name:'la recarga del km '+km(problem.to)):
    next?'Km '+km(next.to)+' · '+next.name+(next.confirmed?' · Agua registrada':' · Por confirmar'):
    w?.over||outD!=null?waterNote:'';
  const title=track||legs.length>1?between(focus.from,focus.to):length(total);
  const nightInfo=dark===null?'Sin datos de luz':dark?duration(dark)+' sin luz solar':'Todo el recorrido de día';
  const times=at(focus.from)+'–'+at(focus.to);
  const hint=track||legs.length>1?length(focus.to-focus.from)+' · '+times:times;
  const summary=plural(legs.length,'tramo','tramos')+' · '+(ultra?'Llegada '+dayClock(start,end):nightInfo);
  const legRows=legs.map(l=>`<li${l===problem?' class="is-critical"':''}>
    <span><b class="tv-label">${esc(l.name)}</b><span class="tv-meta">${esc([where(l.to),duration(l.span),l===problem?'Revisar tramo':'',l.finish||!water?'':l.confirmed?'Agua registrada':'Por confirmar'].filter(Boolean).join(' · '))}</span></span>
    <span><b>${esc(at(l.to))}</b>${Number.isFinite(l.need)?`<span class="tv-meta">${esc(volume(l.need))}</span>`:''}</span></li>`).join('');
  const marked=limit?(limit.goal?'Meta':limit.name||'Control')+' · '+(limit.margin<0?Math.ceil(-limit.margin/60000)+' min tarde':Math.floor(limit.margin/60000)+' min de margen'):'';
  const nightText=nights?.length?nights.map(n=>{
    const last=water&&n.from>start?legs.findLast(l=>!l.finish&&l.to<=n.a):null;
    return dayClock(start,n.from)+'–'+dayClock(start,n.to)+' · '+between(n.a,n.b)+
      (last?' · Última recarga prevista antes del ocaso en el km '+km(last.to)+(last.confirmed?'':' (por confirmar)'):'');
  }).join(' / '):
    dark===null?'Revisa la hora de salida':'Salida '+at(0)+' · Llegada '+dayClock(start,end);
  const details=`${ground?action('firme','Firme de toda la ruta',groundInfo+(ultra&&ground.key?' · Tramo continuo más largo de pista o sendero · '+between(ground.key.from,ground.key.to):'')):''}
    ${action('!start-calendar',nightInfo,nightText)}
    ${limit?action('!deadlines',marked,where(limit.d)+' · Límite '+dayClock(start,limit.at)+(prudent?' · Margen conservador':''),limit.margin<0):''}
    ${action('f-paradas',water?'Recargas y paradas':'Paradas previstas',duration(paused)+' de paradas programadas · Editar paradas')}
    ${water?action(water.official?'f-paradas':'f-bidones',waterNote,'Bebida estimada por tramo'+(prudent?' con el horario conservador':'')+' · Revisar '+(water.official?'puestos':'bidones'),deficit):''}
    <ol class="distance-legs" aria-label="Llegada a cada punto">${legRows}</ol>`;
  const lead=`<div class="distance-lead">
    <div><h3 class="tv-section">${label}</h3>${ultra?`<span class="tv-state">${esc(nightInfo)}</span>`:''}</div>
    <p class="tv-meta">${esc(heading)}</p>
    <div><b class="tv-value">${esc(title)}</b><b class="distance-time">${esc(duration(plan.elapsed(focus.to)-plan.elapsed(focus.from)))}</b></div>
    <p class="tv-label">${esc(hint)}</p><p class="tv-meta">${esc(keyInfo)}</p>
    ${cue?`<p class="tv-label${deficit?' distance-warn':''}">${esc(cue)}</p>`:''}
  </div>`;
  return `<section class="bf-distance tv-panel tv-ui" aria-label="${label}">${compact?'':lead}
    <details class="distance-details" ${open?'open':''}><summary class="tv-row"><span class="tv-label">${esc((compact?label+' · ':'')+summary)}</span></summary>
    ${compact?lead:''}${details}</details></section>`;
}
