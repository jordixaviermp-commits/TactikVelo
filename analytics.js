// Analytics: referencia congelada, comparación de intervalos reconocidos y
// logística estimada. Todo en metros y milisegundos. Sin efectos sobre Planner.
import { matchRide, timeAt, pointAt, timeCalibrationSample, indexAt } from './logic.js';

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
const labels={carretera:'Carretera',pista:'Pista',sendero:'Sendero','':'Sin firme confirmado'};
// Cada puerto conserva su principio y su cima. Los demás sectores se
// dividen por distancia, evitando parciales minúsculos al final de la ruta.
function splitCuts(plan) {
  const total=plan.points.at(-1).d;
  const regular=String(plan.pace?.profile).startsWith('road')?10000:5000;
  const step=Math.max(total/400,Math.min(regular,Math.max(500,Math.ceil(total/2000)*500)));
  const cuts=new Set([total]);
  for(const c of plan.climbs){
    if(c.start>0&&c.start<total)cuts.add(c.start);
    if(c.end>0&&c.end<total)cuts.add(c.end);
  }
  for(let i=1;i*step<total-step*.2;i++){
    const d=i*step;
    if(!plan.climbs.some(c=>d>c.start-step*.2&&d<c.end+step*.2))cuts.add(d);
  }
  return [...cuts].sort((a,b)=>a-b);
}
function segmentInfo(plan,start,end) {
  const climb=plan.climbs.find(c=>start>=c.start&&end<=c.end);
  if(climb&&end>start)return {name:climb.name||'Subida',type:'subida'};
  if(start===end)return {name:'Tiempo en el punto',type:'tramo'};
  const points=plan.points;
  if(!finite(points[indexAt(points,start)].es)||!finite(points[indexAt(points,end)].es))return {name:'Tramo',type:'tramo'};
  const slope=(pointAt(points,end).es-pointAt(points,start).es)/(end-start);
  if(slope<-.015)return {name:'Bajada',type:'bajada'};
  if(slope>.015)return {name:'Subida',type:'subida'};
  return {name:'Llano',type:'llano'};
}

// La curva sirve para inspeccionar, nunca para calcular los parciales.
// Conservamos los dos extremos de cada corte y de cada pausa al reducirla.
function reducedGraph(series) {
  if(series.length<=401)return series;
  const fixed=series.filter(q=>q.keep||q.gap).length;
  const step=Math.ceil((series.length-fixed)/Math.max(1,401-fixed));
  let n=0;
  return series.filter(q=>q.keep||q.gap||(fixed<401&&n++%step===0));
}

