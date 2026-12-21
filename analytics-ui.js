import { analyzeRide, calibrationCandidate, clock, delta, stopScenario } from './analytics.js';
import * as db from './analytics-store.js';
import { parseRideFIT, parseRideGPX, timeCalibration, timeCalibrationKey as keyOf, BIKE_PROFILES } from './logic.js';
import { mountRideMap } from './analytics-map.js';
import { mountRideChart } from './analytics-chart.js';
import { button, compact, esc, explorer, focusDetail, km, lastPoint, metrics, overview, partial, segmentTables, signed, tone } from './analytics-report.js';

const date=t=>new Date(t).toLocaleString('es-ES',{dateStyle:'short',timeStyle:'short'});
const pct=n=>n<.99999&&n>=.995?'&gt;99 %':Math.round(n*100)+' %';
const mode=p=>p.mode==='slow'?'Conservador':'Central';
const origin=p=>p.source==='reconstruido'?'Referencia reconstruida':p.raceId?'Race Display · TV'+p.raceId:p.source==='fit'?'FIT exportado':p.source==='gpx'?'GPX exportado':'Referencia guardada';
const tabs=['Resumen','Tramos','Paradas','Calibrar'];
const icons=['panel','route','pin','clockmenu'];
const filePicker=id=>`<input type="file" id="${id}" accept=".fit,.gpx" hidden>`;
const feedback='<p id="an-feedback" class="an-feedback" role="status" hidden></p>';

