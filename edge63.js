// Cada preparación guarda quién avisa junto a los códigos y su FIT.
import {selectCoursePoints} from './fit.js';
import {displayCues,displayStops,edgeProfile,encodeTerrainDisplay,decodeDisplay} from './display-studio.js';

export function edgeMode(value) {
  return value==='display'?'display':'fit';
}

// Las preparaciones previas se vuelven a generar desde su estrategia.
// No se deben combinar un FIT guardado y una pantalla de otro reparto de avisos.
export function isEdgePreparation(snap) {
  const data=snap?.displayData,td=snap?.transfer?.decoded;
  return !!data?.edge63 && !!td?.edge63 &&
    data.edge63.fitAlerts===td.edge63.fitAlerts &&
    (edgeMode(snap.screen?.edgeMode)==='fit')===td.edge63.fitAlerts &&
    !!data.terrain===!!td.terrain;
}

// El origen de un aviso importa aunque se llame igual que una fuente.
export function intakePoint(meal) {
  const kinds=new Set(meal.items.map(it=>it.food?.kind));
  if(kinds.size===1&&kinds.has('bebida'))return {type:'W'};
  const kind=kinds.size>1?'mixed':kinds.has('gel')?'gel':kinds.has('solido')?'solid':'food';
  return {type:'F',kind,grams:Number.isFinite(meal.grams)&&meal.grams>=0&&meal.grams<1294.5?Math.round(meal.grams):null};
}

export function edgeData(plan,{track,waypoints,water,events,owner}) {
  const {distance}=plan;
  const pins=new Map(), portions=new Map(), reminders=[];
  // El avituallamiento tiene prioridad sobre una recarga en el mismo metro.
  const mark=(metres,type)=>{
    const d=Math.round(metres);
    if(Number.isFinite(metres)&&d>0&&d<distance&&(!pins.has(d)||type==='U'))pins.set(d,type);
  };
  for(const p of water){
    mark(p.d,p.unavailable?'X':p.confirmed?'R':'P');
    if(p.confirmed&&!p.unavailable)reminders.push({type:'W',d:p.d});
  }
  for(const p of waypoints){
    if(p.type==='oficial'||p.type==='avit')mark(p.d,'U');
    else if(p.stop>0)mark(p.d,'S');
  }
  for(const event of events){
    if(!event.intake)continue;
    const {type,kind,grams}=event.intake,d=Math.round(event.d);
    // Los avisos en meta o fuera del límite del TD permanecen en el FIT.
    if(!Number.isFinite(d)||d<0||d>=distance)continue;
    reminders.push({type,d});
    if(type==='F'){
      const prev=portions.get(d);
      const sum=prev?.grams==null||grams==null?null:prev.grams+grams;
      portions.set(d,prev?{kind:prev.kind===kind?kind:'mixed',grams:sum!=null&&sum<=1294?sum:null}:{kind,grams});
    }
  }
  const cues=displayCues(reminders,distance);
  const stops=displayStops(Array.from(pins,([d,type])=>({type,d})),distance);
  const data={...edgeProfile(track.points,track.hasEle),fitAlerts:owner==='fit',cues,stops,
    portions:cues.filter(c=>c.type==='F').map(c=>portions.get(c.d))};
  // Incluso en modo Display hay avisos que solo puede emitir el FIT.
  const linked=linkedPoints(events,data,plan);
  const selected=new Set(selectCoursePoints(linked,track.distance));
  data.missing=linked.filter(e=>e.intake&&!selected.has(e)).length;
  return data;
}

// Solo se quitan las tomas que el Edge puede hacer sonar. Un W en una
// parada es una recarga para CueAlerts.mc y queda a cargo del trayecto.
export function linkedPoints(events,edge,plan) {
  if(!edge||edge.fitAlerts)return events;
  const stops=new Set([...edge.stops.map(x=>x.d),...plan.rows.filter(x=>x.stop>0).map(x=>x.d)]);
  const tones=new Set(edge.cues.filter(c=>c.type!=='W'||!stops.has(c.d)).map(c=>c.type+c.d));
  return events.filter(e=>!e.intake||!tones.has(e.intake.type+Math.round(e.d)));
}

export function edgeTransfer(plan,prefs,data,terrain,work,ranges) {
  const {relief,fitAlerts,missing,profile,cues,stops,portions}=data;
  if(missing)throw Error('El FIT deja fuera '+missing+(missing===1?' aviso de toma. ':' avisos de tomas. ')+
    (fitAlerts?'Elige Race Display para los avisos o reduce puntos en Trayecto FIT.':'Reduce puntos en Trayecto FIT.'));
  const code=encodeTerrainDisplay(plan,{...prefs,edge63:{relief,fitAlerts}},profile,cues,terrain,work,ranges,stops,portions);
  const decoded=decodeDisplay(code,plan);
  if(decoded.edge63?.fitAlerts!==fitAlerts||decoded.cues.length!==cues.length||
     (decoded.stops?.length||0)!==stops.length||(decoded.portions?.length||0)!==portions.length||
     (prefs.autoClimb&&decoded.view?.climbs?.length!==ranges.length))
    throw Error('Revisa el plan. Falta algún aviso, parada o subida en la configuración.');
  return {code,decoded};
}
