import { analyzeRide, calibrationCandidate, clock, delta, pointAt, stopScenario } from './analytics.js';
import * as db from './analytics-store.js';
import { parseRideFIT, parseRideGPX, timeCalibration, timeCalibrationKey as keyOf, BIKE_PROFILES } from './logic.js';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const km=d=>(d/1000).toLocaleString('es-ES',{maximumFractionDigits:1,minimumFractionDigits:1});
const date=t=>new Date(t).toLocaleString('es-ES',{dateStyle:'short',timeStyle:'short'});
const watts=n=>Number.isFinite(n)?Math.round(n)+' W':'—';
const pct=n=>Math.round(n*100)+' %';
const mode=p=>p.mode==='slow'?'Conservador':'Central';
const origin=p=>p.source==='reconstruido'?'Referencia reconstruida':p.raceId?'Race Display · TV'+p.raceId:p.source==='fit'?'FIT exportado':p.source==='gpx'?'GPX exportado':'Referencia guardada';
const tone=n=>n>0?'bad':n<0?'ok':'';
const button=(act,txt,cls='')=>`<button type="button" class="btn ${cls}" data-an="${act}">${txt}</button>`;
const tabs=['Resumen','Tramos','Paradas','Calibrar'];
const close='<button type="button" class="linkbtn" data-act="close" aria-label="Cerrar Analytics">×</button>';
const refreshIcon='<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2 6M20 4v7h-7"/></svg>';
function line(points,x,y){return points.map(p=>x(p).toFixed(2)+','+y(p).toFixed(2)).join(' ');}
function bounds(rows,key){let min=Infinity,max=-Infinity;for(const p of rows){min=Math.min(min,p[key]);max=Math.max(max,p[key]);}return [min,max];}
function mapHtml(p,r,d){
  const points=p.points,[lo,hi]=bounds(points,'lon'),[la,lb]=bounds(points,'lat'),c=Math.max(.01,Math.cos(points[0].lat*Math.PI/180));
  const scale=Math.min(302/((hi-lo)*c||1e-9),144/(lb-la||1e-9)),x=q=>160+(q.lon-(lo+hi)/2)*c*scale,y=q=>82-(q.lat-(la+lb)/2)*scale;
  const q=pointAt(points,d);
  const completed=r.ranges.map(v=>{const ps=[pointAt(points,v.a),...points.filter(q=>q.d>v.a&&q.d<v.b),pointAt(points,v.b)];return `<polyline points="${line(ps,x,y)}" stroke="var(--navy)" stroke-width="2.4" fill="none"/>`;}).join('');
  return `<svg viewBox="0 0 320 164" role="img" aria-label="Trazado esquemático. Tramos reconocidos en marino">
    <polyline points="${line(points,x,y)}" stroke="var(--line-strong)" stroke-width="3" stroke-dasharray="3 4" fill="none"/>${completed}
    ${p.stops.map(s=>{const q=pointAt(points,s.d);return `<circle cx="${x(q)}" cy="${y(q)}" r="3" stroke="var(--navy)" fill="var(--volt)"/>`;}).join('')}
    <circle cx="${x(q)}" cy="${y(q)}" r="5" stroke="var(--navy)" stroke-width="2" fill="white"/></svg>`;
}
function profileHtml(p,d){
  if(!p.points.every(q=>Number.isFinite(q.es)))return '<p class="hint">Sin altitud disponible en la referencia.</p>';
  const [a,b]=bounds(p.points,'es'),dist=p.points.at(-1).d,x=q=>q.d/dist*302+9,y=q=>57-(q.es-a)/(b-a||1)*46;
  return `<svg viewBox="0 0 320 67" role="img" aria-label="Perfil de altitud"><polyline points="${line(p.points,x,y)}" stroke="var(--navy)" stroke-width="1.5" fill="none"/>${p.surfaces.map(s=>`<rect x="${x({d:s.d0})}" y="59" width="${(s.d1-s.d0)/dist*302}" height="5" fill="${{carretera:'#4b5563',pista:'#b5651d',sendero:'#2e7d32'}[s.cls]||'#8793A0'}"/>`).join('')}<line x1="${x({d})}" x2="${x({d})}" y1="3" y2="65" stroke="var(--navy)" stroke-dasharray="3 2"/></svg>`;
}
function chartHtml(p,r,d){
  const vals=r.graph.filter(q=>!q.gap);let low=-60000,high=60000;
  for(const q of vals){low=Math.min(low,q.moving,q.total);high=Math.max(high,q.moving,q.total);}
  const x=q=>42+q.d/p.points.at(-1).d*269,y=v=>10+(high-v)/(high-low)*108;
  const path=key=>{let start=true,out='';for(const q of r.graph){if(q.gap){start=true;continue;}out+=(start?'M':'L')+x(q).toFixed(2)+' '+y(q[key]).toFixed(2)+' ';start=false;}return out;};
  return `<svg viewBox="0 0 320 141" role="img" aria-label="Diferencia acumulada en los tramos reconocidos. Desfase positivo es retraso">
    ${[low,0,high].map(v=>`<line x1="42" x2="311" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)" stroke-dasharray="3 3"/>${v===0||Math.abs(y(v)-y(0))>=12?`<text x="38" y="${y(v)+3}" text-anchor="end">${Math.round(v/60000)}′</text>`:''}`).join('')}
    <path d="${path('total')}" stroke="var(--navy)" stroke-width="1.7" fill="none"/><path d="${path('moving')}" stroke="var(--ok)" stroke-width="1.5" fill="none"/>
    <line x1="${x({d})}" x2="${x({d})}" y1="6" y2="120" stroke="var(--line-strong)" stroke-dasharray="3 2"/>
    <text x="42" y="136">0</text><text x="311" y="136" text-anchor="end">${km(p.points.at(-1).d)} km</text></svg>`;
}
export function createAnalyticsUI({dialog,toast,recentRoutes,calRows,writeCal,onCal,homeRefresh}){
  let plan=null,report=null,tab=0,position=0,group=false,comparable=false,seq=0;
  let active=false,processing=false,refreshing=false,view='list';
  let noteWrites=Promise.resolve();
  const title=(txt,busy=false)=>`<h3>${txt}<span class="an-head-actions"><button type="button" class="iconbtn" data-an="refresh" aria-label="Actualizar ${view==='report'?'informe':'actividades'}" title="Actualizar" ${busy?'disabled':''}>${refreshIcon}</button>${close}</span></h3>`;
  function show(html){active=true;dialog.innerHTML='<div class="dlg analytics-dlg">'+html+'</div>';if(!dialog.open)dialog.showModal();}
  const feedback='<p id="an-feedback" class="an-feedback" role="status" hidden></p>';
  function message(msg,err=false,id='an-feedback'){
    const el=dialog.querySelector('#'+id);
    if(el){el.textContent=msg;el.hidden=!msg;el.classList.toggle('warn',err);}
    else if(msg)toast(msg,err);
  }
  function notify(msg,err=false){toast(msg,err);}
  function controlsBusy(busy){
    const root=dialog.querySelector('.analytics-dlg');
    if(!root)return;
    for(const b of root.querySelectorAll('[data-an="refresh"],[data-an="import"]'))b.disabled=busy;
  }
  dialog.addEventListener('close',()=>{if(dialog.open&&dialog.querySelector('.analytics-dlg'))return;active=false;seq++;});
  async function savePlan(p){try{if(!await db.get('plans',p.id))await db.put('plans',p);return true;}catch{notify('No se pudo guardar la referencia de Analytics. El archivo sigue disponible.',true);return false;}}
  async function saveComparison(plan,report){
    // No sustituir un informe ya guardado con otra referencia.
    if(await db.get('reports',report.id))return false;
    if(!await savePlan(plan))throw Error('Referencia sin guardar');
    await db.put('reports',report);
    homeRefresh();return true;
  }
  async function history(){
    try{return (await db.all('reports')).sort((a,b)=>b.at-a.at);}catch{return [];}
  }
  async function open(preselect=null,{refresh=false}={}){
    view='list';
    const token=++seq;
    const previousOpen=refresh&&dialog.querySelector('.an-legacy')?.open;
    const scroll=refresh?dialog.scrollTop:0;
    show(title('Analytics',true)+'<p class="hint" role="status">Cargando salidas…</p>');
    try{
      const [plans,reports]=await Promise.all([db.all('plans'),db.all('reports')]);if(token!==seq||!active)return;
      const list=plans.sort((a,b)=>b.createdAt-a.createdAt);
      show(title('Analytics')+feedback+`<p class="an-intro">Compara la actividad grabada con su estrategia original.</p>
        <section class="an-section"><h4>Salidas analizadas</h4>${reports.length?reports.sort((a,b)=>b.at-a.at).map(r=>`<button class="an-list" data-an="report" data-id="${esc(r.id)}"><span><b>${esc(r.routeName)}</b><small>${date(r.at)} · ${pct(r.coverage)} reconocido</small></span><strong class="num ${tone(r.moving+r.stopped-r.reference-r.plannedStop)}">${delta(r.moving+r.stopped-r.reference-r.plannedStop)}</strong><span>›</span></button>`).join(''):'<p class="hint">Aún no hay informes guardados.</p>'}</section>
        <section class="an-section"><h4>Importar actividad</h4>${list.length?`<label class="an-select">Referencia<select id="an-reference">${list.map(p=>`<option value="${esc(p.id)}" ${p.id===preselect?'selected':''}>${esc(p.name)} · ${date(p.start)} · ${mode(p)} · ${esc(origin(p))} · ${clock(p.total)}</option>`).join('')}</select></label><p class="hint">Confirma la fecha, sentido y versión del plan antes de elegir el FIT grabado o GPX con horas.</p>${button('import','Importar actividad FIT / GPX','primary block')}`:'<p class="hint">Guarda una referencia en Planner o exporta un FIT con horario. Así conservarás el plan para comparar después.</p>'}
        <input type="file" id="an-file" accept=".fit,.gpx" hidden><p id="an-import-status" class="an-feedback" role="status" hidden></p></section>
        <details class="an-legacy"><summary>Rutas antiguas · sin referencia guardada</summary><p class="hint">El plan se reconstruirá con los ajustes actuales. Esta comparación no se empleará para calibrar.</p>${recentRoutes().map(r=>`<button class="an-list" data-act="hub-open" data-module="analytics" data-id="${esc(r.id)}"><span><b>${esc(r.name)}</b><small>Abrir en Planner</small></span><span>›</span></button>`).join('')||'<p class="hint">No hay rutas recientes.</p>'}</details>`);
      if(previousOpen)dialog.querySelector('.an-legacy').open=true;
      if(refresh){message('Actividades actualizadas.');dialog.scrollTop=scroll;dialog.querySelector('[data-an="refresh"]')?.focus({preventScroll:true});}
    }catch(e){if(token===seq&&active)show(title('Analytics')+feedback+`<p class="warn">${esc(e.message||'Almacenamiento no disponible')}</p>`);}
  }
  async function legacy(p){
    if(await savePlan(p))open(p.id);
  }
  async function selectReport(id,{preserve=false}={}){
    const token=++seq,scroll=dialog.scrollTop;
    const openDetails=preserve?[...dialog.querySelectorAll('.an-confidence,.an-stop,.an-stop-scenario,.an-legacy')].map(d=>d.open):[];
    try{
      await noteWrites;
      const r=await db.get('reports',id),p=r&&await db.get('plans',r.planId);
      if(token!==seq||!active)return false;
      if(!r||!p)throw Error('No se encuentra la referencia del informe.');
      report=r;plan=p;
      if(!preserve){tab=0;position=Math.min(p.points.at(-1).d,r.graph.find(q=>!q.gap)?.d||0);group=false;comparable=false;}
      else position=Math.max(0,Math.min(position,p.points.at(-1).d));
      render();
      if(preserve){
        [...dialog.querySelectorAll('.an-confidence,.an-stop,.an-stop-scenario,.an-legacy')].forEach((d,i)=>d.open=!!openDetails[i]);
        message('Informe actualizado.');dialog.scrollTop=scroll;
        dialog.querySelector('[data-an="refresh"]')?.focus({preventScroll:true});
      }
      return true;
    }catch(e){
      if(token===seq&&active){
        if(!dialog.open){await open();message(e.message,true);}
        else message(e.message,true);
      }
      return false;
    }
  }
  async function refresh(){
    if(processing||refreshing)return;
    refreshing=true;controlsBusy(true);
    try{
      if(view==='report'&&report)await selectReport(report.id,{preserve:true});
      else await open(dialog.querySelector('#an-reference')?.value||null,{refresh:true});
      homeRefresh();
    }finally{refreshing=false;controlsBusy(false);}
  }
  async function importFile(file,id){
    if(processing||refreshing)return;
    processing=true;controlsBusy(true);
    const token=seq;
    message('Analizando actividad…',false,'an-import-status');
    try{
      if(file.size>64*1024*1024)throw Error('El archivo supera 64 MB.');
      const p=await db.get('plans',id);if(!p)throw Error('Selecciona primero la referencia.');
      const data=/\.fit$/i.test(file.name)?parseRideFIT(await file.arrayBuffer()):parseRideGPX(await file.text());
      if(token!==seq||!active)return;
      const result=analyzeRide(p,data,{name:file.name.replace(/\.(fit|gpx)$/i,'')});
      const old=await db.get('reports',result.id);
      if(token!==seq||!active)return;
      if(!old)await db.put('reports',result);
      if(token!==seq||!active)return;
      homeRefresh();
      if(await selectReport((old||result).id))message(old?'Esta actividad ya estaba en Analytics. Se ha abierto su informe original.':'Actividad analizada y guardada.');
    }catch(e){
      if(token===seq&&active)message('No se ha podido analizar: '+e.message,true,'an-import-status');
    }finally{processing=false;controlsBusy(false);}
  }
  const metrics=(label,value,extra='',cls='')=>`<div><small>${label}</small><strong class="num ${cls}">${value}</strong>${extra?'<small>'+extra+'</small>':''}</div>`;
  function powerSummary(r){
    const q=r.powerComparison;
    if(!q)return '<section class="an-chart an-power"><h4>Potencia</h4><p class="hint">Este informe se creó antes de incorporar la comparación de potencia por tramo. Media registrada: '+watts(r.watts)+'.</p></section>';
    if(!Number.isFinite(q.measured)||!Number.isFinite(q.planned))return '<section class="an-chart an-power"><h4>Potencia</h4><p class="hint">Sin muestras de potencia comparables con el plan en el recorrido reconocido.</p></section>';
    const diff=Math.round(q.measured)-Math.round(q.planned),signed=(diff>0?'+':'')+diff+' W';
    return `<section class="an-chart an-power"><h4>Potencia en tramos comunes</h4>
      <div class="an-power-values">${metrics('Prevista',watts(q.planned))}${metrics('Registrada',watts(q.measured))}${metrics('Diferencia',signed)}</div>
      <p class="hint">${pct(q.coverage)} del tiempo de marcha reconocido con potencia comparable · ${clock(q.matchedMs)}. Medias ponderadas por tiempo en los mismos tramos. Se excluyen pausas y huecos del sensor.</p></section>`;
  }
  function summary(){
    const r=report,p=plan,prev=r.reference+r.plannedStop,actual=r.moving+r.stopped,diff=actual-prev;
    return `<div class="an-results">${metrics('Plan común',clock(prev))}${metrics('Registrado',clock(actual))}${metrics('Diferencia',delta(diff),'',tone(diff))}</div>
    <div class="an-breakdown"><div><span>Desfase en movimiento</span><b class="num">${delta(r.moving-r.reference)}</b></div><div><span>Desfase en paradas</span><b class="num">${delta(r.stopped-r.plannedStop)}</b></div>${r.unknown?'<div><span>Sin clasificar (actividad)</span><b class="num">'+clock(r.unknown)+'</b></div>':''}</div>
    <p class="hint">Tiempo del tramo común; excluye los huecos sin clasificar. Total del archivo: <span class="num">${clock(r.elapsed)}</span>.</p>
    ${powerSummary(r)}
    <section class="an-chart"><h4>Desfase acumulado</h4><div id="an-chart">${chartHtml(p,r,position)}</div><p class="an-legend"><span>━━ Total registrado</span> <span class="ok">━━ Movimiento</span></p>${locationPicker()}</section>
    <section class="an-chart"><h4>Recorrido</h4><div id="an-map">${mapHtml(p,r,position)}</div><p class="hint">Trazado esquemático · segmentos reconocidos / discontinuos</p></section>`;
  }
  function locationPicker(){return `<label class="an-position"><span>KM <output id="an-km" class="num">${km(position)}</output></span><input id="an-position" type="range" min="0" max="${plan.points.at(-1).d}" step="10" value="${position}" aria-label="Kilómetro del recorrido"></label><p class="hint" id="an-position-detail">${positionDetail()}</p>`;}
  function positionDetail(){const q=report.graph.filter(q=>!q.gap&&q.d<=position).at(-1);return q&&report.ranges.some(v=>position>=v.a&&position<=v.b)?'Desfase acumulado hasta este punto: '+delta(q.total):'Sin referencia fiable en este punto.';}
  function tableRows(rows,label){
    return rows.length?`<div class="an-table"><div class="an-tablehead"><span>${label}</span><span>Plan</span><span>Real</span></div>${rows.map(s=>`<button class="an-tr" data-an="position" data-d="${s.start??s.firstD??0}"><span><b>${esc(s.name||s.label)}</b><small>${km(s.distance)} km comunes · ${Number.isFinite(s.powerComparison?.measured)?watts(s.powerComparison.measured)+' reales · '+watts(s.powerComparison.planned)+' previstos · '+pct(s.powerComparison.coverage)+' comparable':watts(s.watts)+' reales'}</small></span><span class="num">${clock(s.plan)}</span><span class="num ${tone(s.real-s.plan)}">${clock(s.real)}<small>${delta(s.real-s.plan)}</small></span></button>`).join('')}</div>`:'<p class="hint">Sin tramos reconocidos de este tipo.</p>';
  }
  function segments(){return `<section class="an-chart"><h4>Perfil y firme</h4><div id="an-profile">${profileHtml(plan,position)}</div>${locationPicker()}<div id="an-map">${mapHtml(plan,report,position)}</div></section><h4>Por superficie</h4>${tableRows(report.surfaceRows,'Firme')}<p class="hint">Desglose de movimiento estimado. El firme procede del plan original.</p><h4>Subidas</h4>${tableRows(report.sections,'Tramo')}<p class="hint">Potencia medida disponible: ${watts(report.watts)} de media en intervalos en marcha con sensor. Sin sensor se muestra —.</p>`;}
  function scenarioHtml(){
    const scenario=stopScenario(report);
    if(!scenario)return '';
    return `<details class="an-stop-scenario">
      <summary>Simular paradas</summary>
      <div class="an-scenario-body">
        <p class="hint">¿Qué tiempo habría resultado con la duración de las paradas previstas? Mantiene el tiempo real en movimiento y sustituye únicamente las pausas detectadas del tramo común. No altera el informe ni la actividad.</p>
        <div class="an-results two">
          ${metrics('Registrado',clock(scenario.recorded))}
          ${metrics('Simulado',clock(scenario.simulated))}
        </div>
        <div class="an-scenario-delta"><span>Desfase simulado frente al plan</span><b class="num ${tone(scenario.difference)}">${delta(scenario.difference)}</b></div>
      </div>
    </details>`;
  }
  function stops(){
    const r=report,notes=r.notes||{};
    return `<div class="an-results two">${metrics('Previstas',clock(r.plannedStop))}${metrics('Detectadas (est.)',clock(r.stopped),'',tone(r.stopped-r.plannedStop))}</div>
    <p class="hint">Previstas: duración del plan en el tramo reconocido. Detectadas: pausas estimadas por GPS, no su motivo.</p>
    ${r.stopRows.length?r.stopRows.map((s,i)=>`<details class="an-stop"><summary><span><b>${esc(s.name)}</b><small>KM ${km(s.d)} · ${!s.covered?'Fuera del tramo reconocido':s.ms===0?'Adicional':s.actual?'Coincidencia estimada':'Sin pausa detectada'}</small></span><b class="num ${tone(s.actual-s.ms)}">${s.covered?delta(s.actual-s.ms):'—'}</b></summary><p class="num">Plan ${clock(s.ms)} · Detectado ${s.covered?clock(s.actual):'—'}</p><label>Motivo / recarga confirmada<textarea class="an-note" data-i="${i}" maxlength="300" rows="2" placeholder="Anotación manual">${esc(notes[i]||'')}</textarea></label>${button('position-'+Math.round(s.d),'Ver punto en el recorrido','small')}</details>`).join(''):'<p class="hint">Sin paradas previstas ni detectadas.</p>'}
    <p class="hint" role="status" id="an-note-status"></p>
    ${scenarioHtml()}`;
  }
  function calibrate(){
    const r=report,p=plan,rows=calRows(),sample=calibrationCandidate(r,p,{group,comparable}),saved=rows.some(x=>x.id===String(r.c.t0)&&x.key===keyOf(p.pace));
    const current=timeCalibration(rows,p.pace),next=sample&&!saved?timeCalibration([...rows,sample],p.pace):current;
    return `<p class="an-intro">Ajuste del tiempo de marcha del modelo. El plan histórico permanece intacto.</p><div class="an-results two">${metrics('Muestra válida',String(current.n))}${metrics('Factor actual',current.factor.toFixed(3))}</div>
      <p class="hint">Mínimo 3 salidas comparables. Mediana de hasta 5. Se excluyen trayectos parciales, huecos, grupo, condiciones no comparables y referencias reconstruidas. Para aprender se requiere una referencia v45 o posterior con previsión completa y salida real a menos de 30 min de la prevista.</p>
      ${current.accuracy?`<p class="hint">Desviación mediana histórica sin ajuste: <b class="num">${Math.round(current.accuracy.medianAbs*100)} %</b>. No es una validación de la predicción futura.</p>`:''}
      ${Object.entries(current.terrain).map(([k,f])=>`<p class="hint">${esc(k)} · factor específico <b class="num">${f.toFixed(3)}</b></p>`).join('')}
      <label class="check"><input type="checkbox" id="an-comparable" ${comparable?'checked':''}> Misma bici, ritmo y condiciones comparables</label><label class="check"><input type="checkbox" id="an-group" ${group?'checked':''}> Actividad en grupo</label>
      <p class="hint">${saved?'Ya registrada para calibración.':sample?'Factor simulado tras registrar: '+next.factor.toFixed(3):'No elegible o pendiente de confirmar la comparabilidad.'}</p>
      ${saved?button('undo','Retirar esta salida de la calibración','block'):sample?button('cal-save','Confirmar registro para calibrar','primary block'):''}`;
  }
  function render(){
    view='report';
    const r=report,p=plan;
    show(title('Analytics')+feedback+`<button class="linkbtn an-back" data-an="back">‹ Salidas</button><h2 class="an-title">${esc(p.name)}</h2><p class="an-meta">${date(r.at)} · ${esc(BIKE_PROFILES[p.pace.profile]?.label||p.pace.profile)} · ${mode(p)} · ${esc(origin(p))}</p>
      <details class="an-confidence"><summary><b>${pct(r.coverage)} reconocido · ${km(r.distance)} km</b><span>Detalles</span></summary><p class="hint">Referencia ${date(p.start)} · Versión ${p.id.slice(-6).toUpperCase()} · ${km(p.points.at(-1).d)} km · Tiempo total ${clock(p.total)}.</p>${r.warn.map(w=>'<p class="hint">'+esc(w)+'</p>').join('')}</details>
      <nav class="an-tabs" aria-label="Análisis">${tabs.map((t,i)=>`<button data-an="tab" data-i="${i}" aria-pressed="${tab===i}">${t}</button>`).join('')}</nav>
      <div id="an-panel">${[summary,segments,stops,calibrate][tab]()}</div>
      <details class="an-legacy"><summary>Gestionar informe</summary>${button('delete','Borrar informe','block')}</details>`);
  }
  function refreshPosition(){
    const q=n=>dialog.querySelector('#'+n);
    if(q('an-km'))q('an-km').textContent=km(position);
    if(q('an-position-detail'))q('an-position-detail').textContent=positionDetail();
    if(q('an-chart'))q('an-chart').innerHTML=chartHtml(plan,report,position);
    if(q('an-map'))q('an-map').innerHTML=mapHtml(plan,report,position);
    if(q('an-profile'))q('an-profile').innerHTML=profileHtml(plan,position);
  }
  dialog.addEventListener('input',e=>{if(e.target.id==='an-position'){position=+e.target.value;refreshPosition();}});
  dialog.addEventListener('change',async e=>{
    const t=e.target;if(t.id==='an-file'&&t.files[0]){const f=t.files[0],id=dialog.querySelector('#an-reference')?.value;t.value='';await importFile(f,id);}
    else if(t.id==='an-comparable'||t.id==='an-group'){if(t.id==='an-comparable')comparable=t.checked;else group=t.checked;dialog.querySelector('#an-panel').innerHTML=calibrate();dialog.querySelector('#'+t.id)?.focus();}
    else if(t.matches('.an-note')&&report){
      const id=report.id,i=t.dataset.i,value=t.value;
      noteWrites=noteWrites.then(async()=>{
        const saved=await db.get('reports',id);
        if(!saved)throw Error('Informe no disponible');
        const r={...saved,notes:{...saved.notes,[i]:value}};
        await db.put('reports',r);
        if(report?.id===id){
          report=r;
          const status=dialog.querySelector('#an-note-status');if(status)status.textContent='Anotación guardada.';
        }
      }).catch(()=>{if(report?.id===id)message('No se pudo guardar la anotación.',true);});
    }
  });
  dialog.addEventListener('click',async e=>{
    const b=e.target.closest('[data-an]');if(!b)return;
    const act=b.dataset.an;
    if(processing||refreshing)return;
    if(act==='refresh')return refresh();
    if(act==='import'){dialog.querySelector('#an-file')?.click();return;}
    if(act==='report')return selectReport(b.dataset.id);
    if(act==='back')return open(plan?.id||null);
    if(act==='tab'){tab=+b.dataset.i;render();dialog.querySelector('[data-an="tab"][data-i="'+tab+'"]')?.focus();return;}
    if(act==='position'||act.startsWith('position-')){position=Number(b.dataset.d??act.slice(9));tab=1;render();return;}
    if(act==='cal-save'){
      const sample=calibrationCandidate(report,plan,{comparable,group});if(!sample)return;
      const rows=calRows();if(!rows.some(x=>x.key===sample.key&&x.id===sample.id)){
        if(!writeCal([...rows,sample]))return notify('No se pudo guardar la calibración.',true);
        onCal();notify('Actividad registrada.');
      }render();
    }
    if(act==='undo'){
      if(!writeCal(calRows().filter(x=>!(x.id===String(report.c.t0)&&x.key===keyOf(plan.pace)))))return notify('No se pudo guardar.',true);
      onCal();notify('Salida retirada de la calibración.');render();
    }
    if(act==='delete'&&confirm('¿Borrar este informe? Las referencias y calibraciones ya aplicadas se conservan.')){
      try{await noteWrites;await db.remove('reports',report.id);homeRefresh();await open(plan?.id||null);}catch(e){notify(e.message,true);}
    }
  });
  return {open,history,savePlan,saveComparison,legacy,openReport:async id=>{active=true;await selectReport(id);}};
}
