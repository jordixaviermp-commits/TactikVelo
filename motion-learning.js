// Aprendizaje del Motor Opus 5.6. Cada salida analizada separa dos cosas que antes iban juntas: cuántos vatios
// das respecto al plan y cuánto tardas con esos vatios. Lo primero depende del objetivo elegido; lo segundo,
// de la bici y del terreno. Solo se guardan sumas por tipo de pendiente, nunca la traza.
import { gearKey } from './bike-setup.js';
import { limitLearning } from './lib/track.js';
const finite=Number.isFinite;
const positive=x=>finite(x)&&x>0;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const KINDS=['up','flat','down'];
const ANCHOR={up:'climb',flat:'flat',down:'down'};
const PROFILES=['road_aero','road_endurance','gravel','mtb'];
const INTENT_KEYS=['z2','tempo','sweet','race','custom'];
const family=p=>String(p).startsWith('road')?'road':p;
const total=(rows,k)=>rows.reduce((a,r)=>a+r[k],0);

export function validMotionSnapshot(m,end) {
  return m==null||(m.version===1&&positive(end)&&KINDS.every(k=>finite(m.elasticity?.[k])&&m.elasticity[k]<=0&&m.elasticity[k]>=-1.2)&&
    Array.isArray(m.sectors)&&m.sectors.length>0&&m.sectors.length<=1500&&m.sectors.every((s,i,a)=>KINDS.includes(s?.kind)&&
      finite(s.a)&&s.a>=0&&(!i||s.a>=a[i-1].b-.001)&&finite(s.b)&&s.b>s.a&&s.b<=end+.001&&
      positive(s.rawMs)&&positive(s.predictedMs)&&finite(s.rawJ)&&s.rawJ>=0));
}

export function validMotionComparison(m) {
  return m==null||(m.version===1&&PROFILES.includes(m.profile)&&INTENT_KEYS.includes(m.intent)&&['ftp','kg','routeMs'].every(k=>positive(m[k]))&&
    (m.gear==null||typeof m.gear==='string'&&/^[a-z.:]{1,80}$/.test(m.gear))&&
    Array.isArray(m.rows)&&m.rows.length>0&&m.rows.length<=3&&new Set(m.rows.map(r=>r?.kind)).size===m.rows.length&&
    m.rows.every(r=>KINDS.includes(r?.kind)&&['distance','realMs','rawMs','predictedMs','baseMs'].every(k=>positive(r[k]))&&
      finite(r.rawW)&&r.rawW>=0&&finite(r.elasticity)&&r.elasticity<=0&&r.elasticity>=-1.2&&(r.realW==null||finite(r.realW)&&r.realW>=0)));
}

/**
 * Compara una salida con la previsión guardada, solo en los sectores recorridos enteros y sin dudas de GPS.
 * `intervals`: los de `analyzeRide`. `baseAt(a,b)`: marcha del plan central entre dos distancias.
 */
