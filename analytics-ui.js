import { menuHead, latestMenu, compactLearning, groupedHistory, rideProfile, referenceChoice } from './analytics-menu.js';
import { reminderCoverage } from './hydration-reminders.js';
import { contestIssue, learningHistory, learningProgress, motionState } from './analytics-learning.js';
import { activityStatus, activityReasons, progressPanel, contributionPanel } from './analytics-panel.js';
import { sameRide } from './analytics-duplicates.js';
import { precisionCalibration } from './precision-engine.js';
import { analyzeRide, calibrationReview, clock, delta, stopScenario } from './analytics.js';
import { reviewMtb, usableMtbRow } from './mtb-history.js';
import { mtbReplay } from './mtb-engine.js';
import { withMtbTrail } from './mtb-planner.js';
import * as db from './analytics-store.js';
import { parseRideFIT, parseRideGPX, timeCalibration, timeCalibrationKey as keyOf, terrainCalibrationKey, BIKE_PROFILES, STRATEGY_ENGINES } from './logic.js';
import { mountRideMap } from './analytics-map.js';
import { mountRideChart } from './analytics-chart.js';
import { button, chartHeader, compact, esc, kilojoules, previousRide, rideComparison, explorer, focusDetail, km, lastPoint, metrics, overview, partial, replayCaption, replayRows, routeBalance, segmentTables, signed, tone } from './analytics-report.js';

const date=t=>new Date(t).toLocaleString('es-ES',{dateStyle:'short',timeStyle:'short'});
const pct=n=>n<.99999&&n>=.995?'&gt;99 %':(n<.98&&n>.975?'&lt;98':(Math.round(n*1000)/10).toLocaleString('es-ES'))+' %';
const mode=p=>Object.hasOwn(STRATEGY_ENGINES,p.mode)?STRATEGY_ENGINES[p.mode]:STRATEGY_ENGINES.central;
const origin=p=>p.source==='reconstruido'?'Referencia reconstruida':p.raceId?'Race Display · TV'+p.raceId:p.source==='fit'?'FIT exportado':p.source==='gpx'?'GPX exportado':'Referencia guardada';
const tabs=['Balance','Tramos','Paradas','Calibrar','Nutrición'];
const icons=['panel','route','pin','clockmenu','clockmenu'];
const filePicker=id=>`<input type="file" id="${id}" accept=".fit,.gpx" hidden>`;
const feedback='<p id="an-feedback" class="an-feedback" role="status" hidden></p>';

