// Datos de solo lectura de la estrategia. Pasar por un km no acredita una toma.
import { indexAt } from './lib/track.js';

const list = x => Array.isArray(x) ? x : [];
const text = s => typeof s === 'string' ? s.trim() : '';
const number = new Intl.NumberFormat('es-ES', {maximumFractionDigits: 1});
const fractions = {1:'¼', 2:'½', 3:'¾'};
const samePoint = (a,b) => Math.abs(a.d-b.d)<1;
const usable = p => p && !p.disabled && p.enabled!==false && p.planned!==false &&
  (!(p.source==='osm' || p.src==='osm') || p.planned===true);
const dry = p => p.unavailable || p.dry || p.check?.status==='dry' || p.status==='dry';
const waterPoint = p => p.waterPoi || p.poiCategory==='water' || p.poi?.category==='water' ||
  ['agua','fuente'].includes(p.type) || p.kind==='water';
const postNames = {oficial:'Avituallamiento oficial', avit:'Avituallamiento', bar:'Bar o tienda', reagrupa:'Reagrupamiento'};

function intake(m,drink,items) {
  const names = items.map(it=>{
    const name = text(it.name) || ({bebida:'Bebida',gel:'Gel',solido:'Sólido',sales:'Sales',cafeina:'Cafeína'})[it.kind] || 'Comida';
    const short = name==='Barrita energética'?'Barrita':name;
    return (it.n>1 ? it.n+' × ' : '') + short + (it.hc>0?' · '+number.format(it.hc)+' g':'');
  });
  const fraction = drink && fractions[m.portion];
  const fallback = text(m.label) || (drink?'Bebida':'Comida');
  // Las preparaciones antiguas solo guardaban la etiqueta abreviada del Garmin.
  const label = fraction ? 'Bebida · '+fraction+' bidón' : names.length ? names.join(' + ') :
    fallback.replace(/\s+(\d+)g$/i,' · $1 g');
  const grams = items.length && items.every(i=>Number.isFinite(i.hc)) ?
    items.reduce((s,i)=>s+i.hc*(i.n||1),0) : m.grams;
  const ml = items.reduce((s,i)=>s+(i.ml||0)*(i.n||1),0);
  const detail = [grams>0 && number.format(grams)+' g de hidratos', ml>0 && number.format(ml)+' ml']
    .filter(Boolean).join(' · ');
  return {d:m.d, kind:drink?'drink':'food', drink, label, detail, ms:m.ms, kj:m.kj, portion:m.portion};
}

