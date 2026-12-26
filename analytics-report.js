// Presentación del informe. Todas las duraciones se reciben en ms y las distancias en m.
import { clock, delta, planPower } from './analytics.js';
import { readPoint } from './analytics-chart.js';
import { indexAt, pointAt, STRATEGY_ENGINES } from './logic.js';
import { mtbTrailSelector } from './mtb-planner.js';
import { motionReport } from './motion-planner.js';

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

const formatKj=new Intl.NumberFormat('es-ES',{maximumFractionDigits:1});
export function kilojoules(n,signed=false){
  if(!finite(n))return '—';
  const rounded=Math.round(Math.abs(n)*10)/10;
  const sign=signed&&rounded?(n>0?'+':'−'):'';
  return sign+formatKj.format(rounded)+' kJ';
}
const hasWork=w=>finite(w?.planKj)||finite(w?.realKj);
const signalCoverage=n=>!finite(n)?'Sin datos':n<1&&n>=.995?'&gt;99 %':n>0&&n<.005?'&lt;1 %':Math.round(n*100)+' %';
// Cada canal puede tener cortes distintos. No confundir un cero válido con una ausencia.
const dynamicScore=new Intl.NumberFormat('es-ES',{maximumFractionDigits:1,minimumFractionDigits:1});
function dynamicsValues(row){
  const d=row?.dynamics;
  if(!d||!(row.moving>0))return '';
  return [['Grit',d.grit,d.gritMs],['Flow',d.flow,d.flowMs]]
    .filter(([,v,ms])=>finite(v)&&v>=0&&finite(ms)&&ms>0)
    .map(([label,v,ms])=>label+' '+(v>0&&v<.05?'&lt;0,1':dynamicScore.format(v))+(ms<row.moving-1?' ('+signalCoverage(ms/row.moving)+')':''))
    .join(' · ');
}
function dynamicsSummary(r){
  const values=dynamicsValues(r);
  if(!values)return '';
  const grit=finite(r.dynamics.grit)?'Más Grit sugiere mayor dificultad. ':'';
  const flow=finite(r.dynamics.flow)?'Menos Flow indica mayor fluidez. ':'';
  return `<p class="an-tip" data-an-dynamics><b>Garmin MTB · ${values}</b><br>
    ${grit}${flow}Medias por tiempo en marcha con señal fiable (% de cobertura). Garmin puntúa la sesión por separado. Estas medias no identifican el firme.</p>`;
}
function workLine(w){
  if(!hasWork(w))return '';
  const shown=[];
  if(finite(w.planKj))shown.push('Plan '+kilojoules(w.planKj));
  if(finite(w.realKj))shown.push((w.missingMs?'Parcial ':'Medido ')+kilojoules(w.realKj));
  else shown.push('Sin medición completa');
  if(finite(w.deltaKj))shown.push('Dif. '+kilojoules(w.deltaKj,true));
  if(w.missingMs)shown.push('Señal '+signalCoverage(w.coverage));
  return '<small class="an-work-line">'+shown.join(' · ')+'</small>';
}
function workOverview(r){
  const w=r.work;
  if(!w)return '';
  const coverage=finite(w.coverage)?signalCoverage(w.coverage)+' de la marcha con potencia':'Sin tiempo de marcha';
  const signal=!finite(w.realKj)?(finite(r.watts)?'Sin intervalos de potencia fiables.':'Sin potencia registrada en marcha.'):
    w.missingMs?'Faltan '+compact(w.missingMs)+' de potencia. Se muestra únicamente el subtotal medido.':'';
  const plan=finite(w.planKj)?'':'El plan no incluye potencia por tramo.';
  return `<section class="an-work" aria-label="Trabajo mecánico">
    <div><h3>Trabajo mecánico${partial(r)||r.navigation?.detourMs?' · tramo común':''}</h3><span>${coverage}</span></div>
    ${metrics('Plan',kilojoules(w.planKj))}
    ${metrics(w.missingMs&&finite(w.realKj)?'Medido parcial':'Medido',kilojoules(w.realKj))}
    ${metrics('Diferencia',kilojoules(w.deltaKj,true))}
    ${plan||signal?`<p>${[plan,signal].filter(Boolean).join(' ')}</p>`:''}
  </section>`;
}
export function previousRide(r,reports){
  const ready=x=>!partial(x)&&x.work?.coverage===1&&finite(x.work.realKj)&&!!x.work.trackId;
  if(!ready(r))return null;
  return reports.filter(x=>x.id!==r.id&&x.at<r.at&&x.work?.trackId===r.work.trackId&&ready(x))
    .sort((a,b)=>b.at-a.at)[0]||null;
}
export function rideComparison(r,previous){
  if(!previous)return '';
  const elapsed=x=>x.moving+x.stopped+(x.navigation?.detourMs||0);
  const date=new Date(previous.at).toLocaleDateString('es-ES');
  return `<section class="an-card an-repeated"><h3>Mismo recorrido · ${date}</h3>
    <p>Frente a la salida anterior con potencia completa, la diferencia fue de
    <b>${kilojoules(r.work.realKj-previous.work.realKj,true)}</b>${r.navigation?.detourMs||previous.navigation?.detourMs?' en el trazado':''} y <b>${signed(elapsed(r)-elapsed(previous))}</b> en tiempo total.</p>
    <p class="hint">El viento, las paradas o el grupo pueden cambiar el resultado. Una salida por sí sola no indica una mejora de eficiencia.</p>
    <button type="button" class="btn small" data-an="report" data-id="${esc(previous.id)}">Ver salida anterior</button></section>`;
}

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
    ${device.length?'<p class="hint">Las métricas con la etiqueta «FIT» corresponden a la sesión completa registrada por el dispositivo.</p>':''}`;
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
    <p>${items.join(' ')}</p>
    ${finite(r.work?.deltaKj)?`<p>En marcha, ${kilojoules(r.work.deltaKj,true)} y ${signed(moving)} frente al plan. La diferencia de trabajo no explica por sí sola el tiempo ganado o perdido.</p>`:''}
    ${sessionFacts(r)}</section>`;
}
const mtbRow=(name,base,mtb)=>`<tr><th scope="row">${name}</th><td class="num">${base}</td><td class="num">${mtb}</td></tr>`;
export const replayCaption=replay=>'Simulación · '+clock(replay.movingMs);
export function replayRows(r,replay){
  return mtbRow('Marcha',clock(r.reference),clock(replay.movingMs))+
    mtbRow('Error absoluto',clock(Math.abs(r.moving-r.reference)),clock(Math.abs(r.moving-replay.movingMs)));
}
export function mtbOverview(r,replay,mode){
  const m=r.mtb,nav=r.navigation;
  if(!m&&!nav&&!replay)return '';
  const delay=nav?.detourMs||0;
  const subtitle=replay?replayCaption(replay):delay?'Desvíos · '+clock(delay):m?.distance?km(m.distance)+' km comparables':'Sin tramos comparables';
  const a=m?.baseMs-m?.realMs,b=m?.predictedMs-m?.realMs;
  return `<details class="planner-detail" data-mtb-report>
    <summary><b>Motor MTB</b><small class="planner-note">${subtitle}</small><span>Detalles</span></summary>
    <div class="precision-body">
      ${delay?`<p class="hint">Archivo ${clock(r.elapsed)} · En el trazado ${clock(r.moving)} · Paradas ${clock(r.stopped)} · Desvíos estimados ${clock(delay)}${r.unknown?' · Sin clasificar '+clock(r.unknown):''}.</p>
      <p class="hint">${finite(nav.workKj)?'Trabajo '+(nav.workMs<delay?'parcial ':'')+'medido durante los desvíos · '+kilojoules(nav.workKj)+'.':'Desvíos sin potencia medida.'} La gráfica y los parciales comparan solo el trazado.</p>`:''}
      ${m?.retrospective?'<p class="hint"><b>Comparación posterior</b> · cálculo sobre el horario base guardado, sin cambiar la estrategia original ni calibrar la navegación.</p>':''}
      ${m?.unknownMs?`<p class="hint">Sin usar para aprender · ${clock(m.unknownMs)} con posición dudosa o sin señal.</p>`:''}
      ${replay?`<p class="hint"><b>Simulación posterior</b> · ${km(replay.distance)} km comunes · Real en marcha ${clock(r.moving)}</p>
      ${replay.trailPace?mtbTrailSelector(replay.trailPace,true):''}
      <table class="precision-table"><thead><tr><th>Estimación</th><th>${esc(mode)}</th><th>MTB</th></tr></thead>
      <tbody data-mtb-replay aria-live="polite" aria-atomic="true">${replayRows(r,replay)}</tbody></table>
      <p class="hint">Este plan se guardó sin previsión MTB. La simulación usa el horario base. No se guarda ni modifica la calibración.${replay.gradeReliable?'':' El track no permite verificar todas las rampas cortas.'}</p>`:
      m?.rows?.length?`<p class="hint">Mismos ${km(m.distance)} km de marcha fiable · Real ${clock(m.realMs)}</p>
      <table class="precision-table"><thead><tr><th>Estimación</th><th>Central</th><th>MTB</th></tr></thead><tbody>
      ${mtbRow('Marcha',clock(m.baseMs),clock(m.predictedMs))}
      ${mtbRow('Error absoluto',clock(Math.abs(a)),clock(Math.abs(b)))}
      </tbody></table>
      <table class="precision-table"><thead><tr><th>Terreno</th><th>MTB</th><th>Real</th></tr></thead><tbody>
      ${m.rows.map(q=>mtbRow(esc(q.label),clock(q.predictedMs),clock(q.realMs))).join('')}</tbody></table>`:'<p class="hint">Faltan sectores completos con firme y pendiente fiables para comparar los dos cálculos.</p>'}
      ${m?.eligible||replay?button('mtb-review',m?.approved?'Revisar el aprendizaje MTB':'Valorar esta salida en Calibrar','small'):''}
    </div></details>`;
}

