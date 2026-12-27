import { STRATEGY_ENGINES as engineNames, fluidRange, waterCoverage, distAtTime, drinkPlan } from './logic.js';
import { effortAt, effortTime } from './drink-effort.js';

export const WATER_SWEAT = {low:'Baja',mediumLow:'Media-baja',normal:'Media',mediumHigh:'Media-alta',high:'Alta'};
/** Por debajo de estos grados de media, quien suda más de lo normal baja dos niveles o uno. Es un criterio prudente, no una medida. */
export const SWEAT_COLD=10,SWEAT_COOL=18;
/**
 * Sudoración que propone el motor para una ruta: la habitual de cada uno, acercada a la media cuando hace frío.
 * La referencia de ml/h ya baja con la temperatura; aquí solo se recorta lo que alguien suda de más con calor.
 */
export function sweatAdvice(temp,habit='normal'){
  const keys=Object.keys(WATER_SWEAT),mid=keys.indexOf('normal'),at=keys.indexOf(habit);
  if(at<0)return 'normal';
  if(!Number.isFinite(temp)||at<=mid||temp>=SWEAT_COOL)return habit;
  return keys[Math.max(mid,at-(temp<SWEAT_COLD?2:1))];
}


const HOUR=3600000;
// Perfil de demanda logística con el modelo existente. No extrapola una previsión incompleta.
export function weatherDemandProfile({total,along=[],start,sweat='normal',stale=false,effort=null}){
  if(stale||!Number.isFinite(start)||!Number.isFinite(total)||total<=0||total>240*HOUR||!Array.isArray(along)||along.length<2||along.some(w=>w.outsideForecast||!Number.isFinite(w.temp)||!Number.isFinite(w.eta)))return null;
  const samples=along.map(w=>({ms:w.eta-start,temp:w.temp}));
  if(Math.abs(samples[0].ms)>1000||Math.abs(samples.at(-1).ms-total)>1000||samples.some((s,i)=>i>0&&s.ms<=samples[i-1].ms))return null;
  samples[0].ms=0;samples.at(-1).ms=total;
  const tempAt=ms=>{
    const i=samples.findIndex(s=>s.ms>=ms);
    if(i<=0)return samples[i===0?0:samples.length-1].temp;
    const a=samples[i-1],b=samples[i];
    return a.temp+(b.temp-a.temp)*(ms-a.ms)/(b.ms-a.ms);
  };
  // Cada intervalo conserva el modelo térmico existente; integra en horas reales,
  // incluyendo las paradas del horario elegido y el último tramo parcial.
  const heatCuts=[...new Set([0,total,...samples.map(s=>s.ms),...Array.from({length:Math.min(240,Math.ceil(total/HOUR)-1)},(_,i)=>(i+1)*HOUR)])].sort((a,b)=>a-b);
  const base=heatCuts.slice(1).flatMap((to,i)=>{
    const from=heatCuts[i],temp=tempAt((from+to)/2),heat=fluidRange(temp,sweat).mid;
    const inner=[from,...(effort||[]).map(b=>b.from).filter(ms=>ms>from&&ms<to),to];
    return inner.slice(1).map((end,k)=>({from:inner[k],to:end,temp,heat,f:effortAt(effort,(inner[k]+end)/2)}));
  });
  // El esfuerzo solo reparte: el total sigue siendo el que pide la temperatura.
  const sum=k=>base.reduce((v,b)=>v+(b.to-b.from)*b.heat*(k?b.f:1),0),scale=effort?sum(0)/sum(1):1;
  const legs=[];let ml=0;
  for(const {from,to,temp,heat,f} of base){
    const rate=heat*f*scale,need=(to-from)*rate/HOUR;
    legs.push({from,to,temp,rate,ml,need});ml+=need;
  }
  return {total,legs,need:ml,samples,tempAt};
}

