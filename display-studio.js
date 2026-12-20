// Display Studio: visual preferences and route-bound visual reminders, independent of TV1/FIT.
import { raceChecksum } from './race-plan.js';
import { pointAt } from './lib/track.js';
export const DISPLAY_FIELDS = ['Ocultar','Pulso (FC)','Cadencia','Velocidad','Altitud','Dist. restante','Tiempo transcurr.','Tiempo restante est.'];
export const DISPLAY_PRESETS = {
  race:{fields:[0,0],profile:true,theme:'dark'},
  mtb:{fields:[0,4],profile:true,theme:'dark'},
  road:{fields:[3,2],profile:true,theme:'light'},
  endurance:{fields:[6,0],profile:false,theme:'dark'}
};
export function normalizeDisplay(value) {
  const valid = x => Number.isInteger(x)&&x>=0&&x<DISPLAY_FIELDS.length;
  const a=valid(value?.fields?.[0])?value.fields[0]:1;
  let b=valid(value?.fields?.[1])?value.fields[1]:2;
  if(a && a===b)b=0;
  return {fields:[a,b],profile:value?.profile!==false,theme:value?.theme==='light'?'light':'dark'};
}
export function displayProfile(points, hasEle) {
  if(!hasEle||points.length<2)return [];
  const distance=points.at(-1).d;
  const elevations=Array.from({length:24},(_,i)=>pointAt(points,distance*i/23).es);
  if(!elevations.every(Number.isFinite))return [];
  const min=Math.min(...elevations),span=Math.max(1,Math.max(...elevations)-min);
  return elevations.map(e=>Math.round((e-min)/span*35));
}
const enc=(n,w)=>n.toString(36).toUpperCase().padStart(w,'0');
const legacyTypes=['F','W'], splitTypes=['F','D','R'];
export function displayCues(cues,distance,types=legacyTypes) {
  return [...new Map(cues.filter(c=>types.includes(c.type)&&Number.isFinite(c.d))
    .map(c=>({...c,d:Math.round(c.d)})).filter(c=>c.d>=0&&c.d<distance)
    .map(c=>[c.type+c.d,c])).values()].sort((a,b)=>a.d-b.d||a.type.localeCompare(b.type));
}
// Congela las dos versiones juntas. TD1/TD2 clasifican las tomas mixtas como
// comida. TD3 conserva cada tipo explícito, sin inferir tomas de los bidones.
export function plannerDisplayCues(feeds,refills,picks,distance) {
  const legacy=[], split=[];
  for(const {items,d} of feeds){
    if(!items.length)continue;
    const food=items.some(it=>it.food?.kind!=='bebida');
    legacy.push({type:food?'F':'W',d});
    if(food)split.push({type:'F',d});
    if(items.some(it=>it.food?.kind==='bebida'))split.push({type:'D',d});
  }
  for(const {d} of [...refills,...picks]){
    legacy.push({type:'W',d});
    split.push({type:'R',d});
  }
  return {cues:displayCues(legacy,distance),splitCues:displayCues(split,distance,splitTypes)};
}
function displayBody(format,plan,prefs,profile,cues) {
  const p=normalizeDisplay(prefs), nums=p.profile&&profile.length===24?profile:[];
  const types=format==='TD3'?splitTypes:legacyTypes;
  if(format==='TD3'&&cues.some(c=>!types.includes(c.type)))throw Error('Tipo de aviso TD3 inválido');
  const ordered=displayCues(cues,plan.distance,types);
  if(ordered.length>160)throw Error('Demasiados puntos para Display Studio (máximo 160). Reduce los avisos o divide el recorrido.');
  if(!/^[A-Z0-9]{3}$/.test(plan.id)||nums.some(n=>!Number.isInteger(n)||n<0||n>35))throw Error('Datos de pantalla inválidos');
  if(ordered.some(c=>c.d>=36**4))throw Error('Distancia de aviso fuera de rango');
  return format+plan.id+p.fields.join('')+(p.theme==='dark'?'D':'L')+(nums.length?'1':'0')+nums.map(n=>enc(n,1)).join('')+ordered.map(c=>c.type+enc(c.d,4)).join('');
}
export function encodeDisplay(plan,prefs,profile,cues) {
  const body=displayBody('TD1',plan,prefs,profile,cues);
  return body+raceChecksum(body);
}
// Terreno B de TD2 y TD3. Conserva salida y meta, añade puntos donde más error causa la interpolación.
// Los umbrales se aplican al ascenso del Planner, no a las 24 alturas del dibujo.
function ascentKnots(terrain,distance,capacity){
  const limit=Math.min(56,capacity);
  if(limit<2)throw Error('La configuración supera la longitud admitida. Desactiva el terreno o reduce los avisos.');
  const points=[{d:0,gain:0}];
  for(const sample of terrain.samples){
    const d=Math.round(sample.d),gain=Math.round(sample.gain);
    if(!Number.isFinite(d)||!Number.isFinite(gain)||gain<0||gain>=36**4||d<points.at(-1).d||gain<points.at(-1).gain)throw Error('Datos de desnivel inválidos');
    if(d<=0||d>=distance)continue;
    if(d===points.at(-1).d)points.at(-1).gain=gain;
    else points.push({d,gain});
  }
  const total=Math.round(terrain.gain);
  if(!Number.isFinite(total)||total<points.at(-1).gain||total>=36**4||distance<=0||distance>=36**4)throw Error('Desnivel fuera de rango');
  points.push({d:distance,gain:total});
  function segment(a,b){
    const start=points[a], end=points[b], slope=(end.gain-start.gain)/(end.d-start.d);
    let error=0,split=a;
    for(let i=a+1;i<b;i++){
      const deviation=Math.abs(points[i].gain-start.gain-(points[i].d-start.d)*slope);
      if(deviation>error){error=deviation;split=i;}
    }
    return {a,b,error,split};
  }
  const segments=[segment(0,points.length-1)];
  while(segments.length+1<limit){
    let index=0;
    for(let j=1;j<segments.length;j++)if(segments[j].error>segments[index].error)index=j;
    const {a,b,error,split}=segments[index];
    if(error<=2)break;
    segments.splice(index,1,segment(a,split),segment(split,b));
  }
  return [points[0],...segments.map(s=>points[s.b])];
}

