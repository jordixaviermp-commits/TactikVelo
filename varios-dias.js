// Cada etapa apunta a una ruta guardada. Su nombre y su estrategia se leen
// de la biblioteca al abrir el grupo, incluso si varios GPX o FIT se llaman igual.
const validId=id=>typeof id==='string'&&/^[a-zA-Z0-9._-]{1,120}$/.test(id);
const routeIds=ids=>Array.isArray(ids)?[...new Set(ids.filter(validId))]:[];

/** Un solo recorrido basta para guardar la primera etapa. El orden es manual. */
export function normalGroups(input){
  const groups=[],seen=new Set();
  for(const g of Array.isArray(input)?input:[]){
    if(!validId(g?.id)||seen.has(g.id))continue;
    const ids=routeIds(g.ids);
    if(!ids.length)continue;
    const kind=g.kind==='tour'?'tour':'race';
    const name=typeof g.name==='string'?g.name.trim().slice(0,120):'';
    groups.push({id:g.id,name:name||(kind==='tour'?'Salida de varios días':'Carrera por etapas'),
      kind,ids,key:ids.includes(g.key)?g.key:null});
    seen.add(g.id);
  }
  return groups;
}

export function removeGroupRoute(groups,id){
  return normalGroups(groups).filter(g=>{
    g.ids=g.ids.filter(r=>r!==id);
    if(g.key===id)g.key=null;
    return g.ids.length>0;
  });
}

/** Solo se filtran las referencias de la copia. Los grupos locales tienen preferencia. */
export function mergeGroups(groups,fromBackup,availableIds){
  const local=normalGroups(groups);
  const incoming=normalGroups(fromBackup).map(g=>({...g,ids:g.ids.filter(id=>availableIds.has(id))}));
  return normalGroups([...local,...incoming]);
}

const measure=v=>Number.isFinite(v)&&v>=0?v:null;
const timestamp=v=>Number.isFinite(v)&&Number.isFinite(new Date(v).getTime())?v:null;
const add=(a,b)=>a===null||b===null?null:measure(a+b);

/** Distancias en km, desnivel en m, horas y duraciones en ms, trabajo en kJ y NP en W.
 * La suma de tiempos solo incluye los planes. Los huecos se comparan por separado. */
export function groupPlan(group,entries){
  const routes=new Map();
  for(const r of Array.isArray(entries)?entries:[]){
    if(validId(r?.id)&&!routes.has(r.id))routes.set(r.id,r);
  }
  const days=[];
  let prior=0;
  for(const id of routeIds(group?.ids)){
    const r=routes.get(id),ready=r?.ready===true;
    const start=timestamp(r?.start),previous=days.at(-1);
    let gap=null,issue='';
    if(start!==null&&previous?.start!=null){
      if(previous.total!==null)gap=start-(previous.start+previous.total);
      if(start<previous.start)issue='La salida es anterior a la de la etapa previa.';
      else if(gap!==null&&gap<0)issue='La salida se solapa con la etapa anterior.';
    }
    const work=ready?measure(r.work):null;
    const ftp=ready?measure(r.ftp):null,np=ready?measure(r.np):null;
    days.push({id,name:r?r.name:'Ruta no disponible',missing:!r,ready,
      km:measure(r?.km),gain:measure(r?.gain),total:ready?measure(r.total):null,
      work,np,start,pace:typeof r?.pace==='string'?r.pace:null,
      intensity:np>0&&ftp>=80&&ftp<=600?np/ftp:null,
      intent:ready?r.intent:null,manual:ready&&r.manual===true,review:ready?r.review:null,
      climb:ftp>=80&&ftp<=600?measure(r.climb):null,tempo:ftp>=80&&ftp<=600?measure(r.tempo):null,
      prior,gap,issue,priority:id===group.key});
    prior=add(prior,work);
  }
  const sum=k=>days.length?days.reduce((acc,d)=>add(acc,d[k]),0):null;
  const work=days.length?prior:null;
  let hardest=null;
  if(work!==null){
    const max=days.reduce((n,d)=>Math.max(n,d.work),0);
    const leaders=days.filter(d=>d.work===max);
    if(leaders.length===1)hardest=leaders[0].id;
  }
  return {days,km:sum('km'),gain:sum('gain'),total:sum('total'),work,hardest,
    missing:days.filter(d=>d.missing).length,ready:days.filter(d=>d.ready).length};
}

// Una jornada entera libre separa dos bloques a efectos de planificación.
// No es un plazo de recuperación. Los kJ del grupo siguen sumando todos los días.
const dayMs=24*3600000;
function effortProblem(d){
  if(d.missing)return 'missing';
  if(!d.ready)return 'prepare';
  if(d.start===null||d.issue)return 'date';
  if(!(d.total>0&&d.work>0)||d.review==='conflict')return 'plan';
  return null;
}

/** Reparto orientativo sobre las previsiones guardadas. Separa trabajo, intensidad
 * y tiempo entre etapas. No escribe en el grupo ni en las estrategias. */
export function raceEffort(group,plan){
  const {days}=plan;
  if(group.kind!=='race'||days.length<2)return null;
  const focus=days.findIndex(d=>d.priority);
  const rows=[];
  let first=0,prior=0;
  for(const [i,d] of days.entries()){
    const problem=effortProblem(d);
    if(problem){
      // Los planes pendientes después de la meta elegida no cambian su aproximación.
      if(focus<0||i<=focus)return {focus,problem,index:i};
      rows.push({problem});
      continue;
    }
    if(d.gap>=dayMs){first=i;prior=0}
    rows.push({first,prior,role:d.priority?'goal':'keep'});
    prior+=d.work;
  }
  // Se protege el objetivo elegido. Si no se fija, se comparan las parejas de
  // jornadas consecutivas, sin convertir la de más kJ en un objetivo ficticio.
  let reserve=-1,pair=null;
  if(focus>=0){
    for(let i=rows[focus].first;i<focus;i++){
      const d=days[i],target=days[focus];
      // Si dos días requieren el mismo trabajo, importa el margen hasta la siguiente salida.
      if(reserve<0||d.work>days[reserve].work||
        (d.work===days[reserve].work&&days[i+1].gap<=days[reserve+1].gap))reserve=i;
      if(i===focus-1)rows[i].role='eve';
      else if(d.intensity!==null&&target.intensity!==null&&d.intensity>=target.intensity)rows[i].role='intense';
    }
    if(reserve>=0)rows[reserve].role='volume';
  }else{
    for(let i=1;i<days.length;i++){
      const {gap}=days[i];
      if(gap>=dayMs)continue;
      const work=days[i-1].work+days[i].work;
      if(!pair||work>pair.work||work===pair.work&&gap<pair.gap){
        pair={work,gap};
        reserve=i-1;
      }
    }
    if(reserve>=0)rows[reserve].role='pair';
  }
  for(const [i,row] of rows.entries()){
    if(row.problem)continue;
    const d=days[i];
    const consider=row.role!=='goal'&&row.role!=='keep';
    row.advice=!consider?row.role:d.manual||d.intent==='custom'?'manual':
      d.intent==='race'?'tempo':d.intent==='sweet'?'climbs':
      d.intent==='tempo'||d.intent==='z2'?'steady':'review';
  }
  return {focus,rows,reserve,pair};
}