// Desplaza las horas de paso al añadir una parada. En la espera conserva el
// valor local. La comprobación final vuelve a usar la previsión real recalculada.
export function delayWeatherProfile(profile,stops=[],delay=0){
  if(!profile||!delay||!stops.length)return profile;
  const cuts=[...new Set([0,profile.total,...profile.legs.map(l=>l.to),...stops.filter(s=>s>0&&s<profile.total)])].sort((a,b)=>a-b);
  const dwell=new Set(stops.filter(s=>s>0&&s<profile.total));let shift=0,ml=0;
  const legs=[];
  const add=(from,to,rate)=>{if(to<=from)return;const need=(to-from)*rate/HOUR;legs.push({from,to,rate,ml,need});ml+=need;};
  for(let i=1;i<cuts.length;i++){
    const from=cuts[i-1],to=cuts[i],rate=profile.legs.find(l=>(from+to)/2<=l.to).rate;
    if(dwell.has(from)){add(from+shift,from+shift+delay,rate);shift+=delay;}
    add(from+shift,to+shift,rate);
  }
  return {total:profile.total+shift,legs,need:ml};
}

export function profileIntervalDemand(profile,from,to){
  if(!profile)return null;
  return profile.legs.reduce((sum,l)=>sum+Math.max(0,Math.min(to,l.to)-Math.max(from,l.from))*l.rate/HOUR,0);
}

function weatherAxis(profile){
  const {total,legs,need:ml}=profile;
  // Cambio de eje: tiempo equivalente a 1000 ml/h. El simulador de existencias
  // sigue gestionando los mismos rellenos, recambios, huecos y confirmaciones.
  const warp=ms=>{
    if(ms<=0)return 0;if(ms>=total)return ml*3600;
    const l=legs.find(l=>ms<=l.to);
    return (l.ml+(ms-l.from)*l.rate/HOUR)*3600;
  };
  const unwarp=virtual=>{
    if(virtual===null)return null;
    const volume=virtual/3600;
    if(volume<=0)return 0;if(volume>=ml)return total;
    const l=legs.find(l=>volume<=l.ml+l.need+1e-9);
    return Math.min(total,l.from+(volume-l.ml)*HOUR/l.rate);
  };
  return {warp,unwarp};
}

// Sin recargas se usa el mismo criterio conservador que para el corte del mapa.
// Si sobra agua en meta, no extrapolamos el tiempo más allá de la previsión.
export function initialAutonomyMs(ml,mlh,profile=null,effort=null){
  const steady=effortTime(effort,mlh,ml);
  if(!profile||ml>profile.need)return steady;
  return Math.min(steady,weatherAxis(profile).unwarp(ml*3600));
}

function warpOptions(options,warp){
  // El perfil ya incluye el esfuerzo: aquí el eje es de volumen.
  return {...options,effort:null,mlh:1000,bottles:(options.bottles||[]).map(b=>({...b,pickMs:b.pickMs>0?warp(b.pickMs):b.pickMs})),
    refills:(options.refills||[]).map(warp)};
}

// Solo logística: calcula el primer déficit con las cantidades y recargas
// propuestas. No cambia la pauta de tomas ni el líquido configurado por hora.
export function climateStockRunOut(profile,options){
  if(!profile)return null;
  const {warp,unwarp}=weatherAxis(profile);
  return unwarp(drinkPlan(warp(profile.total),warpOptions(options,warp)).runOut);
}

// Intervalos sin existencias de la misma simulación climática, en tiempo real.
export function climateStockGaps(profile,options){
  if(!profile)return [];
  const {warp,unwarp}=weatherAxis(profile),total=warp(profile.total);
  return stockGaps(drinkPlan(total,warpOptions(options,warp)),total,unwarp);
}
function stockGaps(drink,total,unwarp=ms=>ms){
  const gaps=[];let end=0;
  const add=stop=>{if(stop-end>1e-3)gaps.push([unwarp(end),unwarp(stop)]);};
  for(const leg of drink.legs){add(leg.ms0);end=Math.max(end,leg.ms1);}
  add(total);
  return gaps;
}

// El perfil y la lista del Brífing muestran cada déficit previsto una sola vez.
// Las recargas pendientes cuentan en el plan. Solo se excluyen las no disponibles.
export function briefingDrySpans({total,options,refills=[],picks=[],points,times},profile=null){
  const opts={...options,refills:refills.filter(r=>!r.unavailable).map(r=>r.ms),
    bottles:options.bottles.filter(b=>!(b.pickMs>0)||!picks.some(p=>p.unavailable&&p.ms===b.pickMs))};
  const gaps=stockGaps(drinkPlan(total,opts),total).concat(climateStockGaps(profile,opts));
  const spans=[];
  for(const [a,b] of gaps.sort((x,y)=>x[0]-y[0])){
    const from=distAtTime(points,times,a),to=distAtTime(points,times,b),last=spans.at(-1);
    if(last&&from<=last.to)last.to=Math.max(last.to,to);
    else spans.push({from,to});
  }
  return spans;
}