function plannedStops(route,total) {
  const modern = Array.isArray(route.mobileWaypoints);
  const source = modern ? route.mobileWaypoints : list(route.stops);
  const inside = p => usable(p) && Number.isFinite(p.d) && p.d>0 && p.d<total;
  const posts=[], refills=[], supplied=list(route.mobileWater);
  for(const p of source) {
    if (!inside(p)) continue;
    const name=text(p.name);
    // En planes anteriores, courseStops convirtió algunos avisos de agua en paradas.
    if (!modern && /^(Agua no disponible|Agua por verificar)$/i.test(name)) continue;
    if (waterPoint(p)) {
      if (!dry(p) && p.water!==false && !(p.waterPoi && !p.water)) refills.push(p);
      continue;
    }
    const planned = p.stop>0 || Object.hasOwn(postNames,p.type) || (!modern && p.kind==='stop');
    if (!planned || (p.poiCategory==='service' && !(p.stop>0) && !p.water)) continue;
    const refill=!!p.water && !dry(p);
    posts.push({d:p.d,kind:'stop',label:name || postNames[p.type] || 'Parada',refill,
      confirmed:refill && !!p.confirmed,minutes:p.stop});
  }
  for(const w of [...refills,...supplied]) {
    if (!inside(w) || dry(w) || w.water===false) continue;
    const pickup=Number.isInteger(w.k);
    const label=pickup?'Recogida de bidón':text(w.name)||'Recarga de agua';
    // Un puesto y su recarga comparten fila. Conservamos las tomas simultáneas,
    // las recogidas de bidones y las paradas distintas en el mismo kilómetro.
    const near=posts.filter(p=>samePoint(p,w));
    const match=!pickup && (near.find(p=>p.label===label||p.waterName===label) || near.find(p=>p.kind==='stop'&&!p.waterName));
    if(match) {
      match.refill=true;
      match.confirmed ||= !!w.confirmed;
      match.waterName=label;
    } else {
      posts.push({d:w.d,kind:'water',label,refill:true,confirmed:!!w.confirmed,pickup,ml:w.ml});
    }
  }
  for (const w of list(route.timeline?.dw ?? route.timeline?.t?.dw)) {
    if(!inside(w) || !(w.ms>0) || posts.some(p=>samePoint(p,w)) ||
       source.some(p=>Number.isFinite(p?.d)&&samePoint(p,w)) ||
       supplied.some(p=>Number.isFinite(p?.d)&&samePoint(p,w))) continue;
    posts.push({d:w.d,kind:'stop',label:'Parada',refill:false,minutes:w.ms/60000});
  }
  return posts.map(p=>{
    const detail=[p.minutes>0 && number.format(p.minutes)+' min',
      p.waterName && p.waterName!==p.label && p.waterName,
      p.pickup ? p.ml>0 && number.format(p.ml)+' ml' :
        p.refill && (p.confirmed?'Recarga prevista':'Recarga prevista · Agua sin verificar')]
      .filter(Boolean).join(' · ');
    return {...p,detail};
  });
}

/** Todas las distancias están en metros. Las etiquetas son texto plano. */
export function mobilePlan(route={}) {
  const total=route.points?.at(-1)?.d ?? route.distance;
  if(!Number.isFinite(total) || total<=0) return [];
  const events=[{kind:'start',d:0,label:'Salida'},...plannedStops(route,total)];
  const valid=m=>usable(m)&&Number.isFinite(m.d)&&m.d>=0&&m.d<=total;
  for(const m of list(route.mobileMeals ?? route.meals)) {
    if(!valid(m)) continue;
    const items=list(m.items).filter(Boolean);
    if(!items.length) events.push(intake(m,!!m.drink,[]));
    for (const drink of [false,true]) {
      const group=items.filter(i=>(i.kind==='bebida')===drink);
      if(group.length) events.push(intake(m,drink,group));
    }
  }
  for(const m of list(route.drinkReminders)) {
    if(valid(m) && m.d>0 && m.d<total) events.push(intake(m,true,[]));
  }
  events.push({kind:'finish',d:total,label:'Meta'});
  return events.sort((a,b)=>a.d-b.d).map((e,i)=>({...e,id:e.kind+'-'+i}));
}

/** D+ pendiente. Misma histéresis de 3 m sobre las cotas suavizadas que buildTrack.
 *  Una sola pasada al abrir la ruta, luego búsqueda binaria por cada posición. */
export function gainProfile(points) {
  if(!Array.isArray(points) || points.length<2) return ()=>null;
  const gain=new Float64Array(points.length);
  let ref=points[0]?.es ?? points[0]?.ele;
  for(let i=0;i<points.length;i++){
    const p=points[i], h=p?.es ?? p?.ele;
    if(!Number.isFinite(h) || !Number.isFinite(p?.d) || (i && p.d<points[i-1].d)) return ()=>null;
    if(i) gain[i]=gain[i-1];
    if(Math.abs(h-ref)>=3) {
      gain[i]+=Math.max(0,h-ref);
      ref=h;
    }
  }
  return d=>{
    if(!Number.isFinite(d)) return null;
    if(d<=points[0].d) return Math.round(gain.at(-1));
    if(d>=points.at(-1).d) return 0;
    const i=indexAt(points,d), a=points[i-1].d, b=points[i].d;
    const fraction=b===a?1:(d-a)/(b-a);
    return Math.round(gain.at(-1)-gain[i-1]-(gain[i]-gain[i-1])*fraction);
  };
}
