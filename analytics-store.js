// IndexedDB mantiene informes y planes separados de la caché de rutas.
// No se elimina ninguna actividad por falta de espacio.
const DB='tv-analytics-v2';
let opening;
function db(){
  if(!opening)opening=new Promise((resolve,reject)=>{
    const req=indexedDB.open(DB,4);
    req.onupgradeneeded=()=>{for(const n of ['plans','reports','routes','strategies','syncmeta','races'])if(!req.result.objectStoreNames.contains(n))req.result.createObjectStore(n,{keyPath:'id'});};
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
// Recuperación atómica: las cuatro tablas se confirman juntas o ninguna.
export async function restore(rows){
  const d=await db(),names=['routes','strategies','plans','reports'];
  return new Promise((resolve,reject)=>{
    const tx=d.transaction(names,'readwrite');
    tx.oncomplete=()=>resolve(true);tx.onerror=tx.onabort=()=>reject(tx.error||Error('No se ha completado la recuperación.'));
    try{for(const n of names)for(const row of rows[n]||[])tx.objectStore(n).add(row);}
    catch(e){tx.abort();reject(e);}
  });
}

// Captura consistente de las cuatro tablas. La comparación y el reemplazo
// se realizan en la misma transacción; si otra pestaña escribió, no se borra nada.
const syncTables=['routes','strategies','plans','reports'];
async function syncTransaction(mode,expected=null,next=null){
  const d=await db();
  return new Promise((resolve,reject)=>{
    const tx=d.transaction(syncTables,mode),values={};let remaining=syncTables.length,reason=null;
    tx.oncomplete=()=>resolve(values);
    tx.onerror=tx.onabort=()=>reject(reason||tx.error||Error('No se pudo completar la sincronización local.'));
    for(const n of syncTables){
      const req=tx.objectStore(n).getAll();
      req.onsuccess=()=>{
        values[n]=req.result;
        if(--remaining!==0||mode!=='readwrite')return;
        try{
          if(syncTables.some(k=>JSON.stringify(values[k])!==JSON.stringify(expected[k])))throw Error('La biblioteca local ha cambiado. Vuelve a sincronizar.');
          for(const k of syncTables){const s=tx.objectStore(k);s.clear();for(const row of next[k])s.add(row);}
        }catch(e){reason=e;tx.abort();}
      };
    }
  });
}
export const syncRead=()=>syncTransaction('readonly');
export const syncReplace=(expected,next)=>syncTransaction('readwrite',expected,next);


// Asociación local de la biblioteca con una identidad de nube. Una transacción
// readwrite serializa también los intentos simultáneos de otras pestañas.
// No se elimina al cerrar sesión ni al borrar la copia remota.
export async function bindCloudLibrary(owner){
  if(typeof owner!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(owner))throw Error('Cuenta de nube no válida.');
  const d=await db(),id='__local_cloud_owner__';
  return new Promise((resolve,reject)=>{
    const tx=d.transaction('syncmeta','readwrite'),s=tx.objectStore('syncmeta');let reason;
    tx.oncomplete=()=>resolve(true);
    tx.onerror=tx.onabort=()=>reject(reason||tx.error||Error('No se pudo asociar la biblioteca local.'));
    const req=s.get(id);
    req.onsuccess=()=>{
      if(req.result && req.result.owner!==owner){
        reason=Error('Esta biblioteca local está asociada a otra cuenta. No se ha transferido ningún dato. Usa otro perfil de navegador para una cuenta diferente.');
        reason.name='CloudLibraryOwner';tx.abort();return;
      }
      if(!req.result)s.add({id,owner});
    };
  });
}

// Completar un informe antiguo es una operación explícita. Leemos la versión
// vigente dentro de la misma transacción para conservar también notas recientes.
export async function completeReport(result){
  const d=await db();
  return new Promise((resolve,reject)=>{
    const tx=d.transaction('reports','readwrite'), store=tx.objectStore('reports');
    let reason;
    tx.oncomplete=()=>resolve(true);
    tx.onabort=()=>reject(reason||tx.error||Error('No se pudo completar el informe.'));
    const req=store.get(result.id);
    req.onsuccess=()=>{
      const saved=req.result;
      if(!saved||saved.planId!==result.planId||saved.splits||
          !['at','elapsed','reference','moving','stopped','plannedStop','unknown','distance'].every(k=>Math.abs(saved[k]-result[k])<.01)){
        reason=Error('El registro no coincide con el informe original o ya se ha completado.');
        tx.abort();return;
      }
      const {splits,graph,ranges,sections,session}=result;
      if(!splits?.length){
        reason=Error('No hay suficientes datos continuos para añadir parciales.');
        tx.abort();return;
      }
      store.put({...saved,splits,graph,ranges,sections,...(session?{session}:{})});
    };
  });
}
