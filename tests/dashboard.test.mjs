import {createUsage} from '../usage.js';
import * as plannerProfile from '../planner-profile.js';
import * as edge from '../edge63.js';
import * as xcm from '../xcm-stage.js';
import * as groups from '../varios-dias.js';
import * as daysView from '../varios-dias-view.js';
import * as distance from '../gravel-ultra.js';
import {joinCells} from '../ruta.js';
import {paceCells,paceScale,paceMeans} from '../ritmo.js';
import * as layers from '../book-layers.js';
import {windFlow} from '../wind-flow.js';
import * as bookEdit from '../book-edit.js';
import {trustHtml} from '../analisis.js';
import {diffPoints,countChanges} from '../cambios.js';
import {courseStops} from '../race-event.js';
import * as USERSET from '../user-settings.js';
import * as STRATS from '../estrategias.js';
import * as HIST_LIB from '../historial.js';
import {menuPanel,menuSearch,afterRideHtml,rideHtml} from '../menu.js';
import {glanceHtml,glanceKey,glanceRead,heightText} from '../glance.js';
import {moments,momentsHtml,dayHtml,skyHtml,wearHtml,sheetHtml,packText,briefingWind,headwinds,bottleText,carbsHtml,briefingMarks,briefingProfile,supplyPoints} from '../briefing.js';
import {heroHtml,othersHtml,untilText} from '../home.js';
import {pathSketch,savePaths,clearPaths} from '../en-ruta-paths.js';
import * as mtbPlanner from '../mtb-planner.js';
import {astraStudy} from '../astra-engine.js';
import {packAstraGrid,astraElevations} from '../terrain-ign.js';
import {mtb2Study} from '../mtb2-engine.js';
import {energyFactor} from '../motion-learning.js';
import * as motionPlanner from '../motion-planner.js';
import * as drinkEffort from '../drink-effort.js';
import * as engineFolds from '../engine-fold.js';
import * as engineReasons from '../engine-reasons.js';
import * as engineCompare from '../engine-compare.js';
import * as confidencePanel from '../confidence-panel.js';
import { matchGround, motionSnapshot, isRoad, COMPANY } from '../motion-engine.js';
import * as mtbRoute from '../mtb-route.js';
import * as habits from '../nutrition-habits.js';
import * as rider from '../rider-profile.js';
import * as bikeSetup from '../bike-setup.js';
import * as ROWS from '../sheet-rows.js';
import * as NUTRI from '../nutri.js';
import * as strategy from '../strategy-engine.js';
import * as Wizard from '../strategy-config.js';
import {hydrationReminders,hydrationProgress,portionTag,portionName} from '../hydration-reminders.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as R from '../logic.js';
import * as water from '../water-comparison.js';
import * as precision from '../precision-engine.js';
import * as work from '../work-plan.js';
import * as settings from '../work-settings.js';
import { scheduleFuel, effectiveWorkConfig, autoCadence } from '../work-fuel.js';
import {freezePlan,analyzeRide,calibrationCandidate,calibrationReview,fingerprint,clock as analyticsClock,delta as analyticsDelta} from '../analytics.js';
import { normalizeDisplay, DISPLAY_PRESETS, displayProfile, displayCues, displayTerrain } from "../display-studio.js";
import * as fit from '../fit.js';
import { buildRacePlan, decodeRacePlan } from '../race-plan.js';
import { fitForSharing } from '../garmin-transfer.js';

// Render real de la portada sin arrancar mapa, geolocalización ni peticiones de red.
function dashboard(view='completa') {
  const node = { replaceChildren(){this.innerHTML=""}, addEventListener(){}, classList:{add(){},remove(){},toggle(){}}, style:{}, dataset:{},
    querySelector(){return null}, querySelectorAll(){return []}, showModal(){this.open=true} };
  const dialog = {...node, close(){this.open=false}, querySelector(sel){return sel==='.strategy-dlg'&&this.innerHTML?.includes('strategy-dlg')?{}:null}};
  const document = { ...node, getElementById(id){return id === 'dialog' ? dialog : node}, documentElement:node };
  const location = {search:'',hash:''}, mem = new Map();
  const source = fs.readFileSync(new URL('../app.js',import.meta.url),'utf8')
    .replace(/^import .*$/gm,'').split('\nrenderHome();\nsharedFromHash();')[0];
  const api = vm.runInNewContext(source+'\n;update = () => {syncBottles(); retime(); saveLast(); renderTop()}; toast = () => {}; fetchFountains = () => {}; ({S,build,fetchDem,terrainRequest(f){ignElevation=f},rutaData,tiempoData,bookData,confidenceNow,wxAt,savedWx,arriveHtml,arrivalMax,pvClock,strategyArrival,surfaceEffect,loadRouteInputs,weekDays,weekRows,setWeek(v){Object.assign(WEEK,{key:weekKey(),at:Date.now(),memo:null,loading:false,err:""},v)},stepDelta,feedingPlan,fetchSurface,reviewSurface,resolveSurface,delayOverpass(request){overpass=()=>request},backupMap(f){surfaceTiles=f},coverMap(f){forestCover=f},waterComparison,chooseWaterRow,pvChanged,cutoffResults,noticeButton,noticeDestination,noticeEntries,avisosView,reviewNow(){pvChecked=pvTiming()},setPanel(id){plannerPage=id},readWx(){renderRest0();return document.getElementById("rest").innerHTML},renderTop,tacticaStart,strategyCheck,strategyApply,strategyEvaluate,tacticaOwn,noticeEntries,fuel,store,savePoi,poiPopup,poiData,waterPointInfo,stationRefills,refillsNow,saveLast,recentPlan,dwellsNow,viewInfoHtml,tacticInfoHtml,briefingHtml,briefingWater,inventoryState,K_INV,invRows,invData,menuHtml,timeRegistration,registerTimeActivity,briefingTotalsHtml,analyticsPlan,bestOfDay,wxKeyNow,retime,verdictData,applyEngine,mobileRoute,stepScenarios,stepEngines,stepConfidence,planDiagnostics,engineTimeline,pickEngine,engineWhy,adviceNow,analyticsSavePicker,setTableMode(key){weatherTableMode=key},setMotionHistory(rows){motionHistory=rows},setContestHistory(rows){contestHistory=rows},setUpdate(f){update=f},planTime,planTotal,drinkObj,foodSchedule,exportSettings,plannerRaceMode,plannerWeather,routeWork,departureCandidate,precisionFor,referenceTimeline,exportFIT,exportGPX,prepareRacePair,buildRacePair,studioTransfer,fitAlertsHtml,exportClimbs,catOf})', {
    createUsage, getComputedStyle:()=>({getPropertyValue:()=>''}), ...edge, ...USERSET, openMyFood(){}, openGarage(){}, openStart(){}, plural:ROWS.plural, foodIssues:NUTRI.foodIssues, ...STRATS, ...HIST_LIB, menuPanel, menuSearch, afterRideHtml, rideHtml, glanceHtml, glanceKey, glanceRead, heightText, moments, momentsHtml, dayHtml, skyHtml, wearHtml, sheetHtml, packText, briefingWind, headwinds, bottleText, carbsHtml, briefingMarks, briefingProfile, supplyPoints, heroHtml, othersHtml, untilText, joinCells, paceCells, paceScale, paceMeans, diffPoints, countChanges, sheetIcon:k=>k, windFlow, ...layers, ...bookEdit, courseStops, pathSketch, savePaths, clearPaths, ...mtbPlanner, ...motionPlanner, mtb2Study, astraStudy, energyFactor, ...engineReasons, ...engineFolds, ...engineCompare, ...confidencePanel, ...drinkEffort, matchGround, motionSnapshot, isRoad, COMPANY, ...mtbRoute, ...habits, ...water, ...fit, ...strategy, Wizard, ...rider, ...bikeSetup, setTimeout, Blob, analyticsClock, analyticsDelta, hydrationReminders, hydrationProgress, portionTag, portionName, buildRacePlan, displayProfile, displayCues, displayTerrain, fingerprint, fitForSharing: f=>fitForSharing(f,{}),
    ...precision, ...work, ...settings, packAstraGrid, astraElevations, ignElevation:async()=>null, scheduleFuel, effectiveWorkConfig, autoCadence, R, clearTimeout, surfaceTiles:async()=>null, forestCover:async()=>[], freezePlan, analyzeRide, calibrationCandidate, calibrationReview, normalizeDisplay, DISPLAY_PRESETS, navigator:{}, matchMedia:()=>({matches:true}), AbortController, document, location, window:{addEventListener(){},location}, URLSearchParams, PACING_URL:'',
    ...xcm, ...plannerProfile, ...distance, ...groups, ...daysView, MutationObserver:class {observe(){}}, localStorage:{getItem(k){return mem.get(k)??null},setItem(k,v){mem.set(k,v)},removeItem(k){mem.delete(k)}}
  }, {filename:'app.js'});
  const {S} = api;
  S.id='test';
  S.view=view;
  S.name='Ruta de montaña';
  S.raw=Array.from({length:201},(_,i)=>[41+i*.00045,0,300]);
  api.build();
  return {S,api,dialog, render(id){if(id!==undefined)api.setPanel(id);api.renderTop(); return node.innerHTML}};
}