export function weatherWaterScenario({total,options,refills=[],picks=[],points,times,along=[],start,sweat='normal',stale=false}){
  if(!points?.length||times?.length!==points.length||!Number.isFinite(options?.mlh)||options.mlh<=0)return null;
  const profile=weatherDemandProfile({total,along,start,sweat,stale,effort:options.effort});
  if(!profile)return null;
  const {samples,tempAt,need:ml}=profile,{warp,unwarp}=weatherAxis(profile);
  const event=r=>({...r,ms:Number.isFinite(r.ms)?warp(r.ms):NaN});
  const opts=warpOptions(options,warp);
  const v=waterCoverage(warp(total),opts,refills.map(event),picks.map(event));
  const baseline=waterCoverage(total,options,refills,picks);
  const mark=x=>x===null?null:{ms:x,d:distAtTime(points,times,x)};
  const confirmed=mark(unwarp(v.confirmedRunOut)),planned=mark(unwarp(v.runOut));
  const rows=[];
  for(let from=0;from<total;from+=HOUR){
    const to=Math.min(total,from+HOUR);
    const temperatures=[tempAt(from),tempAt(to),...samples.filter(s=>s.ms>from&&s.ms<to).map(s=>s.temp)];
    rows.push({from,to,d0:distAtTime(points,times,from),d1:distAtTime(points,times,to),min:Math.min(...temperatures),max:Math.max(...temperatures),need:(warp(to)-warp(from))/3600});
  }
  // Avisa si el escenario climático detecta un problema adicional o un corte anterior.
  const worse=v.over>baseline.over||(v.state==='deficit'&&baseline.state!=='deficit')||
    (confirmed!==null&&(baseline.confirmedRunOut===null||confirmed.ms<baseline.confirmedRunOut-60000))||
    (planned!==null&&(baseline.runOut===null||planned.ms<baseline.runOut-60000));
  const initial=(options.bottles||[]).filter(b=>!(b.pickMs>0)).reduce((sum,b)=>sum+b.ml0,0);
  return {rows,initialMs:initialAutonomyMs(initial,options.mlh,profile,options.effort),need:ml,baselineNeed:options.mlh*total/HOUR,state:v.state,over:v.over,confirmed,planned,worse};
}

// El plan automático debe cubrir ambos escenarios; el favorable nunca oculta
// un déficit del otro ni da por confirmado un suministro provisional.
export function mergeClimateCoverage(base,climate){
  if(!climate)return base;
  const first=(a,b)=>a===null?b:b===null?a:Math.min(a,b);
  const runOut=first(base.runOut,climate.planned?.ms??null);
  const confirmedRunOut=first(base.confirmedRunOut,climate.confirmed?.ms??null);
  const over=Math.max(base.over,climate.over);
  return {...base,runOut,confirmedRunOut,over,state:over>0||runOut!==null?'deficit':confirmedRunOut!==null?'pending':'covered'};
}

export function weatherWaterNotice(c){
  if(!c?.worse)return null;
  const stop=c.planned&&(!c.confirmed||c.planned.ms<c.confirmed.ms)?c.planned:c.confirmed;
  const location=stop?' desde el km '+(Math.floor(stop.d/100)/10).toLocaleString('es-ES'):'';
  return {id:'agua-clima-tramos',level:'warn',ref:'agua',d:stop?.d??0,
    text:'Simulación climática por tramos: posible falta de agua'+location,
    hint:'Revisa la carga y los suministros confirmados. No reduce ni sustituye los avisos del plan.'};
}

