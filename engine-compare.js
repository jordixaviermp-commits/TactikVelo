// Comparador de motores de «Actualiza tu estrategia»: cuál encaja con la ruta, qué aporta cada uno y dónde
// se separan dos horarios. Solo explica. Nunca cambia el motor ni recalcula un horario.
import { gradeAt, selectableEngines, STRATEGY_ENGINES } from './logic.js';
import { windingFactors } from './lib/track.js';
import { esc } from './sheet-rows.js';
import { isRoad, kindAt, motionKinds } from './motion-engine.js';
import { motionTotals } from './motion-learning.js';
import { minuteGap } from './engine-fold.js';
import { clock } from './analytics.js';

// Error medio del tiempo en marcha, en %, al recalcular salidas reales con los vatios y el viento de cada día (v146).
// Son de un solo ciclista: sirven para ordenar los motores, no prometen una hora. De gravel no hay ninguna.
export const MEASURED=Object.freeze({
  road:{rides:33,label:'carretera',error:{road:2.5,motion:3,precision:4,central:4.5}},
  mtb:{rides:41,label:'MTB',error:{mtb:5,motion:5,precision:6.5,central:6.5}}
});
// Con al menos esta parte del tiempo en sendero, el Opus 5.6 falló menos que el Motor MTB. Con menos, al revés.
export const TRAIL_SHARE=.2;
// Las salidas del ciclista mandan sobre la tabla desde este número y con esta ventaja, en puntos.
const OWN_RIDES=5, OWN_GAP=1;

const same=lines=>({road:lines,mtb:lines,gravel:lines});
const learns='Aprende de ti desde la primera salida incluida.';
const TRAITS={
  central:{plus:same(['Sigue tus vatios tal cual, sin más supuestos.']),
    minus:{road:['Baja cerca de un 10 % más rápido de lo real.'],
      mtb:['Baja cerca de un 20 % más rápido de lo real y se adelanta en asfalto.'],
      gravel:['No distingue el estado de cada pista.']}},
  slow:{plus:same(['Reserva margen para agua, comida y luz.']),
    minus:same(['No busca acertar la hora: lo normal es llegar antes.'])},
  precision:{plus:same(['Suma el viento lateral en asfalto.']),
    minus:{road:['Como el Central, baja cerca de un 10 % más rápido de lo real.'],
      mtb:['Fuera del asfalto no cambia nada respecto al Central.'],
      gravel:['Fuera del asfalto no cambia nada respecto al Central.']}},
  mtb:{plus:same(['En pista fue el que menos falló.','Cuenta rampas, frenadas y relanzamientos.',
      'En salidas largas sube los hidratos y evita huecos sin comer.']),
    minus:same(['En bajadas y senderos falló más que el Opus 5.6.'])},
  astra:{plus:same(['Estima cómo enlazas las curvas y cuánto cuesta recuperar velocidad en terreno irregular.']),
    minus:same(['En prueba. Un track con pocos puntos puede ocultar curvas y cambios de pendiente.'])},
  mtb2:{plus:same(['Ajusta el ritmo cada 200 m a partir de 86 salidas de montaña.']),
    minus:same(['Se entrenó con un solo ciclista. Comprueba el resultado en tus recorridos.'])},
  road:{plus:same(['Fue el que menos falló en carretera.','Tiene en cuenta si ruedas en grupo.',learns]),
    minus:same(['El efecto del grupo sale de pocas salidas.'])},
  motion:{plus:{road:['Quedó a medio punto del Road 2.0.',learns],
      mtb:['Fue el que menos falló en bajadas, senderos y tramos sin camino en el mapa.',learns],
      gravel:['Distingue el estado de cada pista y el viento de cada hora.',learns]},
    minus:{road:['No tiene en cuenta si ruedas en grupo.'],
      mtb:['En pista suele quedarse algo lento.'],
      gravel:['Faltan pruebas generales en gravel.']}}
};

const n1=x=>x.toLocaleString('es-ES',{maximumFractionDigits:1});
const int=x=>Math.round(x).toLocaleString('es-ES');
const share=x=>x>0&&x<.01?'menos del 1 %':Math.round(x*100)+' %';
const minutes=ms=>Math.round(Math.abs(ms)/60000);
const signed=ms=>minutes(ms)?(ms>0?'+':'−')+minutes(ms)+' min':'igual';
// Una unidad no se separa de su cifra al cambiar de línea.
const tight=text=>text.replace(/(\d) (?=%|km\b|min\b|h\b)/g,'$1&nbsp;');
const short=key=>STRATEGY_ENGINES[key].replace(/^Motor (?=Opus|Road|GPT)/,'');