// Una sola pasada ordenada. Los cortes de señal abren otro parcial incluso
// si el GPS regresa al mismo metro. Una pausa en un límite corresponde al
// tramo que sale de ese punto (salvo al final del registro).
function splitReport(plan,intervals,stopRows){
  const cuts=splitCuts(plan), splits=[],series=[];
  const surfaceRows=Object.entries(labels).map(([cls,label])=>({cls,label,distance:0,plan:0,base:0,real:0,wSum:0,wTime:0,firstD:null}));
  const bySurface=new Map(surfaceRows.map(row=>[row.cls,row]));
  const surf=plan.surfaces.filter(s=>s.cls&&bySurface.has(s.cls)).sort((a,b)=>a.d0-b.d0);
  const dwells=stopRows.filter(s=>s.covered&&s.ms>0);
  let sel=0,si=0,di=0,row,range,limit,shares;
  let real=0,planned=0,moving=0,reference=0,inPause=false;
  function sample(d,keep){
    // Para varios registros en el mismo metro bastan la llegada y la
    // salida. El lector del cursor muestra el último valor de cada d.
    const prev=series.at(-1),earlier=series.at(-2);
    if(prev?.d===d&&!prev.gap){
      // El GPS a baja velocidad puede repetir muchos metros. Un punto
      // repetido por sí solo no obliga a conservarlo en el gráfico.
      if(earlier?.d===d&&!earlier.gap)keep=series.pop().keep||keep;
    }
    series.push({d,plan:planned,real,moving:moving-reference,total:real-planned,keep});
  }
  function begin(a){
    while(cuts[sel]<=a)sel++;
    limit=Math.min(range.b,cuts[sel]??range.b);
    row={start:a,end:limit,distance:limit-a,...segmentInfo(plan,a,limit),moving:0,reference:0,stopped:0,plannedStop:0,
      wTime:0,wSum:0,planWatts:planPower(plan,a,limit),cls:''};
    splits.push(row);
    shares=new Map();
  }
  // Reparto por firme sobre los metros observados. Un intervalo sin avance
  // puede tener tiempo en marcha, pero no aporta distancia de superficie.
  function surfaces(a,b,ms,w){
    const add=(cls,x,y)=>{
      if(y<=x)return;
      const r=bySurface.get(cls),dt=ms*(y-x)/(b-a);
      if(r.firstD===null)r.firstD=x;
      r.distance+=y-x;r.real+=dt;r.plan+=movingDistance(plan,x,y);
      r.base+=Math.max(0,at(plan.points,plan.base,y)-at(plan.points,plan.base,x));
      if(finite(w)){r.wSum+=w*dt;r.wTime+=dt;}
      const len=(shares.get(cls)||0)+(y-x);
      shares.set(cls,len);
      if(len>row.distance/2)row.cls=cls;
    };
    let x=a;
    while(si<surf.length&&surf[si].d1<=a)si++;
    for(let i=si;i<surf.length&&surf[i].d0<b&&x<b;i++){
      const s=surf[i],y=Math.min(b,s.d1);
      if(y<=x||y<=s.d0)continue;
      if(s.d0>x)add('',x,s.d0);
      add(s.cls,Math.max(x,s.d0),y);
      x=y;
    }
    if(x<b)add('',x,b);
  }
  for(const it of intervals){
    if(range!==it.range){
      if(range)series.push({d:it.a,gap:true});
      range=it.range;
      sample(it.a,true);
      begin(it.a);
    }
    if(inPause!==(it.stop>0))series.at(-1).keep=true;
    inPause=it.stop>0;
    let a=it.a;
    do{
      if(a>=limit&&a<range.b)begin(a);
      const b=Math.min(it.b,limit);
      const f=it.b===it.a?1:(b-a)/(it.b-it.a);
      const move=it.ms*f,stop=it.stop*f,ref=movingDistance(plan,a,b);
      let dwell=0;
      while(di<dwells.length&&dwells[di].d<b)dwell+=dwells[di++].ms;
      // Si hay muestras quietas en el punto exacto, descontar la pausa
      // prevista allí mismo para evitar un falso pico al volver a pedalear.
      if(stop&&b===a&&a<range.b&&dwells[di]?.d===a)dwell+=dwells[di++].ms;
      row.moving+=move;row.stopped+=stop;row.reference+=ref;row.plannedStop+=dwell;
      moving+=move;reference+=ref;real+=move+stop;planned+=ref+dwell;
      if(finite(it.w)){row.wSum+=it.w*move;row.wTime+=move;}
      surfaces(a,b,move,it.w);
      if(dwell)series.at(-1).keep=true;
      sample(b,b===limit||dwell>0);
      a=b;
    }while(a<it.b);
  }
  // Una subida recortada solo compara potencia y tiempo en la parte común.
  // Los cortes de todos los puertos ya están presentes en los parciales.
  const sections=plan.climbs.map(c=>{
    const pieces=splits.filter(r=>r.distance>0&&r.start>=c.start&&r.end<=c.end);
    if(!pieces.length)return null;
    let distance=0,real=0,prev=0,sum=0,wt=0,target=0,pt=0;
    for(const r of pieces){
      distance+=r.distance;real+=r.moving;prev+=r.reference;sum+=r.wSum;wt+=r.wTime;
      if(finite(r.planWatts)){target+=r.planWatts*r.reference;pt+=r.reference;}
    }
    return {...c,distance,real,plan:prev,watts:wt?sum/wt:null,planWatts:pt?target/pt:null,firstD:pieces[0].start,lastD:pieces.at(-1).end};
  }).filter(Boolean);
  const power=({wTime,wSum,...r})=>({...r,watts:wTime?wSum/wTime:null});
  return {
    graph:reducedGraph(series).map(({keep,...q})=>q),
    splits:splits.map(r=>({...power(r),plan:r.reference+r.plannedStop,real:r.moving+r.stopped})),
    surfaceRows:surfaceRows.filter(s=>s.distance>0).map(power),sections
  };
}

