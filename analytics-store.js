// IndexedDB mantiene informes y planes separados de la caché de rutas.
// No se elimina ninguna actividad por falta de espacio.
const DB='tv-analytics-v2';
let opening;
function db(){
  if(!opening)opening=new Promise((resolve,reject)=>{
    const req=indexedDB.open(DB,1);
    req.onupgradeneeded=()=>{for(const n of ['plans','reports'])if(!req.result.objectStoreNames.contains(n))req.result.createObjectStore(n,{keyPath:'id'});};
    req.onsuccess=()=>{req.result.onversionchange=()=>{req.result.close();opening=null;};resolve(req.result);};
    req.onerror=()=>{opening=null;reject(req.error);};
    req.onblocked=()=>{opening=null;reject(Error('Cierra otras ventanas de TactikVelo y vuelve a intentar.'));};
  });
  return opening;
}
async function run(name,mode,fn){
  const d=await db();
  return new Promise((resolve,reject)=>{
    const tx=d.transaction(name,mode);let value;
    const req=fn(tx.objectStore(name));
    req.onsuccess=()=>{value=req.result;};
    tx.oncomplete=()=>resolve(value);
    tx.onerror=tx.onabort=()=>reject(tx.error||Error('No se pudo guardar.'));
  });
}
export const all=name=>run(name,'readonly',s=>s.getAll());
export const get=(name,id)=>run(name,'readonly',s=>s.get(id));
export const put=(name,data)=>run(name,'readwrite',s=>s.put(data));
export const remove=(name,id)=>run(name,'readwrite',s=>s.delete(id));
