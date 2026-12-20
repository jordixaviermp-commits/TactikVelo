// Display Studio: visual preferences and route-bound visual reminders, independent of TV1/FIT.
import { raceChecksum } from './race-plan.js';
import { pointAt } from './lib/track.js';
export const DISPLAY_FIELDS = ['Ocultar','Pulso (FC)','Cadencia','Velocidad','Altitud','Dist. restante','Tiempo transcurr.'];
export const DISPLAY_PRESETS = {
  race:{fields:[1,2],profile:true,theme:'dark'},
  mtb:{fields:[5,4],profile:true,theme:'dark'},
  road:{fields:[3,2],profile:true,theme:'light'},
  endurance:{fields:[6,5],profile:false,theme:'dark'}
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
// Each cue is a position already present in the Planner strategy. No intake is inferred.
export function displayCues(cues,distance) {
  return [...new Map(cues.filter(c=>['F','W'].includes(c.type)&&Number.isFinite(c.d))
    .map(c=>({...c,d:Math.round(c.d)})).filter(c=>c.d>=0&&c.d<distance)
    .map(c=>[c.type+c.d,c])).values()].sort((a,b)=>a.d-b.d||a.type.localeCompare(b.type));
}
export function encodeDisplay(plan,prefs,profile,cues) {
  const p=normalizeDisplay(prefs), nums=p.profile&&profile.length===24?profile:[];
  const ordered=displayCues(cues,plan.distance);
  if(ordered.length>160)throw Error('Demasiados puntos para Display Studio (máximo 160). Reduce los avisos o divide el recorrido.');
  if(!/^[A-Z0-9]{3}$/.test(plan.id)||nums.some(n=>!Number.isInteger(n)||n<0||n>35))throw Error('Datos de pantalla inválidos');
  const body='TD1'+plan.id+p.fields.join('')+(p.theme==='dark'?'D':'L')+(nums.length?'1':'0')+nums.map(n=>enc(n,1)).join('')+ordered.map(c=>c.type+enc(c.d,4)).join('');
  return body+raceChecksum(body);
}
export function decodeDisplay(code,plan) {
  if(typeof code!=='string'||!/^TD1[A-Z0-9]{3}[0-6]{2}[DL][01][A-Z0-9]*$/.test(code)||code.length>837||code.length<13||code.slice(3,6)!==plan.id||raceChecksum(code.slice(0,-3))!==code.slice(-3))throw Error('Configuración de pantalla inválida o de otro plan');
  const fields=[+code[6],+code[7]];
  if(fields[0]&&fields[0]===fields[1])throw Error('Campos repetidos');
  const start=code[9]==='1'?34:10, end=code.length-3;
  if(end<start||(end-start)%5||(end-start)/5>160)throw Error('Longitud de configuración inválida');
  const profile=start===34?[...code.slice(10,34)].map(x=>parseInt(x,36)):[];
  const cues=[];
  for(let i=start;i<end;i+=5){
    const type=code[i],d=parseInt(code.slice(i+1,i+5),36);
    if(!['F','W'].includes(type)||d>=plan.distance||d<(cues.at(-1)?.d??0)||cues.some(c=>c.d===d&&c.type===type))throw Error('Punto de pantalla inválido');
    cues.push({type,d});
  }
  return {fields,theme:code[8]==='D'?'dark':'light',profile,cues};
}
export function nextDisplayCue(cues,type,d) {
  return cues.find(c=>c.type===type&&c.d>=d)??null;
}
