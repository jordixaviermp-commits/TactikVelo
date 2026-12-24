import {courseStops} from '../race-event.js';
import {pathSketch,savePaths,clearPaths} from '../en-ruta-paths.js';
import * as mtbPlanner from '../mtb-planner.js';
import * as motionPlanner from '../motion-planner.js';
import * as drinkEffort from '../drink-effort.js';
import * as engineFolds from '../engine-fold.js';
import * as engineReasons from '../engine-reasons.js';
import * as engineCompare from '../engine-compare.js';
import * as confidencePanel from '../confidence-panel.js';
import { matchGround, motionSnapshot, isRoad } from '../motion-engine.js';
import * as mtbRoute from '../mtb-route.js';
import * as habits from '../nutrition-habits.js';
import * as rider from '../rider-profile.js';
import * as bikeSetup from '../bike-setup.js';
import * as strategy from '../strategy-engine.js';
import * as Wizard from '../strategy-config.js';
import {hydrationReminders,portionTag,portionName} from '../hydration-reminders.js';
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
import {freezePlan,analyzeRide,calibrationCandidate,calibrationReview,fingerprint,delta as analyticsDelta} from '../analytics.js';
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
  const api = vm.runInNewContext(source+'\n;update = () => {syncBottles(); retime(); saveLast(); renderTop()}; toast = () => {}; fetchFountains = () => {}; ({S,build,savedWx,arriveHtml,arrivalMax,conservativeNote,pvClock,strategyArrival,surfaceEffect,loadRouteInputs,weekDays,weekRows,setWeek(v){Object.assign(WEEK,{key:weekKey(),at:Date.now(),memo:null,loading:false,err:""},v)},stepDelta,feedingPlan,fetchSurface,reviewSurface,resolveSurface,delayOverpass(request){overpass=()=>request},backupMap(f){surfaceTiles=f},waterComparison,chooseWaterRow,pvChanged,pvRoadbook,cutoffResults,noticeButton,noticeDestination,noticeEntries,noticeOpen,reviewNow(){pvChecked=pvTiming()},setPanel(id){plannerPage=id},readWx(){renderRest0();return document.getElementById("rest").innerHTML},renderTop,tacticaStart,strategyOpen,strategyApply,strategyEvaluate,legacyTacticaStart,fuel,store,savePoi,poiPopup,poiData,waterPointInfo,stationRefills,refillsNow,saveLast,recentPlan,trailShareHtml,dwellsNow,savedPoiRows,fountainsPickerHtml,servicesPickerHtml,viewInfoHtml,tacticInfoHtml,briefingHtml,briefingWater,inventoryState,K_INV,invRows,invData,startCalendarCells,startPickerValue,startPickerHtml,menuHtml,menuCalibrationHtml,timeRegistration,registerTimeActivity,secSums,renderSummary,briefingTotalsHtml,analyticsPlan,bestOfDay,wxKeyNow,retime,verdictData,applyEngine,mobileRoute,stepScenarios,stepEngines,stepConfidence,planDiagnostics,engineTimeline,pickEngine,adviceNow,setUpdate(f){update=f},planTime,planTotal,drinkObj,foodSchedule,exportSettings,plannerRaceMode,plannerWeather,routeWork,departureCandidate,precisionFor,referenceTimeline,exportFIT,exportGPX,prepareRacePair,fitAlertsHtml,exportClimbs,catOf})', {
    courseStops, pathSketch, savePaths, clearPaths, ...mtbPlanner, ...motionPlanner,...engineReasons, ...engineFolds, ...engineCompare, ...confidencePanel, ...drinkEffort, matchGround, motionSnapshot, isRoad, ...mtbRoute, ...habits, ...water, ...fit, ...strategy, Wizard, ...rider, ...bikeSetup, setTimeout, Blob, analyticsDelta, hydrationReminders, portionTag, portionName, buildRacePlan, displayProfile, displayCues, displayTerrain, fingerprint, fitForSharing: f=>fitForSharing(f,{}),
    ...precision, ...work, ...settings, scheduleFuel, effectiveWorkConfig, autoCadence, R, clearTimeout, surfaceTiles:async()=>null, freezePlan, analyzeRide, calibrationCandidate, calibrationReview, normalizeDisplay, DISPLAY_PRESETS, navigator:{}, matchMedia:()=>({matches:true}), AbortController, document, location, window:{addEventListener(){},location}, URLSearchParams, PACING_URL:'',
    MutationObserver:class {observe(){}}, localStorage:{getItem(k){return mem.get(k)??null},setItem(k,v){mem.set(k,v)},removeItem(k){mem.delete(k)}}
  }, {filename:'app.js'});
  const {S} = api;
  S.id='test';
  S.view=view;
  S.name='Ruta de montaña';
  S.raw=Array.from({length:201},(_,i)=>[41+i*.00045,0,300]);
  api.build();
  return {S,api,dialog, render(id){if(id!==undefined)api.setPanel(id);api.renderTop(); return node.innerHTML}, summary(){api.renderSummary();return node.innerHTML}, sectionStatus(){api.secSums(S.start+S.tl.total,S.tl.total);return node.innerHTML}};
}

