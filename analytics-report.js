// Presentación del informe. Todas las duraciones se reciben en ms y las distancias en m.
import { clock, delta, planPower } from './analytics.js';
import { readPoint } from './analytics-chart.js';
import { indexAt, pointAt } from './logic.js';

export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const km=d=>(d/1000).toLocaleString('es-ES',{maximumFractionDigits:1,minimumFractionDigits:1});
export const tone=ms=>Math.round(ms/1000)>0?'bad':Math.round(ms/1000)<0?'ok':'';
export const button=(act,txt,cls='')=>`<button type="button" class="btn ${cls}" data-an="${act}">${txt}</button>`;
export const compact=ms=>clock(ms).replace(/^00:/,'');
export const signed=ms=>delta(ms).replace(/^([+−]?)00:/,'$1');
export const metrics=(label,value,extra='',cls='')=>`<div><small>${label}</small><strong class="num ${cls}${value.length>8?' an-long':''}">${value}</strong>${extra?' <small>'+extra+'</small>':''}</div>`;
const finite=Number.isFinite;
const watts=n=>finite(n)?Math.round(n)+' W':'—';
const surfaces={carretera:'Carretera',pista:'Pista',sendero:'Sendero'};
const loss=s=>s.real-s.plan;
const range=s=>`km ${km(s.start)} – ${km(s.end)}`;
const speed=(m,ms)=>ms>0?(3600*m/ms).toLocaleString('es-ES',{maximumFractionDigits:1})+' km/h':'—';

