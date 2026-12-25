// Persistent rider/garage settings are independent of route snapshots.
import { bikeGear, riderDescent } from './bike-setup.js';
export const RIDER_KEY='tv-rider-garage-v1';
export const BIKE_TYPES={
  road_aero:{label:'Carretera · Aero',mode:'Carretera'},
  road_endurance:{label:'Carretera · Escaladora / endurance',mode:'Carretera'},
  gravel:{label:'Gravel',mode:'Gravel'},
  mtb:{label:'MTB',mode:'MTB'}
};
export const BIKE_SUBTYPES={road_aero:['Aero','Competición','Contrarreloj','Otra'],road_endurance:['Escaladora','Endurance','Competición','Otra'],gravel:['Competición','Polivalente','Aventura','Otra'],mtb:['XC / XCO','XCM / Maratón','Downcountry','Trail','Otra']};
export const OUTINGS={easy:'Paseo / recuperación',social:'Salida en grupo',endurance:'Fondo / resistencia',training:'Entrenamiento específico',explore:'Exploración',event:'Marcha cicloturista',race:'Competición',tour:'Viaje por etapas / bikepacking',custom:'Personalizada'};
export const PRIORITIES={finish:'Completar el recorrido',steady:'Mantener un ritmo regular',group:'Ir con el grupo',time:'Planificar tiempo de llegada',discover:'Disfrutar y explorar',custom:'Definir en Planner'};
export const PREFERRED_PRIORITY={easy:'discover',social:'group',endurance:'steady',training:'steady',explore:'discover',event:'finish',race:'time',tour:'finish',custom:'custom'};
const own=(o,k)=>Object.hasOwn(o,k);
const number=(v,min,max)=>v!==''&&v!=null&&Number.isFinite(Number(v))&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const clean=(v,n)=>typeof v==='string'?v.replace(/[\u0000-\u001f]/g,'').trim().slice(0,n):'';
const integer=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;

// Keep zero (plain water) distinct from null (automatic). An untouched
// profile must compare equal to profiles saved before habits were added.
export const HABIT_PRODUCTS_MAX=10;
export function normalizeHabits(value){
  if(!value||typeof value!=='object'||Array.isArray(value))return;
  const {ml,bottleHc,gels,count}=value;
  if(![500,600,750,950].includes(ml)||(bottleHc!==null&&!integer(bottleHc,0,250)))return;
  if(!Array.isArray(gels)||gels.length>HABIT_PRODUCTS_MAX)return;
  if(count!==undefined&&!integer(count,1,6))return;
  if(ml===600&&bottleHc===null&&!gels.length&&count===undefined)return;
  const products=[],seen=new Set();
  for(const gel of gels){
    if(typeof gel?.name!=='string'||/[<>\u0000-\u001f\u007f-\u009f]/.test(gel.name))return;
    const name=gel.name.trim(),{hc,na=0,caf=0,on=true}=gel;
    if(!name||name.length>30||!integer(hc,1,150)||!integer(na,0,2000)||!integer(caf,0,400)||typeof on!=='boolean')return;
    const key=name.normalize().toLowerCase()+'|'+hc;
    if(seen.has(key))return;
    seen.add(key);
    // Solo se anota el tipo de los sólidos: los perfiles de geles siguen igual.
    products.push({name,hc,na,caf,on,...(gel.kind==='solido'?{kind:'solido'}:{})});
  }
  return {ml,bottleHc,gels:products,...(count===undefined?{}:{count})};
}

export function normalizeGarage(raw){
  const r=raw&&typeof raw==='object'?raw:{}, seen=new Set(), bikes=[];
  for(const b of Array.isArray(r.bikes)?r.bikes.slice(0,100):[]){
    if(!b||typeof b.id!=='string'||!/^b-[a-zA-Z0-9-]{1,70}$/.test(b.id)||seen.has(b.id)||!own(BIKE_TYPES,b.profile))continue;
    const name=clean(b.name,80);if(!name)continue;seen.add(b.id);
    bikes.push({id:b.id,name,profile:b.profile,subtype:BIKE_SUBTYPES[b.profile].includes(b.subtype)?b.subtype:BIKE_SUBTYPES[b.profile][0],mass:number(b.mass,5,30),ftp:number(b.ftp,80,600),tires:clean(b.tires,100),...bikeGear(b)});
  }
  const descent=riderDescent(r.rider?.descent);
  const garage={rider:{ftp:number(r.rider?.ftp,80,600),mass:number(r.rider?.mass,30,150),...(descent?{descent}:{})},bikes,defaultId:bikes.some(b=>b.id===r.defaultId)?r.defaultId:(bikes[0]?.id||'')};
  const habits=normalizeHabits(r.habits);
  if(habits)garage.habits=habits;
  return garage;
}
export function snapshotBike(b){return b?{id:b.id,name:b.name,profile:b.profile,subtype:b.subtype,mass:b.mass,ftp:b.ftp,desc:b.tires,...bikeGear(b)}:null}
export function routeProfile(pace,garage,bike=null){
  const g=normalizeGarage(garage),p={...pace,ok:{...pace.ok}},b=bike&&g.bikes.find(x=>x.id===bike.id);
  if(g.rider.mass!=null){p.rider=g.rider.mass;p.ok.rider=true;}
  // Sin elegir vale «Normal»: no puede quedar lo de otra bici.
  if(b){delete p.tyre;delete p.position;Object.assign(p,bikeGear(b));}
  if(g.rider.descent)p.descent=g.rider.descent;else delete p.descent;
  const ftp=b?.ftp??g.rider.ftp;
  if(ftp!=null){p.ftp=ftp;p.ok.ftp=true;delete p.migrated;}
  if(b){p.profile=b.profile;p.terrain=b.profile==='mtb'?'mtb':b.profile==='gravel'?'gravel':'road';p.ok.profile=true;if(b.mass!=null){p.bike=b.mass;p.ok.bike=true;}else p.ok.bike=false;}
  return p;
}
export function outingConfig(outing,priority,paceIntent){
  const fallback=paceIntent==='race'?'race':paceIntent==='z2'?'endurance':'custom';
  const type=own(OUTINGS,outing)?outing:fallback;
  return {type,priority:own(PRIORITIES,priority)?priority:PREFERRED_PRIORITY[type]};
}

// A missing local key (new installation) is not an explicit empty garage.
// A recorded common revision allows intentional deletion of all bicycles.
export function decideGarageSync(local,remote,base,prefer=null){
  const same=(a,b)=>JSON.stringify(normalizeGarage(a))===JSON.stringify(normalizeGarage(b));
  if(!remote){
    if(base&&prefer!=='local')return {action:'conflict'};
    return {action:local==null?'none':'upload'};
  }
  if(local==null||same(local,remote.garage))return {action:'download'};
  // Un garaje vacío en la nube y ninguna copia común: subir el de aquí no pisa nada.
  if(!base){if(same(local,null))return {action:'download'};if(same(remote.garage,null))return {action:'upload'};}
  else {
    if(same(local,base.garage))return {action:'download'};
    if(remote.revision===base.revision)return {action:'upload'};
  }
  return {action:prefer==='local'?'upload':prefer==='cloud'?'download':'conflict'};
}