export function motionComparison(plan,intervals,events=[],baseAt) {
  const snapshot=plan?.motion,end=plan?.points?.at(-1)?.d,pace=plan?.pace;
  if(!snapshot||!validMotionSnapshot(snapshot,end)||!PROFILES.includes(pace?.profile)||!INTENT_KEYS.includes(pace.intent))return null;
  const {sectors,elasticity}=snapshot,size=sectors.length;
  const metres=new Float64Array(size),ms=new Float64Array(size),joules=new Float64Array(size),known=new Float64Array(size),bad=new Uint8Array(size);
  let i=0,e=0;
  for(const it of intervals){
    const span=it.b-it.a;
    while(i<size-1&&sectors[i].b<=it.a)i++;
    while(e<events.length&&events[e].end<=it.t0)e++;
    // Un desvío o una posición dudosa invalidan el sector entero.
    const doubt=it.uncertain||e<events.length&&events[e].start<it.t1;
    if(!(span>0)){
      if(doubt)bad[i]=1;else ms[i]+=it.ms;
      continue;
    }
    for(let j=i;j<size&&sectors[j].a<it.b;j++){
      const len=Math.min(it.b,sectors[j].b)-Math.max(it.a,sectors[j].a);
      if(!(len>0))continue;
      if(doubt){bad[j]=1;continue;}
      const share=it.ms*len/span;
      metres[j]+=len;ms[j]+=share;
      if(it.powerOK){joules[j]+=it.w*share/1000;known[j]+=share;}
    }
  }
  const groups=new Map();
  sectors.forEach((s,j)=>{
    const ratio=ms[j]/s.rawMs;
    // Con huecos o una parada sin detectar no se puede comparar el sector completo.
    if(bad[j]||Math.abs(metres[j]-(s.b-s.a))>.5||!(ratio>.4&&ratio<2.5))return;
    if(!groups.has(s.kind))groups.set(s.kind,{kind:s.kind,distance:0,realMs:0,rawMs:0,predictedMs:0,baseMs:0,rawJ:0,realJ:0,knownMs:0});
    const g=groups.get(s.kind);
    g.distance+=metres[j];g.realMs+=ms[j];g.rawMs+=s.rawMs;g.predictedMs+=s.predictedMs;g.rawJ+=s.rawJ;
    g.baseMs+=Math.max(0,baseAt(s.a,s.b));g.realJ+=joules[j];g.knownMs+=known[j];
  });
  const rows=[...groups.values()].filter(g=>g.distance>=500&&g.rawMs>=120000&&g.baseMs>0).map(({rawJ,realJ,knownMs,...g})=>({...g,
    rawW:rawJ/g.rawMs*1000,realW:knownMs>=.9*g.realMs?realJ/knownMs*1000:null,elasticity:elasticity[g.kind]}));
  if(!rows.length)return null;
  const gear=gearKey(pace);
  const m={version:1,...(gear?{gear}:{}),...(snapshot.engine==='road'?{engine:'road'}:{}),...(snapshot.preset?{preset:snapshot.preset}:{}),profile:pace.profile,intent:pace.intent,ftp:pace.ftp,kg:pace.rider+pace.bike,routeMs:total(sectors,'rawMs'),rows};
  return validMotionComparison(m)?m:null;
}

/** Totales comparables de una salida: real, Motor Opus 5.6 y central, en los mismos metros. */
export function motionTotals(m) {
  return {distance:total(m.rows,'distance'),real:total(m.rows,'realMs'),motion:total(m.rows,'predictedMs'),central:total(m.rows,'baseMs')};
}

/** Esfuerzo (vatios reales / previstos) y tiempo a igual esfuerzo. Sin potenciómetro solo hay tiempo. */
export function readRow(r) {
  if(positive(r.realW)&&positive(r.rawW)){
    const effort=r.realW/r.rawW;
    return {effort,time:r.realMs/(r.rawMs*effort**r.elasticity)};
  }
  return {effort:null,time:r.realMs/r.rawMs};
}

// Media con prudencia: cuenta la dispersión entre salidas, se contrae hacia 1 y se queda medio error por debajo.
function estimate(samples,{spread,prior,limits:[lo,hi]}) {
  const weight=samples.reduce((a,s)=>a+s.weight,0);
  if(!(weight>0))return 1;
  const mean=samples.reduce((a,s)=>a+s.value*s.weight,0)/weight;
  const variance=samples.reduce((a,s)=>a+s.weight*(s.value-mean)**2,0)/weight;
  const n=samples.length,sd=Math.sqrt((variance*n+3*spread*spread)/(n+3));
  const effective=weight*weight/samples.reduce((a,s)=>a+s.weight*s.weight,0)*Math.min(1,1.6*weight/n);
  const error=sd/Math.sqrt(Math.max(.05,effective)),shrunk=mean*prior*prior/(prior*prior+error*error);
  return clamp(Math.exp(Math.sign(shrunk)*Math.max(0,Math.abs(shrunk)-.5*error)),lo,hi);
}
// La base es común para todos. Las salidas de cada uno la mueven un poco: como mucho un 10 %.
const LIMITS=[.9,1.1],EFFORT={spread:.1,prior:.12,limits:LIMITS},TIME={spread:.05,prior:.05,limits:LIMITS};

/**
 * Factor de gasto (solo bici de montaña): kJ medidos entre kJ previstos, en las últimas 12 salidas con potenciómetro del mismo objetivo
 * (competir o no). Con menos de 3, o con vatios escritos a mano, es 1. No cambia horas ni vatios: solo los kJ.
 * `workRatio` es el trabajo que resulta del tiempo y esfuerzo personalizados
 * dividido por el del mismo motor sin esos ajustes, antes de este factor.
 */