function withTerrain(body,plan,terrain){
  const summits=[...new Set(terrain.summits.map(Math.round))].filter(d=>d>0&&d<=plan.distance).sort((a,b)=>a-b);
  if(summits.length>160)throw Error('Demasiadas cimas. Desactiva el terreno para copiar la configuración.');
  const peaks='C'+enc(summits.length,2)+summits.map(x=>enc(x,4)).join('');
  // Reservar 3 caracteres de cabecera B y 3 de integridad.
  const knots=ascentKnots(terrain,plan.distance,Math.floor((837-body.length-peaks.length-6)/8));
  return body+'B'+enc(knots.length,2)+knots.map(p=>enc(p.d,4)+enc(p.gain,4)).join('')+peaks;
}
export function encodeTerrainDisplay(plan,prefs,profile,cues,terrain){
  if(!terrain)return encodeDisplay(plan,prefs,profile,cues);
  const body=withTerrain(displayBody('TD2',plan,prefs,profile,cues),plan,terrain);
  return body+raceChecksum(body);
}
export function encodeSplitDisplay(plan,prefs,profile,cues,terrain=null){
  let body=displayBody('TD3',plan,prefs,profile,cues);
  if(terrain)body=withTerrain(body,plan,terrain);
  return body+raceChecksum(body);
}
export function decodeDisplay(code,plan) {
  if(typeof code!=='string'||!/^TD[123][A-Z0-9]{3}[0-7]{2}[DL][01][A-Z0-9]*$/.test(code)||code.length>837||code.length<13||code.slice(3,6)!==plan.id||raceChecksum(code.slice(0,-3))!==code.slice(-3))throw Error('Configuración de pantalla inválida o de otro plan');
  const fields=[+code[6],+code[7]];
  if(fields[0]&&fields[0]===fields[1])throw Error('Campos repetidos');
  const start=code[9]==='1'?34:10, end=code.length-3;
  const format=code.slice(0,3), types=format==='TD3'?splitTypes:legacyTypes;
  let cueEnd=start,terrain;
  while(cueEnd<end&&types.includes(code[cueEnd]))cueEnd+=5;
  if(cueEnd>end||(cueEnd-start)/5>160)throw Error('Longitud de configuración inválida');
  if(format==='TD2'||cueEnd<end){
    let i=cueEnd;
    const samples=[];
    if(format==='TD2'&&code[i]==='A'&&i+100<=end){
      // Primeras versiones de TD2 con 24 muestras equidistantes.
      i++;
      for(let j=0;j<24;j++,i+=4)samples.push({d:plan.distance*j/23,gain:parseInt(code.slice(i,i+4),36)});
    }else if(format!=='TD1'&&code[i]==='B'&&i+3<=end){
      const size=parseInt(code.slice(i+1,i+3),36);
      i+=3;
      if(size<2||size>56||i+8*size+3>end)throw Error('Longitud del terreno inválida');
      for(let j=0;j<size;j++,i+=8)samples.push({d:parseInt(code.slice(i,i+4),36),gain:parseInt(code.slice(i+4,i+8),36)});
    }else throw Error('Sección de pantalla inválida');
    if(samples[0].d!==0||samples[0].gain!==0||samples.at(-1).d!==plan.distance||
      samples.some((p,n)=>n>0&&(p.d<=samples[n-1].d||p.gain<samples[n-1].gain)))throw Error('Muestras de desnivel inválidas');
    const count=parseInt(code.slice(i+1,i+3),36);
    if(code[i]!=='C'||count>160||i+3+4*count!==end)throw Error('Cimas inválidas');
    const summits=Array.from({length:count},(_,n)=>parseInt(code.slice(i+3+n*4,i+7+n*4),36));
    if(summits.some((v,n)=>v<=0||v>plan.distance||(n>0&&v<=summits[n-1])))throw Error('Cimas inválidas');
    terrain={samples,gain:samples.at(-1).gain,summits};
  }
  const profile=start===34?[...code.slice(10,34)].map(x=>parseInt(x,36)):[];
  const cues=[];
  for(let i=start;i<cueEnd;i+=5){
    const type=code[i],d=parseInt(code.slice(i+1,i+5),36);
    if(d>=plan.distance||d<(cues.at(-1)?.d??0)||cues.some(c=>c.d===d&&c.type===type))throw Error('Punto de pantalla inválido');
    cues.push({type,d});
  }
  return {fields,theme:code[8]==='D'?'dark':'light',profile,cues,...(terrain?{terrain}:{})};
}
export function nextDisplayCue(cues,type,d) {
  return cues.find(c=>c.type===type&&c.d>=d)??null;
}