// Se valida el HTML real emitido para cada destino. La portada no debe
// necesitar una segunda tira de pestañas ni editores fuera de sus paneles.
function routePower(html,view){
  const cards=[...html.matchAll(/<section\b[^>]*>[\s\S]*?<\/section>/g)].map(m=>m[0]);
  const names=view==='sencilla'?['Ruta','Tiempo']:['Ruta','Tiempo','Avituallamientos','Nutrición'];
  assert.equal(cards.length,names.length,'paneles de portada en '+view);
  for(const [i,name] of names.entries()){
    assert.match(cards[i],new RegExp('>\\s*'+name+'\\s*<','i'),name);
  }
  const route=cards[0];
  for(const key of ['pv-ride','pv-power','pv-arrival']){
    const re=new RegExp('class="[^"]*\\b'+key+'\\b[^"]*"','g');
    assert.equal((html.match(re)||[]).length,1,key+' sin duplicar');
    assert.match(route,re);
  }
  assert.match(route,/data-pv="pace"/);
  assert.match(cards[1],/data-pv="tiempo"/);
  if(view==='sencilla'){
    assert.doesNotMatch(html,/data-pv="(?:f-bidones|f-paradas|f-serv|sec-avit)"/);
  }else{
    assert.match(cards[2],/data-pv="f-bidones"/);
    assert.match(cards[2],/Bidones y fuentes/);
    assert.doesNotMatch(cards[2],/data-pv="f-agua"/);
    assert.match(cards[2],/data-pv="f-serv"/);
  }
  const power=route.slice(route.indexOf('pv-power')).replace(/<[^>]*>|&nbsp;|&#160;/g,' ').replace(/\s+/g,' ');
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
  const {S,render}=dashboard();
  for (const mode of ['sencilla','rapida','completa']) {
    S.view=mode;
    const html=render('');
    assert.match(html,new RegExp('data-view="'+mode+'" class="on" aria-pressed="true"'));
    assert.doesNotMatch(html,/data-sec="ritmo3"|toptabs|data-toptab|pv-classic|data-pv="classic"|Ver disposición anterior/);
    assert.ok(html.indexOf('id="view"') >= 0 && html.indexOf('id="view"') < html.indexOf('pv-ride'));
    assertPower(html,S.pace,mode);
    const editor=render('pace');
    assert.equal((editor.match(/data-sec="ritmo3"/g)||[]).length,1);
    assert.match(editor,/data-profile="mtb"/);
    assert.doesNotMatch(editor,/pv-board|toptabs/);
    const detail=render('ruta');
    assert.match(detail,/id="tp-ruta"/);
    const confidence=detail.match(/<details class="confidence">([\s\S]*?)<\/details>/)[1];
    assert.match(confidence,/<summary><b>Confianza BAJA<\/b><small class="planner-note">Sin previsión completa<\/small><span>Detalles<\/span><\/summary>/);
    assert.match(confidence,/Para subir a media: completa la previsión y el firme\./);
    assert.match(confidence,/Sin confirmar en el 100 % del recorrido/);
    assert.match(confidence,/Ninguna actividad comparable incluida/);
    assert.match(confidence,/data-act="step-trust">Ver cómo mejorarla</);
    assert.ok(!confidence.includes('verdict-compact'));
    assert.doesNotMatch(html,/vsel-d/);
    assert.match(html,/data-act="view-info"/);
    assert.doesNotMatch(html,/Tiempo y avisos/);
    assert.match(render('tiempo'),/id="tp-tiempo"/);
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
  const {S,render}=dashboard();
  const reason=()=>render('ruta').match(/<details class="confidence">[\s\S]*?<small class="planner-note">([^<]+)<\/small>/)[1];
  S.wxStale=true;
  assert.equal(reason(),'Previsión guardada');
  S.track.hasEle=false;
  assert.equal(reason(),'Sin altitud');
});

test('NO-GO se ve en portada con motivos desplegables en Tiempo y la deriva queda en Ruta',()=>{
  const {S,render}=dashboard();
  S.start=Date.UTC(2026,11,19,22);
  S.open.ritmo3=true;
  S.pace.drift={on:true,pct:8};
  const html=render();
  assert.match(html,/NO-GO/);
  const wx=render('tiempo');
  assert.ok(wx.includes('Llegada conservadora de noche'));
  const verdict=wx.match(/<details class="verdict verdict-compact bad"[^>]*>([\s\S]*?)<\/details>/)[1];
  assert.match(verdict,/<summary><b class="vlabel">NO-GO \/\/ RIESGO<\/b>/);
  assert.doesNotMatch(verdict.match(/<summary>(.*?)<\/summary>/)[1],/Llegada conservadora de noche/);
  assert.match(verdict,/class="vline">[^<]*Llegada conservadora de noche/);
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
  assert.match(render(),/Avisos críticos · consulta la campana/);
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
  assert.match(render(),/data-act="tactica-info"/);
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
  assert.match(info,/data-act="strategy-details"/);
  assert.doesNotMatch(info,/Fuentes pendientes/);
  assertPower(html,S.pace,'sencilla');
  const pair=api.prepareRacePair('central',true);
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
  assert.equal(Math.round(meal.ms-initial.ms),600000);
  const info=api.tacticInfoHtml();
  assert.match(info,/class="tactic-state-summary"/);
  assert.match(info,/Fuentes pendientes/);
});
test('Los detalles avanzados se abren expresamente y no guardan al consultarlos',async()=>{
 const {S,api,dialog}=dashboard();
 const before=JSON.stringify([S.start,S.pace,S.wps,S.fuel,S.exp,S.feeding]);
 await api.strategyOpen();
 assert.match(dialog.innerHTML,/Detalles de estrategia/);
 assert.doesNotMatch(dialog.innerHTML,/data-act="strategy-apply"/);
 assert.equal(JSON.stringify([S.start,S.pace,S.wps,S.fuel,S.exp,S.feeding]),before);
 dialog.close();
});
test('Una estrategia restaurada muestra el estado activo; los ajustes manuales requieren confirmación',()=>{
  const {S,render,api,dialog}=dashboard();
  S.feeding=true;
  const F=api.fuel();
  F.bottlesMode='manual';
  const before=JSON.stringify(F);
  assert.match(api.tacticInfoHtml(),/Ajustes manuales activos/);
  api.legacyTacticaStart();
  assert.equal(JSON.stringify(F),before);
  assert.match(dialog.innerHTML,/Tienes puesto a mano/);
  assert.match(dialog.innerHTML,/tus bidones/);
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
  assert.equal(S.tl.total-before,600000);
  assert.equal(S.tlSlow.total-slow,600000);
  assert.equal(api.stationRefills().length,0);
  assert.match(api.savedPoiRows('service'),/Bar de prueba/);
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
  assert.equal(api.savePoi('water','123',5,true),true);
  assert.equal(S.wps[0].water,true);
  assert.equal(api.waterPointInfo(v.d).confirmed,false);
  assert.equal(api.stationRefills().length,1);
  assert.match(api.fountainsPickerHtml(),/<summary>Estado de Fuente prueba \(opcional\)<\/summary>/);
});

test('Fuente guardada sin recarga; una fuente seca no puede convertirse en relleno',()=>{
  const {S,api}=dashboard();
  S.fountains={elements:[{type:'node',id:123,lat:41.045,lon:0,tags:{amenity:'drinking_water',name:'Fuente prueba'}}],at:Date.now()};
  api.savePoi('water','123',0,false);
  assert.equal(S.wps[0].water,false);
  assert.equal(api.stationRefills().length,0);
  assert.match(api.fountainsPickerHtml(),/Añadido a la ruta/);
  api.store.set('tv-fuentes-verificadas-v1',{'123':{status:'dry',at:Date.now()}});
  assert.doesNotMatch(api.poiPopup('water',api.poiData('water','123')),/data-poi-water/);
  api.savePoi('water','123',5,true);
  assert.equal(S.wps[0].water,false);
  assert.equal(api.stationRefills().length,0);
});

test('La estrategia de cada ruta se restaura por ID y el porcentaje de sendero distingue estimaciones',()=>{
  const {S,api,render}=dashboard();
  S.id='uno'; S.wps=[{d:1000,type:'oficial',name:'Parada A',stop:10,water:false}]; api.saveLast();
  S.id='dos'; S.wps=[]; api.saveLast();
  assert.equal(api.recentPlan('uno').wps[0].name,'Parada A');
  assert.equal(api.recentPlan('dos').wps.length,0);
  S.pace.terrain='mtb'; S.tl.surface={coverage:.5,senderoShare:.2};
  assert.match(api.trailShareHtml(),/≈ 20 % SENDERO/);
  S.tl.surface.coverage=1;
  assert.doesNotMatch(api.trailShareHtml(),/estimado/);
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
  assert.match(html,/Hidratos al salir<\/span><strong>90 /);
  assert.match(html,/Sodio al salir<\/span><strong>350 /);
  assert.match(html,/Hidratos previstos<\/span><b class="num">80 /);
  assert.match(html,/Sodio previsto<\/span><b class="num">300 /);
  assert.equal(S.tl,original);
  assert.equal(JSON.stringify(F),before);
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
  assert.match(html,/Hidratos al salir<\/span><strong>70 /);
  assert.match(html,/Sodio al salir<\/span><strong>200 /);
  assert.match(html,/data-briefing-progress>0\/2</);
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
  assert.match(reopened,/data-briefing-progress>2\/2</);
  assert.doesNotMatch(reopened,/data-inv="k-0" checked/);
  F.tomas[0].items[0].n++;
  const changed=api.briefingHtml();
  assert.match(changed,/data-briefing-progress>1\/2</);
  assert.match(changed,/data-inv="b-[^"]+" checked/);
  assert.doesNotMatch(changed,/data-inv="p-[^"]+" checked/);
  S.id='otra-ruta';
  assert.match(api.briefingHtml(),/data-briefing-progress>0\/2</);
  S.id='test';S.start+=86400000;
  assert.match(api.briefingHtml(),/data-briefing-progress>0\/2</);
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
  assert.match(html,/Puesto con agua/);
  assert.doesNotMatch(html,/data-inv=|data-briefing-progress|Barrita de prueba/);
});

test('Brífing sin alimentación ofrece configurar la estrategia sin mostrar cantidades de otro plan',()=>{
  const {api,S}=briefingFixture();
  S.feeding=false;
  const html=api.briefingHtml();
  assert.match(html,/data-act="step-configure"/);
  assert.doesNotMatch(html,/data-briefing-(load|leg|need|progress)|data-inv=|Barrita de prueba/);
  assert.equal(S.feeding,false);
});

test('Calendario mensual empieza en lunes, selecciona fecha y acepta hora escrita',()=>{
  const {api}=dashboard();
  const day=new Date(2028,1,29).getTime(),month=new Date(2028,1,1).getTime();
  const cells=api.startCalendarCells(month);
  assert.equal(cells[0],null);
  assert.equal(cells.filter(x=>x!==null).length,29);
  assert.equal(api.startPickerValue({day,h:'07',min:'45'}),new Date(2028,1,29,7,45).getTime());
  assert.equal(api.startPickerValue({day,h:'24',min:'00'}),null);
  assert.equal(api.startPickerValue({day,h:'09',min:'60'}),null);
  const html=api.startPickerHtml({month,day,h:'07',min:'45'});
  assert.match(html,/data-day="\d+" aria-pressed="true"/);
  assert.match(html,/id="start-hour" type="text" inputmode="numeric"/);
});

test('Menú de acciones y calibración real, sin índice Ir a',()=>{
  const {S,api}=dashboard(), menu=api.menuHtml();
  assert.doesNotMatch(menu,/Ir a|Los \d+ bloques/);
  const acts=[...menu.matchAll(/data-act="([^"]+)"/g)].map(m=>m[1]);
  assert.deepEqual(acts,['menu-close','er-open','qv-open','llevar','fit','best','deadlines','reverse','change-route','ride-pick','planner-link']);
  assert.match(menu,/data-pv="guide"/);
  api.setPanel('ruta');
  assert.equal((api.menuHtml().match(/data-act="sec-all"/g)||[]).length,2);
  assert.equal((api.menuHtml().match(/data-pv="guide"/g)||[]).length,1);
  assert.match(menu,/PENDIENTE/);
  const key=R.timeCalibrationKey(S.pace);
  api.store.set('tv-tiempo-cal-v1',[1,2,3].map(i=>({key,id:String(Date.UTC(2026,11,i)),ratio:1.02,at:1})));
  assert.match(api.menuCalibrationHtml(),/ACTIVA/);
  assert.match(api.menuCalibrationHtml(),/1,02/);
  assert.match(api.menuCalibrationHtml(),/\+2 %/);
  assert.match(api.menuCalibrationHtml(),/3 actividades comparables/);
  S.pace.ftp+=50;
  assert.match(api.menuCalibrationHtml(),/PENDIENTE/);
});

test('Salida compacta: conserva el nivel de riesgo aunque haya varios motivos y separa los detalles de meteo',()=>{
  const {S,api,summary,sectionStatus}=dashboard();
  S.start=Date.UTC(2026,11,19,23);
  S.along=S.alongCentral=S.alongSlow=[{wind:42,gust:63,temp:2,feels:-4,rainProb:85,code:95,d:0,eta:S.start,rel:{kind:'cara'},outsideForecast:false}];
  const status=sectionStatus();
  assert.match(status,/NO-GO/);
  assert.doesNotMatch(status,/Llegada conservadora de noche|Sensación mín|Lluvia 85/);
  const html=summary();
  assert.match(html,/42 km\/h.*rachas.*63 km\/h/);
  assert.match(html,/85 %/);
  assert.match(html,/Sensación mínima -4 °C/);
  assert.match(html.match(/data-k="temp"[^>]*><summary>(.*?)<\/summary>/)[1],/Sensación/);
  S.wxErr='Error de previsión de prueba';
  api.setPanel('tiempo');
  const wx=api.readWx();
  assert.equal((wx.match(/Error de previsión de prueba/g)||[]).length,1);
  assert.match(wx,/data-act="retry"/);
});

test('Brífing: cantidades existentes y desglose de inventario sin modificar ninguna configuración',()=>{
  const {api}=dashboard(), inv={totals:{hc:95,na:200,bikeHc:30,pocketHc:65,stopHc:20,objective:150,rest:35}};
  const before=JSON.stringify(inv), html=api.briefingTotalsHtml(inv);
  assert.match(html,/95 <small>g/);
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
  for(const tab of ['ruta','tiempo','briefing']){
    const html=render(tab);
    assert.equal((html.match(/verdict-compact bad/g)||[]).length,tab==='tiempo'?1:0);
    assert.doesNotMatch(html,/pv-board|toptabs/);
    assert.match(html,/data-pv="back"/);
  }
});

test('Salida: todas las filas tienen el mismo contenedor de valor, incluso si hay previsión o superficie incompleta',()=>{
  const {S,summary}=dashboard();
  S.sLoading=true;
  const html=summary();
  const rows=[...html.matchAll(/<summary><b>[^<]+<\/b>(.*?)<\/summary>/gs)];
  assert.ok(rows.length>=7);
  for(const row of rows) assert.match(row[1],/^<span class="s1-value(?: muted)?">/);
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
  const central=S.tl, before=JSON.stringify(central);
  const study=api.precisionFor(), tl=api.referenceTimeline('precision');
  assert.ok(study.windMs>1000);
  assert.equal(tl.total,study.refined);
  assert.notEqual(Math.round(tl.total/1000),Math.round(central.total/1000));
  assert.equal((await fitSeconds(api.exportFIT())).at(-1),Math.round(central.total/1000));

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
  assert.equal(JSON.stringify(S.tl),before);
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
    const ride=S.track.points.map((q,i)=>({...q,t:S.start+Math.round(S.tl.t[i])}));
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
    assert.match(h,/data-step="2"[^<]*<i[^>]*>–<\/i>Sin datos/);
    if(mode!=='sencilla'){
      assert.match(h,/data-step="3"[^<]*<i[^>]*>–<\/i>Sin plan/);
      assert.match(h,/data-step="4"[^<]*<i[^>]*>–<\/i>Sin plan/);
    }
    const rb=render('roadbook');
    for(const text of ['Rutómetro','data-kind="start"','data-kind="finish"','Configurar nutrición','Garmin y compartir','Vista rápida','En ruta'])
      assert.ok(rb.includes(text),text);
    assert.equal(S.view,mode);
    assert.equal(S.feeding,false);
    assert.doesNotMatch(rb,/NaN|undefined|data-kind="toma"/);
    // Sin previsión se dice: nunca se presenta como ausencia de viento.
    assert.match(rb,/No se puede saber dónde tendrás viento de cara/);
    assert.doesNotMatch(rb,/Sin viento de cara|data-kind="wind"/);
    assert.match(rb,/id="rb-pos"/);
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
  assert.equal(S.tlSlow.total-slow,600000);
  assert.equal(api.cutoffResults().at(-1).margin,-360000);
  assert.match(render(''),/6 min fuera del límite/);
  assert.match(render('sec-avit'),/Paradas modificadas · \+10 min/);
  const rb=render('roadbook');
  assert.match(rb,/A &amp; B/);
  assert.match(rb,/data-kind="control"/);
  assert.match(rb,/rb-late/);
  api.reviewNow();
  assert.equal(api.pvChanged(),null);
  assert.match(render(''),/6 min fuera del límite/);
  S.arrivalGoal=null;
  assert.doesNotMatch(render(''),/fuera del límite/);
});
test('v81 · el ritmo cambia la revisión y las páginas de km mantienen el mismo recorrido',async()=>{
  const {S,api,render}=dashboard();
  S.raw=Array.from({length:2201},(_,i)=>[41+i*.00045,0,320+Math.round(9*Math.sin(i/50))]);
  api.build();await api.tacticaStart();api.reviewNow();
  S.pace.ftp=205; api.retime();
  assert.match(api.pvChanged(),/Nuevo ritmo/);
  const before=JSON.stringify([S.tl.total,S.tlSlow.total,S.feeding,S.gph,S.wps,S.fuel]);
  const html=[0,48,96,144].map(o=>api.pvRoadbook('km',o));
  const pages=html.slice(0,html.findIndex(h=>h.includes('data-kind="finish"'))+1);
  assert.ok(pages.length>=3);
  assert.ok(pages.every(h=>(h.match(/data-kind=/g)||[]).length<=48));
  assert.deepEqual([...pages.join('').matchAll(/Paso km (\d+)/g)].map(m=>Number(m[1])),
    Array.from({length:Math.ceil(S.track.distance/1000)-1},(_,i)=>i+1));
  assert.equal(JSON.stringify([S.tl.total,S.tlSlow.total,S.feeding,S.gph,S.wps,S.fuel]),before);
  api.fuel().officialOnly=true;api.fuel().officialCapacity=0;api.retime();
  assert.match(render(''),/Capacidad insuficiente/);
  assert.match(render('roadbook'),/Consumo por tramos oficiales/);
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
    assert.ok(home.indexOf('class="pv-intro"')<home.indexOf('data-act="notice-open"')&&home.indexOf('data-act="notice-open"')<home.indexOf('class="pv-actions"'));
    assert.doesNotMatch(home,/data-pv="guide"|pv-search/);
    assert.doesNotMatch(home.slice(home.indexOf('class="pv-board"')),/data-act="notice-open"/);
    assert.doesNotMatch(home.match(/<section class="pv-sky">[\s\S]*?<\/section>/)[0],/notice-|Avisos del plan/);
    const wx=render('tiempo');
    assert.doesNotMatch(wx,/notice-open|data-pv="guide"|fuera del límite conservador|Falta agua|Agua sin calcular/);
  }
  api.noticeOpen();
  assert.match(dialog.innerHTML,/data-source="ruta"[\s\S]*?Ruta · Crítico[\s\S]*?data-to="!deadlines"/);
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
 assert.match(html,/class="tv-strategy-status [^"]*" role="status"/);
 assert.match(html,/Actualizando datos de la ruta…/);
 assert.ok(api.noticeEntries().some(r=>r.id==='data-osm-water'));
 S.fLoading=false;S.sLoading=false;S.wxLoading=false;S.fErr='Error de proveedor muy largo '+ 'x'.repeat(100);
 const failed=render();
 assert.equal(get(failed),before);
 assert.match(failed,/Datos pendientes · consulta la campana/);
 assert.doesNotMatch(get(failed),/Error de proveedor/);
});

