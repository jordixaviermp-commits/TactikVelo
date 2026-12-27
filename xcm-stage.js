// Lectura de la etapa activa. No se guarda una segunda estrategia ni se busca por nombre.
import {gradeAt, trailLevel} from './logic.js';
import {workAt} from './work-plan.js';
import {esc, n0, n1, plural} from './sheet-rows.js';

export const isXcm = pace => pace?.profile==='mtb' && (pace.goal==='competir'||pace.intent==='race');

// El nombre sirve solo para avisar. La misma distancia o los mismos extremos
// no bastan para identificar una edición, y dos muestreos pueden ser distintos.
export function compareImport(points,previous){
  if(!previous?.length)return '';
  if(points.length!==previous.length)return 'samples';
  let elevation=false;
  for(let i=0;i<points.length;i++){
    const [lat,lon,h]=points[i], old=previous[i];
    if(lat!==old[0]||lon!==old[1])return 'samples';
    if((h??null)!==(old[2]??null))elevation=true;
  }
  return elevation?'elevation':'same';
}

export function importHint(comparison){
  const reason={
    samples:'Los puntos del track difieren de los de la última ruta con este nombre.',
    elevation:'La última ruta con este nombre tiene otras cotas.',
    same:'Ya tienes una ruta con este nombre y las mismas coordenadas.'
  }[comparison];
  return reason?reason+' No se han copiado las paradas ni los cortes de la anterior.':'';
}

// Elegir una subida completa, no una sección arbitraria del track. El trabajo
// es el del motor del Planner, sin sumar como pedaleo los minutos de parada.
export function keyAscent({climbs=[],walls=[],total,work,hasEle}){
  if(!hasEle)return null;
  const valid=s=>s.start>=0&&s.end>s.start&&s.end<=total&&s.gain>0;
  const ascents=climbs.filter(valid);
  const candidates=ascents.length?ascents:walls.map(w=>({...w,gain:w.avg*(w.end-w.start)})).filter(valid);
  let best=null;
  for(const segment of candidates){
    const before=workAt(work,segment.start),top=workAt(work,segment.end);
    const kj=before!=null&&top!=null&&work.total>0?top-before:null;
    if(!best||(kj??segment.gain)>(best.kj??best.segment.gain)){
      best={segment,kj,before,after:kj==null?null:work.total-top,wall:!ascents.length};
    }
  }
  return best;
}

// Solo se usa dificultad cartografiada. Una pista rota o un sendero sin
// graduar no equivalen a un paso técnico. La subida tiene su propia escala.
export function technicalPass(points,quality,total,hasEle){
  let best=null;
  for(const row of quality){
    const {d0,d1}=row;
    if(!(d0>=0&&d1>d0&&d1<=total))continue;
    if(!hasEle&&row.uphill!=null&&row.uphill!==row.q)continue;
    const grade=hasEle?gradeAt(points,(d0+d1)/2,Math.min(100,d1-d0)):0;
    const q=trailLevel(row,grade);
    if(q!=='technical'&&q!=='veryTechnical')continue;
    if(!best||q==='veryTechnical'&&best.q!=='veryTechnical'||q===best.q&&d0<best.d0)best={d0,d1,q};
  }
  return best;
}

export function stagePlan(data){
  const {total,waypoints=[],official=false,controls=[],points,quality=[],hasEle}=data;
  const key=keyAscent(data);
  const posts=waypoints.filter(s=>!s.poi&&s.d>0&&s.d<total&&
    (s.type==='oficial'||(!official&&s.type==='avit'))).sort((a,b)=>a.d-b.d);
  const limits=controls.filter(s=>s.d>=0&&s.d<=total&&Number.isFinite(s.margin)).sort((a,b)=>a.margin-b.margin);
  return {key,posts,limit:limits[0],pass:technicalPass(points,quality,total,hasEle),
    before:key?posts.filter(s=>s.d<=key.segment.start).at(-1):null};
}

const km=d=>n1(d/1000);
const where=d=>d<1?'Salida':'Km '+km(d);
const length=d=>d<1000?n0(d)+' m':km(d)+' km';
// Redondear el acumulado evita que tres redondeos independientes descuadren
// el total que enseña la cabecera del Brífing.
export function splitWork({before,after},total){
  const foot=Math.round(before),summit=Math.round(total-after);
  return [foot,summit-foot,Math.round(total)-summit];
}
const marginText=ms=>Math.abs(ms)<60000?ms===0?'sin margen':ms<0?'menos de 1 min tarde':'menos de 1 min de margen':
  ms<0?Math.ceil(-ms/60000)+' min tarde':Math.floor(ms/60000)+' min de margen';

