// TactikVelo v46: transporte opcional Supabase y combinación de tres vías.
// La biblioteca sigue siendo local. Nunca se envían credenciales en las copias.
import { readProjectBackup } from './logic.js';

const TABLE='tactikvelo_sync_v1';
const MEMBERS='tactikvelo_beta_members';
const WRITE_RPC='/rest/v1/rpc/tactikvelo_sync_write_v2';
export const CLOUD_MAX_MIB=48;
export const CLOUD_MAX_BYTES=CLOUD_MAX_MIB*1024*1024; // margen para la serialización JSONB del servidor (64 MiB)
const uid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const cloudReady=c=>c?.enabled!==false&&typeof c?.url==='string'&&/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(c.url)&&typeof c.publishableKey==='string'&&/^sb_publishable_[A-Za-z0-9_.-]+$/.test(c.publishableKey);
export const emptyBackup=()=>({format:'tactikvelo-backup',version:1,created:Date.now(),routes:[],strategies:[],plans:[],reports:[],calibration:[]});
export function checkedBackup(snapshot){
  const text=JSON.stringify(snapshot);
  if(new TextEncoder().encode(text).length>CLOUD_MAX_BYTES)throw Error('La biblioteca supera el límite de sincronización de '+CLOUD_MAX_MIB+' MB. Tus rutas siguen guardadas; puedes exportar una copia local.');
  return readProjectBackup(text);
}
export function canonical(value){
  if(Array.isArray(value))return '['+value.map(canonical).join(',')+']';
  if(value!==null&&typeof value==='object')return '{'+Object.keys(value).sort().filter(k=>value[k]!==undefined).map(k=>JSON.stringify(k)+':'+canonical(value[k])).join(',')+'}';
  return JSON.stringify(value);
}
const hash=async v=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(canonical(v))))).map(b=>b.toString(16).padStart(2,'0')).join('');
// Rutas y estrategia se tratan como una unidad para no introducir huérfanos.
function entries(x){
  const plans=new Map(x.strategies.map(p=>[p.id,p]));
  return new Map([
    ...x.routes.map(route=>['r:'+route.id,{route,strategy:plans.get(route.id)||null}]),
    ...x.plans.map(p=>['p:'+p.id,p]),
    ...x.reports.map(r=>['a:'+r.id,r]),
    ...x.calibration.map(c=>['c:'+JSON.stringify([c.key,c.id]),c])
  ]);
}
export async function makeManifest(snapshot){
  const pairs=[...entries(snapshot)];
  return Object.fromEntries(await Promise.all(pairs.map(async ([key,val])=>{
    // Abrir una ruta, recalcular su resumen o plegar un panel no son una
    // modificación del plan; evitar conflictos por metadatos de interfaz.
    if(key.startsWith('r:')){
      const {at,...route}=val.route;
      if(val.strategy){const {summary,open,exported,...strategy}=val.strategy;val={route,strategy};}else val={route,strategy:null};
    }
    return [key,await hash(val)];
  })));
}
const label=(key,v)=>key.startsWith('r:')?v?.route?.name:key.startsWith('a:')?v?.routeName:key.startsWith('p:')?v?.name:'Calibración';
/** No aplica ninguna mutación; missing vs edit también es conflicto.
 *  Una resolución se limita a registros en conflicto, no reemplaza toda la biblioteca. */
export async function mergeCloud(base,local,remote,{prefer=null}={}){
  const l=entries(local),r=entries(remote),[lh,rh]=await Promise.all([makeManifest(local),makeManifest(remote)]);
  const conflicts=[],out=emptyBackup();
  const keys=new Set([...Object.keys(base||{}),...l.keys(),...r.keys()]);
  for(const key of keys){
    const a=Object.hasOwn(lh,key)?lh[key]:null,b=Object.hasOwn(rh,key)?rh[key]:null,o=Object.hasOwn(base||{},key)?base[key]:null;
    let v;
    if(a===b||b===o)v=l.get(key);
    else if(a===o)v=r.get(key);
    else{
      conflicts.push({key,name:label(key,l.get(key)||r.get(key))||'Registro',deletedLocal:!a,deletedCloud:!b});
      if(!['local','cloud'].includes(prefer))continue;
      v=prefer==='local'?l.get(key):r.get(key);
    }
    if(!v)continue;
    if(key.startsWith('r:')){out.routes.push(v.route);if(v.strategy)out.strategies.push(v.strategy);}
    else if(key.startsWith('p:'))out.plans.push(v);
    else if(key.startsWith('a:'))out.reports.push(v);
    else out.calibration.push(v);
  }
  if(conflicts.length&&!prefer)return {conflicts,localManifest:lh,remoteManifest:rh};
  // Si una eliminación y una nueva actividad referencian el mismo plan,
  // conservar la referencia original necesaria: no borrar informes ni romper el historial.
  const have=new Set(out.plans.map(p=>p.id)), available=new Map([...local.plans,...remote.plans].map(p=>[p.id,p]));
  for(const report of out.reports)if(!have.has(report.planId)&&available.has(report.planId)){out.plans.push(available.get(report.planId));have.add(report.planId);}
  const snapshot=checkedBackup(out);
  return {snapshot,conflicts,localManifest:lh,remoteManifest:rh,manifest:await makeManifest(snapshot)};
}
export const manifestEqual=(a,b)=>canonical(a)===canonical(b);