// El reloj común de los motores puede cubrir menos metros que el resumen general.
// El signo conserva la convención del informe (marcha real menos previsión).
function engineOverview(c,mode,issue){
  if(c?.version!==1||!Array.isArray(c.rows)||!(c.realMs>0&&c.distance>0))return '';
  const rows=c.rows.filter(q=>q&&Object.hasOwn(STRATEGY_ENGINES,q.key)&&finite(q.predictedMs)&&q.predictedMs>0&&finite(q.error)&&q.error>=0)
    .sort((a,b)=>a.error-b.error);
  if(rows.length<2)return '';
  const gap=q=>c.realMs-q.predictedMs,name=q=>STRATEGY_ENGINES[q.key];
  const best=rows[0],margin=compact(Math.abs(gap(best)));
  const lead=compact(Math.abs(gap(rows[1])))===margin?'Empate al segundo':name(best);
  const power=c.powerMs>0&&finite(c.watts)
    ?`Potencia media de ${watts(c.watts)}${finite(c.plannedWatts)?' frente a '+watts(c.plannedWatts)+' del plan':' sin previsión de potencia'} · ${signalCoverage(c.powerMs/c.realMs)} del tiempo con señal. El esfuerzo influye en el resultado.`
    :'Sin potencia comparable. No se puede comprobar si mantuviste el esfuerzo del plan.';
  const percent=n=>n>0&&n<.05?'&lt;0,1 %':n.toLocaleString('es-ES',{maximumFractionDigits:1})+' %';
  return `<details class="planner-detail" data-engine-report>
    <summary><b>Predicción más cercana</b><small class="planner-note">${esc(lead)} · ${margin} de diferencia</small><span>Comparar</span></summary>
    <div class="precision-body">
      <p class="hint"><b>${clock(c.realMs)} en marcha · ${km(c.distance)} km</b> comunes a todos los motores. Se excluyen paradas, desvíos y tramos con GPS dudoso o sin señal.</p>
      <table class="precision-table" aria-label="Previsiones guardadas por orden de acierto en esta salida">
        <thead><tr><th scope="col">Motor</th><th scope="col">Previsión</th><th scope="col">Error</th></tr></thead>
        <tbody>${rows.map(q=>`<tr><th scope="row">${esc(name(q))}${name(q)===mode?'<br><small>Tu plan</small>':''}</th>
          <td class="num">${clock(q.predictedMs)}<br>${signed(gap(q))}</td><td class="num">${percent(q.error)}</td></tr>`).join('')}</tbody>
      </table>
      <p class="hint">${mode&&!rows.some(q=>name(q)===mode)?'Tu referencia · '+esc(mode)+'. ':''}El desfase indica retraso (+) o adelanto (−). El error se calcula sobre tu tiempo real.</p>
      <p class="hint">${power}</p>
      <p class="hint">${mode===STRATEGY_ENGINES.slow?'El margen conservador del plan queda fuera de esta tabla. ':''}Se comparan las previsiones guardadas, sin recalcularlas con tus vatios reales.</p>
      <p class="hint"><b>Recomendación de motor</b> · ${esc(issue||'Esta salida cuenta junto con otras similares. Una sola no cambia la recomendación.')}</p>
    </div></details>`;
}

