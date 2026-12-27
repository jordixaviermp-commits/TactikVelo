// Display Studio: visual preferences and route-bound visual reminders, independent of TV1/FIT.
import { raceChecksum } from './race-plan.js';
import { pointAt } from './lib/track.js';
export const DISPLAY_FIELDS = ['Ocultar','Pulso (FC)','Cadencia','Velocidad','Altitud','Dist. restante','Tiempo transcurr.','Tiempo restante est.','Trabajo acumulado (kJ)'];
export const MAP_FIELDS=['Desfase','Potencia 3 s','Dist. restante','Trabajo (kJ)','Pulso (FC)','Cadencia','Velocidad','Altitud'];
export function mapSlots(prefs){
  const m=prefs?.mapFields;
  return Array.isArray(m)&&m.length===3&&new Set(m).size===3&&m.every(x=>Number.isInteger(x)&&x>=0&&x<MAP_FIELDS.length)?[...m]:[0,1,2];
}
// El orden 0–15 coincide con los ajustes de campos de Connect IQ.
export const FIELD66 = ['Potencia 3 s','Potencia objetivo','Velocidad media','NP tramo','NP ruta','Velocidad actual','Pulso','Cadencia','Altitud','Trabajo total (kJ)','Tiempo en desvíos','Desfase real','Desfase sin desvíos','Próximo avituallamiento','Distancia restante','Tiempo transcurrido','NP subida','Potencia objetivo de subida','Tiempo de subida','Tiempo objetivo de subida','Distancia a cima'];
export const DEFAULT66 = {race66:[0,1,2,3],climb66:[0,16,17,18,19],xcm66:[0,9]};
// Media pantalla con perfil. Si falta esta preferencia, decide Connect IQ.
// La banda de tres campos (M) y la pantalla XCM completa son independientes.
export const SPLIT71_FIELDS = Object.freeze([0,9,1,5,6,7,8,15]);
function validSplit71(pair){
  return Array.isArray(pair)&&pair.length===2&&pair[0]!==pair[1]&&
    SPLIT71_FIELDS.includes(pair[0])&&SPLIT71_FIELDS.includes(pair[1]);
}
export function splitSlots(prefs){
  return validSplit71(prefs?.split71)?[...prefs.split71]:[0,9];
}
function slots66(key,a){
  return Array.isArray(a)&&a.length===DEFAULT66[key].length&&new Set(a).size===a.length&&
    a.every(x=>Number.isInteger(x)&&x>=0&&x<(key==='climb66'?21:16));
}
function studio66(value){
  const split=validSplit71(value?.split71);
  if(value?.v66!==true&&!split)return {};
  const result={v66:true};
  for(const key of Object.keys(DEFAULT66))result[key]=[...(slots66(key,value[key])?value[key]:DEFAULT66[key])];
  if(split)result.split71=[...value.split71];
  return result;
}
export const DISPLAY_PRESETS = {
  xcm:{layout:'kj',v66:true,autoClimb:true,fields:[0,0],profile:true,theme:'dark'},
  race:{fields:[0,0],profile:true,theme:'dark'},
  mtb:{fields:[0,4],profile:true,theme:'dark'},
  road:{fields:[3,2],profile:true,theme:'light'},
  endurance:{fields:[6,0],profile:true,theme:'dark'}
};
export function normalizeDisplay(value, preserveLegacy=false) {
  const valid = x => Number.isInteger(x)&&x>=0&&x<DISPLAY_FIELDS.length;
  const a=valid(value?.fields?.[0])?value.fields[0]:1;
  let b=valid(value?.fields?.[1])?value.fields[1]:2;
  if(a && a===b)b=0;
  const mapFields=mapSlots(value);
  return {...studio66(value),...(value?.layout==='kj'?{layout:'kj'}:{}),...(value?.autoClimb===true?{autoClimb:true}:{}),...(mapFields.join('')==='012'?{}:{mapFields}),fields:[a,b].map(x=>!preserveLegacy&&x===5?0:x),profile:value?.profile!==false,theme:value?.theme==='light'?'light':'dark'};
}
function sampleElevations(points, hasEle, count) {
  if(!Number.isInteger(count)||count<24||count>192)throw Error("Resolución de perfil inválida");
  if(!hasEle||points.length<2)return [];
  const distance=points.at(-1).d;
  const elevations=Array.from({length:count},(_,i)=>pointAt(points,distance*i/(count-1)).es);
  return elevations.every(Number.isFinite)?elevations:[];
}
export function displayProfile(points, hasEle, count=24) {
  const elevations=sampleElevations(points,hasEle,count);
  if(!elevations.length)return [];
  const min=Math.min(...elevations),span=Math.max(1,Math.max(...elevations)-min);
  return elevations.map(e=>Math.round((e-min)/span*35));
}
// J guarda el rango de alturas del perfil que se dibuja, independiente
// del ascenso acumulado de TD2. Un trazado sin cotas evita pendientes ficticias.
export function edgeProfile(points,hasEle) {
  const empty={profile:[],relief:0};
  if(!hasEle||!points.every(p=>Number.isFinite(p.es)&&Number.isFinite(p.d)))return empty;
  const elevations=sampleElevations(points,true,192);
  if(!elevations.length)return empty;
  const low=Math.min(...elevations),span=Math.max(...elevations)-low;
  const profile=elevations.map(e=>span<1?0:Math.round((e-low)*35/span));
  return {profile,relief:Math.round(span)};
}
const enc=(n,w)=>n.toString(36).toUpperCase().padStart(w,'0');
// Los avisos y las marcas del perfil viajan en la misma secuencia de metros.
// En TD1/TD2 una R identifica la recarga en el perfil y W conserva el aviso.
const CUE_TYPES=['F','W','Q','H'], WATER_STATES=['R','P','X'];
const STOP_TYPES=['S','U',...WATER_STATES];
const POINT_TYPES=[...CUE_TYPES,...STOP_TYPES];
const pointOrder=(a,b)=>a.d-b.d||a.type.localeCompare(b.type);
// Un puesto y un aviso pueden coincidir con una recarga, pero su estado es único.
const pointKey=(type,d)=>(WATER_STATES.includes(type)?'R':type)+d;
function displayPoints(points,distance,types) {
  return [...new Map(points.filter(c=>types.includes(c?.type)&&Number.isFinite(c.d))
    .map(c=>({...c,d:Math.round(c.d)})).filter(c=>c.d>=0&&c.d<distance)
    .map(c=>[c.type+c.d,c])).values()].sort(pointOrder);
}
export function displayCues(cues,distance) {return displayPoints(cues,distance,CUE_TYPES);}
export function displayStops(stops,distance) {return displayPoints(stops,distance,STOP_TYPES);}
// K1 opcional (v53): modo, ajustes, número de nudos y pares de metros y kJ.
// La misma tabla fija el orden, la anchura en base 36 y los límites en ambos sentidos.
const WORK_MODES=['off','kj','time'];
const WORK_FIELDS=[
  ['firstKj',3,1,3000],['everyKj',3,1,3000],
  ['firstMin',2,1,180],['everyMin',2,1,180],['backupMin',2,1,180],
  ['count',2,0,160],['budget',4,0,99999]
];
const WORK_LIMIT=40, DISPLAY_LIMIT=837;
function validateWork(work){
  if(!WORK_MODES.includes(work.mode)||(work.mode==='off'&&work.count!==0)||
    WORK_FIELDS.some(([key,,min,max])=>!Number.isInteger(work[key])||work[key]<min||work[key]>max))
    throw Error('Ajustes de trabajo o avisos inválidos');
}
function workPoints(samples,distance){
  if(!Array.isArray(samples)||samples.length<2||samples[0]?.d!==0||samples[0]?.kj!==0||
    !Number.isInteger(distance)||distance<=0||distance>=36**4||Math.round(samples.at(-1)?.d)!==distance)
    throw Error('La curva de trabajo debe ir de la salida a la meta del plan');
  const points=[{d:0,kj:0}];
  for(let i=1;i<samples.length;i++){
    const sample=samples[i],prev=samples[i-1];
    if(!Number.isFinite(sample?.d)||!Number.isFinite(sample.kj)||sample.d<=prev.d||
      sample.kj<prev.kj||Math.round(sample.kj)>=36**4)throw Error('Curva de trabajo inválida');
    const d=Math.round(sample.d),kj=Math.round(sample.kj);
    // Dos muestras del recorrido pueden redondearse al mismo metro.
    if(d===0)continue;
    if(d===points.at(-1).d)points.at(-1).kj=kj;
    else points.push({d,kj});
  }
  return points;
}
function readWork(code,start,end,distance){
  if(code[start+1]!=='1')throw Error('Versión de trabajo desconocida');
  let i=start+3;
  const read=width=>{
    if(i+width>end)throw Error('Configuración de trabajo incompleta');
    const value=parseInt(code.slice(i,i+width),36);
    i+=width;
    return value;
  };
  const work={mode:WORK_MODES[code[start+2]]};
  for(const [key,width] of WORK_FIELDS)work[key]=read(width);
  validateWork(work);
  const count=read(2);
  if(count<2||count>WORK_LIMIT)throw Error('Longitud de la curva de trabajo inválida');
  work.samples=workPoints(Array.from({length:count},()=>({d:read(4),kj:read(4)})),distance);
  return {work,next:i};
}
// TD2 B usa el ascenso del Planner, independiente de las alturas del dibujo.
function ascentPoints(terrain,distance){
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
  return points;
}