// Solo la porción con tiempos reconocidos es comparable, incluso en los informes históricos.
export function partial(r){
  return r.unknown>0 || r.coverage<.99999 || r.graph.some(q=>q.gap);
}
export function lastPoint(r){
  return r.graph.findLast(q=>!q.gap)?.d ?? r.ranges.at(-1)?.b ?? 0;
}
export function highlights(r){
  const best=[];
  for(const sign of [1,-1]){
    let winner=-1,max=0;
    (r.splits||[]).forEach((s,i)=>{
      const score=sign*loss(s);
      if(s.distance>0 && score>max && tone(loss(s))){max=score;winner=i;}
    });
    if(winner>=0)best.push(winner);
  }
  return best;
}
function featured(r,ic){
  const cards=highlights(r).map(i=>{
    const s=r.splits[i],ms=loss(s),bad=ms>0;
    return `<button type="button" class="an-highlight" data-an="split" data-i="${i}" aria-pressed="false">
      <span class="an-symbol ${tone(ms)}">${ic(bad?'peak':'flag')}</span>
      <span><b>${bad?'Mayor pérdida':'Mayor recuperación'}</b><small><span class="an-wide">${esc(s.name)} · </span>${range(s)}</small></span>
      <strong class="num ${tone(ms)}">${signed(ms)}</strong>${ic('chevronright')}</button>`;
  });
  return cards.length?`<div class="an-highlights">${cards.join('')}</div>`:'';
}
function sessionFacts(r){
  const entries=[['Velocidad en marcha',speed(r.distance,r.moving)],['Potencia media en marcha',finite(r.watts)?watts(r.watts):'Sin sensor']];
  const session=r.session||{};
  const device=[['NP',session.np,'W'],['Pulso medio',session.hr,'lpm'],['Cadencia media',session.cadence,'rpm']]
    .filter(([,n])=>finite(n)).map(([label,n,unit])=>[label+' · FIT',n+' '+unit]);
  return `<div class="an-sensors">${[...entries,...device].map(([label,v])=>metrics(label,v)).join('')}</div>
    ${device.length?'<p class="hint">Las métricas FIT corresponden a la sesión completa registrada por el dispositivo.</p>':''}`;
}
function diagnosis(r){
  const moving=r.moving-r.reference,stopped=r.stopped-r.plannedStop;
  const describe=(v,where)=>tone(v)?`${v>0?'Perdiste':'Recuperaste'} <b>${compact(v)}</b> ${where}.`:`Cumpliste el objetivo ${where}.`;
  const items=[describe(moving,'en marcha')];
  if(r.plannedStop || r.stopped)items.push(describe(stopped,'en las paradas'));
  const worst=highlights(r).map(i=>r.splits[i]).find(s=>loss(s)>0);
  if(worst){
    const gap=worst.stopped-worst.plannedStop;
    const power=finite(worst.planWatts)&&finite(worst.watts)?` Potencia media de ${watts(worst.watts)} frente a ${watts(worst.planWatts)} previstos.`:'';
    items.push(`Mayor retraso en <b>${esc(worst.name)}</b> (${range(worst)}). ${signed(worst.moving-worst.reference)} en marcha${tone(gap)?' y '+signed(gap)+' en paradas':''}.${power}`);
  }
  return `<section class="an-card an-analysis"><h3>Balance del recorrido${partial(r)?' común':''}</h3>
    <p>${items.join(' ')}</p>${sessionFacts(r)}</section>`;
}
export function overview(r,ic){
  const prev=r.reference+r.plannedStop,actual=r.moving+r.stopped,diff=actual-prev;
  const move=r.moving-r.reference,stops=r.stopped-r.plannedStop,limited=partial(r);
  const direction=tone(diff)==='bad'?'Por detrás del plan':tone(diff)==='ok'?'Por delante del plan':'En el tiempo previsto';
  return `<div class="an-results an-summary">
    ${metrics(limited?'Desfase común':'Desfase final',signed(diff),direction,tone(diff))}
    ${metrics(limited?'Plan común':'Objetivo',clock(prev),r.plannedStop?'Incluye '+compact(r.plannedStop)+' de paradas':'Sin paradas previstas')}
    ${metrics('Registrado',clock(actual),r.stopped?'Incluye '+compact(r.stopped)+' de paradas':'Sin pausas detectadas')}
    ${metrics('En marcha',signed(move),clock(r.moving)+' en movimiento',tone(move))}
    ${metrics('En paradas',signed(stops),'Frente a lo previsto',tone(stops))}
  </div>
  ${limited?`<p class="an-caution"><b>Comparación parcial.</b> Solo se comparan ${km(r.distance)} km comunes. Total del archivo · ${clock(r.elapsed)}.${r.unknown?' Sin clasificar · '+clock(r.unknown)+'.':''}</p>`:''}
  ${featured(r,ic)}`;
}
export function explorer(plan,r,tab,position,motion){
  const pauses=r.stopRows.some(s=>s.covered&&s.actual>0),splits=!!r.splits?.length;
  return `<section class="an-explorer" aria-label="Explorar la actividad">
    <section class="an-plot" id="an-profile">
      <div class="an-head"><h3>Desfase acumulado</h3><span>+ retraso &nbsp; / &nbsp; − ventaja</span></div>
      <div class="an-legend"><span><i></i>Total</span>
      <button type="button" data-an="motion" aria-pressed="${motion}"><i class="an-blue"></i>En marcha</button>
      ${pauses?'<span><i class="an-dot"></i>Paradas</span>':''}</div>
      <div id="an-chart"></div>
    </section>
    <section class="an-geo">
      <div class="an-head"><h3>Recorrido</h3><span>${splits?'Variación por tramo':'Ruta del plan'}</span></div>
      <div class="an-legend">${splits?'<span><i class="an-red"></i>Pierdes</span><span><i class="an-green"></i>Recuperas</span><span><i class="an-even"></i>±30 s</span>':'<span><i></i>Reconocido</span>'}${partial(r)?'<span><i class="an-gap"></i>Sin comparar</span>':''}</div>
      <div id="an-map" aria-label="Mapa del trazado planificado"></div>
    </section>
    <div class="an-focus"></div>
  </section>
  ${tab===1?`<label class="an-position"><span>Km <output id="an-km" class="num">${km(position)}</output></span><input id="an-position" type="range" min="0" max="${plan.points.at(-1).d}" step="any" value="${position}" aria-label="Kilómetro del recorrido"></label>`:''}
  <p class="an-tip">Toca un punto del gráfico, del perfil o del mapa para ver el desfase. El trazado corresponde al plan guardado.</p>
  ${tab===0?diagnosis(r):''}`;
}