export function overview(r,ic,replay,mode,issue){
  const prev=r.reference+r.plannedStop,actual=r.moving+r.stopped+(r.navigation?.detourMs||0),diff=actual-prev;
  const move=r.moving-r.reference,stops=r.stopped-r.plannedStop,limited=partial(r);
  const direction=tone(diff)==='bad'?'Por detrás del plan':tone(diff)==='ok'?'Por delante del plan':'En el tiempo previsto';
  return `<div class="an-results an-summary">
    ${metrics(limited?'Desfase común':'Desfase final',signed(diff),direction,tone(diff))}
    ${metrics(limited?'Plan común':'Objetivo',clock(prev),r.plannedStop?'Incluye '+compact(r.plannedStop)+' de paradas':'Sin paradas previstas')}
    ${metrics('Registrado',clock(actual),r.navigation?.detourMs?'Con '+compact(r.navigation.detourMs)+' de desvíos':r.stopped?'Incluye '+compact(r.stopped)+' de paradas':'Sin pausas detectadas')}
    ${metrics('En marcha',signed(move),clock(r.moving)+' en movimiento',tone(move))}
    ${metrics('En paradas',signed(stops),'Frente a lo previsto',tone(stops))}
  </div>
  ${limited?`<p class="an-caution"><b>Comparación parcial.</b> Solo se comparan ${km(r.distance)} km comunes. Total del archivo · ${clock(r.elapsed)}.${r.unknown?' Sin clasificar · '+clock(r.unknown)+'.':''}</p>`:''}
  ${engineOverview(r.contest,mode,issue)}${motionReport(r.motion)}${mtbOverview(r,replay,mode)}
  ${workOverview(r)}
  ${featured(r,ic)}`;
}
export function chartHeader(r,motion,work){
  const pauses=r.stopRows.some(s=>s.covered&&s.actual>0);
  return `<div class="an-head"><h3>${work?'Trabajo acumulado · kJ':'Desfase acumulado'}</h3>
      ${hasWork(r.work)?button('work',work?'Ver tiempo':'Ver kJ','small'):''}</div>
      ${work?`<div class="an-legend">
        ${finite(r.work.realKj)?'<span><i></i>Medido</span>':''}
        ${finite(r.work.planKj)?'<span><i class="an-blue"></i>Plan</span>':''}
        ${r.work.missingMs&&finite(r.work.realKj)?'<span>Medido hasta el primer corte de potencia</span>':''}</div>`:
      `<div class="an-legend"><span><i></i>${r.navigation?.detourMs?'En el trazado':'Total'}</span>
      <button type="button" data-an="motion" aria-pressed="${motion}"><i class="an-blue"></i>En marcha</button>
      ${pauses?'<span><i class="an-dot"></i>Paradas</span>':''}
      <span>+ retraso / − ventaja</span></div>`}`;
}
export function explorer(plan,r,tab,position,motion,work=false){
  const splits=!!r.splits?.length;
  return `<section class="an-explorer" aria-label="Explorar la actividad">
    <section class="an-plot" id="an-profile">
      <div class="an-chart-head">${chartHeader(r,motion,work)}</div>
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
  <p class="an-tip">Toca el gráfico, el perfil o el mapa para ver el desfase${hasWork(r.work)?' y los kJ en ese punto':''}. Los valores entre muestras son aproximados.</p>
  ${dynamicsSummary(r)}
  ${tab===0?diagnosis(r):''}`;
}