function ascentHtml(key,ctx){
  const {total,hasEle,work,clock,watts,ride,climbName,duration}=ctx;
  if(!key)return '<p class="tv-meta">'+(hasEle?'Sin subidas ni muros destacados en esta etapa.':'Falta el perfil de altitud para identificar la subida clave.')+'</p>';
  const {segment:c,wall,kj,before,after}=key;
  const name=wall?'Muro':climbName(c)||'Subida';
  const w=watts(c),ms=ride(c.start,c.end),gain='+'+n0(c.gain)+' m';
  const stats=[gain,Number.isFinite(ms)&&ms>0?(ms<60000?'Menos de 1 min':duration(ms))+' en marcha':'',Number.isFinite(w)?n0(w)+' W de media':''].filter(Boolean);
  const share=work?.total>0&&kj!=null?Math.round(100*kj/work.total):null;
  const fact=kj==null?'Mayor desnivel entre '+(wall?'los muros.':'las subidas.'):
    (wall?'El muro':'La subida')+' con más trabajo previsto'+(share>0?' concentra el '+share+' % del total.':'.');
  const approach=c.start<1?'Regula desde la salida.':'Reserva fuerzas para el km '+km(c.start)+'.';
  const finish=total-c.end>=1?' Desde arriba quedan '+length(total-c.end)+'.':' La cima coincide con la meta.';
  const amounts=kj==null?[]:splitWork(key,work.total);
  const split=kj==null?'':`<div class="xcm-split" aria-label="Trabajo previsto en la etapa">
    ${['Hasta el pie','En '+(wall?'el muro':'la subida'),'Tras la cima'].map((label,i)=>
      `<div><span class="tv-meta">${label}</span><b>${n0(amounts[i])} kJ</b></div>`).join('')}
    <span aria-hidden="true">${[before,kj,after].map(v=>`<i style="flex:${Math.max(0,v/work.total)}"></i>`).join('')}</span></div>`;
  return `<div class="xcm-key"><b class="tv-value">${c.start<1?'Salida–km ':where(c.start)+'–'}${km(c.end)}</b><span class="tv-label">${clock(c.start)}–${clock(c.end)}</span></div>
    <p class="tv-label">${esc([name,...stats].join(' · '))}</p>
    <p class="tv-meta">${esc(approach+' '+fact+finish)}</p>${split}`;
}

export function stageHtml(ctx,{key,posts,before,limit,pass}=stagePlan(ctx)){
  const {clock,hm,format,range,reversed,open,prudent}=ctx;
  const source=[format,range?'Tramo':'',reversed?'Sentido inverso':''].filter(Boolean).join(' · ');
  const near=before||posts[0];
  const post=near?[where(near.d),near.name||'Avituallamiento',clock(near.d)].join(' · '):'Sin puntos de avituallamiento marcados';
  const gap=before?key.segment.start-before.d:null;
  const position=gap===0?'Al pie de la subida':gap>0?'Último punto a '+length(gap)+' de la subida':'Primer punto';
  const info=near?[near.file?'Del archivo':'Del plan',position,
    near.stop>0?'Pausa de '+n1(near.stop)+' min':''].filter(Boolean).join(' · '):
    (format==='FIT'?'Del FIT se lee el trazado. ':'')+'Añade los puestos que confirme la organización.';
  const watch=limit?[limit.goal?'Meta':limit.name||'Control',where(limit.d),marginText(limit.margin)].join(' · '):'Sin horarios de corte';
  const line=(go,title,note,bad=false)=>`<button type="button" class="tv-row" data-act="planner-link" data-pv="${go}">
    <span><b class="tv-label${bad?' xcm-late':''}">${esc(title)}</b><span class="tv-meta">${esc(note)}</span></span><span aria-hidden="true">›</span></button>`;
  const detail=limit?'Paso '+(prudent?'conservador ':'previsto ')+hm(limit.eta)+' · Límite '+hm(limit.at):'Añade los controles y la hora límite de esta etapa.';
  const tech=pass?line('firme',(pass.q==='veryTechnical'?'Sendero muy técnico':'Sendero técnico')+' · '+where(pass.d0),
    clock(pass.d0)+' · '+length(pass.d1-pass.d0)+' según OpenStreetMap. Anticipa la entrada.'):'';
  const summary=plural(posts.length,'punto','puntos')+' · '+(limit?(limit.goal?'Meta':'Corte')+' · '+marginText(limit.margin):'Sin cortes marcados');
  return `<section class="bf-xcm tv-ui tv-panel" aria-label="Táctica XCM">
    <div class="xcm-overview"><div class="xcm-title"><h3 class="tv-section">Táctica XCM</h3><span class="tv-state">${esc(source)}</span></div>
    ${ascentHtml(key,ctx)}</div>
    <details class="xcm-points" ${open?'open':''}><summary class="tv-row"><span class="tv-label${limit?.margin<0?' xcm-late':''}">${esc(summary)}</span></summary>
    ${line(near?.type==='avit'?'puntos':'f-paradas',post,info)}
    ${line('!deadlines',watch,detail,limit?.margin<0)}${tech}</details>
  </section>`;
}
