// Cada previsión se fija al guardar la referencia, antes de leer la actividad.
// Los puntos y la potencia de referencia ya están en el plan. Para los demás
// motores basta el tiempo de marcha por segmento, sin repetir la geometría.
import { timeAt } from './lib/track.js';

const positive=x=>Number.isFinite(x)&&x>0;
const errorPct=(predicted,actual)=>100*Math.abs(predicted-actual)/actual;
const mtbTypes=['mtb-technical','mtb-mixed','mtb-track','mtb-unknown'];

// Formato v1. Conservar esta lista al retirar un motor del selector.
function keysFor(pace,kind){
  if(pace?.profile==='mtb'&&(!pace.terrain||pace.terrain==='mtb')&&mtbTypes.includes(kind))return ['astra','mtb2','motion','mtb'];
  if(['road_aero','road_endurance'].includes(pace?.profile)&&kind==='road')return ['precision','road','motion'];
  if(pace?.profile==='gravel'&&kind==='gravel')return ['precision','motion'];
  return [];
}

export function validContestSnapshot(plan){
  const c=plan?.contest;
  if(c==null)return true;
  const keys=keysFor(plan.pace,c.kind);
  if(c.version!==1||plan.source==='reconstruido'||!Array.isArray(c.rows)||c.rows.length<2||c.rows.length>keys.length)return false;
  const n=plan.points.length;
  return new Set(c.rows.map(r=>r?.key)).size===c.rows.length&&c.rows.every(r=>{
    if(!keys.includes(r?.key))return false;
    if(r.key===plan.mode)return r.dt===undefined&&positive(plan.moving.at(-1));
    return Array.isArray(r.dt)&&r.dt.length===n-1&&r.dt.every(ms=>Number.isSafeInteger(ms)&&ms>=0)&&
      r.dt.some(ms=>ms>0)&&Number.isSafeInteger(r.dt.reduce((a,b)=>a+b,0));
  });
}

export function freezeContest(plan,contest,movement){
  if(!contest?.timelines||plan.source==='reconstruido')return null;
  const {kind,timelines}=contest,rows=[],n=plan.points.length;
  for(const key of keysFor(plan.pace,kind)){
    const tl=timelines[key];
    if(!tl||tl.t?.length!==n||!positive(tl.total))continue;
    if(key===plan.mode){
      rows.push({key});
      continue;
    }
    // Redondear el acumulado y guardar sus diferencias. El error no se
    // acumula con la longitud del track, ni al cortar en mitad de un tramo.
    const moving=tl.t.dw?.length||tl.movingAt?movement(plan.points,tl):tl.t;
    if(!positive(moving[n-1])||moving[0]!==0||
        !moving.every((ms,i)=>Number.isFinite(ms)&&(!i||ms>=moving[i-1])))continue;
    const dt=Array.from({length:n-1},(_,i)=>Math.round(moving[i+1])-Math.round(moving[i]));
    rows.push({key,dt});
  }
  const value={version:1,kind,rows};
  return validContestSnapshot({...plan,contest:value})?value:null;
}

export function validContestResult(report,plan){
  const c=report?.contest;
  if(c==null)return true;
  const saved=plan?.contest;
  if(!saved||c.version!==1||c.kind!==saved.kind||!Array.isArray(c.rows)||c.rows.length!==saved.rows.length||
      !positive(c.distance)||!(c.distance<=report.distance+.01)||!positive(c.realMs)||!(c.realMs<=report.moving+.01)||
      !Number.isFinite(c.powerMs)||c.powerMs<0||c.powerMs>c.realMs+.01)return false;
  const watts=w=>Number.isFinite(w)&&w>=0&&w<=3000.001;
  if(c.powerMs?(!watts(c.watts)||(c.plannedWatts!==null&&!watts(c.plannedWatts))):(c.watts!==null||c.plannedWatts!==null))return false;
  return new Set(c.rows.map(q=>q?.key)).size===c.rows.length&&c.rows.every(q=>{
    const row=saved.rows.find(r=>r.key===q?.key);
    if(!row||!positive(q.predictedMs)||!Number.isFinite(q.error)||q.error<0)return false;
    const max=row.dt?row.dt.reduce((a,b)=>a+b,0):plan.moving.at(-1);
    return q.predictedMs<=max+.01&&Math.abs(q.error-errorPct(q.predictedMs,c.realMs))<1e-7;
  });
}

// La misma ventana de distancia y el mismo reloj para todos. Los vatios
// describen el esfuerzo observado, nunca corrigen la previsión a posteriori.
export function compareContest(plan,report,intervals,events,planPower){
  if(!plan.contest||!validContestSnapshot(plan))return null;
  const ranges=[];
  let e=0,distance=0,realMs=0,powerMs=0,observed=0,target=0,previous=null;
  let pending=0,pendingPower=0,pendingWork=0;
  for(const it of intervals){
    while(e<events.length&&events[e].end<=it.t0)e++;
    const bad=it.uncertain||!it.ms||events[e]?.start<it.t1;
    if(previous!==it.t0||bad)pending=pendingPower=pendingWork=0;
    previous=it.t1;
    if(bad)continue;
    // Un giro lento puede repetir metro. Igual que en la calibración por
    // firme, unirlo al avance siguiente sin salvar una pausa ni un hueco.
    if(it.a===it.b){
      pending+=it.ms;
      if(it.powerOK){pendingPower+=it.ms;pendingWork+=it.ms*it.w;}
      continue;
    }
    if(pending>=30000)pending=pendingPower=pendingWork=0;
    const last=ranges.at(-1);
    if(last?.b===it.a)last.b=it.b;
    else ranges.push({a:it.a,b:it.b});
    distance+=it.b-it.a;
    realMs+=it.ms+pending;
    const known=pendingPower+(it.powerOK?it.ms:0);
    if(known){
      powerMs+=known;
      observed+=pendingWork+(it.powerOK?it.w*it.ms:0);
      const ref=planPower(plan,it.a,it.b);
      target=ref===null||target===null?null:target+ref*known;
    }
    pending=pendingPower=pendingWork=0;
  }
  if(!(distance>0&&realMs>0))return null;
  const rows=plan.contest.rows.map(({key,dt})=>{
    const moving=dt?new Float64Array(plan.points.length):plan.moving;
    if(dt)for(let i=0;i<dt.length;i++)moving[i+1]=moving[i]+dt[i];
    const at=d=>timeAt(plan.points,moving,d);
    const predictedMs=ranges.reduce((sum,r)=>sum+(at(r.b)-at(r.a)),0);
    return {key,predictedMs,error:errorPct(predictedMs,realMs)};
  }).sort((a,b)=>a.error-b.error);
  const contest={version:1,kind:plan.contest.kind,distance,realMs,powerMs,
    watts:powerMs?observed/powerMs:null,plannedWatts:powerMs&&target!==null?target/powerMs:null,rows};
  return validContestResult({...report,contest},plan)?contest:null;
}
