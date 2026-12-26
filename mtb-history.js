// Motor MTB en paralelo. Se comparan sólo los mismos metros de marcha de
// ambos horarios. El historial conserva agregados por tipo, nunca la traza.
import { gearKey } from './bike-setup.js';
const labels = Object.freeze({
  carretera:'Asfalto', pista:'Pista', fluido:'Sendero continuo', ratonero:'Curvas enlazadas',
  subida:'Subida pronunciada', bajada:'Bajada pronunciada', desconocido:'Firme sin confirmar'
});
export { labels as mtbLabels };
const finite = Number.isFinite;
const positive = x => finite(x) && x > 0;
const known = k => typeof k === 'string' && Object.hasOwn(labels,k);
const msFields = ['realMs','baseMs','rawMs','predictedMs'];
const sum = (rows,k) => rows.reduce((a,r)=>a+r[k],0);

// Automático conserva la clave de las salidas anteriores al selector.
export function mtbTrailKey(pace){
  const trail=pace?.mtbTrail;
  if(trail==null || trail==='auto')return '';
  return ['flow','technical','veryTechnical'].includes(trail)?trail:null;
}

// Clave sin JSON ni texto libre para que viaje en las copias portables.
// Cada dificultad, perfil de potencia, peso y deriva tiene su propia serie.
export function mtbProfileKey(p){
  if(p?.profile!=='mtb' || (p.terrain && p.terrain!=='mtb') ||
     !['z2','tempo','sweet','race','custom'].includes(p.intent)) return null;
  const trail=mtbTrailKey(p);
  if(trail===null)return null;
  const gear=gearKey(p);
  const watts=p.intent==='custom'?[p.pFlat,p.pClimb,p.pDown]:[p.ftp];
  const drift=p.drift?.on?[p.drift.afterH,p.drift.afterKm,p.drift.pct]:[];
  const values=[p.rider,p.bike,...watts,...drift];
  if(!values.every(positive))return null;
  // «w2»: reparto de montaña de la v166. Lo aprendido con el anterior descontaría dos veces.
  return [p.intent,...(p.intent==='custom'?[]:['w2']),...values].join(':')+(trail?':'+trail.toLowerCase():'')+(gear?':'+gear:'');
}

export function validMtbSnapshot(m,total) {
  return m==null || (m.version===1 && positive(total) && Array.isArray(m.sectors) &&
    m.sectors.length>0 && m.sectors.length<=1500 && m.sectors.every((s,i,a)=>
      known(s?.kind) && ['alta','media','baja'].includes(s.level) &&
      finite(s.a) && s.a>=0 && (!i || s.a>=a[i-1].b) && finite(s.b) && s.b>s.a && s.b<=total+.001 &&
      positive(s.baseMs) && positive(s.rawMs) && positive(s.predictedMs) &&
      (s.uncertaintyMs==null || finite(s.uncertaintyMs) && s.uncertaintyMs>=0)));
}

// El informe conserva dos medias y sus tiempos observados, nunca la
// secuencia FIT. La duración de cada señal puede ser inferior a la marcha.
export function validMtbDynamics(report){
  const rows=Array.isArray(report?.splits)?report.splits:[];
  if(report?.dynamics==null)return !rows.some(row=>row?.dynamics!=null);
  const keys=['grit','flow'];
  const valid=({dynamics:d,moving})=>d&&typeof d==='object'&&!Array.isArray(d)&&
    Object.keys(d).length===4&&positive(moving)&&(d.gritMs>0||d.flowMs>0)&&keys.every(key=>{
      const ms=d[key+'Ms'],v=d[key];
      return ms===0?v===null:positive(ms)&&ms<=moving+.01&&finite(v)&&v>=0;
    });
  if(!valid(report)||rows.some(row=>row?.dynamics!=null&&!valid(row)))return false;
  // En informes con demasiados cortes de GPS solo se conserva el resumen.
  if(!rows.length)return true;
  return keys.every(key=>{
    const time=key+'Ms',d=report.dynamics;
    let ms=0,total=0;
    for(const row of rows){
      const part=row?.dynamics;
      if(part?.[time]){ms+=part[time];total+=part[key]*part[time];}
    }
    return Math.abs(ms-d[time])<.01&&(ms===0?d[key]===null:
      d[key]!=null&&Math.abs(total/ms-d[key])<=1e-8*Math.max(1,d[key]));
  });
}

