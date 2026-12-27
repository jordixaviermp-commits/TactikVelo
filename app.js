// Planificar ruta: interfaz. Las reglas están en logic.js; el tiempo viene de Open-Meteo y el mapa de OpenStreetMap.
import * as R from './logic.js';
import { mountEdgeSync, removeEdgeLink } from './edge-sync.js';
import { astraStudy } from './astra-engine.js';
import { mtb2Study } from './mtb2-engine.js';
import { energyFactor } from './motion-learning.js';
import { parallelMtb, mtbPanel, mtbSnapshot, mtbTrailSelector, withMtbTrail } from './mtb-planner.js';
import { effortBlocks, effortDemand, delayEffort, demandMl } from './drink-effort.js';
import { engineFold, engineTable } from './engine-fold.js';
import { engineReason } from './engine-reasons.js';
import { contestErrors, routeKind, engineAdvice, engineComparison, engineGuide, engineTraits, groundParts, ownErrors, recommendEngine, trailTime } from './engine-compare.js';
import { confidenceBody, confidenceFold, confidencePath, confidenceView } from './confidence-panel.js';
import { parallelMotion, motionPanel, companySelector, withCompany } from './motion-planner.js';
import { ignElevation, packAstraGrid, astraElevations } from './terrain-ign.js';
import { forestCover } from './forest-cover.js';
import { surfaceTiles } from './surface-tiles.js';
import { ensemblePoints, ensembleUrl, ensembleMembers } from './wind-ensemble.js';
import {fetchArome, withArome} from './wind-arome.js';
import { matchGround, motionSnapshot, windDoubt, isRoad, COMPANY } from './motion-engine.js';
import { mtbJunctions } from './mtb-route.js';
import { mtbPositionOK } from './mtb-navigation.js';
import * as Wizard from './strategy-config.js';
import { strategyStepHtml } from './strategy-step.js';
import { editorHtml, bindEditor, applyEditor } from './strategy-editors.js';
import {strategyStatus, departureOptions, selectScenario, calibrationEvidence} from './strategy-engine.js';
import { garminWelcome } from './garmin-welcome.js';
import { createUsage } from './usage.js';
import { openUsageDashboard } from './usage-dashboard.js';
import { setupAppUpdates } from './app-update.js';
import { WATER_SWEAT, sweatAdvice, waterProfiles, initialAutonomyMs, waterScenarios, waterPanel, weatherWaterScenario, weatherWaterNotice, weatherDemandProfile, delayWeatherProfile, climateStockRunOut, mergeClimateCoverage, profileIntervalDemand, briefingDrySpans } from './water-comparison.js';
import { setRouteHabits, routeFoods, habitsSummary } from './nutrition-habits.js';
import { openMyFood } from './comida.js';
import { openGarage } from './garaje.js';
import { STRATEGIES_MAX, STRATEGY_KEYS, normalizeStrategies, nextName, openStrategies } from './estrategias.js';
import { tyreOptions, positionOptions, descentOptions, riderDescent, gearText } from './bike-setup.js';
import { normalizeHabits, RIDER_KEY, BIKE_TYPES, BIKE_SUBTYPES, normalizeGarage, decideGarageSync, snapshotBike, routeProfile, outingConfig } from './rider-profile.js';
import { precisionStudy, precisionColors, precisionCalibration, precisionTimeline } from './precision-engine.js';
import { workCurve, workAt, workStudy } from './work-plan.js';
import { scheduleFuel, effectiveWorkConfig, autoCadence } from './work-fuel.js';
import { hydrationReminders, hydrationProgress, portionTag, portionName } from './hydration-reminders.js';
import { strategyFor, firstChoice, workPreference, cadenceText, workForm, bindWorkForm } from './work-settings.js';
import { savedRace, storeRace, createRace, removeRace, courseStops, sameStrategyReview } from './race-event.js';
import { openRaceMobile } from './race-mobile.js';
import { climbNote, climbDetail, windNote, wallNote, minutes } from './book-edit.js';
import { openRouteBook } from './book.js';
import { openSheet as openDetail } from './sheet-view.js';
import { diffPoints, countChanges } from './cambios.js';
import { historyDiff, addHistory, normalizeHistory, historyHtml, lastText, plain } from './historial.js';
import { nutriFace, foodIssues } from './nutri.js';
import { openStart, repeatStart, repeatPlan } from './salida.js';
import { plural } from './sheet-rows.js';
import { aguaFace } from './agua.js';
import { ritmoFace, paceCells, paceScale, paceMeans } from './ritmo.js';
import { mapaFace } from './mapa.js';
import {normalGroups,removeGroupRoute,mergeGroups} from './varios-dias.js';
import {groupLink,openMultiDay} from './varios-dias-view.js';
import {stageStart} from './etapas-archivos.js';
import { rutaFace, joinCells } from './ruta.js';
import { tiempoFace } from './tiempo.js';
import { avisosFace } from './avisos.js';
import { PANTRY_ON, readSettings, writeSettings, mergeSettings, sameSettings, settingName, planRestore } from './user-settings.js';
import { menuPanel, menuSearch, afterRideHtml, rideHtml } from './menu.js';
import {mountPlannerProfile,clearPlannerProfile} from './planner-profile.js';
import { glanceHtml, glanceRead, heightText,glanceKey} from './glance.js';
import { icon as sheetIcon } from './book-view.js';
import { moments, momentsHtml, dayHtml, skyHtml, wearHtml, sheetHtml, packText, briefingWind, headwinds, bottleText, carbsHtml, briefingMarks, briefingProfile, supplyPoints } from './briefing.js';
import {isXcm, compareImport, importHint, stagePlan, stageHtml} from './xcm-stage.js';
import {distancePlan,distanceHtml,isUltra,routeLight,segmentDemand,dayClock,lightLabels} from './gravel-ultra.js';
import { heroHtml, homeGarminHtml, othersHtml, untilText } from './home.js';
import { windFlow } from './wind-flow.js';
import { fillCells, longCells, gradeCells, cellAt } from './book-layers.js';
import { pathSketch, savePaths, clearPaths } from './en-ruta-paths.js';
import { showRaceSimulator } from './race-simulator.js';
import { buildCourseFit, fitPlanSchedule, CAT_ICON, CP_RANK, MAX_COURSE_POINTS, plannerCoursePoints, confirmedTurn } from './fit.js';
import { buildRacePlan, raceReference, raceDeltaLabel } from './race-plan.js';
import { MAP_FIELDS, mapSlots, SPLIT71_FIELDS, splitSlots, DISPLAY_FIELDS, DISPLAY_PRESETS, FIELD66, DEFAULT66, normalizeDisplay, displayTerrain, displayTerrainAt, nextDisplayCue } from './display-studio.js';
import {edgeMode, isEdgePreparation, edgeData, edgeTransfer, intakePoint, linkedPoints} from './edge63.js';
import { freezePlan, analyzeRide, calibrationReview, fingerprint, clock as analyticsClock, delta as analyticsDelta } from './analytics.js';
import { approvedContests, approvedMtb, approvedMotion, learningHistory } from './analytics-learning.js';
import { createAnalyticsUI } from './analytics-ui.js';
import * as routeDB from './analytics-store.js';
import { buildCard } from './card.js';
import { buildWhatsappCard } from './share-card.js';
import { PACING_URL, GARMIN_STORE_ID } from './config.js';
import * as appConfig from './config.js';
import { CLOUD_MAX_MIB, cloudUsage, cloudRetryDelay, knownCloudMerge, cloudReady, createCloudClient, checkedBackup, emptyBackup, mergeCloud, makeManifest, manifestEqual, canonical } from './cloud-sync.js';
import { storeListing, fitForSharing, shareFit } from './garmin-transfer.js';
import { buildCheatSheet } from './chuleta.js';
import { buildTubeSheet } from './tubo.js';
import { buildTubeStrips } from './tubo-tiras.js';

// Versión del código cargado, no de una consulta a la red. Mantener sincronizada con CACHE en sw.js.
const APP_VERSION = 'v210';
const versionHtml = () => `<span class="app-version" aria-label="Versión de TactikVelo ${APP_VERSION}">${APP_VERSION}</span>`;
document.querySelector('.brandstatic')?.insertAdjacentHTML('beforeend', versionHtml());
const main = document.getElementById('main');
const dialog = document.getElementById('dialog');
dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
try { localStorage.removeItem('tv-daltonismo'); } catch { /* sin almacenamiento */ } // el modo daltonismo ya no existe
// Datos de la versión anterior (claves ruta-*): se copian una sola vez a tv-* sin borrar las originales.
try {
  if (localStorage.getItem('tv-importado') === null) {
    for (const k of ['recientes', 'ultima', 'despensa', 'calibrado', 'superficie']) {
      const v = localStorage.getItem(`ruta-${k}`); if (v !== null && localStorage.getItem(`tv-${k}`) === null) localStorage.setItem(`tv-${k}`, v);
    }
    localStorage.setItem('tv-importado', '1');
  }
} catch { /* sin almacenamiento */ }
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } },
  del(k) { try { localStorage.removeItem(k); } catch { /* sin almacenamiento */ } },
};
const FIT_VP_KEY = 'tv-fit-virtual-partner';
// Solo activa o desactiva el Virtual Partner: el horario es siempre el del Planner.
const FIT_VP_MODES = ['central', 'off'];
let FIT_VP = store.get(FIT_VP_KEY, 'central');
if (!FIT_VP_MODES.includes(FIT_VP)) FIT_VP = 'central';
const REFERENCES = R.STRATEGY_ENGINES;
const derivedMode = mode => mode==='precision'||R.mtbOnlyEngine(mode)||mode==='road'||mode==='motion';
// La dificultad de los senderos afina los motores que distinguen el terreno.
const trailEngine = (key,pace=S.pace) => pace?.profile==='mtb'&&(R.mtbOnlyEngine(key)||key==='motion');
// El Central no se elige: es la base de los demás motores y el respaldo si el recomendado no puede calcular.
const availableModes = (pace=S.pace) => R.selectableEngines(pace);
// Cada motor de terreno tiene su propia opción: la dificultad de los senderos o la compañía en carretera.
const enginePace = (key,choice,pace=S.pace) => key==='road'?withCompany(pace,choice.company):trailEngine(key,pace)?withMtbTrail(pace,choice.mtbTrail):pace;
// Las rutas anteriores conservan sus ajustes hasta una elección explícita.
// Compartir puede usar una referencia alternativa sin mover el plan guardado.
const plannerMode = () => S.exp?.engine||S.exp?.reference||S.autoKey||'central';
// El escenario conservador conserva la clave de horario 'slow' del Garmin.
// marginBase indica qué predicción se ha ampliado. Sin ella se sigue el automático.
const chosenModel = (exp=S.exp) => exp?.engine==='slow'?exp.marginBase||'':exp?.engine||'';
// Los avisos de firme, viento y nutrición siguen al motor incluso con margen.
const activeEngine = () => chosenModel()||S.autoKey||'central';
const engineName = () => S.exp?.engine==='slow'&&S.exp.marginBase?REFERENCES[S.exp.marginBase]+' · Conservador':REFERENCES[S.exp?.engine]||'Automático';
const logisticsLabel = () => S.exp?.engine?engineName():'Conservador';
function selectEngine(exp,key,conservative=false){
  const model=key==='slow'?chosenModel(exp):key;
  delete exp.marginBase;
  if(conservative||key==='slow'){
    if(model)exp.marginBase=model;
    key='slow';
  }
  if(key){exp.engine=key;exp.reference=key;}
  else {delete exp.engine;delete exp.reference;}
}
const referenceLabel = mode => REFERENCES[mode];
const raceMode = plan => plan?.reference || plan?.mode;
const fitMode = () => S.exp.vpOff || FIT_VP==='off' ? 'off' : plannerMode();
function fitVpHtml() {
  return `<label class="check"><input type="checkbox" data-fit-vp ${fitMode()==='off'?'':'checked'}> Virtual Partner</label>`;
}
const K_REC = 'tv-recientes', K_LAST = 'tv-ultima';
const K_ROUTE_PLAN = id => 'tv-plan-ruta-' + id;
const K_ANALYTICS = 'tv-analytics-v1';
let analyticsUi = null;
let mtbHistory=[], motionHistory=[], contestHistory=[], mtbGeneration=0;
async function refreshMtbHistory(){
  const generation=++mtbGeneration;
  const [reports,plans]=await Promise.all([analyticsUi.history(),routeDB.all('plans').catch(()=>[])]);
  if(generation!==mtbGeneration)return;
  mtbHistory=approvedMtb(reports,plans).map(({mtb,at,elapsed,work})=>({mtb,at,elapsed,work:{trackId:work?.trackId}}));
  const learned=motionHistory.length,comparisons=contestHistory.length,state=learningHistory(plans,reports,timeRows());
  motionHistory=approvedMotion(state);
  contestHistory=approvedContests(state);
  if((S.pace?.profile==='mtb'||learned||motionHistory.length||comparisons||contestHistory.length)&&S.track&&!S.raceView){
    if(['plan','strategy'].includes(S.stage)){
      WMEMO=null; BKEY=null; retime(); update();
    }else bookRefresh();
  }
}
function mtbFor(){
  if(S.pace?.profile!=='mtb'||!S.track||!S.tl)return null;
  return energyStudy(parallelMtb({track:S.track,tl:S.tlCentral||S.tl,pace:paceNow(),start:S.start,surfaces:surfSegs(),quality:surfQuality(),reports:mtbHistory}));
}
// Los dos motores reciben la misma ruta y el horario central. Cada uno calcula
// desde cero y conserva su propio resultado para las vistas previas.
const mtb2Studies=new WeakMap(),astraStudies=new WeakMap();
const mtb2For=()=>mountainStudy(mtb2Study,mtb2Studies);
const astraFor=choice=>mountainStudy(astraStudy,astraStudies,choice);
function mountainStudy(calculate,cache,choice=S.pace){
  if(S.pace?.profile!=='mtb'||!S.track||!S.tl)return null;
  const pace=choice===S.pace?paceNow():withMtbTrail(paceNow(),choice.mtbTrail);
  const tl=S.tlCentral||S.tl,response=S.wx&&S.wxKey===wxKeyNow()?S.wx:null;
  const astra=calculate===astraStudy;
  const key=[JSON.stringify(pace),S.start,S.samples,response,S.surf,S.astraProfile,S.sources?.ground,S.sources?.surface,S.sources?.weather,astra&&!!S.wxStale],saved=cache.get(tl);
  if(saved&&saved.key.every((v,i)=>v===key[i]))return saved.study;
  const study=calculate({points:S.track.points,tl,pace,stops:tl.t.dw||[],surfaces:surfSegs(),ground:groundSegs(),quality:surfQuality(),
    samples:S.samples,response,...(astra?{forest:forestSegs(),elevationProfile:S.astraProfile,
      trailDetailsCurrent:S.surf?.trailVersion===TRAIL_VERSION,stale:!!S.wxStale}:{}),start:S.start,hasEle:S.track.hasEle,noise:S.track.quality?.noise||0});
  cache.set(tl,{key,study});
  return study;
}
// El Motor Opus 5.6 y el Motor Road 2.0 parten del ritmo elegido, no del horario central: de él solo toman las paradas.
function motionFor(engine='motion'){
  if(!S.track||!S.tl||!S.pace)return null;
  return energyStudy(parallelMotion({engine,track:S.track,tl:S.tlCentral||S.tl,pace:paceNow(),start:S.start,samples:S.samples,
    response:S.wx&&S.wxKey===wxKeyNow()?S.wx:null,rides:motionHistory,
    surfaces:surfSegs,ground:groundSegs,deps:[S.surf,S.sources?.ground,S.sources?.surface]}));
}
// Previsiones posibles del viento para el margen del Opus 5.6. Se piden solo si se usa o se consulta ese motor.
let GUSTS={key:'',members:null,points:[],state:''};
function askGusts(){
  const key=wxKeyNow();
  if(GUSTS.key===key||S.wxLoading||S.wxStale||!S.wx||S.wxKey!==key||navigator.onLine===false)return;
  const points=ensemblePoints(S.samples),url=ensembleUrl(points,startOfDay(S.start),86400000+planTotal());
  GUSTS={key,members:null,points,state:url?'loading':'far'};
  if(!url)return;
  const mine=GUSTS,{signal}=ROUTE_CTL;
  fetch(url,{signal}).then(r=>r.ok?r.json():null).then(json=>{
    mine.members=json&&ensembleMembers(json);
    mine.state=mine.members?'ok':'error';
  }).catch(()=>{mine.state='error';}) // sin ellas queda el error típico según los días que faltan
    .then(()=>{if((mine.members||S.stage==='strategy')&&mine===GUSTS&&!signal.aborted&&key===wxKeyNow())update();});
}
function windDoubtFor(study){
  if(!study.air)return null;
  const members=GUSTS.key===wxKeyNow()?GUSTS.members:null;
  if(study.doubt===undefined||study.doubtFrom!==members){
    study.doubtFrom=members;
    study.doubt=windDoubt(study,{members,points:GUSTS.points,start:S.start,lead:(S.start-(S.wxStale||Date.now()))/86400000});
  }
  return study.doubt;
}
function motionHtml(engine,tag,row){
  const study=motionFor(engine);
  if(!study)return '';
  const open=isOpen(engine+'-study');
  if(activeEngine()===engine||open)askGusts();
  return motionPanel(study,{row,doubt:windDoubtFor(study),tag,why:engineWhy(engine,S.pace),arrival:mtbClock,open,
    detailed:!S.surf?.segs?.some(g=>g.cls)||!!S.surf.detail,searching:!!S.sLoading,pending:!!S.pendingSurface});
}
const mtbClock=ms=>pvClock(S.start+Math.round(ms/60000)*60000);
function mtbHtml(tag,row){
  const study=mtbFor();
  if(!study)return '';
  const off=S.surfOffset||0;
  const junctions=(S.sources?.surface===false?[]:S.surf?.junctions||[]).filter(d=>d>off&&d<off+S.track.distance);
  return mtbPanel(study,{row,tag,why:engineWhy('mtb',S.pace),arrival:mtbClock,open:isOpen('mtb-study'),junctions,osmState:surfState(),marked:S.wps.filter(confirmedTurn).length});
}
const K_TIME_CAL = 'tv-tiempo-cal-v1', K_WATER_CHECK = 'tv-fuentes-verificadas-v1';
const timeRows = () => { const r=store.get(K_TIME_CAL,[]); return Array.isArray(r)?r:[]; };
const timeCal = () => R.timeCalibration(timeRows(),S.pace);
const timeFactor = () => timeCal().factor;
const sourceChecks = () => store.get(K_WATER_CHECK,{}) || {};


// ---------- Formatos ----------
const nf1 = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1, minimumFractionDigits: 1 });
const km = (m) => nf1.format(m / 1000);
const int = (x) => Math.round(x).toLocaleString('es-ES');
const hm = R.clockTime;
const durShort = (ms) => { const m = Math.round(ms / 60000), h = Math.floor(m / 60), r = m % 60; return h ? (r ? `${h} h ${r}` : `${h} h`) : `${m} min`; };
const dur = (ms) => { const m = Math.round(ms / 60000); return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`; };
const dayName = (ms) => new Date(ms).toLocaleDateString('es-ES', { weekday: 'long' }).replace(/^./, (c) => c.toUpperCase());
const dayShort = (ms) => new Date(ms).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, '');
const pct = (g) => `${nf1.format(g * 100)} %`;
const COMPASS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSO', 'SO', 'OSO', 'O', 'ONO', 'NO', 'NNO'];
const compass = (d) => COMPASS[Math.round(d / 22.5) % 16];
const KIND = { cara: 'De cara', lateral: 'Lateral', favor: 'A favor', poco: 'Poco viento' };
const localInput = (ms) => { const d = new Date(ms); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };
const defaultStart = () => { const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(9, 0, 0, 0); return d.getTime(); };
// «?fecha=AAAA-MM-DD»: la salida empieza ese día a las 9:00 (se puede cambiar); sirve para enlaces desde otras páginas
const paramStart = () => { const f = new URLSearchParams(location.search).get('fecha'); if (!/^\d{4}-\d{2}-\d{2}$/.test(f || '')) return null; const t = new Date(f + 'T09:00:00').getTime(); return t > Date.now() - 3600000 ? t : null; };
const startOfDay = (ms) => { const d = new Date(ms); d.setHours(0, 0, 0, 0); return d.getTime(); };

let toastTimer;
function toast(msg, error = false) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.className = `toast show${error ? ' error' : ''}`;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.className = 'toast'; }, 3500);
}

const WP_TYPES = [
  ['avit', 'fork', 'Avituallamiento', 'Food'], ['oficial', 'flag', 'Avituallamiento oficial', 'Food'],
  ['agua', 'drop', 'Agua', 'Drinking Water'], ['inicio', 'peak', 'Inicio de puerto', 'Summit'],
  ['fin', 'flag', 'Fin de puerto', 'Summit'], ['peligro', 'warn', 'Zona peligrosa', 'Danger Area'],
  ['bajada', 'slope', 'Bajada técnica', 'Danger Area'], ['cruce', 'route', 'Cruce o desvío', 'Navaid, Blue'],
  ['bar', 'cup', 'Bar o tienda', 'Restaurant'], ['reagrupa', 'people', 'Reagrupamiento', 'Flag, Blue'],
  ['foto', 'camera', 'Foto o mirador', 'Scenic Area'], ['auxilio', 'plus', 'Primeros auxilios', 'Medical Facility'],
  ['otro', 'pin', 'Otro', 'Flag, Blue'],
];
const wpType = (id) => WP_TYPES.find((t) => t[0] === id) || WP_TYPES[WP_TYPES.length - 1];
const wpIc = (id) => ic(wpType(id)[1]);
const turnLabels = { IZQ: '↰ Izquierda', RECTO: '↑ Recto', DER: '↱ Derecha' };
const turnSuffix = w => confirmedTurn(w) ? ' · ' + turnLabels[w.turn] : '';
const wpKm = w => w.type === 'cruce' ? (w.d / 1000).toFixed(3).replace('.', ',') : km(w.d);

// ---------- Estado ----------
const SVG = { up: 'M12 16V4M7 9l5-5 5 5M4 20h16',
  chevup: 'M6 15l6-6 6 6',
  chevdn: 'M6 9l6 6 6-6',
  hist: 'M12 7v5l3 2M3 12a9 9 0 1 0 3-6.7M3 4v5h5',
  bolt: 'M13 2L4 14h7l-1 8 9-12h-7z',
  check: 'M5 12l4 4L19 6',
  pill: 'M10.5 20.5a5 5 0 0 1-7-7l9-9a5 5 0 0 1 7 7zM8.5 8.5l7 7',
  sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  partly: 'M12 2v2M4.9 4.9l1.4 1.4M2 12h2M19.1 4.9l-1.4 1.4M16 12a4 4 0 0 0-7.5-1.9M7 20a4 4 0 0 1 0-8 5 5 0 0 1 9.7 1A3.5 3.5 0 0 1 16.5 20z',
  fog: 'M4 9h16M3 13h18M5 17h14',
  rain: 'M7 15a4 4 0 1 1 1-7.9A5 5 0 0 1 18 9a3.5 3.5 0 0 1-1 6M8 19l-1 2M12 19l-1 2M16 19l-1 2',
  snow: 'M7 14a4 4 0 1 1 1-7.9A5 5 0 0 1 18 8a3.5 3.5 0 0 1-1 6M8 18h.01M12 18h.01M16 18h.01M10 21h.01M14 21h.01',
  storm: 'M7 14a4 4 0 1 1 1-7.9A5 5 0 0 1 18 8a3.5 3.5 0 0 1-1 6M13 12l-3 5h4l-3 5',
  cup: 'M5 8h11v6a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 9h2a2 2 0 0 1 0 4h-2M8 3v2M11 3v2',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 7 0 0 1 16 0',
  people: 'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 20a6 6 0 0 1 12 0M16 5.2a3 3 0 0 1 0 5.6M18 14a6 6 0 0 1 3 6',
  camera: 'M4 8h3l2-3h6l2 3h3v11H4zM12 17a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z',
  plus: 'M12 5v14M5 12h14',
  slope: 'M5 5l14 14M19 9v10H9',
  route: 'M6 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM18 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM8 18h7a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h7',
  map: 'M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14',
  wind: 'M3 8h10a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h7a2.5 2.5 0 1 1-2.5 2.5',
  cloud: 'M7 18a4 4 0 0 1 0-8 5 5 0 0 1 9.6 1.2A3.4 3.4 0 0 1 17 18z',
  fork: 'M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 3c-2 2-3 4-3 7 0 2 1 3 3 3v8',
  bottle: 'M10 3h4M10 3v3l-2 3v10a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V9l-2-3V3M8 12h8',
  drop: 'M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z',
  share: 'M12 16V4M7 9l5-5 5 5M5 14v5h14v-5',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  clip: 'M9 4h6v3H9zM7 5H5v16h14V5h-2M8 12h8M8 16h5',
  image: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M9 9.5v.01',
  phone: 'M8 3h8v18H8zM11 18h2',
  flag: 'M5 21V4M5 5h12l-2 4 2 4H5',
  play: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M10 8l6 4-6 4z',
  watch: 'M9 3h6l1 3H8zM8 18h8l-1 3H9zM7 6h10v12H7zM12 9v3l2 1',
  edge: 'M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM5 16h14M11 19h2M8 12l3-4 2 3 1-1 2 2',
  refresh: 'M20 12a8 8 0 1 0-3 6.2M20 5v5h-5',
  pin: 'M12 21s7-6 7-11a7 7 0 1 0-14 0c0 5 7 11 7 11zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  expand: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
  panel: 'M3 5h18v14H3zM3 13h18M9.5 16.5h5',
  reverse: 'M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7',
  locate: 'M12 3v3M12 18v3M3 12h3M18 12h3M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
  peak: 'M3 19l6.5-12 4 7 2.5-4L21 19z',
  warn: 'M12 4l9 16H3zM12 10v4M12 17v.01',
  close: 'M6 6l12 12M18 6 6 18',
  navmenu: 'M22 2 9 15l-6-3L22 2 12 21l-3-6',
  sharemenu: 'M6 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM18 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM18 16a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM8.6 10.5l6.8-4M8.6 13.5l6.8 4',
  downloadmenu: 'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
  chevronright: 'M9 5l7 7-7 7' };
const svg = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${SVG[k]}"/></svg>`;
/** Icono de línea suelto (hereda el color del texto). */
const ic = (k) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${SVG[k]}"/></svg>`;
const SIMP_OPTS = [3000, 2000, 1000];
// Las opciones de archivo pertenecen a la ruta. Los planes antiguos carecen de exp.
function exportSettings(saved) {
  const exp = { wps:true, climbs:true, tomas:false, bebida:true, times:false, fuentes:true, walls:true, cardgpx:false };
  for (const key of Object.keys(exp)) if (typeof saved?.[key] === 'boolean') exp[key] = saved[key];
  // Antes de v144 las subidas venían desmarcadas de serie: ese «no» no lo eligió nadie. `bebida` solo existe desde v144.
  if (typeof saved?.bebida !== 'boolean') exp.climbs = true;
  exp.simp = SIMP_OPTS.includes(saved?.simp) ? saved.simp : 0;
  exp.climbCat = [1,2,3,4].includes(saved?.climbCat) ? saved.climbCat : 5;
  exp.name = typeof saved?.name === 'string' ? saved.name.slice(0,40) : '';
  if (Object.hasOwn(REFERENCES,saved?.reference)&&saved.reference!=='central') {
    exp.reference = saved.reference;
    if(saved.vpOff===true)exp.vpOff=true;
  }
  if(Object.hasOwn(REFERENCES,saved?.engine)&&saved.engine!=='central'){
    exp.engine=saved.engine;
    if(saved.engine==='slow'&&derivedMode(saved.marginBase))exp.marginBase=saved.marginBase;
    exp.reference??=exp.engine;
  }
  if(saved?.vpOff===true)exp.vpOff=true;
  return exp;
}
const initialRouteState=()=>({
  id: null, name: '', raw: null, reversed: false, track: null, climbs: [], samples: [], tl: null, etas: [], along: null,
  surf: null, sLoading: false, sErr: '', sProg: '',
  eleSrc: 'file', dem: null, demLoading: false, demErr: '', fountains: null, fLoading: false, fErr: '', services: null, svLoading: false, svErr: '', svProg: '', showServ: false,
  start: paramStart() || defaultStart(), stage: 'setup', range: null, climbView: 'medianas', profColor: 'subidas',
  pace: { ftp: 250, rider: 72, bike: 8, profile: 'road_endurance', intent: 'z2', pFlat: 200, pClimb: 220, pDown: 100, drift: { on: false, afterH: 4, afterKm: 100, pct: 5 }, refillMin: 0, stopMin: 0, terrain: 'road', ok: { ftp: false, pFlat: false, pClimb: false, rider: false, bike: false, profile: false } },
  wx: null, wxKey: '', wxErr: '', wxStale: null, wxLoading: false,
  view: 'sencilla', mode: 'viento', arrowsKm: 4, wps: [],
  feeding: false, gph: 80, gphAuto: false, every: 30, feedOnMap: true, feedMode: 'smart', custom: null,
  cnames: {}, // nombres de puertos puestos a mano, por la posición de la cima
  versions: [], history: [], strategyName: '', // otras estrategias guardadas para esta ruta y nombre de la que se usa
  fuel: null, // avituallamiento de la ruta: bidones, rellenos, lo que se lleva y las tomas (null = por defecto)
  exp: exportSettings(), walls: [], wallsWhy: '', cursorD: null, riskOff: {},
  charts: ['viento', 'temp', 'lluvia'], tCursor: null,
  profAxis: 'km', showFont: true, showKm: false,
  mapFood: true, mapWps: true, mapClimbs: true, mapStops: true, mapGoals: true, mapNotes: true, mapArrows: true, windAnim: false, open: {},
});
let S=initialRouteState();

// Biblioteca local: IndexedDB conserva todos los tracks y sus estrategias.
// Recientes de localStorage sigue siendo una caché compatible con versiones anteriores.
const LIB_ROUTES=new Map(),LIB_PLANS=new Map(),LIB_REMOVED=new Set();
let LIB_QUERY='',LIB_FILTER='todas',LIB_READY=false,LIB_UNSAVED=false,LIB_LOADING=true;
const LIB_PENDING=new Set();
const libraryRoutes=()=>{
  const all=new Map((store.get(K_REC,[])||[]).map(r=>[r.id,r]));
  for(const [id,r] of LIB_ROUTES)all.set(id,r);
  for(const id of LIB_REMOVED)all.delete(id);
  return [...all.values()].sort((a,b)=>b.at-a.at);
};
const dbAvailable=()=>typeof routeDB!=='undefined'&&typeof indexedDB!=='undefined';
function libWrite(table,data,err){
  if(!dbAvailable())return Promise.resolve(false);
  const promise=routeDB.put(table,data).catch(e=>{LIB_UNSAVED=true;if(err)err(e);return false;});
  LIB_PENDING.add(promise);promise.finally(()=>LIB_PENDING.delete(promise));return promise;
}
async function libraryInit(){
  if(!dbAvailable()){LIB_LOADING=false;return;}
  try{
    const [routes,plans]=await Promise.all([routeDB.all('routes'),routeDB.all('strategies')]);
    for(const row of routes)if(!LIB_REMOVED.has(row.id)&&!LIB_ROUTES.has(row.id))LIB_ROUTES.set(row.id,row);
    for(const row of plans)if(!LIB_REMOVED.has(row.id)&&!LIB_PLANS.has(row.id))LIB_PLANS.set(row.id,row);
    // Migración sin borrar originales; evita reescribir los datos ya migrados.
    for(const r of store.get(K_REC,[])){
      if(!LIB_ROUTES.has(r.id)&&!LIB_REMOVED.has(r.id)){LIB_ROUTES.set(r.id,r);await libWrite('routes',r);}
      const p=recentPlan(r.id);if(p&&!LIB_PLANS.has(r.id)){LIB_PLANS.set(r.id,p);await libWrite('strategies',p);}
    }
    LIB_READY=true;
  }catch{LIB_READY=false;}finally{
    LIB_LOADING=false;
    if(dialog.open&&dialog.querySelector('.library-dlg'))refreshLibraryList();
    else if(!S.track&&!dialog.open)renderHome();
  }
}
function saveRouteRecord(row){
  LIB_ROUTES.set(row.id,row); LIB_REMOVED.delete(row.id);
  const recent=libraryRoutes().slice(0,8);
  let cached=false;
  while(recent.length&&!cached){cached=store.set(K_REC,recent);if(!cached)recent.pop();}
  const currentCached=cached&&recent.some(r=>r.id===row.id);
  void libWrite('routes',row,()=>{if(!currentCached)toast('La ruta no se pudo guardar. Exporta una copia antes de cerrar.',true);});
  return currentCached||dbAvailable();
}
// ---------- Historial de la ruta (historial.js) ----------
// Descripción del plan la última vez que se guardó. Vacía al abrir una ruta: lo primero que se guarda es el punto de partida.
let HIST=null;
function historyState(){
  const F=S.fuel||{},p=S.pace,facts={},put=(k,name,value,to,d)=>{facts[k]={name,value:plain(value),to,d};},P=S.track.points,at=Math.round;
  put('start','Salida',dayShort(S.start)+' '+hm(S.start),'!start-calendar');
  put('intent','Intensidad',R.INTENTS[p.intent]?.label||'Personalizada','pace');
  put('ftp','FTP',at(p.ftp)+' W','vatios');put('bike','Bici',[S.bikeChoice?.name,R.BIKE_PROFILES[p.profile]?.label].filter(Boolean).join(' · '),'bici');put('mass','Pesos','Tú '+p.rider+' kg, bici '+p.bike+' kg','bici');
  put('engine','Motor',engineName(),'motor');put('drift','Fatiga',p.drift?.on?'−'+p.drift.pct+' %':'Sin bajar los vatios','fatiga');
  if(p.intent==='custom')put('watts','Vatios propios','Llano '+at(p.pFlat)+', subida '+at(p.pClimb)+', bajada '+at(p.pDown)+' W','vatios');
  if(p.estimatedPauses===true)put('estimatedPauses','Pausas estimadas','Activadas','pausas');
  put('minutes','Minutos por parada','Relleno '+p.refillMin+', parada '+p.stopMin,'f-paradas');put('way','Sentido',S.reversed?'Invertido':'El del archivo','ruta');
  put('range','Tramo',S.range?'Del '+km(S.range[0])+' al km '+km(S.range[1]):'Toda la ruta','ruta');put('goal','Hora límite de llegada',S.arrivalGoal?hm(S.arrivalGoal):'Sin fijar','!deadlines');
  S.climbs.forEach((c,i)=>{
    const o=ownPower(c),name=climbName(c)||'Subida '+(i+1),to='go:ritmo:climb:'+at(c.start);
    put('w'+at(c.start),'Vatios en '+name,o?at(o.k?R.zoneWatts(p,o.k):o.w)+' W':'Los del motor',to,c.start);
    if(R.manualName(S.cnames,P,c))put('n'+at(c.start),'Nombre de la subida '+(i+1),name,'go:ruta:climb:'+at(c.start),c.start);
  });
  const stops=S.wps.filter(w=>w.type==='oficial'||w.stop>0||w.poi),marks=S.wps.filter(w=>!stops.includes(w));
  const points={stop:stops.map(w=>({d:w.d,label:[w.name||'Parada',w.stop?w.stop+' min':''].filter(Boolean).join(', '),to:'go:agua:stop:'+at(w.d)})),
    mark:marks.map(w=>({d:w.d,label:w.name||'Punto',to:'puntos'})),clock:(S.cutoffs||[]).map(c=>({d:c.d,label:(c.name||'Control')+' '+hm(c.at),to:'!deadlines'}))};
  const meals=list=>list.map(f=>({d:f.d,label:tomaLabel(f),to:'go:nutri:food:'+at(f.d)}));
  if(S.feeding){
    put('gph','Hidratos por hora',S.gphAuto?'Los del motor':S.gph+' g/h','f-hidratos');
    put('spread','Reparto de las tomas',F.hourOn?'Tu hora tipo':S.feedMode==='manual'?'Cada '+S.every+' min':'Inteligente','f-reparto');
    const sw=sweatChoice();put('sweat','Sudoración',sw==='auto'?'La que propone el motor':sw?WATER_SWEAT[sw]:'La habitual','f-agua');put('sweatSalt','Sal en el sudor',F.saltSweat?SALTS[F.saltSweat]:'La habitual','f-agua');
    put('fluid','Bebida por hora',F.mlh==null?'La del motor':at(F.mlh)+' ml/h','f-agua');put('salt','Sodio por litro',F.naTarget==null?'El del motor':at(F.naTarget)+' mg/l','f-bidones');
    const home=(F.bottles||[]).filter(b=>!b.pick);
    put('bottles','Bidones de salida',F.bottlesMode==='manual'?home.map(b=>b.ml+' ml'+(b.hc?' con '+at(b.hc)+' g':'')).join(', ')||'Ninguno':F.bottleSize?'Los del motor, de '+F.bottleSize+' ml':'Los del motor','f-bidones');
    put('mix','Contenido de los rellenos',refillName(),'f-bidones');put('stock','Solo con lo que llevo',F.onlyStock?'Sí':'No','f-despensa');put('official','Solo avituallamientos oficiales',F.officialOnly?'Sí':'No','f-paradas');
    put('gels','Geles y barritas',(F.habits?.gels||[]).map(g=>g.name).join(', ')||'Los de la despensa','f-despensa');
    for(const f of pantry())put('p-'+f.id,f.name,f.on?'Lo llevas'+(f.hc?', '+f.hc+' g':''):'No lo llevas','f-despensa');
    withPlan(()=>{
      points.food=F.tomas?meals(feeding()):null;
      points.water=drinkMode()==='manual'?refillsNow().map(r=>({d:r.d,label:r.name||'Relleno',to:'go:agua:water:'+at(r.d)})):null;
    });
    points.bottle=(F.bottles||[]).filter(b=>b.pick).map(b=>({d:b.pick.d,label:b.ml+' ml',to:'go:agua:bottle:'+at(b.pick.d)}));
    points.avoid=(F.avoid||[]).map(d=>({d,label:'Fuente',to:'f-agua'}));
  }else Object.assign(points,{food:null,water:null,bottle:[],avoid:[]});
  const start=kind=>{
    const list=motorStart(kind==='food'?F.tomasMotor:F.rellenosMotor);if(!list)return null;
    return kind==='food'?meals(withFuel({F:{tomas:list}},()=>feeding())):list.map(r=>({d:r.d,label:r.name||'Relleno'}));
  };
  return {shape:Math.round(S.tl.total/1000)+'|'+S.start,facts,points,start};
}
/** Anota lo que ha cambiado desde el último guardado. Nunca impide guardar. */
function recordHistory(){
  if(!S.track||!S.tl||S.stage!=='plan'||S.evaluating)return;
  try{
    const state=historyState(),same=HIST?.id===S.id;
    const rows=same?historyDiff(HIST.state,state):[];
    HIST={id:S.id,state};
    if(rows.length)S.history=addHistory(S.history||[],rows,Date.now());
  }catch(e){HIST=null;console.warn('Historial',e);}
}
/** Marca el principio de una estrategia: lo que se decidió al crearla no son cambios. */
function startHistory(name,clean){
  HIST=null;S.history=[...(clean?[]:S.history||[]),{k:'new',at:Date.now(),name:plain(name),was:'',now:''}].slice(-60);
}

function saveLast() {
  if(S.raceView||S.stage==='strategy')return true;
  if(!S.id)return;
  recordHistory();
  const timeline=S.track&&S.tl?stepTimeline():null;
  const plan = { id: S.id, sources:S.sources, routeFormat:S.routeFormat, exp: S.exp, workKj: routeWork(timeline)?.total ?? null, start: S.start, strategyLock:!!S.strategyLock, strategyRevision:S.strategyRevision||null, pace: S.pace, outing:S.outing, priority:S.priority, bikeChoice:S.bikeChoice, eleSrc: S.eleSrc, demFrom:S.demFrom||null, stage: S.stage, range: S.range, rangeArchive:S.rangeArchive, climbView: S.climbView, profColor: S.profColor, reversed: S.reversed, wps: S.wps,
    gph: S.gph, gphAuto: S.gphAuto===true, every: S.every, feeding: S.feeding, view: S.view, mode: S.mode, charts: S.charts, riskOff: S.riskOff, profAxis: S.profAxis, showFont: S.showFont, showServ: S.showServ, showKm: S.showKm, feedOnMap: S.feedOnMap, mapFood: S.mapFood, mapWps: S.mapWps, mapClimbs: S.mapClimbs, mapStops: S.mapStops, mapGoals: S.mapGoals, mapNotes: S.mapNotes, mapArrows: S.mapArrows, windAnim: S.windAnim, open: S.open, feedMode: S.feedMode, fuel: S.fuel, versions:S.versions, strategyName:S.strategyName, history:S.history, cnames: S.cnames, cutoffs:S.cutoffs, arrivalGoal:S.arrivalGoal, exported:S.exported, summary: timeline ? { total: timeline.total, distance:S.track.distance, np:timelineNp(timeline), marginTotal: plannerMargin(), gain: S.track.hasEle ? S.track.gain : null } : null };
  const last=store.get(K_LAST,null);
  if(last?.id&&last.id!==S.id&&!store.get(K_ROUTE_PLAN(last.id),null))store.set(K_ROUTE_PLAN(last.id),last);
  LIB_PLANS.set(S.id,plan);
  const saved=store.set(K_ROUTE_PLAN(S.id),plan);
  store.set(K_LAST,plan);
  void libWrite('strategies',plan,()=>{if(!saved)toast('No se pudo guardar la estrategia. Exporta una copia.',true);});
  return saved||dbAvailable();
}
function saveRecent(id,name,pts,dem=null){
  if(S.raceView)return;
  const existing=libraryRoutes().find(r=>r.id===id);
  if(!saveRouteRecord({...existing,id,name,pts,dem,astraGrid:S.astraGrid||undefined,at:Date.now()}))toast('El track no cabe en el almacenamiento local. Exporta una copia.',true);
}
function recentPlan(id){
  const last=store.get(K_LAST,null);
  return LIB_PLANS.get(id)||(last?.id===id?last:store.get(K_ROUTE_PLAN(id),null));
}
function libraryMeta(id,change){
  const r=libraryRoutes().find(x=>x.id===id);if(!r)return;
  saveRouteRecord({...r,...change,at:r.at});
}
function unpinRoute(id){
  if(store.get(RD_PIN,null)===id)store.del(RD_PIN);
  if(dbAvailable())void removeRace(id).catch(()=>toast('No se pudo borrar la preparación local de carrera.',true));
}
async function libraryDelete(id){
  const groups=multiGroups();
  if(groups.some(g=>g.ids.includes(id))&&!store.set(K_MULTI,removeGroupRoute(groups,id)))toast('Revisa los grupos de etapas de Mis rutas.',true);
  unpinRoute(id);
  for(const side of ['n','r'])void clearPaths(id+'|'+side).catch(()=>{});
  LIB_REMOVED.add(id);LIB_ROUTES.delete(id);LIB_PLANS.delete(id);
  store.set(K_REC,store.get(K_REC,[]).filter(x=>x.id!==id));
  store.del(K_GEAR(id));store.del(K_INV(id));store.del(K_ROUTE_PLAN(id));
  if(store.get(K_LAST,null)?.id===id)store.del(K_LAST);
  if(!S.track)renderHome();if(dialog.open&&dialog.querySelector('.library-dlg'))showRecent();
  if(dbAvailable()){const pending=Promise.all([routeDB.remove('routes',id),routeDB.remove('strategies',id)]).catch(()=>{LIB_UNSAVED=true;toast('No se pudo eliminar la copia de la biblioteca.',true);});LIB_PENDING.add(pending);try{await pending;}finally{LIB_PENDING.delete(pending);}}
}
function returnHome() {
  ++raceLoad;
  if (S.id && !saveLast() && !confirm('No queda espacio para guardar la estrategia de esta ruta. ¿Volver al inicio igualmente?')) return;
  ROUTE_CTL.abort();
  closePfull();
  S.raceView=false; S.track = null; S.id = null; S.stage = 'setup'; renderHome(); window.scrollTo(0, 0);
}

// ---------- Cálculos ----------
function build() {
  S.cmp = null; // la comparación guardada apunta a subidas y distancias de la ruta anterior
  const useDem = S.eleSrc === 'dem' && S.dem && S.dem.length === S.raw.length;
  const src = S.raw.map(([lat, lon, ele], i) => ({ lat, lon, ele: useDem ? S.dem[i] : ele }));
  const pts = S.reversed ? src.reverse() : src;
  S.full = R.buildTrack(pts);
  // «planificar solo un tramo»: se queda con los puntos entre los dos tiradores del perfil
  S.surfOffset = 0;
  if (S.range) {
    const [a, b] = S.range;
    const part = S.full.points.filter((p) => p.d >= a && p.d <= b).map((p) => ({ lat: p.lat, lon: p.lon, ele: p.ele }));
    if (part.length > 1) { S.surfOffset = S.full.points.find(p => p.d >= a && p.d <= b).d; S.track = R.buildTrack(part); } else { S.range = null; S.track = S.full; }
  } else S.track = S.full;
  S.climbs = R.findClimbs(S.track.points);
  const demFrom=useDem?S.demFrom:null;
  S.astraProfile=demFrom==='ign5'&&S.astraGrid
    ?astraElevations(S.astraGrid,S.full,S.surfOffset,S.track.distance,S.reversed):null;
  S.wallsWhy = R.wallsUnavailable(S.track, S.eleSrc, demFrom);
  S.walls = S.wallsWhy ? [] : R.findWalls(S.track.points,{maxGap:demFrom==='ign5'?50:Infinity});
  S.samples = R.samplePoints(S.track.points);
  retime();
}
const officialOnly = () => S.fuel?.officialOnly === true;
const dwellsNow = () => (S.wps || []).filter((w) => w.stop > 0 && w.d>0 && w.d<S.track.distance && (!officialOnly() || (w.type==='oficial' && !w.poi))).map((w) => ({ d: w.d, min: w.stop }));
const watts = () => R.paceWatts(S.pace);
/** Las paradas que añade la app: rellenar agua y las de «¿A qué vas?». */
const timedRefills = () => JSON.parse(S.stopsKey||'[]');
const autoStops = () => [...timedRefills(),...(S.goalStops||[])];
// La propuesta y su aplicación parten del mismo tiempo en marcha, sin volver a contar las pausas aceptadas.
function pauseBudget(base=dwellsNow(),fills=timedRefills()){
  const distance=S.track.distance;
  const plannedMin=[...base,...fills].reduce((sum,w)=>sum+(w.d>0&&w.d<distance?Math.min(180,w.min):0),0);
  return {movingMs:S.tlBase?.moving||0,plannedMin,distance};
}
/** El ritmo que recibe el motor: con la potencia propia de cada subida situada en el tramo y el sentido actuales. */
// Mismo objeto mientras no cambie nada: los motores lo usan como clave de su caché.
let PACE_NOW = {};
const paceNow = () => {
  if (!S.pace?.climbs?.length) return S.pace;
  const key = JSON.stringify([S.pace, S.surfOffset || 0, !!S.reversed]);
  if (PACE_NOW.key !== key) PACE_NOW = { key, pace: R.resolveClimbs({ ...S.pace }, { off: S.surfOffset || 0, rev: S.reversed }) };
  return PACE_NOW.pace;
};
const paceText = () => { const w = watts(); return `${w.flat} W en llano, ${w.climb} W en subidas, ${S.pace.rider + S.pace.bike} kg`; };
/** Línea técnica bajo el título: intención, vatios y FTP. */
/** Selector del control de Ritmo que tiene el foco, para devolvérselo al repintar (cabecera y pantalla previa). */
const paceFocusKey = (ae) => (!ae ? null : ae.hasAttribute('data-garage-select')?'[data-garage-select]':ae.hasAttribute('data-setup-company')?'[data-setup-company]':ae.hasAttribute('data-setup-position')?'[data-setup-position]':ae.dataset.profile ? `[data-profile="${ae.dataset.profile}"]` : ae.dataset.intent !== undefined ? '[data-intent]' : ae.dataset.driftOn !== undefined ? '[data-drift-on]' : ae.dataset.pace ? `[data-pace="${ae.dataset.pace}"]` : ae.dataset.drift ? `[data-drift="${ae.dataset.drift}"]` : ae.dataset.stopsel ? `[data-stopsel="${ae.dataset.stopsel}"]` : null);
function etasFor(start) { return S.samples.map((s) => start + R.timeAt(S.track.points, S.tl.t, s.d)); }
/**
 * Contexto «sin paradas de relleno»: las decisiones de agua (dónde se rellena) se toman SIEMPRE con él. Si se tomaran con el tiempo
 * final, cada parada de relleno alargaría la ruta, adelantaría el «me quedo sin agua» y movería el relleno, en bucle.
 */
let planContext = 0;
function withTimeline(tl, etas, along, fn) {
  const keep = [S.tl, S.etas, S.along];
  planContext++;
  [S.tl, S.etas, S.along] = [tl, etas, along];
  try { return fn(); } finally { [S.tl, S.etas, S.along] = keep; planContext--; }
}
function withBase(fn) {
  if(S.exp?.engine&&S.tlBase)return withTimeline(S.tlBase,S.etasBase,S.alongBase,fn);
  return S.tlBaseSlow ? withTimeline(S.tlBaseSlow, S.etasBaseSlow, S.alongBaseSlow, fn) : fn();
}
function withPlan(fn) {
  return S.tlSlow && !S.exp?.engine && !planContext ? withTimeline(S.tlSlow, S.etasSlow, S.alongSlow, fn) : fn();
}
function withSharePlan(fn,conservative=false) {
  if(planContext)return fn();
  const mode=S.exp.reference;
  if(!mode)return conservative?withPlan(fn):fn();
  const tl=requireTimeline(mode);
  if(mode==='central')return withTimeline(tl,S.etasCentral||S.etas,S.alongCentral||S.along,fn);
  if(mode==='slow')return withTimeline(tl,S.etasSlow,S.alongSlow,fn);
  const etas=S.samples.map(q=>S.start+R.timeAt(S.track.points,tl.t,q.d));
  const along=S.wx&&S.wxKey===wxKeyNow()?R.weatherAlong(S.samples,etas,S.wx):S.along;
  return withTimeline(tl,etas,along,fn);
}
/** El reloj que enseña el Planner: el motor elegido, la referencia elegida o, en Automático, el central. Es el de Rutómetro. */
const plannerTimeline = () => referenceTimeline(plannerMode())||S.tl;
const withPlanner = fn => S.exp?.engine?fn():withSharePlan(fn);
const planTimeline = () => (S.exp?.engine?S.tl:S.tlSlow||S.tl);
const planTotal = () => planTimeline().total;
const plannerMargin = () => S.exp?.engine ? null : S.tlSlow?.total??null;
const planTime = () => planTimeline().t;
const mealTimeline = () => planContext?S.tl:planTimeline();
const clockDuration = (ms, round = Math.round) => {
  const m = round(ms / 60000);
  return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
};
const arrivalMax = () => {
  return pvClock(S.start + planTotal());
};
/** Paradas de rellenar de ahora ([{ d, min }]): solo con el avituallamiento activo y `refillMin` > 0. Se calculan con el tiempo base. */
const refillStopList = () => withBase(() => {
  if(!S.feeding||!(S.pace.refillMin>0))return [];
  const fixed=dwellsNow().concat(S.wps.filter(w=>w.stop===0&&w.d>0&&w.d<S.track.distance));
  return R.refillDwells(refillsNow().map(r=>r.d),fixed,S.pace.refillMin);
});
/** Aire de cada tramo (viento de cara y densidad) según la previsión a la hora de paso; solo si la previsión es de estos puntos y este día. */
const envFor = (start) => (S.wx && S.wxKey === wxKeyNow() ? { envAt: R.airEnv(S.samples, S.wx, start) } : {});
/** ¿Se puede hablar de IF y «% del FTP»? No con «Personalizado» si el FTP nunca se ha puesto (valdría el de fábrica). */
const ftpShown = () => !(S.pace.intent === 'custom' && !S.pace.ok?.ftp);
const loadHtml = () => {
  const L = S.load;
  if (!L) return '';
  const bits = [`${int(L.kJ)} kJ`, `NP ${int(L.np)} W`];
  if (ftpShown() && L.if !== null) bits.push(`IF ${new Intl.NumberFormat('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(L.if)}`);
  const note = [S.tl?.wind ? 'con viento previsto' : 'sin previsión de viento', ftpShown() && !S.pace.ok?.ftp ? 'FTP sin confirmar' : ''].filter(Boolean).join(' · ');
  return `<p class="pace-load" id="pace-load"><span class="eyebrow">Carga estimada</span><span class="num">${bits.join(' · ')}</span><small>${note}</small></p>`;
};
/** Sugerencia de hidratos por la intensidad (sección 4): la banda de la intención, con «Aplicar» y sin cambiar nada hasta pulsarlo. */
/** Con el motor MTB, la parte sin asfalto y el tiempo en marcha entran en los hidratos. `null` con los demás motores. */
const trailFuel = (movingMs = R.rideLoad(S.tl?.seg)?.movingMs) =>
  activeEngine() === 'mtb' && S.pace.profile === 'mtb' && movingMs > 0 ? { movingMs, share: R.offroadShare(surfSegs()) } : null;
const routeWorkCache=new WeakMap();
/** La tabla de un motor enseña la misma carga que el plan. */
function energyStudy(study){
  if(study&&(withEnergy(study.timeline).seg.energy||1)!==(study.load?.energy||1))study.load=R.rideLoad(study.timeline.seg,S.pace.ftp);
  return study;
}
/** Gasto según tus salidas con potenciómetro: marca el horario para que sus kJ lo cuenten (ver `energyFactor`). */
function withEnergy(tl){
  if(!tl?.seg||!S.pace)return tl;
  const k=energyFactor(motionHistory,S.pace,{before:Math.min(S.start,Date.now()),workRatio:tl.seg.personalWorkRatio});
  if((tl.seg.energy||1)!==k){tl.seg.energy=k;routeWorkCache.delete(tl);}
  return tl;
}
// Los motores parten del escenario central original y el conservador sigue disponible para comparar.
function applyTimelines(pair,validWx){
  Object.assign(S,{tl:pair.tl,etas:pair.e,along:pair.a,timeRange:pair.range,
    tlCentral:pair.tl,etasCentral:pair.e,alongCentral:pair.a,
    tlSlow:pair.slow,etasSlow:pair.se,alongSlow:pair.sa});
  withEnergy(pair.tl);withEnergy(pair.slow);
  // Solo el cálculo editable evoluciona con la bici. Una referencia de
  // exportación puede ser distinta del motor elegido para planificar.
  if(!S.raceView){
    for(const field of ['engine','reference','marginBase']){
      if(S.exp[field])S.exp[field]=R.astraForBike(S.exp[field],S.pace);
    }
  }
  if(S.exp.marginBase&&!availableModes().includes(S.exp.marginBase))delete S.exp.marginBase;
  if(R.mtbOnlyEngine(S.exp.reference)&&S.pace.profile!=='mtb')S.exp.reference=S.exp.engine;
  if(S.exp.reference==='road'&&!isRoad(S.pace))delete S.exp.reference;
  S.tlSlowCentral=pair.slow;S.autoKey=null;S.alongAuto=null;
  const auto=adviceNow().key,automatic=referenceTimeline(auto);
  // El margen se aplica únicamente a la marcha del motor elegido, una sola vez.
  const key=chosenModel(),selected=key===auto?automatic:key?referenceTimeline(key):null;
  if(key&&!selected){
    if(S.exp.engine==='slow')delete S.exp.marginBase;
    else selectEngine(S.exp,'');
    if(!S.raceView&&!S.evaluating)toast('Motor no disponible para esta bici o ruta. Se usa Automático.',true);
  }
  const base=selected||automatic;
  if(base){
    // El mismo margen de marcha que la horquilla del Central, sobre la predicción activa.
    const f=pair.range.slowFactor,stops=base.total-base.moving,moving=Math.max(1,pair.tl.moving);
    const fast=(pair.range.fastTotalMs-(pair.tl.total-pair.tl.moving))/moving;
    const range={...pair.range,baseTimeSec:base.moving/1000,fastTimeSec:base.moving*fast/1000,slowTimeSec:base.moving*f/1000,
      centralTotalMs:base.total,fastTotalMs:base.moving*fast+stops,slowTotalMs:base.moving*f+stops};
    const slow=withEnergy(R.conservativeTimeline(base,range)),times=tl=>S.samples.map(q=>S.start+R.timeAt(S.track.points,tl.t,q.d));
    const weather=etas=>validWx?R.weatherAlong(S.samples,etas,S.wx):null,etas=times(base),se=times(slow);
    S.autoKey=automatic?auto:null;
    const along=weather(etas),alongAuto=automatic===base?along:automatic?weather(times(automatic)):null;
    Object.assign(S,{tl:base,etas,along,alongAuto,timeRange:range,tlSlow:slow,etasSlow:se,alongSlow:weather(se)});
  }
  if(S.exp.engine==='slow')Object.assign(S,{tl:S.tlSlow,etas:S.etasSlow,along:S.alongSlow});
}
/** Mientras el ciclista no elige su objetivo, los hidratos siguen la intensidad. «Personalizado» conserva el último. */
function syncCarbTarget(){
  if(!S.gphAuto||S.pace.intent==='custom')return;
  const sg=R.carbSuggest(S.pace,null,trailFuel());
  if(sg)S.gph=sg.mid;
}
// El horario central no depende del motor: al previsualizar otros sobre una copia, o al cambiar solo de motor, se reutiliza
// el del plan si coinciden el ritmo, las paradas, el firme y la previsión. Cualquier otro cálculo empieza de cero.
let SCENARIOS=[];
function scenariosFor(dwells,response){
  const points=S.track.points,pace=paceNow(),options={dwells,surfaces:surfSegs(),timeFactor:timeFactor(),terrainFactors:timeCal().terrain,start:S.start};
  const refs=[points,S.samples,response,S.surf,JSON.stringify([pace,options])];
  let saved=SCENARIOS.find(q=>q.refs.every((v,i)=>v===refs[i]));
  if(!saved){
    saved={refs,value:R.predictScenarios(points,pace,{...options,samples:S.samples,response})};
    SCENARIOS=[...SCENARIOS.slice(-7),saved];
  }
  return saved.value;
}
function retime({engineOnly=false}={}) {
  if(!S.evaluating&&!engineOnly)SCENARIOS=[];
  if(S.pace.profile!=='mtb' && S.pace.goal)S.pace=R.applyGoal(S.pace,'');
  if(S.pace.profile!=='mtb' && S.pace.mtbTrail)S.pace=withMtbTrail(S.pace,'auto');
  if(S.pace.company && !isRoad(S.pace)){
    S.pace=withCompany(S.pace,'solo');
    if(S.stage==='setup'&&soloEngine?.id===S.id){selectEngine(S.exp,soloEngine.engine,soloEngine.margin);soloEngine=null;}
  }
  const P = S.track.points, base = dwellsNow(), validWx = S.wx && S.wxKey === wxKeyNow();
  const calculate = dwells => scenariosFor(dwells,validWx?S.wx:null);
  const b = calculate(base);
  applyTimelines(b,validWx);
  // El motor MTB necesita la duración para fijar los hidratos.
  syncCarbTarget();
  // Decidir los rellenos sobre el mismo motor, sin el tiempo de esos
  // rellenos. Las pausas reales se incorporan una sola vez, al final.
  Object.assign(S,{tlBase:S.tl,etasBase:S.etas,alongBase:S.along,
    tlBaseSlow:S.tlSlow,etasBaseSlow:S.etasSlow,alongBaseSlow:S.alongSlow});
  const stops=refillStopList();
  S.goalStops = R.goalStops(S.pace,pauseBudget(base,stops));
  if(stops.length||S.goalStops.length)applyTimelines(calculate([...base,...stops,...S.goalStops]),validWx);
  S.stopsKey = JSON.stringify(stops);
  placeMeals();
  S.finalWind = validWx ? R.finalWind(P,S.tl.t,S.samples,S.wx,S.start) : null;
  S.load = R.rideLoad(S.tl.seg,S.pace.ftp);
  if (S.cursorD != null) S.tCursor = R.timeAt(P,S.tl.t,S.cursorD);
}
const wxKeyNow = () => `${S.samples.map((q) => `${q.lat.toFixed(3)},${q.lon.toFixed(3)}`).join(';')}|${startOfDay(S.start)}`;
const at = (d) => S.start + R.timeAt(S.track.points, S.tl.t, d);
const wxAt = (d) => {
  if (!S.along) return null;
  let best = S.along[0];
  for (const w of S.along) if (Math.abs(w.d - d) < Math.abs(best.d - d)) best = w;
  return best;
};

/** Última previsión guardada (una sola, la de la última ruta): sirve sin cobertura si es de las mismas muestras y el mismo día. */
const K_PREV = 'tv-prevision';
const savedWx = (key) => { if(S.sources?.weather===false)return null; const v = store.get(K_PREV, null); return v && v.key === key && v.json ? v : null; };
const wxWhen = (at) => `${dayName(at)} ${new Date(at).toLocaleDateString('es-ES', { day: 'numeric', month: 'numeric' })} a las ${hm(at)}`;
let weatherCtl = null;
async function fetchWeather(force = false) {
  if (S.sources?.weather===false || !S.track || ROUTE_CTL.signal.aborted) return;
  weatherCtl?.abort();
  const wasLoading = S.wxLoading;
  S.wxLoading = false;
  const from = startOfDay(S.start), to = startOfDay(S.start) + 86400000 + planTotal();
  const key = wxKeyNow();
  if (!force && key === S.wxKey && S.wx && !S.wxStale) {
    if (wasLoading) update();
    return;
  }
  if (from - Date.now() > 15 * 86400000) {
    S.wx = null; S.wxKey = ''; S.wxStale = null; S.wxErr = 'La previsión llega hasta 16 días: vuelve a mirarlo más cerca de la fecha.'; retime();
    return update();
  }
  weatherCtl = childCtl(ROUTE_CTL.signal);
  const { signal } = weatherCtl;
  // con red lenta o sin ella se enseña ya la guardada, y se cambia por la nueva cuando llegue
  const old = savedWx(key);
  if (old && (!S.wx || S.wxKey !== key)) { S.wx = old.json; S.wxKey = key; S.wxStale = old.at; retime(); }
  S.wxLoading = true; S.wxErr = ''; update();
  try {
    const samples = S.samples, request = soil => fetch(`${R.forecastUrl(samples, from, to, {soil})}&daily=sunrise,sunset`, { signal });
    const general=request(true), arome=fetchArome(samples,from,to,{signal});
    let res=await general,json=await res.json();
    if (signal.aborted || !S.track) return;
    // Algunos modelos pueden rechazar la variable opcional. En ese caso
    // recuperamos una sola vez la previsión normal sin repetir AROME.
    if ((res.status===400||res.status===422||res.ok&&json.error) &&
        /soil_moisture|invalid hourly (?:variable|parameter)|unknown hourly (?:variable|parameter)/i.test(json.reason||'')) {
      res=await request(false);
      json=await res.json();
    }
    if (signal.aborted || !S.track) return;
    if (!res.ok || json.error) throw new Error(json.reason || `Error ${res.status}`);
    json = withArome(json, await arome, samples);
    if (signal.aborted || !S.track) return;
    if (key !== wxKeyNow()) { S.wxLoading = false; return fetchWeather(); } // llegó tarde: ya se pidió otro día, sentido o tramo
    S.wx = json; S.wxKey = key; S.wxStale = null;
    store.set(K_PREV, { id: S.id, key, at: Date.now(), json });
  } catch (e) {
    if (signal.aborted || !S.track) return;
    if (key !== wxKeyNow()) return fetchWeather();
    const sv = savedWx(key);
    if (sv) { S.wx = sv.json; S.wxKey = key; S.wxStale = sv.at; S.wxErr = ''; }
    else {
      const other = store.get(K_PREV, null);
      S.wx = null; S.wxStale = null;
      S.wxErr = (navigator.onLine === false ? 'Sin conexión: no hay previsión.' : `No se ha podido cargar la previsión (${e.message}). Revisa la conexión.`)
        + (other && other.id === S.id ? ' La que tenía guardada es de otro día, sentido o tramo.' : '');
    }
  }
  S.wxLoading = false;
  retime(); update();
  // si mientras cargaba se cambió el día, la hora o el tramo, esta previsión ya no vale: se pide la que toca
  if (!S.wxErr && key !== wxKeyNow()) fetchWeather();
}
/** Qué ponerse en salidas largas (a partir de 2 h): frío al salir, chaleco antes de bajar, lluvia, calor, sol y noche. */
const clothTips = () => (S.along && S.tl ? R.clothingTips(S.along, { totalMs: S.tl.total, climbs: S.climbs || [], minMin: S.view === 'rapida' ? 60 : 120 }) : []);
/** Tercera cifra del inventario. Una falta pequeña no pide cambios, pero tampoco se esconde. */
function inventoryGap(t,bd){
  const short=Math.round(t.rest||0);
  if(bd.gap)return ['Sin cubrir',int(bd.gap)+' g','no lo llevan tomas ni bidones',' gap'];
  if(bd.extra)return ['Te sobran',int(bd.extra)+' g','más que el objetivo',''];
  return short>0?['Suficiente',int(short)+' g por debajo del objetivo','no hace falta añadir nada','']:['Sin cubrir','0 g','todo cuadra',''];
}
/** Inventario de salida: qué va en la bici y qué en cada bolsillo. Una sola fuente para la sección 4 y la vista rápida. */
const K_INV = (id) => `tv-inv-${id}`, K_POCKETS = 'tv-bolsillos';
/** ¿Quiere el reparto por bolsillos? Es opcional y viene apagado: por defecto, una sola lista de lo que va en el maillot. */
const pocketsOn = () => store.get(K_POCKETS, false) === true;
function invData() { return withPlan(() => invDataPlan()); }
function invDataPlan(tomas=S.feeding?feeding():[], drink=null) {
  const picks = picksNow();
  const F = fuel(), refHc = F.refillWith === 'igual' ? F.bottles.some((b) => !b.pick && b.hc > 0) : (foodsById()[F.refillWith]?.hc || 0) > 0;
  const stops = [...picks.map((x) => x.ms), ...(S.feeding && refHc ? [...refillsNow().map((r) => r.ms), ...stationRefills().map((x) => x.ms)] : []), ...tomas.filter((t) => t.items.some((i) => i.id === R.AVIT_FOOD.id)).map((t) => t.ms)].filter((x) => x > 0);
  // lo que bebes de cada origen (al salir, recargas, bidones que coges): es lo que cuenta el plan de ingesta
  let drinkBySrc = null;
  if (S.feeding) {
    drinkBySrc = { start: { hc: 0, na: 0 }, refill: { hc: 0, na: 0 }, pick: { hc: 0, na: 0 } };
    for (const l of (drink||drinkObj()).legs) { const o = drinkBySrc[l.src]; if (o) { o.hc += l.hc * (l.ms1 - l.ms0); o.na += l.na * (l.ms1 - l.ms0); } }
  }
  return R.inventory({ tomas, bottles: bottleGroups(), picks, sachets: powderSachets(), totalMs: S.tl.total, gph: S.gph, firstStopMs: stops.length ? Math.min(...stops) : null, byPocket: pocketsOn(), drinkBySrc });
}
function invRows(inv) {
  const rows = [];
  inv.bike.bottles.forEach((g) => rows.push({ id: g.id, n: g.n, zone: 'bici', text: `<b class="num">${g.n}×</b> bidón de <span class="num">${g.ml} ml</span> · ${g.hc ? `<span class="num">${int(g.hc)} g</span> de hidratos` : 'agua sola'}${g.na ? ` · <span class="num">${int(g.na)} mg</span> de sodio` : ''}` }));
  inv.bike.picks.forEach((x, i) => rows.push({ id: `k-${i}`, zone: 'coger', text: `Bidón de <span class="num">${x.ml} ml</span> que coges ${x.name ? `en ${esc(x.name)} ` : ''}(km <span class="num">${km(x.d)}</span>) · ${x.hc ? `<span class="num">${x.hc} g</span> de hidratos` : 'agua sola'}${x.na ? ` · <span class="num">${x.na} mg</span> de sodio` : ''}` }));
  inv.pockets.forEach((pk) => pk.items.forEach((it) => rows.push({ id: `p-${pk.key}-${it.id}`, n: it.n, zone: pk.key, text: `<b class="num">${it.n}×</b> ${esc(it.name)}` })));
  if (inv.bike.sachets) rows.push({ id: 'sobres', n: inv.bike.sachets.n, zone: 'recarga', text: `<b class="num">${inv.bike.sachets.n}×</b> sobre de recarga · ${briefingSachets(inv.bike)}` });
  return rows;
}
/** Agua necesaria entre puntos de abastecimiento en el mismo eje conservador del inventario. */
function failureHtml() {
  return withPlan(()=>{
    const P=S.track.points, opts=drinkOptions();
    const planned=[...refillsNow().map(r=>({...r,name:r.font||waterNameAt(r.d)||'Relleno'})),...stationRefills()];
    const sources=fountains();
    for(const p of planned) { const f=sources.filter(f=>Math.abs(p.d-f.d)<50).sort((a,b)=>Math.abs(a.d-p.d)-Math.abs(b.d-p.d))[0]; if(f) p.sourceId=f.id; }
    const candidates=R.refillCandidates(sources,avoided).filter(f=>f.off<30 && !planned.some(p=>Math.abs(p.d-f.d)<300))
      .map(f=>({...f,name:f.name||f.kind,ms:R.timeAt(P,S.tl.t,f.d)}));
    const r=R.sourceFailureScenarios(S.tl.total,opts,planned,candidates);
    if(!r.rows.length) return '<p class="hint">Fallo de fuente: no hay recargas previstas.</p>';
    const rows=r.rows.map(x=>{
      const a=x.alternative;
      return '<li class="'+(x.runOut!==null?'bad':'')+'"><b>Si falla '+esc(x.failed.name||'el relleno')+' (km <span class="num">'+km(x.failed.d)+'</span>)</b> · '+(x.runOut===null?'sin déficit previsto':'déficit desde km '+km(R.distAtTime(P,S.tl.t,x.runOut)))+
        (a?' · posible alternativa en km '+km(a.d)+' ('+esc(a.name)+')'+(a.runOut===null?' sin déficit simulado':' sigue habiendo déficit'):'')+'</li>';
    });
    return '<details class="fact water-legs"><summary><b>Simular fallo de una fuente</b></summary><p class="hint">Prueba cada recarga por separado en el escenario lento. Alternativas junto al recorrido; confirma acceso y potabilidad. No incluye desvíos ni garantiza disponibilidad.</p>'+ (r.baseRunOut!==null?'<p class="bad">El plan original ya presenta déficit.</p>':'')+'<ul class="plain">'+rows.join('')+'</ul></details>';
  });
}
/** Resumen de los datos ya existentes del inventario, sin modificar la estrategia. */
function briefingTotalsHtml(inv) {
  const t=inv.totals, totals=R.inventoryBreakdown(t), parts=totals.parts.filter(p=>p.key!=='falta');
  const note=totals.gap ? 'Faltan '+int(totals.gap)+' g para el objetivo'
    : totals.extra ? int(totals.extra)+' g sobre el objetivo'
    : t.objective ? 'Objetivo de '+int(t.objective)+' g' : 'Sin objetivo fijado';
  return `<div class="br-plan-title"><b>Consumo en ruta</b><small>${S.exp?.engine?engineName():'Plan conservador'}</small></div><div class="briefing-totals" role="group" aria-label="Consumo previsto en ruta">
    <div><span class="eyebrow">Hidratos previstos</span><b class="num">${int(t.hc+t.stopHc)} <small>g</small></b></div>
    <div><span class="eyebrow">${t.stopHc?'Sodio sin paradas':'Sodio previsto'}</span><b class="num">${int(t.na)} <small>mg</small></b></div>
  </div>${parts.length? `<details class="briefing-breakdown" data-sec="briefing-breakdown" ${isOpen('briefing-breakdown',false)?'open':''}><summary><b>Desglose de hidratos</b><small class="planner-note">${note}</small><span>Detalles</span></summary>
    <ul class="briefing-parts">${parts.map(p=>`<li><span><i class="ib-${p.key}"></i>${esc(p.label)}</span><b class="num">${int(p.g)} g</b></li>`).join('')}</ul>${totals.drinkNote?'<p class="hint">'+esc(totals.drinkNote)+'</p>':''}</details>`:''}`;
}
// El plan conservador alimenta tanto Bidones como el Brífing. Nunca sumar el
// líquido que se recoge en ruta a los bidones que se preparan en casa.
function briefingPoint(p){
  const w=S.wps[p.i];
  if(!w?.gpxLabel||w.d!==p.d||p.name!==w.name)return p;
  return {...p,name:R.briefingStationName(w)};
}
function briefingWater(inv) {
  return withPlan(()=>{
    const official=officialOnly(), assessment=waterAssessment();
    const profile=assessment.integrated?waterProfileNow():null;
    const rate=mlPerHour(), total=S.tl.total;
    const load=official?officialCapacity():inv.bike.bottles.reduce((v,b)=>v+b.n*b.ml,0);
    const points=assessment.points.filter(p=>!p.unavailable).map(briefingPoint);
    const first=points[0], until=first?.ms??total;
    const effort=drinkEffort(),needAt=ms=>Math.max(effortDemand(effort,rate,0,ms),profileIntervalDemand(profile,0,ms)??0);
    return {official,assessment,points,load,first,rate,total,
      demand:(from,to)=>segmentDemand(needAt,from,to),
      need:needAt(total), firstNeed:needAt(until), firstD:first?.d,
      autonomy:assessment.over?null:initialAutonomyMs(load,rate,profile,effort)};
  });
}
function briefingVolume(ml) {
  if(!Number.isFinite(ml))return '—';
  const rounded=demandMl(ml);
  return rounded<1000 ? rounded+' ml' : (rounded/1000).toLocaleString('es-ES',{maximumFractionDigits:3})+' L';
}
/** Hora de paso por un km, la misma que en Rutómetro y en las ventanas. */
const passClock=d=>dayClock(S.start,S.start+R.timeAt(S.track.points,plannerTimeline().t,d));
function briefingWaterHtml(m,inv) {
  const {official,assessment:w,load,need,first,firstNeed,firstD}=m;
  const bottles=inv?.bike.bottles||[], count=bottles.reduce((s,b)=>s+b.n,0);
  const sizes=new Map();
  for(const b of bottles)sizes.set(b.ml,(sizes.get(b.ml)||0)+b.n);
  const packed=Array.from(sizes,([ml,n])=>n+' × '+ml+' ml').join(' + ');
  const next=firstD!=null&&firstD<S.track.distance?'Hasta el km '+km(firstD):'Hasta meta';
  const label=official?'Capacidad prevista':'Bebida de salida';
  const sub=official?'Puestos oficiales':packed||'Sin bidones';
  const target=official?'f-paradas':'f-bidones';
  const needLabel=inv?.progress&&demandMl(need)>demandMl(inv.progress.consumedMl)?
    'Necesidad estimada':first?'Total en ruta':'Previsto hasta meta';
  const icon=`<svg class="br-bottle" viewBox="0 0 32 64" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M12 7V2h8v5M6 13V7h20v6M6 13h20l3 6v8l-3 4v6l3 4v16q0 5-5 5H8q-5 0-5-5V41l3-4v-6l-3-4v-8z"/><path d="M8 45h16v12H8zM8 21h16v4H8z" fill="currentColor" stroke="none"/><path d="M11 31h10m-10 5h10"/></svg>`;
  const destination=first?[(first.ml!=null?'Recogida':'Recarga'),first.name||first.font].filter(Boolean).join(' · '):'Sin recargas previstas';
  const info=first?'km '+km(first.d)+' · '+passClock(first.d)+' · '+(first.confirmed?'Agua registrada':'Sin confirmar'):
    m.autonomy==null?'Revisar capacidad':'Autonomía estimada · '+dur(m.autonomy);
  let problem=w.over?'Hay más bidones que soportes disponibles.':waterStatusText(w);
  // Solo el primer tramo se puede comparar directamente con la carga de casa.
  const toSupply=first?firstNeed:need;
  if(w.state==='deficit'&&!w.over&&toSupply>load&&w.runOut!=null){
    const missing=Math.max(1,demandMl(toSupply-load));
    const kmOut=km(R.distAtTime(S.track.points,planTime(),w.runOut));
    problem='Faltan '+briefingVolume(missing)+(first?' hasta el km '+km(firstD):' hasta meta')+' · Se acaba en el km '+kmOut;
  }
  const warn=w.state!=='covered'?`<div class="br-water-warning ${w.state==='deficit'?'is-deficit':''}" role="status">${ic('warn')}<span>${esc(problem)}</span>${fuel().waterAck===waterAckKey(w)?'':`<button type="button" class="br-text" data-act="water-ack">Marcar leído</button>`}</div>`:'';
  return `<section class="br-water tv-panel pv-priority" aria-label="Bebida del plan">
    <div class="br-water-main"><div class="br-load"><span>${label}</span>
      <div>${official||!count?'':icon}<strong data-briefing-load>${briefingVolume(load)}</strong></div>
      <small>${esc(sub)}</small></div>
      <div class="br-demand">${first?`<div><span>${next}</span><b data-briefing-leg>${briefingVolume(firstNeed)}</b></div>`:''}
      <div><span>${needLabel}</span><b data-briefing-need>${briefingVolume(need)}</b></div></div>
    </div>
    ${plannerButton(target,ic(first?'pin':'drop')+`<span><b>${esc(destination)}</b><small>${esc(info)}</small></span>`+ic('chevronright'),'br-refill')}
    ${warn}
  </section>`;
}

// Reutiliza las marcas de Nutrición. Al variar el número de unidades, no se
// arrastran los checks de la versión anterior de esa línea del inventario.
function inventoryState(rows) {
  const previous=store.get(K_INV(S.id),null);
  const state=R.mergeGear(previous,rows,gearDay());
  state.lines=Object.fromEntries(rows.map(r=>[r.id,r.text.replace(/<[^>]+>/g,'')]));
  for(const key of Object.keys(state.done)){
    if(previous?.lines&&previous.lines[key]!==state.lines[key])delete state.done[key];
  }
  return state;
}
/** Cuenta unidades (2 bidones y 5 alimentos son 7), no filas: así coincide con lo que se lee y con las tomas. */
function briefingProgress(rows,done){
  const home=rows.filter(r=>r.zone!=='coger'),sum=list=>list.reduce((n,r)=>n+(r.n||1),0);
  const count=sum(home),prepared=sum(home.filter(r=>done[r.id]));
  return {count,prepared,text:prepared+'/'+count,complete:count>0&&prepared===count};
}
function briefingMix(g) {
  const parts=[g.hc?int(g.hc)+(g.na?' g HC':' g de hidratos'):'',g.na?int(g.na)+(g.hc?' mg sodio':' mg de sodio'):''].filter(Boolean);
  return parts.join(' · ')||'Solo agua';
}
function briefingSachets({bottles,sachets}) {
  return bottles.length===1 ? briefingMix(sachets)+' por sobre' : 'Repite la mezcla de cada bidón';
}
const CAN='<svg viewBox="0 0 32 64" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"><path d="M12 7V2h8v5M6 13V7h20v6M6 13h20l3 6v8l-3 4v6l3 4v16q0 5-5 5H8q-5 0-5-5V41l3-4v-6l-3-4v-8z"/><path d="M8 40h16v17H8z" fill="currentColor" stroke="none"/></svg>';
function briefingGroup(title,items,st,detail='') {
  if(!items.length)return '';
  return `<section class="briefing-group"><h4>${esc(title)}${detail?`<small>${esc(detail)}</small>`:''}</h4>
    <ul class="gear">${items.map(i=>`<li class="grow"><label class="check">
    <input type="checkbox" data-inv="${esc(i.id)}" ${st.done[i.id]?'checked':''}>
    ${i.cans?`<span class="br-can" aria-hidden="true">${CAN.repeat(i.cans)}</span>`:''}<span class="gl">${esc(i.name)}${i.info?`<small>${esc(i.info)}</small>`:''}</span>
    <b class="br-qty">×${esc(i.n)}</b></label></li>`).join('')}</ul></section>`;
}
function briefingPackHtml(inv,st,p) {
  const {bottles,sachets}=inv.bike;
  const bike=bottles.map(g=>({id:g.id,n:g.n,cans:Math.min(4,g.n),name:'Bidón de '+g.ml+' ml',
    info:briefingMix(g)+(g.n>1&&(g.hc||g.na)?' por bidón':'')}));
  const pockets=inv.pockets.map(pk=>briefingGroup(pk.label.split(' · ')[0],pk.items.map(it=>({
    ...it,id:'p-'+pk.key+'-'+it.id})),st,pk.label.split(' · ')[1]||int(inv.totals.pocketHc)+' g de hidratos')).join('');
  const mix=sachets?briefingSachets(inv.bike):'';
  return `<section class="briefing-pack tv-panel">
    <div class="briefing-head"><h3>Inventario de salida</h3>
      ${p.count?`<span class="br-count" aria-live="polite"><span data-briefing-label>${p.complete?'Preparado':'Preparación'}</span> <b class="num" data-briefing-progress>${p.text}</b></span>`:''}
    </div>
    ${p.count?`<progress aria-label="Unidades preparadas" max="${p.count}" value="${p.prepared}"></progress>`:'<p class="hint">No hay material de salida en este plan.</p>'}
    ${briefingGroup('En la bici',bike,st,inv.totals.bikeLoaded+' g de hidratos')}
    ${pockets}
    ${sachets?briefingGroup('Para rellenar',[{id:'sobres',name:'Sobre de recarga',n:sachets.n,info:mix}],st):''}
    <div class="br-actions">${plannerButton('f-bidones',ic('bottle')+'Bidones')}${plannerButton('sec-avit',plannerIcon('food')+'Nutrición')}
    ${p.count?`<button type="button" class="pv-btn" data-act="pack-copy">${ic('clip')}Copiar lista</button>`:''}</div>
  </section>`;
}

function briefingRouteHtml(inv,m,st) {
  const picks=inv.bike.picks.map((x,i)=>({x,i})).sort((a,b)=>a.x.d-b.x.d);
  const stops=m.points.filter(p=>p.ml==null);
  const served=inv.totals.stopHc;
  const lines=stops.map(p=>`<li><b>km ${km(p.d)} · ${passClock(p.d)}</b> ${esc(p.name||p.font||'Recarga')}<small>${esc(refillName())} · ${p.confirmed?'Agua registrada':'Sin confirmar'}</small></li>`).join('');
  const supplies=picks.map(({x,i})=>({id:'k-'+i,n:1,name:`km ${km(x.d)} · Bidón de ${x.ml} ml`,
    info:[x.name,briefingMix(x),m.assessment.points.find(p=>p.k===x.k)?.unavailable?'Sin agua':''].filter(Boolean).join(' · ')}));
  const schedule=[stops.length?stops.length+(stops.length===1?' recarga':' recargas'):'',
    picks.length?picks.length+(picks.length===1?' recogida':' recogidas'):'',served?int(served)+' g en paradas':''].filter(Boolean);
  const review=schedule.length?`<details class="planner-detail" data-sec="briefing-stops" ${isOpen('briefing-stops')?'open':''}>
    <summary><b>En ruta</b><small class="planner-note">${schedule.join(' · ')}</small><span>Detalles</span></summary>
    ${lines?`<ul class="br-stops">${lines}</ul>`:''}${briefingGroup('Recogidas en ruta',supplies,st)}
    ${served?`<p class="hint">El consumo total incluye ${int(served)} g de hidratos de las paradas.</p>`:''}
    ${plannerButton('f-paradas','Revisar paradas','br-text')}
  </details>`:'';
  const curve=routeWork(),n=inv.schedule.count;
  const work=curve?`<div class="br-work"><b><span class="num">${int(curve.total)} kJ</span> previstos</b><small>${n?n+(n===1?' toma prevista':' tomas previstas'):'Sin tomas previstas'}</small>${plannerButton('trabajo','Ver análisis','br-text')}</div>`:'';
  return `<div class="br-more">${review}${briefingTotalsHtml(inv)}${work}
    ${S.climbs.length?`<details class="planner-detail"><summary><b>Última subida</b><span>Detalles</span></summary>${climbWork(S.climbs.at(-1))}</details>`:''}</div>`;
}
// Conserva las distancias del plan de alimentación antes de aplicar el reloj de paso.
// Un punto sin agua tampoco puede aportar un bidón al balance de este resumen.
function briefingInventory(){
  return withPlan(()=>{
    const schedule=foodSchedule(),{total,options,refills,picks}=waterInputs();
    const unavailable=new Set(picks.filter(x=>x.unavailable).map(x=>x.ms));
    const drink=R.drinkPlan(total,{...options,traceSupply:true,
      bottles:options.bottles.filter(b=>!unavailable.has(b.pickMs)),
      refills:refills.filter(r=>!r.unavailable).map(r=>r.ms)});
    // El perfil sigue el consumo continuo. El terreno solo condiciona los avisos en marcha.
    const points=S.track.points,tl=S.tl;
    const progress=hydrationProgress({points,tl,legs:drink.legs,portion:workConfig().drinkPortion});
    return {...invDataPlan(schedule.tomas,drink),schedule,supply:drink.supply,progress,
      consumedAt:d=>progress.atMs(R.timeAt(points,tl.t,d))};
  });
}
function briefingDay(m,inv=null){
  // Los cortes conservan el mismo reloj de Objetivos, también en Automático.
  const xcm=isXcm(S.pace),gravel=S.pace.profile==='gravel';
  const distance=gravel||isUltra(plannerTimeline().total),controls=xcm||distance?cutoffResults():[];
  const waterTime=distance&&m?planTime():null;
  // Proyecta los déficits con el reloj de Bidones antes de pasar al del Planner.
  const dry=m?.assessment.runOut!=null?withPlan(()=>briefingDrySpans(
    {...waterInputs(),points:S.track.points,times:S.tl.t},m.assessment.integrated?waterProfileNow():null)):[];
  return withPlanner(()=>{
    const f=plannerWeather(),raw=f.rows.filter(w=>!w.outsideForecast),rows=f.rows.map(wxPoint),T=S.track.distance,P=S.track.points,tl=S.tl,at=ms=>dayClock(S.start,ms),clock=d=>at(S.start+R.timeAt(P,tl.t,d)),kinds=pal();
    const end=S.start+tl.total,arrival=R.arrivalClocks(S.start,tl.total,plannerMargin()),sun=lightForRoute(S.start,end),sts=stations().map(briefingPoint),kj=routeWork()?.total,bad=noticeEntries().filter(r=>r.level==='bad'&&!String(r.id).startsWith('data-'));
    const nums=k=>raw.map(w=>w[k]).filter(Number.isFinite),pop=nums('rainProb'),feels=nums('temp'),gust=nums('gust');
    const {cuts,against,share,partial}=briefingWind(rows,T,d=>R.timeAt(P,tl.t,d),kinds);
    const points=(m?.points||[]).filter(p=>p.d>0&&p.d<T);
    const minutes=new Map(timedRefills().map(r=>[r.d,r.min]));
    const supplies=supplyPoints(points,inv?.supply||{events:[]},m?.official?'agua':inv?refillName():'',minutes);
    const posts=[
      ...sts.filter(x=>x.d<T).map(x=>({d:x.d,kind:'stop',go:'f-paradas',title:x.name||'Avituallamiento',
        note:[x.stop?x.stop+' min':'sin parar',x.water&&(!m||points.some(p=>p.ml==null&&Math.abs(p.d-x.d)<1))?'agua':'',x.food==='no'?'':'comida'].filter(Boolean).join(' · ')})),
      ...S.wps.filter(w=>!m?.official&&w.stop>0&&w.type!=='oficial'&&w.d<T)
        .map(w=>({d:w.d,kind:'stop',go:'f-paradas',title:w.name||'Parada',note:w.stop+' min'}))];
    // Un puesto puede dar agua y otro bidón sin que eso añada dos paradas.
    const stops=[...posts];
    for(const p of supplies){
      if(p.skip||stops.some(s=>Math.abs(s.d-p.d)<1))continue;
      stops.push({d:p.d,kind:p.kind,go:'f-paradas',title:p.ml!=null?'Coge un bidón de '+p.ml+' ml':'Rellena bidones',
        note:[p.name||p.font,p.confirmed?'agua registrada':p.ml!=null?'':'sin confirmar'].filter(Boolean).join(' · ')||'Punto previsto',
        level:p.ml==null&&!p.confirmed?'warn':''});
    }
    const firstSupply=supplies.find(p=>!p.skip);
    const sunsets=(sun?.nights||[]).filter(n=>n.from>S.start).map(n=>({d:R.distAtTime(P,tl.t,n.from-S.start),at:at(n.from)}));
    const list=moments({rows,total:T,clock,stops,climbs:shown().map(c=>({name:climbName(c)||'Subida '+climbNo(c),d0:c.start,d1:c.end,gain:c.gain,avg:c.avg})),dry,sunsets});
    const read=d=>{
      const w=rows.findLast(w=>w.d<=d),base=clock(d)+' · '+heightText(S.track,d,R.gradeAt(P,d,150));
      if(!w||w.out)return base+(rows.length?' · Sin previsión':'');
      return base+(w.kind&&Number.isFinite(w.wind)?' · '+int(w.wind)+' km/h '+KIND_TXT[w.kind]:' · Sin datos de viento')+(Number.isFinite(w.temp)?' · '+int(w.temp)+' °C':'');
    };
    const wait=S.sources?.weather===false?'Previsión apagada':S.wxLoading?'Cargando la previsión':'Sin previsión todavía';
    const air=feels.length?[...new Set([int(Math.min(...feels)),int(Math.max(...feels))])].join('–')+'°':'—';
    const facts=raw.length?[['Aire',air],['Rachas',gust.length?int(Math.max(...gust))+' km/h':'—'],['Lluvia',pop.length?int(Math.max(...pop))+' %':'—']]:[['Tiempo',wait]];
    if(partial)facts.push(['Previsión','parcial']);
    const spans=headwinds(rows,T),worst=spans.sort((a,b)=>(b.to-b.from)-(a.to-a.from))[0],halts=list.filter(x=>['water','bottle','stop'].includes(x.kind)),halt=halts[0];
    const cans=inv?.bike.bottles||[],count=cans.reduce((n,b)=>n+b.n,0);
    const food=inv?inv.pockets.flatMap(k=>k.items):[],pieces=food.reduce((n,x)=>n+x.n,0);
    const marks=briefingMarks({total:T,clock,meals:inv?.schedule.tomas||[],progress:inv?.progress,points:supplies,stops});
    const firstMeal=marks.find(x=>x.kind==='food');
    // El objetivo incluye la bebida. Los gramos del maillot solo describen lo que se lleva al salir.
    const hourly=m?.official?officialGph():S.gph;
    const source=m?.official?'Puestos':!S.gphAuto?'Manual':S.pace.intent==='custom'?'Plan':'Motor';
    const none={note:'Sin plan todavía',sub:'Toca para configurarlo',value:'—'},tiles=[
      !m?{kind:'bottle',name:'Beber',...none}:{kind:'bottle',go:m.official?'f-paradas':'f-bidones',name:'Beber',value:briefingVolume(m.load),note:m.official?'de capacidad':bottleText(cans)||'Sin bidones',sub:firstSupply?`${firstSupply.ml!=null?'Coge otro':'Rellena'} en el km ${km(firstSupply.d)}`:'Sin rellenos',level:m.assessment.state==='deficit'?'bad':'',art:count?`<span class="br-can">${CAN.repeat(Math.min(3,count))}</span>`:''},
      !m?{kind:'food',name:'Comer',...none}:{
        kind:'food',name:'Comer',go:m.official?'f-paradas':'f-lista',value:int(hourly)+' g/h',unit:source,
        description:'Objetivo de hidratos por hora entre comida y bebida',
        detail:m.official?'':pieces?int(inv.totals.pocketHc)+' g en '+pieces+(pieces===1?' ud.':' uds.'):'',
        note:m.official?int(hourly*m.total/3600000)+' g de hidratos en los avituallamientos':packText(food)||'Nada en el maillot',
        sub:firstMeal?'Primera toma, '+firstMeal.at:''},
      {kind:'wind',go:'wx-chart',name:'Viento de cara',value:!cuts.length?'—':against>=60000?dur(against):against>0?'<1 min':'Nada',
        note:!cuts.length?(raw.length?'Sin datos de viento':wait):partial?'Previsión parcial':worst?`${spans.length>1?'Sobre todo de':'De'} ${clock(worst.from)} a ${clock(worst.to)}`:'En toda la ruta',
        sub:partial?`${int(share*100)} % de los km con datos`:worst?`${int(share*100)} % de la ruta, hasta ${int(worst.wind)} km/h`:'',level:against/planTotal()>=.4?'warn':''},
      {kind:'stop',go:'f-paradas',name:'Parar',value:halts.length?String(halts.length):'No',unit:halts.length?halts.length===1?'parada':'paradas':'',note:halt?`${halt.at} · km ${km(halt.d)}`:'Sin paradas previstas',sub:halt?.title||''}];
    const stage=xcm?{
      total:T,points:P,hasEle:S.track.hasEle,climbs:S.climbs,walls:S.walls,work:routeWork(tl),
      waypoints:S.wps.map(w=>w.gpxLabel?{...w,name:R.briefingStationName(w)}:w),official:officialOnly(),controls,quality:surfQuality(),prudent:!S.exp.engine&&!!S.tlSlow,
      format:S.routeFormat,range:S.range,reversed:S.reversed,clock,hm:at,climbName,ride:rideTime,duration:dur,
      watts:c=>R.climbWatts(P,tl.seg,c),open:!S.raceView&&document.querySelector('#top .xcm-points')?.open
    }:null;
    const plan=stage&&stagePlan(stage),key=plan?.key?.segment;
    const long=distance?distancePlan({pace:S.pace,points:P,tl,start:S.start,water:m,segments:gravel?rawSurfaceSegments():[],
      stops:sts,controls,sunAt:sunTimes,waterEnd:ms=>R.distAtTime(P,waterTime,ms)}):null;
    const blocks=long?distanceHtml(long,{open:!S.raceView&&document.querySelector('#top .distance-details')?.open,
      volume:briefingVolume,prudent:!S.exp.engine&&!!S.tlSlow,compact:xcm}):'';
    const highlight=key?{from:key.start,to:key.end}:long?.highlight;
    const focusLabel=key?(plan.key.wall?'Muro clave':'Subida clave'):long?.track?'Pista y sendero':long?.problem?'Tramo a revisar':'Tramo más largo';
    const label='Perfil de la ruta con el viento, las tomas y las paradas'+(highlight&&S.track.hasEle?', '+focusLabel+' del km '+km(highlight.from)+' al '+km(highlight.to):'');
    const {plot,steps}=briefingProfile({id:S.raceView?'briefing-saved':'briefing',track:S.track,
      marks,read,bands:cuts,dry,highlight,label,arrival:arrival.at,open:isOpen('briefing-steps'),supply:inv?.supply,
      progress:inv?.progress,consumedAt:inv?.consumedAt});
    const legend=cuts.length?[[kinds.cara,'De cara'],[kinds.lateral,'Lateral'],[kinds.poco,'Poco'],[kinds.favor,'A favor']]:[];
    if(dry.length)legend.push(['var(--bad)','Sin agua']);
    if(highlight&&S.track.hasEle)legend.push(['var(--meteo)',focusLabel]);
    return {light:lightLabels(S.start,end,sun),top:dayHtml({name:S.name,day:dayShort(S.start),start:hm(S.start),end:arrival.at,range:arrival.margin,time:clockDuration(tl.total),bad,facts:[km(T)+' km',S.track.hasEle?'+'+int(S.track.gain)+' m':'',Number.isFinite(kj)?int(kj)+' kJ':'',untilText(S.start)]})+
      sheetHtml(tiles)+carbsHtml(inv,m&&clockDuration(m.total))+currentGroupLink()+(stage?stageHtml(stage,plan):'')+blocks+skyHtml(facts,plot,legend,steps),hours:momentsHtml(list)};
  });
}
function briefingWear(light){
  const {items,st,meteo}=gearItems(),ids=new Set(meteo.map(x=>x.id));
  return wearHtml(clothTips().map(c=>({title:c.title,d:Math.max(0,c.d||0),t:dayClock(S.start,c.ms),text:c.text})),items.filter(x=>ids.has(x.id)).map(x=>({...x,done:!!st.done[x.id]})),light);
}
function briefingHtml() {
  if(!S.feeding&&!officialOnly()){const day=briefingDay(null);return `<section class="briefing" aria-label="Brífing"><div class="bf-top">${day.top}</div><div class="bf-col"><div class="briefing-empty pv-priority"><b>Inventario de salida</b>
    <p class="hint">Crea tu TactikVelo en modo Rápida o Completa para ver los bidones y la comida de esta ruta.</p>
    <button type="button" class="btn small" data-act="step-configure">Configurar estrategia</button></div></div><div class="bf-col">${briefingWear(day.light)}${day.hours}</div></section>`;}
  const inv=officialOnly()?null:briefingInventory(), m=briefingWater(inv);
  const day=briefingDay(m,inv),top=briefingWaterHtml(m,inv);
  if(m.official)return `<section class="briefing br-official" aria-label="Brífing"><div class="bf-top">${day.top}</div><div class="bf-col">${top}<div class="tv-panel br-official-plan">
    <h3>Inventario de salida</h3><b>Hidratos del plan · ${int(officialGph()*m.total/3600000)} g</b>${officialLegsHtml()}</div></div><div class="bf-col">${briefingWear(day.light)}${day.hours}</div></section>`;
  const rows=invRows(inv), st=inventoryState(rows), p=briefingProgress(rows,st.done);
  const t=inv.totals, sodium=inv.bike.bottles.reduce((n,b)=>n+b.n*b.na,0)+inv.pockets.reduce((n,pk)=>n+pk.items.reduce((a,i)=>a+i.n*i.na,0),0);
  const units=inv.pockets.reduce((n,pk)=>n+pk.items.reduce((a,i)=>a+i.n,0),0);
  const summary=`<div class="br-loaded" aria-label="Contenido al salir">
    <div><span>En el maillot</span><strong>${units} <small>${units===1?'ud.':'uds.'}</small></strong></div>
    <div><span>HC en bidones</span><strong>${int(t.bikeLoaded)} <small>g</small></strong></div>
    <div><span>Sodio al salir</span><strong>${int(sodium)} <small>mg</small></strong></div>
  </div>`;
  return `<section class="briefing" aria-label="Brífing"><div class="bf-top">${day.top}</div>
    <div class="bf-col"><div class="br-start">${top}${summary}${inv.warn?`<p class="br-notice">${esc(inv.warn)}</p>`:''}</div>
    ${briefingPackHtml(inv,st,p)}</div><div class="bf-col">${briefingWear(day.light)}${day.hours}${briefingRouteHtml(inv,m,st)}</div></section>`;
}

/** Equipo: ítems por la previsión + los de siempre (se pueden ocultar) + los tuyos. Las marcas valen solo para esa salida. */
const K_GEARB = 'tv-equipo-base', K_GEAR = (id) => `tv-equipo-${id}`;
const gearDay = () => new Date(S.start).toLocaleDateString('sv-SE');
function gearItems() {
  if (!S.track) return { items: [], st: { done: {}, manual: [] }, hidden: [], meteo: [] };
  const end=S.start+(planTimeline()?.total||0);
  const meteo = R.gearList({ along: S.along || [], climbs: S.climbs || [], points: S.track.points, t: S.tl?.t || null, sun: lightForRoute(S.start,end), start: S.start, end });
  const hidden = store.get(K_GEARB, {}).hidden || [];
  const base = R.gearBase().filter((x) => !hidden.includes(x.id));
  const st = R.mergeGear(store.get(K_GEAR(S.id), null), [...meteo, ...base], gearDay());
  const manual = st.manual.map((m) => ({ id: m.id, label: m.label, why: '', crit: false, kind: 'manual' }));
  return { items: [...meteo, ...base, ...manual], st, hidden, meteo };
}
const saveGear = (st) => store.set(K_GEAR(S.id), st);
/** La lista de equipo que enseña Tiempo. */
function gearView() {
  const { items, st, hidden, meteo } = gearItems();
  return { items: items.map((x) => ({ ...x, done: !!st.done[x.id] })), hidden: hidden.length, meteo: meteo.length, forecast: !!S.along?.length };
}
window.addEventListener('online', () => { if (S.track && S.stage === 'plan' && S.wxStale && !S.wxLoading) fetchWeather(); });

/** Altitud del modelo del terreno para el track: IGN en España y Open-Meteo (de 100 en 100 puntos) en el resto. */
async function fetchDem() {
  if (S.demLoading || !S.track) return;
  const { signal } = ROUTE_CTL;
  S.demLoading = true; S.demErr = ''; update();
  try {
    let d = 0;
    const pts = S.raw.map(([lat, lon], i) => { if (i) d += R.haversine(S.raw[i - 1][0], S.raw[i - 1][1], lat, lon); return { lat, lon, d }; });
    const fine = await ignElevation(pts, { signal, mtb:S.pace?.profile==='mtb' });
    if (signal.aborted) return;
    const samples = fine?.samples || R.demSamples(pts);
    const elevs = fine?.elevs || [];
    let waited = false;
    for (const url of fine ? [] : R.demUrls(samples)) {
      let res = await fetch(url, { signal }), j = await res.json().catch(() => ({}));
      if (signal.aborted) return;
      // pasado el límite por minuto de Open-Meteo: se espera un minuto y se reintenta una sola vez
      if (!waited && R.isMinuteLimit(res.status, j.reason)) {
        waited = true; S.demWait = true; update();
        await sleep(61000, signal);
        if (signal.aborted) return;
        S.demWait = false; update();
        res = await fetch(url, { signal }); j = await res.json().catch(() => ({}));
        if (signal.aborted) return;
      }
      if (!res.ok || !Array.isArray(j.elevation)) throw new Error(j.reason || `Error ${res.status}`);
      elevs.push(...j.elevation);
    }
    S.dem = R.applyDem(pts, samples, elevs).map((e) => Math.round(e * 10) / 10);
    S.demFrom = fine?.source || 'om';
    S.astraGrid = fine?.source==='ign5'?packAstraGrid(fine):null;
    saveRecent(S.id, S.name, S.raw, S.dem);
  } catch (e) {
    if (signal.aborted) return;
    S.demErr = `No se ha podido cargar la altitud del terreno (${e.message}).`;
    if (S.track?.hasEle && !S.dem) S.eleSrc = 'file';
  }
  S.demLoading = false; S.demWait = false;
  build(); update(); fetchWeather();
}

// ---------- Consultas a OpenStreetMap (Overpass) ----------
// Servidores públicos de Overpass, por orden. Si uno falla o está ocupado se prueba el siguiente.
const OVERPASS = [
  ['principal', 'https://overpass-api.de/api/interpreter'],
  ['private.coffee', 'https://overpass.private.coffee/api/interpreter'],
  ['mail.ru', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter'],
];
/** Pausa que termina antes si se cancela (no falla: quien llama comprueba `signal.aborted`). */
const sleep = (ms, signal) => new Promise((res) => {
  if (signal?.aborted) return res();
  const done = () => { clearTimeout(t); signal?.removeEventListener('abort', done); res(); };
  const t = setTimeout(done, ms);
  signal?.addEventListener('abort', done, { once: true });
});
/** Un controlador por ruta abierta: al abrir otra se cancelan sus consultas de clima, altitud y OpenStreetMap. Los hijos (firme, servicios) se cancelan también con la ruta. */
let ROUTE_CTL = new AbortController();
function childCtl(parent) {
  const c = new AbortController();
  if (parent.aborted) c.abort();
  else {
    const cancel = () => c.abort();
    parent.addEventListener('abort', cancel, { once: true });
    c.signal.addEventListener('abort', () => parent.removeEventListener('abort', cancel), { once: true });
  }
  return c;
}
let SURF_CTL = null, SV_CTL = null;
const MAP_WAIT = 90000; // ms que se espera a Overpass, entre todos los servidores, antes de usar el respaldo
/** Overpass con un tope de tiempo total. */
async function overpassWithin(query, ms, signal) {
  const limit = childCtl(signal), timer = setTimeout(() => limit.abort(), ms);
  try {
    const r = await overpass(query, 75000, limit.signal);
    return r.aborted && !signal.aborted ? { error: 'los servidores no han contestado a tiempo' } : r;
  } finally { clearTimeout(timer); }
}
/**
 * Hace la consulta probando los servidores por orden (con un reintento tras unos segundos si dicen que
 * están ocupados). Devuelve { json } o { error } con lo que ha dicho cada servidor, para enseñarlo tal cual.
 */
async function overpass(query, timeoutMs = 75000, signal = null) {
  const body = `data=${encodeURIComponent(query)}`, why = [];
  for (const [name, url] of OVERPASS) {
    for (let attempt = 0; attempt < 2; attempt++) {
      if (signal?.aborted) return { aborted: true };
      const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), timeoutMs), onAbort = () => ctl.abort();
      signal?.addEventListener('abort', onAbort, { once: true });
      let r;
      try {
        const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body, signal: ctl.signal });
        r = R.readOverpass(res.status, await res.text());
      } catch (e) {
        r = signal?.aborted ? { aborted: true } : { error: e.name === 'AbortError' ? 'no ha contestado a tiempo' : 'no se ha podido conectar (sin cobertura o bloqueado)', retry: false };
      } finally { clearTimeout(timer); signal?.removeEventListener('abort', onAbort); }
      if (r.aborted || signal?.aborted) return { aborted: true }; // cancelada: ni se reintenta ni se prueba el servidor de respaldo
      if (r.json) return { json: r.json };
      if (attempt === 0 && r.retry) { await sleep(4000, signal); continue; }
      why.push(`${name}: ${r.error}`);
      break;
    }
  }
  return { error: why.join('; ') };
}

/** Fuentes de agua de OpenStreetMap a menos de 500 m (se guardan por ruta; «Buscar las más recientes» las vuelve a pedir). */
const K_FONT = 'tv-osm3'; // fuentes y, en la misma consulta, collados, picos y poblaciones (puertos y perfil)
store.del('tv-fuentes'); store.del('tv-osm2'); try { localStorage.removeItem('tv-theme'); } catch { /* sin almacenamiento */ } // el modo oscuro y «Modo sol» ya no existen
// cachés anteriores: sin ciudades ni habitantes
let fountainCtl=null;
async function fetchFountains(force = false, parent = ROUTE_CTL.signal) {
  if(force&&S.sources)S.sources.water=true;
  if(S.sources?.water===false)return;
  if (S.fLoading || !S.full) return;
  const id = S.id;
  const cache = store.get(K_FONT, {});
  if (!force && cache[S.id]) { S.fountains = cache[S.id]; return refreshDataNotices(); }
  fountainCtl?.abort();fountainCtl=childCtl(parent);
  const sig=fountainCtl.signal;
  S.fLoading = true; S.fErr = ''; refreshDataNotices(); if (S.stage === 'plan') renderRest();
  const { json, error, aborted } = await overpass(R.fountainsQuery(S.full.points), 75000, sig);
  if (aborted || sig.aborted || id !== S.id) return; // otra ruta: el resultado no es de esta (y no se guarda con su id)
  S.fLoading = false;
  if (!json) { S.fErr = `No se han podido buscar las fuentes en OpenStreetMap. ${error}.`; refreshDataNotices(); if (S.stage === 'plan') renderRest(); return; }
  // solo se guarda lo que sirve (agua a ≤ 600 m y nombres a ≤ 1,2 km del track, con las etiquetas justas): así no se llena el móvil
  const elements = R.trimOsm(json.elements || [], S.full.points);
  S.fountains = { at: Date.now(), elements };
  delete cache[S.id];
  const all = { ...cache, [S.id]: S.fountains };
  const keys = Object.keys(all);
  while (keys.length > 10) delete all[keys.shift()];
  while (keys.length && !store.set(K_FONT, all)) delete all[keys.shift()];
  update();
}
/** Servicios cerca de la ruta (bares, tiendas, talleres, baños, refugios): consulta aparte de las fuentes y caché propia, para que un fallo aquí no pierda nada de lo otro. */
const K_SERV = 'tv-servicios';
async function fetchServices(force = false, parent = ROUTE_CTL.signal) {
  if(force&&S.sources)S.sources.services=true;
  if(S.sources?.services===false)return;
  if (!S.full) return;
  const id = S.id, cache = store.get(K_SERV, {}), have = cache[id];
  if (have && !S.services) S.services = have; // lo guardado se ve siempre, aunque esté incompleto o no haya conexión
  if (S.svLoading) return;
  if (!force && have && !have.partial) { S.services = have; return update(); }
  const qs = R.servicesQuery(S.full.points);
  // si la caché es parcial solo se piden los trozos que faltaron (la partición es siempre la misma para una ruta)
  const todo = have?.miss?.length && have.n === qs.length && !force ? have.miss : qs.map((_, k) => k);
  if (navigator.onLine === false) { S.svErr = have ? 'Sin conexión: se ven los servicios que ya estaban guardados.' : 'Sin conexión: no se pueden buscar servicios ahora.'; return update(); }
  SV_CTL?.abort(); const ctl = childCtl(parent); SV_CTL = ctl; const sig = ctl.signal;
  const keep = have && todo.length < qs.length ? have.items : [], items = [...keep], bad = [];
  S.svLoading = true; S.svErr = ''; S.svProg = ''; let lastErr = ''; refreshDataNotices();
  if (S.stage === 'plan') renderRest(); // para que salga «buscando…» y no «aún no se han buscado»
  for (let j = 0; j < todo.length; j++) {
    if (sig.aborted || id !== S.id) return; // se ha abierto otra ruta: esta búsqueda ya no cuenta
    const k = todo[j];
    S.svProg = `Buscando servicios en OpenStreetMap: trozo ${j + 1} de ${todo.length}…`;
    if (j) await sleep(1500, sig); // sin prisa entre trozos: los servidores públicos limitan las consultas seguidas
    if (sig.aborted) return;
    const { json, error } = await overpass(qs[k], 60000, sig);
    if (sig.aborted || id !== S.id) return; // cancelada: sin error, sin guardar nada parcial
    if (!json) { bad.push(k); lastErr = error; continue; }
    items.push(...R.trimServices(json.elements || [], S.full.points, { cap: false }));
  }
  S.svLoading = false; S.svProg = '';
  const seen = new Set(), uniq = R.capServices(items.filter((x) => !seen.has(x.i) && seen.add(x.i)));
  if (bad.length && !uniq.length) {
    S.svErr = `No se han podido buscar los servicios. ${lastErr}.`;
    // El fallo no cambia el agua ni el contenido de la despensa.
    return update();
  }
  S.services = { at: Date.now(), items: uniq, ...(bad.length ? { partial: true, miss: bad, n: qs.length } : {}) };
  if (bad.length) S.svErr = `Faltan servicios de ${bad.length === 1 ? 'un trozo' : `${bad.length} trozos`} de la ruta (${lastErr}). Pulsa «Volver a buscar»: solo se piden los que faltan.`;
  delete cache[id]; // al final de la lista: si se llena el móvil se borran antes las rutas más viejas
  const all = { ...cache, [id]: S.services }, keys = Object.keys(all);
  while (keys.length > 10) delete all[keys.shift()];
  while (keys.length && !store.set(K_SERV, all)) delete all[keys.shift()];
  update();
}
let svMemo = null;
const services = () => {
  if (!S.services) return [];
  if (svMemo && svMemo.src === S.services && svMemo.pts === S.track.points) return svMemo.list;
  const list = R.parseServices(S.services.items, S.track.points);
  svMemo = { src: S.services, pts: S.track.points, list };
  return list;
};
/** Firme de la ruta (carretera, pista, sendero) desde OpenStreetMap, por trozos de ~30 km; se guarda por ruta y sentido. */
const K_SURF = 'tv-superficie';
const TRAIL_VERSION = 1; // Material del sendero y grados distintos al subir y bajar.
const surfKey = () => `${S.id}|${S.reversed ? 'r' : 'n'}`;
const useForest=()=>S.sources?.surface!==false&&S.sources?.weather!==false;
const forestSegs=(surface=S.surf)=>useForest()?R.forestInRange(surface?.forest,S.surfOffset||0,S.track.distance):[];
// El mapa es consultable con cualquier motor. Solo los dos Astra lo aplican.
// Un margen conservador hereda el motor elegido, no la referencia de exportación.
const astraWind=key=>key==='astra'||key==='precision';
function environmentFor(rows){
  const key=activeEngine(),forest=forestSegs();
  const eligible=key==='precision'&&forest.length?precisionFor()?.sheltered||[]:
    key==='astra'&&forest.length?astraFor()?.sheltered||[]:forest;
  return R.routeEnvironment(rows,surfSegs(),forest,S.track.distance,astraWind(key),eligible);
}
const mappedForest=segments=>(segments||[]).reduce((m,g)=>m+g.d1-g.d0,0);
const needsForest=surface=>useForest()&&!!S.full&&mappedForest(surface?.forest)<S.full.distance-.01;
let forestCtl=null;
const fetchingForest=()=>!!forestCtl&&!forestCtl.signal.aborted;
async function fetchSurface(force = false, parent = ROUTE_CTL.signal) {
  if(force&&S.sources)S.sources.surface=true;
  if (S.sLoading || (!force&&fetchingForest()) || !S.full || S.sources?.surface===false || S.pendingSurface) return;
  S.surfaceAttempted=true;
  const cache = store.get(K_SURF, {});
  const have = cache[surfKey()], miss = (have?.segs || []).filter((g) => g.miss);
  const topology=S.pace?.profile==='mtb';
  const refreshTrail=topology && have?.trailVersion!==TRAIL_VERSION && have?.segs?.some(g=>g.cls==='sendero') && globalThis.navigator?.onLine!==false;
  const cached=!force&&have&&!miss.length&&!refreshTrail;
  const searchForest=useForest()&&(force||needsForest(have));
  if (cached&&!searchForest) { S.surf = have; retime(); return update(); }
  const key = surfKey(), P = S.full.points, all = R.surfaceChunks(P);
  // si ya hay trozos buenos guardados, se conservan y solo se piden los que faltan (los trozos son siempre los mismos para una ruta)
  const resume = miss.length && miss.every((g) => all.some((c) => c[0] === g.d0 && c[1] === g.d1));
  const chunks = cached ? [] : resume ? all.filter((c) => miss.some((g) => g.d0 === c[0] && g.d1 === c[1])) : all;
  SURF_CTL?.abort(); const ctl = childCtl(parent); SURF_CTL = ctl; const sig = ctl.signal;
  // El bosque es opcional. Se consulta en paralelo y no obliga a repetir
  // la búsqueda de firme al abrir rutas guardadas con versiones anteriores.
  forestCtl=searchForest?childCtl(sig):null;
  const forestRequest=forestCtl;
  let found=null;
  const cover=searchForest?forestCover(P,{signal:forestRequest.signal,timeout:3500}).catch(()=>[]).then(rows=>{
    found=forestRequest.signal.aborted?[]:rows;
    if(forestCtl===forestRequest)forestCtl=null;
  }):null;
  S.sLoading = !cached; S.sErr = '';
  const result = cached ? have : { at: Date.now(), segs: resume ? have.segs.filter((g) => !g.miss) : [], quality: resume ? [...(have.quality || [])] : [] }; refreshDataNotices();
  if(resume&&have.detail)result.detail=[...have.detail];
  if(have?.forest)result.forest=have.forest;
  if(topology&&!cached)result.junctions=resume?[...(have.junctions||[])]:[];
  if (resume && have.lite) result.lite = have.lite.filter(([a, b]) => !chunks.some((c) => c[0] === a && c[1] === b));
  const failed = []; let lastErr = '', down = false, kept = 0;
  for (let k = 0; k < chunks.length; k++) {
    if (sig.aborted || key !== surfKey()) return; // se ha cambiado de ruta o de sentido: quien lo cambia ya reinicia el estado
    S.sProg = `Buscando en OpenStreetMap qué es carretera, pista o sendero (unos 30 a 45 segundos por cada 30 km). Van ${k + 1} de ${chunks.length} trozo${chunks.length > 1 ? 's' : ''} de unos ${Math.round((chunks[0][1] - chunks[0][0]) / 1000)} km.`;
    const [d0, d1] = chunks[k];
    if (k && !down) await sleep(1500, sig); // sin prisa entre trozos: los servidores públicos limitan las consultas seguidas
    if (sig.aborted) return;
    // Si ya han fallado todos los servidores, el resto de la ruta no vuelve a esperarlos.
    let { json, error } = down ? { error: lastErr } : await overpassWithin(R.surfaceQuery(P, d0, d1, topology), MAP_WAIT, sig);
    // Al renovar una caché anterior, una respuesta vacía no debe borrar
    // caminos ya identificados ni impedir la consulta del trozo siguiente.
    if ((!json || (refreshTrail && !json.elements?.length)) && !sig.aborted) {
      if(!json){down = true; lastErr = error;}
      const inside = (g) => g.d0 >= d0 - 1 && g.d1 <= d1 + 1, old = resume ? [] : (have?.segs || []).filter(inside);
      const lite=have?.lite?.some((c) => c[0] === d0 && c[1] === d1);
      if (old.some((g) => g.cls) && !old.some((g) => g.miss) && (!lite || refreshTrail)) {
        // Lo guardado es más completo que el respaldo: se conserva.
        if(lite)(result.lite ||= []).push([d0,d1]);
        result.segs.push(...old);
        for(const row of have.quality||[]){
          if(row.d0<d1&&row.d1>d0)result.quality.push({...row,d0:Math.max(d0,row.d0),d1:Math.min(d1,row.d1)});
        }
        if (have.detail) (result.detail ||= []).push(...have.detail.filter(inside));
        if (topology) result.junctions.push(...(have.junctions || []).filter((d) => d >= d0 && d < d1));
        kept++; continue;
      }
      if(!json){
        json = await surfaceTiles(P, d0, d1, { signal: sig });
        if (json) (result.lite ||= []).push([d0, d1]);
      }
    }
    if (sig.aborted || key !== surfKey()) return; // cancelada: no se toca S.surf ni se guarda lo parcial (los trozos sin pedir no tendrían marca «miss»)
    if (!json) {
      // ese trozo queda «sin datos», pero se sigue con los demás
      result.segs.push({ d0, d1, cls: '', miss: 1 });
      failed.push(`km ${Math.round(d0 / 1000)}-${Math.round(d1 / 1000)}`); lastErr = error;
    } else {
      result.segs.push(...R.matchSurface(P, json.elements || [], d0, d1, { quality: result.quality }));
      // Opus y Astra comparten la misma información de firme y senderos.
      (result.detail||=[]).push(...matchGround(P,json.elements||[],d0,d1).map(g=>({...g,d0:Math.round(g.d0),d1:Math.round(g.d1)})));
      // Reutilizar la geometría ya consultada. No se descargan teselas en lote.
      if(!LIB_REMOVED.has(S.id))void savePaths(key,d0,d1,pathSketch(json.elements||[])).catch(()=>{});
      if(topology)result.junctions.push(...mtbJunctions(P,json.elements||[],d0,d1));
    }
    // Las respuestas parciales solo cambian la vista previa de una ruta nueva.
    if(S.stage==='strategy'&&!S.strategyRevision&&k+1<chunks.length){
      const remaining=chunks.slice(k+1).map(([d0,d1])=>({d0,d1,cls:'',miss:1}));
      S.surf={...result,segs:[...result.segs,...remaining]};retime();update();
    }
  }
  if(sig.aborted||key!==surfKey())return;
  S.sLoading = false; S.sProg = '';
  if(!cached&&((!resume&&!kept)||have?.trailVersion===TRAIL_VERSION))result.trailVersion=TRAIL_VERSION;
  if (kept) { if (kept === chunks.length) result.at = have.at; toast('OpenStreetMap no contesta. Se mantiene el firme que ya tenías.', true); }
  if(!cached){
    result.segs.sort((a,b)=>a.d0-b.d0);result.quality.sort((a,b)=>a.d0-b.d0);
    result.detail?.sort((a,b)=>a.d0-b.d0);
  }
  if (failed.length) S.sErr = `No se ha podido saber la superficie ${failed.length === all.length ? 'de ninguna parte de la ruta' : `de ${failed.join(', ')}`}. ${lastErr}. Lo que sí se ha bajado queda guardado: «Volver a buscar» pide solo lo que falta.`;
  // Un mapa lento no retrasa el firme ni cambia la recomendación de motor.
  // Evitar sustituir una propuesta que el ciclista ya esté comparando.
  if(cover&&!found){
    if(!cached)offerSurface(key,result);
    else if(!S.surf){S.surf=have;retime();update();}
    await cover;
    if(sig.aborted||key!==surfKey()||S.pendingSurface?.preview)return;
    if(!useForest()||!found?.length)return update();
    if(!cached&&S.surf!==result&&S.pendingSurface?.candidate!==result)return;
  }
  offerSurface(key,useForest()&&found?.length?{...result,forest:R.mergeForest(have?.forest,found)}:result);
}
function offerSurface(key,result){
  // Un cálculo confirmado conserva su firme hasta que el ciclista acepte el cambio.
  const current=rawSurfaceSegments().filter(g=>g.cls), next=rawSurfaceSegments(result).filter(g=>g.cls);
  const graded=[activeEngine(),S.exp?.reference].some(R.mtbOnlyEngine)&&JSON.stringify(surfQuality())!==JSON.stringify(surfQuality(result));
  // El estado de una pista puede cambiar aunque la clase de firme se mantenga.
  const detailed=[activeEngine(),S.exp?.reference].some(k=>Wizard.detailField(k)==='detail')&&JSON.stringify(S.surf?.detail||null)!==JSON.stringify(result.detail||null);
  const shelter=surface=>forestSegs(surface).filter(g=>g.wooded);
  const forestChanged=astraWind(activeEngine())&&JSON.stringify(shelter(S.surf))!==JSON.stringify(shelter(result));
  if(S.strategyRevision&&(forestChanged||graded||detailed||JSON.stringify(current)!==JSON.stringify(next))){
    if(next.length||forestChanged)S.pendingSurface={key,candidate:result,forestChanged};
    return update();
  }
  S.surf=result; rememberSurface(key,result);
  retime();update();
}
function rememberSurface(key,surface){
  const saved=store.get(K_SURF,{});
  delete saved[key];
  if(surface)saved[key]=surface;
  const keys=Object.keys(saved);
  while (keys.length > 10) delete saved[keys.shift()];
  store.set(K_SURF, saved);
}
/** Tramos de firme en las distancias del track que se planifica (por si es solo un tramo). */
function surfSegs() {
  const segs=rawSurfaceSegments();
  return S.sources?.ground&&S.sources.ground!=='auto'
    ? Wizard.surfaceInfo(segs,S.track.distance,S.sources.ground).intervals : segs;
}
function rawSurfaceSegments(surface=S.surf) {
  if (!surface||S.sources?.surface===false) return [];
  const off = S.surfOffset || 0, len = S.track.distance;
  return surface.segs.map((g) => ({ d0: Math.max(0, g.d0 - off), d1: Math.min(len, g.d1 - off), cls: g.cls })).filter((g) => g.d1 > g.d0);
}
/** Firme detallado por tramo. Donde el mapa no tiene vía manda la elección del ciclista, si la hay. */
function groundSegs() {
  if(!Array.isArray(S.surf?.detail)||S.sources?.surface===false)return null;
  const off=S.surfOffset||0,len=S.track.distance,chosen=S.sources?.ground&&S.sources.ground!=='auto';
  return S.surf.detail.filter(g=>!chosen||g.k!=='x').map(g=>({...g,d0:Math.max(0,g.d0-off),d1:Math.min(len,g.d1-off)})).filter(g=>g.d1>g.d0);
}
/** Estado de la dificultad para el panel MTB. El firme guardado antes de v124 no la lleva ('missing'). */
function surfState() {
  return S.sources?.surface===false ? 'off' : S.sLoading ? 'loading' : S.pendingSurface ? 'pending' : !S.surf ? 'off' : !Array.isArray(S.surf.quality) ? 'missing' : S.surf.lite?.length ? 'lite' : 'ready';
}
/** Dificultad declarada en OpenStreetMap, en las distancias del track que se planifica.
 *  'unmapped': OSM respondió y no hay camino cerca. Un trozo sin respuesta (`miss`) no cuenta como tal. */
function surfQuality(surface=S.surf) {
  if (!surface||S.sources?.surface===false) return [];
  const off = S.surfOffset || 0, len = S.track.distance;
  return [...(surface.quality||[]), ...surface.segs.filter((g) => !g.cls && !g.miss).map((g) => ({ d0: g.d0, d1: g.d1, q: 'unmapped' }))].map((g) => ({ ...g, d0: Math.max(0, g.d0 - off), d1: Math.min(len, g.d1 - off) })).filter((g) => g.d1 > g.d0);
}
const SURF = { carretera: 'Carretera', pista: 'Pista', sendero: 'Sendero', '': 'Sin datos' };
const SURF_COL = { carretera: '#4b5563', pista: '#b5651d', sendero: '#2e7d32', '': '#8793A0' };
const surfColor = (c) => SURF_COL[c];

/** Tu nombre para una subida; vacío, vuelve el de OpenStreetMap. */
function climbRename(i, name) {
  const c = S.climbs[i], P = S.track.points; if (!c) return null;
  for (const k of Object.keys(S.cnames)) if (R.manualName({ [k]: 1 }, P, c)) delete S.cnames[k];
  if (name.trim()) S.cnames[R.summitKey(P, c)] = name.trim().slice(0, 40);
  return c;
}
/** Nombre de una subida: el tuyo si lo has puesto, si no el de OpenStreetMap (collado, pico o pueblo), o ''. */
let NAMES = { key: null, list: [] };
function climbName(c) {
  const manual = R.manualName(S.cnames, S.track.points, c);
  if (manual) return manual;
  if (!S.fountains) return '';
  if (NAMES.key !== S.climbs || NAMES.at !== S.fountains.at) NAMES = { key: S.climbs, at: S.fountains.at, list: R.climbNames(S.fountains.elements, S.track.points, S.climbs) };
  return NAMES.list[S.climbs.indexOf(c)]?.name || '';
}

let fMemo = null;
const fountains = () => {
  if (!S.fountains) return [];
  if (fMemo && fMemo.src === S.fountains && fMemo.pts === S.track.points) return checkedSources(fMemo.list);
  const list = R.parseFountains({ elements: S.fountains.elements }, S.track.points);
  fMemo = { src: S.fountains, pts: S.track.points, list };
  return checkedSources(list);
};
const checkedSources = list => { const checks=sourceChecks(); return list.map(f=>{ const check=R.waterVerification(checks[f.id]); return {...f,check,unsure:f.unsure || check.status==='dry'}; }); };
const drySourceAt = d => fountains().some(f=>f.check.status==='dry' && Math.abs(f.d-d)<50) || S.wps.some(w=>w.poi?.category==='water' && Math.abs(w.d-d)<50 && R.waterVerification(sourceChecks()[w.poi.id]).status==='dry');
/** Poblaciones por las que pasa la ruta (de la misma consulta de OpenStreetMap), por orden de importancia. */
let TOWNS = { key: null, at: null, list: [] };
function towns() {
  if (!S.fountains) return [];
  if (TOWNS.key !== S.track || TOWNS.at !== S.fountains.at) TOWNS = { key: S.track, at: S.fountains.at, list: R.townsAlong(S.fountains.elements, S.track.points) };
  return TOWNS.list;
}

/** Amanecer en origen y ocaso en destino, incluso sin red. */
function sunTimes(startMs = S.start) {
  const wx = S.wx && S.wxKey === wxKeyNow() ? S.wx : null;
  return R.routeSun(S.track?.points, wx, startMs);
}
const lightForRoute=(start,end)=>routeLight(start,end,S.track?.points?.[0]?.lon,sunTimes);
const darkMinutes = (start,end) => lightForRoute(start,end)?.minutes??0;

// ---------- Mejor hora de salida ----------
/** «Mejor hora» antes de crear el plan, en el calendario de salida: a quién avisar cuando llega algo. */
const BEST={view:null};
const bestHost=()=>BOOK?.view||BEST.view;
/** Salidas posibles del día (cada 15 min, con previsión para toda la ruta): la de menos viento de cara y lluvia, con luz. */
/** Tiempo de la salida si se sale a `st`: con el aire previsto a las horas en que pasaría (el de `S.tl` solo vale para la hora actual). */
function tlFor(st) { return departureCandidate(st).schedule; }
let BOD = { k: '', wx: null, v: null };
/** Evalúa meteo y luz de cada candidato en sus dos horarios. La logística
 * se comprueba por separado al aplicar la hora con los ajustes actuales. */
function departureCandidate(st,samples=S.samples,response=S.wx) {
  const P=S.track.points;
  const pair=R.predictScenarios(P,paceNow(),{dwells:[...dwellsNow(),...autoStops()],
    surfaces:surfSegs(),timeFactor:timeFactor(),terrainFactors:timeCal().terrain,samples,response,start:st});
  const engine=S.exp?.engine;
  let tl,wx,slow,slowWx,auto,autoWx;
  // Evaluar el mismo motor con el viento a otra hora, sin guardar cambios
  // en la ruta ni sustituir la comparación que el ciclista está viendo.
  const original=S,memo=precisionMemo;
  try{
    S={...original,exp:{...original.exp},evaluating:true,start:st,samples,wx:response};
    S.wxKey=wxKeyNow(); // la previsión recibida es la de esas muestras y ese día
    applyTimelines(pair,!!response);
    tl=S.tl;wx=S.along;slow=S.tlSlow;slowWx=S.alongSlow;auto=S.autoKey;autoWx=S.alongAuto;
  }finally{S=original;precisionMemo=memo;}
  const schedule=engine?tl:slow, end=st+schedule.total;
  const sun=routeLight(st,end,P[0]?.lon,ms=>R.routeSun(P,response,ms));
  const base=autoWx?auto:'central', extra=derivedMode(engine)&&engine!==base?{[engine]:wx}:{};
  let verdict=R.planVerdict({start:st,end,sun,base,central:autoWx||pair.a,slow:slowWx,...extra,engine,climbs:S.climbs||[],off:S.range?.[0]||0,fmt:hm});
  if(R.cutoffRows(P,schedule.t,st,activeCutoffs()).some(r=>r.margin<0))verdict={...verdict,level:'bad',label:'NO-GO // RIESGO'};
  const valid=S.sources?.weather!==false&&!(response===S.wx&&S.wxStale)&&[pair.a,slowWx,wx].every(rows=>rows?.length&&rows.every(w=>!w.outsideForecast && [w.temp,w.feels,w.wind,w.windFrom,w.gust,w.rainProb,w.code].every(Number.isFinite)));
  const dark=sun?.minutes??0;
  return {st,total:tl.total,slow:schedule.total,schedule,wx,w:wx?.[0],verdict,valid,score:R.departureScore(wx||[],dark),dark};
}
const bestOfDay=day=>R.drain(bestOfDaySteps(day));
function* bestOfDaySteps(day) {
  if(S.sources?.weather===false||S.wxStale||S.wxErr||S.wxLoading||!S.wx||S.wxKey!==wxKeyNow())return null;
  const k=[day,S.id,S.start,S.tl.total,planTotal(),wxKeyNow(),S.stopsKey,S.wxStale,JSON.stringify(S.pace),JSON.stringify(activeCutoffs())].join('|');
  if(BOD.k===k&&BOD.wx===S.wx)return BOD.v;
  const first=Array.isArray(S.wx)?S.wx[0]:S.wx, last=first?.hourly?.time?.at(-1)*1000;
  let best=null, done=0;
  if(S.wx&&S.wxKey===wxKeyNow()&&Number.isFinite(last)&&!S.wxStale){
    const pre=[],sun=sunTimes(day+12*3600000);
    for(let st=Math.max(day,Math.ceil(Date.now()/900000)*900000);st<day+86400000&&st<=last;st+=900000)
      if(!sun||st>=sun.rise&&st<sun.set)pre.push({st,score:R.departureScore(R.weatherAlong(S.samples,etasFor(st),S.wx),darkMinutes(st,st+planTotal()))});
    // La puntuación barata ordena las pruebas; nunca permite saltarse el veredicto.
    // Si las primeras horas no son GO, seguimos buscando.
    for(const c of pre.sort((a,b)=>a.score-b.score)){
      yield;
      const v=departureCandidate(c.st);
      if(!v.valid||v.st+v.slow>last||v.verdict?.level!=='go')continue;
      if(!best||v.score<best.score||(v.score===best.score&&v.st<best.st))best=v;
      if(++done>=3)break;
    }
  }
  BOD={k,wx:S.wx,v:best};return best;
}
// ---------- Mejor día de los próximos 7 ----------
// Una sola petición ligera (12 puntos, 8 días, pocas variables) por ruta; se guarda 45 min y se vuelve a calcular sola si cambia el ritmo.
const WEEK = { json: null, samples: null, at: 0, key: '', loading: false, err: '', memo: null };
let weekCtl=null, mudCtl=null;
function cancelWeatherTools(){
  weekCtl?.abort();mudCtl?.abort();
  S.mudLoading=false;
  Object.assign(WEEK,{json:null,samples:null,at:0,key:'',loading:false,err:'',memo:null});
  BOD={};BHS={};
}
const weekKey = () => `${surfKey()}|${S.range?.join('-') || 'full'}|${new Date().toDateString()}`;
async function fetchWeek() {
  if (S.sources?.weather===false || WEEK.loading || !S.track || ROUTE_CTL.signal.aborted) return;
  const key = weekKey();
  if (WEEK.json && WEEK.key === key && Date.now() - WEEK.at < 45 * 60000) return;
  weekCtl?.abort();
  weekCtl=childCtl(ROUTE_CTL.signal);
  const {signal}=weekCtl;
  WEEK.loading = true; WEEK.err = ''; BEST.view?.repaint(); bookRefresh();
  try {
    const samples = R.samplePoints(S.track.points, { max: 12, minStep: 3000 });
    const res = await fetch(R.weekUrl(samples, startOfDay(Date.now()), 8), { signal }), json = await res.json();
    if (signal.aborted) return;
    if (!res.ok || json.error) throw new Error(json.reason || `Error ${res.status}`);
    Object.assign(WEEK, { json, samples, at: Date.now(), key, memo: null }); // la clave de cuando se pidió, no la de la ruta de ahora
  } catch (e) { if (signal.aborted) return; WEEK.err = `No se ha podido cargar la previsión de los próximos días (${e.message}).`; }
  WEEK.loading = false; BEST.view?.repaint(); bookRefresh();
}
const weekDays=()=>R.drain(weekDaysSteps());
function* weekDaysSteps() {
  if (S.sources?.weather===false || WEEK.err || WEEK.loading || !WEEK.json || WEEK.key !== weekKey()) return null;
  const k = WEEK.at;
  if (WEEK.memo?.k !== k || WEEK.memo?.timeline !== planTime()) {
    const P = S.track.points, offsets = WEEK.samples.map((q) => R.timeAt(P, planTime(), q.d));
    const base = new Date(); base.setHours(0, 0, 0, 0);
    const days = [...Array(8)].map((_, i) => { const d = new Date(base); d.setDate(d.getDate() + i); return d.getTime(); });
    WEEK.memo = { k, timeline: planTime(), days: yield* R.bestDaysSteps(WEEK.json, WEEK.samples, offsets, planTotal(), days, { step: 3600000, evaluate: st => departureCandidate(st,WEEK.samples,WEEK.json) }) };
  }
  return WEEK.memo.days;
}
/** La previsión por puntos del día elegido está lista: es la que usa «Recomendado». */
const dayForecastReady = () => S.sources?.weather!==false&&!S.wxErr&&!S.wxLoading&&!S.wxStale&&S.wxKey===wxKeyNow()&&!!(Array.isArray(S.wx)?S.wx[0]:S.wx)?.hourly?.time?.length;
/** Próximos días. El día elegido enseña la misma salida que «Recomendado», no la de la previsión semanal, que tiene menos puntos y va de hora en hora. */
function weekRows() {
  const days = weekDays(), day = startOfDay(S.start);
  if (!days || !dayForecastReady()) return days;
  return days.map((d, i) => {
    if (d.day !== day) return d;
    const best = bestOfDay(day);
    return best ? R.daySummary(day, best.st, best.wx, best.dark, i) : { day, none: true };
  });
}
// ---------- Viento por hora de salida ----------
/** Salidas candidatas de un día (cada hora, con luz y con previsión para toda la ruta): km de cara, a favor y racha máxima. */
function windCands(day, samples = S.samples, response = S.wx) {
  const first = Array.isArray(response) ? response[0] : response, last = first?.hourly?.time?.length ? first.hourly.time[first.hourly.time.length - 1] * 1000 : 0;
  const ds = samples.map((q) => q.d), total = S.track.distance, out = [];
  for (let st = Math.max(day, Math.ceil(Date.now() / 3600000) * 3600000); st < day + 86400000; st += 3600000) {
    if (st + planTotal() > last) break;
    if (darkMinutes(st, st + planTotal()) > 15) continue;
    const wx=R.weatherAlong(samples,samples===S.samples?etasFor(st):samples.map(q=>st+R.timeAt(S.track.points,planTime(),q.d)),response);
    if(!wx.every(w=>Number.isFinite(w.wind)&&Number.isFinite(w.windFrom)))continue;
    const gusts=wx.map(w=>w.gust).filter(Number.isFinite);
    out.push({st,...R.windKm(ds,wx,total),gust:gusts.length?Math.max(...gusts):null,partial:gusts.length<wx.length});
  }
  return out;
}
/** Km de viento de salir a `st` con el tiempo y el aire de esa hora (para las cifras que se comparan con la hora recomendada). */
const windOfReal = (st) => {
  if (st === S.start && S.along) return { st, ...R.windKm(S.samples.map((q) => q.d), S.along, S.track.distance) };
  const tl = S.wx && S.wxKey === wxKeyNow() ? tlFor(st) : S.tl;
  return { st, ...R.windKm(S.samples.map((q) => q.d), R.weatherAlong(S.samples, S.samples.map((q) => st + R.timeAt(S.track.points, tl.t, q.d)), S.wx), S.track.distance) };
};

/** Estado de «Mejor hora»: la misma hora que recomienda el diálogo (`bestOfDay`), con la previsión ya cargada (sin red).
 *  Estados: loading · better (hay una hora mejor) · best (ya sales a la mejor) · out (la previsión no llega a ese día) · late (ese día ya no cabe) · error.
 *  Se guarda entera por clave para no recalcular 96 salidas en cada repintado; la clave incluye los puntos (sentido y tramo), el ritmo y la previsión. */
let BHS = { k: '', wx: null, v: null };
const bestHourKey=()=>{const t=(Array.isArray(S.wx)?S.wx[0]:S.wx)?.hourly?.time;return t?.length&&S.samples&&S.tl?[S.id,S.start,S.tl.total,planTotal(),wxKeyNow(),t.length,t[0],S.along?1:0,S.wxStale].join('|'):null;};
// Buscar la mejor hora repite el plan entero para muchas salidas. Con la ventana abierta se hace a trozos: entre uno y otro se
// atiende al dedo, y mientras haya uno en la pantalla se espera. El resultado queda en las mismas memorias de siempre.
let THINK=null;
const bestHourReady=()=>{const k=bestHourKey();return !dayForecastReady()||k===null||BHS.k===k&&BHS.wx===S.wx;};
const weekReady=()=>S.sources?.weather===false||!!WEEK.err||WEEK.loading||!WEEK.json||WEEK.key!==weekKey()||WEEK.memo?.k===WEEK.at&&WEEK.memo.timeline===planTime();
const thinkKey=()=>[bestHourKey(),WEEK.at,WEEK.key].join('#');
function* thinkSteps(){
  if(dayForecastReady()){yield* bestOfDaySteps(startOfDay(S.start));yield;}
  if(!bestHourReady()){bestHourState();yield;}
  yield 'show';
  if(!weekReady())yield* weekDaysSteps();
}
/** Empieza a buscar la mejor hora, si hace falta. Devuelve true si todavía está en ello. */
function thinkBest(){
  if(bestHourReady()&&weekReady())return false;
  const key=thinkKey();
  if(THINK?.key===key&&THINK.tl===S.tl)return !THINK.failed;
  clearTimeout(THINK?.timer);
  const job=THINK={key,tl:S.tl,steps:thinkSteps(),timer:0,failed:false};
  const next=()=>{
    if(THINK!==job)return;
    const view=bestHost();
    if(!view||thinkKey()!==key||S.tl!==job.tl){THINK=null;view?.repaint();return;}
    if(view.pressing){job.timer=setTimeout(next,150);return;}
    let r;try{r=job.steps.next();}catch{job.failed=true;return view.repaint();}
    if(r.done)THINK=null;
    if(r.done||r.value==='show')view.repaint();
    if(!r.done)job.timer=setTimeout(next,16);
  };
  job.timer=setTimeout(next,60);
  return true;
}
function bestHourState() {
  if (S.sources?.weather===false || S.wxErr || S.wxStale) return { s: 'error' };
  if (S.wxLoading) return { s: 'loading' };
  const first = Array.isArray(S.wx) ? S.wx[0] : S.wx;
  if (!first?.hourly?.time?.length || !S.samples || !S.tl) return { s: 'loading' };
  const times = first.hourly.time, last = times[times.length - 1] * 1000, day = startOfDay(S.start);
  const k = bestHourKey();
  if (BHS.k === k && BHS.wx === S.wx) return BHS.v;
  let v;
  try {
    if (day + planTotal() > last) v = { s: 'out' };
    else {
      const best = bestOfDay(day);
      if (!best) v = { s: 'late' };
      else {
        const wA = S.along || R.weatherAlong(S.samples, etasFor(S.start), S.wx), dA = darkMinutes(S.start, S.start + planTotal());
        const current = departureCandidate(S.start);
        if (current.valid && current.verdict?.level === 'go' && (Math.abs(best.st - S.start) < 900000 || R.departureScore(wA, dA) <= best.score + 0.01)) v = { s: 'best' };
        else {
          const wB = best.wx, dB = darkMinutes(best.st, best.st + best.total);
          const ds = S.samples.map((q) => q.d), A = R.windKm(ds, wA, S.track.distance), B = R.windKm(ds, wB, S.track.distance);
          const rain = (w) => Math.max(0, ...w.map((x) => x.rainProb ?? 0));
          v = { s: 'better', st: best.st, why: R.startReasons({ headKm: A.head / 1000, rain: rain(wA), dark: dA }, { headKm: B.head / 1000, rain: rain(wB), dark: dB }) };
        }
      }
    }
  } catch { v = { s: 'error' }; }
  BHS = { k, wx:S.wx, v }; return v;
}
// ---------- Inicio ----------
/** Reconstruye el mismo tramo y sentido guardados, sin abrir el Planner ni consultar servicios externos. */
function welcomeTrack(route, plan) {
  try {
    const points = route.pts.map(([lat, lon, ele], i) => ({ lat, lon, ele: plan.eleSrc === 'dem' && route.dem?.length === route.pts.length ? route.dem[i] : ele }));
    if (plan.reversed) points.reverse();
    const full = R.buildTrack(points);
    if (Array.isArray(plan.range)) {
      const [a, b] = plan.range, part = full.points.filter(p => p.d >= a && p.d <= b);
      if (part.length > 1) return R.buildTrack(part);
    }
    return full;
  } catch { return null; }
}
function hubProfile(t, marks='') {
  if (!t?.hasEle || !t.distance) return '';
  const drawn=t.points.length>800?R.simplifyRoute(t.points,800).map(i=>t.points[i]):t.points;
  const xs = drawn.map(p => `${(p.d / t.distance * 320).toFixed(1)},${(38 - (p.es - t.minEle) / (t.maxEle - t.minEle || 1) * 34).toFixed(1)}`).join(' ');
  return `<svg class="hub-profile" viewBox="${marks?'0 -6 320 46':'0 0 320 40'}" preserveAspectRatio="none" role="img" aria-label="Perfil de altitud del recorrido"><polygon points="0,40 ${xs} 320,40" fill="#E6EBF3"/><polyline points="${xs}" fill="none" stroke="#0B111E" stroke-width="1.5" vector-effect="non-scaling-stroke"/>${marks}</svg>`;
}
function hubAnalytics() {
  const rows = store.get(K_ANALYTICS, []);
  return Array.isArray(rows) ? rows : [];
}
function hubModule(period, name, task, action, icon, active = false, pinned = false) {
  return `<button type="button" class="hub-module${active ? ' active' : ''}" data-act="${action}"><span><small>${period}</small><b>${name}</b><span${pinned?' class="hm-pinned"':''}>${esc(task)}</span></span><i>${ic(icon)}</i>${ic('chevronright')}</button>`;
}
function renderHome() {
  planChrome(false);
  const last = store.get(K_LAST, null), rec = libraryRoutes();
  const lastRoute = last && rec.find(r => r.id === last.id);
  const track = lastRoute ? welcomeTrack(lastRoute, last) : null;
  const ready = !!lastRoute && last.stage === 'plan';
  const pin=store.get(RD_PIN,null);
  const pinned=pin&&pin!==lastRoute?.id&&recentPlan(pin)?.stage==='plan'?rec.find(r=>r.id===pin):null;
  const history = hubAnalytics().filter(a => rec.some(r => r.id === a.id)).slice(0, 3);
  main.innerHTML = `<div class="welcome hub">
    <nav class="hub-toolbar tv-ui tv-action-pair" aria-label="Rutas"><button type="button" class="tv-action is-primary" data-act="file">${ic('up')}<span class="tv-action-copy"><b>Nueva ruta</b><small>GPX / FIT</small></span></button><button type="button" class="tv-action" data-act="recent">${ic('hist')}<span>Mis rutas</span></button></nav>
    ${lastRoute ? heroHtml({id:lastRoute.id,name:lastRoute.name,ready,start:last.start,summary:last.summary,when:last.start?dayShort(last.start)+' · '+hm(last.start):'Sin fecha guardada',trace:libraryTrace(lastRoute),track,close:ic('close'),
      facts:[[track?km(track.distance)+' km':'—','welcome-distance'],[track?.hasEle?'+'+int(track.gain)+' m':''],[Number.isFinite(last.summary?.total)?clockDuration(last.summary.total)+' h':''],[Number.isFinite(last.workKj)?int(last.workKj)+' kJ':'']].filter(([t])=>t),
      arrival:R.arrivalClocks(last.start,last.summary?.total,last.summary?.marginTotal)}) : `<section class="welcome-hero hub-hero"><div class="hub-copy"><span class="eyebrow">Planificador táctico de ciclismo</span><h2 id="welcome-title">De la ruta al resultado.</h2><p class="welcome-lead">Planifica, consulta tu estrategia en ruta y compara tu salida.</p></div></section>`}
    <nav class="hub-modules" aria-label="Módulos de TactikVelo">
      ${hubModule('Antes','Planner',lastRoute ? 'Continuar estrategia' : 'Cargar GPX / FIT',lastRoute ? 'resume' : 'file','map',true)}
      ${hubModule('Durante','Race Display',pinned?'Fijada · '+pinned.name:'Garmin · Simulador · Mapa','hub-race','watch',false,!!pinned)}
      ${hubModule('Después','Analytics','Comparar actividad','hub-analytics','hist')}
    </nav>
    ${othersHtml(rec.filter(r=>r.id!==lastRoute?.id).slice(0,8).map(r=>({id:r.id,name:r.name,trace:libraryTrace(r),note:recentPlan(r.id)?.stage==='plan'?'Con plan':'Sin plan'})))}
    <section class="hub-history" id="analytics-home-history"><h3>Últimas salidas</h3>${history.length ? history.map(a => `<button class="hub-record" data-act="hub-open" data-module="analytics" data-id="${esc(a.id)}"><span><b>${esc(a.name)}</b><small>${esc(dayShort(a.at))} · Tramo reconocido ${int(a.coverage * 100)} %</small></span><span class="hub-record-time"><small>En movimiento</small><b>${clockDuration(a.moving)} h</b></span>${ic('chevronright')}</button>`).join('') : '<p class="muted hub-empty">Importa una actividad en Analytics para ver aquí tus últimas salidas.</p>'}</section>
    ${CLOUD_CONFIG?.pilot===true?`<p class="warn">PILOTO ${APP_VERSION} · Solo utiliza la ruta de ejemplo; no importes archivos personales.</p>
    <button type="button" class="welcome-link" data-act="example">${ic('route')}<b>Probar una ruta de ejemplo</b>${ic('chevronright')}</button>`:''}
    ${installRow()}${usage.choice()}${foot()}
  </div>`;
  if(ready&&LIB_READY)void refreshHomeGarmin();
  refreshAnalyticsHome();
}
// Leer solo la preparación guardada para la tarjeta, aunque Race Display tenga otra ruta fijada.
async function refreshHomeGarmin(saved){
  const box=main.querySelector('[data-home-garmin]');
  if(!box||saved&&saved.routeId!==box.dataset.homeGarmin)return;
  const id=box.dataset.homeGarmin;
  const snap=saved||await savedRace(id).catch(()=>null);
  if(!box.isConnected||LIB_REMOVED.has(id))return;
  const settings=recentPlan(id);
  box.innerHTML=settings?.stage==='plan'&&snap?.routeId===id&&isEdgePreparation(snap)
    ?homeGarminHtml(snap.plan.id,savedRaceChanged(settings,snap)):'';
}
async function refreshAnalyticsHome() {
  const box=document.getElementById('analytics-home-history');
  if(!box||!analyticsUi)return;
  const reports=await analyticsUi.history();
  if(document.getElementById('analytics-home-history')!==box)return;
  if(!reports.length){if(box.querySelector('[data-act=analytics-report]'))box.innerHTML='<h3>Últimas salidas</h3><p class="muted hub-empty">Importa una actividad en Analytics para ver aquí tus últimas salidas.</p>';return;}
  box.innerHTML='<h3>Últimas salidas</h3>'+reports.slice(0,3).map(a=>`<button class="hub-record" data-act="analytics-report" data-id="${esc(a.id)}"><span><b>${esc(a.routeName)}</b><small>${esc(dayShort(a.at))} · ${int(a.coverage*100)} % reconocido</small></span><span class="hub-record-time"><small>${a.navigation?.detourMs?'Con desvío':'Desfase común'}</small><b>${analyticsDelta(a.moving+a.stopped+(a.navigation?.detourMs||0)-a.reference-a.plannedStop)}</b></span>${ic('chevronright')}</button>`).join('');
}
/** Los módulos acceden al plan existente; nunca crean una estrategia diferente. */
// Race Display trabaja sobre la estrategia elegida sin sustituir el último Planner.
const RD_PIN='tv-race-pinned-v1';
let raceLoad=0, raceWriteError='';
const mobileMeal=(f,work)=>({
  d:f.d,ms:f.ms,kj:workAt(work,f.d),label:tomaLabel(f),
  items:f.items.map(({n,food})=>({n,kind:food?.kind,name:food?.name,hc:food?.hc,ml:food?.ml}))
});
function eventWork(tl) {
  const work=routeWork(tl), c=workConfig();
  const schedule=S.feeding?foodSchedule(tl):null;
  const strategy={...effectiveWorkConfig(c),selectedMode:c.mode,enabled:!!schedule?.dynamic,mode:schedule?.dynamic?schedule.mode:effectiveWorkConfig(c).mode};
  const lastClimb=S.climbs.at(-1), last=lastClimb?{start:lastClimb.start,end:lastClimb.end}:null;
  const protection=work && last ? c.reserve || workAt(work,last.end)-workAt(work,last.start) : 0;
  const meals=(schedule?.tomas||[]).filter(f=>f.items.some(it=>it.food?.kind!=='bebida')).map(f=>({
    d:f.d,ms:f.ms,kj:workAt(work,f.d),label:tomaLabel(f)
  }));
  const mobileMeals=(schedule?.tomas||[]).map(f=>mobileMeal(f,work));
  return {work,strategy,last,protection,meals,mobileMeals,drinkReminders:drinkRemindersFor(tl,schedule,c),foodCount:strategy.enabled?schedule.count:0,
    timingNotice:c.enabled&&schedule?schedule.reason:''};
}
function eventRoute(snap) {
  const track=S.track;
  const climbs=S.climbs.map(c=>({end:c.end,name:climbName(c)||'Subida '+climbNo(c)}));
  const water=[...usedWaterNow(),...(S.feeding?picksNow():[])].map(q=>({...q,...waterPointInfo(q.d)}));
  const waypoints=S.wps.map(w=>{
    if(!(w.water||w.type==='fuente'||w.poi?.category==='water'))return w;
    const info=waterPointInfo(w.d);
    return info.confirmed?{...w,water:true}:{...w,water:false,type:'generic',name:info.unavailable?'Agua no disponible':'Agua por verificar'};
  });
  const stops=courseStops(track.distance,climbs,waypoints,water.filter(q=>q.confirmed&&!q.unavailable),snap.plan.rows);
  for(const q of water.filter(q=>!q.confirmed||q.unavailable)){
    if(q.d>0&&q.d<track.distance&&!stops.some(s=>s.kind==='stop'&&Math.abs(s.d-q.d)<1&&s.name.startsWith('Agua ')))stops.push({d:q.d,kind:'stop',name:q.unavailable?'Agua no disponible':'Agua por verificar'});
  }
  stops.sort((a,b)=>a.d-b.d);
  const mobileWaypoints=S.wps.filter(w=>!officialOnly()||(w.type==='oficial'&&!w.poi)).map(w=>{
    const waterPoi=w.poi?.category==='water';
    const info=w.water||waterPoi||['agua','fuente','oficial'].includes(w.type)?waterPointInfo(w.d):{};
    return {d:w.d,name:w.name,type:w.type,water:w.water,stop:w.stop,waterPoi,poiCategory:w.poi?.category,
      unavailable:info.unavailable,confirmed:info.confirmed};
  });
  const mobileWater=water.map(({d,name,confirmed,unavailable,k,ml})=>({d,name,confirmed,unavailable,k,ml}));
  const turns=S.wps.filter(confirmedTurn).map(w=>({d:w.d,dir:w.turn}));
  return { ...eventWork(snap.timeline),mobileWaypoints,mobileWater,turns,
    pathKey:S.sources?.surface===false?null:surfKey(),id:S.id,name:S.name,start:S.start,timeline:{t:snap.timeline.t,dw:snap.timeline.t.dw||[],total:snap.timeline.total},
    ...(snap.analytics?.mtb?{mtb:snap.analytics.mtb}:{}),
    points:track.points,hasEle:track.hasEle,gain:track.gain,distance:track.distance,
    minEle:track.minEle,maxEle:track.maxEle,stops,surface:surfSegs(),reversed:S.reversed };
}
function raceStorageNotice(message) {
  raceWriteError=message;
  const box=dialog.querySelector('[data-rd-storage]');
  if(box){box.hidden=!message;box.textContent=message;}
  else if(message)toast(message,true);
}
function persistEvent(snap){
  if(!snap?.transfer?.code || snap.routeId!==S.id)return;
  if(!snap.route)snap.route=eventRoute(snap);
  snap.checks??=[false,false,false];
  snap.screen={edgeMode:edgeMode(displayState.edgeMode),slot:displaySlot,prefs:displayPrefs};
  if(!dbAvailable() || S.raceReadError){
    raceStorageNotice('Solo en esta sesión. No se pudo guardar la preparación en este dispositivo.');
    return;
  }
  storeRace(snap).then(()=>{
    if(pairedSnapshot===snap)raceStorageNotice('');
  }).catch(()=>{
    if(pairedSnapshot===snap)raceStorageNotice('No se pudo guardar en este dispositivo. Conserva los códigos antes de cerrar.');
  });
}
// Al abrir una estrategia solo cambia su presentación. El plan y el FIT se conservan.
function screen66(prefs){
  return normalizeDisplay({...prefs,v66:true});
}
function defaultScreen(slot) {
  return screen66({...(DISPLAY_PRESETS[slot]||DISPLAY_PRESETS.race),autoClimb:true});
}
function readRaceScreen(screen){
  const stored=store.get(DISPLAY_KEY,{});
  const state=stored&&typeof stored==='object'?{...stored}:{};
  // El perfil de la pantalla puede tener
  // desactivada la subida de forma explícita, aunque normalizeDisplay omita false.
  const current=s=>s?.edgeMode==='fit'||s?.edgeMode==='display';
  const knownOwner=current(state);
  state.profiles=Object.fromEntries(Object.entries(state.profiles||{}).map(([k,p])=>
    [k,screen66(knownOwner?p:{...p,autoClimb:true})]));
  state.edgeMode=edgeMode(current(screen)?screen.edgeMode:state.edgeMode);
  delete state.terrain;
  delete state.edge63Seen;
  const key=screen?.slot||state.slot;
  const slot=Object.hasOwn(displayNames,key)?key:'race';
  const profile=state.profiles[slot]||defaultScreen(slot);
  // La ruta manda. Recuperar del perfil solo las casillas que aún no tenía.
  const prefs=screen?.prefs
    ? screen66({race66:profile.race66,climb66:profile.climb66,xcm66:profile.xcm66,
        ...screen.prefs,...(current(screen)?{}:{autoClimb:true})})
    : profile;
  return {state,slot,prefs};
}
function useRaceScreen(screen){
  ({state:displayState,slot:displaySlot,prefs:displayPrefs}=readRaceScreen(screen));
}
function restoreClimbNames(saved){
  // Recuperar solo nombres de la misma preparación, sin usar la ruta abierta.
  for(const c of saved?.displayData?.climbRanges||[]){
    if(c.name!==undefined)continue;
    const name=saved.route?.stops?.find(p=>p.kind==='climb'&&Math.abs(c.end-p.d)<1)?.name;
    if(name&&!/^Subida \d+$/i.test(name))Object.assign(c,{name,autoName:false});
  }
}
async function loadRacePair(id) {
  if(!dbAvailable()||(!LIB_LOADING&&!LIB_READY))return {saved:null,readError:true};
  try {
    const saved=await savedRace(id);
    restoreClimbNames(saved);
    return {saved:isEdgePreparation(saved)?saved:null,screen:saved?.screen,readError:false};
  }
  catch {
    if(!confirm('No se pudo leer la preparación guardada. ¿Usar la estrategia actual de Planner solo en esta sesión? Se conservará la copia anterior.'))return null;
    return {saved:null,readError:true};
  }
}
async function withSavedRace(next) {
  if(!S.id||pairedSnapshot?.routeId===S.id)return next();
  const id=S.id, ticket=++raceLoad;
  try{
    const result=await loadRacePair(id);
    if(!result||ticket!==raceLoad||id!==S.id||!dialog.open)return;
    S.raceReadError=result.readError;
    pairedSnapshot=result.saved;
    useRaceScreen(result.screen);
    next();
  }catch(e){toast(e.message,true);}
}
function raceDate(start){
  return Number.isFinite(start)?dayShort(start)+' · '+hm(start):'Hora sin fijar';
}
async function hubChoose(module, choose=false) {
  if(module==='analytics'&&analyticsUi)return analyticsUi.open();
  const isRace=module==='race';
  if(isRace && LIB_LOADING)await libraryReady;
  const list=libraryRoutes(), last=store.get(K_LAST,null), pinned=store.get(RD_PIN,null);
  const ready=id=>recentPlan(id)?.stage==='plan';
  if(isRace&&!choose){
    const target=[pinned,last?.id].find(id=>id&&list.some(r=>r.id===id)&&ready(id));
    if(target)return hubOpen(target,'race');
  }
  if(isRace)list.sort((a,b)=>Number(b.id===pinned)-Number(a.id===pinned)||Number(ready(b.id))-Number(ready(a.id)));
  dialog.innerHTML=`<div class="dlg ${isRace?'race-hub-list':''}"><h3>${isRace?'Mis estrategias':'Analytics'}<button class="linkbtn" data-act="close" aria-label="Cerrar">${ic('close')}</button></h3>
    ${isRace&&choose?'<button class="linkbtn rd-list-back" data-act="rd-return">← Race Display</button>':''}
    ${isRace&&list.length?'<p class="muted">Consulta los códigos o fija una estrategia para el día de la carrera.</p>':''}
    ${list.length?`<ul class="mini-list ${isRace?'race-hub-plans':''}">${list.map(r=>{
      const p=recentPlan(r.id), complete=p?.stage==='plan', direct=isRace&&complete;
      const active=direct&&raceSnapshot?.routeId===r.id?raceSnapshot.route:null;
      const title=direct?'Códigos Garmin':isRace?'Completar en Planner':'Abrir';
      return `<li><div><b>${esc(active?.name||r.name)}</b><small class="muted">${active?esc(raceDate(active.start)):complete?'Plan guardado':'En preparación'}${Number.isFinite(active?.work?.total??p?.workKj)?' · '+int(active?.work?.total??p.workKj)+' kJ':''}${r.id===pinned&&isRace?' · Fijada':''}</small></div>
        <button class="btn small ${direct?'primary':''}" data-act="hub-open" data-module="${module}" data-codes="${direct?'1':'0'}" data-id="${esc(r.id)}">${title}</button>
        ${direct?`<div class="race-pick"><button class="linkbtn" data-act="rd-pick" data-id="${esc(r.id)}">${r.id===pinned?'Ver estrategia fijada':'Fijar para la carrera'}</button></div>`:''}</li>`;
    }).join('')}</ul>`:'<p class="muted">Carga una ruta en Planner y guarda tu estrategia.</p><button class="btn primary block" data-act="hub-new">Cargar GPX / FIT</button>'}
    ${isRace?`<details class="rd-extra" ${!list.length?'open':''}><summary>Probar con una ruta de ejemplo</summary>
      <p class="hint">Recorre 18 km ficticios para conocer la pantalla sin preparar un plan.</p>
      <button class="btn block" data-act="race-demo">Ver ejemplo en la web</button>
      <button class="btn block" data-act="race-demo-guide">Guía de prueba en el Edge</button></details>
      ${list.length?'':raceInstallGuide()}`:''}</div>`;
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;
  if(isRace)void renderInstallPreview();
}
async function hubOpen(id,module,codes=false,pin=false) {
  const r=libraryRoutes().find(x=>x.id===id);
  if(!r||SYNC.applying)return;
  const settings=recentPlan(r.id);
  const readOnly=module==='race'&&settings?.stage==='plan';
  const ticket=++raceLoad;
  try {
    const result=readOnly?await loadRacePair(id):{};
    if(!result||ticket!==raceLoad||SYNC.applying||LIB_REMOVED.has(id))return;
    if(!readOnly&&dialog.open)dialog.close();
    openRoute(r.name,r.pts,{...structuredClone(settings||{id:r.id}),dem:r.dem},{raceView:readOnly});
    if(S.id!==r.id||S.stage!=='plan')return;
    if(module==='analytics'){
      return goTo('sec-compare');
    }
    S.raceReadError=result.readError;
    pairedSnapshot=result.saved;
    useRaceScreen(result.screen);
    if(codes)return openRace(defaultRaceMode(),false,false,'hub-list');
    showRaceActions();
    if(pin&&raceSnapshot?.plan)pinEvent();
  } catch(e){toast('No se pudo abrir la ruta. '+e.message,true);}
}
function hubOpenPlanner(){
  const r=libraryRoutes().find(row=>row.id===S.id);
  if(!r)return;
  dialog.close();
  openRoute(r.name,r.pts,{...structuredClone(recentPlan(r.id)),dem:r.dem});
}
function pinEvent(){
  if(S.raceReadError||raceWriteError)return raceStorageNotice('Solo en esta sesión. Para fijar la estrategia, comprueba el almacenamiento del navegador.');
  if(!store.set(RD_PIN,S.id))return raceStorageNotice('El dispositivo no ha podido recordar la ruta fijada.');
  const button=dialog.querySelector('.race-dlg [data-act="rd-pin"]');
  if(button){button.textContent='Estrategia fijada';button.disabled=true;}
  else showRaceActions();
}
function raceHeading(title,back='rd-home'){
  return `<h3><button class="linkbtn rd-back" data-act="${back}" aria-label="Volver">←</button><span>${title}</span><button class="linkbtn" data-act="close" aria-label="Cerrar">${ic('close')}</button></h3>`;
}
function eventPanel(html){
  dialog.innerHTML=html;
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;
  refreshRaceStatus();
}
function eventProfile(route) {
  if(!route.hasEle)return '<p class="hint">Este recorrido no incluye altimetría.</p>';
  const labels=[0,.25,.5,.75,1].map(f=>'<span>'+(f?km(route.distance*f):'0')+(f===1?' km':'')+'</span>');
  const marks=[];
  let last=-10;
  for(const stop of route.stops){
    const x=320*stop.d/route.distance;
    if(stop.kind==='stop'||x-last<7)continue;
    last=x;
    const p=R.pointAt(route.points,stop.d);
    const y=34-(p.es-route.minEle)/(route.maxEle-route.minEle||1)*34;
    marks.push(stop.kind==='climb'?`<path d="M${x-2.7} ${y}l2.7 -5 2.7 5Z" fill="#192939"/>`:`<circle cx="${x}" cy="${y-1}" r="2.2" fill="#007c9c"/>`);
  }
  return hubProfile(route,marks.join(''))+
    '<div class="rd-scale">'+labels.join('')+'</div>';
}
function eventStats(route,plan){
  return `<dl class="rd-stats"><div><dt>Objetivo</dt><dd>${raceClock(plan.total)}</dd></div>
    <div><dt>Distancia</dt><dd>${km(plan.distance)} <small>km</small></dd></div>
    <div><dt>Desnivel +</dt><dd>${route.hasEle?int(route.gain)+' <small>m</small>':'—'}</dd></div></dl>`;
}
function showRaceActions(regenerate=false,mode=defaultRaceMode()) {
  try {prepareRaceScreen(mode,regenerate);}
  catch(e) {
    raceSnapshot=null;
    return eventPanel(`<div class="dlg">${raceHeading('Race Display','hub-routes')}<b>${esc(S.name)}</b>
      <p class="warn">${esc(e.message)}</p><button class="btn block" data-act="hub-routes">Cambiar ruta</button>
      <button class="btn block" data-act="rd-planner">Revisar en Planner</button></div>`);
  }
  const {plan,route,checks}=raceSnapshot;
  const fixed=!S.raceReadError&&store.get(RD_PIN,null)===S.id, reviewed=checks.every(Boolean);
  const action=(act,icon,label,subtitle)=>`<button class="rd-tile" data-act="${act}">${ic(icon)}<span><b>${label}</b><small>${subtitle}</small></span></button>`;
  eventPanel(`<div class="dlg race-actions rd-event"><h3>Race Display<button class="linkbtn" data-act="close" aria-label="Cerrar">${ic('close')}</button></h3>
    <div class="rd-head"><div><span class="rd-kicker">${fixed?'Estrategia fijada':'Estrategia guardada'}</span>
    <h4>${esc(route.name)}</h4></div><button class="btn small" data-act="hub-routes" aria-label="Cambiar ruta">Cambiar</button></div>
    <div class="rd-meta">${esc(raceDate(route.start))} · ${referenceLabel(raceMode(plan))}
      ${fixed?'':'<button class="linkbtn" data-act="rd-pin">Fijar para la carrera</button>'}
      ${raceStrategyState(raceSnapshot.strategyReview)}</div>
    <div role="status" data-rd-storage class="warn" ${raceWriteError?'':'hidden'}>${esc(raceWriteError)}</div>
    <div class="race-update warn" role="status" hidden>Hay cambios en Planner. Se mantiene la versión guardada.<button class="btn small" data-act="rd-compare">Comparar</button></div>
    <div class="rd-grid"><section class="rd-summary" aria-label="Resumen de la ruta">${eventStats(route,plan)}
      <div class="rd-map" aria-label="Mapa del recorrido"></div>
      <span class="rd-no-map" hidden>Se muestra el trazado sin mapa base.</span>
      ${eventProfile(route)}
      ${route.work?`<p class="hint num">${int(route.work.total)} kJ previstos${route.foodCount?' · '+cadenceText(route.strategy):''}</p>`:''}
    </section>
    <section class="rd-launch" aria-label="Acciones de carrera">
      <button class="rd-tile rd-main" data-act="race-open"><span><em>Connect IQ</em><b>Preparar el Garmin</b><small>Envía el plan y la pantalla a tu Edge.</small></span>
        <span aria-hidden="true" id="rd-start-image"></span><span id="rd-start-caption" hidden></span></button>
      ${action('race-sim','play','Simular en la web','Prueba el plan en la pantalla y el mapa.')}
      ${action('hub-enruta','phone','En ruta con el móvil','Consulta la chuleta o navega con el GPS del móvil.')}
      <button class="rd-review" data-act="rd-check"><span><b>Comprobar el Edge</b><small>Referencia TV${plan.id}</small></span><strong class="${reviewed?'done':''}">${reviewed?'Revisado':'Pendiente'}</strong></button>
      <div class="rd-foot"><button class="linkbtn" data-act="rd-fit">${ic('downloadmenu')} Trayecto FIT</button>
      <button class="linkbtn" data-act="rd-book">${ic('route')} Rutómetro</button></div>
    </section></div>
    <details class="rd-extra"><summary>Ayuda y configuración del Edge</summary>
      <p>La simulación web utiliza esta estrategia. Para probarla en el propio Garmin, consulta la guía y vuelve al modo Real · GPS antes de salir.</p>
      <button class="btn block" data-act="race-replay">Guía de prueba en el Edge</button>
      ${fixed?'<button class="btn block" data-act="rd-unpin">Dejar de fijar esta estrategia</button>':''}
      ${raceInstallGuide(plan)}</details></div>`);
  renderRaceStart();
  showEventMap(route,dialog.querySelector('.rd-map'));
}

function showEventMap(route,el){
  if(!el||typeof L==='undefined')return;
  let overview;
  const resize=new ResizeObserver(()=>{
    if(!el.clientWidth||!el.clientHeight)return;
    const points=route.points.map(p=>[p.lat,p.lon]);
    if(!overview){
      overview=L.map(el,{scrollWheelZoom:false,keyboard:false,zoomControl:false,dragging:false,touchZoom:false,doubleClickZoom:false,boxZoom:false,attributionControl:true});
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,attribution:'© OpenStreetMap'}).on('tileerror',()=>{el.nextElementSibling.hidden=false;}).addTo(overview);
      L.polyline(points,{color:'#0b111e',weight:6,interactive:false}).addTo(overview);
      L.polyline(points,{color:'#d2ff00',weight:3,interactive:false}).addTo(overview);
      for(const stop of route.stops.slice(0,100)){
        const p=R.pointAt(route.points,stop.d);
        L.circleMarker([p.lat,p.lon],{radius:5,weight:2,color:'#fff',fillOpacity:1,fillColor:stop.kind==='water'?'#066a94':'#0b111e',interactive:false}).addTo(overview);
      }
    }
    overview.invalidateSize().fitBounds(points,{padding:[20,20],maxZoom:16,animate:false});
  });
  const clean=new MutationObserver(()=>{
    if(el.isConnected&&dialog.open)return;
    clean.disconnect();resize.disconnect();overview?.remove();
  });
  clean.observe(dialog,{childList:true,attributes:true,attributeFilter:['open']});
  resize.observe(el);
}
function showEventReview(fromCodes=false){
  const {plan,route,checks}=raceSnapshot;
  const rows=[
    ['Trayecto correcto',`El trayecto del Edge coincide con ${esc(route.name)}, ${km(plan.distance)} km y el sentido de la ruta.`],
    ['Plan y pantalla',`Ves TV${plan.id} y el objetivo ${raceClock(plan.total)}. Los campos coinciden y no aparece «Revisa configuración».`],
    ['Modo de carrera','El campo está en Real · GPS. Has salido del modo de simulación.'+(raceSnapshot.transfer.decoded?.edge63&&raceSnapshot.transfer.decoded.view?.autoClimb?' Activa TactikVelo en Alertas → Connect IQ del perfil que vas a usar.':'')]
  ];
  const back=fromCodes?'rd-codes':'rd-home';
  const origin=dialog.querySelector('[data-origin]')?.dataset.origin||'hub';
  eventPanel(`<div class="dlg rd-detail" data-origin="${origin}">${raceHeading('Comprobar el Edge',back)}
    <b>${esc(route.name)} · TV${plan.id}</b>${eventStats(route,plan)}
    <p>Revisión manual · <b data-rd-count>${checks.filter(Boolean).length} / 3</b></p>
    ${rows.map(([t,h],i)=>`<label class="rd-checkbox"><input type="checkbox" data-rd-tick="${i}" ${checks[i]?'checked':''}><span><b>${t}</b><small>${h}</small></span></label>`).join('')}
    <p class="rd-tip">Al llegar a la salida, activa el trayecto y espera la señal GPS. Comprueba en el Edge que aparece «Plan listo».</p>
    <p class="hint">Solo tú puedes confirmar lo que aparece en el dispositivo.</p>
    <div data-rd-storage role="status" class="warn" ${raceWriteError?'':'hidden'}>${esc(raceWriteError)}</div>
    <button class="btn primary block" data-act="${back}" data-rd-finish>${checks.every(Boolean)?'Terminar':'Revisar luego'}</button>
    ${fromCodes?'':'<button class="btn block" data-act="rd-codes">Ver códigos</button>'}</div>`);
}
function showEventFit(){
  const {plan,fit,route,files}=raceSnapshot;
  eventPanel(`<div class="dlg rd-detail fit-dlg">${raceHeading('Trayecto FIT')}
    <b>${esc(route.name)} · TV${plan.id}</b>${eventStats(route,plan)}
    <p>Este archivo lleva el recorrido al GPS. Abre el FIT con Garmin Connect y envía el trayecto al Edge.</p>
    ${raceWaterHtml(raceSnapshot)}${workTransferHtml(raceSnapshot)}
    ${courseNotice(fit)}
    ${fit.cut?`<p class="warn">Se incluyen ${fit.n} avisos. Quedan fuera ${fit.cut}, los menos importantes.</p>`:''}
    <button class="btn primary block" data-act="race-fit">Descargar FIT · TV${plan.id}</button>
    ${files?'<button class="btn block" data-act="race-share">Compartir FIT</button>':''}
    ${fitInstructions()}<button class="btn block" data-act="rd-check">Comprobar el Edge</button></div>`);
}
function eventBook(){
  const {route,plan}=raceSnapshot;
  const meals=(route.meals||[]).map((m,i)=>({name:`Toma ${i+1} · ${m.label}`,d:m.d,kind:'meal'}));
  const rows=[{name:'Salida',d:0},...[...route.stops,...meals].sort((a,b)=>a.d-b.d),{name:'Meta',d:plan.distance}];
  eventPanel(`<div class="dlg rd-detail">${raceHeading('Rutómetro')}
    <b>${esc(route.name)} · ${hm(route.start)}</b>
    <p class="hint">Tiempo desde la salida. Toca un punto para verlo en el mapa.</p>
    ${rows.map(row=>`<button class="rd-row" data-act="rd-point" data-d="${row.d}">${ic(row.kind==='meal'?'fork':row.kind==='climb'?'peak':row.kind==='water'?'drop':'flag')}
      <span>${esc(row.name)}<small>${km(row.d)} km${workLabel(route.work,row.d)}</small></span><b>${raceClock(raceReference(plan,Math.round(row.d)).t)}</b></button>`).join('')}</div>`);
}
function compareEvent(mode=plannerRaceMode(),sendSaved=null){
  const {plan,route}=raceSnapshot;
  try {
    const tl=requireTimeline(mode);
    const next=raceForMode(mode,tl);
    const stamp=fitStamp(mode), cues=JSON.stringify(currentDisplayData(next));
    const previousTurns=raceSnapshot.fit.navigation?.turns||[];
    const {turns}=plannerCoursePoints(exportData().wps,S.track.distance,next.id);
    const turnsChanged=JSON.stringify(previousTurns)!==JSON.stringify(turns);
    const review=currentRaceReview();
    const box=document.createElement('dialog');
    const line=(t,p,start,effort)=>`<div><b>${t} · TV${p.id}</b><strong>${raceClock(p.total)}</strong>${km(p.distance)} km${workLabel(effort.work,p.distance)}<br>${effort.meals?effort.meals.length+' tomas · ':''}${esc(raceDate(start))}</div>`;
    box.className='rd-diff';
    box.innerHTML=`<div class="dlg"><h3>Comparar versiones</h3><b>${esc(route.name)}</b>
      <div class="rd-compare">${line('Guardada · '+referenceLabel(raceMode(plan)),plan,route.start,route)}${line('Planner · '+referenceLabel(mode),next,S.start,eventWork(tl))}</div>
      ${!sameStrategyReview(review,raceSnapshot.strategyReview)?`<p class="hint race-info">Revisión guardada: ${raceStrategyState(raceSnapshot.strategyReview)} · Planner: ${raceStrategyState(review)}</p>`:''}
      ${route.reversed!==S.reversed?'<p class="warn">Ha cambiado el sentido del recorrido.</p>':''}
      ${turnsChanged?'<p class="warn">Han cambiado los giros del trayecto. Si aceptas los cambios, vuelve a enviar el FIT y actívalo en el Edge.</p>':''}
      <p>${next.code===plan.code?'El código del plan coincide. Revisa la hora de salida, el trayecto y la pantalla.':'El horario o los controles han cambiado.'} Si actualizas, vuelve a preparar el Garmin y comprueba el trayecto vinculado.</p>
      <button class="btn block" data-keep>${sendSaved?'Enviar la versión guardada al Garmin':'Conservar la versión guardada'}</button>
      <button class="btn block primary" data-accept>Usar la versión de Planner</button><p class="warn" role="status" hidden></p></div>`;
    document.body.append(box);
    box.onclose=()=>box.remove();
    box.querySelector('[data-keep]').onclick=()=>{box.close();sendSaved?.();};
    box.querySelector('[data-accept]').onclick=()=>{
      if(!referenceTimeline(mode)||stamp!==fitStamp(mode)||cues!==JSON.stringify(currentDisplayData(next))||!sameStrategyReview(review,currentRaceReview())){
        box.close();return compareEvent(mode,sendSaved);
      }
      box.close();
      if(dialog.querySelector('.race-dlg'))openRace(mode,true);
      else showRaceActions(true,mode);
    };
    box.showModal();
  }catch(e){toast('No se pudo comparar el plan. '+e.message,true);}
}

let rdGuideRate=60;
let rdGuideDemo=false;
let rdGuideReturn='menu';
function showRaceGuide(demo=false,rate=60,back='menu') {
  const plan=raceSnapshot?.plan;
  if (!demo&&!plan) return showRaceGuide(true,rate,back);
  rdGuideRate=rate; rdGuideDemo=demo; rdGuideReturn=back;
  const total=demo?2160:plan.total;
  const seconds=Math.max(1,Math.round(total/rate));
  const duration=seconds>=60?Math.floor(seconds/60)+' min '+seconds%60+' s':seconds+' s';
  dialog.innerHTML=`<div class="dlg rd-guide"><h3><button class="linkbtn rd-back" data-act="race-guide-back" aria-label="Volver">←</button><span>Probar en casa</span><button class="linkbtn" data-act="close" aria-label="Cerrar">${ic('close')}</button></h3>
    <div class="rd-switch" role="group" aria-label="Tipo de prueba">
      <button data-act="race-guide-type" data-demo="0" aria-pressed="${!demo}" ${plan?'':'disabled'}>Mi plan</button>
      <button data-act="race-guide-type" data-demo="1" aria-pressed="${demo}">Demo sin ruta</button>
    </div>
    <div class="rd-planline"><b>${demo?'DEMO':'TV'+esc(plan.id)}</b><span>${demo?'18 km · 36 min':km(plan.distance)+' km · '+raceClock(plan.total)}</span></div>
    ${demo?'<p class="hint">Sin GPX ni códigos. Conservas tu plan.</p>':'<div class="rd-code-link"><span>¿Te falta el plan en el Edge?</span><button class="linkbtn" data-act="race-guide-codes">Ver códigos</button></div>'}
    <h4 class="rd-section">1 · En el móvil</h4>
    <div class="rd-guide-panel">
      <p class="rd-crumb">Connect IQ → TactikVelo Race Display → Configuración</p>
      <div class="rd-setting"><span>Modo de uso</span><b>${demo?edgeDemoLabel():'Simulación · Mi plan'}</b></div>
      <div class="rd-setting"><span>Escenario de prueba</span><b>En tiempo</b></div>
      <p class="rd-speed-label">Velocidad de simulación</p>
      <div class="rd-switch rd-speeds" role="group" aria-label="Velocidad de simulación">${[10,30,60,120].map(v=>`<button data-act="race-guide-rate" data-rate="${v}" aria-pressed="${v===rate}">${v}×</button>`).join('')}</div>
      <div class="rd-setting" role="status"><span>Duración aprox.</span><b>${duration}</b></div>
      <p class="rd-tip">Elige estos valores en Connect IQ. Guarda y sincroniza.</p>
    </div>
    <h4 class="rd-section">2 · En el Garmin</h4>
    <div class="rd-guide-panel"><p>Abre Race Display con el cronómetro a cero. <b>No pulses START.</b></p><p><strong class="rd-sim-tag">${demo?'DEMO':'SIM'} ${rate}X</strong> La NP de tramo necesita 30 segundos simulados de potencia.</p></div>
    <p class="rd-tip">Antes de salir, vuelve a <b>Real · GPS</b> en Connect IQ. Guarda y sincroniza.</p>
    <details class="race-install"><summary>¿Solo ves los códigos o no arranca?</summary><div class="race-guide-body"><p>Comprueba que tienes la versión de Race Display elegida, cierra y vuelve a abrir Connect IQ y sincroniza. Abre el campo a pantalla completa con el cronómetro a cero, sin actividad abierta.</p></div></details>
    <details class="race-install"><summary>Otros escenarios y cómo repetir</summary><div class="race-guide-body"><p>Elige Adelantado o Retrasado para cambiar el tiempo en marcha un 5 %. Las paradas se mantienen. Cambia velocidad o escenario y sincroniza para repetir.</p></div></details>
    ${demo?'':'<div class="race-update warn" role="status" hidden>Planner ha recalculado la ruta. Se conserva el plan anterior. <button class="btn block" data-act="race-guide-refresh">Revisar códigos</button></div>'}
    <button class="btn block" data-act="${demo?'race-demo':'race-sim'}">${ic('play')} Simular también en la web</button>
    </div>`;
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;
  if(!demo)refreshRaceStatus();
}
function simulateRace(demo) {
  const snapshot=demo?null:raceSnapshot;
  if (!demo && !snapshot) return toast('Abre primero un plan guardado.',true);
  // La simulación y el FIT comparten el trazado y los giros del plan preparado.
  if(demo)usage.event('demo');
  showRaceSimulator({
    owner:dialog, demo, name:demo?'Demo de 18 km':snapshot.route.name, route:snapshot?.route,
    planCode:snapshot?.plan.code, displayCode:snapshot?.transfer.code,
    mode:raceMode(snapshot?.plan), displayError:snapshot?.transfer.error,
    navigation:snapshot?.fit?.navigation,
    stale:demo?null:dialog.querySelector('.race-update')
  });
}
// ---------- Instalar como app propia ----------
const APP_URL = () => `${location.origin}${location.pathname.replace(/[^/]*$/, '')}`;
const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
let INSTALL_EVT = null;
const installRow = () => (isStandalone() ? '' : `<div class="installrow"><span class="ic-lg">${ic('phone')}</span><span><b>Instala TactikVelo en el móvil</b><small>Como una app más en tu móvil.</small></span><button class="btn small" data-act="install">Instalar</button></div>`);
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); INSTALL_EVT = e; });
window.addEventListener('appinstalled', () => { INSTALL_EVT = null; document.querySelector('.installrow')?.remove(); toast('App instalada'); });
async function installApp() {
  if (INSTALL_EVT) {
    const ev = INSTALL_EVT; INSTALL_EVT = null;
    try { ev.prompt(); await ev.userChoice; return; } catch { /* sin aviso del navegador: instrucciones */ }
  }
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  dialog.innerHTML = `<div class="dlg"><h3><span>Instalar TactikVelo<span data-info-anchor="navegador"></span></span> <button class="linkbtn" data-act="close" aria-label="Cerrar">✕</button></h3>
    ${ios ? `<ol class="steps"><li><span class="num">01</span><span>Abre esta página en <b>Safari</b>.</span></li><li><span class="num">02</span><span>Toca <b>Compartir</b> (el cuadrado con la flecha).</span></li><li><span class="num">03</span><span>Elige <b>Añadir a pantalla de inicio</b>.</span></li></ol>`
      : `<ol class="steps"><li><span class="num">01</span><span>Abre esta página en <b>Chrome</b>.</span></li><li><span class="num">02</span><span>Toca el menú <b>⋮</b> de arriba a la derecha.</span></li><li><span class="num">03</span><span>Elige <b>Instalar aplicación</b> (o «Añadir a pantalla de inicio»).</span></li></ol>`}
    <p class="hint info" data-info="navegador">Si usas otro navegador y no aparece, prueba con Chrome (Android) o Safari (iPhone).</p>
    <p>Enlace de la app: <b class="wrapurl">${esc(APP_URL())}</b></p>
    <div class="row"><button class="btn primary" data-act="install-copy">Copiar el enlace</button></div></div>`;
  if (!dialog.open) dialog.showModal();
}
const foot = () => `<p class="foot">Previsión: <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a> · Mapa © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> · Altitud en España: <a href="https://www.scne.es/" target="_blank" rel="noopener">IGN, CC BY 4.0 scne.es</a>.
  El track y tus ajustes se guardan en este dispositivo${cloudConfigured()?' · sincronización privada opcional':''}. · <a href="privacy.html" target="_blank" rel="noopener">Privacidad</a></p>`;

async function readFile(file) {
  try {
    const isFit = /\.fit$/i.test(file.name);
    const parsed = isFit ? R.parseFIT(await file.arrayBuffer()) : R.parseGPX(await file.text());
    if (parsed.points.length < 2) throw new Error('no tiene puntos con posición');
    openRoute(parsed.name || file.name.replace(/\.(gpx|fit)$/i, ''), parsed.points, null,
      {imported:{format:isFit?'FIT':'GPX',wpts:parsed.wpts}});
  } catch (e) { toast(`No se ha podido leer el archivo: ${e.message}`, true); }
}
function loadRouteInputs(name,points,settings) {
  const pts = Array.isArray(points[0]) ? points : points.map(p=>[p.lat,p.lon,p.ele??null]);
  const id = settings?.id || `r${Date.now().toString(36)}`;
  HIST=null;
  // Se puede reutilizar el ritmo, pero los minutos y la aceptación de pausas pertenecen a cada plan.
  if(!settings?.pace){
    const {climbs,estimatedPauses,manualStopTimes,...pace}=withCompany(withMtbTrail(S.pace,'auto'),'solo');
    S.pace={...pace,refillMin:0,stopMin:0};
  }
  Object.assign(S, { id, name, raw: pts, sources:Wizard.preferences(settings?.sources), view:'sencilla',
    stepSession:null, pendingSurface:null, surfaceAttempted:false, routeFormat:settings?.routeFormat==='FIT'?'FIT':'GPX', exp: exportSettings(settings?.exp), simpCache: null,
    riskOff: {}, demLoading: false, demWait: false, wxLoading: false, mudLoading: false, mudErr: null, mud: null,
    dem: settings?.dem || null, demFrom: null, astraGrid:null, astraProfile:null, eleSrc: 'file', demErr: '', fountains: null, fErr: '', services: null, svErr: '', svProg: '', svLoading: false, fLoading: false, sLoading: false, surf: null, sErr: '', sProg: '', reversed: false, range: null, rangeArchive:null,cutoffs:[],arrivalGoal:null,exported:null,strategyLock:false,strategyRevision:null, open: settings?.open || store.get('tv-open', {}), stage: 'setup', wps: [], feeding: false, feedMode:'smart', every:30, custom: null, fuel: null, versions:normalizeStrategies(settings?.versions), strategyName:typeof settings?.strategyName==='string'?settings.strategyName.slice(0,40):'', history:normalizeHistory(settings?.history), cnames: {}, wx: null, wxKey: '', wxErr: '', wxStale: null, cursorD: null, tCursor: null, cmp: null });
  if (settings) {
    for (const k of ['start', 'pace', 'eleSrc', 'stage', 'range', 'rangeArchive','cutoffs','arrivalGoal','exported', 'climbView', 'profColor', 'reversed', 'wps', 'gph', 'gphAuto', 'every', 'feeding', 'view', 'mode', 'charts', 'profAxis', 'showFont', 'showServ', 'showKm', 'feedOnMap', 'mapFood', 'mapWps', 'mapClimbs', 'mapStops', 'mapGoals', 'mapNotes', 'mapArrows', 'windAnim', 'open', 'feedMode', 'custom', 'fuel', 'cnames', 'riskOff']) if (settings[k] !== undefined) S[k] = settings[k];
    if(S.dem&&Object.hasOwn(Wizard.demNames,settings.demFrom))S.demFrom=settings.demFrom;
    if(S.demFrom==='ign5')S.astraGrid=libraryRoutes().find(r=>r.id===id)?.astraGrid||null;
    S.strategyLock=settings.strategyLock===true;
    if(typeof settings.strategyRevision?.stamp==='string' && /^[a-f0-9]{16}$/.test(settings.strategyRevision.stamp)&&Number.isFinite(settings.strategyRevision.at)&&['ready','review','conflict'].includes(settings.strategyRevision.state))S.strategyRevision={...settings.strategyRevision};
    if(S.fuel?.habits){
      const h=normalizeHabits(S.fuel.habits);
      if(h)S.fuel.habits=h;
      else delete S.fuel.habits;
    }
    migrateFuel();
    // ajustes guardados por versiones anteriores (velocidad media o vatios sueltos) pasan a FTP y perfil de bici
    S.pace = R.migratePace(settings.flat && !settings.pace ? { mode: 'speed', kmh: settings.flat, terrain: S.pace.terrain, rider: S.pace.rider, bike: S.pace.bike } : S.pace);
    // La revisión de Garmin incluye el orden de las claves. Conserva el orden
    // guardado, siempre con los valores validados y sin rescatar campos antiguos.
    if(S.strategyRevision&&settings.pace&&Object.keys(settings.pace).every(k=>Object.hasOwn(S.pace,k))){
      S.pace={...settings.pace,...S.pace};
    }
  }
  // Consultar una salida conserva su fecha. Una importación nueva tampoco
  // hereda la fecha de la última ruta que estuvo abierta.
  if(!Number.isFinite(settings?.start))S.start=paramStart()||defaultStart();
  // Una ruta sin objetivo guardado parte del recomendado para su intensidad (retime lo aplica). Las guardadas conservan el suyo.
  if(settings?.gph===undefined)Object.assign(S,{gph:80,gphAuto:true});
  else S.gphAuto=settings.gphAuto===true;
  // En ruta y el Brífing de la biblioteca calculan sin red. Las fuentes
  // deben estar presentes antes del primer cálculo de recargas y paradas.
  if(settings?.id&&S.sources.water!==false){
    const cached=store.get(K_FONT,{})?.[id];
    if(Array.isArray(cached?.elements))S.fountains=cached;
  }
  // El firme guardado ya está disponible al abrir la ficha, sin esperar a consultas externas.
  if(S.sources.surface){
    const cached=store.get(K_SURF,{})?.[surfKey()];
    if(Array.isArray(cached?.segs))S.surf=cached;
  }
  const outing=outingConfig(settings?.outing,settings?.priority,S.pace.intent);
  S.outing=outing.type;S.priority=outing.priority;
  S.bikeChoice=settings?.bikeChoice&&typeof settings.bikeChoice.name==='string'?settings.bikeChoice:null;
  S.newWorkRoute=S.firstWorkChoice=!settings;
  if (S.newWorkRoute) {
    const g=riderGarage(),b=g.bikes.find(x=>x.id===g.defaultId);
    if(g.rider.ftp!=null||g.rider.mass!=null||b){
      S.pace=routeProfile(R.migratePace({}),g,b);S.bikeChoice=snapshotBike(b);S.outing='endurance';S.priority='steady';
    }
    applyWorkPreference();
    // Los habituales se eligen expresamente en Personalizada, no al importar.
  }
}
function openRoute(name, points, settings = null, {raceView=false,imported=null}={}) {
  if(SYNC.applying){toast('Guardando cambios sincronizados. Vuelve a abrir la ruta.');return;}
  if(points.length>60000)throw Error('El track supera 60.000 puntos. Reduce el tamaño del archivo conservando los giros y vuelve a importarlo.');
  if (S.id && S.track) saveLast();
  ++raceLoad;
  S.raceView=raceView; S.raceReadError=false; raceSnapshot=null; pairedSnapshot=null; raceWriteError='';
  SMART_UNDO = null;
  ROUTE_CTL.abort(); ROUTE_CTL = new AbortController(); // las consultas de la ruta anterior se cancelan
  WEEK.loading = false; WEEK.err = '';
  loadRouteInputs(name,points,settings);
  S.importComparison='';
  if(imported){
    S.routeFormat=imported.format;
    const previous=libraryRoutes().find(r=>r.name===name&&r.id!==S.id);
    S.importComparison=compareImport(S.raw,previous?.pts);
  }
  saveRecent(S.id,name,S.raw,S.dem);
  build();
  if(imported)usage.event('ruta');
  // sin altitud en el archivo: se usa la del terreno
  if (!S.track.hasEle) S.eleSrc = 'dem';
  if (S.eleSrc === 'dem' && S.dem) build();
  if(imported){
    const st=R.stationsFromWpts(imported.wpts,S.track.points);
    S.wps=st.map(x=>({...x,type:'oficial',water:true,food:'no',file:true}));
    if(st.length){
      retime();
      toast(st.length===1?'Se ha añadido un avituallamiento del archivo.':`Se han añadido ${st.length} avituallamientos del archivo.`);
    }
    saveLast();
  }
  render();
  // Después de pintar: fetchDem refresca la vista y necesita que ya exista.
  if (!S.track.hasEle && !S.dem) fetchDem();
  fetchWeather();
}
// Los códigos se cargan antes del toque. En móvil el portapapeles necesita
// el gesto original, sin esperar una lectura de IndexedDB dentro del clic.
const libraryCodes=new WeakMap();
let libraryObserver;
let libraryShare=null;
function refreshLibraryList(){
  const list=document.getElementById('library-list');
  libraryObserver?.disconnect();
  list.innerHTML=libraryListHtml();
  if(LIB_LOADING||!LIB_READY)return;
  // Leer solo las preparaciones cercanas. Cada registro incluye un FIT y el
  // recorrido completo, pero la fila conserva únicamente sus dos cadenas.
  if(typeof IntersectionObserver==='function'){
    libraryObserver=new IntersectionObserver((entries,observer)=>{
      for(const entry of entries)if(entry.isIntersecting){
        observer.unobserve(entry.target);
        void loadLibraryCodes(entry.target.querySelector('[data-lib-route]'));
      }
    },{root:dialog,rootMargin:'500px 0px'});
  }
  for(const box of list.querySelectorAll('[data-lib-route]')){
    if(libraryObserver)libraryObserver.observe(box.closest('li')||box.parentElement);
    else void loadLibraryCodes(box);
  }
}
function currentLibraryRow(box){
  return dialog.open && box?.isConnected && !SYNC.applying && !LIB_REMOVED.has(box.dataset.libRoute);
}
function savedRaceChanged(settings,{plan,route,strategyReview}){
  const mode=settings?.exp?.engine||settings?.exp?.reference;
  return settings&&((settings.start&&settings.start!==route.start)||
    (mode&&mode!==raceMode(plan))||!!settings.reversed!==!!route.reversed||
    (settings.strategyRevision&&strategyReview&&!sameStrategyReview(settings.strategyRevision,strategyReview))||
    (Number.isFinite(settings.summary?.total)&&Number.isFinite(route.timeline.total)&&Math.abs(settings.summary.total-route.timeline.total)>=1000));
}
function showLibraryCodes(box,snap){
  const {plan,route}=snap;
  if(snap.routeId!==box.dataset.libRoute)throw Error('Ruta distinta');
  restoreClimbNames(snap);
  // El acceso rápido también debe entregar la pantalla actual al copiar.
  const transfer=snap.transfer.decoded.v66?snap.transfer:studioTransfer(snap,readRaceScreen(snap.screen).prefs);
  libraryCodes.set(box,{plan:plan.code,display:transfer.code});
  box.hidden=false;
  const time=Number.isFinite(route.start)?' · '+hm(route.start):'';
  const settings=box.hasAttribute('data-live-plan')
    ?{...S,summary:{total:stepTimeline().total}}:recentPlan(snap.routeId);
  const changed=savedRaceChanged(settings,snap);
  const manual=box.closest('.library-garmin');
  manual.querySelector('[data-share-ref]').textContent='TV'+plan.id;
  manual.querySelector('.library-code-diff').hidden=!changed;
  box.innerHTML=`<small class="library-code-meta">Garmin v${transfer.decoded?.split71?71:66} · TV${esc(plan.id)} · ${esc(referenceLabel(raceMode(plan)))}${time}</small>
    <div class="library-code-buttons">
      <div><span>Casilla 1</span><b>Código del plan</b></div><button class="btn small primary" data-act="lib-copy-plan" aria-label="Copiar código del plan" title="Casilla 1 · Código del plan">${ic('clip')} Copiar</button>
      <div><span>Casilla 2</span><b>Código de pantalla</b></div><button class="btn small primary" data-act="lib-copy-display" aria-label="Copiar código de pantalla" title="Casilla 2 · Configuración de pantalla">${ic('clip')} Copiar</button>
    </div>
    <small data-lib-copy-status role="status" hidden></small>`;
}
async function loadLibraryCodes(box){
  if(!currentLibraryRow(box))return;
  const id=box.dataset.libRoute;
  try{
    const saved=await savedRace(id);
    if(!currentLibraryRow(box))return;
    const ready=isEdgePreparation(saved);
    if(box.classList.contains('library-route-state')){box.textContent=ready?'Códigos Garmin listos':recentPlan(id)?.stage==='plan'?'Plan guardado':'Solo ruta';return;}
    if(ready)return showLibraryCodes(box,saved);
    if(!box.hasAttribute('data-live-plan')&&recentPlan(id)?.stage!=='plan')return;
    box.hidden=false;
    box.innerHTML='<button class="btn small" data-act="lib-prepare">'+(saved?'Preparar Garmin con el plan actual':'Preparar códigos Garmin')+'</button>';
  }catch{
    if(currentLibraryRow(box)){
      box.hidden=false;
      const manual=box.closest('.library-garmin');
      if(manual)manual.open=true;
      box.textContent=box.classList.contains('library-route-state')?'Revisar códigos Garmin':'No se han podido leer los códigos guardados. Revisa Race Display.';
    }
  }
}
// Solo para la primera preparación solicitada expresamente. Reutiliza el
// cálculo del Planner con ajustes clonados, sin abrir la ruta, mover su fecha
// ni guardar cambios en la estrategia activa. Este bloque es síncrono.
function withLibraryStrategy(route,settings,read){
  if(route.pts.length>60000)throw Error('El recorrido requiere revisión.');
  const active=S, memo=precisionMemo, key=BKEY, why=BWHY;
  try{
    S=initialRouteState();
    S.raceView=true;
    BKEY=BWHY=null;
    loadRouteInputs(route.name,route.pts,{...structuredClone(settings),id:route.id,dem:route.dem});
    build();
    if(!S.track.hasEle&&S.dem){S.eleSrc='dem';build();}
    const wxKey=wxKeyNow(), wx=savedWx(wxKey);
    if(wx){S.wx=wx.json;S.wxKey=wxKey;S.wxStale=wx.at;retime();}
    settleRefills();
    return read();
  }finally{
    S=active;precisionMemo=memo;BKEY=key;BWHY=why;
  }
}
function firstShareRace(screen){
  const {state,slot,prefs}=readRaceScreen(screen);
  const snap=buildRacePair(plannerRaceMode(),state.edgeMode);
  snap.transfer=studioTransfer(snap,prefs);
  snap.route=eventRoute(snap);
  snap.screen={slot,prefs,edgeMode:state.edgeMode};
  snap.checks=[false,false,false];
  return snap;
}

// El teléfono necesita el plan vigente, incluso si nunca se preparó un Garmin.
// Trabajamos con la misma referencia de tiempo y tomas que en la hoja de ruta.
function mobileRoute(share=false){
  const read=()=>eventRoute({
    timeline:S.tl,plan:{rows:[]},analytics:{mtb:mtbSnapshot(mtbFor())}
  });
  const route=share?withSharePlan(read):withPlanner(read);
  route.timeline.marginTotal=plannerMargin();
  return route;
}
// Preparación voluntaria sin tocar el ritmo, el firme aceptado ni las paradas.
// Se solicita la geometría del plan, nunca una lectura del GPS.
async function prepareMobilePaths(route,signal,progress){
  if(!navigator.onLine)return 'Sin datos móviles. Inténtalo antes de salir cuando tengas conexión.';
  const chunks=R.surfaceChunks(route.points);
  let count=0;
  for(const [i,[d0,d1]] of chunks.entries()){
    if(i)await sleep(1500,signal);
    if(signal.aborted)return '';
    progress('Preparando caminos · '+(i+1)+' de '+chunks.length);
    const json=(await overpassWithin(R.surfaceQuery(route.points,d0,d1),MAP_WAIT,signal)).json||await surfaceTiles(route.points,d0,d1,{signal});
    if(signal.aborted||LIB_REMOVED.has(route.id))return '';
    const sketch=pathSketch(json?.elements);
    if(sketch.length&&await savePaths(route.pathKey,d0,d1,sketch))count++;
  }
  return count?'Caminos guardados en '+count+' de '+chunks.length+' tramos. Esquema parcial de las vías próximas al track.':
    'No se pudieron guardar caminos nuevos. Se mantiene el recorrido de la ruta.';
}
function openPlannerMobile(from){
  if(afterClose(()=>openPlannerMobile(from)))return;
  if(!S.track||!S.tl)return;
  closeMenu();
  try {
    const route=mobileRoute();
    openRaceMobile({route,preparePaths:prepareMobilePaths,focusD:Number.isFinite(S.cursorD)?S.cursorD:undefined,
      onExit:()=>{
        if(!from?.isConnected)document.querySelector('.pv-end [data-act="er-open"]')?.focus({preventScroll:true});
      },
      onPlannerMap:()=>openRitmo({face:'mapa'})});
  } catch(e) { toast('No se pudo abrir En ruta. '+e.message,true); }
}
function openLibraryMobile(id,reference){
  const route=libraryRoutes().find(r=>r.id===id),settings=recentPlan(id);
  if(!route||settings?.stage!=='plan')return;
  try {
    const data=withLibraryStrategy(route,settings,()=>{
      if(reference!==undefined)S.exp.reference=reference||S.exp.engine;
      return mobileRoute(reference!==undefined);
    });
    openRaceMobile({route:data,preparePaths:prepareMobilePaths});
  } catch(e) { toast('No se pudo abrir En ruta. '+e.message,true); }
}
// ---------- Rutómetro: la Consulta de En ruta con el plan editable ----------
let BOOK=null;   // { id, view, undo, library, before }
/** En marcha: una parada dentro del tramo no es rato subiendo ni con el viento de cara. */
const rideTime=(a,b)=>R.timeAt(S.track.points,S.tl.t,b)-R.timeAt(S.track.points,S.tl.t,a)-(S.tl.t.dw||[]).reduce((t,w)=>t+(w.d>=a&&w.d<b?w.ms:0),0);
/** Con cuánto trabajo llegas a un km: lo gastado hasta ahí y lo que representa de toda la ruta. */
const workSpent=(work=routeWork(S.tl))=>d=>{const kj=workAt(work,d);return work?.total>0&&Number.isFinite(kj)?'Llegas con el '+int(100*kj/work.total)+' % del trabajo hecho ('+int(kj)+' kJ)':'';};
/** Las subidas que se enseñan, con su potencia (la del plan o la suya) y lo que cuestan. Igual en Rutómetro y en Ritmo. */
function climbsView(ride=rideTime,spent=workSpent()){
  const seen=new Set(shown()),plan=watts().climb,zones=ftpShown()?['z2','tempo','sweet','race'].map(k=>({k,label:R.INTENTS[k].short,w:R.zoneWatts(S.pace,k)})):[];
  return S.climbs.filter(c=>seen.has(c)||ownPower(c)).map(c=>{
    const own=ownPower(c),target=own?(own.k?R.zoneWatts(S.pace,own.k):own.w):plan;
    const item={i:S.climbs.indexOf(c),start:c.start,end:c.end,name:climbName(c)||(c.kind==='puerto'?'Subida ':'Repecho ')+climbNo(c),named:climbName(c),
      length:c.end-c.start,gain:c.gain,grade:100*c.gain/Math.max(1,c.end-c.start),watts:R.climbWatts(S.track.points,S.tl.seg,c),
      ms:ride(c.start,c.end),ftp:ftpShown()?S.pace.ftp:0,own,plan,target,zone:own?.k?R.INTENTS[own.k].short:'',zones};
    return {...item,note:climbNote(item),detail:[climbDetail(item),'Cima a las '+hm(at(c.end))+(S.track.hasEle?', a '+int(R.pointAt(S.track.points,c.end).es)+' m':''),spent(c.start)].filter(Boolean).join(' · ')};
  });
}
/** Lo demás que pasa en la ruta: objetivos, dónde se acaba el agua, giros y puntos, y cada km entero con su esfuerzo. */
function bookMarks(goals,dry){
  const P=S.track.points,T=S.track.distance,work=routeWork(S.tl),spent=workSpent(work),seg=S.tl.seg;
  const marks=[...goals.map(g=>({kind:'clock',d:g.d,label:g.goal?'Objetivo de llegada':g.name||'Control',note:'Límite '+hm(g.at)+' · margen '+analyticsDelta(g.margin),late:g.margin<0,detail:g.margin<0?'Con este plan llegas tarde.':'Contado con el horario prudente.',link:['Objetivos de paso','Cambiar','!deadlines']})),
    ...(dry===null?[]:[{kind:'dry',d:dry,label:'Se agota el agua',note:'Revisa los rellenos',late:true,detail:spent(dry),link:['Rellenos y bidones','Cambiar','f-bidones']}]),
    ...S.wps.map(w=>({kind:confirmedTurn(w)?'left':'mark',d:w.d,label:w.name||wpType(w.type)[2],note:confirmedTurn(w)?turnLabels[w.turn]:wpType(w.type)[2],detail:spent(w.d),link:['Giros y puntos','Cambiar','puntos']}))];
  const kms=Array.from({length:Math.max(0,Math.ceil(T/1000)-1)},(_,k)=>{
    const d=(k+1)*1000,i=R.indexAt(P,d),w=seg?.w?.[Math.max(0,P[i]?.d===d?i:i-1)],kj=workAt(work,d);
    return {kind:'km',d,label:S.track.hasEle?int(R.pointAt(P,d).es)+' m de altitud':'Paso',note:[Number.isFinite(w)?int(w)+' W':'',Number.isFinite(kj)?int(kj)+' kJ':''].filter(Boolean).join(' · '),detail:spent(d)};
  });
  return {marks,kms};
}
/** Lo que la pantalla necesita además de la ruta: subidas, viento y qué se puede cambiar. Todo sale del Planner, con su mismo reloj. */
function bookData(tomas){
  const P=S.track.points,ride=rideTime,spent=workSpent();
  const climbs=climbsView(ride,spent);
  const walls=(S.wallsWhy?[]:S.walls).map((w,i)=>{
    const c=S.climbs.filter(c=>Math.min(c.end,w.end)-Math.max(c.start,w.start)>=w.length/2).sort((a,b)=>b.length-a.length).find(c=>climbs.some(x=>x.i===S.climbs.indexOf(c)));
    const parent=c&&climbs.find(x=>x.i===S.climbs.indexOf(c));
    return {i,start:w.start,end:w.end,climb:parent?.i,name:'Muro de '+int(w.length)+' m al '+int(100*w.avg)+' %',
      note:wallNote({max:100*w.max,ms:ride(w.start,w.end),watts:R.climbWatts(P,S.tl.seg,w)}),
      detail:[parent?'En '+parent.name:'',spent(w.start)].filter(Boolean).join(' · ')};
  });
  const steep=S.walls.reduce((m,w)=>Math.max(m,w.max),0);
  const wallTile=S.wallsWhy?{value:'—',text:'Sin datos'}:{value:String(walls.length),text:walls.length?'Hasta el '+int(100*steep)+' %':'Nada al 12 %'};
  const noWalls=S.wallsWhy?'No se pueden buscar muros: '+S.wallsWhy+'.':'Sin muros: ninguna rampa llega al 12 % en 200 m.';
  const data=rbWind(),worst=data.stretches[data.worst];
  const wind={empty:data.why||'Sin tramos de viento de cara de 1 km o más.',
    cells:data.why?[]:data.cells.map(c=>({...c,label:c.kind==='sin'?'Viento sin datos':KIND[c.kind]+(c.kind==='poco'?'':' '+int(c.kind==='lateral'?c.wind:Math.abs(c.head))+' km/h')})),
    stretches:data.why?[]:data.stretches.map((s,i)=>({...s,ms:ride(s.from,s.to),note:windNote({...s,ms:ride(s.from,s.to),label:RB_LEVEL[s.level]}),
      detail:[hm(at(s.from))+' – '+hm(at(s.to)),s.gust===null?'':'Rachas de '+int(s.gust)+' km/h',i===data.worst&&data.stretches.length>1?'Donde más te perjudica':'',spent(s.from)].filter(Boolean).join(' · ')})),
    summary:data.why||(data.headM>0?(worst?'Peor viento: km '+km(worst.from)+'–'+km(worst.to):'Viento de cara en tramos sueltos'):data.unknownM>1?'Sin viento de cara donde hay previsión':'Sin viento de cara')};
  // Capas del mapa: los mismos datos y colores que «Colorear por» en el mapa del Planner.
  const total=S.track.distance,seg=S.tl.seg,NAMES={cara:'De cara',lateral:'Lateral',poco:'Poco viento',favor:'A favor',sin:'Sin datos'};
  const windCells=data.why?[]:wind.cells.map(c=>({from:c.from,to:c.to,key:c.kind,name:NAMES[c.kind],label:c.label,color:c.kind==='sin'?'var(--line-strong)':'var(--w-'+c.kind+')'}));
  const none={key:'',label:SURF[''],color:surfColor('')};
  // El firme recién buscado se ve aquí aunque el horario espere a que el ciclista lo acepte.
  const fresh=S.pendingSurface&&(!S.sources?.ground||S.sources.ground==='auto')?rawSurfaceSegments(S.pendingSurface.candidate):null,segs=fresh||surfSegs();
  const partial=!S.pendingSurface&&!!S.surf?.segs.some(g=>g.miss); // confirmar el plan corta la búsqueda en curso
  const ground=segs.length?fillCells(segs.map(g=>({from:g.d0,to:g.d1,key:g.cls,label:SURF[g.cls],color:surfColor(g.cls)})),total,none):[];
  const layers={wind:{cells:windCells,order:Object.keys(NAMES),note:data.why||''},
    surface:{cells:ground,order:['carretera','pista','sendero',''],load:(!segs.length||partial)&&!S.sLoading&&S.sources?.surface!==false,pending:!!fresh,
      note:S.sources?.surface===false?'El firme está desactivado en esta ruta.':S.sLoading?(segs.length?'Buscando el resto…':'Buscando el firme…'):partial?S.sErr||'Falta firme por buscar.':segs.length?'':'Firme sin buscar.',
      rows:longCells(ground).filter(c=>c.key).map(c=>{const ms=ride(c.from,c.to);
        return {...c,note:km(c.to-c.from)+' km · '+minutes(ms),detail:[hm(at(c.from))+' – '+hm(at(c.to)),spent(c.from)].filter(Boolean).join(' · ')};})}};
  const poi=(kind,list)=>list.filter(v=>!savedPoi(kind,v.id)&&v.d>0&&v.d<total).map(v=>({kind,id:v.id,d:v.d,lat:v.lat,lon:v.lon,
    name:v.name||(kind==='water'?v.kind:R.SERVICE_KINDS[v.kind])||'Punto de agua',type:(kind==='water'?v.kind:R.SERVICE_KINDS[v.kind])||'',
    where:v.off<30?'Junto al recorrido':'A '+int(v.off)+' m · Desvío no incluido',
    state:kind==='service'?v.hours||'Horario sin confirmar':v.check?.status==='dry'?'Marcada sin agua':waterPointInfo(v.d).confirmed?'Disponibilidad registrada':'Sin comprobar',
    refill:poiWaterAllowed(kind,v),stop:kind==='water'?0:(S.pace.stopMin??0)}));
  const pois={water:{list:poi('water',fountains()),load:!S.fountains&&!S.fLoading&&S.sources?.water!==false,
      note:S.fLoading?'Buscando fuentes…':S.sources?.water===false?'Las fuentes están desactivadas en esta ruta.':S.fErr||(S.fountains?'Sin más fuentes cerca del recorrido.':'Fuentes sin buscar.')},
    service:{list:poi('service',services()),load:!S.services&&!S.svLoading,
      note:S.svLoading?'Buscando servicios…':S.svErr||(S.services?'Sin más servicios cerca del recorrido.':'Servicios sin buscar.')}};
  const headMs=data.cells.reduce((t,c)=>c.kind==='cara'?t+ride(c.from,c.to):t,0);
  const windTile=data.why?{value:'—',text:'Sin previsión'}:{value:minutes(headMs),text:km(data.headM)+' km'+(data.unknownM>1?' · parcial':'')};
  const meals=tomas.map((t,i)=>({i,time:hm(at(t.d)),items:t.items.map(it=>({id:it.id,name:it.food?.name||'Toma',hc:it.food?.hc||0,n:it.n,
    editable:!!it.food&&it.food.kind!=='bebida'&&it.id!==R.AVIT_FOOD.id&&t.station===undefined}))}));
  const foods=routePantry().filter(f=>f.kind!=='bebida').map(f=>({id:f.id,name:f.name,hc:f.hc}));
  const stops=S.wps.filter(w=>w.stop>0).map(w=>({d:w.d,min:w.stop,options:[...new Set([...STOP_MIN,w.stop])].sort((a,b)=>a-b)}));
  return {climbs,walls,noWalls,wind,layers,pois,stopMin:STOP_MIN,wattsAt:d=>R.climbWatts(P,seg,{start:Math.max(0,d-100),end:Math.min(total,d+100)}),tiles:{wall:wallTile,wind:windTile},meals,foods,stops,setup:bookSetup(),official:officialOnly(),canFeed:S.feeding};
}
/** Potencia propia de una subida: la que cubre al menos la mitad de ella (los límites cambian un poco si cambia la altitud). */
const ownPower=c=>{
  const off=S.surfOffset||0,a=c.start+off,b=c.end+off;
  return (S.pace.climbs||[]).find(p=>!!p.rev===!!S.reversed&&Math.min(p.d1,b)-Math.max(p.d0,a)>=(b-a)/2)||null;
};
const PACE_LIMITS={ftp:[80,600],pFlat:[60,500],pClimb:[60,600],pDown:[20,400],rider:[30,150],bike:[5,30]};
// Intensidad de la que se partió al pasar a «Personalizado», para seguir enseñando qué propone el motor.
let PACE_BASE=null;
// Los mismos cambios de Ritmo, desde su página, desde su ventana o desde Rutómetro.
function paceIntent(to){
  if(!R.INTENTS[to]||to===S.pace.intent)return false;
  if(to==='custom'){PACE_BASE={id:S.id,intent:S.pace.intent};const w=watts();Object.assign(S.pace,{pFlat:w.flat,pClimb:w.climb,pDown:w.down});} // «Personalizado» parte de lo que ya se ve
  S.pace.intent=to;delete S.pace.migrated;
  return true;
}
function paceValue(key,v){
  const lim=PACE_LIMITS[key];
  if(!Number.isFinite(v)||!lim)return false;
  S.pace[key]=Math.max(lim[0],Math.min(lim[1],v));S.pace.ok={...R.paceOk(S.pace.ok),[key]:true};
  if(['ftp','pFlat','pClimb','pDown'].includes(key))delete S.pace.migrated;
  return true;
}
/** Intensidad con la que se comparan los vatios propios: la elegida, la que había antes de cambiarlos o la que más se parece. */
function paceBase(){
  const p=S.pace;
  if(p.intent!=='custom'&&R.INTENTS[p.intent])return p.intent;
  if(PACE_BASE?.id===S.id&&PACE_BASE.intent!=='custom')return PACE_BASE.intent;
  const far=k=>Math.abs(R.intentShares(p,k).flat*p.ftp-watts().flat);
  return ['z2','sweet','tempo','race'].reduce((a,b)=>far(b)<far(a)?b:a);
}
/** Otro tipo de bici: los neumáticos y la postura elegidos eran de la anterior. */
function paceProfile(k){
  if(!R.BIKE_PROFILES[k])return false;
  if(k!==S.pace.profile){delete S.pace.tyre;delete S.pace.position;}
  S.pace.profile=k;S.pace.terrain=R.BIKE_PROFILES[k].terrain;
  if(S.stage==='setup'&&S.newWorkRoute)applyWorkPreference();
  S.pace.ok={...R.paceOk(S.pace.ok),profile:true};
  return true;
}
/** Potencia de una sola subida: una zona (`k`), unos vatios (`w`) o, sin nada, la del plan. */
function climbOwn({i,k,w}){
  const climb=S.climbs[i];if(!climb)return null;
  const off=S.surfOffset||0,a=climb.start+off,b=climb.end+off;
  const rest=(S.pace.climbs||[]).filter(p=>!!p.rev!==!!S.reversed||p.d1<=a||p.d0>=b);
  if(k||w)rest.push({d0:a,d1:b,rev:!!S.reversed,...(k?{k}:{w})});
  S.pace={...S.pace,climbs:rest};
  if(!rest.length)delete S.pace.climbs;
  return climb;
}
/** Lo configurado en el Planner, con sus mismos nombres y cifras. */
function bookSetup(){
  const p=S.pace,wt=watts(),I=R.INTENTS[p.intent]||R.INTENTS.custom,tl=plannerTimeline(),c=workConfig();
  const engine=engineName()+(!S.exp.engine&&S.exp.reference?' · '+referenceLabel(S.exp.reference):'');
  const bike=(R.BIKE_PROFILES[p.profile]||R.BIKE_PROFILES.road_endurance).label,work=routeWork(tl)?.total;
  const custom=p.intent==='custom',bottles=S.feeding?fuel().bottles.filter(b=>!b.pick).length:0;
  const num=(key,value,unit,[min,max])=>({key,value,unit,min,max,step:unit==='kg'?.1:1});
  const power=(label,k,v)=>[label,v+' W',num(k,v,'W',PACE_LIMITS[k])];
  // Nombre, valor y qué pasa al tocarlo: se cambia ahí mismo o se abre su página del Planner.
  const rows=[
    ['Motor',engine,'!engine'],
    ['Salida',dayShort(S.start)+' · '+hm(S.start)+(S.reversed?' · Sentido inverso':'')+(S.range?' · Tramo':''),'!start-calendar'],
    ['Llegada',pvClock(S.start+Math.round(tl.total/60000)*60000)+(Number.isFinite(S.arrivalGoal)?' · Meta '+pvClock(S.arrivalGoal):''),'!deadlines'],
    ['Duración',clockDuration(tl.total)+' h'+(tl.moving>0?' · '+nf1.format(S.track.distance*3600/tl.moving)+' km/h':''),'ruta'],
    ...(Number.isFinite(work)?[['Trabajo',int(work)+' kJ','ruta']]:[]),
    ['Ritmo',I.label,{key:'intent',value:p.intent,options:Object.entries(R.INTENTS).map(([k,v])=>[k,v.label])}],
    ['FTP'+(p.ok?.ftp?'':' sin confirmar'),p.ftp+' W',num('ftp',p.ftp,'W',PACE_LIMITS.ftp)],
    power('Llano','pFlat',wt.flat),power('Subida','pClimb',wt.climb),power('Bajada','pDown',wt.down),
    ...(p.drift.on?[['Deriva','−'+p.drift.pct+' % desde '+nf1.format(p.drift.afterH)+' h o el km '+p.drift.afterKm,'pace']]:[]),
    ['Ciclista',p.rider+' kg',num('rider',p.rider,'kg',PACE_LIMITS.rider)],
    ['Bici',bike,'pace'],
    ['Peso de la bici',p.bike+' kg',num('bike',p.bike,'kg',PACE_LIMITS.bike)],
    ...(officialOnly()?[['Avituallamiento','Solo puestos oficiales','f-paradas']]:
      !S.feeding?[['Nutrición','Sin configurar','sec-avit']]:[
        ['Hidratos',int(S.gph)+' g/h',num('gph',int(S.gph),'g/h',[1,200])],
        ['Tomas',!c.enabled?'Del plan':c.mode==='adaptive'?'Adaptativa':c.mode==='time'?'Por tiempo':'Por kJ','f-avisos'],
        ['Bebida',int(mlPerHour())+' ml/h · '+(bottles===1?'1 bidón':bottles+' bidones'),'f-bidones']])
  ];
  return {note:engine+' · '+I.label,rows};
}
function bookRoute(){
  // Las tomas son las de la lista del Planner, en sus mismos km; la hora es la de paso.
  const feed=S.feeding&&!officialOnly(),tomas=feed?feeding():[],drinks=feed?drinkRemindersFor(mealTimeline()):[];
  // Objetivos y agua se miden con el horario prudente, como en Ruta y en Avituallamiento.
  const goals=cutoffResults(),out=feed?drinkObj().runOut:null,dry=Number.isFinite(out)&&out>=0&&out<planTotal()?R.distAtTime(S.track.points,planTime(),out):null;
  return withPlanner(()=>{
    const route=eventRoute({timeline:S.tl,plan:{rows:[]},analytics:{mtb:mtbSnapshot(mtbFor())}}),work=routeWork();
    return {...route,drinkReminders:drinks,mobileMeals:tomas.map((t,i)=>({...mobileMeal(t,work),ms:R.timeAt(S.track.points,S.tl.t,t.d),i})),book:{...bookData(tomas),...bookMarks(goals,dry)}};
  });
}
const eleNow=()=>S.eleSrc==='dem'&&S.dem?'dem':'file';
const bookSnapshot=()=>planCopy({start:S.start,eleSrc:eleNow(),bikeChoice:S.bikeChoice||null,base:PACE_BASE,pace:S.pace,fuel:S.fuel||null,wps:S.wps,feeding:S.feeding,gph:S.gph,gphAuto:S.gphAuto===true,feedMode:S.feedMode,every:S.every,cnames:S.cnames,cutoffs:S.cutoffs||[],arrivalGoal:S.arrivalGoal??null,tomas:!!S.exp.tomas});
/** Un cambio hecho en la pantalla se aplica al plan: se recalcula, se guarda y se repinta con lo nuevo. */
function bookChange(c){
  if(!BOOK||BOOK.id!==S.id||!S.track)return;
  if(c.type==='load'){
    // Una capa sin datos los pide como en el Planner; al llegar, la pantalla se repinta sola.
    if(c.what==='week'){void fetchWeek();return;}
    if(c.what==='weather')void fetchWeather();else if(c.what==='elevation')void fetchDem();else
    if(c.what==='surface')void fetchSurface();else if(c.what==='water')void fetchFountains();else void fetchServices();
    return bookRefresh();
  }
  // Leer un aviso no toca el plan.
  if(c.type==='read'){noticeMark(c.keys,c.on);return bookRefresh();}
  const before=bookSnapshot(),arrival=plannerTimeline().total,start=S.start;
  let open=null;
  if(c.type==='undo'){
    const last=BOOK.undo.pop();if(!last)return;
    const ele=last.eleSrc!==eleNow();
    Object.assign(S,{start:last.start,eleSrc:last.eleSrc,bikeChoice:last.bikeChoice,pace:last.pace,fuel:last.fuel,wps:last.wps,feeding:last.feeding,gph:last.gph,gphAuto:last.gphAuto,feedMode:last.feedMode,every:last.every,cnames:last.cnames,cutoffs:last.cutoffs,arrivalGoal:last.arrivalGoal});S.exp.tomas=last.tomas;
    PACE_BASE=last.base;if(ele)build();
  }else if(c.type==='climb'){
    const climb=climbOwn(c);if(!climb)return;
    open=c.wall===undefined?{kind:'climb',c:c.i,d:climb.start}:{kind:'wall',c:c.wall,d:S.walls[c.wall].start};
  }else if(c.type==='climb-name'){
    const climb=climbRename(c.i,c.name);if(!climb)return;
    open={kind:'climb',c:c.i,d:climb.start};
  }else if(c.type==='setup'){
    if(c.key==='gph'){
      // Igual que en Hidratos por hora: el objetivo nuevo rehace las tomas.
      if(!keepOwn())return bookRefresh({open:{kind:'start',d:0}});
      S.gph=c.value;S.gphAuto=false;fuel().tomas=null;
    }
    else if(c.key==='intent')paceIntent(c.value);
    else{
      // Escribir los vatios de llano, subida o bajada es pasar a un ritmo personalizado.
      if(['pFlat','pClimb','pDown'].includes(c.key))paceIntent('custom');
      paceValue(c.key,c.value);
    }
    open={kind:'start',d:0};
  }else if(c.type==='stop'){
    const w=S.wps.find(w=>Math.abs(w.d-c.d)<1&&w.stop>0);if(!w)return;
    holdMeals();
    // Una parada creada en el rutómetro existe solo por su tiempo: sin él, se quita.
    if(!c.min&&w.type==='otro'&&!w.poi&&!w.water&&w.name==='Parada')S.wps.splice(S.wps.indexOf(w),1);
    else{w.stop=c.min;open={kind:c.kind||'stop',d:c.d};}
  }else if(c.type==='stop-add'){
    holdMeals();
    S.wps.push({d:c.d,type:'otro',name:'Parada',stop:c.min,water:false,food:'no'});
    S.wps.sort((a,b)=>a.d-b.d);open={kind:'stop',d:c.d};
  }else if(c.type==='poi'){
    BOOK.busy=true;
    let ok=false;try{ok=savePoi(c.kind,c.id,c.min,c.refill);}finally{BOOK.busy=false;}
    if(!ok)return bookRefresh();
    open={kind:c.kind==='water'?'water':'stop',d:savedPoi(c.kind,c.id).d};
  }else if(c.type==='back'){
    if(!c.run||c.run()===false)return bookRefresh({text:'Sin cambios',quiet:BOOK.quiet});
  }else if(BOOK.ops?.[c.type]){
    // Cambios propios de cada pantalla. Devuelve false si no hay nada que cambiar.
    if(BOOK.ops[c.type](c)===false)return bookRefresh({text:'Sin cambios',quiet:BOOK.quiet});
  }else if(c.type==='add'&&!S.feeding){
    S.feeding=true;S.exp.tomas=true;
  }else{
    const list=own();
    let meal=list[c.i];
    if(c.type==='add'){
      const items=routePantry(),f=items.find(f=>f.on&&f.kind==='gel')||items.find(f=>f.on&&f.kind==='solido')||items.find(f=>f.kind!=='bebida');
      if(!f)return toast('Añade antes un producto a tu despensa',true);
      meal={ms:R.timeAt(S.track.points,planTime(),c.d),items:[{id:f.id,n:1,food:{...f}}]};
      list.push(meal);
    }
    if(!meal)return;
    const it=meal.items[c.j],set=(f,hc=f.hc)=>({...f,hc,id:hc===foodsById()[it.id]?.hc?it.id:it.id+'@'+hc});
    if(c.op==='swap'){const f=foodsById()[c.id];if(!f)return;it.id=f.id;it.food={...f};}
    else if(c.op==='grams')it.food=set(it.food,c.hc);
    else if(c.op==='count'){it.n+=c.n;if(it.n<=0)meal.items.splice(c.j,1);}
    else if(c.op==='add'){
      const f=foodsById()[c.id],same=meal.items.find(x=>x.food?.id===c.id);if(!f)return;
      if(same)same.n++;else meal.items.push({id:f.id,n:1,food:{...f}});
    }
    else if(c.op==='at'){
      // Arrastrada en el perfil: guarda la hora del plan en ese km.
      delete meal.stepDistance;meal.ms=Math.max(60000,Math.min(planTotal()-60000,R.timeAt(S.track.points,planTime(),c.d)));
    }
    else if(c.op==='time'){delete meal.stepDistance;meal.ms=Math.max(60000,Math.min(planTotal()-60000,meal.ms+c.ms));}
    if(c.op==='remove'||!meal.items.length)list.splice(list.indexOf(meal),1);
    list.sort((x,y)=>x.ms-y.ms);
    if(list.includes(meal))open={kind:'food',i:list.indexOf(meal),d:R.distAtTime(S.track.points,planTime(),meal.ms)};
  }
  // En las pantallas de detalle los cambios se anotan al repintar: casi todos llegan de los controles del Planner.
  if(BOOK.data)BOOK.undone=c.type==='undo';else if(c.type!=='undo')BOOK.undo.push(before);
  WMEMO=null;BKEY=null;
  BOOK.busy=true;
  try{retime();update();}finally{BOOK.busy=false;}
  const total=plannerTimeline().total,diff=Math.round(total/60000)-Math.round(arrival/60000);
  const text=(c.type==='undo'?'Cambio deshecho':c.type==='climb-name'?'Nombre guardado':'Plan actualizado')+(c.type==='climb-name'?'':' · Llegada '+pvClock(S.start+total))+(diff?' ('+(diff>0?'+':'−')+Math.abs(diff)+' min)':'');
  // En las pantallas de detalle las cifras cambian a la vista: el aviso, que tapa el detalle, solo sale si cambia la llegada. En
  // Ritmo la llegada es una de esas cifras, así que no sale.
  bookRefresh({open,text,quiet:!!BOOK.quiet||!!BOOK.data&&!diff});
  if(S.start!==start)void fetchWeather();
}
function bookRefresh(extra={}){
  if(!BOOK?.view||BOOK.busy||BOOK.id!==S.id||!S.track||!S.tl)return;
  try{
    if(BOOK.data)nutriTrack();
    BOOK.view.refresh(BOOK.data?BOOK.data():bookRoute(),{...extra,undo:BOOK.data?BOOK.undo.length:BOOK.undo.length>0});
    if(BOOK.data&&extra.text&&!extra.quiet)toast(extra.text);
  }
  catch(e){toast('No se pudo actualizar '+(BOOK?.name||'el rutómetro')+'. '+e.message,true);}
}
// Al tocar un dato que se cambia en el Planner se recuerda la fila, para volver a ella.
let BOOK_BACK=null;
const bookBack=()=>BOOK_BACK?.id===S.id&&S.stage==='plan'?BOOK_BACK:null;
const backName=b=>({agua:'Avituallamiento',nutri:'Nutrición',avisos:'Avisos',ritmo:'Ritmo',tiempo:'Tiempo',mapa:'Mapa'})[b.from?.face]||SCREENS[b.screen]?.name||'Rutómetro';
/** Pantallas de detalle: su nombre y cómo se abren. */
const SCREENS={
  ritmo:{name:'Ruta',open:(from,prev)=>openRitmo(from,prev)}
};
/** Sale de una pantalla hacia otra página o diálogo. `prev` es de dónde se había llegado a ella. */
/** Sale de la ventana abierta hacia otra que vuelve a ella, sin perder lo que se podía deshacer. */
let BOOK_KEEP=null;
function leaveBook(id){BOOK_KEEP=BOOK.data?{undo:BOOK.undo,stamp:BOOK.stamp,snap:BOOK.snap}:null;return BOOK.view.leave(id);}
function bookLeave(id,from,library,screen='',prev=null){
  const page=plannerPage,mine=BOOK_BACK={id:S.id,library,from,screen,prev,keep:BOOK_KEEP};BOOK_KEEP=null;
  const back=()=>{if(BOOK_BACK===mine)bookReturn();};
  if(id==='!start-calendar')return startPickerOpen(back);
  if(id==='!strategy')return openMyStrategies('detalles',back);
  if(id.startsWith('!mine-'))return myGarage(id.slice(6),null,back);
  if(id.startsWith('!step-')){mine.step=true;return strategyStepAction(id.slice(6));}
  if(id==='!engine')stepPanel('scenarios');else if(id==='!surface')reviewSurface();else plannerLink(id);
  if(!dialog.open)return;
  // Un diálogo puede abrir otro: se vuelve cuando ya no queda ninguno.
  const done=()=>setTimeout(()=>{
    if(BOOK_BACK!==mine)return;
    if(dialog.open)dialog.addEventListener('close',done,{once:true});
    else if(plannerPage===page)bookReturn();
  });
  dialog.addEventListener('close',done,{once:true});
}
function bookReturn(){
  const back=bookBack();BOOK_BACK=null;
  if(!back)return;
  BOOK_KEEP=back.keep||null;
  if(SCREENS[back.screen])SCREENS[back.screen].open(back.from,back.prev);else openBook(back.library,back.from);
  BOOK_KEEP=null;
  if(BOOK?.data&&BOOK.undo.length)bookRefresh();
}
function openBook(library=false,open=null){
  if(afterClose(()=>openBook(library, open)))return;
  BOOK_BACK=null;
  if(!S.track||!S.tl||S.stage!=='plan')return;
  closeMenu();
  try{
    const from=document.activeElement?.dataset?.pv;
    BOOK={id:S.id,undo:[],library};
    BOOK.view=openRouteBook({route:bookRoute(),focusD:Number.isFinite(S.cursorD)?S.cursorD:undefined,onChange:bookChange,
      onLink:(id,from)=>bookLeave(id,from,library),
      onExit:leaving=>{
        BOOK=null;topLater();
        if(leaving)return;
        if(library)showRecent();
        else if(from)pvButton(from)?.focus({preventScroll:true});
      }});
    if(!BOOK?.view){BOOK=null;toast('No se pudo abrir el rutómetro. Vuelve a cargar la app.',true);}
    else if(open)bookRefresh({open});
  }catch(e){BOOK=null;toast('No se pudo abrir el rutómetro. '+e.message,true);}
}

// ---------- Nutrición y Avituallamiento: dos caras de la misma ventana (sheet-view.js, nutri.js, agua.js) ----------
/** Anota para «Deshacer» cualquier cambio del ciclista. La previsión y las fuentes se recalculan solas y no cuentan. */
function nutriTrack(){
  if(!BOOK.stamp&&BOOK_KEEP){Object.assign(BOOK,BOOK_KEEP);BOOK_KEEP=null;}
  const stamp=strategyUndoStamp()+eleNow()+(S.bikeChoice?.id||'')+JSON.stringify(S.cnames);
  if(BOOK.stamp&&stamp!==BOOK.stamp&&!BOOK.undone)BOOK.undo.push(BOOK.snap);
  BOOK.undone=false;BOOK.stamp=stamp;BOOK.snap=bookSnapshot();
}
/** Lo que saldría si el ciclista no hubiera cambiado `patch`, sin tocar su plan. */
function withFuel(patch,fn){
  const keep=[S,BKEY,BWHY];
  S={...S,...(patch.S||{}),fuel:{...planCopy(fuel()),...patch.F}};BKEY=null;
  try{return fn();}finally{[S,BKEY,BWHY]=keep;}
}
const NUTRI_OPS={
  /** «Ya lo he revisado»: el aviso por un ritmo, unas paradas o una duración nuevos. */
  reviewed:()=>{pvChecked=pvTiming();},
  'gph-auto':()=>{if(!keepOwn())return false;S.gphAuto=true;syncCarbTarget();fuel().tomas=null;},
  spread:c=>{if(!keepOwn())return false;const F=fuel();F.hourOn=c.value==='hour';if(!F.hourOn)S.feedMode=c.value;F.tomas=null;},
  /** Toda la comida vuelve al motor. */
  'engine-food':()=>{
    if(!keepOwn())return false;
    Object.assign(S,{gphAuto:true,feedMode:'smart',every:30});syncCarbTarget();
    Object.assign(fuel(),{hourOn:false,tomas:null,strategy:strategyFor({...workConfig(),enabled:true,mode:'kj',auto:true,budget:0,reserve:0})});
  },
  /** Toda el agua vuelve al motor. El tamaño y los sitios de los bidones son del material: se quedan. */
  'engine-water':()=>{Object.assign(fuel(),{sweat:'auto',saltSweat:null,mlh:null,naAuto:true,naTarget:null,bottlesMode:'smart',refillWith:'agua',refillPowder:false,drinkMode:'smart',refills:[]});},
  'food-start':c=>{
    S.feeding=true;S.exp.tomas=true;
    if(!fuel().strategy)applyWorkPreference();
    fuel().tomas=c.own?[]:null;if(c.own)fuel().tomasMotor=motorKeep([]);
  },
  /** Varios km escritos a la vez, como en la página Paradas. */
  stations:c=>{
    const ds=officialOnly()?R.parseOfficialKmList(c.text,S.track.distance):R.parseKmList(c.text,S.track.distance);
    if(!ds.length){toast('Escribe los km, por ejemplo «42, 85, 131»',true);return false;}
    return addStops(ds);
  },
  refills:c=>{
    const ds=R.parseKmList(c.text,S.track.distance);
    if(!ds.length){toast('Escribe los km, por ejemplo «42, 85, 131»',true);return false;}
    const undo=manualTry();
    if(!ds.filter(d=>addRefillAt(d)).length){undo();toast('Ahí ya tienes un relleno, una parada o un bidón',true);return false;}
  },
  /** Los mismos campos y límites que «Estrategia nutricional». Tocar un intervalo lo deja en manos del ciclista. */
  work:c=>{
    const now=workConfig(),next={...now};
    if(c.key==='auto')Object.assign(next,{enabled:true,mode:'kj',auto:true});
    else if(c.key==='mode'){
      if(c.value==='off'){next.enabled=false;delete next.auto;}
      else Object.assign(next,{enabled:true,mode:c.value,auto:true});
    }
    else if(c.key==='drinkPortion'){if(+c.value)next.drinkPortion=+c.value;else{delete next.drinkPortion;delete next.drinkDisplay;}}
    else if(c.key==='live')next[c.key]=!!c.value;
    else{
      const [min,max]=R.workRanges[c.key],v=c.value===''?min:Math.round(+c.value);
      if(!Number.isFinite(v))return false;
      next[c.key]=Math.max(min,Math.min(max,v));
      if(!['budget','reserve'].includes(c.key))delete next.auto;
    }
    fuel().strategy=strategyFor(next);
  },
  say:c=>{toast(c.text,true);return false;},
  /** Bidón y geles de esta ruta; Mi perfil no cambia. */
  habits:c=>{setRouteHabits(S.fuel,c.restore?riderGarage().habits:c.next);BKEY=null;WMEMO=null;},
  'work-remember':()=>{toast(store.set(workKey(),workPreference(workConfig()))?'Se usará en tus próximas rutas.':'No se pudo guardar la preferencia.');return false;}
};
/** Todo lo que enseña Nutrición. Las cantidades salen del horario conservador; las horas son las de paso, como en Rutómetro. */
function nutriData(){
  const tl=plannerTimeline(),P=S.track.points,clock=d=>hm(S.start+R.timeAt(P,tl.t,d)),line=stripLine(tl);
  return {...withPlan(()=>nutriPlan(P,clock)),line,mapa:mapaOnce(),review:pvChanged()||'',
    // La copia de antes de crear la estrategia solo vale mientras no se haya cambiado nada más.
    revert:undoOk()&&(SMART_UNDO.what!=='strategy'||SMART_UNDO.applied===strategyUndoStamp())};
}
const bottleMix=b=>[b.hc?int(b.hc)+' g de hidratos':'Solo agua',b.na?int(b.na)+' mg de sodio':''].filter(Boolean).join(' · ');
/** Lo común de la gráfica corrediza: la hora de paso de cada km, las subidas con su nombre y los pueblos. */
function stripLine(tl){
  const P=S.track.points;
  return {T:tl.total,start:S.start,at:d=>R.timeAt(P,tl.t,d),dAt:ms=>R.distAtTime(P,tl.t,ms),
    climbs:shown().map(c=>({no:climbNo(c),name:climbName(c),d0:c.start,d1:c.end,avg:c.avg,color:catColor(c)})),towns:towns().map(t=>({d:t.d,name:t.name}))};
}
/** «Mi hora tipo» con lo que hace falta para editarla. */
/** «Mi hora tipo» tal como está guardada, con los nombres y gramos de la despensa. */
function hourMine(foods=pantry()){
  const h=hourPat(),byId=foodsById(),mins=h.slots.map(s=>s.min),on=it=>byId[it.id]?.on,g=s=>s.items.reduce((n,it)=>n+(on(it)?byId[it.id].hc||0:0)*it.n,0);
  const gap=mins.length>1?Math.min(...mins.map((m,i)=>(mins[(i+1)%mins.length]-m+60)%60||60)):60;
  return {terrain:h.terrain,hc:h.slots.reduce((n,s)=>n+g(s),0),close:gap<5,used:h.slots.some(s=>s.items.some(on)),
    slots:h.slots.map(s=>({min:s.min,hc:g(s),items:s.items.map(it=>({id:it.id,n:it.n,name:byId[it.id]?.name||'Alimento borrado',on:!!on(it)}))})),
    foods:foods.filter(f=>f.kind!=='bebida'&&f.on).map(f=>({id:f.id,name:f.name}))};
}
const hourView=(tomas,drink,T,target)=>{const h=hourMine(routePantry());return {...h,drink:drink.hcAt(T)/(T/3600000),manual:!!fuel().tomas,short:h.used&&!fuel().tomas&&!tomas.length&&target>0};};
/** Un alimento de la despensa como lo pintan sus filas. `base`: el de fábrica. */
function foodView(f,base){
  const own=!!base&&['name','hc','na','caf','ml'].some(k=>base[k]!==f[k]);
  return {id:f.id,name:f.name,kind:f.kind,hc:f.hc||0,na:f.na||0,caf:f.caf||0,ml:f.ml||0,on:!!f.on,mine:f.id.startsWith('mio-'),own,factory:own?base:null};
}
const habitProducts=()=>pantry().filter(p=>(p.kind==='gel'||p.kind==='solido')&&p.hc>0);
/** Bidón y geles de esta ruta. */
function habitsView(){
  const F=fuel(),h=F.habits||{ml:600,bottleHc:null,gels:[]},manual=F.bottlesMode==='manual';
  return {...h,ml:F.bottleSize||h.ml,manual,restore:!!riderGarage().habits&&!manual,products:habitProducts(),
    pinned:F.tomas?'las tomas manuales':F.hourOn?'tu hora tipo':F.onlyStock?'las existencias marcadas':''};
}
/** Fuentes y servicios guardados cerca de la ruta, con lo que el plan hace en cada uno. */
function placesView(fills,sts,cut){
  const day=ms=>new Date(ms).toLocaleDateString('es-ES'),town=d=>towns().filter(t=>Math.abs(t.d-d)<=1000).sort((a,b)=>Math.abs(a.d-d)-Math.abs(b.d-d))[0]?.name||'',by=new Map(fountains().map(f=>[String(f.id),f]));
  for(const w of S.wps.filter(w=>w.poi?.category==='water')){const f=poiData('water',w.poi.id);if(f)by.set(String(f.id),f);}
  const water=[...by.values()].filter(f=>Number.isFinite(f.d)&&f.d>=0&&f.d<=S.track.distance).sort((a,b)=>a.d-b.d).map(f=>{
    const check=R.waterVerification(sourceChecks()[f.id]);
    return {id:String(f.id),d:f.d,off:f.off||0,lat:f.lat,lon:f.lon,name:f.name||f.kind||'Fuente',status:check.status,when:check.at?day(check.at):'',avoid:avoided(f.d),saved:!!savedPoi('water',f.id),
      town:esc(town(f.d)),refill:fills.findIndex(r=>Math.abs(r.d-f.d)<=300),station:sts.some(s=>s.water&&Math.abs(s.d-f.d)<50),late:cut!=null&&f.d>=cut};
  });
  const seen=new Set(services().map(v=>String(v.id))),own=S.wps.filter(w=>w.poi?.category==='service'&&!seen.has(String(w.poi.id))).map(w=>poiData('service',w.poi.id)).filter(Boolean);
  const list=[...services(),...own].sort((a,b)=>a.d-b.d).map(v=>({id:String(v.id),d:v.d,off:v.off||0,lat:v.lat,lon:v.lon,name:v.name||'Servicio',kind:v.kind,type:R.SERVICE_KINDS[v.kind]||'Servicio',hours:v.hours||'',saved:!!savedPoi('service',v.id)}));
  return {sources:{at:S.fountains?day(S.fountains.at):'',loading:!!S.fLoading,error:S.fErr||'',progress:'',list:water},
    services:{at:S.services?day(S.services.at):'',loading:!!S.svLoading,error:S.svErr||'',progress:S.svProg||'',list,kinds:Object.entries(R.SERVICE_KINDS).map(([k,t])=>[k,t,list.filter(v=>v.kind===k).length]).filter(([,,n])=>n)}};
}
function nutriPlan(P,clock){
  const F=fuel(),T=S.tl.total,total=S.track.distance,hrs=T/3600000,official=officialOnly(),feed=S.feeding&&!official,byId=foodsById();
  const dist=ms=>ms>=T?total:R.distAtTime(P,S.tl.t,ms),tomas=feed?feeding():[],drink=drinkObj(),gph=official?officialGph():S.gph;
  const tot=R.fuelTotals(tomas,byId,T,{gph,drink:feed?drink:null}),target=gph*hrs,sts=stations(),work=routeWork();
  const on=feed||official,fills=on?refillsNow():[],picks=on?picksNow():[],status=waterAssessment();
  // Agua: tramos con y sin, y lo que queda en cada punto entre un relleno y el siguiente.
  const dryMs=on?R.bottleSpans(drink,T).filter(s=>s.dry):[],dry=dryMs.map(s=>({from:dist(s.ms0),to:dist(s.ms1),dry:true}));
  if(on&&!drink.legs.length)dry.push({from:0,to:total,dry:true});
  const spans=[];let x=0;
  for(const s of dry){if(s.from-x>1)spans.push({from:x,to:s.from,dry:false});spans.push(s);x=s.to;}
  if(on&&total-x>1)spans.push({from:x,to:total,dry:false});
  const load=official?officialCapacity():F.bottles.filter(b=>!b.pick).slice(0,F.holders||2).reduce((n,b)=>n+b.ml,0);
  const used=(a,b)=>drink.legs.reduce((n,l)=>n+(l.ms1>l.ms0?l.ml*Math.max(0,Math.min(b,l.ms1)-Math.max(a,l.ms0))/(l.ms1-l.ms0):0),0);
  const supply=[...fills.map(r=>({ms:r.ms})),...stationRefills().map(r=>({ms:r.ms})),...picks.map(r=>({ms:r.ms,ml:r.ml}))].sort((a,b)=>a.ms-b.ms);
  const left=d=>{
    const t=R.timeAt(P,S.tl.t,d);let level=load,from=0;
    for(const e of supply){if(e.ms>t)break;level=Math.max(0,level-used(from,e.ms));level=e.ml?level+e.ml:Math.max(level,load);from=e.ms;}
    return Math.max(0,level-used(from,t));
  };
  const missing=dryMs.reduce((n,s)=>n+effortDemand(drinkEffort(),mlPerHour(),s.ms0,s.ms1),0);
  // El reparto del motor con los mismos ajustes, para comparar con las tomas del ciclista.
  const engine=feed&&F.tomas?withFuel({F:{tomas:null}},()=>feeding()):tomas,same=f=>engine.some(e=>Math.abs(e.d-f.d)<150&&tomaLabel(e)===tomaLabel(f)&&Math.abs(e.grams-f.grams)<1);
  const spentKj=d=>{const kj=workAt(work,d);return Number.isFinite(kj)?int(kj)+' kJ':'';};
  const refillMinutes=new Map(timedRefills().map(w=>[w.d,w.min]));
  const points=[
    ...tomas.map((f,i)=>{
      const caf=f.items.reduce((n,it)=>n+(it.food?.caf||0)*it.n,0),station=f.station===undefined?'':f.station?.name||sts.find(s=>Math.abs(s.d-f.d)<300)?.name||'la parada';
      return {id:'food-'+i,kind:'food',i,d:f.d,grams:f.grams,own:!!F.tomas&&!same(f),station,move:!station,label:f.items.map(it=>(it.n>1?it.n+'× ':'')+(it.food?.name||'Toma')).join(' + ')+' · '+int(f.grams)+' g',
        note:[/kJ/.test(tomaContext(f.d,f.ms,f).text)?'':spentKj(f.d),tomaContext(f.d,f.ms,f).text,caf?int(caf)+' mg de cafeína':''].filter(Boolean).join(' · ')};
    }),
    ...fills.map((r,i)=>{const w=waterPointInfo(r.d);return {id:'water-'+i,kind:'water',i,d:r.d,min:refillMinutes.get(r.d)||0,move:true,own:!r.smart,label:r.font||waterNameAt(r.d)||'Rellenar bidones',note:(w.unavailable?'Marcada sin agua':w.confirmed?'Agua registrada':'Sin confirmar')+' · con '+refillName()};}),
    ...picks.map(b=>({id:'bottle-'+b.k,kind:'bottle',i:b.k,d:b.d,ml:b.ml,move:true,label:'Coger bidón de '+b.ml+' ml',note:[b.name,bottleMix(b)].filter(Boolean).join(' · ')})),
    ...sts.map(s=>{
      const given=tomas.filter(f=>f.station!==undefined&&Math.abs(f.d-s.d)<300).reduce((n,f)=>n+f.grams,0),poi=!!S.wps[s.i].poi;
      return {id:'stop-'+s.i,kind:'stop',d:s.d,move:!poi,label:s.name||(official?'Avituallamiento oficial':'Parada'),
        note:[s.stop?s.stop+' min':'Sin parar',s.water?'agua':'',official?'':FOOD_AT.find(([v])=>v===s.food)[1].toLowerCase(),given?int(given)+' g':''].filter(Boolean).join(' · '),
        stop:{i:s.i,d:s.d,min:s.stop,water:s.water,food:s.food,foods:FOOD_AT,move:!poi,exact:official,bring:!official&&s.food==='trae'?bringEditor(s):''}};
    }),
    ...(official?[]:S.wps.map((w,i)=>({w,i})).filter(({w})=>w.stop>0&&w.type!=='oficial'&&w.d<=total).map(({w,i})=>({id:'stop-'+i,kind:'stop',d:w.d,label:w.name||'Parada',note:w.stop+' min'+(w.water?' · agua':''),stop:{plain:true,i,d:w.d,min:w.stop}}))),
    ...dry.map((s,i)=>({id:'dry-'+i,kind:'dry',d:s.from,end:s.to,label:'Te quedas sin agua',note:'Hasta '+(s.to>=total-1?'la meta':'el km '+km(s.to))+(official?'':' · faltan '+int(Math.ceil(effortDemand(drinkEffort(),mlPerHour(),R.timeAt(P,S.tl.t,s.from),R.timeAt(P,S.tl.t,s.to))/10)*10)+' ml'),
      fix:official?0:Math.max(500,Math.min(s.from-300,suggestWaterKm()))}))
  ].sort((a,b)=>a.d-b.d);
  const hours=(official?[]:tot.hours).map(h=>({...h,from:dist(h.h*3600000),to:dist(Math.min(T,(h.h+1)*3600000))}));
  const cap=official?officialCapacity():0,legs=official?R.officialLegs(P,planTime(),planTotal(),sts,mlPerHour(),gph):[];
  if(official)legs.forEach((l,i)=>hours.push({h:i,from:l.fromD,to:l.toD,food:0,drink:0,hc:0,target:l.hc,low:false}));

  // Lo que propone el motor y lo que ha decidido el ciclista.
  const trail=trailFuel(S.load?.movingMs),sg=R.carbSuggest(S.pace,S.load,trail),label=sg?R.INTENTS[sg.intent].short:'',short={z2:'Z2',tempo:'Tempo',sweet:'Carrera'};
  const bands=['z2','tempo','sweet'].map(k=>{const b=R.carbSuggest({...S.pace,intent:k},S.load,trail);return {lo:b.lo,hi:b.hi,label:R.INTENTS[k].short,short:short[k],mine:!!sg&&(sg.intent===k||k==='sweet'&&sg.intent==='race')};});
  const carb={value:S.gph,proposal:sg?.mid??null,lo:sg?.lo,hi:sg?.hi,label,hours:hrs,bands,own:!S.gphAuto&&!!sg&&S.gph!==sg.mid,
    note:[S.load?int(S.load.kJ)+' kJ previstos.':'',sg?.lift?'Incluye +'+sg.lift+' g/h por salida larga fuera de asfalto.':'',trail?'Manejar la bici en '+int(trail.share*total/1000)+' km sin asfalto gasta unas '+int(R.MTB_FUEL.kcal*S.pace.rider*trail.share*total/1000)+' kcal que los vatios no miden'+(S.tl.surface?.coverage<.5?', con el firme sin confirmar':'')+'.':'',
      S.load?.movingMs<3600000?'En salidas de menos de una hora el plan apenas pone tomas.':'',sg&&!S.pace.ok?.ftp&&S.pace.intent!=='custom'?'FTP sin confirmar.':''].filter(Boolean).join(' ')};
  const temp=meanTemp(),fr=R.fluidRange(temp,fluidSweat()),nr=temp!==null?R.sodiumRange(temp,sweatKind(),T/60000,fluidSweat()):null;
  const fluid={value:Math.round(mlPerHour()),proposal:fr?.mid??500,range:fr?[fr.lo,fr.hi]:null,own:!!F.mlh};
  const picked=sweatChoice(),sweatOwn=picked!=='auto'&&(!!picked||sweatHabit()!==sweatMotor()),saltOwn=!!F.saltSweat&&F.saltSweat!==saltHabit();
  const na={value:naTargetNow(),proposal:nr&&!nr.skip?nr.mid:null,range:nr&&!nr.skip?[nr.lo,nr.hi]:null,skip:!!nr?.skip,own:!F.naAuto,parts:{drink:tot.naDrink,food:tot.naFood,salts:tot.naSalts}};
  const mix=list=>{const b=list.filter(b=>!b.pick);return b.length?b.length+' × '+b[0].ml+' ml'+(b[0].hc?' con '+int(b[0].hc)+' g':''):'ninguno';};
  const manualBottles=F.bottlesMode==='manual',places=[['start','Al salir'],...sts.map(s=>['st:'+Math.round(s.d),'Lo cojo en '+s.name+' (km '+km(s.d)+')']),['km','Lo cojo en otro km']];
  const startN=F.bottles.filter(b=>!b.pick).length,sizes0=[...new Set(F.bottles.filter(b=>!b.pick).map(b=>b.ml))];
  const bottles={own:manualBottles,short:!startN?'sin bidones':sizes0.length===1?startN+' × '+sizes0[0]+' ml':startN+' bidones',proposal:manualBottles&&feed?withFuel({F:{bottlesMode:'smart'}},()=>{syncBottlesPlan();return mix(fuel().bottles);}):'',
    size:F.bottleSize||600,sizes:[...new Set([500,600,750,950,F.bottleSize||600])].sort((a,b)=>a-b),holders:F.holders||2,load,mode:drinkMode(),refillCount:supply.filter(e=>!e.ml).length,suggest:drink.over>0&&!official?suggestWaterKm():0,
    refill:F.refillWith,refillOwn:F.refillWith!=='agua',refills:[['agua','Solo agua'],['igual','Lo mismo que al salir'],...routePantry().filter(f=>f.kind==='bebida'&&f.id!=='agua').map(f=>[f.id,f.name])],
    list:F.bottles.map((b,i)=>{const at=b.pick&&sts.find(s=>Math.abs(s.d-b.pick.d)<300);return {i,ml:b.ml,hc:b.hc,na:b.na,auto:b.auto!==false,sizes:[...new Set([500,600,750,950,b.ml])].sort((x,y)=>x-y),places,
      where:!b.pick?'start':at?'st:'+Math.round(at.d):'km',km:b.pick&&!at?b.pick.d:null,start:!b.pick,mix:bottleMix(b),
      place:!b.pick?'Lo llevas al salir':b.pick.d>=total?'Lo recogerías después de la meta: no cuenta':'Lo recoges en el km '+km(b.pick.d)+(startN>=(F.holders||2)?': en la bici caben '+(F.holders||2):'')};})};
  const sachet=powderSachets();bottles.sachets=sachet?sachet.n+(sachet.n===1?' sobre':' sobres')+' de '+int(sachet.hc)+' g para '+sachet.refills+(sachet.refills===1?' relleno':' rellenos'):'';
  const c=workConfig(),plan=feed?foodSchedule():null,modeText={kj:'por kJ',time:'por tiempo',adaptive:'adaptativa'}[c.mode],smartWork=c.enabled&&c.auto&&c.mode==='kj';
  const spread={mode:S.feedMode,every:S.every,hour:!!F.hourOn,own:S.feedMode!=='smart'||!!F.hourOn};
  const workView={...c,auto:!!c.auto,own:!smartWork,text:spread.hour?'tu hora tipo':!c.enabled?(spread.mode==='smart'?'reparto inteligente':'cada '+S.every+' min'):modeText+', '+(c.mode==='time'?'cada '+c.everyMin+' min':'cada '+int(c.everyKj)+' kJ'),
    portion:c.drinkPortion||0,total:work?.total,climb:!!S.climbs.length,schedules:feed&&S.feeding?mealSchedules(c,withPlan(feedingPlan)):[],proposal:''};
  if(feed&&!smartWork){const p=withFuel({F:{tomas:null}},()=>autoWork({...firstChoice()}));workView.proposal='por kJ, cada '+int(p.everyKj)+' kJ';}
  const own={food:[carb.own&&'hidratos',spread.own&&'reparto',feed&&workView.own&&'avisos de comida',c.budget>0&&'objetivo de trabajo',c.reserve>0&&'reserva final'].filter(Boolean),
    water:[picked&&sweatOwn&&'sudoración',saltOwn&&'sal en el sudor',fluid.own&&'bebida',na.own&&'sodio',bottles.own&&'bidones',bottles.refillOwn&&'contenido de los rellenos',bottles.mode==='manual'&&'rellenos'].filter(Boolean)};

  // Llevar: las mismas líneas, marcas y bolsillos que el Inventario y el Brífing.
  let pack=null;
  if(feed){
    const inv=invData(),rows=invRows(inv),st=inventoryState(rows),t=inv.totals,bd=R.inventoryBreakdown(t),count={};
    for(const f of tomas)for(const it of f.items)count[it.id]=(count[it.id]||0)+it.n;
    const zone=(k,title,note)=>({title,note,rows:rows.filter(r=>r.zone===k).map(r=>({id:r.id,html:r.text,done:!!st.done[r.id]}))});
    const units=z=>rows.filter(z).reduce((n,r)=>n+(r.n||1),0),bottled=units(r=>r.zone==='bici'),eaten=units(r=>r.id.startsWith('p-'));
    pack={hc:t.hc,objective:t.objective,text:(([name,value,note])=>name==='Suficiente'?name+': '+value:name+' '+value+': '+note)(inventoryGap(t,bd)),list:[eaten&&eaten+' para comer',bottled&&bottled+(bottled===1?' bidón':' bidones')].filter(Boolean).join(' y '),warn:inv.warn||'',progress:briefingProgress(rows,st.done).text,pockets:!!inv.byPocket,
      zones:[zone('bici','En la bici',bottled+(bottled===1?' bidón · ':' bidones · ')+int(t.bikeLoaded)+' g'),...inv.pockets.map(pk=>zone(pk.key,pk.label.split(' · ')[0],pk.label.split(' · ')[1]||units(r=>r.zone===pk.key)+' para comer')),zone('recarga','Para rellenar','Sobres'),zone('coger','Recoges en ruta','')]};
  }
  // Despensa: también sin plan creado. Los geles y barritas habituales de la ruta sustituyen a los de su tipo.
  let larder=null;
  if(!officialOnly()){
    const count={},use=routePantry(),ids=new Set(use.map(f=>f.id));
    if(feed)for(const f of tomas)for(const it of f.items)count[it.id]=(count[it.id]||0)+it.n;
    const one=(f,habit)=>({...foodView(f,R.FOODS_DEFAULT.find(x=>x.id===f.id)),habit,muted:!habit&&f.kind!=='bebida'&&!ids.has(f.id),use:count[f.id]||0,stock:+F.stock?.[f.id]||0});
    larder={only:!!F.onlyStock,habits:habitsSummary(F),mix:habitsView(),foods:[...use.filter(f=>f.id.startsWith('habit-')&&f.on).map(f=>one(f,true)),...pantry().map(f=>one(f,false))]};
  }
  // Solo con la bebida: más g/h que el objetivo mientras duran los bidones.
  const mixed=F.bottles.filter(b=>!(b.pick&&b.pick.d>=total)).reduce((n,b)=>n+b.hc,0),drinkRate=drink.capacity>0?mixed*mlPerHour()/drink.capacity:0;
  const why={food:[],water:[]},how=[];
  if(feed){
    const smart=S.feedMode==='smart',every=smart&&S.fuelCad||S.every;
    how.push('La primera toma a los 25 minutos y después cada '+every+(smart&&every!==S.every?', ajustado a lo que llevas para repartir unidades enteras':'')+'.'+(smart?' Cada toma va donde mejor sienta: en llano o en una bajada suave, y de 5 a 30 minutos antes de un puerto largo. Se mueve hasta unos 20 minutos para no caer en una bajada rápida ni en una rampa dura.':''),
      'Cada toma lleva hasta dos alimentos distintos de tu despensa, y hasta cuatro unidades, para llegar a '+S.gph+' g/h contando lo que bebes. Lo que falte o sobre pasa a la siguiente.',
      'Sólidos en los primeros dos tercios y en llano; geles en las subidas y al final; cafeína a partir de la mitad, como mucho '+int(cafMax())+' mg. No repite el mismo alimento dos tomas seguidas.',
      'Las pastillas de sales se reparten para llegar a tu objetivo de sodio. Sin objetivo, una cada hora con calor y cada hora y media si no.',
      'Los hidratos de bidones y recargas son los que te da tiempo a beber a tu ritmo.',
      ...(c.enabled?['Este reparto decide las cantidades y lo que llevas. Los avisos de comida cambian cuándo te lo recuerda el Garmin, no cuánto comes.']:[]),
      'Son valores orientativos: ajústalos a lo que toleras entrenando.');
    const dh=drink.hcAt(T)/hrs,all=tot.hc/hrs;
    why.food.push('Hidratos: '+(carb.own?'has puesto '+S.gph+' g/h y el motor propone '+sg.mid:'objetivo de '+S.gph+' g/h')+'. El plan da '+int(all)+' g/h: '+int(all-dh)+' de comida y '+int(dh)+' de bebida.');
    if(tomas.length)why.food.push('Tomas: '+tomas.length+', del km '+km(tomas[0].d)+' al km '+km(tomas.at(-1).d)+', '+(F.tomas?'editadas por ti':workView.text)+(plan?.tomas.some(f=>f.moved)?'. Algunas se mueven para no caer en una rampa o una bajada':'')+'.');
    why.water.push('Agua: '+nf1.format(drink.need/1000)+' l a '+int(mlPerHour())+' ml/h'+(fluid.own?' (los tuyos)':temp!==null?', con '+int(temp)+' °C de media y sudoración '+WATER_SWEAT[fluidSweat()].toLowerCase():', sin previsión de temperatura')+'. Sales con '+mix(F.bottles)+(bottles.refillCount?' y rellenas '+bottles.refillCount+(bottles.refillCount===1?' vez.':' veces.'):', sin rellenos.'));
    if(!F.tomas){const on=routePantry().filter(f=>f.on&&f.kind!=='bebida').map(f=>f.name);why.food.push(on.length?'Montado solo con lo que llevas: '+on.join(', ')+(mixed?' y '+int(mixed)+' g en los bidones':'')+'.':'No has marcado ningún alimento: solo cuenta '+(mixed?'los '+int(mixed)+' g de los bidones':'la bebida')+'.');}
    if(TAC_AT[S.id])why.food.push('Estrategia creada a las '+hm(TAC_AT[S.id])+'.');
    if(!manualBottles&&BWHY)why.water.push('Un bidón de '+BWHY.ml+' ml dura '+durShort(BWHY.durMin*60000)+' a ese ritmo.');
    if(climateAutoMode()){const w=waterProfileNow();if(w)why.water.push('Con la previsión por tramos necesitas unos '+nf1.format(w.need/1000)+' l.');}
    why.water.push('Sodio: '+int(tot.na)+' mg en total, '+int(tot.na/hrs)+' mg/h.');
    if(climateAutoMode()&&!waterProfileNow())why.water.push('Previsión incompleta: el agua y los rellenos son provisionales.');
    for(const l of [why.food,why.water])l.push('Las cantidades usan el horario '+(S.exp?.engine?'de '+engineName():'conservador')+', '+durShort(T)+'. Las horas son las de paso previstas.');
  }
  const stale=F.tomas?[...new Set(F.tomas.flatMap(t=>t.items).filter(it=>it.id!==R.AVIT_FOOD.id&&it.id!=='gen'&&!byId[String(it.id).split('@')[0]]?.on).map(it=>it.food?.name||'un alimento'))].join(', '):'';
  return {name:S.name,points:P,hasEle:S.track.hasEle,pathKey:S.sources?.surface===false?null:surfKey(),feeding:S.feeding,official,manual:!!F.tomas,clock,gph,target,hc:tot.hc,pct:Math.round(100*tot.hc/(target||1)),foodHc:tomas.reduce((n,f)=>n+f.grams,0),
    caf:tot.caf,cafMax:cafMax(),naH:tot.na/hrs,naTotal:tot.na,hours,points2:points,engine:{n:engine.length,hc:engine.reduce((n,f)=>n+f.grams,0)},
    meals:tomas.map((f,i)=>({i,time:clock(f.d),items:f.items.map(it=>({id:it.id,name:it.food?.name||'Toma',hc:it.food?.hc||0,n:it.n,editable:!!it.food&&it.food.kind!=='bebida'&&it.id!==R.AVIT_FOOD.id&&f.station===undefined}))})),
    foods:routePantry().filter(f=>f.kind!=='bebida').map(f=>({id:f.id,name:f.name,hc:f.hc})),
    water:{need:drink.need,over:drink.over>0?drink.over:0,state:status.state,text:waterStatusText(status),spans,dry,missing:Math.ceil(missing/10)*10,left,html:feed&&fills.length+stationRefills().length?failureHtml():'',
      ack:F.waterAck===waterAckKey(status),short:feed&&drinkMode()==='smart'?[...new Set(smartWaterNow().warnings.map(w=>w.kind))]:[],points:[...new Map(status.points.filter(p=>p.key).map(p=>[p.key,p])).values()].map(p=>({d:p.d,confirmed:!!p.confirmed,local:!!p.local})),
      bottles:on?R.bottleSpans(drink,T).map(s=>({from:dist(s.ms0),to:dist(s.ms1),dry:s.dry,ml:s.dry?0:s.ends==='vacío'?s.ml:Math.max(10,Math.round(s.used/10)*10),time:durShort(s.ms1-s.ms0)})):[],
      legs:feed?waterLegs(drink,dist):[]},
    ...placesView(fills,sts,dry[0]?.from),drinkHc:feed?drink.hcAt(T):0,hour:feed?hourView(tomas,drink,T,target):null,
    reminders:feed?drinkRemindersFor(mealTimeline()).map(q=>({d:q.d,label:q.label,portion:q.portion})):[],
    legs:legs.map((l,i)=>({from:l.fromD,to:l.toD,ml:l.ml,hc:l.hc,over:l.ml>cap,until:l.waterUntilD!==l.toD?l.waterUntilD:null,name:(i?l.fromName:'Salida')+' → '+l.toName})),capacity:cap,
    carb,how,drinkOver:feed&&drinkRate>S.gph*1.05?drinkRate:0,fluid,na,sweat:{level:fluidSweat(),levels:Object.entries(WATER_SWEAT),salt:sweatKind(),own:sweatOwn,proposal:WATER_SWEAT[sweatMotor()],why:sweatWhy(),saltOwn,saltProposal:SALTS[saltHabit()]},spread,bottles,work:workView,own,pack,pantry:larder,why,stale,feedOnMap:S.feedOnMap,
    pace:(R.INTENTS[S.pace.intent]||R.INTENTS.custom).label,weather:temp!==null?'Según '+nf1.format(temp)+' °C de media y tu sudoración.':S.wxLoading?'Cargando la previsión…':'Sin previsión de temperatura.'};
}
/** Agua que hace falta hasta cada punto de abastecimiento, con el horario del plan. */
function waterLegs(drink,dist){
  const size=fuel().bottles.find(b=>!b.pick)?.ml||fuel().bottleSize||600,profile=climateAutoMode()?waterProfileNow():null,events=[...usedWaterNow(),...picksNow().map(p=>({...p,name:p.name||'Recogida de bidón'}))];
  return R.waterLegRequirements(S.tl.total,mlPerHour(),events,drink,size,drinkEffort()).map(l=>({from:dist(l.from),to:l.d??dist(l.ms),name:l.name||'Meta',need:l.needMl,bottles:l.bottles,size,missing:l.missingMl,climate:profileIntervalDemand(profile,l.from,l.ms)}));
}
/** Añade paradas con relleno en esos km. Las de Avituallamiento y las escritas en Paradas siguen la misma regla. */
function addStops(ds){
  ds=ds.filter(d=>!S.wps.some(w=>w.type==='oficial'&&(!officialOnly()||!w.poi)&&Math.abs(w.d-d)<(officialOnly()?1:300)));
  if(!ds.length){toast('Ahí ya tienes una parada',true);return false;}
  const n0=S.wps.filter(w=>w.type==='oficial').length,stop=S.pace.stopMin||0;
  holdMeals();
  S.wps.push(...ds.map((d,k)=>({d,type:'oficial',name:`Parada ${n0+k+1}`,water:true,food:'no',...(stop>0?{stop}:{})})));
  S.wps.sort((a,b)=>a.d-b.d);
}
/** Una ventana que se está cerrando tarda un instante en quitarse: la siguiente espera a que termine. */
function afterClose(open){
  const old=document.querySelector('#race-mobile:not([open])');if(!old)return false;
  old.addEventListener('close',()=>setTimeout(open),{once:true});return true;
}
/** Sitio de cada apartado de Nutrición y de Avituallamiento en su ventana. */
const NUTRI_AT=Object.fromEntries(Object.entries({'sec-avit':'nutri','f-tomas':'nutri','f-totales':'nutri','f-plan':'nutri','f-hidratos':'nutri:carbs','f-reparto':'nutri:reparto','f-hora':'nutri:hora','f-despensa':'nutri:despensa','f-lista':'nutri:llevar','f-trabajo':'nutri:trabajo','f-avisos':'nutri:avisos',
  'f-paradas':'agua','f-bidones':'agua:bidones','f-agua':'agua:fuentes','f-serv':'agua:services'}).map(([id,at])=>[id,{face:at.split(':')[0],go:at.split(':')[1]}]));

// ---------- Tus cambios (cambios.js) ----------
/** Lo que ha decidido el ciclista en esta ruta y lo que propone el motor, por apartados. `run` lo devuelve al motor. */
function cambiosView(){
  if(!S.track||!S.tl||S.stage!=='plan')return null;
  const w=watts(),base=paceBase(),pace=[],P=S.track.points;
  const names=[['flat','Llano'],['climb','Subida'],['down','Bajada']];
  if(S.pace.intent==='custom')for(const [zone,name] of names){
    const plan=Math.round(S.pace.ftp*R.intentShares(S.pace,base)[zone]);
    if(w[zone]!==plan)pace.push({name:'Vatios en '+name.toLowerCase(),mine:w[zone]+' W',motor:plan+' W, para '+R.INTENTS[base].short,to:'vatios',run:()=>RITMO_OPS.watts({zone,w:plan})});
  }
  S.climbs.forEach((c,i)=>{
    const o=ownPower(c);if(!o)return;
    pace.push({name:climbName(c)||'Subida '+(i+1),mine:Math.round(o.k?R.zoneWatts(S.pace,o.k):o.w)+' W'+(o.k?', '+R.INTENTS[o.k].short:'')+' · km '+km(c.start),motor:w.climb+' W, como el resto de subidas',to:'go:ritmo:climb:'+Math.round(c.start),run:()=>!!climbOwn({i})});
  });
  if(S.pace.drift?.on)pace.push({name:'Fatiga',mine:'−'+S.pace.drift.pct+' % desde el km '+S.pace.drift.afterKm+' o '+S.pace.drift.afterH+' h',motor:'Sin bajar los vatios',to:'fatiga',run:()=>{S.pace.drift={...S.pace.drift,on:false};}});
  const groups=[{name:'Ritmo',rows:pace}];
  if(S.feeding&&!officialOnly())groups.push(...withPlan(()=>supplyChanges(P)));
  const stops=S.wps.map((p,i)=>({p,i})).filter(({p})=>p.type==='oficial'||p.stop>0||p.poi),marks=S.wps.length-stops.length,named=S.climbs.filter(c=>R.manualName(S.cnames,P,c)).length;
  const places=stops.map(({p})=>({name:p.name||'Parada',mine:'km '+km(p.d)+' · '+(p.stop?p.stop+' min':'sin parar')+(p.water?' · agua':''),motor:'No pone paradas',to:'go:agua:stop:'+Math.round(p.d)}));
  if(marks)places.push({name:'Puntos del recorrido',mine:marks===1?'1 punto':marks+' puntos',motor:'No pone puntos',to:'puntos'});
  if(named)places.push({name:'Nombres de subidas',mine:named===1?'1 nombre tuyo':named+' nombres tuyos',motor:'El del mapa, si lo tiene',to:'climbs'});
  groups.push({name:'Paradas y puntos',rows:places});
  return {engine:engineName(),groups,log:historyHtml(S.history||[],S.track.distance)};
}
// Lo que proponía el motor justo antes del primer cambio a mano. Compararse con su propuesta de ahora no sirve: un relleno o un
// ritmo nuevos recolocan sus tomas, y parecerían cambios del ciclista. Vale solo para el mismo recorrido y sentido.
const motorKey=()=>Math.round(S.track.distance)+(S.reversed?'r':'');
const motorKeep=list=>({key:motorKey(),list:planCopy(list)});
const motorStart=m=>m?.key===motorKey()&&Array.isArray(m.list)&&m.list.every(x=>Number.isFinite(x?.ms)&&(x.items===undefined||Array.isArray(x.items)))?m.list:null;
/** Comida y agua: los ajustes propios y, punto a punto, las tomas y los rellenos que cambian. */
function supplyChanges(P){
  const F=fuel(),D=nutriPlan(P,()=>''),food=[],water=[],at=f=>({d:f.d,label:tomaLabel(f),raw:f});
  if(D.carb.own)food.push({name:'Hidratos por hora',mine:D.carb.value+' g/h',motor:D.carb.proposal+' g/h',to:'f-hidratos',run:()=>NUTRI_OPS['gph-auto']()});
  if(D.spread.own)food.push({name:'Reparto de las tomas',mine:D.spread.hour?'Tu hora tipo':'Cada '+D.spread.every+' min',motor:'Reparto inteligente',to:'f-reparto',run:()=>NUTRI_OPS.spread({value:'smart'})});
  if(D.work.own&&!D.spread.hour)food.push({name:'Avisos de comida',mine:D.work.text,motor:D.work.proposal||'por kJ',to:'f-trabajo',run:()=>NUTRI_OPS.work({key:'auto'})});
  for(const [key,name] of [['budget','Objetivo de trabajo'],['reserve','Reserva final']])if(D.work[key]>0)food.push({name,mine:int(D.work[key])+' kJ',motor:'Sin fijar',to:'f-trabajo',run:()=>NUTRI_OPS.work({key,value:0})});
  if(F.tomas){
    const mine=feeding().map(at),start=motorStart(F.tomasMotor),grams=list=>int(list.reduce((n,x)=>n+x.raw.grams,0))+' g';
    const where=x=>x.label+' · km '+km(x.d),put=fn=>()=>{const list=own();fn(list);list.sort((a,b)=>a.ms-b.ms);};
    if(start){
      const motor=withFuel({F:{tomas:start}},()=>feeding()).map(at);
      for(const {kind,mine:a,motor:b} of diffPoints(mine,motor))food.push({
        name:{added:'Toma añadida',missing:'Toma quitada',moved:'Toma movida',changed:'Toma cambiada'}[kind],mine:a?where(a):'La has quitado',motor:b?where(b):'No la ponía',
        to:a?'go:nutri:food:'+Math.round(a.d):'f-tomas',back:kind==='added'?'Quitar':kind==='missing'?'Recuperar':'',
        run:put(list=>{if(a)list.splice(a.i,1);if(b)list.push(planCopy(start[b.i]));})});
    }else{
      // Planes de antes de guardar la propuesta de partida: no se sabe qué toma cambió, así que se comparan los totales.
      const motor=withFuel({F:{tomas:null}},()=>feeding()).map(at);
      food.push({name:'Tomas puestas a mano',mine:mine.length+' tomas, '+grams(mine),motor:motor.length+' tomas, '+grams(motor),to:'f-tomas',run:()=>{fuel().tomas=null;}});
    }
  }
  if(D.sweat.own&&sweatChoice())water.push({name:'Sudoración en esta ruta',mine:WATER_SWEAT[D.sweat.level],motor:D.sweat.proposal,to:'f-agua',run:()=>{fuel().sweat='auto';}});
  if(D.sweat.saltOwn)water.push({name:'Sal en el sudor',mine:SALTS[D.sweat.salt],motor:D.sweat.saltProposal+', la habitual',to:'f-agua',run:()=>{fuel().saltSweat=null;}});
  if(D.fluid.own)water.push({name:'Bebida por hora',mine:int(D.fluid.value)+' ml/h',motor:int(D.fluid.proposal)+' ml/h',to:'f-agua',run:()=>{fuel().mlh=null;}});
  if(D.na.own&&D.na.proposal!=null)water.push({name:'Sodio por litro',mine:int(D.na.value)+' mg/l',motor:int(D.na.proposal)+' mg/l',to:'f-agua',run:()=>{Object.assign(fuel(),{naAuto:true,naTarget:null});}});
  if(D.bottles.own)water.push({name:'Bidones',mine:D.bottles.short+(F.bottles.some(b=>b.pick)?' y '+F.bottles.filter(b=>b.pick).length+' en ruta':''),motor:D.bottles.proposal||'Los elige él',to:'f-bidones',run:()=>{fuel().bottlesMode='smart';}});
  if(D.bottles.refillOwn)water.push({name:'Contenido de los rellenos',mine:refillName(),motor:'Solo agua',to:'f-bidones',run:()=>{Object.assign(fuel(),{refillWith:'agua',refillPowder:false});}});
  if(D.bottles.mode==='manual'){
    const spot=r=>({d:r.d,label:'Relleno',raw:r}),mine=refillsNow().map(spot),start=motorStart(F.rellenosMotor),place=x=>[x.raw.font||waterNameAt(x.d),'km '+km(x.d)].filter(Boolean).join(' · ');
    if(start)for(const {kind,mine:a,motor:b} of diffPoints(mine,start.map(spot)))water.push({name:{added:'Relleno añadido',missing:'Relleno quitado',moved:'Relleno movido'}[kind],mine:a?place(a):'Lo has quitado',motor:b?place(b):'No lo ponía',
      to:a?'go:agua:water:'+Math.round(a.d):'f-agua',back:kind==='added'?'Quitar':kind==='missing'?'Recuperar':'',
      run:()=>{const list=fuel().refills;if(a)list.splice(a.raw.manualIndex,1);if(b)list.push(planCopy(b.raw));list.sort((x,y)=>(x.d??0)-(y.d??0));}});
    else water.push({name:'Rellenos puestos a mano',mine:mine.length+' en ruta',motor:withFuel({F:{drinkMode:'smart',refills:[]}},()=>refillsNow()).length+' en ruta',to:'f-agua',run:()=>{Object.assign(fuel(),{drinkMode:'smart',refills:[]});}});
  }
  return [{name:'Comida',rows:food},{name:'Agua',rows:water}];
}

// ---------- Bicicleta y ritmo (ritmo.js) ----------
/** Repite el plan entero con otro ritmo en una copia: el del ciclista no se toca, ni se guarda ni se pide nada a la red. */
function withPace(change,fn){
  const keep=S,caches=[WMEMO,BKEY,BWHY,TMEMO,precisionMemo,PACE_BASE];
  try{
    S={...keep,evaluating:true,pace:planCopy(keep.pace),exp:{...keep.exp},fuel:planCopy(keep.fuel||FUEL_DEF()),open:{...keep.open}};
    WMEMO=null;BKEY=null;BWHY=null;TMEMO=null;
    change();retime();settleRefills();
    return fn();
  }finally{S=keep;[WMEMO,BKEY,BWHY,TMEMO,precisionMemo,PACE_BASE]=caches;}
}
const RITMO_OPS={
  intent:c=>paceIntent(c.value),
  profile:c=>paceProfile(c.value),
  value:c=>paceValue(c.key,c.value),
  climb:c=>!!climbOwn(c),
  /** Vatios de llano, subida o bajada. Si los tres vuelven a ser los del motor, el ritmo vuelve a ser el suyo. */
  watts:c=>{
    const key={flat:'pFlat',climb:'pClimb',down:'pDown'}[c.zone],base=paceBase(),sure=R.paceOk(S.pace.ok).ftp;
    if(!key||!Number.isFinite(c.w))return false;
    paceIntent('custom');paceValue(key,Math.round(c.w));
    // Los otros dos salían del FTP: si estaba confirmado, ellos también.
    if(sure)Object.assign(S.pace.ok,{pFlat:true,pClimb:true});
    const w=watts(),I=R.INTENTS[base];
    if(['flat','climb','down'].every(z=>w[z]===Math.round(S.pace.ftp*I[z])))paceIntent(base);
  },
  /** Todo vuelve al motor. El FTP, los pesos y la bici son tuyos: se quedan. */
  engine:()=>{paceIntent(paceBase());const {climbs,...pace}=S.pace;S.pace={...pace,drift:{...pace.drift,on:false}};},
  confirm:c=>{
    const keys={ftp:['ftp'],watts:['pFlat','pClimb'],kg:['rider','bike'],profile:['profile']}[c.what];if(!keys)return false;
    S.pace.ok={...R.paceOk(S.pace.ok),...Object.fromEntries(keys.map(k=>[k,true]))};
  },
  gear:c=>{
    const options=c.key==='tyre'?tyreOptions(S.pace.profile):c.key==='position'?positionOptions():null;
    if(!options||!Object.hasOwn(options,c.value))return false;
    const {[c.key]:old,...pace}=S.pace;S.pace=c.value?{...pace,[c.key]:c.value}:pace;
  },
  estimatedPauses:c=>{
    const {estimatedPauses,...pace}=S.pace;
    if(c.on===true && !R.goalPauseMinutes(pace,pauseBudget()))return false;
    S.pace=c.on===true?{...pace,estimatedPauses:true}:pace;
  },
  rideGoal:c=>{if((S.pace.goal||'')===c.value)return false;S.pace=R.applyGoal(S.pace,c.value);},
  descent:c=>{const next=riderDescent({...S.pace.descent,[c.key]:c.value}),{descent,...pace}=S.pace;S.pace=next?{...pace,descent:next}:pace;},
  /** Bici del garaje para esta ruta, sin cambiar cómo bajas aquí. */
  garage:c=>{
    const g=riderGarage(),b=g.bikes.find(x=>x.id===c.id);if(!b){S.bikeChoice=null;return;}
    const {descent}=S.pace;S.bikeChoice=snapshotBike(b);S.pace=routeProfile(S.pace,{...g,rider:{}},b);if(descent)S.pace.descent=descent;
  },
  start:c=>{if(!(c.min>=0&&c.min<1440))return false;const d=new Date(S.start);d.setHours(Math.floor(c.min/60),c.min%60,0,0);if(d.getTime()===S.start)return false;S.start=d.getTime();},
  /** Arrastrada en la gráfica, la fatiga empieza en ese km: las horas quedan en su tope para que no se adelante. */
  tired:c=>{S.pace.drift={...S.pace.drift,on:true,afterKm:Math.max(10,Math.min(1000,c.km)),afterH:24};}
};
/** Cómo se mira el mapa y dónde se ponen sus puntos. No es parte del plan y vale en las tres ventanas que lo enseñan. */
const MAP_OPS={
  station:c=>addStops([c.d]),
  // Al asignar minutos a un relleno pasa a ser una parada fija. Los demás rellenos conservan su modo.
  refillTime:c=>{
    if(officialOnly()||!Number.isInteger(c.min)||c.min<0||c.min>180)return false;
    const r=refillsNow().find(v=>v.d===c.d);
    if(!r||!(r.d>0&&r.d<S.track.distance))return false;
    holdMeals();
    const F=fuel();
    if(!r.smart){
      F.drinkMode='manual';
      F.refills.splice(r.manualIndex,1);
    }
    const here=S.wps.find(w=>w.type==='oficial'&&Math.abs(w.d-r.d)<1);
    if(here){here.water=true;here.stop=c.min;}
    else S.wps.push({d:r.d,type:'oficial',name:r.font||waterNameAt(r.d)||'Rellenar bidones',water:true,food:'no',stop:c.min});
    S.wps.sort((a,b)=>a.d-b.d);
  },
  /** Coger un bidón más en ruta, como el último que llevas. */
  pick:c=>{
    const F=fuel(),l=F.bottles.at(-1)||{ml:F.bottleSize||600,hc:0,na:0,auto:true};
    if(F.bottles.length>=6){toast('Como mucho, seis bidones',true);return false;}
    bottlesManual();F.bottles.push({ml:l.ml,hc:l.hc,na:l.na??R.autoNa(l.hc),auto:l.auto,pick:{d:Math.round(c.d)}});
  },
  /** Un punto propio a otro km. Los giros no: su dirección es la del cruce donde se marcaron. */
  'wp-move':c=>{const w=S.wps[c.i];if(!w||w.type==='cruce'||w.type==='oficial')return false;w.d=c.d;S.wps.sort((a,b)=>a.d-b.d);},
  view:c=>{
    if(!['mode','profAxis','profColor','arrowsKm'].includes(c.key)&&!LAYERS.some(([k])=>k===c.key))return false;
    S[c.key]=c.value;if(c.key==='mode'&&c.value==='superficie'&&!S.surf&&!S.sLoading)void fetchSurface();
    if(c.key==='mapArrows'&&!c.value)S.windAnim=false;
  },
  layers:c=>{for(const [k] of LAYERS)S[k]=!!c.on;if(!c.on)S.windAnim=false;},
  anim:c=>{S.windAnim=!!c.on;if(c.on)S.mapArrows=true;},
  /** Un cruce por el que se pasa dos veces deja elegir en cuál de las dos va el giro. */
  put:c=>{const p=R.pointAt(S.track.points,c.d);S.mapWps=true;wpDialog(c.d,c.turn?'cruce':null,-1,c.turn?[...new Set([c.d,...R.junctionPasses(S.track.points,p.lat,p.lon).filter(d=>Math.abs(d-c.d)>50)])]:[c.d]);if(c.as)dialog.querySelector(`[data-type="${c.as}"]`)?.click();return false;}
};
const RUTA_OPS={
  ...MAP_OPS,
  /** Hora límite de llegada; sin hora, se quita. */
  goal:c=>{const at=Number.isFinite(c.at)?c.at:null;if(at===(S.arrivalGoal??null))return false;S.arrivalGoal=at;},
  /** Control de paso. Se guarda en km de la ruta entera y en su sentido, para que valga aunque se cambie el tramo. */
  control:c=>{
    const list=S.cutoffs||=[],x=list.find(x=>x.id===c.id),full=d=>{d+=S.surfOffset||0;return S.reversed?S.full.distance-d:d;};
    if(c.op==='add'){
      if(list.length>=100)return toast('No caben más de 100 controles',true),false;
      const eta=S.start+R.timeAt(S.track.points,planTime(),c.d);
      list.push({id:'c'+Date.now().toString(36),name:'Control',d:full(c.d),at:Math.ceil((eta+1800000)/300000)*300000,reversed:S.reversed});return;
    }
    if(!x)return false;
    if(c.op==='remove')S.cutoffs=list.filter(y=>y!==x);
    else{if(c.name!==undefined)x.name=c.name.trim().slice(0,60)||'Control';if(c.d>0&&c.d<=S.track.distance)x.d=full(c.d);if(Number.isFinite(c.at))x.at=c.at;}
  },
  // Tiempo: las gráficas elegidas son las mismas que salen en ruta.
  charts:c=>{S.charts=c.list.filter(k=>Object.hasOwn(CHARTS,k));},
  'wx-mode':c=>{if(c.mode!=='slow'&&!availableModes().includes(c.mode))return false;weatherTableMode=c.mode;},
  /** Otra salida, con su día. */
  depart:c=>{if(!(c.st>0)||c.st===S.start)return false;S.start=c.st;}
};
/** El recorrido por firme; lo que aún no se sabe, en gris. */
function surfaceCells(){
  const T=S.track.distance,segs=surfSegs(),cells=segs.filter(g=>g.d1>g.d0).map(g=>({from:g.d0,to:g.d1,color:surfColor(g.cls)})),end=segs.at(-1)?.d1||0;
  if(end<T)cells.push({from:end,to:T,color:surfColor('')});
  return joinCells(cells);
}
function rutaView(){
  const t=S.track,T=t.distance;
  const sh=R.surfaceShare(surfSegs(),T),known=sh.carretera+sh.pista+sh.sendero,h=hardest();
  const cat=c=>catOf(c)?(catOf(c)==='HC'?'Puerto especial':'Puerto de '+catOf(c)+'ª'):c.kind==='puerto'||c.gain>=100?'Puerto':'Repecho';
  const count=v=>R.climbFilter(S.climbs,v).length;
  const budget=pauseBudget();
  return {pauseMinutes:R.goalPauseMinutes(S.pace,budget),plannedMinutes:Math.round(budget.plannedMin),
    range:S.range,full:S.full.distance,gain:t.gain,loss:t.loss,hard:R.difficulty(t),noisy:S.eleSrc==='file'&&S.full?.quality?.noise>=4,known,searching:!!S.sLoading,surfErr:S.sErr||'',share:sh,
    colors:{carretera:surfColor('carretera'),pista:surfColor('pista'),sendero:surfColor('sendero'),none:surfColor('')},view:S.climbView,counts:{todas:count('todas'),medianas:count('medianas'),grandes:count('grandes')},
    hardest:h?(climbName(h)?climbName(h)+', ':'')+km(h.length)+' km al '+pct(h.avg):'',
    climbs:shown().map(c=>{const i=S.climbs.indexOf(c);return {i,no:climbNo(c),name:climbName(c)||'',title:climbName(c)?climbName(c)+' · '+cat(c):cat(c),start:c.start,end:c.end,avg:c.avg,gain:c.gain,ms:at(c.end)-at(c.start),color:catColor(c),ink:catInk(c),watts:ownPower(c)?.w??watts().climb,card:()=>climbCard(i,true)};}),
    climbed:S.climbs.reduce((n,c)=>n+c.gain,0),tech:S.pace.terrain==='road'?null:techGeometry(t),surfAt:S.surf?.at?new Date(S.surf.at).toLocaleDateString('es-ES'):'',
    walls:S.walls.map(w=>({d:w.start,avg:w.avg,length:w.length})),wallsWhy:S.wallsWhy||'',how:CLIMB_HOW,cells:surfaceCells(),
    axis:S.profAxis==='horas'?'horas':'km',color:S.profColor,
    kinds:wpKinds(),points:S.wps.map((w,i)=>({i,d:w.d,name:w.name||wpType(w.type)[2],kind:confirmedTurn(w)?turnLabels[w.turn]:wpType(w.type)[2],turn:w.type==='cruce',edit:w.type==='cruce'})),
    goals:cutoffResults().map(g=>({id:g.id,d:g.d,name:g.goal?'Llegada':g.name,margin:g.margin,ms:g.at,at:hm(g.at),eta:hm(g.eta),goal:!!g.goal})),start:S.start,engine:S.exp?.engine?engineName():'',safe:hm(S.start+planTotal()),latest:latestStart,
    read:d=>{const w=wxAt(d),g=surfSegs().find(g=>d>=g.d0&&d<g.d1);return [g?.cls?SURF[g.cls].toLowerCase():'',w?.wind!=null&&w.rel?int(w.wind)+' km/h '+(KIND_TXT[w.rel.kind]||''):'',w?.temp!=null?int(w.temp)+' °C':''].filter(Boolean).join(' · ');},
    analysis:lazy(analysisView)};
}
const lazy=fn=>{let made=null;return ()=>made||=fn();};
/** Colores de Tiempo para lo que no tenía uno en el mapa: un solo tono, más oscuro cuanto más. */
const shadeOf=(h,sat,f)=>`hsl(${h} ${sat}% ${Math.round(90-46*Math.max(0,Math.min(1,f)))}%)`;
const WX_COLOR={viento:w=>w.kind?pal()[w.kind]:pal().poco,temp:w=>tempColor(w.temp),lluvia:w=>shadeOf(221,61,w.pop/80),mm:w=>shadeOf(221,61,w.mm/4),humedad:w=>shadeOf(192,60,w.hum/100),uv:w=>shadeOf(46,80,w.uv/8)};
/** Leyenda de esos colores. */
function wxLegend(k){
  const kinds=pal(),temps=tempRange();
  return k==='viento'?[[kinds.cara,'De cara'],[kinds.lateral,'Lateral'],[kinds.poco,'Poco'],[kinds.favor,'A favor']]:k==='temp'?[[tempColor(temps[0]),int(temps[0])+' °C'],[tempColor(temps[1]),int(temps[1])+' °C']]:({lluvia:[[0,'0 %'],[40,'40 %'],[80,'80 %']].map(([v,t])=>[WX_COLOR.lluvia({pop:v}),t]),mm:[[0,'0'],[2,'2'],[4,'4 mm']].map(([v,t])=>[WX_COLOR.mm({mm:v}),t]),humedad:[[20,'20 %'],[60,'60 %'],[100,'100 %']].map(([v,t])=>[WX_COLOR.humedad({hum:v}),t]),uv:[[0,'UV 0'],[4,'4'],[8,'8']].map(([v,t])=>[WX_COLOR.uv({uv:v}),t])})[k]||[];
}
const windSign=w=>'<svg viewBox="0 0 24 24" style="transform:rotate('+(w.windFrom+180)%360+'deg);color:'+pal()[w.rel.kind]+'"><path d="M12 20.5V4M6 10l6-6 6 6"/><path d="M12 20.5V4M6 10l6-6 6 6"/></svg>';
/** Un punto de la previsión, con lo que enseña Tiempo. */
function wxPoint(w){
  const [glyph,sky]=Number.isFinite(w.code)?R.weatherLabel(w.code):['','—'];
  return {d:w.d,eta:w.eta,t:Number.isFinite(w.eta)?hm(w.eta):'—',out:!!w.outsideForecast,temp:w.temp,feels:w.feels,pop:w.rainProb,mm:w.rain,wind:w.wind,gust:w.gust,dir:Number.isFinite(w.windFrom)?compass(w.windFrom):'',kind:Number.isFinite(w.windFrom)&&w.rel?.kind||'',side:Number.isFinite(w.windFrom)?w.rel?.diff:undefined,
    clouds:w.clouds,code:w.code,hum:w.hum,dew:w.dew,uv:w.uv,day:w.isDay,sky,icon:glyph?ic(glyph):''};
}
/** Lo que se ve de un día al elegir la salida: la previsión en el punto de partida, las horas posibles y la que propone el motor. */
let DEPART={};
function departDay(day){
  const own=day===startOfDay(S.start),response=own?S.wx:WEEK.json,h=(Array.isArray(response)?response[0]:response)?.hourly,row=own||!weekReady()?null:weekDays()?.find(r=>r.day===day);
  const name=dayName(day)+', '+new Date(day).toLocaleDateString('es-ES',{day:'numeric',month:'long'});
  const ready=own?dayForecastReady():!weekReady()||!!row&&!!h?.time?.length;
  if(!ready)return {day,name,ready:false,why:own?S.wxErr||(S.wxLoading?'Cargando la previsión…':S.wxStale?'La previsión guardada no permite recomendar una hora. Actualízala en «Luz».':'Sin previsión para este día.'):WEEK.loading?'Mirando los próximos días…':'Todavía no hay previsión para este día.',cands:[]};
  if(own?!bestHourReady():!weekReady())return {day,name,ready:false,thinking:true,why:'Buscando la mejor hora…',cands:[]};
  const memo=[day,S.start,WEEK.at,thinkKey()].join('|');if(DEPART.k===memo&&DEPART.tl===S.tl&&DEPART.wx===S.wx)return DEPART.v;
  const best=own?bestOfDay(day)?.st:row&&!row.none?row.st:null,limits=R.VERDICT_LIMITS;
  const base=own?windOfReal(S.start):null,pre=base&&best?R.windInsight([base,windOfReal(best)],base):null;
  DEPART={k:memo,tl:S.tl,wx:S.wx};
  return DEPART.v={day,name,ready:true,why:'',best:best??null,sun:sunTimes(day+12*3600000),insight:pre?R.windInsight([base,windOfReal(pre.st)],base):null,
    hours:h.time.map((t,i)=>({ms:t*1000,temp:h.temperature_2m?.[i],wind:h.wind_speed_10m?.[i],gust:h.wind_gusts_10m?.[i],pop:h.precipitation_probability?.[i]})).filter(r=>r.ms>=day&&r.ms<=day+86400000),
    cands:windCands(day,own?S.samples:WEEK.samples,response).map(c=>({...c,level:!Number.isFinite(c.gust)||c.gust<=limits.gustWarn?'':c.gust>limits.gustBad?'bad':'warn'}))};
}
/** Previsión en el punto de salida a esa hora y, si la hay, la pega de salir entonces. */
function departCheck(st){
  const own=startOfDay(st)===startOfDay(S.start),response=own?S.wx:WEEK.json,samples=own?S.samples:WEEK.samples,h=(Array.isArray(response)?response[0]:response)?.hourly;
  if(!h?.time?.length||!samples)return {level:'',text:''};
  const v=R.weatherAlong([samples[0]],[st],{hourly:h})[0]||{},c=departureCandidate(st,samples,response);
  const [level,text]=c.verdict?.level==='bad'?['bad','No conviene: '+(c.verdict.reasons?.find(r=>r.level==='bad')?.text||'fuera del horario límite')]:!c.valid?['warn','La previsión no cubre toda la ruta a esta hora.']:c.verdict?.level==='warn'?['warn',c.verdict.line]:['',''];
  return {temp:v.temp,wind:v.wind,gust:R.gustAt(h.time,h.wind_gusts_10m,st),pop:v.rainProb,level,text};
}
function departWeek(){
  if(WEEK.err)return {error:WEEK.err};
  if(!weekReady()||!bestHourReady())return {};
  const rows=weekRows();if(!rows)return {};
  const cand=rows.map((d,i)=>({d,i})).filter(x=>!x.d.none&&x.i<=4),best=cand.length?cand.reduce((b,x)=>x.d.score<b.d.score?x:b).i:-1;
  return {days:rows.map((d,i)=>({day:d.day,none:!!d.none,label:i===0?'Hoy':i===1?'Mañana':dayShort(d.day),best:i===best,...(d.none?{}:{st:d.st,tmin:d.tmin,tmax:d.tmax,head:d.headShare,wind:d.maxWind,rain:d.rain,dark:d.darkMin,reliability:d.reliability,sky:R.weatherLabel(d.code)[1]||'',icon:R.weatherLabel(d.code)[0]?ic(R.weatherLabel(d.code)[0]):''})}))};
}
/** «Mejor hora» sin la ventana de Tiempo: lo mismo que usa ella. */
const bestView=()=>({off:S.sources?.weather===false,start:S.start,now:Date.now(),today:startOfDay(Date.now()),dayOf:startOfDay,dayName:dayShort,hm,kinds:pal(),total:planTotal(),distance:S.track.distance,
  stuck:!S.wxLoading&&(!!S.wxErr||!!S.wxStale),
  get best(){return this.off?{s:'error'}:bestHourReady()?bestHourState():{s:'thinking'};},think(){return !this.off&&thinkBest();},week:departWeek,day:departDay,check:departCheck});
const WX_BLANK={wind:undefined,gust:undefined,feels:undefined,air:'—',pop:undefined};
/** Lo que enseña la cara Tiempo, con el horario del Planner. */
function tiempoView(verdict){
  const off=S.sources?.weather===false,f=plannerWeather(),raw=f.rows,good=raw.filter(w=>!w.outsideForecast&&w.wind!==undefined),rows=raw.map(wxPoint),T=S.track.distance,end=S.start+planTotal(),sun=lightForRoute(S.start,end),kinds=pal();
  const max=k=>{const v=good.map(w=>w[k]).filter(Number.isFinite);return v.length?Math.max(...v):undefined;},min=k=>{const v=good.map(w=>w[k]).filter(Number.isFinite);return v.length?Math.min(...v):undefined;};
  const {skyMain,skySub,rainK}=skyRain(raw),wet=good.reduce((b,w)=>Number.isFinite(w.rainProb)&&(!b||w.rainProb>b.rainProb)?w:b,null),fw=R.finalWind(S.track.points,f.tl?.t,S.samples,S.wx,S.start);
  const modes=['slow',...availableModes()].filter(k=>referenceTimeline(k)).map(k=>[k,REFERENCES[k]]);
  const mode=modes.some(([k])=>k===weatherTableMode)?weatherTableMode:f.key;
  return {off,environment:off?null:environmentFor(raw),loading:!!S.wxLoading,err:S.wxErr||'',name:f.name,key:f.key,mode,modes,table:k=>k===f.key?rows:withPlanner(()=>plannerWeather(k).rows.map(wxPoint)),
    stale:S.wxStale?{text:'Guardada el '+wxWhen(S.wxStale),old:Date.now()-S.wxStale>6*3600000}:null,start:S.start,end,today:startOfDay(Date.now()),now:Date.now(),dayOf:startOfDay,dayName:dayShort,hm,
    rows,verdict,kinds,color:(k,w)=>(WX_COLOR[k]||WX_COLOR.viento)(w),stats:good.length?{wind:max('wind'),gust:max('gust'),feels:min('feels'),air:R.weatherStats(good).air,pop:max('rainProb')}:WX_BLANK,
    rain:{main:rainK?.main==='Sin lluvia'?'Sin lluvia prevista':rainK?rainK.main+' como mucho':'Sin datos',sub:wet&&wet.rainProb>=10&&Number.isFinite(wet.eta)?'hacia las '+hm(wet.eta):'',when:!wet?'sin datos':wet.rainProb<10?'sin lluvia':Number.isFinite(wet.eta)?'a las '+hm(wet.eta):'máxima'},
    sky:{main:skyMain,sub:skySub},head:good.length?headShare(good):0,km:good.length?R.windKm(raw.map(w=>w.d),raw,T):{head:0,favor:0},dark:sun?.minutes??0,sun,lightNote:'con la llegada '+(S.exp?.engine?'de '+engineName():'conservadora'),
    final:{text:Number.isFinite(fw?.head)?Math.round(Math.abs(fw.head))?int(Math.abs(fw.head))+' km/h '+(fw.head>0?'de cara':'a favor'):'Sin viento neto':'Sin datos'},mud:mudChip(),
    gear:gearView(),clothes:clothTips().map(c=>({title:c.title,d:Math.max(0,c.d||0),t:hm(c.ms),text:c.text,level:c.level})),charts:S.charts,
    legend:wxLegend,
    /** `think` empieza a buscar la mejor hora; hasta que acaba, `best` dice que está en ello. */
    get best(){return off?{s:'error'}:bestHourReady()?bestHourState():{s:'thinking'};},think:()=>!off&&thinkBest(),week:departWeek,day:departDay,check:departCheck,
    /** La ventana entera si se saliera a esa hora. Otro día usa la previsión de la semana, con menos puntos. */
    at:st=>{try{return withPace(()=>{
      const other=startOfDay(st)!==startOfDay(S.start);S.start=st;
      if(other&&WEEK.json&&WEEK.key===weekKey()){S.wx=WEEK.json;S.samples=WEEK.samples;S.wxKey=wxKeyNow();S.wxStale=null;S.wxErr='';S.wxLoading=false;}
    },rutaData);}catch{return null;}}};
}
function tiempoData(){
  const v=S.sources?.weather===false?null:weatherVerdict(riskList());
  return withPlanner(()=>tiempoView(v&&{level:v.level,reasons:v.reasons.map(r=>({level:r.level==='bad'?'bad':'warn',text:r.text,hint:r.hint||'',d:r.d}))}));
}
/** Los colores con los que se puede mirar la ruta, por lo que preguntan. */
const MAP_THEMES=[['Terreno',['track','pendiente','superficie','precision']],['Tiempo a tu hora de paso',['viento','rachas','temp','lluvia','mm','humedad','uv']],['Tu plan',['esfuerzo','velocidad','agua','avisos']]];
const MAP_QUICK=['viento','esfuerzo','superficie','pendiente','temp','lluvia','agua','avisos','track'];
const WX_FIELD={rachas:'gust',temp:'temp',lluvia:'rainProb',mm:'rain',humedad:'hum',uv:'uv'};
const wxTheme=k=>k==='viento'||!!WX_FIELD[k];
/** Color de un punto de la previsión según lo que se mire, igual que en Tiempo. */
const wxPaint=(k,w)=>k==='viento'?w?.rel?pal()[w.rel.kind]:'':!Number.isFinite(w?.[WX_FIELD[k]])?'':k==='rachas'?gustColor(w.gust):WX_COLOR[k]({temp:w.temp,pop:w.rainProb,mm:w.rain,hum:w.hum,uv:w.uv});
/** Lo que enseña la pestaña Mapa. `plan` son los datos de Nutrición y Avituallamiento; `notes`, los de Avisos. */
function mapaView(plan,notes,load){
  const T=S.track.distance,P=S.track.points,wx=(S.along||[]).filter(w=>w.wind!==undefined),q=precisionFor(),kinds=pal(),k=S.mode;
  const top=f=>{const v=wx.map(w=>w[f]).filter(Number.isFinite);return v.length?Math.max(...v):null;},low=f=>{const v=wx.map(w=>w[f]).filter(Number.isFinite);return v.length?Math.min(...v):null;};
  const sh=R.surfaceShare(surfSegs(),T),best=['carretera','pista','sendero'].sort((a,b)=>sh[b]-sh[a])[0],known=sh.carretera+sh.pista+sh.sendero;
  const slopes=S.track.hasEle?gradeCells(P):[],steep=slopes.filter(c=>['g3','g4','g5'].includes(c.key)).reduce((n,c)=>n+c.to-c.from,0),fed=plan.feeding||plan.official,dry=plan.water.spans.filter(x=>x.dry).reduce((n,x)=>n+x.to-x.from,0);
  const wxv=(f,t)=>S.sources?.weather===false?'Apagada':top(f)===null?S.wxLoading?'Cargando…':'Sin previsión':t(top(f)),range=()=>int(low('temp'))===int(top('temp'))?int(low('temp')):int(low('temp'))+'–'+int(top('temp'));
  const INFO={track:['Recorrido','Solo la línea de la ruta',km(T)+' km'],pendiente:['Pendiente','Lo que sube y lo que baja',S.track.hasEle?steep>=100?km(steep)+' km al 6 % o más':'Nada al 6 % o más':'Sin altitud'],superficie:['Firme','Carretera, pista o sendero',known>=.005?int(sh[best]*100)+' % '+best:S.sLoading?'Buscando…':'Sin datos'],
    precision:['Precisión','Calidad de los datos de cada tramo',q?int(q.highCoverage*100)+' % alta':'—'],viento:['Viento','De cara, lateral o a favor',wxv('wind',()=>int(headShare()*100)+' % de cara')],rachas:['Rachas','Las más fuertes',wxv('gust',v=>'hasta '+int(v)+' km/h')],
    temp:['Temperatura','Del aire',wxv('temp',()=>range()+' °C')],lluvia:['Lluvia','Probabilidad',wxv('rainProb',v=>'hasta '+int(v)+' %')],mm:['Agua que cae','Milímetros por hora',wxv('rain',v=>'hasta '+nf1.format(v)+' mm')],humedad:['Humedad','Del aire',wxv('hum',v=>'hasta '+int(v)+' %')],uv:['Radiación UV','Desde 3, protección',wxv('uv',v=>'hasta '+int(v))],
    esfuerzo:['Esfuerzo','Los vatios que pide el plan',load?.avgW?int(load.avgW)+' W de media':'—'],velocidad:['Velocidad','La que sale con esos vatios',load?.movingMs?nf1.format(T/load.movingMs*3600)+' km/h de media':'—'],
    agua:['Agua','Dónde llevas y dónde no',!fed?'Sin plan':dry>50?km(dry)+' km sin agua':'Con agua hasta la meta'],avisos:['Avisos','Lo que puede estropear la salida',notes.count?notes.count+(notes.count===1?' aviso':' avisos'):'Nada que revisar']};
  const mode=x=>({k:x,name:INFO[x][0],what:INFO[x][1],value:INFO[x][2],on:x===k});
  let cells=[],legend=[],order=[];
  if(wxTheme(k)){
    const cuts=S.samples.map(x=>x.d);
    for(let i=0;i<cuts.length-1;i++){const c=wxPaint(k,S.along?.[i]);if(c&&cuts[i+1]>cuts[i])cells.push({from:cuts[i],to:cuts[i+1],color:c});}
    cells=joinCells(cells);legend=k==='rachas'?[[gustColor(0),'0'],[gustColor(30),'30'],[gustColor(60),'60+ km/h']]:wxLegend(k);
    if(k==='viento')order=[kinds.cara,kinds.lateral,kinds.poco,kinds.favor];
  }else if(k==='superficie'){cells=surfaceCells();legend=['carretera','pista','sendero',''].map(x=>[surfColor(x),SURF[x]]);}
  else if(k==='precision'){cells=joinCells((q?.sectors||[]).map(x=>({from:x.a,to:x.b,color:precisionColors[x.level]})));legend=Object.entries(precisionColors).map(([x,c])=>[c,x[0].toUpperCase()+x.slice(1)]);}
  else if(k==='pendiente'){
    const said=new Map(slopes.map(c=>[c.key,c]));cells=slopes.map(c=>({...c,color:css(c.color.slice(4,-1))}));
    order=['g5','g4','g3','g2','g1','down'].filter(x=>said.has(x)).map(x=>css(said.get(x).color.slice(4,-1)));legend=['down','g1','g2','g3','g4','g5'].filter(x=>said.has(x)).map(x=>[css(said.get(x).color.slice(4,-1)),said.get(x).label]);
  }else if(k==='esfuerzo'||k==='velocidad'){
    const kind=k==='esfuerzo'?'power':'speed';cells=paceCells(P,plannerTimeline().seg,kind,S.pace.ftp);legend=paceScale(kind,S.pace.ftp,ftpShown());order=legend.map(([c])=>c).reverse();
  }else if(k==='agua'){cells=plan.water.spans.map(x=>({from:x.from,to:x.to,color:css(x.dry?'--bad':'--k-lluvia')}));order=[css('--bad')];legend=fed?[[css('--k-lluvia'),'Con agua'],[css('--bad'),'Sin agua']]:[];}
  else if(k==='avisos'){cells=notes.cells.map(c=>({from:c.from,to:c.to,color:c.color}));order=[css('--bad')];legend=cells.length?[[css('--bad'),'Crítico'],[css('--amber'),'Aviso']]:[];}
  const need=wxTheme(k)&&!cells.length?S.sources?.weather===false?{text:'La previsión está apagada en tus preferencias'}:{text:S.wxLoading?'Cargando la previsión…':'Sin previsión',what:S.wxLoading?'':'weather'}
    :k==='superficie'&&known<.005?{text:S.sLoading?'Buscando el firme…':'Firme sin buscar',what:S.sLoading?'':'surface'}:k==='pendiente'&&!slopes.length?{text:'El archivo no trae altitud'}:k==='agua'&&!fed?{text:'Sin plan de agua'}:k==='avisos'&&!cells.length?{text:'Ningún tramo con avisos'}:null;
  // Lo que se ve encima, con su sitio en las demás pestañas. `go:` elige allí ese mismo punto.
  const go=(face,kind,at)=>({'data-nt-link':'go:'+face+':'+kind+':'+at}),r=Math.round,points=[];
  if(S.mapClimbs)for(const c of shown())points.push({id:'c'+S.climbs.indexOf(c),kind:'climb',d:c.start,end:c.end,label:climbName(c)||'Subida '+climbNo(c),note:km(c.length)+' km al '+pct(c.avg)+' · '+int(c.gain)+' m',links:[['Ver la subida',go('ruta','climb',r(c.start))],['Sus vatios',go('ritmo','climb',r(c.start))]]});
  if(S.mapWps)S.wps.forEach((w,i)=>{
    if(w.type==='oficial'||w.stop>0)return;
    const turn=w.type==='cruce',del=['Quitar',{'data-act':'del-wp','data-i':i}];
    points.push({id:'p'+i,kind:turn?'left':'mark',d:w.d,w:i,label:w.name||wpType(w.type)[2],note:turn&&confirmedTurn(w)?turnLabels[w.turn]:wpType(w.type)[2],move:!turn,links:[turn?['Cambiar el giro',{'data-act':'edit-turn','data-i':i}]:['Ver en la lista',go('ruta',turn?'left':'stop',r(w.d))],del]});
  });
  for(const p of plan.points2){
    if(p.kind==='food'?!(S.feeding&&S.mapFood):!S.mapStops)continue;
    points.push({id:p.id,kind:p.kind,d:p.d,end:p.end,label:p.label,note:p.kind==='food'?'':p.note,i:p.kind==='stop'?p.stop.i:p.i,move:!!p.move&&!p.station,
      drop:p.kind==='food'?p.station?null:{'data-mp-drop':p.i}:p.kind==='water'?{'data-act':'refill-del','data-i':p.i}:p.kind==='bottle'?{'data-act':'bottle-del','data-i':p.i}:p.kind==='stop'&&!p.stop.plain?{'data-act':'del-wp','data-i':p.stop.i}:null,links:[[p.kind==='food'?'Cambiar la toma':p.kind==='dry'?'Arreglarlo':'Cambiarlo',go(p.kind==='food'?'nutri':'agua',p.kind,r(p.d))]]});
  }
  if(S.mapGoals)cutoffResults().forEach((g,i)=>{if(g.d<T-1)points.push({id:'g'+i,kind:'clock',d:g.d,label:g.goal?'Llegada':g.name,note:'límite '+hm(g.at)+', '+(g.margin<0?'llegas '+lateBy(-g.margin)+' tarde':'te sobran '+lateBy(g.margin)),links:[['Cambiar la hora límite',go('ruta','clock',r(g.d))]]});});
  if(S.mapNotes)for(const x of notes.rows.filter(x=>x.level==='bad'||x.badge))(x.parts||[x]).forEach((p,i)=>{if(Number.isFinite(p.d)&&p.d>0&&p.d<=T&&p.kind!=='dry')points.push({id:'n'+x.id+i,kind:p.kind,d:p.d,label:p.text,note:p.hint,links:x.link?[[esc(x.link[1]),{'data-nt-link':x.link[0]}],['Ver los avisos',{'data-nt-link':'!notices'}]]:[['Ver los avisos',{'data-nt-link':'!notices'}]]});});
  const place=(face,x,kind)=>({id:kind+x.id,lat:x.lat,lon:x.lon,d:x.d,name:x.name,label:x.name,kind,note:[x.off<30?'en la ruta':'a '+int(x.off)+' m',x.status==='dry'?'marcada sin agua':x.status==='working'?'con agua':'',x.type?.toLowerCase()].filter(Boolean).join(' · '),
    links:[...(kind==='water'&&S.feeding&&!plan.official&&x.refill<0&&!x.station&&x.status!=='dry'&&!x.avoid?[['Rellenar aquí',{'data-act':'refill-add','data-d':x.d,'data-name':x.name}]]:[]),[x.saved?'Editar la parada':'Parar aquí',{'data-act':'poi-edit','data-kind':kind==='water'?'water':'service','data-id':x.id}],['Ver su ficha',go('agua',kind,x.id)]]});
  const marks=[];
  if(S.showKm)for(let d=5000;d<T;d+=5000)marks.push({d,gap:46,html:'<b>'+d/1000+'</b>'});
  if(S.mapArrows)for(let d=S.arrowsKm*500;d<T;d+=S.arrowsKm*1000){const w=wxAt(d);if(w?.windFrom!=null)marks.push({d,gap:52,html:windSign(w)});}
  const meals=plan.points2.filter(p=>p.kind==='food').length,stops=plan.points2.length-meals,N=S.wps.filter(w=>w.type!=='oficial'&&!(w.stop>0)).length;
  const layer=(x,name,count,note='')=>({k:x,name,on:!!S[x],count:count||'',note});
  return {fed:!!S.feeding,official:!!plan.official,groups:MAP_THEMES.map(([t,list])=>[t,list.map(mode)]),quick:MAP_QUICK,mode:mode(INFO[k]?k:'track'),cells,legend,order,need,points:points.sort((a,b)=>a.d-b.d),marks,flow:S.windAnim&&S.mapArrows?wx:null,
    pois:[...(S.showFont?plan.sources.list.map(x=>place('agua',x,'water')):[]),...(S.showServ?plan.services.list.map(x=>place('agua',x,'service')):[])].filter(x=>Number.isFinite(x.lat)&&Number.isFinite(x.lon)),
    layers:[['Tu ruta',[layer('mapClimbs','Subidas',shown().length),layer('mapWps','Giros y puntos',N),layer('showKm','Kilómetros','','Cada 5 km')]],['Tu plan',[layer('mapFood','Tomas',meals,S.feeding?'':'Sin plan de nutrición'),layer('mapStops','Paradas, rellenos y bidones',stops),layer('mapGoals','Horas límite',cutoffResults().filter(g=>g.d<T-1).length),layer('mapNotes','Avisos',notes.count)]],
      ['Cerca de la ruta',[layer('showFont','Fuentes',plan.sources.list.length,plan.sources.loading?'Buscando…':plan.sources.at?'':'Se buscan al encenderlas'),layer('showServ','Servicios',plan.services.list.length,plan.services.loading?'Buscando…':plan.services.at?'Bares, tiendas, talleres…':'Se buscan al encenderlos')]],['Viento',[layer('mapArrows','Flechas de viento','')]]],
    missing:{showFont:!plan.sources.at&&!plan.sources.loading&&'water',showServ:!plan.services.at&&!plan.services.loading&&'services'},
    arrows:S.mapArrows,arrowsKm:S.arrowsKm,anim:!!S.windAnim,axis:S.profAxis==='horas'?'horas':'km',
    read:d=>{
      const w=wxAt(d),wind=w?.wind!=null&&w.rel?int(w.wind)+' km/h '+(KIND_TXT[w.rel.kind]||''):'',has=f=>Number.isFinite(w?.[f]);
      if(k==='rachas')return has('gust')?'rachas de '+int(w.gust)+' km/h':'';
      if(k==='temp')return has('temp')?int(w.temp)+' °C'+(has('feels')?' · sensación '+int(w.feels)+' °C':''):'';
      if(k==='lluvia'||k==='mm')return has('rainProb')?'lluvia al '+int(w.rainProb)+' %'+(w.rain>=.1?' · '+nf1.format(w.rain)+' mm':''):'';
      if(k==='humedad')return has('hum')?'humedad del '+int(w.hum)+' %':'';
      if(k==='uv')return has('uv')?'UV '+int(w.uv):'';
      if(k==='superficie'||k==='track'){const g=surfSegs().find(g=>d>=g.d0&&d<g.d1);return [g?.cls?SURF[g.cls].toLowerCase():'',wind].filter(Boolean).join(' · ');}
      if(k==='precision'){const x=(q?.sectors||[]).find(x=>d>=x.a&&d<=x.b);return x?'precisión '+x.level:'';}
      if(k==='esfuerzo'||k==='velocidad'){const m=MAP_MEANS(P,plannerTimeline().seg)(Math.max(0,d-60),Math.min(T,d+60));return m.ms?int(m.w)+' W · '+int(m.v)+' km/h':'';}
      if(k==='agua'){const x=plan.water.spans.find(x=>d>=x.from&&d<=x.to);return x?x.dry?'sin agua':'con agua':'';}
      if(k==='avisos')return esc(cellAt(notes.cells,d)?.text||'sin avisos aquí');
      return wind;
    }};
}
let MEANS=null;
/** Las sumas de vatios y tiempo valen mientras no cambie el plan: mover la línea las consulta a cada paso. */
function MAP_MEANS(P,seg){if(MEANS?.seg!==seg)MEANS={seg,at:paceMeans(P,seg)};return MEANS.at;}
/** Datos del Mapa, calculados una sola vez y solo si se abre esa pestaña. */
const mapaOnce=()=>lazy(()=>{const plan=nutriData(),notes=withPlanner(avisosView),load=withPlanner(()=>R.rideLoad(S.tl.seg,S.pace.ftp));return withPlanner(()=>mapaView(plan,notes,load));});
/** Los cinco apartados, el Mapa y los Avisos son caras de la misma ventana. Nutrición y Avituallamiento leen su propio plan (`food`). */
function rutaData(){
  const ruta=withPlanner(rutaView),wx=tiempoData();
  // Mientras se arrastra un vataje, cada pantalla provisional sale de la anterior: todas llevan la parte de las demás caras.
  const mapa=mapaOnce(),food=lazy(nutriData),notes=lazy(()=>({...withPlanner(avisosView),history:S.history||[]}));
  const both=D=>D&&{...D,ruta,wx,mapa,food,preview:c=>both(D.preview(c)),get avisos(){return notes();}};
  return both(ritmoData());
}
/** Cambiar el tramo o el sentido rehace el recorrido: la ventana se vuelve a abrir en el mismo sitio. */
function rutaRemake(id,back){
  const [,a,b]=id.split(':');
  if(id==='!reverse'){const el=document.createElement('button');el.dataset.act='reverse';el.hidden=true;document.body.append(el);el.click();el.remove();}
  else setRange(a===undefined?null:[+a,+b]);
  openRitmo({face:'ruta',tab:'datos',go:'recorrido'},back);
}
const paceOutcome=()=>{const tl=plannerTimeline(),L=R.rideLoad(tl.seg,S.pace.ftp);return {total:tl.total,moving:tl.moving,kJ:L?.kJ||0,np:L?.np||0,if:L?.if||0};};
/** Lo que enseña la ventana de Ritmo, con el mismo reloj que el Planner. */
function ritmoData(){
  return withPlanner(()=>{
    const tl=S.tl,P=S.track.points,p=S.pace,start=S.start,w=watts(),base=paceBase(),bp=R.bikePhysics(p),cal=timeCal(),q=S.full?.quality||{},trail=tl.surface;
    const segs=surfSegs(),sum=(...cls)=>segs.filter(s=>cls.includes(s.cls)).reduce((n,s)=>n+s.d1-s.d0,0),known=sum('carretera','pista','sendero');
    const g=riderGarage(),b=S.bikeChoice,bike=g.bikes.find(x=>x.id===b?.id),arrive=pvArrival(start+Math.round(tl.total/60000)*60000),[at,day]=arrive.at.split(' (');
    const same=bike&&JSON.stringify(snapshotBike(bike))===JSON.stringify(b)&&p.profile===b.profile&&(b.mass==null||p.bike===b.mass)&&(p.tyre||'')===(b.tyre||'')&&(p.position||'')===(b.position||'');
    const saved=new Map(),known_=c=>saved.get(JSON.stringify(c)),fills=timedRefills();
    return {name:S.name,points:P,hasEle:S.track.hasEle,pathKey:S.sources?.surface===false?null:surfKey(),line:stripLine(tl),clock:d=>hm(start+R.timeAt(P,tl.t,d)),at:ms=>hm(start+ms),
      day:dayShort(start),time:localInput(start).slice(11),total:tl.total,moving:tl.moving,seg:tl.seg,wind:!!tl.wind,arrive:{at,day:day?'el '+day.slice(0,-1):'',range:arrive.range},
      pauses:(tl.t.dw||[]).map(x=>({d:x.d,ms:x.ms,water:fills.some(v=>v.d===x.d),estimated:(S.goalStops||[]).some(v=>v.d===x.d)})),load:R.rideLoad(tl.seg,p.ftp),ftpShown:ftpShown(),limits:PACE_LIMITS,
      pace:planCopy({...p,ok:R.paceOk(p.ok)}),watts:w,base,planned:Object.fromEntries(['flat','climb','down'].map(z=>[z,Math.round(p.ftp*R.intentShares(p,base)[z])])),climbs:climbsView(),
      quality:paceQ(),unpaved:known>=S.track.distance*.5?100*sum('pista','sendero')/known:null,trail:['mtb','gravel'].includes(p.terrain)?{share:trail?.senderoShare,estimated:(trail?.coverage||0)<.999}:null,
      physics:{cda:bp.cda,crr:bp.crr,vmax:bp.vmax*(bp.ride?(bp.terrain==='road'?bp.ride.road:bp.ride.dirt):1)},gear:gearText(p),
      tyres:Object.entries(tyreOptions(p.profile)),positions:Object.entries(positionOptions()),descents:Object.entries(descentOptions()),
      garage:{value:same?b.id:'',label:b?b.name+' (configuración guardada)':'Configuración de esta ruta',bikes:g.bikes.map(x=>[x.id,x.name+' · '+BIKE_TYPES[x.profile].mode])},
      engine:engineName(),cal:{n:cal.n,factor:timeFactor(),grounds:Object.keys(cal.terrain).length,rows:timeRows().length},
      ele:{src:S.eleSrc,file:S.track.hasEle||S.eleSrc==='dem'&&S.raw.some(x=>Number.isFinite(x[2])),note:eleNote(),error:S.demErr||'',reload:S.eleSrc==='dem'&&!!S.dem&&!S.demLoading},
      /** Qué saldría con un cambio: `known` si ya se ha calculado, `with` lo calcula y `preview` da la pantalla entera. */
      known:known_,with:c=>{const key=JSON.stringify(c);if(!saved.has(key))saved.set(key,withPace(()=>RITMO_OPS[c.type](c),paceOutcome));return saved.get(key);},
      preview:c=>{try{return withPace(()=>RITMO_OPS[c.type](c),ritmoData);}catch{return null;}}};
  });
}
/** Sitio de cada apartado de Ruta y de Tiempo. */
const RUTA_AT={ruta:{},pausas:{face:'ruta',go:'pausas'},climbs:{face:'ruta',tab:'subidas'},firme:{face:'ruta',go:'firme'},altitud:{face:'ruta',go:'altitud'},analisis:{face:'ruta',tab:'analisis'},trabajo:{face:'ruta',go:'trabajo'},motor:{face:'ruta',go:'motor'},vatios:{face:'ritmo',go:'ritmo'},fatiga:{face:'ritmo',go:'fatiga'},tramos:{face:'ritmo',tab:'tramos'},bici:{face:'ritmo',tab:'bici'},intensidad:{face:'ritmo',go:'intensidad'},cambios:{face:'ritmo',changes:true},confianza:{face:'ruta',go:'confianza'},mapcard:{face:'mapa'},profbox:{face:'ruta',go:'perfil'},puntos:{tab:'datos',go:'puntos'},poner:{face:'mapa',go:'poner'},'!range':{tab:'datos',go:'recorrido'},tiempo:{face:'tiempo'},'wx-chart':{face:'tiempo',go:'graficas'},'wx-table':{face:'tiempo',go:'horas'},'wx-kit':{face:'tiempo',go:'ropa'},'f-equipo':{face:'tiempo',go:'equipo'},'!best':{face:'tiempo',tab:'salida'},'!deadlines':{face:'ruta',go:'objetivos'}};
function openRitmo(from=null,prev=null){
  if(afterClose(()=>openRitmo(from,prev)))return;
  const back=prev||bookBack();BOOK_BACK=null;
  if(!S.track||!S.tl||S.stage!=='plan')return;
  closeMenu();
  const key=document.activeElement?.dataset?.pv,bell=document.activeElement?.dataset?.act==='notice-open',again=()=>bookRefresh();
  try{
    // En Nutrición y Avituallamiento la llegada no es una de las cifras: si cambia, lo dice el aviso flotante.
    BOOK={id:S.id,undo:[],data:rutaData,ops:{...RITMO_OPS,...RUTA_OPS,...NUTRI_OPS,...MAP_OPS},name:'la pantalla',get quiet(){return !['nutri','agua'].includes(this.view?.face);}};nutriTrack();
    BOOK.view=openDetail({faces:[rutaFace,ritmoFace,tiempoFace,aguaFace,nutriFace,mapaFace,avisosFace],face:'ritmo',data:rutaData(),changes:cambiosView,from,onChange:bookChange,resolve:id=>/^!(range|reverse)/.test(id)?null:planAt(id),onLink:(id,at)=>/^!(range|reverse)/.test(id)?rutaRemake(id,back):bookLeave(id,at,false,'ritmo',back),
      onExit:leaving=>{
        BOOK=null;topLater();dialog.removeEventListener('close',again);
        if(leaving)return;
        // Se vuelve a la pantalla desde la que se entró.
        if(back&&back.screen!=='ritmo'){BOOK_BACK=back;return bookReturn();}
        if(bell)document.querySelector('#top [data-act="notice-open"]')?.focus({preventScroll:true});
        else if(key)pvButton(key)?.focus({preventScroll:true});
      }});
    // El garaje y el calendario se abren encima: al cerrarlos, la pantalla enseña lo que hayan cambiado.
    if(!BOOK?.view){BOOK=null;toast('No se pudo abrir la pantalla. Vuelve a cargar la app.',true);}else dialog.addEventListener('close',again);
  }catch(e){BOOK=null;toast('No se pudo abrir la pantalla. '+e.message,true);}
}
/** De Mis rutas a Rutómetro, sin pasar por la portada del Planner. */
function openLibraryBook(id){
  const route=libraryRoutes().find(r=>r.id===id),settings=recentPlan(id);
  if(!route||settings?.stage!=='plan')return;
  libraryShare=null;
  dialog.close();
  openRoute(route.name,route.pts,{...settings,dem:route.dem});
  if(S.id!==id||S.stage!=='plan')return; // openRoute explica por qué no se ha abierto
  openBook(true);
}
async function prepareLibraryCodes(button){
  const box=button.closest('[data-lib-route]');
  if(!currentLibraryRow(box)||button.disabled)return;
  const id=box.dataset.libRoute;
  button.disabled=true;
  button.textContent='Preparando…';
  try{
    // Otra pestaña puede haber preparado la ruta desde que se abrió la lista.
    const previous=await savedRace(id);
    if(!currentLibraryRow(box))return;
    if(isEdgePreparation(previous))return showLibraryCodes(box,previous);
    let snap;
    if(box.hasAttribute('data-live-plan')){
      if(S.id!==id||S.stage!=='plan')throw Error('Falta el plan');
      snap=firstShareRace(previous?.screen);
    }else{
      const route=libraryRoutes().find(r=>r.id===id), settings=recentPlan(id);
      if(!route||settings?.stage!=='plan')throw Error('Falta el plan');
      snap=withLibraryStrategy(route,settings,()=>firstShareRace(previous?.screen));
    }
    if(previous)await storeRace(snap);
    else await createRace(snap);
    void refreshHomeGarmin(snap);
    if(currentLibraryRow(box)){
      showLibraryCodes(box,snap);
      box.querySelector('button')?.focus({preventScroll:true});
    }
  }catch(error){
    if(!currentLibraryRow(box))return;
    if(error.name==='ConstraintError')return loadLibraryCodes(box);
    box.textContent='No se han podido preparar los códigos. Revisa esta ruta en Race Display.';
  }
}
async function copyLibraryCode(button,isPlan){
  const box=button.closest('[data-lib-route]');
  const pair=libraryCodes.get(box);
  if(!pair||!currentLibraryRow(box))return;
  const code=isPlan?pair.plan:pair.display;
  const target=isPlan?'1 · Plan':'2 · Pantalla';
  const request=++raceCopyRequest;
  const current=()=>request===raceCopyRequest&&currentLibraryRow(box);
  const status=box.querySelector('[data-lib-copy-status]');
  dialog.querySelectorAll('[data-lib-copy-status]').forEach(el=>el.hidden=true);
  dialog.querySelectorAll('.library-codes textarea').forEach(el=>el.remove());
  try{
    await navigator.clipboard.writeText(code);
    if(!current())return;
    status.textContent=`${code.slice(0,3)} copiado · Casilla ${target}`;
  }catch{
    if(!current())return;
    status.textContent='Copia el texto seleccionado · Casilla '+target;
    const field=document.createElement('textarea');
    field.readOnly=true;
    field.value=code;
    field.setAttribute('aria-label','Código para la casilla '+target);
    box.append(field);
    field.focus();
    field.select();
  }
  status.hidden=false;
}
// Cada edición guarda solo el orden y la etapa objetivo. Los valores vuelven
// a leerse del plan activo de cada ruta al abrir la comparación.
const K_MULTI='tv-varios-dias-v1';
const multiGroups=()=>normalGroups(store.get(K_MULTI,[]));
let lastGroup='';
function currentGroupLink(){
  if(!S.id||S.raceView)return '';
  const groups=multiGroups().filter(g=>g.ids.includes(S.id));
  return groupLink(groups.find(g=>g.id===lastGroup)||groups[0],S.id);
}
const savedNp=new WeakMap();
function timelineNp(timeline){
  if(!timeline?.seg)return null;
  if(!savedNp.has(timeline))savedNp.set(timeline,timeline===S.tl?S.load?.np??null:R.rideLoad(timeline.seg,S.pace.ftp)?.np??null);
  return savedNp.get(timeline);
}
function multiEntries(){
  return libraryRoutes().map(r=>{
    const p=recentPlan(r.id)||{},sum=p.summary,ready=p.stage==='plan',track=Number.isFinite(sum?.distance)?null:welcomeTrack(r,p);
    const meters=track?.distance??sum?.distance;
    const pace=p.pace,ftp=pace?.ftp;
    const verified=ready&&pace?.ok?.ftp===true&&Number.isFinite(ftp)&&ftp>=80&&ftp<=600;
    // Los vatios de referencia son los del editor de Ritmo de esta ruta.
    // No sustituir ajustes por subida ni partir del FTP provisional del Planner.
    const compare=verified&&pace.intent==='race'&&!pace.climbs?.length;
    return {id:r.id,name:r.name,ready,km:Number.isFinite(meters)?meters/1000:null,
      gain:sum?.gain??(track?.hasEle?track.gain:null),total:sum?.total,work:p.workKj,
      np:sum?.np,start:p.start,pace:R.INTENTS[pace?.intent]?.short||'Personalizado',
      intent:pace?.intent,ftp:verified?ftp:null,review:p.strategyRevision?.state,
      manual:!!pace?.climbs?.length||pace?.intent==='custom',
      climb:compare?R.paceWatts(pace).climb:null,tempo:compare?R.paceWatts({...pace,intent:'tempo'}).climb:null};
  });
}
function stageDraft(row,start,kind){
  const g=riderGarage(),def=g.bikes.find(b=>b.id===g.defaultId),race=kind==='race';
  const bike=!race||def?.profile==='mtb'?def:g.bikes.find(b=>b.profile==='mtb');
  let pace=routeProfile(initialRouteState().pace,g,bike);
  if(race)pace=R.applyGoal({...pace,terrain:'mtb',profile:'mtb',ok:{...pace.ok,profile:true}},'competir');
  else if(pace.profile==='mtb')pace=R.applyGoal(pace,'rodar');
  return {id:row.id,start,stage:'setup',pace,bikeChoice:snapshotBike(bike),wps:row.wps,
    routeFormat:row.routeFormat,view:'sencilla',feeding:false,cutoffs:[],arrivalGoal:null,
    summary:{distance:row.km*1000,gain:row.gain}};
}
async function saveMultiGroup(group,pending,first){
  if(SYNC.applying||LIB_LOADING)throw Error('Espera a que termine de cargar la biblioteca.');
  const id=group.id||('g'+(globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2,12))),groups=multiGroups();
  if(group.id&&!groups.some(g=>g.id===id))throw Error('El grupo ya no está disponible. Vuelve a Mis rutas.');
  const known=new Set(libraryRoutes().map(r=>r.id));
  const routes=[],strategies=[];
  for(const [index,key] of group.ids.entries()){
    const item=pending.get(key);
    if(!item){
      if(!known.has(key))throw Error('Quita las rutas que ya no están disponibles.');
      continue;
    }
    const start=stageStart(first,index);
    if(!Number.isFinite(start))throw Error('Revisa la fecha de salida.');
    routes.push({id:key,name:item.name,pts:item.pts,at:Date.now()-index});
    strategies.push(stageDraft(item,start,group.kind));
  }
  const next=normalGroups([{...group,id},...groups.filter(g=>g.id!==id)]);
  if(next[0]?.id!==id||next[0].ids.length!==group.ids.length)throw Error('Revisa las etapas seleccionadas.');
  if(routes.length){
    if(!dbAvailable()||!LIB_READY)throw Error('La biblioteca local no está disponible. Vuelve a intentarlo para guardar los archivos.');
    // Una sola transacción para todos los archivos. No se toca la ruta abierta.
    await routeDB.restore({routes,strategies});
    for(const r of routes)LIB_ROUTES.set(r.id,r);
    for(const p of strategies)LIB_PLANS.set(p.id,p);
  }
  if(!store.set(K_MULTI,next)){
    if(routes.length){
      for(const row of routes)pending.delete(row.id);
      throw Error('Las rutas están en Mis rutas. Libera espacio y vuelve a guardar el grupo.');
    }
    throw Error('No hay espacio para guardar el grupo.');
  }
  lastGroup=id;
  return id;
}
function showMulti(selected=''){
  if(LIB_LOADING)return toast('Espera a que termine de cargar la biblioteca.');
  if(document.getElementById('multi-day'))return;
  if(S.track&&!S.raceView&&S.stage!=='strategy')saveLast();
  const opener=document.activeElement,origin=S.id;
  const route=id=>libraryRoutes().find(r=>r.id===id);
  let leaving=false;
  openMultiDay({selected,first:defaultStart(),groups:multiGroups,entries:multiEntries,
    save:saveMultiGroup,remove:id=>store.set(K_MULTI,multiGroups().filter(g=>g.id!==id)),
    canOpen:id=>!SYNC.applying&&!!route(id),
    open(id,where,groupId){
      leaving=true;lastGroup=groupId;
      if(dialog.open)dialog.close();
      const r=route(id),p=recentPlan(id);
      if(!S.track||S.id!==id||S.raceView)openRoute(r.name,r.pts,{...structuredClone(p||{}),id,dem:r.dem});
      else if(S.stage==='plan')goTo('top');
      if(where==='date')startPickerOpen();
      else if(where==='pace'&&S.stage==='plan')plannerLink('pace');
      else window.scrollTo(0,0);
    },
    exit(){
      if(leaving)return;
      if(dialog.open&&dialog.querySelector('.library-dlg')){refreshLibraryList();opener?.focus({preventScroll:true});return}
      if(S.track&&origin===S.id&&!S.raceView){
        if(S.stage==='plan')renderTop();
        else if(S.stage==='setup')renderSetup();
        main.querySelector('[data-act="multi-current"]')?.focus({preventScroll:true});
      }
    }});
}

function libraryListHtml(){
  const plans=libraryRoutes(),filter=LIB_FILTER,q=LIB_QUERY.toLocaleLowerCase('es');
  const list=plans.filter(r=>{
    const p=recentPlan(r.id);
    return (!q||r.name.toLocaleLowerCase('es').includes(q))&&(filter==='todas'||p?.start>=Date.now());
  });
  const count=`<p class="hint library-count">${list.length===plans.length?plans.length:list.length+' de '+plans.length} ${plans.length===1?'ruta guardada':'rutas guardadas'}</p>`+
    (LIB_LOADING?'<p class="hint" role="status">Cargando biblioteca local…</p>':!LIB_READY||LIB_UNSAVED?'<p class="warn">No se ha podido confirmar toda la biblioteca local. Exporta una copia antes de cerrar.</p>':'');
  return count+(list.length?`<ul class="mini-list recent-list">${list.map(r=>{
    const p=recentPlan(r.id),ready=p?.stage==='plan';
    const date=Number.isFinite(p?.start)?new Date(p.start).toLocaleDateString('es-ES')+' · '+hm(p.start):'Sin fecha de salida';
    const actions=ready?[['lib-plan','Ver plan original'],['lib-repeat','Repetir otro día'],['lib-compare','Comparar salida'],['lib-book','Rutómetro'],['lib-enruta','En ruta']]:[['lib-plan','Abrir en Planner']];
    actions.push(['lib-rename','Renombrar'],['lib-delete','Eliminar ruta']);
    return `<li>
    <button class="recent-info recent-open" data-act="open-rec" data-id="${esc(r.id)}" aria-label="Abrir ${esc(r.name)} en Planner · ${esc(date)}">${libraryTrace(r)}<span class="library-route-name"><b>${esc(r.name)}</b><small class="muted num">${esc(date)}${Number.isFinite(p?.workKj)?' · '+int(p.workKj)+' kJ':''}</small><small class="library-route-state" data-lib-route="${esc(r.id)}">${ready?'Plan guardado':'Solo ruta'}</small></span></button>
    <button class="btn library-share-btn" data-act="lib-share" data-id="${esc(r.id)}" aria-label="Compartir ${esc(r.name)}" title="Llevar y compartir">${ic('share')}</button>
    <button class="iconbtn library-more" data-act="lib-options" aria-expanded="false" aria-label="Opciones de ${esc(r.name)}">⋮</button>
    <div class="library-menu" data-id="${esc(r.id)}" role="group" aria-label="Opciones de ${esc(r.name)}" hidden>${actions.map(([act,label])=>`<button type="button" data-act="${act}" data-id="${esc(r.id)}">${label}</button>`).join('')}</div></li>`;
  }).join('')}</ul>` : '<p class="muted">'+(plans.length?'No hay rutas que coincidan.':'Aún no has planificado ninguna ruta en este dispositivo.')+'</p>');
}
function repeatLibraryRoute(id){
  const route=libraryRoutes().find(r=>r.id===id),plan=recentPlan(id);
  if(!route||plan?.stage!=='plan')return;
  const now=Date.now();
  // La biblioteca sigue abierta detrás del calendario. Cancelar recupera
  // la búsqueda y el foco sin abrir el original ni crear una ruta.
  openStart({repeat:true,data:()=>({name:route.name,start:repeatStart(plan.start,now),now,
    total:plan.summary?.total,weather:plan.sources?.weather!==false,dark:()=>null,
    xcm:isXcm(plan.pace),hasLimits:!!(plan.arrivalGoal||plan.cutoffs?.length)}),
    apply(start){
      if(SYNC.applying||LIB_REMOVED.has(id))return toast('La biblioteca ha cambiado. Vuelve a elegir la ruta.',true);
      const newId='r'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);
      const copy=repeatPlan(plan,start,newId);
      dialog.close();
      openRoute(route.name,route.pts,{...copy,dem:route.dem});
      window.scrollTo(0,0);
    }});
}
function libraryTrace(r){
  const raw=r.pts||[],n=Math.min(100,raw.length);
  const pts=Array.from({length:n},(_,i)=>raw[Math.round(i*(raw.length-1)/Math.max(1,n-1))]);
  if(!pts.length)return '';
  const xs=pts.map(p=>Array.isArray(p)?p[1]:p.lon),ys=pts.map(p=>Array.isArray(p)?p[0]:p.lat);
  const x0=Math.min(...xs),y0=Math.min(...ys),dx=Math.max(...xs)-x0,dy=Math.max(...ys)-y0;
  const scale=42/Math.max(dx,dy,1e-8),x=v=>5+(42-dx*scale)/2+(v-x0)*scale,y=v=>5+(42-dy*scale)/2+(y0+dy-v)*scale;
  return `<svg class="library-trace" viewBox="0 0 52 52" aria-hidden="true"><polyline points="${xs.map((v,i)=>x(v).toFixed(1)+','+y(ys[i]).toFixed(1)).join(' ')}" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="${x(xs[0])}" cy="${y(ys[0])}" r="2.5" fill="#d2ff00" stroke="currentColor"/></svg>`;
}
// Una sola ventana. El Planner usa la estrategia en curso, Inicio y Mis rutas
// mantienen el identificador de la tarjeta, aunque haya otra ruta abierta.
function showShareMenu(id,origin){
  const live=origin==='planner',fromHome=origin==='home';
  const r=live?{id:S.id,name:S.name,pts:S.raw}:libraryRoutes().find(r=>r.id===id);
  if(!live&&(!r||LIB_REMOVED.has(id))){
    libraryShare=null;
    if(!fromHome)return showRecent();
    dialog.close();
    renderHome();
    return toast('Esta ruta ya no está disponible.',true);
  }
  const p=live?S:recentPlan(id),ready=p?.stage==='plan';
  libraryShare=live?null:{id,origin,previous:null};
  libraryObserver?.disconnect();
  const back=origin==='library'?'lib-share-back':'share-back';
  const destination=live?'Planner':fromHome?'Inicio':'Mis rutas';
  const target=(what,act='llevar-go')=>`data-act="${live?act:'lib-run'}" data-do="${what}" ${ready?'':'disabled'}`;
  const action=(what,label,icon)=>
    `<button type="button" class="btn" ${target(what)}>${ic(icon)}<b>${label}</b></button>`;
  const pair=(a,b)=>`<div class="library-launch">${a}${b}</div>`;
  const group=(title,body)=>`<h4 class="share-group">${title}</h4><div class="share-list">${body}<div class="tv-ui" data-share-status role="status"></div></div>`;
  const codes=ready&&id?`<details class="library-garmin">
    <summary><span>Códigos manuales</span><b class="num" data-share-ref></b>${ic('chevronright')}
      <small class="library-code-diff" hidden>Planner ha cambiado. Se copian los códigos guardados.</small>
    </summary>
    <div class="library-codes" data-lib-route="${esc(id)}" ${live?'data-live-plan':''}><p class="hint" role="status">Leyendo códigos…</p></div>
  </details>`:'';
  dialog.innerHTML=`<div class="dlg library-share-dlg">
    <h3><button class="linkbtn rd-back" data-act="${back}" aria-label="Volver a ${destination}">←</button><span>Llevar y compartir</span><button class="linkbtn" data-act="${origin==='library'?back:'close'}" aria-label="Cerrar">${ic('close')}</button></h3>
    <div class="library-share-head">${libraryTrace(r)}<div><b>${esc(r.name)}</b><small class="num muted">${p?.start?esc(dayShort(p.start))+' · '+hm(p.start):new Date(r.at).toLocaleDateString('es-ES')}</small></div></div>
    ${ready?'':'<p class="hint">Esta ruta aún no tiene un plan guardado.</p><button class="btn primary block" data-act="lib-plan" data-id="'+esc(id)+'">Preparar en Planner</button>'}
    <h4 class="share-group">Al ciclocomputador</h4>
    <div class="share-list tv-ui share-device">
      <button type="button" class="tv-action${ready?' is-navy':''}" ${target('race','race-open')}>
        ${ic('edge')}<span class="tv-action-copy"><b>Race Display</b><small>Enviar plan y pantalla al Garmin</small></span>${ic('chevronright')}
      </button>
      <button type="button" class="tv-action" ${target('fit','fit-menu')}>
        ${ic('downloadmenu')}<b>Trayecto FIT o GPX</b>${ic('chevronright')}
      </button>
    </div>
    ${codes}
    ${pair(action('enruta','En ruta','navmenu'),action('briefing','Brífing','clip'))}
    ${group('Para llevar encima',pair(action('tubo','Chuleta de tubo','clip'),action('chuleta','Chuleta de ruta','route')))}
    ${group('A la grupeta',pair(action('card','Ficha de ruta','image'),action('brief','Copiar resumen','clip'))+
      pair(action('wa-summary','Imagen por WhatsApp','image'),action('whatsapp','Texto por WhatsApp','share')))}
    ${group('Enlace del plan',pair(action('link','Compartir enlace','sharemenu'),action('link-copy','Copiar enlace','link')))}
    </div>`;
  if(!dialog.open)dialog.showModal();
  if(codes)void loadLibraryCodes(dialog.querySelector('[data-lib-route]'));
  dialog.scrollTop=0;
  dialog.querySelector('.rd-back').focus({preventScroll:true});
}
function restoreLibraryShare(){
  const ctx=libraryShare;
  if(!ctx)return;
  if(ctx.previous){
    ROUTE_CTL.abort();ROUTE_CTL=new AbortController();
    S=ctx.previous;ctx.previous=null;raceSnapshot=ctx.previousRace?.snapshot||null;pairedSnapshot=ctx.previousRace?.paired||null;raceWriteError=ctx.previousRace?.error||'';
    if(ctx.previousDisplay){({state:displayState,slot:displaySlot,prefs:displayPrefs}=ctx.previousDisplay);}
    if(S.track){render();fetchWeather();}else renderHome();
  }
  showShareMenu(ctx.id,ctx.origin);
}
async function runShareAction(what,button){
  const ctx=libraryShare;
  if(ctx?.previous||button.disabled||!button.isConnected)return;
  try{
    if(what==='enruta')return ctx?openLibraryMobile(ctx.id):openRaceMobile({route:mobileRoute(),preparePaths:prepareMobilePaths});
    const direct=['whatsapp','link','link-copy','brief'].includes(what);
    if(ctx){
      const route=libraryRoutes().find(r=>r.id===ctx.id),settings=recentPlan(ctx.id);
      if(!route||settings?.stage!=='plan')return showShareMenu(ctx.id,ctx.origin);
      // Estos envíos capturan todos los datos antes de salir del gesto de pulsación.
      if(direct)return withLibraryStrategy(route,settings,()=>shareDirect(what,button));
      ctx.previous=S;ctx.previousDisplay={state:displayState,slot:displaySlot,prefs:displayPrefs};ctx.previousRace={paired:pairedSnapshot,snapshot:raceSnapshot,error:raceWriteError};S=initialRouteState();
      openRoute(route.name,route.pts,{...structuredClone(settings),id:route.id,dem:route.dem},{raceView:true});
      const wx=savedWx(wxKeyNow());if(wx){S.wx=wx.json;S.wxKey=wxKeyNow();S.wxStale=wx.at;retime();}
    }else if(direct)return shareDirect(what,button);
    if(what==='briefing'){
      // Solo lectura: la ruta que está en el Planner no cambia.
      dialog.innerHTML=`<div class="dlg library-brief"><h3><button type="button" class="linkbtn rd-back" data-act="${ctx?'close':'llevar'}" aria-label="Volver a Llevar y compartir">←</button><span>Brífing</span></h3>${briefingHtml()}</div>`;
      dialog.querySelectorAll('.briefing :is(button,input[type=checkbox])').forEach(el=>{el.disabled=true;});
      if(!dialog.open)dialog.showModal();dialog.scrollTop=0;dialog.querySelector('.rd-back').focus({preventScroll:true});
      return;
    }
    if(what==='race'||what==='fit'){
      await openSharedRace(what==='race'?openShareDisplay:openFitMenu);
      if(ctx&&libraryShare===ctx&&dialog.querySelector('.library-share-dlg'))restoreLibraryShare();
    }else if(what==='tubo')await openTubo();
    else if(what==='chuleta')await openChuleta();
    else if(what==='card')await openCard();
    else if(what==='wa-summary')await openWhatsappSummary();
  }catch(e){if(ctx&&libraryShare===ctx)restoreLibraryShare();toast('No se pudo abrir la acción: '+e.message,true);}
}
function shareDirect(what,button){
  // El aviso general de la aplicación queda detrás del diálogo modal.
  const status=button.closest('.share-list').querySelector('[data-share-status]');
  dialog.querySelectorAll('[data-share-status]').forEach(box=>box.replaceChildren());
  const report=(message,error=false)=>{
    if(!dialog.open||!status.isConnected)return;
    status.innerHTML=`<span class="tv-state ${error?'is-error':'is-ok'}">${esc(message)}</span>`;
    status.scrollIntoView({block:'nearest'});
  };
  if(what==='whatsapp')window.open(`https://wa.me/?text=${encodeURIComponent(shareText())}`, '_blank', 'noopener');
  else if(what==='brief')void copyBrief(report);
  else void linkAction(what==='link',report);
}

async function exportBackup(){
  if(LIB_LOADING)await libraryReady;
  try{
    if(S.track)saveLast();
    const routes=libraryRoutes(),strategies=routes.map(r=>recentPlan(r.id)).filter(Boolean);
    const [plans,reports]=dbAvailable()?await Promise.all([routeDB.all('plans'),routeDB.all('reports')]):[[],[]];
    const x={format:'tactikvelo-backup',version:1,created:Date.now(),routes,strategies,plans,reports,multiDay:multiGroups(),calibration:timeRows(),settings:{garage:riderGarage(),settings:readSettings(store)}};
    const text=JSON.stringify(x);R.readProjectBackup(text);
    saveBlob('TactikVelo-copia-'+ymd(Date.now())+'.json',new Blob([text],{type:'application/json'}));toast('Copia privada preparada');
  }catch(e){toast('No se pudo crear la copia: '+e.message,true);}
}
/** Ajustes de un archivo: añade lo que falta y pregunta antes de cambiar algo que ya tenías. */
function restoreSettings(file){
  const plan=planRestore({garage:riderGarage(),settings:readSettings(store)},file);
  const take=plan.differ.length>0&&confirm('La copia trae otros valores en: '+plan.differ.join(', ')+'. ¿Usar los de la copia? Si cancelas, se conservan los de este dispositivo.');
  const next=take?plan.take:plan.keep,failed=writeSettings(store,next.settings);
  if(canonical(next.garage)!==canonical(riderGarage())&&!store.set(RIDER_KEY,next.garage))failed.push('Mis datos y Mi garaje');
  return failed.length?' No se pudo guardar: '+failed.join(', ')+'.':' Mis datos, garaje y ajustes '+(plan.differ.length?(take?'de la copia.':'de este dispositivo.'):'al día.');
}
async function importBackup(file){
  if(LIB_LOADING)await libraryReady;
  try{
    if(file.size>64*1024*1024)throw Error('La copia supera 64 MB');
    const x=R.readProjectBackup(await file.text());
    if(!dbAvailable())throw Error('El navegador no permite la recuperación segura de la biblioteca');
    // No sobrescribe rutas ni referencias existentes, incluidas las más recientes.
    const exists=new Set(libraryRoutes().map(r=>r.id));
    const routes=x.routes.filter(r=>!exists.has(r.id)),allowed=new Set(routes.map(r=>r.id));
    const strategies=x.strategies.filter(p=>allowed.has(p.id));
    const [oldPlans,oldReports]=await Promise.all([routeDB.all('plans'),routeDB.all('reports')]);
    const plans=x.plans.filter(p=>!oldPlans.some(q=>q.id===p.id)),reports=x.reports.filter(r=>!oldReports.some(q=>q.id===r.id));
    await routeDB.restore({routes,strategies,plans,reports});
    void refreshMtbHistory();
    for(const r of routes){LIB_ROUTES.set(r.id,r);LIB_REMOVED.delete(r.id);}
    for(const p of strategies)LIB_PLANS.set(p.id,p);
    const rows=timeRows(),keys=new Set(rows.map(r=>r.key+'|'+r.id));
    const added=x.calibration.filter(r=>!keys.has(r.key+'|'+r.id));
    const calSaved=store.set(K_TIME_CAL,[...rows,...added]);
    const merged=mergeGroups(multiGroups(),x.multiDay,new Set([...exists,...allowed]));
    const groupWarn=merged.length&&!store.set(K_MULTI,merged)?' No se han podido guardar las agrupaciones.':'';
    const own=(x.settings?restoreSettings(x.settings):'')+groupWarn;
    showRecent();if(!S.track)refreshAnalyticsHome();else if(own)update();
    toast('Importadas '+routes.length+' rutas y '+reports.length+' actividades. '+(x.routes.length-routes.length)+' rutas ya existían.'+(!calSaved?' No se pudo guardar la calibración.':'')+own);
  }catch(e){toast('No se pudo recuperar la copia: '+e.message,true);}
}
/** Un solo desplegable abierto a la vez; sin fila, los cierra todos. */
function libraryMenu(li){
  for(const menu of dialog.querySelectorAll('.library-menu')){
    const open=menu.parentElement===li&&menu.hidden;
    menu.hidden=!open;
    menu.parentElement.querySelector('.library-more').setAttribute('aria-expanded',String(open));
    if(open)menu.scrollIntoView({block:'nearest'});
  }
}
function showRecent(){
  dialog.removeAttribute('aria-label');
  libraryShare=null;
  const openId=dialog.querySelector('.library-menu:not([hidden])')?.dataset.id;
  const backupOpen=!!dialog.querySelector('.library-backup[open]');
  dialog.innerHTML=`<div class="dlg library-dlg"><h3>Mis rutas <button class="linkbtn" data-act="close">Cerrar</button></h3>
    <div class="library-toolbar"><input type="search" id="lib-search" placeholder="Buscar ruta" aria-label="Buscar ruta" value="${esc(LIB_QUERY)}"><select id="lib-filter" aria-label="Filtrar rutas">${[['todas','Todas'],['proximas','Próximas']].map(([k,l])=>`<option value="${k}" ${LIB_FILTER===k?'selected':''}>${l}</option>`).join('')}</select></div>
    <div class="tv-ui md-link"><button type="button" class="tv-row" data-act="multi-open" aria-haspopup="dialog"><b>Varios días</b><span class="tv-label">Carrera por etapas</span><span class="md-arrow" aria-hidden="true">›</span></button></div>
    <div id="library-list"></div>
    <details class="library-backup"><summary>Copia y recuperación</summary><p class="hint">Guarda en un archivo tus rutas, Mis datos, Mi garaje, tu despensa y tus ajustes, o recupéralos en otro dispositivo. No se envía a ningún servidor.</p><div class="library-actions"><button class="btn small" data-act="backup-export">Exportar copia</button><button class="btn small" data-act="backup-import">Importar copia</button><input id="backup-file" type="file" accept=".json,application/json" hidden></div></details>${cloudLibraryEntry()}</div>`;
  refreshLibraryList();
  const menu=[...dialog.querySelectorAll('.library-menu')].find(m=>m.dataset.id===openId);
  if(menu)libraryMenu(menu.parentElement);
  if(backupOpen)dialog.querySelector('.library-backup').open=true;
  if(!dialog.open)dialog.showModal();
}
// ---------- Sincronización privada opcional ----------
// Solo en Inicio, con sesión y consentimiento explícito; nunca durante la salida.
const CLOUD_CONFIG=typeof appConfig!=='undefined'?appConfig.SUPABASE_SYNC:null;
const usage=createUsage({config:CLOUD_CONFIG,search:location.search});
let usagePanel=null;
const SYNC={client:null,auto:false,busy:false,pending:'',fromLibrary:false,applying:false,mail:'',sent:false,message:'',error:false,conflict:null,remote:null,recovery:null,last:null,timer:null,usage:null,measure:0,failures:0,retryAt:0,profileConflict:null};
function cloudClient(){
  if(!SYNC.client)SYNC.client=createCloudClient(CLOUD_CONFIG);
  return SYNC.client;
}
function cloudConfigured(){return typeof cloudReady==='function'&&cloudReady(CLOUD_CONFIG);}
function cloudConsent(on,account=null){
  SYNC.auto=on;
  try{const id=account||SYNC.client?.who()?.id;if(id){if(on)sessionStorage.setItem('tv-cloud-auto-'+id,'1');else sessionStorage.removeItem('tv-cloud-auto-'+id);}}catch{/* solo en memoria */}
}
// El estado de la cabecera indica el modo de sincronización, no garantiza que la copia esté al día.
function accountState(user){
  if(SYNC.busy)return {key:'busy',label:SYNC.pending||'Sincronizando…'};
  if(SYNC.error||SYNC.conflict||SYNC.recovery)return {key:'review',label:'Revisar'};
  if(!user)return {key:'guest',label:''};
  return SYNC.auto?{key:'auto',label:'Automática en Inicio'}:{key:'paused',label:'En pausa'};
}
function accountTitle(user){
  if(user)return 'Mi cuenta';
  return CLOUD_CONFIG.beta||CLOUD_CONFIG.pilot?'Entrar':'Entrar o crear cuenta';
}
function accountAvatar(user){
  const words=String(user?.email||'').split('@')[0].match(/[\p{L}\p{N}]+/gu)||[];
  const initials=words.slice(0,2).map(s=>Array.from(s)[0]).join('').toUpperCase();
  return `<span class="account-avatar" aria-hidden="true">${esc(initials)||ic('user')}</span>`;
}
function refreshAccount(){
  const button=document.getElementById('accountbtn');
  if(!button)return;
  // Sin nube el icono sigue dando acceso a los datos del ciclista, que son locales.
  if(!cloudConfigured()){
    button.title='Mi perfil';
    button.setAttribute('aria-label','Mi perfil');
    button.dataset.state='guest';
    button.innerHTML=`${accountAvatar(null)}<span class="account-label">Mi perfil</span>`;
    button.hidden=false;
    return;
  }
  const user=cloudClient().who(),state=accountState(user);
  if(usagePanel&&usagePanel.owner!==user?.id)usagePanel.modal.close();
  const title=accountTitle(user);
  const label='Mi perfil · '+title+' · Sincronización'+(state.label?' · '+state.label:'');
  button.title=label;
  button.setAttribute('aria-label',label);
  button.dataset.state=state.key;
  button.innerHTML=`${accountAvatar(user)}<span class="account-label">Mi perfil${state.label?`<small>${state.label}</small>`:''}</span>`;
  button.hidden=false;
}
function profileLinks(){
  return `<div class="profile-links"><button class="btn block" data-act="rider-edit">${ic('user')}<span><b>Mis datos</b><small>FTP, peso y forma de bajar</small></span></button><button class="btn block" data-act="garage-open">${ic('route')}<span><b>Mi garaje</b><small>Mis bicicletas</small></span></button><button class="btn block" data-act="habits-edit">${ic('bottle')}<span><b>Mi comida y bebida</b><small>Bidón, geles, despensa, hora tipo y sudoración</small></span></button></div>`;
}
function showProfile(){
  dialog.innerHTML=`<div class="dlg cloud-dlg"><h3><span>${accountAvatar(null)}Mi perfil</span><button class="linkbtn" data-act="close" aria-label="Cerrar">${ic('close')}</button></h3>${profileLinks()}</div>`;
  dialog.setAttribute('aria-label','Mi perfil');
  if(!dialog.open)dialog.showModal();
}
function cloudLibraryEntry(){
  if(!cloudConfigured())return '<p class="hint cloud-pending">Sincronización privada · '+(CLOUD_CONFIG?.enabled===false?'piloto de sincronización en validación':'pendiente de activar')+'.</p>';
  const state=accountState(cloudClient().who());
  return `<button class="btn block cloud-entry" data-act="cloud-open"><span>Sincronizar dispositivos</span><small>${esc(state.label||'Entrar')}</small></button>`;
}
function cloudUsageHtml(){
  const u=SYNC.usage;
  if(!u)return '<p class="hint">Espacio local para sincronizar: calculando…</p>';
  if(u.unavailable)return '<p class="hint">No se pudo calcular el tamaño de la biblioteca local.</p>';
  const used=u.mib.toLocaleString('es-ES',{maximumFractionDigits:2});
  const message=u.overLimit?'Superas el límite. Las rutas siguen en este dispositivo. Exporta una copia local.':'Te acercas al límite. Guarda una copia local.';
  return `<div class="cloud-usage"><span>Biblioteca local</span><b>${used} / ${CLOUD_MAX_MIB} MiB</b></div>
    <progress aria-label="Espacio de sincronización utilizado" max="1" value="${Math.min(1,u.fraction)}"></progress>
    ${u.nearLimit?`<small class="bad">${message}</small>`:''}`;
}
async function cloudMeasure(){
  const token=++SYNC.measure,owner=SYNC.client?.who()?.id;
  SYNC.usage=null;
  try{
    if(!LIB_READY||LIB_UNSAVED)throw Error('Biblioteca no disponible');
    while(LIB_PENDING.size)await Promise.all([...LIB_PENDING]);
    if(LIB_UNSAVED)throw Error('Biblioteca no disponible');
    const tables=await routeDB.syncRead();
    const u=cloudUsage({...emptyBackup(),...tables,calibration:timeRows()});
    if(token===SYNC.measure&&owner===SYNC.client?.who()?.id)SYNC.usage=u;
  }catch{if(token===SYNC.measure&&owner===SYNC.client?.who()?.id)SYNC.usage={unavailable:true};}
  if(token===SYNC.measure&&owner===SYNC.client?.who()?.id){
    const target=dialog.querySelector('.cloud-capacity');
    if(dialog.open&&target)target.innerHTML=cloudUsageHtml();
  }
}
function showCloud(){
  const user=cloudClient().who(),disabled=SYNC.busy?'disabled':'';
  const title=accountTitle(user);
  const back=SYNC.fromLibrary
    ?`<button class="linkbtn small" data-act="recent" ${disabled}>Volver</button>`
    :`<button class="linkbtn" data-act="close" aria-label="Cerrar">${ic('close')}</button>`;
  const message=SYNC.busy?accountState(user).label:SYNC.message;
  const privacyOpen=dialog.open&&dialog.querySelector('.cloud-dlg .cloud-info[open]');
  dialog.innerHTML=`<div class="dlg cloud-dlg">
    <h3><span>${accountAvatar(user)}Mi perfil</span>${back}</h3>
    ${profileLinks()}
    ${user?'<button type="button" class="tv-action tv-usage-panel-entry" data-act="usage-panel" hidden>Panel privado · Uso de TactikVelo</button>':''}
    <h4 class="profile-sync">Sincronización · ${title}</h4>
    ${CLOUD_CONFIG?.pilot===true?'<p class="warn">PILOTO · Utiliza solamente la ruta de ejemplo. No se permiten bibliotecas personales.</p>':''}
    ${CLOUD_CONFIG?.beta===true?'<p class="hint"><b>Beta privada</b> · Solo cuentas autorizadas. No hay registro público desde TactikVelo.</p>':''}
    ${!user?`${!SYNC.sent?'<p class="hint">Te enviaremos un código de un solo uso. Puedes seguir usando TactikVelo sin cuenta.</p>':''}
      <label class="cloud-field">Correo electrónico<input id="cloud-mail" type="email" autocomplete="email" autocapitalize="none" value="${esc(SYNC.mail)}" ${disabled}></label>
      ${SYNC.sent?`<label class="cloud-field">Código de acceso<input id="cloud-otp" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="10" ${disabled}></label>
      <button class="btn primary block" data-act="cloud-verify" ${disabled}>Acceder</button>`:''}
      <button class="${SYNC.sent?'linkbtn small':'btn primary block'}" data-act="cloud-code" ${disabled}>${SYNC.sent?'Reenviar código':'Enviar código'}</button>`:
    `<div class="cloud-account"><b>${esc(user.email||'Sesión activa')}</b>
      <div class="cloud-mode">${ic('refresh')} Sincronización <strong>${SYNC.auto?'Automática en Inicio':'En pausa'}</strong></div>
      ${SYNC.last?`<small>Última sincronización · <span class="num">${esc(new Date(SYNC.last).toLocaleString('es-ES'))}</span></small>`:''}</div>
    ${S.track?`<p class="hint">La sincronización se hace desde Inicio. Podrás retomar el plan después.</p>
      <button class="btn primary block" data-act="cloud-home" ${disabled}>Guardar y volver a Inicio</button>`:
    SYNC.conflict?`<div class="cloud-conflict"><b>Versiones incompatibles · ${SYNC.conflict.items.length}</b><p>No se ha sustituido ningún dato. Elige únicamente qué versión conservar en los registros en conflicto.</p><ul>${SYNC.conflict.items.slice(0,8).map(x=>`<li>${esc(x.name)}${x.deletedLocal||x.deletedCloud?' · eliminación frente a edición':''}</li>`).join('')}</ul><div class="library-actions"><button class="btn small" data-act="cloud-local" ${disabled}>Priorizar este equipo</button><button class="btn small" data-act="cloud-remote" ${disabled}>Priorizar nube</button></div><button class="btn block" data-act="cloud-download" ${disabled}>Descargar copia nube</button><button class="btn block" data-act="backup-export" ${disabled}>Descargar copia local</button></div>`:
    `<button class="btn primary block" data-act="cloud-sync" ${disabled}>${SYNC.recovery?'Recuperar copia de nube':SYNC.auto?'Sincronizar ahora':'Activar sincronización'}</button>`}
    ${CLOUD_CONFIG?.pilot===true?`<button class="btn block" data-act="cloud-renew-test" ${disabled}>Comprobar renovación de sesión</button>`:''}
    ${SYNC.auto?`<button class="btn block" data-act="cloud-pause" ${disabled}>Pausar sincronización</button>`:''}`}
    ${user&&!S.track&&SYNC.profileConflict?`<div class="cloud-conflict"><b>${esc((SYNC.profileConflict.names||[]).join(' · ')||'Mi perfil y Mi garaje')}</b><p>Hay dos versiones distintas. No se ha sustituido ninguna.</p><div class="library-actions"><button class="btn small" data-act="cloud-profile-local" ${disabled}>Conservar este equipo</button>${!SYNC.profileConflict.missing?`<button class="btn small" data-act="cloud-profile-remote" ${disabled}>Conservar nube</button>`:''}</div></div>`:''}
    <p role="status" class="${SYNC.error?'warn':'hint'}">${esc(message)}</p>
    ${user&&!store.get(garageConsentKey(user.id),false)&&CLOUD_CONFIG?.pilot!==true?'<p class="hint">Mi perfil y Mi garaje están solo en este dispositivo. Pulsa Sincronizar ahora para autorizar su copia privada.</p>':user&&!store.get(settingsConsentKey(user.id),false)&&CLOUD_CONFIG?.pilot!==true?'<p class="hint">Tu despensa, tu hora tipo, tu sudoración y tu equipo están solo en este dispositivo. Pulsa Sincronizar ahora para autorizar su copia privada.</p>':''}
    ${user?`<div class="cloud-capacity">${cloudUsageHtml()}</div>`:''}
    <details class="cloud-info" ${privacyOpen?'open':''}><summary>Qué se sincroniza</summary>
      <p class="hint">La nube es opcional. Transfiere rutas, estrategias, referencias, informes y calibración. Con tu autorización también guarda Mi perfil, incluidos bidón y geles, y Mi garaje; y, con otro permiso, tu despensa, hora tipo, sudoración, equipo de siempre y avisos de comida. Los archivos pueden contener ubicaciones y datos de actividad. Solo se comparten con tu cuenta.</p>
      <p class="hint">Las credenciales, el aspecto de la app en cada dispositivo y la ubicación en directo quedan fuera de la sincronización. Usa un perfil de navegador propio. Al cerrar sesión, los datos locales se conservan.</p>
      <p class="hint">Capacidad de sincronización: ${CLOUD_MAX_MIB} MB por biblioteca.</p>
    </details>
    ${usage.choice(true)}
    <div class="cloud-footer"><a href="privacy.html" target="_blank" rel="noopener">Política de privacidad</a>
      ${user?`<button class="linkbtn small" data-act="cloud-logout" ${disabled}>Cerrar sesión</button>`:''}</div>
    ${user?`<details class="cloud-manage"><summary>Mis datos y privacidad</summary>
      <button class="btn block small" data-act="backup-export" ${disabled}>Descargar copia local</button>
      <p class="hint">Al eliminar la copia se revocará también el vínculo del Edge. Conservarás las rutas de este dispositivo.</p>
      <button class="btn danger small block" data-act="cloud-erase" ${disabled}>Eliminar copia de la nube</button>
      <a href="privacy.html#es" target="_blank" rel="noopener">Privacidad y solicitud de eliminación de cuenta</a>
    </details>`:''}
  </div>`;
  dialog.setAttribute('aria-label','Mi perfil');
  if(!dialog.open)dialog.showModal();
  const entry=dialog.querySelector('[data-act="usage-panel"]');
  if(entry&&user&&!SYNC.busy&&!edgeLogin){
    void cloudClient().usageReport(user.id,true).then(allowed=>{
      if(allowed===true&&entry.isConnected&&cloudClient().who()?.id===user.id)entry.hidden=false;
    }).catch(()=>{});
  }
}
function cloudRefresh(){
  refreshAccount();
  if(dialog.open&&dialog.querySelector('.cloud-dlg'))showCloud();
  else if(dialog.open&&dialog.querySelector('.library-dlg'))showRecent();
}
// El desplegable de Mis rutas se cierra al tocar fuera, al elegir o con Escape. El foco vuelve a los tres puntos
// antes de actuar, para que las pantallas que se abren encima sepan adónde regresar.
dialog.addEventListener('click',e=>{
  if(e.target.closest('.library-more'))return;
  const item=e.target.closest('.library-menu button');
  item?.closest('li').querySelector('.library-more').focus({preventScroll:true});
  if(item||!e.target.closest('.library-menu'))libraryMenu(null);
},true);
dialog.addEventListener('keydown',e=>{
  const menu=e.key==='Escape'&&dialog.querySelector('.library-menu:not([hidden])');
  if(!menu)return;
  e.preventDefault();e.stopPropagation();libraryMenu(null);
  menu.parentElement.querySelector('.library-more').focus();
});
dialog.addEventListener('keydown',e=>{
  if(e.key!=='Enter'||e.isComposing||!['cloud-mail','cloud-otp'].includes(e.target.id))return;
  e.preventDefault();
  dialog.querySelector(e.target.id==='cloud-mail'?'[data-act="cloud-code"]':'[data-act="cloud-verify"]')?.click();
});
dialog.addEventListener('close',()=>{if(!dialog.open)dialog.removeAttribute('aria-label');});
async function cloudCapture(){
  if(!LIB_READY||LIB_UNSAVED)throw Error('No se ha podido confirmar toda la biblioteca local. Exporta una copia privada antes de sincronizar.');
  while(LIB_PENDING.size)await Promise.all([...LIB_PENDING]);
  if(LIB_UNSAVED)throw Error('No se pudo guardar toda la biblioteca local. Exporta una copia privada antes de sincronizar.');
  const tables=await routeDB.syncRead();
  const snapshot=checkedBackup({...emptyBackup(),...tables,calibration:timeRows()});
  return {tables,snapshot,manifest:await makeManifest(snapshot)};
}
function cloudMayApply(){return !S.track&&(!dialog.open||!!dialog.querySelector('.cloud-dlg'));}
async function cloudApply(before,snapshot){
  if(!cloudMayApply())throw Error('La biblioteca cambió de pantalla. Vuelve a Inicio para sincronizar.');
  SYNC.applying=true;
  try{
    if(canonical(timeRows())!==canonical(before.snapshot.calibration))throw Error('La calibración local ha cambiado. Vuelve a sincronizar.');
    await routeDB.syncReplace(before.tables,snapshot);
    void refreshMtbHistory();
    const previousIds=new Set([...libraryRoutes().map(r=>r.id),...LIB_PLANS.keys()]);
    const last=store.get(K_LAST,null);
    LIB_ROUTES.clear();LIB_PLANS.clear();
    for(const r of snapshot.routes){LIB_ROUTES.set(r.id,r);LIB_REMOVED.delete(r.id);previousIds.delete(r.id);}
    for(const p of snapshot.strategies)LIB_PLANS.set(p.id,p);
    for(const id of previousIds){unpinRoute(id);LIB_REMOVED.add(id);store.del(K_ROUTE_PLAN(id));}
    // Invalidar las cachés antiguas para que no reaparezcan versiones eliminadas.
    for(const r of snapshot.routes)store.del(K_ROUTE_PLAN(r.id));
    store.del(K_REC);let rec=libraryRoutes().slice(0,8);while(rec.length&&!store.set(K_REC,rec))rec.pop();
    if(last?.id&&LIB_PLANS.has(last.id))store.set(K_LAST,LIB_PLANS.get(last.id));else store.del(K_LAST);
    if(!store.set(K_TIME_CAL,snapshot.calibration))throw Error('Se guardaron las rutas pero no la calibración local. Exporta una copia y vuelve a intentar.');
    if(!S.track){renderHome();refreshAnalyticsHome();}
  }finally{SYNC.applying=false;}
}
const garageConsentKey=id=>'tv-garage-consent-v1:'+id;
const garageBaseKey=id=>'tv-garage-base-v1:'+id;
// Despensa, hora tipo, sudoración… van en el mismo documento, con su propio permiso.
const settingsConsentKey=id=>'tv-settings-consent-v1:'+id;
async function syncRiderGarage(c,user,{prefer=null,manual=false}={}){
  if(CLOUD_CONFIG?.pilot===true||!store.get(garageConsentKey(user.id),false))return;
  const share=store.get(settingsConsentKey(user.id),false)===true;
  const local=store.get(RIDER_KEY,null),mine=readSettings(store),base=store.get(garageBaseKey(user.id),null),remote=await c.readGarage();
  const untouched=()=>c.who()?.id===user.id&&cloudMayApply()&&canonical(store.get(RIDER_KEY,null))===canonical(local)&&sameSettings(readSettings(store),mine);
  const token=canonical([user.id,local,remote?.revision||null,share?mine:null]);
  if(!untouched())throw Error('El perfil cambió durante la sincronización. Vuelve a intentarlo.');
  const validPrefer=manual&&SYNC.profileConflict?.token===token?prefer:null;
  const {action}=decideGarageSync(local,remote,base,validPrefer);
  // Sin permiso, lo que otro dispositivo haya guardado se deja como está.
  const own=share?mergeSettings(mine,remote?.settings,base?.settings,validPrefer):{value:remote?.settings,conflicts:[]};
  if(action==='conflict'||own.conflicts.length){
    const names=[...(action==='conflict'?['Mis datos y Mi garaje']:[]),...own.conflicts.map(settingName)];
    SYNC.profileConflict={token,missing:!remote,names};
    throw Error('Hay versiones distintas de '+names.join(', ')+'. Elige cuál conservar.');
  }
  if(action==='none'&&(!share||sameSettings(own.value,{}))){SYNC.profileConflict=null;return;}
  const garage=action==='download'?remote.garage:normalizeGarage(local);
  const result=action!=='download'||share&&!sameSettings(own.value,remote.settings)?await c.writeGarage(remote?.revision||null,garage,own.value):remote;
  if(!untouched())throw Error('El perfil local cambió. Se conserva; vuelve a sincronizar.');
  if(action==='download'&&!store.set(RIDER_KEY,result.garage))throw Error('No se pudo guardar el perfil recuperado en este dispositivo.');
  if(share){const failed=writeSettings(store,own.value);if(failed.length)throw Error('No se pudo guardar en este dispositivo: '+failed.join(', ')+'.');}
  if(!store.set(garageBaseKey(user.id),result))throw Error('No se pudo registrar la copia del perfil.');
  SYNC.profileConflict=null;
}
async function cloudCycle({prefer=null,manual=false,restore=null,profilePrefer=null}={}){
  if(SYNC.busy||!cloudConfigured()||!cloudMayApply())return;
  if(!manual&&(Date.now()<SYNC.retryAt||navigator.onLine===false))return;
  const c=cloudClient(),user=c.who();if(!user||(!manual&&!SYNC.auto))return;
  SYNC.busy=true;SYNC.error=false;cloudRefresh();
  try{
    const previous=await routeDB.get('syncmeta',user.id),before=await cloudCapture();
    // Antes de cualquier lectura o escritura remota, impedir que otra cuenta
    // pueda recibir la biblioteca local de un usuario anterior.
    if(c.who()?.id!==user.id)throw Error('La cuenta ha cambiado. Identifícate de nuevo.');
    await routeDB.bindCloudLibrary(user.id);
    // Independent from route snapshots; a failed profile sync must not stop route backup.
    let profileError='';
    try{await syncRiderGarage(c,user,{prefer:profilePrefer,manual});}catch(e){profileError=e.message;}
    const profileSuffix=profileError?' · Perfil/garaje: '+profileError:'';
    const available=await c.peek();
    if(previous&&(available?.revision||0)===previous.revision&&(available?.generation||null)===(previous.generation||null)&&manifestEqual(before.manifest,previous.manifest)&&!SYNC.conflict&&(!CLOUD_CONFIG.revisionGuard||previous.guarded===CLOUD_CONFIG.revisionGuard)){
      SYNC.last=previous.at;SYNC.message='Biblioteca al día.'+profileSuffix;SYNC.error=!!profileError;SYNC.failures=0;SYNC.retryAt=0;cloudConsent(true);return;
    }
    let rev=available,result=knownCloudMerge(previous,available,before,{blocked:!CLOUD_CONFIG.revisionGuard||previous?.guarded!==CLOUD_CONFIG.revisionGuard||!!(SYNC.conflict||SYNC.recovery)});
    const incremental=result; // only the proven common-revision fast path
    if(!result){
      const remote=available===null?null:await c.read();
      const cloud=remote?.snapshot||emptyBackup();rev=remote?{revision:remote.revision,generation:remote.generation}:null;
      const resetBase=!!previous?.revision&&(!remote||remote.generation!==previous.generation);
      if(resetBase){
        const recovery=canonical([user.id,previous.revision,previous.generation,rev]);
        cloudConsent(false);
        if(!manual||restore!==recovery){
          SYNC.recovery=recovery;SYNC.conflict=null;SYNC.remote=null;
          throw Error('La copia de nube fue eliminada o recreada. Se conservan tus rutas locales. Confirma la recuperación para combinar las bibliotecas desde cero.');
        }
      }else SYNC.recovery=null;
      const base=resetBase?{}:previous?.manifest||{};
      const merged=await mergeCloud(base,before.snapshot,cloud);
      result=merged;
      if(merged.conflicts.length){
        const token=canonical([rev,merged.localManifest,merged.remoteManifest]);
        const old=SYNC.conflict;
        SYNC.conflict={items:merged.conflicts,token};SYNC.remote=cloud;cloudConsent(false);
        if(!prefer||old?.token!==token){SYNC.message='Revisa las versiones antes de elegir.';return;}
        result=await mergeCloud(base,before.snapshot,cloud,{prefer});
      }
    }
    // Al volver de la petición, no aplicar si alguien ha abierto otra pantalla o hecho cambios.
    if(!cloudMayApply()||!manifestEqual(before.manifest,(await cloudCapture()).manifest))throw Error('La biblioteca cambió durante la sincronización. Vuelve a intentarlo.');
    let version=rev;
    if(!manifestEqual(result.manifest,result.remoteManifest))version=await c.write(rev,result.snapshot,{incremental});
    if(!cloudMayApply()||!manifestEqual(before.manifest,(await cloudCapture()).manifest))throw Error('La biblioteca local cambió. Se conserva; vuelve a sincronizar.');
    if(!manifestEqual(result.manifest,before.manifest))await cloudApply(before,result.snapshot);
    await routeDB.put('syncmeta',{id:user.id,revision:version?.revision||0,generation:version?.generation||null,manifest:result.manifest,guarded:CLOUD_CONFIG.revisionGuard||null,at:Date.now()});
    SYNC.conflict=null;SYNC.remote=null;SYNC.recovery=null;SYNC.last=Date.now();SYNC.message='Biblioteca sincronizada.'+profileSuffix;SYNC.error=!!profileError;SYNC.failures=0;SYNC.retryAt=0;cloudConsent(true);
  }catch(e){SYNC.error=true;SYNC.message=e.message;SYNC.retryAt=Date.now()+cloudRetryDelay(++SYNC.failures);if(!c.who()||e.name==='CloudLibraryOwner'){cloudConsent(false,user.id);SYNC.conflict=null;SYNC.remote=null;SYNC.recovery=null;SYNC.last=null;}}
  finally{SYNC.busy=false;cloudRefresh();if(dialog.open&&dialog.querySelector('.cloud-capacity'))void cloudMeasure();}
}
async function cloudAction(act){
  if(!cloudConfigured()){if(act==='cloud-open')showProfile();return;}
  if(act==='cloud-open'){
    SYNC.fromLibrary=dialog.open&&!!dialog.querySelector('.library-dlg');
    if(!SYNC.error&&!SYNC.conflict&&!SYNC.recovery)SYNC.message='';
    SYNC.usage=null;
    showCloud();
    if(cloudClient().who())void cloudMeasure();
    return;
  }
  if(SYNC.busy)return;
  if(act==='cloud-home'){
    // Mantener el panel abierto. Solo Inicio puede aplicar una copia a la biblioteca.
    returnHome();
    if(!S.track){cloudRefresh();void cloudMeasure();}
    return;
  }
  const c=cloudClient();
  if(act==='cloud-pause'){cloudConsent(false);SYNC.error=false;SYNC.message='Sincronización pausada.';return cloudRefresh();}
  if(act==='cloud-download'&&SYNC.remote){saveBlob('TactikVelo-copia-nube.json',new Blob([JSON.stringify(SYNC.remote)],{type:'application/json'}));return;}
  if(act==='cloud-profile-local'||act==='cloud-profile-remote'){
    const profilePrefer=act==='cloud-profile-local'?'local':'cloud';
    if(SYNC.profileConflict&&confirm('¿Conservar esa versión de '+((SYNC.profileConflict.names||[]).join(', ')||'Mi perfil y Mi garaje')+'? La otra versión se sustituirá.'))return cloudCycle({manual:true,profilePrefer,restore:SYNC.recovery});
    return;
  }
  if(act==='cloud-sync'){
    if(!SYNC.auto&&!confirm('¿Consientes expresamente sincronizar las rutas, estrategias e informes locales con esta cuenta privada, incluidas las ubicaciones y los datos de actividad o de salud que hayas incorporado? La sincronización es opcional: puedes seguir usando la biblioteca local, pausar o eliminar la copia de nube. La biblioteca local quedará vinculada a esta cuenta; para otra cuenta usa otro perfil de navegador.'))return;
    // La recuperación no depende de un texto de estado ni descarta los
    // metadatos anteriores antes de completar una escritura confirmada.
    if(SYNC.recovery&&!confirm('¿Recuperar la copia en la nube combinando tus datos locales y los de la nube actual? No se borrarán rutas únicamente por faltar en una de las copias.'))return;
    const user=c.who();
    if(user&&CLOUD_CONFIG?.pilot!==true&&!store.get(garageConsentKey(user.id),false)&&confirm('¿Guardar también Mi perfil (FTP, masa, forma de bajar, bidón y geles) y Mi garaje en tu cuenta privada y recuperarlos en otros dispositivos? Puedes seguir usándolos solo en este dispositivo si no aceptas.')){
      if(!store.set(garageConsentKey(user.id),true))return toast('No se pudo guardar la autorización.',true);
    }
    if(user&&CLOUD_CONFIG?.pilot!==true&&store.get(garageConsentKey(user.id),false)&&!store.get(settingsConsentKey(user.id),false)&&confirm('¿Guardar también tu despensa, tu hora tipo, tu sudoración, tu equipo de siempre y tus avisos de comida? Si no aceptas, siguen solo en este dispositivo.')){
      if(!store.set(settingsConsentKey(user.id),true))return toast('No se pudo guardar la autorización.',true);
    }
    return cloudCycle({manual:true,restore:SYNC.recovery});
  }
  if(act==='cloud-local'||act==='cloud-remote'){
    const prefer=act==='cloud-local'?'local':'cloud';
    if(confirm('¿Conservar esa versión en los registros en conflicto? Las demás versiones incompatibles no se conservarán en la sincronización. Descarga las copias antes si las necesitas.'))return cloudCycle({manual:true,prefer,restore:SYNC.recovery});
    return;
  }
  if(act==='cloud-erase'&&!confirm('¿Eliminar la copia privada de la nube y desvincular el Garmin? Tus datos locales no se borran. Pausa también la sincronización en otros dispositivos para evitar que vuelvan a subirla.'))return;
  const email=document.getElementById('cloud-mail')?.value?.trim(),otp=document.getElementById('cloud-otp')?.value;
  SYNC.pending=act==='cloud-code'?'Enviando código…':act==='cloud-verify'?'Verificando código…':'Procesando…';
  SYNC.busy=true;SYNC.error=false;cloudRefresh();
  try{
    if(act==='cloud-code'){if(email!==SYNC.mail)SYNC.sent=false;SYNC.mail=email;await c.sendCode(email);SYNC.sent=true;SYNC.message='Revisa tu correo e introduce el código.';}
    else if(act==='cloud-verify'){const user=await c.verifyCode(email,otp);try{const bound=await routeDB.get('syncmeta','__local_cloud_owner__');if(bound&&bound.owner!==user.id)throw Error('Esta biblioteca pertenece a otra cuenta. Usa otro perfil de navegador. No se ha transferido ningún dato.');}catch(e){await c.logout();throw e;}cloudConsent(false);SYNC.conflict=null;SYNC.remote=null;SYNC.recovery=null;SYNC.last=null;SYNC.sent=false;SYNC.profileConflict=null;SYNC.failures=0;SYNC.retryAt=0;SYNC.usage=null;SYNC.message='Sesión iniciada. La sincronización es opcional.';}
    else if(act==='cloud-renew-test'&&CLOUD_CONFIG?.pilot===true){await c.renewSession();await c.peek();SYNC.message='Renovación de sesión validada.';}
    else if(act==='cloud-logout'){cloudConsent(false);await c.logout();SYNC.conflict=null;SYNC.remote=null;SYNC.recovery=null;SYNC.last=null;SYNC.mail='';SYNC.profileConflict=null;SYNC.failures=0;SYNC.retryAt=0;SYNC.usage=null;SYNC.measure++;SYNC.message='Sesión cerrada. Los datos locales siguen aquí.';}
    else if(act==='cloud-erase'){
      let edgeWarning='';
      if(CLOUD_CONFIG?.pilot!==true){
        try{await removeEdgeLink(c,c.who()?.id);}
        catch{edgeWarning=' No se pudo comprobar la eliminación del vínculo de Garmin. Vuelve a intentarlo en Gestionar vínculo.';}
      }
      cloudConsent(false);const user=c.who(),row=await c.read();if(row)await c.erase(row);if(user){const profile=await c.readGarage();if(profile)await c.eraseGarage(profile.revision);store.del(garageBaseKey(user.id));store.del(garageConsentKey(user.id));store.del(settingsConsentKey(user.id));SYNC.profileConflict=null;await routeDB.remove('syncmeta',user.id);}
      SYNC.conflict=null;SYNC.remote=null;SYNC.recovery=null;SYNC.last=null;SYNC.message='Copia de nube eliminada. Biblioteca, perfil y garaje locales conservados.';
      if(edgeWarning){SYNC.message+=edgeWarning;SYNC.error=true;}
    }
  }catch(e){SYNC.error=true;SYNC.message=e.message;}
  finally{
    SYNC.busy=false;SYNC.pending='';cloudRefresh();
    if(act==='cloud-verify'&&c.who()&&dialog.open)void cloudMeasure();
    if(dialog.open&&dialog.querySelector('.cloud-dlg')&&(act==='cloud-code'||act==='cloud-verify')){
      const successfulLogin=act==='cloud-verify'&&!SYNC.error;
      if(successfulLogin&&edgeLogin&&raceSnapshot===edgeLogin.snap){
        const {origin,snap}=edgeLogin;
        edgeLogin=null;
        dialog.setAttribute('aria-label','Preparar el Garmin');
        openRace(raceMode(snap.plan),false,false,origin,3);
        dialog.querySelector('.rd-step[aria-current="step"]')?.focus({preventScroll:true});
        return;
      }
      dialog.querySelector(SYNC.sent?'#cloud-otp':successfulLogin?'button.primary':'#cloud-mail')?.focus();
    }
  }
}
function cloudBoot(){
  if(!cloudConfigured()){refreshAccount();return;}
  const c=cloudClient(),user=c.who();
  try{SYNC.auto=!!user&&sessionStorage.getItem('tv-cloud-auto-'+user.id)==='1';}catch{/* sin persistencia */}
  refreshAccount();
  const check=()=>{if(SYNC.auto&&LIB_READY&&!S.track&&!dialog.open&&document.visibilityState==='visible')void cloudCycle();};
  SYNC.timer=setInterval(check,60000);
  window.addEventListener('online',check);
  dialog.addEventListener('close',check);
  document.addEventListener('visibilitychange',check);
  check();
}

// ---------- Primer menú: track, salida y ritmo ----------
function render() {
  if(S.stage==='strategy')renderStrategyStep();
  else if(S.stage==='plan')renderPlan();
  else renderSetup();
}

// La configuración vive en un borrador local. Las consultas pertenecen a la ruta,
// no al formulario. No copiar los puntos del GPX ni el histórico del ciclista.
function lacksDetail(){
  const field=Wizard.detailField(plannerMode());
  return !!field&&!!S.surf&&(!Array.isArray(S.surf[field])||!!S.surf.lite?.length);
}
function startStepSearches(retry=false){
  if(!S.surfaceAttempted||(retry&&S.sErr))void fetchSurface();
  // Con «Aplicar» también se vuelve a pedir el detalle que falta al motor elegido.
  else if(retry&&!S.sLoading&&S.sources?.surface!==false&&lacksDetail())void fetchSurface(true);
  else if(retry&&needsForest(S.surf))void fetchSurface();
  if(retry&&GUSTS.state==='error'){GUSTS={key:'',members:null,points:[],state:''};askGusts();}
  if(S.view==='completa'){
    if(!S.fountains&&(!S.fErr||retry))void fetchFountains();
    if((!S.services||S.services.partial)&&(!S.svErr||retry))void fetchServices();
  }
}
function stepSnapshot(){
  const {start,pace,bikeChoice,wps,exp,open,feeding,feedMode,view,gph,gphAuto,every,fuel,sources,cutoffs,arrivalGoal,riskOff}=S;
  return {start,pace,bikeChoice,wps,exp,open,feeding,feedMode,view,gph,gphAuto,every,fuel,sources,cutoffs,arrivalGoal,riskOff};
}
function syncStepSources(){
  if(!S.sources.weather){
    forestCtl?.abort();
    weatherCtl?.abort();
    cancelWeatherTools();
    Object.assign(S,{wx:null,wxLoading:false,wxStale:null,wxKey:'',wxErr:'',mud:null,mudErr:null});
  }
  if(!S.sources.surface){
    SURF_CTL?.abort();
    Object.assign(S,{sLoading:false,sErr:'',sProg:'',surfaceAttempted:false,pendingSurface:null});
  }
  if(!S.sources.water){
    fountainCtl?.abort();
    Object.assign(S,{fountains:null,fErr:'',fLoading:false});
  }
  if(!S.sources.services){
    SV_CTL?.abort();
    Object.assign(S,{services:null,svErr:'',svProg:'',svLoading:false});
  }
}
function restoreStep(before){
  Object.assign(S,before);
  syncStepSources();
  BKEY=null;WMEMO=null;pvChecked=null;
  retime();
}
function stepTimeline(){
  return referenceTimeline(plannerMode())||S.tl;
}
function stepMetrics(tl){
  if(!tl||!(tl.total>0))return {ready:false,duration:'—',arrival:'—',work:''};
  const work=routeWork(tl)?.total, np=R.rideLoad(tl.seg,S.pace.ftp)?.np;
  return {ready:true,np:Number.isFinite(np)?int(np)+' W':'',duration:clockDuration(tl.total)+' h',arrival:pvClock(S.start+Math.round(tl.total/60000)*60000),
    work:Number.isFinite(work)?int(work)+' kJ':''};
}
function stepDelta(before,after){
  const n=Math.round(after/60000)-Math.round(before/60000);
  return !n?'Sin cambios de un minuto o más':(n>0?'+':'−')+Math.abs(n)+' min';
}
function stepMode(view){
  S.view=view;
  const was=S.feeding;
  S.feeding=view!=='sencilla'||S.stepSession.before.feeding||officialOnly();
  if(!S.feeding)S.exp.tomas=false;
  else if(!was)S.exp.tomas=S.stepSession.before.feeding?S.stepSession.before.exp.tomas:true;
  BKEY=null;WMEMO=null;
  retime();update();startStepSearches();
}
// ---------- Varias estrategias para la misma ruta ----------
/** Cifras con las que se compara una estrategia. */
function strategyFacts(){
  const tl=stepTimeline(),load=R.rideLoad(tl.seg,S.pace.ftp),meals=S.feeding?feeding():[];
  return {total:tl.total,leave:dayShort(S.start)+' '+hm(S.start),arrive:pvClock(S.start+tl.total),intent:R.INTENTS[S.pace.intent]?.label||'Personalizado',engine:engineName(),
    np:load?.np??null,kj:routeWork(tl)?.total??null,climbs:(S.pace.climbs||[]).filter(c=>!!c.rev===!!S.reversed).length,stopped:tl.total-tl.moving,stops:S.wps.filter(w=>w.type==='oficial'||w.stop>0).length,
    ...(S.feeding?{refills:refillsNow().length,bottles:fuel().bottles.length,meals:meals.length,carbs:officialOnly()?null:nutriHc(),gph:officialOnly()?null:S.gph}:{})};
}
const nutriHc=()=>R.fuelTotals(feeding(),foodsById(),S.tl.total,{gph:S.gph,drink:drinkObj()}).hc;
const strategyName=()=>S.strategyName||nextName(S.versions.map(v=>v.name));
/** La estrategia de ahora, entera, para guardarla junto a la ruta. */
const strategyVersion=()=>({id:'e'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),name:strategyName(),at:Date.now(),
  plan:planCopy(Object.fromEntries(STRATEGY_KEYS.map(k=>[k,S[k]??null]))),facts:strategyFacts()});
/** Vuelve a lo que propone la app para esta ruta. Se quedan el recorrido, los puestos del archivo, tu bici, la intensidad, la salida y los nombres. */
function clearStrategy(){
  const {climbs,...pace}=R.applyGoal(S.pace,'');
  S.pace={...pace,intent:pace.intent==='custom'?'z2':pace.intent,refillMin:0,stopMin:0,drift:{on:false,afterH:4,afterKm:100,pct:5}};
  Object.assign(S,{wps:S.wps.filter(w=>w.file).map(({d,type,name,gpxLabel})=>({d,type,name,...(gpxLabel?{gpxLabel}:{}),water:true,food:'no',file:true})),fuel:S.fuel&&(sweatChoice()!=='auto'||S.fuel.saltSweat)?{...FUEL_DEF(),sweat:sweatChoice()||'auto',saltSweat:S.fuel.saltSweat||null}:null,feedMode:'smart',every:30,gph:80,gphAuto:true,cutoffs:[],arrivalGoal:null,riskOff:{},exp:exportSettings()});
  applyWorkPreference();
}
/** En la pantalla de estrategia: seguir con la de ahora o empezar otra. */
function stepFresh(on){
  const session=S.stepSession,{start,view,sources}=S;
  if(!session?.editing||!!session.fresh===on)return;
  if(on&&S.versions.length>=STRATEGIES_MAX)return toast('Ya tienes '+STRATEGIES_MAX+' estrategias guardadas. Borra una en «Mis estrategias».',true);
  Object.assign(S,planCopy(session.before),{start,view,sources});
  if(on)clearStrategy();
  session.fresh=on;Object.assign(session,stepPreferences());
  stepMode(view);
}
function openMyStrategies(tab='mias',done=null){
  if(BOOK?.view)return leaveBook('!strategy');
  if(afterClose(()=>openMyStrategies(tab,done)))return;
  if(!S.track||!S.tl||S.stage!=='plan')return;
  closeMenu();if(dialog.open)dialog.close();
  const data=()=>({name:strategyName(),facts:strategyFacts(),saved:S.versions,info:tacticInfoHtml()}),find=id=>S.versions.find(v=>v.id===id);
  openStrategies({tab,data,say:toast,check:strategyCheck,go:plannerLink,onExit:()=>done?.(),run(op,id,value){
    if(op==='apply')return strategyApply()===true;
    if(op==='paradas'){setTimeout(()=>plannerLink('f-paradas'));return true;}
    if(op==='tomas'||op==='todo'){
      const own=tacticaOwn(),lost=op==='tomas'?'tus tomas':own.join(', ');
      if(own.length&&!confirm('Vas a perder '+lost+'. ¿Seguir?'))return false;
      setTimeout(()=>tacticaRun(op==='tomas'?'tomas':'all'));return true;
    }
    if(op==='name'){
      if(id)S.versions=S.versions.map(v=>v.id===id?{...v,name:plain(value).slice(0,40)}:v);else S.strategyName=plain(value).slice(0,40);
      saveLast();renderTop();return false;
    }
    if(op==='copy'){
      const copy=strategyVersion();
      S.versions=[...S.versions,copy];S.strategyName=nextName(S.versions.map(v=>v.name));
      saveLast();renderTop();toast('Guardada como «'+copy.name+'». Sigues con «'+S.strategyName+'».');return false;
    }
    if(op==='fresh'){setTimeout(()=>{enterStrategyStep();stepFresh(true);});return true;}
    const v=find(id);if(!v)return false;
    if(op==='del'){
      if(!confirm('¿Borrar «'+v.name+'»? No se puede recuperar.'))return false;
      S.versions=S.versions.filter(x=>x!==v);saveLast();renderTop();return false;
    }
    if(op==='use'){
      const mine=strategyVersion();
      S.versions=S.versions.map(x=>x===v?mine:x);S.strategyName=v.name;
      Object.assign(S,planCopy(v.plan));saveLast();
      const r=libraryRoutes().find(x=>x.id===S.id),plan=planCopy(recentPlan(S.id));
      setTimeout(()=>{S.id=null;openRoute(r?.name||S.name,r?.pts||S.raw,{...plan,...planCopy(v.plan),stage:'plan',dem:r?.dem??S.dem});window.scrollTo(0,0);toast('Usas «'+v.name+'». La anterior está en Mis estrategias.');});
      return true;
    }
    return false;
  }});
}
/** Bidón y productos que se pueden fijar al crear la estrategia. */
function stepPreferences(){
  const F=fuel(),saved=riderGarage().habits;
  const fixedBottle=F.bottlesMode==='smart'&&(F.bottleSize!=null||F.habits?.bottleHc!=null),fixedFood=!!F.habits?.gels?.length;
  return {personalized:S.pace.intent==='custom'||fixedBottle||fixedFood,
    fixedBottle,fixedFood,autoIntent:S.pace.intent==='custom'?'z2':S.pace.intent,autoFtp:S.pace.ftp,autoFtpOk:S.pace.ok?.ftp,
    bottlePreference:fixedBottle?{ml:F.bottleSize||F.habits?.ml||600,bottleHc:F.habits?.bottleHc??null,count:F.habits?.count}:saved||{ml:600,bottleHc:null,standard:true},
    foodPreference:fixedFood?F.habits.gels:saved?.gels};
}
function enterStrategyStep(){
  if(!S.track||!S.tl||S.stepSession||S.raceView||strategyBusy?.route===S.id)return;
  const editing=S.stage==='plan';
  if(!editing)saveLast();
  const before=stepSnapshot();
  S.stepSession={editing,before,total:stepTimeline().total,...stepPreferences(),
    // Si se empieza otra, la de ahora se guarda como estaba al entrar.
    current:editing?strategyVersion():null,
    weather:{wx:S.wx,wxKey:S.wxKey,wxStale:S.wxStale,wxErr:S.wxErr},pending:S.pendingSurface};
  Object.assign(S,planCopy(before));
  S.stage='strategy';
  // Se entra con las ventanas cerradas: su fila ya resume lo que hay dentro.
  delete S.open['step-scenarios'];delete S.open['step-confidence'];
  planChrome(false);
  fuel();
  stepMode(editing?S.view:'sencilla');
  headHeight();window.scrollTo(0,0);
  document.getElementById('strategy-step-title')?.focus({preventScroll:true});
}
function finishStep(save){
  const session=S.stepSession;
  if(!session)return;
  if(save){
    const selected=strategyEvaluate(S.start);
    if(!commitStrategy(selected,strategyStatus(selected),true))return toast('Revisa la ruta y el horario antes de guardar.',true);
    SMART_UNDO.stepBefore=session.before;weatherTableMode='';
    if(session.fresh){
      S.versions=[...S.versions,session.current];S.strategyName=nextName(S.versions.map(v=>v.name));
      store.del(K_INV(S.id));SMART_UNDO.fresh=session.current;
      toast('Estrategia nueva creada. «'+session.current.name+'» está en Mis estrategias.');
    }
    if(session.surface){SMART_UNDO.surfaceBefore={surf:session.surface.surf};rememberSurface(surfKey(),S.surf);}
    if(S.sources.surface&&S.sLoading&&S.surf)rememberSurface(surfKey(),S.surf);
    S.newWorkRoute=false;S.stage='plan';
    if(!session.editing||session.fresh)startHistory('Estrategia creada',true);
  }else{
    if(S.start!==session.before.start||!S.sources.weather){
      weatherCtl?.abort();S.wxLoading=false;Object.assign(S,session.weather);
    }
    if(session.surface){S.surf=session.surface.surf;S.pendingSurface=session.surface.pending;}
    S.pendingSurface??=session.pending;
    restoreStep(session.before);
    S.stage=session.editing?'plan':'setup';
  }
  S.stepSession=null;
  render();window.scrollTo(0,0);
  if(!save&&!S.wxLoading)void fetchWeather();
  const first=save&&main.querySelector('.pv-result');
  (first||main.querySelector(S.stage==='plan'?'[data-act="step-configure"]':'[data-act="go"]'))?.focus({preventScroll:true});
}
function planDiagnostics(){
  const {name,rows}=plannerWeather();
  const astraTerrain=activeEngine()==='astra'?astraFor():null;
  return Wizard.diagnostics({...S,along:rows,astraTerrain,forestLoading:fetchingForest(),environment:environmentFor(rows),weatherLabel:name,gusts:GUSTS.key===wxKeyNow()?GUSTS:null},rawSurfaceSegments(),timeCal().n,paceQ().allOk,stepTimeline());
}
function stepDiagnostics(){
  const engine=S.exp.engine==='slow'?activeEngine():plannerMode(),motion=engine==='motion'||engine==='road';
  if(motion&&S.sources?.weather!==false)askGusts();
  return planDiagnostics();
}
/** Datos de esta ruta que explican qué aporta cada motor. */
function engineWhy(key,pace){
  const central=(S.tlCentral||S.tl)?.total;
  if(key==='slow'){
    const model=chosenModel()||S.autoKey,base=model?referenceTimeline(model)?.total:central;
    return S.tlSlow&&base?engineReason(key,{slow:S.tlSlow.total,central:base,name:REFERENCES[model]}):'';
  }
  const study=key==='mtb'?mtbFor():key==='mtb2'?mtb2For():key==='astra'?astraFor(pace):key==='precision'?precisionFor():key==='motion'||key==='road'?motionFor(key):null;
  return engineReason(key,{study,loading:!!S.sLoading,hasEle:S.track.hasEle,trail:pace.mtbTrail,company:pace.company,
    climbs:S.climbs.filter(c=>c.kind==='puerto').length,wind:!!S.wx&&!S.wxStale&&S.wxKey===wxKeyNow()});
}
/** Horario que tendría el plan con otro motor. Si hay rellenos automáticos, las paradas pueden cambiar con él:
 *  se previsualiza sobre una copia, sin modificar los bidones de la ruta. */
const enginePreviews=new WeakMap();
function engineTimeline(key,pace=S.pace){
  const tl=referenceTimeline(key);
  if(!tl||pace===S.pace&&(S.exp.engine===key||!(S.pace.estimatedPauses===true||S.feeding&&S.pace.refillMin>0&&drinkMode()==='smart')))return tl;
  const saved=enginePreviews.get(tl),stamp=JSON.stringify([S.fuel,S.feeding,S.view]);
  if(saved?.pace===pace&&saved.plan===S.tl&&saved.stamp===stamp)return saved.value;
  const preview=strategyEvaluate(S.start,key,true,pace),value=preview.engine===key?preview.timeline:null;
  enginePreviews.set(tl,{pace,plan:S.tl,stamp,value});
  return value;
}
function marginChoice(){
  if(!S.tlSlow)return '';
  const model=chosenModel()||S.autoKey,base=model&&referenceTimeline(model);
  const added=base?stepDelta(base.total,S.tlSlow.total):'';
  return `<label class="engine-choice is-auto engine-margin"><input type="checkbox" name="conservative" ${S.exp.engine==='slow'?'checked':''}>
    <span><b>Margen conservador</b><small>${added} · Llegada ${stepMetrics(S.tlSlow).arrival}. Solo amplía el tiempo en marcha.</small></span></label>`;
}
function stepScenarios(choice=S.pace){
  const advice=adviceNow(),selected=chosenModel();
  const models=availableModes().filter(key=>key!=='mtb'||!advice.legacyMtb||selected===key).map(key=>{
    const pace=enginePace(key,choice);
    return {key,name:REFERENCES[key],why:engineWhy(key,pace),...stepMetrics(engineTimeline(key,pace))};
  });
  const margin=`<label class="check"><input type="checkbox" name="conservative" ${S.exp.engine==='slow'?'checked':''}>
    <span>Margen conservador · +${Math.round((S.timeRange.slowFactor-1)*100)} % en marcha. Se mantienen las paradas.</span></label>`;
  return Wizard.scenariosHtml(models,selected,advice)+margin;
}
const routeGrounds=()=>groundParts(surfSegs(),surfQuality());
/** Motor que mejor encaja con la bici, el terreno y las salidas incluidas. Se mide con el Central para que no dependa del elegido. */
function adviceNow(){
  const own=ownErrors(S.pace,{motion:motionHistory,mtb:mtbHistory});
  const terrain=trailTime(S.track.points,S.tlCentral||S.tl,routeGrounds()),kind=routeKind(S.pace,terrain,S.track.points);
  const paired=contestErrors(S.pace,kind,contestHistory,Math.min(S.start,Date.now()));
  return {...recommendEngine({pace:S.pace,...terrain,loading:!!S.sLoading,own,paired,kind}),own,paired,kind};
}
/** Ventana «Elegir motor»: qué recomienda la app y qué gana o pierde cada motor frente al que usa el plan. */
function stepEngines(){
  const selected=chosenModel(),advice=adviceNow(),open=isOpen('step-scenarios');
  const detail=advice.key===selected?'Es el recomendado para esta ruta':'Recomendado: '+REFERENCES[advice.key];
  if(!open)return {detail};
  const expanded=!!S.stepSession?.enginesExpanded;
  const header=engineAdvice(advice,{pace:S.pace,selected,own:advice.own,compare:true,expanded,
    metrics:stepMetrics(engineTimeline(advice.key))})+marginChoice();
  if(!expanded){
    const settings=trailEngine(selected)?mtbTrailSelector(S.pace,true):selected==='road'?companySelector(S.pace,true):'';
    return {detail,open,body:header+settings};
  }
  const points=S.track.points,grounds=routeGrounds(),plan=stepTimeline(),load=tl=>R.rideLoad(tl.seg,S.pace.ftp);
  const from={key:plannerMode(),tl:plan,load:load(plan),...(selected?{note:'elegido'}:{name:'Automático'})};
  const pick=(key,text)=>`<input type="radio" name="engine" value="${key}" aria-label="${text}"${key===selected?' checked':''}>`;
  const keys=availableModes();
  if(advice.legacyMtb)keys.sort((a,b)=>Number(a==='mtb')-Number(b==='mtb'));
  const rows=keys.map(key=>{
    const tl=engineTimeline(key),active=key===selected;
    if(!tl)return '';
    const lead=active?engineTraits(key,S.pace):engineComparison({points,grounds,from,paired:advice.paired,to:{key,tl,load:load(tl)},pace:S.pace,arrival:mtbClock})+
      `<button type="button" class="tv-action" data-act="step-pick" data-engine="${key}">Usar ${REFERENCES[key]}</button>`;
    const option=!active?'':trailEngine(key)?mtbTrailSelector(S.pace,true):key==='road'?companySelector(S.pace,true):'';
    return `<div class="engine-choice"><label>${pick(key,'Usar '+REFERENCES[key])}</label>
      ${engineRow(key,{tag:active?'Elegido':'',mark:key===advice.key?'Recomendado':key==='mtb'&&advice.legacyMtb?'Histórico':'',total:tl.total,base:plan.total,reference:active?(S.exp.engine==='slow'?'sin margen':'tu plan'):'',lead})}${option}</div>`;
  });
  return {detail,open,body:header+`
      <p class="hint">Elige un motor o abre sus detalles. Los tiempos se comparan sin añadir margen a las alternativas.</p>
      <div class="engine-choices" role="radiogroup" aria-label="Motor del plan">
        <label class="engine-choice is-auto">${pick('','Automático')}<span><b>Automático</b><small>Horario del motor recomendado (${referenceLabel(advice.key)}), con margen para agua y comida.</small></span></label>
        ${rows.join('')}</div>`+engineGuide(isOpen('engine-guide'))};
}
/** Ventana «Confianza»: qué datos hay, qué aporta cada uno y qué falta. La misma lectura sirve en Ruta y en la vista rápida. */
function confidenceNow(d=planDiagnostics()){
  const p=S.pace,cal=timeCal(),engine=S.exp.engine==='slow'?activeEngine():plannerMode(),q=paceQ();
  const key=R.timeCalibrationKey(p),partial=R.terrainCalibrationKey(p),valid=timeRows().filter(r=>typeof r?.id==='string');
  const ids=test=>new Set(valid.filter(test).map(r=>r.id)),here=ids(r=>r.key===key),used=ids(r=>r.key===key||r.key===partial);
  const values={ftp:p.ftp+' W',watts:p.pFlat+' W en llano y '+p.pClimb+' W en subida',kg:p.rider+' kg y '+p.bike+' kg de bici',profile:R.BIKE_PROFILES[p.profile]?.label};
  const motion=engine==='motion'||engine==='road'?motionFor(engine):null;
  return confidenceView({level:d.confidence,engine,learned:motion?.learning?.n||0,
    surface:{coverage:d.coverage,loading:!!S.sLoading,off:!d.prefs.surface,manual:d.prefs.ground!=='auto',fallback:surfaceFallback()},
    elevation:{hasEle:S.track.hasEle,noise:S.track.quality?.noise||0,dem:S.eleSrc==='dem'},
    weather:{weather:d.weatherCoverage,stale:d.stale,loading:!!S.wxLoading,off:!d.prefs.weather},
    pace:q.items.map(i=>({id:i.id,value:values[i.id],text:i.fix.ok?'':i.text})),
    rides:{n:cal.n,all:here.size,other:ids(r=>!used.has(r.id)).size,factor:cal.factor,typical:cal.accuracy?.medianAbs??null}});
}
/** Cómo se calcula lo que el mapa no confirma. */
function surfaceFallback(){
  const mtb=S.pace.terrain==='mtb',gravel=S.pace.terrain==='gravel';
  if(activeEngine()==='astra')return 'como tierra, según la pendiente y las curvas';
  if(S.tl.motion)return mtb?'entre pista y sendero':gravel?'como pista sin clasificar':'como asfalto';
  if(S.tl.surface?.coverage)return 'según el firme conocido';
  return mtb?'como 80 % pista y 20 % sendero':gravel?'como pista':'como asfalto';
}
function stepConfidence(d){
  const view=confidenceNow(d),open=isOpen('step-confidence');
  if(!open)return {detail:confidencePath(view)};
  const pending=new Set(view.items.filter(i=>!i.ok).map(i=>i.key));
  const button=(act,text)=>`<button type="button" class="tv-action" data-act="${act}">${text}</button>`;
  return {detail:confidencePath(view),open,body:confidenceBody(view,'<div class="confidence-actions">'+
    (pending.has('rides')?button('analytics-open','Incluir actividades en Analytics'):'')+
    (paceQ().items.some(i=>i.fix.ok)?button('pace-ok','Mis datos son correctos'):'')+
    (pending.has('surface')||pending.has('weather')?button('step-data','Revisar datos y buscadores'):'')+'</div>')};
}
/** Elige un motor en la configuración. Solo cambia el borrador: el plan se guarda con «Actualizar estrategia». */
function pickEngine(key,choice=S.pace,margin=S.exp.engine==='slow'){
  if(S.stage!=='strategy')return;
  if(key&&key!=='slow'&&(!availableModes().includes(key)||!referenceTimeline(key)))return toast('Ese motor no está disponible en esta ruta.',true);
  S.pace=enginePace(key,choice);selectEngine(S.exp,key,margin);
  BKEY=null;WMEMO=null;retime({engineOnly:true});update();
}
const scenarioChoice=form=>({mtbTrail:form.elements.mtbTrail?.value,company:form.elements.company?.value});
// Al llegar datos de firme o tiempo se conserva la selección en curso.
// El desplegable nativo sigue montado y mantiene el foco de teclado.
function refreshScenarios(form){
  const choice=form.elements.scenario.value;
  const group=form.querySelector('.step-scenarios');
  const focused=group.contains(document.activeElement);
  const next=document.createElement('template');
  next.innerHTML=stepScenarios(scenarioChoice(form));
  group.replaceWith(next.content.querySelector('.step-scenarios'));
  if(choice)form.elements.scenario.value=choice;
  if(focused)form.querySelector('[name=scenario]:checked')?.focus({preventScroll:true});
}
// Desde la ruta guardada hay una sola confirmación. Se evalúa sobre una
// copia y solo se publica si el horario sigue disponible con la bici actual.
function applyEngine(key,pace,margin=false){
  if(key&&key!=='slow'&&!availableModes(pace).includes(key))return false;
  const before=planCopy(stepSnapshot());
  const selected=strategyEvaluate(S.start,key,false,pace,margin);
  if((selected.exp.engine||'')!==(margin?'slow':key)||margin&&chosenModel(selected.exp)!==key)return false;
  const status=strategyStatus(selected);
  if(!status.canSave)return false;
  if(!commitStrategy(selected,status,S.strategyLock,true))return false;
  SMART_UNDO.stepBefore=before;
  weatherTableMode='';
  document.querySelector('#top [data-act="step-engine"]')?.focus({preventScroll:true});
  return true;
}
const selectOpen=()=>{try{return !!main.querySelector('select:open');}catch{return false;}}; // sin soporte de :open no se puede saber
/** Selector del control enfocado, para devolverle el foco al volver a pintar la configuración. */
function stepFocusKey(el){
  const {act,engine,stepPreference}=el.dataset;
  if(act)return `[data-act="${act}"]${engine?`[data-engine="${engine}"]`:''}`;
  if(stepPreference)return `[data-step-preference="${stepPreference}"]`;
  if(el.localName==='summary'&&el.parentElement.dataset.sec)return `[data-sec="${el.parentElement.dataset.sec}"] > summary`;
  return el.name?`[name="${el.name}"]${el.type==='radio'?`[value="${el.value}"]`:''}`:'';
}
/** Abre una ventana de la configuración, desde la propia pantalla o desde el Planner. */
function openStepWindow(key){
  if(dialog.open)dialog.close();
  if(S.stage!=='strategy')enterStrategyStep();
  if(S.stage!=='strategy')return;
  if(key==='scenarios')S.stepSession.enginesExpanded=true;
  S.open['step-'+key]=true;store.set('tv-open',S.open);
  renderStrategyStep();
  const summary=main.querySelector(`[data-sec="step-${key}"] > summary`);
  summary?.focus({preventScroll:true});summary?.scrollIntoView({block:'start'});
}
function renderStrategyStep(){
  const session=S.stepSession;
  if(!session)return;
  // Un desplegable nativo abierto se cerraría al volver a pintar: se espera a que se elija.
  clearTimeout(session.wait);
  if(selectOpen()){session.wait=setTimeout(renderStrategyStep,400);return;}
  const active=main.contains(document.activeElement)?document.activeElement:null,focused=active&&stepFocusKey(active);
  const box=active?.closest('.ss-fold')?.dataset.sec; // si el control desaparece, el foco sigue en su ventana
  const t=S.track,tl=stepTimeline(),d=stepDiagnostics(),metrics=stepMetrics(tl);
  main.innerHTML=strategyStepHtml({...metrics,...d,scenario:engineName(),engines:stepEngines(),trust:stepConfidence(d),view:S.view,manual:session.personalized,
    name:S.name,format:S.routeFormat,km:km(t.distance),ascent:t.hasEle?int(t.gain):'—',
    climbs:t.hasEle?S.climbs.filter(c=>c.kind==='puerto').length:'—',profile:Wizard.profileOf(t),
    editing:session.editing,fresh:!!session.fresh,currentName:session.current?.name||'',disabled:!metrics.ready,
    fixedPace:S.pace.intent==='custom',fixedBottle:session.fixedBottle,fixedFood:session.fixedFood,
    bottleAvailable:!!session.bottlePreference&&S.fuel.bottlesMode==='smart',
    foodAvailable:!!session.foodPreference?.length&&!S.fuel.tomas&&!S.fuel.hourOn&&!S.fuel.onlyStock,
    bottleLabel:S.fuel.bottlesMode!=='smart'?'Configuración de esta ruta':session.bottlePreference?(session.bottlePreference.count?session.bottlePreference.count+' × ':'')+session.bottlePreference.ml+' ml'+(session.bottlePreference.standard?' · tamaño estándar':'')+(session.bottlePreference.bottleHc==null?'':' · '+session.bottlePreference.bottleHc+' g/bidón'):'',
    foodLabel:S.fuel.tomas||S.fuel.hourOn||S.fuel.onlyStock?'Configuración de esta ruta':session.foodPreference?.length?session.foodPreference.map(g=>g.name).join(' · '):'',
    official:officialOnly(),
    delta:!session.editing?surfaceEffect(tl):tl.total!==session.total?stepDelta(session.total,tl.total)+' respecto al plan guardado':''});
  if(focused)(main.querySelector(focused)||box&&main.querySelector(`[data-sec="${box}"] > summary`))?.focus({preventScroll:true});
  // Renovar solo los estados del cuadro abierto, sin pisar campos aún sin aplicar.
  const panel=dialog.open&&dialog.querySelector('[data-step-panel]');
  if(!panel)return;
  const kind=panel.dataset.stepPanel;
  if(!['data','weather'].includes(kind))return;
  const body=panel.querySelector('.step-body');
  const doc=document.createElement('div');doc.innerHTML=Wizard.statusHtml(d,kind);
  for(const selector of ['.step-list','.step-extra','[role="status"]','.step-label + .step-note']){
    const next=doc.querySelector(selector);
    if(next)body.querySelector(selector)?.replaceWith(next);
  }
}
function applyStepSources(form,data){
  const prefs=Wizard.preferences(S.sources);
  for(const name of ['surface','weather','water','services']){
    if(form.elements.namedItem(name))prefs[name]=data.has(name);
  }
  if(data.has('ground'))prefs.ground=data.get('ground');
  S.sources=Wizard.preferences(prefs);
  syncStepSources();
}
function applyStepHabits(){
  const session=S.stepSession,F=fuel(),b=session.fixedBottle?session.bottlePreference:null;
  if(officialOnly())return;
  const gels=session.fixedFood?session.foodPreference||[]:[];
  setRouteHabits(F,b||gels.length?{ml:b?.ml||600,bottleHc:b?.bottleHc??null,gels,count:b?.count}:null);
  if(F.bottlesMode==='smart')F.bottleSize=b?.ml??null;
}
function resetStepPace(){
  const session=S.stepSession;
  if(S.pace.intent==='custom'){
    S.pace={...S.pace,intent:session.autoIntent||'z2'};
    const g=riderGarage(),b=g.bikes.find(x=>x.id===S.bikeChoice?.id),ftp=b?.ftp??g.rider.ftp;
    S.pace.ftp=ftp??session.autoFtp;S.pace.ok={...S.pace.ok,ftp:ftp!=null||!!session.autoFtpOk};
  }
}
function stepPlanning(personalized){
  const session=S.stepSession;
  if(session.personalized===personalized)return;
  session.personalized=personalized;
  if(!personalized){
    resetStepPace();
    session.fixedBottle=session.fixedFood=false;
    applyStepHabits();
  }
  BKEY=null;WMEMO=null;retime();update();
}
function stepPreference(key,checked){
  const session=S.stepSession;
  if(S.stage!=='strategy'||!session?.personalized)return;
  if(key==='pace'){
    if(checked){
      renderStrategyStep();
      dialog.addEventListener('close',()=>main.querySelector('[data-step-preference=pace]')?.focus({preventScroll:true}),{once:true});
      return stepPanel('manual');
    }
    resetStepPace();
  }else if(!officialOnly()){
    if(key==='bottle'&&session.bottlePreference&&fuel().bottlesMode==='smart')session.fixedBottle=checked;
    if(key==='food'&&session.foodPreference?.length&&!fuel().tomas&&!fuel().hourOn&&!fuel().onlyStock)session.fixedFood=checked;
    applyStepHabits();
  }
  BKEY=null;WMEMO=null;retime();update();
  main.querySelector('[data-step-preference="'+key+'"]')?.focus({preventScroll:true});
}
function stepPanel(kind){
  const titles={pace:'Ritmo y potencia',manual:'Potencia manual',auto:'Ritmo automático',rider:'Ciclista y bicicleta',
    weather:'Previsión',nutrition:'Avisos de comida',logistics:'Paradas y servicios',data:'Datos y buscadores',scenarios:'Elegir motor'};
  if(!Object.hasOwn(titles,kind))return;
  // La elección rápida de motor se abre desde el Planner y aplica el cambio en un toque.
  const direct=kind==='scenarios',route=S.id;
  const sources=kind==='data'||kind==='weather';
  if(kind==='nutrition')fuel();
  const content=sources?Wizard.statusHtml(stepDiagnostics(),kind):
    direct?stepScenarios()+mtbTrailSelector(S.pace,trailEngine(chosenModel()))+companySelector(S.pace,chosenModel()==='road'):editorHtml(kind,S,kind==='nutrition'?mealPreviews():null);
  dialog.innerHTML=`<form class="dlg tv-ui step-dialog" data-step-panel="${kind}">
    <h3>${titles[kind]}<button type="button" class="linkbtn" data-act="close" aria-label="Cerrar">${ic('close')}</button></h3>
    <div class="step-body">${content}</div><p role="alert" class="bad" hidden></p>
    <button type="submit" class="tv-action is-primary">${direct?'Aplicar y actualizar estrategia':'Aplicar'}</button>
    ${direct&&S.exp.engine?'<button type="submit" class="linkbtn" name="automatic" value="yes">Volver al modo automático</button>':''}</form>`;
  const form=dialog.querySelector('form');
  bindEditor(kind,form);
  const trailField=form.querySelector('[data-mtb-trail]'),companyField=form.querySelector('[data-road-company]');
  if(trailField||companyField)form.addEventListener('change',e=>{
    if(e.target.name==='scenario'){
      if(trailField)trailField.hidden=!trailEngine(form.elements.scenario.value);
      if(companyField)companyField.hidden=form.elements.scenario.value!=='road';
    }
    if(e.target.name==='mtbTrail'||e.target.name==='company')refreshScenarios(form);
  });
  form.addEventListener('submit',e=>{
    e.preventDefault();
    if(S.stage!==(direct?'plan':'strategy')||S.id!==route||SYNC.applying)return;
    const data=new FormData(form);
    let error='';
    if(sources)applyStepSources(form,data);
    else if(direct){
      const reset=e.submitter?.name==='automatic',key=reset?'':data.get('scenario')||'';
      const margin=!reset&&data.has('conservative');
      const pace=enginePace(key,{mtbTrail:data.get('mtbTrail'),company:data.get('company')});
      if(key!==''&&(!availableModes().includes(key)||!referenceTimeline(key)))error='Elige un motor disponible.';
      else if(applyEngine(key,pace,margin))return;
      else error='La ruta ha cambiado. Revisa la bici y el motor elegido.';
    }else error=applyEditor(kind,S,data);
    if(error){const el=form.querySelector('[role="alert"]');el.textContent=error;el.hidden=false;return;}
    if(kind==='manual')S.stepSession.personalized=true;
    if(kind==='auto'||kind==='pace'&&S.pace.intent!=='custom')S.stepSession.autoIntent=S.pace.intent;
    dialog.close();
    BKEY=null;WMEMO=null;retime();update();
    if(sources){
      if(!S.wxLoading)void fetchWeather();
      startStepSearches(true);
    }
  });
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;
}
function previewSurface(candidate){
  const original=S, caches=[WMEMO,BKEY,BWHY,TMEMO,precisionMemo];
  try{
    S={...original,exp:{...original.exp},evaluating:true,surf:candidate,fuel:planCopy(original.fuel||FUEL_DEF())};
    WMEMO=null;BKEY=null;BWHY=null;TMEMO=null;
    retime();settleRefills();
    return stepTimeline();
  }finally{S=original;[WMEMO,BKEY,BWHY,TMEMO,precisionMemo]=caches;}
}
const surfaceKnown=()=>rawSurfaceSegments().some(g=>g.cls);
/** Lo que mueve la llegada el firme identificado, frente al cálculo sin firme que enseña Nueva ruta. */
let SURFACE_EFFECT={tl:null,surf:null,text:''};
function surfaceEffect(tl){
  if(!surfaceKnown())return '';
  if(SURFACE_EFFECT.tl!==tl||SURFACE_EFFECT.surf!==S.surf){
    const n=Math.round(tl.total/60000)-Math.round(previewSurface(null).total/60000);
    SURFACE_EFFECT={tl,surf:S.surf,text:n?'El firme de la ruta '+(n>0?'suma ':'resta ')+Math.abs(n)+' min a la llegada':''};
  }
  return SURFACE_EFFECT.text&&SURFACE_EFFECT.text+(S.sLoading?', con los tramos recibidos hasta ahora.':'.');
}
function reviewSurface(){
  const pending=S.pendingSurface,draft=S.stage==='strategy';
  if(!pending||pending.key!==surfKey()||!draft&&S.stage!=='plan')return;
  const prev=stepTimeline(),next=previewSurface(pending.candidate);
  const row=(name,tl,surf)=>{
    const m=stepMetrics(tl),coverage=Wizard.surfaceInfo(rawSurfaceSegments(surf),S.track.distance).coverage;
    return `<li class="step-stat"><span><b>${name} · ${Math.round(coverage*100)} % identificado</b><small>Llegada ${m.arrival} · ${m.work}</small></span><strong>${m.duration}</strong></li>`;
  };
  pending.preview=strategyStamp();
  dialog.innerHTML=`<div class="dlg tv-ui step-dialog"><h3>${pending.forestChanged?'Mapa de OpenStreetMap':'Firme de OpenStreetMap'}<button type="button" class="linkbtn" data-act="close" aria-label="Cerrar">${ic('close')}</button></h3>
    <ul class="step-list">${row('Actual',prev,S.surf)}${row(pending.forestChanged?'Con el nuevo mapa':'Con el nuevo firme',next,pending.candidate)}</ul>
    ${pending.forestChanged?'<p class="step-note">Cambia la protección estimada frente al viento en el bosque.</p>':''}
    <p class="step-note">${stepDelta(prev.total,next.total)}. Se mantienen tus vatios, la salida y las paradas manuales. ${draft?'El cambio se guarda al actualizar la estrategia.':'Si aplicas el cambio, revisa los códigos de Garmin.'}</p>
    <button class="tv-action is-primary" data-act="step-apply-data">Aplicar nuevo ${pending.forestChanged?'mapa':'firme'}</button>
    <button class="tv-action" data-act="step-keep-data">Mantener mi plan</button></div>`;
  if(!dialog.open)dialog.showModal();
}
function resolveSurface(apply){
  const pending=S.pendingSurface,draft=S.stage==='strategy';
  if(!pending||pending.key!==surfKey()||!draft&&S.stage!=='plan')return;
  if(apply&&pending.preview!==strategyStamp())return reviewSurface();
  if(draft){
    // En la configuración es un borrador: se guarda con la estrategia y al cancelar vuelve el firme anterior.
    if(apply){S.stepSession.surface??={surf:S.surf,pending};S.surf=pending.candidate;retime();}
    S.pendingSurface=null;update();dialog.close();
    return main.querySelector('[data-sec="step-scenarios"] > summary')?.focus({preventScroll:true});
  }
  if(apply){
    const surf=S.surf;
    S.surf=pending.candidate;
    const selected=strategyEvaluate(S.start),status=strategyStatus(selected);
    if(!status.canSave){S.surf=surf;return toast('No se pudo recalcular el horario.',true);}
    S.pendingSurface=null;
    commitStrategy(selected,status,S.strategyLock);
    SMART_UNDO.surfaceBefore={surf};
    rememberSurface(pending.key,S.surf);
  }else{S.pendingSurface=null;renderTop();}
  dialog.close();
}
function strategyStepAction(action,button){
  if(action==='engine'&&S.stage==='plan'&&!S.raceView&&strategyBusy?.route!==S.id)return stepPanel('scenarios');
  if(action==='configure')return enterStrategyStep();
  // Se abren en la página: la ventana de detalle se cierra antes, y «Volver» la abre donde estaba.
  if(BOOK?.view&&['compare','trust','configure'].includes(action))return BOOK.view.leave('!step-'+action);
  if(action==='compare'||action==='trust')return openStepWindow(action==='compare'?'scenarios':'confidence');
  if(action==='review-data')return reviewSurface();
  if(action==='apply-data'||action==='keep-data')return resolveSurface(action==='apply-data');
  if(S.stage!=='strategy')return;
  if(action==='back'||action==='create'){
    const from=BOOK_BACK?.step?BOOK_BACK:null;
    finishStep(action==='create');BOOK_BACK=action==='back'?from:null;
    if(from&&action==='back')bookReturn();
    return;
  }
  if(action==='start')return startPickerOpen();
  if(action==='keep'||action==='fresh')return stepFresh(action==='fresh');
  if(action==='auto'||action==='manual')return stepPlanning(action==='manual');
  if(action==='list'){
    S.stepSession.enginesExpanded=!S.stepSession.enginesExpanded;
    renderStrategyStep();
    return main.querySelector('[data-act="step-list"]')?.focus({preventScroll:true});
  }
  if(action==='pick'){
    pickEngine(button.dataset.engine);
    // El botón desaparece al aplicarse: el foco pasa al motor elegido y lo deja a la vista.
    return (main.querySelector('[name="engine"]:checked')||main.querySelector('[data-act="step-list"]'))?.focus();
  }
  if(['sencilla','rapida','completa'].includes(action))return stepMode(action);
  return stepPanel(action==='notice'?'data':action);
}

/** Calendario de salida (salida.js). `done`: a qué ventana se vuelve al cerrarlo. */
function startPickerOpen(done=null,tab='elegir'){
  if(BOOK?.view)return leaveBook('!start-calendar');
  if(afterClose(()=>startPickerOpen(done,tab)))return;
  if(!S.track||!S.tl)return;
  closeMenu();if(dialog.open)dialog.close();
  openStart({data:()=>({start:S.start,now:Date.now(),total:stepTimeline()?.total||S.tl.total,weather:S.sources?.weather!==false,
      dark:ms=>sunTimes(ms)?darkMinutes(ms,ms+(stepTimeline()?.total||S.tl.total)):null}),
    // Con el plan creado, «Mejor hora» está en Tiempo.
    tab,best:S.stage==='plan'?null:bestView,host(view){BEST.view=view;if(view)void fetchWeek();},
    apply(ms){S.start=ms;retime();update();void fetchWeather();},
    onExit(){if(done)return done();(pvButton('!start-calendar')||document.querySelector(`[data-act="${tab==='mejor'?'best':'start-calendar'}"]`))?.focus({preventScroll:true});}});
}
function salidaHtml() {
  const day=new Date(S.start).toLocaleDateString('es-ES',{weekday:'short',day:'numeric',month:'short'});
  return nrGroup('Salida')+`<div class="nr-rows">${nrAct('Fecha y hora',`<span class="num">${esc(day)} · ${hm(S.start)}</span>`,'data-act="start-calendar" aria-haspopup="dialog"')}${nrAct('Mejor hora','Buscar','data-act="best"','La que propone el motor por viento, temperatura y luz')}</div>`;
}
/** Filas de «Nueva ruta»: nombre a la izquierda y dato o control a la derecha, como en las ventanas del plan. */
function nrGroup(title,note='') { return `<div class="nr-group"><h3 class="tv-section">${title}</h3><span>${note}</span></div>`; }
function nrAct(name,value,at,note='') { return `<button type="button" class="nr-row" ${at}><span>${name}${note?`<small>${note}</small>`:''}</span><b>${value}</b></button>`; }
function nrPick(name,at,options,note='') { return `<label class="nr-row"><span>${name}${note?`<small>${note}</small>`:''}</span><select ${at}>${options}</select></label>`; }
const paceQ = () => {
  const segs = surfSegs(), known = segs.filter((g) => g.cls !== '').reduce((a, g) => a + g.d1 - g.d0, 0);
  const unpaved = segs.filter((g) => g.cls === 'pista' || g.cls === 'sendero').reduce((a, g) => a + g.d1 - g.d0, 0);
  const cal = timeCal().n>=3;
  return R.paceQuality({ pace: S.pace, calibrated: cal, ridesOther: !cal && timeRows().length>0, eleSrc: S.eleSrc, eleNoise: S.full?.quality?.noise || 0,
    unpavedPct: known >= S.track.distance * 0.5 ? (unpaved / known) * 100 : null });
};
const PQ_FIX = { profile: ['data-profile="gravel"', 'Poner Gravel'], ele: ['data-elesrc="dem"', 'Usar la del terreno'] };
function paceQualityHtml() {
  const q = paceQ();
  const fixBtn = (i) => { const f = i.fix?.profile ? PQ_FIX.profile : i.fix?.ele ? PQ_FIX.ele : null; return f ? `<button type="button" class="rb" ${f[0]}>${f[1]}</button>` : ''; };
  const confirm = q.items.some((i) => i.fix.ok);
  const todo = q.allOk ? '<p class="pq-ok">Todo confirmado. El tiempo sale de tus datos.</p>'
    : `<p class="lbl">Para afinar el tiempo</p><ul>${q.items.map((i) => `<li>${esc(i.text)}</li>`).join('')}</ul>
    <div class="pq-act">${confirm ? '<button type="button" class="rb" data-act="pace-ok">Está bien así</button>' : ''}${q.items.map(fixBtn).join('')}</div>`;
  const tips = q.tips.length ? `<div class="pq-tips">${q.tips.map((i) => `<div class="pq-tip"><div class="info-line">${fixBtn(i) || '<span>Ritmo anterior</span>'}<span data-info-anchor="pq-${i.id}"></span></div><p class="hint info" data-info="pq-${i.id}">${esc(i.text)}</p></div>`).join('')}</div>` : '';
  return `<div class="pq" role="group" aria-label="Ritmo: qué falta y consejos">${todo}${tips}</div>`;
}
function ritmoHtml(setup=false) {
  const p = S.pace, w = watts(), custom = p.intent === 'custom', bp = R.bikePhysics(p), I = R.INTENTS[p.intent] || R.INTENTS.custom;
  const field = (attr, k, v, label, unit, min, max, step = 1) => `<label class="pf"><span class="pf-l">${label}</span><span class="unit"><input type="number" ${attr}="${k}" value="${v}" min="${min}" max="${max}" step="${step}" inputmode="decimal"><span>${unit}</span></span></label>`;
  const num = (k, label, unit, min, max) => field('data-pace', k, p[k], label, unit, min, max);
  const dnum = (k, label, unit, min, max, step = 1) => field('data-drift', k, p.drift[k], label, unit, min, max, step);
  const pc = (v) => `${Math.round(v * 100)} %`;
  const stopSel = (k, label, list) => `<label class="pf"><span class="pf-l">${label}</span><select data-stopsel="${k}" aria-label="${label}, minutos">${[...new Set([...list, p[k]])].sort((a, b) => a - b).map((m) => `<option value="${m}" ${p[k] === m ? 'selected' : ''}>${m} min</option>`).join('')}</select></label>`;
  const share = custom ? null : R.intentShares(p, p.intent);
  const intentInfo = custom ? 'Tú pones los vatios de llano, subida y bajada.' : `${I.label}: llano al ${pc(share.flat)}, subida al ${pc(share.climb)} y bajada al ${pc(share.down)} del FTP.`;
  const driftInfo = p.drift.on ? ` La deriva baja los vatios un ${p.drift.pct} % pasadas ${p.drift.afterH} h pedaleando o el km ${p.drift.afterKm}, lo que ocurra antes.` : '';
  const additional=`<label class="check"><input type="checkbox" data-drift-on ${p.drift.on ? 'checked' : ''}> Deriva de fatiga: menos vatios al final</label>
    ${p.drift.on ? `<div class="pace-grid pace-3">${dnum('pct', 'Baja', '%', 1, 30)}${dnum('afterH', 'Desde', 'h', 0.5, 24, 0.5)}${dnum('afterKm', 'o km', 'km', 10, 1000)}</div>` : ''}
    <p class="lbl">Paradas</p>
    <div class="pace-grid">${stopSel('refillMin', 'Al rellenar agua', [0, 3, 5, 8, 10])}${stopSel('stopMin', 'Parada manual nueva', [0, 5, 10, 15, 20])}</div>
    <p class="hint info" data-info="ritmo-modo">${esc(intentInfo)} La subida cuenta desde el 3 % de pendiente y la bajada desde el −3 %. Los vatios son medios, no normalizados.${esc(driftInfo)}</p>
    <p class="hint">Ajuste personal de tiempo · máximo ±10 % · <span class="num">${timeCal().n}</span> actividades (mínimo 3) · factor <span class="num">${nf1.format(timeFactor()*100)} %</span>. ${Object.keys(timeCal().terrain).length?Object.keys(timeCal().terrain).length+' firmes con ajuste específico. ':''} ${timeRows().length?'<button class="linkbtn" data-act="time-cal-clear">Borrar calibración de tiempo</button>':''}</p>`;
  const advanced=setup?additional:pvSecondary('pv-pace-advanced',p.drift.on?'Fatiga activa, paradas y calibración':'Fatiga, paradas y calibración',additional);
  const effort=`${setup?'':`<label class="pf pf-wide"><span class="pf-l">Intención del día</span><select data-intent aria-describedby="intent-line">${Object.entries(R.INTENTS).map(([k, v]) => `<option value="${k}" ${p.intent === k ? 'selected' : ''}>${v.label}</option>`).join('')}</select></label>`}
    <p class="intent-line num" id="intent-line">Llano ${w.flat} W · subida ${w.climb} W · bajada ${w.down} W<span data-info-anchor="ritmo-modo"></span></p>
    ${(p.climbs||[]).length?`<div class="row"><p class="hint">${p.climbs.length===1?'1 subida tiene':p.climbs.length+' subidas tienen'} su propia potencia. Se cambia en Rutómetro.</p><button type="button" class="btn small" data-act="climbs-reset">Quitar</button></div>`:''}
    ${custom && !setup ? `<div class="pace-grid pace-3">${num('pFlat', 'Llano', 'W', 60, 500)}${num('pClimb', 'Subida', 'W', 60, 600)}${num('pDown', 'Bajada', 'W', 20, 400)}</div>` : ''}`;
  return `${setup?paceQualityHtml():effort}
    <p class="lbl">Tu potencia y tu peso</p>
    <div class="pace-grid pace-3">${num('ftp', 'FTP', 'W', 80, 600)}${num('rider', 'Ciclista', 'kg', 30, 150)}${num('bike', 'Bici', 'kg', 5, 30)}</div>
    <p class="lbl">Tu bici</p>
    ${setup?'':`<div class="seg seg2" role="group" aria-label="Tipo de bici">${Object.entries(R.BIKE_PROFILES).map(([k, v]) => `<button type="button" aria-pressed="${p.profile === k}" data-profile="${k}" class="${p.profile === k ? 'on' : ''}">${v.label}</button>`).join('')}</div>`}
    <p class="mono-s num">CdA ${bp.cda.toFixed(2)} · Crr ${bp.crr.toFixed(4)} · bajada máx. ${Math.round(bp.vmax*(bp.ride?(bp.terrain==='road'?bp.ride.road:bp.ride.dirt):1))} km/h</p>${gearText(p)?`<p class="hint">Incluye: ${esc(gearText(p))}.</p>`:''}
    ${setup?effort:""}
    ${loadHtml()}
    ${setup?'':paceQualityHtml()}
    ${advanced}`;
}
const arriveHtml = () => {
  const open = S.sources?.surface!==false && !surfaceKnown(); // el firme se consulta en el paso siguiente
  return `<p class="arrive">Llegada${open?' provisional':''} <mark>${hm(S.start + S.tl.total)}</mark></p>
  <p class="muted">${dur(S.tl.total)} · ${km(S.track.distance)} km · ${int(S.track.gain)} m+ · ${nf1.format(S.track.distance / S.tl.moving * 3600)} km/h ${S.tl.wind ? 'con el viento previsto' : 'sin viento'}</p>${open?'<p class="muted">Aún sin datos del firme. La hora puede cambiar cuando lleguen.</p>':''}`;
};
/** De dónde sale la altitud, dicho en una frase. */
function eleNote() {
  const q = S.full?.quality || {};
  return S.demWait ? 'Open-Meteo pide esperar: en un minuto se vuelve a pedir la altitud del terreno…'
    : S.demLoading ? 'Cargando la altitud del terreno…'
    : S.eleSrc === 'dem' ? (Wizard.demNames[S.demFrom]||'Modelo del terreno')+'. La altitud sigue el suelo y puede variar en puentes y túneles.'
    : !S.track.hasEle ? 'El archivo no trae altitud.'
    : `La que trae el archivo${q.noise ? ` (ruido ±${nf1.format(q.noise)} m${q.repaired ? `, ${q.repaired} salto${q.repaired > 1 ? 's' : ''} de túnel o puente arreglado${q.repaired > 1 ? 's' : ''}` : ''})` : ''}.`;
}
/** De dónde sale la altitud, en una línea. Debajo solo se dice algo si está cargando o ha fallado. */
function eleHtml() {
  const why=S.demErr||(S.demLoading?'Cargando la del terreno…':'');
  return `<div class="nr-row nr-ele"><span>Altitud${why?`<small>${esc(why)}</small>`:''}</span><span class="seg" role="group" aria-label="De dónde sale la altitud"><button type="button" data-elesrc="file" aria-pressed="${S.eleSrc==='file'}" class="${S.eleSrc==='file'?'on':''}" ${S.track.hasEle||S.eleSrc==='dem'?'':'disabled'}>Del archivo</button><button type="button" data-elesrc="dem" aria-pressed="${S.eleSrc==='dem'}" class="${S.eleSrc==='dem'?'on':''}">Del terreno</button></span></div>`;
}
function riderGarage(){return normalizeGarage(store.get(RIDER_KEY,null))}

function setupOptions(values,selected){return Object.entries(values).map(([k,v])=>`<option value="${esc(k)}" ${selected===k?'selected':''}>${esc(v)}</option>`).join('')}

/** Lo primero que hay que saber: el archivo dice por dónde vas, no con qué. */
const RIDE_TYPES={road_endurance:['Carretera','normal'],road_aero:['Carretera','aero'],gravel:['Gravel','pistas'],mtb:['MTB','senderos']};
function setupTypeHtml(){
  const p=S.pace,sure=R.paceOk(p.ok).profile;
  return nrGroup('¿Con qué vas?',sure?'':'<em class="nr-ask">Elige una</em>')+`<div class="nr-type ${sure?'':'is-ask'}" role="group" aria-label="Tipo de bici">${Object.entries(RIDE_TYPES).map(([k,[t,small]])=>`<button type="button" data-profile="${k}" aria-pressed="${sure&&p.profile===k}">${t}<small>${small}</small></button>`).join('')}</div>${sure?'':`<p class="nr-note">El archivo no lo dice. Mientras no elijas, la hora está calculada como ${RIDE_TYPES[p.profile].join(' ').toLowerCase()}.</p>`}<div class="nr-rows">${nrPick('Postura','data-setup-position',setupOptions(positionOptions(),p.position||''),'Agachado gastas menos contra el aire')}</div>`;
}
function setupRiderHtml(){
  const g=riderGarage(),b=S.bikeChoice,p=S.pace,known=g.bikes.find(x=>x.id===b?.id),isCurrent=known&&JSON.stringify(snapshotBike(known))===JSON.stringify(b)&&p.profile===b.profile&&(b.mass==null||p.bike===b.mass);
  const name=b?.name||BIKE_TYPES[p.profile]?.label||'Bicicleta',facts=[b?.subtype||(b?R.BIKE_PROFILES[p.profile]?.label:''),nf1.format(p.bike)+' kg',gearText({...p,descent:null})].filter(Boolean).join(' · '),sure=p.ok?.ftp&&p.ok?.rider;
  return nrGroup('Tú y tu bici',sure?'':'<em class="nr-ask">Datos estimados</em>')+`<div class="nr-rows">
    ${g.bikes.length?nrPick('Bici','data-garage-select aria-label="Bicicleta para esta ruta"',`<option value="" ${!isCurrent?'selected':''}>${b?esc(b.name)+' (configuración guardada)':'Configuración de esta ruta'}</option>${g.bikes.map(x=>`<option value="${esc(x.id)}" ${isCurrent&&x.id===b.id?'selected':''}>${esc(x.name)} · ${esc(BIKE_TYPES[x.profile].mode)}</option>`).join('')}`):''}
    ${known?nrAct(esc(name),'Editar',`data-act="garage-edit" data-id="${esc(known.id)}"`,esc(facts)):nrAct(esc(name),g.bikes.length?'Mi garaje':'Añadir la tuya','data-act="garage-open"',esc(facts))}
    ${known?nrAct('Mi garaje',g.bikes.length===1?'1 bici':g.bikes.length+' bicis','data-act="garage-open"'):''}
    ${nrAct('Tú',`<span class="num">${int(p.ftp)} W · ${nf1.format(p.rider)} kg</span>`,'data-act="rider-edit"',[sure?'FTP y peso':'Puedes continuar con valores estimados',p.descent?esc(gearText({profile:p.profile,descent:p.descent})):''].filter(Boolean).join(' · '))}
    ${setupSweatHtml()}</div>`;
}
/** Cuánto sudarás ese día: el motor propone según la temperatura y la habitual del perfil no cambia. */
function setupSweatHtml(){
  if(officialOnly())return '';
  const pick=sweatChoice()||(sweatHabit()===sweatMotor()?'auto':sweatHabit()),rate=meanTemp()===null?'':'. '+int(mlPerHour())+' ml/h';
  return nrPick('Sudoración','data-setup-sweat',`<option value="auto" ${pick==='auto'?'selected':''}>Motor: ${WATER_SWEAT[sweatMotor()].toLowerCase()}</option>`+setupOptions(WATER_SWEAT,pick),esc(sweatWhy()+rate));
}

/** Ir en grupo pide el Motor Road 2.0. Al volver a ir solo se recupera el motor que había. */
let soloEngine=null;
function setupCompany(key){
  if(!Object.hasOwn(COMPANY,key)||!isRoad(S.pace))return;
  if(key==='solo'){if(soloEngine?.id===S.id)selectEngine(S.exp,soloEngine.engine,soloEngine.margin);soloEngine=null;}
  else if(chosenModel()!=='road'){soloEngine={id:S.id,engine:chosenModel(),margin:S.exp.engine==='slow'};selectEngine(S.exp,'road',soloEngine.margin);}
  S.pace=withCompany(S.pace,key);BKEY=null;WMEMO=null;
  retime();update();
}

/** Lo que ha puesto «¿A qué vas?», tal como está ahora. */
function goalNote(){
  const extra=isXcm(S.pace)?' · Táctica XCM en el Brífing':'';
  const g=R.GOALS[S.pace.goal];if(!g)return 'Ajusta intensidad, bajadas y fatiga'+extra;
  const down={careful:'prudentes',fast:'rápidas'}[S.pace.descent?.dirt]||'normales';
  const stops=g.stopsPerHour?(S.pace.estimatedPauses===true?'pausas estimadas activas':'pausas opcionales en Ruta'):'sin pausas estimadas';
  return `Bajadas ${down} · fatiga ${S.pace.drift?.on?'activada':'desactivada'} · ${stops}`+extra;
}
function setupIntentHtml(){
  // Ir a rueda solo lo cuenta el Motor Road 2.0: con otro motor o sin bici de carretera se va solo.
  const w=watts(),road=chosenModel()==='road',company=road&&Object.hasOwn(COMPANY,S.pace.company||'')?S.pace.company:'solo';
  return nrGroup('Cómo la haces')+`<div class="nr-rows">${S.pace.profile==='mtb'?nrPick('¿A qué vas?','data-goal',setupOptions({'':'Sin decidir',...Object.fromEntries(Object.entries(R.GOALS).map(([k,v])=>[k,v.label]))},S.pace.goal||''),goalNote()):''}${nrPick('Intensidad','data-intent',setupOptions(Object.fromEntries(Object.entries(R.INTENTS).map(([k,v])=>[k,v.label])),S.pace.intent),S.pace.intent==='custom'?'':`${w.flat} W llano · ${w.climb} W subida · ${w.down} W bajada`)}
    ${S.pace.intent==='custom'?`<div class="nr-watts" role="group" aria-label="Tus vatios">${[['pFlat','Llano'],['pClimb','Subida'],['pDown','Bajada']].map(([k,t])=>`<label><span>${t}</span><span class="nr-w"><input type="number" inputmode="numeric" data-pace="${k}" value="${S.pace[k]}" min="${PACE_LIMITS[k][0]}" max="${PACE_LIMITS[k][1]}"><i>W</i></span></label>`).join('')}</div>`:''}
    ${isRoad(S.pace)?nrPick('¿Cómo vas?','data-setup-company',setupOptions(Object.fromEntries(Object.entries(COMPANY).map(([k,v])=>[k,v.label])),company),(COMPANY[company] || COMPANY.solo).when):''}</div>`;
}

/** Quién pedalea y con qué bicis (garaje.js). Desde una ventana del plan, esa ventana se cierra y vuelve al terminar. */
function myGarage(tab='yo',bike=null,done=null){
  if(BOOK?.view)return leaveBook('!mine-'+tab);
  if(afterClose(()=>myGarage(tab,bike,done)))return;
  closeMenu();
  const back=dialog.open;if(back)dialog.close();
  const setup=()=>!!S.track&&S.stage==='setup'&&!S.raceView,plan=()=>!!S.track&&S.stage==='plan'&&!S.raceView;
  const repaint=()=>{BKEY=null;WMEMO=null;retime();update();};
  openGarage({tab,bike,say:toast,ask:t=>confirm(t),
    data:()=>{
      const g=riderGarage(),r=g.rider,p=S.pace,own=S.bikeChoice?.ftp??r.ftp;
      const same=(own==null||own===p.ftp)&&(r.mass==null||r.mass===p.rider)&&(!r.descent||JSON.stringify(riderDescent(p.descent))===JSON.stringify(r.descent));
      return {...g,route:setup()||plan()?{stage:S.stage,bike:S.bikeChoice?.id||null,ftp:p.ftp,mass:p.rider,same}:null};
    },
    save(c,{apply}){
      const g=riderGarage(),next=normalizeGarage({...g,...(c.rider?{rider:{...c.rider,descent:riderDescent(c.rider.descent)}}:{}),...(c.bikes?{bikes:c.bikes}:{}),...(c.defaultId?{defaultId:c.defaultId}:{})});
      if(c.bikes&&next.bikes.length!==c.bikes.length||!store.set(RIDER_KEY,next))return false;
      if(!setup())return true;
      if(c.rider&&apply){S.pace=routeProfile(S.pace,next,S.bikeChoice);retime();update();}
      // En la ruta que se está preparando, la bici nueva se usa ya y la que lleva se pone al día.
      else if(c.bike&&(c.added||S.bikeChoice?.id===c.bike))useGarageBike(c.bike);
      return true;
    },
    use(id){if(setup())useGarageBike(id);else if(plan()){RITMO_OPS.garage({id});repaint();}},
    mine(){
      const r=riderGarage().rider;
      if(r.ftp!=null&&S.bikeChoice?.ftp==null)paceValue('ftp',r.ftp);
      if(r.mass!=null)paceValue('rider',r.mass);
      if(r.descent)S.pace={...S.pace,descent:r.descent};
      repaint();
    },
    onExit(){
      if(!S.track)renderHome();else if(setup())renderSetup();
      if(done)done();else if(back)document.getElementById('accountbtn')?.click();
    }});
}

/** Lo que comes y bebes siempre. Se abre también sin ruta; al cerrar se vuelve a Mi perfil si se venía de ahí. */
function myFood(tab,food){
  const back=dialog.open;if(back)dialog.close();
  openMyFood({tab,food,say:toast,
    data:()=>{
      const mine=riderGarage().habits,own=f=>R.FOODS_DEFAULT.find(x=>x.id===f.id);
      return {mix:{ml:600,bottleHc:null,gels:[],count:2,...mine,...(mine?.count?{}:{count:2}),products:habitProducts()},hour:hourMine(),sweat:{level:sweatHabit(),levels:Object.entries(WATER_SWEAT),salt:saltHabit()},
        foods:pantry().map(f=>foodView(f,own(f)))};
    },
    save:habits=>store.set(RIDER_KEY,normalizeGarage({...riderGarage(),habits})),
    onExit:()=>{if(!S.track)renderHome();if(back)document.getElementById('accountbtn')?.click();}});
}

function useGarageBike(id){
  if(!S.track||S.raceView||S.stage!=='setup')return;
  const g=riderGarage(),b=g.bikes.find(x=>x.id===id);if(!b)return;
  S.bikeChoice=snapshotBike(b);S.pace=routeProfile(S.pace,g,b);
  if(S.newWorkRoute)applyWorkPreference();
  retime();update();
}

function renderSetup(){
  planChrome(false);
  const t=S.track,open=S.sources?.surface!==false&&!surfaceKnown(),tile=(name,value,unit,small)=>`<div><span>${name}</span><strong>${value}${unit?` <i>${unit}</i>`:''}</strong><small>${small}</small></div>`;
  const fold=(key,name,note,html)=>`<details class="nr-fold" data-sec="${key}" ${S.open[key]?'open':''}><summary><span><b>${name}</b><small>${note}</small></span></summary><div>${html}</div></details>`;
  glanceRead('setup',d=>hm(S.start+R.timeAt(t.points,S.tl.t,d))+' · '+heightText(t,d,R.gradeAt(t.points,d,150)));
  main.innerHTML=`<div class="setup-page">
    <div class="setup-title"><h2>Nueva ruta</h2><button class="btn small" data-act="home">Cambiar GPX / FIT</button></div>
    ${currentGroupLink()}
    <section class="nr-top" aria-label="Resumen de la ruta"><p class="nr-name">${esc(S.name)}</p>
      <div class="nr-tiles">${tile('Distancia',km(t.distance),'km',nf1.format(t.distance/S.tl.moving*3600)+' km/h de media')}${tile('Desnivel',t.hasEle?'+'+int(t.gain):'—','m',S.climbs?.length?S.climbs.length===1?'1 subida':S.climbs.length+' subidas':'sin subidas')}${tile('Llegada',`<mark>${hm(S.start+S.tl.total)}</mark>`,'',dur(S.tl.total)+(open?' · provisional':''))}</div>
      <div class="nr-plot">${glanceHtml('setup',t,{label:'Perfil de altitud del recorrido'})}</div>
      ${isXcm(S.pace)&&S.importComparison?`<p class="nr-note" data-xcm-import>${esc(importHint(S.importComparison))}</p>`:''}</section>
    <div class="nr-cols">
      <section>${setupTypeHtml()}${salidaHtml()}${setupIntentHtml()}</section>
      <section>${setupRiderHtml()}${nrGroup('Más opciones')}
        ${eleHtml()}
        ${fold('setup-advanced','Ritmo avanzado','Potencia, pesos, fatiga, paradas y calibración',ritmoHtml(true))}</section>
    </div>
    <div class="nr-end"><div id="arrive">${arriveHtml()}</div>${PACING_URL?`<button class="btn pacing-go" data-act="to-pacing">${svg('bolt')}Vatios y nutrición (Pacing)</button>`:''}<button class="btn go" data-act="go">Continuar a estrategia →</button></div>${foot()}</div>`;
}

// ---------- Planificación ----------
/** Altura de la cabecera fija: la barra de refrescar se pega justo debajo. */
function headHeight() {
  const h = document.querySelector('header.top'); if (!h) return;
  const set = () => document.documentElement.style.setProperty('--head-h', `${Math.round(h.getBoundingClientRect().height)}px`);
  set();
  if (typeof ResizeObserver === 'function' && !headHeight.ro) { headHeight.ro = new ResizeObserver(set); headHeight.ro.observe(h); }
}
/** Estado abierto de un plegable; las claves nuevas (resumen, mapa…) arrancan abiertas. */
const isOpen = (k, def = false) => (S.open[k] === undefined ? def : !!S.open[k]);

function renderPlan() {
  plannerPage = '';
  plannerScroll = 0;
  plannerFocus = '';
  pvChecked = S.feeding ? pvTiming() : null;
  planChrome(true);
  main.innerHTML = `
    <div id="top"></div>
    <div id="rest"></div>
    ${foot()}`;
  headHeight();
  update();
  startStepSearches();
}

function settleRefills() {
  // Acotar las iteraciones: al cambiar los bidones pueden cambiar los rellenos y viceversa.
  for (let i=0;i<3;i++) {
    syncBottles();
    if (!S.tlBase || JSON.stringify(refillStopList()) === S.stopsKey) break;
    retime();
  }
  syncWork();
}
function update() {
  if (!S.track) return;
  if(S.stage==='strategy'){settleRefills();return renderStrategyStep();}
  ensureMud();
  settleRefills();
  settleMeals();
  if(S.fuel?.waterAck){const w=waterAssessment();if(w.state==='covered'||w.state==='incomplete'||S.fuel.waterAck!==waterAckKey(w))delete S.fuel.waterAck;}
  if(!S.feeding)pvChecked=null;
  else if(!pvChecked||pvChecked.id!==S.id||pvChecked.official!==officialOnly())pvChecked=pvTiming();
  pruneNoticeReads();
  saveLast();
  BEST.view?.repaint();
  refreshRaceStatus();
  bookRefresh();
  if (S.stage !== 'plan') { const ae = document.activeElement, ks = ae && main.contains(ae) ? paceFocusKey(ae) : null; renderSetup(); if (ks) main.querySelector(ks)?.focus(); return; }
  renderTop();
  renderRest();
}

/** Avisos de seguridad vigentes (los que no has ocultado; si la gravedad sube, vuelven a salir). */
function waterKey(d){const p=R.pointAt(S.track.points,d);return p&&Number.isFinite(p.lat)&&Number.isFinite(p.lon)?'manual-water:'+p.lat.toFixed(5)+','+p.lon.toFixed(5):''}

function waterPointInfo(d){
  const key=waterKey(d),checks=sourceChecks(),sources=fountains().filter(f=>Math.abs(f.d-d)<50);
  const saved=S.wps.filter(w=>w.poi?.category==='water'&&Math.abs(w.d-d)<50);
  const status=R.waterVerification(checks[key]);
  const records=[...sources.map(f=>f.check),...saved.map(w=>R.waterVerification(checks[w.poi.id]))];
  const dry=records.some(r=>r.status==='dry');
  return {key,unavailable:dry,confirmed:!dry&&(status.status==='working'||records.some(r=>r.status==='working')),local:status.status==='working'};
}

// Se extrae una sola vez el itinerario conservador. La simulación no retoca las paradas.
function waterInputs(){
  const attach=r=>({...r,...waterPointInfo(r.d)});
  const refills=[...refillsNow(),...stationRefills()].map(attach).filter(r=>r.ms>0&&r.ms<S.tl.total);
  const picks=picksNow().map(p=>attach({...p,ms:R.timeAt(S.track.points,S.tl.t,p.d)})).filter(r=>r.ms>0&&r.ms<S.tl.total);
  return {total:S.tl.total,options:drinkOptions(),refills,picks};
}
function waterProfileNow(){
  return weatherDemandProfile({total:S.tl?.total,along:S.along||[],start:S.start,sweat:fluidSweat(),effort:drinkEffort(),stale:!!(S.wxStale||S.wxErr||S.wxLoading)});
}
// Nunca cambia una decisión manual ni las reglas de carrera oficiales.
function climateAutoMode(){return !officialOnly()&&!fuel().mlh&&(bottlesSmart()||drinkMode()==='smart');}
function climateWater(inputs){
  return weatherWaterScenario({...inputs,points:S.track.points,times:S.tl.t,along:S.along||[],start:S.start,sweat:fluidSweat(),stale:!!(S.wxStale||S.wxErr||S.wxLoading)});
}
function waterAssessment(){return withPlan(()=>{
  if(!S.track||!S.tl||(!S.feeding&&!officialOnly()))return {state:'incomplete',pending:[],points:[]};
  const {total,options,refills,picks}=waterInputs();
  const result=R.waterCoverage(total,options,refills,picks);
  const climate=climateWater({total,options,refills,picks}),integrated=climateAutoMode()&&!!climate;
  return {...(integrated?mergeClimateCoverage(result,climate):result),climate,integrated,points:[...refills,...picks].sort((a,b)=>a.d-b.d)};
})}

function waterWeatherUnavailable(){
  return !!(S.wxStale||S.wxErr||S.wxLoading||!S.along?.length||S.along.some(w=>w.outsideForecast||!Number.isFinite(w.temp)));
}
function waterComparison(){
  return withPlan(()=>{
    const stale=waterWeatherUnavailable();
    const temp=stale?null:meanTemp();
    const inputs=waterInputs();
    const data=waterScenarios({...inputs,points:S.track.points,times:S.tl.t,temp,sweat:fluidSweat(),climate:climateWater(inputs)});
    const official=officialOnly();
    const view={official,engine:S.exp?.engine,manual:!!(official?fuel().officialMlh:fuel().mlh),stale:stale&&!!S.along?.length,
      automatic:!official&&(bottlesSmart()||drinkMode()==='smart'),climateIntegrated:climateAutoMode()&&!!data?.climate};
    return {data,view};
  });
}

function profileComparisonRows(){
  return withPlan(()=>waterProfiles({...waterInputs(),points:S.track.points,times:S.tl.t,along:S.along||[],
    start:S.start,temp:meanTemp(),integrate:bottlesSmart()||drinkMode()==='smart',
    stale:waterWeatherUnavailable()}));
}
/** ¿Está el agua en pantalla? En su página o en la ventana de Avituallamiento. */
const waterOpen=()=>['agua','nutri'].includes(BOOK?.view?.face);
function compareWater(tab='profiles',key=fluidSweat(),focus=false){
  if(!S.feeding||!waterOpen())return;
  const {data,view}=waterComparison();
  if(view.official)tab='rates';
  const profiles=tab==='profiles'&&data?.range?profileComparisonRows():[];
  const choice=profiles.find(r=>r.key===key);
  const title='Comparar autonomía';
  const switchTab=(v,name)=>`<button type="button" data-act="water-compare" data-v="${v}" aria-pressed="${v===tab}">${name}</button>`;
  const tabs=data?.range&&!view.official?`<div class="wm-switch" role="group" aria-label="Comparar por">${switchTab('profiles','Sudoración')}${switchTab('rates','Consumo en ml/h')}</div>`:'';
  let content;
  if(!choice)content=waterPanel(data,{...view,compareOnly:true});
  else{
    const place=r=>r.over?'—':r.cut===null?'Meta':'km '+km(r.cut);
    const changed=view.manual||choice.key!==fluidSweat();
    const explanation=choice.over?'Revisa la capacidad de la bici.':choice.state==='pending'?'La cobertura depende de agua sin verificar.':choice.cut===null?'El agua prevista cubre la ruta.':'Faltaría agua desde el '+place(choice)+'.';
    content=`<p class="tv-meta">Mismos bidones y paradas · ${nf1.format(data.temp)} °C de media. Compara los cinco niveles sin modificar el plan.</p>
      <div class="wm-profiles" role="group" aria-label="Perfiles de sudoración">
        <div class="wm-profile-row tv-meta"><span>Sudoración</span><span>ml/h</span><span>Sin rellenar</span><span>Agua hasta</span></div>
        ${profiles.map(r=>`<button type="button" class="wm-profile-row" data-act="water-profile-preview" data-v="${r.key}" aria-pressed="${r.key===key}"><span>${r.label}${!view.manual&&r.key===fluidSweat()?'<small>Tu plan</small>':''}</span><b>${r.mlh}</b><b>${r.over?'—':durShort(r.initialMs)}</b><b>${place(r)}${r.state==='pending'?' *':''}</b></button>`).join('')}
      </div>
      <div class="wm-preview" role="status"><b>${changed?'Simulación':'Tu plan'} · ${nf1.format(choice.need/1000)} L en total</b><p>${explanation}</p></div>
      ${profiles.some(r=>r.state==='pending')?'<p class="tv-meta">* Hasta aquí hay agua confirmada. Para seguir se cuenta con un punto sin verificar.</p>':''}
      <p class="tv-meta">${view.manual?'Tu consumo manual es de '+data.rate+' ml/h. Aplicar un perfil reactiva el consumo automático. ':''}${view.automatic?'Al aplicar se recalculan los bidones o rellenos automáticos.':''}</p>
      ${changed?`<button class="tv-action is-primary" type="button" data-act="water-profile-apply" data-v="${choice.key}">Aplicar sudoración ${choice.label.toLowerCase()}</button>`:''}`;
  }
  const scroll=dialog.open?dialog.scrollTop:0;
  dialog.innerHTML=`<div class="dlg tv-ui wm-compare" data-tab="${tab}" data-choice="${choice?.key||''}">
    <h3>${title}<button type="button" class="linkbtn" data-act="close" aria-label="Cerrar">×</button></h3>
    ${tabs}${content}<button class="tv-action" type="button" data-act="close">Cerrar comparación</button></div>`;
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=focus?scroll:0;
  if(focus)dialog.querySelector(focus==='profile'?'.wm-profile-row[aria-pressed=true]':'.wm-switch [aria-pressed=true]')?.focus({preventScroll:true});
}

function applyWaterProfile(key){
  if(!S.feeding||officialOnly()||!waterOpen())return;
  if(!profileComparisonRows().some(r=>r.key===key))return compareWater();
  Object.assign(fuel(),{sweat:key,mlh:null});
  dialog.close();
  update();
  document.querySelector('[data-act="water-compare"]')?.focus({preventScroll:true});
  toast('Sudoración '+WATER_SWEAT[key].toLowerCase()+' en esta ruta · Consumo automático');
}

function chooseWaterRow(button,apply){
  const panel=button.closest('.wa-panel'), selected=Number(button.dataset.v), compareOnly=!!button.closest('.wm-compare');
  if(!panel||!S.track||!S.feeding)return;
  const {data,view}=waterComparison();
  if(!data?.rows.some(r=>r.mlh===selected))return update();
  if(apply){
    if(!data.range||selected<data.range.lo||selected>data.range.hi)return;
    if(view.official){fuel().officialMlh=selected;retime();}
    else fuel().mlh=selected;
    if(compareOnly)dialog.close();
    update();
    if(compareOnly)document.querySelector('[data-act="water-compare"]')?.focus({preventScroll:true});
    toast('Plan actualizado · '+selected+' ml/h. Revisa las paradas.');
  }else{
    panel.outerHTML=waterPanel(data,{...view,selected,compareOnly});
  }
  document.querySelector('.wa-panel [data-act="water-preview"][aria-pressed="true"]')?.focus({preventScroll:true});
}

function waterStatusText(w){
  if(w.state==='incomplete')return 'Agua sin calcular';
  if(w.state==='covered')return 'Cobertura calculada';
  if(w.state==='deficit')return w.over?'Capacidad insuficiente':'Falta agua desde el km '+km(R.distAtTime(S.track.points,planTime(),w.runOut));
  return 'Agua pendiente de confirmar · sin esos rellenos falta agua desde el km '+km(R.distAtTime(S.track.points,planTime(),w.confirmedRunOut));
}

function waterAckKey(w){const value=[w.state,waterStatusText(w),Math.round((w.runOut??w.confirmedRunOut??0)/60000),w.over||0,w.pending.map(p=>p.key||Math.round(p.d)).join('|')].join(':');let hash=2166136261;for(let i=0;i<value.length;i++)hash=Math.imul(hash^value.charCodeAt(i),16777619);return 'v83-'+(hash>>>0).toString(16)}


// El selector de Por km solo cambia la consulta. La referencia de la estrategia
// sigue vigente al salir de la tabla y los avisos comparan todos los horarios.
let weatherTableMode='';
function plannerWeather(mode=plannerMode()){
  const key=Object.hasOwn(REFERENCES,mode)?mode:'central';
  const tl=referenceTimeline(key);
  let rows=key==='central'?(S.alongCentral||S.along):S.alongSlow;
  if(derivedMode(key)){
    const etas=tl&&S.samples?.map(q=>S.start+R.timeAt(S.track.points,tl.t,q.d));
    rows=etas&&S.wx&&S.wxKey===wxKeyNow()?R.weatherAlong(S.samples,etas,S.wx):!S.exp.engine&&key===S.autoKey?S.along:[];
  }
  return {key,name:REFERENCES[key],tl,rows:S.sources?.weather===false?[]:rows||[]};
}
function forecastVerdict(dry=false){
  // En Automático los avisos usan las horas del motor recomendado, no las del Central.
  const base=S.alongAuto&&S.sources?.weather!==false?S.autoKey:'central';
  const extra=k=>plannerMode()===k&&base!==k?plannerWeather(k).rows:null;
  return R.planVerdict({
    start:S.start,end:S.start+planTotal(),sun:lightForRoute(S.start,S.start+planTotal()),dry,stale:!!S.wxStale,
    base,central:base==='central'?plannerWeather('central').rows:S.alongAuto,slow:plannerWeather('slow').rows,
    precision:extra('precision'),mtb:extra('mtb'),mtb2:extra('mtb2'),astra:extra('astra'),road:extra('road'),motion:extra('motion'),engine:S.exp?.engine,
    climbs:S.climbs||[],off:S.range?.[0]||0,fmt:pvClock
  });
}
function riskList() {
  const risks=withPlan(() => riskListPlan());
  if(!S.track||!S.tl)return risks;
  const events=forecastVerdict()?.reasons.filter(r=>r.weatherEvent)||[];
  // Mantener los factores locales (muros, agua y viento lateral) junto al
  // aviso general del fenómeno. Las reglas básicas ya están en el veredicto.
  const list=risks.filter(r=>!r.weatherEvent);
  for(const event of events){
    if(event.weatherEvent==='gust'){
      const peaks=list.filter(r=>r.id?.startsWith('cima-'));
      if(peaks.length){
        for(const peak of peaks)list.splice(list.indexOf(peak),1);
        list.push({...event,hint:[event.hint,...peaks.map(r=>logisticsLabel()+' · '+r.text+' · '+r.hint)].join('\n')});
        continue;
      }
    }
    list.push(event);
  }
  return list.sort((a,b)=>Number(b.level==='bad')-Number(a.level==='bad'));
}
/** Tramos sin agua con el horario del plan. */
function drySpans() {
  if (!S.feeding) return [];
  const T = S.tl.total, P = S.track.points;
  try { const drink = drinkObj(), dry = R.bottleSpans(drink, T).filter(x=>x.dry).map(x=>({d0:R.distAtTime(P,S.tl.t,x.ms0),d1:R.distAtTime(P,S.tl.t,x.ms1),ms:x.ms1-x.ms0})); return !dry.length && drink.runOut !== null ? [{d0:R.distAtTime(P,S.tl.t,drink.runOut),d1:P.at(-1).d,ms:T-drink.runOut}] : dry; } catch { return []; }
}
function riskListPlan() {
  if (!S.track || !S.tl) return [];
  const T = S.tl.total, P = S.track.points;
  const dry = drySpans();
  const nt = S.feeding ? naTargetNow() : null;
  const all = R.riskRules({ along: S.sources?.weather===false?[]:S.along, climbs: S.climbs || [], walls: S.wallsWhy ? [] : S.walls || [], dry, fountains: !officialOnly() && (S.showFont || S.feeding) ? fountains() : [], mlh: S.feeding ? mlPerHour() : null, na: Number.isFinite(nt) ? { perH: nt, sweat: sweatKind(), level: fluidSweat(), durMin: T / 60000 } : null, off: S.range ? S.range[0] : 0, bike: S.pace.terrain });
  if (dry.length) all.unshift({id:'agua-conservadora',level:'bad',ref:'agua',d:dry[0].d0,text:'Falta agua desde el km '+km(dry[0].d0)+(S.exp?.engine?' ('+engineName()+')':' (escenario conservador)'),hint:officialOnly()?'Comprueba disponibilidad y capacidad entre avituallamientos oficiales.':'Comprueba las fuentes y confirma agua suficiente antes de salir.'});
  const w=waterAssessment();
  if(w.state==='deficit'&&(!dry.length||w.integrated&&w.runOut!==null&&R.distAtTime(P,S.tl.t,w.runOut)<dry[0].d0-1)){
    // Es la misma falta de agua vista con dos horarios: un solo aviso, con el km que llega antes y el otro en su nota.
    const other=dry.length?all.splice(all.findIndex(r=>r.id==='agua-conservadora'),1)[0]:null;
    all.unshift({id:'agua-deficit',level:'bad',ref:'agua',d:0,text:waterStatusText(w),hint:'Revisa los suministros disponibles antes de salir.'+(other?' '+(S.exp?.engine?'Con '+engineName():'En el escenario conservador')+', desde el km '+km(other.d)+'.':'')});
  }
  if(w.state==='pending')all.unshift({id:'agua-pendiente',level:'warn',ref:'agua',d:0,text:waterStatusText(w),hint:'Confirma los rellenos previstos antes de salir.'});
  const climateNotice=w.integrated?null:weatherWaterNotice(w.climate);
  if(climateNotice)all.unshift(climateNotice);
  return all;
}
// ---------- Veredicto de la salida y riesgo de barro ----------
function verdictData() {
  if (!S.track || !S.tl) return null;
  const water=waterAssessment();
  let v = forecastVerdict(water.state==='deficit');
  if(water.state==='pending'){
    const reasons=[...(v?.reasons||[]),{level:'warn',text:waterStatusText(water)}];
    const level=reasons.some(r=>r.level==='bad')?'bad':'warn';v={level,label:level==='bad'?'NO-GO // RIESGO':'REVISAR',reasons,line:reasons.map(r=>r.text).join(' · ')};
  }
  const climateNotice=water.integrated?null:weatherWaterNotice(water.climate);
  if(climateNotice){
    const reasons=[...(v?.reasons||[]),{level:'warn',text:climateNotice.text}];
    const level=reasons.some(r=>r.level==='bad')?'bad':'warn';v={level,label:level==='bad'?'NO-GO // RIESGO':'REVISAR',reasons,line:reasons.map(r=>r.text).join(' · ')};
  }
  const missed=cutoffResults().filter(r=>r.margin<0);
  if(missed.length){
    const reasons=[{level:'bad',text:`${missed.length} horario(s) fuera del límite ${S.exp?.engine?'· '+engineName():'conservador'}`},...(v?.reasons||[])];
    v={level:'bad',label:'NO-GO // RIESGO',reasons,line:reasons.map(r=>r.text).join(' · ')};
  }
  if (v && S.wxStale) v.line = `${v.line ? `${v.line} · ` : ''}previsión guardada del ${new Date(S.wxStale).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}`;
  return v;
}
const ymd = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const mudAhead = () => Math.round((startOfDay(S.start) - startOfDay(Date.now())) / 86400000);   // días hasta la salida
const mudKey = () => `${S.id}|${ymd(S.start)}`;
/** Riesgo de barro (solo gravel y MTB): lluvia de los 3 días anteriores y del día de la salida hasta la hora de salir, en el centro de la ruta (solo hasta 7 días vista). */
function mudChip() {
  const ahead = mudAhead();
  if (S.sources?.weather===false || S.pace.terrain === 'road' || ahead < 0 || ahead > 6) return '';
  const rain = S.mud && S.mud.key === mudKey() ? R.mudTotal(S.mud, S.start) : null, m = rain && R.mudRisk(rain.mm);
  if (m) return `<span class="vchip mud-${m.level}" title="Lluvia caída antes de salir, no el estado del suelo"><b>BARRO ${m.level.toUpperCase()}</b> ${nf1.format(m.mm)} mm en 3 días${rain.same === null ? '' : ` y hasta la salida${rain.same > 0 ? ` · ${nf1.format(rain.same)} mm el mismo día` : ''}`}${rain.forecast ? ' (incluye previsión)' : ''}</span>`;
  return S.mudErr === mudKey() ? '<span class="vchip">Barro: sin datos</span>' : '<span class="vchip">Barro: calculando…</span>';
}
async function loadMud(key, ahead) {
  const P = S.track.points, c = R.pointAt(P, P[P.length - 1].d / 2), day = ymd(S.start), today = ymd(Date.now());
  if (S.sources?.weather===false || ROUTE_CTL.signal.aborted) return;
  mudCtl?.abort();
  mudCtl=childCtl(ROUTE_CTL.signal);
  const {signal}=mudCtl;
  S.mudLoading = true;
  try {
    const res = await fetch(R.mudUrl(c.lat, c.lon, ahead + 1), { signal: AbortSignal.any([signal,AbortSignal.timeout(10000)]) }), json = await res.json();
    if (signal.aborted) return;
    if(S.sources?.weather===false){S.mudLoading=false;return;}
    const r = res.ok ? R.parseMud(json, { day, today }) : null;
    if (!r) throw new Error('sin datos');
    S.mud = { key, at: Date.now(), ...r }; store.set('tv-barro', S.mud);
  } catch { if (signal.aborted) return; S.mudErr = key; }
  S.mudLoading = false; update();
}
/** Pide el barro si hace falta (gravel o MTB, salida en los próximos 7 días); mira antes la copia guardada, sin red. */
function ensureMud() {
  if (S.sources?.weather===false || S.pace.terrain === 'road' || !S.track) return;
  const key = mudKey(), ahead = mudAhead();
  const fresh = (m) => m?.key === key && Date.now() - m.at < 3 * 3600000;
  if (ahead < 0 || ahead > 6 || fresh(S.mud)) return;
  const sv = store.get('tv-barro', null);
  if (fresh(sv) && sv.hours !== undefined) { S.mud = sv; return; } // sin `hours`: guardada antes de la v146
  if (S.mudLoading || S.mudErr === key) return;
  loadMud(key, ahead);
}
window.addEventListener('online', () => { if (S.mudErr) { S.mudErr = null; if (S.track) update(); } });
let strategyLastCheck=null;
function strategyDataNotices(){
  const rows=[];
  const add=(id,category,loading,error,label,destination,required=true)=>{
    if(!loading&&!error)return;
    rows.push({id:'data-'+id,category,level:loading?'info':'warn',
      text:loading?label+' · descargando datos':label+' · datos no disponibles',
      hint:loading?(required?'El pacing se calcula con los datos disponibles; esta consulta puede cambiar las estimaciones y avisos.':'Consulta en curso; no bloquea la estrategia.'):
        'La consulta ha terminado con datos incompletos. '+String(error)+ ' Revisa los detalles y vuelve a buscar si procede.',
      destination,loading:!!loading,required});
  };
  if(!officialOnly())add('osm-water','agua',S.fLoading,S.fErr,'OpenStreetMap: fuentes y puntos de agua','f-bidones');
  add('osm-surface','plan',S.sLoading,S.sErr,'OpenStreetMap: firme del recorrido','ruta');
  add('osm-services','plan',S.svLoading,S.svErr,'OpenStreetMap: servicios cercanos','f-bidones',false);
  add('weather','clima',S.wxLoading,S.wxErr,'Previsión meteorológica','tiempo');
  add('elevation','plan',S.demLoading,S.demErr,'Altitud del terreno','ruta');
  return rows;
}
const strategyDataKey=()=>JSON.stringify(strategyDataNotices().filter(r=>r.required).map(r=>[r.id,r.loading]));
function refreshDataNotices(){
  if(S.stage==='strategy')return renderStrategyStep();
  if(S.stage!=='plan')return;
  renderTop();
  bookRefresh();
}
const NOTICE_PREF='tv-notice-prefs-v1';
const NOTICE_CATEGORIES={agua:'Bidones y agua',clima:'Tiempo',horarios:'Horarios y luz',avituallamiento:'Comida y sodio',plan:'Ruta'};
/** Hidratos que faltan y cafeína de más, con la misma regla que el globo de Nutrición. */
function foodRisks(){
  if(!S.feeding||officialOnly())return [];
  return withPlan(()=>{
    const T=S.tl.total,target=S.gph*T/3600000,tot=R.fuelTotals(feeding(),foodsById(),T,{gph:S.gph,drink:drinkObj()}),hc=tot.hc;
    return foodIssues({target,hc,pct:Math.round(hc/target*100),caf:tot.caf,cafMax:cafMax()}).map(x=>({id:'comida-'+x.id,category:'avituallamiento',level:'warn',text:x.text,
      hint:x.id==='hidratos'?'Llevas '+int(hc)+' g de los '+int(target)+' g de tu objetivo.':'Para tu peso conviene no pasar de '+int(cafMax())+' mg.'}));
  });
}
function noticeEntries(list,verdict){
  if(!S.track||!S.tl)return [];
  const risks=(list??riskList()).map(r=>({...r,category:R.noticeCategory(r)}));
  if(verdict===undefined)verdict=verdictData();
  for(const [i,r] of (verdict?.reasons||[]).entries()){
    if(risks.some(x=>x.text===r.text||(r.weatherEvent&&r.weatherEvent===x.weatherEvent)))continue;
    const category=R.noticeCategory(r);
    if(category==='agua'&&risks.some(x=>x.category==='agua'&&x.level===r.level))continue;
    risks.push({...r,id:r.id||'verdict-'+category+'-'+i,category});
  }
  const data=strategyDataNotices();
  if(!risks.some(r=>r.id==='forecast')&&S.wxStale)risks.push({id:'forecast',category:'clima',level:'warn',text:'Previsión guardada, sin actualizar'});
  risks.push(...data.filter(r=>r.id!=='data-weather'||!risks.some(x=>x.id==='forecast')));
  const recent=strategyLastCheck;
  if(recent&&recent.route===S.id&&recent.stamp===strategyStamp()&&recent.dataKey===strategyDataKey()&&recent.status.level!=='ready'){
    for(const [i,r] of recent.status.details.entries()){
      // La vista de propuesta y la ruta pueden tener datos distintos; no
      // repetir un motivo idéntico ni elevar una advertencia a crítico.
      if(risks.some(x=>x.text===r.text&&(x.level===r.level||x.id?.startsWith('data-'))))continue;
      if(r.category==='clima'&&r.text==='Previsión completa y actual pendiente'&&risks.some(x=>x.id==='forecast'||x.id==='data-weather'))continue;
      if(r.category==='agua'&&r.level==='bad'&&risks.some(x=>x.category==='agua'&&x.level==='bad'))continue;
      const category=r.category==='plan'?R.noticeCategory(r):r.category;
      risks.push({...r,id:'strategy-result-'+i,category,
        text:'Estrategia: '+r.text,hint:'Resultado de la última propuesta calculada.',
        destination:category==='agua'?(officialOnly()?'f-paradas':'f-bidones'):category==='clima'?'tiempo':category==='horarios'?'!deadlines':'!strategy'});
    }
  }
  for(const x of foodRisks())risks.push(x);
  const w=waterAssessment();
  if(w.state==='incomplete')risks.push({id:'water-incomplete',category:'agua',level:'info',text:'Agua sin calcular',hint:'Prepara las provisiones y comprueba los puntos disponibles.'});
  const rows=R.noticeRows(R.weatherDigest(risks),S.riskOff||{},store.get(NOTICE_PREF,{}));
  const seen=new Set();
  return rows.filter(r=>{
    const key=arrivalLightNotice(r);
    if(!key)return true;
    if(seen.has(key))return false;
    seen.add(key);
    return true;
  });
}
function pruneNoticeReads(){
  if(!Object.keys(S.riskOff||{}).some(k=>k.startsWith('n84:')||k.startsWith('n98:')))return;
  S.riskOff=R.normalizeNoticeReads(S.riskOff);
  const active=new Set(noticeEntries().map(r=>r.key));
  for(const k of Object.keys(S.riskOff))if(k.startsWith('n98:')&&!active.has(k))delete S.riskOff[k];
}
const NOTICE_SOURCES={ruta:'Ruta',tiempo:'Tiempo',bidones:'Bidones',comida:'Comida'};
function noticeDestination(r){
  if(r.destination)return [r.destination,r.destination==='!strategy'?'Revisar estrategia':r.destination==='f-bidones'?'Revisar bidones':r.destination==='f-paradas'?'Revisar paradas':r.destination==='!deadlines'?'Revisar horarios':r.destination==='tiempo'?'Ver previsión':'Ver datos de ruta'];
  if(r.source==='bidones')return officialOnly()?['f-paradas','Revisar paradas']:['f-bidones','Revisar bidones'];
  if(r.source==='comida')return !S.feeding||officialOnly()?['sec-avit','Revisar nutrición']:r.ref==='sodio'?['f-bidones','Revisar sales']:['f-totales','Revisar comida'];
  if(r.source==='tiempo'){
    if(r.ref==='ropa')return ['wx-kit','Qué ponerse'];
    return ['tiempo',r.category==='horarios'?'Ver horas de luz':'Ver previsión'];
  }
  return r.category==='horarios'?['!deadlines','Revisar horarios']:['ruta','Revisar ruta'];
}
function arrivalLightNotice(row){
  if(row.source!=='tiempo'||row.category!=='horarios')return '';
  const text=row.text.replace(/^Estrategia: /,'');
  if(/conservador|amanec|tramo de noche/i.test(text))return '';
  if(/^Llegas? de noche|^Llegada de noche/i.test(text))return 'noche';
  if(/^Margen de ocaso|^Poca luz al llegar/i.test(text))return 'margen';
  return '';
}
function noticeButton(rows){
  const count=R.noticeCount(rows),active=rows.find(r=>r.badge&&!r.loading);
  const tone=active?.level==='bad'?'urgent':count?'attention':'quiet';
  const summary=active?.text||(rows.some(r=>r.loading)?'Actualizando datos de la ruta…':rows.length?'Sin avisos pendientes':'Todo en orden');
  const label='Avisos del plan: '+count+' destacados'+(tone==='urgent'?', incluye avisos críticos':'')+'. '+summary;
  return `<button type="button" class="dp-check dp-alert ${tone}" data-act="notice-open" title="Avisos del plan" aria-label="${esc(label)}" aria-haspopup="dialog" aria-controls="dialog">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 6-2 7-2 9h16c0-2-2-3-2-9M10 21h4"/></svg>
    <strong>Avisos${count?'<b class="notice-count">'+count+'</b>':''}</strong><span role="status">${esc(summary)}</span>${pvArrow}</button>`;
}
/** Marca avisos como leídos, o vuelve a avisar. El de agua va con el de su panel. */
function noticeMark(keys,on){
  const rows=noticeEntries().filter(r=>keys.includes(r.key));if(!rows.length)return false;
  S.riskOff||={};
  for(const r of rows){if(on)S.riskOff[r.key]=true;else delete S.riskOff[r.key];}
  if(rows.some(r=>r.category==='agua'&&r.id?.startsWith('agua-')))fuel().waterAck=on?waterAckKey(waterAssessment()):'';
  saveLast();renderTop();return true;
}
/** Descargas del plan: su nombre corto y cómo se repite cada una. */
const NOTICE_DATA={'data-osm-water':['Fuentes y agua','water'],'data-osm-surface':['Firme del recorrido','surface'],'data-osm-services':['Bares, tiendas y talleres','services'],'data-weather':['Previsión del tiempo','weather'],'data-elevation':['Altitud del terreno','elevation'],forecast:['Previsión sin actualizar','weather']};
const NOTICE_KIND={gust:'wind',wind:'wind',cold:'cold',heat:'sun',rain:'rain',storm:'rain'};
/** Kilómetros con algún aviso, para pintarlos en el mapa y bajo el perfil. Donde coinciden manda el más grave. */
function noticeCells(){
  const T=S.track.distance,L=R.VERDICT_LIMITS,spans=[],add=(from,to,level,text)=>{if(to-from>1)spans.push({from:Math.max(0,from),to:Math.min(T,to),level,text});};
  for(const x of withPlan(drySpans))add(x.d0,x.d1,'bad','Sin agua');
  const rows=plannerWeather().rows.filter(w=>!w.outsideForecast),f=plannerWeather();
  rows.forEach((w,i)=>{
    const from=i?w.d:0,to=rows[i+1]?.d??T;
    if(w.gust>L.gustWarn)add(from,to,w.gust>L.gustBad?'bad':'warn','Rachas de '+int(w.gust)+' km/h');
    if(w.feels<L.feelsWarn)add(from,to,'warn','Sensación de '+int(w.feels)+' °C');
    if(w.rainProb>L.rainWarn)add(from,to,'warn','Lluvia al '+int(w.rainProb)+' %');
  });
  const end=S.start+(f.tl?.total||planTotal()),sun=lightForRoute(S.start,end),at=ms=>R.distAtTime(S.track.points,f.tl?.t||planTime(),ms-S.start);
  for(const n of sun?.nights||[]){
    const early=n.from<sun.rise;
    add(at(n.from),at(n.to),early?'warn':'bad',early?'Antes del amanecer':'De noche');
  }
  const cuts=[...new Set([0,T,...spans.flatMap(x=>[x.from,x.to])])].sort((a,b)=>a-b),out=[];
  for(let i=1;i<cuts.length;i++){
    const a=cuts[i-1],b=cuts[i],on=spans.filter(x=>x.from<=a&&x.to>=b).sort((x,y)=>(x.level==='bad'?0:1)-(y.level==='bad'?0:1));if(!on.length)continue;
    const c={from:a,to:b,level:on[0].level,text:[...new Set(on.map(x=>x.text))].join(' · ')},last=out.at(-1);
    if(last&&last.to===a&&last.level===c.level&&last.text===c.text)last.to=b;else out.push(c);
  }
  return out.map(c=>({...c,color:css(c.level==='bad'?'--bad':'--amber')}));
}
const lateBy=ms=>{const m=Math.max(1,Math.round(ms/60000));return m<60?m+' min':Math.floor(m/60)+' h'+(m%60?' '+m%60+' min':'')};
/** Lo que enseña la ventana de Avisos. */
function avisosView(){
  const prefs=store.get(NOTICE_PREF,{})||{},P=S.track.points,off=S.range?.[0]||0,L=R.VERDICT_LIMITS,sun=sunTimes(),onRoute=ms=>Number.isFinite(ms)&&ms>S.start&&ms<S.start+planTotal()?R.distAtTime(P,planTime(),ms-S.start):null;
  const kind=r=>r.weatherEvent?NOTICE_KIND[r.weatherEvent]||'alert':r.category==='agua'?r.level==='bad'?'dry':'water':r.category==='avituallamiento'?'food':r.source==='tiempo'&&r.category==='horarios'?'moon':r.category==='horarios'?'clock':r.category==='clima'?r.ref==='ropa'?'shirt':'wind':'alert';
  // Dónde se acaba el agua, para situarlo en el mapa.
  const w=waterAssessment(),dryAt=ms=>Number.isFinite(ms)?R.distAtTime(P,planTime(),ms):null,ends={'agua-deficit':w.over?null:dryAt(w.runOut),'agua-pendiente':dryAt(w.confirmedRunOut)};
  // El resumen del tiempo reúne varios avisos. Lo que es falta de datos va con las demás descargas, donde se puede repetir.
  const list=noticeEntries(),entries=list.flatMap(r=>{
    const late=r.weatherDetails?.filter(x=>NOTICE_DATA[x.id])||[];if(!late.length)return [r];
    const rest=r.weatherDetails.filter(x=>!late.includes(x));
    return [...(rest.length?[{...r,weatherDetails:rest}]:[]),...late.map(x=>({...r,...x,weatherDetails:null}))];
  });
  const rows=entries.map(r=>{
    const data=NOTICE_DATA[r.id],text=r.text.replace(/^(\d+) horario\(s\) fuera del límite/,(m,n)=>n+(n==='1'?' control fuera de hora':' controles fuera de hora'));
    const parts=r.weatherDetails?.map(x=>({level:x.level,kind:NOTICE_KIND[x.weatherEvent]||'alert',text:x.text,hint:x.hint||'',d:x.d}));
    // Los controles a los que se llega tarde, uno a uno.
    const late=r.category==='horarios'&&/fuera del límite/.test(r.text)?cutoffResults().filter(x=>x.margin<0).map(x=>({level:'bad',kind:'clock',text:x.name+': pasas '+lateBy(-x.margin)+' tarde',hint:'Límite '+hm(x.at)+' · paso '+(!S.exp?.engine&&S.tlSlow?'conservador ':'')+hm(x.eta),d:x.d})):null;
    return {id:r.id,key:r.key,level:r.level,category:r.category,text,hint:r.hint||'',read:r.read,badge:r.badge,kind:kind(r),link:noticeDestination(r),d:ends[r.id]??(Number.isFinite(r.d)?r.d:/ocaso|noche/i.test(r.text)?onRoute(sun?.set):null),parts:late?.length?late:parts?.length?parts:null,
      data:data?{name:data[0],what:data[1],loading:!!r.loading,note:r.id==='forecast'?'Guardada el '+wxWhen(S.wxStale||Date.now()):r.loading?'':'No ha llegado. El plan sigue sin ese dato.',detail:r.loading||r.id==='forecast'?'':r.hint}:null};
  });
  const last=strategyLastCheck;
  return {rows,count:R.noticeCount(list),cells:noticeCells(),rules:Object.entries(NOTICE_CATEGORIES).map(([key,name])=>({key,name,fixed:key==='agua',on:key==='agua'||prefs[key]!==false})),
    check:last&&last.route===S.id&&last.status.level!=='ready'&&last.stamp===strategyStamp()?['Tiene '+last.status.details.length+(last.status.details.length===1?' punto':' puntos')+' por revisar','Abrir']:null,
    limits:[['Rachas','más de '+L.gustWarn+' km/h <small class="rt-sub">crítico en un puerto con más de '+L.gustBad+'</small>'],['Sensación','menos de '+L.feelsWarn+' °C'],['Lluvia','más del '+L.rainWarn+' %'],['Luz','llegar con menos de '+L.sunMarginMin+' min de día <small class="rt-sub">crítico si llegas de noche</small>'],['Agua','si no llega al siguiente relleno <small class="rt-sub">siempre crítico</small>'],['Horarios','si pasas un control fuera de hora <small class="rt-sub">siempre crítico</small>']]};
}
// Ayuda contextual: la «i» comparte la línea del título o control asociado.
const infoOpen = new Set();
let infoSeq = 0;
function infoWrap(root) {
  root.querySelectorAll('p.info').forEach(el => {
    const key = el.dataset.info || '', txt = el.textContent.trim().replace(/\s+/g,' ');
    if (!txt || !key) return;
    // Buscar primero en el bloque más cercano (también hay encabezados repetidos en diálogos).
    const selector = '[data-info-anchor~="'+CSS.escape(key)+'"]';
    let scope=el.parentElement, anchor=null;
    while (scope && !anchor) { anchor=scope.querySelector(selector); scope=scope.parentElement; }
    if (!anchor) return; // si falta el anclaje, conservar la ayuda como texto legible
    const id = 'info-body-'+(++infoSeq), btn=document.createElement('button');
    btn.type='button'; btn.className='info-trigger'; btn.textContent='i';
    btn.setAttribute('aria-label','Más información: '+txt.slice(0,70));
    btn.setAttribute('aria-controls',id);
    el.id=id; el.classList.remove('info','hint'); el.classList.add('info-body'); el.removeAttribute('data-info');
    // Mostrar el texto inmediatamente debajo de la línea que contiene la ayuda.
    const summary=anchor.closest('summary');
    if (summary) {
      const body=summary.nextElementSibling;
      // En una ficha compacta la propia ayuda ya puede seguir al resumen.
      if(body&&body!==el)body.prepend(el);
    } else {
      const line=anchor.closest('.info-line, .row, p, h3, .lbl') || anchor.parentElement;
      if(line!==el && !line.contains(el)) line.after(el);
    }
    const show = open => {
      el.hidden=!open; btn.setAttribute('aria-expanded',String(open));
      if(open) infoOpen.add(key); else infoOpen.delete(key);
    };
    show(infoOpen.has(key));
    btn.addEventListener('click',e=>{
      e.preventDefault(); e.stopPropagation();
      const open=el.hidden || (summary && !summary.parentElement.open);
      if (open && summary) summary.parentElement.open=true;
      show(open);
    });
    anchor.append(btn);
  });
}
{
  let infoQ=false;
  new MutationObserver(ms=>{
    if(infoQ || !ms.some(m=>[...m.addedNodes].some(n=>n.nodeType===1 && (n.matches?.('p.info') || n.querySelector?.('p.info'))))) return;
    infoQ=true; requestAnimationFrame(()=>{infoQ=false;infoWrap(document.body);});
  }).observe(document.body,{childList:true,subtree:true});
}
/** Cielo y lluvia en palabras (cabecera del plan y vista rápida): ¿hay sol?, ¿llueve? */
function skyRain(rows=S.along||[]) {
  const valid=rows.filter(w=>!w.outsideForecast);
  const sky=R.skySummary(valid);
  const wet=valid.filter(w=>Number.isFinite(w.rainProb)).reduce((b,w)=>!b||w.rainProb>b.rainProb?w:b,null);
  const rainK=wet?{main:wet.rainProb<10?'Sin lluvia':R.weatherNumber(wet.rainProb)+' %',
    sub:wet.rainProb<10?'prevista':Number.isFinite(wet.eta)?'hacia las '+pvClock(wet.eta):'máxima'}:null;
  const wait=S.wxLoading?['…','cargando']:['—','sin datos'];
  return { sky, rainK,
    skyMain: sky ? sky.word : wait[0],
    skySub: sky ? `${sky.sun ? (sky.sun.whole ? 'Sol toda la salida' : `Sol ${hm(sky.sun.t0)}–${hm(sky.sun.t1)}`) : `${sky.clouds} % nubes`}${sky.uv !== null ? ` · UV ${sky.uv}` : ''}` : wait[1],
    rainMain: rainK ? rainK.main : wait[0], rainSub: rainK ? rainK.sub : wait[1] };
}
// La navegación del Planner es local. No forma parte de la ruta ni de la sincronización.
let plannerPage = '', plannerScroll = 0, plannerFocus = '';
/** La portada usa el mismo plan de avituallamiento que el resto de la app. */
function dashboardTacticHtml(ready) {
  const saved=!!S.strategyRevision;
  const busy=strategyBusy?.route===S.id;
  const label=busy?'Calculando…':saved?'Actualizar estrategia':'Crear estrategia';
  // El rayo recalcula. Los ajustes abren el mismo plan para editarlo.
  const editLabel=saved?'Modificar estrategia':'Configurar estrategia';
  const again='Volver a calcular con la previsión de ahora';
  const run=`<button type="button" class="tv-action is-navy ${ready?'tv-strategy-info':'dash-tac-btn'}" data-act="tactica" aria-label="${ready?again:label}"${ready?` title="${again}"`:''}${busy?' disabled aria-busy="true"':''}>${ic('bolt')}${ready?'':`<span>${label}</span>`}</button>`;
  const mode=({sencilla:'Sencilla',rapida:'Rápida',completa:'Completa'})[S.view]||'Sencilla';
  // Al bajar por la página el botón se queda a mano bajo la cabecera; ver watchStrategyButton.
  const floating=!ready?`<button type="button" class="tv-action pv-float" data-act="tactica-float"${busy?' disabled':''}>${ic('bolt')}<span>${label}</span></button>`:'';
  return `<div class="tv-ui tv-strategy-bar${ready?' dp-edit dash-tactic is-ready':''}">${run}
      <button type="button" class="tv-action is-navy tv-strategy-info" data-act="step-configure" aria-label="${editLabel}" title="${editLabel} · ${mode}"${busy?' disabled':''}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h5m5 0h8M3 17h8m5 0h5"/><circle cx="10.5" cy="7" r="2.5"/><circle cx="13.5" cy="17" r="2.5"/></svg>
        <span>${mode}</span>
      </button>
    </div>${floating}`;
}

/** La comparación sigue disponible aunque la estrategia ya esté calculada. */
function plannerActions(ready){
  const pending=S.pendingSurface?`<button type="button" class="btn block" data-act="step-review-data">Nuevo ${S.pendingSurface.forestChanged?'mapa':'firme'} de OpenStreetMap · Comparar</button>`:'';
  if(ready&&!pending)return '';
  return '<div class="pv-actions"><div class="dash-tactic">'+(ready?'':dashboardTacticHtml(false))+pending+'</div></div>';
}

/** El botón flotante solo sale cuando el de arriba ya no se ve. */
function watchStrategyButton(){
  const look=()=>{const b=document.querySelector('#top .dash-tac-btn');document.body.classList.toggle('strategy-away',!!b&&b.getBoundingClientRect().bottom<(document.querySelector('.top')?.offsetHeight||0));};
  let wait=0;
  window.addEventListener('scroll',()=>{wait||=requestAnimationFrame(()=>{wait=0;look();});},{passive:true});
}
/** Las ayudas se abren a demanda; no ocupan una línea en la portada. */
function viewInfoHtml() {
  return `<div class="dlg dashboard-help"><h3>¿Qué TactikVelo quieres? <button type="button" class="linkbtn" data-act="close" aria-label="Cerrar">×</button></h3>
    <dl><dt>Sencilla</dt><dd>Ruta, ritmo, potencia, duración y previsión meteorológica.</dd>
    <dt>Rápida</dt><dd>Añade nutrición básica, bidones, media y trabajo previsto.</dd>
    <dt>Completa</dt><dd>Incluye también recargas, paradas, servicios, calibración, horarios objetivo y accesos directos a las gráficas y los datos por kilómetro.</dd></dl>
    <p class="hint">Elige el modo en los ajustes de estrategia. Revisa los cambios antes de confirmar.</p></div>`;
}
/** Estado y opciones bajo demanda: nunca intercalan contenido entre estrategia y pestañas. */
function tacticWaterHtml(){
  if(!S.track||!S.tl)return '';
  return withPlan(()=>{
    const profile=waterProfileNow(), active=climateAutoMode();
    const label=officialOnly()?'Solo avituallamientos oficiales':fuel().mlh?'Consumo manual · comprobación climática independiente':!active?'Carga y recargas manuales':profile?'Clima por tramos · integrado':'Clima pendiente · plan de referencia';
    return '<p class="hint tactic-water-summary"><b>Agua</b> · '+esc(label)+'</p>';
  });
}
function tacticStateHtml() {
  if (!S.feeding&&!S.strategyRevision) return '';
  const manual = S.feeding&&tacticaOwn().length > 0;
  const hints = [];
  if (S.feeding&&!routePantry().some(f => f.on && f.kind !== 'bebida')) hints.push('Revisa tu despensa');
  if (!S.along?.length || S.wxErr || S.wxStale) hints.push('Previsión pendiente de confirmar');
  if (S.feeding&&!S.fountains) hints.push(S.fErr ? 'Fuentes sin consultar' : 'Fuentes pendientes');
  const summary = S.feeding&&S.view === 'sencilla' ? withPlan(() => {
    const n = fuel().bottles.filter(b => !b.pick).length, refills = refillsNow().length + stationRefills().length;
    return `<p class="tactic-state-summary"><b>Avituallamiento</b> · <span class="num">${n}</span> bidones de salida · <span class="num">${refills}</span> recargas previstas</p>`;
  }) : '';
  return `<section class="tactic-state" aria-label="Estado de la estrategia">
    <strong>${pacingRevisionCurrent() ? strategyRevisionCurrent()&&S.strategyRevision.state==='ready'?'Estrategia guardada':'Pacing guardado · revisar avisos' : S.strategyRevision ? 'La ruta ha cambiado · actualizar pacing' : manual ? 'Ajustes manuales activos' : 'Plan de avituallamiento creado'}</strong>
    ${hints.length ? `<ul class="tactic-state-hints">${hints.map(h=>`<li>${esc(h)}</li>`).join('')}</ul>` : ''}
    ${summary}
    ${S.feeding?tacticWaterHtml():''}
    ${undoOk() ? '<button type="button" class="tv-action es-wide" data-act="smart-undo">Deshacer la última actualización</button>' : ''}
  </section>`;
}
/** Los valores del plan creado y del resumen salen de una sola estrategia. */
/** Lo que hay que saber de la estrategia de ahora. Sale en «Mis estrategias». */
function tacticInfoHtml() {
  return `<div class="dashboard-help">
    ${tacticStateHtml()}
    <details class="nt-adv" data-nt-open="help"><summary><span><b>Qué calcula y qué conserva</b><small>Tomas, bidones, agua y paradas</small></span></summary><div class="nt-why1">
    <p>Crear estrategia calcula y guarda en un toque con los datos disponibles. La salida y los ajustes manuales se mantienen. Consulta los avisos debajo del perfil.</p>
    <dl><dt>Reparto de las tomas</dt><dd>Organiza las tomas según tu despensa y los objetivos que hayas configurado. Intenta situarlas en tramos adecuados del recorrido.</dd>
    <dt>Bidones y agua</dt><dd>Con previsión completa y en automático, comprueba los tramos según las horas de paso, ajusta la reserva de bidones y adelanta recargas si es necesario. Respeta las comprobaciones del plan de referencia, los huecos de la bici y los puntos descartados. Sin previsión completa, conserva el plan de referencia.</dd>
    <dt>Totales e inventario de salida</dt><dd>Actualiza los totales, el material de avituallamiento a llevar y la hoja de ruta. Las tomas quedan disponibles para exportar.</dd>
    <dt>Paradas, puntos de agua y servicios</dt><dd>Conserva las paradas y servicios que hayas añadido, busca fuentes si aún no hay datos y tiene en cuenta las fuentes descartadas. No confirma que estén abiertas ni que tengan agua potable.</dd>
    <dt>Lo que conserva</dt><dd>Conserva el GPX, la bici, el ritmo, la despensa y los ajustes manuales. Solo cambia la hora de salida si aceptas la propuesta. Puedes fijar esa hora. Las opciones de avituallamiento avanzadas continúan disponibles por separado.</dd></dl>
    <p class="hint">Revisa siempre los avisos, las paradas y los puntos de agua antes de salir. La estrategia es una estimación, no una garantía de seguridad.</p></div></details></div>`;
}


function activeCutoffs(){
  if(!S.track||!S.full)return [];
  const off=S.surfOffset||0,total=S.track.distance,full=S.full.distance;
  const active=(S.cutoffs||[]).filter(c=>!!c.reversed===!!S.reversed).map(c=>({...c,d:(S.reversed?full-c.d:c.d)-off})).filter(c=>c.d>=0&&c.d<=total);
  if(Number.isFinite(S.arrivalGoal))active.push({d:total,at:S.arrivalGoal,name:'Meta',goal:true});
  return active;
}
const cutoffResults=()=>R.cutoffRows(S.track.points,planTime(),S.start,activeCutoffs());
/** La salida más tarde de ese día con la que se llega a todo. Con previsión cuenta el viento y la luz de cada hora. */
function latestStart(){
  const controls=activeCutoffs();if(!controls.length)return null;
  const last=Math.min(...controls.map(c=>c.at)),day=startOfDay(S.start),earliest=Math.max(day,Date.now());
  const verified=!!S.wx&&!S.wxStale&&S.wxKey===wxKeyNow()&&S.alongSlow?.length&&S.alongSlow.every(w=>!w.outsideForecast && [w.temp,w.feels,w.wind,w.windFrom,w.gust,w.rainProb,w.code].every(Number.isFinite));
  if(verified){const r=R.latestDeparture({points:S.track.points,earliest,latest:Math.min(last,day+86400000-1),controls,evaluate:departureCandidate});return r&&{st:r.st,at:hm(r.st),verified:true};}
  const st=Math.floor(Math.min(...controls.map(c=>c.at-R.timeAt(S.track.points,planTime(),c.d)))/900000)*900000;
  return st>=earliest&&st<day+86400000?{st,at:hm(st),verified:false}:null;
}
function deadlineCompact(){
  const rows=cutoffResults();if(!rows.length)return '';
  const min=Math.min(...rows.map(r=>r.margin));
  return `<button class="btn block deadline-compact" data-act="deadlines"><span>Horarios objetivo · ${rows.length}</span><b class="num ${min<0?'bad':'ok'}">${analyticsDelta(min)}</b></button>`;
}
function fitStamp(mode,displayAlerts=false){
  const {reference,vpOff,...settings}=S.exp;
  if(displayAlerts)settings.intakeOwner='display63';
  return fingerprint([S.id,S.name,S.start,mode,R.migratePace(S.pace),settings,S.wps,S.fuel,S.gph,S.every,S.feeding,S.cutoffs,S.arrivalGoal,
    S.track.points.map(p=>[p.lat,p.lon,p.d,p.es]),Array.from(referenceTimeline(mode)?.t||[]),exportData().wps]);
}
function fitStatusHtml(){
  const e=S.exported;
  if(!e||!S.track||!S.tl)return '';
  const displayAlerts=/-TV[A-Z0-9]{3}\.fit$/.test(e.file)&&displayState.edgeMode==='display';
  if((!S.exp.reference||e.mode===S.exp.reference||e.mode==='off')&&e.stamp===fitStamp(e.mode,displayAlerts))return '';
  return '<button class="btn block fit-stale" data-act="llevar"><span>FIT desactualizado</span><b>Regenerar ›</b></button>';
}
function markFitExport(file,mode,stamp){
  S.exported={file,mode,stamp,at:Date.now()};saveLast();renderTop();
}
const TECH_GEOMETRY=new WeakMap();
function techGeometry(t){if(!TECH_GEOMETRY.has(t))TECH_GEOMETRY.set(t,R.technicalGeometry(t.points,t.hasEle));return TECH_GEOMETRY.get(t);}
// Una portada y una vista de edición por destino. Todos los datos derivan de S.
function plannerButton(dest, body, cls = '', label = '') {
  return `<button type="button" class="pv-btn ${cls}" data-act="planner-link" data-pv="${dest}"${label ? ' aria-label="'+esc(label)+'"' : ''}>${body}</button>`;
}
const pvArrow = '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m5 2 6 6-6 6"/></svg>';
function plannerIcon(k) {
  const d = {route:'M2 19 8 8l3 5 5-10 6 16z M13 9l2 1 2-1 2 2',
    sky:'M10 19a4 4 0 0 1-1-8 5 5 0 0 1 10 1 3.5 3.5 0 0 1-1 7z M6 13a5 5 0 1 1 8-6M9 1v1M1 9h1M3 3l1 1M15 3l-1 1',
    food:'M5 3h14l-2 4 1 10 1 4H5l1-4L7 7zM7 7h10M6 17h12M13 9l-3 3h4l-3 3',
    water:'M12 2C10 6 5 11 5 14a7 7 0 0 0 14 0C19 11 14 6 12 2ZM8 14q0 2 2 3',
    cal:'M3 5h18v16H3zM3 10h18M8 2v5m8-5v5M7 14h2m3 0h2m-7 3h2',
    flag:'M5 22V3q4-2 8 0t8 0v11q-4 2-8 0t-8 0',guide:'M16 16l5 5M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z'};
  return '<svg class="pv-ico" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+d[k]+'"/></svg>';
}
// Planner v81. Las revisiones son locales a la pantalla y nunca se guardan en la ruta.
// El usuario puede saltar entre los apartados, incluso sin previsión o sin estrategia.
let pvChecked = null;
function pvTiming() {
  const w=watts();
  return {id:S.id, official:officialOnly(), minutes:Math.round(planTotal()/60000),
    power:[w.flat,w.climb,w.down,S.pace.profile,S.pace.intent].join('/'),
    stops:stations().map(s=>[s.d,s.stop].join(':')).sort().join(',')};
}
function pvChanged() {
  if(!S.feeding)return null;
  const last=pvChecked, now=pvTiming();
  if(!last||last.id!==now.id||last.official!==now.official)return null;
  const delta=now.minutes-last.minutes;
  if(last.power===now.power&&last.stops===now.stops&&!delta)return null;
  const diff=delta?' · '+(delta>0?'+':'−')+Math.abs(delta)+' min':'';
  return (last.power!==now.power?'Nuevo ritmo':last.stops!==now.stops?'Paradas modificadas':'Duración actualizada')+diff;
}
function pvStep(n,state,label,to,tip=''){
  return {n,state,label,to,tip};
}
function pvRouteStep(){
  const missed=cutoffResults().filter(r=>r.margin<0).sort((a,b)=>a.margin-b.margin)[0];
  if(missed)return pvStep(1,'bad','Fuera de hora','!deadlines',missed.name+' · '+Math.ceil(-missed.margin/60000)+' min fuera del límite');
  if(!S.track.hasEle)return pvStep(1,'review','Sin altitud','ruta','Revisa la altitud del track');
  if(paceQ().items.some(i=>i.id==='ele'))return pvStep(1,'review','Revisar','ruta','Revisa la altitud');
  return pvStep(1,'ok','Confirmado','ruta');
}
/** Bici, FTP y pesos: lo que falta por confirmar para fiarse de los vatios y de las horas. */
function pvPaceStep(){
  const items=paceQ().items.filter(i=>i.id!=='ele');
  if(!items.length)return pvStep(2,'ok','Confirmado','pace');
  const why={watts:'Confirma tus potencias',ftp:'Confirma tu FTP',kg:'Confirma el peso y la bici',profile:'Revisa el tipo de bici'};
  return pvStep(2,'review',items.length===1?'1 dato':items.length+' datos','pace',why[items[0].id]||'Revisa el ritmo');
}
function weatherVerdict(RL){
  // La evaluación del plan completo se mantiene en verdictData y en la vista rápida.
  const v=forecastVerdict();
  const reasons=(v?.reasons||[]).map(r=>r.weatherEvent?RL.find(x=>x.weatherEvent===r.weatherEvent)||r:r);
  for(const r of RL){
    if(R.noticeSource(r)!=='tiempo'||reasons.some(other=>other.text===r.text))continue;
    reasons.push(r);
  }
  if(!v&&!reasons.length)return null;
  reasons.sort((a,b)=>Number(b.level==='bad')-Number(a.level==='bad'));
  const level=reasons[0]?.level||v.level;
  const label=level==='bad'?'NO-GO // RIESGO':level==='warn'?'PRECAUCIÓN':'TIEMPO FAVORABLE';
  const line=reasons.length?reasons.map(r=>r.text).join(' · '):v.line;
  return {level,label,reasons,line};
}
function pvWeatherStep(RL){
  const v=weatherVerdict(RL);
  const warnings=v?.reasons||[];
  const risk=warnings.find(r=>r.level==='bad');
  const step=(state,label,tip='')=>pvStep(3,state,label,'tiempo',tip);
  if(risk||v?.level==='bad')return step('bad','NO-GO',risk?.text||'Revisa las condiciones de la salida');
  if(S.sources?.weather===false)return step('none','Desactivada');
  if(S.wxLoading)return step('none','Consultando');
  if(S.wxErr||!S.along?.length||!S.wx||S.wxKey!==wxKeyNow())return step('none','Sin datos','Consulta la previsión antes de salir');
  if(S.wxStale)return step('review','Guardada','Comprueba la previsión guardada');
  if(!strategyWeatherComplete())
    return step('review','Incompleta','Revisa la cobertura de la previsión');
  if(warnings.length||v?.level==='warn')return step('review','Revisar',warnings[0]?.text||'Consulta los avisos del recorrido');
  return step('ok','Calculado');
}
function pvSupplySteps(RL){
  const water=(state,label,tip='',to='f-bidones')=>pvStep(4,state,label,officialOnly()?'f-paradas':to,tip);
  const food=(state,label,tip='',to='sec-avit')=>pvStep(5,state,label,officialOnly()?'sec-avit':to,tip);
  if(!S.feeding&&!officialOnly())return {
    water:stations().length?water('review','Revisar','Revisa las recargas','f-paradas'):water('none','Sin plan','Revisa las paradas','f-paradas'),
    food:food('none','Sin plan','Configura la nutrición')};
  const change=pvChanged();
  if(officialOnly())return withPlan(()=>{
    const legs=R.officialLegs(S.track.points,planTime(),planTotal(),stations(),mlPerHour(),officialGph());
    const short=legs.find(l=>l.ml>officialCapacity());
    return {
      water:short?water('bad','Falta agua','Capacidad insuficiente desde el km '+km(short.fromD)):
        waterAssessment().state==='deficit'?water('bad','Falta agua',waterStatusText(waterAssessment())):
        waterAssessment().state==='pending'?water('review','Por confirmar','Confirma los puntos oficiales'):
        !stations().length?water('review','Revisar','Comprueba los puntos oficiales'):water('ok','Calculado'),
      food:change?food('review','Revisar','Comprueba la nutrición por tramos'):food('ok','Calculado')};
  });
  const schedule=foodSchedule();
  return withPlan(()=>{
    const d=drinkObj(), ms=S.tl.total, tk=schedule.tomas;
    const totals=R.fuelTotals(tk,foodsById(),ms,{gph:S.gph,drink:d}), liquid=d.hcAt(ms);
    const hc=R.planSummary({gph:S.gph,hrs:ms/3600000,totHc:totals.hc,drinkHc:liquid,tomas:tk}).hc;
    const dry=d.runOut!=null?R.distAtTime(S.track.points,S.tl.t,d.runOut):null;
    const status=waterAssessment();
    const waterState=status.state==='deficit'?water('bad','Falta agua',waterStatusText(status)):
      dry!=null?water('bad','Falta agua','Falta agua desde el km '+km(dry)):
      d.over>0?water('bad','Capacidad','Revisa cuántos bidones puedes llevar'):
      status.state==='pending'?water('review','Por confirmar',waterStatusText(status),'f-bidones'):
      RL.some(r=>r.ref==='agua')?water('review','Revisar','Revisa las recargas','f-paradas'):water('ok','Calculado');
    const foodState=change?food('review','Revisar',change+' · Revisa la nutrición'):
      hc.state!=='ok'?food('review','Revisar',int(hc.total)+' de '+int(S.gph)+' g/h · Revisa el reparto','f-totales'):
      totals.low.length?food('review','Revisar','Revisa las tomas de la hora '+(totals.low[0]+1),'f-tomas'):
      RL.some(r=>r.ref==='sodio')?food('review','Revisar','Comprueba el sodio previsto','f-bidones'):food('ok','Calculado');
    return {water:waterState,food:foodState,schedule,d,ms,total:totals.hc,liquid};
  });
}
function plannerGlyph(key){
  const paths={
    wind:'M2 8h9a3 3 0 1 0-3-3M2 12h17a3 3 0 1 0-3-3M3 16h11a3 3 0 1 1-3 3',
    ruta:'M2 19 8 8l3 5 5-10 6 16z M12 11l3 1 2-2 2 2',
    ritmo:'M13.5 2 4 14h7L10 22l10-13h-7z',
    tiempo:'M8 13a5 5 0 1 1 7-6M5 5 3 3M10 1v2M1 10h2M4 15l-1 1M9 21a4 4 0 1 1 1-8 5 5 0 0 1 10 1 3.6 3.6 0 0 1-1 7z',
    agua:'M12 2C10 6 5 11 5 14a7 7 0 0 0 14 0C19 11 14 6 12 2ZM8 14q0 2 2 3',
    nutri:'M5 3h14l-2 4 1 10 1 4H5l1-4L7 7zM7 7h10M6 17h12M13 9l-3 3h4l-3 3',
    changes:'M14 5 19 10M4 20l5-1 12-12a2 2 0 0 0 0-3l-1-1a2 2 0 0 0-3 0L5 15zM13 20h8',
    sun:'M2 17h20M6 21h12m-12-7a6 6 0 1 1 12 0M12 2v2M4 5l1.5 1.5m13 0L20 5M1 12h2m18 0h2',
    tap:'M8 12V6a1.5 1.5 0 0 1 3 0v5-2a1.5 1.5 0 0 1 3 0v2-1a1.5 1.5 0 0 1 3 0v2-1a1.5 1.5 0 0 1 3 0v5l-3 6H9l-6-8c-.7-1 .6-3 2-2l3 2v-2M4 7a5.5 5.5 0 0 1 10-4',
    cal:'M3 5h18v16H3zM3 10h18M8 2v5m8-5v5M7 14h2m3 0h2'
  };
  return '<svg class="dp-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[key]+'"/></svg>';
}
function pvNumber(n){
  const glyph=['ruta','ritmo','tiempo','agua','nutri'][n-1];
  return '<span class="pv-no"><span class="pv-sr">Paso '+n+'</span>'+plannerGlyph(glyph)+'</span>';
}
function pvBadge(s){
  const sign=s.state==='ok'?svg('check'):s.state==='bad'?'!':s.state==='review'?'!':'–';
  return '<span class="pv-state is-'+s.state+'" data-step="'+s.n+'"><i aria-hidden="true">'+sign+'</i>'+esc(s.label)+'</span>';
}
function pvHead(s,key,title,detail){
  return plannerButton(key,pvNumber(s.n)+'<b>'+title+'</b><small>'+esc(detail)+'</small>'+pvBadge(s)+pvArrow,'pv-head');
}
function pvFlow(RL){
  const supply=S.view==='sencilla'?null:pvSupplySteps(RL);
  const stages=[pvRouteStep(),pvPaceStep(),pvWeatherStep(RL)];
  if(supply)stages.push(supply.water,supply.food);
  const bad=stages.filter(s=>s.state==='bad');
  const count=stages.filter(s=>s.state==='ok').length;
  const next=bad[0]||stages.find(s=>s.state==='review'&&s.tip)||
    (supply&&!S.feeding&&!officialOnly()?pvStep(4,'none','','sec-avit','Prepara el agua y la comida'):null)||
    stages.find(s=>s.tip);
  const final=pvStep(stages.length+1,bad.length?'bad':count===stages.length?'ok':'review',bad.length?(bad.length===1?'1 conflicto':bad.length+' conflictos'):count===stages.length?'Calculado':'En revisión','roadbook');
  return {stages,supply,next,final,count};
}
/** Avisos y cambios tienen destinos distintos y comparten el mismo bloque. */
function plannerReview(flow,rows){
  const step=flow.next;
  const repeated=step&&rows.some(r=>r.text===step.tip||r.text==='Estrategia: '+step.tip||
    (arrivalLightNotice(r)&&arrivalLightNotice({...r,text:step.tip})===arrivalLightNotice(r))||
    (step.n===4&&r.category==='agua'&&/agua|recarga|bidones/i.test(step.tip))||
    (step.n===5&&r.category==='avituallamiento'&&/nutrici|comida|g\/h/i.test(step.tip)));
  const label=step?.state==='bad'?'Conflicto':'Siguiente';
  const suggest=step?.tip&&!repeated?plannerButton(step.to,plannerGlyph('ritmo')+'<strong>'+label+'</strong><span>'+esc(step.tip)+'</span>'+pvArrow,'dp-check dp-suggest'+(step.state==='bad'?' urgent':'')):'';
  const groups=cambiosView()?.groups.filter(g=>g.rows.length)||[],n=countChanges(groups);
  const primary=groups.map(g=>g.name==='Paradas y puntos'?'Paradas':g.name).join(' · ');
  const history=S.history||[],last=lastText(history);
  const latest=history.findLast(r=>r.k!=='new');
  const target=latest?.name==='Hidratos por hora'?'Hidratos':latest?.name;
  const detail=target&&latest.now&&latest.now.length<=26&&!Number.isFinite(latest.d)?target+' · '+latest.now:last;
  const info=detail||primary||'Ver historial';
  const mine=plannerButton('cambios',plannerGlyph('changes')+'<strong>Tus cambios'+(n?'<b>'+n+'</b>':'')+'</strong><span>'+esc(info)+'</span>'+pvArrow,'dp-check dp-mine','Tus cambios'+(n?' · '+n:'')+' · '+[primary,last||info].filter(Boolean).join(' · '));
  return '<div class="dp-review" role="group" aria-label="Revisión del plan">'+noticeButton(rows)+suggest+mine+'</div>';
}
function plannerTimes(ref,arrival,I){
  const stats=stepMetrics(ref);
  const value=(label,num,small,icon='')=>'<span>'+icon+label+'</span><strong>'+esc(num).replace(/ (h|W)$/,'<i> $1</i>')+'</strong><small>'+esc(small)+'</small>';
  const pause=Math.max(0,Math.round((ref.total-ref.moving)/60000));
  return '<div class="dp-time">'+
    plannerButton('!start-calendar',value('Salida',hm(S.start),dayShort(S.start),plannerGlyph('cal')),'pv-date','Cambiar fecha y hora de salida, '+dayShort(S.start)+' '+hm(S.start))+
    plannerButton('confianza',value('Duración',stats.duration,pause?pause+' min de pausa':'Sin pausas'))+
    plannerButton('ruta',value('Llegada',arrival.at,arrival.margin?'Margen '+arrival.margin:'En marcha '+clockDuration(ref.moving)+' h'),'dp-arr pv-arrival')+
    plannerButton('vatios',value('Potencia NP',stats.np||'—',I.label))+'</div>';
}
function plannerLight(ref){
  const end=S.start+ref.total,sun=lightForRoute(S.start,end);
  if(!sun)return {html:'',sunset:null};
  const night=sun.nights.find(n=>n.from>S.start);
  const set=night?.from??sunTimes(end)?.set;
  if(!Number.isFinite(set))return {html:'',sunset:null};
  const mins=Math.round((set-end)/60000),delta=Math.abs(mins);
  const duration=(delta>=60?Math.floor(delta/60)+' h ':'')+(delta%60||delta<60?delta%60+' min':'');
  const note=sun.nights.length&&(!sun.endsDark||sun.startsDark||sun.nights.length>1)?lateBy(sun.minutes*60000)+' de noche':
    mins>0?duration+' de luz al llegar':mins<0?duration+' después del ocaso':'Llegada al ocaso';
  const time=pvClock(set);
  const html=plannerButton('wx-kit',plannerGlyph('sun')+'<span>Ocaso <b>'+esc(time)+'</b></span><span>'+esc(note)+'</span>','dp-light');
  if(!night)return {html,sunset:null};
  const d=R.distAtTime(S.track.points,ref.t,set-S.start);
  return {html,sunset:{d,time,label:'Ocaso a las '+time+' en el km '+km(d),to:night.to<end?R.distAtTime(S.track.points,ref.t,night.to-S.start):S.track.distance}};
}
/** Los puntos críticos de la ruta de un vistazo: muros, tomas, tragos, agua, paradas y viento de cara. Sin leyenda: cada cosa se explica en el dibujo. */
function pvGlance(track,times,result,rows){
  const T=track.distance,P=track.points,tl=plannerTimeline(),feed=S.feeding&&!officialOnly(),K=x=>Number.isFinite(x.d)&&x.d<=T;
  // Muros seguidos: un solo cartel, con la rampa más dura.
  const walls=(S.walls||[]).map(w=>({from:w.start,to:w.end,avg:w.avg})),signs=[];
  for(const w of walls){const last=signs.at(-1);if(last&&w.from-last.to<T*.05){last.to=w.to;if(w.avg>last.avg)Object.assign(last,{avg:w.avg,d:w.from});last.n++}else signs.push({...w,d:w.from,n:1})}
  const {marks,sips,dry}=withPlan(()=>{
    const places=[...stations(),...S.wps.filter(w=>w.type!=='oficial'&&(w.stop>0||w.water))];
    return {marks:[...places.map(x=>({d:x.d,kind:x.stop||x.type===undefined?'stop':'water',label:x.name||'Parada'})),
      ...(feed?[...refillsNow().filter(r=>!places.some(p=>p.water&&Math.abs(p.d-r.d)<300)).map(x=>({d:x.d,kind:'water',label:x.font?'Rellenar en '+x.font:'Rellenar bidones'})),...picksNow().map(x=>({d:x.d,kind:'bottle',label:'Coger un bidón'})),...feeding().map(x=>({d:x.d,kind:'food',label:tomaLabel(x)}))]:[]),
      ...signs.map(w=>({d:w.d,avg:w.avg,kind:'wall',text:int(w.avg*100)+' %',label:w.n>1?w.n+' muros, hasta el '+int(w.avg*100)+' %':'Muro del '+int(w.avg*100)+' %'}))].filter(K),
    sips:feed?drinkRemindersFor(S.tl,null,{...workConfig(),drinkPortion:workConfig().drinkPortion||2}).map(x=>({d:x.d,label:x.label})).filter(K):[],
    dry:feed?R.bottleSpans(drinkObj(),S.tl.total).filter(x=>x.dry).map(x=>({from:R.distAtTime(P,S.tl.t,x.ms0),to:x.ms1>=S.tl.total?T:R.distAtTime(P,S.tl.t,x.ms1)})):[]};
  });
  const segs=surfSegs();
  glanceRead('planner',d=>{
    const w=rows.filter(w=>w.d<=d).at(-1),here=[...marks,...sips].filter(p=>Math.abs(p.d-d)<T*.012).map(p=>p.label),out=dry.some(x=>d>=x.from&&d<=x.to),g=segs.find(g=>g.cls&&d>=g.d0&&d<=g.d1);
    return hm(S.start+R.timeAt(P,tl.t,d))+' · '+heightText(track,d,R.gradeAt(P,d,150))+(w&&!w.out&&w.kind&&Number.isFinite(w.wind)?' · '+int(w.wind)+' km/h '+(KIND_TXT[w.kind]||''):'')+(g?' · '+SURF[g.cls].toLowerCase():'')+(here.length?' · <b>'+esc([...new Set(here)].join(', '))+'</b>':'')+(out?' · <b class="pv-out">sin agua</b>':'');
  });
  // Solo los tres muros más duros que no se pisen llevan su propio porcentaje.
  const tall=[];for(const w of marks.filter(p=>p.kind==='wall').sort((a,b)=>b.avg-a.avg))if(tall.length<3&&tall.every(x=>Math.abs(x.d-w.d)>=T*.17))tall.push(w);
  const key=glanceKey([...marks,...sips.map(x=>({...x,kind:'drink'}))],true)||(S.climbs.some(c=>c.kind==='puerto')?'<p class="gl-key"></p>':'');
  const legend=result?result(key):key?'<div class="pv-glance-end">'+key+'</div>':'';
  return '<section class="pv-glance">'+times+glanceHtml('planner',track,{axis:true,walls,rest:plannerGlyph('tap')+'Desliza para ver cada kilómetro',lanes:[...(feed&&(sips.length||dry.length)?[{kind:'drink',dots:sips.filter(x=>!dry.some(s=>x.d>=s.from&&x.d<=s.to)).map(x=>x.d),cells:dry.map(x=>({...x,text:'Sin agua',short:x.to-x.from>T*.22?'Sin agua':''}))}]:[])],order:[['wall'],['stop','water','bottle'],['food']],pins:marks.filter(p=>p.kind!=='wall'||tall.includes(p)),label:'Perfil de la ruta con los muros, el viento de cara, las tomas, el agua y las paradas'})
    +(S.feeding||officialOnly()?'':plannerButton('sec-avit','<span>Comida y agua sin calcular</span><b>Añadirlas</b>','pv-nofood'))+legend+'</section>';
}
/** Lo que se abre con el plan hecho, siempre a mano: no se va con el scroll. */
function pvDock(flow){
  const tool=(id,glyph,name)=>plannerButton(id,sheetIcon(glyph)+'<span>'+name+'</span>');
  const state=flow.final.state==='ok'?'':'<i class="pv-dock-n is-'+flow.final.state+'" aria-hidden="true">!</i>';
  return '<nav class="pv-end" aria-label="Usar el plan">'+plannerButton('roadbook',sheetIcon('list')+'<b>Rutómetro</b><small>'+esc(flow.final.label)+'</small>'+state,'pv-book-launch','Abrir el Rutómetro. '+flow.final.label)+
    '<div class="pv-tools">'+tool('mapcard','map','Mapa')+tool('briefing','sun','Brífing')+
    '<button type="button" class="pv-btn" data-act="llevar" aria-haspopup="dialog" aria-label="Llevar y compartir">'+sheetIcon('share')+'<span>Compartir</span></button>'+
    '<button type="button" class="pv-btn" data-act="er-open">'+sheetIcon('gps')+'<span>En ruta</span></button></div></nav>';
}

// ---------- Rutómetro: todo el plan en una sola pantalla de consulta ----------
const RB_LEVEL={suave:'Suave',moderado:'Moderado',fuerte:'Fuerte'};
/** Viento de la hoja: usa el mismo horario que las horas de paso de la lista. Se llama dentro de withPlan. */
function rbWind(){
  const none=why=>({why,cells:[],stretches:[],headM:0,unknownM:S.track.distance,worst:-1});
  if(S.sources?.weather===false)return none('La previsión está desactivada en esta ruta.');
  if(S.wxLoading&&!S.along?.length)return none('Consultando la previsión…');
  if(S.wxErr||!S.along?.length||!S.wx||S.wxKey!==wxKeyNow())return none('Sin previsión para esta salida. No se puede saber dónde tendrás viento de cara.');
  const w=R.headwindStretches(S.track.points,S.along);
  return w.unknownM>=S.track.distance-1?none('La previsión no cubre las horas de esta salida.'):w;
}

function plannerSupply(supply, edit=true) {
  if(!supply)return '';
  const jump=plannerButton;
  const posts=stations(), official=officialOnly();
  const passes=posts.sort((a,b)=>a.d-b.d).slice(0,2).map(s=>'<span><b>'+pvClock(S.start+s.ms)+'</b> '+esc(s.name||'km '+km(s.d))+'</span>').join('');
  const makeHead=(key,icon,title,sub)=>pvHead(supply[icon],key,title,sub);
  const stops=Wizard.stopSummary(S).supply||(posts.length?posts.length+(posts.length===1?' puesto':' puestos'):'0 paradas');
  const water=makeHead('f-paradas','water','Avituallamientos',stops);
  const nav = items=>!edit?'':'<div class="pv-links">'+items.map(([id,n])=>jump(id,n)).join('')+'</div>';
  if(official) return '<section class="dp-part" data-part="3">'+water+'<div class="pv-note">Solo cuentan los avituallamientos oficiales. Puedes cambiarlo en Paradas.</div>'+nav([['f-bidones','Consumo'],['f-paradas','Puestos'],['f-agua','Fuentes'],['f-serv','Servicios']])+'</section><section class="dp-part" data-part="4">'+makeHead('sec-avit','food','Nutrición','Por tramos')+'<div class="pv-values">'+pvStat('f-hidratos','Objetivo',int(officialGph()),'g/h')+pvStat('sec-avit','Total HC',int(officialGph()*planTotal()/3600000),'g')+pvStat('sec-avit','Bebida',nf1.format(mlPerHour()*planTotal()/3600000000),'L')+'</div>'+nav([['f-hidratos','Hidratos por hora']])+'</section>';
  const waterLinks=nav([['f-bidones','Bidones'],['f-paradas','Paradas'],['f-agua','Fuentes'],['f-serv','Servicios']]);
  const c=workConfig(), mode=!c.enabled?'Del plan':c.mode==='adaptive'?'Adaptativa':c.mode==='time'?'Por tiempo':'Por kJ';
  const actions=nav([['f-reparto','Reparto'],['f-avisos','Tomas'],['f-despensa','Despensa'],['f-lista','Llevar']]);
  if(!S.feeding) return '<section class="dp-part" data-part="3">'+water+'<div class="pv-note">Elige dónde parar o añade puntos desde el mapa.</div>'+waterLinks+'</section><section class="dp-part" data-part="4">'+makeHead('sec-avit','food','Nutrición',mode)+'<div class="pv-note">Crea la estrategia o ajusta el plan a mano.</div>'+nav([['!work-settings','Avisos'],['f-despensa','Despensa']])+'</section>';
  const {schedule,d,ms,total,liquid}=supply;
  return withPlan(()=>{
    const F=fuel(), tk=schedule.tomas;
    const fills=[...refillsNow(),...stationRefills()].filter(r=>Number.isFinite(r.d)).sort((a,b)=>a.d-b.d);
    const bottles=F.bottles.filter(b=>!b.pick),n=bottles.length;
    const carbs=bottles.reduce((sum,b)=>sum+Number(b.hc),0);
    const carried=n&&Number.isFinite(carbs)?jump('f-bidones','<span>Al salir</span><b>'+(carbs?int(carbs)+' g de HC en los bidones':'Bidones sin hidratos')+'</b>','dp-bottles'):'';
    const end=d.runOut==null?'':jump('f-bidones','Falta agua desde el km '+km(R.distAtTime(S.track.points,S.tl.t,d.runOut))+' · Revisar','pv-danger');
    const fuelHead=makeHead('sec-avit','food','Nutrición',mode+' · '+tk.length+(tk.length===1?' toma':' tomas'));
    const split=total>0?jump('f-totales','<span class="pv-bar"><i style="width:'+Math.min(100,Math.max(0,100*(total-liquid)/total)).toFixed(2)+'%"></i></span><span>Comida <b>'+int(total-liquid)+' g</b></span><span>Bebida <b>'+int(liquid)+' g</b></span>','pv-split','Ver totales. Comida '+int(total-liquid)+' g y bebida '+int(liquid)+' g de hidratos'):'';
    return '<section class="dp-part" data-part="3">'+water+'<div class="pv-values">'+pvStat('f-bidones',n===1?'1 bidón':n+' bidones',nf1.format(d.carried/1000),'L')+(fills.length?pvStat('f-paradas','1ª recarga',km(fills[0].d),'km'):jump('f-paradas','<small>1ª recarga</small><strong><span class="dp-none">Sin recarga</span></strong>','pv-stat'))+pvStat('f-bidones','Previsto',nf1.format(d.need/1000),'L')+'</div>'+carried+end+(!end&&passes&&S.view!=='sencilla'?jump('f-paradas',passes,'pv-passes','Paso previsto por las primeras paradas. Editar paradas'):'')+waterLinks+'</section>'+
    '<section class="dp-part" data-part="4">'+fuelHead+'<div class="pv-values">'+pvStat('f-hidratos','Objetivo',int(S.gph),'g/h')+pvStat('f-totales','Previsto',ms>0?int(total*3600000/ms):'—','g/h')+pvStat('f-totales','Total HC',int(total),'g')+'</div>'+split+actions+'</section>';
  });
}
function pvStat(k,title,value,unit='') {
  return plannerButton(k,'<small>'+title+'</small><strong>'+esc(String(value))+(unit?' <em>'+unit+'</em>':'')+'</strong>','pv-stat');
}
function pvClock(ms) {
  const t=R.toMinute(ms);
  return hm(t)+(startOfDay(t)!==startOfDay(S.start)?' ('+new Date(t).toLocaleDateString('es-ES',{day:'numeric',month:'numeric'})+')':'');
}
function pvArrival(end) {
  if(S.exp?.engine)return {at:pvClock(end),range:'En marcha '+clockDuration(S.tl.moving)};
  const earliest = S.timeRange ? pvClock(S.start+Math.floor(S.timeRange.fastTotalMs/60000)*60000) : '';
  return {at: pvClock(end), range: (earliest ? earliest+' – ' : 'Máx. ')+arrivalMax()};
}
// Accesos rápidos de cada apartado: el título abre la primera pestaña de su ventana, así que ningún botón la repite, salvo Paradas, que es de lo que más se usa.
/** Ritmo: bici, intensidad, vatios y motor. */
function pvPace(step,bpl,I,wt) {
  const jump=plannerButton, p=S.pace, mtb=['mtb','gravel'].includes(p.terrain), custom=p.intent==='custom', full=S.view==='completa';
  const surf=S.tl.surface, proportion=surf?.senderoShare;
  const trail=Number.isFinite(proportion)?((surf.coverage??0)<.999?'≈ ':'')+int(proportion*100)+' % sendero':'Sendero sin datos';
  const bike=bpl;
  const intent=I.label;
  const cell=(title,n,ratio)=>'<span><small>'+title+'</small><strong>'+n+' <em>W</em></strong>'+(ratio?'<i>'+int(ratio*100)+' %</i>':'')+'</span>';
  const share = R.intentShares(S.pace, S.pace.intent);
  const power=jump('vatios',cell('Llano',wt.flat,share.flat)+cell('Subida',wt.climb,share.climb)+cell('Bajada',wt.down,share.down)+
    (custom?'<span><small>Ritmo</small><strong class="pv-manual">Manual</strong></span>':cell('FTP',p.ftp)),'pv-power');
  const more=[];
  if(!custom && !p.ok?.ftp)more.push('FTP sin confirmar');
  if(p.drift.on)more.push('Deriva −'+p.drift.pct+' % desde '+nf1.format(p.drift.afterH)+' h o el km '+p.drift.afterKm);
  if(full)more.push('Ciclista '+p.rider+' kg · Bici '+p.bike+' kg');
  if(full)more.push('Calibración '+nf1.format(timeFactor()*100)+' %');
  const motor=S.raceView?'':`<button type="button" class="pv-btn pv-engine" data-act="step-engine" aria-haspopup="dialog">
    <span>Motor de estrategia</span><b>${engineName()} ${pvArrow}</b></button>`;
  return '<section class="pv-pace dp-part" data-part="1">'+pvHead(step,'pace','Ritmo',[bike,intent,mtb?trail:''].filter(Boolean).join(' · '))+power+
    (more.length?jump('pace',esc(more.join(' · ')),'pv-caption'):'')+motor+
    (full?'<div class="pv-links pv-extra">'+jump('intensidad','Intensidad')+jump('tramos','Tramos')+jump('bici','Bici')+jump('fatiga','Fatiga')+'</div>':'')+'</section>';
}
function pvSkyValues(rows,skyMain,rainMain){
  const {air,feels,wind,gust}=R.weatherStats(rows);
  const stat=(label,value,unit)=>pvStat('tiempo',label,value,value==='—'?'':unit);
  return '<div class="pv-values pv-weather">'+
    stat('Cielo',skyMain)+stat('Aire',air,'°C')+stat('Viento máx.',wind,'km/h')+
    stat('Lluvia',rainMain)+stat('Sensación mín.',feels,'°C')+stat('Rachas máx.',gust,'km/h')+'</div>';
}
/** El tiempo y la potencia siguen el reloj del Planner. El aprovisionamiento
 * usa el mismo margen y los mismos puntos disponibles que el Brífing. */
function resultSupplies(flow){
  if(!flow.supply||(!S.feeding&&!officialOnly()))return null;
  const water=briefingWater(officialOnly()?null:invData());
  const carbs=water.official?officialGph()*water.total/3600000:flow.supply.total;
  const stops=new Set(water.points.map(p=>p.d).filter(d=>d>0&&d<S.track.distance));
  return {water,carbs,stops:[...stops]};
}
function resultReasons(supply,forecast){
  const key=plannerMode(),model=key==='slow'?activeEngine():key;
  const automatic=!chosenModel()&&!S.exp.reference;
  const advice=automatic?adviceNow():null;
  const engine=referenceLabel(model)||'Central';
  const lines=[
    [engine+(key==='slow'?' · Conservador':''),[
      automatic?'Selección automática.':'Motor elegido.',
      advice?.key===model&&advice.state==='Tus salidas'?advice.why:'',
      engineWhy(model,S.pace),key==='slow'?engineWhy('slow',S.pace):''].filter(Boolean).join(' ')],
    ['Ritmo',[(R.INTENTS[S.pace.intent]||R.INTENTS.custom).label,
      S.pace.intent==='custom'?'Vatios manuales':(S.pace.ok?.ftp?'FTP':'FTP estimado')+' '+int(S.pace.ftp)+' W',
      Wizard.stopSummary(S,plannerTimeline()).breakdown].filter(Boolean).join(' · ')],
    ['Tiempo',S.sources?.weather===false?'Previsión desactivada.':S.wxLoading?'Actualizando la previsión…':
      S.wxErr||!forecast.rows.some(w=>!w.outsideForecast)?'Sin previsión para esta salida.':
      S.wxStale?'Previsión guardada.':forecast.rows.some(w=>w.outsideForecast)?'Solo hay previsión para parte del recorrido.':'Previsión disponible para el horario de la ruta.']
  ];
  if(astraWind(model)&&model===activeEngine()&&!S.wxErr&&!S.wxLoading){
    const {windUsedM}=environmentFor(forecast.rows);
    if(windUsedM>0){
      const length=windUsedM<1000?int(windUsedM)+' m':km(windUsedM)+' km';
      lines.push(['Bosque','En '+length+' de bosque, el motor estima un '+int((1-R.FOREST_WIND)*100)+' % menos de viento a la altura de la bici.']);
    }
  }
  if(supply){
    const {water,stops}=supply;
    const when=stops.length?'Primera recarga en el km '+km(stops[0])+'.':'Sin recargas previstas.';
    lines.push(['Agua',[(water.official?'Capacidad':'Al salir')+' '+briefingVolume(water.load)+'.',when,
      water.assessment.state==='pending'?'Hay puntos por confirmar.':'',
      water.assessment.integrated?'El cálculo incluye la previsión del tiempo.':''].filter(Boolean).join(' ')]);
    lines.push(['Hidratos',water.official?'Objetivo por tramos entre avituallamientos.':'Suma de la comida y la bebida previstas en toda la ruta.']);
    if(!S.exp.engine&&water.total>plannerTimeline().total)lines.push(['Margen','La comida y el agua se calculan para '+clockDuration(water.total)+' h, igual que en el Brífing.']);
  }
  return lines.map(([title,text])=>'<p><b>'+esc(title)+'</b> '+esc(text)+'</p>').join('');
}
function strategyResult(flow,ref,wt,forecast,key){
  const supply=resultSupplies(flow),metrics=stepMetrics(ref);
  const cell=(title,value)=>'<span>'+esc(title)+'<b>'+esc(value)+'</b></span>';
  const power=cell('Potencia NP',metrics.np||'—')+cell('Llano',wt.flat+' W')+cell('Subida',wt.climb+' W');
  const food=supply?'<div class="pv-result-line">'+cell('Bebida prevista',briefingVolume(supply.water.need))+
    cell(supply.water.official?'Objetivo HC':'Hidratos',Number.isFinite(supply.carbs)?int(supply.carbs)+' g':'—')+
    (S.view==='completa'?cell('Recargas',String(supply.stops.length)):'')+'</div>':'';
  const why=document.querySelector('#top .pv-reasons')?.open;
  return `<div class="pv-result tv-ui" tabindex="-1" role="region" aria-label="Resultado de la estrategia">
    <details class="pv-reasons" ${why?'open':''}><summary>${key}<span>¿Por qué este plan?</span></summary>
      <div class="pv-result-values">
        <div class="pv-result-line">${power}</div>${food}
      </div>
      <div>${why?resultReasons(supply,forecast):''}</div>
    </details>
  </div>`;
}
function plannerOverview({I,bpl,wt,skyMain,rainMain,forecast,RL,v,bhMain,ready,ref,light,weatherRows}) {
  const t=S.track, jump=plannerButton, has=t.hasEle, mov=ref.moving, work=routeWork(ref)?.total;
  const climbN=S.climbs.filter(c=>c.kind==='puerto').length;
  const arrival=R.arrivalClocks(S.start,ref.total,plannerMargin());
  const times=plannerTimes(ref,arrival,I);
  const stats=pvStat('!range','Distancia',km(t.distance),'km')+pvStat('altitud','Desnivel',has?'+'+int(t.gain):'—',has?'m':'')+
    pvStat('climbs','Puertos',has?climbN:'—')+pvStat('confianza','Duración',clockDuration(ref.total),'h');
  const breakdown=esc(Wizard.stopSummary(S,ref).breakdown);
  const pauseLink=jump('pausas','<span>'+(breakdown||'Paradas <b>0 min</b>')+'</span>'+pvArrow);
  const aux=S.view==='sencilla'?pauseLink:
    '<span>Media <b>'+(mov>0?nf1.format(t.distance*3600/mov)+' km/h':'—')+'</b></span>'+pauseLink+
    (Number.isFinite(work)?jump('trabajo','<b>'+int(work)+' kJ</b>'):'');
  const df=R.difficulty(t);
  const flow=pvFlow(RL);
  const mainTitle=pvHead(flow.stages[0],'ruta','Ruta',(ref!==S.tl?REFERENCES[S.exp.reference]+' · ':'')+(S.range?'Tramo · ':'')+(has?df.label+' · '+int(df.points)+' pts':'Sin altitud'));
  const goalLabel=Number.isFinite(S.arrivalGoal)?'Meta '+pvClock(S.arrivalGoal):'Objetivos';
  const head='<div class="pv-route-title">'+mainTitle+jump('!deadlines',plannerIcon('flag')+goalLabel,'pv-goal','Editar horarios objetivo y hora límite de llegada')+'</div>';
  const statsHtml='<div class="pv-figures"><div class="pv-values pv-four">'+stats+'</div>'+
    '<div class="pv-aux">'+aux+'</div></div>';
  const extra = S.view==='completa' ? '<div class="pv-links pv-extra">'+jump('climbs','Subidas')+jump('firme','Firme')+jump('puntos','Puntos')+jump('analisis','Análisis')+'</div>':'';
  const goal = activeCutoffs().length ? deadlineCompact() : '';
  const route='<section class="pv-route dp-part" data-part="0">'+head+statsHtml+goal+extra+'</section>';
  const weather=flow.stages[2];
  const data=forecast.rows.some(w=>!w.outsideForecast)&&!S.wxErr;
  const note=data?forecast.name+(S.wxStale?' · Guardada':''):'Previsión';
  const wxHead=pvHead(weather,'tiempo','Tiempo',note);
  const wxValues=data?pvSkyValues(forecast.rows,skyMain,rainMain):'';
  const alert=weather.tip&&weather!==flow.next&&weather.state==='bad'?jump('tiempo',esc(weather.tip),'pv-danger'):'';
  const extras=S.view==='completa'?'<div class="pv-links pv-extra">'+(data?jump('!best','Mejor hora'+(bhMain!=='—'&&bhMain!=='…'?' · '+bhMain:''))+jump('wx-chart','Gráficas'):'')+jump('wx-kit','Ropa y luz')+jump('f-equipo','Equipo')+'</div>':'';
  const wx='<section class="pv-sky dp-part" data-part="2">'+wxHead+wxValues+alert+light.html+extras+'</section>';
  const result=ready?key=>strategyResult(flow,ref,wt,forecast,key):null;
  const review=plannerReview(flow,noticeEntries(RL,v));
  return '<div class="pv-board">'+currentGroupLink()+pvGlance(t,times,result,weatherRows)+review+route+pvPace(flow.stages[1],bpl,I,wt)+wx+plannerSupply(flow.supply)+'</div>'+pvDock(flow);
}

/** Única puerta a cada apartado del plan: siempre su ventana. Si ya está abierta, va a su sitio sin cerrarla. */
function openAt(id){
  const at=planAt(id);
  if(!at||S.stage!=='plan')return false;
  if(BOOK?.view?.jump)BOOK.view.jump(at)||BOOK.view.leave(id);
  else if(BOOK?.view)BOOK.view.leave(id);
  else openRitmo(at);
  return true;
}
/** Qué apartado de la ventana es ese sitio. «go:cara:tipo:sitio» elige ese mismo punto en su pestaña. */
function planAt(id){
  const to=/^go:(\w+):(\w+):(.+)$/.exec(id);
  return to?{face:to[1],pick:{kind:to[2],at:to[3]}}:id==='!notices'?{face:'avisos'}:id==='pace'?{face:'ritmo'}:NUTRI_AT[id]||(RUTA_AT[id]?{face:'ruta',...RUTA_AT[id]}:null);
}
/** Botón de la portada que abre un destino. Si hay varios, el título de su apartado. */
function pvButton(id){const all=[...document.querySelectorAll('#top [data-pv]')].filter(e=>e.dataset.pv===id);return all.find(e=>e.matches('.pv-head'))||all[0]}
function plannerLink(id) {
  // Para pasar de la guía a otro diálogo, sustituir el contenido del diálogo
  // activo. No encadenar un cierre asíncrono que pueda borrar el calendario.
  if(dialog.open){
    const sameDialog=id.startsWith('!')&&!(id==='!work-settings'&&S.feeding)&&!['!notices','!best','!deadlines'].includes(id)&&!(officialOnly()&&id==='!work-settings');
    if(sameDialog)dialog.scrollTop=0;
    else dialog.close();
  }
  if(id==='roadbook')return openBook();
  if(openAt(id))return;
  if(id==='!notices')return openRitmo({face:'avisos'});
  if(id==='!strategy')return openMyStrategies('detalles');
  if(officialOnly()&&id==='!work-settings'){
    toast('Solo avituallamientos oficiales. Revisa esta opción en Paradas.');
    return void openAt('f-paradas');
  }
  if(id==='back'){
    const back=bookBack();
    goTo('top');BOOK_BACK=back;
    return bookReturn();
  }
  if(id==='!start-calendar')return startPickerOpen();
  if(id==='!engine')return stepPanel('scenarios');
  if(id==='!fit')return openFitMenu();
  if(id==='!llevar')return document.getElementById('change')?.click();

  if(id==='!work-settings')return foodAlerts();
  return goTo(id);
}
function plannerIntro(ready) {
  const active=S.versions.length||S.strategyName ? strategyName() : '';
  const label=active?'Mis estrategias · '+active:'Mis estrategias';
  return '<div class="pv-intro"><div class="pv-plan-title">'+
    '<button type="button" class="pv-plans" data-act="strategies" aria-haspopup="dialog" title="'+esc(label)+'">'+
    '<span class="pv-eyebrow">'+esc(label)+'</span>'+ic('chevdn')+'</button><h2>'+esc(S.name)+'</h2></div>'+
    (ready?dashboardTacticHtml(true):'')+'</div>';
}

function pvSecondary(key,title,html){
  return `<details class="pv-secondary" data-sec="${key}" ${isOpen(key)?'open':''}><summary>${esc(title)}${ic('chevdn')}</summary><div>${html}</div></details>`;
}
function pvHeading(id) {
  const jump=plannerButton;
  const title={briefing:isXcm(S.pace)?'Brífing XCM':'Brífing','sec-compare':'Después de la salida'}[id];
  return '<div class="pv-pagehead">'+jump('back',pvArrow+' '+(bookBack()?backName(bookBack()):'Planner'),'pv-back',!bookBack()?'Volver al Planner':SCREENS[bookBack().screen]?'Volver a '+backName(bookBack()):'Volver al rutómetro')+'<h2 tabindex="-1">'+esc(title)+'</h2></div>';
}
/** Al volver de una ventana, el resumen se completa con la mejor hora si aún no se había buscado. */
const topLater=()=>{if(!bestHourReady())setTimeout(()=>{if(!BOOK&&S.track&&S.stage==='plan'&&!plannerPage&&document.getElementById('top'))renderTop();},60);};
function renderTop() {
  const t = S.track, tab = plannerPage;
  const forecast=plannerWeather();
  const {skyMain,rainMain}=skyRain(forecast.rows);
  const RL = !tab ? riskList() : [];
  const v = !tab ? verdictData() : null;
  const durBig = clockDuration(S.tl.total), durU = 'h';
  const wt = watts(), I = R.INTENTS[S.pace.intent] || R.INTENTS.custom, bpl = (R.BIKE_PROFILES[S.pace.profile] || R.BIKE_PROFILES.road_endurance).label;
  // Con una ventana encima no se ve: se busca al cerrarla.
  const bh = !tab && (!BOOK || bestHourReady()) ? bestHourState() : {s:'loading'};
  const BH_TXT = { loading: ['…', 'calculando con la previsión'], best: [hm(S.start), 'Ya sales a la mejor hora'], out: ['—', 'La previsión aún no llega a ese día'], late: ['—', 'Sin franja libre de avisos'], error: ['—', 'Sin previsión'] };
  const [bhMain, bhSub] = bh.s === 'better' ? [hm(bh.st), 'Alternativa según previsión'] : BH_TXT[bh.s];
  const topEl = document.getElementById('top'), ae = document.activeElement;
  const keep = ae && topEl.contains(ae) ? (ae.matches('.pv-result') ? '.pv-result' : ae.matches('.pv-reasons summary') ? '.pv-reasons summary' : ae.dataset.pv ? `[data-pv="${ae.dataset.pv}"]` : ae.dataset.act ? `[data-act="${ae.dataset.act}"]` : ae.dataset.inv ? `[data-inv="${CSS.escape(ae.dataset.inv)}"]` : paceFocusKey(ae)) : null;
  let content = '';
  const ready=!tab&&strategyBusy?.route!==S.id&&strategyUpToDate();
  const ref=!tab&&plannerTimeline(),light=!tab&&plannerLight(ref);
  const weatherRows=tab?[]:forecast.rows.map(wxPoint);
  if (!tab) content=`<div class="pv-rail">
      ${plannerIntro(ready)}
      ${plannerActions(ready)}
      ${plannerOverview({I,bpl,wt,skyMain,rainMain,forecast,RL,v,bhMain,ready,ref,light,weatherRows})}
    </div>`;
  else {
    let html='';
    if(tab==='briefing')html=briefingHtml();
    content=pvHeading(tab)+(html?`<div class="tp" id="tp-${tab}">${html}</div>`:'');
  }
  // Hay botones que abren lo mismo (título y llegada): el foco vuelve al que lo tenía, no al primero.
  const nth = keep ? [...topEl.querySelectorAll(keep)].indexOf(ae) : 0;
  const focusXcm=ae?.matches?.('#top .xcm-points summary'),focusDistance=ae?.matches?.('#top .distance-details summary');
  topEl.innerHTML = `<div class="brief pv-new ${tab?'pv-detail':'pv-overview'}">${content}</div>`;
  if(tab)clearPlannerProfile();
  else mountPlannerProfile({plot:topEl.querySelector('.pv-glance'),track:t,climbs:S.climbs,weather:weatherRows,sunset:light.sunset,icon:plannerGlyph});
  if(focusDistance&&!dialog.open)topEl.querySelector('.distance-details summary')?.focus({preventScroll:true});
  if(focusXcm&&!dialog.open)topEl.querySelector('.xcm-points summary')?.focus({preventScroll:true});
  if (keep && !dialog.open) topEl.querySelectorAll(keep)[Math.max(0, nth)]?.focus({preventScroll:true});
}

function hardest() {
  return S.climbs.reduce((b, c) => (!b || c.gain > b.gain ? c : b), null);
}


// ---------- Mapa ----------
// colores del track
const PAL = { cara: '#d92d20', lateral: '#f08c2a', favor: '#16a34a', poco: '#9aa4ad', cold: [235, 80, 48], hot: [0, 80, 48] };
const pal = () => PAL;
/** Escala de temperatura de la propia ruta (de su mínima a su máxima), para que se vean las diferencias. */
function tempRange() {
  const v = (S.along || []).map((w) => w.temp).filter((x) => x !== undefined && x !== null);
  if (!v.length) return [0, 35];
  const lo = Math.min(...v), hi = Math.max(...v);
  return hi - lo < 2 ? [lo - 1, hi + 1] : [lo, hi];
}
function tempColor(t) {
  const [lo, hi] = tempRange(), f = Math.max(0, Math.min(1, (t - lo) / (hi - lo))), { cold, hot } = pal();
  return `hsl(${Math.round(cold[0] + (hot[0] - cold[0]) * f)} ${Math.round(cold[1] + (hot[1] - cold[1]) * f)}% ${Math.round(cold[2] + (hot[2] - cold[2]) * f)}%)`;
}
const gustColor = (g) => { const f = Math.max(0, Math.min(1, g / 60)); return `hsl(${Math.round(120 - 120 * f)} 75% 42%)`; };
const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
function segColor(w) {
  if (!w || w.wind === undefined) return css('--w-poco') || '#8A94A6';
  if (S.mode === 'temp') return tempColor(w.temp);
  if (S.mode === 'rachas') return gustColor(w.gust);
  return pal()[w.rel.kind];
}
/** Parte de la distancia con viento de cara (sin contar el «poco viento»). */
function headShare(rows=S.along) {
  if (!rows) return 0;
  return R.headwindStretches(S.track.points, rows).headM / (S.track.distance || 1);
}


// ---------- Perfil ----------
const PW = 720, PAD = { l: 40, r: 14, t: 26, b: 40 };
const shown = () => R.climbFilter(S.climbs, S.climbView);
const climbNo = (c) => S.climbs.indexOf(c) + 1;
const catOf = (c) => R.climbCategory(c);
const catColor = (c) => R.CAT_COLOR[catOf(c)];
const catInk = (c) => (['2', '3', '4', ''].includes(catOf(c)) ? '#111' : '#fff');
/**
 * Dibujo del perfil a pantalla completa entre d0 y d1. `detail`: ventana pequeña, con su propia escala de altitud y el % de cada tramo.
 */
function profileSvg({ d0, d1, W, H, axis = 'km', detail: fine = false, yr = null, scaleOut = null, feeds: feedsIn = null }) {
  const t = S.track, P = t.points, total = t.distance, span = d1 - d0 || 1;
  let mn = Infinity, mx = -Infinity;
  for (let d = d0; d <= d1; d += Math.max(20, span / 400)) { const e = R.pointAt(P, d).es; if (e < mn) mn = e; if (e > mx) mx = e; }
  const unit = fine ? (mx - mn > 200 ? 50 : 20) : 50;
  let lo = Math.floor((mn - (fine ? 10 : 20)) / unit) * unit, hi = Math.ceil((mx + (fine ? 25 : 20)) / unit) * unit;
  if (yr) { lo = yr[0]; hi = yr[1]; }   // escala vertical fija mientras dura un gesto
  if (scaleOut) { scaleOut.lo = lo; scaleOut.hi = hi; }
  const L0 = PAD.l, L1 = W - PAD.r;
  const t0 = R.timeAt(P, S.tl.t, d0), t1 = R.timeAt(P, S.tl.t, d1);
  const f = (d) => (axis === 'horas' ? (R.timeAt(P, S.tl.t, d) - t0) / ((t1 - t0) || 1) : (d - d0) / span);
  const x = (d) => L0 + f(d) * (L1 - L0);
  const y = (e) => PAD.t + (1 - (e - lo) / (hi - lo || 1)) * (H - PAD.t - PAD.b);
  const base = H - PAD.b, inR = (d) => d >= d0 - 1 && d <= d1 + 1;
  const step = Math.max(fine ? 15 : 60, span / 360);
  const area = (a, b, fill) => {
    a = Math.max(a, d0); b = Math.min(b, d1); if (b <= a) return '';
    const pts = [`${x(a).toFixed(1)},${base}`];
    for (let d = a; d < b; d += step) pts.push(`${x(d).toFixed(1)},${y(R.pointAt(P, d).es).toFixed(1)}`);
    pts.push(`${x(b).toFixed(1)},${y(R.pointAt(P, b).es).toFixed(1)}`, `${x(b).toFixed(1)},${base}`);
    return `<polygon points="${pts.join(' ')}" fill="${fill}"/>`;
  };
  let fills = '';
  if (S.profColor === 'pendiente') {
    const seg = step * 2;
    for (let d = d0; d < d1; d += seg) {
      const e2 = Math.min(d1, d + seg), g = (R.pointAt(P, e2).es - R.pointAt(P, d).es) / (e2 - d || 1);
      fills += area(d, e2, R.gradeColor(g));
    }
  } else {
    fills = area(d0, d1, 'var(--prof-base)') + shown().map((c) => area(c.start, c.end, catColor(c))).join('');
  }
  const olPts = [];
  for (let d = d0; d <= d1; d += step) olPts.push({ x: x(d), y: y(R.pointAt(P, d).es), d });
  olPts.push({ x: x(d1), y: y(R.pointAt(P, d1).es), d: d1 });
  const outline = olPts.map((q) => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(' ');
  // muros: el perfil se pinta en rojo grueso donde hay tramos de más del 12 %
  let wallLines = '';
  for (const w of S.walls) {
    if (w.end < d0 || w.start > d1) continue;
    const pts = []; for (let d = Math.max(w.start, d0); d <= Math.min(w.end, d1); d += 10) pts.push(`${x(d).toFixed(1)},${y(R.pointAt(P, d).es).toFixed(1)}`);
    if (pts.length > 1) wallLines += `<polyline points="${pts.join(' ')}" fill="none" stroke="var(--bad)" stroke-width="${fine ? 5 : 4}" stroke-linecap="round"/>`;
  }
  // puntos solo donde la línea cambia de pendiente (los quiebros de la línea ya simplificada), sin repetir los de la cima de un puerto con número
  const sumX = shown().filter((c) => inR(c.end)).map((c) => x(c.end));
  const turns = R.simplifyIdx(olPts, fine ? 1.6 : 2, fine ? 60 : 40).slice(1, -1).map((i) => olPts[i]).filter((q) => !sumX.some((sx) => Math.abs(sx - q.x) < 8));
  const dots = turns.map((q) => `<circle cx="${q.x.toFixed(1)}" cy="${q.y.toFixed(1)}" r="3" fill="var(--prof-line)" stroke="var(--card)" stroke-width="1.5"/>`).join('');
  const yTicks = []; const ys = Math.max(unit, Math.ceil((hi - lo) / 4 / unit) * unit);
  for (let e = lo; e <= hi; e += ys) yTicks.push(`<line x1="${L0}" x2="${L1}" y1="${y(e)}" y2="${y(e)}" stroke="var(--line)"/><text x="${L0 - 5}" y="${y(e) + 4}" text-anchor="end">${e}</text>`);
  let xs = span > 100000 ? 20000 : span > 40000 ? 10000 : span > 15000 ? 5000 : span > 6000 ? 1000 : 500;
  while (W < PW && (L1 - L0) * xs / span < 30) xs *= 2;   // en un perfil estrecho, menos marcas
  const xTicks = []; for (let d = Math.ceil(d0 / xs) * xs; d <= d1; d += xs) xTicks.push(`<text x="${x(d)}" y="${base + 13}" text-anchor="middle">${xs < 1000 ? km(d) : d / 1000}</text>`);
  // horas de paso arriba: las de los extremos de lo que se ve y las horas en punto con sitio entre medias
  const tAt = (ms) => R.distAtTime(P, S.tl.t, ms);
  const hours = [[d0, hm(at(d0)), 'start']];
  for (let h = Math.ceil((S.start + t0) / 3600000) * 3600000; h < S.start + t1; h += 3600000) {
    const dd = tAt(h - S.start), xx = x(dd);
    if (xx - L0 > 50 && L1 - xx > 50 && (W >= PW || hours.length < 2 || xx - x(hours.at(-1)[0]) > 44)) hours.push([dd, hm(h), 'middle']);
  }
  hours.push([d1, hm(at(d1)), 'end']);
  const hl = hours.map(([d, l, a]) => `<text x="${x(d)}" y="${PAD.t - 10}" text-anchor="${a}" class="hr">${l}</text>`).join('');
  const numBoxes = [];   // dónde caen los números de subida: las etiquetas de muro se apartan de ellos
  const nums = shown().filter((c) => c.end > d0 && c.start < d1).map((c) => {
    const mid = (Math.max(c.start, d0) + Math.min(c.end, d1)) / 2, nm = fine && x(Math.min(c.end, d1)) - x(Math.max(c.start, d0)) > 70 ? climbName(c) : '';
    numBoxes.push({ x0: x(mid) - (String(climbNo(c)).length + (nm ? nm.length + 3 : 0)) * 3.6, x1: x(mid) + (String(climbNo(c)).length + (nm ? nm.length + 3 : 0)) * 3.6, y: y(Math.min(c.top, R.pointAt(P, Math.min(c.end, d1)).es + 30)) - 6 });
    return `<text x="${x(mid)}" y="${y(Math.min(c.top, R.pointAt(P, Math.min(c.end, d1)).es + 30)) - 6}" text-anchor="middle" style="font-weight:700;fill:var(--text)">${climbNo(c)}${nm ? ` · ${esc(nm)}` : ''}</text>`;
  }).join('');
  // etiquetas de muro, las mismas filas que la hoja de ruta de la vista rápida (y las de dentro de un puerto solo con el detalle ampliado)
  const wr = S.wallsWhy ? { rows: [], inner: new Map() } : R.wallRows(S.walls, S.climbs.map((c) => ({ start: c.start, end: c.end, cat: catOf(c) })));
  const wItems = [...wr.rows, ...(fine ? [...wr.inner.values()] : [])].filter((w) => inR(w.d)).sort((a, b) => b.avg - a.avg)
    .map((w) => ({ ...w, name: `MURO ${int(w.avg * 100)} %`, wy: y(R.pointAt(P, w.d + (w.length || 0) / 2).es) }));
  const tagW = (n) => n.length * 6.6 + 14;
  const tagBoxes = [];   // dónde caen las etiquetas de muro: los % de pendiente se apartan de ellas (la etiqueta ya dice la pendiente)
  const wallTags = R.placeTowns(wItems, (d) => x(d), tagW, { gap: 4, x0: L0, x1: L1 }).filter((w) => {
    const ty = Math.max(PAD.t + 20, w.wy - 24);
    return !numBoxes.some((b) => w.cx + w.w / 2 > b.x0 && w.cx - w.w / 2 < b.x1 && Math.abs(b.y - (ty + 8)) < 16);
  }).map((w) => {
    const ty = Math.max(PAD.t + 20, w.wy - 24), lx = (w.cx - w.w / 2).toFixed(1);
    tagBoxes.push({ x0: w.cx - w.w / 2 - 14, x1: w.cx + w.w / 2 + 14, y0: ty - 14, y1: ty + 20 });
    return `<g class="mtag"><line x1="${w.x.toFixed(1)}" x2="${w.x.toFixed(1)}" y1="${(ty + 15).toFixed(1)}" y2="${(w.wy - 3).toFixed(1)}" stroke="var(--bad)" stroke-width="1.5"/><rect x="${lx}" y="${ty.toFixed(1)}" width="${w.w.toFixed(1)}" height="15" fill="var(--card)" stroke="var(--navy)"/><rect x="${lx}" y="${ty.toFixed(1)}" width="4" height="15" fill="var(--bad)" stroke="var(--navy)"/><text x="${(w.cx + 2).toFixed(1)}" y="${(ty + 11).toFixed(1)}" text-anchor="middle">${w.name}</text></g>`;
  }).join('');
  // con detalle, el % de cada tramo
  let pcts = '';
  if (fine) {
    // en pantalla completa el paso depende de los píxeles: un número cada 34 px como mínimo
    const seg = [250, 500, 1000, 2000, 5000].find((sg) => (sg / span) * (L1 - L0) >= 34) || 0;
    for (let d = Math.floor(d0 / (seg || 1)) * (seg || 1); seg && d < d1; d += seg) {
      const a = Math.max(d, d0), b = Math.min(d + seg, d1);
      if (b - a < seg * 0.5) continue;
      const g = (R.pointAt(P, b).es - R.pointAt(P, a).es) / (b - a);
      const px0 = (x(a) + x(b)) / 2, py0 = Math.min(y(R.pointAt(P, a).es), y(R.pointAt(P, b).es)) - 5;
      if (tagBoxes.some((t) => px0 > t.x0 && px0 < t.x1 && py0 > t.y0 && py0 < t.y1)) continue;
      pcts += `<text x="${(x(a) + x(b)) / 2}" y="${Math.min(y(R.pointAt(P, a).es), y(R.pointAt(P, b).es)) - 5}" text-anchor="middle" class="pc">${nf1.format(g * 100)}</text>`;
    }
  }
  let strip = '';
  if (S.mode === 'precision') {
    for (const q of precisionFor()?.sectors||[]) if(q.b>d0&&q.a<d1) strip += `<rect x="${x(Math.max(q.a,d0))}" y="${base+22}" width="${x(Math.min(q.b,d1))-x(Math.max(q.a,d0))+.5}" height="6" fill="${precisionColors[q.level]}"/>`;
    strip += `<text x="${L0-5}" y="${base+28}" text-anchor="end" class="sl">Datos</text>`;
  } else if (S.mode === 'superficie') {
    for (const g of surfSegs()) if (g.d1 > d0 && g.d0 < d1) strip += `<rect x="${x(Math.max(g.d0, d0))}" y="${base + 22}" width="${x(Math.min(g.d1, d1)) - x(Math.max(g.d0, d0)) + .5}" height="6" fill="${surfColor(g.cls)}"/>`;
    strip += `<text x="${L0 - 5}" y="${base + 28}" text-anchor="end" class="sl">Firme</text>`;
  } else if (S.along) {
    const cuts = S.samples.map((s) => s.d);
    for (let k = 0; k < cuts.length - 1; k++) if (cuts[k + 1] > d0 && cuts[k] < d1) strip += `<rect x="${x(Math.max(cuts[k], d0))}" y="${base + 22}" width="${x(Math.min(cuts[k + 1], d1)) - x(Math.max(cuts[k], d0)) + .5}" height="6" fill="${segColor(S.along[k])}"/>`;
    strip += `<text x="${L0 - 5}" y="${base + 28}" text-anchor="end" class="sl">${S.mode === 'temp' ? 'Temp.' : S.mode === 'rachas' ? 'Rachas' : 'Viento'}</text>`;
  }
  const pIcon = (k, cx, cy, col) => `<path transform="translate(${(cx - 7).toFixed(1)} ${cy - 7}) scale(.583)" d="${SVG[k]}" fill="none" stroke="${col}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`;
  const feeds = S.feeding && S.feedOnMap ? (feedsIn || feeding()).map((fd, i) => (inR(fd.d) ? `<g class="ptoma" data-act="toma-open" data-i="${i}"><circle cx="${x(fd.d)}" cy="${base - 10}" r="9" fill="var(--card)" stroke="var(--tick)" stroke-width="1.5"/>${pIcon(tomaIcons(fd)[0], x(fd.d), base - 10, 'var(--text)')}</g>` : '')).join('') : '';
  const drops = (S.showFont ? fountains() : []).filter((fo) => inR(fo.d)).map((fo) => pIcon('drop', x(fo.d), base - 16, 'var(--meteo)')).join('');
  const flags = stations().filter((st) => inR(st.d)).map((st) => pIcon('flag', x(st.d), base - 16, 'var(--tick)')).join('');
  const pins = fine ? S.wps.filter((w) => inR(w.d)).map((w) => `${pIcon(wpType(w.type)[1], x(w.d), PAD.t + 9, 'var(--text)')}<line x1="${x(w.d)}" x2="${x(w.d)}" y1="${PAD.t + 18}" y2="${base}" stroke="var(--accent)" stroke-dasharray="2 3"/>`).join('') : '';
  // poblaciones arriba, para orientarse: de la más a la menos importante, mientras quepan sin pisarse
  // (en el perfil entero sin aldeas; ampliado, todas)
  const tw = towns().filter((tn) => inR(tn.d) && ((fine && span <= 15000) || tn.place !== 'hamlet'));
  const townLbl = R.placeTowns(tw, x, (n) => n.length * 6.3 + 4, { x0: L0, x1: L1 }).map((tn) => {
    const ty = PAD.t + 11, ey = y(R.pointAt(P, tn.d).es);
    return `<g class="town"><line x1="${tn.x.toFixed(1)}" x2="${tn.x.toFixed(1)}" y1="${ty + 4}" y2="${ey.toFixed(1)}" stroke="var(--muted)" stroke-dasharray="1.5 2.5" opacity=".8"/><text x="${tn.cx.toFixed(1)}" y="${ty}" text-anchor="middle">${esc(tn.name)}</text></g>`;
  }).join('');
  let cur = '';
  if (S.cursorD !== null && inR(S.cursorD)) {
    const cy = y(R.pointAt(P, S.cursorD).es);
    cur = `<line x1="${x(S.cursorD)}" x2="${x(S.cursorD)}" y1="${PAD.t}" y2="${base}" stroke="var(--text)" stroke-dasharray="3 3"/><circle cx="${x(S.cursorD)}" cy="${cy}" r="5" fill="var(--text)" stroke="var(--bg)" stroke-width="2"/>`;
  }
  return `<svg class="profile" id="pfsvg" data-d0="${d0}" data-d1="${d1}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Perfil de elevación">
    ${yTicks.join('')}${fills}<polyline points="${outline}" fill="none" stroke="var(--prof-line)" stroke-width="2" stroke-linejoin="miter" stroke-miterlimit="2"/>${wallLines}${dots}${townLbl}${pcts}${nums}${wallTags}${xTicks.join('')}${hl}${strip}${pins}${flags}${feeds}${drops}${cur}</svg>`;
}
/** El perfil a pantalla completa, si está abierto, sigue a los cambios. */
function renderProfile() { if (pfOpen()) drawPfull(); }
// ---------- Animación del viento (partículas que se mueven con el viento previsto) ----------

// ---------- Perfil a pantalla completa: ventana que se amplía con los dedos ----------
const PF = { ptrs: new Map(), g: null, yr: null, lastScale: null, feeds: null, raf: 0, tapAt: 0, tapX: 0, tapY: 0, ro: null, back: null };
const pfOpen = () => !!(S.pfv && document.getElementById('pfull')?.open);
const PF_MIN = 400;
const pfClamp = (d0, d1) => {
  const total = S.track.distance, span = Math.min(total, Math.max(PF_MIN, d1 - d0));
  const a = Math.max(0, Math.min(total - span, d0));
  return [a, a + span];
};
function ensurePfull() {
  let dlg = document.getElementById('pfull');
  if (dlg) return dlg;
  dlg = document.createElement('dialog'); dlg.id = 'pfull'; dlg.className = 'pfull'; dlg.setAttribute('aria-label', 'Perfil de la ruta a pantalla completa');
  dlg.innerHTML = `<div class="pf-head"><b id="pf-title">Perfil</b>
      <div id="pfull-info" class="readout" aria-live="polite"><span class="pf-full">Toca el perfil para ver la hora, el tiempo y el viento en ese punto.</span><span class="pf-brief">Toca el perfil para ver un punto.</span></div>
      <span class="pf-tools">
      <button type="button" data-pf="out" aria-label="Alejar">−</button><button type="button" data-pf="in" aria-label="Acercar">+</button>
      <button type="button" data-pf="all" aria-label="Toda la ruta"><span class="pf-l">Toda la ruta</span><span class="pf-s" aria-hidden="true">Todo</span></button><button type="button" data-pf="close" aria-label="Cerrar el perfil">✕</button></span></div>
    <div id="pfplot" tabindex="0" role="group" aria-label="Perfil de la ruta. Pellizca para acercar y arrastra para moverte; con teclado, flechas, más y menos"></div>
    <p class="pf-hint">Pellizca para acercar, arrastra para moverte, toca para ver un punto.</p><p class="pf-rot">Gira el móvil para verlo más ancho.</p>`;
  document.body.appendChild(dlg);
  const plot = dlg.querySelector('#pfplot');
  dlg.addEventListener('close', () => { document.body.classList.remove('noscroll'); S.pfv = null; PF.ptrs.clear(); PF.g = null; PF.yr = null; PF.feeds = null; PF.ro?.disconnect(); document.querySelector('[data-act=prof-full]')?.focus(); });
  dlg.addEventListener('click', (e) => {
    const b = e.target.closest('[data-pf]'); if (!b) return;
    const v = b.dataset.pf, mid = S.cursorD !== null && S.cursorD >= S.pfv[0] && S.cursorD <= S.pfv[1] ? S.cursorD : (S.pfv[0] + S.pfv[1]) / 2;
    if (v === 'close') dlg.close(); else if (v === 'all') { S.pfv = [0, S.track.distance]; drawPfull(); } else pfZoomAt(mid, v === 'in' ? 1.6 : 1 / 1.6);
  });
  // gestos: todo sobre el contenedor fijo, porque el SVG se sustituye en cada fotograma
  plot.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' && e.button !== 0) return; e.preventDefault(); try { plot.setPointerCapture(e.pointerId); } catch {} PF.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); pfGestureStart(); });
  plot.addEventListener('pointermove', (e) => { if (!PF.ptrs.has(e.pointerId)) return; PF.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); pfGestureMove(); });
  const up = (e) => { if (!PF.ptrs.has(e.pointerId)) return; const tap = e.type === 'pointerup' && PF.ptrs.size === 1 && PF.g?.mode === 'one' && !PF.g.moved; PF.ptrs.delete(e.pointerId); pfGestureStart(); if (tap) pfTap(e); if (!PF.ptrs.size) { PF.yr = null; PF.feeds = null; drawPfull(); } };
  plot.addEventListener('pointerup', up); plot.addEventListener('pointercancel', up); plot.addEventListener('lostpointercapture', (e) => { if (PF.ptrs.has(e.pointerId)) up({ type: 'pointercancel', pointerId: e.pointerId }); });
  plot.addEventListener('wheel', (e) => { e.preventDefault(); const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1), f = Math.exp(-dy * (e.ctrlKey ? 0.01 : 0.0015)); pfGestureStart(); pfZoomAt(pfDistAt(e.clientX), f); clearTimeout(PF.wt); PF.wt = setTimeout(() => { if (!PF.ptrs.size) { PF.yr = null; PF.feeds = null; schedulePf(); } }, 250); }, { passive: false });
  plot.addEventListener('contextmenu', (e) => e.preventDefault());
  plot.addEventListener('keydown', (e) => {
    const [a, b] = S.pfv, span = b - a, k = e.key;
    if (k === 'ArrowLeft' || k === 'ArrowRight') { e.preventDefault(); const dir = k === 'ArrowLeft' ? -1 : 1; if (e.shiftKey) { S.pfv = pfClamp(a + dir * span / 5, b + dir * span / 5); drawPfull(); } else { const nd = Math.max(0, Math.min(S.track.distance, (S.cursorD ?? (a + b) / 2) + dir * span / 50)); if (nd < a || nd > b) S.pfv = pfClamp(nd - span / 2, nd + span / 2); focusAt(nd); } }
    else if (k === '+' || k === '=') { e.preventDefault(); pfZoomAt((a + b) / 2, 1.6); } else if (k === '-') { e.preventDefault(); pfZoomAt((a + b) / 2, 1 / 1.6); }
    else if (k === 'Home') { e.preventDefault(); S.pfv = [0, S.track.distance]; drawPfull(); }
  });
  PF.ro = new ResizeObserver(() => { if (pfOpen()) drawPfull(); });
  document.addEventListener('gesturestart', (e) => { if (pfOpen()) e.preventDefault(); }, { passive: false });
  return dlg;
}
/** Distancia (m) bajo un punto de pantalla, dentro de la ventana que se ve. */
function pfDistAt(clientX) {
  const el = document.getElementById('pfplot'), r = el.getBoundingClientRect(), W = el.clientWidth, [a, b] = S.pfv;
  const x = ((clientX - r.left) / (r.width || 1)) * W, f = Math.max(0, Math.min(1, (x - PAD.l) / (W - PAD.l - PAD.r)));
  return a + f * (b - a);
}
function pfZoomAt(dc, factor) {
  const [a, b] = S.pfv, span = b - a, ns = Math.max(PF_MIN, Math.min(S.track.distance, span / factor)), f = (dc - a) / (span || 1);
  S.pfv = pfClamp(dc - f * ns, dc - f * ns + ns); schedulePf();
}
function schedulePf() { cancelAnimationFrame(PF.raf); PF.raf = requestAnimationFrame(() => drawPfull()); }
/** Empieza (o reempieza, al cambiar el número de dedos) un gesto con la ventana de ahora. */
function pfGestureStart() {
  if (!PF.yr) PF.yr = PF.lastScale;
  if (!PF.feeds && S.feeding && S.feedOnMap) PF.feeds = feeding();
  const pts = [...PF.ptrs.values()], [a, b] = S.pfv, wasTwo = PF.g?.mode === 'two';
  if (pts.length === 1) PF.g = { mode: 'one', x0: pts[0].x, y0: pts[0].y, a, b, moved: wasTwo };   // al soltar un dedo del pellizco no cuenta como toque
  else if (pts.length >= 2) {
    const [p, q] = pts, cx = (p.x + q.x) / 2;
    PF.g = { mode: 'two', dist0: Math.max(10, Math.hypot(p.x - q.x, p.y - q.y)), a, b, dAnchor: pfDistAt(cx) };
  } else PF.g = null;
}
function pfGestureMove() {
  const g = PF.g; if (!g) return;
  const el = document.getElementById('pfplot'), W = el.clientWidth, usable = W - PAD.l - PAD.r, pts = [...PF.ptrs.values()];
  if (g.mode === 'one' && pts[0]) {
    const dx = pts[0].x - g.x0;
    if (!g.moved && Math.abs(dx) < 6 && Math.abs(pts[0].y - g.y0) < 6) return;
    g.moved = true;
    const shift = -(dx / (el.getBoundingClientRect().width || 1)) * W / usable * (g.b - g.a);
    S.pfv = pfClamp(g.a + shift, g.b + shift); schedulePf();
  } else if (g.mode === 'two' && pts.length >= 2) {
    const [p, q] = pts, ratio = Math.hypot(p.x - q.x, p.y - q.y) / g.dist0, ns = Math.max(PF_MIN, Math.min(S.track.distance, (g.b - g.a) / ratio));
    const r = el.getBoundingClientRect(), cx = (((p.x + q.x) / 2 - r.left) / (r.width || 1)) * W, f = Math.max(0, Math.min(1, (cx - PAD.l) / usable));
    S.pfv = pfClamp(g.dAnchor - f * ns, g.dAnchor - f * ns + ns); schedulePf();
  }
}
/** Toque: marca ese punto; si es el segundo toque seguido en el mismo sitio, acerca. */
function pfTap(e) {
  const d = pfDistAt(e.clientX), now = performance.now();
  if (now - PF.tapAt < 300 && Math.hypot(e.clientX - PF.tapX, e.clientY - PF.tapY) < 24) { PF.tapAt = 0; pfZoomAt(d, 2); return; }
  PF.tapAt = now; PF.tapX = e.clientX; PF.tapY = e.clientY;
  focusAt(Math.max(0, Math.min(S.track.distance, d)));
}
function drawPfull() {
  const el = document.getElementById('pfplot'); if (!el || !S.pfv || !S.track) return;
  const W = Math.max(280, el.clientWidth), H = Math.max(160, el.clientHeight), [d0, d1] = S.pfv, out = {};
  el.innerHTML = profileSvg({ d0, d1, W, H, detail: d1 - d0 <= 30000, yr: PF.yr, scaleOut: out, feeds: PF.feeds });
  PF.lastScale = [out.lo, out.hi];
  const t = document.getElementById('pf-title'); if (t) t.textContent = `Perfil · km ${km(d0)} a ${km(d1)}`;
  el.setAttribute('aria-label', `Perfil de la ruta del km ${km(d0)} al ${km(d1)}. Pellizca para acercar y arrastra para moverte; con teclado, flechas, más y menos`);
}
function openPfull() {
  if (!S.track) return;
  const dlg = ensurePfull();
  S.pfv = [0, S.track.distance]; PF.yr = null; PF.feeds = null;
  document.body.classList.add('noscroll');
  if (!dlg.open) dlg.showModal();
  PF.ro?.observe(document.getElementById('pfplot'));
  if (S.cursorD !== null && S.cursorD !== undefined) { const pfi = document.getElementById('pfull-info'); if (pfi) pfi.innerHTML = cursorInfoHtml(S.cursorD, true); }
  requestAnimationFrame(() => { drawPfull(); document.getElementById('pfplot')?.focus({ preventScroll: true }); });
}
const closePfull = () => { const d = document.getElementById('pfull'); if (d?.open) d.close(); };
/** Planifica solo el tramo [a, b] (en km de la ruta entera), o toda la ruta con null. */
function restoreRangeSettings(r) {
  const oldOff=S.surfOffset||0;
  if(r){
    const first=S.full.points.find(p=>p.d>=r[0]),last=S.full.points.findLast(p=>p.d<=r[1]);
    if(!first||!last||last.d<=first.d)return false;
    r=[first.d,last.d];
  }
  const newOff=r?r[0]:0,newLen=r?r[1]-r[0]:S.full.distance;
  const moved=R.moveRangeSettings({wps:S.wps,fuel:S.fuel,archive:S.rangeArchive},oldOff,newOff,newLen);
  Object.assign(S,{wps:moved.wps,fuel:moved.fuel,rangeArchive:moved.archive,range:r});
  return true;
}
function setRange(r) {
  closePfull();
  if(!restoreRangeSettings(r))return toast('El tramo necesita más de un punto',true);
  SMART_UNDO=null;S.cursorD=null;S.tCursor=null;
  build();update();fetchWeather();
  toast(r?`Planificando del km ${km(S.range[0])} al ${km(S.range[1])} · puntos fuera del tramo conservados`:'Planificando toda la ruta');
}
const LAYERS = [['mapArrows', 'Flechas'], ['showKm', 'Kilómetros'], ['showFont', 'Fuentes', ' (también en el perfil)'], ['showServ', 'Servicios'], ['mapFood', 'Tomas'], ['mapWps', 'Waypoints'], ['mapClimbs', 'Subidas'], ['mapStops', 'Paradas y rellenos'], ['mapGoals', 'Horas límite'], ['mapNotes', 'Avisos']];


const wxValue=(n,u)=>Number.isFinite(n)?esc(R.weatherNumber(n))+' '+u:'—';
/** Marca un punto de la ruta en el perfil, en el mapa y en las gráficas del tiempo. */
/** Texto de lectura de un punto de la ruta: km, hora, elevación, pendiente y tiempo. */
function cursorInfoHtml(d, compact = false) {
  const p = R.pointAt(S.track.points, d), w = wxAt(d);
  const g = R.gradeAt(S.track.points, d, 100);
  const available=w&&!w.outsideForecast;
  const temp=available?` · Aire ${wxValue(w.temp,'°C')} · sensación ${wxValue(w.feels,'°C')}`:'';
  const dir=available&&Number.isFinite(w.windFrom)&&w.rel?` del ${compass(w.windFrom)}, ${KIND_TXT[w.rel.kind]}`:'';
  const wind=available?`Viento ${wxValue(w.wind,'km/h')}${dir} · rachas ${wxValue(w.gust,'km/h')}`:'';
  const position=`<b>${km(d)} km, ${hm(at(d))}</b>`;
  if (compact) return `${position} · ${int(p.es)} m · ${pct(g)}${workLabel(routeWork(),d)}${temp}${wind?' · '+wind:''}`;
  let txt=`${position} · Elevación: <b>${int(p.es)} m</b><br>Pendiente: ${pct(g)}${workLabel(routeWork(),d)}${temp}`;
  if(wind){
    const comp=Math.abs(w.rel?.head)>=0.5?` (${int(Math.abs(w.rel.head))} km/h de componente)`:'';
    txt+=' <br>'+wind+comp;
  }
  return txt;
}
function focusAt(d) {
  S.cursorD = d;
  S.tCursor = at(d) - S.start;
  const p = R.pointAt(S.track.points, d);
  const pfi = document.getElementById('pfull-info'); if (pfi) pfi.innerHTML = cursorInfoHtml(d, true);
  renderProfile();
}

const avoided = (d) => fuel().avoid.some((a) => Math.abs(a - d) < 50);
const poiKey = (kind,id) => kind + ':' + String(id);
function savedPoi(kind,id) { return S.wps.find(w => w.poi?.key === poiKey(kind,id)); }
function poiData(kind,id) {
  const current = (kind === 'water' ? fountains() : services()).find(v => String(v.id) === String(id));
  const saved = savedPoi(kind,id);
  if (!current && !saved) return null;
  return saved ? {...saved.poi,...(current||{}),d:saved.d,name:saved.name} : current;
}
function poiWaterAllowed(kind,v) {
  return kind === 'water' ? v.check?.status !== 'dry' && R.waterVerification(sourceChecks()[v.id]).status !== 'dry' && !drySourceAt(v.d) : !drySourceAt(v.d);
}
function poiPopup(kind,v) {
  const saved = savedPoi(kind,v.id), waterAllowed = poiWaterAllowed(kind,v);
  const title = v.name || v.kind || 'Punto de agua', stop = saved ? (saved.stop??0) : (kind === 'water' ? 0 : (S.pace.stopMin??0));
  const label = kind === 'water' ? v.kind : R.SERVICE_KINDS[v.kind];
  return `<div class="poi-popup">
    <strong>${esc(title)}</strong><small>${esc(label || '')} · km <span class="num">${km(v.d)}</span> · <span class="num">${hm(at(v.d))}</span></small>
    <small>${v.off < 30 ? 'Junto al recorrido' : 'A '+int(v.off)+' m del recorrido · Desvío no incluido'}${kind === 'service' ? ' · '+esc(v.hours || 'Horario sin confirmar') : ' · Comprueba el estado y la potabilidad'}</small>
    ${saved ? '<span class="poi-added">Añadido a la ruta</span>' : ''}
    <label class="inline">Parada <select data-poi-stop aria-label="Duración de la parada">${[...new Set([...STOP_MIN,stop])].sort((a,b)=>a-b).map(m=>`<option value="${m}" ${m===stop?'selected':''}>${m?m+' min':'Sin parar'}</option>`).join('')}</select></label>
    ${waterAllowed ? `<label class="check"><input type="checkbox" data-poi-water ${saved?.water?'checked':''}> Prever un relleno de agua</label><small>${waterPointInfo(v.d).confirmed?'Disponibilidad registrada · verifica potabilidad':'Disponibilidad sin comprobar · relleno provisional'}</small>` : '<small>Punto marcado sin agua. Puedes guardarlo como parada.</small>'}
    <button type="button" class="btn go block poi-add" data-act="poi-save" data-kind="${kind}" data-id="${esc(v.id)}">${saved?'Guardar cambios':'+ Añadir a mi ruta'}</button>
    ${saved?`<button type="button" class="linkbtn" data-act="del-wp" data-i="${S.wps.indexOf(saved)}">Quitar de la ruta</button>`:''}
  </div>`;
}
function savePoi(kind,id,minutes,refill) {
  if (!['water','service'].includes(kind)) return false;
  const v=poiData(kind,id);
  if (!v || !Number.isFinite(v.d) || v.d<0 || v.d>S.track.distance) return false;
  const prev=savedPoi(kind,id), water=!!refill && poiWaterAllowed(kind,v);
  let stop=Number(minutes);
  if (!Number.isFinite(stop)) stop=0;
  stop=Math.max(0,Math.min(180,Math.round(stop)));
  const changed=(!prev ? stop>0 || water : prev.stop!==stop || prev.water!==water);
  if (changed) holdMeals();
  const name=v.name || v.kind || 'Punto de agua';
  const w={...(prev||{}),d:v.d,type:'oficial',name,stop,water,food:prev?.food||'no',
    poi:{key:poiKey(kind,id),id:String(id),category:kind,kind:v.kind,lat:v.lat,lon:v.lon,off:v.off,hours:v.hours||'',unsure:!!v.unsure}};
  if (prev) Object.assign(prev,w); else S.wps.push(w);
  S.wps.sort((a,b)=>a.d-b.d);
  S.open['group-route']=true;
  S.open[kind==='water'?'f-agua':'f-serv']=true;
  retime(); update();
  return true;
}
function editPoi(kind,id) {
  const v=poiData(kind,id); if (!v) return;
  dialog.innerHTML=`<div class="dlg"><h3>Punto de la ruta <button type="button" class="linkbtn" data-act="close" aria-label="Cerrar">×</button></h3>${poiPopup(kind,v)}</div>`;
  dialog.showModal();
}

/** «Puntos de agua» dentro de Bidones y agua: estado de la búsqueda, y cada fuente con «Rellenar aquí» (o «Quitar relleno» si ya hay uno). */

const KIND_TXT = { cara: 'de cara', lateral: 'lateral', favor: 'a favor', poco: 'poco viento' };
const CLIMB_HOW = `Se buscan en dos escalas. <b>Puertos</b>: sobre el perfil suavizado, de un punto bajo a una cima, aunque por el camino haya bajaditas (hasta 35 m o el 30 % de lo subido, como mucho 80 m); así una subida larga que va «a escalones» cuenta entera. <b>Repechos</b>: las subidas cortas que quedan fuera de los puertos.
      El inicio y el final son los que dan más peso a la subida (desnivel × pendiente): un llano largo delante o detrás queda fuera.
      Cuentan desde 40 m al 2,5 %, los repechos pequeños desde 20 m al 3 % (en «Todas») y los puertos tendidos desde 150 m al 2 % o 200 m al 1,5 %.
      La categoría sale de longitud × pendiente media, como en Strava: 4ª desde 8.000 (p. ej. 2 km al 4 %), 3ª desde 16.000, 2ª desde 32.000, 1ª desde 64.000 y especial desde 80.000.`;
/** Ficha de la subida elegida: datos, tramos más duros y perfil kilómetro a kilómetro con su pendiente. */
function climbCard(sel, bare = false) {
  const c = S.climbs[sel];
  if (!c) return '';
  const P = S.track.points, det = R.climbDetail(P, c), k = catOf(c), i = S.climbs.indexOf(c);
  const what = c.kind === 'puerto' || c.gain >= 100 ? 'Puerto' : 'Repecho';
  // dureza: la cifra va en tinta normal y el color de la pendiente en un punto (los colores de pendiente no dan contraste como texto)
  const tile = (g, big, label) => `<div class="hd"><b><i style="background:${R.gradeColor(g)}"></i>${big}</b><small>${label}</small></div>`;
  const hard = [
    det.hardest1k && c.length >= 1300 && tile(det.hardest1k.grade, pct(det.hardest1k.grade), `Kilómetro más duro<br>km ${km(det.hardest1k.d0)}–${km(det.hardest1k.d1)}`),
    det.hardest500 && c.length >= 700 && tile(det.hardest500.grade, pct(det.hardest500.grade), '500 m más duros'),
    tile(c.max, pct(c.max), 'Rampa máxima<br>(100 m)'),
  ].filter(Boolean);
  const inWalls = S.walls.filter((w) => w.start < c.end && w.end > c.start);
  const w = wxAt(c.end);
  const wind = w && w.wind != null && w.rel ? `<span class="cw"><i style="background:${pal()[w.rel.kind]}"></i>${int(w.wind)} km/h ${KIND_TXT[w.rel.kind] || ''} en la cima${w.temp != null ? ` · ${int(w.temp)} °C` : ''}</span>` : '';
  // perfil del puerto: barras por tramo, coloreadas por pendiente y con el % encima
  const W = 360, H = 210, L = 32, Rr = 6, T = 24, B = 28;
  const lo = Math.floor((R.pointAt(P, c.start).es - 10) / 50) * 50, hi = Math.ceil((c.top + 25) / 50) * 50;
  const x = (d) => L + ((d - c.start) / (c.end - c.start || 1)) * (W - L - Rr), y = (e) => T + (1 - (e - lo) / (hi - lo || 1)) * (H - T - B);
  let bars = '';
  for (const sp of det.splits) {
    const e0 = R.pointAt(P, sp.d0).es, e1 = R.pointAt(P, sp.d1).es, col = R.gradeColor(sp.grade);
    let pts = `${x(sp.d0)},${H - B} `;
    for (let d = sp.d0; d < sp.d1; d += 25) pts += `${x(d).toFixed(1)},${y(R.pointAt(P, d).es).toFixed(1)} `;
    pts += `${x(sp.d1)},${y(e1)} ${x(sp.d1)},${H - B}`;
    bars += `<polygon points="${pts}" fill="${col}" stroke="var(--bg)" stroke-width="1.5"/>`;
    if (x(sp.d1) - x(sp.d0) > 24) bars += `<text x="${(x(sp.d0) + x(sp.d1)) / 2}" y="${Math.min(y(e0), y(e1)) - 6}" text-anchor="middle" class="pc">${nf1.format(sp.grade * 100)}</text>`;
  }
  const ticks = [];
  for (let e = lo; e <= hi; e += Math.max(50, Math.ceil((hi - lo) / 4 / 50) * 50)) ticks.push(`<line x1="${L}" x2="${W - Rr}" y1="${y(e)}" y2="${y(e)}" stroke="var(--line)"/><text x="${L - 4}" y="${y(e) + 4}" text-anchor="end">${e}</text>`);
  let lastX = -99;
  const kms = det.splits.map((sp) => { const xx = x(sp.d0); if (xx - lastX < 38 || x(c.end) - xx < 42) return ''; lastX = xx; return `<text x="${xx}" y="${H - B + 15}" text-anchor="middle">${km(sp.d0)}</text>`; }).join('') + `<text x="${x(c.end)}" y="${H - B + 15}" text-anchor="end">${km(c.end)}</text>`;
  const step = det.splits.length ? det.splits[0].d1 - det.splits[0].d0 : 0;
  return `<div class="climbcard">
    ${bare ? '' : `<div class="cc-head"><span class="n" style="background:${catColor(c)};color:${catInk(c)}">${climbNo(c)}</span>
      <div class="cc-ttl">${climbName(c) ? `<b class="ccname">${esc(climbName(c))}</b>` : ''}<b>${what} ${k ? `de ${R.catLabel(k).toLowerCase()}` : 'sin categoría'}</b><small>km ${km(c.start)} → ${km(c.end)}</small></div>
      <button class="chipbtn" data-act="climb-rename" data-i="${i}">${climbName(c) ? 'Cambiar nombre' : 'Ponerle nombre'}</button></div>`}
    <div class="cc-stats"><div><b>${km(c.length)}<small> km</small></b><span>Longitud</span></div><div><b>${pct(c.avg)}</b><span>Pendiente media</span></div><div><b>${int(c.gain)}<small> m</small></b><span>Desnivel</span></div><div><b>${int(c.top)}<small> m</small></b><span>Altitud de la cima</span></div></div>
    ${climbWork(c)}<p class="cc-when">Pasas de <b>${hm(at(c.start))}</b> a <b>${hm(at(c.end))}</b> (${dur(at(c.end) - at(c.start))})</p>${wind ? `<p class="cc-wind">${wind}</p>` : ''}
    <div class="cc-hard">${hard.join('')}</div>
    ${inWalls.length ? `<div class="wallband"><b>Muros (más del 12 %)</b>${inWalls.map((m) => `<span>km ${km(m.start)} · ${nf1.format(m.avg * 100)} % · ${int(Math.round(m.length / 10) * 10)} m</span>`).join('')}</div>` : ''}
    <svg class="climbsvg" viewBox="0 0 ${W} ${H}" aria-hidden="true">${ticks.join('')}${bars}${kms}</svg>
    <div class="legend"><span><i style="background:var(--g1)"></i>&lt; 3 %</span><span><i style="background:var(--g2)"></i>3-6 %</span><span><i style="background:var(--g3)"></i>6-9 %</span><span><i style="background:var(--g4)"></i>9-12 %</span><span><i style="background:var(--g5)"></i>&gt; 12 %</span><span class="muted">Tramos de ${step >= 950 ? '1 km' : `${int(step)} m`}</span></div>
  </div>`;
}

// ---------- Tiempo, avituallamiento y exportar ----------
// ---------- Avituallamiento: despensa, bidones y plan por toma ----------
const K_PANTRY = 'tv-despensa';
const K_SWEAT = 'tv-sudor';
const K_SWEAT_ML = 'tv-sudor-ml';
// La habitual vive en el perfil y no la toca ninguna ruta. Cada ruta lleva la suya en fuel: 'auto' (la que propone el motor
// con la temperatura) o un nivel elegido. Los planes guardados antes de esto no tienen el campo y siguen con la habitual.
const SALTS = {low:'Poca',normal:'Normal',high:'Mucha'};
const sweatHabit = () => { const v = store.get(K_SWEAT_ML, 'normal'); return Object.hasOwn(WATER_SWEAT,v) ? v : 'normal'; };
const saltHabit = () => { const v = store.get(K_SWEAT, 'normal'); return Object.hasOwn(SALTS,v) ? v : 'normal'; };
const sweatChoice = () => { const v = S.fuel ? S.fuel.sweat : 'auto'; return v === 'auto' || Object.hasOwn(WATER_SWEAT,v||'') ? v : null; };
const sweatMotor = () => sweatAdvice(meanTemp(), sweatHabit());
const fluidSweat = () => { const v = sweatChoice(); return v === 'auto' ? sweatMotor() : v || sweatHabit(); };
const sweatKind = () => Object.hasOwn(SALTS,S.fuel?.saltSweat||'') ? S.fuel.saltSweat : saltHabit();
/** Por qué se propone ese nivel, en una frase. */
function sweatWhy(){
  const t=meanTemp(),habit=sweatHabit(),name=WATER_SWEAT[habit].toLowerCase();
  if(t===null)return S.wxLoading?'Cargando la previsión':'Sin previsión todavía: cuenta tu habitual, '+name;
  return int(t)+' °C de media. '+(sweatMotor()===habit?'Tu habitual es '+name:'Con frío, menos que tu habitual ('+name+')');
}
const K_HOUR = 'tv-horatipo';
/** Mi hora tipo (global, en este dispositivo, como la despensa): lo que tomas cada hora. Que se use o no, se guarda en cada ruta (`F.hourOn`). */
const hourPat = () => { const h = store.get(K_HOUR, null) || {}; return { every: 60, terrain: !!h.terrain, slots: Array.isArray(h.slots) ? h.slots.filter((x) => x && Array.isArray(x.items)).map((x) => ({ min: Math.max(0, Math.min(59, Math.round(+x.min) || 0)), items: x.items.filter((i) => i && typeof i.id === 'string').map((i) => ({ id: i.id, n: Math.max(1, Math.min(6, Math.round(+i.n) || 1)) })) })) : [] }; };
const saveHour = (fn) => { const h = hourPat(); fn(h); store.set(K_HOUR, { slots: h.slots, terrain: h.terrain }); };
const FUEL_DEF = () => ({ v: 3, sweat: 'auto', naAuto: true, bottlesMode: 'smart', bottleSize: null, avoid: [], bottles: [{ ml: 600, hc: 36, na: 360, auto: true }, { ml: 600, hc: 36, na: 360, auto: true }], refillWith: 'agua', refillPowder: false, mlh: null, holders: 2, naTarget: null, refills: [], onlyStock: false, stock: {}, tomas: null });
/** Despensa (global, en este dispositivo): alimentos por defecto con tus cambios y los que añadas, y cuáles usas. */
function pantry() {
  const saved = store.get(K_PANTRY, null) || {};
  const edits = saved.edits || {}, own = saved.own || [];
  const list = [...R.FOODS_DEFAULT.map((f) => ({ ...f, ...(edits[f.id] || {}) })), ...own];
  const on = saved.on || PANTRY_ON;
  return list.map((f) => ({ ...f, on: !!on[f.id] }));
}
function savePantry(fn) { const saved = store.get(K_PANTRY, null) || {}; fn(saved); store.set(K_PANTRY, saved); }
const routePantry = () => routeFoods(S.fuel,pantry());
const foodsById = () => Object.fromEntries(routePantry().map((f) => [f.id, f]));
const fuel = () => { const F = (S.fuel ||= FUEL_DEF()); if (F.bottlesMode == null) F.bottlesMode = 'manual'; if (!Array.isArray(F.avoid)) F.avoid = []; if (!Array.isArray(F.bottles)) R.migrateBottles(F, foodsById()); if (F.holders == null) F.holders = Math.max(2, F.bottles.filter((b) => !b.pick).length); if (F.drinkMode == null && F.refills?.length) F.drinkMode = 'manual'; return F; };
/** Bidones iguales juntos: [{ n, ml, hc, na }] en el orden en que se beben. */
function bottleGroups() {
  const out = [];
  for (const b of fuel().bottles.filter((x) => !x.pick)) { const g = out.find((x) => x.ml === b.ml && x.hc === b.hc && x.na === b.na); if (g) g.n++; else out.push({ n: 1, ml: b.ml, hc: b.hc, na: b.na }); }
  return out;
}
/** Bidones que se cogen por el camino (no salen contigo): con su km, su hora y dónde. */
function picksNow() {
  if (officialOnly()) return [];
  const sts = stations();
  return fuel().bottles.map((b, k) => ({ b, k })).filter(({ b }) => b.pick && b.pick.d > 0).map(({ b, k }) => {
    const d = Math.min(b.pick.d, S.track.distance), st = sts.find((x) => Math.abs(x.d - d) < 300);
    return { k, ml: b.ml, hc: Math.round(b.hc || 0), na: Math.round(b.na || 0), d, ms: R.timeAt(S.track.points, S.tl.t, d), name: st ? st.name : '', late: b.pick.d >= S.track.distance };
  }).filter((x) => !x.late);   // lo que se coge después de la meta no cuenta
}
/** Sobres de polvo para los rellenos: uno por bidón que rellenas, si rellenas «como al salir» y esos bidones llevan hidratos o sodio. */
function powderSachets() {
  const F = fuel(), start = F.bottles.filter((b) => !b.pick), nRef = refillsNow().length + stationRefills().length;
  if (F.refillWith !== 'igual' || !nRef || !start.some((b) => b.hc > 0 || b.na > 0)) return null;
  return { n: nRef * start.length, bottles: start.length, refills: nRef, hc: Math.round(start.reduce((a, b) => a + b.hc, 0) / start.length), na: Math.round(start.reduce((a, b) => a + b.na, 0) / start.length) };
}
const refillName = () => { const F = fuel(); return F.refillWith === 'igual' ? 'lo mismo que al salir' : (foodsById()[F.refillWith]?.name || 'agua').toLowerCase(); };
/** Tomas guardadas con el formato anterior ({ms, grams, what}): se pasan al nuevo sin perderlas. */
function migrateFuel() {
  if (!S.custom || (S.fuel && S.fuel.tomas)) { S.custom = null; return; }
  const byId = foodsById(), map = { gel: 'gel', bar: 'barrita', bid: 'isot', fruta: 'platano' };
  const F = fuel();
  F.tomas = S.custom.map((c) => {
    const f = byId[map[c.what]];
    const food = f ? { ...f, hc: c.grams || f.hc } : { id: 'gen', name: c.label || 'Toma', abbr: (c.label || 'Toma').slice(0, 6), icon: '🍴', kind: 'gel', hc: c.grams || 0, na: 0, caf: 0 };
    return { ms: c.ms, items: [{ id: food.id, n: 1, food }] };
  });
  S.custom = null;
}
const meanTemp = () => { const a = (S.along || []).filter((w) => w.temp !== undefined && w.temp !== null); return a.length ? a.reduce((x, w) => x + w.temp, 0) / a.length : null; };
const mlPerHour = () => (officialOnly() ? fuel().officialMlh : null) || fuel().mlh || (R.fluidRange(meanTemp(), fluidSweat())?.mid ?? 500);
/** Paradas y avituallamientos (waypoints «Avituallamiento oficial»): un bar, una fuente, un avituallamiento de carrera. Dónde, a qué hora y qué haces en cada uno. */
const FOOD_AT = [['no', 'Paso sin comer'], ['mio', 'Como lo mío'], ['suyo', 'Como de lo que dan'], ['trae', 'Como otra cosa que indico (bar, me la traen…)']];
const STOP_MIN = [0, 1, 2, 3, 4, 5, 10, 15, 20, 30, 45, 60];
/** Editor de lo que te traen en un avituallamiento: qué es, peso (opcional), hidratos y sodio; los hidratos pueden salir del peso. */
function bringEditor(x) {
  const hc = x.bring.reduce((a, b) => a + b.hc, 0), na = x.bring.reduce((a, b) => a + b.na, 0);
  return `<div class="bring"><p class="hint info" data-info="parada-bring-${x.i}">Lo que tomas en ${esc(x.name)} (un bar, o lo que te traen) cuenta como una toma tuya a esa hora; el resto del plan se ajusta.</p>
    ${x.bring.map((b, k) => `<div class="brow"><input type="text" maxlength="20" data-bring="name" data-w="${x.i}" data-k="${k}" value="${esc(b.name)}" placeholder="Arroz y pollo" aria-label="Qué te traen">
      <label>Peso<span class="unit"><input type="number" min="0" max="2000" step="10" inputmode="numeric" data-bring="g" data-w="${x.i}" data-k="${k}" value="${b.g || ''}" aria-label="Peso en gramos"> g</span></label>
      <label>Hidratos<span class="unit"><input type="number" min="0" max="300" step="1" inputmode="numeric" data-bring="hc" data-w="${x.i}" data-k="${k}" value="${b.hc}" aria-label="Gramos de hidratos"> g</span></label>
      <label>Sodio<span class="unit"><input type="number" min="0" max="3000" step="10" inputmode="numeric" data-bring="na" data-w="${x.i}" data-k="${k}" value="${b.na}" aria-label="Miligramos de sodio"> mg</span></label>
      <button class="chipbtn" data-act="bring-del" data-w="${x.i}" data-k="${k}" aria-label="Quitar ${esc(b.name || 'esto')}">Quitar</button></div>`).join('')}
    <div class="row"><button class="chipbtn" data-act="bring-add" data-w="${x.i}">+ Añadir algo que tomas</button>
      <select data-bringpre="${x.i}" aria-label="Añadir calculando los hidratos"><option value="">Calcular hidratos de…</option>${R.BRING_PRESETS.map((q) => `<option value="${q.id}">${esc(q.name)} (${q.p} g/100 g)</option>`).join('')}</select><span data-info-anchor="parada-bring-${x.i}"></span></div>
    <p class="hint">${hc ? `Llevas <b>${int(hc)} g</b> de hidratos${na ? ` y ${int(na)} mg de sodio` : ''} en esta parada.` : 'Pon al menos los hidratos: sin ellos el plan no cuenta esta comida.'} Los hidratos de comida cocinada son aproximados: cámbialos por los tuyos si los sabes.</p></div>`;
}
function stations() {
  return S.wps.map((w, i) => ({ w, i })).filter(({ w }) => w.type === 'oficial' && w.d <= S.track.distance && (!officialOnly() || (!w.poi && w.d>0 && w.d<S.track.distance)))
    .map(({ w, i }) => ({ i, d: w.d, ms: R.timeAt(S.track.points, S.tl.t, w.d), name: w.name, food: w.food || 'no', water: w.water !== false, stop: w.stop || 0, bring: w.food === 'trae' ? R.cleanBring(w.bring) : [] }));
}
const stationRefills = () => stations().filter((x) => x.water && x.ms > 0 && x.ms < S.tl.total && (officialOnly() || !drySourceAt(x.d))).sort((a,b)=>a.d-b.d).filter((x,i,all)=>!all.slice(0,i).some(y=>Math.abs(y.d-x.d)<(officialOnly()?1:300)));
/** Rellenos con su km y su hora de ahora: se guardan por km, así siguen en su sitio si cambias el ritmo o una parada. */
/** Cómo se rellena el agua: «smart» (la app propone dónde) o «manual» (los tuyos). Quien ya tenía rellenos puestos sigue en manual. */
const drinkMode = () => { const F = fuel(); if (officialOnly()) return 'official'; return F.drinkMode || (F.refills.length ? 'manual' : 'smart'); };
let WMEMO = null;
/** Lo que había antes del último «Plan inteligente», para «Deshacer» (solo en memoria: no sobrevive a recargar). */
let SMART_UNDO = null;
let SMART_SHOWN = null;   // id de la ruta en la que se ha pulsado «Plan inteligente»: ahí se enseña qué ha decidido
const undoOk = () => !!SMART_UNDO && SMART_UNDO.id === S.id;
/** Cuándo se creó la táctica de cada ruta (solo en esta sesión): es lo que enseña la barra de estado. */
const TAC_AT = {};
/** Lo que el usuario tiene a mano y la táctica pisaría. */
function tacticaOwn() {
  const F = fuel();
  return [F.tomas ? 'tus tomas' : '', F.hourOn ? 'tu hora tipo (se desactiva)' : '', drinkMode() === 'manual' && F.refills.length ? 'tus rellenos' : '', F.bottlesMode === 'manual' ? 'tus bidones' : '', withPlan(waterProfileNow) && F.mlh ? 'tus ml/h' : '', meanTemp() !== null && !F.naAuto && F.naTarget ? 'tu sodio' : ''].filter(Boolean);
}
/** «Crear tu TactikVelo»: si no hay nada tuyo, lo hace todo sin preguntar; si lo hay, deja elegir entre rehacer solo las tomas o todo. */

let strategyJob=0, strategyDraft=null, strategyBusy=null;
const planCopy=v=>JSON.parse(JSON.stringify(v));
// Identidad del pacing decidido por el usuario, independiente de consultas
// externas y de cálculos automáticos de agua.
// El ritmo se normaliza como al reabrir la ruta: el orden de sus campos no es un cambio del ciclista.
// strategyStamp no lo usa: Race Display guarda esa huella con cada preparación.
const paceStamp=()=>R.migratePace(S.pace);
function pacingInputStamp(){
  return fingerprint([S.id,S.start,S.reversed,S.range,paceStamp(),S.sources,S.exp?.engine?['engine',S.exp.engine,...(S.exp.marginBase?[S.exp.marginBase]:[])]:S.exp?.reference,S.priority,S.outing,S.wps,S.cutoffs,S.arrivalGoal,S.track?.distance]);
}
function pacingRevisionCurrent(){
  return !!(S.strategyRevision?.pacingStamp&&S.strategyRevision.pacingStamp===pacingInputStamp())||strategyRevisionCurrent();
}
function strategyStamp(){
  // Identity of the reviewed inputs and resulting schedule; no personal data
  // is sent to any external service, and the hash is not a security token.
  const f=S.fuel?{...S.fuel}:null;if(f)delete f.waterAck;
  return fingerprint([S.id,S.start,S.reversed,S.range,S.pace,S.sources,S.exp?.marginBase?[S.exp.engine,S.exp.marginBase]:S.exp?.engine||S.exp?.reference,S.priority,S.outing,S.wps,f,S.gph,S.every,S.feedMode,S.feeding,S.exp?.engine?exportSettings({...S.exp,reference:S.exp.engine}):S.exp,
    S.arrivalGoal,S.cutoffs,S.track?.distance,S.track?.hasEle,S.surf?.segs,S.wxStale,S.wxErr,S.wxLoading,
    S.tl?.t,S.tlSlow?.t,S.stopsKey,[S.alongCentral,S.alongSlow].map(rows=>rows?.map(w=>[w.d,w.eta,w.temp,w.feels,w.wind,w.windFrom,w.gust,w.rainProb,w.code,w.outsideForecast])),
    S.fountains?.at,sourceChecks(),pantry(),workConfig()]);
}
// En automático cuenta el ritmo elegido, no los gramos: con el motor MTB cambian solos al llegar el firme o la previsión.
const carbChoice=()=>S.gphAuto&&S.pace.intent!=='custom'?R.carbSuggest(S.pace)?.mid??S.gph:S.gph;
function strategyUndoStamp(){
  const f=S.fuel?{...S.fuel}:null;
  if(f){delete f.waterAck;if(f.bottlesMode==='smart')delete f.bottles;
    // Los intervalos calculados siguen al horario; lo que elige el ciclista es la modalidad.
    if(f.strategy?.auto){const {enabled,mode,auto,live,drinkPortion,budget,reserve}=f.strategy;f.strategy={enabled,mode,auto,live,drinkPortion,budget,reserve};}}
  return fingerprint([S.id,S.start,S.reversed,S.range,paceStamp(),S.sources,S.exp?.engine?['engine',S.exp.engine,...(S.exp.marginBase?[S.exp.marginBase]:[])]:S.exp?.reference,S.wps,f,carbChoice(),S.every,S.feedMode,S.feeding,S.exp.tomas,S.cutoffs,S.arrivalGoal]);
}
function strategyRevisionCurrent(){
  return !!(S.strategyRevision?.stamp&&S.track&&S.strategyRevision.stamp===strategyStamp());
}
/** ¿Ha cambiado algo del ciclista desde la última estrategia? La previsión y OSM se recalculan solos y no cuentan. */
function strategyUpToDate(){
  const r=S.strategyRevision;
  if(!r||!S.track||S.view!=='sencilla'&&!S.feeding&&!officialOnly())return false;
  return pacingRevisionCurrent()&&(!r.inputStamp||r.inputStamp===strategyUndoStamp());
}
function strategyWeatherComplete(){
  const scenarios=[S.alongCentral,S.alongSlow];
  if(derivedMode(plannerMode()))scenarios.push(plannerWeather().rows);
  return S.sources?.weather!==false&&!!S.wx&&S.wxKey===wxKeyNow()&&!S.wxErr&&!S.wxStale&&!S.wxLoading&&
    scenarios.every(rows=>rows?.length&&rows.every(w=>!w.outsideForecast&&
      [w.temp,w.feels,w.wind,w.windFrom,w.gust,w.rainProb,w.code].every(Number.isFinite)));
}
function strategyEvaluate(start,engine,preview=false,pace=S.pace,margin=false){
  const original=S, caches=[WMEMO,BKEY,BWHY,TMEMO,precisionMemo];
  try{
    // Private copy of mutable route settings. The track/forecast are read-only.
    const feeding=original.view!=='sencilla'||original.feeding||officialOnly();
    S={...original,start,pace,evaluating:true,fuel:planCopy(original.fuel||FUEL_DEF()),exp:{...original.exp},feeding,open:{...original.open}};
    if(engine!==undefined)selectEngine(S.exp,engine,margin);
    if(!original.feeding)S.exp.tomas=feeding;
    WMEMO=null;BKEY=null;BWHY=null;TMEMO=null;
    retime();
    // The existing logistics engine recalculates both clocks after changes
    // to automatic refills. Manual/official settings are never reset here.
    settleRefills();
    let stable=JSON.stringify(refillStopList())===S.stopsKey;
    if(!stable){retime();settleRefills();stable=JSON.stringify(refillStopList())===S.stopsKey;}
    if(preview)return {engine:S.exp.engine,timeline:S.tl};
    const water=feeding?waterAssessment():{state:"covered"}, v=verdictData(), controls=cutoffResults();
    const available=water.points||[];
    return {start,pace:S.pace,feeding,total:S.tl.total,slow:planTotal(),moving:S.tl.moving,stable,avgW:S.load?.avgW,np:S.load?.np,kj:routeWork()?.total,
      water:water.state,waterReview:!!(feeding&&!water.integrated&&weatherWaterNotice(water.climate)),
      weather:strategyWeatherComplete(),elevation:!!S.track.hasEle,verdict:v?.level||'warn',
      dataIssues:strategyDataNotices().filter(r=>r.required).map(r=>r.text),
      reasons:(v?.reasons||[]).map(r=>r.text),verdictReasons:(v?.reasons||[]).map(r=>({...r,category:R.noticeCategory(r)})),controls,
      points:available.map(p=>({d:p.d,name:p.font||p.name||'Recarga',confirmed:!!p.confirmed,unavailable:!!p.unavailable})),
      bottles:fuel().bottles.filter(b=>!b.pick).length,fuel:planCopy(S.fuel),exp:{...S.exp},
      settings:strategyStamp()};
  }finally{S=original;[WMEMO,BKEY,BWHY,TMEMO,precisionMemo]=caches;}
}
const strategyClock=ms=>{const t=R.toMinute(ms);return esc(hm(t)+(startOfDay(t)!==startOfDay(S.start)?' · '+new Date(t).toLocaleDateString('es-ES',{day:'numeric',month:'numeric'}):''));};
function strategyArrival(s,slow=false){return !Number.isFinite(s.start)||!Number.isFinite(s.total)||s.total<=0||(slow&&(!Number.isFinite(s.slow)||s.slow<s.total))?'—':strategyClock(s.start+(slow?s.slow:s.total));}
const ISSUE_AT={agua:['water','f-bidones'],clima:['wind','tiempo'],horarios:['clock','!deadlines'],avituallamiento:['food','f-totales']};
/** Los detalles con los textos hechos, para `detailsHtml` (estrategias.js). */
function strategyView({current,selected,status,locked,candidates}){
  const changed=selected.start!==current.start,state=status.level,ok=status.canSave;
  const margin=x=>x.controls.length?Math.min(...x.controls.map(c=>c.margin)):null;
  const said=m=>!Number.isFinite(m)?'—':(m>=0?'+':'−')+(m<0?Math.ceil(Math.abs(m)/60000):Math.floor(m/60000))+' min';
  const metric=(n,unit)=>Number.isFinite(n)?int(n)+' '+unit:'—',speed=selected.moving>0?S.track.distance/selected.moving*3600:NaN;
  const next=margin(selected),own=S.fuel?tacticaOwn():[],pct=n=>Number.isFinite(n)?nf1.format(100*n)+' %':'—';
  const cal=calibrationEvidence(timeRows(),R.timeCalibrationKey(S.pace)).global;
  return {locked,intent:(R.INTENTS[S.pace.intent]||R.INTENTS.custom).label,
    title:!ok?'No se pudo calcular el horario':state==='ready'?'Todo encaja':state==='conflict'?'Hay algo que resolver':plural(status.details.length,'punto','puntos')+' por revisar',
    note:!ok?'Revisa los datos de la ruta.':state==='ready'?'Con los datos disponibles. Comprueba las condiciones antes de salir.':'Los puntos con flecha te llevan a arreglarlos.',
    issues:status.details.map(r=>{const at=r.category==='horarios'&&R.noticeSource(r)==='tiempo'?['moon','tiempo']:ISSUE_AT[r.category];return {text:r.text,bad:r.level==='bad',kind:at?.[0]||'alert',go:!at?'':r.category==='agua'&&officialOnly()?'f-paradas':at[1]};}),
    offer:changed?{from:strategyClock(current.start),to:strategyClock(selected.start),ok}:null,
    facts:[['Salida',strategyClock(selected.start)],['Llegada',strategyArrival(selected)],...(S.exp.engine?[]:[['Llegada prudente',strategyArrival(selected,true)]]),['Motor',engineName()],['Tiempo parado',int((selected.total-selected.moving)/60000)+' min'],
      ['Media en marcha',Number.isFinite(speed)?nf1.format(speed)+' km/h':'—'],['Trabajo',metric(selected.kj,'kJ')],['Potencia media',metric(selected.avgW,'W')],['Potencia normalizada',metric(selected.np,'W')],
      ...(next!==null?[['Margen más justo',said(next)+(changed?' (antes '+said(margin(current))+')':''),next<0]]:[])],
    third:S.exp.engine?'Duración':'Prudente',
    hours:[current,...candidates].sort((a,b)=>b.start-a.start).map(r=>({on:r===selected,cells:[strategyClock(r.start),strategyArrival(r),S.exp.engine?clockDuration(r.total):strategyArrival(r,true),said(margin(r)),{ready:'Bien',conflict:'Crítico'}[strategyStatus(r).level]||'Revisar']})),
    waterNote:plural(selected.bottles,'bidón','bidones')+' · '+plural(selected.points.length,'recarga','recargas'),
    water:selected.points.map(p=>['km '+km(p.d)+' · '+p.name,p.unavailable?'No disponible':p.confirmed?'Confirmado':'Por verificar',p.unavailable]),
    controls:selected.controls.map(c=>[c.name||'Control',strategyClock(c.eta)+' / '+strategyClock(c.at)+' · '+said(c.margin),c.margin<0]),
    precision:cal.checks>=3?'Error mediano de las predicciones anteriores: '+pct(cal.before)+'. Con el ajuste: '+pct(cal.after)+'. '+(cal.validated?'El ajuste mejora las horas.':'La mejora no es suficiente para darla por buena.'):'Llevas '+plural(cal.n,'salida comparable','salidas comparables')+' y '+plural(cal.checks,'comprobación posterior','comprobaciones posteriores')+'. Aún faltan datos para validar el ajuste.',
    redo:officialOnly()?[{op:'paradas',name:'Avituallamientos oficiales',note:'Se cambian en Paradas'}]:
      [...(S.fuel?.tomas?[{op:'tomas',name:'Solo las tomas',note:'Con tu despensa. Lo demás no cambia'}]:[]),{op:'todo',name:'Tomas, agua, bidones y sodio',note:own.length?'Pierdes '+own.join(', '):'No tienes nada puesto a mano'}]};
}
/** Calcula los detalles. No guarda nada. `alive` deja de cumplirse si se cierra la ventana. */
async function strategyCheck(locked=true,alive=()=>true,say=()=>{}){
  if(!S.track||!S.tl)return null;
  const job=++strategyJob,route=S.id,fresh=()=>job===strategyJob&&S.id===route&&alive(),pause=()=>new Promise(resolve=>setTimeout(resolve,0));
  strategyDraft=null;
  let stamp=strategyStamp(),dataKey=strategyDataKey(),inputStamp=pacingInputStamp(),current=strategyEvaluate(S.start),candidates=[];
  // Nunca esperar consultas de OSM o clima para poder guardar el cálculo.
  // Una comparación opcional conserva el ritmo y solo responde a horarios límite.
  const starts=departureOptions(current,{earliest:Math.max(startOfDay(S.start),Date.now()),locked,max:S.track.points.length>12000?3:8});
  for(const start of starts){
    say('Probando otra hora: '+(candidates.length+1)+' de '+starts.length+'…');
    await pause();if(!fresh())return null;
    if(strategyStamp()!==stamp||strategyDataKey()!==dataKey)break;
    candidates.push(strategyEvaluate(start));
    if(selectScenario(current,candidates,{locked}).selected!==current)break;
  }
  if(!fresh())return null;
  if(strategyStamp()!==stamp||strategyDataKey()!==dataKey){
    // Si llegan datos durante la comparación, recalcular una sola vez
    // con el horario original y no encadenar nuevas esperas.
    stamp=strategyStamp();dataKey=strategyDataKey();inputStamp=pacingInputStamp();
    current=strategyEvaluate(S.start);candidates=[];
  }
  const result=selectScenario(current,candidates,{locked});
  strategyDraft={route,stamp,dataKey,inputStamp,current,candidates,locked,...result};
  strategyLastCheck={route,stamp,dataKey,status:result.status,reasons:result.selected.reasons};
  refreshDataNotices();
  return strategyView(strategyDraft);
}
function strategyApply(){
  const d=strategyDraft;
  if(!d)return;
  if(d.route!==S.id||d.inputStamp!==pacingInputStamp()){toast('La ruta ha cambiado. Vuelve a abrir los detalles.',true);return;}
  let selected,status;
  try{selected=strategyEvaluate(d.selected.start);status=strategyStatus(selected);}catch(e){toast('No se pudo calcular el horario. Se conserva tu ruta.',true);return;}
  if(!status.canSave){toast('Horario no disponible. Revisa los datos de la ruta.',true);return;}
  return commitStrategy(selected,status,d.locked,true);
}
function commitStrategy(selected,status,locked=true,closeReview=false){
  if(!status.canSave)return false;
  // El mismo guardado sirve al botón de portada y a la comparación opcional.
  // Los avisos no son condiciones de guardado y la hora no se cambia sin elegirla.
  const old={id:S.id,fuel:S.fuel?planCopy(S.fuel):null,feedMode:S.feedMode,feeding:S.feeding,expTomas:S.exp.tomas,
    tacAt:TAC_AT[S.id],what:'strategy',start:S.start,revision:S.strategyRevision||null,lock:!!S.strategyLock};
  const prevStart=S.start;
  S.start=selected.start;S.pace=selected.pace;S.fuel=selected.fuel;S.exp=selected.exp;S.feeding=selected.feeding;S.strategyLock=locked;
  S.open['f-plan']=false;S.open.avit=S.feeding&&S.view!=='sencilla';BKEY=null;WMEMO=null;pvChecked=null;
  TAC_AT[S.id]=Date.now();
  retime();settleRefills();
  S.strategyRevision={stamp:strategyStamp(),pacingStamp:pacingInputStamp(),inputStamp:strategyUndoStamp(),at:Date.now(),state:status.level};
  // Capturar antes de repintar o lanzar nuevas consultas. Una copia, un cambio
  // de motor y Deshacer conservan la referencia de su propia revisión.
  S.cmp=null;
  const archived=archiveStrategy();
  usage.event('estrategia');
  strategyLastCheck={route:S.id,stamp:S.strategyRevision.stamp,dataKey:strategyDataKey(),status,reasons:selected.reasons};
  old.applied=strategyUndoStamp();SMART_UNDO=old;SMART_SHOWN=S.id;
  strategyDraft=null;if(closeReview&&dialog.open)dialog.close();update();
  if(S.stage!=='strategy'&&S.feeding&&!S.fountains&&!S.fLoading&&!S.fErr)void fetchFountains();
  if(prevStart!==S.start)void fetchWeather();
  if(!archived)toast('Estrategia creada. No se pudo preparar la referencia de Analytics.',true);
  // Al confirmar desde el asistente ya aparece el resultado. Un aviso flotante taparía sus acciones.
  else if(S.stage!=='strategy')toast(status.level==='ready'?'Estrategia creada.':'Estrategia guardada · revisa los avisos.');
  return true;
}

async function tacticaStart(fromHeader = false) {
  if(!S.track||!S.tl||strategyBusy?.route===S.id)return;
  // Un toque es la confirmación de crear/actualizar. No abrir una propuesta
  // ni comparar otros horarios automáticamente.
  const route=S.id, job=++strategyJob;
  const again=strategyUpToDate(),undo=again?SMART_UNDO:null,arrival=S.start+stepTimeline().total;
  strategyBusy={route,job};strategyDraft=null;
  renderTop();
  await new Promise(resolve=>setTimeout(resolve,0));
  try{
    if(again&&S.id===route)await fetchWeather(true);
    if(S.id!==route||strategyJob!==job)return;
    const selected=strategyEvaluate(S.start), status=strategyStatus(selected);
    if(!status.canSave){toast('Horario no disponible. Revisa los datos de ruta.',true);return;}
    strategyBusy=null;
    const saved=commitStrategy(selected,status,true);
    if(saved&&again){
      // Si no cambia nada, «Deshacer» sigue llevando al plan de antes de crear esta estrategia.
      if(undo&&undo.applied===strategyUndoStamp())SMART_UNDO=undo;
      const end=S.start+stepTimeline().total,min=Math.round(end/60000)-Math.round(arrival/60000),old=S.sources?.weather!==false&&(!S.wx||S.wxStale||S.wxErr);
      toast((old?'Sin previsión nueva. ':'')+(min?'Llegas '+Math.abs(min)+' min más '+(min>0?'tarde':'pronto')+': '+pvClock(end):'Recalculado, sin cambios. Llegada a las '+pvClock(end)));
    }
    return saved;
  }catch(e){toast('No se pudo crear la estrategia. Revisa los datos de la ruta.',true);}
  finally{
    if(strategyBusy?.job===job){strategyBusy=null;if(S.track&&S.stage==='plan')renderTop();}
  }
}
function tacticaRun(mode, fromHeader = false) {
  if (officialOnly()) { S.feeding=true; S.open.avit=true; retime(); goTo('f-paradas'); return; }
  const F = fuel();
  const hadOnly = mode === 'tomas' && !F.tomas && S.feeding;   // nada que rehacer: no se guarda instantánea
  if (!hadOnly) SMART_UNDO = { id: S.id, fuel: JSON.parse(JSON.stringify(F)), feedMode: S.feedMode, feeding: S.feeding, expTomas: S.exp.tomas, tacAt: TAC_AT[S.id], what: mode === 'tomas' ? 'tomas' : 'táctica' };
  if (mode === 'tomas') {
    S.feeding = true; S.exp.tomas = true; F.tomas = null; pvChecked=null; TAC_AT[S.id] = Date.now();
    update();
    return toast(`Tomas rehechas con lo que llevas: ${feeding().length}. Tu hora, rellenos, bidones y sodio siguen como estaban.`);
  }
  S.feedMode = 'smart'; S.feeding = true; S.exp.tomas = true;
  F.tomas = null; F.hourOn = false; F.drinkMode = 'smart'; F.refills = [];
  if (withPlan(waterProfileNow)) F.mlh = null;
  if (meanTemp() !== null) F.naTarget = null;   // sin previsión no hay con qué sustituir lo tuyo
  F.naAuto = F.naAuto || meanTemp() !== null || !(F.naTarget > 0); F.bottlesMode = 'smart'; BKEY = null;
  if (F.refillWith === 'igual' || F.refillWith === 'agua') F.refillWith = F.refillPowder ? 'igual' : 'agua';   // por defecto, agua; con polvo si lo marcas
  SMART_SHOWN = S.id; S.open['f-plan'] = false; S.open.avit = true; pvChecked=null; TAC_AT[S.id] = Date.now();
  if (!S.fountains) fetchFountains();
  update();
  const tk = feeding(), mv = tk.filter((x) => x.moved).length, w = refillsNow().length, na = naTargetNow(), nb = R.bottleSpans(drinkObj(), planTotal()).filter((x) => !x.dry).length;
  toast(`TactikVelo creado: ${tk.length} tomas${mv ? ` (${mv} movida${mv > 1 ? 's' : ''} para esquivar rampas y bajadas)` : ''}, ${nb ? `${nb > 1 ? `${nb} bidones` : '1 bidón'} (${F.bottles.length} al salir)` : 'sin bidones'}${w ? `, ${w} relleno${w > 1 ? 's' : ''} de agua` : ''}${na ? `, sodio hacia ${na} mg/h` : ''}.`);
  if (!tk.length && !routePantry().some(f => f.on && f.kind !== 'bebida')) { toast('TactikVelo creado sin tomas: revisa lo que llevas en tu despensa.', true); goTo('f-despensa'); return; }
  if (fromHeader) goTo('f-plan');
}
/** Rellenos propuestos por la app (memorizados): no pueden llamar a refillsNow, que los usa. */
function smartWaterNow() { return withBase(smartWaterRaw); }
function smartWaterRaw() {
  if (officialOnly()) return {refills:[]};
  const F = fuel(), P = S.track.points, tl = S.tl.t, T = S.tl.total;
  const fx = stationRefills().map((x) => x.ms);
  const spots = R.refillCandidates(fountains().filter(f=>!savedPoi('water',f.id) || savedPoi('water',f.id).water), avoided).map((f) => ({ ms: R.timeAt(P, tl, f.d), d: f.d, name: f.name || 'Fuente', kind: 'fuente', unsure: !!f.unsure }));
  const bottles = R.bottlesFrom(F.bottles, (d) => R.timeAt(P, tl, d));
  const profile=!F.mlh?waterProfileNow():null,delay=(S.pace.refillMin||0)*60000,effort=drinkEffort();
  const key = JSON.stringify([S.id, S.exp?.engine, T, mlPerHour(), bottles, F.holders, fx, spots.map((x) => [x.d,x.ms,x.unsure]), F.refillWith, S.pace.terrain, S.pace.refillMin,profile?.legs.map(l=>[l.from,l.to,l.rate]),effort?.map(b=>b.f)]);
  if (WMEMO && WMEMO.key === key) return WMEMO.val;
  const climateCheck=profile?(opts,stops)=>{
    // Usa las nuevas horas de paso si se dispone de las series meteorológicas.
    // Si los nuevos tiempos salen de la previsión, la estimación intermedia
    // conserva el perfil de partida; la cobertura final se marca provisional.
    let shiftedProfile=delayWeatherProfile(profile,stops,delay);
    if(delay&&stops.length&&S.wx&&S.wxKey===wxKeyNow()&&S.etas?.length===S.samples.length){
      const etas=S.etas.map(eta=>eta+stops.filter(ms=>ms<eta-S.start).length*delay);
      const along=R.weatherAlong(S.samples,etas,S.wx);
      shiftedProfile=weatherDemandProfile({total:T+stops.length*delay,along,start:S.start,sweat:fluidSweat(),effort:delayEffort(effort,stops,delay)})||shiftedProfile;
    }
    return climateStockRunOut(shiftedProfile,opts);
  }:null;
  const val = R.smartRefills(T, { mlh: mlPerHour(), bottles, holders: F.holders || 2, fixed: fx, spots, tm: terrainTM(), refill: null, allowVirtual: false, refillDelayMs: delay,climateCheck,effort });
  WMEMO = { key, val };
  return val;
}
function refillsNow() {
  if (officialOnly()) return [];
  const P = S.track.points, F = fuel();
  if (drinkMode() === 'smart' && S.tl) return smartWaterNow().refills.map((r) => { const d = r.d != null ? r.d : R.distAtTime(P, ((S.exp.engine?S.tlBase:S.tlBaseSlow)||S.tl).t, r.ms); return { ms: R.timeAt(P, S.tl.t, d), d, ...(r.kind === 'fuente' && r.name ? { font: r.name } : {}), smart: true }; });
  return F.refills.map((r,manualIndex) => { const d = r.d != null ? Math.min(r.d, S.track.distance) : R.distAtTime(P, S.tl.t, r.ms); return { ...r, manualIndex, d, ms: r.d != null ? R.timeAt(P, S.tl.t, d) : r.ms }; }).filter(r=>!drySourceAt(r.d) && !stationRefills().some(x=>Math.abs(x.d-r.d)<300));
}
/** Pasa a manual para probar un cambio; devuelve cómo dejarlo todo como estaba si el cambio no se puede hacer. */
function manualTry() {
  const F = fuel(), prev = { mode: F.drinkMode, refills: JSON.parse(JSON.stringify(F.refills)) };
  drinkToManual();
  return () => { F.refills = prev.refills; if (prev.mode === undefined) delete F.drinkMode; else F.drinkMode = prev.mode; };
}
/** Pasa a manual quedándote con los rellenos que había propuesto la app. */
function drinkToManual() {
  const F = fuel();
  if (drinkMode() === 'manual') return;
  F.refills = refillsNow().map((r) => ({ ms: r.ms, d: r.d, ...(r.font ? { font: r.font } : {}) }));
  F.drinkMode = 'manual'; F.rellenosMotor = motorKeep(F.refills);
}
/** Añade un relleno en el km d (m). Devuelve false si ya hay uno, una parada con agua o un bidón a menos de 300 m. */
function addRefillAt(dIn, nameIn = '') {
  if (officialOnly()) { toast('En modo oficial solo cuentan los avituallamientos de la organización.',true); return false; }
  const F = fuel(), d = Math.max(0, Math.min(S.track.distance, dIn));
  if ([...refillsNow(), ...stationRefills(), ...picksNow()].some((r) => Math.abs(r.d - d) < 300)) return false;
  const font = nameIn || waterNameAt(d);
  F.refills.push({ ms: R.timeAt(S.track.points, S.tl.t, d), d, ...(font ? { font } : {}) }); F.refills.sort((x, y) => (x.d ?? 0) - (y.d ?? 0));
  return true;
}
/** Km razonable para rellenar o coger bidones: poco antes de que se acabe el agua que cabe en la bici, mejor en una parada o fuente. */
function suggestWaterKm() { return withPlan(() => suggestWaterKmPlan()); }
function suggestWaterKmPlan() {
  const F = fuel(), mlh = mlPerHour() || 500, ml = F.bottles.find((b) => !b.pick)?.ml || 600, T = S.tl.total;
  // cuándo se acabaría el agua con lo que ya llevas (máx. los sitios de la bici al salir), tus rellenos, paradas y bidones que coges
  const start = F.bottles.filter((b) => !b.pick).slice(0, Math.max(1, F.holders || 2)), picks = F.bottles.filter((b) => b.pick);
  const plan = R.drinkPlan(T, { mlh, effort: drinkEffort(), holders: F.holders || 2, bottles: R.bottlesFrom([...start, ...picks], (d) => R.timeAt(S.track.points, S.tl.t, d)), refills: [...refillsNow().map((r) => r.ms), ...stationRefills().map((x) => x.ms)] });
  const endMs = plan.runOut !== null ? plan.runOut : ((Math.max(1, F.holders || 2) * ml) / mlh) * 3600000;
  const dEnd = R.distAtTime(S.track.points, S.tl.t, Math.min(endMs * 0.85, T * 0.9));
  const taken = [...refillsNow(), ...stationRefills(), ...picksNow()].map((x) => x.d);
  const cands = [...stations(), ...R.refillCandidates(fountains(), avoided)].filter((x) => x.d >= dEnd * 0.4 && x.d <= dEnd + 300 && !taken.some((t) => Math.abs(t - x.d) < 300)).sort((a, b) => b.d - a.d);
  let d = Math.max(500, Math.round(cands.length ? cands[0].d : dEnd));
  while (taken.some((t) => Math.abs(t - d) < 300) && d < S.track.distance - 500) d += 400;   // si ya hay algo ahí, un poco más allá
  return Math.min(d, Math.round(S.track.distance - 300));
}
/** Sodio objetivo (mg/h): el tuyo, o el orientativo por temperatura y sudor si lo has pedido; null si no hay. */
function naTargetNow() { return withPlan(() => naTargetNowPlan()); }
function naTargetNowPlan() {
  if (officialOnly()) return null;
  const F = fuel(), tC = meanTemp();
  if (!F.naAuto) return F.naTarget > 0 ? F.naTarget : null;
  const r = tC !== null ? R.sodiumRange(tC, sweatKind(), S.tl.total / 60000, fluidSweat()) : null;
  return r && !r.skip ? r.mid : null;
}
/** Bidones del plan: se calculan con el agua, el calor y tus objetivos, y se rehacen solos cuando eso cambia. Se llama al empezar update(), nunca al pintar. */
let BKEY = null, BWHY = null;
const bottlesSmart = () => fuel().bottlesMode === 'smart';
function syncBottles() { return withPlan(() => syncBottlesPlan()); }
function syncBottlesPlan() {
  if (!S.track || !S.tl || (!S.feeding&&S.view==='sencilla')) return;
  const F = fuel();
  if (officialOnly() || F.bottlesMode !== 'smart') return;
  const tC = meanTemp(), mlh = mlPerHour(), na = naTargetNow() ?? (tC === null && F.naAuto ? 450 : null), ml = F.bottleSize || 600;   // sin previsión, un sodio de referencia: el bidón no sale sin sal
  const climate=!F.mlh?waterProfileNow():null;
  const bottleHc=F.habits?.bottleHc??null;
  const key = JSON.stringify([S.id, S.exp?.engine, S.tl.total, mlh, S.gph, na, F.holders, F.habits?.count, ml, bottleHc, tC === null ? null : Math.round(tC),climate?.need]);
  if (key === BKEY && BWHY) return;
  const r = R.smartBottles({ totalMs: S.tl.total, mlh, gph: S.gph, naTarget: na, holders: F.holders || 2, ml, tempC: tC, bottleHc });
  // Los bidones que el ciclista lleva siempre salen aunque la ruta pida menos.
  const usual=Math.min(F.habits?.count||0,F.holders||2);
  if(r.bottles.length<usual){
    while(r.bottles.length<usual)r.bottles.push({...r.bottles[0]});
    r.why.n=usual;
  }
  // Solo aumenta la reserva logística si el escenario climático lo requiere;
  // mantiene el contenido configurado y respeta los huecos físicos.
  if(climate){
    const n=Math.min(Math.max(1,F.holders||2),Math.max(r.bottles.length,Math.ceil(climate.need/ml)));
    while(r.bottles.length<n)r.bottles.push({...r.bottles[0]});
    r.why.n=n;r.why.climateNeed=climate.need;
  }
  F.bottles = r.bottles; BWHY = r.why; BKEY = key;
}
/** Tocas un bidón a mano: el plan deja de decidirlos (se queda con los que había). */
const bottlesManual = () => { fuel().bottlesMode = 'manual'; };
const waterNameAt = (d) => { const f = fountains().filter((x) => Math.abs(x.d - d) <= 300).sort((a, b) => Math.abs(a.d - d) - Math.abs(b.d - d))[0]; return f ? (f.name || 'Fuente') : ''; };
/** Los puntos de agua que vas a usar: tus rellenos (si el plan está activo) y las paradas con agua. Es lo que va a las chuletas. */
function usedWaterNow() {
  const sts = stationRefills().map((x) => ({ d: x.d, ms: x.ms, name: x.name }));
  const rf = S.feeding ? refillsNow().filter((r) => r.ms > 0 && r.ms < S.tl.total).map((r) => ({ d: r.d, ms: r.ms, name: r.font || waterNameAt(r.d) || 'Rellenar bidones' })) : [];
  return R.usedWater({ refills: rf, stations: sts, tol: officialOnly()?1:300 });
}
function drinkObj() { return withPlan(() => drinkObjPlan()); }
function drinkObjPlan() {
  return R.drinkPlan(S.tl.total, { ...drinkOptions(), refills: [...refillsNow().map(r=>r.ms),...stationRefills().map(x=>x.ms)] });
}
/** Se bebe más en los tramos duros y menos en los suaves, con el mismo total. Las reglas de carrera oficiales no cambian. */
function drinkEffort() { return officialOnly()?null:effortBlocks(S.tl); }
function drinkOptions() {
  const F=fuel(), byId=foodsById();
  if (officialOnly()) { const cap=officialCapacity(); return {mlh:mlPerHour(),bottles:cap>0?[{ml0:cap,ml:cap,hc:0,na:0}]:[],holders:1}; }
  return { mlh: mlPerHour(), effort: drinkEffort(), bottles: R.bottlesFrom(F.bottles, (d) => R.timeAt(S.track.points, S.tl.t, d)), refill: F.refillWith === 'igual' ? null : F.refillWith === 'agua' ? { hc: 0, na: 0, ml: 500 } : byId[F.refillWith], holders: F.holders };
}
const cafMax = () => 3 * S.pace.rider;
/** Tomas: las tuyas (si has tocado alguna) o el plan automático con tu despensa. */
function workConfig() { return strategyFor(S.fuel?.strategy); }
/** Con solo la modalidad elegida, los intervalos se rehacen cuando cambian la ruta, el ritmo o el motor. */
function syncWork() {
  if (!S.fuel?.strategy?.auto || !S.track || !S.tl || !S.feeding || officialOnly()) return;
  S.fuel.strategy=autoWork(workConfig());
}
function autoWork(config,tomas) {
  return autoCadence({points:S.track.points,tl:mealTimeline(),tomas:tomas||withPlan(feedingPlan),config,terrain:S.pace.terrain});
}
/** Qué saldría con cada modalidad, calculado con el reparto automático aunque ahora haya tomas propias. */
function mealPreviews() {
  if (!S.tl || !S.feeding || officialOnly()) return {};
  const original=S;
  try {
    S={...original,feedMode:'smart',fuel:{...fuel(),tomas:null,hourOn:false}};
    const base=withPlan(feedingPlan), result={};
    if (!base.length) return {};
    const count=base.length+(base.length===1?' toma':' tomas');
    const near=n=>int(Math.round(n));
    for (const mode of ['off','time','kj','adaptive']) {
      const config=autoWork({...workConfig(),enabled:mode!=='off',mode:mode==='off'?'kj':mode,auto:true},base);
      const plan=foodSchedule(null,config,base);
      if (mode==='off') result.off={count,detail:'Primera a los '+near(base[0].ms/60000)+' min.'};
      else result[mode]={count,detail:!plan.dynamic?plan.reason:mode==='time'||plan.mode==='time'?'Cada '+config.everyMin+' min.':
        'Cada '+near(config.everyKj)+' kJ'+(mode==='adaptive'?', o '+config.everyMin+' min como máximo.':'.')};
    }
    return result;
  } finally { S=original; }
}
function workKey() { return 'tv-work-profile-'+S.pace.terrain; }
function applyWorkPreference() {
  const saved=store.get(workKey(),null);
  if (saved) fuel().strategy=workPreference(saved);
  else fuel().strategy=firstChoice();
}
/** Cuántos avisos de comida salen y dónde cae el primero, con el horario Central y con el Conservador. */
function mealSchedules(config,base) {
  if (!config.enabled || !base.length) return [];
  const scenario=(label,tl)=>{
    const result=foodSchedule(tl,config,base);
    if(!result.dynamic) return label+' · '+result.reason;
    const first=result.tomas[0];
    return `${label} · ${result.count} tomas. Primera en el km ${km(first.d)} a los ${Math.round(first.ms/60000)} min${workLabel(routeWork(tl),first.d)}. ${result.reason}`;
  };
  return [S.exp.engine?scenario(engineName(),S.tl):scenario(referenceLabel(activeEngine()),S.tl),!S.exp.engine&&S.tlSlow?scenario('Conservador',S.tlSlow):''].filter(Boolean);
}
/** Avisos de comida y trabajo. Con el plan de nutrición creado, solo se tocan en su ventana; el formulario queda para elegirlos antes de crearlo. */
function foodAlerts() {
  if(!S.feeding||S.stage!=='plan')return workSettings();
  if(dialog.open)dialog.close();
  openAt('f-avisos');
}
function workSettings() {
  const id=S.id, original=workConfig();
  const base=S.feeding?withPlan(feedingPlan):[], total=routeWork()?.total;
  if (!S.fuel?.strategy && S.firstWorkChoice) {
    // Dejar margen antes de la meta. Solo es una propuesta para el formulario.
    original.enabled=true;
    if(base.length && total) {
      const interval=Math.min(3000,Math.max(1,Math.floor(total/(base.length+1))));
      original.firstKj=original.everyKj=interval;
    }
  }
  dialog.innerHTML=workForm(original,S.pace.terrain,total,!!S.climbs.length,base.length);
  bindWorkForm(dialog.querySelector('#wk-form'),original,(config,remember)=>{
    if (S.id!==id || S.raceView || SYNC.applying) return;
    fuel().strategy=config;
    const ok=!remember || store.set(workKey(),workPreference(config));
    dialog.close();
    update();
    toast(ok?'Estrategia actualizada en Planner. Las versiones fijadas se conservan.':'Aplicada a la ruta. No se pudo guardar la preferencia.',!ok);
  }, config=>{
    const drinks=drinkRemindersFor(mealTimeline(),null,config);
    return [...mealSchedules(config,base),config.drinkPortion?drinks.length+' recordatorios de bebida previstos.':''].filter(Boolean).join('\n');
  });
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;
}
function routeWork(tl=S.tl) {
  if (!tl || !S.track) return null;
  if (!routeWorkCache.has(tl)) routeWorkCache.set(tl,workCurve(S.track.points,tl));
  return routeWorkCache.get(tl);
}
function workLabel(curve,d) {
  const n=workAt(curve,d);
  return n===null?'':' · '+int(n)+' kJ';
}
function climbWork(c) {
  const curve=routeWork();
  if (!curve || !c) return '';
  const a=workAt(curve,c.start), b=workAt(curve,c.end);
  return `<p class="hint">Entrada ${int(a)} kJ · <b>Subida +${int(b-a)} kJ</b> · Cima ${int(b)} kJ · Hasta meta ${int(curve.total-b)} kJ</p>`;
}
/** El estudio de trabajo del plan, con las mismas condiciones con las que se ha calculado el horario. */
const workNow=()=>workStudy({points:S.track.points,tl:S.tl,slow:S.tlSlow,engine:S.exp?.engine,pace:paceNow(),climbs:S.climbs,config:workConfig(),
  options:{...envFor(S.start),surfaces:surfSegs(),timeFactor:timeFactor(),terrainFactors:timeCal().terrain}});
/** Trabajo, motor y confianza de la salida (analisis.js). Se calcula al abrir esa pestaña. */
function analysisView(){
  const p=precisionFor(),config=workConfig(),schedule=S.feeding&&!officialOnly()?foodSchedule():null,models=S.exp?.engine?[S.exp.engine]:[activeEngine(),'slow'];
  const frozen=p&&precisionA?.key===precisionRouteKey()?precisionA:null,work=n=>n==null?'sin potencia':int(n)+' kJ',c=p?.calibration.global,name={alta:'Alta',media:'Media',baja:'Baja'};
  const doubts=(p?.sectors||[]).filter(q=>q.level!=='alta').map(q=>({a:q.a,b:q.b,why:q.reasons.join(' · ')}));
  return {total:S.tl.total,load:R.rideLoad(S.tl.seg,S.pace.ftp),study:workNow(),config:{budget:config.budget,reserve:config.reserve},ftp:ftpShown()?S.pace.ftp:null,ftpSure:!!R.paceOk(S.pace.ok).ftp,
    meals:schedule?.count?schedule.count+(schedule.count===1?' prevista':' previstas'):'',engine:engineName(),auto:!S.exp?.engine,autoName:referenceLabel(activeEngine()),engines:models.map((k,i)=>engineRow(k,i?{}:{reference:'tu plan'})).join(''),
    pinned:frozen&&{total:raceClock(frozen.total/1000),work:work(frozen.work),now:raceClock(p.central/1000),change:analyticsDelta(p.central-frozen.total)+' · '+work(p.work)},fit:fitStatusHtml(),trust:confidenceNow(),
    quality:p&&{high:p.highCoverage,n:p.sectors.length,doubts,lower:dur(p.lower),upper:dur(p.upper),
      levels:Object.entries(precisionColors).map(([k,color])=>{const list=p.sectors.filter(q=>q.level===k);return {name:name[k]||k,color,n:list.length,share:list.reduce((n,q)=>n+q.b-q.a,0)/S.track.distance};}),
      checked:c.validated?'Contrastada con tus salidas':'Sin contrastar aún con tus salidas',
      notes:['Es una estimación, no un intervalo estadístico.',
        p.physics?`Sensibilidad física en asfalto confirmado: ${dur(p.physics.ms)} analizados, de los que ${dur(p.physics.passive)} no requieren empuje en el modelo. Trabajo mecánico estimado en esa parte: ${work(p.physics.work)}. No extrapolado al resto.`:'',
        p.work!=null&&p.slowWork!=null?'El trabajo del escenario lento supone su potencia prevista durante el tiempo adicional. Parte de esa diferencia puede ser incertidumbre del terreno; no se considera trabajo medido.':'',
        `Validación histórica: ${c.validated?'ajuste experimental con mejora observada en '+c.evaluated+' pruebas cronológicas':c.n<4?'faltan actividades comparables (mínimo 4)':'sin mejora en las pruebas; se conserva el ajuste actual'}.`].filter(Boolean)}};
}
// El estudio de precisión no cambia el horario fijado, las tomas ni los códigos.
let precisionMemo=null, precisionA=null;
function precisionFor(){
  if(!S.tl||!S.track)return null;
  const confirmed=paceQ().allOk;
  const central=S.tlCentral||S.tl, weather=S.tlCentral?S.alongCentral:S.along;
  const key=[central,S.tlSlowCentral,S.surf,S.sources?.ground,S.sources?.surface,S.sources?.weather,weather,S.wxStale,confirmed];
  if(precisionMemo?.key.every((v,i)=>v===key[i]))return precisionMemo.value;
  const bp=R.bikePhysics(S.pace);
  const value=precisionStudy({points:S.track.points,tl:central,slow:S.tlSlowCentral,surfaces:surfSegs(),forest:forestSegs(),weather:weather||[],hasEle:S.track.hasEle,noise:S.track.quality?.noise||0,stale:!!S.wxStale,confirmed,
    calibration:precisionCalibration(timeRows(),R.timeCalibrationKey(S.pace)),activeCalibration:timeCal(),physics:{mass:S.pace.rider+S.pace.bike,cda:bp.cda,crr:bp.crr}});
  precisionMemo={key,value};return value;
}
// El horario opcional se calcula una sola vez por estudio. Nunca sustituye al
// central del que depende el comparador, ni se aplica dos veces al exportar.
function referenceTimeline(mode) {
  return withEnergy(engineClock(mode));
}
function engineClock(mode) {
  if(mode==='slow')return S.tlSlow;
  if(mode==='mtb')return mtbFor()?.timeline||null;
  if(mode==='mtb2')return mtb2For()?.timeline||null;
  if(mode==='astra')return astraFor()?.timeline||null;
  if(mode==='motion'||mode==='road')return motionFor(mode)?.timeline||null;
  if(mode!=='precision')return mode==='off'?S.tl:S.tlCentral||S.tl;
  const study=precisionFor();
  if(!study)return null;
  if(!('timeline' in precisionMemo))precisionMemo.timeline=precisionTimeline(S.track.points,S.tlCentral||S.tl,study);
  return precisionMemo.timeline;
}
function requireTimeline(mode) {
  const tl=referenceTimeline(mode);
  if(!tl)throw Error('Horario no disponible. Elige otra referencia en Compartir.');
  return tl;
}
// TV1C admite el horario calculado por tramos sin cambiar el protocolo del Edge.
function raceForMode(mode,tl) {
  const plan=buildRacePlan(S.track.points,tl,derivedMode(mode)?'central':mode);
  return derivedMode(mode)?{...plan,reference:mode}:plan;
}
function precisionRouteKey(){const points=S.track.points;return JSON.stringify([S.id,S.reversed,S.range,points.length,points[0].lat,points[0].lon,points.at(-1).lat,points.at(-1).lon,S.track.distance]);}
/** Un motor, con su duración, su motivo y lo que explica la diferencia. `row`: referencia y comparación de «Actualiza tu estrategia». */
function engineRow(key,row={}){
  const tag=S.exp?.engine===key?'Elegido':!S.exp?.engine&&key===activeEngine()?'Automático':'';
  if(key==='mtb')return mtbHtml(tag,row);
  if(key==='motion'||key==='road')return motionHtml(key,tag,row);
  const tl=referenceTimeline(key),base=S.tlCentral||S.tl;
  if(!tl)return '';
  const load=t=>R.rideLoad(t.seg,S.pace.ftp), shared={name:REFERENCES[key],total:tl.total,base:base.total,arrival:mtbClock};
  const info={
    central:'Sigue el ritmo que has elegido, con las pendientes, el firme y el viento previstos.',
    slow:'Mismo recorrido con un margen de tiempo añadido, para no quedarte corto de agua, comida o luz.',
    precision:'Ajusta el Central por tramos, según el viento lateral en asfalto y la calidad de los datos.',
    astra:'En prueba. Calcula la velocidad de cada tramo a partir de la anterior, el firme y la tracción. Anticipa las frenadas antes de una curva y el esfuerzo para volver a acelerar.',
    mtb2:'Parte del Opus 5.6 y del Motor MTB y corrige cada 200 m con lo aprendido de las salidas de montaña de un solo ciclista. Con «A competir» usa lo aprendido en competición.'
  }[key];
  const p=key==='precision'&&precisionFor();
  const effects=p?`<div class="precision-choice"><b>Qué suma o resta tiempo</b>
        <small>${p.sheltered.length?'Viento y abrigo del bosque':'Viento lateral en asfalto'} · ${Math.abs(p.windMs)>=1000?(p.windMs<0?'−':'+')+dur(Math.abs(p.windMs)):'sin efecto'}</small></div>`:'';
  return engineFold({...shared,sec:key+'-study',tag,why:engineWhy(key,S.pace),open:isOpen(key+'-study'),...row,
    body:(row.lead??(key==='central'?'':engineTable({...shared,load:load(tl),baseLoad:load(base)})))+effects+'<p class="hint">'+info+'</p>'});
}
// Generar una sola cesta según la previsión de avituallamiento. Para preparar
// cada escenario, repartir esa misma cesta sobre su línea de tiempo.
function foodSchedule(tl=null,settings=workConfig(),tomas=withPlan(feedingPlan)) {
  const F=fuel();
  const config={...settings,manual:!!F.tomas,fixed:S.feedMode==='manual',hourOn:!!F.hourOn};
  if (tomas.some(t=>!t.items.some(it=>it.food?.kind!=='bebida'))) config.fixed=true;
  const timeline=tl||mealTimeline();
  // Con solo la modalidad elegida, cada horario reparte las tomas con su propio intervalo.
  const shared={points:S.track.points,tl:timeline,tomas,terrain:S.pace.terrain};
  const result=scheduleFuel({...shared,config:autoCadence({...shared,config})});
  return result.dynamic?result:{...result,tomas:result.tomas.map(f=>({...f,ms:R.timeAt(S.track.points,timeline.t,f.d)}))};
}
function drinkRemindersFor(tl=S.tl, schedule=null, config=workConfig()) {
  if(!S.feeding||!config.drinkPortion||!tl)return [];
  const calculate=()=>{
    const food=schedule||foodSchedule(tl,config);
    const water=[...usedWaterNow(),...picksNow()].map(q=>({...q,ms:R.timeAt(S.track.points,tl.t,q.d)}));
    return hydrationReminders({points:S.track.points,tl,legs:drinkObjPlan().legs,
      portion:config.drinkPortion,meals:food.tomas,water,terrain:S.pace.terrain});
  };
  return tl===S.tl?calculate():withTimeline(tl,S.etas,S.along,calculate);
}
function feeding() { return foodSchedule().tomas; }
function feedingPlan() {
  if (officialOnly()) return [];
  const F = fuel(), byId = foodsById(), P = S.track.points, T = S.tl.total;
  let tomas;
  if (F.tomas) tomas = F.tomas.map((x) => ({ ...x, ms: Number.isFinite(x.stepDistance)?R.timeAt(P,S.tl.t,x.stepDistance):Math.min(x.ms, T), items: x.items.map((it) => ({ ...it, food: it.food || byId[it.id] })) }));
  else {
    const foods = routePantry().filter((f) => f.on && f.kind !== 'bebida');
    const plan = R.fuelPlan(P, S.tl.t, { maxGapMin: activeEngine() === 'mtb' && S.pace.profile === 'mtb' ? R.MTB_FUEL.maxGapMin : null, fullDrinkCredit:F.habits?.bottleHc!=null, gph: S.gph, everyMin: S.every, autoCadence: S.every === 30, smart: S.feedMode === 'smart', terrain: S.pace.terrain, naTarget: naTargetNow(), pattern: fuel().hourOn ? hourPat() : null, foods, stock: F.onlyStock ? F.stock : null, drink: drinkObj(), cafMax: cafMax(), tempC: meanTemp(), stations: stations() });
    S.fuelCad = plan.cadence || S.every;
    tomas = plan.map((x) => ({ ...x, items: x.items.map((it) => ({ ...it, food: it.id === R.AVIT_FOOD.id ? { ...R.AVIT_FOOD, hc: it.hc, ...(it.name ? { name: it.name, abbr: 'Trae', na: it.na || 0 } : {}) } : byId[it.id] })) }));
  }
  return tomas.map((x) => ({ ...x, d: Number.isFinite(x.stepDistance)?x.stepDistance:R.distAtTime(P, S.tl.t, x.ms), grams: x.items.reduce((a, it) => a + (it.food?.hc || 0) * it.n, 0) }));
}
/** Línea de tiempo del avituallamiento: cada toma y cada relleno en su sitio, según la hora a la que pasas por él. */
/** Contexto de un punto del recorrido para las tomas: terreno, subida y pueblo cercano. */
let TMEMO = null;
/** Terreno minuto a minuto de la salida (el que usa el reparto de las tomas), memorizado por pasos y tipo de terreno. */
function terrainTM() {
  const k = S.tl.t;
  if (!TMEMO || TMEMO.k !== k || TMEMO.ter !== S.pace.terrain) TMEMO = { k, ter: S.pace.terrain, tm: R.terrainMinutes(S.track.points, k, { terrain: S.pace.terrain }) };
  return TMEMO.tm;
}
function tomaContext(d, ms = null, f = null) {
  const P = S.track.points, kind = R.slopeKind(ms === null ? R.gradeAt(P, d, 300) : R.terrainIn(terrainTM(), ms).g), c = S.climbs.find((x) => d >= x.start && d <= x.end);
  const tn = towns().filter((x) => Math.abs(x.d - d) <= 2500).sort((a, b) => Math.abs(a.d - d) - Math.abs(b.d - d))[0];
  const arrow = `${kind === 'bajada' ? '↓' : kind === 'llano' ? '→' : '↑'}\uFE0E`;   // sin emoji: el selector fuerza el trazo de texto
  const where = c ? `en la subida ${climbNo(c)}${climbName(c) ? ` (${climbName(c)})` : ''}` : kind === 'bajada' ? 'en bajada' : kind === 'llano' ? 'en llano' : 'en un tramo de subida';
  const why = f && f.stuck ? ` · ${f.stuck}` : f && f.moved && f.why ? ` · movida: ${f.why}` : f && f.why ? ` · ${f.why}` : '';
  return { arrow, text: `${where}${tn ? `, cerca de ${tn.name}` : ''}${why}` };
}
const tomaLabel = (f) => R.fuelLabel(f.items, foodsById());
/** Claves de icono de línea de una toma (sin repetir), p. ej. ['bolt','fork']. */
const tomaIcons = (f) => { const k = [...new Set(f.items.filter((it) => it.food).map((it) => R.foodGlyph(it.food)))]; return k.length ? k : ['fork']; };
const foodIc = (f) => ic(R.foodGlyph(f));
/** Pasa a lista propia (la primera vez que se toca una toma), con una copia de cada alimento. */
function own() { const F = fuel(); if (!F.tomas) { F.tomas = feeding().map((f) => ({ ms: f.ms, items: f.items.map((it) => ({ id: it.id, n: it.n, food: it.food })), ...(f.station !== undefined ? { station: f.station } : {}) })); F.tomasMotor = motorKeep(F.tomas); } return F.tomas; }
/** Si hay tomas propias, pregunta antes de rehacer el plan. */
/** Un alimento propio desaparece: la bebida y el relleno vuelven a los de siempre y se olvidan sus unidades. */
function dropFood(id) { if (!S.track) return; const F = fuel(); if (F.refillWith === id) F.refillWith = F.refillPowder ? 'igual' : 'agua'; if (F.stock) delete F.stock[id]; }
/** Cambia la hora tipo (guardada en el dispositivo) y rehace el plan; si habías tocado tomas a mano, antes pregunta. */
function hourEdit(fn) {
  // Solo rehace el plan si esta ruta la usa; desde Mi perfil puede no haber ruta.
  const used = S.track && !!S.fuel?.hourOn;
  if (used && !keepOwn()) return update();
  saveHour(fn); if (used) fuel().tomas = null; update();
}
// Las tomas a mano se guardan por tiempo: una parada nueva las correría a todas. Mientras cambian las paradas se quedan en su km.
let MEALS_AT=null;
const stopMeal=st=>JSON.stringify([st.name,st.food,st.bring]);
/** Llamar antes de tocar una parada. */
function holdMeals(){
  const F=S.fuel;MEALS_AT=null;
  if(!F?.tomas||officialOnly())return;
  const at=x=>[x,R.distAtTime(S.track.points,planTime(),x.ms)];
  MEALS_AT={fuel:F,own:F.tomas.map(at),motor:(motorStart(F.tomasMotor)||[]).map(at),stops:stations().map(st=>({d:st.d,food:st.food,key:stopMeal(st)}))};
}
function placeMeals(){
  if(MEALS_AT&&!S.evaluating&&MEALS_AT.fuel===S.fuel)for(const [x,d] of [...MEALS_AT.own,...MEALS_AT.motor])if(!Number.isFinite(x.stepDistance))x.ms=R.timeAt(S.track.points,planTime(),d);
}
/** Con las horas ya asentadas. Solo cambia la toma de la parada que ha cambiado; lo que pusiste tú sigue igual. */
function settleMeals(){
  const F=S.fuel,H=MEALS_AT?.fuel===F&&F?.tomas?MEALS_AT:null;
  if(H)placeMeals();
  MEALS_AT=null;if(!H)return;
  const now=stations(),near=(list,d)=>list.find(st=>Math.abs(st.d-d)<100),time=d=>R.timeAt(S.track.points,planTime(),d);
  const fresh=now.filter(st=>H.stops.find(o=>Math.abs(o.d-st.d)<100)?.key!==stopMeal(st));
  const auto=!fresh.length?[]:withFuel({F:{tomas:null}},()=>withPlan(feedingPlan)).filter(f=>f.station!==undefined&&near(fresh,f.d));
  const join=rows=>{
    const list=[];
    for(const [x,d] of rows){
      if(x.station===undefined){list.push(x);continue;}
      const old=near(H.stops,d),st=near(now,d);
      if(st&&old?.key===stopMeal(st)){list.push(x);continue;}
      // Lo que era tuyo y no del avituallamiento se come igual, haya parada o no.
      if(old?.food==='mio'&&(!st||st.food==='no')){delete x.station;list.push(x);}
    }
    for(const f of auto){
      const st=near(fresh,f.d),mine=st.food==='mio'?list.filter(x=>x.station===undefined&&Math.abs(x.ms-f.ms)<=900000).sort((a,b)=>Math.abs(a.ms-f.ms)-Math.abs(b.ms-f.ms))[0]:null;
      if(mine)Object.assign(mine,{ms:time(st.d),station:st.name||''});
      else if(f.items.length)list.push({ms:time(st.d),items:planCopy(f.items.map(it=>({id:it.id,n:it.n,food:it.food}))),station:f.station});
    }
    return list.sort((a,b)=>a.ms-b.ms);
  };
  if(H.motor.length)F.tomasMotor.list=join(H.motor);
  F.tomas=join(H.own);
}
const keepOwn = () => !fuel().tomas || confirm('Esto rehace el plan automático y pierdes los cambios que has hecho en las tomas. ¿Seguir?');

// ---------- Gráficas del tiempo en la ruta ----------
const CHARTS = {
  viento: { col: ['--k-viento-txt', '--k-viento-txt'], title: 'Viento', series: [['wind', 'Viento', 'km/h'], ['gust', 'Rachas', 'km/h']] },
  temp: { col: ['--k-temp-txt', '--k-temp-txt'], title: 'Temperatura', series: [['temp', 'Temperatura', '°C'], ['feels', 'Sensación térmica', '°C']] },
  lluvia: { col: ['--k-lluvia', '--muted'], title: 'Precipitación y nubes', series: [['rainProb', 'Prob. precipitación', '%'], ['clouds', 'Cobertura de nubes', '%']], range: [0, 100] },
  humedad: { col: ['--k-lluvia', '--k-temp-txt'], title: 'Humedad y punto de rocío', series: [['hum', 'Humedad', '%'], ['dew', 'Punto de rocío', '°C']] },
  uv: { col: ['--k-luz-txt'], title: 'Índice UV y luz diurna', series: [['uv', 'Índice UV', '']], daylight: true },
  mm: { col: ['--k-lluvia'], title: 'Lluvia acumulada por hora', series: [['rain', 'Precipitación', 'mm']], min0: true },
};

const officialCapacity = () => fuel().officialCapacity ?? fuel().bottles.filter(b=>!b.pick).reduce((a,b)=>a+(+b.ml||0),0);
const officialGph = () => fuel().officialGph ?? S.gph;
function officialLegsHtml() { return withPlan(officialLegsHtmlPlan); }
function officialLegsHtmlPlan() {
  const legs=R.officialLegs(S.track.points,planTime(),planTotal(),stations().map(briefingPoint),mlPerHour(),officialGph()), cap=officialCapacity();
  const exact=d=>(d/1000).toLocaleString('es-ES',{maximumFractionDigits:3});
  return `<div class="official-legs"><div class="off-leg-head"><span>TRAMO</span><span>LÍQUIDO</span><span>HC</span></div>${legs.map((l,i)=>`<div class="off-leg ${l.ml>cap?'off-deficit':''}"><div><b class="num">${exact(l.fromD)}–${exact(l.toD)} km</b><small>${i===0?'Salida':esc(l.fromName)} → ${esc(l.toName)}</small>${l.waterUntilD!==l.toD?`<small>Agua hasta km <span class="num">${exact(l.waterUntilD)}</span></small>`:''}</div><b class="num">${int(l.ml)} ml</b><b class="num">${int(l.hc)} g</b></div>`).join('')}</div>
    ${legs.some(l=>l.ml>cap)?`<p class="bad">Hay tramos que superan la capacidad indicada de <span class="num">${int(cap)} ml</span>. Comprueba los suministros antes de salir.</p>`:''}
    <p class="hint">Cantidades de logística según los valores configurados y el horario ${S.exp?.engine?'de '+engineName():'conservador'}, incluidas las paradas. Confirma la disponibilidad de comida y agua con la organización.</p>`;
}
/** Panel para cambiar una toma: hora, alimentos (+/−), añadir alimento o quitarla. */
function tomaSheet(i) { return withPlan(() => tomaSheetPlan(i)); }
function tomaSheetPlan(i) {
  const tk = feeding()[i];
  if (!tk) return;
  const timeOpts = (sel) => { let o = ''; for (let m = 5; m * 60000 < S.tl.total; m += 5) { const ms = m * 60000; o += `<option value="${ms}" ${Math.abs(ms - sel) < 150000 ? 'selected' : ''}>${hm(S.start + ms)}</option>`; } return o; };
  dialog.innerHTML = `<div class="dlg sheet"><h3>Toma ${i + 1} · km ${km(tk.d)} <button class="linkbtn" data-act="close" aria-label="Cerrar">✕</button></h3>
    <label class="inline">A las <select data-tomatime="${i}">${timeOpts(tk.ms)}</select></label>
    <ul class="mini-list">${tk.items.map((it, j) => `<li><div><b>${it.food ? foodIc(it.food) : ''} ${esc(it.food?.name || '?')}</b><small class="muted">${it.food?.hc || 0} g HC${it.food?.na ? ` · ${it.food.na} mg sodio` : ''}${it.food?.caf ? ` · ${it.food.caf} mg cafeína` : ''}</small></div>
      ${it.id === R.AVIT_FOOD.id ? '' : `<span class="stepper"><button class="icon-btn" data-act="toma-item" data-i="${i}" data-j="${j}" data-n="-1">−</button><b>${it.n}</b><button class="icon-btn" data-act="toma-item" data-i="${i}" data-j="${j}" data-n="1">+</button></span>`}</li>`).join('')}</ul>
    <label>Añadir<select data-tomaadd="${i}"><option value="">Elige un alimento…</option>${routePantry().filter((f) => f.kind !== 'bebida').map((f) => `<option value="${esc(f.id)}">${esc(f.name)} (${f.hc} g)</option>`).join('')}</select></label>
    <p class="hint">Aviso en el ciclocomputador: «${esc(tomaLabel(tk))}» · ${int(tk.grams)} g de hidratos</p>
    <div class="row"><button class="btn danger ghost small" data-act="toma-del" data-i="${i}">Quitar esta toma</button><button class="btn primary" data-act="close" style="margin-left:auto">Listo</button></div></div>`;
  if (!dialog.open) dialog.showModal();
}
function renderRest() { renderRest0(); }
function renderRest0() {
  const el=document.getElementById('rest'), page=plannerPage;
  el.replaceChildren();
  el.hidden=page!=='sec-compare';
  if(el.hidden)return;
  // El modo controla el nivel de información en portada. Un editor pedido de
  // forma explícita siempre conserva todos sus campos, también en Sencilla.
  el.dataset.vista='completa';
  el.innerHTML=afterRideHtml({ride:rideView(),reference:comparisonLabel(),cal:calibrationView(),rows:timeRows().length,arrow:pvArrow});
}

/** Selector «Puntos del track» del archivo: la ruta entera o simplificada para ciclocomputadores antiguos. */
function simpHtml() {
  const n = S.track.points.length, opts = SIMP_OPTS.filter((m) => n > m);
  if (!opts.length) return '';
  const cur = opts.includes(+S.exp.simp) ? +S.exp.simp : 0, idx = cur ? exportIdx() : null;
  const f = (v) => v.toLocaleString('es-ES');
  return `<label class="simp">Puntos del track en el archivo<select data-expn="simp"><option value="0" ${cur ? '' : 'selected'}>Todos (${f(n)})</option>${opts.map((m) => `<option value="${m}" ${cur === m ? 'selected' : ''}>Simplificar a ${f(m)} puntos</option>`).join('')}</select></label>
      <p class="hint">${idx ? `Referencia geométrica: ${f(idx.length)} de ${f(n)} puntos. El FIT con horario puede conservar puntos adicionales para limitar el error de tiempo.` : 'Un track con muchos puntos puede ir lento o no cargar en un Garmin o Wahoo antiguo.'}</p>`;
}
/** Tipos de punto con cuántos hay, para quitarlos de golpe (sin las paradas oficiales, que son datos del plan: esas se quitan una a una). */
function wpKinds() {
  const by = new Map();
  S.wps.forEach((w) => { if (w.type !== 'oficial') by.set(w.type, (by.get(w.type) || 0) + 1); });
  return [...by.values()].reduce((a, b) => a + b, 0) < 3 ? [] : [...by].map(([id, n]) => ({ id, n, name: wpType(id)[2] }));
}
/** Puntos del track que van al archivo: la ruta entera o una versión simplificada (solo el archivo; el track de la pantalla no cambia). */
function exportIdx() {
  const max = +S.exp.simp || 0, n = S.track.points.length;
  if (!max || n <= max) return null;
  const key = `${S.id}|${S.reversed ? 'r' : 'n'}|${S.range ? S.range.join('-') : ''}|${n}|${max}`;
  if (!S.simpCache || S.simpCache.key !== key) S.simpCache = { key, idx: R.simplifyRoute(S.track.points, max) };
  return S.simpCache.idx;
}
/** Muros que van al archivo: los mismos de la vista rápida (juntos si están a menos de 1 km, como mucho 8) y el más duro de cada puerto. */
function exportWalls() {
  if (S.wallsWhy) return [];
  const wr = R.wallRows(S.walls, S.climbs.map((c) => ({ start: c.start, end: c.end, cat: catOf(c) })));
  return [...wr.rows, ...wr.inner.values()].sort((x, y) => x.d - y.d);
}
/** Subidas que se avisan: HC y desde 1ª hasta la categoría elegida; 5 incluye las que no tienen categoría. */
const exportClimbs = (max = S.exp.climbCat ?? 5) => S.climbs.filter((c) => { const cat = catOf(c); return (cat === 'HC' ? 0 : Number(cat) || 5) <= max; });
/** Los avisos del .gpx y del .fit: cada uno con su coordenada, su km (`d`) y su icono de Garmin (`ty`). */
function exportData(schedule=null, timeline=S.tl, identifyIntake=false) {
  const exportAt=d=>S.start+R.timeAt(S.track.points,timeline.t,d);
  const name = S.exp.name.trim() || S.name.slice(0, 15).trim() || 'Ruta';
  const P = S.track.points, wps = [], refills = refillsNow();
  // Solo las fuentes en las que rellenas. Coger un bidón junto a una fuente no la marca.
  const marked = usedFountains().filter(({ f }) => refills.some((r) => Math.abs(r.d - f.d) <= 300));
  // Si además está añadida a la ruta, ya avisa como punto tuyo.
  const usedF = marked.filter(({ f }) => !(S.exp.wps && savedPoi('water', f.id)));
  const pt = (d) => R.pointAt(P, d);
  if (S.exp.wps) S.wps.forEach((w) => { const p = pt(w.d); wps.push({ lat: p.lat, lon: p.lon, d: w.d, ty: w.water && waterPointInfo(w.d).confirmed ? 'water' : 'generic', type: w.type, turn: confirmedTurn(w), name: w.name, desc: `${wpType(w.type)[2]} · km ${wpKm(w)}${turnSuffix(w)}`, sym: wpType(w.type)[3] }); });
  if (S.exp.walls && !S.wallsWhy) exportWalls().forEach((w) => {
    const d = Math.max(0, w.d - 150), p = pt(d); // el aviso salta 150 m antes de que empiece
    wps.push({ lat: p.lat, lon: p.lon, name: R.wallLabel(w), desc: `Muro del ${Math.round(w.avg * 100)} por ciento, ${Math.round(w.length)} m, empieza en el km ${km(w.d)}`, sym: 'Danger Area', d, rank: CP_RANK.muro, ty: 'danger' });
  });
  if (S.exp.climbs) exportClimbs().forEach((c) => { const i = S.climbs.indexOf(c); const p = pt(c.start), nm = climbName(c); wps.push({ lat: p.lat, lon: p.lon, d: c.start, rank: CP_RANK.subida, ty: CAT_ICON[catOf(c)] || 'summit', name: nm ? R.garminName(nm) : `Subida ${i + 1}`, desc: `${nm ? `${nm} - ` : ''}${km(c.length)} km al ${pct(c.avg)}`.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\x20-\x7E]/g, ''), sym: 'Summit' }); });
  if (S.exp.tomas && S.feeding) {
    (schedule?.tomas ?? feeding()).forEach((f) => {
      if(identifyIntake&&!f.items.length)return;
      const p = pt(f.d), onlyDrink = f.items.length && f.items.every((it) => it.food?.kind === 'bebida');
      const desc = `${hm(schedule?.dynamic ? S.start+f.ms : exportAt(f.d))} · ${f.items.map((it) => `${it.n > 1 ? `${it.n}x ` : ''}${it.food?.name || ''}`).join(' + ')} · ${Math.round(f.grams)} g`.replace(/·/g, '-').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\x20-\x7E]/g, '');
      wps.push({ lat: p.lat, lon: p.lon, d: f.d, ...(identifyIntake?{intake:intakePoint(f)}:{}), ty: onlyDrink ? 'water' : 'food', name: tomaLabel(f), desc, sym: onlyDrink ? 'Drinking Water' : 'Food' });
    });
    for(const q of S.exp.bebida===false?[]:drinkRemindersFor(timeline,schedule)){
      const p=pt(q.d);
      wps.push({lat:p.lat,lon:p.lon,d:q.d,...(identifyIntake?{intake:{type:portionTag(q.portion)}}:{}),rank:CP_RANK.bebida,ty:'water',name:q.portion===1?'Beber 1/4':'Beber 1/2',desc:q.label+' (previsto)',sym:'Drinking Water'});
    }
    for (const x of picksNow()) { const p = pt(x.d); wps.push({ lat: p.lat, lon: p.lon, d: x.d, ty: 'water', supply:true, name: 'Coger bidón', desc: hm(exportAt(x.d)), sym: 'Drinking Water' }); }
    // un relleno en una fuente ya sale como esa fuente (más abajo): un solo aviso por sitio
    const usedD = marked.map((u) => u.f.d);
    for (const r of refills) { if (usedD.some((d) => Math.abs(d - r.d) <= 300)) continue; const rd = r.d, p = pt(rd); wps.push({ lat: p.lat, lon: p.lon, d: rd, ty: 'water', supply:true, name: 'Rellenar agua', desc: hm(exportAt(r.d)), sym: 'Drinking Water' }); }
    // las paradas con agua ya avisan como punto tuyo
    for (const r of S.exp.wps ? [] : stationRefills()) { const rd = r.d, p = pt(rd); wps.push({ lat: p.lat, lon: p.lon, d: rd, ty: 'water', supply:true, name: 'Rellenar agua', desc: hm(exportAt(r.d)), sym: 'Drinking Water' }); }
  }
  // fuentes: solo en las que rellenas (el Garmin pita donde de verdad paras)
  if (S.exp.fuentes) usedF.forEach(({ f, ms }) => wps.push({ lat: f.lat, lon: f.lon, d: f.d, ty: 'water', supply:true, name: (f.name || f.kind).slice(0, 15), desc: `Rellenar${ms != null ? ` ${hm(exportAt(f.d))}` : ''} - km ${km(f.d)}`, sym: 'Drinking Water' }));
  for(const w of wps){if(w.supply && !waterPointInfo(w.d).confirmed){const unavailable=waterPointInfo(w.d).unavailable;w.ty='generic';w.sym='Waypoint';w.name=unavailable?'Agua no disp.':'Agua verificar';w.desc=unavailable?'No disponible':'Punto no verificado';}delete w.supply;}
  const idx = exportIdx();
  return { name, P: idx ? idx.map((i) => P[i]) : P, tt: idx ? idx.map((i) => timeline.t[i]) : timeline.t, wps, base: name.replace(/[^\p{L}\p{N} _-]+/gu, '').trim().replace(/\s+/g, '-') || 'ruta' };
}
function exportGPX() {
  const basket=S.feeding?withPlan(feedingPlan):[];
  const { name, P, tt, wps, base } = withSharePlan(()=>exportData(S.feeding?foodSchedule(S.tl,workConfig(),basket):null),true);
  return { text: R.toGPX(name, P, wps, S.exp.times ? { startMs: S.start, t: tt } : {}), file: `${base}.gpx` };
}
/** El FIT conserva el plan completo salvo que el usuario encargue las tomas a Race Display.
 * Curso FIT nativo: el track con sus puntos de curso (icono y aviso en «Próximos puntos»). Con las horas de paso activadas, lleva el ritmo previsto. */
function exportFIT(mode = fitMode(), raceId = null, partner = true, edge = null, plan = null) {
  const timeline=requireTimeline(mode);
  const meals=S.feeding ? foodSchedule(timeline) : null;
  const { name, wps:events, base } = exportData(meals,timeline,!!edge);
  const wps=raceId&&plan?.id===raceId?linkedPoints(events,edge,plan):events;
  // El piloto conserva el trazado completo para que la simplificación geométrica no descarte cambios de ritmo.
  const {cps, turns, omitted} = plannerCoursePoints(wps, S.track.distance, raceId);
  const schedule = fitPlanSchedule(S.track.points, timeline, S.tlSlow, !partner?'off':derivedMode(mode)?'central':mode, raceId ? null : exportIdx(), cps.map(w=>w.d));
  const navigation = raceId ? {
    points: S.track.points.map(({lat,lon,d})=>({lat,lon,d})), turns,
    excluded: S.wps.filter(confirmedTurn).length - turns.length, enabled: S.exp.wps
  } : null;
  const displayAlerts=edge?.fitAlerts===false;
  const bytes = buildCourseFit({ name: (raceId ? `TV${raceId} ${displayAlerts?'RD ':''}${name}` : name).slice(0, 15), ...schedule, baseUnixMs: R.pastStart(S.start),
    cps, ascent: S.track.gain });
  return { blob: new Blob([bytes], { type: 'application/octet-stream' }), file: `${base}${displayAlerts?'-Display63':''}${raceId ? `-TV${raceId}` : ''}.fit`, stamp:fitStamp(mode,displayAlerts), n: cps.length, cut: omitted, navigation };
}
// Congelar el plan antes de que cambie el ritmo, el firme o la previsión.
function analyticsPlan(mode=plannerMode(),source='guardado',raceId=null) {
  const tl=referenceTimeline(mode);
  if(!S.track||!tl)throw Error('Horario no disponible');
  const baseline=R.timeline(S.track.points,R.paceTimeline(paceNow(),[...dwellsNow(),...autoStops()],{...envFor(S.start),surfaces:surfSegs(),timeFactor:1}));
  const baseWeather=S.wx&&S.wxKey===wxKeyNow()?R.weatherAlong(S.samples,S.samples.map(q=>S.start+R.timeAt(S.track.points,baseline.t,q.d)),S.wx):[];
  const calibrationModel=!S.wxStale&&baseWeather.length&&baseWeather.every(w=>!w.outsideForecast&&[w.wind,w.windFrom,w.temp].every(Number.isFinite))?4:0;
  const weather=plannerWeather(mode).rows;
  const valid=weather.filter(w=>Number.isFinite(w.rel?.head));
  const head=valid.length?valid.reduce((sum,w)=>sum+Math.max(0,w.rel.head),0)/valid.length:null;
  // Congelar las alternativas junto a la referencia. Nunca deducir predicciones
  // de una importación retrospectiva ni sustituir la configuración de un plan.
  const contest=source==='reconstruido'||mode==='central'?null:{
    kind:adviceNow().kind,
    timelines:Object.fromEntries(availableModes().map(key=>[key,key===mode?tl:referenceTimeline(key)]).filter(([,t])=>t))
  };
  return freezePlan({contest,mtb:mtbSnapshot(mtbFor()),motion:motionSnapshot(motionFor((mode==='slow'?activeEngine():mode)==='road'?'road':'motion')),routeId:S.id,name:S.name,start:S.start,mode,points:S.track.points,timeline:tl,baseline,pace:paceNow(),surfaces:surfSegs(),hasEle:S.track.hasEle,
    stops:[...S.wps,...usedWaterNow().map(q=>({d:q.d,name:q.name||'Relleno'}))],
    climbs:S.climbs.map(c=>({name:climbName(c)||'Subida '+climbNo(c),start:c.start,end:c.end})),raceId,source,head,calibrationModel,
    nutrition:S.feeding?{mode:workConfig().enabled?workConfig().mode:'off',meals:foodSchedule(tl).tomas.map(q=>({d:q.d,ms:q.ms})),drinks:drinkRemindersFor(tl).map(({d,ms,portion})=>({d,ms,portion}))}:null});
}
function archiveStrategy(){
  // El piloto solo sincroniza la ruta de ejemplo y sus ajustes. Su contrato
  // excluye las referencias de Analytics, incluso para esa ruta.
  if(CLOUD_CONFIG?.pilot===true)return true;
  try{
    const p=analyticsPlan(plannerMode());
    // La revisión también viaja con Mis estrategias, las copias y la nube.
    Object.assign(S.strategyRevision,{analyticsId:p.id,analyticsStart:p.start,analyticsMode:p.mode,analyticsTotal:p.total});
    const write=routeDB.saveConfirmedPlan(p);
    LIB_PENDING.add(write);
    write.then(saved=>{
      LIB_PENDING.delete(write);
      if(!saved&&S.id===p.routeId&&S.strategyRevision?.analyticsId===p.id)
        toast('Sin almacenamiento para Analytics. La referencia solo está disponible en esta sesión.',true);
    });
    return true;
  }catch{return false;}
}
async function keepAnalyticsPlan(mode,source,raceId=null,snapshot=null) {
  if(!analyticsUi)return false;
  try{return await analyticsUi.savePlan(snapshot||analyticsPlan(mode,source,raceId));}
  catch(e){toast('No se pudo guardar la referencia: '+e.message,true);return false;}
}
function analyticsSavePicker(){
  dialog.innerHTML=`<div class="dlg"><h3>Guardar referencia <button class="linkbtn" data-act="close" aria-label="Cerrar">${ic('close')}</button></h3><p class="hint">Elige el horario de tu plan antes de salir. Analytics guardará también las previsiones de los demás motores para compararlas con tu actividad.</p>
    ${(plannerMode()==='slow'?['slow',...availableModes()]:availableModes()).filter(mode=>referenceTimeline(mode)).sort((a,b)=>Number(b===plannerMode())-Number(a===plannerMode())).map(mode=>{
      const active=mode===plannerMode(),label=mode==='slow'&&S.exp.marginBase?engineName():derivedMode(mode)?referenceLabel(mode):'Plan '+referenceLabel(mode).toLowerCase();
      return `<button class="btn ${active?'primary ':''}block" data-act="analytics-save-mode" data-mode="${mode}">${label} · ${analyticsClock(referenceTimeline(mode).total)}${mode===S.exp.engine?' · Elegido':''}</button>`;
    }).join('')}</div>`;
  if(!dialog.open)dialog.showModal();
}
// Instantánea local de Race Display: el código y el FIT se preparan juntos.
let raceSnapshot = null, pairedSnapshot = null;
const DISPLAY_KEY='tv-display-studio-v1';
const displayNames={race:'Race',xcm:'XCM',mtb:'MTB',road:'Road',endurance:'Endurance',personal1:'Personal 1',personal2:'Personal 2',personal3:'Personal 3'};
let {state:displayState,slot:displaySlot,prefs:displayPrefs}=readRaceScreen();
function displaySave(){
  displayState={...displayState,slot:displaySlot,profiles:{...displayState.profiles,[displaySlot]:displayPrefs}};
  if(raceSnapshot?.transfer?.code)persistEvent(raceSnapshot);
  return store.set(DISPLAY_KEY,displayState);
}
const displayFieldLabels=['','PULSO · ppm','CADENCIA · rpm','VELOCIDAD · km/h','ALTITUD · m','RESTANTE · km','TRANSCURRIDO','T. EST. REST.','TOTAL · kJ'];
const studioViews=[
  ['original','Race Original','Principal','Cuatro datos principales, perfil, próxima toma y bebida.'],
  ['kj','Race XCM','Principal','Dos datos grandes, perfil y puntos del recorrido.'],
  ['climb','Subida','Temporal','Potencia y tiempos de la subida. El desfase superior es el de la ruta.'],
  ['map','Mapa','Banda','Tres datos en una franja estrecha bajo el mapa.'],
  ['split','Mapa + XCM','½ pantalla','Navega con el mapa arriba y el perfil, dos datos y las tomas debajo.']
];
let studioView='original';
const primaryStudioView=()=>displayPrefs.layout==='kj'?'kj':'original';
function studioStepperHtml(){
  return `<nav class="rd-wizard" aria-label="Preparar Race Display">
    ${['Elegir pantalla','Personalizar','Compartir'].map((name,i)=>`<button type="button" class="rd-step" data-act="studio-step" data-step="${i+1}"><span>${i+1}</span><b>${name}</b></button>`).join('')}
  </nav>`;
}
function edgeDemoLabel(){
  return 'Demo · Subidas y pitidos';
}
function edgeOwnerText(snap){
  return snap.displayData?.edge63?.fitAlerts===false?
    'Race Display avisa de las tomas. Activa el trayecto TV'+snap.plan.id+' RD y mantén el campo activo.':
    'El FIT avisa de las tomas. Activa el trayecto en el Edge.';
}
function edgeSelector(){
  const mode=edgeMode(displayState.edgeMode);
  return `<div class="tv-ui studio-options rd-alert-source">
    <label>Avisos de tomas<select id="studio-owner">
      <option value="fit" ${mode==='fit'?'selected':''}>Trayecto FIT</option>
      <option value="display" ${mode==='display'?'selected':''}>Race Display</option>
    </select></label>
  </div>`;
}
function changeEdgeMode(t){
  const previous=edgeMode(displayState.edgeMode);
  const target=edgeMode(t.value);
  const restore=()=>{t.value=previous;};
  if(target===previous)return;
  refreshRaceStatus();
  if(dialog.querySelector('.race-update')?.dataset.stale){
    restore();compareEvent();return;
  }
  // Al cambiar de avisos no aceptar cambios de estrategia de forma implícita.
  const mode=raceMode(raceSnapshot.plan);
  try{
    const next=buildRacePair(mode,target);
    if(next.plan.code!==raceSnapshot.plan.code){restore();compareEvent();return;}
    displayState={...displayState,edgeMode:target};
    next.checks=[false,false,false];
    pairedSnapshot=next;
    const y=dialog.scrollTop;
    openRace(mode);
    const select=dialog.querySelector('#'+t.id);
    if(!select)return;
    const saved=raceSnapshot?.transfer?.code&&displaySave();
    dialog.scrollTop=y;select.focus({preventScroll:true});
    const note=dialog.querySelector('[data-edge-status]');
    note.textContent=!raceSnapshot.transfer.code?raceSnapshot.transfer.error:!saved?'El cambio solo dura esta sesión.':
      'Preparación actualizada. Envía la pantalla y descarga el nuevo FIT.';
    note.hidden=false;
  }catch(e){restore();toast(e.message,true);}
}
function edgeReady(snap){
  const td=snap.transfer?.decoded;
  if(!td?.edge63)return '';
  const aids=(td.stops||[]).filter(x=>x.type==='U');
  const climbs=td.view?.autoClimb?td.view.climbs:[];
  const auto=td.view?.autoClimb?(climbs.length?('Subida automática · '+climbs.length):'Sin subidas detectadas'):'Subida automática desactivada';
  return `<p class="hint race-info">${edgeOwnerText(snap)}</p>
    <button class="btn block" data-act="edge-fit">${ic('downloadmenu')} Descargar FIT · TV${snap.plan.id}</button>
    <p class="hint race-info" role="status" id="edge-fit-status" hidden></p>
    ${snap.fit.cut?`<p class="warn">El FIT deja fuera ${snap.fit.cut} puntos. Revisa los avisos en Trayecto FIT.</p>`:''}
    <details class="race-install"><summary><b>${auto} · ${aids.length} avit.</b>${ic('chevronright')}</summary>
      <div class="race-guide-body">
      <p>${aids.length?'Avituallamientos en km '+aids.map(a=>km(a.d)).join(' · '):'Puedes añadir avituallamientos en el Planner.'}</p>
      ${climbs.length?`<p>Inicio → cima (km)</p><ol>${climbs.map(c=>`<li>${km(c.start)} → ${km(c.end)}</li>`).join('')}</ol>
        <p>Para ver el aviso flotante, activa TactikVelo en el perfil del Edge, en Alertas → Connect IQ. Se solicita en actividad real.</p>`:''}
      </div></details>`;
}
function studioCompareHtml(){
  return `<section class="rd-wizard-panel" data-studio-step="1">
    <h4>¿Qué quieres ver en marcha?</h4><p class="hint race-info">Elige una pantalla principal. Subida y mapa funcionan de forma independiente.</p>
    <div class="studio-screens" id="studio-screens">${studioViews.map(([id,name,kind,desc])=>`<article class="studio-choice" data-preview-view="${id}">
      <div class="studio-choice-head"><strong>${name}</strong><span class="studio-kind" data-kind="${id}">${kind}</span></div>
      <div class="studio-card-image" data-studio-canvas="${id}"><small>Preparando vista…</small></div>
      <p>${desc}</p>
      ${id==='climb'?'<button type="button" class="btn small" data-act="studio-toggle-climb"></button>':id==='map'||id==='split'?`<button type="button" class="btn small" data-act="studio-edit-map" data-map-mode="${id}">${id==='split'?'Configurar mitad':'Configurar banda'}</button>`:`<button type="button" class="btn small" data-act="studio-choose-layout" data-layout="${id}">Elegir ${name}</button>`}
    </article>`).join('')}</div>
    <p class="hint race-info" id="studio-design-summary"></p>
    <button type="button" class="btn primary block" data-act="studio-step" data-step="2">Personalizar pantalla</button>
  </section>`;
}
function studioFieldsHtml(ids,list,map=false){
  return ids.map((id,i)=>`<label class="studio-field-row" data-slot-row="${map?i:i+4}"><span class="studio-letter">${(map?'ABC':'EF')[i]}</span><span>${(map?['Izquierda','Centro','Derecha']:['Campo izquierdo','Campo derecho'])[i]}
    <select ${map?'data-map-field':'data-studio-field'}="${i}">${list.map((f,k)=>!map&&k===5?'':`<option value="${k}" ${k===id?'selected':''}>${f}</option>`).join('')}</select></span></label>`).join('');
}
function studioMeterFields(group,positions){
  const ids=group==='split71'?SPLIT71_FIELDS:FIELD66.map((_,i)=>i).slice(0,group==='climb66'?21:16);
  return positions.map((position,i)=>`<label class="studio-field-row" data-slot-row="${i}">
    <span class="studio-letter">${'ABCDE'[i]}</span>
    <span>${position}<select data-meter="${group}" data-meter-index="${i}">
      ${ids.map(id=>`<option value="${id}">${esc(FIELD66[id])}</option>`).join('')}
    </select></span>
  </label>`).join('');
}
function displayStudioHtml(){
  return `<section class="rd-wizard-panel display-studio" data-studio-step="2" aria-label="Personalizar pantalla" hidden>
    <h4>Personaliza tu Garmin</h4>
    <div class="studio-options studio-presets">
      <label>Perfil guardado<select id="studio-slot">${Object.entries(displayNames).map(([k,v])=>`<option value="${k}" ${k===displaySlot?'selected':''}>${v}</option>`).join('')}</select></label>
      <label>Pantalla principal<select id="studio-layout"><option value="original">Race Original</option><option value="kj">Race XCM</option></select></label>
    </div>
    <p class="hint race-info">Elige la vista que quieras editar. Toca una casilla para cambiar el dato.</p>
    <div class="studio-view-tabs" role="group" aria-label="Vista de pantalla">${studioViews.map(([id,name])=>`<button type="button" class="btn small" data-act="studio-view" data-studio-view="${id}" aria-pressed="false">${name}</button>`).join('')}</div>
    <div class="studio-editor">
      <div class="studio-editor-preview">
        <b id="studio-view-title"></b><div class="studio-device-frame"><div id="studio-editor-canvas"></div><div id="studio-overlays"></div></div>
        <p id="studio-editor-note" class="hint race-info" role="status"></p>
      </div>
      <div class="studio-editor-controls">
        <section data-studio-controls="original">
          <div class="studio-meters"><strong>Campos principales</strong>
            ${studioMeterFields('race66',['Arriba izquierda','Arriba derecha','Abajo izquierda','Abajo derecha'])}
          </div>
          <strong>Campos opcionales</strong><p class="hint race-info">Si ocultas uno, el otro queda centrado.</p>
          ${studioFieldsHtml(displayPrefs.fields,DISPLAY_FIELDS)}
        </section>
        <section data-studio-controls="kj" hidden>
          <div class="studio-meters"><strong>Campos de competición</strong>
            ${studioMeterFields('xcm66',['Izquierda','Derecha'])}
            <p class="hint race-info">Los dos campos opcionales se comparten con Race Original. Puedes cambiarlos en esa pestaña.</p>
            <p class="hint race-info">Para navegar, descarga y activa el trayecto FIT en el Garmin. En Mapa + XCM puedes ver el perfil y dos datos bajo el mapa.</p>
          </div>
        </section>
        <section data-studio-controls="climb" hidden><strong>Cambio durante las subidas</strong><p class="hint race-info">Al entrar en una subida detectada aparece esta vista hasta llegar a la cima. Después vuelve a tu pantalla principal.</p>
          <label class="studio-toggle"><input type="checkbox" id="studio-autoclimb" ${displayPrefs.autoClimb?'checked':''}> Cambiar automáticamente en subidas</label>
          <p class="hint race-info" id="studio-climb-summary"></p>
          <div class="studio-meters"><strong>Campos de la subida</strong>
            ${studioMeterFields('climb66',['Izquierda','Centro','Derecha','Parcial izquierdo','Parcial derecho'])}
            <p class="hint race-info">El tiempo parcial y la potencia normalizada (NP) empiezan al pie de la subida. El adelanto o retraso superior sigue siendo el de la ruta.</p>
          </div>
          <p class="hint race-info">Para la ventana flotante activa TactikVelo en Alertas → Connect IQ del perfil de actividad. Solo se solicita en ruta.</p>
        </section>
        <section data-studio-controls="split" hidden>
          <div class="studio-meters">
            <strong>Media pantalla bajo el mapa</strong>
            <p class="hint race-info">En el Edge, coloca TactikVelo en la mitad inferior del mapa, a todo el ancho. La pantalla principal se conserva.</p>
            <label class="studio-toggle"><input type="checkbox" id="studio-split-sync" aria-describedby="studio-split-note"> Enviar los dos campos con el plan · v71 o posterior</label>
            <p id="studio-split-note" class="hint race-info"></p>
            ${studioMeterFields('split71',['Izquierda','Derecha'])}
            <p id="studio-split-profile" class="hint race-info"></p>
          </div>
        </section>
        <section data-studio-controls="map" hidden><strong>Banda inferior del mapa</strong><p class="hint race-info">Elige los tres datos bajo el mapa si tu Garmin admite un campo de ancho completo.</p>
          ${studioFieldsHtml(mapSlots(displayPrefs),MAP_FIELDS,true)}
          <button type="button" class="btn small block" data-act="studio-kj">Usar kJ a la derecha</button>
          <button type="button" class="btn small block" data-act="studio-classic">Restablecer banda</button>
        </section>
        <div class="studio-common">
          <div class="studio-options">
            <label>Aspecto<select id="studio-theme"><option value="dark">Oscuro</option><option value="light">Claro</option></select></label>
          </div>
          <details class="studio-more"><summary>Más ajustes</summary>
            <label class="studio-toggle"><input type="checkbox" id="studio-profile" ${displayPrefs.profile?'checked':''}> Mostrar perfil de elevación</label>
            ${studioTerrainHtml()}
            <button type="button" class="btn small block" data-act="studio-reset">Restablecer perfil</button>
          </details>
        </div>
      </div>
    </div>
    <p class="hint race-info" id="studio-save-status" role="status">Los cambios se guardan en este dispositivo.</p>
    <div class="studio-actions"><button type="button" class="btn" data-act="studio-step" data-step="1">Volver al diseño</button><button type="button" class="btn primary" data-act="studio-step" data-step="3">Revisar y compartir</button></div>
  </section>`;
}
function studioUpdateSelections(){
  const dlg=dialog.querySelector('.race-dlg');if(!dlg)return;
  const layout=primaryStudioView(), selected=studioViews.find(([id])=>id===layout)[1];
  const split=splitSlots(displayPrefs),sendSplit=!!displayPrefs.split71;
  dlg.querySelectorAll('[data-meter]').forEach(x=>x.value=(x.dataset.meter==='split71'?split:displayPrefs[x.dataset.meter])[+x.dataset.meterIndex]);
  dlg.querySelector('#studio-split-sync').checked=sendSplit;
  dlg.querySelector('#studio-split-note').textContent=sendSplit?
    'Estos campos sustituyen los de Connect IQ solo para este plan. Desmarca la opción para volver a usar los del Edge.':
    'Vista previa con los valores de fábrica de la v70. Al editar un campo se activa el envío con la v71. Para la v70, ajusta los campos en Connect IQ.';
  dlg.querySelector('#studio-split-profile').textContent=!raceSnapshot.transfer.code?
    'No se ha podido generar la configuración. Revisa el aviso antes de enviarla.':!displayPrefs.profile?
    'Perfil oculto. Actívalo en Más ajustes para ver el relieve.':!raceSnapshot.transfer.decoded?.profile?.length?
    'Sin altimetría disponible. El Edge mostrará el avance sin relieve.':
    'El perfil avanza solo. GEL y BEBIDA cuentan las tomas previstas hasta tu posición.';
  const summary=dlg.querySelector('#studio-split-summary');
  summary.parentElement.hidden=!sendSplit;
  summary.textContent=split.map(x=>FIELD66[x]).join(' / ');
  dlg.querySelector('[data-kind="split"]').textContent=sendSplit?'En el plan':'½ pantalla';
  dlg.querySelector('.race-guide-state').textContent=sendSplit?'Mapa + XCM requiere Race Display v71 o posterior para recibir los dos campos.':'Race Display v66 o posterior recibe tu estrategia. Para media pantalla necesitas la v70 o posterior.';
  dlg.querySelectorAll('[data-act="studio-choose-layout"]').forEach(button=>{
    const checked=button.dataset.layout===layout;
    button.setAttribute('aria-pressed',String(checked));
    button.textContent=checked?'Seleccionada':'Elegir '+studioViews.find(([id])=>id===button.dataset.layout)[1];
    const card=button.closest('.studio-choice');card.classList.toggle('selected',checked);
    card.querySelector('.studio-kind').textContent=checked?'Elegida':'Principal';
  });
  const climb=dlg.querySelector('[data-act="studio-toggle-climb"]');
  climb.setAttribute('aria-pressed',String(!!displayPrefs.autoClimb));
  climb.textContent=displayPrefs.autoClimb?'Cambio activado':'Activar cambio automático';
  const desc=selected+' · Subida '+(displayPrefs.autoClimb?'automática':'desactivada')+' · '+(displayPrefs.theme==='dark'?'Oscuro':'Claro');
  dlg.querySelector('#studio-design-summary').textContent=desc;
  dlg.querySelector('#studio-final-summary').textContent=desc;
  dlg.querySelector('#studio-send-summary').textContent='Race Display '+(sendSplit?'v71':'v66')+' · '+selected+' · Perfil '+displayNames[displaySlot];
  dlg.querySelector('#studio-climb-summary').textContent=displayPrefs.autoClimb?(raceSnapshot.displayData.climbRanges?.length?'Activada · '+raceSnapshot.displayData.climbRanges.length+' subidas detectadas.':'Activada · Sin subidas detectadas. Se mantiene la principal.'):'Desactivada · Se mantiene la principal.';
  const main=layout==='kj'?displayPrefs.xcm66:displayPrefs.race66;
  const extra=displayPrefs.fields.filter(Boolean).map(x=>DISPLAY_FIELDS[x]);
  dlg.querySelector('#studio-main-label').textContent=selected;
  dlg.querySelector('#studio-main-summary').textContent=[...main.map(x=>FIELD66[x]),...extra].join(' / ');
  const partial=dlg.querySelector('#studio-partial-summary');
  partial.parentElement.hidden=!displayPrefs.autoClimb;
  partial.textContent=displayPrefs.climb66.map(x=>FIELD66[x]).join(' / ');
  dlg.querySelector('#studio-map-summary').textContent=mapSlots(displayPrefs).map(x=>MAP_FIELDS[x]).join(' / ');
}
function studioShowView(view){
  const dlg=dialog.querySelector('.race-dlg');if(!dlg||!studioViews.some(([id])=>id===view))return;
  studioView=view;
  dlg.querySelectorAll('[data-act="studio-view"]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.studioView===view)));
  dlg.querySelectorAll('[data-studio-controls]').forEach(x=>x.hidden=x.dataset.studioControls!==view);
  dlg.querySelector('#studio-view-title').textContent=studioViews.find(([id])=>id===view)[1]+' · Simulación';
  studioEditorPreview();
}
function studioEditorPreview(){
  const host=dialog.querySelector('#studio-editor-canvas'),overlay=dialog.querySelector('#studio-overlays'),note=dialog.querySelector('#studio-editor-note');
  if(!host||!overlay)return;
  const source=dialog.querySelector(`[data-studio-canvas="${studioView}"] canvas`);
  overlay.replaceChildren();host.replaceChildren();
  if(!source){
    note.textContent=dialog.querySelector(`[data-studio-canvas="${studioView}"]`)?.textContent||'Preparando vista…';
    return;
  }
  const canvas=document.createElement('canvas');canvas.width=source.width;canvas.height=source.height;
  canvas.getContext('2d').drawImage(source,0,0);canvas.setAttribute('role','img');canvas.setAttribute('aria-label',source.getAttribute('aria-label')||'Vista previa');
  host.append(canvas);
  for(const {index,x,y,w,h} of source.editableSlots||[]){
    const marker=document.createElement('button');marker.type='button';marker.className='studio-marker';marker.dataset.act='studio-focus-slot';marker.dataset.slot=String(index);
    marker.style.left=(100*x/420)+'%';marker.style.top=(100*y/600)+'%';marker.style.width=(100*w/420)+'%';marker.style.height=(100*h/600)+'%';
    const letter='ABCDEF'[index],control=studioSlotControl(index);
    if(!control)continue;
    marker.setAttribute('aria-label','Editar '+letter+' · '+control.selectedOptions[0].textContent);
    marker.innerHTML='<span class="studio-letter">'+letter+'</span>';overlay.append(marker);
  }
  const selected=document.activeElement?.closest('[data-slot-row]');
  if(selected)studioHighlight(+selected.dataset.slotRow);
  if(studioView==='split'){
    note.textContent='Pulsa A o B para editar. El punto verde indica tu posición y la estrella azul marca el ritmo previsto.';
    return;
  }
  note.textContent=source.editableSlots?.length?
    (studioView!=='map'&&raceSnapshot.transfer.decoded?.profile?.length?'El círculo eres tú. La flecha indica la posición prevista. Si coinciden, verás un aro azul.':'Pulsa una letra para editar.'):
    studioView==='original'?'Los campos ocultos dejan espacio al perfil.':studioView==='map'?'La banda muestra información temporal en esta posición.':
    studioView==='climb'?'Vista durante una subida.':'Vista de competición.';
}
function studioSlotControl(index){
  return dialog.querySelector(`[data-studio-controls="${studioView}"] [data-slot-row="${index}"]:not([hidden]) select`);
}
function studioHighlight(index){
  dialog.querySelectorAll('#studio-overlays .studio-marker').forEach(el=>el.classList.toggle('active',+el.dataset.slot===index));
  dialog.querySelectorAll('[data-studio-controls]:not([hidden]) [data-slot-row]').forEach(el=>el.classList.toggle('active',+el.dataset.slotRow===index));
}
function studioFocusSlot(index){
  studioHighlight(index);
  const control=studioSlotControl(index);if(!control)return;
  control.focus({preventScroll:true});
  control.scrollIntoView({block:'nearest'});
  try{control.showPicker?.();}catch{} // Con teclado o WebKit se conserva el foco del selector.
}
dialog.addEventListener('focusin',event=>{
  const row=event.target.closest('.studio-field-row');
  if(row)studioHighlight(+row.dataset.slotRow);
});
let stopEdgeSync=null,edgeLogin=null;
function closeEdgeSync(){
  stopEdgeSync?.();stopEdgeSync=null;
}
dialog.addEventListener('close',()=>{if(!dialog.open){closeEdgeSync();edgeLogin=null;}});
function openEdgeSync(dlg){
  const root=dlg.querySelector('[data-edge-sync]'),snap=raceSnapshot;
  if(!root||!snap||!cloudConfigured()||CLOUD_CONFIG.pilot===true)return;
  const td=snap.transfer?.code,tv=snap.plan.code;
  const active=()=>snap===raceSnapshot&&snap.transfer?.code===td&&dlg.dataset.studioStepCurrent==='3';
  stopEdgeSync=mountEdgeSync(root,{client:cloudClient(),tv,td,active,requiredVersion:snap.transfer?.decoded?.split71?71:66,chevron:ic('chevronright'),
    login(){
      edgeLogin={snap,origin:dlg.dataset.origin};
      closeEdgeSync();
      void cloudAction('cloud-open');
    },
    canSend(sendSaved){
      refreshRaceStatus();
      if(!active()||!dialog.open)return false;
      if(dlg.querySelector('.race-update')?.dataset.stale){compareEvent(plannerRaceMode(),sendSaved);return false;}
      return true;
    },
    onSendError:()=>usage.event('error_envio'),
    onSent(){
      if(snap.analytics)void keepAnalyticsPlan(raceMode(snap.plan),'race',snap.plan.id,snap.analytics);
    }
  });
}
function studioSetStep(step,{scroll=true,focus=true}={}){
  const dlg=dialog.querySelector('.race-dlg');if(!dlg||![1,2,3].includes(step))return;
  dlg.dataset.studioStepCurrent=String(step);
  dlg.querySelectorAll('[data-studio-step]').forEach(el=>el.hidden=Number(el.dataset.studioStep)!==step);
  dlg.querySelectorAll('[data-act="studio-step"].rd-step').forEach(button=>{
    const active=+button.dataset.step===step;button.classList.toggle('active',active);
    if(active)button.setAttribute('aria-current','step');else button.removeAttribute('aria-current');
    // La última etapa solo se habilita tras visitar la personalización o al abrir códigos guardados.
    button.disabled=+button.dataset.step===3&&step<2&&dlg.dataset.studioVisited!=='true';
  });
  if(step>=2){dlg.dataset.studioVisited='true';dlg.querySelector('.rd-step[data-step="3"]').disabled=false;}
  if(step===2)studioShowView(studioView);
  closeEdgeSync();
  if(step===3)openEdgeSync(dlg);
  if(scroll)dialog.scrollTop=0;
  if(focus)dlg.querySelector('.rd-step[aria-current="step"]')?.focus({preventScroll:true});
}
function racePreviewHtml(plan, d, delta) {
  const ref = raceReference(plan, d), v = raceDeltaLabel(delta);
  const next = plan.rows.find(row => row.d > d);
  const gap = next ? next.d - d : 0;
  const distanceText = gap => gap < 1000 ? int(gap) + ' m' : km(gap) + ' km';
  // El GPS solo recibe el contenido del código, no el track de alta resolución.
  const display=raceSnapshot?.transfer?.decoded;
  if(!display)return `<p class="warn">${esc(raceSnapshot?.transfer?.error||'Configuración no disponible')}</p>`;
  const elev=displayPrefs.profile?display.profile:[];
  const span=Math.max(1,elev.length-1);
  const points=elev.map((n,i)=>`${i*100/span},${38-n*0.84}`).join(' ');
  function profileY(pos){
    const t=Math.max(0,Math.min(span,pos*span/100)), i=Math.min(span-1,Math.floor(t));
    return 38-(elev[i]+(elev[i+1]-elev[i])*(t-i))*0.84;
  }
  const terrain=displayTerrainAt(display.terrain,d);
  const marker=Math.max(0,Math.min(100,d/plan.distance*100));
  const elapsed=ref.t+delta;
  const peaks=elev.length?terrain.summits.map(x=>{
    const pos=Math.max(0,Math.min(100,x/plan.distance*100));
    const y=profileY(pos)-2;
    return `<path d="M${pos-1.6} ${y} L${pos} ${Math.max(0,y-3)} L${pos+1.6} ${y} Z" fill="currentColor"/>`;
  }).join(''):'';

  const metricValues=['','—','—','—','—',km(plan.distance-d),raceClock(ref.t+delta),raceClock(Math.max(0,plan.total-ref.t)),'—'];
  const cues = ['F','Q','H','W'].map(type=>nextDisplayCue(display.cues,type,d)).filter(Boolean);
  const aid=display.stops?.find(p=>p.type==='U'&&p.d>=d);
  const turn = raceSnapshot.fit.navigation?.turns.find(t=>t.d>=d && t.d-d<=200);
  const strip = turn ? `<div class="studio-turn"><span>${turnLabels[turn.dir]}</span><b>${distanceText(turn.d-d)}</b></div>` : '';
  // El comparador manual solo conoce el desfase global. La simulación en marcha
  // sí conoce el paso por el pie de cada subida y calcula allí el parcial.
  let partner='';
  const index=plan.rows.findLastIndex(row=>row.t<=elapsed),a=plan.rows[Math.max(0,index)],b=plan.rows[Math.max(0,index)+1];
  const departure=a.t+a.stop;
  const planned=!b||elapsed<=departure?a.d:a.d+(b.d-a.d)*(elapsed-departure)/(b.t-departure);
  const times=`<div class="race-metrics"><div><small>TIEMPO SIMULADO</small><b>${raceClock(elapsed)}</b></div><div><small>HORARIO EN KM ${km(d)}</small><b>${raceClock(ref.t)}</b></div></div>`;
  if(elev.length&&Math.abs(planned-d)>=1){
    const pos=100*planned/plan.distance,py=profileY(pos),y=Math.max(4,py-10);
    partner=`<path d="M${pos} ${py} V${y}" stroke="#259dff" stroke-dasharray="1 1"/>
      <path d="M${pos+2.5} ${y} l-5 -3 1 3 -1 3z" fill="#259dff" stroke="white" vector-effect="non-scaling-stroke"/>`;
  }
  return `<div class="race-display studio-device ${displayPrefs.theme==='dark'?'studio-dark':'studio-light'}" aria-label="Comparación del horario de ruta">
    <div class="race-brand"><span>TACTIK<b>VELO</b></span><span class="race-target">OBJETIVO <strong>${raceClock(plan.total)}</strong></span></div>
    <div class="race-delta ${v.tone}"><span>DIFERENCIA PLAN · ESTIM.</span><strong>${v.value}</strong><span class="race-state">${v.status}</span></div>
    ${times}
    <div class="race-progress${!cues.length && !turn ? ' studio-expanded' : ''}">
      <div class="studio-route-metrics"><div><small>RESTANTE · km</small><b>${km(Math.max(0,plan.distance-d))}</b></div><div><small>DESNIVEL + EST. · m</small><b>${terrain.ascent===null?'—':int(terrain.ascent)}</b></div><div><small>SUBIDAS</small><b>${terrain.ascent===null?'—':terrain.summits.length}</b></div></div>
      ${elev.length?`<svg class="studio-profile" viewBox="-2 0 104 40" preserveAspectRatio="none" role="img" aria-label="Perfil y posición a ${km(d)} km">
        <polygon points="0,39 ${points} 100,39" fill="#2589e8" opacity=".60"/>
        <polygon points="0,39 ${points.split(' ').slice(0,Math.floor(marker*span/100)+1).join(' ')} ${marker},${profileY(marker)} ${marker},39" fill="#b9e536" opacity=".64"/>
        <polyline points="${points}" fill="none" stroke="#62c6ff" stroke-width="2.8" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>
        <polyline points="${points.split(' ').slice(0,Math.floor(marker*span/100)+1).join(' ')} ${marker},${profileY(marker)}" fill="none" stroke="#d2ff00" stroke-width="2.8" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>
        ${peaks}
        ${(display.stops||[]).filter(s=>s.type==='U').map(s=>`<path d="M${s.d/plan.distance*100} 12v-10h4l-1 3 1 3h-4" fill="var(--volt)" stroke="var(--navy)" vector-effect="non-scaling-stroke"/>`).join('')}
        <line x1="${marker}" x2="${marker}" y1="0" y2="39" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke"/>
        ${partner}
        <ellipse cx="${marker}" cy="${profileY(marker)}" rx="1.5" ry="3" fill="#d2ff00" stroke="${!partner?'#259dff':'currentColor'}" stroke-width="2" vector-effect="non-scaling-stroke"/>
      </svg>`:''}
      <progress max="${plan.distance}" value="${d}" aria-label="Progreso del recorrido"></progress>
    </div>
    <div class="race-metrics studio-extra">${displayPrefs.fields.map(id=>id&&id!==5?`<div><small>${displayFieldLabels[id]}</small><b>${metricValues[id]}</b></div>`:'').join('')}</div>
    ${cues.length ? `<div class="race-metrics studio-nutrition">${cues.map(c=>`<div data-cue="${c.type}"><small>PRÓX. ${c.type==='F'?'COMIDA':c.type==='Q'?'BEBIDA 1/4':c.type==='H'?'BEBIDA 1/2':'AGUA'}</small><b>${distanceText(c.d-d)}</b></div>`).join('')}</div>` : strip}
    ${!cues.length && !turn && !elev.length ? `<div class="race-metrics studio-remaining"><div><small>TIEMPO RESTANTE</small><b>${raceClock(Math.max(0,plan.total-ref.t))}</b></div></div>` : ''}
    ${cues.length && turn ? strip : aid&&!turn?`<div class="race-next"><small>AVITUALLAMIENTO</small><b>${distanceText(aid.d-d)}</b></div>`: `<div class="race-next"><small>${next ? 'CONTROL' : 'META'} · <span>${next ? distanceText(gap) : 'FIN'}</span></small><b>PLAN ${raceClock(next?.t ?? plan.total)}</b></div>`}
  </div>`;
}
function raceWaterSummary(){
  const w=waterAssessment();
  return {state:w.state,text:waterStatusText(w),points:(w.points||[]).map(p=>({d:p.d,status:p.unavailable?'unavailable':p.confirmed?'confirmed':'pending'}))};
}
function currentDisplayData(plan,owner=edgeMode(displayState.edgeMode)){
  const tl=requireTimeline(raceMode(plan)), config=workConfig();
  const schedule=S.feeding?foodSchedule(tl):null;
  const predicted=routeWork(tl);
  const curve=config.live?predicted:null;
  const last=S.climbs.at(-1);
  const added=curve && last ? Math.max(0,config.reserve-(workAt(curve,last.end)-workAt(curve,last.start))) : 0;
  const budget=config.budget || (added?Math.round(curve.total+added):0);
  // El plan decide el km de cada toma, incluso si avisa el campo.
  const work=curve?{...effectiveWorkConfig(config),budget,mode:'off',count:0,samples:curve.samples}:null;
  const climbing=S.climbs||[];
  const terrain=displayTerrain(S.track.points,S.track.hasEle,climbing);
  const ranges=climbing.map(c=>{
    const manual=R.manualName(S.cnames,S.track.points,c),name=manual||climbName(c);
    return {start:c.start,end:c.end,...(name?{name,autoName:!manual}:{})};
  });
  const edge=edgeData(plan,{
    track:S.track, owner,events:exportData(schedule,tl,true).wps,
    waypoints:S.wps.filter(w=>!officialOnly()||(w.type==='oficial'&&!w.poi)),
    water:(S.feeding?[...usedWaterNow(),...picksNow()]:[]).map(q=>({...q,...waterPointInfo(q.d)}))
  });
  return {waterSummary:raceWaterSummary(),profile:edge.profile,cues:edge.cues,...(work?{work}:predicted?{viewWork:{...config,mode:'off',count:0,budget:0,samples:predicted.samples}}:{}),climbRanges:ranges,terrain,edge63:edge};
}
function studioTransfer({plan,displayData},prefs=displayPrefs) {
  const work=displayData.work||(prefs.layout==='kj'?displayData.viewWork:null);
  return edgeTransfer(plan,screen66(prefs),displayData.edge63,displayData.terrain,work,displayData.climbRanges||[]);
}
function prepareStudioTransfer(){
  try{
    const transfer=studioTransfer(raceSnapshot);
    if(raceSnapshot.transfer?.code && raceSnapshot.transfer.code!==transfer.code && raceSnapshot.checks)raceSnapshot.checks[1]=false;
    raceSnapshot.transfer=transfer;
    if(!raceSnapshot.route)persistEvent(raceSnapshot);
  }catch(e){
    raceSnapshot.transfer={error:e.message};
    raceSnapshot.checks??=[false,false,false];raceSnapshot.checks[1]=false;
    raceSnapshot.route??=eventRoute(raceSnapshot);
  }
}
function studioTerrainHtml(){
  const text=raceSnapshot.displayData.terrain?'TD2 · Incluye desnivel y subidas restantes.':'TD1 · Ruta sin altimetría. Se conservan los campos y avisos.';
  return '<p class="hint race-info" id="studio-terrain-note">'+text+'</p>';
}
function studioCodeHtml(){
  const {code,error}=raceSnapshot.transfer;
  if(!code)return `<p class="warn">${esc(error)} El código TV1 sigue disponible.</p>`;
  const format=code.slice(0,3);
  return `<button class="btn primary block" data-act="studio-copy">${ic('clip')} Copiar pantalla ${format}</button>
    <p id="studio-code-status" role="status" class="hint race-info" hidden></p>
    <details class="race-code-manual"><summary>Ver código ${format}</summary><label class="race-guide-code">Configuración TD1 / TD2 / TD3<textarea id="studio-code" rows="3" readonly>${esc(code)}</textarea></label></details>`;
}
function changeMapSlot(index,value){
  const mapFields=mapSlots(displayPrefs);
  const old=mapFields.indexOf(value);
  if(old>=0)mapFields[old]=mapFields[index];
  mapFields[index]=value;
  displayPrefs=normalizeDisplay({...displayPrefs,mapFields});
  studioRefresh();
}
function studioChangeProfile(slot,reset=false){
  const saved=reset?null:displayState.profiles?.[slot];
  displaySlot=slot;
  displayPrefs=saved||defaultScreen(slot);
  studioShowView(primaryStudioView());
  studioRefresh();
}
function studioChangeMeter(group,index,value){
  if(group==='split71'){
    if(!SPLIT71_FIELDS.includes(value)||![0,1].includes(index))return;
  }else if(!Object.hasOwn(DEFAULT66,group))return;
  const fields=group==='split71'?splitSlots(displayPrefs):[...displayPrefs[group]],other=fields.indexOf(value);
  if(other!==-1)fields[other]=fields[index];
  fields[index]=value;
  displayPrefs=normalizeDisplay({...displayPrefs,[group]:fields});
  studioRefresh();
}
function studioRefresh(save=true){
  const box=dialog.querySelector('.display-studio');
  // Replace only the form values, not the controls, to preserve keyboard focus.
  box.querySelector('#studio-slot').value=displaySlot;
  box.querySelector('#studio-theme').value=displayPrefs.theme;
  box.querySelectorAll('[data-map-field]').forEach(x=>x.value=mapSlots(displayPrefs)[+x.dataset.mapField]);
  box.querySelector('#studio-layout').value=displayPrefs.layout||'original';
  box.querySelector('#studio-autoclimb').checked=!!displayPrefs.autoClimb;
  box.querySelector('#studio-profile').checked=displayPrefs.profile;
  box.querySelectorAll('[data-studio-field]').forEach(x=>x.value=displayPrefs.fields[+x.dataset.studioField]);
  prepareStudioTransfer();
  if(save)box.querySelector('#studio-save-status').textContent=displaySave()?'Guardado. Vuelve a enviar si has cambiado la pantalla.':'No se pudo guardar. Los cambios duran esta sesión.';
  dialog.querySelector('#studio-transfer').innerHTML=studioCodeHtml();
  dialog.querySelector('#edge-transfer').innerHTML=edgeReady(raceSnapshot);
  dialog.querySelector('[data-edge-status]').hidden=true;
  dialog.querySelector('#rd-format').textContent=raceSnapshot.transfer.code?.slice(0,3)||'—';
  dialog.querySelector('[data-act="rd-share-codes"]').disabled=!raceSnapshot.transfer.code;
  dialog.querySelector('#rd-share-manual').hidden=true;
  dialog.querySelector('#rd-share-manual textarea').value='';
  studioUpdateSelections();
  void renderRaceStart();
  updateRacePreview();
}
function raceClock(seconds) {
  const n=Math.max(0,Math.round(seconds)); return `${Math.floor(n/3600)}:${String(Math.floor(n/60)%60).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`;
}
// La instalación del campo se hace una vez. El FIT y los códigos cambian con cada plan.
const garminSupport = 'https://support.garmin.com/es-ES/';
const garminCourses = garminSupport+'?faq=tWx3JQyjlU474jqa91EJs8';
const garminCourseDevices = garminSupport+'?faq=ZY8vOwxq106cRyPSpiVbQ7';
const garminHelp = (url, label) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`;

function raceInstallGuide(plan = null, storeUrl = storeListing(GARMIN_STORE_ID)) {
  const id = plan ? 'TV'+esc(plan.id) : 'TVxxx';
  return `<section class="garmin-field" aria-label="Pantalla TactikVelo">
    <div class="garmin-heading">
      <img class="garmin-device-photo" data-guide-plan="${plan?esc(plan.id):'demo'}" alt="Vista previa del simulador web" width="420" height="600" hidden>
      <div><small>GARMIN · CONNECT&nbsp;IQ</small><h4>Pantalla TactikVelo</h4><small data-guide-caption role="status">${plan?'Vista previa del plan guardado':'Ejemplo simulado'}</small>
        <p class="race-guide-state">Race Display v66 o posterior recibe tu estrategia. Para enviar los campos de Mapa + XCM necesitas la v71 o posterior.</p>
      </div>
    </div>
    ${storeUrl ? `<a class="btn primary block garmin-store" href="${storeUrl}" target="_blank" rel="noopener noreferrer">Instalar en Connect IQ ${ic('chevronright')}</a>` : ''}
    <details class="race-install">
      <summary><b>Compatibilidad Garmin</b>${ic('chevronright')}</summary>
      <div class="race-guide-body">
        ${storeUrl ? `<p><b>Pantalla Connect IQ:</b> ${garminHelp(storeUrl,'Ver modelos compatibles en la tienda')}.</p>` : '<p><b>Pantalla Connect IQ:</b> en desarrollo para Edge 540/550, 840/850, 1040/1050/1060, Explore 2/3/3 Plus y MTB (incluidas las variantes Solar correspondientes). Compatibilidad de la pantalla pendiente de validación por modelo. En pantallas pequeñas se mostrará una versión compacta.</p>'}
      </div>
    </details>
    <details class="race-install race-install-help">
      <summary><b>${'Configurar la pantalla en tu Garmin'}</b>${ic('chevronright')}</summary>
      <div class="race-guide-body">
        ${storeUrl ? '' : '<p>Busca TactikVelo Race Display en Connect IQ. Si ya lo tienes instalado, abre sus ajustes.</p>'}
        <ol class="race-guide-steps">
          <li>Vincula tu Garmin en <b>Garmin Connect</b>. Consulta los dispositivos compatibles en la ficha de <b>Connect IQ</b>, elige tu dispositivo, pulsa <b>Instalar</b> y sincroniza.</li>
          <li>En el perfil de ciclismo de tu dispositivo, añade una pantalla de un único campo y selecciona <b>Connect IQ → TactikVelo Race Display</b>. Los nombres de los menús pueden variar según el modelo.</li>
          <li>Pulsa <b>Vincular mi Garmin</b> y guarda la clave una vez en los ajustes de Race Display. Para cada ruta pulsa <b>Enviar a Garmin</b> y abre el campo en modo Real con el móvil conectado antes de iniciar la actividad. Comprueba el plan <b>${id}</b> en el Edge.</li>
          <li>Para usar los códigos manuales, deja vacía la clave, pega TV1 y TD en sus casillas y sincroniza.</li>
        </ol>
        <p>Usa el FIT de la misma preparación. Su nombre empieza por TV y el identificador de tu plan.</p>
        <div class="race-guide-links">${garminHelp(garminSupport,'Manual y ayuda de tu Garmin')}</div>
        <details class="race-guide-part"><summary>Comprobar el plan y resolver avisos</summary>
          <ul class="race-guide-checks">
            <li>Antes de salir, comprueba el identificador <b>${id}</b> del campo y del trayecto, el sentido, la distancia y el tiempo objetivo.</li>
            <li>Activa la navegación y espera al GPS en la salida. Cuando veas <b>LISTO PARA SALIR</b> o <b>PLAN LISTO</b>, inicia la actividad. El signo − indica adelanto y + indica retraso. El margen de «En tiempo» es de 10 segundos.</li>
            <li><b>CARGA EL PLAN</b> o <b>CODIGO INVALIDO</b>. Copia otra vez el código completo del mismo plan.</li>
            <li><b>SIN REFERENCIA</b> o <b>TRAYECTO DISTINTO</b>. Revisa la señal GPS y el trayecto activo.</li>
          </ul>
        </details>
        ${storeUrl ? '' : `<details class="race-guide-part"><summary>Pruebas técnicas por USB</summary>
          <p>Solo para desarrollo. Se necesita un PRG específico del modelo con el plan integrado; no hay un archivo universal. Por USB no se pueden usar los ajustes móviles. Cada cambio requiere compilar de nuevo.</p>
          <div class="race-guide-links">${garminHelp('https://github.com/jordixaviermp-commits/TactikVelo/tree/main/garmin/race-display','Guía técnica de compilación')}</div>
        </details>`}
      </div>
    </details>
  </section>`;
}

async function renderInstallPreview(){
  const image=dialog.querySelector('[data-guide-plan]');
  if(!image)return;
  const caption=dialog.querySelector('[data-guide-caption]');
  const demo=image.dataset.guidePlan==='demo', snap=raceSnapshot;
  const transfer=demo?null:snap?.transfer;
  const key=demo?'demo':snap?.plan?.id===image.dataset.guidePlan?transfer?.code:null;
  if(!key){image.hidden=true;image.removeAttribute('src');caption.textContent='Vista previa no disponible para esta preparación.';return;}
  if(image.dataset.guideKey===key)return;
  image.dataset.guideKey=key;image.hidden=true;
  const current=()=>image.isConnected&&dialog.open&&image.dataset.guideKey===key&&(demo||raceSnapshot?.plan?.id===image.dataset.guidePlan&&raceSnapshot?.transfer?.code===key);
  try{
    const {createEdge850}=await import('./lib/edge850-v50.js');
    const canvas=document.createElement('canvas');
    const edge=await createEdge850(canvas,demo?{demo:true}:{planCode:snap.plan.code,displayCode:key,route:snap.route,navigation:snap.fit?.navigation});
    if(!current())return;
    if(demo)edge.render(Math.max(1,Math.floor(edge.duration/4)));
    else edge.render(0,{start:true,status:'VISTA PREVIA'});
    image.src=canvas.toDataURL('image/png');image.hidden=false;
    image.alt=demo?'Ejemplo simulado de Race Display':'Vista de salida TV'+edge.id+' · '+canvas.getAttribute('aria-label');
    caption.textContent=demo?'Ejemplo simulado · no es una ruta real':'Vista del plan TV'+edge.id+' · simulación web';
  }catch{
    if(current()){image.hidden=true;image.removeAttribute('src');delete image.dataset.guideKey;caption.textContent='No se ha podido generar la vista previa.';}
  }
}

function fitInstructions() {
  return `<p class="garmin-next" role="status" hidden></p><details class="garmin-steps">
    <summary>Cómo enviar el FIT al Garmin ${ic('chevronright')}</summary>
    <div class="race-guide-body">
      <ol class="race-guide-steps">
        <li>Si descargaste el <b>.fit</b>, ábrelo desde Descargas. En Android elige <b>Abrir con → Connect</b>. En iPhone, <b>Compartir → Connect</b>.</li>
        <li>Elige ciclismo, guarda el trayecto y pulsa <b>Enviar al dispositivo</b>. Selecciona tu Garmin compatible y sincroniza.</li>
        <li>En tu Garmin abre la lista de <b>Trayectos</b> (el menú varía según modelo). Comprueba el nombre, el sentido y la duración.</li>
      </ol>
      <p>El FIT funciona sin la pantalla TactikVelo en los dispositivos compatibles con trayectos. Los avisos y Virtual Partner dependen de las funciones del modelo.</p>
      <div class="race-guide-links">${garminHelp('https://support.garmin.com/es-ES/?faq=wKuZXCaZRP4mWPX5aRz5h5','Importar FIT en Garmin Connect')} ${garminHelp(garminCourses,'Enviar trayecto al Garmin')} ${garminHelp(garminCourseDevices,'Dispositivos compatibles con trayectos')}</div>
    </div>
  </details>`;
}

function fitNextStep(file, result = 'download') {
  const guide = dialog.querySelector('.garmin-steps');
  if (!guide) return;
  const message = dialog.querySelector('.garmin-next');
  message.hidden = false;
  message.textContent = result === 'shared' ? 'Comprueba que el trayecto se ha abierto en Garmin Connect. Si no aparece, descarga el FIT.'
    : result === 'unavailable' ? 'El móvil no ha podido compartir este archivo. Pulsa Descargar FIT y ábrelo con Garmin Connect.'
    : `Busca ${file} en Descargas y ábrelo con Garmin Connect.`;
  guide.open = true;
  message.scrollIntoView({block:'nearest'});
}

async function transferRaceFit(snap, share, fit=snap.fit, files=snap.files) {
  if(snap.displayData?.edge63?.fitAlerts===false&&(!snap.transfer?.code||snap.transfer.decoded?.edge63?.fitAlerts!==false))
    return toast('Falta la pantalla para las tomas. Revisa Preparar el Garmin o descarga el FIT completo.',true);
  let result = 'download';
  if (share) {
    result = await shareFit(files);
    if (result === 'cancelled') return;
  } else {
    saveBlob(fit.file, fit.blob);
  }
  if (raceSnapshot === snap && dialog.open) fitNextStep(fit.file, result);
  if(!S.raceView&&result!=='unavailable'&&snap.analytics?.routeId===S.id)markFitExport(fit.file,raceMode(snap.plan),fit.stamp);
  if (result !== 'unavailable' && snap.analytics) {
    await keepAnalyticsPlan(raceMode(snap.plan),'race',snap.plan.id,snap.analytics);
  }
}

function syncReferenceControls() {
  document.querySelectorAll('[data-fit-vp]').forEach(el=>{el.checked=fitMode()!=='off';});
  document.querySelectorAll('[data-gpx-reference]').forEach(el=>{el.textContent=referenceLabel(S.exp.reference||(S.tlSlow?'slow':'central'));});
}
/** Activar o desactivar el Virtual Partner. No cambia el horario ni el motor. */
function setFitVp(on) {
  if(on){
    delete S.exp.vpOff;
    if(FIT_VP==='off'){FIT_VP='central';store.set(FIT_VP_KEY,FIT_VP);}
  }else if(S.exp.reference||libraryShare?.previous)S.exp.vpOff=true;
  else{FIT_VP='off';store.set(FIT_VP_KEY,FIT_VP);}
  if(!S.raceView)saveLast();
  syncReferenceControls();
  refreshRaceStatus();
}
function defaultRaceMode() {
  if(pairedSnapshot?.routeId===S.id)return raceMode(pairedSnapshot.plan);
  return plannerRaceMode();
}
function plannerRaceMode(){
  return plannerMode();
}
function openShareDisplay(){
  openRace(defaultRaceMode(),false,false,'share',3);
  dialog.querySelector('.rd-step[aria-current="step"]')?.focus({preventScroll:true});
}
function openSharedRace(open) {
  return withSavedRace(()=>{
    open();
    if(!raceSnapshot)return;
    const mode=plannerRaceMode();
    if(mode!==raceMode(raceSnapshot.plan) || (S.exp.reference&&dialog.querySelector('.race-update:not([hidden])')))compareEvent(mode);
  });
}
function prepareRacePair(mode, regenerate=false) {
  if(!regenerate && pairedSnapshot?.routeId===S.id && raceMode(pairedSnapshot.plan)===mode)return pairedSnapshot;
  pairedSnapshot=buildRacePair(mode);
  return pairedSnapshot;
}
function buildRacePair(mode,owner=edgeMode(displayState.edgeMode)) {
  const tl=requireTimeline(mode);
  const plan=raceForMode(mode,tl),displayData=currentDisplayData(plan,owner),fit=exportFIT(mode,plan.id,true,displayData.edge63,plan);
  let analytics=null;try{analytics=analyticsPlan(mode,'race',plan.id);}catch(e){toast('No se pudo preparar la referencia de Analytics.',true);}
  return {routeId:S.id,strategyReview:S.strategyRevision&&strategyRevisionCurrent()?{...S.strategyRevision}:null,plan,fit,timeline:tl,analytics,files:fitForSharing(fit),displayData,useTerrain:!!displayData.terrain};
}
function prepareRaceScreen(mode,regenerate=false) {
  raceSnapshot=prepareRacePair(mode,regenerate);
  delete raceSnapshot.recopy;
  prepareStudioTransfer();
}
function currentRaceReview(){return S.strategyRevision&&strategyRevisionCurrent()?S.strategyRevision:null;}
function raceStrategyState(review){
  const state=review?.state;
  const kind=state==='ready'?'is-ok':state==='conflict'?'is-error':state==='review'?'is-warn':'';
  const label=state==='ready'?'Pacing revisado':state==='conflict'?'Pacing guardado · avisos críticos':state==='review'?'Pacing guardado · avisos pendientes':'Sin revisión registrada';
  return `<span class="tv-ui"><span class="tv-state ${kind}" data-rd-strategy-state="${esc(state||'none')}">${label}</span></span>`;
}
function raceWaterHtml(snap){
  const w=snap.displayData?.waterSummary;
  const review=snap.strategyReview;
  const reviewHtml='<p class="hint race-info">'+raceStrategyState(review)+'</p>';
  if(!w)return reviewHtml;
  const pending=w.points.filter(p=>p.status!=='confirmed'),confirmed=w.points.length-pending.length;
  return reviewHtml+`<div class="notice-transfer ${w.state==='deficit'?'bad':w.state==='pending'||pending.length?'warn':''}"><b>Agua · ${esc(w.text)}</b><p>${confirmed} puntos confirmados · ${pending.length} sin confirmar o no disponibles.</p>${pending.length?'<p>Sin aviso de relleno en '+pending.map(p=>'km '+km(p.d)+' ('+(p.status==='unavailable'?'no disponible':'por verificar')+')').join(' · ')+'.</p>':''}<small>Las tomas de bebida mantienen sus avisos. Comprueba el agua antes de salir; la confirmación no garantiza la disponibilidad.</small></div>`;
}
function workTransferHtml(snap) {
  const work=snap.displayData?.work,route=snap.route;
  if (!work && !route?.strategy?.enabled && !route?.strategy?.live && !route?.timingNotice) return '';
  const label=work?'Curva de trabajo':'Avisos por distancia en Garmin';
  const info=edgeOwnerText(snap);
  const reduced=snap.transfer?.decoded?.work;
  const error=reduced && work ? work.samples.reduce((max,p)=>Math.max(max,Math.abs(workAt(reduced,p.d)-p.kj)),0) : 0;
  const precision=error>2?` Diferencia máxima estimada al simplificar la curva para Garmin · ${Math.ceil(error)} kJ.`:'';
  return `<p class="wk-transfer"><b>${label}</b><br>${info}${route?.timingNotice?' '+esc(route.timingNotice):''}${precision}</p>`;
}
function raceShareDetailsHtml(snap){
  const water=snap.displayData?.waterSummary, state=snap.strategyReview?.state;
  const critical=state==='conflict'||water?.state==='deficit';
  const review=!water||state==='review'||water.state==='pending'||water.points.some(p=>p.status!=='confirmed');
  const label=critical?'Avisos críticos del plan':review?'Avisos y detalles · revisar':'Avisos y detalles del plan';
  return `<details class="race-install rd-share-details tv-ui"><summary><b class="${critical?'tv-state is-error':review?'tv-state is-warn':''}">${label}</b>${ic('chevronright')}</summary><div class="race-guide-body" data-rd-share-details>
    ${raceWaterHtml(snap)}${workTransferHtml(snap)}
    ${snap.plan.maxError>15?`<p class="warn race-info">El horario simplificado puede variar hasta ${snap.plan.maxError} s en marcha.</p>`:''}
  </div></details>`;
}
function courseNotice(fit) {
  const nav=fit.navigation;
  if(!nav) return '';
  const count=nav.turns.length;
  const note=nav.excluded ? `<p class="warn">${nav.excluded===1?'1 giro sin incluir':nav.excluded+' giros sin incluir'}. ${nav.enabled ?
    'Comprueba que cada giro esté dentro de la ruta, en un metro distinto y entre los 200 avisos que admite el FIT.' :
    'Activa «Tus waypoints» en la exportación y actualiza el plan.'}</p>` : '';
  return `<p class="hint race-info"><b>${count===1?'1 giro confirmado':count+' giros confirmados'}</b> en el FIT vinculado. Si editas un cruce, actualiza el plan y vuelve a enviar y activar el FIT, aunque el código TV1 siga igual.</p>${note}`;
}
function navigationGuide(fit) {
  return `<details class="race-install race-navigation"><summary><b>Mapa y giros MTB · ${fit.navigation?.turns.length||0}</b>${ic('chevronright')}</summary>
    <div class="race-guide-body">
      ${courseNotice(fit)}
      <p>En el mapa de Planner, pulsa <b>Marcar giro</b>, toca el cruce y confirma izquierda, recto o derecha. En el simulador, elige <b>Mapa</b> para repasar el trazado.</p>
      <button type="button" class="btn block" data-act="add-turn">Marcar giro en el mapa</button>
      <p>En <b>Llevar y compartir → Trayecto FIT</b> selecciona el trayecto vinculado y activa su navegación en el Edge.</p>
      <p>Con el campo <b>Race Display</b>, elige una celda de ancho completo bajo el mapa si tu perfil de Garmin lo admite. Verás diferencia, potencia de 3 s y km restantes. Puedes elegir Trabajo en la banda para ver los kJ y su diferencia con el plan. Conserva otra página con Race Display a pantalla completa.</p>
      <p>Si el mapa no admite el campo, alterna entre las dos páginas. Sin tomas ni giros próximos se amplía el perfil. El giro aparece a 200 m o menos solo si el Edge comunica el nombre y la distancia del próximo punto. Sigue el mapa de Garmin si falta el aviso.</p>
    </div></details>`;
}
/** Qué avisos lleva el FIT, elegidos en el mismo sitio donde se descarga. El recordatorio solo sale al llegar al límite. */
function fitAlertsHtml(open=false) {
  let wps;
  const edge=raceSnapshot?.displayData?.edge63;
  try { const events=exportData(null,S.tl,!!edge).wps;
    wps=edge?.fitAlerts===false?linkedPoints(events,currentDisplayData(raceSnapshot.plan).edge63,raceSnapshot.plan):events; } catch { return ''; }
  const {cps,omitted}=plannerCoursePoints(wps,S.track.distance), total=cps.length+omitted;
  const feed=S.feeding&&!officialOnly(), drinks=feed?drinkRemindersFor():[], usedF=usedFountains(), walls=S.wallsWhy?0:exportWalls().length;
  const row=(key,label,n,available=true)=>`<label class="check"><input type="checkbox" data-exp="${key}" ${S.exp[key]!==false&&S.exp[key]&&available&&n?'checked':''} ${available&&n?'':'disabled'}> ${label} (${n})</label>`;
  const every=total>1?Math.round(S.tl.total/60000/total):0, max=S.exp.climbCat??5;
  // Solo las categorías que cambian algo en esta ruta.
  const cats=[[5,'Todas las subidas'],[4,'De 4ª o más'],[3,'De 3ª o más'],[2,'De 2ª o más'],[1,'Solo 1ª y HC']]
    .filter(([v],k,all)=>v===5||v===max||exportClimbs(v).length!==exportClimbs(all[k-1][0]).length);
  const full=total>=MAX_COURSE_POINTS;
  return `<div class="fit-alerts" data-fit-alerts>${full?`<p class="warn" role="alert" data-fit-limit><b>Has llegado al límite de ${MAX_COURSE_POINTS} avisos.</b> ${omitted?`Queda${omitted===1?'':'n'} fuera ${omitted}, empezando por los menos importantes. `:''}Quita aquí los que no necesites, como los muros o los puertos pequeños.</p>`:''}
    <details class="race-install tv-ui" ${open||full?'open':''}><summary><b>Avisos incluidos · ${total}</b>${ic('chevronright')}</summary><div class="race-guide-body">
    ${row('tomas','Comida y recargas',S.feeding?feeding().length:0)}
    ${row('bebida','Recordatorios de bebida',drinks.length,S.exp.tomas)}
    ${row('fuentes','Fuentes marcadas para rellenar',usedF.length)}
    ${row('wps','Tus puntos y giros',S.wps.length)}
    ${row('walls','Muros',walls)}${S.wallsWhy?`<p class="hint">Sin avisos de muro: ${esc(S.wallsWhy)}.</p>`:''}
    <label class="check"><input type="checkbox" data-exp="climbs" ${S.exp.climbs&&S.climbs.length?'checked':''} ${S.climbs.length?'':'disabled'}> Inicio de subidas (${exportClimbs().length})</label>
    ${S.exp.climbs&&cats.length>1?`<label>Qué subidas avisar<select data-exp-cat>${cats.map(([v,label])=>`<option value="${v}" ${v===max?'selected':''}>${label} (${exportClimbs(v).length})</option>`).join('')}</select></label>`:''}
    <p class="hint" role="status"><b>${total} de ${MAX_COURSE_POINTS} avisos</b>${every?` · uno cada ${every} min de media`:''}. Los giros que añada Garmin también cuentan para el límite.</p></div></details></div>`;
}
function refreshFitAlerts(selector) {
  const box=dialog.querySelector('[data-fit-alerts]');
  box.outerHTML=fitAlertsHtml(box.querySelector('details').open);
  dialog.querySelector('[data-fit-alerts] '+selector)?.focus();
  refreshRaceStatus();
}
/** Una sola línea con lo pendiente del plan. Se resuelve en el Planner, no al descargar. */
function fitPendingHtml(snap) {
  const water=snap.displayData?.waterSummary, state=snap.strategyReview?.state, nav=snap.fit.navigation, items=[];
  if(water&&(water.state==='deficit'||water.state==='pending'||water.points.some(p=>p.status!=='confirmed')))items.push(['agua','f-bidones']);
  if(state==='conflict'||state==='review')items.push(['estrategia','!strategy']);
  if(nav?.enabled&&nav.excluded)items.push([nav.excluded===1?'1 giro sin incluir':nav.excluded+' giros sin incluir','puntos']);
  return items.length?`<button type="button" class="linkbtn fit-pending" data-act="planner-link" data-pv="${items[0][1]}">${ic('warn')} Por revisar en el Planner: ${items.map(x=>x[0]).join(', ')}</button>`:'';
}
/** Un solo archivo vinculado para la estrategia y el reparto de avisos elegidos. */
function openFitMenu(regenerate=false,mode=defaultRaceMode()) {
  let files=null,pending='';
  try {
    raceSnapshot=prepareRacePair(mode,regenerate);
    if(!raceSnapshot.route)prepareStudioTransfer();
    files=raceSnapshot.files;pending=fitPendingHtml(raceSnapshot);
  } catch(e) { raceSnapshot=null;pending=`<p class="hint">Este FIT no se puede vincular a Race Display: ${esc(e.message)}</p>`; }
  dialog.innerHTML=`<div class="dlg fit-dlg" data-fit-planner><h3>Trayecto FIT <button class="linkbtn" data-act="close" aria-label="Cerrar">${ic('close')}</button></h3>
    <label class="fit-name">Nombre en el ciclocomputador<input id="expname" maxlength="40" value="${esc(S.exp.name || S.name.slice(0,15))}"></label>
    ${fitVpHtml()}${fitAlertsHtml()}
    ${raceSnapshot?.displayData?.edge63?`<p class="hint race-info">${edgeOwnerText(raceSnapshot)}</p>`:''}
    <p data-rd-storage class="warn" role="status" hidden></p>
    <p class="hint race-update" role="status" hidden>El plan ha cambiado. Vuelve a enviarlo a Race Display o vuelve a copiar los dos códigos después de descargar.</p>
    <button class="btn primary block" data-act="${raceSnapshot?'race-fit':'fit'}">${ic('downloadmenu')} Descargar FIT</button>
    ${files?`<button class="btn block" data-act="race-share">${ic('sharemenu')} Compartir FIT</button>`:''}
    <details class="race-install tv-ui" data-gpx ${isOpen('fit-gpx')?'open':''} data-sec="fit-gpx"><summary><b>Archivo GPX y puntos del track</b>${ic('chevronright')}</summary><div class="race-guide-body">
      ${raceSnapshot?.displayData?.edge63?.fitAlerts===false?'<button class="btn block" data-act="fit">FIT completo sin Race Display</button>':''}
      <p class="hint">Para Wahoo, Karoo, iGPSPORT y otros, o para otra aplicación.</p>
      <label class="check"><input type="checkbox" data-exp="times" ${S.exp.times ? 'checked' : ''}><span>Incluir horas de paso en el GPX (<span data-gpx-reference>${referenceLabel(S.exp.reference||(S.tlSlow?'slow':'central'))}</span>)</span></label>
      ${simpHtml()}
      <button class="btn block" data-act="gpx">Descargar .gpx</button></div></details>
    ${pending}${fitInstructions()}<button class="btn block ghost" data-act="llevar">Volver a compartir</button></div>`;
  if(!dialog.open)dialog.showModal();
  refreshRaceStatus();dialog.scrollTop=0;
  const notice=dialog.querySelector('[data-rd-storage]');
  if(notice&&raceWriteError){notice.hidden=false;notice.textContent=raceWriteError;}
}
/** Lo que se descarga es siempre el Planner actual. Si cambió, los códigos anteriores dejan de valer. */
async function sendPlannerFit(share) {
  let fit,files;
  try {
    refreshRaceStatus();
    if(dialog.querySelector('.race-update').dataset.stale){
      raceSnapshot=prepareRacePair(plannerRaceMode(),true);
      raceSnapshot.recopy=true;
      prepareStudioTransfer();refreshRaceStatus();
    }
    ({fit,files}=raceSnapshot);
    if(fitMode()==='off'){fit=exportFIT(raceMode(raceSnapshot.plan),raceSnapshot.plan.id,false,raceSnapshot.displayData.edge63,raceSnapshot.plan);files=fitForSharing(fit);}
  } catch(e) { return toast(`No se ha podido crear el .fit: ${e.message}`,true); }
  await transferRaceFit(raceSnapshot,share&&files,fit,files);
}
function refreshRaceStatus() {
  if (!dialog.open) return;
  const vp = dialog.querySelector('[data-fit-vp]');
  if(vp)vp.checked=fitMode()!=='off';
  const alert=dialog.querySelector('.race-update');
  if(!alert||!raceSnapshot)return;
  const {plan,timeline}=raceSnapshot, mode=raceMode(plan);
  let same=false;
  try {
    const current=requireTimeline(mode);
    const sameRoute=current===timeline || raceForMode(mode,current).code===plan.code;
    same=plannerRaceMode()===mode && sameRoute && raceSnapshot.fit.stamp===fitStamp(mode,raceSnapshot.displayData.edge63?.fitAlerts===false) && JSON.stringify(currentDisplayData(plan))===JSON.stringify(raceSnapshot.displayData) && sameStrategyReview(currentRaceReview(),raceSnapshot.strategyReview);
    if (same) raceSnapshot.timeline = current;
  } catch { same = false; }
  alert.dataset.stale=same?'':'1';
  // Tras renovar desde Trayecto FIT, el recordatorio de los códigos sigue hasta que se abren.
  alert.hidden=same&&!(raceSnapshot.recopy&&dialog.querySelector('[data-fit-planner]'));
}
function raceReplayGuide(plan, expanded) {
  const times=[10,30,60,120].map(rate=>{
    const secs=Math.max(1,Math.round(plan.total/rate));
    const duration=secs>=3600?raceClock(secs):secs>=60?Math.floor(secs/60)+' min '+secs%60+' s':secs+' s';
    return `<div><dt>${rate}×</dt><dd>${duration}</dd></div>`;
  }).join('');
  return `<details class="race-install race-replay" ${expanded?'open':''}>
    <summary><b>Probar en el Garmin</b>${ic('chevronright')}</summary>
    <div class="race-guide-body">
      <p><b>Garmin · Race Display</b><br>Prueba el plan ${esc('TV'+plan.id)} en el Garmin sin ir a la salida ni activar la navegación.</p>
      <ol class="race-guide-steps">
        <li>Si has vinculado el Garmin, descarga primero el plan en modo Real y comprueba su identificador. En modo manual, copia el TV1 y el TD de la misma preparación.</li>
        <li>En el móvil abre <b>Connect IQ → TactikVelo Race Display → Configuración</b>. En <b>Modo de uso</b> elige <b>Simulación · Mi plan</b>.</li>
        <li>En <b>Escenario de prueba</b> elige En tiempo, Adelantado o Retrasado. Para empezar, selecciona <b>En tiempo</b> y <b>60×</b> en Velocidad de simulación. Guarda y sincroniza.</li>
        <li>Abre el campo en el Garmin con el cronómetro a cero. <b>No pulses START.</b> Busca <b>SIM 60X</b>. Los vatios son simulados y la NP de tramo empieza con 30 segundos simulados de potencia.</li>
      </ol>
      <b>Duración aproximada en «En tiempo»</b>
      <dl class="race-replay-times">${times}</dl>
      <p class="race-return">Antes de salir, vuelve a <b>Real · GPS</b> en Connect IQ, guarda y sincroniza.</p>
      <details class="race-guide-part"><summary>¿Solo ves las dos casillas de códigos?</summary>
        <p>Cierra Connect IQ por completo y vuelve a abrirla. Si faltan los selectores, comprueba la versión de Race Display y sincroniza el Garmin.</p>
      </details>
      <p>Para practicar sin usar tus códigos elige <b>${edgeDemoLabel()}</b>.</p>
    </div>
  </details>`;
}
// La vista de salida usa los dos códigos que se ofrecen en este panel.
// Si cambia el perfil durante la carga de las fuentes, descarta el dibujo anterior.
async function renderRaceStart() {
  const image=dialog.querySelector('#rd-start-image');if(!image||!raceSnapshot)return;
  void renderInstallPreview();
  const {plan,transfer}=raceSnapshot;
  const caption=dialog.querySelector('#rd-start-caption');
  const current=()=>image.isConnected&&dialog.open&&raceSnapshot?.transfer===transfer;
  const cards=[...dialog.querySelectorAll('[data-studio-canvas]')];
  if(!transfer.code){
    image.replaceChildren();caption.textContent='Corrige la configuración para ver la pantalla.';
    cards.forEach(card=>card.textContent='Configuración no disponible');studioEditorPreview();return;
  }
  caption.textContent='Cargando vista previa…';
  image.replaceChildren();
  cards.forEach(card=>card.textContent='Preparando vista…');studioEditorPreview();
  try{
    const {createEdge850}=await import('./lib/edge850-v50.js');
    if(!current())return;
    const canvas=document.createElement('canvas');
    const edge=await createEdge850(canvas,{planCode:plan.code,displayCode:transfer.code});
    if(!current())return;
    edge.render(0,{start:true,status:'VISTA PREVIA'});
    image.replaceChildren(canvas);
    caption.textContent=(edge.dark?'Oscuro':'Claro')+' · '+(transfer.decoded.profile.length?'Perfil visible':'Sin perfil');
    if(!cards.length)return;
    const options={planCode:plan.code,displayCode:transfer.code,route:raceSnapshot.route,navigation:raceSnapshot.fit?.navigation,scenario:1};
    const firstClimb=(raceSnapshot.displayData?.climbRanges||transfer.decoded.view?.climbs||[])[0];
    await Promise.all(cards.map(async card=>{
      const layout=card.dataset.studioCanvas, preview=document.createElement('canvas');
      const sim=await createEdge850(preview,options);if(!current())return;
      if(layout==='map'&&!sim.hasMap){card.textContent='Mapa sin trazado disponible';if(studioView===layout)studioEditorPreview();return;}
      const mid=Math.max(1,Math.floor(sim.duration/4));
      const first=layout==='climb'&&firstClimb?sim.arrivalAt((firstClimb.start+firstClimb.end)/2):mid;
      // Evitar una parada, llegada o aviso que sustituya temporalmente la banda.
      const candidates=[first,mid,Math.max(1,Math.floor(sim.duration/8)),Math.max(1,Math.floor(sim.duration/2)),1];
      let state;
      for(const second of candidates){
        state=sim.render(second,{layout,map:layout==='map'||layout==='split'});
        if(!state.stopped&&!state.finished&&(layout!=='map'||state.editableSlots?.length===3))break;
      }
      preview.editableSlots=state.editableSlots||[];
      card.replaceChildren(preview);
      if(studioView===layout)studioEditorPreview();
    }));
  }catch{
    if(current()){
      caption.textContent='Vista previa no disponible. Puedes seguir copiando los códigos.';
      cards.forEach(card=>{if(!card.querySelector('canvas'))card.textContent='Vista previa no disponible';});
      studioEditorPreview();
    }
  }
}
function openRace(mode = defaultRaceMode(), regenerate=false, replay=false, originOverride=null, initialStep=null) {
  const fromGuide = Boolean(dialog.querySelector('.rd-guide, .race-dlg[data-origin="guide"]'));
  const fromHub = Boolean(dialog.querySelector('.race-actions, .race-dlg[data-origin="hub"]'));
  const origin = originOverride || (dialog.querySelector('.race-dlg[data-origin="hub-list"]')?'hub-list':fromGuide?'guide':fromHub?'hub':'share');
  const fromList=origin==='hub-list';
  const back = `<button class="btn block ghost" data-act="race-back">${fromList?'Volver a mis planes':fromGuide?'Volver a la prueba':fromHub?'Volver a Race Display':'Volver a compartir'}</button>`;
  const old = dialog.querySelector('.race-dlg');
  const previous = old && raceSnapshot?.plan.distance === Math.round(S.track.distance)
    ? { pos: old.querySelector('#race-pos')?.value, delay: old.querySelector('#race-delay')?.value } : null;
  const replayOpen=replay || old?.querySelector('.race-replay')?.open;
  const previousStep=Number(old?.dataset.studioStepCurrent)||((origin==='hub-list'||origin==='guide')?3:1);
  const visited=old?.dataset.studioVisited==='true';
  const previewOpen=old?.querySelector('.race-preview-panel')?.open;
  const moreOpen=old?.querySelector('.studio-more')?.open;
  const guideOpen = old?.querySelector('.race-install-help')?.open;
  const compatibilityOpen = old?.querySelector('.garmin-field .race-install:not(.race-install-help)')?.open;
  raceSnapshot=null;
  try {
    prepareRaceScreen(mode,regenerate);
    const {plan}=raceSnapshot;
    const storeUrl=storeListing(GARMIN_STORE_ID);
    const position=Number(previous?.pos ?? Math.round(plan.distance/2));
    const delta=Number(previous?.delay ?? -42);
    if(!old)studioView=primaryStudioView();
    dialog.innerHTML=`<div class="dlg race-dlg" data-origin="${origin}"><h3><button class="linkbtn rd-back" data-act="race-back" aria-label="Volver">←</button><span>Preparar el Garmin</span><button class="linkbtn" data-act="close" aria-label="Cerrar">${ic('close')}</button></h3>
      <div class="rd-plan-head">
        <div><b class="race-route-name">${esc(raceSnapshot.route?.name||S.name)}</b><p class="race-summary">${esc('TV'+plan.id)} · ${raceClock(plan.total)} · ${km(plan.distance)} km</p></div>
      </div>
      <div class="race-update warn" role="status" hidden>Hay cambios en Planner. Se conservan los códigos y el FIT anteriores.<button type="button" class="btn block" data-act="rd-compare">Comparar cambios</button></div>
      <p class="warn race-info" role="status" data-rd-storage hidden></p>
      ${studioStepperHtml()}
      ${studioCompareHtml()}
      ${displayStudioHtml()}
      <section class="rd-wizard-panel" data-studio-step="3" hidden><h4>Plan y pantalla</h4><div class="rd-prep-grid">
        <div class="rd-prep-codes">
          <p class="hint race-info" id="studio-send-summary"></p>
          ${edgeSelector()}
          <p class="hint race-info" role="status" data-edge-status hidden></p>
          <div class="tv-ui" data-edge-sync></div>
          <div id="edge-transfer">${edgeReady(raceSnapshot)}</div>
          <details data-edge-manual open class="race-install"><summary><b>Códigos manuales</b>${ic('chevronright')}</summary>
          <p class="rd-destination">Connect IQ → TactikVelo Race Display → Configuración</p>
          <div class="race-code-tools">
            <div class="rd-code-head"><span class="rd-section">Casilla 1 · Plan</span><b>TV1</b></div>
             <button class="btn primary block" data-act="race-copy">${ic('clip')} Copiar plan TV1</button>
            <p id="race-copy-status" role="status" class="hint race-info" hidden></p>
            <details class="race-code-manual"><summary>Ver código TV1</summary><label class="race-guide-code">Código del plan TV1<textarea id="race-code-text" rows="3" readonly>${esc(plan.code)}</textarea></label></details>
          </div>
          <div class="race-code-tools">
            <div class="rd-code-head"><span class="rd-section">Casilla 2 · Pantalla</span><b id="rd-format">${raceSnapshot.transfer?.code?.slice(0,3)||'—'}</b></div>
            <div id="studio-transfer">${studioCodeHtml()}</div>
          </div>
          <div class="rd-sync-row"><p class="hint race-info">Guarda y sincroniza en Connect IQ.</p><button class="linkbtn" data-act="rd-check">${ic('check')} Comprobar el Edge</button></div>
          <button class="btn block" data-act="rd-share-codes" ${raceSnapshot.transfer?.code?'':'disabled'}>${ic('share')} Compartir códigos</button>
          <p class="hint race-info">El plan incluye la ubicación aproximada de salida. Para usar estos códigos deja vacía la clave de vínculo.</p>
          <div id="rd-share-manual" hidden>
            <label>Selecciona y copia el mensaje para compartirlo.<textarea rows="5" readonly></textarea></label>
          </div>
          </details>
          ${raceShareDetailsHtml(raceSnapshot)}
        </div>
        <div class="rd-prep-screen">
          <div class="rd-start-view"><div id="rd-start-image"></div>
            <div><span class="rd-section">Vista de salida</span><b>Edge 850</b>
              <p class="hint race-info" id="rd-start-caption" role="status">Cargando vista previa…</p>
              <button class="btn block rd-web" data-act="race-sim">${ic('play')} Simular en la web</button>
            </div>
          </div>
          <button class="btn block" data-act="rd-pin">Fijar para la carrera</button>
          <div class="studio-review"><b id="studio-final-summary"></b><p><small id="studio-main-label"></small><span id="studio-main-summary"></span></p><p hidden><small>Subida</small><span id="studio-partial-summary"></span></p><p><small>Banda del mapa</small><span id="studio-map-summary"></span></p><p hidden><small>Mapa + XCM · ½ pantalla</small><span id="studio-split-summary"></span></p></div>
        </div>
      </div><button type="button" class="btn block" data-act="studio-step" data-step="2">Editar pantalla</button></section>
      ${navigationGuide(raceSnapshot.fit)}
      <details class="race-install race-preview-panel"><summary><b>Comparar posición y desfase manualmente</b>${ic('chevronright')}</summary>
        <div id="race-preview">${racePreviewHtml(plan,position,delta)}</div>
        <label class="race-range">Simular posición <input id="race-pos" type="range" min="0" max="${plan.distance}" value="${position}"></label>
        <label class="race-range">Simular desfase <output id="race-delta-value">${raceDeltaLabel(delta).value}</output><input id="race-delay" type="range" min="-300" max="300" value="${delta}"></label>
        <p class="hint race-info">Comparación manual sin sensores. Para ver los vatios simulados y la NP, pulsa «Simular en la web». Error estimado del horario en marcha de hasta ${plan.maxError} s. El GPS y la detección de paradas pueden aumentar la diferencia.</p>
      </details>
      ${raceReplayGuide(plan,replayOpen)}
      ${raceInstallGuide(plan,storeUrl)}${fromList?`<button class="btn block" data-act="hub-race-options">Más opciones de la ruta</button>`:''}</div>`;
    dialog.querySelector('.race-dlg').dataset.studioVisited=String(visited);
    dialog.querySelector('#studio-layout').value=primaryStudioView();
    dialog.querySelector('#studio-theme').value=displayPrefs.theme;
    studioUpdateSelections();
    studioSetStep(initialStep||previousStep,{scroll:false,focus:false});
    if (previewOpen) dialog.querySelector('.race-preview-panel').open=true;
    if (moreOpen) dialog.querySelector('.studio-more').open=true;
    if (guideOpen) dialog.querySelector('.race-install-help').open=true;
    if (compatibilityOpen) dialog.querySelector('.garmin-field .race-install:not(.race-install-help)').open=true;
    const pin=dialog.querySelector('[data-act="rd-pin"]');
    if(pin&&!S.raceReadError&&store.get(RD_PIN,null)===S.id){pin.textContent='Estrategia fijada';pin.disabled=true;}
    const storage=dialog.querySelector('[data-rd-storage]');
    if(storage&&raceWriteError){storage.hidden=false;storage.textContent=raceWriteError;}
  }catch(e){dialog.innerHTML=`<div class="dlg race-dlg" data-origin="${origin}"><h3>Race Display <button class="linkbtn" data-act="close" aria-label="Cerrar">${ic('close')}</button></h3><p class="warn">${esc(e.message)}</p>${back}</div>`;}
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;
  refreshRaceStatus();
  void renderRaceStart();
  if(replay)dialog.querySelector('.race-replay > summary')?.focus({preventScroll:true});
}
async function copyRacePlan() {
  return copyRaceField('#race-code-text','#race-copy-status','Código del plan TV1');
}
// El portapapeles contiene un solo código. Al copiar el siguiente, retira la indicación anterior.
let raceCopyRequest=0;
async function copyRaceField(inputId,statusId,label) {
  const field=dialog.querySelector(inputId), status=dialog.querySelector(statusId);
  if(!raceSnapshot||!field||!status)return;
  const request=++raceCopyRequest;
  const active=()=>dialog.open&&status.isConnected&&request===raceCopyRequest;
  dialog.querySelectorAll('#race-copy-status,#studio-code-status').forEach(p=>p.hidden=true);
  try {
    await navigator.clipboard.writeText(field.value);
    if (!active()) return;
    status.hidden=false; status.textContent=`${field.value.slice(0,3)} copiado. Pégalo en «${label}».`;
  } catch {
    if (!active()) return;
    field.closest('details').open=true;
    status.hidden=false; status.textContent=`Copia el texto seleccionado y pégalo en «${label}».`;
    field.focus(); field.select();
  }
}
let raceShareRequest=0;
async function shareRaceCodes(){
  const box=dialog.querySelector('#rd-share-manual'), snap=raceSnapshot;
  if(!box||!snap?.transfer?.code)return;
  const field=box.querySelector('textarea');
  const request=++raceShareRequest;
  const {plan,transfer}=snap;
  const active=()=>dialog.open&&box.isConnected&&raceSnapshot===snap&&snap.transfer===transfer&&request===raceShareRequest;
  const title='TactikVelo · '+(snap.route?.name||S.name)+' · TV'+plan.id;
  const text=[title,'Race Display v'+(transfer.decoded?.split71?71:66)+' · '+edgeOwnerText(snap),'Connect IQ → TactikVelo Race Display → Configuración',
    '1. Código del plan TV1',plan.code,
    '2. Configuración TD1 / TD2 / TD3',transfer.code,
    'Pega cada código en su casilla, guarda y sincroniza.'].join('\n\n');
  box.hidden=true;
  field.value='';
  if(typeof navigator.share==='function'){
    try{
      await navigator.share({title,text});
      if(snap.analytics)void keepAnalyticsPlan(raceMode(plan),'race',plan.id,snap.analytics);
      return;
    }catch(error){
      if(error.name==='AbortError')return;
    }
  }
  // Sin compartir nativo, deja el mensaje listo sin sustituir el portapapeles.
  if(!active())return;
  field.value=text;box.hidden=false;field.focus();field.select();
}
function updateRacePreview() {
  if(!raceSnapshot)return;
  const d=+document.getElementById('race-pos').value, delta=+document.getElementById('race-delay').value;
  document.getElementById('race-preview').innerHTML=racePreviewHtml(raceSnapshot.plan,d,delta);
  document.getElementById('race-delta-value').textContent=raceDeltaLabel(delta).value;
}
/** Texto bajo «Descargar .FIT»: cuántos avisos lleva el archivo, por tipo, con lo mismo que `exportFIT`. */
function fitNote() {
  let wps;
  try { wps = exportData().wps; } catch { return 'Incluye puntos de trayecto para avisos en los modelos compatibles.'; }
  if (!wps.length) return 'Sin avisos: marca arriba qué quieres que te avise el ciclocomputador.';
  const by = { comida: 0, agua: 0, subidas: 0, muros: 0, giros: 0, tuyos: 0 };
  const {cps, omitted:cut} = plannerCoursePoints(wps, S.track.distance);
  for (const w of cps) by[({food:'comida', water:'agua', danger:'muros', generic:'tuyos', left:'giros', right:'giros', straight:'giros'})[w.type] || 'subidas']++;
  const n = cps.length;
  const det = Object.entries(by).filter(([, v]) => v).map(([k, v]) => `${v} ${k}`).join(', ');
  return `Lleva ${n} aviso${n === 1 ? '' : 's'} para Próximos puntos en modelos compatibles: ${det}.${cut ? ` El FIT incluye hasta ${MAX_COURSE_POINTS}: quedan fuera ${cut}, los menos importantes.` : ''}`;
}
/** Fuentes en las que rellenas según el plan: las que caen a ≤300 m de un relleno o de la recogida de un bidón. [{ f, ms }] */
function usedFountains() {
  if (officialOnly()) return [];
  if (!S.feeding || !S.track || !S.tl) return [];
  const list = fountains();
  if (!list.length) return [];
  const used = new Map();
  for (const r of [...refillsNow(), ...picksNow()]) {
    if (!Number.isFinite(r.d)) continue;
    const f = list.filter((x) => Math.abs(x.d - r.d) <= 300).sort((x, y) => Math.abs(x.d - r.d) - Math.abs(y.d - r.d))[0];
    if (f && !used.has(f)) used.set(f, r.ms ?? null);
  }
  return [...used].map(([f, ms]) => ({ f, ms })).sort((x, y) => x.f.d - y.f.d);
}
function download(name, text) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'application/gpx+xml' }));
  a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
/** Resumen de la salida para el grupo de WhatsApp. */
const sharedReferenceSuffix = () => S.exp.reference ? ' · ' + referenceLabel(S.exp.reference) : '';
function briefText() {
  // Mantener los avisos conservadores de Planner al cambiar la hora compartida.
  const risk = riskList().find((r) => r.level === 'bad');
  return withSharePlan(() => briefForTimeline(risk));
}
function briefForTimeline(rk) {
  const a = (S.along || []).filter((w) => w.wind !== undefined), end = S.start + S.tl.total, off = S.range ? S.range[0] : 0;
  let wind = null, temp = null, rain = null;
  if (a.length) {
    const kmh = a.reduce((x, w) => x + w.wind, 0) / a.length, sx = a.reduce((x, w) => x + Math.sin(((w.windFrom ?? 0) * Math.PI) / 180) * w.wind, 0), cx = a.reduce((x, w) => x + Math.cos(((w.windFrom ?? 0) * Math.PI) / 180) * w.wind, 0);
    wind = { dir: Number.isFinite(a[0].windFrom) ? compass(((Math.atan2(sx, cx) * 180) / Math.PI + 360) % 360) : '', kmh, head: headShare() };
    const t = a.map((w) => w.temp).filter(Number.isFinite); if (t.length) temp = { min: Math.min(...t), max: Math.max(...t) };
    const probs=a.map(w=>w.rainProb).filter(Number.isFinite);
    rain=probs.length?Math.max(...probs):null;
  }
  const ports = S.climbs.filter((c) => catOf(c)), best = ports.reduce((b, c) => (!b || c.gain > b.gain ? c : b), null);
  const water = S.feeding ? [...refillsNow().map((r) => r.d), ...stationRefills().map((x) => x.d), ...usedFountains().map((u) => u.f.d)] : [];
  const stops = stations().filter((x) => x.stop > 0).map((x) => ({ name: x.name, km: (x.d + off) / 1000 }));
  return R.groupBrief({ name: S.name, day: dayShort(S.start), start: hm(S.start), end: hm(end) + sharedReferenceSuffix(), km: S.track.distance / 1000, gain: S.track.gain, wind, temp, rain,
    ports: ports.length ? { n: ports.length, best: best ? { name: climbName(best) || '', km: (best.start + off) / 1000, len: best.length / 1000, avg: best.avg } : null } : null,
    water: water.map((d) => (d + off) / 1000), stops, risk: rk ? rk.text : null });
}
async function copyBrief(report) {
  let text;
  try { text = briefText(); } catch (e) { report(e.message, true); return; }
  try { await navigator.clipboard.writeText(text); report('Resumen copiado'); return; } catch { /* sigue con el respaldo */ }
  try { const ta = document.createElement('textarea'); ta.value = text; ta.style.cssText = 'position:fixed;opacity:0'; dialog.appendChild(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); if (ok) { report('Resumen copiado'); return; } } catch { /* nada */ }
  window.prompt('Copia el resumen', text);
}
function weatherShareLine(rows){
  const valid=(rows||[]).filter(w=>!w.outsideForecast);
  if(!valid.length)return '';
  const {air,feels,wind,gust}=R.weatherStats(valid);
  const rain=R.weatherNumber(Math.max(...valid.map(w=>w.rainProb).filter(Number.isFinite)));
  const values=[['Aire',air,'°C'],['Sensación mín.',feels,'°C'],['Viento máx.',wind,'km/h'],['Rachas',gust,'km/h'],['Lluvia',rain,'%']];
  const line=values.filter(([,v])=>v!=='—').map(([label,v,u])=>label+' '+v+' '+u);
  const head=valid.every(w=>Number.isFinite(w.windFrom)&&w.rel)?Math.round(headShare(rows)*100):0;
  if(head)line.push(head+' % de cara');
  if(S.wxStale)line.push('Previsión guardada');
  if(valid.length<rows.length||valid.some(w=>![w.temp,w.feels,w.wind,w.gust,w.rainProb].every(Number.isFinite)))line.push('Datos parciales');
  return line.join(' · ');
}
function shareText() { return withSharePlan(shareTextForTimeline); }
function shareTextForTimeline() {
  const t = S.track, end = S.start + S.tl.total;
  const lines = [`${S.name}`, `${dayName(S.start)} ${new Date(S.start).toLocaleDateString('es-ES')} · salida ${hm(S.start)}, llegada ${hm(end)}${sharedReferenceSuffix()}`,
    `${km(t.distance)} km · ${int(t.gain)} m+ · ${paceText()}`];
  const h = hardest();
  if (h) lines.push(`Subida más dura: ${km(h.length)} km al ${pct(h.avg)} (km ${km(h.start)})`);
  const weather=weatherShareLine(S.along);
  if(weather)lines.push(weather);
  return lines.join('\n');
}

// ---------- Después de la salida: comparar y calibrar ----------
/** El mismo criterio para explicar y guardar: ninguna actividad se acepta por error. */
function timeRegistration(X) {
  if (!X) return { reason:'Sube primero una actividad FIT o GPX con horas.' };
  if (!X.calibrationPlan || !X.calibrationReport) return {reason:'Falta una referencia de la actividad.'};
  const review=calibrationReview(X.calibrationReport,X.calibrationPlan,{comparable:X.comparable,group:X.group});
  const sample=review.sample;
  if (!sample) return {reason:review.reason};
  const saved=timeRows().some(r=>r.id===sample.id&&(r.key===sample.key||r.reportId===sample.reportId&&sample.reportId!=null));
  return {sample,saved};
}
function registerTimeActivity() {
  const state=timeRegistration(S.cmp);
  if (!state.sample) { toast(state.reason,true); return false; }
  if (state.saved) { toast('Esta actividad ya está registrada'); return false; }
  if (!store.set(K_TIME_CAL,[...timeRows(),state.sample].slice(-100))) {toast('No se pudo guardar la actividad',true);return false;}
  retime(); update(); toast('Actividad registrada para calibrar tiempo'); return true;
}
/** Antes de importar, identifica la revisión confirmada aunque el tiempo haya cambiado. */
function comparisonLabel(p=null){
  const r=S.strategyRevision;
  const start=p?.start??r?.analyticsStart??S.start, mode=p?.mode??r?.analyticsMode??plannerMode();
  const total=p?.total??r?.analyticsTotal??plannerTimeline()?.total;
  return {name:p?.name||S.name,details:[strategyName(),dayShort(start)+' '+hm(start),referenceLabel(mode),analyticsClock(total)].join(' · '),
    frozen:p?p.source!=='reconstruido':!!r?.analyticsId};
}
/** La actividad subida frente al plan. */
function rideView() {
  const X=S.cmp;if(!X)return null;
  const c=X.calibrationReport,g=timeRegistration(X),diff=c.moving-c.reference;
  const seconds=Math.round(Math.abs(diff)/1000);
  return {name:X.name,day:dayShort(c.at),km:km(c.distance),reference:comparisonLabel(X.calibrationPlan),plan:analyticsClock(c.reference),real:analyticsClock(c.moving),delta:analyticsDelta(diff),diffMin:Math.sign(diff)*seconds/60,diffText:seconds<60?seconds+' s':analyticsClock(Math.abs(diff)),stopped:dur(c.stopped),unknown:dur(c.unknown),warn:c.warn,
    comparable:X.comparable,group:X.group,saved:!!g.saved,ready:!!g.sample&&!g.saved,reason:g.reason||'',count:R.timeCalibration(timeRows(),X.baselinePace).n,rebuilt:X.calibrationPlan.source==='reconstruido'};
}
async function readRide(file) {
  if(S.stage!=='plan'||!S.track) return;
  const track=S.track, routeId=S.id, revision=S.strategyRevision;
  const changed=()=>S.track!==track||S.id!==routeId||S.stage!=='plan'||S.strategyRevision!==revision;
  try {
    const isFit = /\.fit$/i.test(file.name);
    const ride = isFit ? R.parseRideFIT(await file.arrayBuffer()) : R.parseRideGPX(await file.text());
    if(changed())return toast('La ruta ha cambiado. Vuelve a seleccionar la actividad.',true);
    if (ride.length < 10) throw new Error(isFit ? 'el archivo no trae puntos con posición y hora' : 'el archivo no trae horas: es una ruta, no una actividad grabada');
    // La hora real de salida no elige el motor ni sustituye la estrategia.
    // Una ruta antigua o una copia perdida se identifican como reconstruidas.
    const original=await routeDB.confirmedPlan(revision?.analyticsId,routeId);
    if(changed())return toast('La ruta ha cambiado. Vuelve a seleccionar la actividad.',true);
    const calibrationPlan=original||analyticsPlan(plannerMode(),'reconstruido');
    const name=file.name.replace(/\.(fit|gpx)$/i,'');
    const calibrationReport=analyzeRide(calibrationPlan,ride,{name,replayMtb:true});
    const c=calibrationReport.c,head=calibrationPlan.head;
    S.cmp={c,calibrationPlan,calibrationReport,head,baselinePace:planCopy(calibrationPlan.pace),comparable:false,name,group:false};
    const row = { id: S.id, name: S.name, at: c.t0, moving: c.realMoving, coverage: c.coverage };
    if (Number.isFinite(row.at) && Number.isFinite(row.moving) && row.moving >= 0 && c.coverage >= .8 && c.offFrac <= .3) {
      store.set(K_ANALYTICS, [row, ...hubAnalytics().filter(a => a.id !== row.id || a.at !== row.at)].sort((a,b) => b.at-a.at).slice(0,12));
    }
    goTo('sec-compare');
    if(analyticsUi)analyticsUi.saveComparison(calibrationPlan,calibrationReport).catch(()=>toast('La comparación está disponible, pero no se pudo guardar en Analytics.',true));

  } catch (e) { toast(`No se ha podido comparar: ${e.message}`, true); }
}
// ---------- Chuletas (imágenes estrechas para llevar) ----------
const CHU = { chuleta: { blob: null, url: '' }, tubo: { blob: null, url: '' } };
const SHEETS = {
  chuleta: { title: 'Chuleta', file: 'chuleta', alt: 'Chuleta de la ruta: puertos, comida y agua', build: () => buildCheatSheet(chuletaData()),
    hint: 'Para llevarla en el móvil, pegada al cuadro o impresa: puertos con su hora de paso y todo lo de comer y beber por kilómetro. Solo salen los puntos de agua que has marcado.' },
  tubo: { title: 'Chuleta de tubo', file: 'tubo', alt: 'Perfil de la ruta en color con horas, altitud, puertos, muros, comida y agua. Debajo, comida y bebida por kilómetro.', build: (data) => buildTubeSheet(data),
    hint: 'Perfil de la ruta y tomas por kilómetro. El PDF para el cuadro conserva las tiras de 35 mm.' },
};
/** Texto corto de lo que se toma en una toma: «Gel + 2× Barrita» (sin cantidades entre paréntesis del nombre). */
const tomaText = (f) => f.items.map((it) => `${it.n > 1 ? `${it.n}× ` : ''}${String(it.food?.name || '?').replace(/\s*\(\d+\)\s*$/, '')}`).join(' + ');
const WA={cards:[],token:0};
function whatsappSnapshot() {
  const verdict = verdictData();
  return withSharePlan(() => whatsappForTimeline(verdict));
}
function whatsappForTimeline(v) {
  const P=S.track.points, range=S.timeRange;
  const final=R.finalWindLabel(S.exp.reference && S.wx && S.wxKey===wxKeyNow() ? R.finalWind(P,S.tl.t,S.samples,S.wx,S.start) : S.finalWind);
  const a=(S.along||[]).filter(w=>!w.outsideForecast && Number.isFinite(w.wind));
  const gust=a.map(w=>w.gust).filter(Number.isFinite);
  const weather=((S.exp.engine?S.along:S.alongSlow)||S.along||[]).filter(w=>!w.outsideForecast);
  const clothes=R.gearList({along:weather,climbs:S.climbs,points:P,t:planTime(),start:S.start,end:S.start+planTotal()}).filter(x=>['manguitos','chaleco','guantes','chubasquero','gafas'].includes(x.id)).map(x=>x.label);
  if(a.some(w=>w.wind>=30)&&!clothes.includes('Chaleco cortavientos'))clothes.push('Chaleco cortavientos');
  const fixed=stationRefills().map(x=>x.d);
  if(!officialOnly()&&S.feeding) fixed.push(...refillsNow().filter(r=>!r.smart).map(x=>x.d),...picksNow().map(x=>x.d));
  const stops=[...new Set(fixed.filter(d=>d>0&&d<S.track.distance))].sort((a,b)=>a-b).map(d=>`KM ${(d/1000).toLocaleString('es-ES',{maximumFractionDigits:3})} · ${stamp(S.start+R.timeAt(P,S.tl.t,d))}`);
  function stamp(at) {const ms=R.toMinute(at),day=new Date(ms).toLocaleDateString('es-ES',{day:'2-digit',month:'2-digit'});return ymd(ms)===ymd(S.start)?hm(ms):`${hm(ms)} ${day}`;}
  return {name:S.name,date:new Date(S.start).toLocaleDateString('es-ES'),distance:`${km(S.track.distance)} km // ${S.track.hasEle?'+'+int(S.track.gain)+' m':'desnivel sin datos'}`,departure:hm(S.start),
    arrival:S.exp.reference ? stamp(S.start+S.tl.total)+sharedReferenceSuffix() : `Rango ${stamp(Math.floor((S.start+(range?.fastTotalMs??S.tl.total))/60000)*60000)} – ${stamp(S.start+(range?.slowTotalMs??S.tl.total))}`,
    verdict:v?.label||'SIN VEREDICTO',verdictLevel:v?.level||'warn',
    wind:a.length?`Máx. ${int(Math.max(...a.map(w=>w.wind)))} km/h${gust.length?' · rachas '+int(Math.max(...gust))+' km/h':''}${S.wxStale?' · guardada':''}`:'Sin previsión disponible',
    final:final.label,finalLevel:final.level,clothes:clothes.join(' · ')||(weather.some(w=>Number.isFinite(w.temp))?'Sin ropa adicional identificada':'Sin previsión suficiente'),stops};
}
async function openWhatsappSummary() {
  if(!S.track||!S.tl)return;
  const token=++WA.token, head='<h3>RESUMEN PARA WHATSAPP <button class="linkbtn" data-act="close" aria-label="Cerrar">✕</button></h3>';
  WA.cards.forEach(x=>URL.revokeObjectURL(x.url)); WA.cards=[];
  dialog.innerHTML=`<div class="dlg" data-wa-token="${token}">${head}<p class="hint">Preparando el PNG…</p></div>`;
  if(!dialog.open)dialog.showModal();
  try {
    const snapshot=whatsappSnapshot(), size=18, n=Math.max(1,Math.ceil(snapshot.stops.length/size)), cards=[];
    const base=snapshot.name.replace(/[^\p{L}\p{N} _-]+/gu,'').trim().replace(/\s+/g,'-')||'ruta';
    for(let i=0;i<n;i++){
      const blob=await buildWhatsappCard({...snapshot,stops:snapshot.stops.slice(i*size,(i+1)*size),page:i+1,pageCount:n});
      cards.push({blob,url:URL.createObjectURL(blob),name:`resumen-${base}${n>1?'-'+(i+1):''}.png`});
    }
    if(!dialog.open||!dialog.querySelector(`[data-wa-token="${token}"]`)){cards.forEach(x=>URL.revokeObjectURL(x.url));return;}
    WA.cards=cards;
    dialog.innerHTML=`<div class="dlg cardlg" data-wa-token="${token}">${head}${cards.map((x,i)=>`<div class="cardprev"><img src="${x.url}" alt="Resumen de ruta para WhatsApp${n>1?' '+(i+1)+' de '+n:''}"></div><button class="btn block" data-act="wa-save" data-i="${i}">Descargar PNG ${n>1?'('+ (i+1) +'/'+n+')':''}</button>`).join('')}<button class="btn primary block" data-act="wa-share">Compartir resumen</button></div>`;
  } catch(e) {if(dialog.querySelector(`[data-wa-token="${token}"]`))dialog.innerHTML=`<div class="dlg">${head}<p class="warn">No se ha podido crear el PNG: ${esc(e.message)}</p></div>`;}
}
async function shareWhatsappSummary() {
  const cards=WA.cards, files=cards.map(x=>new File([x.blob],x.name,{type:'image/png'}));
  if(!files.length)return;
  try {if(navigator.canShare?.({files})){await navigator.share({files,title:'Resumen TactikVelo'});return;}}
  catch(e){if(e.name==='AbortError')return;}
  if(cards.length===1){saveBlob(cards[0].name,cards[0].blob);toast('PNG descargado para compartirlo en WhatsApp');}
  else toast('Descarga cada PNG y adjúntalos en WhatsApp');
}
function shareSheetData(build) {
  // La cesta siempre es la de Planner. Solo se reparte sobre el horario elegido, igual que en el FIT.
  const basket = S.feeding ? withPlan(feedingPlan) : [];
  return withSharePlan(() => build(S.feeding ? foodSchedule(S.tl,workConfig(),basket).tomas : []), true);
}
function chuletaData() { return shareSheetData(chuletaDataPlan); }
function sheetProfileData(tomas,water,picks,sips) {
  const puertos = R.climbFilter(S.climbs, 'medianas').map((c) => ({
    n: climbNo(c), name: climbName(c) || `Subida ${climbNo(c)}`, km0: c.start / 1000, km1: c.end / 1000, len: c.length, avg: c.avg, gain: c.gain, t0: at(c.start), t1: at(c.end), color: catColor(c),
    walls: S.walls.filter((w) => w.start < c.end && w.end > c.start).map((w) => `km ${km(w.start)} (${Math.round(w.avg * 100)} %)`) }));
  const marks={tomas:[],aguas:[...water,...picks,...sips].map(w=>w.d),muros:S.walls.map(w=>[w.start,w.end])};
  for(const f of tomas){
    if(f.items.some(it=>it.food?.kind==='bebida'))marks.aguas.push(f.d);
    if(!f.items.length||f.items.some(it=>it.food?.kind!=='bebida'))marks.tomas.push(f.d);
  }
  return {name:S.name,start:S.start,total:S.tl.total,track:S.track,tl:S.tl,puertos,marks};
}
function sheetDrinks(tomas){
  return S.feeding&&!officialOnly()?drinkRemindersFor(S.tl,{tomas}):[];
}
function chuletaDataPlan(tomas) {
  const P = S.track.points;
  const water=usedWaterNow(),picks=picksNow(),sips=sheetDrinks(tomas);
  const items = [];
  for (const f of tomas) items.push({ km: f.d, ms: S.start+f.ms, title: f.items.map((it) => `${it.n > 1 ? `${it.n}× ` : ''}${it.food?.name || '?'}`).join(' + ') || 'Comer', sub: `${int(f.grams)} g de hidratos` });
  for (const q of sips) items.push({km:q.d,ms:S.start+q.ms,title:q.label});
  for (const w of water) items.push({ km: w.d, ms: S.start + w.ms, title: w.src === 'parada' ? `${w.name}: rellenar agua` : (w.name === 'Rellenar bidones' ? w.name : `Rellenar: ${w.name}`), sub: officialOnly()?'avituallamiento oficial':`con ${refillName()}` });
  for (const x of picks) items.push({ km: x.d, ms: S.start + x.ms, title: `Coger bidón de ${x.ml} ml`, sub: x.name || 'por el camino' });
  if (S.feeding) {
    const dr = drinkObj();
    if (dr.runOut !== null) { const d = R.distAtTime(P, S.tl.t, dr.runOut), nx = (officialOnly()?[]:R.refillCandidates(fountains(), avoided)).find((f) => f.d > d); items.push({ km: d, ms: at(d), title: 'Aquí se te acaba el agua', sub: nx ? `la siguiente fuente: km ${km(nx.d)}` : officialOnly()?'revisa capacidad y paradas oficiales':'busca dónde rellenar' }); }
  }
  items.sort((a, b) => a.km - b.km);
  return { ...sheetProfileData(tomas,water,picks,sips), items,
    footer: `Planificada con TactikVelo${sharedReferenceSuffix()} · ${new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })}` };
}
function tuboData() { return shareSheetData(tuboDataPlan); }
function tuboDataPlan(meals) {
  const water = usedWaterNow();
  const tomas = meals.map((f) => ({ d: f.d, ms: f.ms, text: tomaText(f), grams: f.grams, ...(f.station !== undefined ? { station: f.station } : {}) }));
  const stops = stations().map((x) => ({ d: x.d, ms: x.ms, name: x.name, stop: x.stop, water: x.water }));
  const picks = picksNow().map((x) => ({ d: x.d, ms: x.ms, name: x.name, ml: x.ml }));
  const rows = R.tubeRows({ tomas, stops, water: water.map((w) => ({ ...w })), picks });
  const sips=sheetDrinks(meals);
  return { ...sheetProfileData(meals,water,picks,sips), name:S.name+sharedReferenceSuffix(), km:S.track.distance, rows, sips, water };
}
async function openSheet(kind) {
  const sh = SHEETS[kind], head = `<h3>${sh.title} <button class="linkbtn" data-act="close" aria-label="Cerrar">✕</button></h3>`;
  dialog.innerHTML = `<div class="dlg">${head}<p class="hint">Preparando la imagen…</p></div>`;
  if (!dialog.open) dialog.showModal();
  const pending=dialog.firstElementChild;
  try {
    const data = kind === 'tubo' ? tuboData() : null;
    const { blob } = await sh.build(data);
    if (!dialog.open||!pending.isConnected) return;
    const c = CHU[kind]; c.data = data;
    if (c.url) URL.revokeObjectURL(c.url);
    c.blob = blob; c.url = URL.createObjectURL(blob);
    dialog.innerHTML = `<div class="dlg cardlg">${head}
      <p class="hint">${sh.hint}</p>
      <div class="cardprev"><img src="${c.url}" alt="${sh.alt}"></div>
      <button class="btn primary block" data-act="chu-share" data-k="${kind}">Compartir</button>
      ${kind === 'tubo' ? `<label class="tube-size">Formato de impresión<select id="tubeheight"><option value="150">35 × 150 mm</option><option value="200" selected>35 × 200 mm</option></select></label><button class="btn block" data-act="tubo-pdf" ${data.rows.length ? '' : 'disabled'}>Descargar PDF a tamaño real</button><button class="btn block whatsapp-summary-btn" data-act="wa-summary">RESUMEN PARA WHATSAPP</button><p class="hint">Imprime al 100 %. Si no cabe, se divide en tiras numeradas. Comprueba la regla de 5 cm.</p>` : ''}
      <button class="btn block" data-act="chu-save" data-k="${kind}">Descargar la imagen</button></div>`;
  } catch (e) { if(dialog.open&&pending.isConnected)dialog.innerHTML = `<div class="dlg">${head}<p class="warn">No se ha podido crear la imagen (${esc(e.message)}).</p></div>`; }
}
const openChuleta = () => openSheet('chuleta'), openTubo = () => openSheet('tubo');
const chuName = (kind = 'chuleta') => `${SHEETS[kind].file}-${S.name.replace(/[^\p{L}\p{N} _-]+/gu, '').trim().replace(/\s+/g, '-') || 'ruta'}.png`;
async function shareChuleta(kind = 'chuleta') {
  const c = CHU[kind];
  if (!c?.blob) return;
  const files = [new File([c.blob], chuName(kind), { type: 'image/png' })];
  try {
    if (navigator.canShare?.({ files })) await navigator.share({ title: `${SHEETS[kind].title} · ${S.name}`, files });
    else { saveBlob(chuName(kind), c.blob); toast('Este navegador no comparte imágenes: la he descargado'); }
  } catch (err) { if (err.name !== 'AbortError') { saveBlob(chuName(kind), c.blob); toast('No se ha podido compartir: imagen descargada'); } }
}

// ---------- Enlace del plan ----------
/** Enlace que contiene la ruta entera y tus ajustes (en el sentido de la marcha; el tramo elegido va aparte). */
async function planLink() {
  if (typeof CompressionStream !== 'function') throw new Error('este navegador es demasiado antiguo para crear el enlace');
  // Comparte los puntos operativos, no la despensa ni el historial personal.
  const refills=officialOnly()?[]:withPlan(()=>refillsNow().map(r=>({d:Math.round(r.d),font:r.font||''})));
  if(S.wps.length>40||refills.length>40)throw Error('Demasiados puntos para un enlace; exporta el archivo');
  const plan = { name: S.name.slice(0,60), start:S.start,pace:S.pace,range:S.range,cnames:S.cnames,feeding:S.feeding,
    fuel:{officialOnly:officialOnly(),refills,drinkMode:'manual'},
    wps:S.wps.map(w=>({d:Math.round(w.d),type:w.type,name:confirmedTurn(w)?'Cruce o desvío':w.name,food:w.food||'no',water:w.water!==false,
      ...(w.food==='trae'?{bring:R.cleanBring(w.bring)}:{}),...(w.stop>0?{stop:w.stop}:{}),...(w.poi?{poi:w.poi}:{})})) };
  // Intenta conservar el máximo detalle dentro del límite del lector.
  // Si el trazado se acorta demasiado o desplaza un punto táctico, no crea
  // un enlace que parezca válido pero lleve a otro lugar.
  // La ventana puede volver al Planner mientras se comprime la ruta elegida.
  const {full:source,surfOffset,range,wps}=S;
  for(const max of [...new Set([5000,2000,1000,500,250].map(n=>Math.min(n,source.points.length)))]){
    try{
      const code=await R.encodePlan(plan,source.points,{max});
      const decoded=await R.decodePlan(code);
      const full=R.buildTrack(decoded.points.map(([lat,lon,ele])=>({lat,lon,ele}))),dist=source.distance;
      if(Math.abs(full.distance/dist-1)>.01)continue;
      const offset=surfOffset||0,to=decoded.range?.[0]||0;
      const anchors=[...(range||[]).map(d=>({original:d,shared:d*full.distance/dist})),
        ...wps.map((w,i)=>({original:w.d+offset,shared:decoded.wps[i]?.d+to})),
        ...refills.map((w,i)=>({original:w.d+offset,shared:decoded.fuel.refills[i]?.d+to}))];
      if(anchors.some(({original,shared})=>{
        if(!Number.isFinite(shared))return true;
        const a=R.pointAt(source.points,original),b=R.pointAt(full.points,shared);
        return R.haversine(a.lat,a.lon,b.lat,b.lon)>50;
      }))continue;
      return `${location.href.split('#')[0]}#p=${code}`;
    }catch(e){if(!/tamaño|grande|límite/i.test(e.message))throw e;}
  }
  throw Error('El trazado no cabe con precisión suficiente en el enlace; exporta el archivo en su lugar');
}
async function linkAction(share,report=toast) {
  try {
    const name=S.name;
    // Los enlaces v1 solo incluyen los ajustes. El horario del remitente es orientativo.
    const ref = S.exp.reference ? withSharePlan(() => `${referenceLabel(S.exp.reference)} · ${dur(S.tl.total)} · llegada ${hm(S.start + S.tl.total)}`) : '';
    const url = await planLink(), kb = (url.length / 1000).toFixed(1).replace('.', ',');
    const note = url.length > 2600 ? ` Es largo (${kb} KB): si WhatsApp lo corta, comparte mejor el .gpx.` : ` (${kb} KB)`;
    if (share && navigator.share) {
      const text = ref ? `${name}\n${ref}\nAl abrir el enlace se recalcula el horario.` : `Plan de ruta: ${name}`;
      try { await navigator.share({ title:name, text, url }); } catch (e) { if (e.name !== 'AbortError') throw e; }
    } else {
      await navigator.clipboard.writeText(ref?`${ref}\nAl abrir el enlace se recalcula el horario.\n${url}`:url);
      report(ref ? `Enlace copiado. El horario se recalcula al abrirlo.${note}` : `Enlace copiado.${note}`);
    }
  } catch (e) { report(`No se ha podido crear el enlace (${e.message})`, true); }
}
/** Al abrir la página con un enlace de plan (#p=…): se lee, se enseña lo que es y se pregunta antes de abrirlo. */
let SHARED = null;
async function sharedFromHash() {
  const m = /^#p=(.+)$/.exec(location.hash);
  if (!m) return;
  try {
    SHARED = { plan: await R.decodePlan(m[1]), code: m[1] };
  } catch (e) { history.replaceState(null, '', location.pathname + location.search); return toast(`No se ha podido abrir el enlace: ${e.message}`, true); }
  const pl = SHARED.plan;
  dialog.innerHTML = `<div class="dlg"><h3>Plan compartido <button class="linkbtn" data-act="close" aria-label="Cerrar">✕</button></h3>
    <p><b>${esc(pl.name)}</b></p>
    <p class="muted">${nf1.format(pl.km)} km · salida ${dayName(pl.start)} ${new Date(pl.start).toLocaleDateString('es-ES')} a las ${hm(pl.start)}${pl.wps.length ? ` · ${pl.wps.length} aviso${pl.wps.length > 1 ? 's' : ''}` : ''}</p>
    <p class="hint">Se abrirá como una ruta nueva; el trazado puede estar simplificado. Conserva los puntos fijados y las paradas, pero revisa tus ajustes personales y la previsión.</p>
    <div class="row"><button class="btn primary" data-act="shared-open">Abrir el plan</button><button class="btn" data-act="close">Ahora no</button></div></div>`;
  dialog.showModal();
}
function openShared() {
  if (!SHARED) return;
  const pl = SHARED.plan; let h = 0; for (const ch of SHARED.code) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  dialog.close(); SHARED = null; history.replaceState(null, '', location.pathname + location.search);
  openRoute(pl.name, pl.points, { id: `l-${h.toString(36)}`, start: pl.start, pace: pl.pace, range: pl.range, wps: pl.wps, cnames: pl.cnames, fuel:{...FUEL_DEF(),...pl.fuel}, feeding:pl.feeding, stage: 'setup' });
}

// ---------- Ficha para compartir ----------
const CARD = { blob: null, url: '' };
function cardForTimeline() {
  const t = S.track, end = S.start + S.tl.total;
  const lines = [
    `${dayName(S.start)} ${new Date(S.start).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })}. Salida a las ${hm(S.start)}, llegada hacia las ${hm(end)}${sharedReferenceSuffix()}.`,
    `${km(t.distance)} km y ${int(t.gain)} m de desnivel, unas ${dur(S.tl.total)}.`,
  ];
  const weather=weatherShareLine(S.along);
  if(weather)lines.push(weather);
  const h = hardest();
  return {
    name: S.name, start: S.start, track: t, tl: S.tl, samples: S.samples, along: S.along, lines,
    climbs: shown().map((c) => ({ start: c.start, end: c.end, top: c.top, n: climbNo(c), color: catColor(c) })),
    hard: h ? `Subida más dura: ${km(h.length)} km al ${pct(h.avg)}` : '',
    footer: S.along ? `Previsión de Open-Meteo del ${new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}` : '',
  };
}
async function openCard() {
  dialog.innerHTML = '<div class="dlg"><h3>Ficha para compartir <button class="linkbtn" data-act="close" aria-label="Cerrar">✕</button></h3><p class="hint">Preparando la imagen…</p></div>';
  if (!dialog.open) dialog.showModal();
  const pending=dialog.firstElementChild;
  try {
    const { blob, tiles } = await buildCard(withSharePlan(cardForTimeline));
    if (!dialog.open||!pending.isConnected) return;
    if (CARD.url) URL.revokeObjectURL(CARD.url);
    CARD.blob = blob; CARD.url = URL.createObjectURL(blob);
    dialog.innerHTML = `<div class="dlg cardlg"><h3>Ficha para compartir <button class="linkbtn" data-act="close" aria-label="Cerrar">✕</button></h3>
      ${tiles ? '' : '<p class="hint">No se ha podido cargar el fondo del mapa (sin conexión con OpenStreetMap): la ruta sale sobre fondo liso.</p>'}
      <div class="cardprev"><img src="${CARD.url}" alt="Ficha de la ruta: mapa con el viento, perfil y tiempo"></div>
      <label class="check"><input type="checkbox" data-exp="cardgpx" ${S.exp.cardgpx ? 'checked' : ''}> Adjuntar también el .gpx</label>
      <button class="btn primary block" data-act="card-share">Compartir</button>
      <button class="btn block" data-act="card-save">Descargar la imagen</button>
      <button class="btn block" data-act="chuleta">${ic('clip')} Chuleta: puertos y comida para llevar</button>
      <button class="btn block" data-act="tubo">${ic('clip')} Chuleta de tubo: qué tomar y dónde</button>
      <button class="btn block" data-act="link-share">${ic('link')} Compartir el enlace del plan</button></div>`;
  } catch (e) {
    if (!dialog.open||!pending.isConnected) return;
    dialog.innerHTML = `<div class="dlg"><h3>Ficha para compartir <button class="linkbtn" data-act="close" aria-label="Cerrar">✕</button></h3><p class="warn">No se ha podido crear la imagen (${esc(e.message)}).</p></div>`;
  }
}
const cardName = () => `${S.name.replace(/[^\p{L}\p{N} _-]+/gu, '').trim().replace(/\s+/g, '-') || 'ruta'}.png`;
function saveBlob(name, blob) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
async function shareCard() {
  if (!CARD.blob) return;
  const files = [new File([CARD.blob], cardName(), { type: 'image/png' })];
  if (S.exp.cardgpx) { const { text, file } = exportGPX(); files.push(new File([text], file, { type: 'application/gpx+xml' })); }
  try {
    if (navigator.canShare?.({ files })) await navigator.share({ title: S.name, text: shareText(), files });
    else if (navigator.canShare?.({ files: files.slice(0, 1) })) { await navigator.share({ title: S.name, text: shareText(), files: files.slice(0, 1) }); if (S.exp.cardgpx) toast('Este móvil no deja adjuntar el .gpx: descárgalo y adjúntalo a mano'); }
    else { saveBlob(cardName(), CARD.blob); toast('Este navegador no comparte imágenes: la he descargado para que la adjuntes'); }
  } catch (err) { if (err.name !== 'AbortError') { saveBlob(cardName(), CARD.blob); toast('No se ha podido compartir: imagen descargada'); } }
}

// El trayecto invertido necesita una confirmación nueva para cada cruce.
function reverseWaypoint(w,d) {
  const moved={...w,d};
  if (confirmedTurn(w)) {
    delete moved.turn;
    if (/\b(?:izq|der|izquierda|derecha|recto)\b|[↰↱↑]/i.test(moved.name)) moved.name='Cruce o desvío';
  }
  return moved;
}

function wpDialog(d, initialType = null, index = -1, passes = []) {
  const existing = S.wps[index];
  let type = initialType || (officialOnly()?'oficial':'avit');
  const label = id => officialOnly() && id==='oficial' ? 'Parada oficial' : wpType(id)[2].slice(0,15);
  const title = existing ? 'Editar cruce' : initialType==='cruce' ? 'Marcar giro' : 'Nuevo waypoint';
  dialog.innerHTML = `<form class="dlg" method="dialog" id="wpform"><h3>${title} <button type="button" class="linkbtn" data-act="close" aria-label="Cerrar">✕</button></h3>
    ${initialType ? '' : `<p class="hint">Qué hay en este punto</p>
    <div class="types">${WP_TYPES.map(([id, , lab]) => `<button type="button" data-type="${id}" class="${id === type ? 'on' : ''}">${wpIc(id)} ${lab}</button>`).join('')}</div>`}
    <div id="wp-direction" ${type==='cruce'?'':'hidden'}>
      <label>Dirección al llegar al cruce<select id="wpturn"><option value="">Sin indicación</option>
        ${Object.entries(turnLabels).map(([id,text])=>`<option value="${id}" ${existing?.turn===id?'selected':''}>${text}</option>`).join('')}
      </select></label>
      <p class="hint">Confirma la salida según el sentido de marcha. Si pasas dos veces por aquí, comprueba el kilómetro.</p>
      ${passes.length>1 ? `<div class="cardfoot"><b>Pasos cercanos</b>${passes.slice().sort((a,b)=>a-b).map(m=>`<button type="button" class="btn small" data-pass="${m}">km ${wpKm({type:'cruce',d:m})}</button>`).join('')}</div>` : ''}
      ${S.exp.wps?'':'<p class="warn">Activa «Tus waypoints» en la exportación para incluir los giros.</p>'}
    </div>
    <label>Nombre del aviso<input id="wpname" maxlength="15" value="${esc(existing?.name || label(type))}"></label>
    <p class="hint" id="wp-desc"></p>
    <label>Kilómetro<input id="wpkm" type="number" step="0.001" min="0" max="${(S.track.distance / 1000).toFixed(3)}" value="${(d / 1000).toFixed(3)}" inputmode="decimal" required></label>
    <p class="warn" role="alert" hidden id="wp-error"></p>
    <button class="btn primary block" type="submit" style="margin-top:1rem">${existing?'Guardar cambios':initialType?'Guardar cruce':'Añadir waypoint'}</button></form>`;
  const form=dialog.querySelector('#wpform'), name=form.querySelector('#wpname');
  const direction=form.querySelector('#wpturn'), error=form.querySelector('#wp-error');
  function describe() {
    form.querySelector('#wp-direction').hidden = type!=='cruce';
    form.querySelector('#wp-desc').textContent = type==='cruce' && direction.value
      ? 'El nombre se conserva en Planner. En el FIT vinculado Garmin recibe el identificador del giro.'
      : type==='cruce' ? 'Sin una dirección se guarda un punto sin flecha de giro.' : 'Hasta 15 caracteres para el ciclocomputador.';
    error.hidden=true;
  }
  describe();
  dialog.showModal();
  direction.addEventListener('change', describe);
  form.querySelector('#wpkm').addEventListener('input',()=>{ error.hidden=true; });
  form.querySelectorAll('[data-pass]').forEach(button=>button.addEventListener('click',()=>{
    form.querySelector('#wpkm').value=(Number(button.dataset.pass)/1000).toFixed(3);
    error.hidden=true;
  }));
  form.querySelector('.types')?.addEventListener('click', (e) => {
    const b = e.target.closest('[data-type]'); if (!b) return;
    if (!name.value || name.value === label(type)) name.value = label(b.dataset.type);
    type = b.dataset.type;
    form.querySelectorAll('.types button').forEach((x) => x.classList.toggle('on', x === b));
    describe();
  });
  form.addEventListener('submit', (event) => {
    const fail=msg=>{ event.preventDefault(); error.textContent=msg; error.hidden=false; };
    const meters = Math.round(form.querySelector('#wpkm').valueAsNumber * 1000);
    const turn = confirmedTurn({type,turn:direction.value});
    const interior = meters>0 && meters<S.track.distance;
    if(!Number.isFinite(meters)) return fail('Indica el kilómetro de la ruta.');
    if(turn && !interior) return fail('El giro debe quedar entre la salida y la meta.');
    if(turn && S.wps.some((w,i)=>i!==index && confirmedTurn(w) && Math.round(w.d)===meters))
      return fail('Ya hay un giro en ese metro. Edita el cruce existente.');
    if(officialOnly()&&type==='oficial'&&(!interior||S.wps.some(w=>w.type==='oficial'&&!w.poi&&Math.abs(w.d-meters)<1)))
      return fail('Indica un kilómetro oficial único dentro de la ruta.');
    const w = { ...existing, d:Math.max(0,Math.min(S.track.distance,meters)), type, name:name.value.trim() || label(type),
      ...(officialOnly()&&type==='oficial'?{water:true,stop:S.pace.stopMin||0}:{}) };
    if (turn) w.turn = turn;
    else delete w.turn;
    if (existing) S.wps[index] = w;
    else S.wps.push(w);
    S.wps.sort((a, b) => a.d - b.d);
    retime(); update();
    toast(turn ? `${turnLabels[turn]} · km ${wpKm(w)}` : existing?'Cruce actualizado':'Waypoint añadido');
  });
}


// ---------- Menú del plan (cabecera) ----------
/** Solo el historial comparable de esta bici y este ritmo, sin valores de ejemplo. */
function calibrationView() {
  const c=timeCal(), key=R.timeCalibrationKey(S.pace), unique=new Map();
  for(const r of timeRows()) if(r?.key===key && typeof r.id==='string' && Number.isFinite(r.ratio) && r.ratio>=.6 && r.ratio<=1.8) unique.set(r.id,r);
  const dates=[...unique.values()].slice(-5).map(r=>Number(r.id)).filter(t=>Number.isFinite(t)&&t>0&&Number.isFinite(new Date(t).getTime()));
  const pct=Math.round((c.factor-1)*100);
  return {n:c.n,active:c.n>=3,factor:new Intl.NumberFormat('es-ES',{minimumFractionDigits:2,maximumFractionDigits:2}).format(c.factor),pct:(pct>0?'+':'')+pct+' %',
    last:dates.length?new Date(Math.max(...dates)).toLocaleDateString('es-ES',{day:'numeric',month:'short'}):''};
}
/** Lo que tiene nombre propio: esta ruta, sus subidas, paradas, puntos y tomas, tu despensa, tus bicis y tus otras rutas. */
function menuMine(){
  const list=[],add=(to,name,note,more='')=>{if(name)list.push([to,esc(name),esc(note),esc(more)]);},own=t=>t?' · la has cambiado tú':'';
  if(S.track&&S.stage==='plan'){
    const P=S.track.points,r=Math.round,near=d=>S.climbs.find(c=>d>=c.start-200&&d<=c.end+200);
    for(const v of S.versions)add('@strategies',v.name,'Estrategia guardada de esta ruta','comparar versión plan');
    add('ruta',S.name,'Esta ruta · '+km(S.track.distance)+' km','nombre ruta actual');
    S.climbs.forEach((c,i)=>{
      const o=ownPower(c),nm=climbName(c)||'Subida '+(i+1);
      add('go:'+(o?'ritmo':'ruta')+':climb:'+r(c.start),nm,'Subida '+(i+1)+' · km '+km(c.start)+(o?' · '+r(o.k?R.zoneWatts(S.pace,o.k):o.w)+' W tuyos':'')+(R.manualName(S.cnames,P,c)?' · nombre tuyo':''),'puerto potencia vatios subida '+(i+1));
    });
    const here=d=>{const c=near(d);return c?' · en '+(climbName(c)||'la subida '+(S.climbs.indexOf(c)+1)):'';};
    if(S.feeding)withPlan(()=>{
      if(!officialOnly()){
        const mine=!!fuel().tomas;
        for(const f of feeding())add('go:nutri:food:'+r(f.d),f.items.map(it=>(it.n>1?it.n+'× ':'')+(it.food?.name||'')).filter(Boolean).join(' + '),'Toma · km '+km(f.d)+here(f.d)+own(mine&&!motorStart(fuel().tomasMotor)?.some(x=>x.ms===f.ms)),'toma comer nutrición avituallamiento');
        for(const w of refillsNow())add('go:agua:water:'+r(w.d),'Relleno en el km '+km(w.d),(w.name||'Agua')+here(w.d),'agua fuente avituallamiento');
        for(const w of picksNow())add('go:agua:bottle:'+r(w.d),'Bidón en el km '+km(w.d),'Lo recoges en ruta'+here(w.d),'agua avituallamiento');
      }
    });
    for(const w of S.wps){
      const stop=w.type==='oficial'||w.stop>0;
      add(stop?'go:agua:stop:'+r(w.d):'go:ruta:'+(w.type==='cruce'?'left':'stop')+':'+r(w.d),w.name||(stop?'Parada':'Punto'),(stop?'Parada':'Punto')+' · km '+km(w.d)+(w.stop?' · '+w.stop+' min':'')+here(w.d),stop?'parada avituallamiento':'punto waypoint');
    }
    for(const [i,c] of activeCutoffs().entries())add('go:ruta:clock:'+Math.round(c.d),c.name||'Control '+(i+1),'Control · km '+km(c.d),'horario límite');
  }
  for(const f of pantry())if(f.on||f.id.startsWith('mio-'))add({act:'habits-edit',tab:'despensa',food:f.id},f.name,'Tu despensa · '+(f.hc||0)+' g de hidratos','alimento');
  for(const g of riderGarage().habits?.gels||[])add({act:'habits-edit',tab:'bidon'},g.name,'Tus geles y barritas · '+g.hc+' g','alimento gel');
  for(const b of riderGarage().bikes)add({act:'garage-open',bike:b.id},b.name,'Tu garaje','bici bicicleta');
  for(const x of libraryRoutes())if(x.id!==S.id)add({act:'open-rec',id:x.id},x.name,'Otra ruta guardada','ruta');
  return list;
}
function menuHtml() {
  const act = (a,t,i) => `<button type="button" class="mn-row" data-act="${a}"><span><b>${t}</b></span>${ic(i)}</button>`;
  return menuPanel({arrow:pvArrow,mine:menuMine(),cal:calibrationView(),install:isStandalone()?'':act('install','Instalar la app','phone'),extra:PACING_URL?act('to-pacing','Vatios y nutrición (Pacing)','bolt'):'',
    head:`<div class="menu-top"><button type="button" class="brandbtn" data-act="menu-close" aria-label="Cerrar el menú"><span class="burger x" aria-hidden="true"><i></i><i></i><i></i></span><img class="mark" src="icons/mark.svg" alt=""><span class="word">TACTIK<b>VELO</b></span></button>${versionHtml()}</div>`});
}
const menuOpen = () => !document.getElementById('menu').hidden;
let menuWidth = 0;
function openMenu() {
  const m = document.getElementById('menu');
  m.innerHTML = menuHtml(); m.hidden = false; document.getElementById('menuscrim').hidden = false;
  document.getElementById('menubtn').setAttribute('aria-expanded', 'true'); document.body.classList.add('menuopen');
  m.classList.remove('is-finding'); m.scrollTop = 0; menuWidth = innerWidth;
  // Sin poner el foco en el buscador: en el móvil abriría el teclado sin pedirlo.
  m.querySelector('.brandbtn')?.focus({ preventScroll: true });
}
function closeMenu() {
  const m = document.getElementById('menu'); if (m.hidden) return;
  m.hidden = true; document.getElementById('menuscrim').hidden = true;
  document.getElementById('menubtn').setAttribute('aria-expanded', 'false'); document.body.classList.remove('menuopen');
}
/** La cabecera solo es menú dentro del plan; en inicio y ajustes la marca queda quieta. */
function planChrome(on) {
  document.getElementById('homebtn').hidden = !on;
  document.querySelector('header.top').classList.toggle('plan-header', on);
  document.getElementById('menubtn').hidden = !on; document.querySelector('.brandstatic').hidden = on;
  const c = document.getElementById('change'); c.hidden = !on; if (!c.firstChild) c.innerHTML = ic('share');
  if (!on) {
    closeMenu();
    // Al volver a Inicio, retirar los accesos del plan anterior. Al abrir el
    // menú se vuelven a generar con la ruta activa y la biblioteca al día.
    document.getElementById('menu').replaceChildren();
  }
}
/** Un cambio de panel sustituye el contenido en el mismo sitio. La vuelta
 * recupera la posición de lectura y conserva el modo y los cálculos. */
function goTo(id) {
  closeMenu();
  if(id==='roadbook')return openBook();
  if(openAt(id))return;
  let target=id==='top'?'':id;
  if(!plannerPage && target){
    plannerScroll=window.scrollY;
    plannerFocus=document.activeElement?.dataset?.pv||id;
  }
  if(!['','briefing','sec-compare'].includes(target))target='';
  if (plannerPage!==target) {
    closePfull();
    const full=document.querySelector('.map-wrap.full');
    if(full){full.classList.remove('full');document.body.classList.remove('noscroll');}
  }
  plannerPage=target;
  if(!target)BOOK_BACK=null;
  update();
  const focus=target ? document.querySelector('.pv-pagehead h2') :
    pvButton(plannerFocus);
  focus?.focus({preventScroll:true});
  window.scrollTo({top:target?0:plannerScroll,behavior:'instant'});
}


// ---------- Sin conexión: la app se guarda para poder abrirla sin cobertura ----------
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  window.addEventListener('load', () => {
    setupAppUpdates({ version: APP_VERSION, beforeReload: async () => {
      if(S.stage==='strategy')return 'Guarda o cancela la estrategia antes de actualizar la aplicación.';
      if (S.raceView || document.querySelector('dialog[open]')) return 'Cierra la ventana antes de actualizar.';
      if (SYNC.busy || LIB_LOADING) return 'Espera a que termine la sincronización o la carga de rutas.';
      if (LIB_UNSAVED) return 'Hay cambios sin guardar. Exporta una copia antes de actualizar.';
      if (S.id && !saveLast()) return 'No se pudo guardar la estrategia. Exporta una copia antes de actualizar.';
      await Promise.all([...LIB_PENDING]);
      if (LIB_UNSAVED || SYNC.busy || S.raceView || document.querySelector('dialog[open]')) return 'Termina la operación actual antes de actualizar.';
      return null;
    } });
  });
}

// ---------- Eventos ----------
watchStrategyButton();
document.getElementById('menubtn').addEventListener('click', () => (menuOpen() ? closeMenu() : openMenu()));
document.getElementById('menuscrim').addEventListener('click', closeMenu);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && menuOpen()) { closeMenu(); document.getElementById('menubtn').focus(); }
});
// El teclado del móvil también cambia el alto: solo se cierra al cambiar el ancho.
window.addEventListener('resize', () => { if (menuOpen() && innerWidth !== menuWidth) closeMenu(); });
document.getElementById('menu').addEventListener('input', e => { if (e.target.id === 'pv-search') { menuSearch(e.currentTarget, e.target.value); e.currentTarget.scrollTop = 0; } });
document.getElementById('menu').addEventListener('keydown', e => { if (e.key !== 'Enter' || e.target.id !== 'pv-search') return; e.preventDefault(); /* si no, la misma tecla pulsa el botón de lo que se abre */ if (e.target.value.trim()) e.currentTarget.querySelector('.mn-item:not([hidden]) button')?.click(); });
dialog.addEventListener('close', () => {
  if(dialog.open)return;
  libraryObserver?.disconnect();raceSnapshot=null;++raceLoad;
  if(libraryShare){
    if(libraryShare.overlay)return;
    if(libraryShare.previous)return restoreLibraryShare();
    if(libraryShare.origin==='home')main.querySelector('.hm-go [data-act="lib-share"]')?.focus({preventScroll:true});
    libraryShare=null;
    return;
  }
  if(S.raceView&&S.track){dialog.innerHTML='';returnHome();}
});
document.addEventListener('toggle', (e) => {
  const d = e.target, k = d?.dataset?.sec;
  if(d?.matches?.('.pv-reasons')&&d.open&&d.isConnected&&!d.lastElementChild.childElementCount){
    d.lastElementChild.innerHTML=resultReasons(resultSupplies(pvFlow(riskList())),plannerWeather());
  }
  if (!k) return;
  if (S.open[k] !== d.open) {
    S.open[k] = d.open; saveLast(); if(!S.raceView)store.set('tv-open', S.open);   // y se recuerda para las próximas rutas
    // Las ventanas de la configuración se calculan al abrirse; la duda del viento se pide al consultar su motor.
    if(d.open&&S.stage==='strategy'){if(d.matches('.ss-fold'))renderStrategyStep();else if(k==='motion-study'||k==='road-study')askGusts();}
  }
}, true);

document.addEventListener('keydown', e=>{
  if(e.key==='Escape' && !e.defaultPrevented && S.stage==='plan' && plannerPage &&
    !menuOpen() && !document.querySelector('dialog[open],.map-wrap.full') && !e.target.matches('input,select,textarea')){
    // Hace lo mismo que el botón de volver. Sin esto, la misma tecla cerraría la ventana que se acaba de abrir.
    e.preventDefault();plannerLink('back');
  }
});
document.addEventListener('click', async (e) => {
  const prf = e.target.closest('[data-profile]');
  if (prf && paceProfile(prf.dataset.profile)) { retime(); return update(); }
  const es_ = e.target.closest('[data-elesrc]');
  if (es_ && !es_.disabled) { S.eleSrc = es_.dataset.elesrc; if (S.eleSrc === 'dem' && !S.dem) return fetchDem(); build(); return update(); }
  const cv = e.target.closest('[data-climbview]');
  if (cv) { S.climbView = cv.dataset.climbview; return update(); }
  const gph = e.target.closest('[data-gph]');
  if (gph) { if (!keepOwn()) return; S.gph = +gph.dataset.gph; S.gphAuto = false; fuel().tomas = null; return update(); }
  const b = e.target.closest('[data-act]') || e.target.closest('[data-water-row]')?.querySelector('[data-act="water-preview"]');
  if (!b) return;
  const act = b.dataset.act;
  if(SYNC.applying&&act!=='cloud-open'&&act!=='close'){toast('Guardando cambios sincronizados…');return;}
  if(act==='usage-panel'){
    if(b.hidden||usagePanel||!cloudConfigured())return;
    const client=cloudClient(), owner=client.who()?.id;
    if(!owner)return;
    const modal=openUsageDashboard({
      load:()=>client.usageReport(owner),
      onClose:()=>{usagePanel=null;if(b.isConnected)b.focus();else dialog.querySelector('[data-act="usage-panel"]')?.focus();}
    });
    usagePanel={modal,owner};
    return;
  }
  if(act.startsWith('step-'))return strategyStepAction(act.slice(5),b);
  if(act.startsWith('cloud-')){void cloudAction(act).catch(e=>{SYNC.error=true;SYNC.message=e.message;cloudRefresh();});return;}
  if (b.closest('#menu') && act !== 'goto') closeMenu();
  if (act === "planner-link") return plannerLink(b.dataset.pv);
  if(act==='rider-edit')return myGarage('yo');
  if(act==='strategies')return openMyStrategies();
  if(act==='habits-edit')return myFood(b.dataset.tab,b.dataset.food);
  if(act==='garage-open'||act==='garage-add')return myGarage('bicis',b.dataset.bike);
  if(act==='garage-edit')return myGarage('bicis',b.dataset.id);
  if (act === 'work-settings') return foodAlerts();
  if (act === 'tactica-work-settings') return foodAlerts();
  if (act === 'tactica-create-configured') { dialog.close(); return tacticaStart(); }
  if (act === 'file') document.getElementById('file').click();
  else if (act === 'install') installApp();
  else if (act === 'install-copy') { try { await navigator.clipboard.writeText(APP_URL()); toast('Enlace copiado'); } catch { toast('No se ha podido copiar', true); } }
  else if (act === 'recent') showRecent();
  else if(act==='multi-open'||act==='multi-current')showMulti(b.dataset.id);
  else if(act==='lib-enruta')openLibraryMobile(b.dataset.id);
  else if(act==='lib-share')showShareMenu(b.dataset.id,b.dataset.origin==='home'?'home':'library');
  else if(act==='lib-share-back'){if(libraryShare?.previous)restoreLibraryShare();else showRecent();}
  else if(act==='lib-options')libraryMenu(b.parentElement);
  else if(act==='lib-delete'){if(confirm('¿Eliminar esta ruta y su preparación local?'))await libraryDelete(b.dataset.id);}
  else if(act==='lib-plan'){libraryShare=null;const r=libraryRoutes().find(r=>r.id===b.dataset.id);if(r){dialog.close();openRoute(r.name,r.pts,{...structuredClone(recentPlan(r.id)||{}),id:r.id,dem:r.dem});}}
  else if(act==='lib-repeat')repeatLibraryRoute(b.dataset.id);
  else if(act==='lib-compare')await hubOpen(b.dataset.id,'analytics');
  else if(act==='lib-book')openLibraryBook(b.dataset.id);
  else if(act==='lib-run'||act==='llevar-go')await runShareAction(b.dataset.do,b);
  else if (act === 'lib-copy-plan' || act === 'lib-copy-display') await copyLibraryCode(b,act==='lib-copy-plan');
  else if (act === 'lib-prepare') await prepareLibraryCodes(b);
  else if (act === 'hub-race' || act === 'hub-analytics') hubChoose(act === 'hub-race' ? 'race' : 'analytics');
  else if (act === 'rd-return')hubChoose('race');
  else if (act === 'hub-routes') hubChoose('race',true);
  else if (act === 'hub-open') hubOpen(b.dataset.id,b.dataset.module,b.dataset.codes==='1');
  else if (act === 'analytics-report') analyticsUi?.openReport(b.dataset.id);
  else if (act === 'analytics-open') analyticsUi?.open();
  else if (act === 'analytics-save') analyticsSavePicker();
  else if (act === 'precision-pin') { const p=precisionFor();if(p){precisionA={key:precisionRouteKey(),total:p.central,work:p.work};bookRefresh();} }
  else if (act === 'precision-unpin') { precisionA=null;bookRefresh(); }
  else if (act === 'precision-map') { if(BOOK?.view)bookChange({type:'view',key:'mode',value:'precision'});else S.mode='precision'; goTo('mapcard'); }
  else if (act === 'analytics-save-mode') { try{const p=analyticsPlan(b.dataset.mode); if(await keepAnalyticsPlan(p.mode,p.source,null,p)){toast('Referencia guardada');analyticsUi.open(p.id);}}catch(e){toast(e.message,true);} }
  else if (act === 'analytics-legacy') { try{await analyticsUi?.legacy(analyticsPlan(plannerMode(),'reconstruido'));}catch(e){toast(e.message,true);} }
  else if (act === 'hub-new') { dialog.close(); document.getElementById('file')?.click(); }
  else if (act === 'hub-race-options'||act==='rd-home') showRaceActions();
  else if(act==='rd-pick')await hubOpen(b.dataset.id,'race',false,true);
  else if(act==='rd-pin')pinEvent();
  else if(act==='rd-unpin'){store.del(RD_PIN);showRaceActions();}
  else if(act==='rd-planner')hubOpenPlanner();
  else if(act==='rd-check'&&raceSnapshot)showEventReview(!!dialog.querySelector('.race-dlg'));
  else if(act==='rd-codes')openRace(defaultRaceMode(),false,false,b.closest('[data-origin]')?.dataset.origin||'hub',3);
  else if(act==='rd-compare'&&raceSnapshot)compareEvent();
  else if(act==='rd-fit'&&raceSnapshot)showEventFit();
  else if(act==='rd-book'&&raceSnapshot)eventBook();
  else if ((act==='hub-enruta'||act==='rd-point')&&raceSnapshot) {
    openRaceMobile({route:raceSnapshot.route,preparePaths:prepareMobilePaths,turns:raceSnapshot.fit?.navigation?.turns,focusD:act==='rd-point'?Number(b.dataset.d):undefined});
  }
  else if (act === 'close'||act==='share-back') {if(libraryShare?.previous)restoreLibraryShare();else dialog.close();}
  else if (act === 'example') {
    try { const res = await fetch('ejemplo.gpx'); const g = R.parseGPX(await res.text()); openRoute(g.name, g.points,CLOUD_CONFIG?.pilot===true?{id:'tv-pilot-v48-example'}:null); }
    catch { toast('No se ha podido cargar la ruta de ejemplo', true); }
  } else if (act === 'resume' || act === 'resume-at' || act === 'open-rec') {
    const last = store.get(K_LAST, null);
    const id = act === 'open-rec' ? b.dataset.id : last?.id;
    const r = libraryRoutes().find((x) => x.id === id);
    if (dialog.open) dialog.close();
    if (r) {
      if(b.dataset.to==='enruta')return openLibraryMobile(id);
      openRoute(r.name,r.pts,{...structuredClone(recentPlan(r.id)||{id:r.id}),dem:r.dem});
      if(b.dataset.to&&b.dataset.to!=='edit'&&S.id===id&&S.stage==='plan')goTo(b.dataset.to);
    }
  } else if (act === 'forget') { store.del(K_LAST); renderHome(); }
  else if(act==='del-rec'){await libraryDelete(b.dataset.id);}
  else if(act==='lib-rename'){const r=libraryRoutes().find(r=>r.id===b.dataset.id);if(r){const name=prompt('Nombre de la ruta',r.name)?.trim().slice(0,120);if(name){libraryMeta(r.id,{name});if(S.id===r.id)S.name=name;showRecent();}}}
  else if(act==='backup-export')await exportBackup();
  else if(act==='backup-import')document.getElementById('backup-file')?.click();
  else if(act==='deadlines')plannerLink('!deadlines');
  else if (act === 'start-calendar') startPickerOpen();
  else if (act === 'best') {if(!openAt('!best'))startPickerOpen(null,'mejor');}
  else if (act === 'best-enable') { S.sources.weather=true; void fetchWeather(); void fetchWeek(); }
  else if (act === 'week-retry') { WEEK.json = null; fetchWeek(); }
  else if (act === 'go') return enterStrategyStep();
  else if (act === 'home') returnHome();
  else if (act === 'fuentes-reload') fetchFountains(true);
  else if (act === 'poi-edit') editPoi(b.dataset.kind,b.dataset.id);
  else if (act === 'poi-save') {
    const box=b.closest('.poi-popup');
    if (savePoi(b.dataset.kind,b.dataset.id,box?.querySelector('[data-poi-stop]')?.value,box?.querySelector('[data-poi-water]')?.checked)) {
      if (dialog.open && dialog.querySelector('.poi-popup')) dialog.close();
      toast('Punto guardado en la ruta');
    }
  }
  else if (act === 'serv-reload') fetchServices(true);
  else if (act === 'dem-reload') fetchDem();
  else if (act === 'surf-reload') { SURF_CTL?.abort(); S.sLoading = false; S.sProg = ''; fetchSurface(true); }
  else if (act === 'menu-close') document.getElementById('menubtn').focus({ preventScroll: true });
  else if (act === 'goto') goTo(b.dataset.to);
  else if (act === 'notice-open') openRitmo({face:'avisos'});
  else if (act === 'notice-toggle') {
    const k=b.dataset.category;if(k==='agua'||!Object.hasOwn(NOTICE_CATEGORIES,k))return;
    const prefs=store.get(NOTICE_PREF,{})||{};prefs[k]=!!b.checked;store.set(NOTICE_PREF,prefs);renderTop();bookRefresh();
  }
  else if (act === 'risk-off') { const risk=riskList().find(r=>r.id===b.dataset.id);if(risk&&risk.level!=='bad'&&risk.ref!=='agua'){(S.riskOff ||= {})[risk.id]=risk.level;update();} }
  else if (act === 'water-ack') { fuel().waterAck=waterAckKey(waterAssessment());for(const r of noticeEntries().filter(r=>r.category==='agua'&&r.id?.startsWith('agua-')))(S.riskOff ||= {})[r.key]=true; S.open.risk=false;update(); }
  else if (act === 'water-pending') { fuel().waterPending=!!b.checked;update(); }
  else if (act === 'water-verify') {
    const d=+b.dataset.d,key=waterKey(d);if(!key||!waterAssessment().points.some(p=>p.key===key)||drySourceAt(d))return toast('Punto no disponible para confirmar',true);
    const checks=sourceChecks();if(b.dataset.v==='clear')delete checks[key];else if(confirm('¿Has comprobado personalmente la disponibilidad de agua potable y el acceso a este punto?'))checks[key]={status:'working',at:Date.now()};else return;
    if(!store.set(K_WATER_CHECK,checks))return toast('No se pudo guardar la confirmación',true); WMEMO=null;update();
  }
  else if (act === 'er-open') { e.preventDefault(); openPlannerMobile(b); }
  else if (act === 'change-route') returnHome();
  else if (act === 'nav-garmin') {
    // El buscador abre los códigos sin pasar por el diálogo de Compartir.
    // Si se cierra durante la lectura, withSavedRace descarta la respuesta.
    dialog.innerHTML=`<div class="dlg"><h3>Códigos Garmin<button class="linkbtn" data-act="close" aria-label="Cerrar">${ic('close')}</button></h3><p role="status">Abriendo la preparación…</p></div>`;
    const loading=dialog.firstElementChild;
    if(!dialog.open)dialog.showModal();
    await openSharedRace(openShareDisplay);
    if(dialog.open&&dialog.firstElementChild===loading)dialog.close();
  }
  else if (act === 'race-open') await openSharedRace(b.dataset.do==='race'?openShareDisplay:()=>openRace());
  else if (act === 'race-sim' || act === 'race-demo') simulateRace(act === 'race-demo');
  else if (act === 'race-replay') showRaceGuide(false);
  else if (act === 'race-demo-guide') { const fromMenu=!!dialog.querySelector('.race-actions'); if(!fromMenu)raceSnapshot=null; showRaceGuide(true,30,fromMenu?'menu':'picker'); }
  else if (act === 'race-guide-type' || act === 'race-guide-rate') {
    const scroll=dialog.scrollTop;
    showRaceGuide(act==='race-guide-type'?b.dataset.demo==='1':rdGuideDemo,act==='race-guide-rate'?+b.dataset.rate:rdGuideRate,rdGuideReturn);
    dialog.scrollTop=scroll;
    dialog.querySelector(`[data-act="${act}"][aria-pressed="true"]`)?.focus({preventScroll:true});
  }
  else if (act === 'race-guide-codes' || act === 'race-guide-refresh') openRace(defaultRaceMode(),false,false,null,3);
  else if (act === 'race-guide-back') { if(rdGuideReturn==='picker')hubChoose('race',true);else showRaceActions(); }
  else if (act === 'fit-menu') await withSavedRace(()=>openFitMenu());
  else if(act==='studio-step'&&raceSnapshot){const step=+b.dataset.step;if(step===2&&dialog.querySelector('.race-dlg')?.dataset.studioStepCurrent==='1')studioView=primaryStudioView();studioSetStep(step);}
  else if(act==='studio-choose-layout'&&raceSnapshot){displayPrefs=normalizeDisplay({...displayPrefs,layout:b.dataset.layout});studioView=primaryStudioView();studioRefresh();}
  else if(act==='studio-toggle-climb'&&raceSnapshot){displayPrefs=normalizeDisplay({...displayPrefs,autoClimb:!displayPrefs.autoClimb});studioRefresh();}
  else if(act==='studio-edit-map'&&raceSnapshot){studioView=b.dataset.mapMode==='split'?'split':'map';studioSetStep(2);}
  else if(act==='studio-view'&&raceSnapshot)studioShowView(b.dataset.studioView);
  else if(act==='studio-focus-slot'&&raceSnapshot)studioFocusSlot(+b.dataset.slot);
  else if(act==='studio-kj' && raceSnapshot)changeMapSlot(2,3);
  else if(act==='studio-classic' && raceSnapshot){displayPrefs=normalizeDisplay({...displayPrefs,mapFields:null});studioRefresh();}
  else if (act === 'studio-reset' && raceSnapshot)studioChangeProfile(displaySlot,true);
  else if (act === 'studio-copy' && raceSnapshot) await copyRaceField('#studio-code','#studio-code-status','Configuración TD1 / TD2 / TD3');
  else if (act === 'rd-share-codes' && raceSnapshot) await shareRaceCodes();
  else if(act==='edge-fit'&&raceSnapshot?.transfer?.decoded?.edge63){
    refreshRaceStatus();
    if(dialog.querySelector('.race-update')?.dataset.stale)return compareEvent();
    const snap=raceSnapshot;
    try{
      const fit=fitMode()==='off'?exportFIT(raceMode(snap.plan),snap.plan.id,false,snap.displayData.edge63,snap.plan):snap.fit;
      await transferRaceFit(snap,false,fit);
      const note=dialog.querySelector('#edge-fit-status');
      if(note&&snap===raceSnapshot){note.hidden=false;note.textContent='Abre '+fit.file+' en Garmin Connect y envía el trayecto al Edge.';}
    }catch(e){toast(e.message,true);}
  }
  else if ((act === 'race-fit' || act === 'race-share') && raceSnapshot) await (dialog.querySelector('[data-fit-planner]') ? sendPlannerFit(act === 'race-share') : transferRaceFit(raceSnapshot, act === 'race-share'));
  else if (act === 'race-copy') { const snap=raceSnapshot; if(snap?.analytics)void keepAnalyticsPlan(raceMode(snap.plan),'race',snap.plan.id,snap.analytics); await copyRacePlan(); }
  else if (act === 'race-back' || act === 'llevar') {
    if(libraryShare?.previous)return restoreLibraryShare();
    // Preparar el Edge puede volver a dibujar la barra que abrió el diálogo.
    if(b.closest('.pv-end'))dialog.addEventListener('close',()=>{
      if(!dialog.open&&!b.isConnected)main.querySelector('.pv-end [data-act="llevar"]')?.focus({preventScroll:true});
    },{once:true});
    if(act==='race-back' && dialog.querySelector('.race-dlg[data-origin="hub-list"]')){returnHome();if(!S.track){raceSnapshot=null;hubChoose('race',true);}return;}
    if(act==='race-back' && dialog.querySelector('.race-dlg[data-origin="guide"]')) return showRaceGuide(rdGuideDemo,rdGuideRate,rdGuideReturn);
    raceSnapshot=null;
    if (act === 'race-back' && dialog.querySelector('.race-dlg[data-origin="hub"]')) return showRaceActions();
    showShareMenu(S.id,'planner');
  }
  else if (act === 'sec-close') goTo('top');
  else if (act === 'prof-full') openPfull();
  else if (act === 'ride-pick') { if (S.stage==='plan') document.getElementById('ridefile').click(); }
  else if (act === 'time-cal-save') registerTimeActivity();
  else if (act === 'time-cal-clear') { if(confirm('¿Borrar la calibración del tiempo?')) {store.del(K_TIME_CAL); retime(); update();} }
  else if (act === 'pace-ok') { S.pace.ok = { ...R.paceOk(S.pace.ok), ...Object.fromEntries((S.pace.intent === 'custom' ? ['pFlat', 'pClimb'] : ['ftp']).concat('rider', 'bike', 'profile').map((k) => [k, true])) }; update(); }
  else if (act === 'chuleta') openChuleta();
  else if (act === 'tubo') openTubo();
  else if (act === 'wa-summary') openWhatsappSummary();
  else if (act === 'wa-save') { const x=WA.cards[+b.dataset.i]; if(x) saveBlob(x.name,x.blob); }
  else if (act === 'wa-share') shareWhatsappSummary();
  else if (act === 'chu-share') shareChuleta(b.dataset.k);
  else if (act === 'chu-save') { const k = b.dataset.k || 'chuleta'; if (CHU[k]?.blob) saveBlob(chuName(k), CHU[k].blob); }
  else if (act === 'tubo-pdf') {
    b.disabled = true;
    try { const { pdf, strips } = await buildTubeStrips(CHU.tubo.data || tuboData(), { heightMm: Number(document.getElementById('tubeheight')?.value || 200) }); saveBlob(`tiras-${chuName('tubo').replace(/\.png$/, '')}.pdf`, pdf); toast(`PDF con ${strips} tira${strips === 1 ? '' : 's'}: imprímelo al 100 %`); }
    catch (e) { toast(`No se ha podido crear el PDF (${e.message})`, true); }
    b.disabled = false;
  }
  else if (act === 'gear-add') {
    const inp = document.getElementById('gearnew'), label = (inp?.value || '').trim().slice(0, 40); if (!label) { inp?.focus(); return; }
    const { st } = gearItems(); st.manual.push({ id: `m${Date.now().toString(36)}`, label }); saveGear(st); update(); document.getElementById('gearnew')?.focus();
  }
  else if (act === 'gear-del') { const { st } = gearItems(); st.manual = st.manual.filter((m) => m.id !== b.dataset.id); delete st.done[b.dataset.id]; saveGear(st); update(); }
  else if (act === 'gear-hide') { const h = store.get(K_GEARB, {}).hidden || []; store.set(K_GEARB, { hidden: [...new Set([...h, b.dataset.id])] }); update(); }
  else if (act === 'gear-show') { store.set(K_GEARB, { hidden: [] }); update(); }
  else if (act === 'gear-clear') { const { st } = gearItems(); st.done = {}; saveGear(st); update(); }
  else if (act === 'gear-go') { document.getElementById('qv')?.close(); plannerLink('f-equipo'); }
  else if (act === 'link-share') linkAction(true);
  else if (act === 'shared-open') openShared();
  else if (act === 'climb-rename') {
    const c = S.climbs[+b.dataset.i]; if (!c) return;
    const v = prompt('Nombre de esta subida (déjalo vacío para usar el de OpenStreetMap)', climbName(c));
    if (v === null) return;
    climbRename(+b.dataset.i, v);
    saveLast(); update();
  }
  else if (act === 'shift') { S.start += +b.dataset.min * 60000; retime(); update(); fetchWeather(); }
  else if (act === 'to-pacing' && PACING_URL) {   // pasa el track (ya limpio, en su sentido y solo el tramo elegido) a Pacing: vatios, tiempo y nutrición
    try { localStorage.setItem('pacing-route', JSON.stringify({ name: S.name || 'Mi ruta', pts: R.decimate(S.track.points, 3500) })); } catch { return toast('No se pudo pasar la ruta a Pacing'); }
    location.href = `${PACING_URL}?de=ruta`;
  }
  else if (act === 'reverse') { if (S.range && !confirm('Invertir el sentido quita el tramo que has elegido. ¿Seguir?')) return; SMART_UNDO = null; if(S.range){restoreRangeSettings(null);S.surfOffset=0;} S.rangeArchive=null; const off = 0, flip = (d) => S.full.distance - (d + off); SURF_CTL?.abort(); S.sLoading = false; S.sProg = ''; S.surf = null; S.pendingSurface=null; S.surfaceAttempted=false; setTimeout(() => S.stage === 'plan' && fetchSurface(), 0); S.range = null; S.cursorD = null; S.tCursor = null; S.reversed = !S.reversed; if (S.fuel?.avoid) S.fuel.avoid = S.fuel.avoid.map(flip); for (const bb of S.fuel?.bottles || []) if (bb.pick) { if (bb.pick.d >= S.track.distance) delete bb.pick; else bb.pick = { d: Math.max(1, flip(bb.pick.d)) }; } if (S.fuel?.refills) S.fuel.refills = S.fuel.refills.filter((r) => r.d != null).map((r) => ({ d: flip(r.d), ...(r.font ? { font: waterNameAt(flip(r.d)) || r.font || undefined } : {}) })).reverse(); const hadTurns=S.wps.some(confirmedTurn); S.wps = S.wps.map((w) => reverseWaypoint(w,flip(w.d))).sort((a, c) => a.d - c.d); build(); update(); fetchWeather(); toast(hadTurns ? 'Sentido cambiado. Vuelve a confirmar los giros.' : S.reversed ? 'Ruta en sentido contrario' : 'Ruta en su sentido original'); }
  else if (act === 'addwp' || act === 'add-turn') {
    if (S.raceView) {
      hubOpenPlanner();
      if (S.raceView || !S.track) return;
    } else if (dialog.open) dialog.close();
    openAt('poner');
  }
  else if (act === 'edit-turn') {
    const i=+b.dataset.i, w=S.wps[i];
    if (w?.type==='cruce' && !w.poi) { wpDialog(w.d, 'cruce', i); }
  }
  else if (act === 'st-water') { const w = S.wps[+b.dataset.i]; if (w) { w.water = true; update(); toast('Relleno previsto en ese avituallamiento'); } }
  else if (act === 'del-wp') {
    const w = S.wps[+b.dataset.i];
    if (!w) return;
    holdMeals();
    S.wps.splice(+b.dataset.i, 1); retime(); update();
  }
  else if (act === 'wp-clear-type') {
    const ty = b.dataset.type, n = S.wps.filter((w) => w.type === ty && w.type !== 'oficial').length;
    if (!n || !confirm(`¿Quitar los ${n} waypoints de «${wpType(ty)[2]}»?`)) return;
    holdMeals(); S.wps = S.wps.filter((w) => w.type !== ty); retime(); update(); toast(`Quitados ${n} waypoints`);
  }
  else if (act === 'retry') { if(S.sources)S.sources.weather=true; S.wxKey = ''; fetchWeather(); }
  else if (act === 'sweat-auto') { fuel().sweat = 'auto'; update(); }
  else if (act === 'salt-auto') { fuel().saltSweat = null; update(); }
  else if (act === 'na-auto') { const F = fuel(); F.naAuto = true; F.naTarget = null; update(); }
  else if (act === 'fuel-auto') { if (confirm('¿Volver al plan automático? Se pierden los cambios que has hecho en las tomas.')) { fuel().tomas = null; update(); } }
  else if (act === 'climbs-reset') { S.pace={...S.pace};delete S.pace.climbs;retime();update(); }
  else if (act === 'toma-open') { closePfull(); if(!openAt('go:nutri:food:'+withPlan(()=>feeding()[+b.dataset.i]?.d??0)))tomaSheet(+b.dataset.i); }
  else if (act === 'toma-del') { own().splice(+b.dataset.i, 1); dialog.close(); update(); }
  else if (act === 'toma-item') {
    const c = own(), tk = c[+b.dataset.i], it = tk.items[+b.dataset.j];
    it.n += +b.dataset.n; if (it.n <= 0) tk.items.splice(+b.dataset.j, 1);
    update(); tomaSheet(+b.dataset.i);
  }
  else if (act === 'pantry-factory') { savePantry(sv=>{if(sv.edits)delete sv.edits[b.dataset.id];}); update(); }
  else if (act === 'pantry-toggle' && b.dataset.id.startsWith('habit-')) {
    if(!keepOwn())return;
    const product=fuel().habits?.gels[Number(b.dataset.id.slice(6))];
    if(product){product.on=false;fuel().tomas=null;update();}
  }
  else if (act === 'pantry-toggle') { const id = b.dataset.id; savePantry((sv) => { sv.on = sv.on || Object.fromEntries(pantry().filter((f) => f.on).map((f) => [f.id, true])); sv.on[id] = !sv.on[id]; }); update(); }
  else if (act === 'pantry-add') {
    const name = document.getElementById('pn-name').value.trim();
    if (!name) return toast('Pon un nombre al alimento', true);
    const kind = document.getElementById('pn-kind').value, hc = Math.max(0, Math.min(150, parseInt(document.getElementById('pn-hc').value, 10) || 0));
    const id = `mio-${Date.now().toString(36)}`;
    savePantry((sv) => { sv.own = [...(sv.own || []), { id, name, abbr: name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]/g, '').slice(0, 6) || 'Mio', kind, hc, na: kind === 'sales' ? 250 : 0, caf: 0, ml: kind === 'bebida' ? 500 : 0 }];
      sv.on = sv.on || Object.fromEntries(pantry().filter((f) => f.on).map((f) => [f.id, true])); sv.on[id] = true; });
    toast(`${name} añadido a tu despensa`); update();
  }
  else if (act === 'pantry-del') {
    const id = b.dataset.id, f = pantry().find(x=>x.id===id);
    if (!f || !id.startsWith('mio-') || !confirm(`¿Borrar «${f.name}» de tu despensa?`)) return;
    savePantry((sv) => { sv.own = (sv.own || []).filter((x) => x.id !== id); if (sv.on) delete sv.on[id]; });
    dropFood(id); update();
  }
  else if (act === 'pantry-reset') { if (confirm('¿Volver a los gramos de fábrica? Se borran tus alimentos propios.')) { const own = pantry().filter((f) => f.id.startsWith('mio-')).map((f) => f.id); store.del(K_PANTRY); own.forEach(dropFood); update(); } }
  else if (act === 'stock') { if (!keepOwn()) return; const F = fuel(), id = b.dataset.id; F.stock[id] = Math.max(0, (F.stock[id] || 0) + +b.dataset.n); F.tomas = null; update(); }
  else if (act === 'source-check') {
    const id=String(b.dataset.id), f=poiData('water',id);
    if (!f) return;
    const checks=sourceChecks(), status=b.dataset.v;
    if (status==='unknown') delete checks[id]; else checks[id]={status,at:Date.now()};
    if(!store.set(K_WATER_CHECK,checks)) return toast('No se pudo guardar el estado',true);
    WMEMO=null; retime(); update();
  }
  else if (act === 'fuente-avoid') { const F = fuel(), d = +b.dataset.d, k = F.avoid.findIndex((a) => Math.abs(a - d) < 50); if (k >= 0) F.avoid.splice(k, 1); else F.avoid.push(d); update(); }
  else if (act === 'bottles-smart') { fuel().bottlesMode = 'smart'; BKEY = null; update(); }
  else if (act === 'bottle-add') {
    bottlesManual();
    const F = fuel();
    if (F.bottles.length < 6) {
      const l = F.bottles[F.bottles.length - 1] || { ml: 600, hc: 30 }, nb = { ml: l.ml, hc: l.hc, na: l.na ?? R.autoNa(l.hc), auto: l.auto };
      // con los sitios de la bici llenos, el bidón nuevo se coge más adelante (no sale contigo)
      if (F.bottles.filter((x) => !x.pick).length >= (F.holders || 2)) { nb.pick = { d: suggestWaterKm() }; if (!BOOK?.data) toast(`Ese bidón lo coges en el km ${km(nb.pick.d)}: en la bici caben ${F.holders || 2}`); }   // en Avituallamiento lo explica su fila
      F.bottles.push(nb);
    }
    update();
  }
  else if (act === 'over-refill' || act === 'over-pick') {
    const F = fuel(), over = Math.max(0, F.bottles.filter((x) => !x.pick).length - (F.holders || 2)), d = suggestWaterKm();
    if (act === 'over-pick') { bottlesManual(); let n = over; for (let i = F.bottles.length - 1; i >= 0 && n > 0; i--) if (!F.bottles[i].pick) { F.bottles[i].pick = { d }; n--; } }
    else { bottlesManual(); if (!addRefillAt(d)) return toast('No he podido poner el relleno en el km ' + km(d) + ': prueba con otro km en «Dónde rellenas»', true); let n = over; for (let i = F.bottles.length - 1; i >= 0 && n > 0; i--) if (!F.bottles[i].pick) { F.bottles.splice(i, 1); n--; } }
    update();
  }
  else if(act==='water-compare')compareWater(b.dataset.v||'profiles',fluidSweat(),b.dataset.v?'tab':false);
  else if(act==='water-profile-preview')compareWater('profiles',b.dataset.v,'profile');
  else if(act==='water-profile-apply')applyWaterProfile(b.dataset.v);
  else if (act === 'fluid-auto') { fuel().mlh = null; update();document.querySelector('.wm-page [data-fuel="mlh"]')?.focus({preventScroll:true}); }
  else if (act === 'water-preview'||act === 'water-apply') chooseWaterRow(b,act==='water-apply');
  else if (act === 'bottle-del') { bottlesManual(); fuel().bottles.splice(+b.dataset.i, 1); update(); }
  else if (act === 'bottle-all') { bottlesManual(); const g = +b.dataset.g; for (const x of fuel().bottles) { x.hc = g; if (x.auto !== false) x.na = R.autoNa(g); } update(); }
  else if (act === 'hour-add-slot') hourEdit((h) => { const used = new Set(h.slots.map((x) => x.min)); h.slots.push({ min: [15, 45, 0, 30, 5, 10, 20, 25, 35, 40, 50, 55].find((m) => !used.has(m)) ?? 0, items: [] }); h.slots.sort((x, y) => x.min - y.min); });
  else if (act === 'hour-del-slot') hourEdit((h) => { h.slots.splice(+b.dataset.s, 1); });
  else if (act === 'hour-step') hourEdit((h) => { const sl = h.slots[+b.dataset.s], it = sl?.items[+b.dataset.i]; if (!it) return; it.n += +b.dataset.d; if (it.n < 1) sl.items.splice(+b.dataset.i, 1); else it.n = Math.min(6, it.n); });
  else if (act === 'view-info') {
    dialog.innerHTML = viewInfoHtml();
    dialog.showModal();
  }
  else if (act === 'tactica' || act === 'tactica-float') tacticaStart();
  else if (act === 'smart-undo') {
    if (!undoOk()) { SMART_UNDO = null; return update(); }
    if(SMART_UNDO.what==='strategy'&&SMART_UNDO.applied!==strategyUndoStamp())return toast('La ruta ha cambiado después de revisar la estrategia. Conserva los cambios actuales.',true);
    if(SMART_UNDO.what==='strategy'){S.start=SMART_UNDO.start;S.strategyRevision=SMART_UNDO.revision;S.strategyLock=SMART_UNDO.lock;}
    SMART_SHOWN = null;
    if(SMART_UNDO.fresh){S.versions=S.versions.filter(v=>v.id!==SMART_UNDO.fresh.id);S.strategyName=SMART_UNDO.fresh.name;}
    S.fuel = SMART_UNDO.fuel; S.feedMode = SMART_UNDO.feedMode; S.feeding = SMART_UNDO.feeding; S.exp.tomas = SMART_UNDO.expTomas;
    if(SMART_UNDO.stepBefore){restoreStep(SMART_UNDO.stepBefore);startStepSearches();}
    if(SMART_UNDO.surfaceBefore){
      S.surf=SMART_UNDO.surfaceBefore.surf;rememberSurface(surfKey(),S.surf);
    }
    if (SMART_UNDO.tacAt) TAC_AT[S.id] = SMART_UNDO.tacAt; else delete TAC_AT[S.id];
    const what = SMART_UNDO.what; SMART_UNDO = null;
    if(what==='strategy'){BKEY=null;WMEMO=null;retime();}
    update(); if(what==='strategy')fetchWeather(); toast(what === 'tomas' ? 'Tomas deshechas' : 'TactikVelo deshecho');
  }
  else if (act === 'refill-add') {
    if(drySourceAt(+b.dataset.d)) return toast('Punto marcado sin agua',true);
    const undo = manualTry();
    if (!addRefillAt(+b.dataset.d, b.dataset.name || '')) { undo(); return toast('Ahí ya tienes un relleno o un bidón', true); }
    update(); toast(waterPointInfo(+b.dataset.d).confirmed?'Relleno añadido al plan.':'Relleno provisional. Comprueba disponibilidad y potabilidad antes de salir.');
  }
  else if (act === 'bring-add' || act === 'bring-del') {
    const w = S.wps[+b.dataset.w]; if (!w) return;
    holdMeals();
    w.bring = R.cleanBring(w.bring);
    if (act === 'bring-add') { if (w.bring.length < 6) w.bring.push({ name: '', g: 0, hc: 0, na: 0 }); } else w.bring.splice(+b.dataset.k, 1);
    update();
  }
  else if (act === 'drinkmode') {
    const F = fuel();
    if (b.dataset.v === 'manual') drinkToManual();
    else { if (drinkMode() === 'manual' && F.refills.length && !confirm('Se sustituyen tus rellenos por los que propone la app. ¿Seguir?')) return; F.drinkMode = 'smart'; F.refills = []; }
    update();
  }
  else if (act === 'refill-del') { drinkToManual(); const r=refillsNow()[+b.dataset.i]; if(r) fuel().refills.splice(r.manualIndex, 1); update(); }
  else if (act === 'pack-copy') {
    const inv = invData(), strip = (h) => h.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
    const rows = invRows(inv), zn = { bici: 'En la bici', coger: 'Recogidas en ruta', central: 'Bolsillo central', recarga: 'Sobres de recarga' };
    const water=briefingWater(inv);
    const out = [`Inventario de salida · ${S.name}`, `Bebida al salir · ${briefingVolume(water.load)}`, `Consumo previsto en ruta · ${briefingVolume(water.need)} · ${inv.totals.hc} g de hidratos · ${inv.totals.na} mg de sodio`];
    for (const z of ['bici', ...inv.pockets.map((pk) => pk.key), 'recarga', 'coger']) {
      const l = rows.filter((r) => r.zone === z); if (!l.length) continue;
      const pk = inv.pockets.find((q) => q.key === z); out.push(`${pk ? pk.label : zn[z]}:`, ...l.map((r) => `- ${strip(r.text)}`));
    }
    const txt = out.join('\n');
    try { await navigator.clipboard.writeText(txt); toast('Lista copiada'); } catch { toast('No se ha podido copiar', true); }
  }
  else if (act === 'feed-off') { if (officialOnly()) return; S.feeding = false; S.exp.tomas = false; goTo('top'); }
  else if (act === 'gpx') {
    try {
      const { text, file } = exportGPX(); download(file, text);
      if(S.exp.times)await keepAnalyticsPlan(S.exp.reference||(S.tlSlow?'slow':'central'),'gpx');
    }catch(e){toast(e.message,true);}
  }
  else if (act === 'fit') {
    try {
      const { blob, file, n, cut, stamp } = exportFIT(), mode = fitMode();
      saveBlob(file, blob);
      markFitExport(file,mode,stamp);
      if (dialog.open && dialog.contains(b)) fitNextStep(file);
      toast(cut ? `Curso .fit con ${n} avisos (el FIT incluye hasta ${MAX_COURSE_POINTS}; quedan fuera ${cut}, los menos importantes)` : `Curso .fit con ${n} aviso${n === 1 ? '' : 's'}`);
      if (mode !== 'off') await keepAnalyticsPlan(mode,'fit');
    } catch (e) { toast(`No se ha podido crear el .fit: ${e.message}`, true); }
  }
  else if (act === 'card') openCard();
  else if (act === 'card-share') shareCard();
  else if (act === 'card-save') { if (CARD.blob) saveBlob(cardName(), CARD.blob); }
});

document.addEventListener('change', (e) => {
  if(e.target.id==='lib-filter'){LIB_FILTER=e.target.value;refreshLibraryList();return;}
  if(e.target.id==='backup-file'){const file=e.target.files?.[0];e.target.value='';if(file)void importBackup(file);return;}

  const t = e.target;
  if(t.dataset.stepPreference)return stepPreference(t.dataset.stepPreference,t.checked);
  if(t.closest('.ss-fold')){
    if(t.name==='engine')return pickEngine(t.value);
    if(t.name==='conservative')return pickEngine(chosenModel(),S.pace,t.checked);
    if(t.name==='mtbTrail'||t.name==='company')return pickEngine(chosenModel(),{...S.pace,[t.name]:t.value});
  }
  if(t.hasAttribute('data-weather-table')){
    if(t.value!=='slow'&&!availableModes().includes(t.value))return;
    weatherTableMode=t.value;
    renderTop();
    renderRest();
    document.querySelector('[data-weather-table]')?.focus({preventScroll:true});
    return;
  }
  if(t.hasAttribute('data-setup-sweat')&&(t.value==='auto'||Object.hasOwn(WATER_SWEAT,t.value))){
    fuel().sweat=t.value;update();document.querySelector('[data-setup-sweat]')?.focus({preventScroll:true});return;
  }
  if(t.hasAttribute('data-water-sweat')&&Object.hasOwn(WATER_SWEAT,t.value)){
    // En Mi perfil se guarda la habitual; en una ruta, solo la de esa ruta.
    if(!t.closest('[data-comida]'))fuel().sweat=t.value;
    else if(!store.set(K_SWEAT_ML,t.value))toast('No se pudo guardar la sudoración en este dispositivo.',true);
    update();
    document.querySelector('[data-water-sweat]')?.focus({preventScroll:true});
    return;
  }
  if(t.hasAttribute('data-sweat-salt')&&['low','normal','high'].includes(t.value)){
    if(!t.closest('[data-comida]'))fuel().saltSweat=t.value===saltHabit()?null:t.value;
    else if(!store.set(K_SWEAT,t.value))toast('No se pudo guardar la sal del sudor en este dispositivo.',true);
    update();
    document.querySelector('[data-sweat-salt]')?.focus({preventScroll:true});
    return;
  }
  if(t.hasAttribute('data-garage-select')){
    if(t.value)useGarageBike(t.value);else{S.bikeChoice=null;update();}return;
  }
  if(t.hasAttribute('data-setup-company'))return setupCompany(t.value);
  if (t.id === 'file' && t.files[0]) { const file=t.files[0]; t.value=''; void readFile(file); }
  else if (t.id === 'ridefile' && t.files[0]) { readRide(t.files[0]); t.value = ''; }
  else if (t.dataset.officialOnly !== undefined) {
    const F=fuel(); if (t.checked) { F.officialPreviousFeeding=S.feeding; F.officialMlh ??=withPlan(mlPerHour); F.officialGph ??=S.gph; F.officialCapacity ??=officialCapacity(); SMART_UNDO=null; F.officialOnly=true; S.feeding=true; } else { F.officialOnly=false; S.feeding=F.officialPreviousFeeding ?? true; }
    S.open['group-route']=true;
    S.open['f-paradas']=true;
    retime(); update();
    document.querySelector('[data-official-only]')?.focus();
  }
  else if (t.dataset.officialRate) {
    const key=t.dataset.officialRate, v=Number(t.value);
    if (!['officialMlh','officialGph','officialCapacity'].includes(key) || t.value.trim()==='' || !Number.isFinite(v) || (key==='officialMlh'?v<=0:v<0)) { toast('Introduce un valor válido',true); return update(); }
    fuel()[key]=Math.round(v); retime(); update();
  }
  else if (t.dataset.officialKm !== undefined) {
    const w=S.wps[+t.dataset.officialKm], ds=R.parseOfficialKmList(t.value,S.track.distance);
    if (!w || ds.length!==1 || S.wps.some(x=>x!==w && x.type==='oficial' && !x.poi && x.d===ds[0])) { toast('Indica un kilómetro único dentro de la ruta',true); return update(); }
    holdMeals(); w.d=ds[0]; S.wps.sort((a,b)=>a.d-b.d); retime(); update();
  }
  else if (t.id === 'cmpcomparable') { if(S.cmp) {S.cmp.comparable=t.checked; document.getElementById('cmpres').innerHTML=rideHtml(rideView());} }
  else if (t.id === 'cmpgroup') { if (S.cmp) { S.cmp.group = t.checked; document.getElementById('cmpres').innerHTML = rideHtml(rideView()); } }
  else if (t.dataset.stopsel) {
    const k = t.dataset.stopsel, v = Math.max(0, Math.min(60, parseInt(t.value, 10) || 0));
    if (k === 'refillMin') holdMeals();
    S.pace={...S.pace,[k]:v,manualStopTimes:true}; if (k === 'refillMin') retime(); update();
  }
  else if(t.dataset.setupPosition!==undefined){
    const {position,...pace}=S.pace;S.pace=t.value?{...pace,position:t.value}:pace;BKEY=null;WMEMO=null;retime();update();
  }
  else if (t.dataset.goal !== undefined) { S.pace = R.applyGoal(S.pace,t.value); BKEY=null; WMEMO=null; retime(); update(); }
  else if (t.dataset.intent !== undefined) {
    if (paceIntent(t.value)) { retime(); update(); }
  } else if (t.dataset.driftOn !== undefined) { S.pace.drift = { ...S.pace.drift, on: t.checked }; retime(); update(); }
  else if (t.dataset.drift) {
    const v = parseFloat(String(t.value).replace(',', '.')), lim = { pct: [1, 30], afterH: [0.5, 24], afterKm: [10, 1000] }[t.dataset.drift];
    if (Number.isFinite(v) && lim) { S.pace.drift = { ...S.pace.drift, [t.dataset.drift]: Math.max(lim[0], Math.min(lim[1], v)) }; retime(); update(); }
  } else if (t.dataset.pace) {
    const v = parseFloat(String(t.value).replace(',', '.'));
    if (paceValue(t.dataset.pace, v)) { retime(); update(); }
  } else if (t.id === 'every') { if (!keepOwn()) { t.value = S.every; return; } S.every = +t.value; fuel().tomas = null; update(); }
  else if (t.dataset.tomatime !== undefined) { const c = own(), i = +t.dataset.tomatime, tk = c[i]; delete tk.stepDistance; tk.ms = +t.value; c.sort((x, y) => x.ms - y.ms); update(); tomaSheet(c.indexOf(tk)); }
  else if (t.dataset.tomaadd !== undefined && t.value) {
    const c = own(), i = +t.dataset.tomaadd, f = foodsById()[t.value], ex = c[i].items.find((it) => it.id === f.id);
    if (ex) ex.n++; else c[i].items.push({ id: f.id, n: 1, food: { ...f } });
    update(); tomaSheet(i);
  }
  else if (t.dataset.hour !== undefined) {
    if (t.dataset.hour === 'on') { if (!keepOwn()) { t.checked = !t.checked; return; } fuel().hourOn = t.checked; fuel().tomas = null; update(); }
    else hourEdit((h) => { h.terrain = t.checked; });
  }
  else if (t.dataset.hmin !== undefined) hourEdit((h) => { const sl = h.slots[+t.dataset.hmin]; if (sl) { sl.min = +t.value; h.slots.sort((x, y) => x.min - y.min); } });
  else if (t.dataset.hadd !== undefined) { if (!t.value) return; hourEdit((h) => { const sl = h.slots[+t.dataset.hadd]; if (!sl) return; const ex = sl.items.find((i) => i.id === t.value); if (ex) ex.n = Math.min(6, ex.n + 1); else sl.items.push({ id: t.value, n: 1 }); }); }
  else if (t.dataset.bpick !== undefined) {
    const b = fuel().bottles[+t.dataset.bpick]; if (!b) return;
    bottlesManual();
    delete b.rangePick; if (t.value === 'start') delete b.pick;
    else if (t.value.startsWith('st:')) b.pick = { d: +t.value.slice(3) };
    else {   // «un km que indico»: si ahora estaba en una parada, se parte de otro km para que aparezca el campo
      const sts = stations(), atSt = (d) => sts.some((x) => Math.abs(x.d - d) < 300);
      let d = b.pick?.d > 0 && !atSt(b.pick.d) ? b.pick.d : Math.round(S.track.distance / 2);
      while (atSt(d) && d < S.track.distance - 1000) d += 1000;
      b.pick = { d };
    }
    update();
  }
  else if (t.dataset.bpickkm !== undefined) {
    const b = fuel().bottles[+t.dataset.bpickkm]; if (!b) return;
    bottlesManual();
    const v = +String(t.value).replace(',', '.');
    if (Number.isFinite(v) && v > 0) { delete b.rangePick; b.pick = { d: v * 1000 >= S.track.distance ? S.track.distance : Math.round(v * 1000) }; }  // en la meta o más allá: no cuenta
    update();
  }
  else if (t.dataset.bottle) {
    const b = fuel().bottles[+t.dataset.i], k = t.dataset.bottle;
    if (!b) return;
    bottlesManual();
    const v = Math.round(+t.value);
    if (k === 'ml') b.ml = [500, 600, 750, 950].includes(v) || v > 0 ? v : b.ml;
    else if (k === 'hc') { b.hc = Number.isFinite(v) ? Math.max(0, Math.min(250, v)) : 0; if (b.auto !== false) b.na = R.autoNa(b.hc); }
    else if (k === 'na') { b.na = Number.isFinite(v) ? Math.max(0, Math.min(3000, v)) : 0; b.auto = false; }
    update();
  }
  else if (t.dataset.fuel) {
    const F = fuel(), k = t.dataset.fuel;
    if (k === 'holders') F.holders = Math.max(1, Math.min(6, parseInt(t.value, 10) || 2));
    else if (k === 'refillPowder') { F.refillPowder = !!t.checked; if (F.refillWith === 'igual' || F.refillWith === 'agua') F.refillWith = F.refillPowder ? 'igual' : 'agua'; }
    else if (k === 'refillWith') { F.refillWith = t.value; F.refillPowder = t.value === 'igual'; }
    else if (k === 'bottleSize') {
      F.bottleSize = Math.max(300, Math.min(1000, parseInt(t.value, 10) || 600));
      if(F.habits)setRouteHabits(F,{...F.habits,ml:F.bottleSize});
    }
    else if (k === 'mlh') { const v = parseInt(t.value, 10); F.mlh = Number.isFinite(v) ? Math.max(200, Math.min(1500, v)) : null; }
    else if (k === 'naTarget') { F.naAuto = false; const v = parseInt(t.value, 10); F.naTarget = Number.isFinite(v) && v > 0 ? Math.max(100, Math.min(2500, v)) : null; }
    else F[k] = t.value;
    update();
  }
  else if (t.dataset.refkm !== undefined) {
    const undo = manualTry();
    const F = fuel(), i = +t.dataset.refkm, r = F.refills[refillsNow()[i]?.manualIndex], d = Math.round(parseFloat(t.value) * 1000);
    if (!r) { undo(); return; }
    if (drySourceAt(d)) { undo(); toast('Punto marcado sin agua',true); return update(); }
    if (!Number.isFinite(d) || d <= 0 || d > S.track.distance) { undo(); toast('Pon un km dentro de la ruta', true); return update(); }
    if ([...refillsNow().filter((_, j) => j !== i), ...stationRefills(), ...picksNow()].some((x) => Math.abs(x.d - d) < 300)) { undo(); toast('Ahí ya tienes un relleno, una parada o un bidón', true); return update(); }
    r.d = d; delete r.ms; const font = waterNameAt(d); if (font) r.font = font; else delete r.font;
    F.refills.sort((x, y) => (x.d ?? 0) - (y.d ?? 0)); update();
  }
  else if (t.dataset.ststop !== undefined) {
    const w = S.wps[+t.dataset.ststop]; if (!w) return;
    holdMeals();
    w.stop = Math.max(0, Math.min(180, parseInt(t.value, 10) || 0)); retime(); update();
  }
  else if (t.dataset.stwater !== undefined) { const w = S.wps[+t.dataset.stwater]; if (w) { if (w.poi && t.checked && !poiWaterAllowed(w.poi.category,poiData(w.poi.category,w.poi.id))) { t.checked=false; return; } holdMeals(); w.water=t.checked; retime(); } update(); }
  else if (t.dataset.stfood !== undefined) {
    const w = S.wps[+t.dataset.stfood]; if (!w) return;
    holdMeals();
    w.food = t.value; if (w.food === 'trae' && !(w.bring || []).length) w.bring = [{ name: '', g: 0, hc: 0, na: 0 }];
    update();
  }
  else if (t.dataset.bring) {
    const w = S.wps[+t.dataset.w]; if (!w) return;
    holdMeals();
    w.bring = R.cleanBring(w.bring);
    const b = w.bring[+t.dataset.k], k = t.dataset.bring, v = Math.round(+t.value);
    if (!b) return;
    if (k === 'name') b.name = t.value.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 20);
    else if (k === 'g') { b.g = Number.isFinite(v) ? Math.max(0, Math.min(2000, v)) : 0; if (b.p !== undefined) b.hc = Math.round(b.g * b.p / 100); }
    else if (k === 'hc') { b.hc = Number.isFinite(v) ? Math.max(0, Math.min(300, v)) : 0; delete b.p; }
    else if (k === 'na') b.na = Number.isFinite(v) ? Math.max(0, Math.min(3000, v)) : 0;
    update();
  }
  else if (t.dataset.bringpre !== undefined && t.value) {
    const w = S.wps[+t.dataset.bringpre], q = R.BRING_PRESETS.find((x) => x.id === t.value); if (!w || !q) { update(); return; }
    holdMeals();
    w.bring = R.cleanBring(w.bring).filter((b) => b.name || b.g || b.hc);
    if (w.bring.length < 6) w.bring.push({ name: q.name.replace(/ \(.*$/, '').replace(/,.*$/, '').slice(0, 20), g: 150, hc: Math.round(150 * q.p / 100), na: 0, p: q.p });
    update();
  }
  else if (t.id === 'onlystock') { if (!keepOwn()) { t.checked = !t.checked; return; } fuel().onlyStock = t.checked; fuel().tomas = null; update(); }
  else if (t.dataset.pon) {
    const id = t.dataset.pon;
    savePantry((sv) => { sv.on = sv.on || Object.fromEntries(pantry().filter((f) => f.on).map((f) => [f.id, true])); sv.on[id] = t.checked; });
    update();
  }
  else if (t.dataset.pf && t.dataset.k === 'name') {
    const id = t.dataset.pf, v = t.value.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 30), own = id.startsWith('mio-');
    if (!v) { if (!own) savePantry((sv) => { if (sv.edits?.[id]) delete sv.edits[id].name; }); t.value = pantry().find(x=>x.id===id)?.name || ''; update(); return; } // vacío: vuelve al nombre de antes (o al de fábrica)
    savePantry((sv) => { if (own) { const f = (sv.own || []).find((x) => x.id === id); if (f) { f.name = v; f.abbr = v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]/g, '').slice(0, 6) || 'Mio'; } } else { sv.edits = sv.edits || {}; sv.edits[id] = { ...(sv.edits[id] || {}), name: v }; } });
    update();
  }
  else if (t.dataset.pf) {
    const id = t.dataset.pf, k = t.dataset.k, v = Math.max(+t.min||0, Math.min(+t.max||Infinity, parseInt(t.value, 10) || 0));
    savePantry((sv) => { if (id.startsWith('mio-')) { const f = (sv.own || []).find((x) => x.id === id); if (f) f[k] = v; } else { sv.edits = sv.edits || {}; sv.edits[id] = { ...(sv.edits[id] || {}), [k]: v }; } });
    update();
  }
  else if (t.id === 'feedmap') { S.feedOnMap = t.checked; saveLast(); renderProfile(); }
  else if (t.dataset.invPockets !== undefined) { store.set(K_POCKETS, t.checked); update(); }
  else if (t.dataset.inv) { const rows = invRows(invData()), st = inventoryState(rows); if (t.checked) st.done[t.dataset.inv] = true; else delete st.done[t.dataset.inv]; if(!store.set(K_INV(S.id), st))toast('No se pudo guardar la marca en este dispositivo.',true);
    document.querySelectorAll('input[data-inv]').forEach(x=>{if(x.dataset.inv===t.dataset.inv)x.checked=t.checked;});
    const p=briefingProgress(rows,st.done);
    document.querySelectorAll('[data-briefing-progress]').forEach(x=>{x.textContent=p.text;});
    document.querySelectorAll('[data-briefing-label]').forEach(x=>{x.textContent=p.complete?'Preparado':'Preparación';});
    document.querySelectorAll('.briefing-pack progress').forEach(x=>{x.value=p.prepared;});
  }
  else if (t.dataset.gear) { const { st } = gearItems(); if (t.checked) st.done[t.dataset.gear] = true; else delete st.done[t.dataset.gear]; saveGear(st); update(); }
  else if(t.id==='studio-owner'&&raceSnapshot)changeEdgeMode(t);
  else if(t.id==='studio-slot'&&Object.hasOwn(displayNames,t.value))studioChangeProfile(t.value);
  else if(t.id==='studio-split-sync'&&raceSnapshot){
    displayPrefs=normalizeDisplay({...displayPrefs,split71:t.checked?splitSlots(displayPrefs):undefined});
    studioRefresh();
  }
  else if(t.hasAttribute('data-meter')&&raceSnapshot)studioChangeMeter(t.dataset.meter,+t.dataset.meterIndex,+t.value);
  else if(t.hasAttribute('data-rd-tick')&&raceSnapshot){
    const checks=raceSnapshot.checks;
    checks[Number(t.dataset.rdTick)]=t.checked;
    dialog.querySelector('[data-rd-count]').textContent=checks.filter(Boolean).length+' / 3';
    dialog.querySelector('[data-rd-finish]').textContent=checks.every(Boolean)?'Terminar':'Revisar luego';
    persistEvent(raceSnapshot);
  }
  else if(t.id==='studio-theme'){displayPrefs=normalizeDisplay({...displayPrefs,theme:t.value});studioRefresh();}
  else if(t.id==='studio-layout'){displayPrefs=normalizeDisplay({...displayPrefs,layout:t.value});studioShowView(primaryStudioView());studioRefresh();}
  else if(t.id==='studio-autoclimb'){displayPrefs=normalizeDisplay({...displayPrefs,autoClimb:t.checked});studioRefresh();}
  else if(t.id==='studio-profile'){displayPrefs={...displayPrefs,profile:t.checked};studioRefresh();}
  else if(t.hasAttribute('data-map-field'))changeMapSlot(+t.dataset.mapField,+t.value);
  else if(t.hasAttribute('data-studio-field')){
    const i=+t.dataset.studioField,fields=[...displayPrefs.fields],old=fields[i],value=+t.value;
    if(value&&fields[1-i]===value)fields[1-i]=old;
    fields[i]=value;displayPrefs=normalizeDisplay({...displayPrefs,fields});studioRefresh();
  }
  else if (t.hasAttribute('data-fit-vp')) {
    setFitVp(t.checked);
    const message = dialog.querySelector('.garmin-next');
    if (message) message.hidden = true;
  }
  else if (t.dataset.exp) { S.exp[t.dataset.exp] = t.checked; saveLast(); const fn = document.getElementById('fitnote'); if (fn) fn.textContent = fitNote();
    if (t.closest('[data-fit-alerts]')) refreshFitAlerts(`[data-exp="${t.dataset.exp}"]`);
  }
  else if (t.hasAttribute('data-exp-cat')) { S.exp.climbCat = +t.value; saveLast(); refreshFitAlerts('[data-exp-cat]'); }
  else if (t.dataset.expn) { S.exp[t.dataset.expn] = +t.value; update(); if(dialog.querySelector('[data-fit-planner]')){S.open['fit-gpx']=true;openFitMenu();dialog.querySelector('[data-expn]')?.focus();} }
});
document.addEventListener('input', (e) => {
  if(e.target.id==='lib-search'){LIB_QUERY=e.target.value;refreshLibraryList();return;}
  if (['race-pos','race-delay'].includes(e.target.id)) updateRacePreview();
  else if (e.target.id === 'expname') { S.exp.name = e.target.value; saveLast(); }
});

// Arrastrar un .gpx o .fit sobre la página (ordenador)
document.addEventListener('dragover', (e) => e.preventDefault());
document.addEventListener('drop', (e) => { e.preventDefault(); const f = e.dataTransfer?.files?.[0]; if (f) readFile(f); });

// Si se vuelve a abrir con la última ruta a medias, se sigue en el mismo paso
renderHome();
sharedFromHash();
analyticsUi=createAnalyticsUI({dialog,toast,ic,version:APP_VERSION,recentRoutes:()=>libraryRoutes(),calRows:timeRows,
  currentStrategy:()=>S.track&&S.stage==='plan'?S:store.get(K_LAST,null),recentPlan,
  onMtb:refreshMtbHistory,onReportDelete:(r,p)=>{if(p?.routeId)store.set(K_ANALYTICS,hubAnalytics().filter(x=>x.id!==p.routeId||x.at!==r.at));if(S.cmp?.calibrationReport?.id===r.id)S.cmp=null;},writeCal:rows=>store.set(K_TIME_CAL,rows),onCal:()=>{if(['plan','strategy'].includes(S.stage)&&S.track){retime();update();}void refreshMtbHistory();},homeRefresh:refreshAnalyticsHome});
refreshAnalyticsHome();
void refreshMtbHistory();
const libraryReady=libraryInit();
void libraryReady.then(cloudBoot);
document.addEventListener('change',e=>{
  if(!e.target.matches('[data-usage-choice]'))return;
  if(!usage.choose(e.target.checked))toast('No se pudo guardar la preferencia en este navegador.',true);
  for(const field of document.querySelectorAll('[data-usage-choice]'))field.checked=usage.enabled();
});
usage.visit();
if(usage.channel==='garmin'&&!location.hash&&!dialog.open){
  garminWelcome({ic,usageChoice:usage.choice(),
    demo:async()=>{await hubChoose('race',true);simulateRace(true);},
    create:()=>document.getElementById('file').click(),
    setup:()=>hubChoose('race')
  });
}
if(usage.channel!=='directo'){
  const clean=new URL(location.href);
  clean.searchParams.delete('origen');
  history.replaceState(history.state,'',clean);
}
window.addEventListener('hashchange', sharedFromHash); // enlace pegado en la misma pestaña
