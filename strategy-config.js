// Opciones por ruta. Un servicio sin respuesta no es un dato confirmado.
import {estimationConfidence, pointAt, paceWatts, INTENTS, BIKE_PROFILES, isWater, weatherStats, FOREST_WIND} from './logic.js';
import {aromeShare} from './wind-arome.js';
import {cadenceText, mealModes, strategyFor} from './work-settings.js';
import {mtbTrailKey} from './mtb-history.js';
const terrain = {carretera:'Asfalto', pista:'Pista', sendero:'Sendero'};
const labels = {surface:'Firme · OpenStreetMap', weather:'Previsión · Open-Meteo', water:'Fuentes · OpenStreetMap', services:'Servicios · OpenStreetMap'};
const fmt = (n,decimals=1) => n.toLocaleString('es-ES',{maximumFractionDigits:decimals});
const distance = m => m<1000?Math.round(m)+' m':fmt(m/1000)+' km';
const esc = s => String(s ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pct = n => (n>0&&n<.005?'<1':n>.995&&n<1?'>99':Math.round(n*100))+' %';
const checked = b => b?' checked':'';
export function preferences(value) {
  const out={};
  for(const key of Object.keys(labels))out[key]=value?.[key]!==false;
  out.ground=Object.hasOwn(terrain,value?.ground)?value.ground:'auto';
  return out;
}

// Recortar al tramo elegido. No contar solapes dos veces ni atribuir a OSM
// los kilómetros que completa el ciclista.
export function surfaceInfo(segs, total, ground='auto'){
  const intervals=[], gaps=[];
  let at=0, metres=0;
  const gap = (d0,d1)=>{
    if(d1<=d0)return;
    const cls=Object.hasOwn(terrain,ground)?ground:'';
    intervals.push({d0,d1,cls});gaps.push({d0,d1});
  };
  for(const part of (segs||[]).filter(g=>g&&Object.hasOwn(terrain,g.cls)&&Number.isFinite(g.d0)&&Number.isFinite(g.d1)).sort((a,b)=>a.d0-b.d0)){
    const d0=Math.max(at,part.d0),d1=Math.min(total,part.d1);
    if(d1<=d0)continue;
    gap(at,d0);intervals.push({d0,d1,cls:part.cls});at=d1;metres+=d1-d0;
  }
  gap(at,total);
  return {intervals,gaps,coverage:total>0?Math.min(1,metres/total):0,missing:Math.max(0,total-metres)};
}
const state = (enabled,loading,have,partial=false) => !enabled?'off':loading?'loading':!have?'missing':partial?'partial':'ok';
const states={ok:'Disponible',partial:'Parcial',loading:'Buscando',off:'Desactivado',missing:'Sin datos',unused:'No se usa'};
export const detailField=engine=>engine==='mtb'?'quality':['road','motion','mtb2','astra'].includes(engine)?'detail':'';
export const demNames={ign5:'IGN LiDAR, malla de 5 m',ign:'IGN, malla de 25 m',om:'Open-Meteo, malla de 90 m'};

/** Altitud descargada. Si se usa la del archivo, no cuenta como dato pendiente. */
function terrainRow(S){
  const sampling=S.demFrom==='ign5'&&S.astraTerrain
    ? (S.astraProfile?' · Astra MTB usa el perfil cada 5 m':' · Cotas en los puntos del archivo. Actualiza el terreno para buscar el perfil fino.'):'';
  const from=(demNames[S.demFrom]||'Modelo del terreno')+sampling;
  if(S.demLoading)return ['Consultando IGN y Open-Meteo','loading'];
  if(S.eleSrc==='dem')return S.dem?[from+(S.demErr?' · No se ha podido actualizar':''),'ok']:[S.demErr||'Pendiente de consulta','missing'];
  if(S.demErr)return [S.demErr+' Se usa la altitud del archivo.','missing'];
  return [S.dem?from+' descargado. Se usa la altitud del archivo.':'Se usa la altitud del archivo.','unused'];
}
/** Estado de las pistas o dificultad de los senderos según el motor. */
function detailRow(S,prefs,engine){
  const field=detailField(engine);
  if(!field)return ['Este motor no usa el detalle del firme.','unused'];
  if(!prefs.surface)return ['No se consulta el firme.','off'];
  if(engine==='mtb'&&mtbTrailKey(S.pace))return ['Has elegido la dificultad a mano.','unused'];
  if(S.sLoading)return ['Consulta en curso','loading'];
  const mtb=field==='quality',have=S.surf?.[field];
  if(!Array.isArray(have)||!S.surf.segs?.some(g=>!g.miss))return ['Sin detalle descargado. El motor usa el tipo de firme.','missing'];
  if(S.surf.lite?.length)return [mtb?'El mapa de respaldo no trae la dificultad de los senderos.':'Mapa de respaldo. Falta parte del estado de las pistas.','partial'];
  return [(mtb?'Dificultad de los senderos':'Estado de las vías')+' donde OpenStreetMap lo indica',S.surf.segs.some(g=>g.miss)?'partial':'ok'];
}
/** Previsiones posibles del viento. Solo cambian el margen de llegada. */
function gustRow(S,prefs,engine){
  if(engine!=='motion'&&engine!=='road')return ['Lo usan los motores Opus 5.6 y Road 2.0 para el margen de llegada.','unused'];
  if(!prefs.weather)return ['No se consulta la previsión.','off'];
  const g=S.gusts||{};
  if(g.members?.length)return [g.members.length+' previsiones posibles para el margen de llegada','ok'];
  if(S.wxLoading||g.state==='loading')return ['Consulta en curso','loading'];
  return [(g.state==='far'?'Sin previsiones para esa fecha.':g.state==='error'?'Open-Meteo no ha respondido.':'Pendiente de una previsión actualizada.')+' El margen usa el error habitual.','missing'];
}
/** Viento de AROME: solo hace falta donde la previsión general no lo lleva ya. */
function aromeRow(S,prefs,forecast){
  if(!prefs.weather)return ['No se consulta la previsión.','off'];
  if(S.wxLoading)return ['Consulta en curso','loading'];
  const share=aromeShare(S.wx,forecast);
  return share?['Viento de AROME en '+(share<1?'el '+pct(share)+' de la ruta. El resto usa la previsión general.':'toda la ruta'),'ok']
    :['Se usa el viento de la previsión general.','unused'];
}
function weatherLine(rows,scenario){
  const {air,feels,wind,gust}=weatherStats(rows);
  if([air,feels,wind,gust].every(value=>value==='—'))return '';
  const unit=(value,suffix)=>value==='—'?value:value+' '+suffix;
  return [scenario||'Central','Aire '+unit(air,'°C'),'Sensación mín. '+unit(feels,'°C'),
    'Viento máx. '+unit(wind,'km/h'),'Rachas máx. '+unit(gust,'km/h')].join(' · ');
}
/** Lo justo para la portada del paso; el detalle está en Previsión. */
function weatherBrief(rows){
  const {air,wind}=weatherStats(rows);
  return [air==='—'?'':air+' °C',wind==='—'?'':'Viento '+wind+' km/h'].filter(Boolean).join(' · ');
}
/** El horario ya descuenta las paradas cercanas al rellenar y las fijadas al estimar pausas. */
export function stopSummary(S,tl=S.tl){
  const official=S.fuel?.officialOnly===true;
  const onRoute=w=>w.d>0&&w.d<S.track.distance;
  const fixed=(S.wps||[]).filter(w=>onRoute(w)&&w.stop>0&&(!official||(w.type==='oficial'&&!w.poi)));
  const fills=official||!S.feeding?[]:JSON.parse(S.stopsKey||'[]').filter(onRoute);
  const minutes=(rows,key='min')=>Math.round(rows.reduce((sum,w)=>sum+Math.min(180,+w[key]),0));
  const fixedMin=minutes(fixed,'stop'),fillMin=minutes(fills),goalMin=minutes((S.goalStops||[]).filter(onRoute));
  const planned=fixedMin+fillMin,total=planned+goalMin;
  const names=[fixedMin&&fixed.length+(fixed.length===1?' parada':' paradas'),
    fillMin&&fills.length+(fills.length===1?' recarga':' recargas')].filter(Boolean).join(' · ');
  const supply=planned?names+' · '+planned+' min':'';
  const logistics=goalMin?[names,names?'pausas estimadas':'Pausas estimadas',total+' min'].filter(Boolean).join(' · '):supply||'Sin tiempo de parada';
  const automatic=[fillMin&&fillMin+(fills.length===1?' min de recarga':' min de recargas'),
    goalMin&&goalMin+' min de pausas estimadas'].filter(Boolean).join(' + ');
  // Las pausas pueden ser fracciones de minuto. Cuadrar con la duración que se ve en pantalla.
  const moving=Math.round(tl?.total/60000)-total,hours=Math.floor(moving/60),rest=moving%60;
  const duration=hours?hours+' h'+(rest?' '+String(rest).padStart(2,'0'):''):rest+' min';
  const breakdown=total&&moving>=0?[duration+' en marcha',fixedMin&&fixedMin+(official?' min en paradas oficiales':' min en paradas fijadas'),automatic]
    .filter(Boolean).join(' + ').replace(/\d+ h(?: \d+)?|\d+ min/g,unit=>unit.replaceAll(' ','\u00a0')):'';
  return {logistics,supply,automatic,breakdown};
}
// Reconocer un sendero y conocer su dificultad son datos distintos.
// El estudio cuenta los metros que usó, en el sentido de marcha elegido.
function astraTrailSource(S,prefs){
  const trail=S.astraTerrain;
  if(!(trail?.trailM>0))return null;
  const {trailM,gradedTrailM=0,uphillGradeM=0,materialTrailM=0}=trail;
  const name='Senderos de Astra MTB · OpenStreetMap',total=distance(trailM)+' de sendero';
  if(mtbTrailKey(S.pace))return {name,detail:total+' · Dificultad elegida a mano',status:'unused'};
  if(!prefs.surface)return {name,detail:total+' · Consulta de firme desactivada',status:'off'};
  if(S.sLoading)return {name,detail:total+' hasta ahora · Buscando la dificultad',status:'loading'};
  const known=Math.min(gradedTrailM,trailM),fromMap=known>0
    ? pct(known/trailM)+' con dificultad del mapa'+(uphillGradeM>0?' ('+distance(uphillGradeM)+' en subida)':'')
    : 'Sin dificultad indicada en el mapa';
  const lines=[total,fromMap];
  if(materialTrailM>0)lines.push('Rodadura por material en '+distance(materialTrailM));
  if(trailM-known>.01)lines.push('Dificultad estimada en '+distance(trailM-known));
  return {name,detail:lines.join(' · '),status:known>=trailM-.01?'ok':known+materialTrailM>0?'partial':'missing'};
}
// Son datos adicionales de dos consultas existentes. No añaden casillas,
// avisos ni requisitos al contador de fuentes del plan.
function optionalSources(S,prefs){
  const env=S.environment;
  if(!env)return [];
  const {mappedM,woodedM,totalM,windUsedM,offroadM,soilM,wettest}=env;
  const active=prefs.weather&&prefs.surface;
  const forest={name:'Bosque y viento · OpenStreetMap / VersaTiles',
    status:state(active,S.forestLoading&&!mappedM,mappedM>0,mappedM<totalM-.01)};
  if(!active)forest.detail='Requiere firme y previsión activos.';
  else if(S.pendingSurface?.forestChanged){
    forest.status='partial';forest.detail='Nuevo mapa pendiente de comparar. Se mantiene el plan actual.';
  }else if(!mappedM)forest.detail=S.forestLoading?'Consultando el mapa de bosque.':'Se mantiene el viento habitual del motor.';
  else{
    const cover=pct(Math.min(1,mappedM/totalM))+' de la ruta con mapa';
    const trees=woodedM?distance(woodedM)+' de bosque':'Sin bosque cartografiado';
    const used=!env.usesShelter?'Solo informativo · El abrigo se aplica con Astra y Astra Mountain Bike':
      windUsedM?'Astra estima un viento en la bici un '+pct(1-FOREST_WIND)+' menor en '+distance(windUsedM):
      woodedM?'Sin tramos con ajuste de viento':'Sin ajuste de viento';
    forest.detail=[cover,trees,used].join(' · ');
  }
  const soil={name:'Humedad del suelo · Open-Meteo',
    status:state(prefs.weather,(S.wxLoading||S.sLoading)&&!soilM,soilM>0,soilM<offroadM-.01||!!S.wxStale)};
  if(!prefs.weather)soil.detail='Previsión desactivada.';
  else if(!offroadM&&!S.sLoading){soil.status='unused';soil.detail='Solo en pistas y senderos identificados.';}
  else if(!soilM)soil.detail=soil.status==='loading'?'Buscando datos de suelo.':'Sin estimación disponible. El horario se mantiene.';
  else soil.detail=pct(Math.min(1,soilM/offroadM))+' de pistas y senderos con datos · Máxima estimada '+pct(wettest.soil)+' · Solo informativa';
  return [forest,soil,astraTrailSource(S,prefs)].filter(Boolean);
}
export function diagnostics(S,raw,calibrated,confirmed,tl=S.tl){
  const prefs=preferences(S.sources),surf=surfaceInfo(prefs.surface?raw:[],S.track.distance,prefs.ground);
  const stale=prefs.weather&&!!S.wxStale;
  const forecast=prefs.weather?S.along||[]:[];
  const coverage=!prefs.surface&&prefs.ground==='auto'?0:S.tl.surface?.coverage||0;
  const c=estimationConfidence({coverage,hasEle:S.track.hasEle,
    noise:S.track.quality?.noise||0,meteo:forecast,stale,calibrated,confirmed});
  const engine=(S.exp?.engine==='slow'?S.exp.marginBase:S.exp?.engine||S.exp?.reference)||S.autoKey||'central';
  // Solo fuentes externas. Lo que configura el ciclista ya se ve en la misma pantalla.
  const rows=[];
  const add=(name,detail,status='ok',key='')=>rows.push({name,detail,status,key});
  const watts=paceWatts(S.pace),power=`${watts.flat} / ${watts.climb} / ${watts.down} W`;
  const bike=S.bikeChoice?.name||BIKE_PROFILES[S.pace.profile]?.label||S.pace.terrain;
  const start=new Date(S.start).toLocaleString('es-ES',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
  add('Altitud del terreno · IGN y Open-Meteo',...terrainRow(S));
  const fixed=surf.missing>0&&prefs.ground!=='auto';
  const fallback=fixed?terrain[prefs.ground]+' a mano':engine==='astra'?'Se estima como tierra, según la pendiente y las curvas':
    surf.coverage>0?'Estimación según la bici y los tramos conocidos':
    S.pace.terrain==='mtb'?'Estimación MTB · 80 % pista y 20 % sendero':S.pace.terrain==='gravel'?'Se estima como pista':'Se estima como asfalto';
  const surface=state(prefs.surface,S.sLoading,surf.coverage>0,surf.missing>.01||!!S.sErr);
  add(labels.surface,pct(surf.coverage)+' identificado'+(surf.missing>.01?' · '+fallback:'')+(prefs.surface&&S.surf?.lite?.length?' · Con mapa de respaldo':'')+(prefs.surface&&S.sErr?' · '+S.sErr:''),surface,'surface');
  add('Detalle del firme · OpenStreetMap',...detailRow(S,prefs,engine));
  const weather=weatherLine(forecast,S.weatherLabel);
  const missingTemp=forecast.some(w=>!Number.isFinite(w.temp)||!Number.isFinite(w.feels));
  const meteo=state(prefs.weather,S.wxLoading,!!weather,c.weatherCoverage<1||missingTemp||stale||!!S.wxErr);
  add(labels.weather,[stale?'Previsión guardada':'',weather||(prefs.weather&&S.wxErr)||'Sin ajuste por viento'].filter(Boolean).join(' · '),meteo,'weather');
  add('Viento AROME · Open-Meteo',...aromeRow(S,prefs,forecast));
  add('Duda del viento · Open-Meteo',...gustRow(S,prefs,engine));
  const F=S.fuel,official=F?.officialOnly===true;
  const incomplete=!official&&F?.tomas&&(!F.tomas.length||F.tomas.some(t=>!t.items?.some(i=>i.n>0)));
  const food=official?'Solo avituallamientos oficiales':F?.tomas
    ? F.tomas.length+(F.tomas.length===1?' toma manual':' tomas manuales')+(incomplete?' · Falta asignar alimentos en el Planner':'')
    : F?.hourOn?'Mi hora tipo':S.feedMode==='manual'?'Cada '+S.every+' min':cadenceText(strategyFor(F?.strategy));
  const work=strategyFor(F?.strategy);
  const meals=official?'Oficial':F?.tomas||F?.hourOn||S.feedMode==='manual'?'Manual':mealModes[work.enabled?work.mode:'off'];
  const bottles=F?.bottles?.filter(q=>!q.pick)||[];
  const ml=(official?F.officialCapacity:null)??bottles.reduce((v,b)=>v+b.ml,0);
  const bottleText=(official?'Capacidad':bottles.length+(bottles.length===1?' bidón':' bidones'))+' · '+fmt(ml/1000,3)+' L';
  const {logistics,breakdown}=stopSummary(S,tl);
  if(S.view==='completa'){
    const water=S.fountains?.elements,services=S.services?.items;
    const waterText=water?.some(e=>isWater(e.tags))?'Puntos localizados. Caudal sin confirmar.':'Sin puntos de agua en la consulta.';
    add(labels.water,!prefs.water?'No se usan fuentes de OpenStreetMap.':S.fErr||(water?waterText:'Fuentes pendientes de consulta.'),state(prefs.water,S.fLoading,!!water,!!S.fErr),'water');
    add(labels.services,!prefs.services?'No se consultan servicios.':S.svErr||(services?services.length+(services.length===1?' resultado':' resultados'):'Servicios pendientes de consulta.'),
      state(prefs.services,S.svLoading,!!services,!!S.services?.partial||!!S.svErr),'services');
  }
  const ready=rows.filter(q=>q.status==='ok').length,total=rows.filter(q=>q.status!=='off'&&q.status!=='unused').length;
  let notice='',noticeTone='warn';
  if(!S.track.hasEle)notice='Sin altitud. El horario se estima sin pendientes.';
  else if(surface==='loading'){notice='Buscando el firme en OSM. Puedes crear el plan.';noticeTone='info';}
  else if(surf.missing>0&&!fixed)notice=surface==='off'?'Firme estimado sin OpenStreetMap.':surf.coverage===0?'Sin firme de OSM. Se usará una estimación.':'Firme estimado en '+distance(surf.missing)+' sin datos de OSM.';
  else if(meteo==='loading'){notice='Buscando la previsión. Puedes continuar.';noticeTone='info';}
  else if(meteo!=='ok')notice=stale?'Se usa la previsión guardada.':weather?'Previsión parcial en la ruta.':'Sin previsión. Se calcula sin viento.';
  else if(incomplete&&S.view!=='sencilla')notice='Hay tomas sin alimentos asignados.';
  else if(ready===total){notice='Datos disponibles para calcular.';noticeTone='ok';}
  else notice='Hay datos por completar. Puedes continuar.';
  return {rows,extraSources:optionalSources(S,prefs),ready,total,prefs,surf,confidence:c.level,coverage,weatherCoverage:c.weatherCoverage,stale,power,weather:weather||states[meteo],weatherBrief:weatherBrief(forecast)||states[meteo],
    start,rider:bike+' · FTP '+S.pace.ftp+' W',pace:S.pace.intent==='custom'?'Manual':INTENTS[S.pace.intent]?.label,
    nutrition:official?food+' · '+bottleText:S.gph+' g/h · '+food+' · '+bottleText,meals,logistics,breakdown,notice,noticeTone};
}

export function profileOf(track){
  return track.hasEle?Array.from({length:251},(_,i)=>pointAt(track.points,track.distance*i/250).es):[];
}
const rowHtml=q=>`<li class="step-stat is-${q.status}"><span><b>${esc(q.name)}</b><small>${esc(q.detail)}</small></span><strong>${q.status==='ok'?'✓ ':''}${states[q.status]}</strong></li>`;
export function statusHtml(d,kind){
  const {surf,rows,prefs}=d;
  const weather=kind==='weather';
  const visible=weather?rows.filter(q=>q.key==='weather'):rows;
  const extra=weather||!d.extraSources?.length?'':`<div class="step-extra"><p class="step-note">Datos complementarios · No condicionan la creación del plan</p>
    <ul class="step-list">${d.extraSources.map(rowHtml).join('')}</ul></div>`;
  const group=visible.filter(q=>q.key);
  const ground=weather?'':`<label class="step-label">Firme en los tramos sin identificar
    <select name="ground">${Object.entries({auto:'Estimar con el motor',...terrain}).map(([k,v])=>`<option value="${k}"${k===prefs.ground?' selected':''}>${v}</option>`).join('')}</select></label>
    <p class="step-note">${surf.gaps.length?distance(surf.missing)+' sin datos. '+surf.gaps.slice(0,3).map(g=>'Km '+fmt(g.d0/1000,3)+'–'+fmt(g.d1/1000,3)).join(' · ')+(surf.gaps.length>3?' y '+(surf.gaps.length-3)+' tramos más.':''):'Firme identificado en toda la ruta.'} Se respetan los tramos identificados.</p>`;
  return `<p class="step-note" role="status">${weather?'Previsión y viento en ruta':(d.total?d.ready+' de '+d.total+' fuentes externas listas':'Sin consultas activas')}</p>
    <ul class="step-list">${visible.map(rowHtml).join('')}</ul>${extra}${ground}
    <fieldset class="step-search tv-check-group"><legend>Consultas activas</legend>
     ${group.map(q=>`<label class="step-check"><input type="checkbox" name="${q.key}"${checked(prefs[q.key])}>${esc(q.name)}</label>`).join('')}
    </fieldset>
    <p class="step-note">Puedes aplicar con datos parciales. Se reintentan las consultas activas que hayan fallado.</p>`;
}
const scenarioNotes={
  central:'Sigue el ritmo elegido.',
  slow:'Añade un margen de tiempo.',
  precision:'Ajuste por tramos y viento lateral.',
  mtb:'Rampas, frenadas y relanzamientos.',
  mtb2:'Corrige cada 200 m según salidas de montaña.',
  astra:'En prueba. Tracción, frenada y aceleración entre curvas.',
  road:'Asfalto, puertos, viento y rodar en grupo.',
  motion:'Inercia, firme detallado y viento de cada hora.'
};
/** Elección rápida desde la portada del plan. `advice`: motor recomendado, que se señala sin elegirlo. */
export function scenariosHtml(models,selected,advice=null){
  const options=models.map(m=>{
    return `<label class="step-scenario">
      <input type="radio" name="scenario" value="${esc(m.key)}"${checked(m.key===selected)} ${m.ready?'':'disabled'}>
      <b>${esc(m.name)}${advice?.key===m.key?' <em>Recomendado</em>':''}</b>
      <span class="step-duration">${m.ready?esc(m.duration):'—'}</span>
      ${m.ready?`<span class="step-estimates">
        <span>Llegada ${esc(m.arrival)}</span>
        ${m.work?`<span>${esc(m.work)}</span>`:''}
        ${m.np?`<span>NP ${esc(m.np)}</span>`:''}
      </span>
      <small>${esc(scenarioNotes[m.key])}${m.why?`<span class="step-why"><b>En esta ruta:</b> ${esc(m.why).replace(/(\d) (?=%|km\b|min\b)/g,'$1&nbsp;')}</span>`:''}</small>`:'<small>Horario no disponible</small>'}
    </label>`;
  }).join('');
  return `${advice?`<p class="step-note step-advice"><b>Recomendado: ${esc(models.find(m=>m.key===advice.key)?.name)}.</b> ${esc(advice.why)}
      <button type="button" class="linkbtn" data-act="step-compare">Comparar en detalle</button></p>`:''}<p class="step-note">
      ${selected?'':'<span class="step-default">En automático, se reserva margen para el agua y las tomas. Elige un motor para unificar el plan.</span>'}
      <span class="step-applied">El motor calcula el horario para la ruta y Garmin. También ajusta las tomas y los bidones si los usas. Respeta tus ajustes manuales.</span>
    </p>
    <div class="step-scenarios" role="radiogroup" aria-label="Motor de estrategia">${options}</div>`;
}