/** Clase de bici con la que se miden los motores. */
export const bikeKind=pace=>isRoad(pace)?'road':pace?.profile==='mtb'?'mtb':'gravel';

const slopes=new WeakMap();
function slopeKinds(points) {
  if(!slopes.has(points))slopes.set(points,Array.from({length:points.length-1},(_,i)=>
    kindAt(gradeAt(points,(points[i].d+points[i+1].d)/2,100))));
  return slopes.get(points);
}
/** Tramos de firme { d0, d1, cls } con lo que no tiene camino en el mapa aparte, como 'unmapped'. */
export function groundParts(segs,quality=[]) {
  const off=quality.filter(q=>q.q==='unmapped');
  return segs.flatMap(s=>{
    if(s.cls||!off.length)return [s];
    const parts=[];
    let at=s.d0;
    for(const q of off){
      const a=Math.max(at,q.d0),b=Math.min(s.d1,q.d1);
      if(b<=a)continue;
      if(a>at)parts.push({d0:at,d1:a,cls:''});
      parts.push({d0:a,d1:b,cls:'unmapped'});
      at=b;
    }
    return at<s.d1?[...parts,{d0:at,d1:s.d1,cls:''}]:parts;
  });
}
/** Firme de cada segmento. `grounds`: tramos ordenados { d0, d1, cls }; lo que no cubren queda sin confirmar. */
function groundKinds(points,grounds) {
  let g=0;
  return Array.from({length:points.length-1},(_,i)=>{
    const mid=(points[i].d+points[i+1].d)/2;
    while(g<grounds.length&&grounds[g].d1<=mid)g++;
    return g<grounds.length&&grounds[g].d0<=mid?grounds[g].cls||'':'';
  });
}
const groundNames={carretera:'Carretera',pista:'Pista',sendero:'Sendero',unmapped:'Sin camino en el mapa','':'Firme sin confirmar'};

/** Parte del tiempo en marcha con el firme conocido y en sendero, que incluye lo que no tiene camino en el mapa (`off`). */
export function trailTime(points,tl,grounds) {
  const kinds=groundKinds(points,grounds);
  let total=0,known=0,trail=0,off=0;
  kinds.forEach((cls,i)=>{
    const ms=tl.seg.dt[i];
    total+=ms;
    if(cls)known+=ms;
    if(cls==='sendero'||cls==='unmapped')trail+=ms;
    if(cls==='unmapped')off+=ms;
  });
  return total>0?{known:known/total,trail:trail/total,off:off/total}:{known:0,trail:0,off:0};
}

// Repechos separados y repartidos. Pendiente sobre las cotas suavizadas a
// 60 m, cada 20 m. Cada muro necesita 40 m al 10 % y 8 m de subida dentro
// de un esfuerzo de hasta 300 m. Una subida continua cuenta como mucho una vez.
function repeatedWalls(points,total){
  let first=0,last=-Infinity,count=0,run=0,steep=0,gain=0,gap=false,i=1;
  for(let d=20;d<=total+20;d+=20){
    const grade=d<total?gradeAt(points,d,30):0;
    if(grade>=.04){
      while(i<points.length-1&&points[i].d<d)i++;
      if(points[i].d-points[i-1].d>50||grade>.35)gap=true;
      run+=20;
      gain+=20*grade;
      if(grade>=.1)steep+=20;
      continue;
    }
    if(!gap&&run<=300&&steep>=40&&gain>=8&&d-last>=300){
      if(!count)first=d;
      last=d;
      count++;
    }
    run=steep=gain=0;
    gap=false;
  }
  return count>=Math.max(3,total/5000)&&last-first>=.15*total;
}

