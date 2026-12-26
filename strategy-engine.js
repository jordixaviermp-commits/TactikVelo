// Selección de una estrategia de ruta. No modifica el ritmo elegido ni los
// datos personales. Los candidatos proceden del mismo simulador del Planner.
import { terrainEvidenceWindow } from './logic.js';
import { limitLearning } from './lib/track.js';
const MIN = 60000;
export function strategyStatus(s, buffer = 5 * MIN) {
  const details = [];
  const add=(level,text,category='plan')=>{
    if(!details.some(r=>r.text===text&&r.level===level))details.push({level,text,category});
  };
  if (!s || !Number.isFinite(s.start) || !Number.isFinite(s.total) || s.total <= 0) {
    add('bad','Horario no disponible','horarios');
    return {level:'conflict',canSave:false,issues:details.map(r=>r.text),details};
  }
  if(!Number.isFinite(s.slow)||s.slow<s.total)add('bad','Horario prudente no disponible','horarios');
  for(const text of s.dataIssues||[])add('warn',text);
  if (!s.stable) add('warn','Los tiempos de las recargas aún no son estables','agua');
  if (!s.weather) add('warn','Previsión completa y actual pendiente','clima');
  if (!s.elevation) add('warn','Altitud pendiente de confirmar');
  if (s.water === 'deficit') add('bad','Agua insuficiente según el cálculo','agua');
  else if (s.water !== 'covered') add('warn','Revisa el agua y la disponibilidad de los puntos','agua');
  if (s.waterReview) add('warn','Hay una comprobación climática pendiente','agua');
  // Utilizar el motivo y su gravedad real, no un segundo conflicto genérico.
  const reasons=(s.verdictReasons||[]).filter(r=>r&&typeof r.text==='string'&&['bad','warn'].includes(r.level));
  for(const r of reasons){
    if(s.water==='deficit'&&/^Falta agua (en el escenario conservador|· )/.test(r.text))continue;
    if(s.controls?.some(c=>c.margin<0)&&/horario\(s\) fuera del límite (conservador|· )/.test(r.text))continue;
    add(r.level,r.text,r.category||'plan');
  }
  if (s.verdict === 'bad'&&!reasons.some(r=>r.level==='bad'))add('bad','Hay avisos relevantes de ruta, horario o meteorología');
  else if (s.verdict !== 'go'&&s.verdict!=='bad'&&!reasons.length)add('warn','Revisa los avisos de ruta y meteorología');
  if (s.controls?.some(c=>c.margin < 0)) add('bad','Fuera de un horario límite','horarios');
  if (s.controls?.some(c=>!Number.isFinite(c.margin))) add('warn','Horario de control sin calcular','horarios');
  else if (!s.controls?.some(c=>c.margin<0)&&s.controls?.some(c=>c.margin < buffer)) add('warn','Margen inferior a cinco minutos','horarios');
  details.sort((a,b)=>Number(b.level==='bad')-Number(a.level==='bad'));
  return {level:details.some(r=>r.level==='bad')?'conflict':details.length?'review':'ready',canSave:true,issues:details.map(r=>r.text),details};
}

// Los avisos son independientes de la creación del pacing. Solo un límite
// horario configurado puede motivar una comparación de otras horas de salida.
const clockMargins=s=>(s?.controls||[]).map(c=>c.margin);
const clockNeedsReview=(s,buffer)=>clockMargins(s).some(m=>Number.isFinite(m)&&m<buffer);
export function departureOptions(current, { earliest, locked=false, max=8,
  step=15*MIN, buffer=5*MIN }={}) {
  if (locked || !Number.isFinite(earliest) || !Number.isFinite(current?.start) ||
      !strategyStatus(current,buffer).canSave || !Number.isFinite(current.slow)||current.slow<current.total || !current.weather || !current.stable ||
      !clockNeedsReview(current,buffer)) return [];
  const valid=clockMargins(current).filter(Number.isFinite);
  const deficit=Math.max(0, buffer-Math.min(...valid));
  const first=Math.max(1,Math.ceil(deficit/step)), offsets=new Set();
  for(let i=0;i<max;i++){
    const shift=(first+i)*step, st=current.start-shift;
    if(st>=earliest) offsets.add(st);
  }
  const prev=current.start-(first-1)*step;
  if(first>1 && prev>=earliest && offsets.size<max)offsets.add(prev);
  return [...offsets].sort((a,b)=>b-a);
}

export function selectScenario(current,candidates,{locked=false,buffer=5*MIN}={}) {
  const currentStatus=strategyStatus(current,buffer);
  if(locked || !currentStatus.canSave || !clockNeedsReview(current,buffer))
    return {selected:current,status:currentStatus};
  // Comparar horarios, no certificar la logística. Un aviso de agua
  // no cambia la selección ni convierte una estimación en una salida validada.
  const eligible=(candidates||[]).filter(s=>s.start<current.start &&
    s.stable && s.weather && strategyStatus(s,buffer).canSave && Number.isFinite(s.slow)&&s.slow>=s.total &&
    clockMargins(s).length===clockMargins(current).length &&
    clockMargins(s).every(m=>Number.isFinite(m)&&m>=buffer))
    .sort((a,b)=>b.start-a.start);
  const selected=eligible[0]||current;
  return {selected,status:strategyStatus(selected,buffer)};
}

// Diagnóstico temporal independiente de la vista. Solo datos comparables,
// ordenados cronológicamente; cada predicción usa actividades anteriores.
export function calibrationEvidence(rows,key) {
  const chronological=new Map();
  for(const r of rows||[])if(r?.key===key&&typeof r.id==='string'&&
    Number.isFinite(r.ratio)&&r.ratio>=.6&&r.ratio<=1.8 &&
    Number.isFinite(Number(r.id))&&Number(r.id)>0)chronological.set(r.id,r);
  const ordered=[...chronological.values()].sort((a,b)=>Number(a.id)-Number(b.id)).slice(-20);
  const median=a=>{const x=[...a].sort((a,b)=>a-b);return x.length?(x[Math.floor((x.length-1)/2)]+x[Math.ceil((x.length-1)/2)])/2:null};
  const fit=a=>{
    const groups=new Map();
    for(const r of a){if(!groups.has(r.t))groups.set(r.t,[]);groups.get(r.t).push(r.v);}
    const v=[...groups.values()].map(median), before=[],after=[];
    for(let i=3;i<v.length;i++){
      // Solo se acota la corrección que se habría aplicado, nunca el error observado.
      const expected=limitLearning(median(v.slice(0,i)));
      before.push(Math.abs(v[i]-1));after.push(Math.abs(v[i]-expected));
    }
    const b=median(before),a1=median(after);
    return {n:v.length,checks:before.length,before:b,after:a1,validated:before.length>=3&&a1+0.005<b};
  };
  return {global:fit(ordered.map(r=>({t:Number(r.id),v:r.ratio}))),
    terrain:Object.fromEntries(['carretera','pista','sendero'].map(k=>[k,fit(terrainEvidenceWindow(rows,key,k).filter(r=>Number.isFinite(Number(r.id))&&Number(r.id)>0).map(r=>({t:Number(r.id),v:r.ratio})))]))};
}
