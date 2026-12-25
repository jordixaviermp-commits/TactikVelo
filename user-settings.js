// Ajustes del ciclista que valen para todas las rutas y viven en este dispositivo:
// despensa, hora tipo, sudoración, equipo de siempre y avisos de comida.
// Aquí se validan, se leen y se combinan para la copia en archivo y para la nube.
import { normalizeGarage } from './rider-profile.js';
import { workPreference } from './work-settings.js';

/** Alimentos marcados de fábrica. */
export const PANTRY_ON = Object.freeze({gel:true,gelcaf:true,barrita:true,platano:true,gomi:true,sales:true});
const KINDS=['gel','solido','sales','cafeina','bebida'];
const object=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const foodId=v=>typeof v==='string'&&/^[a-z0-9-]{1,40}$/.test(v);
const text=(v,n)=>typeof v==='string'?v.replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,n):'';
const amount=v=>Number.isFinite(v)?Math.max(0,Math.min(5000,Math.round(v))):0;
const some=o=>Object.keys(o).length?o:null;

function pantry(v){
  if(!object(v))return null;
  const out={},edits={},ids=new Set(),own=[];
  for(const [id,e] of Object.entries(object(v.edits)?v.edits:{}).slice(0,100)){
    if(!foodId(id)||!object(e))continue;
    const x={},name=text(e.name,30);if(name)x.name=name;
    for(const k of ['hc','na','caf','ml'])if(Number.isFinite(e[k]))x[k]=amount(e[k]);
    if(some(x))edits[id]=x;
  }
  for(const f of Array.isArray(v.own)?v.own.slice(0,300):[]){
    if(!object(f)||!foodId(f.id)||!f.id.startsWith('mio-')||ids.has(f.id)||!KINDS.includes(f.kind))continue;
    const name=text(f.name,60);if(!name)continue;
    ids.add(f.id);
    own.push({id:f.id,name,abbr:typeof f.abbr==='string'&&/^[A-Za-z0-9]{1,6}$/.test(f.abbr)?f.abbr:'Mio',kind:f.kind,hc:amount(f.hc),na:amount(f.na),caf:amount(f.caf),ml:amount(f.ml)});
  }
  if(some(edits))out.edits=edits;
  if(own.length)out.own=own;
  // Desmarcarlo todo también es una elección: un objeto vacío no es «sin tocar».
  if(object(v.on))out.on=Object.fromEntries(Object.entries(v.on).filter(([id,on])=>foodId(id)&&on===true).slice(0,400));
  return some(out);
}
function hour(v){
  if(!object(v))return null;
  const slots=(Array.isArray(v.slots)?v.slots:[]).filter(x=>object(x)&&Array.isArray(x.items)).slice(0,60).map(x=>({
    min:Math.max(0,Math.min(59,Math.round(+x.min)||0)),
    items:x.items.filter(i=>object(i)&&foodId(i.id)).slice(0,20).map(i=>({id:i.id,n:Math.max(1,Math.min(6,Math.round(+i.n)||1))}))}));
  return slots.length||v.terrain===true?{slots,terrain:v.terrain===true}:null;
}
const work=v=>object(v)&&['kj','time','adaptive'].includes(v.mode)?workPreference(v):null;

/** [clave guardada, cómo se llama en pantalla, validador]. Sin valor o con el de fábrica: null. */
export const SETTINGS = Object.freeze({
  pantry:['tv-despensa','Despensa',pantry],
  hour:['tv-horatipo','Hora tipo',hour],
  sweat:['tv-sudor','Sal del sudor',v=>v==='low'||v==='high'?v:null],
  sweatMl:['tv-sudor-ml','Sudoración',v=>typeof v==='string'&&/^[a-zA-Z_-]{1,20}$/.test(v)&&v!=='normal'?v:null],
  kit:['tv-equipo-base','Equipo de siempre',v=>{const hidden=object(v)&&Array.isArray(v.hidden)?[...new Set(v.hidden.filter(foodId))].slice(0,100).sort():[];return hidden.length?{hidden}:null;}],
  pockets:['tv-bolsillos','Reparto por bolsillos',v=>v===true||null],
  workRoad:['tv-work-profile-road','Avisos de comida · carretera',work],
  workGravel:['tv-work-profile-gravel','Avisos de comida · gravel',work],
  workMtb:['tv-work-profile-mtb','Avisos de comida · MTB',work],
});
export const settingName=k=>SETTINGS[k]?.[1]||k;
const pick=read=>{const out={};for(const [k,[,,valid]] of Object.entries(SETTINGS)){const v=valid(read(k));if(v!=null)out[k]=v;}return out;};
export const normalizeSettings=raw=>pick(k=>object(raw)?raw[k]:null);
export const readSettings=store=>pick(k=>store.get(SETTINGS[k][0],null));