function weatherWaterHtml(c,integrated=false){
  if(!c)return '<p class="wa-note">Agua por tramos: necesita una previsión completa y vigente hasta meta.</p>';
  const n=(v,d=1)=>v.toLocaleString('es-ES',{maximumFractionDigits:d});
  const duration=ms=>{const m=Math.round(ms/60000);return Math.floor(m/60)+' h '+String(m%60).padStart(2,'0');};
  const notice=weatherWaterNotice(c);
  const stop=c.planned&&(!c.confirmed||c.planned.ms<c.confirmed.ms)?c.planned:c.confirmed;
  return `<details class="setup-details wa-climate" ${notice?'open':''}><summary>Agua por tramos · ${integrated?'estrategia automática':'previsión horaria'}</summary>
    <div class="wa-strip"><div>Plan actual<b>${n(c.baselineNeed/1000,2)} L</b></div><div>Simulación climática<b>${n(c.need/1000,2)} L</b></div></div>
    <div class="wa-result wa-${c.state==='covered'?'review':'bad'}" role="status"><strong>${c.over?'Capacidad superada':stop?'Posible falta de agua · km '+n(Math.floor(stop.d/100)/10):'Sin déficit simulado'}</strong>
    <p>${c.state==='pending'?'Depende de suministros pendientes de confirmar. ':''}${integrated?'La estrategia automática ha considerado ambos escenarios para la logística de agua.':'Comprobación independiente con las mismas paradas y bidones. No modifica tu plan.'}</p></div>
    <table class="wa-table" aria-label="Simulación climática por horas"><thead><tr><th>Tiempo desde salida</th><th>Km</th><th>Temperatura</th><th>Agua estimada</th></tr></thead><tbody>
    ${c.rows.map(r=>`<tr><td>${duration(r.from)}–${duration(r.to)}</td><td>${n(r.d0/1000)}–${n(r.d1/1000)}</td><td>${Math.round(r.min)}–${Math.round(r.max)} °C</td><td>${n(r.need/1000,2)} L</td></tr>`).join('')}</tbody></table>
    <p class="wa-note">Estimación logística interpolada a las horas de paso; no es una pauta personal de bebida ni garantiza disponibilidad de agua. Los avisos y recordatorios del plan actual siguen vigentes.</p></details>`;
}

// Compara los cinco perfiles con la misma carga y las mismas paradas.
// No llama a la sincronización de bidones ni escribe en el perfil del ciclista.
export function waterProfiles(input) {
  const {total,options,points,times,temp,stale,integrate=false,refills=[],picks=[]}=input;
  if(stale||!fluidRange(temp)||!(total>0)||!options||!points?.length||times?.length!==points.length)return [];
  const initial=(options.bottles||[]).filter(b=>!(b.pickMs>0)).reduce((sum,b)=>sum+b.ml0,0);
  return Object.entries(WATER_SWEAT).map(([key,label])=>{
    const mlh=fluidRange(temp,key).mid;
    const trial={...options,mlh};
    const climate=integrate?weatherWaterScenario({...input,sweat:key,options:trial}):null;
    const coverage=mergeClimateCoverage(waterCoverage(total,trial,refills,picks),climate);
    const ms=coverage.state==='pending'?coverage.confirmedRunOut:coverage.runOut;
    const cut=ms==null?null:distAtTime(points,times,ms);
    return {key,label,mlh,cut,state:coverage.state,over:coverage.over,
      initialMs:climate?.initialMs??effortTime(options.effort,mlh,initial),need:Math.max(mlh*total/HOUR,climate?.need||0)};
  });
}

export function waterScenarios({total,options,refills=[],picks=[],points,times,temp=null,sweat='normal',climate=null}) {
  if(!Number.isFinite(total)||total<=0||!Number.isFinite(options?.mlh)||options.mlh<=0 ||
     !points?.length||times?.length!==points.length)return null;
  const rate=options.mlh, range=fluidRange(temp,sweat);
  const start=(options.bottles||[]).filter(b=>!(b.pickMs>0)).reduce((sum,b)=>sum+b.ml0,0);
  // La carga y las paradas se mantienen fijas para aislar el efecto del consumo.
  const rates=range
    ? [range.lo, Math.round((range.lo+range.mid)/2),range.mid,Math.round((range.mid+range.hi)/2),range.hi]
    : [rate,Math.ceil(rate*11/10),Math.ceil(rate*12/10)];
  const cutoff=ms=>ms===null?null:{ms,d:distAtTime(points,times,ms)};
  const supplies=[...refills,...picks].filter(q=>q.ms>0&&q.ms<total&&!q.unavailable).sort((a,b)=>a.ms-b.ms);
  const rows=[...new Set([...rates,rate])].sort((a,b)=>a-b).map(mlh=>{
    const v=waterCoverage(total,{...options,mlh},refills,picks);
    const confirmed=cutoff(v.confirmedRunOut), planned=cutoff(v.runOut);
    const next=supplies.find(q=>q.confirmed&&q.ms>(confirmed?.ms??total));
    const pending=supplies.filter(q=>!q.confirmed&&q.ms<=(confirmed?.ms??total));
    return {mlh,state:v.state,over:v.over,confirmed,planned,need:mlh*total/3600000,
      initialMs:effortTime(options.effort,mlh,start), next:next?.d??null, pending:pending.map(q=>q.d)};
  });
  return {rate,range,rows,total,start,temp,sweat,climate,hasPending:supplies.some(q=>!q.confirmed)};
}

