// Recordatorios de la bebida que ya figura en el plan. No calculan una nueva
// necesidad ni registran consumos. Las fracciones se reinician al cambiar bidón.
import {distAtTime,gradeAt,slopeKind,terrainIn,terrainMinutes,timeAt} from './logic.js';
export const portionName = p=>p===1?'1/4 bidón':'1/2 bidón';
export const portionTag = p=>p===1?'Q':'H';

// Una carga puede ocupar varios tramos de esfuerzo. Solo un id nuevo
// reinicia las fracciones, aunque se rellene el mismo bidón físico.
function walkFractions(legs,portion,visit,onLeg) {
  const byBottle=new Map(),enabled=portion===1||portion===2;
  let consumedMl=0,count=0;
  for(const leg of legs){
    const {id,ml0,ml,ms0,ms1}=leg;
    if(![ml0,ml,ms0,ms1].every(Number.isFinite)||ml0<=0||ml<=0||ms1<=ms0)continue;
    const previous=consumedMl;
    onLeg?.(leg,previous);
    consumedMl+=ml;
    if(!enabled)continue;
    const load=byBottle.get(id)||{bottle:0,ml:0};
    // Un residuo de cálculo al cambiar de tramo no abre otro bidón.
    if(!load.bottle&&ml>=1e-6)load.bottle=++count;
    const target=ml0*portion/4,before=load.ml,after=before+ml;
    load.ml=after;
    byBottle.set(id,load);
    for(let level=(Math.floor((before+1e-6)/target)+1)*target;level<=Math.min(after,ml0)+1e-6;level+=target){
      const due=ms0+(level-before)/ml*(ms1-ms0);
      if(visit({due,ms0,ms1,bottle:load.bottle,quarter:Math.round(4*level/ml0),
        ml:level,totalMl:previous-before+level,capacity:ml0})===false)return consumedMl;
    }
  }
  return consumedMl;
}

/** Progreso previsto en el Brífing. Los umbrales de consumo se alcanzan
 * incluso si el terreno, una parada o la meta impiden emitir un aviso. */
export function hydrationProgress({points,tl,legs=[],portion}={}) {
  const marks=[],spans=[];
  const canLocate=points?.length>=2&&tl?.t?.length===points.length;
  const consumedMl=walkFractions(legs,canLocate?portion:0,({due,ms1,bottle,quarter,ml,totalMl,capacity})=>{
    const ms=Math.min(due,ms1),d=distAtTime(points,tl.t,ms);
    if(Number.isFinite(d))marks.push({d,ms,bottle,quarter,ml,totalMl,capacity});
  },({ms0,ms1,ml},before)=>spans.push({ms0,ms1,ml,before}));
  // Al deslizar, localiza el primer tramo aún sin terminar. Si todavía
  // no ha empezado, el acumulado se mantiene fijo durante el hueco sin agua.
  const atMs=ms=>{
    if(!(ms>0))return 0;
    let a=0,b=spans.length;
    while(a<b){
      const mid=(a+b)>>1;
      if(spans[mid].ms1<=ms)a=mid+1;else b=mid;
    }
    if(a===spans.length)return consumedMl;
    const {ms0,ms1,ml,before}=spans[a];
    return before+ml*(Math.max(0,ms-ms0)/(ms1-ms0));
  };
  return {marks,consumedMl,atMs};
}

export function hydrationReminders({points,tl,legs=[],portion,meals=[],terrain='road',water=[]}={}) {
  if(![1,2].includes(portion)||points?.length<2||tl?.t?.length!==points.length||!Number.isFinite(tl.total))return [];
  const zones=terrainMinutes(points,tl.t,{terrain});
  const occupied=[...meals,...water].map(x=>Number.isFinite(x.ms)?x.ms:Number.isFinite(x.d)?timeAt(points,tl.t,x.d):null).filter(Number.isFinite);
  const out=[];
  walkFractions(legs,portion,({due,ms0,ms1})=>{
    // Se puede anticipar ligeramente dentro del mismo tramo de bebida.
    // Evita solapar puntos de comida, recargas y paradas; nunca acumula tomas.
    for(let offset=0;offset<=120000;offset+=15000){
      const ms=Math.min(due-1000,tl.total-1000)-offset;
      if(ms<=ms0||ms<=0||ms>ms1||out.length&&ms-out.at(-1).ms<60000)continue;
      if(occupied.some(t=>Math.abs(t-ms)<60000))continue;
      const d=distAtTime(points,tl.t,ms);
      if(!Number.isFinite(d)||d<=0||d>=points.at(-1).d)continue;
      const zone=terrainIn(zones,ms),slope=slopeKind(gradeAt(points,d,150));
      if(['parada','malo','prohibido'].includes(zone.cls)||['bajada','rampa'].includes(slope)||slopeKind(zone.g)==='bajada')continue;
      if(tl.t.dw?.some(w=>Math.abs(w.d-d)<1))continue;
      out.push({d,ms,portion,label:'Beber '+portionName(portion)});
      occupied.push(ms);
      return out.length<2000;
    }
  });
  return out.sort((a,b)=>a.d-b.d);
}
// Reconocimiento del punto de un plan en el archivo de actividad. No indica
// que se haya mostrado un aviso ni que se haya bebido.
export function reminderCoverage(reminders=[],ranges=[]){
  return reminders.filter(m=>ranges.some(r=>r.a<=m.d&&m.d<=r.b)).length;
}