export function focusDetail(r,d,s,tab,route){
  const end=lastPoint(r),atEnd=d===end,limited=partial(r);
  const q=readPoint(r,d);
  const title=s?esc(s.name):!q?'Sin referencia fiable':atEnd?(limited?'Último punto común':'Meta'):d===0?'Salida':'Tiempo de paso';
  const position=s?`Tramo · ${range(s)}`:`Acumulado · km ${km(d)}`;
  const endAction=(s||!atEnd)?button('finish',limited?'Ver último punto':'Ver meta','small'):button(tab===1?'summary':'segments',tab===1?'Ver resumen':'Ver tramos','small');
  let fields='',detail='',dynamics='';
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
    const values=dynamicsValues(sector);
    if(values)dynamics=`<small class="an-work-line" data-an-dynamics>Media ${s?'del tramo':range(sector)} · ${values}</small>`;
    const p=route?.points,idx=p&&indexAt(p,d);
    const elevation=!s&&p&&finite(p[idx].es)&&finite(p[Math.max(0,idx-1)].es)?Math.round(pointAt(p,d).es)+' m de altitud':'';
    const power=sector?[finite(sector.planWatts)?watts(sector.planWatts)+' plan':'',finite(sector.watts)?watts(sector.watts)+' reales':''].filter(Boolean).join(' / '):'';
    detail=[elevation,climb?'Solo en marcha':surfaces[sector?.cls],power?(s?'Media · ':'Media del tramo · ')+power:'',sector&&!finite(sector.watts)?'Sin sensor':''].filter(Boolean).join(' · ');
  }
  return `<div class="an-point"><small>${position}</small><b>${title}</b>${detail?'<span>'+detail+'</span>':''}</div>
    ${fields?`<div class="an-focus-main"><div class="an-fields${s||!atEnd?' an-detail':''}">${fields}</div>${workLine(s?s.work:q.work)}${dynamics}</div>`:'<span>Sin datos para comparar en este punto.</span>'}
    ${endAction}`;
}
function table(rows,kind,sorted=false){
  if(!rows.length)return '<p class="hint">No se han reconocido tramos de este tipo.</p>';
  const entries=rows.map((s,i)=>({s,i}));
  if(sorted)entries.sort((a,b)=>loss(b.s)-loss(a.s));
  return `<div class="an-table"><div class="an-tr an-th"><span>${kind==='surface'?'Firme':'Tramo'}</span><span>Plan</span><span>Real</span><span>Dif.</span></div>${entries.map(({s,i})=>{
    const detail=[kind==='split'?range(s):km(s.distance)+' km comunes',surfaces[s.cls]&&kind==='split'?surfaces[s.cls]:''].filter(Boolean);
    const dynamics=kind==='split'&&dynamicsValues(s);
    const power=[finite(s.planWatts)?watts(s.planWatts)+' plan':'',finite(s.watts)?watts(s.watts)+' reales':'Sin sensor'].filter(Boolean);
    return `<button type="button" class="an-tr" data-an="${kind}" data-i="${i}">
      <span><b>${esc(s.name||s.label)}</b><small>${detail.join(' · ')}</small><small>${power.join(' · ')}</small></span>
      <span class="num">${compact(s.plan)}</span><span class="num">${compact(s.real)}</span>
      <span class="num ${tone(loss(s))}">${signed(loss(s))}</span>${workLine(s.work)}
      ${dynamics?`<small class="an-work-line" data-an-dynamics>${dynamics}</small>`:''}</button>`;
  }).join('')}</div>`;
}
export function segmentTables(r,plan,sorted){
  const sections=r.sections.map(s=>({...s,planWatts:'planWatts' in s?s.planWatts:
    Math.abs(s.distance-(s.end-s.start))<1?planPower(plan,s.start,s.end):null}));
  return `<section class="an-card"><div class="an-head"><h3>Tiempo por tramo</h3>
    ${r.splits?.length?button('sort',sorted?'Ordenar por kilómetro':'Ordenar por pérdida','small'):''}</div>
    ${r.splits?.length?`<p class="hint">Parciales por distancia, con cortes al pie y en la cima de cada subida y donde falta señal. Incluyen paradas. La potencia y los kJ se calculan en marcha. Solo se indica la diferencia de kJ con potencia completa. Elige una fila para situarla en el recorrido.</p>
      ${table(r.splits,'split',sorted)}`:`<p class="hint">${r.splits?'La señal tiene demasiados cortes para calcular parciales fiables.':'Para añadir parciales a este informe histórico, elige la actividad original en «Completar informe histórico».'}</p>`}
    </section>
    <div class="an-pair">
    <section class="an-card"><h3>Subidas</h3><p class="hint">Tiempo en marcha en los kilómetros reconocidos.</p>${table(sections,'climb')}</section>
    <section class="an-card"><h3>Por superficie</h3><p class="hint">Firme del plan y tiempos en marcha. Toca una fila para ver el primer punto.</p>${table(r.surfaceRows,'surface')}</section>
    </div>`;
}