// Cada curva conserva sus dos extremos. Repartimos el resto del espacio entre
// ambas según el mayor error de interpolación respecto a su tolerancia.
function encodeCurves(curves,capacity){
  function segment({points,key},a,b){
    const start=points[a], end=points[b], slope=(end[key]-start[key])/(end.d-start.d);
    let error=0,split=a;
    for(let i=a+1;i<b;i++){
      const deviation=Math.abs(points[i][key]-start[key]-(points[i].d-start.d)*slope);
      if(deviation>error){error=deviation;split=i;}
    }
    return {a,b,error,split};
  }
  for(const curve of curves)curve.segments=[segment(curve,0,curve.points.length-1)];
  for(let used=2*curves.length;used<capacity;used++){
    let worst=1,selected,index;
    for(const curve of curves){
      if(curve.segments.length+1>=curve.limit)continue;
      for(let j=0;j<curve.segments.length;j++){
        const score=curve.segments[j].error/curve.tolerance;
        if(score>worst){worst=score;selected=curve;index=j;}
      }
    }
    if(!selected)break;
    const {a,b,split}=selected.segments[index];
    selected.segments.splice(index,1,segment(selected,a,split),segment(selected,split,b));
  }
  const encoded={};
  for(const {points,key,segments} of curves){
    const knots=[points[0],...segments.map(s=>points[s.b])];
    encoded[key]=enc(knots.length,2)+knots.map(p=>enc(p.d,4)+enc(p[key],4)).join('');
  }
  return encoded;
}