// Se valida el HTML real emitido para cada destino. La portada no debe
// necesitar una segunda tira de pestañas ni editores fuera de sus paneles.
function routePower(html,view){
  const cards=[...html.matchAll(/<section\b[^>]*>[\s\S]*?<\/section>/g)].map(m=>m[0]).filter(c=>!c.includes('pv-glance'));
  const names=view==='sencilla'?['Ruta','Ritmo','Tiempo']:['Ruta','Ritmo','Tiempo','Avituallamientos','Nutrición'];
  assert.equal(cards.length,names.length,'paneles de portada en '+view);
  for(const [i,name] of names.entries()){
    assert.match(cards[i],new RegExp('>\\s*'+name+'\\s*<','i'),name);
  }
  const pace=cards[1];
  assert.equal((html.match(/class="[^"]*\bpv-arrival\b[^"]*"/g)||[]).length,1,'llegada sin duplicar');
  for(const key of ['pv-pace','pv-power','pv-engine']){
    const re=new RegExp('class="[^"]*\\b'+key+'\\b[^"]*"','g');
    assert.equal((html.match(re)||[]).length,1,key+' sin duplicar');
    assert.match(pace,re);
  }
  assert.match(pace,/data-pv="pace"/);
  assert.doesNotMatch(cards[0],/data-pv="pace"/);
  assert.match(cards[2],/data-pv="tiempo"/);
  if(view==='sencilla'){
    // En Sencilla lo único de comida es el aviso de la gráfica cuando no está calculada.
    assert.doesNotMatch(html.replace(/<button[^>]*pv-nofood[\s\S]*?<\/button>/,''),/data-pv="(?:f-bidones|f-paradas|f-serv|sec-avit)"/);
  }else{
    assert.match(cards[3],/data-pv="f-bidones"/);
    assert.match(cards[3],/Bidones/);
    assert.match(cards[3],/data-pv="f-agua"/);
    assert.match(cards[3],/data-pv="f-serv"/);
  }
  const power=pace.slice(pace.indexOf('pv-pace')).replace(/<[^>]*>|&nbsp;|&#160;/g,' ').replace(/\s+/g,' ');
  for(const k of ['llano','subida','bajada'])assert.match(power,new RegExp('\\b'+k+'\\b','i'));
  return power;
}
function assertPower(html,pace,view='completa'){
  const text=routePower(html,view),w=R.paceWatts(pace);
  for(const [k,val] of [['llano',w.flat],['subida',w.climb],['bajada',w.down]]){
    assert.match(text,new RegExp('\\b'+k+'\\s+'+val+'\\s*W\\b','i'),k+' según el motor de tiempos');
  }
  if(pace.intent==='custom'){
    assert.match(text,/manual|personalizad/i);
    assert.doesNotMatch(text,new RegExp('\\bFTP\\s+'+pace.ftp+'\\s*W\\b','i'));
  }else{
    assert.match(text,new RegExp('\\bFTP\\s+'+pace.ftp+'\\s*W\\b','i'),'FTP utilizado');
  }
}

test('Portada adaptada al modo, potencia visible y edición en una sola vista',()=>{
  const {S,render,api}=dashboard();
  for (const mode of ['sencilla','rapida','completa']) {
    S.view=mode;
    const html=render('');
    const modeTitle=({sencilla:'Sencilla',rapida:'Rápida',completa:'Completa'})[mode];
    assert.match(html,new RegExp('data-act="step-configure"[^>]*>[\\s\\S]*?<span>'+modeTitle+'</span>'));
    assert.doesNotMatch(html,/data-view=|class="vsel"/);
    assert.doesNotMatch(html,/data-sec="ritmo3"|toptabs|data-toptab|pv-classic|data-pv="classic"|Ver disposición anterior/);
    assert.ok(html.indexOf('class="dp-time"') >= 0 && html.indexOf('class="dp-time"') < html.indexOf('pv-pace'));
    assert.equal((html.match(/data-pv="!start-calendar"/g)||[]).length,1);
    assert.match(html,/class="dp-time"[\s\S]*?Duración[\s\S]*?Llegada[\s\S]*?Potencia NP/);
    assertPower(html,S.pace,mode);
    // Las páginas anteriores al rediseño ya no existen: pedirlas deja la portada.
    for(const old of ['pace','ruta','tiempo','roadbook','sec-avit','sec-export'])assert.doesNotMatch(render(old),new RegExp('id="tp-'+old));
    const confidence=trustHtml({trust:api.confidenceNow()});
    assert.match(confidence,/Confianza baja/i);
    assert.match(confidence,/Para subir a media: completa la previsión y el firme\./);
    assert.match(confidence,/Sin confirmar en el 100 % del recorrido/);
    assert.match(confidence,/Ninguna actividad comparable incluida/);
    assert.match(confidence,/data-act="step-trust"/);
    assert.doesNotMatch(html,/vsel-d/);
    assert.doesNotMatch(html,/data-act="view-info"/);
    assert.match(fs.readFileSync(new URL('../strategy-step.js',import.meta.url),'utf8'),/data-act="view-info"/);
    assert.doesNotMatch(html,/Tiempo y avisos/);
  }
});

test('El FTP y las tres potencias son los mismos que usa el motor, también con vatios manuales',()=>{
  const {S,render,api}=dashboard();
  Object.assign(S.pace,{profile:'mtb',terrain:'mtb',intent:'z2',ftp:305});
  api.retime();
  assertPower(render(),S.pace);
  const t=S.tl.total;
  S.pace.ftp=228;
  api.retime();
  assertPower(render(),S.pace);
  assert.notEqual(S.tl.total,t);
  Object.assign(S.pace,{intent:'custom',pFlat:191,pClimb:252,pDown:77});
  api.retime();
  assertPower(render(),S.pace);
  const manual=S.tl.total;
  S.pace.ftp=390;
  api.retime();
  assertPower(render(),S.pace);
  assert.equal(S.tl.total,manual);
});

test('La confianza resume la causa según los datos actuales',()=>{
  const {S,api}=dashboard();
  const item=key=>api.confidenceNow().items.find(i=>i.key===key);
  S.wxStale=true;
  assert.equal(item('weather').ok,false);
  S.track.hasEle=false;
  assert.equal(item('elevation').ok,false);
});

test('NO-GO se ve en portada con motivos en Tiempo y la deriva queda en Ruta',()=>{
  const {S,api,render}=dashboard();
  S.start=Date.UTC(2026,11,19,22);
  S.open.ritmo3=true;
  S.pace.drift={on:true,pct:8};
  const html=render();
  assert.match(html,/NO-GO/);
  const v=api.tiempoData().verdict;
  assert.equal(v.level,'bad');
  assert.ok(v.reasons.some(r=>/Llegada conservadora de noche/.test(r.text)));
  assert.match(html.replace(/<[^>]*>/g,' '),/Deriva\s*[−-]8\s*%/i);
});


test('La acción de estrategia precede al resumen en los tres modos, incluso si hay una antigua pestaña guardada',()=>{
  const {S,render,api}=dashboard();
  for (const tab of ['ruta','tiempo','briefing']) {
    api.store.set('tv-toptab',tab);
    for (const mode of ['sencilla','rapida','completa']) {
      S.view=mode;
      const html=render();
      assert.match(html,/data-act="tactica" aria-label="Crear estrategia"/);
      const strategy=html.indexOf('class="dash-tactic"');
      assert.ok(strategy>=0 && strategy<html.indexOf('pv-board'));
      assert.equal((html.match(/data-act="tactica"/g)||[]).length,1);
      assert.equal((html.match(/data-act="step-configure"/g)||[]).length,1);
      assert.doesNotMatch(html,/toptabs|role="tablist"|data-sec="ritmo3"/);
    }
  }
});

test('El resumen deja la edición junto al rayo y el Brífing en la barra inferior',async()=>{
  const {S,api,render}=dashboard('completa');
  await api.tacticaStart();
  for(const mode of ['completa','rapida','sencilla']){
    S.view=mode;
    const html=render();
    assert.match(html,/class="tv-ui tv-strategy-bar dp-edit dash-tactic is-ready"><button [^>]+data-act="tactica"[^>]*>[\s\S]*?<\/button>\s*<button [^>]+data-act="step-configure" aria-label="Modificar estrategia"/);
    assert.equal((html.match(/data-act="step-configure"/g)||[]).length,1);
    assert.match(html,/class="pv-end"[\s\S]*?data-pv="briefing"/);
    assert.match(html,/Resultado de la estrategia[\s\S]*?¿Por qué este plan\?/);
    assert.doesNotMatch(html,/pv-result-buttons|result-brief|Llevar al Garmin/);
  }
});

test('La cabecera abre Mis estrategias y omite la numeración cuando solo hay un plan',()=>{
  const {S,render}=dashboard();
  const title=()=>render().match(/<div class="pv-plan-title">([\s\S]*?)<\/div>/)[1];
  assert.match(title(),/data-act="strategies"[\s\S]*?>Mis estrategias<\/span>/);
  assert.doesNotMatch(title(),/Estrategia 1/);
  S.strategyName='Largo & rápido';
  assert.match(title(),/Mis estrategias · Largo &amp; rápido/);
  S.strategyName='';
  S.versions=[{id:'uno',name:'Estrategia 1'}];
  assert.match(title(),/Mis estrategias · Estrategia 2/);
});

test('Un toque guarda el pacing con consultas OSM pendientes; la campana mantiene sus avisos',async()=>{
  const {S,api,dialog,render}=dashboard();
  S.fLoading=true; S.sLoading=true; S.svLoading=true;
  const before=JSON.stringify([S.start,S.pace,S.wps]);
  const pending=api.tacticaStart();
  assert.match(render(),/Calculando…/);
  assert.match(render(),/aria-busy="true"/);
  assert.equal(!!dialog.open,false);
  await pending;
  assert.equal(JSON.stringify([S.start,S.pace,S.wps]),before);
  assert.ok(S.strategyRevision?.pacingStamp);
  assert.equal(S.feeding,true);
  assert.equal(!!dialog.open,false);
  assert.match(render(),/data-act="llevar"[^>]*aria-label="Llevar y compartir"/);
  const notices=api.noticeEntries();
  assert.ok(notices.some(r=>r.id==='data-osm-water'&&r.level==='info'&&r.source==='bidones'));
  assert.ok(notices.some(r=>r.id==='data-osm-surface'&&r.level==='info'&&r.source==='ruta'));
  assert.ok(notices.some(r=>r.id==='data-osm-services'&&r.level==='info'));
  S.fLoading=false; S.sLoading=false;
  assert.ok(!api.noticeEntries().some(r=>r.id==='data-osm-water'||r.id==='data-osm-surface'));
  S.svLoading=false; S.fErr='Servidor no disponible';
  assert.ok(api.noticeEntries().some(r=>r.id==='data-osm-water'&&r.level==='warn'&&r.hint.includes('Servidor no disponible')));
  // Que lleguen o fallen las consultas no pide actualizar: el ciclista no ha cambiado nada.
  assert.doesNotMatch(render(),/Actualizar estrategia/);
});
test('El firme de OSM que llega tarde no sustituye el horario guardado ni el enviado a Garmin',async()=>{
  const {S,api,render,dialog}=dashboard('sencilla');
  S.stage='plan';
  const reply=Promise.withResolvers();
  api.delayOverpass(reply.promise);
  const pending=api.fetchSurface();
  assert.equal(S.sLoading,true);
  await api.tacticaStart();
  assert.ok(S.strategyRevision?.stamp);
  const before=api.store.get('tv-ultima');
  const code=api.prepareRacePair('central',true).plan.code;
  const geometry=S.raw.map(([lat,lon])=>({lat,lon}));
  reply.resolve({json:{elements:[{type:'way',id:55,tags:{highway:'path',surface:'ground'},geometry}]}});
  await pending;
  assert.equal(S.sLoading,false);
  assert.match(render(),/data-act="step-review-data"/);
  assert.equal(S.tl.total,before.summary.total);
  const after=api.store.get('tv-ultima');
  assert.deepEqual(after.strategyRevision,before.strategyRevision);
  assert.deepEqual(after.summary,before.summary);
  assert.equal(api.prepareRacePair('central',true).plan.code,code);
  api.reviewSurface();
  assert.match(dialog.innerHTML,/Actual · 0 % identificado/);
  assert.match(dialog.innerHTML,/Con el nuevo firme · 100 % identificado/);
  assert.equal(S.tl.total,before.summary.total);
  api.resolveSurface(true);
  assert.equal(dialog.open,false);
  assert.doesNotMatch(render(),/data-act="step-review-data"/);
  const applied=api.store.get('tv-ultima');
  assert.ok(applied.summary.total>before.summary.total);
  assert.notEqual(applied.strategyRevision.stamp,before.strategyRevision.stamp);
  assert.deepEqual(applied.pace,before.pace);
  assert.equal(applied.start,before.start);
  assert.equal(applied.feeding,false);
  // El cambio mostrado tiene que cuadrar con los dos relojes redondeados.
  assert.equal(api.stepDelta((160*60+44)*1000,(194*60+16)*1000),'+33 min');
  assert.notEqual(api.prepareRacePair('central',true).plan.code,code);
});
test('Si OpenStreetMap no contesta se usa el mapa de respaldo y no se pierde un firme completo',async()=>{
  const {S,api}=dashboard();
  const geometry=S.raw.map(([lat,lon])=>({lat,lon})),way=tags=>({elements:[{type:'way',tags,geometry}]});
  let asked=0;
  api.delayOverpass(Promise.resolve({error:'sin respuesta'}));
  await api.fetchSurface(true);
  assert.ok(S.surf.segs.every(g=>g.miss)&&S.sErr,'sin respaldo queda pendiente');
  api.backupMap(async()=>{asked++;return way({highway:'track',tracktype:'grade3'});});
  await api.fetchSurface(true);
  assert.equal(S.sErr,'');
  assert.ok(asked>0&&S.surf.lite.length===asked);
  assert.ok(S.surf.segs.every(g=>g.cls==='pista')&&S.surf.detail.every(g=>g.k==='3'));
  api.delayOverpass(Promise.resolve({json:way({highway:'path','mtb:scale':'2'})}));
  await api.fetchSurface(true);
  assert.equal(S.surf.lite,undefined);
  assert.equal(S.surf.quality[0].q,'technical');
  const full=JSON.stringify([S.surf.segs,S.surf.quality,S.surf.detail]);
  asked=0;
  api.delayOverpass(Promise.resolve({error:'sin respuesta'}));
  await api.fetchSurface(true);
  assert.equal(asked,0);
  assert.equal(JSON.stringify([S.surf.segs,S.surf.quality,S.surf.detail]),full);
});
test('MTB conserva el mapa antiguo si falla la actualización y recupera material y grado de subida al reintentar',async()=>{
  const {S,api}=dashboard();
  S.pace={...S.pace,profile:'mtb',terrain:'mtb'};
  const key=S.id+'|n',d1=S.full.distance;
  const old={at:1,segs:[{d0:0,d1,cls:'sendero'}],quality:[{d0:0,d1,q:'technical'}],detail:[{d0:0,d1,k:'d'}]};
  api.store.set('tv-superficie',{[key]:old});
  api.delayOverpass(Promise.resolve({error:'sin respuesta'}));
  await api.fetchSurface();
  assert.equal(S.surf.quality[0].q,'technical');
  assert.equal(S.surf.trailVersion,undefined);
  api.delayOverpass(Promise.resolve({json:{elements:[]}}));
  await api.fetchSurface();
  assert.equal(S.surf.quality[0].q,'technical','No se pierde la caché al recibir una respuesta vacía');
  const geometry=S.raw.map(([lat,lon])=>({lat,lon}));
  const tags={highway:'path',surface:'rock','mtb:scale:uphill':'3'};
  api.delayOverpass(Promise.resolve({json:{elements:[{type:'way',tags,geometry}]}}));
  await api.fetchSurface();
  assert.equal(S.surf.trailVersion,1);
  for(const rows of [S.surf.detail,S.surf.quality]){
    assert.equal(rows[0].uphill,'veryTechnical');
    assert.equal(rows[0].q,'');
    assert.equal(rows[0].material,'rock');
  }
  api.delayOverpass(Promise.resolve({json:{elements:[]}}));
  S.surf=null;
  await api.fetchSurface();
  assert.equal(S.surf.detail[0].material,'rock','Se reutiliza la respuesta actual');
});
test('Un déficit de agua no bloquea el toque ni cambia la salida, potencia o paradas manuales',async()=>{
  const {S,api,dialog,render}=dashboard();
  const F=api.fuel();F.bottlesMode='manual';F.drinkMode='manual';F.bottles=[];F.refills=[];
  S.fLoading=true; S.sLoading=true;
  const before=JSON.stringify([S.start,S.pace,S.wps]);
  await api.tacticaStart();
  assert.equal(!!dialog.open,false);
  assert.equal(JSON.stringify([S.start,S.pace,S.wps]),before);
  assert.equal(S.strategyRevision.state,'conflict');
  assert.equal(S.feeding,true);
  assert.equal(api.fuel().bottlesMode,'manual');
  assert.equal(api.fuel().bottles.length,0);
  assert.ok(api.noticeEntries().some(r=>r.level==='bad'&&r.category==='agua'));
  assert.match(render(),/data-act="llevar"/);
  assert.match(render(),/dp-check dp-alert urgent[^>]+incluye avisos críticos/);
});
test('Cambiar de ruta antes del cálculo no guarda en otra ruta',async()=>{
  const {S,api,dialog}=dashboard();
  const pending=api.tacticaStart();
  S.id='otra-ruta';
  await pending;
  assert.equal(!!dialog.open,false);
  assert.equal(S.feeding,false);
});
test('Sencilla guarda el ritmo sin generar avituallamiento y ofrece deshacer',async()=>{
  const {S,render,api,dialog}=dashboard('sencilla');
  assert.doesNotMatch(render(),/Estrategia pendiente de crear/);
  assert.match(render(),/data-act="strategies"/);
  const before=JSON.stringify([S.start,S.pace,S.wps]);
  await api.tacticaStart();
  assert.equal(!!dialog.open,false);
  assert.equal(JSON.stringify([S.start,S.pace,S.wps]),before);
  assert.ok(S.strategyRevision?.stamp);
  assert.notEqual(S.strategyRevision.state,'ready');
  assert.equal(S.feeding,false);
  assert.equal(S.exp.tomas,false);
  assert.equal(S.view,'sencilla');
  const html=render();
  assert.match(html,/data-act="llevar"/);
  assert.doesNotMatch(html,/Actualizar estrategia|data-act="smart-undo"|dash-tac-summary|dash-tac-status|Fuentes pendientes/);
  const info=api.tacticInfoHtml();
  assert.match(info,/data-act="smart-undo"/);
  assert.doesNotMatch(info,/Fuentes pendientes/);
  assertPower(html,S.pace,'sencilla');
  const pair=api.prepareRacePair(S.autoKey,true);
  assert.equal(pair.strategyReview?.stamp,S.strategyRevision.stamp);
  assert.equal(decodeRacePlan(pair.plan.code).total,Math.round(S.tl.total/1000));
  S.exp.reference='slow';
  api.saveLast();
  assert.equal(api.store.get('tv-ultima').summary.total,S.tlSlow.total);
  api.store.set('tv-prevision',{key:api.wxKeyNow(),json:{data:'test'}});
  assert.ok(api.savedWx(api.wxKeyNow()));
  S.sources=Wizard.preferences({weather:false});
  assert.equal(api.savedWx(api.wxKeyNow()),null);
  for (const mode of ['sencilla','rapida','completa']) {
    S.view=mode;
    const bar=render().match(/<div class="dash-tactic">([\s\S]*?)class="[^"]*pv-board/)[1];
    assert.doesNotMatch(bar,/smart-undo|tactic-state|Fuentes pendientes|Avituallamiento|dash-tac-status/);
  }
});
test('Sencilla conserva la nutrición existente y sus avisos al actualizar',async()=>{
  const {S,api}=dashboard('completa');
  await api.tacticaStart();
  assert.equal(S.feeding,true);
  assert.equal(S.exp.tomas,true);
  const F=api.fuel();
  F.drinkMode='manual';
  F.bottlesMode='manual';
  F.bottles=[{ml:600,pick:false}];
  F.tomas=[{ms:10000,stepDistance:1500,items:[]}];
  const initial=api.feedingPlan()[0];
  S.wps.push({d:900,type:'otro',stop:10});
  S.view='sencilla';
  await api.tacticaStart();
  assert.equal(S.feeding,true);
  assert.equal(S.exp.tomas,true);
  assert.equal(api.fuel().bottlesMode,'manual');
  assert.equal(api.fuel().bottles[0].ml,600);
  const meal=api.feedingPlan()[0];
  assert.equal(meal.d,1500);
  assert.ok(Math.abs(meal.ms-initial.ms-600000)<30000);
  const info=api.tacticInfoHtml();
  assert.match(info,/class="tactic-state-summary"/);
  assert.match(info,/Fuentes pendientes/);
});
test('Los detalles avanzados se abren expresamente y no guardan al consultarlos',async()=>{
 const {S,api,dialog}=dashboard();
 const before=JSON.stringify([S.start,S.pace,S.wps,S.fuel,S.exp,S.feeding]);
 const view=await api.strategyCheck();
 assert.equal(view.offer,null);assert.equal(view.locked,true);assert.ok(view.facts.some(([n,v])=>n==='Llegada'&&/\d\d:\d\d/.test(v)));
 assert.equal(await api.strategyCheck(true,()=>false),null,'con la ventana cerrada no se guarda nada');
 assert.equal(JSON.stringify([S.start,S.pace,S.wps,S.fuel,S.exp,S.feeding]),before);
 dialog.close();
});
test('Aplicar el horario de los detalles guarda esa salida; si la ruta cambió, no',async()=>{
 const {S,api}=dashboard();await api.strategyCheck(false);
 const start=S.start;S.start+=60000;assert.notEqual(api.strategyApply(),true);S.start=start;
 assert.equal(api.strategyApply(),true);assert.equal(S.start,start);assert.equal(S.strategyLock,false);assert.ok(S.strategyRevision.stamp);
});
test('Una estrategia restaurada muestra el estado activo; los ajustes manuales requieren confirmación',()=>{
  const {S,render,api,dialog}=dashboard();
  S.feeding=true;
  const F=api.fuel();
  F.bottlesMode='manual';
  const before=JSON.stringify(F);
  assert.match(api.tacticInfoHtml(),/Ajustes manuales activos/);
  assert.deepEqual([...api.tacticaOwn()],['tus bidones']);
  assert.equal(JSON.stringify(F),before);
});