export function waterPanel(data,{engine,selected,official=false,manual=false,stale=false,automatic=false,climateIntegrated=false,compareOnly=false}={}) {
  if(!data)return '<p class="hint">Faltan datos de la ruta para calcular la autonomía.</p>';
  const timing=Object.hasOwn(engineNames,engine)?'el horario elegido ('+engineNames[engine]+')':'el tiempo conservador';
  const {rate,range,rows,total,start,temp,sweat,hasPending}=data;
  const row=rows.find(r=>r.mlh===selected)||rows.find(r=>r.mlh===rate);
  const testing=row.mlh!==rate;
  const fmt=(n,d=1)=>n.toLocaleString('es-ES',{maximumFractionDigits:d});
  const km=d=>fmt(Math.floor(d/100+1e-8)/10);
  const time=ms=>{
    const mins=Math.floor(ms/60000+1e-8);
    return mins<1&&ms>0?'&lt;1 min':mins<60?mins+' min':Math.floor(mins/60)+' h '+String(mins%60).padStart(2,'0')+' min';
  };
  const cell=(r,c)=>r.over?'—':c===null?'Meta':c.ms===0?'Sin agua':km(c.d)+' km';
  const notice=()=>{
    if(row.over)return ['bad','Capacidad superada','Hay más bidones de salida que espacios disponibles. Revisa la carga antes de calcular la autonomía.'];
    if(row.state==='deficit'&&row.planned&&(!row.confirmed||row.planned.ms<row.confirmed.ms)){
      return ['bad','Falta agua en el km '+km(row.planned.d),'Revisa los bidones de sustitución. La carga prevista deja un tramo sin cubrir.'];
    }
    if(row.confirmed===null){
      const direct=row.initialMs+0.001>=total;
      const title=direct?'Alcanza sin recargar':'Alcanza con las paradas confirmadas';
      if(!range)return ['review',title+' en esta simulación','Comprueba la temperatura y el consumo previsto antes de salir.'];
      if(direct&&Math.abs(row.initialMs-total)<0.001)return ['review','Llegada sin margen de agua','Lo previsto al salir se agotaría justo en meta sin recargas. Prevé una alternativa.'];
      return ['ok',title,direct?'El agua de salida cubre el consumo simulado.':'Comprueba que los puntos siguen operativos y el agua es potable.'];
    }
    const stop=row.confirmed;
    const title=stop.ms===0?'Sin agua al salir':`Agua hasta el km ${km(stop.d)} · ${time(stop.ms)}`;
    if(row.state==='pending'){
      const places=[...new Set(row.pending.map(d=>fmt(d/1000)))];
      return ['review',title,'El plan depende de agua sin verificar. '+(places.length?'Revisa '+(places.length===1?'el km ':'los km ')+places.join(' · ')+'. ':'')+'Si falta agua, cambia la ruta o aplázala.'];
    }
    const gap=row.next!==null?`El siguiente suministro confirmado está en el km ${fmt(row.next/1000)}. `:'';
    const action=stop.ms===0?'Revisa lo que llevas al salir.':`Prevé agua potable antes del km ${km(stop.d)} o lleva más agua desde la salida.`;
    return ['bad',title,gap+action+' Si no puedes cubrir el tramo, cambia la ruta o aplázala.'];
  };
  const [level,title,advice]=notice();
  const higher=rows.at(-1);
  const stress=row.state==='covered'&&higher.mlh>row.mlh&&higher.confirmed;
  const rateField=official?'':`<label class="wa-input"><span>Plan · ml/h</span><input type="number" inputmode="numeric" min="200" max="1500" step="1" data-fuel="mlh" value="${Math.round(rate)}"></label>`;
  const condition=range?`${fmt(temp)} °C de media · intervalo orientativo de <b>${range.lo}–${range.hi} ml/h</b>`:
    (stale?'Previsión guardada o incompleta.':'Sin previsión de temperatura.')+' Comparamos el plan con un consumo un 10 % y un 20 % mayor.';
  return `<section class="wa-panel" aria-label="Autonomía de agua">
    ${compareOnly?'':`<div class="wa-head"><strong>Autonomía de agua</strong><span>${official?'Modo oficial':'Bidones'}</span></div>
    <div class="wa-settings">${rateField}<label class="wa-input"><span>Sudoración habitual</span><select data-water-sweat>${Object.entries(WATER_SWEAT).map(([v,label])=>`<option value="${v}" ${sweat===v?'selected':''}>${label}</option>`).join('')}</select></label></div>`}
    <div class="wa-info">${condition}${!range&&!manual?' La cifra de partida es provisional.':manual&&range?' El plan conserva tu valor manual.':''}</div>
    <div class="wa-strip"><div>Al salir<b>${fmt(start/1000,3)} L</b></div><div>Sin recargar<b>${row.over?'—':time(row.initialMs)}</b></div><div>Duración<b>${time(total)}</b></div></div>
    <div class="wa-result wa-${level}" role="status"><div>${testing?'Simulación':climateIntegrated?'Plan de referencia':'Tu plan'} · ${row.mlh} ml/h</div><strong>${title}</strong><p>${advice}</p>${stress?`<p>Con ${higher.mlh} ml/h, el agua confirmada se agotaría en el km ${km(higher.confirmed.d)}.</p>`:''}</div>
    <div class="wa-how">Elige una fila para comparar sin cambiar tu plan.</div>
    <table class="wa-table" aria-label="Autonomía según el consumo"><thead><tr><th scope="col">ml/h</th><th scope="col">Total</th><th scope="col">Agua confirmada</th>${hasPending?'<th scope="col">Con pendientes</th>':''}</tr></thead>
      <tbody>${rows.map(r=>`<tr data-water-row="${r.mlh}" class="${r.mlh===row.mlh?'wa-chosen':''}"><th scope="row"><button type="button" class="wa-rate" data-act="water-preview" data-v="${r.mlh}" aria-pressed="${r.mlh===row.mlh}" aria-label="Comparar ${r.mlh} ml/h${r.mlh===rate?', plan actual':''}">${r.mlh}${r.mlh===rate?(climateIntegrated?'<small>Ref.</small>':'<small>Plan</small>'):''}</button></th><td>${fmt(r.need/1000,2)} L</td><td class="${r.over||r.confirmed?'wa-cut':''}">${cell(r,r.confirmed)}</td>${hasPending?`<td class="wa-uncertain">${cell(r,r.planned)}</td>`:''}</tr>`).join('')}</tbody>
    </table>
    <p class="wa-note">Los km marcan el primer punto donde faltaría agua, con ${timing} y las paradas actuales.${hasPending?' La última columna supone que funcionan los puntos pendientes.':''}</p>
    ${testing?`<div class="wa-actions">${range?`<button type="button" class="btn primary" data-act="water-apply" data-v="${row.mlh}">Usar ${row.mlh} ml/h</button>`:''}<button type="button" class="btn" data-act="water-preview" data-v="${rate}">Volver al plan</button></div>${range&&automatic?'<p class="wa-note">Al aplicar, se recalculan los bidones o las paradas automáticas.</p>':''}`:''}
    ${manual&&!official&&!compareOnly?'<button type="button" class="linkbtn wa-auto" data-act="fluid-auto">Volver al cálculo automático</button>':''}
    ${weatherWaterHtml(data.climate,climateIntegrated)}
    <p class="wa-caution">Estimación logística. No reduzcas lo que bebes para que cuadre el recorrido ni fuerces una cantidad. Deja margen para imprevistos.</p>
  </section>`;
}