// Las mismas curvas enlazadas del Planner. Una horquilla aislada o un
// camino sin cartografiar no bastan para dar por técnico el recorrido.
const technical=new WeakMap();
function technicalRoute(points) {
  const total=points?.at(-1)?.d;
  if(!(Number.isFinite(total)&&total>=500))return false;
  if(!technical.has(points)){
    const factors=windingFactors(points);
    let turns=0;
    for(let i=0;i<factors.length;i++){
      const step=points[i+1].d-points[i].d;
      if(factors[i]<1&&step<=50)turns+=step;
    }
    technical.set(points,turns>=Math.max(300,total*.1)||repeatedWalls(points,total));
  }
  return technical.get(points);
}
const contexts={
  road:'carretera',gravel:'gravel','mtb-technical':'MTB con senderos técnicos, giros enlazados o muros cortos',
  'mtb-mixed':'MTB mixto','mtb-track':'MTB con poco sendero'
};

/** Agrupación fijada al guardar la referencia. Nunca se deduce del tiempo real. */
export function routeKind(pace,{trail=0,off=0,known=0}={},points) {
  const bike=bikeKind(pace);
  if(bike!=='mtb')return bike;
  const mapped=Math.max(0,trail-off);
  if((mapped>=.05&&['technical','veryTechnical'].includes(pace.mtbTrail))||technicalRoute(points))return 'mtb-technical';
  if(known-off<.5)return 'mtb-unknown';
  return trail>=TRAIL_SHARE?'mtb-mixed':'mtb-track';
}

/** Misma salida y mismos tramos para TODOS los candidatos. Cada actividad
 * pesa una vez, con independencia de la duración y del número de muestras. */
export function contestErrors(pace,kind,history=[],before=Infinity) {
  if(!Object.hasOwn(contexts,kind)||!kind.startsWith(bikeKind(pace))||['pack','group'].includes(pace.company))return [];
  const keys=selectableEngines(pace);
  const sums=new Map(keys.map(k=>[k,0])),counted=new Set();
  for(const {at,end,profile,contest:c} of history){
    if(!Number.isFinite(at)||!(at<before&&(end??at)<=before)||counted.has(at)||
      !profile||bikeKind({profile})!==bikeKind(pace)||c?.version!==1||c.kind!==kind||!Array.isArray(c.rows))continue;
    const errors=new Map(c.rows.map(r=>[r?.key,r?.error]));
    if(errors.size!==c.rows.length||!keys.every(k=>Number.isFinite(errors.get(k))&&errors.get(k)>=0))continue;
    counted.add(at);
    for(const k of keys)sums.set(k,sums.get(k)+errors.get(k));
  }
  const n=counted.size;
  return n?keys.map(key=>({key,n,error:sums.get(key)/n})).sort((a,b)=>a.error-b.error):[];
}

// La recomendación y el detalle comparten umbral y población.
function comparableScores(pace,paired){
  const keys=selectableEngines(pace),n=paired?.[0]?.n;
  if(!(n>=OWN_RIDES&&Number.isInteger(n))||paired.length!==keys.length||
      !keys.every(key=>paired.some(r=>r.key===key&&r.n===n&&Number.isFinite(r.error)&&r.error>=0)))return [];
  return [...paired].sort((a,b)=>a.error-b.error);
}

/** Error medio de cada motor en las salidas del ciclista con esa clase de bici: [{ key, n, error }], de menor a mayor. */
export function ownErrors(pace,{motion=[],mtb=[]}={}) {
  const kind=bikeKind(pace),sums=new Map(),counted=new Set();
  const add=(key,real,predicted)=>{
    if(!(real>0&&predicted>0))return;
    const q=sums.get(key)||{n:0,sum:0};
    q.n++;q.sum+=Math.abs(predicted/real-1);
    sums.set(key,q);
  };
  for(const {at,m} of motion){
    if(bikeKind(m)!==kind)continue;
    const t=motionTotals(m);
    add(m.engine==='road'?'road':'motion',t.real,t.motion);
    add('central',t.real,t.central);
    counted.add(at);
  }
  if(kind==='mtb')for(const {at,mtb:{rows}} of mtb){
    const sum=key=>rows.reduce((a,r)=>a+r[key],0);
    add('mtb',sum('realMs'),sum('predictedMs'));
    if(!counted.has(at))add('central',sum('realMs'),sum('baseMs'));
  }
  return [...sums].map(([key,{n,sum}])=>({key,n,error:100*sum/n})).sort((a,b)=>a.error-b.error);
}

