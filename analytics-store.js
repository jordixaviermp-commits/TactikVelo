import { reviewMtb, validMtbComparison, validMtbDynamics } from './mtb-history.js';

// IndexedDB mantiene informes y planes separados de la caché de rutas.
// No se elimina ninguna actividad por falta de espacio.
const DB='tv-analytics-v2';
let opening;
function db(){
  if(typeof indexedDB==='undefined')return Promise.reject(Error('Almacenamiento local no disponible.'));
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
export const add=(name,data)=>run(name,'readwrite',s=>s.add(data));
export const put=(name,data)=>run(name,'readwrite',s=>s.put(data));
export const remove=(name,id)=>run(name,'readwrite',s=>s.delete(id));

// La estrategia solo guarda el identificador de su copia en «plans». La copia
// completa nunca se mete en localStorage ni se repite en cada versión del plan.
// Al abrir la comparación justo después de confirmar, la escritura puede seguir
// pendiente. Sin IndexedDB mantenemos las últimas copias durante esta sesión.
const savingPlans=new Map(),sessionPlans=new Map();
async function insertConfirmed(plan){
  const d=await db();
  return new Promise((resolve,reject)=>{
    const tx=d.transaction('plans','readwrite'),store=tx.objectStore('plans'),req=store.get(plan.id);
    // Reconfirmar el mismo contenido conserva la primera fecha de creación.
    // La lectura y la inserción quedan en la misma transacción entre pestañas.
    req.onsuccess=()=>{
      if(!req.result)store.add(plan);
      else if(req.result.routeId!==plan.routeId)tx.abort();
    };
    tx.oncomplete=()=>resolve(true);
    tx.onabort=tx.onerror=()=>reject(tx.error||Error('No se pudo guardar la estrategia.'));
  });
}
export function saveConfirmedPlan(plan){
  if(savingPlans.has(plan.id))return savingPlans.get(plan.id).done;
  const done=insertConfirmed(plan).then(()=>{sessionPlans.delete(plan.id);return true;},()=>{
    sessionPlans.set(plan.id,plan);
    if(sessionPlans.size>3)sessionPlans.delete(sessionPlans.keys().next().value);
    return false;
  }).finally(()=>savingPlans.delete(plan.id));
  savingPlans.set(plan.id,{plan,done});
  return done;
}
export async function confirmedPlan(id,routeId){
  if(typeof id!=='string'||!/^[a-f0-9]{16}$/.test(id))return null;
  const plan=savingPlans.get(id)?.plan||sessionPlans.get(id)||await get('plans',id).catch(()=>null);
  return plan?.id===id&&plan.routeId===routeId?plan:null;
}
export const waitForPlan=id=>savingPlans.get(id)?.done;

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
export function canAddPower(saved,result){
  return !!saved?.work && saved.work.realKj==null && result?.work?.coverage>0 && Number.isFinite(result.work.realKj);
}
export function canAddSurfaces(saved,result){
  return saved?.navigation?.uncertainMs>0 && saved.reliableSurfaces===undefined &&
    saved.id===result?.id && saved.planId===result?.planId && Array.isArray(result?.reliableSurfaces);
}
export function canAddMtb(saved,result){
  return !!saved && !saved.mtb && saved.id===result?.id && saved.planId===result?.planId &&
    result.mtb?.retrospective===true && validMtbComparison(result.mtb,result.elapsed);
}
export function canAddDynamics(saved,result){
  return !!saved&&!saved.dynamics&&!!result?.dynamics&&saved.id===result.id&&saved.planId===result.planId&&
    validMtbDynamics(result)&&(!saved.splits||saved.splits.length===result.splits?.length&&
      saved.splits.every((s,i)=>['start','end','moving'].every(k=>Math.abs(s[k]-result.splits[i][k])<.01)));
}
export async function completeReport(result){
  const d=await db();
  return new Promise((resolve,reject)=>{
    const tx=d.transaction('reports','readwrite'), store=tx.objectStore('reports');
    let reason;
    tx.oncomplete=()=>resolve(true);
    tx.onabort=()=>reject(reason||tx.error||Error('No se pudo completar el informe.'));
    const req=store.get(result.id);
    req.onsuccess=()=>{
      const saved=req.result,addPower=canAddPower(saved,result),addSurfaces=canAddSurfaces(saved,result),addMtb=canAddMtb(saved,result);
      const addDynamics=canAddDynamics(saved,result);
      if(!saved||saved.planId!==result.planId||(saved.splits&&saved.work&&!addPower&&!addSurfaces&&!addMtb&&!addDynamics)||
          (Number.isFinite(saved.watts)&&(!Number.isFinite(result.watts)||Math.abs(saved.watts-result.watts)>.001))||
          !['at','elapsed','reference','moving','stopped','plannedStop','unknown','distance'].every(k=>Math.abs(saved[k]-result[k])<.01)){
        reason=Error('El registro no coincide con el informe original o ya se ha completado.');
        tx.abort();return;
      }
      const mtb=addMtb?{mtb:{...result.mtb,approved:false}}:{};
      // Completar también cuando el mismo FIT aporta a la vez vatios,
      // firmes o una comparación retrospectiva. Conservar notas y ajustes.
      const save=report=>{
        if(addDynamics){
          report.dynamics=result.dynamics;
          report.splits=report.splits.map((s,i)=>{
            const dynamics=result.splits[i].dynamics;
            return dynamics?{...s,dynamics}:s;
          });
        }
        store.put(report);
      };
      if((addMtb||addDynamics)&&saved.splits&&saved.work&&!addPower&&!addSurfaces){
        save({...saved,...mtb});return;
      }
      const {splits,graph,ranges,sections,session,work}=result;
      if(!saved.splits&&!splits?.length){
        reason=Error('No hay suficientes datos continuos para añadir parciales.');
        tx.abort();return;
      }
      // En v61+ ya existen parciales y curva. Añadir solo los nuevos
      // campos tras comprobar que corresponden a los mismos intervalos.
      const fields=saved.splits?['splits','graph','sections','surfaceRows']:['surfaceRows'];
      const extra={};
      for(const field of fields){
        const prev=saved[field],next=result[field];
        if(!prev.length&&field==='surfaceRows')continue;
        if(prev.length!==next.length||prev.some((r,i)=>{
          const q=next[i];
          return r.gap!==q.gap||r.cls!==q.cls||['start','end','d','distance','plan','real','watts']
            .some(k=>Number.isFinite(r[k])&&(!Number.isFinite(q[k])||Math.abs(r[k]-q[k])>.01));
        })){
          reason=Error('Los tramos no coinciden con el informe original.');
          tx.abort();return;
        }
        extra[field]=prev.map((r,i)=>{
          const q=next[i];
          if(field!=='graph')return {...r,work:q.work,...(r.watts==null&&Number.isFinite(q.watts)?{watts:q.watts}:{})};
          return 'planKj' in q?{...r,planKj:q.planKj,realKj:q.realKj}:r;
        });
      }
      if(addSurfaces){
        extra.reliableSurfaces=result.reliableSurfaces;
        if(result.returnSurfaces)extra.returnSurfaces=result.returnSurfaces;
        // Si ya hay parciales y trabajo, conservarlos exactamente al añadir
        // los agregados sin posiciones dudosas, incluidas las notas recientes.
        if(saved.splits&&saved.work&&!addPower){
          save({...saved,...mtb,reliableSurfaces:extra.reliableSurfaces,
            ...(extra.returnSurfaces?{returnSurfaces:extra.returnSurfaces}:{})});
          return;
        }
      }
      const details=saved.splits?{}:{splits,graph,ranges,sections,...(session?{session}:{})};
      // Con los vatios medidos, el Motor Opus 5.6 separa el esfuerzo del tiempo.
      const supplement=addPower?{watts:result.watts,...(result.motion?{motion:result.motion}:{}),
        ...(result.contest?{contest:result.contest}:{}),...(session&&!saved.session?{session}:{})}:{};
      if(result.navigation&&saved.navigation)extra.navigation=result.navigation;
      save({...saved,...details,...extra,...supplement,...mtb,work});
    };
  });
}

// Leer y modificar en la misma transacción para preservar las notas y no
// volver a crear una salida eliminada desde otra pestaña.
export async function setMtbApproval(id,approved){
  const d=await db();
  return new Promise((resolve,reject)=>{
    const tx=d.transaction(['reports','plans'],'readwrite'), store=tx.objectStore('reports');
    let next;
    tx.oncomplete=()=>resolve(next);
    tx.onabort=()=>reject(tx.error||Error('Informe MTB no disponible.'));
    function save(r){
      next={...r,mtb:{...r.mtb,approved:approved===true}};
      store.put(next);
    }
    const req=store.get(id);
    req.onsuccess=()=>{
      const r=req.result;
      if(!r?.mtb){tx.abort();return;}
      if(!approved)return save(r);
      const readPlan=tx.objectStore('plans').get(r.planId);
      readPlan.onsuccess=()=>{
        const reviewed=reviewMtb(r,readPlan.result);
        if(!reviewed.mtb.eligible){tx.abort();return;}
        save(reviewed);
      };
    };
  });
}

// El nombre y las observaciones son independientes de las medidas originales.
export async function editReport(id,routeName,comment){
  const d=await db();
  return new Promise((resolve,reject)=>{
    const tx=d.transaction('reports','readwrite'), store=tx.objectStore('reports');
    tx.oncomplete=()=>resolve(true);
    tx.onabort=tx.onerror=()=>reject(tx.error||Error('Informe no disponible.'));
    const req=store.get(id);
    req.onsuccess=()=>{
      if(!req.result){tx.abort();return;}
      const r=req.result;
      store.put({...r,routeName,notes:{...r.notes,comment}});
    };
  });
}

// Las anotaciones pueden llegar desde dos pestañas; ninguna recrea informes eliminados.
export async function setReportNote(id,key,value){
  const d=await db();
  return new Promise((resolve,reject)=>{
    const tx=d.transaction('reports','readwrite'), store=tx.objectStore('reports');
    let next;
    tx.oncomplete=()=>resolve(next);
    tx.onabort=tx.onerror=()=>reject(tx.error||Error('Informe no disponible.'));
    const req=store.get(id);
    req.onsuccess=()=>{
      if(!req.result){tx.abort();return;}
      const r=req.result;
      next={...r,notes:{...r.notes,[key]:value},...(key==='activityGroup'&&value==='yes'&&r.mtb?{mtb:{...r.mtb,approved:false}}:{})};
      store.put(next);
    };
  });
}
