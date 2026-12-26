// Un informe es una comparación. Su registro como muestra requiere una decisión aparte.
import { calibrationReview } from './analytics.js';
import { duplicateGroups } from './analytics-duplicates.js';
import { calibrationWindow, timeCalibrationKey, terrainCalibrationKey, timeCalibration, selectableEngines } from './logic.js';
import { validContestResult, validContestSnapshot } from './engine-comparison.js';
import { precisionCalibration } from './precision-engine.js';
import { mtbProfile, mtbProfileKey, usableMtbRow, reviewMtb } from './mtb-history.js';
import { energyFactor, motionLearning } from './motion-learning.js';

const sampleKey=(key,t)=>JSON.stringify([key,String(t)]);
const profileId=pace=>JSON.stringify([timeCalibrationKey(pace),mtbProfileKey(pace)]);

// Conservar sólo los datos del resumen cuando se cierra la lista.
function reportSummary(r){
  const {graph,sections,stopRows,splits,...summary}=r;
  return {...summary,splits:splits?.length?[true]:[]};
}
function planSummary(p){
  const {id,pace,start,createdAt,source,calibrationModel,head,name,routeId}=p;
  return {id,pace,start,createdAt,source,calibrationModel,head,name,routeId,distance:p.points?.at(-1)?.d};
}

export function approvedMtb(reports,plans=null){
  const references=plans?new Map(plans.map(p=>[p.id,p])):null;
  const approved=(references?reports.map(r=>reviewMtb(r,references.get(r.planId))):reports).filter(r=>r.mtb?.approved);
  return [...new Set(duplicateGroups(approved).values())].map(g=>g.primary);
}

/** Papel de una salida en el Motor Opus 5.6. Vale la misma decisión del ciclista que para el tiempo o MTB. */
export function motionState(e){
  if(!e.r.motion||e.r.notes?.activityGroup==='yes')return 'out';
  return e.saved||e.r.mtb?.approved?'in':!e.copy&&(e.canSave||e.canApprove)?'wait':'out';
}
/** Salidas incluidas por el ciclista que llevan la previsión del Motor Opus 5.6. Una por salida, aunque tenga copias. */
export function approvedMotion({entries}){
  const rides=new Map();
  for(const e of entries.values())if(motionState(e)==='in')rides.set(e.primary.id,e.r);
  return [...rides.values()].map(r=>({at:r.at,end:r.at+r.elapsed,m:r.motion}));
}

/** Solo para recomendar un motor. Una salida puede ser útil para ajustar un
 * firme aunque sus tramos no representen la clase del recorrido completo. */
export function contestIssue(entry){
  const {r,plan,saved,copy,contestValid,groupRide}=entry||{},c=r?.contest;
  if(!c||!plan?.pace)return 'Falta la comparación de motores guardada con el plan.';
  if(plan.source==='reconstruido'||!Number.isFinite(plan.createdAt)||!Number.isFinite(r.at))
    return 'Falta una referencia previa a la salida. Solo para consulta.';
  if(plan.createdAt>r.at)return 'Referencia guardada después del inicio. Solo para consulta.';
  if(!contestValid||!selectableEngines(plan.pace).every(key=>c.rows.some(row=>row.key===key)))
    return 'Falta una previsión válida de alguno de los motores compatibles.';
  if(groupRide||['group','pack'].includes(plan.pace.company))return 'El rodaje en grupo queda fuera de las recomendaciones individuales.';
  if(copy)return 'Otra copia representa esta salida.';
  if(c.kind==='mtb-unknown')return 'Faltan datos para identificar recorridos similares de montaña.';
  if(c.distance<2000||c.realMs<600000||c.distance<plan.distance*.5)
    return 'Para recomendar se necesitan 2 km, 10 minutos en marcha y al menos la mitad del recorrido en tramos fiables.';
  // En ausencia de potencia fiable se respeta la confirmación de bici y
  // esfuerzo comparable que ya exigen tanto la calibración como la vía MTB.
  if(c.powerMs>=.7*c.realMs&&c.plannedWatts>0&&Math.abs(c.watts-c.plannedWatts)>.2*c.plannedWatts)
    return 'La potencia medida difiere más de un 20 % de la prevista en los mismos tramos.';
  if(!saved&&!r.mtb?.approved)return 'Confirma que la bicicleta y el esfuerzo son comparables e incluye la salida en Calibrar.';
  return '';
}

/** Historial ligero, sin traza ni tiempos por segmento, con una sola entrada por actividad. */
export function approvedContests({entries}){
  const history=[];
  for(const entry of entries.values()){
    if(contestIssue(entry))continue;
    const {r,plan}=entry;
    history.push({at:r.at,end:r.at+r.elapsed,profile:plan.pace.profile,contest:r.contest});
  }
  return history;
}