function byRoute(kind,{trail,off,known,loading}) {
  if(kind==='road')return {key:'road',state:'Medido',why:'Fue el que menos falló en carretera. El Opus 5.6 quedó a medio punto.'};
  if(kind==='gravel')return {key:'motion',state:'Sin medir',why:'Distingue el estado de cada pista. Falta una referencia general de error en gravel.'};
  if(known<.5)return {key:'mtb',state:'Provisional',
    why:(loading?'El firme aún se está buscando.':'Falta el firme de buena parte de la ruta.')+' Si hay mucho sendero, encaja mejor el Opus 5.6.'};
  const time=off>0&&off>=trail?`El ${share(off)} del tiempo en marcha transcurre sin camino en el mapa`:
    trail?`El ${share(trail)} del tiempo en marcha va por sendero${off>0?' o fuera de los caminos del mapa':''}`:
    known<.99?'No hay sendero en la parte identificada':'No hay sendero';
  return trail>=TRAIL_SHARE
    ?{key:'motion',state:'Medido, por poco',why:`${time}. Desde el ${share(TRAIL_SHARE)}, falló algo menos que el Motor MTB.`}
    :{key:'mtb',state:'Medido, por poco',why:`${time}. Por debajo del ${share(TRAIL_SHARE)}, falló algo menos que el Opus 5.6.`};
}
/**
 * Motor que mejor encaja con la bici y el terreno: { key, state, why }. `trail`, `off` y `known` salen de `trailTime`.
 * Para una clase de recorrido solo cuentan salidas emparejadas. El historial anterior
 * (`own`) no compara siempre las mismas salidas y se conserva para referencias antiguas.
 */
export function recommendEngine({pace,trail=0,off=0,known=0,loading=false,own=[],paired=[],kind}) {
  const usual=byRoute(bikeKind(pace),{trail,off,known,loading});
  const choices=selectableEngines(pace);
  if(kind||paired.length){
    if(!Object.hasOwn(contexts,kind)||!kind.startsWith(bikeKind(pace)))return usual;
    const scores=comparableScores(pace,paired);
    const [best,second]=scores;
    if(!second||second.error-best.error<OWN_GAP)return usual;
    return {key:best.key,state:'Tus salidas',paired:scores,kind,
      legacyMtb:best.key!=='mtb'&&scores.some(r=>r.key==='mtb'),
      why:`En tus ${best.n} salidas de ${contexts[kind]} tuvo un error medio del ${n1(best.error)} % frente al ${n1(second.error)} % de ${short(second.key)} en los mismos tramos.`};
  }
  const enough=own.filter(q=>q.n>=OWN_RIDES&&choices.includes(q.key)),mine=enough.find(q=>q.key===usual.key),best=enough[0];
  if(!mine||best===mine||mine.error-best.error<OWN_GAP)return usual;
  return {key:best.key,state:'Tus salidas',
    why:`En tus ${best.n} salidas falló menos: ${n1(best.error)} % frente al ${n1(mine.error)} % del ${short(usual.key)}.`};
}

/** Diferencia entre dos horarios de la misma ruta, `b` − `a` en ms, repartida por pendiente, por firme y en paradas. */
export function splitDifference(points,a,b,grounds=[]) {
  const group=(kinds,names)=>{
    const rows=new Map(Object.entries(names).map(([key,label])=>[key,{label,metres:0,ms:0}]));
    kinds.forEach((key,i)=>{
      const row=rows.get(key);
      row.metres+=points[i+1].d-points[i].d;
      row.ms+=b.seg.dt[i]-a.seg.dt[i];
    });
    return [...rows.values()].filter(r=>r.metres>0);
  };
  const stopped=tl=>tl.total-tl.moving;
  return {slope:group(slopeKinds(points),motionKinds),ground:group(groundKinds(points,grounds),groundNames),stops:stopped(b)-stopped(a)};
}