export function energyFactor(rides,pace,{before=Infinity,workRatio=1}={}) {
  if(pace?.profile!=='mtb'||pace.intent==='custom'||!positive(pace.ftp))return 1; // en carretera no mejoraba
  const race=pace.intent==='race';
  const past=(rides||[]).filter(r=>r?.m&&positive(r.at)&&positive(r.end)&&r.end<=before&&validMotionComparison(r.m)&&
    r.m.intent!=='custom'&&(r.m.intent==='race')===race&&r.m.profile==='mtb'&&Math.abs(Math.log(r.m.ftp/pace.ftp))<.08)
    .sort((a,b)=>a.at-b.at);
  const ratios=past.map(({m})=>{
    const rows=m.rows.filter(row=>positive(row.realW)&&positive(row.rawW));
    const planned=rows.reduce((a,row)=>a+row.rawW*row.rawMs,0);
    return planned>0?rows.reduce((a,row)=>a+row.realW*row.realMs,0)/planned:null;
  }).filter(positive).slice(-12).sort((a,b)=>a-b);
  if(ratios.length<3)return 1;
  const mid=ratios.length>>1,median=ratios.length%2?ratios[mid]:(ratios[mid-1]+ratios[mid])/2;
  const factor=limitLearning(median);
  // El tiempo y el esfuerzo pueden haber consumido parte de ese mismo 10 %.
  if(!positive(workRatio)||workRatio===1)return factor;
  return limitLearning(limitLearning(factor*workRatio)/workRatio);
}

/**
 * Ajuste personal para un ritmo. `rides`: [{ at, end, m }] con la comparación `m` de cada salida incluida.
 * Solo cuentan las terminadas antes de `before`, y más las de duración parecida a `ms`.
 * Los vatios se aprenden del mismo objetivo con un FTP similar; con vatios propios se respetan los escritos.
 * Devuelve { n, power, effort, time, changes, used } o `null` si no hay ninguna salida útil. `power`: alguna trae vatios.
 * `capped`: algún ajuste ha llegado al tope.
 */
export function motionLearning(rides,pace,{before=Infinity,ms=null}={}) {
  const near=(a,b,limit)=>positive(a)&&positive(b)&&Math.abs(Math.log(a/b))<limit;
  // Con otros neumáticos, postura o forma de bajar los vatios valen igual, pero el tiempo no.
  const gear=gearKey(pace),alikeGear=m=>(m.gear||'')===gear;
  const unique=new Map();
  for(const r of rides||[]){
    if(!r?.m||!positive(r.at)||!positive(r.end)||r.end>before||!validMotionComparison(r.m)||
      family(r.m.profile)!==family(pace?.profile)||!near(r.m.kg,pace.rider+pace.bike,.05)||
      !alikeGear(r.m)&&!r.m.rows.some(row=>positive(row.realW)))continue;
    unique.set(r.at,r);
  }
  const past=[...unique.values()].sort((a,b)=>a.at-b.at).slice(-20);
  if(!past.length)return null;
  const effort={},time={},changes=[];
  let power=false;
  for(const kind of KINDS){
    const e=[],t=[];
    past.forEach(({m},i)=>{
      const row=m.rows.find(r=>r.kind===kind);
      if(!row)return;
      // En montaña, una previsión con el reparto anterior (sin `preset`) no dice nada del esfuerzo con el nuevo.
      const stale=family(pace.profile)==='mtb'&&pace.intent!=='custom'&&m.preset!==2;
      const value=readRow(row),minutes=row.realMs/60000,same=!stale&&m.intent===pace.intent&&near(m.ftp,pace.ftp,.08);
      if(!(value.time>=.6&&value.time<=1.7))return;
      const alike=positive(ms)?Math.exp(-.5*(Math.log(ms/m.routeMs)/.4)**2):1;
      const weight=minutes/(minutes+15)*.95**(past.length-1-i)*alike;
      if(value.effort===null){
        if(same&&alikeGear(m))t.push({value:Math.log(value.time),weight}); // sin vatios, el tiempo incluye el esfuerzo
        return;
      }
      power=true;
      if(alikeGear(m))t.push({value:Math.log(value.time),weight});
      if(same&&pace.intent!=='custom')e.push({value:Math.log(clamp(value.effort,.5,2)),weight});
    });
    effort[ANCHOR[kind]]=estimate(e,EFFORT);time[kind]=estimate(t,TIME);
    if(kind!=='down'&&Math.abs(effort[ANCHOR[kind]]-1)>=.01)changes.push({kind,what:'watts',factor:effort[ANCHOR[kind]]});
    if(Math.abs(time[kind]-1)>=.01)changes.push({kind,what:'time',factor:time[kind]});
  }
  return {n:past.length,power,effort,time,changes,capped:changes.some(c=>LIMITS.includes(c.factor)),used:past.map(r=>r.at)};
}
