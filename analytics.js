// Analytics: referencia congelada, comparación de intervalos reconocidos y
// logística estimada. Todo en metros y milisegundos. Sin efectos sobre Planner.
import { matchRide, timeAt, pointAt, timeCalibrationSample } from './logic.js';

const copy = v => JSON.parse(JSON.stringify(v));
const finite = Number.isFinite;
const round = v => Math.round(v);
export const clock = ms => finite(ms) ? [Math.floor(Math.abs(round(ms/1000))/3600), Math.floor(Math.abs(round(ms/1000))/60)%60, Math.abs(round(ms/1000))%60].map(n=>String(n).padStart(2,'0')).join(':') : '—';
export const delta = ms => finite(ms) ? (round(ms/1000)>0?'+':round(ms/1000)<0?'−':'')+clock(ms) : '—';
// Identidad del contenido, no el checksum corto del Garmin. Conserva todas las
// versiones y permite repetir una exportación sin duplicar la referencia.
export function fingerprint(value) {
  const s=typeof value==='string'?value:JSON.stringify(value);
  let a=2166136261,b=0x9e3779b9;
  for(let i=0;i<s.length;i++){a=Math.imul(a^s.charCodeAt(i),16777619);b=Math.imul(b^s.charCodeAt(i),2246822519);}
  return (a>>>0).toString(16).padStart(8,'0')+(b>>>0).toString(16).padStart(8,'0');
}
function movement(points,tl) {
  const stops=tl.t.dw||[];
  // timeAt en el punto exacto de una parada devuelve la llegada.
  return points.map(p=>timeAt(points,tl.t,p.d)-stops.reduce((s,w)=>s+(w.d<p.d?w.ms:0),0));
}
export function freezePlan({routeId,name,start,mode,points,timeline,baseline,pace,surfaces=[],stops=[],climbs=[],raceId=null,source='guardado',head=null,hasEle=true,calibrationModel=0}) {
  if(!points?.length||!timeline?.t||!baseline?.t||!finite(timeline.total)||timeline.total<=0) throw Error('Horario no disponible');
  const p=points.map(q=>({lat:q.lat,lon:q.lon,d:q.d,es:hasEle&&finite(q.es)?q.es:null}));
  const stopMap=new Map();
  for(const w of timeline.t.dw||[]){
    const previous=stopMap.get(w.d), names=stops.filter(s=>Math.abs(s.d-w.d)<25).map(s=>s.name).filter(Boolean);
    stopMap.set(w.d,{d:w.d,ms:(previous?.ms||0)+w.ms,name:names[0]||'Parada prevista'});
  }
  const plan={version:1,calibrationModel,routeId,name,start,mode,source,raceId,head,pace:copy(pace),points:p,
    moving:movement(points,timeline),base:movement(points,baseline),total:timeline.total,stops:[...stopMap.values()].sort((a,b)=>a.d-b.d),
    surfaces:copy(surfaces),climbs:copy(climbs),watts:Array.from(timeline.seg?.w||[])};
  return {...plan,id:fingerprint(plan),createdAt:Date.now()};
}
const at=(p,values,d)=>timeAt(p,values,d);
const dist=(a,b)=>Math.hypot((a.lat-b.lat)*110540,(a.lon-b.lon)*111320*Math.cos((a.lat+b.lat)*Math.PI/360));
export function validateRide(ride) {
  if(ride.length<10)throw Error('El archivo necesita al menos 10 puntos con posición y hora.');
  if(ride.length>300000)throw Error('La actividad supera el límite de 300.000 puntos.');
  const out=[];
  for(const p of ride){
    if(!finite(p.lat)||!finite(p.lon)||Math.abs(p.lat)>90||Math.abs(p.lon)>180||!finite(p.t))throw Error('Posición u hora inválida.');
    if(out.length&&p.t<out.at(-1).t)throw Error('La actividad tiene horas desordenadas.');
    if(out.length&&p.t===out.at(-1).t)continue;
    out.push({...p,w:finite(p.w)&&p.w>=0&&p.w<=3000?p.w:null});
  }
  if(out.length<10||out.at(-1).t-out[0].t>7*86400000)throw Error('Duración de la actividad inválida.');
  return out;
}
// Las pausas son estimadas por posiciones casi inmóviles durante >=30s.
// No usar velocidad baja como criterio: un sendero lento sigue siendo marcha.
function stationary(ride){
  const flags=new Uint8Array(ride.length);
  for(let i=0;i<ride.length-1;){
    let j=i+1;
    while(j<ride.length&&ride[j].t-ride[j-1].t<=60e3&&dist(ride[i],ride[j])<=8)j++;
    if(j>i+1&&ride[j-1].t-ride[i].t>=30e3){flags.fill(1,i+1,j);i=j-1;}
    else i++;
  }
  return flags;
}
function movingDistance(plan,d0,d1){
  return Math.max(0,at(plan.points,plan.moving,d1)-at(plan.points,plan.moving,d0));
}
// Integra la potencia prevista solo en la parte reconocida de la ruta.
function plannedPowerSpan(plan,a,b){
  const pts=plan.points;
  if(!(b>a))return null;
  let lo=1,hi=pts.length;
  while(lo<hi){const mid=(lo+hi)>>1;if(pts[mid].d<=a)lo=mid+1;else hi=mid;}
  let sum=0,ms=0;
  for(let i=lo;i<pts.length&&pts[i-1].d<b;i++){
    const x=pts[i-1],y=pts[i],len=Math.min(b,y.d)-Math.max(a,x.d);
    if(!(len>0))continue;
    const w=plan.watts[i-1],dt=(plan.moving[i]-plan.moving[i-1])*len/(y.d-x.d);
    if(!finite(w)||w<0||!finite(dt)||dt<0)return null;
    sum+=w*dt;ms+=dt;
  }
  return ms>0?{sum,ms}:null;
}
function powerTotals(){return {recorded:0,planned:0,recordedMs:0,plannedMs:0};}
function addPower(t,plan,a,b,realMs,w){
  if(!(b>a&&realMs>0&&finite(w)))return;
  const span=plannedPowerSpan(plan,a,b);
  if(!span)return;
  t.recorded+=w*realMs;t.recordedMs+=realMs;
  t.planned+=span.sum;t.plannedMs+=span.ms;
}
function finishPower(t,moving){
  return {
    measured:t.recordedMs?t.recorded/t.recordedMs:null,
    planned:t.plannedMs?t.planned/t.plannedMs:null,
    coverage:moving>0?Math.min(1,t.recordedMs/moving):0,
    matchedMs:t.recordedMs,
  };
}
const labels={carretera:'Carretera',pista:'Pista',sendero:'Sendero','':'Sin firme confirmado'};
export function analyzeRide(plan,input,{name='Actividad'}={}){
  const ride=validateRide(input), p=plan.points, total=p.at(-1).d, elapsed=ride.at(-1).t-ride[0].t;
  const m=matchRide(p,ride), idx=new Map(ride.map((r,i)=>[r.t,i])), flags=stationary(ride);
  if(m.pts.length<10)throw Error('No se ha reconocido el recorrido. Comprueba el sentido y la versión del plan.');
  // matchRide proyecta ya sobre el segmento, con continuidad de recorrido.
  const projected=m.pts;
  let moving=0,stopped=0,reference=0,base=0,distance=0,knownMs=0,wSum=0,wTime=0;
  const intervals=[],pauses=[],ranges=[],series=[],plannedStops=new Set(),power=powerTotals();
  const offFrac=m.off/m.n;
  // De cada intervalo solo se atribuye tiempo al recorrido si los dos puntos
  // son consecutivos en el registro, el salto es verosímil y no hay hueco GPS.
  for(let i=1;i<projected.length;i++){
    const a=projected[i-1],b=projected[i],dt=b.t-a.t,dd=b.d-a.d,k=idx.get(b.t),gap=dt>60e3||k!==idx.get(a.t)+1||dd>Math.max(180,dt/1000*35+50);
    if(gap){series.push({d:b.d,gap:true});continue;}
    const pause=!!flags[k]&&dd<=30, realMove=pause?0:dt, realStop=pause?dt:0;
    knownMs+=dt;moving+=realMove;stopped+=realStop;
    const plannedMove=movingDistance(plan,a.d,b.d);
    const baseMove=Math.max(0,at(p,plan.base,b.d)-at(p,plan.base,a.d));
    reference+=plannedMove;base+=baseMove;
    distance+=dd;
    if(dd>0){
      const last=ranges.at(-1);
      if(last&&Math.abs(last.b-a.d)<.01)last.b=b.d;else ranges.push({a:a.d,b:b.d});
    }
    let ps=0;
    plan.stops.forEach((s,j)=>{if(!plannedStops.has(j)&&a.d<=s.d&&b.d>s.d){plannedStops.add(j);ps+=s.ms;}});
    if(realMove&&finite(b.w)){wSum+=b.w*dt;wTime+=dt;}
    const comparablePower=dt<=10000&&finite(a.w)&&finite(b.w)?b.w:null;
    addPower(power,plan,a.d,b.d,realMove,comparablePower);
    intervals.push({a:a.d,b:b.d,ms:realMove,plan:plannedMove,base:baseMove,w:b.w,comparablePower,stop:realStop});
    if(pause){
      const last=pauses.at(-1);
      if(last&&last.end===a.t){last.end=b.t;last.ms+=dt;}
      else pauses.push({d:a.d,ms:dt,start:a.t,end:b.t});
    }
    const plannedStopMs=[...plannedStops].reduce((s,j)=>s+plan.stops[j].ms,0);
    series.push({d:b.d,moving:moving-reference,total:moving+stopped-reference-plannedStopMs});
  }
  const coverage=Math.min(1,distance/total), unknown=Math.max(0,elapsed-knownMs);
  if(coverage<.01||reference<=0)throw Error('No hay suficiente distancia común fiable para comparar.');
  const stopRows=plan.stops.map((s,j)=>({...s,covered:plannedStops.has(j),actual:0}));
  const pauseRows=[];
  for(const q of pauses){
    let best=-1,near=151;
    stopRows.forEach((s,i)=>{const dd=Math.abs(s.d-q.d);if(s.covered&&dd<near){best=i;near=dd;}});
    if(best>=0)stopRows[best].actual+=q.ms;else pauseRows.push({d:q.d,ms:0,actual:q.ms,covered:true,name:'Parada adicional estimada'});
  }
  const plannedStop=stopRows.filter(s=>s.covered).reduce((a,s)=>a+s.ms,0);
  const surfaceRows=Object.entries(labels).map(([cls,label])=>({cls,label,distance:0,plan:0,base:0,real:0,wSum:0,wTime:0,firstD:null}));
  // Solo firme confirmado; lo desconocido se contabiliza aparte.
  const surf=plan.surfaces.filter(s=>s.cls&&labels[s.cls]).sort((a,b)=>a.d0-b.d0);
  for(const it of intervals){
    const len=it.b-it.a;if(!len)continue;
    let left=len,end=it.a;
    const add=(row,dd)=>{if(row.firstD===null)row.firstD=it.a;const f=dd/len;row.distance+=dd;row.plan+=it.plan*f;row.base+=it.base*f;row.real+=it.ms*f;if(finite(it.w)){row.wSum+=it.w*it.ms*f;row.wTime+=it.ms*f;}};
    for(const s of surf){
      if(s.d1<=end)continue;if(s.d0>=it.b)break;
      const a=Math.max(end,s.d0),b=Math.min(it.b,s.d1);
      if(b>a){add(surfaceRows.find(r=>r.cls===s.cls),b-a);left-=b-a;end=b;}
    }
    if(left>0)add(surfaceRows.at(-1),left);
  }
  // Tramos por subida (sin atribuir huecos). Potencia planificada ponderada
  // por tiempo de marcha, medida solo donde hay muestras válidas.
  const sections=plan.climbs.map(c=>{
    let real=0,prev=0,length=0,sum=0,wt=0;const sectionPower=powerTotals();
    for(const it of intervals){
      const dd=it.b-it.a,over=Math.max(0,Math.min(c.end,it.b)-Math.max(c.start,it.a));
      if(!dd||!over)continue;const f=over/dd;length+=over;real+=it.ms*f;prev+=it.plan*f;
      if(finite(it.w)){sum+=it.w*it.ms*f;wt+=it.ms*f;}
      addPower(sectionPower,plan,Math.max(c.start,it.a),Math.min(c.end,it.b),it.ms*f,it.comparablePower);
    }
    return {...c,distance:length,plan:prev,real,watts:wt?sum/wt:null,powerComparison:finishPower(sectionPower,real)};
  }).filter(c=>c.distance>0);
  // Limitar puntos de dibujo sin perder los cortes de señal.
  const step=Math.max(1,Math.ceil(series.length/400));
  const graph=series.filter((q,i)=>q.gap||series[i-1]?.gap||series[i+1]?.gap||i%step===0||i===series.length-1);
  const warn=[];
  if(coverage<.98)warn.push('Comparación parcial del recorrido reconocido.');
  if(offFrac>.1)warn.push('Hay puntos fuera del recorrido planificado.');
  if(unknown>0)warn.push('Tiempo sin clasificar por huecos o tramos fuera de la ruta.');
  if(plan.source==='reconstruido')warn.push('Referencia reconstruida con los ajustes actuales.');
  const c={coverage,offFrac,planMoving:base,realMoving:moving,t0:ride[0].t,warn:warn.slice()};
  return {version:1,id:fingerprint([ride[0].t,ride.at(-1).t,ride.length,ride.filter((_,i)=>i%Math.max(1,Math.floor(ride.length/50))===0).map(q=>[q.lat,q.lon,q.t])]),
    planId:plan.id,name,at:ride[0].t,createdAt:Date.now(),routeName:plan.name,elapsed,coverage,offFrac,distance,unknown,moving,stopped,reference,plannedStop,
    watts:wTime?wSum/wTime:null,powerComparison:finishPower(power,moving),graph,ranges,stopRows:[...stopRows,...pauseRows].sort((a,b)=>a.d-b.d),surfaceRows:surfaceRows.filter(s=>s.distance>0).map(({wSum,wTime,...s})=>({...s,watts:wTime?wSum/wTime:null})),sections,warn,c};
}
/** Comparación hipotética de las pausas, siempre dentro del tramo común. */
export function stopScenario(report){
  if(!(report.plannedStop>0))return null;
  const recorded=report.moving+report.stopped,simulated=report.moving+report.plannedStop;
  return {recorded,simulated,difference:simulated-(report.reference+report.plannedStop)};
}
export function calibrationCandidate(report,plan,{comparable=false,group=false}={}){
  if(plan.calibrationModel!==4||plan.source==='reconstruido'||report.unknown>0||plan.head>15)return null;
  // La previsión congelada corresponde a un horario concreto.
  if(!Number.isFinite(plan.start)||!Number.isFinite(report.c?.t0)||Math.abs(report.c.t0-plan.start)>30*60000)return null;
  const sample=timeCalibrationSample(report.c,plan.pace,{comparable,group});
  if(!sample)return null;
  const terrain={};
  for(const row of report.surfaceRows||[]){
    if(!['carretera','pista','sendero'].includes(row.cls)||row.distance<2000||row.base<600000)continue;
    const relative=row.real/row.base/sample.ratio;
    if(relative>=.6&&relative<=1.8)terrain[row.cls]=relative;
  }
  return {...sample,terrain};
}
export function planPower(plan,a,b){
  let sum=0,ms=0;
  for(let i=1;i<plan.points.length;i++){
    const x=plan.points[i-1],y=plan.points[i],len=Math.max(0,Math.min(b,y.d)-Math.max(a,x.d));
    if(len&&finite(plan.watts[i-1])){const dt=(plan.moving[i]-plan.moving[i-1])*len/(y.d-x.d);sum+=dt*plan.watts[i-1];ms+=dt;}
  }
  return ms?sum/ms:null;
}
export { pointAt };