// Comparación de marcha por pendiente, sin atribuir las pausas al terreno.
// Cada parcial pertenece a un tipo. Los firmes son otro desglose de esos metros.
export function routeBalance(r){
  const kinds={subida:'Subidas',bajada:'Bajadas',llano:'Llano',tramo:'Sin clasificar por pendiente'};
  const slopes=Object.entries(kinds).map(([type,label])=>{
    const rows=(r.splits||[]).filter(s=>s.type===type&&s.distance>0);
    const sum=k=>rows.reduce((n,s)=>n+s[k],0);
    return {label,distance:sum('distance'),plan:sum('reference'),real:sum('moving')};
  }).filter(s=>s.distance>0);
  const surfaces=(r.surfaceRows||[]).map(s=>({label:s.label||s.name,distance:s.distance,plan:s.plan,real:s.real}));
  const block=(title,rows)=>'<div class="an-learning-module"><h4>'+title+'</h4>'+(!rows.length?'<p class="hint">Sin datos reconocidos suficientes.</p>':rows.map(s=>{
    const difference=s.real-s.plan;
    return '<div class="an-learn-row"><span><b>'+esc(s.label)+'</b><small>'+km(s.distance)+' km · '+compact(s.plan)+' plan · '+compact(s.real)+' real</small></span><b class="num '+tone(difference)+'">'+signed(difference)+'</b></div>';
  }).join(''))+'</div>';
  return '<section class="an-card tv-ui"><h3>Balance de rendimiento</h3><div class="an-learning-grid">'+block('Por pendiente',slopes)+block('Por firme',surfaces)+'</div><p class="hint">Tiempo en marcha frente al plan en los metros comparables. Los dos desgloses se solapan. Las paradas, los desvíos y los cortes de GPS se detallan por separado.</p></section>';
}