export function createAnalyticsUI({dialog,toast,recentRoutes,calRows,writeCal,onCal,homeRefresh,ic,version}){
  let plan=null,report=null,tab=0,position=0,group=false,comparable=false,seq=0;
  let active=false,processing=false,refreshing=false,view='list';
  let chart=null,map=null,selection=null,sorted=false,motion=true;
  let noteWrites=Promise.resolve();
  const find=s=>dialog.querySelector(s);
  function destroyExplorer(){
    chart?.destroy();
    map?.destroy();
    chart=map=null;
  }
  function show(content,busy=false){
    active=true;
    destroyExplorer();
    dialog.innerHTML=`<div class="analytics-dlg">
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
    for(const b of root.querySelectorAll('[data-an="refresh"],[data-an="import"],[data-an="complete"]'))b.disabled=busy;
  }
  dialog.addEventListener('close',()=>{
    if(dialog.open&&find('.analytics-dlg'))return;
    destroyExplorer();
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
  function reportList(reports){
    if(!reports.length)return '<p class="hint">Aquí aparecerá tu primera salida al comparar el archivo grabado con un plan.</p>';
    return reports.sort((a,b)=>b.at-a.at).map((r,i)=>{
      const diff=r.moving+r.stopped-r.reference-r.plannedStop;
      return `<button type="button" class="an-list" data-an="report" data-id="${esc(r.id)}">
        <span>${i===0?'<span class="an-kicker">Última salida</span>':''}<b>${esc(r.routeName)}</b>
        <small>${date(r.at)} · ${km(r.distance)} km · ${pct(r.coverage)} reconocido</small></span>
        <span><strong class="num ${tone(diff)}">${signed(diff)}</strong><small>${partial(r)?'Tramo común':'En meta'}</small></span>${ic('chevronright')}</button>`;
    }).join('');
  }
  async function open(preselect=null,{refresh=false}={}){
    view='list';
    const token=++seq,previousOpen=refresh&&find('.an-legacy')?.open;
    const scroll=refresh?dialog.scrollTop:0;
    show('<p class="hint" role="status">Cargando salidas…</p>',true);
    try{
      const [plans,reports]=await Promise.all([db.all('plans'),db.all('reports')]);
      if(token!==seq||!active)return;
      const list=plans.sort((a,b)=>b.createdAt-a.createdAt);
      show(`<div class="an-heading"><div><h2>Después de la salida</h2><p>Compara la actividad grabada con su estrategia original.</p></div></div>
        <div class="an-pair an-home">
        <section class="an-card"><h3>Importar actividad</h3>${list.length?`
          <label class="an-select">Plan de referencia<select id="an-reference">${list.map(p=>`<option value="${esc(p.id)}" ${p.id===preselect?'selected':''}>${esc(p.name)} · ${date(p.start)} · ${mode(p)} · ${esc(origin(p))} · ${clock(p.total)} · ${esc(p.id.slice(-6).toUpperCase())}</option>`).join('')}</select></label>
          <p class="hint">Comprueba la fecha y el sentido del plan. Elige el FIT grabado en ruta o un GPX con horas.</p>
          ${button('import',ic('up')+' Importar actividad FIT / GPX','primary block')}`:
          '<p class="hint">Guarda una referencia en Planner o exporta un FIT con horario para poder comparar tu salida.</p><button class="btn primary block" data-act="hub-new">Cargar ruta en Planner</button>'}
          ${filePicker('an-file')}<p id="an-import-status" class="an-feedback" role="status" hidden></p>
          <details class="an-legacy"><summary>Rutas antiguas sin referencia guardada</summary><p class="hint">El plan se reconstruirá con los ajustes actuales. Esta comparación queda fuera de la calibración.</p>${recentRoutes().map(r=>`<button class="an-list" data-act="hub-open" data-module="analytics" data-id="${esc(r.id)}"><span><b>${esc(r.name)}</b><small>Abrir en Planner</small></span>${ic('chevronright')}</button>`).join('')||'<p class="hint">No hay rutas recientes.</p>'}</details>
        </section>
        <section class="an-card"><h3>Salidas analizadas</h3>${reportList(reports)}</section>
        </div>`);
      if(previousOpen)find('.an-legacy').open=true;
      if(refresh){message('Actividades actualizadas.');dialog.scrollTop=scroll;find('[data-an="refresh"]')?.focus({preventScroll:true});}
    }catch(e){if(token===seq&&active)show(`<p class="warn">${esc(e.message||'Almacenamiento no disponible')}</p>`);}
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
      if(!preserve){tab=0;position=lastPoint(r);group=false;comparable=false;selection=null;sorted=false;motion=true;}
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
      const result=analyzeRide(p,data,{name:file.name.replace(/\.(fit|gpx)$/i,'')});
      const old=await db.get('reports',result.id);
      if(token!==seq||!active)return;
      if(complete){
        if(!old||old.id!==report.id||old.planId!==p.id)throw Error('Selecciona el archivo original de este informe.');
        await db.completeReport(result);
      }else if(!old)await db.put('reports',result);
      if(token!==seq||!active)return;
      homeRefresh();
      if(await selectReport(result.id))message(complete?'Informe completado. Se han conservado los datos originales.':old?'Esta actividad ya estaba en Analytics. Se ha abierto su informe original.':'Actividad analizada y guardada.');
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
  function mountExplorer(){
    const selected=selectedRow();
    const opts={plan,report,onSelect:focusPoint,position,selected};
    chart=mountRideChart(find('#an-chart'),opts);
    chart.setMoving(motion);
    map=mountRideMap(find('#an-map'),opts);
    updateExplorer();
  }
  function completePrompt(){
    return `<section class="an-card an-upgrade"><div><h3>Completar informe histórico</h3>
      <p class="hint">Vuelve a elegir el archivo original para añadir parciales y tiempos de paso. Se conservan el plan, el resultado y las notas.</p></div>
      ${button('complete','Elegir actividad original','small')}${filePicker('an-complete-file')}</section>`;
  }
  function summary(){return overview(report,ic)+explorer(plan,report,tab,position,motion);}
  function segments(){return explorer(plan,report,tab,position,motion)+'<div id="an-segments">'+segmentTables(report,plan,sorted)+'</div>';}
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
      <p class="hint">El GPS permite estimar la duración. Puedes anotar el motivo y las recargas en cada parada.</p>
      ${list||'<p class="hint">Sin paradas previstas ni detectadas.</p>'}
      <p class="hint" role="status" id="an-note-status"></p></section>
      <section class="an-card"><h3>Impacto en el tiempo</h3>
      <p class="an-impact num ${tone(diff)}">${signed(diff)}</p>
      <p>${tone(diff)?'Tiempo de parada '+(diff>0?'por encima':'por debajo')+' de lo previsto.':'Las pausas coinciden con el tiempo previsto.'}</p>
      ${most?`<p>La mayor diferencia fue de <b>${signed(most.actual-most.ms)}</b> en el km ${km(most.d)}.</p>${button('position-'+most.d,'Localizar parada','small')}`:''}
      ${r.unknown?`<p class="hint">${clock(r.unknown)} sin clasificar. Los huecos de señal quedan fuera de las paradas.</p>`:''}
      ${scenarioHtml()}</section></div>`;
  }

  function calibrationReason(r,p,sample,saved){
    if(saved)return 'Ya registrada para calibración.';
    if(p.source==='reconstruido')return 'La referencia se reconstruyó después de la salida.';
    if(r.unknown>0||r.coverage<.98||r.offFrac>.1)return 'El recorrido tiene huecos o tramos sin reconocer.';
    if(p.calibrationModel!==4)return 'Falta una referencia compatible con previsión meteorológica completa.';
    if(p.head>15)return 'El viento de cara supera el límite del modelo.';
    if(!Number.isFinite(p.start)||Math.abs(r.c.t0-p.start)>1800000)return 'La salida difiere en más de 30 minutos de la hora prevista.';
    if(group)return 'Las actividades en grupo se excluyen del ajuste individual.';
    if(!comparable)return 'Confirma si las condiciones son comparables.';
    if(!sample)return 'El resultado queda fuera de los límites válidos de calibración.';
    return '';
  }
  function calibrate(){
    const r=report,p=plan,rows=calRows(),sample=calibrationCandidate(r,p,{group,comparable}),saved=rows.some(x=>x.id===String(r.c.t0)&&x.key===keyOf(p.pace));
    const current=timeCalibration(rows,p.pace),next=sample&&!saved?timeCalibration([...rows,sample],p.pace):current;
    const reason=calibrationReason(r,p,sample,saved);
    return `<div class="an-pair"><section class="an-card"><h3>Ajustar el tiempo en Planner</h3>
      <p>El ajuste afecta a la estimación en marcha de próximas rutas. Se conservan el plan original, el FTP y los vatios objetivo.</p><div class="an-results two">${metrics('Muestra válida',String(current.n))}${metrics('Factor actual',current.factor.toFixed(3))}</div>
      <p class="hint">Se aplica la mediana de hasta cinco salidas a partir de la tercera comparable. Se requiere al menos un 98 % reconocido, sin huecos, con previsión completa y una diferencia de hasta 30 minutos respecto a la hora de salida.</p>
      ${current.accuracy?`<p class="hint">Desviación mediana histórica sin ajuste: <b class="num">${Math.round(current.accuracy.medianAbs*100)} %</b>. No es una validación de la predicción futura.</p>`:''}
      ${Object.entries(current.terrain).map(([k,f])=>`<p class="hint">${esc(k)} · factor específico <b class="num">${f.toFixed(3)}</b></p>`).join('')}
      </section><section class="an-card"><h3>Valorar esta salida</h3>
      <label class="check"><input type="checkbox" id="an-comparable" ${comparable?'checked':''}> Misma bici, ritmo y condiciones comparables</label><label class="check"><input type="checkbox" id="an-group" ${group?'checked':''}> Actividad en grupo</label>
      <p class="hint">${reason||'Factor previsto tras registrar · '+next.factor.toFixed(3)}</p>
      ${saved?button('undo','Retirar esta salida de la calibración','block'):sample?button('cal-save','Confirmar registro para calibrar','primary block'):''}</section></div>`;
  }
  function render(){
    view='report';
    const r=report,p=plan;
    const limited=partial(r);
    const subtitle=[date(r.at),BIKE_PROFILES[p.pace.profile]?.label||p.pace.profile,km(p.points.at(-1).d)+' km','Plan '+mode(p).toLowerCase(),origin(p)].map(esc).join(' · ');
    show(`<div class="an-heading">
      <div><button class="an-back" type="button" data-an="back">‹ Salidas</button>
      <h2>${esc(p.name)}</h2><p>${subtitle}</p></div>
      <details class="an-confidence">
        <summary>${ic(limited?'warn':'check')} ${pct(r.coverage)} reconocido ${ic('chevdn')}</summary>
        <p>${km(r.distance)} km comunes · Archivo ${clock(r.elapsed)}</p>
        <p>Plan de ${date(p.start)} · Versión ${esc(p.id.slice(-6).toUpperCase())} · ${clock(p.total)}</p>
        ${r.warn.map(w=>'<p>'+esc(w)+'</p>').join('')}</details>
    </div>
    <nav class="an-tabs" aria-label="Análisis">${tabs.map((t,i)=>`<button type="button" data-an="tab" data-i="${i}" aria-pressed="${tab===i}">${ic(icons[i])}${t}</button>`).join('')}</nav>
    <div id="an-panel">${[summary,segments,stops,calibrate][tab]()}</div>
    ${!r.splits&&tab<2?completePrompt():''}
    <details class="an-legacy an-manage"><summary>Gestionar informe</summary>${button('delete','Borrar informe','danger small')}</details>`);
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
  dialog.addEventListener('input',e=>{if(e.target.id==='an-position')focusPoint(+e.target.value);});
  dialog.addEventListener('change',async e=>{
    const t=e.target;if(t.id==='an-file'&&t.files[0]){const f=t.files[0],id=dialog.querySelector('#an-reference')?.value;t.value='';await importFile(f,id);}
    else if(t.id==='an-complete-file'&&t.files[0]){const f=t.files[0];t.value='';await importFile(f,plan.id,true);}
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
    if(act==='tab')return changeTab(+b.dataset.i);
    if(act==='complete'){find('#an-complete-file')?.click();return;}
    if(act==='segments'||act==='summary')return changeTab(act==='segments'?1:0);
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