export function analyzeRide(plan,input,{name='Actividad'}={}){
  const ride=validateRide(input), p=plan.points, total=p.at(-1).d, elapsed=ride.at(-1).t-ride[0].t;
  const m=matchRide(p,ride), idx=new Map(ride.map((r,i)=>[r.t,i])), flags=stationary(ride);
  if(m.pts.length<10)throw Error('No se ha reconocido el recorrido. Comprueba el sentido y la versión del plan.');
  // matchRide proyecta ya sobre el segmento, con continuidad de recorrido.
  const projected=m.pts;
  let moving=0,stopped=0,reference=0,base=0,distance=0,knownMs=0,wSum=0,wTime=0;
  const intervals=[],pauses=[],ranges=[];
  const stopRows=plan.stops.map(s=>({...s,covered:false,actual:0})).sort((a,b)=>a.d-b.d);
  const offFrac=m.off/m.n;
  let afterGap=true,nextStop=0;
  // De cada intervalo solo se atribuye tiempo al recorrido si los dos puntos
  // son consecutivos en el registro, el salto es verosímil y no hay hueco GPS.
  for(let i=1;i<projected.length;i++){
    const a=projected[i-1],b=projected[i],dt=b.t-a.t,dd=b.d-a.d,k=idx.get(b.t),gap=dt>60e3||k!==idx.get(a.t)+1||dd>Math.max(180,dt/1000*35+50);
    if(gap){afterGap=true;continue;}
    const pause=!!flags[k]&&dd<=30, realMove=pause?0:dt, realStop=pause?dt:0;
    knownMs+=dt;moving+=realMove;stopped+=realStop;
    reference+=movingDistance(plan,a.d,b.d);
    base+=Math.max(0,at(p,plan.base,b.d)-at(p,plan.base,a.d));
    distance+=dd;
    if(afterGap)ranges.push({a:a.d,b:b.d});
    else ranges.at(-1).b=b.d;
    afterGap=false;
    while(nextStop<stopRows.length&&stopRows[nextStop].d<b.d){
      const s=stopRows[nextStop++];
      s.covered=s.d>=a.d;
    }
    if(realMove&&finite(b.w)){wSum+=b.w*dt;wTime+=dt;}
    intervals.push({a:a.d,b:b.d,ms:realMove,w:b.w,stop:realStop,range:ranges.at(-1)});
    if(pause){
      const last=pauses.at(-1);
      if(last&&last.end===a.t){last.end=b.t;last.ms+=dt;}
      else pauses.push({d:a.d,ms:dt,start:a.t,end:b.t});
    }
  }
  const coverage=Math.min(1,distance/total), unknown=Math.max(0,elapsed-knownMs);
  if(coverage<.01||reference<=0)throw Error('No hay suficiente distancia común fiable para comparar.');
  const pauseRows=[];
  for(const q of pauses){
    let best=-1,near=151;
    stopRows.forEach((s,i)=>{const dd=Math.abs(s.d-q.d);if(s.covered&&dd<near){best=i;near=dd;}});
    if(best>=0)stopRows[best].actual+=q.ms;else pauseRows.push({d:q.d,ms:0,actual:q.ms,covered:true,name:'Parada adicional estimada'});
  }
  const plannedStop=stopRows.filter(s=>s.covered).reduce((a,s)=>a+s.ms,0);
  const details=splitReport(plan,intervals,stopRows);
  const warn=[];
  // Respetar los límites del formato de copia incluso si el archivo
  // alterna miles de veces entre muestras fiables e interrupciones.
  if(details.graph.length>10000){
    const first=details.graph[0],last=details.graph.at(-1);
    details.graph=[first,{d:last.d,gap:true},last];
    warn.push('Demasiados cortes de GPS para dibujar la curva completa.');
  }
  if(details.splits.length>5000){
    details.splits=[];
    warn.push('Demasiados cortes de GPS para desglosar los parciales.');
  }
  if(coverage<.98)warn.push('Comparación parcial del recorrido reconocido.');
  if(offFrac>.1)warn.push('Hay puntos fuera del recorrido planificado.');
  if(unknown>0)warn.push('Tiempo sin clasificar por huecos o tramos fuera de la ruta.');
  if(plan.source==='reconstruido')warn.push('Referencia reconstruida con los ajustes actuales.');
  const c={coverage,offFrac,planMoving:base,realMoving:moving,t0:ride[0].t,warn:warn.slice()};
  return {version:1,id:fingerprint([ride[0].t,ride.at(-1).t,ride.length,ride.filter((_,i)=>i%Math.max(1,Math.floor(ride.length/50))===0).map(q=>[q.lat,q.lon,q.t])]),
    planId:plan.id,name,at:ride[0].t,createdAt:Date.now(),routeName:plan.name,elapsed,coverage,offFrac,distance,unknown,moving,stopped,reference,plannedStop,
    watts:wTime?wSum/wTime:null,...(input.session?{session:copy(input.session)}:{}),...details,ranges,stopRows:[...stopRows,...pauseRows].sort((a,b)=>a.d-b.d),warn,c};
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
  for(let i=Math.max(1,indexAt(plan.points,a));i<plan.points.length&&plan.points[i-1].d<b;i++){
    const x=plan.points[i-1],y=plan.points[i],len=Math.max(0,Math.min(b,y.d)-Math.max(a,x.d));
    if(len&&finite(plan.watts[i-1])){const dt=(plan.moving[i]-plan.moving[i-1])*len/(y.d-x.d);sum+=dt*plan.watts[i-1];ms+=dt;}
  }
  return ms?sum/ms:null;
}
export { pointAt };