export function learningHistory(plans,reports,rows){
  const byPlan=new Map(plans.map(p=>[p.id,planSummary(p)]));
  const originals=new Map(plans.map(p=>[p.id,p]));
  const rides=reports.map(r=>reportSummary(reviewMtb(r,originals.get(r.planId)))).sort((a,b)=>b.at-a.at);
  const registry=new Map(rows.filter(r=>r?.key&&Number.isFinite(r.ratio)&&r.ratio>=.6&&r.ratio<=1.8)
    .map(r=>[sampleKey(r.key,r.id),r]));
  const matches=new Map(),profiles=new Map(),entries=new Map();
  for(const r of rides){
    const plan=byPlan.get(r.planId),pace=plan?.pace;
    const profile=pace?profileId(pace):null;
    const key=pace?timeCalibrationKey(pace):null;
    if(profile&&!profiles.has(profile))profiles.set(profile,{plan,report:r});
    const sample=registry.get(sampleKey(key,r.c?.t0))||registry.get(sampleKey(pace?terrainCalibrationKey(pace):null,r.c?.t0));
    const review=pace?calibrationReview(r,plan,{comparable:true}):null;
    // Las muestras antiguas solo guardaban perfil, hora y proporción.
    if(sample && (sample.reportId?sample.reportId===r.id:
      Math.abs(sample.ratio-(review?.sample?.ratio??r.c?.realMoving/r.c?.planMoving))<1e-7)){
      if(!matches.has(sample))matches.set(sample,[]);
      matches.get(sample).push(r);
    }
    const original=originals.get(r.planId);
    const contestValid=!!(r.contest&&original?.contest&&validContestSnapshot(original)&&validContestResult(r,original));
    entries.set(r.id,{r,plan,key,profile,sample,review,contestValid});
  }
  for(const p of byPlan.values()){
    if(!p.pace)continue;
    const profile=profileId(p.pace);
    if(!profiles.has(profile)&&(registry.size&&rows.some(x=>x.key===timeCalibrationKey(p.pace)||x.key===terrainCalibrationKey(p.pace))||!profiles.size))
      profiles.set(profile,{plan:p});
  }
  const groups=duplicateGroups(rides,r=>matches.get(entries.get(r.id).sample)?.includes(r));
  const owners=new Map();
  for(const [sample,list] of matches){
    const main=list.find(r=>groups.get(r.id).primary===r)||list[0];
    owners.set(sample,main);
  }
  const unique=[],pending=[];
  for(const entry of entries.values()){
    const {r,plan,sample}=entry;
    const {primary,members}=groups.get(r.id);
    entry.primary=primary;
    entry.copy=r!==primary;
    entry.groupRide=members.some(m=>m.notes?.activityGroup==='yes');
    entry.copies=members.length-1;
    entry.saved=!!sample&&owners.get(sample)===r;
    entry.linked=entry.saved&&matches.get(sample).length===1;
    entry.issues=entry.review?.reason?[entry.review.reason]:!plan?['Falta el plan de referencia.']:[];
    entry.candidate=entry.review?.sample;
    const registered=members.some(m=>entries.get(m.id).sample);
    if(!entry.saved&&registered)entry.issues.unshift('Ya hay una muestra registrada para esta salida.');
    entry.canSave=!!entry.candidate&&!registered;
    const m=r.mtb;
    entry.mtbIssues=[];
    if(plan?.pace?.profile==='mtb'){
      const issues=entry.mtbIssues;
      if(!m)issues.push('Falta la comparación MTB. Puedes prepararla con el archivo original.');
      else if(!m.eligible){
        if(r.notes?.activityGroup==='yes')issues.push('Actividad en grupo: no ajusta el perfil individual.');
        if(!m.key)issues.push('Falta un perfil MTB compatible.');
        if(!issues.length)issues.push('Faltan sectores fiables o una navegación completa.');
      }else if(!r.work?.trackId)issues.push('Falta el identificador del trazado.');
      if(!m?.approved&&members.some(x=>x.mtb?.approved))issues.unshift('Otra copia ya aporta datos a MTB.');
    }
    entry.mtbKinds=m?.rows.filter(usableMtbRow).map(v=>v.kind)||[];
    entry.canApprove=!!m?.eligible&&!m.approved&&!entry.mtbIssues.length;
    if(!entry.copy){
      unique.push(r);

    }
  }
  for(const r of unique){
    if(groups.get(r.id).members.some(x=>{const e=entries.get(x.id);return e.canSave||e.canApprove;}))pending.push(r);
  }
  return {entries,profiles,unique,pending,rides,rows,mtb:approvedMtb(rides)};
}

// Se usan las ventanas y los validadores efectivos de cada motor.
// La estimación de navegación depende del recorrido de referencia.
export function learningProgress(history,profile,focus=null,now=Date.now()){
  const {profiles,rows,entries}=history,choice=profiles.get(profile);
  if(!choice)return null;
  const {plan,report}=focus||choice,pace=plan.pace,key=timeCalibrationKey(pace);
  const current=timeCalibration(rows,pace),recent=calibrationWindow(rows,key);
  const validation=precisionCalibration(rows,key);
  const terrain=current.terrainCounts;
  const used=new Set();
  const mtb=pace.profile==='mtb'?mtbProfile(history.mtb,pace,{
    distance:plan.distance,trackId:report?.work?.trackId,before:now,used
  }):null;
  const rides=approvedMotion(history),motion=motionLearning(rides,pace,{before:now});
  // Es el factor de perfil previo a la combinación con la previsión de cada motor.
  const energy=pace.profile==='mtb'&&pace.intent!=='custom'&&pace.ftp>0?energyFactor(rides,pace,{before:now}):null;
  const waiting=[...entries.values()].filter(e=>e.key===key&&e.canSave);
  const pending=new Set(waiting.map(e=>e.primary.id)).size;
  return {current,terrain,validation,mtb,motion,energy,plan,report,used,pending,recent,
    tested:calibrationWindow(rows,key,true),key};
}