export function validMtbComparison(m,elapsed) {
  return m==null || (m.version===1 && (m.retrospective==null||m.retrospective===true&&!m.navEligible) && (m.key===null || typeof m.key==='string' && /^[a-z0-9:.]{1,160}$/.test(m.key)) &&
    ['approved','eligible','navEligible'].every(k=>typeof m[k]==='boolean') &&
    (!m.eligible || !!m.key) && (!m.approved || m.eligible) && (!m.navEligible || (m.eligible && m.unknownMs===0)) &&
    positive(m.routeM) && Number.isInteger(m.detourCount) && m.detourCount>=0 &&
    ['detourMs','unknownMs'].every(k=>finite(m[k])&&m[k]>=0) &&
    (m.detourMs>0)===(m.detourCount>0) && (elapsed==null || positive(elapsed) && m.realMs+m.detourMs+m.unknownMs<=elapsed+.01) &&
    Array.isArray(m.rows) && m.rows.length<=6 && new Set(m.rows.map(r=>r?.kind)).size===m.rows.length &&
    m.rows.every(r=>known(r?.kind) && r.kind!=='desconocido' && r.label===labels[r.kind] &&
      positive(r.distance) && msFields.every(k=>positive(r[k]))) && m.distance<=m.routeM+.01 &&
    ['distance',...msFields].every(k=>finite(m[k]) && Math.abs(sum(m.rows,k)-m[k])<.01));
}

// No se ajusta un sendero por una aceleración breve o una pérdida extrema.
export function usableMtbRow(row){
  const ratio=row.realMs/row.rawMs;
  return row.distance>=500 && row.rawMs>=120000 && ratio>=.6 && ratio<=1.8;
}

// La cobertura de la salida condiciona el margen de navegación. Para el
// terreno cuentan los sectores completos, aunque falte el resto del track.
export function comparableStart(start,at,partial){
  if(!finite(start)||!finite(at))return false;
  // En un parcial se comprueban los minutos que muestra el reloj del plan.
  return partial?Math.abs(Math.floor(start/60000)-Math.floor(at/60000))<=30:Math.abs(start-at)<=1800000;
}
function eligibility(plan,report,{key,rows,unknownMs,retrospective=false}){
  // La hora real y el clima no impiden observar los sectores recorridos.
  const comparable=report.notes?.activityGroup!=='yes' && !!key && positive(report.coverage) && report.coverage<=1;
  // No extrapolar un margen de navegación ni evaluar retrospectivamente
  // una ruta que no estaba planificada antes de salir.
  const navEligible=comparable && !retrospective && plan.source!=='reconstruido' && report.coverage>=.98 && unknownMs===0;
  return {eligible:navEligible || (comparable && rows.some(usableMtbRow)),navEligible};
}

// Los informes anteriores ya conservan los agregados limpios. Reevaluar
// su admisión sin inventar sectores ni dar el consentimiento del ciclista.
export function reviewMtb(report,plan){
  const m=report?.mtb;
  if(!m)return report;
  const reference=plan && (m.retrospective===true ? !plan.mtb && plan.pace?.profile==='mtb' : !!plan.mtb && validMtbSnapshot(plan.mtb,m.routeM));
  const matches=reference && plan.id===report.planId && m.key===mtbProfileKey(plan.pace) &&
    m.routeM===plan.points?.at(-1)?.d &&
    validMtbComparison(m,report.elapsed);
  const {eligible,navEligible}=matches?eligibility(plan,report,m):{eligible:false,navEligible:false};
  if(eligible===m.eligible && navEligible===m.navEligible)return report;
  return {...report,mtb:{...m,eligible,navEligible,approved:eligible && m.approved}};
}

export function mtbComparison(plan,report,intervals,deviations={}, {retrospective=false,returnIntervals=[]}={}) {
  const snapshot=plan?.mtb, routeM=plan?.points?.at(-1)?.d;
  if(plan?.pace?.profile!=='mtb' || !snapshot || !validMtbSnapshot(snapshot,routeM))return null;
  const sectors=snapshot.sectors;
  const events=deviations.events||[];
  const distance=new Float64Array(sectors.length), actual=new Float64Array(sectors.length);
  let i=0, e=0, unknownMs=report.unknown||0;
  // El regreso circular recuperado está antes del primer metro común,
  // sin solaparse con éste. Sus intervalos ya fueron comprobados por GPS.
  if(retrospective&&returnIntervals.length&&intervals.length){
    const recovered=returnIntervals.reduce((n,q)=>n+q.ms,0);
    if(recovered<=unknownMs && returnIntervals.every(q=>q.b<=intervals[0].a)){
      unknownMs-=recovered;
      intervals=[...returnIntervals,...intervals];
    }
  }
  // Los cortes de señal ya constan en report.unknown. Se suman sólo las
  // muestras dudosas que sí entraron en los intervalos reconocidos.
  for(const it of intervals){
    if(retrospective){
      // La proyección principal ya excluyó los desvíos y marcó las dudas;
      // el regreso limpio llega antes en distancia, no en el reloj.
      if(it.uncertain){unknownMs+=it.ms+(it.stop||0);continue;}
    }else{
      while(e<events.length && events[e].end<=it.t0)e++;
      if(e<events.length && events[e].start<it.t1 && events[e].end>it.t0){
        if(events[e].type==='uncertain')unknownMs+=it.ms+it.stop;
        continue;
      }
    }
    const span=it.b-it.a;
    if(!(it.ms>0) || span<0)continue;
    while(i<sectors.length && sectors[i].b<=it.a)i++;
    // Un instante sin avance puede ser una maniobra. Sólo un desvío, una
    // duda o una pausa acreditados se descuentan del tiempo de marcha.
    if(!span){
      if(i<sectors.length && it.a>=sectors[i].a)actual[i]+=it.ms;
      continue;
    }
    for(let j=i;j<sectors.length && sectors[j].a<it.b;j++){
      const s=sectors[j],len=Math.min(it.b,s.b)-Math.max(it.a,s.a);
      if(len>0){distance[j]+=len;actual[j]+=it.ms*len/span;}
    }
  }
  const groups=new Map();
  for(let j=0;j<sectors.length;j++){
    const s=sectors[j],kind=s.kind;
    // Un sector con huecos no permite comparar su previsión completa.
    if(kind==='desconocido'||s.level==='baja'||!(actual[j]>0)||Math.abs(distance[j]-(s.b-s.a))>.001)continue;
    if(!groups.has(kind))groups.set(kind,{kind,label:labels[kind],distance:0,realMs:0,baseMs:0,rawMs:0,predictedMs:0});
    const row=groups.get(kind);
    row.distance+=distance[j];row.realMs+=actual[j];
    row.baseMs+=s.baseMs;row.rawMs+=s.rawMs;row.predictedMs+=s.predictedMs;
  }
  const rows=[...groups.values()],key=mtbProfileKey(plan.pace);
  const {eligible,navEligible}=eligibility(plan,report,{key,rows,unknownMs,retrospective});
  return {version:1,...(retrospective?{retrospective:true}:{}),key,approved:false,eligible,navEligible,rows,routeM,
    distance:sum(rows,'distance'),realMs:sum(rows,'realMs'),baseMs:sum(rows,'baseMs'),
    rawMs:sum(rows,'rawMs'),predictedMs:sum(rows,'predictedMs'),unknownMs,
    detourMs:deviations.detourMs||0,detourCount:events.filter(e=>e.type==='detour').length};
}

