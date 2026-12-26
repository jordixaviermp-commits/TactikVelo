// Portada de Analytics: exclusivamente datos del informe y del aprendizaje existente.
import { esc, km, signed, tone, highlights, partial, metrics, compact } from './analytics-report.js';
import { learningProgress } from './analytics-learning.js';
import { BIKE_PROFILES, INTENTS } from './logic.js';

const diff=r=>r.moving+r.stopped+(r.navigation?.detourMs||0)-r.reference-r.plannedStop;
export function menuHead(n,title,tail='',arrow=''){
  return '<span class="an-menu-head"><span class="an-menu-index">'+n+'</span><span class="tv-section">'+title+'</span><span class="an-menu-tail">'+tail+'</span>'+arrow+'</span>';
}

// Perfil del plan completo. Los intervalos sin cotejar quedan grises; los
// colores de los mejores/peores parciales solo se aplican dentro de su rango.
export function rideProfile(p,r){
  const pts=p?.points;
  if(!pts?.length||!Number.isFinite(pts.at(-1).d)||pts.at(-1).d<=0||pts.some(q=>!Number.isFinite(q.es)||!Number.isFinite(q.d)))return '<p class="an-menu-note">Perfil de altitud no disponible.</p>';
  const total=pts.at(-1).d;
  let lo=Infinity,hi=-Infinity;
  for(const q of pts){lo=Math.min(lo,q.es);hi=Math.max(hi,q.es);}
  const x=d=>Math.max(3,Math.min(357,3+354*d/total));
  const y=e=>83-55*(e-lo)/Math.max(1,hi-lo);
  const sampled=[];let bucket=-1,min,max;
  function flush(){if(min){const a=[min,max].sort((a,b)=>a.d-b.d);sampled.push(...a);}}
  for(const q of pts){const b=Math.floor(x(q.d));if(b!==bucket){flush();min=max=q;bucket=b;}else{if(q.es<min.es)min=q;if(q.es>max.es)max=q;}}
  flush();
  const path=sampled.map(q=>x(q.d).toFixed(2)+','+y(q.es).toFixed(2)).join(' ');
  const ranges=(r.ranges||[]).filter(q=>Number.isFinite(q.a)&&Number.isFinite(q.b)&&q.b>q.a);
  const shaded=(a,b,color)=>'<rect x="'+x(a)+'" width="'+Math.max(0,x(b)-x(a))+'" y="0" height="84" fill="'+color+'"/>';
  const marks=highlights(r).map(i=>r.splits[i]);
  return '<svg class="an-menu-profile" viewBox="0 0 360 106" role="img" aria-label="Perfil del plan. Verde, tramo ganado; rojo, tramo perdido; gris, sin comparación."><defs><clipPath id="an-menu-clip"><polygon points="3,84 '+path+' 357,84"/></clipPath></defs><g stroke="var(--line)" stroke-dasharray="3 3"><path d="M3 28H357 M3 56H357 M3 84H357"/></g><g clip-path="url(#an-menu-clip)"><rect x="3" width="354" height="84" fill="var(--card-2)"/>'+ranges.map(q=>shaded(q.a,q.b,'#e5efcb')).join('')+marks.flatMap(s=>ranges.filter(q=>q.b>s.start&&q.a<s.end).map(q=>shaded(Math.max(s.start,q.a),Math.min(s.end,q.b),tone(s.real-s.plan)==='bad'?'#ffd9cf':'#a8e8ce'))).join('')+'</g><polyline points="'+path+'" stroke="var(--navy)" stroke-width="1.5" fill="none"/><g fill="var(--muted)" font-size="10">'+[0,.25,.5,.75,1].map(f=>'<text x="'+x(total*f)+'" y="100" text-anchor="'+(f===0?'start':f===1?'end':'middle')+'">'+km(total*f)+(f===1?' km':'')+'</text>').join('')+'</g></svg>';
}
export function latestMenu(p,r,ic,date){
  if(!r)return '<section class="tv-panel an-menu-card">'+menuHead('01','Tu primera salida')+'<p class="an-menu-note">Importa una actividad grabada para comparar tu recorrido con la estrategia original.</p></section>';
  const id=esc(r.id);
  const links=highlights(r).map(i=>{
    const s=r.splits[i],ms=s.real-s.plan;
    return '<button class="an-menu-hot" data-an="latest-split" data-id="'+id+'" data-i="'+i+'"><span class="'+tone(ms)+'">'+(ms<0?'Ganaste':'Perdiste')+' <b class="num">'+signed(ms)+'</b></span><small>km '+km(s.start)+' – '+km(s.end)+' · '+esc(s.name)+'</small></button>';
  }).join('');
  return '<section class="tv-panel an-menu-card">'+menuHead('01','Última salida',esc(date(r.at)))+
    '<div class="an-menu-ride"><div><h3>'+esc(r.routeName)+'</h3><small>'+km(r.distance)+' km '+(partial(r)?'comunes':'reconocidos')+' · '+Math.round(r.coverage*100)+' %</small></div><div class="an-menu-diff"><b class="num '+tone(diff(r))+'">'+signed(diff(r))+'</b><small>'+ (partial(r)?'En el tramo común':'Sobre el plan')+'</small></div></div>'+
    '<div class="an-menu-desktop-facts an-results">'+metrics('Plan común',compact(r.reference+r.plannedStop))+metrics('Registrado',compact(r.moving+r.stopped+(r.navigation?.detourMs||0)))+metrics('En marcha',signed(r.moving-r.reference),'',tone(r.moving-r.reference))+metrics('Paradas',signed(r.stopped-r.plannedStop),'',tone(r.stopped-r.plannedStop))+'</div>'+rideProfile(p,r)+(links?'<div class="an-menu-hotlinks">'+links+'</div>':'')+
    '<button class="tv-action is-navy an-menu-cta" data-an="latest" data-id="'+id+'">'+ic('panel')+' Ver ficha de la salida '+ic('chevronright')+'</button></section>';
}
export function compactLearning(history,profile,ic){
  const p=learningProgress(history,profile);
  if(!p)return '<p class="an-menu-note">Importa una actividad para iniciar el aprendizaje.</p>';
  const {current,terrain,plan,mtb}=p;
  const waiting=[...history.entries.values()].filter(e=>e.profile===profile&&!e.copy&&(e.canSave||e.canApprove));
  const included=Object.keys(current.terrain||{});
  const learning=Object.keys(terrain).filter(k=>terrain[k]>0);
  const labels={pista:'Pista',sendero:'Sendero',carretera:'Carretera'};
  const candidates=new Set(waiting.flatMap(e=>Object.keys(e.candidate?.terrain||{})));
  const row=(name,n)=>'<div class="an-menu-meter"><b>'+name+'</b><span class="an-menu-steps" aria-hidden="true">'+[0,1,2].map(i=>'<i class="'+(n>i?'filled':'')+'"></i>').join('')+'</span><span class="num">'+n+'/3</span></div>';
  const title=current.n>=3?'Ajuste de tiempo activo':included.length?'Ajuste por firme activo':learning.length?'Aprendiendo de '+learning.map(k=>labels[k].toLowerCase()).join(' y '):'Recogiendo muestras';
  const msg=current.n>=3?'Factor de marcha '+current.factor.toFixed(3).replace('.',',')+' · límite ±10 % por motor':included.length?'Límite ±10 % por motor':waiting.length?waiting.length+(waiting.length===1?' salida por confirmar':' salidas por confirmar'):learning.length?'El ajuste necesita tres muestras por firme.':'Faltan '+(3-current.n)+' salidas completas comparables.';
  const scoped=[...history.entries.values()].filter(e=>e.profile===profile);
  const activityN=predicate=>new Set(scoped.filter(predicate).map(e=>e.primary.id)).size;
  const counts='<p class="an-menu-note">'+activityN(()=>true)+' salidas distintas · '+activityN(e=>e.saved||e.r.mtb?.approved)+' incluidas · '+activityN(e=>e.canSave||e.canApprove)+' por confirmar</p>';
  return '<div class="an-menu-context">'+esc(BIKE_PROFILES[plan.pace.profile]?.label||plan.pace.profile)+' · '+esc(INTENTS[plan.pace.intent]?.short||plan.pace.intent||'Perfil guardado')+'</div><div class="an-menu-status">'+ic('clockmenu')+'<div><b>'+title+'</b><small>'+msg+'</small></div></div>'+counts+
    '<div class="an-menu-meters">'+Object.entries(labels).filter(([k])=>terrain[k]>0||candidates.has(k)).map(([k,l])=>row(l,terrain[k]||0)).join('')+row('Tiempo total',current.n)+'</div>'+(mtb?'<p class="an-menu-note">MTB · '+mtb.n+' salidas incluidas · '+Object.entries(mtb.checks).map(([k,v])=>({carretera:'Asfalto',pista:'Pista',fluido:'Sendero continuo',ratonero:'Curvas',subida:'Subidas',bajada:'Bajadas'}[k]||k)+' '+v.n+' muestras').join(' · ')+'</p>':'')+
    (p.report?.coverage<.98?'<div class="an-menu-note">'+Math.round(p.report.coverage*100)+' % reconocido · los tramos fiables pueden calibrar el firme y MTB sin esperar a completar la ruta.</div>':'')+
    (waiting.length?'<button class="tv-action an-menu-cta" data-an="pending-review" data-id="'+esc(waiting[0].r.id)+'">Revisar aportación pendiente '+ic('chevronright')+'</button>':'');
}
export function groupedHistory(history,reports,render){
  const groups=new Map();
  for(const r of reports.sort((a,b)=>b.at-a.at)){
    const e=history.entries.get(r.id),id=e.primary.id;
    if(!groups.has(id))groups.set(id,[]);
    groups.get(id).push(r);
  }
  const latestId=history.unique?.[0]?.id??reports[0]?.id;
  return [...groups.values()].map(g=>g.length===1?render(g,latestId):'<section class="an-copy-group"><div class="an-copy-header"><b>'+esc(history.entries.get(g[0].id).primary.routeName)+'</b><span class="tv-state is-warn">'+g.length+' informes · posible copia</span></div>'+render(g,latestId)+'</section>').join('');
}

// La posición en la lista no identifica la estrategia. Una exportación más
// reciente puede ser de otra ruta, de otro motor o de otro día.
export function referenceChoice(plans,current,explicit){
  if(explicit)return plans.find(p=>p.id===explicit);
  if(current?.stage==='plan')return plans.find(p=>p.id===current.strategyRevision?.analyticsId&&p.routeId===current.id);
  return plans[0];
}