test('Servicio guardado desde el mapa: parada, tiempo conservador, sin recarga y sin duplicados',()=>{
  const {S,api}=dashboard();
  S.services={items:[{i:'node42',la:41.045,lo:0,k:'bar',n:'Bar de prueba'}],at:Date.now()};
  const v=api.poiData('service','node42');
  const before=S.tl.total, slow=S.tlSlow.total;
  assert.match(api.poiPopup('service',v),/Añadir a mi ruta/);
  assert.match(api.poiPopup('service',v),/data-poi-water >/);
  assert.equal(api.savePoi('service','node42',10,false),true);
  assert.equal(S.wps.length,1);
  assert.equal(S.wps[0].water,false);
  assert.ok(Math.abs(S.tl.total-before-600000)<30000);
  assert.ok(Math.abs(S.tlSlow.total-slow-600000)<30000);
  assert.equal(api.stationRefills().length,0);
  assert.match(api.recentPlan(S.id).wps[0].name,/Bar de prueba/);
  assert.equal(api.savePoi('service','node42',15,true),true);
  assert.equal(S.wps.length,1);
  assert.equal(api.stationRefills().length,1);
  assert.equal(api.dwellsNow()[0].min,15);
  S.services=null; // recuperable aunque se pierda la caché OSM
  assert.match(api.poiPopup('service',api.poiData('service','node42')),/Guardar cambios/);
  assert.equal(api.savePoi('service','node42',5,false),true);
  assert.equal(api.stationRefills().length,0);
  assert.equal(S.wps[0].stop,5);
});

test('Una fuente sin verificar se añade sin declarar que tenga agua, y sigue siendo provisional',()=>{
  const {S,api}=dashboard();
  S.fountains={elements:[{type:'node',id:123,lat:41.045,lon:0,tags:{amenity:'drinking_water',name:'Fuente prueba'}}],at:Date.now()};
  const v=api.poiData('water','123'),html=api.poiPopup('water',v);
  assert.match(html,/Prever un relleno de agua/);
  assert.match(html,/Disponibilidad sin comprobar/);
  assert.match(html,/data-poi-water >/);
  assert.equal(api.savePoi('water','123',0,true),true);
  assert.equal(S.wps[0].stop,0);
  assert.equal(api.dwellsNow().length,0);
  assert.equal(api.savePoi('water','123',5,true),true);
  assert.equal(api.dwellsNow()[0].min,5);
  assert.equal(S.wps[0].water,true);
  assert.equal(api.waterPointInfo(v.d).confirmed,false);
  assert.equal(api.stationRefills().length,1);
});

test('Fuente guardada sin recarga; una fuente seca no puede convertirse en relleno',()=>{
  const {S,api}=dashboard();
  S.fountains={elements:[{type:'node',id:123,lat:41.045,lon:0,tags:{amenity:'drinking_water',name:'Fuente prueba'}}],at:Date.now()};
  api.savePoi('water','123',0,false);
  assert.equal(S.wps[0].water,false);
  assert.equal(api.stationRefills().length,0);
  api.store.set('tv-fuentes-verificadas-v1',{'123':{status:'dry',at:Date.now()}});
  assert.doesNotMatch(api.poiPopup('water',api.poiData('water','123')),/data-poi-water/);
  api.savePoi('water','123',5,true);
  assert.equal(S.wps[0].water,false);
  assert.equal(api.stationRefills().length,0);
});

test('La estrategia de cada ruta se restaura por ID ',()=>{
  const {S,api,render}=dashboard();
  S.id='uno'; S.wps=[{d:1000,type:'oficial',name:'Parada A',stop:10,water:false}]; api.saveLast();
  S.id='dos'; S.wps=[]; api.saveLast();
  assert.equal(api.recentPlan('uno').wps[0].name,'Parada A');
  assert.equal(api.recentPlan('dos').wps.length,0);
  assert.doesNotMatch(render(),/data-act="home"/);
  const html=fs.readFileSync(new URL("../index.html",import.meta.url),"utf8");
  assert.match(html,/<button[^>]+id="homebtn"[^>]+data-act="home"[^>]+aria-label="Volver al inicio"[^>]+hidden/);
});

test('Ayudas de portada explican modos y alcance de creación sin duplicar la acción',()=>{
  const {api}=dashboard();
  const modes=api.viewInfoHtml(), tactic=api.tacticInfoHtml();
  for(const name of ['Sencilla','Rápida','Completa']) assert.match(modes,new RegExp('<dt>'+name+'</dt>'));
  for(const name of ['Reparto de las tomas','Bidones y agua','Totales e inventario de salida','Paradas, puntos de agua y servicios','Lo que conserva']) assert.ok(tactic.includes(name));
  const source=fs.readFileSync(new URL('../app.js',import.meta.url),'utf8');
  assert.equal((source.match(/data-act="tactica"/g)||[]).length,1);
});