test('BTT · los cinco avisos repetidos se agrupan en frío y rachas, con evidencia de cada horario',()=>{
  const {S,api,render,dialog,summary}=dashboard('sencilla');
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
  api.noticeOpen();
  assert.equal((dialog.innerHTML.match(/data-weather-event=/g)||[]).length,2);
  assert.equal((dialog.innerHTML.match(/class="notice-item warn" data-source="tiempo"/g)||[]).length,1);
  assert.match(dialog.innerHTML,/<details class="notice-weather"><summary>Ver tramos y horas/);
  S.riskOff={[weather[0].key]:true};
  S.alongSlow[2].eta+=60000;
  assert.equal(api.noticeEntries().find(r=>r.category==='clima').badge,false);
  assert.equal((render('tiempo').match(/class="wx-evidence"/g)||[]).length,2);
  S.exp.reference='slow';
  assert.match(render(''),/Rachas máx\.<\/small><strong>56 <em>km\/h/);
  assert.match(summary(),/rachas .*56 km\/h/);
  api.setPanel('wx-table');
  const html=api.readWx();
  assert.match(html,/value="slow" selected/);
  assert.match(html,/<td>56 km\/h<\/td>/);
  assert.match(html,/Aire.*Sensación.*Viento.*Rachas/);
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
  api.setPanel('wx-table');
  const table=api.readWx();
  assert.doesNotMatch(table,/0 %|0 °C/);
  assert.match(table,/<td>11 °C<\/td><td>—<\/td>/);
  S.sources={weather:false};
  assert.doesNotMatch(render('tiempo'),/TIEMPO FAVORABLE|Mejor hora/);
  assert.match(api.readWx(),/Previsión desactivada/);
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
  const original=api.referenceTimeline('central').total;
  const total={};
  for(const key of ['mtb','central','precision','slow','mtb']){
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
  assert.notEqual(total.central,total.mtb);
  assert.notEqual(total.central,total.slow);
  assert.notEqual(total.central,total.precision);
  assert.equal(api.applyEngine(''),true);
  assert.equal(S.exp.engine,undefined);
  assert.equal(S.tl.total,original);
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
  for(const key of ['slow','central','precision','slow']){
    assert.ok(api.applyEngine(key));
    assert.equal(JSON.stringify([S.fuel.bottles,S.fuel.tomas,S.fuel.refills]),manual);
    assert.equal(S.tl.t.dw.length,1);
    assert.equal(S.tl.t.dw[0].d,half);
    assert.equal(S.tl.t.dw[0].ms,300000);
    assert.ok(Math.abs(S.tl.total-S.tlBase.total-300000)<1);
    assert.ok(Math.abs(api.refillsNow()[0].ms-R.timeAt(S.track.points,S.tlBase.t,half))<1);
    assert.ok(Math.abs(api.drinkObj().need-500*S.tl.total/3600000)<1);
  }
});

test('v115 · cambiar de bicicleta retira el motor MTB sin extenderlo a carretera ni gravel',()=>{
  const {api,S}=dashboard('sencilla');
  for(const [profile,terrain] of [['road_endurance','road'],['gravel','gravel']]){
    Object.assign(S.pace,{profile:'mtb',terrain:'mtb'});
    api.retime();
    assert.ok(api.applyEngine('mtb'));
    Object.assign(S.pace,{profile,terrain});
    api.retime();
    assert.equal(S.exp.engine,'central');
    assert.equal(api.plannerRaceMode(),'central');
    assert.equal(api.referenceTimeline('mtb'),null);
    assert.equal(S.tl,api.referenceTimeline('central'));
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
    assert.ok(api.conservativeNote().includes(seconds<30?'02:52':'02:53'));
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
    // Un campo anterior a v56 recibe las mismas posiciones como agua.
    F.strategy.drinkDisplay=false;
    const old=api.prepareRacePair('central',true).displayData.cues;
    assert.deepEqual(old.map(c=>c.d),cues.map(c=>c.d),mode);
    assert.ok(old.every(c=>c.type==='F'||c.type==='W'),mode);
  }
  // Quitar la bebida la quita de los dos sitios y conserva la comida.
  S.exp.bebida=false;
  const pair=api.prepareRacePair('central',true),names=await fitPoints(pair.fit);
  assert.ok(names.length&&!names.some(n=>/^Beber/.test(n)));
  assert.deepEqual([...new Set(pair.displayData.cues.map(c=>c.type))],['F']);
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

test('v148 · elegir motor en la configuración da el mismo horario que calcularlo desde cero',()=>{
  const {S,api}=dashboard('completa');
  // Con bidones y rellenos automáticos el motor también cambia las paradas.
  S.feeding=true;
  S.stage='strategy';
  Object.assign(S.pace,{profile:'mtb',terrain:'mtb',refillMin:5});
  api.setUpdate(()=>{});
  api.retime();
  const shape=()=>JSON.stringify([S.tl.total,S.tl.moving,S.tl.t.dw,S.tlCentral.total,S.tlSlow.total,S.gph,S.load,S.stopsKey]);
  for(const key of ['motion','mtb','slow','precision','','central','mtb']){
    api.pickEngine(key);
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

test('v148 · un cambio de ritmo no reutiliza el horario anterior al previsualizar motores',()=>{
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

test('v148 · «Elegir motor» recomienda y compara sin cambiar nada del plan',()=>{
  for(const [profile,terrain,best,count] of [['mtb','mtb','mtb',5],['gravel','gravel','motion',4],['road_endurance','road','road',5]]){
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
    const html=api.stepEngines().body;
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

test('v148 · la confianza de la configuración es la misma que la de Ruta e indica cómo subirla',()=>{
  const {S,api,render}=dashboard('sencilla');
  S.stage='strategy';S.open['step-confidence']=true;
  const {detail,body}=api.stepConfidence(api.planDiagnostics());
  assert.equal(detail,'Para subir a media: completa la previsión y el firme.');
  for(const [act,text] of [['analytics-open','Incluir actividades en Analytics'],['pace-ok','Mis datos son correctos'],['step-data','Revisar datos y buscadores']])
    assert.ok(body.includes(`data-act="${act}">${text}<`),text);
  assert.ok(render('ruta').includes(detail));
  Object.assign(S.pace.ok,{ftp:true,rider:true,bike:true,profile:true});
  assert.doesNotMatch(api.stepConfidence(api.planDiagnostics()).body,/pace-ok/);
});
