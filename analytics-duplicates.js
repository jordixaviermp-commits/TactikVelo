// Una segunda exportación puede cambiar los puntos y, con ellos, el id.
// Las horas son las de la grabación. El nombre y la fecha de importación
// no identifican una salida. Estas coincidencias nunca borran informes.
const minute=60000;
const finite=Number.isFinite;
const start=r=>finite(r.at)?r.at:r.c?.t0;
const sameId=(a,b)=>typeof a==='string' && a.length>0 && a===b;

export function sameRide(a,b){
  if(!a||!b)return false;
  if(sameId(a.id,b.id))return true;
  const ta=start(a),tb=start(b);
  if(!finite(ta)||!finite(tb)||![a.elapsed,b.elapsed,a.distance,b.distance].every(n=>finite(n)&&n>0))return false;
  const duration=Math.min(a.elapsed,b.elapsed), dt=Math.abs(ta-tb);
  if(dt>Math.min(minute,duration*.02))return false;
  const endDiff=Math.abs((ta+a.elapsed)-(tb+b.elapsed));
  const distanceDiff=Math.abs(a.distance-b.distance)/Math.max(a.distance,b.distance);
  // trackId identifica el trazado del plan, incluso tras cambiar su ritmo.
  // En rutas largas las dos exportaciones pueden terminar minutos aparte.
  if(sameId(a.planId,b.planId)||sameId(a.work?.trackId,b.work?.trackId)){
    return endDiff<=Math.min(10*minute,duration*.04) && distanceDiff<=.03;
  }
  // Con referencias distintas o antiguas exigimos ambos relojes casi
  // idénticos y una distancia reconocida muy próxima.
  return dt<=2000 && endDiff<=Math.min(5000,duration*.01) && distanceDiff<=.015;
}

function priority(r,isRegistered){
  const clean=r.coverage>=.98 && r.unknown===0 && !r.c?.warn?.length &&
    !r.navigation?.detourMs && !r.navigation?.uncertainMs;
  return [!!isRegistered(r),!!r.mtb?.approved,clean,!!r.mtb?.eligible,
    finite(r.work?.realKj),r.work?.coverage||0,r.coverage||0,!!r.splits?.length];
}

export function duplicateGroups(reports,isRegistered=()=>false){
  const result=new Map(),groups=[];
  const ordered=[...reports].sort((a,b)=>start(a)-start(b)||(a.id<b.id?-1:a.id>b.id?1:0));
  let first=0;
  for(const r of ordered){
    // Comparar sólo comienzos próximos. Todos los miembros deben coincidir
    // entre sí para evitar unir dos salidas por una cadena de coincidencias.
    while(first<groups.length && start(r)-start(groups[first][0])>minute)first++;
    let found=false;
    for(let i=first;i<groups.length;i++){
      if(groups[i].every(member=>sameRide(r,member))){
        groups[i].push(r);
        found=true;
        break;
      }
    }
    if(!found)groups.push([r]);
  }
  for(const members of groups){
    if(members.length>1){
      const ranks=new Map(members.map(r=>[r,priority(r,isRegistered)]));
      members.sort((a,b)=>{
        const x=ranks.get(a),y=ranks.get(b);
        for(let i=0;i<x.length;i++)if(x[i]!==y[i])return y[i]-x[i];
        return 0;
      });
    }
    const group={primary:members[0],members};
    for(const r of members)result.set(r.id,group);
  }
  return result;
}