test('Brífing utiliza exactamente el inventario de la estrategia y no genera otra',async()=>{
  const {S,api,render}=dashboard();
  api.setPanel('briefing');
  assert.match(render(),/id="tp-briefing"/);
  assert.match(render(),/Crea(?:r)? tu TactikVelo/i);
  assert.equal(S.feeding,false);
  await api.tacticaStart();
  const inv=api.invRows(api.invData()), html=render();
  assert.ok(inv.length>0);
  assert.match(html,/data-briefing-progress/);
  for(const item of inv) assert.ok(html.includes('data-inv="'+item.id+'"'),item.id);
  assert.equal((html.match(/data-inv="/g)||[]).length,inv.length);
  api.setPanel('ruta');
  assert.doesNotMatch(render(),/data-briefing-progress/);
});

// Dos horas en el horario conservador. La mitad del trazado es exactamente la primera hora.
function briefingFixture(){
  const {S,api}=dashboard();
  S.feeding=true;
  const total=7200000, points=S.track.points;
  const mid=points.length>>1;
  S.tlSlow={...S.tlSlow,total,t:points.map((_,i)=>total*i/(points.length-1))};
  const half=points[mid].d;
  const food={id:'bar',name:'Barrita de prueba',kind:'solido',hc:20,na:50};
  const F=Object.assign(api.fuel(),{
    bottlesMode:'manual',drinkMode:'manual',refillWith:'agua',mlh:500,holders:2,
    bottles:[{ml:625,hc:25,na:125},{ml:625,hc:25,na:125}],refills:[],
    tomas:[{ms:1200000,items:[{id:food.id,n:2,food}]}]
  });
  return {S,api,F,half};
}

test('Brífing separa la carga exacta de salida del consumo conservador hasta meta',()=>{
  const {api,S,F}=briefingFixture();
  const before=JSON.stringify(F), original=S.tl;
  const html=api.briefingHtml();
  assert.match(html,/data-briefing-load>1,25 L</);
  assert.match(html,/2 × 625 ml/);
  assert.match(html,/data-briefing-need>1 L</);
  assert.doesNotMatch(html,/data-briefing-leg|data-sec="briefing-stops"/);
  assert.match(html,/Al salir<\/span><strong>90 /);
  assert.match(html,/Sodio al salir<\/span><strong>350 /);
  assert.match(html,/Hidratos previstos<\/span><b class="num">80 /);
  assert.match(html,/Sodio previsto<\/span><b class="num">300 /);
  assert.equal(S.tl,original);
  assert.equal(JSON.stringify(F),before);
});

test('Brífing · dos bidones de 600 ml durante 2 h 31 min muestran cinco cuartos y el saldo al ml',()=>{
  const {api,S,F}=briefingFixture();
  const total=151*60000;
  S.tlSlow={...S.tlSlow,total,t:S.track.points.map((_,i)=>total*i/(S.track.points.length-1))};
  F.bottles=[1,2].map(()=>({ml:600,hc:60,na:480}));
  F.mlh=350;
  F.strategy={...settings.defaults,drinkPortion:1};
  F.tomas.push({ms:5400000,items:[{id:'gel',n:1,food:{id:'gel',name:'Gel',kind:'gel',hc:30,na:0}}]});
  const before=JSON.stringify(F),html=api.briefingHtml();
  assert.equal((html.match(/class="gl-pin rm-drink"/g)||[]).length,5);
  assert.match(html,/5 marcas de bebida/);
  assert.doesNotMatch(html,/1 trago|890 ml/);
  assert.match(html,/Bidón 1 · ¼ · 150 ml acumulados/);
  assert.match(html,/Bidón 1 · ½ · 300 ml acumulados/);
  assert.match(html,/Bidón 1 · ¾ · 450 ml acumulados/);
  assert.match(html,/Bidón 1 · vacío · 600 ml acumulados/);
  assert.match(html,/Bidón 2 · ¼ · 750 ml acumulados/);
  assert.match(html,/data-briefing-load>1,2 L</);
  assert.match(html,/data-briefing-need>881 ml</);
  assert.match(html,/131 ml desde la última marca/);
  assert.match(html,/En meta quedan 319 ml con 32 g HC/);
  assert.match(html,/Consumo total<\/span><strong>158 /);
  assert.equal(JSON.stringify(F),before);
  F.strategy.drinkPortion=2;
  assert.equal((api.briefingHtml().match(/class="gl-pin rm-drink"/g)||[]).length,2);
  delete F.strategy.drinkPortion;
  assert.doesNotMatch(api.briefingHtml(),/class="gl-pin rm-drink"|marcas de bebida/);
});

test('Brífing mide al ml la necesidad de cada tramo y avisa del déficit real',()=>{
  const {api,F,half}=briefingFixture();
  F.mlh=503;
  F.bottles=[{ml:500,hc:0,na:0}];
  F.refills=[{d:half,font:'Fuente'}];
  const html=api.briefingHtml();
  assert.match(html,/data-briefing-leg>503 ml</);
  assert.match(html,/Necesidad estimada<\/span><b data-briefing-need>1,006 L</);
  assert.match(html,/Faltan 3 ml hasta el km/);
});

test('Brífing muestra el objetivo horario aplicado, separado de las unidades del maillot',()=>{
  const {api,S,F}=briefingFixture();
  const tile=()=>api.briefingHtml().match(/class="bf-tile is-food[^]*?<\/button>/)[0];
  S.gphAuto=true;S.pace.intent='tempo';api.retime();
  assert.match(tile(),/75 g\/h <small>Motor<\/small>/);
  assert.match(tile(),/40 g en 2 uds\./);
  S.pace.intent='custom';api.retime();
  assert.match(tile(),/75 g\/h <small>Plan<\/small>/);
  S.gphAuto=false;S.gph=100;F.tomas=[];
  assert.match(tile(),/100 g\/h <small>Manual<\/small>[^]*Nada en el maillot/);
});

test('Brífing cuantifica el agua que falta hasta meta o hasta el primer suministro',()=>{
  const {api,F,half}=briefingFixture();
  F.bottles=[{ml:400,hc:0,na:0}];
  assert.match(api.briefingHtml(),/Faltan 600 ml hasta meta · Se acaba en el km/);
  F.refills=[{d:half,font:'Fuente'}];
  assert.match(api.briefingHtml(),/Faltan 100 ml hasta el km/);
  F.bottles[0].ml=600;
  assert.doesNotMatch(api.briefingHtml(),/Faltan \d+ ml/);
});

test('Brífing separa la recogida de la preparación en casa y avisa si no está confirmada',()=>{
  const {api,F,half}=briefingFixture();
  F.bottles=[{ml:500,hc:30,na:100},{ml:600,hc:60,na:360,pick:{d:half}}];
  const water=api.briefingWater(api.invData()), html=api.briefingHtml();
  assert.equal(water.assessment.state,'pending');
  assert.equal(water.firstD,half);
  assert.match(html,/data-briefing-load>500 ml</);
  assert.match(html,/data-briefing-leg>500 ml</);
  assert.match(html,/data-briefing-need>1 L</);
  assert.match(html,/Sin confirmar/);
  assert.match(html,/Al salir<\/span><strong>70 /);
  assert.match(html,/Sodio al salir<\/span><strong>200 /);
  assert.match(html,/data-briefing-progress>0\/3</);
  assert.match(html,/data-sec="briefing-stops"[\s\S]*1 recogida[\s\S]*data-inv="k-0"[\s\S]*Bidón de 600 ml/);
  assert.doesNotMatch(html.split('data-sec="briefing-stops"')[0],/data-inv="k-0"/);
});

test('Brífing restaura las marcas por ruta y día e invalida solo las cantidades modificadas',()=>{
  const {api,S,F,half}=briefingFixture();
  F.bottles.push({ml:400,hc:0,na:0,pick:{d:half}});
  const rows=api.invRows(api.invData()), st=api.inventoryState(rows);
  for(const row of rows) if(row.zone!=='coger')st.done[row.id]=true;
  api.store.set(api.K_INV(S.id),st);
  const reopened=api.briefingHtml();
  assert.match(reopened,/data-briefing-label>Preparado</);
  assert.match(reopened,/data-briefing-progress>4\/4</);
  assert.doesNotMatch(reopened,/data-inv="k-0" checked/);
  F.tomas[0].items[0].n++;
  const changed=api.briefingHtml();
  assert.match(changed,/data-briefing-progress>2\/5</);
  assert.match(changed,/data-inv="b-[^"]+" checked/);
  assert.doesNotMatch(changed,/data-inv="p-[^"]+" checked/);
  S.id='otra-ruta';
  assert.match(api.briefingHtml(),/data-briefing-progress>0\/5</);
  S.id='test';S.start+=86400000;
  assert.match(api.briefingHtml(),/data-briefing-progress>0\/5</);
});

test('Brífing calcula hasta el primer puesto oficial con agua y omite el inventario personal',()=>{
  const {api,S,F,half}=briefingFixture();
  Object.assign(F,{officialOnly:true,officialMlh:600,officialCapacity:750,officialGph:65});
  S.wps=[{type:'oficial',name:'Paso seco',d:half/2,water:false},
         {type:'oficial',name:'Puesto con agua',d:half,water:true}];
  const html=api.briefingHtml();
  assert.match(html,/Capacidad prevista/);
  assert.match(html,/data-briefing-load>750 ml</);
  assert.match(html,/data-briefing-leg>600 ml</);
  assert.match(html,/data-briefing-need>1,2 L</);
  assert.match(html,/Hidratos del plan · 130 g/);
  assert.match(html,/65 g\/h <small>Puestos<\/small>[^]*130 g de hidratos en los avituallamientos/);
  F.officialGph=0;
  assert.match(api.briefingHtml(),/0 g\/h <small>Puestos<\/small>/);
  assert.match(html,/Puesto con agua/);
  assert.doesNotMatch(html,/data-inv=|data-briefing-progress|Barrita de prueba/);
});

test('Brífing sin alimentación ofrece configurar la estrategia sin mostrar cantidades de otro plan',()=>{
  const {api,S}=briefingFixture();
  S.feeding=false;
  const html=api.briefingHtml();
  assert.match(html,/data-act="step-configure"/);
  assert.doesNotMatch(html.match(/class="bf-tile is-food[^]*?<\/button>/)[0],/g\/h/);
  assert.doesNotMatch(html,/data-briefing-(load|leg|need|progress)|data-inv=|Barrita de prueba/);
  assert.equal(S.feeding,false);
});

test('La campana avisa de los hidratos que faltan, igual que Nutrición',()=>{
  const {S,api}=dashboard('completa');
  const food=()=>[...api.noticeEntries()].filter(r=>r.id.startsWith('comida-')).map(r=>r.id);
  S.feeding=false;assert.deepEqual(food(),[]);
  S.feeding=true;S.gph=5;const low=food();S.gph=200;const high=[...api.noticeEntries()].find(r=>r.id==='comida-hidratos');
  assert.ok(!low.includes('comida-hidratos'));assert.match(high.text,/^Faltan [\d.]+ g de hidratos$/);assert.equal(high.source,'comida');assert.equal(high.level,'warn');
});

test('Menú: buscar, después de la salida y calibración real',()=>{
  const {S,api}=dashboard(), menu=api.menuHtml(), rest=menu.slice(menu.indexOf('mn-rest'));
  assert.match(menu,/id="pv-search"/);
  // Lo que ya está en la barra de abajo solo sale al buscarlo.
  assert.deepEqual([...rest.matchAll(/data-act="([^"]+)"/g)].map(m=>m[1]),['ride-pick','planner-link']);
  assert.match(menu,/0 de 3 salidas/);
  const key=R.timeCalibrationKey(S.pace);
  api.store.set('tv-tiempo-cal-v1',[1,2,3].map(i=>({key,id:String(Date.UTC(2026,11,i)),ratio:1.02,at:1})));
  assert.match(api.menuHtml(),/Tiempos ajustados a ti/);
  assert.match(api.menuHtml(),/1,02 · \+2 %/);
  assert.match(api.menuHtml(),/3 actividades comparables/);
  S.pace.ftp+=50;
  assert.match(api.menuHtml(),/0 de 3 salidas/);
});

test('Tiempo: conserva el nivel de riesgo con varios motivos, las cifras y el error de previsión',()=>{
  const {S,api}=dashboard();
  S.start=Date.UTC(2026,11,19,23);
  S.along=S.alongCentral=S.alongSlow=[{wind:42,gust:63,temp:2,feels:-4,rainProb:85,code:95,d:0,eta:S.start,rel:{kind:'cara'},outsideForecast:false}];
  S.wxErr='Error de previsión de prueba';
  const wx=api.tiempoData();
  assert.equal(wx.verdict.level,'bad');
  assert.ok(wx.verdict.reasons.length>1);
  assert.deepEqual([wx.stats.wind,wx.stats.gust,wx.stats.feels,wx.stats.pop],[42,63,-4,85]);
  assert.equal(wx.err,'Error de previsión de prueba');
});

test('Brífing: cantidades existentes y desglose de inventario sin modificar ninguna configuración',()=>{
  const {api}=dashboard(), inv={totals:{hc:95,na:200,bikeHc:30,pocketHc:65,stopHc:20,objective:150,rest:35}};
  const before=JSON.stringify(inv), html=api.briefingTotalsHtml(inv);
  assert.match(html,/115 <small>g/);
  assert.match(html,/200 <small>mg/);
  assert.match(html,/<small class="planner-note">Faltan 35 g para el objetivo<\/small>/);
  assert.match(html,/En la bici.*30 g/);
  assert.match(html,/En el maillot.*65 g/);
  assert.match(html,/En paradas.*20 g/);
  assert.equal(JSON.stringify(inv),before);
});

test('Un único veredicto detallado en Tiempo y sin repetición en Brífing',()=>{
  const {S,api,render}=dashboard();
  S.start=Date.UTC(2026,11,19,23);
  assert.match(render(''),/NO-GO/);
  const html=render('briefing');
  assert.doesNotMatch(html,/verdict-compact bad|pv-board|toptabs/);
  assert.match(html,/data-pv="back"/);
  assert.equal(api.tiempoData().verdict.level,'bad');
});

test('Registro: explica comparabilidad, valida la actividad y confirma el guardado sin duplicados',()=>{
  const {S,api}=dashboard(), X={c:{coverage:1,offFrac:0,warn:[],planMoving:3600000,realMoving:3672000,t0:Date.UTC(2026,0,1)},baselinePace:{...S.pace},head:null,group:false,comparable:false};
  X.calibrationPlan={calibrationModel:4,pace:X.baselinePace,source:'guardado',start:X.c.t0};
  X.calibrationReport={c:X.c,unknown:0,coverage:1,at:X.c.t0,distance:10000};
  S.cmp=X;
  assert.match(api.timeRegistration(X).reason,/Confirma/);
  assert.equal(api.registerTimeActivity(),false);
  X.comparable=true;
  X.group=true;assert.match(api.timeRegistration(X).reason,/grupo/);X.group=false;
  X.c.coverage=.97;X.calibrationReport.coverage=.97;assert.match(api.timeRegistration(X).reason,/firme/);X.c.coverage=1;X.calibrationReport.coverage=1;
  assert.ok(api.timeRegistration(X).sample);
  assert.equal(api.registerTimeActivity(),true);
  assert.equal(api.timeRegistration(X).saved,true);
  assert.equal(api.registerTimeActivity(),false);
  assert.equal(api.store.get('tv-tiempo-cal-v1',[]).length,1);
  X.calibrationReport.unknown=600000;
  assert.match(api.timeRegistration(X).reason,/firme/);
});


function forecastFixture(api, day, {speed=10,direction=0,storm=false}={}){
  const S=api.S;
  const times=Array.from({length:48},(_,i)=>day/1000+i*3600),fill=v=>times.map(()=>v);
  S.start=day+10*3600000;
  S.wx=S.samples.map(()=>({hourly:{time:times,wind_speed_10m:fill(speed),wind_direction_10m:fill(direction),wind_gusts_10m:fill(16),temperature_2m:fill(15),weather_code:fill(0),precipitation_probability:fill(10),apparent_temperature:fill(15)},daily:{sunrise:[day/1000+8*3600],sunset:[day/1000+17*3600]}}));
  if(storm)for(const w of S.wx){w.hourly.weather_code[8]=96;w.hourly.wind_speed_10m[8]=1;w.hourly.wind_gusts_10m[8]=3;}
  S.wxKey=api.wxKeyNow();api.retime();
}

// Leer los segundos reales del campo 253 de los mensajes record del curso FIT.
// El lector de rutas solo recupera posiciones y el de actividades rechaza cursos.
async function fitSeconds({blob}) {
  const view=new DataView(await blob.arrayBuffer()), definitions=[], times=[];
  let pos=view.getUint8(0);
  const end=pos+view.getUint32(4,true);
  while(pos<end){
    const header=view.getUint8(pos++), id=header&15;
    if(header&0x40){
      const global=view.getUint16(pos+2,true), fields=view.getUint8(pos+4);
      pos+=5;
      let size=0, timestamp=null;
      for(let i=0;i<fields;i++,pos+=3){
        if(global===20 && view.getUint8(pos)===253)timestamp=size;
        size+=view.getUint8(pos+1);
      }
      definitions[id]={size,timestamp};
    }else{
      const {size,timestamp}=definitions[id];
      if(timestamp!==null)times.push(view.getUint32(pos+timestamp,true));
      pos+=size;
    }
  }
  return times.map(t=>t-times[0]);
}

test('Motor GPT-6.3 Astra comparte los mismos tiempos y parada en FIT, GPX, Race Display y Analytics',async()=>{
  const {api,S}=dashboard(), stopIndex=100;
  S.surf={segs:[{d0:0,d1:S.track.distance,cls:'carretera'}]};
  S.wps.push({d:S.track.points[stopIndex].d,type:'oficial',name:'Avituallamiento',stop:3});
  forecastFixture(api,Date.UTC(2030,0,1),{speed:16,direction:90});
  const central=S.tlCentral, auto=S.tl, before=JSON.stringify(central);
  const study=api.precisionFor(), tl=api.referenceTimeline('precision');
  assert.ok(study.windMs>1000);
  assert.equal(tl.total,study.refined);
  assert.notEqual(Math.round(tl.total/1000),Math.round(central.total/1000));
  assert.equal((await fitSeconds(api.exportFIT())).at(-1),Math.round(auto.total/1000));

  S.exp.reference='precision';
  S.exp.times=true;
  const seconds=Array.from(tl.t,ms=>Math.round(ms/1000));
  seconds.splice(stopIndex+1,0,seconds[stopIndex]+180);
  assert.deepEqual(await fitSeconds(api.exportFIT()),seconds);
  const gpx=Array.from(api.exportGPX().text.matchAll(/<time>([^<]+)<\/time>/g),m=>Date.parse(m[1]));
  assert.deepEqual(gpx.map(t=>(t-gpx[0])/1000),Array.from(tl.t,ms=>Math.floor(ms/1000)));

  const pair=api.prepareRacePair('precision'), plan=decodeRacePlan(pair.plan.code);
  assert.equal(pair.plan.reference,'precision');
  assert.deepEqual(await fitSeconds(pair.fit),seconds);
  assert.equal(plan.total,seconds.at(-1));
  const stop=plan.rows.find(row=>row.stop);
  assert.equal(stop.t,seconds[stopIndex]);
  assert.equal(stop.stop,180);
  assert.equal(pair.analytics.raceId,plan.id);
  for(const snapshot of [api.analyticsPlan('precision'),pair.analytics]){
    assert.equal(snapshot.mode,'precision');
    assert.equal(snapshot.total,study.refined);
    assert.equal(snapshot.stops[0].ms,180000);
    assert.ok(Math.abs(snapshot.moving.at(-1)-tl.moving)<.001);
  }
  assert.equal(api.referenceTimeline('central'),central);
  assert.equal(JSON.stringify(S.tlCentral),before);
});

test('Mejor hora excluye tormentas y busca alternativas o declara ausencia de ventana',()=>{
  const {api,S}=dashboard(),day=new Date( Date.now()+86400000*2 );day.setHours(0,0,0,0);
  const t=+day;
  forecastFixture(api,t,{speed:8,direction:90,storm:true});
  assert.equal(api.departureCandidate(t+8*3600000).verdict.level,'bad');
  const best=api.bestOfDay(t);
  assert.ok(best);assert.equal(best.verdict.level,'go');
  S.start=best.st;api.retime();assert.equal(api.verdictData().level,'go');
  for(const w of S.wx)w.hourly.weather_code.fill(96);
  S.wx=[...S.wx];api.retime();assert.equal(api.bestOfDay(t),null);
});
test('Analytics: tres actividades iguales al horario con viento no alteran la cuarta previsión',()=>{
  const {api,S}=dashboard(),day=Date.UTC(2030,0,1);
  const rows=[];
  for(let n=0;n<3;n++){
    forecastFixture(api,day+n*86400000,{speed:10,direction:0});
    const p=api.analyticsPlan();
    assert.equal(p.calibrationModel,4);
    const ride=S.track.points.map((q,i)=>({...q,t:S.start+Math.round(S.tlCentral.t[i])}));
    const report=analyzeRide(p,ride);
    const sample=calibrationCandidate(report,p,{comparable:true});
    assert.ok(sample);
    assert.ok(Math.abs(sample.ratio-1)<.00001);
    rows.push(sample);
    assert.equal(calibrationCandidate(report,{...p,calibrationModel:undefined},{comparable:true}),null);
    assert.ok(calibrationCandidate(report,{...p,start:p.start+3600000},{comparable:true}));
  }
  assert.ok(Math.abs(R.timeCalibration(rows,S.pace).factor-1)<.00001);
  const legacy=rows.map(r=>({...r,key:JSON.stringify(JSON.parse(r.key).slice(1))}));
  assert.equal(R.timeCalibration(legacy,S.pace).n,0);
});

test('Próximos días: no recomienda una hora que el veredicto diario rechaza',()=>{
  const {api,S}=dashboard(),d=new Date(Date.now()+86400000*2);d.setHours(0,0,0,0);
  const day=+d;
  forecastFixture(api,day,{speed:8,direction:90,storm:true});
  const offsets=S.samples.map(q=>R.timeAt(S.track.points,S.tlSlow.t,q.d));
  const run=()=>R.bestDays(S.wx,S.samples,offsets,S.tlSlow.total,[day],{now:day-86400000,step:3600000,evaluate:st=>api.departureCandidate(st,S.samples,S.wx)})[0];
  const weekly=run();
  assert.ok(!weekly.none);
  assert.equal(api.departureCandidate(weekly.st).verdict.level,'go');
  for(const w of S.wx)w.hourly.weather_code.fill(96);
  assert.equal(run().none,true);
});



test('Los pasos de cada modo están ordenados y el rutómetro se abre sin plan ni red',()=>{
  const {S,render,api}=dashboard();
  S.wxErr='Sin cobertura';
  for(const mode of ['sencilla','rapida','completa']){
    S.view=mode;
    const h=render('');
    const steps=mode==='sencilla'?['1','2','3']:['1','2','3','4','5'];
    assert.deepEqual([...h.matchAll(/data-step="(\d)"/g)].map(m=>m[1]),steps);
    assert.match(h,/data-pv="roadbook"/);
    assert.match(h,/data-step="3"[^<]*<i[^>]*>–<\/i>Sin datos/);
    if(mode!=='sencilla'){
      assert.match(h,/data-step="4"[^<]*<i[^>]*>–<\/i>Sin plan/);
      assert.match(h,/data-step="5"[^<]*<i[^>]*>–<\/i>Sin plan/);
    }
    const book=api.bookData([]);
    assert.ok(Array.isArray(book.climbs));
    assert.equal(S.view,mode);
    assert.equal(S.feeding,false);
    // Sin previsión se dice: nunca se presenta como ausencia de viento.
    assert.equal(api.tiempoData().stats.wind,undefined);
    assert.equal(api.tiempoData().err,'Sin cobertura');
  }
});
test('v81 · una parada cambia el margen en ambos escenarios y avisa de la revisión de tomas',async()=>{
  const {S,render,api}=dashboard();
  S.wps=[{d:4100,type:'oficial',name:'A & B',food:'no',water:true,stop:3}];
  api.retime();
  await api.tacticaStart(); api.reviewNow();
  const central=S.tl.total, slow=S.tlSlow.total;
  S.arrivalGoal=S.start+slow+4*60000;
  assert.equal(api.cutoffResults().at(-1).margin,240000);
  S.wps[0].stop=13;api.retime();
  assert.equal(S.tl.total-central,600000);
  assert.ok(Math.abs(S.tlSlow.total-slow-600000)<30000);
  assert.equal(api.cutoffResults().at(-1).margin,-360000);
  assert.match(render(''),/6 min fuera del límite/);
  assert.match(api.pvChanged(),/Paradas modificadas · \+10 min/);
  assert.ok(api.rutaData().ruta.goals.some(g=>g.margin===-360000),'Ruta enseña la llegada tarde');
  api.reviewNow();
  assert.equal(api.pvChanged(),null);
  assert.match(render(''),/6 min fuera del límite/);
  S.arrivalGoal=null;
  assert.doesNotMatch(render(''),/fuera del límite/);
});
test('v81 · el ritmo cambia la revisión y mirar las ventanas no cambia el plan',async()=>{
  const {S,api,render}=dashboard();
  S.raw=Array.from({length:2201},(_,i)=>[41+i*.00045,0,320+Math.round(9*Math.sin(i/50))]);
  api.build();await api.tacticaStart();api.reviewNow();
  S.pace.ftp=205; api.retime();
  assert.match(api.pvChanged(),/Nuevo ritmo/);
  const before=JSON.stringify([S.tl.total,S.tlSlow.total,S.feeding,S.gph,S.wps,S.fuel]);
  api.rutaData();api.bookData([]);
  assert.equal(JSON.stringify([S.tl.total,S.tlSlow.total,S.feeding,S.gph,S.wps,S.fuel]),before);
  api.fuel().officialOnly=true;api.fuel().officialCapacity=0;api.retime();
  assert.match(render(''),/Capacidad insuficiente/);
});

test('v85 · simular no cambia la estrategia y aplicar respeta el modo oficial',()=>{
  const {S,api}=dashboard();
  S.feeding=true;
  const F=api.fuel();F.mlh=500;F.bottlesMode='manual';F.drinkMode='manual';
  const panel={outerHTML:''},button={closest:()=>panel,dataset:{v:'550'}};
  const forecast=()=>{S.along=S.alongSlow=[{temp:15}];S.wxErr='';S.wxStale=null;S.wxLoading=false;};
  forecast();
  api.chooseWaterRow(button,false);
  assert.match(panel.outerHTML,/Simulación/);assert.equal(F.mlh,500);
  api.chooseWaterRow(button,true);assert.equal(F.mlh,550);
  F.officialOnly=true;F.officialMlh=450;F.officialCapacity=750;forecast();
  button.dataset.v='600';
  api.chooseWaterRow(button,true);
  assert.equal(F.officialMlh,600);assert.equal(F.mlh,550);
  forecast();S.wxStale=1;
  assert.equal(api.waterComparison().data.range,null);
});

test('v89 · Crear estrategia integra el clima en automático y conserva el modo manual/oficial',async()=>{
  const {S,api}=dashboard();
  forecastFixture(api,Date.UTC(2030,0,1));
  assert.ok(api.waterComparison().data.climate);
  await api.tacticaStart();
  assert.equal(S.feeding,true);
  assert.equal(api.waterComparison().view.climateIntegrated,true);
  assert.match(api.tacticInfoHtml(),/Clima por tramos · integrado/);
  api.fuel().mlh=500;
  assert.equal(api.waterComparison().view.climateIntegrated,false);
  assert.match(api.tacticInfoHtml(),/Consumo manual/);
  api.fuel().mlh=null;S.wxStale=1;
  assert.equal(api.waterComparison().view.climateIntegrated,false);
  assert.match(api.tacticInfoHtml(),/Clima pendiente/);
  S.wxStale=null;api.fuel().officialOnly=true;
  assert.equal(api.waterComparison().view.climateIntegrated,false);
});

test('El contador general muestra lo destacado y cada aviso abre su apartado',()=>{
  const {S,api,render,dialog}=dashboard();
  const rows=R.noticeRows([
    {id:'corte',level:'bad',text:'Horario límite'},
    {id:'lluvia',level:'warn',text:'Lluvia'},
    {id:'agua-1',ref:'agua',level:'warn',text:'Agua pendiente'},
    {id:'sodio',ref:'sodio',level:'warn',text:'Sodio del plan'},
    {id:'plan',level:'warn',text:'Revisar ruta'}
  ],{},{plan:false});
  S.feeding=true;
  const bar=api.noticeButton(rows);
  assert.match(bar,/notice-count">4</);
  assert.doesNotMatch(bar,/data-source=|notice-split/);
  assert.match(bar,/Avisos del plan/);
  assert.deepEqual(rows.filter(r=>r.badge).map(r=>r.source),['ruta','tiempo','bidones','comida']);
  assert.deepEqual(rows.map(r=>api.noticeDestination(r)[0]),['!deadlines','tiempo','f-bidones','f-bidones','ruta']);
  assert.doesNotMatch(api.noticeButton([]),/notice-count|data-source/);
  assert.match(api.noticeButton([]),/Avisos del plan: 0 destacados/);
  S.arrivalGoal=S.start-60000;
  for(const view of ['sencilla','rapida','completa']){
    S.view=view;
    const home=render('');
    assert.equal((home.match(/data-act="notice-open"/g)||[]).length,1);
    assert.ok(home.indexOf('class="pv-glance"')<home.indexOf('class="dp-review"')&&home.indexOf('class="dp-review"')<home.indexOf('data-act="notice-open"'));
    assert.doesNotMatch(home,/data-pv="guide"|pv-search/);
    assert.match(home,/class="dp-review"[^>]*>[\s\S]*?data-act="notice-open"[\s\S]*?data-pv="cambios"/);
    assert.equal((home.match(/data-pv="cambios"/g)||[]).length,1);
    assert.doesNotMatch(home.match(/<section class="pv-sky dp-part" data-part="2">[\s\S]*?<\/section>/)[0],/notice-|Avisos del plan/);
  }
  assert.ok(api.avisosView().rows.some(r=>r.level==='bad'&&r.link[0]==='!deadlines'));
});

test('v100: el botón de estrategia no contiene estados de carga ni textos de proveedores',()=>{
 const {S,api,render}=dashboard();
 const get=html=>html.match(/<div class="tv-ui tv-strategy-bar">([\s\S]*?)<\/div>/)?.[1];
 const before=get(render());
 assert.ok(before);
 assert.match(before,/data-act="tactica" aria-label="Crear estrategia"/);
 assert.match(before,/tv-strategy-info/);
 assert.doesNotMatch(before,/OpenStreetMap|Cargando|Actualizando datos de la ruta/);
 S.fLoading=true; S.sLoading=true; S.wxLoading=true;
 const html=render();
 assert.equal(get(html),before);
 assert.match(html,/class="dp-check dp-alert [^"]*"[\s\S]*?role="status"/);
 assert.ok(api.noticeEntries().some(r=>r.loading));
 assert.ok(api.noticeEntries().some(r=>r.id==='data-osm-water'));
 S.fLoading=false;S.sLoading=false;S.wxLoading=false;S.fErr='Error de proveedor muy largo '+ 'x'.repeat(100);
 const failed=render();
 assert.equal(get(failed),before);
 assert.match(failed,/data-act="notice-open"[^>]*>[\s\S]+?notice-count/);
 assert.doesNotMatch(get(failed),/Error de proveedor/);
});

test('BTT · los cinco avisos repetidos se agrupan en frío y rachas, con evidencia de cada horario',()=>{
  const {S,api,render,dialog}=dashboard('sencilla');
  S.start=Date.UTC(2026,11,19,10);
  const point=(km,temp,feels,gust,delay=0)=>({d:km*1000,wind:30,windFrom:90,gust,temp,feels,code:2,rainProb:0,eta:S.start+km*200000+delay,rel:{kind:'cara'}});
  S.alongCentral=S.along=[point(0,12,6,40),point(5,10,1.3,53),point(9,11,3.8,46)];
  S.alongSlow=[point(0,12,6,40),point(5,10,2.1,49,60000),point(9,10,1.1,56,120000)];
  const weather=api.noticeEntries().filter(x=>x.category==='clima');
  assert.equal(weather.length,1);
  assert.match(api.noticeButton(weather),/notice-count">1</);
  assert.match(weather[0].text,/Conservador/);
  const events=weather[0].weatherDetails;
  assert.equal(events.length,2,JSON.stringify(events));
  for(const kind of ['cold','gust']){
    const r=events.find(x=>x.weatherEvent===kind);
    assert.equal(r.level,'warn');
    assert.match(r.text,/km 9 · Conservador/);
    assert.match(r.hint,/Central · km 5 · \d\d?:\d\d/);
    assert.match(r.hint,/Conservador · km 9 · \d\d?:\d\d/);
    assert.match(r.hint,kind==='cold'?/Aire 10 °C · Sensación 1 °C/:/Viento 30 km\/h · Rachas 56 km\/h/);
  }
  const main=render();
  assert.match(main,/10–12 <em>°C/);
  assert.match(main,/Sensación mín\.<\/small><strong>1 <em>°C/);
  assert.match(main,/Rachas máx\.<\/small><strong>53 <em>km\/h/);
  const shown=api.avisosView().rows.filter(r=>r.category==='clima');
  assert.equal(shown.length,1);
  assert.equal(shown[0].parts.length,2);
  S.riskOff={[weather[0].key]:true};
  S.alongSlow[2].eta+=60000;
  assert.equal(api.noticeEntries().find(r=>r.category==='clima').badge,false);
  S.exp.reference='slow';
  assert.match(render(''),/Rachas máx\.<\/small><strong>56 <em>km\/h/);
  const wx=api.tiempoData();
  assert.equal(wx.key,'slow');
  assert.ok(wx.rows.some(w=>w.gust===56&&Number.isFinite(w.feels)&&Number.isFinite(w.wind)));
});

test('Previsión desactivada, guardada o incompleta nunca figura como favorable',()=>{
  const {S,api,render}=dashboard('sencilla');
  S.start=Date.UTC(2026,11,19,10);
  S.alongCentral=S.along=S.alongSlow=[{d:0,eta:S.start,wind:14,windFrom:110,gust:24,code:0,rainProb:0,temp:11,feels:9}];
  S.wxStale=Date.now();
  assert.equal(api.verdictData().level,'warn');
  assert.equal(api.noticeEntries().filter(r=>r.category==='clima').length,1);
  S.wxStale=null;
  S.along[0].feels=null;
  S.along[0].rainProb=null;
  assert.equal(api.verdictData().level,'warn');
  const row=api.tiempoData().rows[0];
  assert.equal(row.temp,11);assert.equal(row.feels,null);assert.equal(row.pop,null,'lo que falta no es un cero');
  S.sources={weather:false};
  const off=api.tiempoData();
  assert.equal(off.off,true);assert.equal(off.best.s,'error');assert.equal(off.verdict,null);
  assert.equal(api.noticeEntries().filter(r=>r.weatherEvent).length,0);
});

test('v115 · al elegir un motor coinciden los horarios de la ruta, agua, tomas, FIT, TV1 y Analytics',async()=>{
  const {S,api}=dashboard('rapida');
  S.raw=Array.from({length:4001},(_,i)=>[41+i*5/111195,0,180+Math.max(0,Math.min(i-60,10))*.75]);
  Object.assign(S.pace,{profile:'mtb',terrain:'mtb',ftp:305,rider:70,bike:12,refillMin:0});
  S.feeding=true;
  api.build();
  S.surf={segs:[{d0:0,d1:5000,cls:'pista'},{d0:5000,d1:S.track.distance,cls:'carretera'}]};
  S.wps.push({d:S.track.points[500].d,type:'oficial',name:'Parada',stop:4});
  const f=api.fuel();
  f.mlh=560;
  f.bottlesMode='manual';
  const manual=JSON.stringify(f.bottles);
  forecastFixture(api,Date.UTC(2030,0,1),{speed:16,direction:90});
  const original=api.referenceTimeline('central').total,automatic=S.tl.total;
  const total={};
  for(const key of ['mtb','astra','mtb2','slow','mtb']){
    const expected=api.referenceTimeline(key).total;
    assert.equal(api.applyEngine(key),true);
    assert.equal(S.exp.engine,key);
    assert.equal(api.exportSettings(S.exp).engine,key);
    assert.equal(api.plannerRaceMode(),key);
    assert.equal(api.referenceTimeline('central').total,original);
    assert.equal(S.tl.total,expected);
    assert.equal(api.planTime(),S.tl.t);
    assert.equal(api.planTotal(),expected);
    assert.equal(S.tl.t.dw.reduce((ms,q)=>ms+q.ms,0),240000);
    assert.equal(api.plannerWeather().key,key);
    assert.equal(api.plannerWeather().tl.total,expected);
    assert.equal(api.drinkObj().need,560*expected/3600000);
    assert.equal(JSON.stringify(S.fuel.bottles),manual);
    assert.equal(S.fuel.mlh,560);
    const meals=api.foodSchedule().tomas;
    assert.ok(meals.length>0);
    for(const q of meals)assert.ok(Math.abs(R.timeAt(S.track.points,S.tl.t,q.d)-q.ms)<1);
    const mobile=api.mobileRoute();
    assert.equal(mobile.timeline.total,expected);
    assert.deepEqual(Array.from(mobile.mobileMeals,q=>q.ms),Array.from(meals,q=>q.ms));
    assert.equal(api.departureCandidate(S.start).schedule.total,expected);
    const pair=api.prepareRacePair(api.plannerRaceMode(),true);
    assert.equal(decodeRacePlan(pair.plan.code).total,Math.round(expected/1000));
    assert.equal((await fitSeconds(api.exportFIT())).at(-1),Math.round(expected/1000));
    assert.equal(pair.analytics.mode,key);
    assert.equal(pair.analytics.total,expected);
    assert.equal(pair.analytics.nutrition.meals.length,meals.length);
    assert.ok(Math.abs(api.routeWork().total-S.load.kJ)<1);
    total[key]=expected;
  }
  assert.equal(automatic,total.mtb,'en Automático, el recomendado');
  assert.notEqual(total.slow,total.mtb);
  assert.notEqual(total.mtb2,total.mtb);
  assert.notEqual(total.astra,total.mtb);
  assert.equal(api.applyEngine(''),true);
  assert.equal(S.exp.engine,undefined);
  assert.equal(S.tl.total,automatic);
  assert.equal(api.planTotal(),S.tlSlow.total);
});

test('v115 · conserva los ajustes originales, las previsualizaciones son reversibles y MTB exige una MTB',()=>{
  const {api,S}=dashboard('rapida');
  S.feeding=true;
  const before=JSON.stringify(S.exp);
  assert.equal(api.referenceTimeline('mtb'),null);
  assert.equal(api.applyEngine('mtb'),false);
  assert.equal(JSON.stringify(S.exp),before);
  S.exp.reference='precision';
  api.retime();
  const t=S.tl, prev=JSON.stringify(S);
  assert.ok(!api.stepScenarios().includes('value="mtb"'));
  assert.equal(JSON.stringify(S),prev);
  assert.equal(S.tl,t);
  assert.equal(api.planTotal(),S.tlSlow.total);
  assert.equal(api.exportSettings(S.exp).engine,undefined);
});

test('v115 · un relleno se decide con el motor elegido antes de añadir la pausa y conserva los datos manuales',()=>{
  const {S,api,F,half}=briefingFixture();
  S.pace.refillMin=5;
  F.refills=[{d:half,font:'Punto intermedio'}];
  const manual=JSON.stringify([F.bottles,F.tomas,F.refills]);
  for(const key of ['slow','precision','slow']){
    assert.ok(api.applyEngine(key));
    assert.equal(JSON.stringify([S.fuel.bottles,S.fuel.tomas,S.fuel.refills]),manual);
    assert.equal(S.tl.t.dw.length,1);
    assert.equal(S.tl.t.dw[0].d,half);
    assert.equal(S.tl.t.dw[0].ms,300000);
    assert.ok(Math.abs(S.tl.total-S.tlBase.total-300000)<30000);
    assert.ok(Math.abs(api.refillsNow()[0].ms-R.timeAt(S.track.points,S.tlBase.t,half))<10000);
    assert.ok(Math.abs(api.drinkObj().need-500*S.tl.total/3600000)<1);
  }
});

test('v115 · cambiar de bicicleta retira el motor MTB sin extenderlo a carretera ni gravel',()=>{
  const {api,S}=dashboard('sencilla');
  for(const key of ['mtb','mtb2'])for(const [profile,terrain] of [['road_endurance','road'],['gravel','gravel']]){
    Object.assign(S.pace,{profile:'mtb',terrain:'mtb'});
    api.retime();
    assert.ok(api.applyEngine(key));
    Object.assign(S.pace,{profile,terrain});
    api.retime();
    assert.equal(S.exp.engine,undefined);
    assert.equal(api.plannerRaceMode(),S.autoKey);
    assert.equal(S.exp.reference,undefined);
    assert.equal(api.referenceTimeline(key),null);
    assert.equal(S.tl,api.referenceTimeline(S.autoKey));
  }
});

test('v121 · la misma llegada se escribe igual en todas las pantallas',()=>{
  const {api,S}=dashboard();
  S.start=new Date(2030,0,1,9,0).getTime();
  // 2 h 42 min 35 s: la duración se lee 2 h 43 y la llegada tiene que ser 11:43.
  assert.equal(R.clockTime(S.start+(2*3600+42*60+35)*1000),'11:43');
  assert.equal(R.clockTime(S.start+(2*3600+42*60+25)*1000),'11:42');
  for(const seconds of [10,35,50]){
    const total=(2*3600+52*60+seconds)*1000, clock=R.clockTime(S.start+total);
    S.tlSlow={...S.tlSlow,total};
    assert.equal(api.arrivalMax(),clock);
    assert.equal(api.strategyArrival({start:S.start,total:total-600000,slow:total},true),clock);
  }
  // El redondeo también decide el día.
  S.start=new Date(2030,0,1,23,0).getTime();
  assert.equal(api.pvClock(S.start+(59*60+45)*1000),'00:00 (2/1)');
  for(const file of ['app.js','card.js','chuleta.js','race-mobile.js'])
    assert.doesNotMatch(fs.readFileSync(new URL('../'+file,import.meta.url),'utf8'),/toLocaleTimeString/,file+' usa R.clockTime');
});

test('v121 · Nueva ruta avisa de que la hora es provisional y el paso siguiente explica el cambio del firme',()=>{
  const {api,S}=dashboard('sencilla');
  assert.match(api.arriveHtml(),/Llegada provisional/);
  assert.match(api.arriveHtml(),/sin datos del firme/);
  assert.equal(api.surfaceEffect(S.tl),'');
  const before=S.tl.total;
  S.surf={segs:[{d0:0,d1:S.track.distance,cls:'sendero'}]};
  api.retime();
  const minutes=Math.round(S.tl.total/60000)-Math.round(before/60000);
  assert.ok(minutes>0);
  assert.equal(api.surfaceEffect(S.tl),'El firme de la ruta suma '+minutes+' min a la llegada.');
  S.sLoading=true;
  assert.match(api.surfaceEffect(S.tl),/con los tramos recibidos hasta ahora\.$/);
  S.sLoading=false;
  assert.doesNotMatch(api.arriveHtml(),/provisional|sin datos del firme/);
  // Sin consulta de firme no hay nada pendiente que anunciar.
  S.surf=null;S.sources=Wizard.preferences({surface:false});api.retime();
  assert.doesNotMatch(api.arriveHtml(),/provisional/);
});

test('v121 · los hidratos de una ruta nueva siguen la intensidad hasta que el ciclista elige',()=>{
  const {api,S}=dashboard(), pts=S.raw;
  const open=settings=>{api.loadRouteInputs('Ruta',pts,settings);api.build();return S.gph;};
  S.gph=100; // el objetivo de la ruta anterior no se hereda
  assert.equal(open(null),R.CARB_BANDS[S.pace.intent].mid);
  assert.equal(S.gphAuto,true);
  for(const intent of ['tempo','sweet','race','z2']){
    S.pace.intent=intent;api.retime();
    assert.equal(S.gph,R.CARB_BANDS[intent].mid);
  }
  S.pace.intent='custom';api.retime();
  assert.equal(S.gph,R.CARB_BANDS.z2.mid,'Personalizado conserva el último objetivo');
  S.gph=72;S.gphAuto=false;S.pace.intent='race';api.retime();
  assert.equal(S.gph,72);
  // Las rutas guardadas antes de este cambio conservan su cifra, aunque sea la inicial de entonces.
  const pace={...S.pace,intent:'z2'};
  assert.equal(open({id:'antigua',pace,gph:80}),80);
  assert.equal(S.gphAuto,false);
  assert.equal(open({id:'nueva',pace:{...pace,intent:'tempo'},gph:55,gphAuto:true}),75);
});

test('v147 · con el motor MTB los hidratos cuentan la duración y el terreno; con otro motor no',()=>{
  const {api,S}=dashboard();
  const pts=Array.from({length:1200},(_,i)=>[41+i*.00045,0,300+(i%80<40?i%40:40-i%40)*5]);
  api.loadRouteInputs('MTB',pts,null);api.build();
  Object.assign(S.pace,{profile:'mtb',terrain:'mtb',intent:'z2'});
  S.exp.engine=S.exp.reference='central';api.retime();
  assert.ok(S.load.movingMs>=R.MTB_FUEL.minMs);
  assert.equal(S.gph,55);
  S.exp.engine=S.exp.reference='mtb';api.retime();
  assert.equal(S.exp.engine,'mtb');
  assert.equal(S.gph,70);
  S.gph=60;S.gphAuto=false;api.retime();
  assert.equal(S.gph,60,'el objetivo elegido a mano se respeta');
});

test('v147 · el firme que llega después cambia los hidratos del motor MTB sin pedir actualizar la estrategia',async()=>{
  const {api,S,render}=dashboard();
  const pts=Array.from({length:1200},(_,i)=>[41+i*.00045,0,300+(i%80<40?i%40:40-i%40)*5]);
  api.loadRouteInputs('MTB',pts,null);
  S.pace={...S.pace,profile:'mtb',terrain:'mtb',intent:'z2'};S.stage='plan';
  S.exp.engine=S.exp.reference='mtb';
  api.build();
  await api.tacticaStart();
  assert.equal(S.gph,70);
  assert.match(render(),/data-act="llevar"/);
  const plan=JSON.parse(JSON.stringify(api.store.get('tv-ultima')));
  // OpenStreetMap descubre que buena parte es asfalto: baja el objetivo, pero no es un cambio del ciclista.
  const half=S.track.distance/2;
  S.surf={segs:[{d0:0,d1:half,cls:'carretera'},{d0:half,d1:S.track.distance,cls:'pista'}],at:Date.now()};
  api.retime();
  assert.equal(S.exp.engine,'mtb');
  assert.equal(S.gph,65);
  assert.match(render(),/data-act="llevar"/,'llega el firme');
  // Al reabrir, el firme tarda en cargar.
  api.loadRouteInputs('MTB',pts,plan);api.build();
  assert.equal(S.gphAuto,true);
  assert.match(render(),/data-act="llevar"/,'reabrir');
  // Elegir los gramos a mano sí es un cambio.
  S.gph=80;S.gphAuto=false;api.retime();
  assert.match(render(),/aria-label="Actualizar estrategia"/);
});

test('v121 · la tarjeta del día elegido y «Recomendado» proponen la misma hora',()=>{
  const {api,S}=dashboard(),d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()+2);
  const day=+d;
  forecastFixture(api,day,{speed:20,direction:0});
  // La previsión semanal ve el día igual a todas horas; la detallada mejora por la tarde.
  const weekly=JSON.parse(JSON.stringify(S.wx));
  for(const w of S.wx)w.hourly.wind_speed_10m.splice(13,2,4,4);
  S.wx=[...S.wx];api.retime();
  api.setWeek({json:weekly,samples:S.samples});
  const best=api.bestOfDay(day), rough=api.weekDays()[2], row=api.weekRows()[2];
  assert.ok(best);
  assert.notEqual(rough.st,best.st);
  assert.equal(row.st,best.st);
  assert.equal(row.day,day);
  assert.equal(row.maxWind,Math.max(...best.wx.map(w=>w.wind)));
  assert.equal(api.weekRows()[3].st,api.weekDays()[3].st,'Los demás días siguen con la semanal');
  // Si el detalle no encuentra franja, la tarjeta tampoco la ofrece.
  for(const w of S.wx)w.hourly.weather_code.fill(96);
  S.wx=[...S.wx];api.retime();
  assert.equal(api.bestOfDay(day),null);
  assert.equal(api.weekRows()[2].none,true);
  // Sin detalle disponible, la semanal es la única referencia.
  S.wxStale=Date.now();
  assert.equal(api.weekRows()[2].st,rough.st);
});

test('v121 · la portada solo ofrece actualizar cuando el ciclista ha cambiado algo',async()=>{
  const {api,S,render}=dashboard('sencilla');
  await api.tacticaStart();
  assert.match(render(),/data-act="llevar"/);
  // La previsión que llega después se recalcula sola.
  forecastFixture(api,Date.UTC(2030,0,1),{speed:20,direction:0});
  await api.tacticaStart();
  for(const w of S.wx)w.hourly.wind_speed_10m.fill(30);
  S.wx=[...S.wx];api.retime();
  assert.match(render(),/data-act="llevar"/);
  const changes=[()=>{S.start+=900000;},()=>{S.pace={...S.pace,ftp:S.pace.ftp+20};},()=>{S.gph+=5;},()=>{S.wps.push({d:3000,type:'otro',name:'Bar',stop:10});},()=>{S.view='completa';}];
  for(const change of changes){
    change();api.retime();
    assert.match(render(),/data-act="tactica" aria-label="Actualizar estrategia"/,String(change));
    await api.tacticaStart();
    assert.match(render(),/data-act="llevar"/,String(change));
  }
  // Las estrategias guardadas antes no tienen esta huella: se comparan con la del ritmo.
  delete S.strategyRevision.inputStamp;
  assert.match(render(),/data-act="llevar"/);
  S.start+=900000;api.retime();
  assert.match(render(),/Actualizar estrategia/);
});

test('v121 · reabrir una ruta recién creada no pide actualizar la estrategia',async()=>{
  for(const bike of [{profile:'road_endurance',terrain:'road'},{profile:'mtb',terrain:'mtb',mtbTrail:'technical'}]){
    const {api,S,render}=dashboard(), pts=S.raw;
    api.loadRouteInputs('Ruta',pts,null);
    S.pace={...S.pace,...bike};S.stage='plan';
    api.build();
    await api.tacticaStart();
    assert.match(render(),/data-act="llevar"/);
    const plan=JSON.parse(JSON.stringify(api.store.get('tv-ultima')));
    api.loadRouteInputs('Ruta',pts,plan);
    api.build();
    assert.match(render(),/data-act="llevar"/,bike.profile);
  }
});

// Nombres de los puntos de curso (mensaje 32) de un FIT generado por la app.
async function fitPoints(file){
  const view=new DataView(await file.blob.arrayBuffer()),definitions=[],names=[];
  let pos=view.getUint8(0);
  const end=pos+view.getUint32(4,true);
  while(pos<end){
    const header=view.getUint8(pos++),id=header&15;
    if(header&0x40){
      const global=view.getUint16(pos+2,true),fields=view.getUint8(pos+4);
      pos+=5;
      let size=0,name=null;
      for(let i=0;i<fields;i++,pos+=3){
        if(global===32&&view.getUint8(pos)===6)name=size;
        size+=view.getUint8(pos+1);
      }
      definitions[id]={size,name};
    }else{
      const {size,name}=definitions[id];
      if(name!==null)names.push(String.fromCharCode(...new Uint8Array(view.buffer,pos+name,16)).replace(/\0.*$/s,''));
      pos+=size;
    }
  }
  return names;
}

test('El FIT avisa una sola vez al recoger un bidón junto a una fuente',async()=>{
  const {api,S,F}=briefingFixture();
  S.fountains={elements:[{type:'node',id:123,lat:41.045,lon:0,tags:{amenity:'drinking_water',name:'Fuente prueba'}}],at:Date.now()};
  const d=S.track.points[100].d;
  Object.assign(S.exp,{wps:false,climbs:false,walls:false,tomas:true,fuentes:true});
  F.bottles=[{ml:500,hc:0,na:0},{ml:600,hc:0,na:0,pick:{d}}];
  F.drinkMode='manual';F.refills=[];
  const water=async()=>(await fitPoints(api.exportFIT())).filter(n=>/bid|Fuente|Agua/.test(n));
  assert.equal((await water()).length,1);
  // Sin el aviso del bidón, la fuente sigue sin estar marcada y no sale.
  S.exp.tomas=false;
  assert.equal((await water()).length,0);
  // Rellenar y recoger en el mismo sitio son dos acciones distintas.
  S.exp.tomas=true;F.refills=[{d}];
  assert.equal((await water()).length,2);
});

test('El FIT vinculado lleva los mismos avisos que el normal con comida por kJ y bebida en el campo',async()=>{
  const {api,S,F}=briefingFixture();
  Object.assign(S.exp,{wps:true,climbs:false,walls:false,tomas:true,fuentes:true,times:true});
  F.tomas=null;F.habits=null;
  for(const mode of ['off','time','kj','adaptive']){
    F.strategy={enabled:mode!=='off',mode:mode==='off'?'kj':mode,firstKj:50,everyKj:50,firstMin:10,everyMin:10,backupMin:20,budget:0,reserve:0,live:true,drinkPortion:1,drinkDisplay:true};
    const pair=api.prepareRacePair('central',true),linked=await fitPoints(pair.fit);
    assert.deepEqual(linked,await fitPoints(api.exportFIT('central')),mode);
    assert.ok(linked.some(n=>/^Beber/.test(n)),mode);
    const cues=pair.displayData.cues;
    assert.equal(linked.filter(n=>/^Beber/.test(n)).length,cues.filter(c=>c.type==='Q').length,mode);
    assert.ok(cues.some(c=>c.type==='F'),mode);
    assert.equal(pair.displayData.work?.count||0,0,mode);
    // Las rutas antiguas conservan los mismos avisos de fracción en v63.
    F.strategy.drinkDisplay=false;
    const old=api.prepareRacePair('central',true).displayData.cues;
    assert.deepEqual(old,cues,mode);
  }
  // Quitar la bebida la quita de los dos sitios y conserva la comida.
  S.exp.bebida=false;
  const pair=api.prepareRacePair('central',true),names=await fitPoints(pair.fit);
  assert.ok(names.length&&!names.some(n=>/^Beber/.test(n)));
  assert.deepEqual([...new Set(pair.displayData.cues.map(c=>c.type))],['F']);
});

test('Preparar el Garmin v63 comparte la misma estrategia y solo el encargado de las tomas avisa',async()=>{
  const {api,S,F,half}=briefingFixture();
  Object.assign(S.exp,{wps:true,climbs:false,walls:false,tomas:true,fuentes:true,times:true,bebida:true});
  F.tomas=null;F.habits=null;
  F.strategy={enabled:true,mode:'kj',firstKj:50,everyKj:50,firstMin:10,everyMin:10,backupMin:20,budget:0,reserve:0,live:true,drinkPortion:1,drinkDisplay:false};
  S.wps.push({d:half,name:'Puesto A',type:'oficial',water:false,stop:0});
  const plain=await fitPoints(api.exportFIT('central'));
  const original=api.prepareRacePair('central',true);
  assert.ok(plain.some(n=>n.startsWith('Beber')));
  for(const owner of ['fit','display']){
    const snap=api.buildRacePair('central',owner);
    const {decoded,code}=api.studioTransfer(snap,{autoClimb:true,fields:[0,0],profile:true});
    const names=await fitPoints(snap.fit);
    assert.equal(snap.plan.code,original.plan.code);
    assert.equal(snap.fit.stamp===original.fit.stamp,owner==='fit');
    assert.equal(Buffer.from(await snap.fit.blob.arrayBuffer()).includes('TV'+snap.plan.id+' RD '),owner==='display');
    assert.equal(code.slice(3,6),original.plan.id);
    assert.equal(decoded.edge63.fitAlerts,owner==='fit');
    assert.ok(decoded.cues.some(x=>x.type==='Q'));
    assert.ok(decoded.stops.some(x=>x.type==='U'&&x.d===Math.round(half)));
    assert.ok(names.includes('Puesto A'));
    if(owner==='fit')assert.deepEqual(names,plain);
    else assert.equal(names.some(n=>n.startsWith('Beber')),false);
    assert.deepEqual(await fitPoints(api.exportFIT('central')),plain);
  }
});

test('El recordatorio de avisos solo sale al llegar a 200 y se pueden quitar los puertos pequeños',async()=>{
  const {api,S}=dashboard();
  Object.assign(S.exp,{wps:true,climbs:true,walls:false,tomas:false,fuentes:false});
  // Un puerto de cada categoría y uno sin ella; 5 % constante.
  const climbs=[1000,2500,4000,8000,14000,20000].map((length,i)=>({start:i*100,end:i*100+50,length,avg:.05,gain:length*.05,score:length*5}));
  S.climbs=climbs;
  const points=n=>{S.wps=Array.from({length:n},(_,i)=>({d:1000+i*20,type:'otro',name:'P'+i}))};
  points(199-climbs.length);
  assert.doesNotMatch(api.fitAlertsHtml(),/data-fit-limit/);
  assert.match(api.fitAlertsHtml(),/199 de 200 avisos/);
  points(200-climbs.length);
  assert.match(api.fitAlertsHtml(),/data-fit-limit/);
  points(210);
  assert.match(api.fitAlertsHtml(),/Quedan fuera 16,/);
  points(3);
  const cats=climbs.map(c=>String(api.catOf(c)));
  for(const max of [5,4,3,2,1]){
    S.exp.climbCat=max;
    const kept=cats.filter(c=>c==='HC'||(Number(c)||5)<=max);
    assert.equal(api.exportClimbs().length,kept.length,'categoría '+max+' de '+cats);
    assert.equal((await fitPoints(api.exportFIT())).length,3+kept.length);
  }
  assert.ok(new Set(cats).size>=4,cats.join());
  points(1);
  assert.doesNotMatch(api.fitAlertsHtml(),/<details[^>]* open/,'plegado si no se llega al límite');
  points(210);
  assert.match(api.fitAlertsHtml(),/<details[^>]* open/);
  // De serie va todo; el «no» heredado de versiones anteriores no cuenta, el elegido desde v144 sí.
  assert.equal(api.exportSettings().climbs,true);
  assert.equal(api.exportSettings({climbs:false}).climbs,true);
  assert.equal(api.exportSettings({climbs:false,bebida:true}).climbs,false);
  assert.equal(api.exportSettings({climbCat:3}).climbCat,3);
  assert.equal(api.exportSettings({climbCat:'x'}).climbCat,5);
});

test('Al FIT solo llegan las fuentes marcadas en el Planner, una vez cada una',async()=>{
  const {api,S,F}=briefingFixture();
  Object.assign(S.exp,{climbs:false,walls:false,tomas:true});
  const at=[20,60,100,140,180];
  S.fountains={elements:at.map((i,k)=>({type:'node',id:k+1,lat:41+i*.00045,lon:0,tags:{amenity:'drinking_water',name:'Fuente '+k}})),at:Date.now()};
  const water=async()=>(await fitPoints(api.exportFIT())).filter(n=>/Fuente|Agua|agua/.test(n)).length;
  assert.equal(await water(),0);
  // La antigua opción «Todas las fuentes» de una ruta guardada ya no añade las que no se marcaron.
  S.exp=Object.assign(api.exportSettings({fuentesAll:true}),{climbs:false,walls:false,tomas:true});
  assert.equal(await water(),0);
  F.refills=at.slice(0,4).map(i=>({d:S.track.points[i].d}));
  assert.equal(await water(),4);
  // Añadirla a la ruta, con o sin relleno previsto, también es un solo aviso.
  F.refills=[];F.tomas=null;
  for(const refill of [false,true]){
    api.savePoi('water','2',5,refill);
    assert.equal(await water(),1,'relleno '+refill);
  }
  api.savePoi('water','2',0,false);
  F.refills=[{d:S.track.points[60].d}];
  assert.equal(await water(),1);
  // Al desmarcar las fuentes no reaparecen como «Rellenar agua».
  S.exp.wps=false;S.exp.fuentes=false;
  assert.equal(await water(),0);
});

test('v149 · elegir motor en la configuración da el mismo horario que calcularlo desde cero',()=>{
  const {S,api}=dashboard('completa');
  // Con bidones y rellenos automáticos el motor también cambia las paradas.
  S.feeding=true;
  S.stage='strategy';
  Object.assign(S.pace,{profile:'mtb',terrain:'mtb',refillMin:5});
  api.setUpdate(()=>{});
  api.retime();
  const shape=()=>JSON.stringify([S.tl.total,S.tl.moving,S.tl.t.dw,S.tlCentral.total,S.tlSlow.total,S.gph,S.load,S.stopsKey]);
  for(const key of ['motion','mtb','astra','mtb2','slow','','mtb']){
    api.pickEngine(key,S.pace,false);
    assert.equal(S.exp.engine,key||undefined);
    const quick=shape();
    api.retime();
    assert.equal(shape(),quick,key||'automático');
  }
  api.pickEngine('mtb',{...S.pace,mtbTrail:'technical'});
  const hard=shape();
  api.retime();
  assert.equal(shape(),hard);
  assert.equal(S.pace.mtbTrail,'technical');
  // Un motor que no vale para la bici no se aplica.
  api.pickEngine('road');
  assert.equal(S.exp.engine,'mtb');
});

test('Astra MTB aplica una sola vez el ajuste de gasto y explica el sendero de la opción activa',()=>{
  const {S,api}=dashboard('sencilla');
  Object.assign(S.pace,{profile:'mtb',terrain:'mtb',intent:'z2',ftp:300,rider:70,bike:12});
  S.surf={segs:[{d0:0,d1:5000,cls:'sendero'}]};
  S.stage='strategy';
  api.setUpdate(()=>{});
  api.retime();
  api.pickEngine('astra',{...S.pace,mtbTrail:'technical'});
  assert.equal(S.exp.engine,'astra');
  const why=api.engineWhy('astra',S.pace);
  assert.match(why,/5 km de sendero/);
  assert.match(why,/sendero técnico \(\d+ min\)/);
  assert.match(why,/firme sin confirmar/);
  assert.doesNotMatch(api.engineWhy('astra',{...S.pace,mtbTrail:'flow'}),/sendero técnico/);
  assert.equal(api.engineWhy('astra',S.pace),why);
  const original=api.routeWork().total,watts=Array.from(S.tl.seg.w),time=S.tl.total;
  const row={kind:'up',distance:5000,realMs:1000000,rawMs:1000000,predictedMs:1000000,baseMs:1000000,rawW:200,realW:220,elasticity:-.8};
  const m={version:1,profile:'mtb',intent:'z2',ftp:300,kg:82,routeMs:3600000,rows:[row]};
  api.setMotionHistory([1,10,20].map(at=>({at,end:at+1,m})));
  api.retime();
  for(let i=0;i<3;i++){
    const tl=api.referenceTimeline('astra');
    assert.equal(tl.total,time);
    assert.deepEqual(Array.from(tl.seg.w),watts);
    assert.equal(tl.seg.energy,1.1);
    assert.ok(Math.abs(api.routeWork().total-original*1.1)<1e-6);
    assert.equal(api.analyticsPlan('astra').energy,1.1);
  }
  api.pickEngine('astra',{...S.pace,mtbTrail:'flow'});
  assert.doesNotMatch(api.engineWhy('astra',S.pace),/sendero técnico/);
  assert.ok(S.tl.total<time);
});

test('v149 · un cambio de ritmo no reutiliza el horario anterior al previsualizar motores',()=>{
  const {S,api}=dashboard('completa');
  S.feeding=true;S.stage='strategy';S.pace.refillMin=5;
  api.retime();
  const before=api.engineTimeline('slow').total;
  S.pace.ftp=Math.round(S.pace.ftp*1.3);
  api.retime();
  const after=api.engineTimeline('slow').total;
  assert.ok(after<before*.95);
  api.setUpdate(()=>{});
  api.pickEngine('slow');
  assert.ok(Math.abs(S.tl.total-after)<1);
});

test('v149 · «Elegir motor» recomienda y compara sin cambiar nada del plan',()=>{
  for(const [profile,terrain,best,count] of [['mtb','mtb','mtb',4],['gravel','gravel','motion',2],['road_endurance','road','road',3]]){
    const {S,api}=dashboard('sencilla');
    Object.assign(S.pace,{profile,terrain});
    S.stage='strategy';
    api.retime();
    const plan=JSON.stringify(S),tl=S.tl;
    const closed=api.stepEngines();
    assert.equal(closed.body,undefined,'cerrada no calcula los motores');
    assert.match(closed.detail,/^Recomendado: Motor /);
    assert.equal(api.adviceNow().key,best);
    S.open['step-scenarios']=true;
    const compact=api.stepEngines().body;
    assert.match(compact,/Motor recomendado[^]*Llegada[^]*kJ[^]*Usar recomendado[^]*Comparar motores/);
    assert.doesNotMatch(compact,/name="engine"/);
    assert.match(compact,/Margen conservador/);
    S.stepSession={enginesExpanded:true};
    const html=api.stepEngines().body;
    delete S.stepSession;
    delete S.open['step-scenarios'];
    assert.equal(JSON.stringify(S),plan);
    assert.equal(S.tl,tl);
    assert.equal(html.match(/name="engine"/g).length,count+1);
    assert.match(html,/name="engine" value="" aria-label="Automático" checked/);
    assert.equal(html.match(/ checked/g).length,1);
    assert.equal(html.match(/<em>Recomendado<\/em>/g).length,1);
    assert.equal(html.match(/class="engine-verdict"/g).length,count);
    assert.doesNotMatch(html,/undefined|NaN|is-primary/);
  }
});

test('v149 · la confianza de la configuración es la misma que la de Ruta e indica cómo subirla',()=>{
  const {S,api,render}=dashboard('sencilla');
  S.stage='strategy';S.open['step-confidence']=true;
  const {detail,body}=api.stepConfidence(api.planDiagnostics());
  assert.equal(detail,'Para subir a media: completa la previsión y el firme.');
  for(const [act,text] of [['analytics-open','Incluir actividades en Analytics'],['pace-ok','Mis datos son correctos'],['step-data','Revisar datos y buscadores']])
    assert.ok(body.includes(`data-act="${act}">${text}<`),text);
  assert.ok(trustHtml({trust:api.confidenceNow()}).includes(detail));
  Object.assign(S.pace.ok,{ftp:true,rider:true,bike:true,profile:true});
  assert.doesNotMatch(api.stepConfidence(api.planDiagnostics()).body,/pace-ok/);
});

test('Un solo Astra en Planner, Tiempo y al guardar la referencia de Analytics',()=>{
  assert.equal(R.STRATEGY_ENGINES.astra,'GPT 6.3 Astra Mountain Bike');
  const {api,S,dialog}=dashboard('sencilla');
  for(const [profile,terrain,key,other] of [
    ['mtb','mtb','astra','precision'],['gravel','gravel','precision','astra'],
    ['road_aero','road','precision','astra'],['mtb','mtb','astra','precision']
  ]){
    Object.assign(S.pace,{profile,terrain});
    api.retime();
    const expected=R.selectableEngines(S.pace);
    assert.equal(expected.filter(k=>/Astra/.test(R.STRATEGY_ENGINES[k])).length,1);
    assert.equal(expected[0],key);
    assert.ok(!expected.includes('slow'));
    assert.ok(!expected.includes('central')&&!expected.includes(other));
    assert.equal(api.applyEngine(other),false);
    assert.equal(api.applyEngine('central'),false);
    S.open['step-scenarios']=true;S.stepSession={enginesExpanded:true};
    for(const [html,list] of [[api.stepEngines().body,['',...expected]],[api.stepScenarios(),expected]]){
      const keys=Array.from(html.matchAll(/name="(?:engine|scenario)" value="([^"]*)"/g),m=>m[1]);
      assert.deepEqual(keys,list);
    }
    api.setTableMode(other);
    const wx=api.tiempoData();
    assert.equal(wx.mode,wx.key);
    assert.deepEqual(Array.from(wx.modes,pair=>pair[0]),['slow',...expected]);
    api.setTableMode('central');
    assert.equal(api.tiempoData().mode,wx.key);
    api.analyticsSavePicker();
    assert.ok(dialog.innerHTML.includes(R.STRATEGY_ENGINES[key]));
    assert.ok(!dialog.innerHTML.includes(R.STRATEGY_ENGINES[other]));
    assert.ok(!dialog.innerHTML.includes('Plan central'));
  }
});

test('Al recalcular, Astra se adapta a la bici sin pisar la referencia alternativa ni el mapa de precisión',()=>{
  const {api,S}=dashboard('sencilla');
  Object.assign(S.pace,{profile:'mtb',terrain:'mtb'});
  const old={engine:'precision',reference:'slow',vpOff:true};
  S.exp=api.exportSettings(old);
  S.mode='precision';
  api.retime();
  assert.equal(S.exp.engine,'astra');
  assert.equal(S.exp.reference,'slow');
  assert.equal(S.exp.vpOff,true);
  assert.equal(S.mode,'precision');
  assert.ok(api.precisionFor().sectors.length);
  assert.ok(S.tl.astra);
  assert.equal(old.engine,'precision');
  const first=S.tl.total;
  for(const [profile,terrain] of [['road_endurance','road'],['gravel','gravel']]){
    Object.assign(S.pace,{profile,terrain});
    api.retime();
    assert.equal(S.exp.engine,'precision');
    assert.equal(S.exp.reference,'slow');
    assert.equal(S.tl,api.referenceTimeline('precision'));
    assert.equal(S.tl.astra,undefined);
    Object.assign(S.pace,{profile:'mtb',terrain:'mtb'});
    api.retime();
    assert.equal(S.exp.engine,'astra');
    assert.equal(S.tl.total,first);
  }
  S.exp=api.exportSettings({reference:'precision'});
  api.retime();
  assert.equal(S.exp.engine,undefined);
  assert.equal(S.exp.reference,'astra');
  assert.equal(S.tl,api.referenceTimeline(S.autoKey));
  assert.equal(api.plannerRaceMode(),'astra');
});

test('La consulta de una referencia histórica MTB no actualiza la previsión de Astra de esa salida',()=>{
  const {api,S}=dashboard('sencilla');
  Object.assign(S.pace,{profile:'mtb',terrain:'mtb'});
  S.raceView=true;
  S.exp=api.exportSettings({engine:'precision',reference:'precision'});
  api.retime();
  const frozen=api.analyticsPlan('precision');
  const before=JSON.stringify(frozen);
  assert.equal(S.exp.engine,'precision');
  assert.equal(S.exp.reference,'precision');
  assert.equal(S.tl,api.referenceTimeline('precision'));
  assert.equal(S.tl.total,frozen.total);
  S.raceView=false;
  api.retime();
  assert.equal(S.exp.engine,'astra');
  assert.equal(S.exp.reference,'astra');
  assert.equal(api.analyticsPlan('astra').mode,'astra');
  assert.equal(JSON.stringify(frozen),before);
});

test('v180 · el margen sigue al motor, conserva las paradas y llega a Garmin sin convertirse en candidato',()=>{
  const {api,S}=dashboard('sencilla');
  S.wps.push({d:S.track.points[50].d,type:'oficial',name:'Parada',stop:4});
  for(const [profile,terrain] of [['mtb','mtb'],['road_endurance','road'],['gravel','gravel']]){
    Object.assign(S.pace,{profile,terrain});api.retime();
    const keys=R.selectableEngines(S.pace);
    for(const key of keys){
      assert.ok(api.applyEngine(key,S.pace,true));
      const base=api.referenceTimeline(key),slow=S.tl;
      assert.equal(S.exp.engine,'slow');
      assert.equal(S.exp.marginBase,key);
      assert.equal(api.exportSettings(S.exp).marginBase,key);
      assert.equal(api.planTime(),slow.t);
      assert.ok(slow.total>base.total);
      assert.ok(Math.abs(slow.total-base.moving*S.timeRange.slowFactor-240000)<1);
      const pair=api.prepareRacePair(api.plannerRaceMode(),true);
      assert.equal(decodeRacePlan(pair.plan.code).total,Math.round(slow.total/1000));
      assert.equal(pair.analytics.total,slow.total);
      assert.deepEqual(pair.analytics.contest.rows.map(r=>r.key).sort(),[...keys].sort());
      const predicted=pair.analytics.contest.rows.find(q=>q.key===key).dt.reduce((a,b)=>a+b,0);
      assert.ok(Math.abs(predicted-base.moving)<1,'las previsiones nunca incluyen el margen');
      assert.ok(api.applyEngine(key,S.pace,false));
      assert.equal(S.exp.marginBase,undefined);
      assert.ok(Math.abs(base.total-S.tl.total)<1);
    }
  }
});

test('v180 · las referencias previas a la salida contienen los motores compatibles y se comparan al importar',()=>{
  const {S,api}=dashboard('sencilla');
  for(const [profile,terrain] of [['mtb','mtb'],['gravel','gravel'],['road_aero','road']]){
    Object.assign(S.pace,{profile,terrain});api.retime();
    const mode=api.adviceNow().key;
    for(const source of ['guardado','gpx','fit','race']){
      const plan=api.analyticsPlan(mode,source);
      const keys=R.selectableEngines(S.pace).sort();
      assert.deepEqual(plan.contest.rows.map(r=>r.key).sort(),keys);
      const ride=plan.points.map((q,i)=>({...q,t:plan.createdAt+10000+Math.round(plan.moving[i])}));
      const report=analyzeRide(plan,ride);
      assert.deepEqual(report.contest.rows.map(r=>r.key).sort(),keys);
      assert.ok(report.contest.rows.find(r=>r.key===mode).error<.01);
    }
    assert.equal(api.analyticsPlan(mode,'reconstruido').contest,undefined);
  }
});

test('v180 · la elección rápida solo retira el MTB original cuando lo superan en salidas similares',()=>{
  const {S,api}=dashboard('sencilla');
  Object.assign(S.pace,{profile:'mtb',terrain:'mtb'});
  S.surf={segs:[{d0:0,d1:S.track.distance,cls:'pista'}]};
  api.retime();
  const kind=api.adviceNow().kind;
  assert.equal(kind,'mtb-track');
  const history=Array.from({length:5},(_,i)=>({at:100+i,end:101+i,profile:'mtb',
    contest:{version:1,kind,rows:['astra','motion','mtb','mtb2'].map((key,j)=>({key,error:2+2*j}))}}));
  api.setContestHistory(history.slice(0,4));api.retime();
  assert.equal(S.autoKey,'mtb');
  assert.match(api.stepScenarios(),/value="mtb"/);
  api.setContestHistory(history);api.retime();
  assert.equal(S.autoKey,'astra');
  assert.equal(S.tl,api.referenceTimeline('astra'));
  assert.doesNotMatch(api.stepScenarios(),/value="mtb"/);
  S.open['step-scenarios']=true;
  S.stepSession={enginesExpanded:true};
  assert.match(api.stepEngines().body,/value="mtb"[^]*Histórico/);
  assert.ok(api.applyEngine('mtb'));
  assert.equal(S.exp.engine,'mtb');
  assert.match(api.stepScenarios(),/value="mtb" checked/);
  api.setContestHistory([]);api.retime();
  assert.equal(S.autoKey,'mtb');
  assert.equal(S.exp.engine,'mtb');
});

test('Una ruta guardada consulta solo el bosque que le falta y respeta previsión desactivada, caché y plan confirmado',async()=>{
  const {S,api}=dashboard('sencilla'),d1=S.full.distance,key=S.id+'|n';
  const old={at:1,segs:[{d0:0,d1,cls:'pista'}],quality:[],detail:[{d0:0,d1,k:'d'}]};
  api.store.set('tv-superficie',{[key]:old});
  let calls=0;
  api.coverMap(async()=>{calls++;return [{d0:0,d1,wooded:true}]});
  S.sources={weather:false};
  await api.fetchSurface();
  assert.equal(calls,0);
  assert.equal(api.planDiagnostics().extraSources[0].status,'off');
  S.sources={weather:true};
  S.stage='plan';
  S.exp.engine='precision';
  forecastFixture(api,Date.UTC(2030,0,1),{speed:20});
  await api.tacticaStart();
  const total=S.tl.total;
  await api.fetchSurface();
  assert.equal(calls,1);
  assert.equal(S.tl.total,total);
  assert.equal(S.surf.forest,undefined);
  assert.equal(S.pendingSurface.forestChanged,true);
  assert.equal(S.pendingSurface.candidate.detail[0].k,'d');
  assert.match(api.planDiagnostics().extraSources[0].detail,/pendiente de comparar/);
  api.reviewSurface();
  api.resolveSurface(true);
  assert.equal(S.surf.forest[0].wooded,true);
  await api.fetchSurface();
  assert.equal(calls,1);
  assert.equal(api.planDiagnostics().extraSources[0].status,'ok');
});

test('Un mapa lento no retrasa el firme y una consulta cancelada no cambia la ruta',async()=>{
  const {S,api}=dashboard('sencilla'),d1=S.full.distance;
  const late=Promise.withResolvers(),ctl=new AbortController();
  api.coverMap(()=>late.promise);
  const geometry=S.raw.map(([lat,lon])=>({lat,lon}));
  api.delayOverpass(Promise.resolve({json:{elements:[{type:'way',id:55,tags:{highway:'path'},geometry}]}}));
  const finished=api.fetchSurface(false,ctl.signal);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(S.sLoading,false);
  assert.ok(S.surf.segs.some(g=>g.cls));
  assert.equal(api.planDiagnostics().extraSources[0].status,'loading');
  ctl.abort();
  late.resolve([{d0:0,d1,wooded:true}]);
  await finished;
  assert.equal(S.surf.forest,undefined);
  assert.equal(api.planDiagnostics().extraSources[0].status,'missing');
});

test('El Planner solo aplica el bosque a Astra y Astra Mountain Bike, también con margen conservador',()=>{
  const {S,api}=dashboard('sencilla'),d1=S.full.distance;
  S.stage='plan';
  const base={segs:[{d0:0,d1,cls:'carretera'}],quality:[]};
  const trees={...base,forest:[{d0:0,d1,wooded:true}]};
  for(const [profile,terrain] of [['road_endurance','road'],['gravel','gravel'],['mtb','mtb']]){
    S.pace={...S.pace,profile,terrain,intent:'z2'};
    forecastFixture(api,Date.UTC(2030,0,1),{speed:20});
    for(const key of R.selectableEngines(S.pace))for(const margin of [false,true]){
      const astra=key==='precision'||key==='astra',label=[profile,key,margin].join(' ');
      S.exp={...S.exp,engine:margin?'slow':key,marginBase:margin?key:undefined};
      S.surf=base;api.retime();
      const before=S.tl,common=S.tlCentral;
      S.surf=trees;api.retime();
      assert.deepEqual(S.tlCentral.seg.dt,common.seg.dt,label+' central');
      const detail=api.planDiagnostics().extraSources[0].detail;
      if(astra){
        assert.ok(S.tl.total<before.total,label);
        assert.match(detail,/Astra estima/,label);
      }else{
        assert.equal(S.tl.total,before.total,label);
        assert.deepEqual(S.tl.seg.dt,before.seg.dt,label);
        assert.deepEqual(S.tl.seg.w,before.seg.w,label);
        assert.match(detail,/Solo informativo/,label);
      }
    }
  }
});

test('El perfil IGN de 5 m conserva muros entre puntos GPX solo en Astra MTB y se recupera al reabrir',async()=>{
  const {S,api}=dashboard('sencilla');
  const raw=Array.from({length:13},(_,i)=>[i*160/R.haversine(0,0,1,0),0,300]);
  const settings={id:'synthetic',stage:'plan',start:Date.UTC(2030,0,1),exp:{engine:'astra'},
    sources:{surface:false,weather:false},pace:{...S.pace,profile:'mtb',terrain:'mtb',intent:'z2'}};
  api.loadRouteInputs('Sube y baja',raw,settings);api.build();
  const totals=()=>Object.fromEntries(['central','mtb','mtb2','motion','astra'].map(k=>[k,api.referenceTimeline(k).moving]));
  const flat=totals();
  api.terrainRequest(async(pts,opts)=>{
    assert.equal(opts.mtb,true);
    const total=pts.at(-1).d,samples=Array.from({length:Math.ceil(total/5)+1},(_,i)=>({d:Math.min(i*5,total)}));
    return {source:'ign5',samples,elevs:samples.map(({d})=>300+.15*Math.min(d%160,160-d%160))};
  });
  S.eleSrc='dem';await api.fetchDem();
  const withGrid=totals();
  assert.ok(withGrid.astra>flat.astra*1.1,'la malla fina recupera el relieve entre dos puntos');
  for(const key of ['central','mtb','mtb2','motion'])assert.equal(withGrid[key],flat[key],key);
  assert.equal(S.track.points.length,raw.length);
  assert.ok(S.astraProfile.length>300);
  assert.match(api.planDiagnostics().rows[0].detail,/Astra MTB usa el perfil cada 5 m/);
  const oldDem=S.dem;
  const reload=()=>api.loadRouteInputs('Sube y baja',raw,{...settings,eleSrc:'dem',dem:oldDem,demFrom:'ign5'});
  reload();api.build();
  assert.deepEqual(totals(),withGrid);
  S.eleSrc='file';api.build();
  assert.equal(S.astraProfile,null);
  assert.deepEqual(totals(),flat);
  S.eleSrc='dem';S.reversed=true;S.range=[310,1140];api.build();
  assert.equal(S.astraProfile[0].d,0);
  assert.equal(S.astraProfile.at(-1).d,S.track.distance);
  assert.ok(S.astraProfile.length>100);
  api.loadRouteInputs('Otra ruta',raw,{...settings,id:'other',eleSrc:'dem',dem:oldDem,demFrom:'ign5'});
  api.build();
  assert.equal(S.astraProfile,null);
  assert.deepEqual(totals(),flat);
  assert.match(api.planDiagnostics().rows[0].detail,/puntos del archivo/);
});

test('Astra MTB abre planes sin pausas implícitas y comparte solo las aceptadas con Garmin y Analytics',()=>{
  const {S,api}=dashboard('sencilla');
  const raw=Array.from({length:401},(_,i)=>[41+i*.0012,0,300]);
  const plan={id:'mtb-pausas',stage:'plan',view:'sencilla',exp:{engine:'astra'},
    pace:{...S.pace,profile:'mtb',terrain:'mtb',goal:'rodar',refillMin:5,stopMin:10},
    wps:[{type:'oficial',name:'Puesto 1',d:10000,water:true,stop:0},{type:'oficial',name:'Puesto 2',d:20000,water:true,stop:3}]};
  const open=settings=>{api.loadRouteInputs('MTB',raw,structuredClone(settings));api.build();};
  const check=minutes=>{
    assert.equal(Math.round((S.tl.total-S.tl.moving)/60000),minutes);
    const total=api.planTotal(),pair=api.prepareRacePair(api.plannerRaceMode(),true);
    assert.equal(pair.analytics.total,total);
    assert.equal(decodeRacePlan(pair.plan.code).total,Math.round(total/1000));
    assert.equal(api.mobileRoute().timeline.total,total);
  };
  open(plan);
  check(3);
  assert.equal(S.pace.refillMin,0);
  assert.equal(S.pace.stopMin,0);
  const extra=api.rutaData().ruta.pauseMinutes;
  assert.ok(extra>0);
  S.pace.estimatedPauses=true;
  api.retime();api.saveLast();
  open(api.recentPlan(plan.id));
  assert.equal(S.pace.estimatedPauses,true);
  check(3+extra);
  open(null);
  assert.notEqual(S.pace.estimatedPauses,true);
  assert.equal(Math.round((S.tl.total-S.tl.moving)/60000),0);
});