/** Si elegir uno u otro cambia algo en esta ruta. `diff`: minutos que suma `to` frente a `from`. `name`: el del plan sin motor elegido. */
export function engineVerdict({from,name='',to,diff,moving,pace,error=MEASURED[bikeKind(pace)]?.error}) {
  const min=Math.abs(diff);
  if(!min)return {level:'same',text:'Da la misma hora de llegada que tu plan.'};
  if(to==='slow'&&diff>0)return {level:'margin',text:`Añade ${min} min de margen a tu plan. No intenta acertar la hora.`};
  const gap=`Llegas ${min} min ${diff<0?'antes':'después'} que ${name?'en '+name.toLowerCase():'con el '+short(from)}.`;
  if(to==='slow')return {level:'margin',text:gap+' Aquí no añade margen a tu plan.'};
  if(from==='slow')return {level:'margin',text:gap+' El Conservador lleva margen añadido.'};
  if(!error)return {level:'unknown',text:gap+' Falta una referencia general de error en gravel.'};
  if(!Number.isFinite(error[from])||!Number.isFinite(error[to]))return {level:'unknown',text:gap+' Falta un margen de error comparable para estos motores.'};
  const usual=Math.max(1,Math.round(Math.max(error[from],error[to])/100*moving/60000));
  return min<=usual
    ?{level:'close',text:`${gap} Da casi igual: su error habitual en una salida así ronda ${usual===1?'el minuto':`los ${usual} min`}.`}
    :{level:'apart',text:`${gap} Es más que su error habitual (${usual===1?'cerca de 1 min':`unos ${usual} min`}): aquí la elección cuenta.`};
}

const listed=lines=>lines.join(' ');
/** Pros y contras de un motor con esa clase de bici. */
export function engineTraits(key,pace,note='') {
  const kind=bikeKind(pace),{plus,minus}=TRAITS[key];
  return `<div class="precision-choice engine-traits"><b>${STRATEGY_ENGINES[key]}${note?' · '+note:''}</b>
      <small><b>A favor</b> ${tight(listed(plus[kind]))}</small>
      <small><b>En contra</b> ${tight(listed(minus[kind]))}</small></div>`;
}

/** Comparación de un motor con el que usa ahora el plan. `from` y `to`: { key, tl, load, note }. `from.name`: 'Automático' si no hay motor elegido. */
export function engineComparison({points,grounds,from,to,pace,arrival,paired=[]}) {
  const scores=comparableScores(pace,paired);
  const personal=[from.key,to.key].every(key=>scores.some(q=>q.key===key));
  const error=personal?Object.fromEntries(scores.map(q=>[q.key,q.error])):MEASURED[bikeKind(pace)]?.error;
  const diff=minuteGap(from.tl.total,to.tl.total);
  const verdict=engineVerdict({from:from.key,name:from.name,to:to.key,diff,moving:from.tl.moving,pace,error});
  const row=(label,a,b)=>`<tr><th scope="row">${label}</th><td class="num">${a}</td><td class="num">${b}</td></tr>`;
  const value=(load,key,unit)=>Number.isFinite(load?.[key])?int(load[key])+' '+unit:'—';
  const miss=key=>Number.isFinite(error?.[key])?n1(error[key])+' %':'—';
  const name=({key,name})=>(name||short(key)).replace(/ (?=\d)/g,'&nbsp;');
  const {slope,ground,stops}=splitDifference(points,from.tl,to.tl,grounds);
  const part=r=>`<tr><th scope="row">${r.label}</th><td class="num">${r.metres?n1(r.metres/1000)+' km':'—'}</td><td class="num">${signed(r.ms)}</td></tr>`;
  const part2=(title,rows)=>rows.some(r=>minutes(r.ms))?`<tr><th colspan="3" scope="colgroup">${title}</th></tr>`+rows.map(part).join(''):'';
  const parts=part2('Por pendiente',slope)+(ground.length>1?part2('Por firme',ground):'')+
    (minutes(stops)?part2('Paradas',[{label:'Rellenos y pausas',ms:stops}]):'');
  return `<p class="engine-verdict" data-verdict="${verdict.level}">${tight(verdict.text)}</p>
      ${engineTraits(to.key,pace)}${from.key===to.key?'':engineTraits(from.key,pace,from.note||'el que usa el automático')}
      <table class="precision-table"><thead><tr><th>En esta ruta</th><th>${name(from)}</th><th>${name(to)}</th></tr></thead><tbody>
      ${row('Duración',clock(from.tl.total),clock(to.tl.total))}
      ${row('Llegada',arrival(from.tl.total),arrival(to.tl.total))}
      ${row('Trabajo',value(from.load,'kJ','kJ'),value(to.load,'kJ','kJ'))}
      ${row('Potencia NP',value(from.load,'np','W'),value(to.load,'np','W'))}
      ${error?row(personal?`Error en tus ${scores[0].n} salidas similares`:'Error medido',miss(from.key),miss(to.key)):''}</tbody></table>
      ${parts?`<table class="precision-table engine-parts"><thead><tr><th>Dónde cambia</th><th>Distancia</th><th>${name(to)}</th></tr></thead><tbody>${parts}</tbody></table>`:''}`;
}