// v55: posiciones delta-codificadas en base 18 dentro del alfabeto base 36.
// 0..H terminan un entero; I..Z anuncian otro dígito. Distancias en pasos
// adaptativos, con error máximo de medio paso (salvo meta, siempre acotada).
const POSITION_STEPS=[1,5,10,25,50];
function deltaCode(n){
  let out='';
  do {const digit=n%18;n=Math.floor(n/18);out+=enc(digit+(n?18:0),1);}while(n);
  return out;
}
function readDelta(code,start,end){
  let n=0,factor=1;
  for(let k=0;k<5&&start<end;k++){
    const digit=parseInt(code[start++],36);
    n+=(digit%18)*factor;
    if(digit<18){
      if(k&&digit===0)break;
      return {n,next:start};
    }
    factor*=18;
  }
  throw Error('Posición compacta v55 inválida');
}
function quantized(d,distance,step){return d===distance?Math.ceil(distance/step):Math.round(d/step);}
function expandPosition(q,step,distance){
  if(q>Math.ceil(distance/step))throw Error('Posición compacta fuera del recorrido');
  return Math.min(distance,q*step);
}
function sortedRanges(ranges,distance){
  const climbs=Array.isArray(ranges)?ranges.map(c=>({start:Math.round(c.start),end:Math.round(c.end),name:c.name,autoName:c.autoName}))
    .sort((a,b)=>a.start-b.start):[];
  if(climbs.some((c,i)=>!Number.isInteger(c.start)||!Number.isInteger(c.end)||c.start<0||c.end<=c.start||
    c.end>distance||(i&&c.start<climbs[i-1].end)))throw Error('Subidas incompatibles con la pantalla');
  return climbs;
}
// Extensión opcional Y1. 0 es espacio, Z introduce un carácter de la tabla.
// Se conserva el alfabeto del canal TD y la suma de control cubre todo el bloque.
const EXTRA66="0ZÁÉÍÓÚÀÈÒÏÜÑÇ'-·.";
function title66(name){
  const plain=String(name??'').normalize('NFC').toUpperCase().replace(/’/g,"'").replace(/[^A-Z0-9ÁÉÍÓÚÀÈÒÏÜÑÇ'·.-]+/g,' ').trim();
  if(!plain||/^(SUBIDA|PUERTO|PUJADA|CLIMB) ?\d+$/.test(plain))return '';
  let title='';
  for(const ch of plain){
    const index=EXTRA66.indexOf(ch),token=index>=0?'Z'+enc(index,1):ch===' '?'0':ch;
    if(title.length+token.length>35)break;
    title+=token;
  }
  return title;
}
function write66(p,climbs,autoBudget){
  if(!p.v66)return '';
  const titles=[];
  climbs.forEach((c,i)=>{
    const title=title66(c.name);
    if(!title)return;
    const entry=enc(i,2)+enc(title.length,1)+title;
    if(c.autoName){
      if(entry.length>autoBudget)return;
      autoBudget-=entry.length;
    }
    titles.push(entry);
  });
  const header=p.split71?'Y2'+p.split71.map(x=>enc(x,1)).join(''):'Y1';
  return header+[...p.race66,...p.climb66,...p.xcm66].map(x=>enc(x,1)).join('')+enc(titles.length,2)+titles.join('');
}
function read66(code,start,end){
  const invalid=()=>{throw Error('Configuración v66 inválida');};
  const split=code[start+1]==='2';
  if(start+(split?17:15)>end||(!split&&code[start+1]!=='1'))invalid();
  const prefs={v66:true},names=new Map();
  start+=2;
  if(split){
    prefs.split71=[parseInt(code[start],36),parseInt(code[start+1],36)];
    if(!validSplit71(prefs.split71))throw Error('Campos de Mapa + XCM inválidos');
    start+=2;
  }
  for(const key of Object.keys(DEFAULT66)){
    const n=DEFAULT66[key].length;
    prefs[key]=[...code.slice(start,start+n)].map(x=>parseInt(x,36));
    if(!slots66(key,prefs[key]))invalid();
    start+=n;
  }
  const size=parseInt(code.slice(start,start+2),36);
  start+=2;
  for(let i=0;i<size;i++){
    if(start+3>end)invalid();
    const k=parseInt(code.slice(start,start+2),36),len=parseInt(code[start+2],36);
    start+=3;
    if(!len||start+len>end||names.has(k))invalid();
    let name='';
    for(let to=start+len;start<to;start++){
      const ch=code[start];
      if(ch==='Z'){
        if(++start>=to)invalid();
        const extra=EXTRA66[parseInt(code[start],36)];
        if(!extra)invalid();
        name+=extra;
      }else name+=ch==='0'?' ':ch;
    }
    names.set(k,name);
  }
  return {prefs,names,start};
}
function compactRanges(view,climbs,step,distance){
  if(!view)return '';
  if(!climbs.length)return 'V'+view+'00';
  if(climbs.length>=36**2)return null;
  let previous=0,previousEnd=0,body='';
  for(const c of climbs){
    const a=quantized(c.start,distance,step),b=quantized(c.end,distance,step);
    if(a<previous||(c.start>previousEnd&&a===previous&&previousEnd!==0)||b<=a||expandPosition(b,step,distance)<=expandPosition(a,step,distance))return null;
    body+=deltaCode(a-previous)+deltaCode(b-a);previous=b;previousEnd=c.end;
  }
  return 'V'+(view+3)+enc(POSITION_STEPS.indexOf(step),1)+enc(climbs.length,2)+body;
}
function compactSummits(summits,step,distance){
  if(!summits.length)return 'C00';
  if(summits.length>=36**2)return null;
  let previous=0,body='';
  for(const d of summits){
    const q=quantized(d,distance,step);
    if(q<=previous||expandPosition(q,step,distance)<=expandPosition(previous,step,distance))return null;
    body+=deltaCode(q-previous);previous=q;
  }
  return 'E'+enc(POSITION_STEPS.indexOf(step),1)+enc(summits.length,2)+body;
}

// v62. N + número de tomas + tamaño de tabla. Un producto repetido
// ocupa un solo dígito por aviso. Sin tabla cada aviso ocupa tres dígitos.
// Se conserva el orden de las tomas aunque cambie su hora por los kJ.
const PORTION_TYPES=['gel','solid','drink','mixed','food'];
function validateOrder(n,cues,work){
  const fixed=cues.filter(q=>q.type==='F').length;
  const live=work?.mode==='kj'||work?.mode==='time';
  if(n<1||n>160||(live?(fixed!==0||n!==work.count):n!==fixed))
    throw Error('Las tomas no coinciden con los avisos del plan. Regenera la preparación.');
}
function encodePortions(items,cues,work){
  if(!items.length)return '';
  validateOrder(items.length,cues,work);
  const words=items.map(({kind,grams})=>{
    const tag=PORTION_TYPES.indexOf(kind)+1;
    if(!tag||!(grams===null||(Number.isInteger(grams)&&grams>=0&&grams<1295)))
      throw Error('Tipo o gramos de la toma inválidos.');
    return tag+enc(grams??1295,2);
  });
  const table=[...new Set(words)];
  const head='N'+enc(words.length,2);
  if(table.length<=35&&table.length*3+words.length<words.length*3)
    return head+enc(table.length,1)+table.join('')+words.map(w=>enc(table.indexOf(w),1)).join('');
  return head+'0'+words.join('');
}
function readPortions(code,start,end){
  const bad=()=>{throw Error('Bloque de tomas v62 inválido');};
  if(start+4>end)bad();
  const n=parseInt(code.slice(start+1,start+3),36),size=parseInt(code[start+3],36);
  start+=4;
  if(n<1||n>160||size>n||start+3*(size||n)+(size?n:0)>end)bad();
  const table=[];
  for(let i=0;i<(size||n);i++){
    const kind=PORTION_TYPES[Number(code[start])-1],g=parseInt(code.slice(start+1,start+3),36);
    if(!kind)bad();
    table.push({kind,grams:g===1295?null:g});
    start+=3;
  }
  if(!size)return {portions:table,next:start};
  const portions=[];
  for(let i=0;i<n;i++){
    const row=table[parseInt(code[start++],36)];
    if(!row)bad();
    portions.push({...row});
  }
  return {portions,next:start};
}
export function encodeDisplay(plan,prefs,profile,cues,work=null,ranges=[],stops=[],portions=[]){
  return encodeTerrainDisplay(plan,prefs,profile,cues,null,work,ranges,stops,portions);
}
export function encodeTerrainDisplay(plan,prefs,profile,cues,terrain,work=null,ranges=[],stops=[],portions=[]){
  if(prefs?.split71!=null&&!validSplit71(prefs.split71))throw Error('Campos de Mapa + XCM inválidos');
  const p=normalizeDisplay(prefs,true), nums=p.profile&&profile.length>=24&&profile.length<=192?profile:[];
  const reminders=displayCues(cues,plan.distance),pins=displayStops(stops,plan.distance);
  const ordered=reminders.concat(pins).sort(pointOrder);
  if(ordered.length>160)throw Error('Demasiados puntos para Display Studio (máximo 160). Reduce los avisos o divide el recorrido.');
  if(new Set(ordered.map(c=>pointKey(c.type,c.d))).size!==ordered.length)throw Error('Estados de agua incompatibles en el mismo punto');
  if(!/^[A-Z0-9]{3}$/.test(plan.id)||nums.some(n=>!Number.isInteger(n)||n<0||n>35))throw Error('Datos de pantalla inválidos');
  const view=(p.layout==='kj'?1:0)+(p.autoClimb?2:0);
  const climbs=view?sortedRanges(ranges,plan.distance):[];
  const prefix=(terrain?'TD2':'TD1')+plan.id+p.fields.join('')+(p.theme==='dark'?'D':'L');
  const scale=prefs?.edge63;
  if(ordered.some(c=>c.type==='U')&&!scale)throw Error('Avituallamiento sin configuración de pantalla.');
  if(scale&&(!Number.isInteger(scale.relief)||scale.relief<0||scale.relief>15000||typeof scale.fitAlerts!=='boolean'))throw Error('Escala de perfil inválida');
  if(scale&&(reminders.length!==cues.length||pins.length!==stops.length))
    throw Error('Hay avisos o paradas repetidos o fuera del recorrido. Revisa la preparación.');
  if(scale?.fitAlerts&&work?.count>0&&work.mode!=='off')
    throw Error('Los avisos por tiempo o kJ requieren Race Display.');
  const band=(scale?'J'+(scale.fitAlerts?'1':'0')+enc(nums.length?scale.relief:0,3):'')+(p.mapFields?'M'+p.mapFields.join(''):'')+write66(p,climbs,prefs.autoBudget66===0?0:120);
  const marks=encodePortions(portions,ordered,work)+ordered.map(c=>c.type+enc(c.d,4)).join('');
  const curves=[];
  let settings='',summits=[];
  if(work!==null){
    validateWork(work);
    settings='K1'+WORK_MODES.indexOf(work.mode)+WORK_FIELDS.map(([key,width])=>enc(work[key],width)).join('');
    curves.push({key:'kj',points:workPoints(work.samples,plan.distance),limit:WORK_LIMIT,tolerance:0.5});
  }
  if(terrain){
    summits=[...new Set(terrain.summits.map(Math.round))].filter(d=>d>0&&d<=plan.distance).sort((a,b)=>a-b);
    curves.push({key:'gain',points:ascentPoints(terrain,plan.distance),limit:56,tolerance:2});
  }
  // Reservar primero el perfil clásico. La resolución adicional ocupa solo
  // espacio libre tras reservar avisos, paradas, cimas y nudos de trabajo.
  const base=prefix.length+band.length+1+(nums.length?24:0)+settings.length+marks.length+(terrain?1:0)+2*curves.length+3;
  const minKnots=2*curves.length;
  // Dejar sitio para una curva útil; no duplicar cimas ya codificadas en V.
  const desiredKnots=curves.reduce((sum,c)=>sum+Math.min(8,c.points.length),0);
  const candidate=(presentation,peaks)=>{
    if(presentation==null||peaks==null)return null;
    const fixed=base+presentation.length+peaks.length;
    return fixed>DISPLAY_LIMIT?null:{presentation,peaks,fixed,capacity:Math.floor((DISPLAY_LIMIT-fixed)/8)};
  };
  const legacy=climbs.length<=40&&summits.length<=160?candidate(
    view?'V'+view+enc(climbs.length,2)+climbs.map(c=>enc(c.start,4)+enc(c.end,4)).join(''):'',
    terrain?'C'+enc(summits.length,2)+summits.map(x=>enc(x,4)).join(''):''
  ):null;
  let chosen=legacy?.capacity>=minKnots?legacy:null;
  // Conservar los códigos v54 de rutas normales. Pasar al formato compacto
  // si son muchos puertos o si el formato antiguo no deja espacio suficiente.
  if((view||summits.length>40)&&(!chosen||((climbs.length>40||summits.length>40)&&chosen.capacity<desiredKnots))){
    const sameTops=!!terrain&&summits.length===climbs.length&&summits.every((d,i)=>d===climbs[i].end);
    // Race XCM sin subida automática solo necesita las cimas de TD2.
    const transmitted=view===1&&sameTops?[]:climbs;
    let fallback=chosen;
    for(const step of POSITION_STEPS){
      const presentation=compactRanges(view,transmitted,step,plan.distance);
      const peaks=!terrain?'':sameTops&&transmitted.length?'G':compactSummits(summits,step,plan.distance);
      const next=candidate(presentation,peaks);
      if(!next||next.capacity<minKnots)continue;
      if(next.capacity>=desiredKnots){chosen=next;break;}
      if(!fallback||next.capacity>fallback.capacity)fallback=next;
    }
    if(!chosen||chosen.capacity<desiredKnots)chosen=fallback;
  }
  if(!chosen&&p.v66&&prefs.autoBudget66!==0&&climbs.some(c=>c.autoName&&c.name)){
    return encodeTerrainDisplay(plan,{...prefs,autoBudget66:0},profile,cues,terrain,work,ranges,stops,portions);
  }
  if(!chosen){
    if(view||summits.length>40)throw Error('El recorrido supera los 837 caracteres incluso con subidas compactadas. Conservamos todas las subidas: reduce otros datos de pantalla o divide el recorrido.');
    if(work)throw Error('El trabajo y los avisos superan la longitud de 837 caracteres. Reduce los avisos o divide el recorrido.');
    if(terrain)throw Error('La pantalla supera la longitud máxima de 837 caracteres. Reduce los avisos o divide el recorrido.');
    throw Error('La pantalla supera el límite de 837 caracteres. Reduce los avisos o restablece la banda.');
  }
  const free=DISPLAY_LIMIT-chosen.fixed-8*desiredKnots;
  const count=nums.length<=24?nums.length:Math.min(nums.length,Math.max(24,22+free));
  const trace=count===nums.length?nums:Array.from({length:count},(_,i)=>{
    const at=i*(nums.length-1)/(count-1),lo=Math.floor(at);
    return Math.round(nums[lo]+(at-lo)*((nums[lo+1]??nums[lo])-nums[lo]));
  });
  const tag=count>24?'2'+enc(count,2):count?'1':'0';
  const header=prefix+tag+trace.map(n=>enc(n,1)).join('')+band+chosen.presentation,peaks=chosen.peaks;
  const extra=count>24?count-24+2:0; // dos caracteres para la longitud del perfil ampliado
  const knots=encodeCurves(curves,Math.floor((DISPLAY_LIMIT-chosen.fixed-extra)/8));
  const body=header+(work?settings+knots.kj:'')+marks+(terrain?'B'+knots.gain+peaks:'');
  return body+raceChecksum(body);
}
export function decodeDisplay(code,plan) {
  if(typeof code!=='string'||!/^TD[12][A-Z0-9]{3}[0-8]{2}[DL][012][A-Z0-9]*$/.test(code)||code.length>DISPLAY_LIMIT||code.length<13||code.slice(3,6)!==plan.id||raceChecksum(code.slice(0,-3))!==code.slice(-3))throw Error('Configuración de pantalla inválida o de otro plan');
  const fields=[+code[6],+code[7]];
  if(fields[0]&&fields[0]===fields[1])throw Error('Campos repetidos');
  const detail=code[9]==='2', end=code.length-3;
  const count=detail?parseInt(code.slice(10,12),36):code[9]==='1'?24:0;
  const profileStart=detail?12:10, profileEnd=profileStart+count;
  if(profileEnd>end||(detail&&(count<25||count>192)))throw Error('Perfil de elevación inválido');
  let start=profileEnd,mapFields,work,view,positionResolution=0;
  let edge63;
  if(start<end&&code[start]==='J'){
    const relief=parseInt(code.slice(start+2,start+5),36);
    if(start+5>end||!['0','1'].includes(code[start+1])||relief>15000||(!count&&relief))throw Error('Configuración del perfil o de los avisos inválida');
    edge63={fitAlerts:code[start+1]==='1',relief};
    start+=5;
  }
  if(start<end&&code[start]==='M'){
    const band=code.slice(start+1,start+4);
    if(start+4>end||!/^[0-7]{3}$/.test(band)||new Set(band).size!==3)throw Error('Banda de mapa inválida');
    mapFields=[...band].map(Number);
    start+=4;
  }
  const custom=start<end&&code[start]==='Y'?read66(code,start,end):null;
  if(custom)start=custom.start;
  if(start<end&&code[start]==='V'){
    let mode=Number(code[start+1]);
    const compact=mode>=4&&mode<=6;
    if(![1,2,3,4,5,6].includes(mode)||start+(compact?5:4)>end)throw Error('Vista inválida');
    const climbs=[];
    if(compact){
      const step=POSITION_STEPS[Number(code[start+2])],size=parseInt(code.slice(start+3,start+5),36);
      start+=5;
      if(!step||size<1||start+size*2>end)throw Error('Subidas compactas v55 inválidas');
      positionResolution=step;mode-=3;
      let previous=0;
      for(let i=0;i<size;i++){
        const gap=readDelta(code,start,end),len=readDelta(code,gap.next,end);
        start=len.next;
        const a=previous+gap.n,b=a+len.n;
        const foot=expandPosition(a,step,plan.distance),top=expandPosition(b,step,plan.distance);
        if(top<=foot||foot<(climbs.at(-1)?.end??0))throw Error('Subida compacta inválida');
        climbs.push({start:foot,end:top});previous=b;
      }
    }else{
      const size=parseInt(code.slice(start+2,start+4),36);
      start+=4;
      if(size>40||start+size*8>end)throw Error('Vista v54 inválida');
      for(let i=0;i<size;i++,start+=8){
        const a=parseInt(code.slice(start,start+4),36),b=parseInt(code.slice(start+4,start+8),36);
        if(a<(climbs.at(-1)?.end??0)||b<=a||b>plan.distance)throw Error('Subida v54 inválida');
        climbs.push({start:a,end:b});
      }
    }
    view={layout:mode&1?'kj':'original',autoClimb:!!(mode&2),climbs};
  }
  if(custom)for(const [i,name] of custom.names){
    if(!view?.climbs[i])throw Error('Nombre de subida sin tramo');
    view.climbs[i].name=name;
  }
  if(start<end&&code[start]==='K'){
    const parsed=readWork(code,start,end,plan.distance);
    work=parsed.work;
    start=parsed.next;
  }
  let portions;
  if(start<end&&code[start]==='N'){
    const parsed=readPortions(code,start,end);
    portions=parsed.portions;start=parsed.next;
  }
  let cueEnd=end,terrain;
  if(code.startsWith('TD2')){
    let i=start;
    while(i<end&&POINT_TYPES.includes(code[i]))i+=5;
    cueEnd=i;
    const samples=[];
    if(code[i]==='A'&&i+100<=end){
      // Primeras versiones de TD2 con 24 muestras equidistantes.
      i++;
      for(let j=0;j<24;j++,i+=4)samples.push({d:plan.distance*j/23,gain:parseInt(code.slice(i,i+4),36)});
    }else if(code[i]==='B'&&i+3<=end){
      const size=parseInt(code.slice(i+1,i+3),36);
      i+=3;
      if(size<2||size>56||i+8*size+1>end)throw Error('Longitud del terreno TD2 inválida');
      for(let j=0;j<size;j++,i+=8)samples.push({d:parseInt(code.slice(i,i+4),36),gain:parseInt(code.slice(i+4,i+8),36)});
    }else throw Error('Terreno TD2 inválido');
    if(samples[0].d!==0||samples[0].gain!==0||samples.at(-1).d!==plan.distance||
      samples.some((p,n)=>n>0&&(p.d<=samples[n-1].d||p.gain<samples[n-1].gain)))throw Error('Muestras TD2 inválidas');
    let summits=[];
    if(code[i]==='G'){
      if(!positionResolution||!view?.climbs.length||i+1!==end)throw Error('Cimas compartidas v55 inválidas');
      summits=view.climbs.map(c=>c.end);
    }else if(code[i]==='E'){
      const step=POSITION_STEPS[Number(code[i+1])],count=parseInt(code.slice(i+2,i+4),36);
      i+=4;if(!step||count<1||i+count>end)throw Error('Cimas compactas v55 inválidas');
      positionResolution=Math.max(positionResolution,step);
      let previous=0;
      for(let n=0;n<count;n++){
        const delta=readDelta(code,i,end);i=delta.next;
        if(!delta.n)throw Error('Cima compacta inválida');
        previous+=delta.n;summits.push(expandPosition(previous,step,plan.distance));
      }
      if(i!==end)throw Error('Longitud de cimas compactas inválida');
    }else{
      const count=parseInt(code.slice(i+1,i+3),36);
      if(code[i]!=='C'||count>160||i+3+4*count!==end)throw Error('Cimas TD2 inválidas');
      summits=Array.from({length:count},(_,n)=>parseInt(code.slice(i+3+n*4,i+7+n*4),36));
    }
    if(summits.some((v,n)=>v<=0||v>plan.distance||(n>0&&v<=summits[n-1])))throw Error('Cimas TD2 inválidas');
    terrain={samples,gain:samples.at(-1).gain,summits};
  }
  if(cueEnd<start||(cueEnd-start)%5||(cueEnd-start)/5>160)throw Error('Longitud de configuración inválida');
  const profile=[...code.slice(profileStart,profileEnd)].map(x=>parseInt(x,36));
  const cues=[],stops=[],seen=new Set();
  let last=-1;
  for(let i=start;i<cueEnd;i+=5){
    const type=code[i],d=parseInt(code.slice(i+1,i+5),36),key=pointKey(type,d);
    if(!POINT_TYPES.includes(type)||(!edge63&&type==='U')||d>=plan.distance||d<last||seen.has(key))throw Error('Punto de pantalla inválido');
    seen.add(key);
    last=d;
    (STOP_TYPES.includes(type)?stops:cues).push({type,d});
  }
  if(portions)validateOrder(portions.length,cues,work);
  const requiredVersion=custom?.prefs.split71?71:custom?66:edge63?63:portions?62:detail?61:stops.length?59:cues.some(q=>['Q','H'].includes(q.type))?56:positionResolution?55:null;
  return {fields,...custom?.prefs,...(edge63?{edge63}:{}),...(portions?{portions}:{}),...(requiredVersion?{requiredVersion}:{}),...(positionResolution?{positionResolution}:{}),
    ...(view?{view}:{}),...(mapFields?{mapFields}:{}),theme:code[8]==='D'?'dark':'light',profile,cues,
    ...(stops.length?{stops}:{}),...(work?{work}:{}),...(terrain?{terrain}:{})};
}
export function nextDisplayCue(cues,type,d) {
  return cues.find(c=>c.type===type&&c.d>=d)??null;
}

// Perfil y pendientes calculados sobre el trazado original suavizado.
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