// Perfil y pendientes calculados sobre el trazado original suavizado, no sus 24 puntos normalizados.
// La ganancia restante es una estimación con la histéresis de 3 m del Planner.
export function displayTerrain(points,hasEle,climbs=[]){
  if(!hasEle||points.length<2||!points.every(p=>Number.isFinite(p.es)&&Number.isFinite(p.d)))return null;
  let gain=0,base=points[0].es;
  const samples=points.map(p=>{
    if(p.es-base>=3){gain+=p.es-base;base=p.es;}
    else if(base-p.es>=3)base=p.es;
    return {d:p.d,gain};
  });
  const summits=climbs.map(c=>c.end).filter(d=>Number.isFinite(d)&&d>0&&d<=points.at(-1).d).sort((a,b)=>a-b);
  return {samples,summits:[...new Set(summits)],gain};
}
export function displayTerrainAt(terrain,d){
  if(!terrain||!Number.isFinite(d))return {ascent:null,summits:[]};
  const p=terrain.samples;
  let lo=0,hi=p.length-1;
  while(hi-lo>1){const mid=(hi+lo)>>1;if(p[mid].d<=d)lo=mid;else hi=mid;}
  const a=p[lo],b=p[hi],f=Math.max(0,Math.min(1,(d-a.d)/Math.max(1e-9,b.d-a.d)));
  return {ascent:Math.max(0,Math.round(terrain.gain-a.gain-(b.gain-a.gain)*f)),summits:terrain.summits.filter(x=>x>d)};
}