/** Criterio general, por bici y terreno. Es el mismo con el que se recomienda. */
export function engineGuide(open=false) {
  const row=(route,key,kind)=>`<tr><th scope="row">${route}</th><td>${short(key).replace(' ','&nbsp;')}</td><td class="num">${kind?n1(MEASURED[kind].error[key])+' %':'sin medir'}</td></tr>`;
  return `<details class="planner-detail" data-sec="engine-guide" ${open?'open':''}><summary><b>Qué motor elegir</b><small class="planner-note">Según la bici y el terreno</small><span>Detalles</span></summary>
      <div class="precision-body"><table class="precision-table"><thead><tr><th>Tu ruta</th><th>Motor</th><th>Error medio</th></tr></thead><tbody>
      ${row('Carretera','road','road')}
      ${row(`MTB con un ${share(TRAIL_SHARE)} o más de sendero`,'motion','mtb')}
      ${row('MTB con menos sendero','mtb','mtb')}
      ${row('Gravel','motion','')}</tbody></table>
      <p class="hint">Referencia general de ${MEASURED.road.rides} salidas de carretera y ${MEASURED.mtb.rides} de MTB de un ciclista, con sus vatios y el viento de cada día. Tus resultados tienen prioridad a partir de ${OWN_RIDES} salidas similares comparadas en los mismos tramos si un motor aventaja al segundo en al menos un punto de error.</p></div></details>`;
}

/** Recomendación razonada. El botón solo aparece si el motor recomendado no es el que ya usa el plan. */
export function engineAdvice(advice,{pace,selected='',own=[],metrics,compare=false,expanded=false}) {
  const {key,state,why}=advice,kind=bikeKind(pace),measured=MEASURED[kind];
  const choices=selectableEngines(pace);
  own=own.filter(q=>choices.includes(q.key));
  const source=Number.isFinite(measured?.error[key])&&state!=='Tus salidas'?`${measured.rides} salidas de ${measured.label} de un ciclista, con un ${n1(measured.error[key])} % de error medio.`:'';
  const n=advice.paired?.[0]?.n||0;
  const mine=n?(state==='Tus salidas'?'':n<OWN_RIDES?`Tienes ${n} de ${OWN_RIDES} salidas similares comparadas.`:`En ${n} salidas similares la diferencia entre los dos mejores motores es menor de un punto.`):
    own.length?`${advice.kind?'Histórico por bicicleta':'Error en tus salidas incluidas'}: ${own.map(q=>`${short(q.key)} ${n1(q.error)} % (${q.n})`).join(' · ')}.`:'';
  const ready=metrics&&metrics.ready!==false&&metrics.duration&&metrics.duration!=='—';
  const stats=ready?[metrics.duration,metrics.arrival&&'Llegada '+metrics.arrival,metrics.work,metrics.np&&'NP '+metrics.np]
    .filter(Boolean).map(s=>`<span class="num">${tight(esc(s))}</span>`).join(' '):'';
  return `<div class="precision-choice engine-advice"><small>${ready?'Motor recomendado':'Recomendado para esta ruta'}</small><b>${STRATEGY_ENGINES[key]}</b>
      ${stats?`<span class="step-estimates">${stats}</span>`:''}
      <span>${tight(why)}</span>
      <small><b>${state}${source?':':'.'}</b> ${tight([source,mine].filter(Boolean).join(' '))}</small>
      ${key===selected?'':`<button type="button" class="tv-action" data-act="step-pick" data-engine="${key}">${ready?'Usar recomendado':'Usar '+STRATEGY_ENGINES[key]}</button>`}
      ${compare?`<button type="button" class="tv-action" data-act="step-list" aria-expanded="${!!expanded}">${expanded?'Ocultar':'Comparar'} motores</button>`:''}</div>`;
}