const stable=v=>Array.isArray(v)?v.map(stable):object(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,stable(v[k])])):v;
const same=(a,b)=>JSON.stringify(stable(a??null))===JSON.stringify(stable(b??null));
export const sameSettings=(a,b)=>same(a||{},b||{});

/** Guarda solo lo que cambia. Devuelve los nombres de lo que no cupo. */
export function writeSettings(store,next){
  const now=readSettings(store),failed=[];
  for(const [k,[key,name]] of Object.entries(SETTINGS)){
    if(same(now[k],next[k]))continue;
    if(next[k]==null)store.del(key);else if(!store.set(key,next[k]))failed.push(name);
  }
  return failed;
}

/** La despensa `main` con los alimentos propios que solo tiene `extra`: las rutas pueden usarlos. */
export function joinPantry(main,extra){
  if(!main)return extra||null;
  const have=new Set((main.own||[]).map(f=>f.id)),more=(extra?.own||[]).filter(f=>!have.has(f.id));
  if(!more.length)return main;
  const on={...(main.on||PANTRY_ON)},from=extra.on||PANTRY_ON;
  for(const f of more)if(from[f.id])on[f.id]=true;
  return {...main,own:[...(main.own||[]),...more],on};
}

/** Combina ajuste a ajuste. `base` es la última copia común; sin ella, lo que falta en un lado se toma del otro.
 *  `remote` sin definir: lo escribió una versión que no conocía estos ajustes, no es que se hayan borrado. */
export function mergeSettings(local,remote,base,prefer=null){
  const value={},conflicts=[],l=local||{},r=remote||base||{};
  for(const k of Object.keys(SETTINGS)){
    const a=l[k],b=r[k],o=base?.[k];
    let v;
    if(same(a,b))v=a;
    else if(base){if(same(a,o))v=b;else if(same(b,o))v=a;else conflicts.push(k);}
    else if(a==null)v=b;
    else if(b==null)v=a;
    else conflicts.push(k);
    if(conflicts.at(-1)===k&&prefer){v=prefer==='local'?a:b;if(k==='pantry'&&v)v=joinPantry(v,prefer==='local'?b:a);}
    if(v!=null)value[k]=v;
  }
  return {value,conflicts:prefer?[]:conflicts};
}

const joinGarage=(main,extra)=>{
  const have=new Set(main.bikes.map(b=>b.id)),rider={...extra.rider};
  for(const [k,v] of Object.entries(main.rider))if(v!=null)rider[k]=v;
  const habits=main.habits||extra.habits;
  return normalizeGarage({rider,bikes:[...main.bikes,...extra.bikes.filter(b=>!have.has(b.id))],defaultId:main.defaultId||extra.defaultId,...(habits?{habits}:{})});
};
const byId=(v,k)=>v&&v[k]?{...v,[k]:[...v[k]].sort((a,b)=>a.id<b.id?-1:1)}:v;
/** Recuperar de un archivo: lo que falta se añade; de lo que difiere, `differ` dice qué y hay dos resultados posibles. */
export function planRestore(mine,file){
  const mg=normalizeGarage(mine.garage),fg=normalizeGarage(file?.garage),ms=mine.settings||{},fs=normalizeSettings(file?.settings),differ=[];
  const keep={garage:joinGarage(mg,fg),settings:{...fs,...ms}},take={garage:joinGarage(fg,mg),settings:{...ms,...fs}};
  if(!same(byId(keep.garage,'bikes'),byId(take.garage,'bikes')))differ.push('Mis datos y Mi garaje');
  if(ms.pantry&&fs.pantry){keep.settings.pantry=joinPantry(ms.pantry,fs.pantry);take.settings.pantry=joinPantry(fs.pantry,ms.pantry);}
  for(const k of Object.keys(SETTINGS))if(!same(byId(keep.settings[k],'own'),byId(take.settings[k],'own')))differ.push(settingName(k));
  return {keep,take,differ};
}