export class CloudChanged extends Error{constructor(){super('La copia ha cambiado en otro dispositivo. Vuelve a sincronizar.');this.name='CloudChanged';}}
export class CloudAuth extends Error{constructor(){super('La sesión ha caducado. Identifícate de nuevo.');this.name='CloudAuth';}}
/** REST sin SDK ni dependencias de red adicionales. Solo se admite la clave pública. */
export function createCloudClient(config,{fetcher=globalThis.fetch,storage=globalThis.sessionStorage,now=()=>Date.now()}={}){
  if(!cloudReady(config))throw Error('La sincronización no está configurada.');
  const key='tv-cloud-session-v1:'+config.url;
  let session=null,refreshing=null;
  function persist(value){session=value;try{if(value)storage?.setItem(key,JSON.stringify(value));else storage?.removeItem(key);}catch{/* sesión solo en memoria */}}
  const valid=s=>uid.test(s?.id||'')&&typeof s.access==='string'&&typeof s.refresh==='string'&&Number.isFinite(s.expiresAt);
  try{const saved=JSON.parse(storage?.getItem(key)||'null');if(valid(saved))session=saved;}catch{/* iniciar sin sesión */}
  function setSession(data){
    const id=data?.user?.id||session?.id;
    const value={id,email:data?.user?.email||session?.email||'',access:data?.access_token,refresh:data?.refresh_token,expiresAt:Number(data?.expires_at)*1000||now()+Number(data?.expires_in)*1000};
    if(!valid(value))throw new CloudAuth();
    persist(value);
    return {id,email:value.email};
  }
  async function request(path,{method='GET',body,bearer,prefer,accepted=[]}={}){
    const headers={'apikey':config.publishableKey,'Accept':'application/json'};
    if(body!==undefined)headers['Content-Type']='application/json';
    if(bearer)headers.Authorization='Bearer '+bearer;
    if(prefer)headers.Prefer=prefer;
    let res;
    try{res=await fetcher(config.url+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),cache:'no-store',redirect:'error',signal:AbortSignal.timeout((path.startsWith('/rest/v1/'+TABLE)||path===WRITE_RPC)?120000:20000)});}
    catch{throw Error('No se pudo conectar con la nube. Tus datos locales siguen disponibles.');}
    if(!res.ok&&!accepted.includes(res.status)){
      if((res.status===401&&bearer)||(path.startsWith('/auth/v1/token')&&[400,401].includes(res.status))){persist(null);throw new CloudAuth();}
      if(res.status===429)throw Error('Demasiadas solicitudes. Espera antes de volver a intentarlo.');
      if(res.status===404)throw Error('La nube aún no está configurada en el servidor.');
      if(res.status===400&&!bearer)throw Error('El correo o código no es válido, o ha caducado.');
      if(res.status>=500&&path===WRITE_RPC){
        let code;try{code=(await res.json())?.code;}catch{/* no body */}
        if(code==='57014'||res.status===504)throw Error('El servidor agotó el tiempo de guardado. Tus rutas locales siguen disponibles. Vuelve a sincronizar para comprobar la copia antes de reintentar.');
      }
      throw Error('No se pudo completar la operación en la nube ('+res.status+').');
    }
    if(res.status===204||accepted.includes(res.status))return {status:res.status,data:null};
    const text=await res.text();
    // Límite defensivo antes de interpretar una respuesta de datos.
    if(text.length>CLOUD_MAX_BYTES*2+100000)throw Error('La respuesta de la nube es demasiado grande.');
    return {status:res.status,data:text?JSON.parse(text):null};
  }
  async function token(force=false){
    if(!session)throw new CloudAuth();
    if(!force&&session.expiresAt>now()+60000)return session.access;
    if(!refreshing)refreshing=(async()=>{
      const previous=session;
      try{const {data}=await request('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:previous.refresh}});
        if(session!==previous)throw new CloudAuth();setSession(data);return session.access;
      }catch(e){if(session===previous&&e.message.includes('400'))persist(null);throw e;}
      finally{refreshing=null;}
    })();
    return refreshing;
  }
  const who=()=>session?{id:session.id,email:session.email}:null;
  const path=()=>'/rest/v1/'+TABLE+'?owner=eq.'+encodeURIComponent(session.id);
  const validVersion=v=>Number.isSafeInteger(v?.revision)&&v.revision>=1&&uid.test(v.generation||'');
  const version=v=>({revision:v.revision,generation:v.generation});
  const pilotSnapshot=s=>{
    if(config.pilot===true&&(s.routes.some(r=>r.id!=='tv-pilot-v48-example')||s.strategies.some(r=>r.id!=='tv-pilot-v48-example')||s.plans.length||s.reports.length||s.calibration.length))throw Error('Esta copia no es del piloto. No se transferirá ni modificará.');
    return s;
  };
  async function checkBeta(bearer){
    if(config.beta!==true)return;
    const {data}=await request('/rest/v1/'+MEMBERS+'?select=owner&owner=eq.'+encodeURIComponent(session.id),{bearer});
    if(!Array.isArray(data)||data.length!==1||data[0].owner!==session.id)throw Error('Esta cuenta no está autorizada para la beta privada de TactikVelo.');
  }
  const condition=v=>'&revision=eq.'+v.revision+'&generation=eq.'+encodeURIComponent(v.generation);
  return {
    who,
    async sendCode(email){
      email=String(email).trim();
      if(email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw Error('Introduce un correo válido.');
      await request('/auth/v1/otp',{method:'POST',body:{email,create_user:config.pilot!==true&&config.beta!==true}});
    },
    async verifyCode(email,code){
      code=String(code).trim();if(!/^\d{6,10}$/.test(code))throw Error('Introduce el código numérico completo recibido por correo.');
      const {data}=await request('/auth/v1/verify',{method:'POST',body:{email:String(email).trim(),token:code,type:'email'}});
      const user=setSession(data);
      try{await checkBeta(session.access);return user;}catch(e){persist(null);throw e;}
    },
    async renewSession(){await token(true);return who();},
    async logout(){
      const previous=session;persist(null);
      if(previous)try{await request('/auth/v1/logout?scope=local',{method:'POST',bearer:previous.access});}catch{/* siempre cerrar en este dispositivo */}
    },
    async peek(){
      const bearer=await token();await checkBeta(bearer);
      const {data}=await request(path()+'&select=revision,generation',{bearer});
      if(!Array.isArray(data)||data.length>1)throw Error('Respuesta de nube no válida.');
      if(!data.length)return null;
      if(!validVersion(data[0]))throw Error('Revisión de nube no válida.');
      return version(data[0]);
    },
    async read(){
      const bearer=await token(),{data}=await request(path()+'&select=revision,generation,snapshot,updated_at',{bearer});
      if(!Array.isArray(data)||data.length>1)throw Error('Respuesta de nube no válida.');
      if(!data.length)return null;
      const row=data[0];if(!validVersion(row))throw Error('Revisión de nube no válida.');
      return {...row,snapshot:pilotSnapshot(checkedBackup(row.snapshot))};
    },
    async write(expected,snapshot){
      const body=pilotSnapshot(checkedBackup(snapshot)),bearer=await token(),revision=(expected?.revision||0)+1;
      if((expected!==null&&!validVersion(expected))||revision>2147483647)throw Error('Revisión de nube no válida.');
      await checkBeta(bearer);
      const result=await request(WRITE_RPC,{method:'POST',body:{expected_revision:expected?.revision??null,expected_generation:expected?.generation??null,new_snapshot:body},bearer,accepted:[409]});
      if(result.status===409||!Array.isArray(result.data)||result.data.length!==1||result.data[0].revision!==revision||!validVersion(result.data[0])||(expected&&result.data[0].generation!==expected.generation))throw new CloudChanged();
      return version(result.data[0]);
    },
    async erase(expected){
      if(!validVersion(expected))throw new CloudChanged();
      if(config.pilot===true){const row=await this.read();if(!row||row.revision!==expected.revision||row.generation!==expected.generation)throw new CloudChanged();}
      const bearer=await token(),{data}=await request(path()+condition(expected)+'&select=revision,generation',{method:'DELETE',bearer,prefer:'return=representation'});
      if(!Array.isArray(data)||data.length!==1)throw new CloudChanged();
    }
  };
}