export function focusDetail(r,d,s,tab,route){
  const end=lastPoint(r),atEnd=d===end,limited=partial(r);
  const q=readPoint(r,d);
  const title=s?esc(s.name):!q?'Sin referencia fiable':atEnd?(limited?'Último punto común':'Meta'):d===0?'Salida':'Tiempo de paso';
  const position=s?`Tramo · ${range(s)}`:`Acumulado · km ${km(d)}`;
  const endAction=(s||!atEnd)?button('finish',limited?'Ver último punto':'Ver meta','small'):button(tab===1?'summary':'segments',tab===1?'Ver resumen':'Ver tramos','small');
  let fields='',detail='';
  if(s||q){
    const t=s||q,climb=!!s&&!finite(s.moving);
    const total=s?loss(s):q.total;
    const moving=s?(climb?total:s.moving-s.reference):q.moving;
    const real=t.real??(atEnd?r.moving+r.stopped:undefined);
    const plan=t.plan??(atEnd?r.reference+r.plannedStop:undefined);
    if(finite(real)&&finite(plan))fields=metrics('Plan',compact(plan))+metrics('Real',compact(real));
    if(!climb)fields+=metrics('Marcha',signed(moving),'',tone(moving))+metrics('Paradas',signed(total-moving),'',tone(total-moving));
    fields+=metrics(climb?'En marcha':s?'En el tramo':'Desfase',signed(total),'',tone(total));
    const sector=s||r.splits?.find(row=>d>=row.start&&d<=row.end);
    const p=route?.points,idx=p&&indexAt(p,d);
    const elevation=!s&&p&&finite(p[idx].es)&&finite(p[Math.max(0,idx-1)].es)?Math.round(pointAt(p,d).es)+' m de altitud':'';
    const power=sector?[finite(sector.planWatts)?watts(sector.planWatts)+' plan':'',finite(sector.watts)?watts(sector.watts)+' reales':''].filter(Boolean).join(' / '):'';
    detail=[elevation,climb?'Solo en marcha':surfaces[sector?.cls],power?(s?'Media · ':'Media del tramo · ')+power:'',sector&&!finite(sector.watts)?'Sin sensor':''].filter(Boolean).join(' · ');
  }
  return `<div class="an-point"><small>${position}</small><b>${title}</b>${detail?'<span>'+detail+'</span>':''}</div>
    ${fields?`<div class="an-fields${s||!atEnd?' an-detail':''}">${fields}</div>`:'<span>Sin datos para comparar en este punto.</span>'}
    ${endAction}`;
}
function table(rows,kind,sorted=false){
  if(!rows.length)return '<p class="hint">No se han reconocido tramos de este tipo.</p>';
  const entries=rows.map((s,i)=>({s,i}));
  if(sorted)entries.sort((a,b)=>loss(b.s)-loss(a.s));
  return `<div class="an-table"><div class="an-tr an-th"><span>${kind==='surface'?'Firme':'Tramo'}</span><span>Plan</span><span>Real</span><span>Dif.</span></div>${entries.map(({s,i})=>{
    const detail=[kind==='split'?range(s):km(s.distance)+' km comunes',surfaces[s.cls]&&kind==='split'?surfaces[s.cls]:''].filter(Boolean);
    const power=[finite(s.planWatts)?watts(s.planWatts)+' plan':'',finite(s.watts)?watts(s.watts)+' reales':'Sin sensor'].filter(Boolean);
    return `<button type="button" class="an-tr" data-an="${kind}" data-i="${i}">
      <span><b>${esc(s.name||s.label)}</b><small>${detail.join(' · ')}</small><small>${power.join(' · ')}</small></span>
      <span class="num">${compact(s.plan)}</span><span class="num">${compact(s.real)}</span>
      <span class="num ${tone(loss(s))}">${signed(loss(s))}</span></button>`;
  }).join('')}</div>`;
}
export function segmentTables(r,plan,sorted){
  const sections=r.sections.map(s=>({...s,planWatts:'planWatts' in s?s.planWatts:
    Math.abs(s.distance-(s.end-s.start))<1?planPower(plan,s.start,s.end):null}));
  return `<section class="an-card"><div class="an-head"><h3>Tiempo por tramo</h3>
    ${r.splits?.length?button('sort',sorted?'Ordenar por kilómetro':'Ordenar por pérdida','small'):''}</div>
    ${r.splits?.length?`<p class="hint">Parciales por distancia, con cortes al pie y en la cima de cada subida y donde falta señal. Incluyen paradas. La potencia media se calcula en marcha. Elige una fila para situarla en el recorrido.</p>
      ${table(r.splits,'split',sorted)}`:`<p class="hint">${r.splits?'La señal tiene demasiados cortes para calcular parciales fiables.':'Para añadir parciales a este informe histórico, elige la actividad original en «Completar informe histórico».'}</p>`}
    </section>
    <div class="an-pair">
    <section class="an-card"><h3>Subidas</h3><p class="hint">Tiempo en marcha en los kilómetros reconocidos.</p>${table(sections,'climb')}</section>
    <section class="an-card"><h3>Por superficie</h3><p class="hint">Firme del plan y tiempos en marcha. Toca una fila para ver el primer punto.</p>${table(r.surfaceRows,'surface')}</section>
    </div>`;
}