function median(values){
  if(!values.length)return null;
  const x=[...values].sort((a,b)=>a-b);
  return (x[(x.length-1)>>1]+x[x.length>>1])/2;
}
const estimate = rows => Math.max(.9,Math.min(1.1,median(rows.map(r=>r.ratio))));
// Cada prueba ignora las salidas futuras y todas las repeticiones del
// trazado evaluado. Se compara con la previsión MTB sin ajuste personal.
function validate(rows){
  const before=[],after=[];
  for(let i=3;i<rows.length;i++){
    const r=rows[i],history=rows.slice(0,i).filter(q=>q.track!==r.track && q.end<=r.at);
    if(history.length<3)continue;
    before.push(Math.abs(r.ratio-1));
    after.push(Math.abs(r.ratio-estimate(history)));
  }
  const a=median(before),b=median(after);
  return {n:rows.length,checks:before.length,before:a,after:b,
    validated:before.length>=3 && b+.005<a && Math.max(...after)<=Math.max(...before)};
}

export function mtbProfile(reports,pace,{before=Date.now(),distance,trackId,used}={}){
  const result={factors:{},checks:{},n:0,navN:0,navMs:null};
  const key=mtbProfileKey(pace);
  if(!key || !Array.isArray(reports) || !finite(before))return result;
  const unique=new Map();
  for(const r of reports){
    const m=r?.mtb,track=r?.work?.trackId;
    if(!m?.approved || !validMtbComparison(m,r.elapsed) || m.key!==key || !positive(r.at) ||
       !positive(r.elapsed) || r.at+r.elapsed>before || !track || typeof track!=='string')continue;
    unique.set(r.at,{m,track,at:r.at,end:r.at+r.elapsed});
  }
  const past=[...unique.values()].sort((a,b)=>a.at-b.at).slice(-20);
  result.n=past.length;
  // Analytics puede identificar qué salidas siguen dentro de la ventana.
  if(used)for(const r of past)used.add(r.at);
  for(const kind of Object.keys(labels)){
    const samples=[];
    for(const r of past){
      const row=r.m.rows.find(x=>x.kind===kind);
      // rawMs ya incorpora la calibración general del plan congelado.
      // predictedMs también lleva el factor personal y no se vuelve a usar.
      if(row && usableMtbRow(row))samples.push({at:r.at,end:r.end,track:r.track,ratio:row.realMs/row.rawMs});
    }
    if(!samples.length)continue;
    const c=result.checks[kind]=validate(samples);
    if(c.validated)result.factors[kind]=estimate(samples);
  }
  if(!positive(distance))return result;
  const similar=past.filter(({m})=>m.navEligible && m.routeM>=.75*distance && m.routeM<=distance/.75);
  const known=similar.filter(r=>r.track===trackId);
  const nav=known.length>=3?known:similar;
  result.navN=nav.length;
  // El cuartil incluye salidas sin desvíos y sólo estima margen, nunca
  // movimiento ni trabajo. Una incidencia aislada no establece un patrón.
  if(nav.length>=3 && nav.filter(r=>r.m.detourMs>0).length>=2){
    const rates=nav.map(r=>r.m.detourMs/r.m.routeM).sort((a,b)=>a-b);
    result.navMs=Math.round(distance*rates[Math.ceil(.75*rates.length)-1]) || null;
  }
  return result;
}