export function createAnalyticsUI({dialog,toast,recentRoutes,recentPlan,currentStrategy,calRows,writeCal,onCal,onMtb,homeRefresh,onReportDelete,ic,version}){
  let plan=null,report=null,tab=0,position=0,group=false,comparable=false,seq=0;
  let homeOpen={import:false,history:false,learning:false};
  let active=false,processing=false,refreshing=false,view='list';
  let chart=null,map=null,selection=null,sorted=false,motion=true,work=false,previous=null;
  let noteWrites=Promise.resolve(),learning=null,profile=null,editing=null,replay=null,replayRoute=null;
  const readLearning=async()=>learningHistory(await db.all('plans'),await db.all('reports'),calRows());
  const action=(act,id,label,cls='')=>'<button type="button" class="tv-action '+cls+'" data-an="'+act+'" data-id="'+esc(id)+'">'+label+'</button>';
  const find=s=>dialog.querySelector(s);
  function destroyExplorer(){
    chart?.destroy();
    map?.destroy();
    chart=map=null;
  }
  function show(content,busy=false){
    active=true;
    destroyExplorer();
    dialog.innerHTML=`<div class="analytics-dlg tv-ui">
      <div class="an-bar"><div class="an-frame">
        <div class="an-logo"><img src="icons/mark.svg" alt=""><span>TACTIK<b>VELO</b></span><strong>Analytics</strong></div>
        <div class="an-actions"><span class="an-wide">${esc(version)}</span>
        <button type="button" class="iconbtn" data-an="refresh" aria-label="Actualizar ${view==='report'?'informe':'actividades'}" title="Refrescar" ${busy?'disabled':''}>${ic('refresh')}<span>Refrescar</span></button>
        <button class="iconbtn" type="button" data-act="close" aria-label="Cerrar Analytics" title="Cerrar Analytics">${ic('close')}</button></div>
      </div></div>
      <div class="an-frame an-body">${feedback}${content}</div>
    </div>`;
    if(!dialog.open)dialog.showModal();
    dialog.scrollTop=0;
  }
  function message(msg,err=false,id='an-feedback'){
    const el=find('#'+id);
    if(el){el.textContent=msg;el.hidden=!msg;el.classList.toggle('warn',err);}
    else if(msg)toast(msg,err);
  }
  function notify(msg,err=false){toast(msg,err);}
  function controlsBusy(busy){
    const root=find('.analytics-dlg');
    if(!root)return;
    for(const b of root.querySelectorAll('[data-an="refresh"],[data-an="import"],[data-an="complete"]'))b.disabled=busy||b.dataset.an==='import'&&!find('#an-reference')?.value;
  }
  dialog.addEventListener('close',()=>{
    if(dialog.open&&find('.analytics-dlg'))return;
    destroyExplorer();
    replay=replayRoute=null;
    active=false;
    seq++;
  });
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
  function reportList(reports,latestId){
    if(!reports.length)return '<p class="hint">Aquí aparecerá tu primera salida al comparar el archivo grabado con un plan.</p>';
    return reports.sort((a,b)=>b.at-a.at).map(r=>{
      const diff=r.moving+r.stopped+(r.navigation?.detourMs||0)-r.reference-r.plannedStop;
      const entry=learning.entries.get(r.id);
      return `<article class="an-activity tv-ui"><button type="button" class="an-list" data-an="report" data-id="${esc(r.id)}">
        <span>${r.id===latestId?'<span class="an-kicker">Última salida</span>':''}<b>${esc(r.routeName)}</b>
        <small>${date(r.at)} · ${km(r.distance)} km · ${pct(r.coverage)} reconocido</small><small>Ver análisis de la salida</small>
        ${Number.isFinite(r.work?.realKj)?`<small>${kilojoules(r.work.realKj)} ${r.work.missingMs?'medidos · señal parcial':'medidos'}</small>`:''}</span>
        <span><strong class="num ${tone(diff)}">${signed(diff)}</strong><small>${partial(r)?'Tramo común':'En meta'}</small></span>${ic('chevronright')}</button>
        <div class="an-activity-info">${activityStatus(entry)}<small>${esc(activityReasons(entry))}</small></div>
        <div class="an-activity-actions">${action('review',r.id,'Calibrar')}${action('edit',r.id,'Editar')}${action('delete',r.id,'Borrar','an-danger')}</div></article>`;
    }).join('');
  }
  function nutritionHistory(plans,reports){
    const modes={time:'Por tiempo',kj:'Por kJ',adaptive:'Adaptativa',off:'Horario del plan'};
    const map=new Map(plans.map(p=>[p.id,p.nutrition?.mode]));
    const lines=Object.entries(modes).map(([key,label])=>{
      const rows=reports.filter(r=>map.get(r.planId)===key&&['clear','crowded','missed'].includes(r.notes?.nutritionFeedback));
      if(!rows.length)return '';
      const count=v=>rows.filter(r=>r.notes.nutritionFeedback===v).length;
      return `<li><b>${label}</b> · ${rows.length} valoraciones · ${count('clear')} oportunos · ${count('crowded')} juntos · ${count('missed')} difíciles de ver</li>`;
    }).filter(Boolean);
    return lines.length?`<section class="an-card"><h3>Aprendizaje de los avisos</h3><ul>${lines.join('')}</ul><p class="hint">Valoraciones voluntarias de las salidas. Sirven para revisar los ajustes de los avisos; no cambian las cantidades ni los planes guardados.</p></section>`:'';
  }
  function routeButton(r,label){
    return `<button class="an-list" data-act="hub-open" data-module="analytics" data-id="${esc(r.id)}"><span><b>${esc(r.name)}</b><small>${label}</small></span>${ic('chevronright')}</button>`;
  }
  function importMenu(list,current,preselect){
    const linked=referenceChoice(list,current,preselect);
    const routes=recentRoutes(),here=routes.find(r=>current?.stage==='plan'&&current.id===r.id);
    const options=list.map(p=>{
      const saved=recentPlan?.(p.routeId),version=saved?.versions?.find(v=>v.plan?.strategyRevision?.analyticsId===p.id);
      const name=saved?.strategyRevision?.analyticsId===p.id?saved.strategyName:version?.name;
      const detail=[name,date(p.start),mode(p),clock(p.total),origin(p),p.id.slice(-6).toUpperCase()].filter(Boolean).join(' · ');
      return `<option value="${esc(p.id)}" data-name="${esc(p.name)}" data-detail="${esc(detail)}" ${linked===p?'selected':''}>${esc(p.name)} · ${esc(detail)}</option>`;
    }).join('');
    const fallback=!linked&&here?`<p class="hint">No se encuentra la copia confirmada. Puedes comparar con los ajustes actuales.</p>${routeButton(here,'Comparar en Planner')}`:'';
    const savedIds=new Set(list.map(p=>p.id));
    const legacy=routes.filter(r=>!savedIds.has(recentPlan?.(r.id)?.strategyRevision?.analyticsId)&&(!fallback||r!==here));
    return fallback+(list.length?`
      <label class="an-select">Estrategia de referencia<select id="an-reference">${linked?'':'<option value="" selected>Elige una estrategia</option>'}${options}</select></label>
      <p class="hint" id="an-chosen" aria-live="polite"></p>
      ${button('import',ic('up')+' <span></span>','primary block')}`:
      fallback?'':'<p class="hint">Crea una estrategia en Planner para guardar su horario de referencia.</p><button class="btn primary block" data-act="hub-new">Cargar ruta en Planner</button>')+
      filePicker('an-file')+'<p id="an-import-status" class="an-feedback" role="status" hidden></p>'+
      (legacy.length?`<details class="an-legacy"><summary>Rutas sin referencia guardada</summary><p class="hint">El plan se reconstruirá con los ajustes actuales.</p>${legacy.map(r=>routeButton(r,'Abrir en Planner')).join('')}</details>`:'');
  }
  function showReference(){
    const option=find('#an-reference')?.selectedOptions[0];
    if(!option)return;
    find('#an-chosen').textContent=option.dataset.detail||'Selecciona el plan con el que saliste.';
    const upload=find('[data-an="import"]');
    upload.disabled=processing||!option.value;
    upload.querySelector('span').textContent=option.value?'Comparar con '+option.dataset.name:'Comparar actividad';
  }
  async function open(preselect=null,{refresh=false}={}){
    view='list';
    replay=replayRoute=null;
    const token=++seq,previousOpen=refresh&&find('.an-legacy')?.open;
    const scroll=refresh?dialog.scrollTop:0;
    show('<p class="hint" role="status">Cargando salidas…</p>',true);
    try{
      const current=currentStrategy?.();
      await db.waitForPlan(preselect||current?.strategyRevision?.analyticsId);
      const [plans,reports]=await Promise.all([db.all('plans'),db.all('reports')]);
      learning=learningHistory(plans,reports,calRows());
      if(!learning.profiles.has(profile))profile=learning.profiles.keys().next().value;
      editing=null;
      if(token!==seq||!active)return;
      const list=plans.sort((a,b)=>b.createdAt-a.createdAt);
      const latest=reports.find(r=>r.id===learning.unique[0]?.id);
      const copies=reports.length-learning.unique.length;
      const copyBadge=copies?'<span class="tv-state is-warn">'+copies+' posible'+(copies===1?' copia':'s copias')+'</span>':'';
      show(`<div class="an-heading an-menu-intro"><div><span class="an-menu-kicker">Analytics</span><h2>Después de la salida</h2></div>
        <button class="tv-action is-navy" data-an="open-import">${ic('up')} Importar</button></div>
        <div id="an-edit-host"></div>
        <details class="an-menu-card tv-panel an-import-menu" id="an-import-menu" ${homeOpen.import?'open':''}><summary>${menuHead('','Importar actividad','FIT / GPX',ic('chevdn'))}</summary><div class="an-menu-inner">
          ${importMenu(list,current,preselect)}
        </div></details>
        <div class="an-menu-grid">
          <div>${latestMenu(plans.find(p=>p.id===latest?.planId),latest,ic,date)}</div>
          <div><details class="an-menu-card tv-panel" id="an-history-menu" ${homeOpen.history?'open':''}><summary>${menuHead('02','Salidas analizadas',copyBadge,ic('chevdn'))}<span class="an-menu-counts"><b>${reports.length}</b> informes · <b>${learning.unique.length}</b> salidas distintas</span><span class="an-menu-recent">${learning.unique.slice(0,2).map(r=>'<span><b>'+esc(r.routeName)+'</b><small>'+date(r.at)+'</small></span><span class="num">'+signed(r.moving+r.stopped+(r.navigation?.detourMs||0)-r.reference-r.plannedStop)+'</span>').join('')}</span></summary>
            <div class="an-menu-inner">${reports.length?groupedHistory(learning,reports,reportList):reportList([])}</div></details>
          <section class="an-menu-card tv-panel" id="an-learning-menu">
            <details id="an-learning-details" ${homeOpen.learning?'open':''}><summary>${menuHead('03','Calibración','',ic('chevdn'))}</summary>
              <div id="an-learning-home">${progressPanel(learning,profile,{overview:true})}</div></details>
            <div id="an-learning-compact">${compactLearning(learning,profile,ic)}</div>
          </section></div>
        </div>${nutritionHistory(plans,learning.unique)}`);
      for(const [key,selector] of [['import','#an-import-menu'],['history','#an-history-menu'],['learning','#an-learning-details']]){
        const d=find(selector);d.addEventListener('toggle',()=>{homeOpen[key]=d.open;});
      }
      showReference();
      if(previousOpen&&find('.an-legacy'))find('.an-legacy').open=true;
      if(refresh){message('Actividades actualizadas.');dialog.scrollTop=scroll;find('[data-an="refresh"]')?.focus({preventScroll:true});}
    }catch(e){
      if(token!==seq||!active)return;
      const current=currentStrategy?.(),here=recentRoutes().find(r=>current?.stage==='plan'&&current.id===r.id);
      show(`<p class="warn">No se pudo leer el historial de Analytics. Puedes comparar en Planner sin guardar el informe.</p>${here?routeButton(here,'Comparar en Planner'):''}`);
    }
  }
  async function legacy(p){
    if(await savePlan(p)){homeOpen.import=true;open(p.id);}
  }
  async function selectReport(id,{preserve=false,review=false}={}){
    const token=++seq,scroll=dialog.scrollTop;
    const openDetails=preserve?[...dialog.querySelectorAll('.an-confidence,.an-stop,.an-stop-scenario,.an-legacy,[data-engine-report]')].map(d=>d.open):[];
    try{
      await noteWrites;
      const r=await db.get('reports',id),p=r&&await db.get('plans',r.planId);
      const prior=r?.work?.coverage===1?previousRide(r,(await history()).filter(x=>!sameRide(r,x))):null;
      const state=await readLearning();
      const historical=p?.pace.profile==='mtb'&&!p.mtb&&!r.mtb&&p.source!=='reconstruido';
      const route=historical&&p.routeId?await db.get('routes',p.routeId):null;
      if(token!==seq||!active)return false;
      if(!r||!p)throw Error('No se encuentra la referencia del informe.');
      report=reviewMtb(r,p);plan=p;previous=prior;learning=state;
      replay=historical?mtbReplay(p,r,route):null;
      // Solo cuentan los senderos observados en el recorrido común.
      if(replay&&r.surfaceRows?.some(q=>q.cls==='sendero'&&q.distance>0))replay.trailPace=p.pace;
      replayRoute=replay?.trailPace?route:null;
      if(!preserve){tab=review?3:0;position=lastPoint(r);group=r.notes?.activityGroup==='yes';comparable=!!state.entries.get(r.id)?.saved||!!report.mtb?.approved;selection=null;sorted=false;motion=true;work=false;}
      else position=Math.max(0,Math.min(position,p.points.at(-1).d));
      render();
      if(preserve){
        [...dialog.querySelectorAll('.an-confidence,.an-stop,.an-stop-scenario,.an-legacy,[data-engine-report]')].forEach((d,i)=>d.open=!!openDetails[i]);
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
  async function importFile(file,id,complete=false){
    if(processing||refreshing)return;
    processing=true;controlsBusy(true);
    const token=seq;
    const status=complete?'an-feedback':'an-import-status';
    message('Analizando actividad…',false,status);
    try{
      if(file.size>64*1024*1024)throw Error('El archivo supera 64 MB.');
      const p=await db.get('plans',id);if(!p)throw Error('Selecciona primero la referencia.');
      const data=/\.fit$/i.test(file.name)?parseRideFIT(await file.arrayBuffer()):parseRideGPX(await file.text());
      if(token!==seq||!active)return;
      const route=p.routeId?await db.get('routes',p.routeId):null;
      const result=analyzeRide(p,data,{name:file.name.replace(/\.(fit|gpx)$/i,''),replayMtb:true,route});
      const old=await db.get('reports',result.id);
      if(token!==seq||!active)return;
      const supplement=!complete&&old?.planId===p.id&&db.canAddPower(old,result);
      const surfaces=db.canAddSurfaces(old,result),addMtb=db.canAddMtb(old,result),fromCalibration=complete&&tab===3;
      const addDynamics=db.canAddDynamics(old,result);
      if(complete){
        if(!old||old.id!==report.id||old.planId!==p.id)throw Error('Selecciona el archivo original de este informe.');
        await db.completeReport(result);
      }else if(supplement||surfaces||addMtb||addDynamics)await db.completeReport(result);
      else if(!old)await db.put('reports',result);
      if(token!==seq||!active)return;
      homeRefresh();
      if(await selectReport(result.id,{preserve:fromCalibration})){
        const status=surfaces?'Tramos revisados. Se conservan el informe y las notas.':complete||addDynamics?'Informe completado. Se han conservado los datos originales.':supplement?'Medición de potencia añadida. Se han conservado las notas y la referencia.':old?'Esta actividad ya estaba en Analytics. Se ha abierto su informe original.':'Actividad analizada y guardada.';
        message(status+(addDynamics?' Dinámica MTB de Garmin añadida.':'')+(addMtb?' Comparación MTB posterior añadida. Confirma los sectores fiables en Calibrar.':''));
      }
    }catch(e){
      if(token===seq&&active)message('No se ha podido analizar: '+e.message,true,status);
    }finally{processing=false;controlsBusy(false);}
  }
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
  function selectedRow(){
    if(!selection)return null;
    const {kind,index}=selection;
    if(kind==='split')return report.splits?.[index]||null;
    const row=report.sections[index];
    if(!row)return null;
    return {...row,start:row.firstD??row.start,end:row.lastD??row.end};
  }
  function focusPoint(d,split=null){
    if(!Number.isFinite(d))return;
    position=Math.max(0,Math.min(d,plan.points.at(-1).d));
    selection=split?{kind:'split',index:report.splits.indexOf(split)}:null;
    updateExplorer();
  }
  function updateExplorer(){
    const selected=selectedRow();
    const focus=find('.an-focus');
    if(!focus)return;
    const input=find('#an-position');
    if(input){input.value=String(position);find('#an-km').textContent=km(position);}
    focus.innerHTML=focusDetail(report,position,selected,tab,plan);
    for(const card of dialog.querySelectorAll('.an-highlight')){
      card.setAttribute('aria-pressed',String(selection?.kind==='split'&&+card.dataset.i===selection.index));
    }
    chart?.update(position,selected);
    map?.update(position,selected);
  }
  function mountChart(){
    chart?.destroy();
    chart=mountRideChart(find('#an-chart'),{plan,report,onSelect:focusPoint,position,selected:selectedRow(),work});
    chart.setMoving(work||motion);
  }
  function mountExplorer(){
    mountChart();
    map=mountRideMap(find('#an-map'),{plan,report,onSelect:focusPoint,position,selected:selectedRow()});
    updateExplorer();
  }
  function completePrompt(){
    return `<section class="an-card an-upgrade"><div><h3>Completar informe histórico</h3>
      <p class="hint">Vuelve a elegir el archivo original para añadir ${report.splits?'el trabajo en kJ':'parciales, tiempos de paso y trabajo en kJ'}. Se conservan el plan, el resultado y las notas.</p></div>
      ${button('complete','Elegir actividad original','small')}${filePicker('an-complete-file')}</section>`;
  }
  function nutritionReview(){
    const n=plan.nutrition;if(!n||!Array.isArray(n.meals)||!Array.isArray(n.drinks))return '';
    const label={kj:'Por kJ',time:'Por tiempo',adaptive:'Adaptativa',off:'Horario del plan'}[n.mode]||'Plan guardado';
    const covered=xs=>reminderCoverage(xs,report.ranges||[]);
    return `<section class="an-card"><h3>Estrategia nutricional · ${label}</h3><div class="an-results two">${metrics('Puntos de comida reconocidos',covered(n.meals)+'/'+n.meals.length)}${metrics('Puntos de bebida reconocidos',covered(n.drinks)+'/'+n.drinks.length)}</div><p class="hint">Coincidencia geográfica con el plan. El FIT permite comparar trabajo mecánico medido con el previsto; no acredita el consumo de comida o bebida ni el momento de una toma. Los avisos dinámicos pueden cambiar de punto. Registra aquí tus observaciones si quieres revisar la estrategia.</p><label>¿Cómo funcionaron los avisos?<select class="an-note" data-i="nutritionFeedback">${[['','Sin valorar'],['clear','Claros y oportunos'],['crowded','Demasiado juntos'],['missed','Difíciles de ver']].map(([value,text])=>`<option value="${value}" ${(report.notes?.nutritionFeedback||'')===value?'selected':''}>${text}</option>`).join('')}</select></label><label>Observaciones de las tomas y sensaciones<textarea class="an-note" data-i="nutrition" maxlength="300" rows="2">${esc(report.notes?.nutrition||'')}</textarea></label><p class="hint" role="status" id="an-note-status"></p></section>`;
  }
  function summary(){
    const issue=report.contest?contestIssue(learning.entries.get(report.id)):'';
    return '<section class="an-menu-card tv-panel">'+menuHead('','Perfil de la salida',pct(report.coverage)+' reconocido')+rideProfile(plan,report)+'</section>'+
      overview(report,ic,replay,mode(plan),issue)+routeBalance(report)+explorer(plan,report,tab,position,motion,work)+rideComparison(report,previous);
  }
  function nutrition(){return '<section class="an-card"><h3>Trabajo mecánico</h3><div class="an-results two">'+metrics('Previsto',kilojoules(report.work?.planKj))+metrics(report.work?.missingMs?'Medido parcial':'Medido',kilojoules(report.work?.realKj))+'</div><p class="hint">Trabajo mecánico registrado por el potenciómetro. Las tomas y recargas requieren confirmación del ciclista.</p></section>'+ (nutritionReview()||'<section class="an-card"><p class="hint">No hay una estrategia de tomas guardada para esta salida.</p></section>');}
  function segments(){return explorer(plan,report,tab,position,motion,work)+'<div id="an-segments">'+segmentTables(report,plan,sorted)+'</div>';}
  function stops(){
    const r=report,notes=r.notes||{},diff=r.stopped-r.plannedStop;
    const most=r.stopRows.filter(s=>s.covered&&s.actual>s.ms).sort((a,b)=>(b.actual-b.ms)-(a.actual-a.ms))[0];
    const list=r.stopRows.map((s,i)=>`<details class="an-stop">
      <summary><span><b>${esc(s.name)}</b><small>Km ${km(s.d)} · ${!s.covered?'Fuera del tramo reconocido':s.ms===0?'Adicional':s.actual?'Coincidencia estimada':'Sin pausa detectada'}</small></span>
      <b class="num ${s.covered?tone(s.actual-s.ms):''}">${s.covered?signed(s.actual-s.ms):'—'}</b></summary>
      <p class="num">Plan ${compact(s.ms)} · Detectado ${s.covered?compact(s.actual):'—'}</p>
      <label>Motivo o recarga confirmada<textarea class="an-note" data-i="${i}" maxlength="300" rows="2" placeholder="Anotación manual">${esc(notes[i]||'')}</textarea></label>
      ${button('position-'+s.d,'Ver punto en el recorrido','small')}</details>`).join('');
    return `<div class="an-pair">
      <section class="an-card"><h3>Paradas estimadas</h3>
      <div class="an-results two">${metrics('Previstas',clock(r.plannedStop))}${metrics('Detectadas',clock(r.stopped),'',tone(diff))}</div>
      <p class="hint">El GPS permite estimar la duración. Los avisos de comida y agua no acreditan ingestas. Puedes anotar el motivo y las recargas en cada parada después de la salida.</p>
      ${list||'<p class="hint">Sin paradas previstas ni detectadas.</p>'}
      <p class="hint" role="status" id="an-note-status"></p></section>
      <section class="an-card"><h3>Impacto en el tiempo</h3>
      <p class="an-impact num ${tone(diff)}">${signed(diff)}</p>
      <p>${tone(diff)?'Tiempo de parada '+(diff>0?'por encima':'por debajo')+' de lo previsto.':'Las pausas coinciden con el tiempo previsto.'}</p>
      ${most?`<p>La mayor diferencia fue de <b>${signed(most.actual-most.ms)}</b> en el km ${km(most.d)}.</p>${button('position-'+most.d,'Localizar parada','small')}`:''}
      ${r.unknown?`<p class="hint">${clock(r.unknown)} sin clasificar. Los huecos de señal quedan fuera de las paradas.</p>`:''}
      ${scenarioHtml()}</section></div>`;
  }

  function mtbConsent(r,needsFile=false){
    const m=r.mtb;
    if(!m)return plan.pace?.profile==='mtb'&&!plan.mtb?'<h3>Motor MTB</h3><p class="hint">El plan original no incluye previsión MTB. Selecciona la actividad original para comparar los sectores fiables con el cálculo MTB posterior, sin cambiar el plan.</p>'+(needsFile?'':button('complete','Preparar comparación MTB','block')):'';
    const usable=m.rows.filter(usableMtbRow),distance=usable.reduce((s,q)=>s+q.distance,0);
    const action=m.approved?button('mtb-remove','Retirar del aprendizaje MTB','block'):
      !learning.entries.get(r.id)?.canApprove?'<p class="hint">Faltan datos válidos o ya hay una copia registrada.</p>':
      comparable&&!group?button('mtb-approve','Usar datos fiables para MTB','block'):'';
    return `<h3>Motor MTB</h3>
      <p class="hint">${m.retrospective?'Comparación posterior · no sustituye el plan original. ':''}${m.approved?'Salida incluida. ':''}${distance?km(distance)+' km útiles · '+usable.map(q=>esc(q.label)).join(' · ')+'. ':'Sin sectores aptos para ajustar el terreno. '}${m.navEligible?'Navegación evaluada por separado.':'Navegación excluida.'}</p>
      ${action}<p class="hint">Solo ajusta la estimación MTB si mejora en pruebas con otras salidas.</p>`;
  }
  function calibrate(){
    const r=report,p=plan,rows=calRows(),entry=learning.entries.get(r.id),saved=entry.saved?entry.sample:null;
    const review=calibrationReview(r,p,{group,comparable});
    const {bySurface,reason,needsFile,distance,returned,rows:usable}=review,sample=entry.canSave?review.sample:null;
    const current=timeCalibration(rows,p.pace),next=sample&&!saved?timeCalibration([...rows,sample],p.pace):current;
    const validation=precisionCalibration(rows,keyOf(p.pace));
    const label={carretera:'Carretera',pista:'Pista',sendero:'Sendero'};
    const detail=bySurface?`
      <div class="an-results two">${metrics('En el resumen',km(r.distance)+' km')}${metrics('Para calibrar',needsFile?'—':km(distance)+' km')}</div>
      ${returned?`<p class="hint">${km(distance-returned)} km del tramo común y <b>${km(returned)} km recuperados del regreso</b> por un tramo anterior del plan.</p>`:''}
      ${usable.length?`<table class="precision-table"><thead><tr><th>Firme</th><th>Marcha</th><th>vs. base</th></tr></thead>
      <tbody>${usable.map(q=>`<tr><th scope="row">${label[q.cls]} · ${km(q.distance)} km</th><td class="num">${clock(q.real)}</td><td class="num">${signed(q.real-q.base)}</td></tr>`).join('')}</tbody></table>
      <p class="hint">Salidas guardadas por firme · ${usable.map(q=>label[q.cls]+' '+current.terrainCounts[q.cls]).join(' · ')}</p>`:''}
      <p class="hint">Las diferencias de hora, meteorología incompleta o referencia reconstruida no impiden aprovechar los tramos fiables. Solo se ajusta cada firme confirmado. Se excluyen paradas, desvíos y huecos del GPS. El factor general se mantiene.</p>
      <details class="an-legacy"><summary>¿Qué tramos cuentan?</summary><p class="hint">Por firme se suman al menos 2 km y 10 minutos previstos de marcha fiable. El tiempo real debe estar entre el 60 % y el 180 % de la previsión base. El ajuste se aplica a partir de tres salidas comparables en ese firme.</p></details>`:'';
    const state=saved?(saved.key===terrainCalibrationKey(p.pace)?'Tramos registrados por firme.':'Salida registrada para calibración.'):
      (entry.issues[0]||reason)||(bySurface?'El ajuste se activa con tres salidas por firme.':'Factor previsto tras registrar · '+next.factor.toFixed(3).replace('.',','));
    const progress=learningProgress(learning,entry.profile,{plan:entry.plan,report:entry.r});
    return `${contributionPanel(entry,progress)}<div class="an-pair"><section class="an-card"><h3>${bySurface?'Calibración por tramos':'Valorar esta salida'}</h3>
      ${detail}
      <label class="check"><input type="checkbox" id="an-comparable" ${comparable?'checked':''}> Misma bicicleta y esfuerzo comparable (no importa la hora exacta)</label><label class="check"><input type="checkbox" id="an-group" ${group?'checked':''}> Actividad en grupo</label>
      <p class="hint" role="status">${state}</p>
      ${saved?button('undo','Retirar esta salida de la calibración','block'):
        needsFile?button('complete','Elegir actividad original','block'):
        sample?button(bySurface?'terrain-save':'cal-save',bySurface?'Calibrar tramos fiables':'Confirmar registro para calibrar','primary block'):''}
      ${mtbConsent(r,needsFile&&!saved)}${filePicker('an-complete-file')}</section>
      <section class="an-card"><h3>Ajuste general de Planner</h3>
      <div class="an-results two">${metrics('Muestra válida',String(current.n),'Salidas completas')}${metrics('Factor actual',current.factor.toFixed(3).replace('.',','))}</div>
      <p class="hint">Desde la tercera salida casi completa se usa la mediana de hasta cinco. Cada motor limita el ajuste personal del tiempo de marcha a ±10 % de su base, incluidos los ajustes por firme. Las salidas parciales pueden aportar por firme o al motor MTB. La hora prevista no es un requisito. Se conservan el plan original, el FTP y los vatios objetivo.</p>
      ${current.accuracy?`<p class="hint">Desviación mediana histórica sin ajuste · <b class="num">${Math.round(current.accuracy.medianAbs*100)} %</b>.</p>`:''}
      ${Object.entries(current.terrain).map(([k,f])=>`<p class="hint">${label[k]} · factor con el ajuste general incluido <b class="num">${(current.factor*f).toFixed(3).replace('.',',')}</b></p>`).join('')}
      <details class="an-legacy"><summary>${p.pace?.profile==='mtb'?'Validación histórica del ajuste de tiempo':STRATEGY_ENGINES.precision+' · validación cronológica'}</summary>
      <p class="hint">El factor general usa salidas completas; cada firme utiliza sus muestras completas o parciales anteriores. Se conservan las referencias guardadas.</p>
      ${[['General',validation.global],...Object.entries(validation.terrain)].map(([k,v])=>`<p class="hint"><b>${label[k]||esc(k)}</b> · ${v.n} muestras · ${v.evaluated?`${v.evaluated} pruebas · error mediano frente a ausencia de ajuste ${Math.round(v.before*100)} % → ${Math.round(v.after*100)} % · ${v.validated?'mejora observada':'sin mejora'}`:'faltan muestras (mínimo 4)'}</p>`).join('')}</details>
      </section></div>${progressPanel(learning,entry.profile,{focus:{plan:entry.plan,report:entry.r}})}`;
  }
  function render(){
    view='report';
    const r=report,p=plan;
    const limited=partial(r);
    const subtitle=[date(r.at),BIKE_PROFILES[p.pace.profile]?.label||p.pace.profile,km(p.points.at(-1).d)+' km',['mtb','road','motion','astra'].includes(p.mode)?mode(p):'Plan '+mode(p).toLowerCase(),origin(p)].map(esc).join(' · ');
    show(`<div class="an-heading">
      <div><button class="an-back" type="button" data-an="back">‹ Salidas</button>
      <h2>${esc(r.routeName||p.name)}</h2><p>${subtitle}</p><small>${esc(r.notes?.comment||'')}</small></div>
      <details class="an-confidence">
        <summary>${ic(limited?'warn':'check')} ${pct(r.coverage)} reconocido ${ic('chevdn')}</summary>
        <p>${km(r.distance)} km comunes · Archivo ${clock(r.elapsed)}</p>
        <p>El porcentaje indica cuánto del trazado previsto coincide con el GPS. El firme se comprueba por separado.</p>
        <p>Plan de ${date(p.start)} · Versión ${esc(p.id.slice(-6).toUpperCase())} · ${clock(p.total)}</p>
        ${r.warn.map(w=>'<p>'+esc(w)+'</p>').join('')}</details>
    </div>
    <div id="an-edit-host"></div><div class="an-report-manage tv-ui">${action('edit',r.id,'Editar informe')}${action('delete',r.id,'Borrar informe','an-danger')}</div>
    <nav class="an-tabs" aria-label="Análisis">${tabs.map((t,i)=>`<button type="button" data-an="tab" data-i="${i}" aria-pressed="${tab===i}">${ic(icons[i])}${t}</button>`).join('')}</nav>
    <div id="an-panel">${[summary,segments,stops,calibrate,nutrition][tab]()}</div>
    ${(!r.splits||!r.work)&&tab<2?completePrompt():''}
    `);
    if(tab<2)mountExplorer();
  }
  function changeTab(next){
    tab=next;
    render();
    find('[data-an="tab"][data-i="'+tab+'"]')?.focus({preventScroll:true});
  }
  function revealExplorer(){
    const el=find('.an-explorer');
    if(el && (window.innerWidth<900||el.getBoundingClientRect().top<0||el.getBoundingClientRect().bottom>window.innerHeight))
      el.scrollIntoView({block:'start'});
  }
  function simulateTrail(select){
    if(!replay?.trailPace)return;
    const pace=withMtbTrail(plan.pace,select.value);
    const next=mtbReplay({...plan,pace},report,replayRoute);
    if(!next){
      select.value=replay.trailPace.mtbTrail||'auto';
      return notify('No se pudo simular esta dificultad.',true);
    }
    // Conserva el mapa, el cursor y el foco del selector.
    replay={...next,trailPace:pace};
    find('[data-mtb-report] summary .planner-note').textContent=replayCaption(replay);
    find('[data-mtb-replay]').innerHTML=replayRows(report,replay);
  }
  dialog.addEventListener('input',e=>{if(e.target.id==='an-position')focusPoint(+e.target.value);});
  dialog.addEventListener('change',async e=>{
    const t=e.target;if(t.id==='an-profile'){profile=t.value;find('#an-learning-home').innerHTML=progressPanel(learning,profile,{overview:true});find('#an-learning-compact').innerHTML=compactLearning(learning,profile,ic);find('#an-profile')?.focus();return;}
    if(t.id==='an-reference'){showReference();return;}
    if(t.id==='an-file'&&t.files[0]){const f=t.files[0],id=dialog.querySelector('#an-reference')?.value;t.value='';await importFile(f,id);}
    else if(t.matches('[data-mtb-report] select[name="mtbTrail"]'))simulateTrail(t);
    else if(t.id==='an-complete-file'&&t.files[0]){const f=t.files[0];t.value='';await importFile(f,plan.id,true);}
    else if(t.id==='an-comparable'||t.id==='an-group'){
      if(t.id==='an-comparable')comparable=t.checked;
      else {
        const id=report.id,checked=t.checked;
        processing=true;group=checked;
        dialog.querySelector('#an-panel').innerHTML=calibrate();
        find('#an-group').disabled=true;
        try{
          await noteWrites;
          const state=await readLearning(),entry=state.entries.get(id);
          const copies=[...state.entries.values()].filter(x=>x.primary.id===entry.primary.id);
          const samples=copies.filter(x=>x.saved).map(x=>x.sample);
          if(checked&&samples.length){
            if(!writeCal(calRows().filter(x=>!samples.some(s=>s.key===x.key&&s.id===x.id))))throw Error('No se pudo retirar la muestra individual.');
            onCal();
          }
          for(const copy of copies)await db.setReportNote(copy.r.id,'activityGroup',checked?'yes':'no');
          learning=await readLearning();
          report=reviewMtb(await db.get('reports',id),plan);group=checked;
          await onMtb?.();homeRefresh();
        }catch(e){group=report.notes?.activityGroup==='yes';notify(e.message,true);}
        finally{processing=false;}
      }
      dialog.querySelector('#an-panel').innerHTML=calibrate();dialog.querySelector('#'+t.id)?.focus();
    }
    else if(t.matches('.an-note')&&report){
      const id=report.id,i=t.dataset.i,value=t.value;
      noteWrites=noteWrites.then(async()=>{
        const r=await db.setReportNote(id,i,value);
        if(report?.id===id){
          report=reviewMtb(r,plan);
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
    if(act==='open-import'){const d=find('#an-import-menu');d.open=true;d.scrollIntoView({block:'nearest'});find('#an-reference')?.focus({preventScroll:true});return;}
    if(act==='latest'||act==='latest-split'){
      if(await selectReport(b.dataset.id)&&act==='latest-split'){
        tab=1;selection={kind:'split',index:+b.dataset.i};position=selectedRow().end;render();revealExplorer();
      }
      return;
    }
    if(act==='import'){dialog.querySelector('#an-file')?.click();return;}
    if(act==='report'||act==='review'||act==='pending-review')return selectReport(b.dataset.id,{review:act!=='report'});
    if(act==='edit')return editReport(b.dataset.id);
    if(act==='cancel-edit'){editing=null;find('#an-edit-host').innerHTML='';return;}
    if(act==='save-edit')return saveEdit();
    if(act==='delete')return deleteReport(b.dataset.id);
    if(act==='back')return open(plan?.id||null);
    if(act==='tab')return changeTab(+b.dataset.i);
    if(act==='complete'){find('#an-complete-file')?.click();return;}
    if(act==='segments'||act==='summary')return changeTab(act==='segments'?1:0);
    if(act==='work'){
      work=!work;
      find('.an-chart-head').innerHTML=chartHeader(report,motion,work);
      mountChart();
      find('[data-an="work"]').focus({preventScroll:true});
      return;
    }
    if(act==='motion'){
      motion=!motion;
      chart?.setMoving(motion);
      b.setAttribute('aria-pressed',String(motion));
      return;
    }
    if(act==='finish'){focusPoint(lastPoint(report));return;}
    if(act==='sort'){
      sorted=!sorted;
      find('#an-segments').innerHTML=segmentTables(report,plan,sorted);
      find('[data-an="sort"]').focus({preventScroll:true});
      return;
    }
    if(act==='split'||act==='climb'){
      selection={kind:act,index:+b.dataset.i};
      position=selectedRow().end;
      updateExplorer();
      revealExplorer();
      return;
    }
    if(act==='surface'||act.startsWith('position-')){
      selection=null;
      position=act==='surface'?report.surfaceRows[+b.dataset.i].firstD:Number(act.slice(9));
      if(tab>1)changeTab(0);else updateExplorer();
      revealExplorer();
      return;
    }
    if(act==='mtb-review')return changeTab(3);
    if(act==='mtb-approve'||act==='mtb-remove'){
      const enable=act==='mtb-approve',id=report.id;
      if(enable&&(!comparable||group||!report.mtb?.eligible))return;
      processing=true;
      try{
        await noteWrites;
        const fresh=await readLearning();
        if(enable&&!fresh.entries.get(id)?.canApprove)return notify('Esta salida ya tiene una copia registrada o no es comparable.',true);
        const saved=await db.setMtbApproval(id,enable);
        learning=await readLearning();
        await onMtb?.();
        if(active&&report?.id===id){
          report=saved;render();
          find(enable?'[data-an="mtb-remove"]':'[data-an="mtb-approve"]')?.focus({preventScroll:true});
          notify(enable?'Salida incluida en la prueba MTB.':'Salida retirada de la prueba MTB.');
        }
      }catch{notify('No se pudo actualizar el aprendizaje MTB.',true);}
      finally{processing=false;}
      return;
    }
    if(act==='undo'){
      const entry=learning.entries.get(report.id);
      if(!entry?.saved)return;
      if(!writeCal(calRows().filter(x=>!(x.id===entry.sample.id&&x.key===entry.sample.key))))return notify('No se pudo guardar.',true);
      processing=true;
      try{
        learning=await readLearning();onCal();notify('Salida retirada de la calibración.');render();
        find('[data-an="terrain-save"],[data-an="cal-save"],#an-comparable')?.focus({preventScroll:true});
      }catch(e){notify(e.message,true);}finally{processing=false;}
      return;
    }
    if(act==='cal-save'||act==='terrain-save'){
      processing=true;
      try{
        const fresh=await readLearning(),entry=fresh.entries.get(report.id);
        const review=calibrationReview(report,plan,{comparable,group});
        const sample=entry?.canSave&&review.bySurface===(act==='terrain-save')?review.sample:null;
        if(!sample)return notify('Revisa el estado de esta salida.',true);
        if(!writeCal([...calRows(),sample]))return notify('No se pudo guardar la calibración.',true);
        learning=await readLearning();onCal();notify(review.bySurface?'Tramos registrados por firme.':'Actividad registrada.');render();
        find('[data-an="undo"]')?.focus({preventScroll:true});
      }catch(e){notify(e.message,true);}finally{processing=false;}
    }
  });
  function editReport(id){
    const entry=learning?.entries.get(id);if(!entry)return;
    editing=id;
    find('#an-edit-host').innerHTML='<section class="an-card tv-ui"><h3>Editar informe</h3><label>Nombre de la salida<input id="an-title" maxlength="160" value="'+esc(entry.r.routeName)+'"></label><label>Observaciones<textarea id="an-comment" maxlength="1000" rows="3">'+esc(entry.r.notes?.comment||'')+'</textarea></label><div class="an-report-manage">'+action('save-edit',id,'Guardar','is-primary')+action('cancel-edit',id,'Cancelar')+'</div><p class="hint">Se conservan los datos originales y la estrategia de referencia.</p></section>';
    find('#an-title').focus();
  }
  async function saveEdit(){
    if(!editing)return;
    const id=editing,name=find('#an-title').value.trim(),comment=find('#an-comment').value;
    if(!name)return notify('Introduce un nombre.',true);
    processing=true;
    try{
      await noteWrites;await db.editReport(id,name,comment);
      homeRefresh();
      if(view==='report')await selectReport(id,{preserve:true});
      else await open(find('#an-reference')?.value);
      notify('Informe actualizado.');
    }catch(e){notify(e.message,true);}finally{processing=false;}
  }
  async function deleteReport(id){
    const state=await readLearning(),entry=state.entries.get(id);if(!entry)return;
    const removes=entry.linked;
    const timeNotice=entry.plan?.pace?.profile==='mtb'?
      ' También se retirará su muestra de tiempo'+(motionState(entry)==='in'?' y su aportación al motor Opus 5.6':'')+'.':
      ' También se retirará su muestra de tiempo y de los motores GPT-6.3 Astra y Opus 5.6.';
    const detail=removes?(entry.sample.key.startsWith('terrain:')?' También se retirarán sus muestras por firme.':timeNotice):entry.saved?' La muestra antigua compartida se conserva. Puedes retirarla desde Calibrar.':'';
    if(!confirm('¿Borrar el informe «'+entry.r.routeName+'»? Se conservarán la ruta y la referencia original.'+detail+(entry.r.mtb?.approved?' Se retirarán sus datos MTB.':'')))return;
    processing=true;
    try{
      await noteWrites;
      const previous=calRows();
      if(removes&&!writeCal(previous.filter(x=>!(x.key===entry.sample.key&&x.id===entry.sample.id))))throw Error('No se pudo retirar la muestra.');
      try{await db.remove('reports',id);}catch(e){if(removes)writeCal(previous);throw e;}
      if(removes)onCal();
      onReportDelete?.(entry.r,entry.plan);
      await onMtb?.();homeRefresh();await open(plan?.id||find('#an-reference')?.value||null);
      notify('Informe borrado.');
    }catch(e){notify(e.message,true);}finally{processing=false;}
  }
  return {open,history,savePlan,saveComparison,legacy,openReport:async id=>{active=true;await selectReport(id);}};
}
