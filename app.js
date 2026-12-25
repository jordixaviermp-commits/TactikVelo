// Planificar ruta: interfaz. Las reglas están en logic.js; el tiempo viene de Open-Meteo y el mapa de OpenStreetMap.
import * as R from './logic.js';
import { parallelMtb, mtbPanel, mtbSnapshot, mtbTrailSelector, withMtbTrail } from './mtb-planner.js';
import { effortBlocks, effortDemand, delayEffort } from './drink-effort.js';
import { engineFold, engineTable } from './engine-fold.js';
import { engineReason } from './engine-reasons.js';
import { engineAdvice, engineComparison, engineGuide, engineTraits, groundParts, ownErrors, recommendEngine, trailTime } from './engine-compare.js';
import { confidenceBody, confidenceFold, confidencePath, confidenceView } from './confidence-panel.js';
import { parallelMotion, motionPanel, companySelector, withCompany } from './motion-planner.js';
import { ignElevation } from './terrain-ign.js';
import { surfaceTiles } from './surface-tiles.js';
import { ensemblePoints, ensembleUrl, ensembleMembers } from './wind-ensemble.js';
import {fetchArome, withArome} from './wind-arome.js';
import { matchGround, motionSnapshot, windDoubt, isRoad } from './motion-engine.js';
import { mtbJunctions } from './mtb-route.js';
import { mtbPositionOK } from './mtb-navigation.js';
import * as Wizard from './strategy-config.js';
import { strategyStepHtml } from './strategy-step.js';
import { editorHtml, bindEditor, applyEditor } from './strategy-editors.js';
import {strategyStatus, departureOptions, selectScenario, calibrationEvidence} from './strategy-engine.js';
import { setupAppUpdates } from './app-update.js';
import { WATER_SWEAT, waterProfiles, initialAutonomyMs, waterScenarios, waterPanel, weatherWaterScenario, weatherWaterNotice, weatherDemandProfile, delayWeatherProfile, climateStockRunOut, mergeClimateCoverage, profileIntervalDemand } from './water-comparison.js';
import { waterMapCoverage, waterMapSource, createWaterMap } from './water-map.js';
import { setRouteHabits, routeFoods, habitsSummary, renderHabits } from './nutrition-habits.js';
import { tyreOptions, positionOptions, descentOptions, riderDescent, gearText } from './bike-setup.js';
import { normalizeHabits, RIDER_KEY, BIKE_TYPES, BIKE_SUBTYPES, OUTINGS, PRIORITIES, PREFERRED_PRIORITY, normalizeGarage, decideGarageSync, snapshotBike, routeProfile, outingConfig } from './rider-profile.js';
import { precisionStudy, precisionColors, precisionCalibration, precisionTimeline } from './precision-engine.js';
import { workCurve, workAt, workPlanHtml } from './work-plan.js';
import { scheduleFuel, effectiveWorkConfig, autoCadence } from './work-fuel.js';
import { hydrationReminders, portionTag, portionName } from './hydration-reminders.js';
import { strategyFor, firstChoice, workPreference, cadenceText, workForm, bindWorkForm } from './work-settings.js';
import { savedRace, storeRace, createRace, removeRace, courseStops, sameStrategyReview } from './race-event.js';
import { openRaceMobile } from './race-mobile.js';
import { climbNote, climbDetail, windNote, wallNote, minutes } from './book-edit.js';
import { openRouteBook } from './book.js';
import { openSheet as openDetail } from './sheet-view.js';
import { nutriFace } from './nutri.js';
import { aguaFace } from './agua.js';
import { ritmoFace } from './ritmo.js';
import { rutaFace, joinCells } from './ruta.js';
import { tiempoFace } from './tiempo.js';
import { avisosFace } from './avisos.js';
import { windFlow } from './wind-flow.js';
import { fillCells, longCells } from './book-layers.js';
import { pathSketch, savePaths, clearPaths } from './en-ruta-paths.js';
import { showRaceSimulator } from './race-simulator.js';
import { buildCourseFit, fitPlanSchedule, CAT_ICON, CP_RANK, MAX_COURSE_POINTS, plannerCoursePoints, confirmedTurn } from './fit.js';
import { buildRacePlan, raceReference, raceDeltaLabel } from './race-plan.js';
import { MAP_FIELDS, mapSlots, DISPLAY_FIELDS, DISPLAY_PRESETS, normalizeDisplay, displayProfile, displayCues, displayTerrain, displayTerrainAt, encodeTerrainDisplay, encodeDisplay, decodeDisplay, nextDisplayCue } from './display-studio.js';
import { freezePlan, analyzeRide, calibrationReview, fingerprint, clock as analyticsClock, delta as analyticsDelta } from './analytics.js';
import { approvedMtb, approvedMotion, learningHistory } from './analytics-learning.js';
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
const APP_VERSION = 'v154';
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
const derivedMode = mode => mode==='precision'||mode==='mtb'||mode==='road'||mode==='motion';
// La dificultad de los senderos afina los dos motores que distinguen el terreno.
const trailEngine = (key,pace=S.pace) => pace?.profile==='mtb'&&(key==='mtb'||key==='motion');
const availableModes = (pace=S.pace) => Object.keys(REFERENCES).filter(k=>k==='mtb'?pace?.profile==='mtb':k!=='road'||isRoad(pace));
// Cada motor de terreno tiene su propia opción: la dificultad de los senderos o la compañía en carretera.
const enginePace = (key,choice,pace=S.pace) => key==='road'?withCompany(pace,choice.company):trailEngine(key,pace)?withMtbTrail(pace,choice.mtbTrail):pace;
// Las rutas anteriores conservan sus ajustes hasta una elección explícita.
// Compartir puede usar una referencia alternativa sin mover el plan guardado.
const plannerMode = () => S.exp?.engine||S.exp?.reference||'central';
const engineName = () => REFERENCES[S.exp?.engine]||'Automático';
const logisticsLabel = () => S.exp?.engine?engineName():'Conservador';
function selectEngine(exp,key){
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
let mtbHistory=[], motionHistory=[], mtbGeneration=0;
async function refreshMtbHistory(){
  const generation=++mtbGeneration;
  const [reports,plans]=await Promise.all([analyticsUi.history(),routeDB.all('plans').catch(()=>[])]);
  if(generation!==mtbGeneration)return;
  mtbHistory=approvedMtb(reports,plans).map(({mtb,at,elapsed,work})=>({mtb,at,elapsed,work:{trackId:work?.trackId}}));
  const learned=motionHistory.length;
  motionHistory=approvedMotion(learningHistory(plans,reports,timeRows()));
  if((S.pace?.profile==='mtb'||learned||motionHistory.length)&&S.track&&!S.raceView){
    if(['mtb','road','motion'].includes(S.exp?.engine)&&['plan','strategy'].includes(S.stage)){
      WMEMO=null; BKEY=null; retime(); update();
    }else bookRefresh();
  }
}
function mtbFor(){
  if(S.pace?.profile!=='mtb'||!S.track||!S.tl)return null;
  return parallelMtb({track:S.track,tl:S.tlCentral||S.tl,pace:paceNow(),start:S.start,surfaces:surfSegs(),quality:surfQuality(),reports:mtbHistory});
}
// El Motor Opus 5.6 y el Motor Road 2.0 parten del ritmo elegido, no del horario central: de él solo toman las paradas.
function motionFor(engine='motion'){
  if(!S.track||!S.tl||!S.pace)return null;
  return parallelMotion({engine,track:S.track,tl:S.tlCentral||S.tl,pace:paceNow(),start:S.start,samples:S.samples,
    response:S.wx&&S.wxKey===wxKeyNow()?S.wx:null,rides:motionHistory,
    surfaces:surfSegs,ground:groundSegs,deps:[S.surf,S.sources?.ground,S.sources?.surface]});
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
  if(S.exp?.engine===engine||open)askGusts();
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
const editTurnButton = (w,i) => w.type==='cruce' && !w.poi
  ? `<button type="button" class="linkbtn" data-act="edit-turn" data-i="${i}">${confirmedTurn(w)?'Editar giro':'Indicar giro'}</button>` : '';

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
  eyemenu: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  sharemenu: 'M6 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM18 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM18 16a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM8.6 10.5l6.8-4M8.6 13.5l6.8 4',
  downloadmenu: 'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
  clockmenu: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 6v6l4 2',
  foldmenu: 'M4 12h16M12 2v7m-4-4 4 4 4-4M12 22v-7m-4 4 4-4 4 4',
  unfoldmenu: 'M4 20 20 4M4 13v7h7M13 4h7v7',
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
  if (Object.hasOwn(REFERENCES,saved?.reference)) {
    exp.reference = saved.reference;
    if(saved.vpOff===true)exp.vpOff=true;
  }
  if(Object.hasOwn(REFERENCES,saved?.engine)){
    exp.engine=saved.engine;
    exp.reference??=exp.engine;
  }
  if(saved?.vpOff===true)exp.vpOff=true;
  return exp;
}
const initialRouteState=()=>({
  id: null, name: '', raw: null, reversed: false, track: null, climbs: [], samples: [], tl: null, etas: [], along: null,
  surf: null, sLoading: false, sErr: '', sProg: '',
  eleSrc: 'file', dem: null, demLoading: false, demErr: '', fountains: null, fLoading: false, fErr: '', services: null, svLoading: false, svErr: '', svProg: '', svKind: 'todos', svQ: '', showServ: false,
  climbSel: null,
  start: paramStart() || defaultStart(), stage: 'setup', range: null, climbView: 'medianas', profColor: 'subidas',
  pace: { ftp: 250, rider: 72, bike: 8, profile: 'road_endurance', intent: 'z2', pFlat: 200, pClimb: 220, pDown: 100, drift: { on: false, afterH: 4, afterKm: 100, pct: 5 }, refillMin: 5, stopMin: 10, terrain: 'road', ok: { ftp: false, pFlat: false, pClimb: false, rider: false, bike: false, profile: false } },
  wx: null, wxKey: '', wxErr: '', wxStale: null, wxLoading: false,
  view: 'sencilla', mode: 'viento', arrowsKm: 4, wps: [], addingWp: false,
  feeding: false, gph: 80, gphAuto: false, every: 30, feedOnMap: true, feedMode: 'smart', custom: null,
  cnames: {}, // nombres de puertos puestos a mano, por la posición de la cima
  fuel: null, // avituallamiento de la ruta: bidones, rellenos, lo que se lleva y las tomas (null = por defecto)
  exp: exportSettings(), walls: [], wallsWhy: '', cursorD: null, riskOff: {},
  charts: ['viento', 'temp', 'lluvia'], tCursor: null,
  profAxis: 'km', showFont: true, showKm: false, zoomOn: false, zoomW: 5, zoomLock: null,
  mapFood: true, mapWps: true, mapClimbs: true, mapArrows: true, windAnim: false, open: {},
});
let S=initialRouteState();
let meMarker = null;
let map = null, mapLayer = null, arrowLayer = null, wallLayer = null, kmLayer = null, dirLayer = null, cursorMarker = null, fitted = false;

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
function saveLast() {
  if(S.raceView||S.stage==='strategy')return true;
  if(!S.id)return;
  const timeline=S.track&&S.tl?stepTimeline():null;
  const plan = { id: S.id, sources:S.sources, routeFormat:S.routeFormat, exp: S.exp, workKj: routeWork(timeline)?.total ?? null, start: S.start, strategyLock:!!S.strategyLock, strategyRevision:S.strategyRevision||null, pace: S.pace, outing:S.outing, priority:S.priority, bikeChoice:S.bikeChoice, eleSrc: S.eleSrc, demFrom:S.demFrom||null, stage: S.stage, range: S.range, rangeArchive:S.rangeArchive, climbView: S.climbView, profColor: S.profColor, reversed: S.reversed, wps: S.wps,
    gph: S.gph, gphAuto: S.gphAuto===true, every: S.every, feeding: S.feeding, view: S.view, mode: S.mode, charts: S.charts, riskOff: S.riskOff, profAxis: S.profAxis, showFont: S.showFont, showServ: S.showServ, showKm: S.showKm, feedOnMap: S.feedOnMap, zoomOn: S.zoomOn, zoomW: S.zoomW, mapFood: S.mapFood, mapWps: S.mapWps, mapClimbs: S.mapClimbs, mapArrows: S.mapArrows, windAnim: S.windAnim, open: S.open, feedMode: S.feedMode, fuel: S.fuel, cnames: S.cnames, cutoffs:S.cutoffs, arrivalGoal:S.arrivalGoal, exported:S.exported, summary: timeline ? { total: timeline.total, gain: S.track.hasEle ? S.track.gain : null } : null };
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
  if(!saveRouteRecord({...existing,id,name,pts,dem,at:Date.now()}))toast('El track no cabe en el almacenamiento local. Exporta una copia.',true);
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
  closePfull(); if (S.enruta) enrutaExit({silent:true});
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
  S.wallsWhy = R.wallsUnavailable(S.track, S.eleSrc);
  S.walls = S.wallsWhy ? [] : R.findWalls(S.track.points);
  S.samples = R.samplePoints(S.track.points);
  retime();
}
const officialOnly = () => S.fuel?.officialOnly === true;
const dwellsNow = () => (S.wps || []).filter((w) => w.stop > 0 && (!officialOnly() || (w.type==='oficial' && !w.poi && w.d>0 && w.d<S.track.distance))).map((w) => ({ d: w.d, min: w.stop }));
const watts = () => R.paceWatts(S.pace);
/** El ritmo que recibe el motor: con la potencia propia de cada subida situada en el tramo y el sentido actuales. */
// Mismo objeto mientras no cambie nada: los motores lo usan como clave de su caché.
let PACE_NOW = {};
const paceNow = () => {
  if (!S.pace?.climbs?.length) return S.pace;
  const key = JSON.stringify([S.pace, S.surfOffset || 0, !!S.reversed]);
  if (PACE_NOW.key !== key) PACE_NOW = { key, pace: R.resolveClimbs({ ...S.pace }, { off: S.surfOffset || 0, rev: S.reversed }) };
  return PACE_NOW.pace;
};
const paceOpts = () => R.paceTimeline(paceNow(), dwellsNow(), { surfaces: surfSegs() });
const paceText = () => { const w = watts(); return `${w.flat} W en llano, ${w.climb} W en subidas, ${S.pace.rider + S.pace.bike} kg`; };
/** Línea técnica bajo el título: intención, vatios y FTP. */
/** Selector del control de Ritmo que tiene el foco, para devolvérselo al repintar (cabecera y pantalla previa). */
const paceFocusKey = (ae) => (!ae ? null : ae.hasAttribute('data-garage-select')?'[data-garage-select]':ae.hasAttribute('data-setup-outing')?'[data-setup-outing]':ae.hasAttribute('data-setup-priority')?'[data-setup-priority]':ae.dataset.profile ? `[data-profile="${ae.dataset.profile}"]` : ae.dataset.intent !== undefined ? '[data-intent]' : ae.dataset.driftOn !== undefined ? '[data-drift-on]' : ae.dataset.pace ? `[data-pace="${ae.dataset.pace}"]` : ae.dataset.drift ? `[data-drift="${ae.dataset.drift}"]` : ae.dataset.stopsel ? `[data-stopsel="${ae.dataset.stopsel}"]` : null);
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
const planTime = () => planTimeline().t;
const mealTimeline = () => planContext?S.tl:planTimeline();
const clockDuration = (ms, round = Math.round) => {
  const m = round(ms / 60000);
  return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
};
const arrivalMax = () => {
  return pvClock(S.start + planTotal());
};
const rangeText = () => S.exp?.engine?engineName():S.timeRange ? 'Rango: '+clockDuration(S.timeRange.fastTotalMs, Math.floor)+' – '+clockDuration(S.timeRange.slowTotalMs) : '';
const durationSub = () => '<span class="num time-range">'+rangeText()+'</span>'+(S.timeRange?.stopMinutes > 0 ? '<span class="num time-range">Mov. '+clockDuration(S.timeRange.baseTimeSec*1000)+' + '+int(S.timeRange.stopMinutes)+' min</span>' : '');
const conservativeNote = () => '<p class="hint conservative-note">'+(S.exp?.engine?engineName():'Tiempo conservador')+' · <span class="num">'+clockDuration(planTotal())+'</span></p>';
/** Paradas de rellenar de ahora ([{ d, min }]): solo con el avituallamiento activo y `refillMin` > 0. Se calculan con el tiempo base. */
const refillStopList = () => withBase(() => (S.feeding && S.pace.refillMin > 0 ? R.refillDwells(refillsNow().map((r) => r.d), dwellsNow(), S.pace.refillMin) : []));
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
  S.exp?.engine === 'mtb' && S.pace.profile === 'mtb' && movingMs > 0 ? { movingMs, share: R.offroadShare(surfSegs()) } : null;
const carbHtml = () => {
  const L = S.load;
  if (!L) return '';
  const trail = trailFuel(L.movingMs), sg = R.carbSuggest(S.pace, L, trail), kj = `${int(L.kJ)} kJ est.`;
  if (!sg) return `<p class="carbsug"><span class="eyebrow">Sugerido</span>Pon tu FTP en Ritmo y te sugiero los g/h según tu intensidad real <span class="num">(${kj})</span>.</p>`;
  const who = sg.byIF ? `tu intensidad (IF ${new Intl.NumberFormat('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(L.if)})` : R.INTENTS[sg.intent].short;
  const range = `${sg.lo}–${sg.hi}${sg.plus ? '+' : ''} g/h`, inside = S.gph >= sg.lo && (sg.plus || S.gph <= sg.hi);
  const offKm = trail ? trail.share * S.track.distance / 1000 : 0;
  const short = L.movingMs < 3600000 ? ' En salidas de menos de una hora el plan apenas pone tomas.' : '';
  const tail = !S.pace.ok?.ftp && S.pace.intent !== 'custom' ? ' <small>FTP sin confirmar</small>' : '';
  return `<div class="carbsug"><span class="eyebrow">Sugerido para ${esc(who)}</span><b class="num">${range}</b> <span class="num">(${kj})</span>${tail}
    ${trail ? `<p class="hint">${sg.lift ? `Incluye <span class="num">+${sg.lift} g/h</span> por salida larga fuera de asfalto. ` : ''}Manejar la bici en <span class="num">${int(offKm)} km</span> sin asfalto gasta unas <span class="num">${int(R.MTB_FUEL.kcal * S.pace.rider * offKm)} kcal</span> que los vatios no miden (estimación${S.tl.surface?.coverage < .5 ? ', con el firme sin confirmar' : ''}).</p>` : ''}
    ${inside ? `<p class="hint">Tu objetivo de <span class="num">${S.gph} g/h</span> ya está en ese rango.${short}</p>` : `<div class="row"><button type="button" class="btn small" data-act="gph-suggest" data-v="${sg.mid}">Aplicar <span class="num">${sg.mid} g/h</span></button></div>${short ? `<p class="hint">${short.trim()}</p>` : ''}`}</div>`;
};
// Cada pasada parte del escenario central original. El estudio MTB y el 2.0
// jamás se encadenan, y el conservador sigue disponible para comparar.
function applyTimelines(pair,validWx){
  Object.assign(S,{tl:pair.tl,etas:pair.e,along:pair.a,timeRange:pair.range,
    tlCentral:pair.tl,etasCentral:pair.e,alongCentral:pair.a,
    tlSlow:pair.slow,etasSlow:pair.se,alongSlow:pair.sa});
  if(S.exp.reference==='mtb'&&S.pace.profile!=='mtb')S.exp.reference=S.exp.engine||'central';
  if(S.exp.reference==='road'&&!isRoad(S.pace))S.exp.reference='central';
  const engine=S.exp.engine;
  if(!engine||engine==='central')return;
  const tl=referenceTimeline(engine);
  if(!tl){
    selectEngine(S.exp,'central');
    if(!S.raceView&&!S.evaluating)toast('Motor no disponible para esta bici o ruta. Se ha aplicado Central.',true);
    return;
  }
  const etas=engine==='slow'?pair.se:S.samples.map(q=>S.start+R.timeAt(S.track.points,tl.t,q.d));
  const along=engine==='slow'?pair.sa:validWx?R.weatherAlong(S.samples,etas,S.wx):null;
  Object.assign(S,{tl,etas,along});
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
  if(S.pace.profile!=='mtb' && S.pace.mtbTrail)S.pace=withMtbTrail(S.pace,'auto');
  if(S.pace.company && !isRoad(S.pace))S.pace=withCompany(S.pace,'solo');
  const P = S.track.points, base = dwellsNow(), validWx = S.wx && S.wxKey === wxKeyNow();
  const calculate = dwells => scenariosFor(dwells,validWx?S.wx:null);
  const b = calculate(base);
  applyTimelines(b,validWx);
  // El motor MTB necesita la duración para fijar los hidratos.
  syncCarbTarget();
  // Decidir los rellenos sobre el mismo motor, sin el tiempo de esos
  // rellenos. Las pausas reales se incorporan una sola vez, al final.
  Object.assign(S,{tlBase:S.tl,etasBase:S.etas,alongBase:S.along,
    tlBaseSlow:b.slow,etasBaseSlow:b.se,alongBaseSlow:b.sa});
  const stops=refillStopList();
  if(stops.length)applyTimelines(calculate([...base,...stops]),validWx);
  S.stopsKey = JSON.stringify(stops);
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
async function fetchWeather() {
  if (S.sources?.weather===false || !S.track || ROUTE_CTL.signal.aborted) return;
  weatherCtl?.abort();
  const wasLoading = S.wxLoading;
  S.wxLoading = false;
  const from = startOfDay(S.start), to = startOfDay(S.start) + 86400000 + planTotal();
  const key = wxKeyNow();
  if (key === S.wxKey && S.wx && !S.wxStale) {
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
    const samples = S.samples, general = fetch(`${R.forecastUrl(samples, from, to)}&daily=sunrise,sunset`, { signal });
    const arome = fetchArome(samples, from, to, { signal }), res = await general;
    let json = await res.json();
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
  return short>0?['Faltan',int(short)+' g','diferencia pequeña','']:['Sin cubrir','0 g','todo cuadra',''];
}
/** Inventario de salida: qué va en la bici y qué en cada bolsillo. Una sola fuente para la sección 4 y la vista rápida. */
const K_INV = (id) => `tv-inv-${id}`, K_POCKETS = 'tv-bolsillos';
/** ¿Quiere el reparto por bolsillos? Es opcional y viene apagado: por defecto, una sola lista de lo que va en el maillot. */
const pocketsOn = () => store.get(K_POCKETS, false) === true;
function invData() { return withPlan(() => invDataPlan()); }
function invDataPlan() {
  const tomas = S.feeding ? feeding() : [], picks = picksNow();
  const F = fuel(), refHc = F.refillWith === 'igual' ? F.bottles.some((b) => !b.pick && b.hc > 0) : (foodsById()[F.refillWith]?.hc || 0) > 0;
  const stops = [...picks.map((x) => x.ms), ...(S.feeding && refHc ? [...refillsNow().map((r) => r.ms), ...stationRefills().map((x) => x.ms)] : []), ...tomas.filter((t) => t.items.some((i) => i.id === R.AVIT_FOOD.id)).map((t) => t.ms)].filter((x) => x > 0);
  // lo que bebes de cada origen (al salir, recargas, bidones que coges): es lo que cuenta el plan de ingesta
  let drinkBySrc = null;
  if (S.feeding) {
    drinkBySrc = { start: { hc: 0, na: 0 }, refill: { hc: 0, na: 0 }, pick: { hc: 0, na: 0 } };
    for (const l of drinkObj().legs) { const o = drinkBySrc[l.src]; if (o) { o.hc += l.hc * (l.ms1 - l.ms0); o.na += l.na * (l.ms1 - l.ms0); } }
  }
  return R.inventory({ tomas, bottles: bottleGroups(), picks, sachets: powderSachets(), totalMs: S.tl.total, gph: S.gph, firstStopMs: stops.length ? Math.min(...stops) : null, byPocket: pocketsOn(), drinkBySrc });
}
function invRows(inv) {
  const rows = [];
  inv.bike.bottles.forEach((g) => rows.push({ id: g.id, zone: 'bici', text: `<b class="num">${g.n}×</b> bidón de <span class="num">${g.ml} ml</span> · ${g.hc ? `<span class="num">${int(g.hc)} g</span> de hidratos` : 'agua sola'}${g.na ? ` · <span class="num">${int(g.na)} mg</span> de sodio` : ''}` }));
  inv.bike.picks.forEach((x, i) => rows.push({ id: `k-${i}`, zone: 'coger', text: `Bidón de <span class="num">${x.ml} ml</span> que coges ${x.name ? `en ${esc(x.name)} ` : ''}(km <span class="num">${km(x.d)}</span>) · ${x.hc ? `<span class="num">${x.hc} g</span> de hidratos` : 'agua sola'}${x.na ? ` · <span class="num">${x.na} mg</span> de sodio` : ''}` }));
  inv.pockets.forEach((pk) => pk.items.forEach((it) => rows.push({ id: `p-${pk.key}-${it.id}`, zone: pk.key, text: `<b class="num">${it.n}×</b> ${esc(it.name)}` })));
  if (inv.bike.sachets) rows.push({ id: 'sobres', zone: 'recarga', text: `<b class="num">${inv.bike.sachets.n}×</b> sobre de recarga · ${briefingSachets(inv.bike)}` });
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
function waterLegsHtml() {
  return withPlan(() => {
    const drink = drinkObj(), P = S.track.points, ml = fuel().bottles.find(b=>!b.pick)?.ml || fuel().bottleSize || 600;
    const points = [...usedWaterNow(),...picksNow().map(p=>({...p,name:p.name || 'Recogida de bidón'}))];
    const legs = R.waterLegRequirements(S.tl.total,mlPerHour(),points,drink,ml,drinkEffort());
    const profile=climateAutoMode()?waterProfileNow():null;
    return '<details class="fact water-legs"><summary><b>Agua hasta cada parada</b></summary><p class="hint">Estimación logística por tramo; bidones equivalentes de '+ml+' ml.'+(profile?' Compara referencia fija y previsión por tramos.':'')+' Comprueba que las fuentes estén operativas y sean potables antes de salir.</p><ul class="plain">'+legs.map(l=>{
      const climate=profileIntervalDemand(profile,l.from,l.ms);
      return '<li class="'+(l.missingMl>1?'bad':'')+'"><span class="num">Hasta km '+km(l.d ?? P.at(-1).d)+'</span> · '+esc(l.name || 'Meta')+' · <span class="num">'+Math.ceil(l.needMl)+' ml / '+l.bottles+' bid.</span>'+(climate!==null?' · clima <span class="num">'+Math.ceil(climate)+' ml</span>':'')+(l.missingMl>1?' · faltan en referencia <span class="num">'+Math.ceil(l.missingMl)+' ml</span>':'')+'</li>';
    }).join('')+'</ul></details>';
  });
}
function invHtml(inv, compact = false) {
  if (officialOnly()) return officialLegsHtml();
  const rows = invRows(inv), st = inventoryState(rows);
  const zone = (z, title, sub) => { const l = rows.filter((r) => (Array.isArray(z) ? z : [z]).includes(r.zone)); return l.length ? `<section class="invcard"><h4>${title}${sub ? `<small class="num">${sub}</small>` : ''}</h4><ul class="gear">${l.map((r) => `<li class="grow"><label class="check"><input type="checkbox" data-inv="${esc(r.id)}" ${st.done[r.id] ? 'checked' : ''}><span class="gl">${r.text}</span></label></li>`).join('')}</ul></section>` : ''; };
  const t = inv.totals, bd = R.inventoryBreakdown(t), h = (n) => (n > 0 ? `${int(n)} g` : '0 g');
  const third = inventoryGap(t, bd);
  const score = `<div class="score invscore pv-priority" role="group" aria-label="Resumen de lo que llevas"><div class="sc"><span class="eyebrow">Llevas</span><b class="num">${h(t.hc)}</b><small>${int(t.na)} mg de sodio</small></div><div class="sc"><span class="eyebrow">Objetivo</span><b class="num">${h(t.objective)}</b><small>${t.stopHc ? `${h(t.stopHc)} en paradas` : `${S.gph} g/h`}</small></div><div class="sc${third[3]}"><span class="eyebrow">${third[0]}</span><b class="num">${third[1]}</b><small>${third[2]}</small></div></div>`;
  const bar = bd.parts.length ? `<div class="invbar" role="img" aria-label="${esc(bd.parts.map((x) => `${x.label}: ${x.g} g`).join(', '))}"${bd.drinkNote ? ` title="${esc(bd.drinkNote)}"` : ''}>${bd.parts.map((x) => `<i class="ib-${x.key}" style="flex:${x.g} 1 0"></i>`).join('')}</div>
    <ul class="invleg">${bd.parts.map((x) => `<li><i class="ib-${x.key}"></i>${esc(x.label)} <b class="num">${x.g} g</b></li>`).join('')}</ul>` : '';
  const note = bd.note ? `<p class="hint num invnote">${esc(bd.note)}</p>` : '';
  const dnote = bd.drinkNote && !compact ? `<p class="hint">${esc(bd.drinkNote)}</p>` : '';
  const toggle = compact ? '' : `<label class="check invtoggle"><input type="checkbox" data-inv-pockets ${inv.byPocket ? 'checked' : ''}> Organizar el maillot por bolsillos (izquierdo, derecho y central)</label>`;
  const water = S.feeding ? withPlan(() => {
    const d = drinkObj();
    return '<p class="hint">Agua prevista: <span class="num">'+nf1.format(d.need/1000)+' l</span> · '+logisticsLabel()+'.</p>'+(d.runOut !== null ? '<p class="bad">Falta agua desde el km <span class="num">'+km(R.distAtTime(S.track.points,S.tl.t,d.runOut))+'</span>. Confirma puntos de agua o cambia la ruta.</p>' : '')+waterLegsHtml()+failureHtml();
  }) : '';
  return `${score}${water}${!compact&&plannerPage==='f-lista'?'<div class="info-line"><button class="btn small" data-act="pack-copy">Copiar la lista</button><span data-info-anchor="guia-alimentos"></span></div>':''}${bar}${note}${dnote}${inv.warn ? `<p class="warn">${esc(inv.warn)}</p>` : ''}${(() => { const q = inv.plan; if (!q || q.tomas === q.carried) return ''; const w = [q.parada ? `${q.parada} se comen en paradas (te las dan allí)` : '', q.bebida ? `${q.bebida} son solo bebida` : ''].filter(Boolean).join(' y '); return `<p class="hint">El plan tiene ${q.tomas} tomas y ${q.carried} van en el maillot${w ? `: ${w}` : ''}.</p>`; })()}${toggle}<div class="invgrid">${zone(['bici', 'coger'], 'En la bici', 'bidones')}${inv.pockets.map((pk) => zone(pk.key, esc(pk.label.split(' · ')[0]), esc(pk.label.split(' · ')[1] || ''))).join('')}${zone('recarga', 'Recarga', 'sobres')}</div>${compact ? '' : '<p class="hint">Lo de las fuentes y el agua que coges va en «Bidones y agua». Si cambias una toma o un relleno, esta lista se rehace sola.</p>'}`;
}
/** Resumen de los datos ya existentes del inventario, sin modificar la estrategia. */
function briefingTotalsHtml(inv) {
  const t=inv.totals, totals=R.inventoryBreakdown(t), parts=totals.parts.filter(p=>p.key!=='falta');
  const note=totals.gap ? 'Faltan '+int(totals.gap)+' g para el objetivo'
    : totals.extra ? int(totals.extra)+' g sobre el objetivo'
    : t.objective ? 'Objetivo de '+int(t.objective)+' g' : 'Sin objetivo fijado';
  return `<div class="br-plan-title"><b>Consumo en ruta</b><small>${t.stopHc?'Sin incluir paradas':S.exp?.engine?engineName():'Plan conservador'}</small></div><div class="briefing-totals" role="group" aria-label="Consumo previsto en ruta, sin aportes de las paradas">
    <div><span class="eyebrow">Hidratos previstos</span><b class="num">${int(t.hc)} <small>g</small></b></div>
    <div><span class="eyebrow">Sodio previsto</span><b class="num">${int(t.na)} <small>mg</small></b></div>
  </div>${parts.length? `<details class="briefing-breakdown" data-sec="briefing-breakdown" ${isOpen('briefing-breakdown',false)?'open':''}><summary><b>Desglose de hidratos</b><small class="planner-note">${note}</small><span>Detalles</span></summary>
    <ul class="briefing-parts">${parts.map(p=>`<li><span><i class="ib-${p.key}"></i>${esc(p.label)}</span><b class="num">${int(p.g)} g</b></li>`).join('')}</ul>${totals.drinkNote?'<p class="hint">'+esc(totals.drinkNote)+'</p>':''}</details>`:''}`;
}
// El plan conservador alimenta tanto Bidones como el Brífing. Nunca sumar el
// líquido que se recoge en ruta a los bidones que se preparan en casa.
function briefingWater(inv) {
  return withPlan(()=>{
    const official=officialOnly(), assessment=waterAssessment();
    const profile=assessment.integrated?waterProfileNow():null;
    const rate=mlPerHour(), total=S.tl.total;
    const load=official?officialCapacity():inv.bike.bottles.reduce((v,b)=>v+b.n*b.ml,0);
    const points=assessment.points.filter(p=>!p.unavailable);
    const first=points[0], until=first?.ms??total;
    const demand=ms=>Math.max(effortDemand(drinkEffort(),rate,0,ms),profileIntervalDemand(profile,0,ms)??0);
    return {official,assessment,points,load,first,rate,total,
      need:demand(total), firstNeed:official?Math.ceil(demand(until)):demand(until), firstD:first?.d,
      autonomy:assessment.over?null:initialAutonomyMs(load,rate,profile,drinkEffort())};
  });
}
function briefingVolume(ml) {
  if(!Number.isFinite(ml))return '—';
  const rounded=Math.ceil(ml);
  return rounded<1000 ? rounded+' ml' : (rounded/1000).toLocaleString('es-ES',{maximumFractionDigits:3})+' L';
}
// Las cantidades de preparación son exactas. El consumo es una previsión.
function briefingEstimate(ml) {
  return briefingVolume(Math.ceil(ml/10)*10);
}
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
  const icon=`<svg class="br-bottle" viewBox="0 0 32 64" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M12 7V2h8v5M6 13V7h20v6M6 13h20l3 6v8l-3 4v6l3 4v16q0 5-5 5H8q-5 0-5-5V41l3-4v-6l-3-4v-8z"/><path d="M8 45h16v12H8zM8 21h16v4H8z" fill="currentColor" stroke="none"/><path d="M11 31h10m-10 5h10"/></svg>`;
  const destination=first?[(first.ml!=null?'Recogida':'Recarga'),first.name||first.font].filter(Boolean).join(' · '):'Sin recargas previstas';
  const info=first?'km '+km(first.d)+' · '+hm(S.start+first.ms)+' · '+(first.confirmed?'Agua registrada':'Sin confirmar'):
    m.autonomy==null?'Revisar capacidad':'Autonomía estimada · '+dur(m.autonomy);
  let problem=w.over?'Hay más bidones que soportes disponibles.':waterStatusText(w);
  // Solo el primer tramo se puede comparar directamente con la carga de casa.
  const toSupply=first?firstNeed:need;
  if(w.state==='deficit'&&!w.over&&toSupply>load&&w.runOut!=null){
    const missing=(official&&first?toSupply:Math.ceil(toSupply/10)*10)-load;
    const kmOut=km(R.distAtTime(S.track.points,planTime(),w.runOut));
    problem='Faltan '+briefingVolume(missing)+(first?' hasta el km '+km(firstD):' hasta meta')+' · Se acaba en el km '+kmOut;
  }
  const warn=w.state!=='covered'?`<div class="br-water-warning ${w.state==='deficit'?'is-deficit':''}" role="status">${ic('warn')}<span>${esc(problem)}</span>${fuel().waterAck===waterAckKey(w)?'':`<button type="button" class="br-text" data-act="water-ack">Marcar leído</button>`}</div>`:'';
  return `<section class="br-water tv-panel pv-priority" aria-label="Bebida del plan">
    <div class="br-water-main"><div class="br-load"><span>${label}</span>
      <div>${official||!count?'':icon}<strong data-briefing-load>${briefingVolume(load)}</strong></div>
      <small>${esc(sub)}</small></div>
      <div class="br-demand">${first?`<div><span>${next}</span><b data-briefing-leg>${official?briefingVolume(firstNeed):briefingEstimate(firstNeed)}</b></div>`:''}
      <div><span>${first?'Total en ruta':'Previsto hasta meta'}</span><b data-briefing-need>${briefingEstimate(need)}</b></div></div>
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
function briefingProgress(rows,done){
  const home=rows.filter(r=>r.zone!=='coger');
  const prepared=home.filter(r=>done[r.id]).length;
  return {count:home.length,prepared,text:prepared+'/'+home.length,complete:home.length>0&&prepared===home.length};
}
function briefingMix(g) {
  const parts=[g.hc?int(g.hc)+(g.na?' g HC':' g de hidratos'):'',g.na?int(g.na)+(g.hc?' mg sodio':' mg de sodio'):''].filter(Boolean);
  return parts.join(' · ')||'Solo agua';
}
function briefingSachets({bottles,sachets}) {
  return bottles.length===1 ? briefingMix(sachets)+' por sobre' : 'Repite la mezcla de cada bidón';
}
function briefingGroup(title,items,st,detail='') {
  if(!items.length)return '';
  return `<section class="briefing-group"><h4>${esc(title)}${detail?`<small>${esc(detail)}</small>`:''}</h4>
    <ul class="gear">${items.map(i=>`<li class="grow"><label class="check">
    <input type="checkbox" data-inv="${esc(i.id)}" ${st.done[i.id]?'checked':''}>
    <span class="gl">${esc(i.name)}${i.info?`<small>${esc(i.info)}</small>`:''}</span>
    <b class="br-qty">×${esc(i.n)}</b></label></li>`).join('')}</ul></section>`;
}
function briefingPackHtml(inv,st,p) {
  const {bottles,sachets}=inv.bike;
  const bike=bottles.map(g=>({id:g.id,n:g.n,name:'Bidón de '+g.ml+' ml',
    info:briefingMix(g)+(g.n>1&&(g.hc||g.na)?' por bidón':'')}));
  const pockets=inv.pockets.map(pk=>briefingGroup(pk.label.split(' · ')[0],pk.items.map(it=>({
    ...it,id:'p-'+pk.key+'-'+it.id})),st,pk.label.split(' · ')[1]||int(inv.totals.pocketHc)+' g de hidratos')).join('');
  const mix=sachets?briefingSachets(inv.bike):'';
  return `<section class="briefing-pack tv-panel">
    <div class="briefing-head"><h3>Inventario de salida</h3>
      ${p.count?`<span class="br-count" aria-live="polite"><span data-briefing-label>${p.complete?'Preparado':'Preparación'}</span> <b class="num" data-briefing-progress>${p.text}</b></span>`:''}
    </div>
    ${p.count?`<progress aria-label="Líneas preparadas" max="${p.count}" value="${p.prepared}"></progress>`:'<p class="hint">No hay material de salida en este plan.</p>'}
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
  const lines=stops.map(p=>`<li><b>km ${km(p.d)} · ${hm(S.start+p.ms)}</b> ${esc(p.name||p.font||'Recarga')}<small>${esc(refillName())} · ${p.confirmed?'Agua registrada':'Sin confirmar'}</small></li>`).join('');
  const supplies=picks.map(({x,i})=>({id:'k-'+i,n:1,name:`km ${km(x.d)} · Bidón de ${x.ml} ml`,
    info:[x.name,briefingMix(x),m.assessment.points.find(p=>p.k===x.k)?.unavailable?'Sin agua':''].filter(Boolean).join(' · ')}));
  const schedule=[stops.length?stops.length+(stops.length===1?' recarga':' recargas'):'',
    picks.length?picks.length+(picks.length===1?' recogida':' recogidas'):'',served?int(served)+' g en paradas':''].filter(Boolean);
  const review=schedule.length?`<details class="planner-detail" data-sec="briefing-stops" ${isOpen('briefing-stops')?'open':''}>
    <summary><b>En ruta</b><small class="planner-note">${schedule.join(' · ')}</small><span>Detalles</span></summary>
    ${lines?`<ul class="br-stops">${lines}</ul>`:''}${briefingGroup('Recogidas en ruta',supplies,st)}
    ${served?`<p class="hint">En las paradas se cuentan aparte ${int(served)} g de hidratos.</p>`:''}
    ${plannerButton('f-paradas','Revisar paradas','br-text')}
  </details>`:'';
  const work=workSummary(true);
  return `<div class="br-more">${review}${briefingTotalsHtml(inv)}${work}
    ${S.climbs.length?`<details class="planner-detail"><summary><b>Última subida</b><span>Detalles</span></summary>${climbWork(S.climbs.at(-1))}</details>`:''}</div>`;
}
function briefingHtml() {
  const route=`<div class="br-route">${plannerIcon('route')}<b>${esc(S.name)}</b><span>${km(S.track.distance)} km · ${hm(S.start)}</span></div>`;
  if(!S.feeding&&!officialOnly())return `<div class="briefing-empty pv-priority">${route}<b>Inventario de salida</b>
    <p class="hint">Crea tu TactikVelo en modo Rápida o Completa para ver los bidones y la comida de esta ruta.</p>
    <button type="button" class="btn small" data-act="step-configure">Configurar estrategia</button></div>`;
  const inv=officialOnly()?null:invData(), m=briefingWater(inv);
  const top=briefingWaterHtml(m,inv);
  if(m.official)return `<section class="briefing br-official">${route}${top}<div class="tv-panel br-official-plan">
    <h3>Inventario de salida</h3><b>Hidratos del plan · ${int(officialGph()*m.total/3600000)} g</b>${officialLegsHtml()}</div></section>`;
  const rows=invRows(inv), st=inventoryState(rows), p=briefingProgress(rows,st.done);
  const t=inv.totals, sodium=inv.bike.bottles.reduce((n,b)=>n+b.n*b.na,0)+inv.pockets.reduce((n,pk)=>n+pk.items.reduce((a,i)=>a+i.n*i.na,0),0);
  const units=inv.pockets.reduce((n,pk)=>n+pk.items.reduce((a,i)=>a+i.n,0),0);
  const summary=`<div class="br-loaded" aria-label="Contenido al salir">
    <div><span>En el maillot</span><strong>${units} <small>${units===1?'ud.':'uds.'}</small></strong></div>
    <div><span>Hidratos al salir</span><strong>${int(t.bikeLoaded+t.pocketHc)} <small>g</small></strong></div>
    <div><span>Sodio al salir</span><strong>${int(sodium)} <small>mg</small></strong></div>
  </div>`;
  return `<section class="briefing" aria-label="Preparación de la salida">${route}
    <div class="br-start">${top}${summary}${inv.warn?`<p class="br-notice">${esc(inv.warn)}</p>`:''}</div>
    ${briefingPackHtml(inv,st,p)}${briefingRouteHtml(inv,m,st)}</section>`;
}

/** Equipo: ítems por la previsión + los de siempre (se pueden ocultar) + los tuyos. Las marcas valen solo para esa salida. */
const K_GEARB = 'tv-equipo-base', K_GEAR = (id) => `tv-equipo-${id}`;
const gearDay = () => new Date(S.start).toLocaleDateString('sv-SE');
function gearItems() {
  if (!S.track) return { items: [], st: { done: {}, manual: [] }, hidden: [], meteo: [] };
  const meteo = R.gearList({ along: S.along || [], climbs: S.climbs || [], points: S.track.points, t: S.tl?.t || null, sun: sunTimes(), start: S.start, end: S.start + (planTimeline()?.total || 0) });
  const hidden = store.get(K_GEARB, {}).hidden || [];
  const base = R.gearBase().filter((x) => !hidden.includes(x.id));
  const st = R.mergeGear(store.get(K_GEAR(S.id), null), [...meteo, ...base], gearDay());
  const manual = st.manual.map((m) => ({ id: m.id, label: m.label, why: '', crit: false, kind: 'manual' }));
  return { items: [...meteo, ...base, ...manual], st, hidden, meteo };
}
const saveGear = (st) => store.set(K_GEAR(S.id), st);
function gearHtml() {
  const { items, st, hidden, meteo } = gearItems();
  if (!items.length && !hidden.length) return '';
  const row = (x) => `<li class="grow${x.crit ? ' crit' : ''}"><label class="check"><input type="checkbox" data-gear="${esc(x.id)}" ${st.done[x.id] ? 'checked' : ''}><span class="gl">${esc(x.label)}</span></label>${x.why ? `<span class="gbadge num">${esc(x.why)}</span>` : ''}${x.kind === 'manual' ? `<button type="button" class="linkbtn" data-act="gear-del" data-id="${esc(x.id)}" aria-label="Quitar ${esc(x.label)}">Quitar</button>` : x.kind === 'base' ? `<button type="button" class="linkbtn" data-act="gear-hide" data-id="${esc(x.id)}" aria-label="Ocultar ${esc(x.label)}">Ocultar</button>` : ''}</li>`;
  const grp = (t, k) => { const l = items.filter((x) => x.kind === k); return l.length ? `<div class="lbl">${t}</div><ul class="gear">${l.map(row).join('')}</ul>` : ''; };
  const wxNote = S.along?.length ? '' : '<p class="hint">Sin previsión solo salen las luces y lo de siempre. Cuando llegue, se añade lo que pida el tiempo.</p>';
  return `${wxNote}
    <div class="row gearadd"><input id="gearnew" maxlength="40" placeholder="Batería externa Garmin" aria-label="Ítem nuevo"><button type="button" class="btn" data-act="gear-add">Añadir</button></div>
    ${meteo.length ? grp('Por la previsión', 'meteo') : '<p class="hint">Con la previsión de esta salida no hace falta nada extra.</p>'}${grp('Lo de siempre', 'base')}${grp('Lo tuyo', 'manual')}
    <div class="row"><button type="button" class="linkbtn" data-act="gear-clear">Desmarcar todo</button>${hidden.length ? `<button type="button" class="linkbtn" data-act="gear-show">Mostrar los ${hidden.length} ocultos</button>` : ''}</div>`;
}
function clothingHtml() {
  const t = clothTips();
  if (!t.length) return '';
  return `<div class="cloth"><div class="lbl">Qué ponerse<span data-info-anchor="cloth-orient"></span></div><ul class="tips">${t.map((x) => `<li class="tip ${x.level}"><b>${esc(x.title)}</b><small class="muted num">${x.d > 0 ? `km ${km(x.d)} · ` : ''}${hm(x.ms)}</small><p>${esc(x.text)}</p></li>`).join('')}</ul><p class="hint info" data-info="cloth-orient">Orientativo: ajústalo a lo friolero o caluroso que seas.</p></div>`;
}
/** Aviso cuando la previsión que se ve es la guardada (sin cobertura o mientras llega la nueva). */
const wxStaleNote = () => {
  if (!S.wxStale) return '';
  const old = Date.now() - S.wxStale > 6 * 3600000;
  return `<p class="${old ? 'warn' : 'hint'} wxstale">${S.wxLoading ? 'Actualizando… mientras, ' : ''}Previsión guardada el ${wxWhen(S.wxStale)}${old ? ': tiene más de 6 horas y puede haber cambiado' : ', puede haber cambiado'}.</p>`;
};
window.addEventListener('online', () => { if (S.track && S.stage === 'plan' && S.wxStale && !S.wxLoading) fetchWeather(); });

/** Altitud del modelo del terreno para el track: IGN en España y Open-Meteo (de 100 en 100 puntos) en el resto. */
async function fetchDem() {
  if (S.demLoading || !S.track) return;
  const { signal } = ROUTE_CTL;
  S.demLoading = true; S.demErr = ''; update();
  try {
    let d = 0;
    const pts = S.raw.map(([lat, lon], i) => { if (i) d += R.haversine(S.raw[i - 1][0], S.raw[i - 1][1], lat, lon); return { lat, lon, d }; });
    const fine = await ignElevation(pts, { signal });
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
    S.demFrom = fine ? 'ign' : 'om';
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
    S.svProg = `Buscando servicios en OpenStreetMap: trozo ${j + 1} de ${todo.length}…`; svStatus();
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
function svStatus() { const el = document.getElementById('svstatus'); if (el) el.innerHTML = S.svProg ? `<em>${esc(S.svProg)}</em>` : ''; }
/** Firme de la ruta (carretera, pista, sendero) desde OpenStreetMap, por trozos de ~30 km; se guarda por ruta y sentido. */
const K_SURF = 'tv-superficie';
const surfKey = () => `${S.id}|${S.reversed ? 'r' : 'n'}`;
async function fetchSurface(force = false, parent = ROUTE_CTL.signal) {
  if(force&&S.sources)S.sources.surface=true;
  if (S.sLoading || !S.full || S.sources?.surface===false || S.pendingSurface) return;
  S.surfaceAttempted=true;
  const cache = store.get(K_SURF, {});
  const have = cache[surfKey()], miss = (have?.segs || []).filter((g) => g.miss);
  if (!force && have && !miss.length) { S.surf = have; retime(); return update(); }
  const key = surfKey(), P = S.full.points, all = R.surfaceChunks(P);
  // si ya hay trozos buenos guardados, se conservan y solo se piden los que faltan (los trozos son siempre los mismos para una ruta)
  const resume = miss.length && miss.every((g) => all.some((c) => c[0] === g.d0 && c[1] === g.d1));
  const chunks = resume ? all.filter((c) => miss.some((g) => g.d0 === c[0] && g.d1 === c[1])) : all;
  SURF_CTL?.abort(); const ctl = childCtl(parent); SURF_CTL = ctl; const sig = ctl.signal;
  S.sLoading = true; S.sErr = ''; const result = { at: Date.now(), segs: resume ? have.segs.filter((g) => !g.miss) : [], quality: resume ? [...(have.quality || [])] : [] }; refreshDataNotices();
  if(resume&&have.detail)result.detail=[...have.detail];
  const topology=S.pace?.profile==='mtb';
  if(topology)result.junctions=resume?[...(have.junctions||[])]:[];
  if (resume && have.lite) result.lite = have.lite.filter(([a, b]) => !chunks.some((c) => c[0] === a && c[1] === b));
  const failed = []; let lastErr = '', down = false, kept = 0;
  for (let k = 0; k < chunks.length; k++) {
    if (sig.aborted || key !== surfKey()) return; // se ha cambiado de ruta o de sentido: quien lo cambia ya reinicia el estado
    S.sProg = `Buscando en OpenStreetMap qué es carretera, pista o sendero (unos 30 a 45 segundos por cada 30 km). Van ${k + 1} de ${chunks.length} trozo${chunks.length > 1 ? 's' : ''} de unos ${Math.round((chunks[0][1] - chunks[0][0]) / 1000)} km.`;
    surfStatus();
    const [d0, d1] = chunks[k];
    if (k && !down) await sleep(1500, sig); // sin prisa entre trozos: los servidores públicos limitan las consultas seguidas
    if (sig.aborted) return;
    // Si ya han fallado todos los servidores, el resto de la ruta no vuelve a esperarlos.
    let { json, error } = down ? { error: lastErr } : await overpassWithin(R.surfaceQuery(P, d0, d1, topology), MAP_WAIT, sig);
    if (!json && !sig.aborted) {
      down = true; lastErr = error;
      const inside = (g) => g.d0 >= d0 - 1 && g.d1 <= d1 + 1, old = resume ? [] : (have?.segs || []).filter(inside);
      if (old.some((g) => g.cls) && !old.some((g) => g.miss) && !have.lite?.some((c) => c[0] === d0 && c[1] === d1)) {
        // Lo guardado es más completo que el respaldo: se conserva.
        result.segs.push(...old); result.quality.push(...(have.quality || []).filter(inside));
        if (have.detail) (result.detail ||= []).push(...have.detail.filter(inside));
        if (topology) result.junctions.push(...(have.junctions || []).filter((d) => d >= d0 && d < d1));
        kept++; continue;
      }
      json = await surfaceTiles(P, d0, d1, { signal: sig });
      if (json) (result.lite ||= []).push([d0, d1]);
    }
    if (sig.aborted || key !== surfKey()) return; // cancelada: no se toca S.surf ni se guarda lo parcial (los trozos sin pedir no tendrían marca «miss»)
    if (!json) {
      // ese trozo queda «sin datos», pero se sigue con los demás
      result.segs.push({ d0, d1, cls: '', miss: 1 });
      failed.push(`km ${Math.round(d0 / 1000)}-${Math.round(d1 / 1000)}`); lastErr = error;
    } else {
      result.segs.push(...R.matchSurface(P, json.elements || [], d0, d1, { quality: result.quality }));
      // La misma respuesta trae el estado de cada pista. Lo usa el Motor Opus 5.6.
      (result.detail||=[]).push(...matchGround(P,json.elements||[],d0,d1).map(g=>({d0:Math.round(g.d0),d1:Math.round(g.d1),k:g.k})));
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
  S.sLoading = false; S.sProg = '';
  if (kept) { if (kept === chunks.length) result.at = have.at; toast('OpenStreetMap no contesta. Se mantiene el firme que ya tenías.', true); }
  result.segs.sort((a, b) => a.d0 - b.d0); result.quality.sort((a, b) => a.d0 - b.d0);
  result.detail?.sort((a,b)=>a.d0-b.d0);
  if (failed.length) S.sErr = `No se ha podido saber la superficie ${failed.length === all.length ? 'de ninguna parte de la ruta' : `de ${failed.join(', ')}`}. ${lastErr}. Lo que sí se ha bajado queda guardado: «Volver a buscar» pide solo lo que falta.`;
  // Un cálculo confirmado conserva su firme hasta que el ciclista acepte el cambio.
  const current=rawSurfaceSegments().filter(g=>g.cls), next=rawSurfaceSegments(result).filter(g=>g.cls);
  // La dificultad solo mueve el horario del motor MTB.
  const graded=S.exp?.engine==='mtb'&&JSON.stringify(surfQuality())!==JSON.stringify(surfQuality(result));
  // El Motor Opus 5.6 también depende del estado de cada pista, aunque la clase de firme no cambie.
  const detailed=[S.exp?.engine,S.exp?.reference].some(k=>k==='motion'||k==='road')&&JSON.stringify(S.surf?.detail||null)!==JSON.stringify(result.detail||null);
  if(S.strategyRevision&&(graded||detailed||JSON.stringify(current)!==JSON.stringify(next))){
    if(next.length)S.pendingSurface={key,candidate:result};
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
/** Firme detallado para el Motor Opus 5.6. Donde el mapa no tiene vía manda la elección del ciclista, si la hay. */
function groundSegs() {
  if(!Array.isArray(S.surf?.detail)||S.sources?.surface===false)return null;
  const off=S.surfOffset||0,len=S.track.distance,chosen=S.sources?.ground&&S.sources.ground!=='auto';
  return S.surf.detail.filter(g=>!chosen||g.k!=='x').map(g=>({d0:Math.max(0,g.d0-off),d1:Math.min(len,g.d1-off),k:g.k})).filter(g=>g.d1>g.d0);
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
  return [...(surface.quality||[]), ...surface.segs.filter((g) => !g.cls && !g.miss).map((g) => ({ d0: g.d0, d1: g.d1, q: 'unmapped' }))].map((g) => ({ d0: Math.max(0, g.d0 - off), d1: Math.min(len, g.d1 - off), q: g.q })).filter((g) => g.d1 > g.d0);
}
const SURF = { carretera: 'Carretera', pista: 'Pista', sendero: 'Sendero', '': 'Sin datos' };
const SURF_COL = { carretera: '#4b5563', pista: '#b5651d', sendero: '#2e7d32', '': '#8793A0' };
const surfColor = (c) => SURF_COL[c];
const LITE_NOTE = 'Los servidores de OpenStreetMap no contestaban y se ha usado su mapa de respaldo: trae el firme, pero no la dificultad de los senderos.';
function surfStatus() { const el = document.getElementById('surfstatus'); if (el) el.innerHTML = S.sProg ? `<em>${esc(S.sProg)}</em>` : S.sErr ? `<span class="bad">${esc(S.sErr)}</span> <button class="linkbtn" data-act="surf-reload">Reintentar</button>` : ''; }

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
const darkMinutes = (start, end) => { const s = sunTimes(start); return s ? Math.max(0, s.rise - start) / 60000 + Math.max(0, end - s.set) / 60000 : 0; };

// ---------- Mejor hora de salida ----------
const BEST = { open: false, sel: null, previewDay: null };
/** Salidas posibles del día (cada 15 min, con previsión para toda la ruta): la de menos viento de cara y lluvia, con luz. */
/** Tiempo de la salida si se sale a `st`: con el aire previsto a las horas en que pasaría (el de `S.tl` solo vale para la hora actual). */
function tlFor(st) { return S.exp.engine?departureCandidate(st).schedule:R.timeline(S.track.points, R.paceTimeline(paceNow(), [...dwellsNow(), ...JSON.parse(S.stopsKey || '[]')], { ...envFor(st), surfaces: surfSegs(), timeFactor:timeFactor(),terrainFactors:timeCal().terrain })); }
let BOD = { k: '', wx: null, v: null };
/** Evalúa meteo y luz de cada candidato en sus dos horarios. La logística
 * se comprueba por separado al aplicar la hora con los ajustes actuales. */
function departureCandidate(st,samples=S.samples,response=S.wx) {
  const P=S.track.points;
  const pair=R.predictScenarios(P,paceNow(),{dwells:[...dwellsNow(),...JSON.parse(S.stopsKey||'[]')],
    surfaces:surfSegs(),timeFactor:timeFactor(),terrainFactors:timeCal().terrain,samples,response,start:st});
  const engine=S.exp?.engine, sun=R.routeSun(P,response,st);
  let tl=pair.tl,wx=pair.a;
  if(engine==='slow'){tl=pair.slow;wx=pair.sa;}
  else if(derivedMode(engine)){
    // Evaluar el mismo motor con el viento a otra hora, sin guardar cambios
    // en la ruta ni sustituir la comparación que el ciclista está viendo.
    const original=S,memo=precisionMemo;
    try{
      S={...original,exp:{...original.exp},evaluating:true,start:st,samples,wx:response};
      S.wxKey=wxKeyNow(); // la previsión recibida es la de esas muestras y ese día
      applyTimelines(pair,!!response);
      tl=S.tl;wx=S.along;
    }finally{S=original;precisionMemo=memo;}
  }
  const schedule=engine?tl:pair.slow, end=st+schedule.total;
  const extra=derivedMode(engine)?{[engine]:wx}:{};
  let verdict=R.planVerdict({start:st,end,sun,central:pair.a,slow:pair.sa,...extra,engine,climbs:S.climbs||[],off:S.range?.[0]||0,fmt:hm});
  if(R.cutoffRows(P,schedule.t,st,activeCutoffs()).some(r=>r.margin<0))verdict={...verdict,level:'bad',label:'NO-GO // RIESGO'};
  const valid=S.sources?.weather!==false&&!(response===S.wx&&S.wxStale)&&[pair.a,pair.sa,wx].every(rows=>rows?.length&&rows.every(w=>!w.outsideForecast && [w.temp,w.feels,w.wind,w.windFrom,w.gust,w.rainProb,w.code].every(Number.isFinite)));
  const dark=sun?Math.max(0,sun.rise-st)/60000+Math.max(0,end-sun.set)/60000:0;
  return {st,total:tl.total,slow:schedule.total,schedule,wx,w:wx?.[0],verdict,valid,score:R.departureScore(wx||[],dark),dark};
}
function bestOfDay(day) {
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
  BEST.sel=null;BEST.previewDay=null;
}
const weekKey = () => `${surfKey()}|${S.range?.join('-') || 'full'}|${new Date().toDateString()}`;
async function fetchWeek() {
  if (S.sources?.weather===false || WEEK.loading || !S.track || ROUTE_CTL.signal.aborted) return;
  const key = weekKey();
  if (WEEK.json && WEEK.key === key && Date.now() - WEEK.at < 45 * 60000) return;
  weekCtl?.abort();
  weekCtl=childCtl(ROUTE_CTL.signal);
  const {signal}=weekCtl;
  WEEK.loading = true; WEEK.err = ''; if (BEST.open && dialog.open) renderBest(); else bookRefresh();
  try {
    const samples = R.samplePoints(S.track.points, { max: 12, minStep: 3000 });
    const res = await fetch(R.weekUrl(samples, startOfDay(Date.now()), 8), { signal }), json = await res.json();
    if (signal.aborted) return;
    if (!res.ok || json.error) throw new Error(json.reason || `Error ${res.status}`);
    Object.assign(WEEK, { json, samples, at: Date.now(), key, memo: null }); // la clave de cuando se pidió, no la de la ruta de ahora
  } catch (e) { if (signal.aborted) return; WEEK.err = `No se ha podido cargar la previsión de los próximos días (${e.message}).`; }
  WEEK.loading = false; if (BEST.open && dialog.open) renderBest(); else bookRefresh();
}
function weekDays() {
  if (S.sources?.weather===false || WEEK.err || WEEK.loading || !WEEK.json || WEEK.key !== weekKey()) return null;
  const k = WEEK.at;
  if (WEEK.memo?.k !== k || WEEK.memo?.timeline !== planTime()) {
    const P = S.track.points, offsets = WEEK.samples.map((q) => R.timeAt(P, planTime(), q.d));
    const base = new Date(); base.setHours(0, 0, 0, 0);
    const days = [...Array(8)].map((_, i) => { const d = new Date(base); d.setDate(d.getDate() + i); return d.getTime(); });
    WEEK.memo = { k, timeline: planTime(), days: R.bestDays(WEEK.json, WEEK.samples, offsets, planTotal(), days, { step: 3600000, evaluate: st => departureCandidate(st,WEEK.samples,WEEK.json) }) };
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
function weekHtml() {
  if (S.sources?.weather===false) return '';
  let inner;
  if (WEEK.err) inner = `<p class="warn">${esc(WEEK.err)} <button class="linkbtn" data-act="week-retry">Reintentar</button></p>`;
  else if (WEEK.loading || !WEEK.json || WEEK.key !== weekKey()) inner = '<p class="hint">Mirando los próximos días…</p>';
  else {
    const days = weekRows();
    const cand = days.map((d, i) => ({ d, i })).filter((x) => !x.d.none && x.i <= 4);
    const bestI = cand.length ? cand.reduce((b, x) => (x.d.score < b.d.score ? x : b)).i : -1;
    const label = (d, i) => (i === 0 ? 'Hoy' : i === 1 ? 'Mañana' : dayShort(d.day));
    inner = `<div class="weekstrip">${days.map((d, i) => (d.none
      ? `<div class="daycard none"><b>${label(d, i)}</b><small>Sin franja verificada</small></div>`
      : `<button class="daycard${i === bestI ? ' best' : ''}${startOfDay(S.start) === d.day ? ' cur' : ''}"${startOfDay(S.start) === d.day ? ' aria-current="date"' : ''} data-act="best-apply" data-st="${d.st}">
        <b>${label(d, i)}</b>${i === bestI ? '<em>Mejor día</em>' : ''}<span class="dc-wx">${R.weatherLabel(d.code)[1] || ''}</span>
        <span class="dc-h">Salir ${hm(d.st)}</span><small>${int(d.tmin)}–${int(d.tmax)} °C</small>
        <small>De cara ${int(d.headShare * 100)} % · hasta ${int(d.maxWind)} km/h</small>
        <small>Lluvia ${int(d.rain)} %</small>${d.darkMin > 15 ? `<small class="bad">${ic('warn')} ${int(d.darkMin)} min de noche</small>` : ''}<small class="muted">${d.reliability}</small></button>`)).join('')}</div>
      <p class="hint info" data-info="semana">Franjas filtradas por viento, lluvia y luz en ambos horarios. Previsión semanal con menos puntos: comprueba la logística y el detalle al aplicar.</p>`;
  }
  return `<div class="weekbox"><div><b>Próximos días</b><span data-info-anchor="semana"></span></div>${inner}</div>`;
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
const windOf = (st) => ({ st, ...R.windKm(S.samples.map((q) => q.d), st === S.start && S.along ? S.along : R.weatherAlong(S.samples, etasFor(st), S.wx), S.track.distance) });

/** Par de botones «Plegar / Abrir» con chevrón de trazo fino (sin subrayados). */
const foldBtns = (act, what) => `<span class="foldbtns" role="group" aria-label="Plegar o abrir ${what}"><button type="button" data-act="${act}" data-v="0">${ic('chevup')}<span>Plegar ${what}</span></button><button type="button" data-act="${act}" data-v="1">${ic('chevdn')}<span>Abrir ${what}</span></button></span>`;
/** Estado de «Mejor hora»: la misma hora que recomienda el diálogo (`bestOfDay`), con la previsión ya cargada (sin red).
 *  Estados: loading · better (hay una hora mejor) · best (ya sales a la mejor) · out (la previsión no llega a ese día) · late (ese día ya no cabe) · error.
 *  Se guarda entera por clave para no recalcular 96 salidas en cada repintado; la clave incluye los puntos (sentido y tramo), el ritmo y la previsión. */
let BHS = { k: '', wx: null, v: null };
function bestHourState() {
  if (S.sources?.weather===false || S.wxErr || S.wxStale) return { s: 'error' };
  if (S.wxLoading) return { s: 'loading' };
  const first = Array.isArray(S.wx) ? S.wx[0] : S.wx;
  if (!first?.hourly?.time?.length || !S.samples || !S.tl) return { s: 'loading' };
  const times = first.hourly.time, last = times[times.length - 1] * 1000, day = startOfDay(S.start);
  const k = [S.id, S.start, S.tl.total, planTotal(), wxKeyNow(), times.length, times[0], S.along ? 1 : 0, S.wxStale].join('|');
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
function windBlock(day) {
  const cands = windCands(day);
  if (!cands.length) return { top: '', table: '' };
  const baseSt = startOfDay(S.start) === day ? S.start : BEST.sel ?? null;
  const base = baseSt !== null ? windOfReal(baseSt) : null;
  // la hora que se destaca se elige con la tabla (aproximada) y sus cifras se rehacen con su propio tiempo y su propio aire
  const recommended = bestOfDay(day);
  const pre = base && recommended ? R.windInsight([base,windOfReal(recommended.st)],base) : null;
  const ins = pre ? R.windInsight([base, windOfReal(pre.st)], base) : null;
  const minHead = Math.min(...cands.map((c) => c.head)), k1 = (m) => int(m / 1000);
  const top = ins ? `<div class="windins" role="note"><b>OPTIMIZACIÓN DE VIENTO</b><p>Si sales a las <span class="num">${hm(ins.st)}</span> en vez de a las <span class="num">${hm(base.st)}</span>, ${ins.saveKm >= 1 ? `te ahorras <span class="num">${k1(ins.saveKm * 1000)} km</span> de viento en contra` : `bajas <span class="num">${int(ins.savePenalty)} km/h</span> la media de viento de cara`}.</p><button class="btn small" data-act="best-apply" data-st="${ins.st}">Aplicar hora recomendada (${hm(ins.st)})</button></div>` : '';
  const row = (c) => {
    const alert=gustBadge(c.gust);
    const gust=c.gust===null?'—':esc(R.weatherNumber(c.gust))+' km/h'+(c.partial?' · parcial':'');
    return `<button type="button" class="wrow${c.head === minHead && !alert && !c.partial ? ' lo' : ''}${Math.abs(c.st - (baseSt ?? -1)) < 1800000 ? ' cur' : ''}" data-act="best-pick" data-st="${c.st}"><b class="num">${hm(c.st)}</b><span class="num">${k1(c.head)} km CARA</span><span class="num">${k1(c.favor)} km FAVOR</span><span class="num">RACHAS MÁX ${gust}</span>${alert}</button>`;
  };
  return { top, table: `<div class="wtable" role="group" aria-label="Viento por hora de salida"><div class="lbl">Viento según la hora de salida</div>${cands.map(row).join('')}</div>` };
}
function gustBadge(gust){
  if(!Number.isFinite(gust)||gust<=R.VERDICT_LIMITS.gustWarn)return '';
  return gust>R.VERDICT_LIMITS.gustBad?'<em class="rbadge bad">PELIGRO POR RACHAS</em>':'<em class="rbadge warn">AVISO DE RACHAS</em>';
}
function bestReadout(h,sel){
  if(sel===null||!h?.time?.length)return '';
  const v=R.weatherAlong([S.samples[0]],[sel],{hourly:h})[0];
  const gust=R.gustAt(h.time,h.wind_gusts_10m,sel);
  const unit=(n,u)=>Number.isFinite(n)?int(n)+' '+u:'—';
  return `<p class="readout"><b>En la salida · ${hm(sel)}</b> · ${unit(v.temp,'°C')} · Viento ${unit(v.wind,'km/h')} · Rachas ${unit(gust,'km/h')} · Lluvia ${unit(v.rainProb,'%')} ${gustBadge(gust)}</p>`;
}
function bestPickWarning(samples,response){
  if(BEST.sel===null)return '';
  const v=departureCandidate(BEST.sel,samples,response);
  if(v.verdict?.level==='bad')return '<p class="bad">NO-GO · '+esc(v.verdict.reasons?.find(r=>r.level==='bad')?.text||'Fuera del horario límite')+'</p>';
  if(!v.valid)return '<p class="warn">La previsión no cubre toda la ruta a esta hora.</p>';
  return v.verdict?.level==='warn'?'<p class="warn">'+esc(v.verdict.line)+'</p>':'';
}
function openBest() { BEST.open = true; BEST.sel = null; BEST.previewDay=null; renderBest(); if (!dialog.open) dialog.showModal(); fetchWeek(); }
function renderBest() {
  const title='<h3>Mejor hora de salida <button class="linkbtn" data-act="best-close" aria-label="Cerrar">✕</button></h3>';
  if(S.sources?.weather===false){
    dialog.innerHTML='<div class="dlg best">'+title+'<p class="hint">Previsión desactivada para esta ruta.</p><button class="btn" type="button" data-act="best-enable">Activar previsión de Open-Meteo</button></div>';
    return;
  }
  const day = BEST.previewDay??startOfDay(S.start), today = startOfDay(Date.now());
  const label = day === today ? 'Hoy' : day === today + 86400000 ? 'Mañana' : dayShort(day);
  let body, wb = { top: '', table: '' };
  if(day!==startOfDay(S.start)){
    const row=weekDays()?.find(r=>r.day===day), first=Array.isArray(WEEK.json)?WEEK.json[0]:WEEK.json,h=first?.hourly;
    const sel=BEST.sel??(row&&!row.none?row.st:null);
    body=!row?'<p class="hint">Previsión semanal no disponible para este día.</p>':
      `${row.none?'<p class="warn">No hay una franja sin avisos con la previsión disponible.</p>':`<div class="tip"><small class="eyebrow">Recomendación orientativa</small><b>${hm(row.st)}</b> · Comprueba la previsión detallada y la logística al aplicar.</div>`}
      ${h?.time?dayChart(day,h,sel):''}${bestReadout(h,sel)}${bestPickWarning(WEEK.samples,WEEK.json)}
      ${sel!==null?`<button class="btn primary block" data-act="best-apply" data-st="${sel}">Aplicar esta salida · ${hm(sel)}</button>`:''}`;
  }
  else if (S.wxErr) body = `<p class="warn">${esc(S.wxErr)}</p>`;
  else if (S.wxLoading) body = '<p class="hint">Cargando la previsión…</p>';
  else if (S.wxStale) body = '<p class="warn">La previsión guardada no permite recomendar una hora.</p><button class="btn" data-act="retry">Actualizar previsión</button>';
  else if (!dayForecastReady()) body='<p class="hint">Sin previsión para este día.</p>';
  else {
    wb = windBlock(day);
    const best = bestOfDay(day);
    const first = Array.isArray(S.wx) ? S.wx[0] : S.wx, h = first.hourly;
    const sel = BEST.sel ?? best?.st ?? null;
    body = `${best ? `<div class="tip"><small class="eyebrow">Recomendado</small>Según meteo y luz (comprueba la logística al aplicar): <b>a las ${hm(best.st)}</b>, ${int(best.w.temp)} °C y viento de ${int(best.w.wind)} km/h al salir.
        <br><button class="btn small" data-act="best-apply" data-st="${best.st}">Salir a las ${hm(best.st)}</button></div>`
      : '<p class="warn">No hay una franja sin avisos con la previsión disponible.</p>'}
      ${wb.table}
      ${bestReadout(h,sel)}
      ${dayChart(day, h, sel)}
      ${bestPickWarning(S.samples,S.wx)}
      ${sel !== null ? `<button class="btn primary block" data-act="best-apply" data-st="${sel}">Salir a las ${hm(sel)}</button>` : ''}
      <div class="legend"><span><i style="background:var(--k-temp)"></i>Temperatura (°C, eje izquierdo)</span><span><i style="background:var(--k-viento)"></i>Viento (km/h, eje derecho)</span><span><i style="background:var(--k-lluvia)"></i>Lluvia (probabilidad)</span><span><i style="background:var(--k-luz)"></i>Luz del día</span></div>
      <p class="hint">Toca la gráfica para elegir otra hora.</p>`;
  }
  dialog.innerHTML = `<div class="dlg best">${title}
    ${wb.top}${weekHtml()}<div class="daynav"><button class="btn small" data-act="best-day" data-n="-1" ${day <= today ? 'disabled' : ''} aria-label="Día anterior">‹</button><b>${label}</b>
      <button class="btn small" data-act="best-day" data-n="1" ${day >= today + 14 * 86400000 ? 'disabled' : ''} aria-label="Día siguiente">›</button></div>${body}</div>`;
}
const DW = 340, DH = 180, DP = { l: 30, r: 30, t: 16, b: 22 };
function dayChart(day, h, sel) {
  const xs = (ms) => DP.l + ((ms - day) / 86400000) * (DW - DP.l - DP.r);
  const idx = h.time.map((t, i) => [t * 1000, i]).filter(([ms]) => ms >= day && ms <= day + 86400000);
  if (!idx.length) return '';
  const temps = idx.map(([, i]) => h.temperature_2m?.[i]), winds = idx.map(([, i]) => h.wind_speed_10m?.[i]);
  const t=temps.filter(Number.isFinite),w=winds.filter(Number.isFinite);
  const tLo = t.length?Math.floor(Math.min(...t)/5)*5:0, tHi = t.length?Math.ceil((Math.max(...t)+.1)/5)*5:5;
  const wHi = Math.max(10, Math.ceil(Math.max(...w) / 10) * 10);
  const yT = (v) => DP.t + (1 - (v - tLo) / (tHi - tLo || 1)) * (DH - DP.t - DP.b);
  const yW = (v) => DP.t + (1 - v / wHi) * (DH - DP.t - DP.b);
  const base = DH - DP.b;
  const bars = idx.map(([ms, i]) => { const p = h.precipitation_probability?.[i] ?? 0; const hgt = (p / 100) * (base - DP.t) * 0.45; return p ? `<rect x="${xs(ms) - 3}" y="${base - hgt}" width="6" height="${hgt}" fill="var(--k-lluvia)"/>` : ''; }).join('');
  const sun = sunTimes(day + 12 * 3600000);
  const light = sun ? `<rect x="${xs(sun.rise)}" y="${DP.t - 8}" width="${xs(sun.set) - xs(sun.rise)}" height="4" fill="var(--k-luz)"/>` : '';
  const line = (vals,y,color) => {
    let path='',last=null;
    for (const [k,[ms]] of idx.entries()){
      if(!Number.isFinite(vals[k])){last=null;continue;}
      path+=(last!==null&&ms-last<=3600000?'L':'M')+xs(ms).toFixed(1)+','+y(vals[k]).toFixed(1);
      last=ms;
    }
    return path?`<path d="${path}" fill="none" stroke="${color}" stroke-width="2"/>`:'';
  };
  const ticks = [0, 6, 12, 18].map((hh) => `<text x="${xs(day + hh * 3600000)}" y="${DH - 6}" text-anchor="middle">${String(hh).padStart(2, '0')}:00</text><line x1="${xs(day + hh * 3600000)}" x2="${xs(day + hh * 3600000)}" y1="${DP.t}" y2="${base}" stroke="var(--line)"/>`).join('');
  const lt = [tLo, (tLo + tHi) / 2, tHi].map((v) => `<text x="${DP.l - 4}" y="${yT(v) + 3}" text-anchor="end" style="fill:var(--k-temp-txt)">${int(v)}°</text>`).join('');
  const rt = [0, wHi / 2, wHi].map((v) => `<text x="${DW - DP.r + 4}" y="${yW(v) + 3}" style="fill:var(--k-viento-txt)">${int(v)}</text>`).join('');
  const cur = sel !== null && sel >= day && sel <= day + 86400000 ? `<line x1="${xs(sel)}" x2="${xs(sel)}" y1="${DP.t - 8}" y2="${base}" stroke="var(--text)" stroke-dasharray="4 3"/>` : '';
  return `<svg class="daychart" id="daychart" data-day="${day}" viewBox="0 0 ${DW} ${DH}" role="img" aria-label="Tiempo del día en la salida">${ticks}${light}${bars}${line(temps, yT, 'var(--k-temp)')}${line(winds, yW, 'var(--k-viento-txt)')}${t.length?lt:''}${w.length?rt:''}${cur}</svg>`;
}
function dayPick(ev) {
  const svg = ev.target.closest('#daychart'), r = svg.getBoundingClientRect(), day = +svg.dataset.day;
  const fx = ((ev.clientX - r.left) / r.width) * DW;
  const ms = day + Math.max(0, Math.min(1, (fx - DP.l) / (DW - DP.l - DP.r))) * 86400000;
  BEST.sel = Math.min(day + 86400000 - 900000, Math.round(ms / 900000) * 900000);
  renderBest();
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
function hubMap(track) {
  if (!track) return '<div class="hub-map hub-empty-map" aria-hidden="true"></div>';
  const pts = track.points.length>1200?R.simplifyRoute(track.points,1200).map(i=>track.points[i]):track.points, lat = pts.map(p => p.lat), lon = pts.map(p => p.lon);
  const c = Math.max(.01, Math.cos(lat[0] * Math.PI / 180));
  const minX = Math.min(...lon), maxX = Math.max(...lon), minY = Math.min(...lat), maxY = Math.max(...lat);
  const w = (maxX - minX) * c, h = maxY - minY, scale = Math.min(290 / (w || 1e-9), 144 / (h || 1e-9));
  const xy = p => [160 + (p.lon - (minX + maxX) / 2) * c * scale, 84 - (p.lat - (minY + maxY) / 2) * scale];
  const line = pts.map(p => xy(p).map(v => v.toFixed(1)).join(',')).join(' ');
  const [x0,y0] = xy(pts[0]), [x1,y1] = xy(pts.at(-1));
  return `<div class="hub-map"><svg viewBox="0 0 320 168" role="img" aria-label="Forma del recorrido guardado"><polyline points="${line}" fill="none" stroke="#0B111E" stroke-width="5" stroke-linejoin="round"/><polyline points="${line}" fill="none" stroke="#D2FF00" stroke-width="2.5" stroke-linejoin="round"/><circle cx="${x0}" cy="${y0}" r="5" fill="#fff" stroke="#0B111E" stroke-width="2"/><circle cx="${x1}" cy="${y1}" r="3" fill="#0B111E" stroke="#D2FF00" stroke-width="1"/></svg><span>Trazado esquemático · fondo ilustrativo</span></div>`;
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
function hubModule(period, name, task, action, icon, active = false) {
  return `<button type="button" class="hub-module${active ? ' active' : ''}" data-act="${action}"><span><small>${period}</small><b>${name}</b><span>${task}</span></span><i>${ic(icon)}</i>${ic('chevronright')}</button>`;
}
function renderHome() {
  closeWaterMap(true);
  windAnimStop();
  planChrome(false);
  if (S.enruta) enrutaExit({ silent: true });
  if (map) { map.remove(); map = null; }
  const last = store.get(K_LAST, null), rec = libraryRoutes();
  const lastRoute = last && rec.find(r => r.id === last.id);
  const track = lastRoute ? welcomeTrack(lastRoute, last) : null;
  const ready = !!lastRoute && last.stage === 'plan';
  const history = hubAnalytics().filter(a => rec.some(r => r.id === a.id)).slice(0, 3);
  main.innerHTML = `<div class="welcome hub">
    <nav class="hub-toolbar tv-ui tv-action-pair" aria-label="Rutas"><button type="button" class="tv-action is-primary" data-act="file">${ic('up')}<span class="tv-action-copy"><b>Nueva ruta</b><small>GPX / FIT</small></span></button><button type="button" class="tv-action" data-act="recent">${ic('hist')}<span>Mis rutas</span></button></nav>
    ${lastRoute ? `<section class="welcome-resume hub-hero" aria-label="Última ruta">
      <div class="hub-copy"><div class="welcome-resume-head"><span class="eyebrow">${ready ? 'Último plan guardado' : 'En preparación'}</span><button type="button" class="welcome-dismiss" data-act="forget" aria-label="Ocultar última ruta" title="Ocultar última ruta">${ic('close')}</button></div>
      <h2 class="welcome-route-name" id="welcome-title">${esc(lastRoute.name)}</h2>
      <p class="hub-meta">${last.start ? esc(dayShort(last.start)) + ' · ' + hm(last.start) : 'Sin fecha guardada'}${Number.isFinite(last.workKj)?' · '+int(last.workKj)+' kJ':''}</p>
      <dl class="hub-stats"><div><dt>Distancia</dt><dd class="welcome-distance">${track ? km(track.distance) + ' km' : '—'}</dd></div><div><dt>Desnivel</dt><dd>${track?.hasEle ? '+' + int(track.gain) + ' m' : '—'}</dd></div><div><dt>Duración est.</dt><dd>${Number.isFinite(last.summary?.total) ? clockDuration(last.summary.total) + ' h' : '—'}</dd></div></dl>${hubProfile(track)}</div>${hubMap(track)}</section>` : `<section class="welcome-hero hub-hero"><div class="hub-copy"><span class="eyebrow">Planificador táctico de ciclismo</span><h2 id="welcome-title">De la ruta al resultado.</h2><p class="welcome-lead">Planifica, consulta tu estrategia en ruta y compara tu salida.</p></div>${hubMap(null)}</section>`}
    <nav class="hub-modules" aria-label="Módulos de TactikVelo">
      ${hubModule('Antes','Planner',lastRoute ? 'Continuar estrategia' : 'Cargar GPX / FIT',lastRoute ? 'resume' : 'file','map',true)}
      ${hubModule('Durante','Race Display','Garmin · Simulador · Mapa','hub-race','watch')}
      ${hubModule('Después','Analytics','Comparar actividad','hub-analytics','hist')}
    </nav>
    <section class="hub-history" id="analytics-home-history"><h3>Últimas salidas</h3>${history.length ? history.map(a => `<button class="hub-record" data-act="hub-open" data-module="analytics" data-id="${esc(a.id)}"><span><b>${esc(a.name)}</b><small>${esc(dayShort(a.at))} · Tramo reconocido ${int(a.coverage * 100)} %</small></span><span class="hub-record-time"><small>En movimiento</small><b>${clockDuration(a.moving)} h</b></span>${ic('chevronright')}</button>`).join('') : '<p class="muted hub-empty">Importa una actividad en Analytics para ver aquí tus últimas salidas.</p>'}</section>
    ${CLOUD_CONFIG?.pilot===true?`<p class="warn">PILOTO ${APP_VERSION} · Solo utiliza la ruta de ejemplo; no importes archivos personales.</p>`:''}
    <button type="button" class="welcome-link" data-act="example">${ic('route')}<b>Probar una ruta de ejemplo</b>${ic('chevronright')}</button>
    ${installRow()}${foot()}
  </div>`;
  refreshAnalyticsHome();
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
  snap.screen={slot:displaySlot,prefs:displayPrefs,terrain:displayState.terrain!==false};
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
function readRaceScreen(screen){
  const stored=store.get(DISPLAY_KEY,{});
  const state=stored&&typeof stored==='object'?stored:{};
  if(screen)state.terrain=screen.terrain;
  const key=screen?.slot||state.slot;
  const slot=Object.hasOwn(displayNames,key)?key:'race';
  const prefs=normalizeDisplay(screen?.prefs||state.profiles?.[slot]||DISPLAY_PRESETS[slot]||DISPLAY_PRESETS.race);
  return {state,slot,prefs};
}
function useRaceScreen(screen){
  ({state:displayState,slot:displaySlot,prefs:displayPrefs}=readRaceScreen(screen));
}
async function loadRacePair(id) {
  if(!dbAvailable()||(!LIB_LOADING&&!LIB_READY))return {saved:null,readError:true};
  try {return {saved:await savedRace(id),readError:false};}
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
    useRaceScreen(result.saved?.screen);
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
    openRoute(r.name,r.pts,{...structuredClone(settings||{id:r.id}),dem:r.dem},{preserveStart:readOnly,raceView:readOnly});
    if(S.id!==r.id||S.stage!=='plan')return;
    if(module==='analytics'){
      S.open['pv-legacy']=true;
      return goTo('sec-compare');
    }
    S.raceReadError=result.readError;
    pairedSnapshot=result.saved;
    useRaceScreen(result.saved?.screen);
    if(codes)return openRace(defaultRaceMode(),false,false,'hub-list');
    showRaceActions();
    if(pin&&raceSnapshot?.plan)pinEvent();
  } catch(e){toast('No se pudo abrir la ruta. '+e.message,true);}
}
function hubOpenPlanner(){
  const r=libraryRoutes().find(row=>row.id===S.id);
  if(!r)return;
  dialog.close();
  openRoute(r.name,r.pts,{...structuredClone(recentPlan(r.id)),dem:r.dem},{preserveStart:true});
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
      <button class="rd-tile rd-main" data-act="race-open"><span><em>Connect IQ</em><b>Preparar el Garmin</b><small>Copia los códigos del plan y la pantalla.</small></span>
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
    ['Modo de carrera','El campo está en Real · GPS. Has salido del modo de simulación.']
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
function compareEvent(mode=plannerRaceMode()){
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
      <button class="btn block" data-keep>Conservar la versión guardada</button>
      <button class="btn block primary" data-accept>Usar la versión de Planner</button><p class="warn" role="status" hidden></p></div>`;
    document.body.append(box);
    box.onclose=()=>box.remove();
    box.querySelector('[data-keep]').onclick=()=>box.close();
    box.querySelector('[data-accept]').onclick=()=>{
      if(!referenceTimeline(mode)||stamp!==fitStamp(mode)||cues!==JSON.stringify(currentDisplayData(next))||!sameStrategyReview(review,currentRaceReview())){
        box.close();return compareEvent(mode);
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
      <div class="rd-setting"><span>Modo de uso</span><b>${demo?'Demostración · Ruta ficticia':'Simulación · Mi plan'}</b></div>
      <div class="rd-setting"><span>Escenario de prueba</span><b>En tiempo</b></div>
      <p class="rd-speed-label">Velocidad de simulación</p>
      <div class="rd-switch rd-speeds" role="group" aria-label="Velocidad de simulación">${[10,30,60,120].map(v=>`<button data-act="race-guide-rate" data-rate="${v}" aria-pressed="${v===rate}">${v}×</button>`).join('')}</div>
      <div class="rd-setting" role="status"><span>Duración aprox.</span><b>${duration}</b></div>
      <p class="rd-tip">Elige estos valores en Connect IQ. Guarda y sincroniza.</p>
    </div>
    <h4 class="rd-section">2 · En el Garmin</h4>
    <div class="rd-guide-panel"><p>Abre Race Display con el cronómetro a cero. <b>No pulses START.</b></p><p><strong class="rd-sim-tag">${demo?'DEMO':'SIM'} ${rate}X</strong> La NP simulada aparece aproximadamente a los ${Math.round(600/rate)} s.</p></div>
    <p class="rd-tip">Antes de salir, vuelve a <b>Real · GPS</b> en Connect IQ. Guarda y sincroniza.</p>
    <details class="race-install"><summary>¿Solo ves los códigos o no arranca?</summary><div class="race-guide-body"><p>Comprueba que tienes el campo v50, cierra y vuelve a abrir Connect IQ y sincroniza. Abre el campo a pantalla completa con el cronómetro a cero, sin actividad abierta.</p></div></details>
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
    openRoute(parsed.name || file.name.replace(/\.(gpx|fit)$/i, ''), parsed.points);
    S.routeFormat=isFit?'FIT':'GPX';
    // avituallamientos que trae el archivo como waypoints: se añaden (rellenar agua sí, parar a comer no)
    const st = R.stationsFromWpts(parsed.wpts, S.track.points);
    if (st.length) {
      S.wps.push(...st.map((x) => ({ d: x.d, type: 'oficial', name: x.name, water: true, food: 'no' })));
      S.wps.sort((a, b) => a.d - b.d); update();
      toast(`El archivo trae ${st.length} avituallamiento${st.length > 1 ? 's' : ''}: añadido${st.length > 1 ? 's' : ''}. Elige en cuáles paras en el paso 4.`);
    }
  } catch (e) { toast(`No se ha podido leer el archivo: ${e.message}`, true); }
}
function loadRouteInputs(name,points,settings,preserveStart,raceView) {
  const pts = Array.isArray(points[0]) ? points : points.map(p=>[p.lat,p.lon,p.ele??null]);
  const id = settings?.id || `r${Date.now().toString(36)}`;
  // Se puede reutilizar el ritmo al abrir otro track, pero no su dificultad ni la compañía.
  if(!settings?.pace)S.pace=withCompany(withMtbTrail(S.pace,'auto'),'solo');
  if(!settings?.pace&&S.pace.climbs){S.pace={...S.pace};delete S.pace.climbs;}
  Object.assign(S, { id, name, raw: pts, sources:Wizard.preferences(settings?.sources), view:'sencilla',
    stepSession:null, pendingSurface:null, surfaceAttempted:false, routeFormat:settings?.routeFormat==='FIT'?'FIT':'GPX', exp: exportSettings(settings?.exp), simpCache: null,
    riskOff: {}, demLoading: false, demWait: false, wxLoading: false, mudLoading: false, mudErr: null, mud: null,
    dem: settings?.dem || null, demFrom: null, eleSrc: 'file', demErr: '', fountains: null, fErr: '', services: null, svErr: '', svProg: '', svLoading: false, fLoading: false, sLoading: false, svKind: 'todos', svQ: '', surf: null, sErr: '', sProg: '', reversed: false, range: null, rangeArchive:null,cutoffs:[],arrivalGoal:null,exported:null,strategyLock:false,strategyRevision:null, open: settings?.open || store.get('tv-open', {}), stage: 'setup', wps: [], feeding: false, custom: null, fuel: null, cnames: {}, wx: null, wxKey: '', wxErr: '', wxStale: null, cursorD: null, tCursor: null, cmp: null });
  if (settings) {
    for (const k of ['start', 'pace', 'eleSrc', 'stage', 'range', 'rangeArchive','cutoffs','arrivalGoal','exported', 'climbView', 'profColor', 'reversed', 'wps', 'gph', 'gphAuto', 'every', 'feeding', 'view', 'mode', 'charts', 'profAxis', 'showFont', 'showServ', 'showKm', 'feedOnMap', 'zoomOn', 'zoomW', 'mapFood', 'mapWps', 'mapClimbs', 'mapArrows', 'windAnim', 'open', 'feedMode', 'custom', 'fuel', 'cnames', 'riskOff']) if (settings[k] !== undefined) S[k] = settings[k];
    if(S.dem&&['ign','om'].includes(settings.demFrom))S.demFrom=settings.demFrom;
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
    if (!preserveStart && !S.arrivalGoal && !S.cutoffs?.length && S.start < Date.now() - 8 * 3600000) { const d = new Date(S.start); const n = new Date(defaultStart()); n.setHours(d.getHours(), d.getMinutes()); S.start = n.getTime(); }
  }
  // Una ruta sin objetivo guardado parte del recomendado para su intensidad (retime lo aplica). Las guardadas conservan el suyo.
  if(settings?.gph===undefined)Object.assign(S,{gph:80,gphAuto:true});
  else S.gphAuto=settings.gphAuto===true;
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
function openRoute(name, points, settings = null, {preserveStart=false,raceView=false}={}) {
  if(SYNC.applying){toast('Guardando cambios sincronizados. Vuelve a abrir la ruta.');return;}
  if(points.length>60000)throw Error('El track supera 60.000 puntos. Reduce el tamaño del archivo conservando los giros y vuelve a importarlo.');
  if (S.id && S.track) saveLast();
  ++raceLoad;
  RB.library=false;
  S.raceView=raceView; S.raceReadError=false; raceSnapshot=null; pairedSnapshot=null; raceWriteError='';
  SMART_UNDO = null;
  ROUTE_CTL.abort(); ROUTE_CTL = new AbortController(); // las consultas de la ruta anterior se cancelan
  WEEK.loading = false; WEEK.err = '';
  loadRouteInputs(name,points,settings,preserveStart,raceView);
  saveRecent(S.id,name,S.raw,S.dem);
  fitted = false;
  build();
  // sin altitud en el archivo: se usa la del terreno
  if (!S.track.hasEle) S.eleSrc = 'dem';
  if (S.eleSrc === 'dem' && S.dem) build();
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
function showLibraryCodes(box,snap){
  const {plan,route,transfer}=snap;
  if(snap.routeId!==box.dataset.libRoute)throw Error('Ruta distinta');
  libraryCodes.set(box,{plan:plan.code,display:transfer.code});
  box.hidden=false;
  const time=Number.isFinite(route.start)?' · '+hm(route.start):'';
  const settings=recentPlan(snap.routeId);
  const changed=settings&&((settings.start&&settings.start!==route.start)||
    (settings.exp?.reference&&settings.exp.reference!==raceMode(plan))||!!settings.reversed!==!!route.reversed);
  box.innerHTML=`<small class="library-code-meta">Garmin · TV${esc(plan.id)} · ${esc(referenceLabel(raceMode(plan)))}${time}</small>
    ${changed?'<small class="library-code-diff">Planner ha cambiado. Se copian los códigos guardados.</small>':''}
    <div class="library-code-buttons">
      <div><span>Casilla 1</span><b>Código del plan</b></div><button class="btn small primary" data-act="lib-copy-plan" title="Casilla 1 · Código del plan">${ic('clip')} Copiar</button>
      <div><span>Casilla 2</span><b>Código de pantalla</b></div><button class="btn small primary" data-act="lib-copy-display" title="Casilla 2 · Configuración de pantalla">${ic('clip')} Copiar</button>
    </div>
    <small data-lib-copy-status role="status" hidden></small>`;
}
async function loadLibraryCodes(box){
  if(!currentLibraryRow(box))return;
  const id=box.dataset.libRoute;
  try{
    const saved=await savedRace(id);
    if(!currentLibraryRow(box))return;
    if(box.classList.contains('library-route-state')){box.textContent=saved?'Códigos Garmin listos':recentPlan(id)?.stage==='plan'?'Plan guardado':'Solo ruta';return;}
    if(saved)return showLibraryCodes(box,saved);
    if(recentPlan(id)?.stage!=='plan')return;
    box.hidden=false;
    box.innerHTML='<button class="btn small" data-act="lib-prepare">Preparar códigos Garmin</button>';
  }catch{
    if(currentLibraryRow(box)){
      box.hidden=false;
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
    loadRouteInputs(route.name,route.pts,{...structuredClone(settings),id:route.id,dem:route.dem},true,true);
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
function firstLibraryRace(route,settings){
  return withLibraryStrategy(route,settings,()=>{
    const {state,slot,prefs}=readRaceScreen(), terrain=state.terrain!==false;
    const snap=buildRacePair(plannerRaceMode(),terrain);
    snap.transfer=studioTransfer(snap,prefs);
    snap.route=eventRoute(snap);
    snap.screen={slot,prefs,terrain};
    snap.checks=[false,false,false];
    return snap;
  });
}

// El teléfono necesita el plan vigente, incluso si nunca se preparó un Garmin.
// Trabajamos con la misma referencia de tiempo y tomas que en la hoja de ruta.
function mobileRoute(share=false){
  const read=()=>eventRoute({
    timeline:S.tl,plan:{rows:[]},analytics:{mtb:mtbSnapshot(mtbFor())}
  });
  return S.exp.engine&&!share?read():withSharePlan(read,true);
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
  if(!S.track||!S.tl)return;
  closeMenu();
  try {
    const route=mobileRoute();
    const fromQuick=document.getElementById('qv')?.open;
    openRaceMobile({route,preparePaths:prepareMobilePaths,focusD:Number.isFinite(S.cursorD)?S.cursorD:undefined,
      onExit:()=>{
        const fallback=fromQuick?'#qv[open] [data-act="er-open"]':'.pv-board [data-act="er-open"]';
        if(!from?.isConnected)document.querySelector(fallback)?.focus({preventScroll:true});
      },
      onPlannerMap:!fromQuick&&map?()=>enrutaEnter(from):null});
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
    refill:poiWaterAllowed(kind,v),stop:kind==='water'?0:(S.pace.stopMin||10)}));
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
  const far=k=>Math.abs(R.INTENTS[k].flat*p.ftp-watts().flat);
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
        ['Tomas',!c.enabled?'Del plan':c.mode==='adaptive'?'Adaptativa':c.mode==='time'?'Por tiempo':'Por kJ','!work-settings'],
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
const bookSnapshot=()=>planCopy({start:S.start,eleSrc:eleNow(),bikeChoice:S.bikeChoice||null,base:PACE_BASE,pace:S.pace,fuel:S.fuel||null,wps:S.wps,feeding:S.feeding,gph:S.gph,gphAuto:S.gphAuto===true,feedMode:S.feedMode,every:S.every,cnames:S.cnames,tomas:!!S.exp.tomas});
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
    Object.assign(S,{start:last.start,eleSrc:last.eleSrc,bikeChoice:last.bikeChoice,pace:last.pace,fuel:last.fuel,wps:last.wps,feeding:last.feeding,gph:last.gph,gphAuto:last.gphAuto,feedMode:last.feedMode,every:last.every,cnames:last.cnames});S.exp.tomas=last.tomas;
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
    // Una parada creada en el rutómetro existe solo por su tiempo: sin él, se quita.
    if(!c.min&&w.type==='otro'&&!w.poi&&!w.water&&w.name==='Parada')S.wps.splice(S.wps.indexOf(w),1);
    else{w.stop=c.min;open={kind:c.kind||'stop',d:c.d};}
  }else if(c.type==='stop-add'){
    S.wps.push({d:c.d,type:'otro',name:'Parada',stop:c.min,water:false,food:'no'});
    S.wps.sort((a,b)=>a.d-b.d);open={kind:'stop',d:c.d};
  }else if(c.type==='poi'){
    BOOK.busy=true;
    let ok=false;try{ok=savePoi(c.kind,c.id,c.min,c.refill);}finally{BOOK.busy=false;}
    if(!ok)return bookRefresh();
    open={kind:c.kind==='water'?'water':'stop',d:savedPoi(c.kind,c.id).d};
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
const backName=b=>({agua:'Avituallamiento',ritmo:'Ritmo',tiempo:'Tiempo'})[b.from?.face]||SCREENS[b.screen]?.name||'Rutómetro';
/** Pantallas de detalle: su nombre y cómo se abren. */
const SCREENS={
  nutri:{name:'Nutrición',open:(from,prev)=>openNutri(from,prev)},
  ritmo:{name:'Ruta',open:(from,prev)=>openRitmo(from,prev)},
  avisos:{name:'Avisos',open:(from,prev)=>openAvisos(from,prev)}
};
/** Sale de una pantalla hacia otra página o diálogo. `prev` es de dónde se había llegado a ella. */
function bookLeave(id,from,library,screen='',prev=null){
  RB.library=library;
  const page=plannerPage,mine=BOOK_BACK={id:S.id,library,from,screen,prev};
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
  if(SCREENS[back.screen])SCREENS[back.screen].open(back.from,back.prev);else openBook(back.library,back.from);
}
function openBook(library=false,open=null){
  BOOK_BACK=null;
  if(!S.track||!S.tl||S.stage!=='plan')return;
  closeMenu();
  try{
    const from=document.activeElement?.dataset?.pv;
    BOOK={id:S.id,undo:[],library};
    BOOK.view=openRouteBook({route:bookRoute(),focusD:Number.isFinite(S.cursorD)?S.cursorD:undefined,onChange:bookChange,
      onLink:(id,from)=>bookLeave(id,from,library),
      onExit:leaving=>{
        BOOK=null;
        if(leaving)return;
        if(library)showRecent();
        else if(from)document.querySelector('#top [data-pv="'+from+'"]')?.focus({preventScroll:true});
      }});
    if(!BOOK?.view){BOOK=null;toast('No se pudo abrir el rutómetro. Vuelve a cargar la app.',true);}
    else if(open)bookRefresh({open});
  }catch(e){BOOK=null;toast('No se pudo abrir el rutómetro. '+e.message,true);}
}

// ---------- Nutrición y Avituallamiento: dos caras de la misma ventana (sheet-view.js, nutri.js, agua.js) ----------
/** Anota para «Deshacer» cualquier cambio del ciclista. La previsión y las fuentes se recalculan solas y no cuentan. */
function nutriTrack(){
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
  'engine-water':()=>{Object.assign(fuel(),{mlh:null,naAuto:true,naTarget:null,bottlesMode:'smart',refillWith:'agua',refillPowder:false,drinkMode:'smart',refills:[]});},
  start:c=>{
    S.feeding=true;S.exp.tomas=true;
    if(!fuel().strategy)applyWorkPreference();
    fuel().tomas=c.own?[]:null;
  },
  station:c=>addStops([c.d]),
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
  pick:c=>{
    const F=fuel(),l=F.bottles.at(-1)||{ml:F.bottleSize||600,hc:0,na:0,auto:true};
    if(F.bottles.length>=6){toast('Como mucho, seis bidones',true);return false;}
    bottlesManual();F.bottles.push({ml:l.ml,hc:l.hc,na:l.na??R.autoNa(l.hc),auto:l.auto,pick:{d:Math.round(c.d)}});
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
    else if(c.key==='drinkDisplay'||c.key==='live')next[c.key]=!!c.value;
    else{
      const [min,max]=R.workRanges[c.key],v=c.value===''?min:Math.round(+c.value);
      if(!Number.isFinite(v))return false;
      next[c.key]=Math.max(min,Math.min(max,v));
      if(!['budget','reserve'].includes(c.key))delete next.auto;
    }
    fuel().strategy=strategyFor(next);
  },
  'work-remember':()=>{toast(store.set(workKey(),workPreference(workConfig()))?'Se usará en tus próximas rutas.':'No se pudo guardar la preferencia.');return false;}
};
/** Todo lo que enseña Nutrición. Las cantidades salen del horario conservador; las horas son las de paso, como en Rutómetro. */
function nutriData(){
  const tl=plannerTimeline(),P=S.track.points,clock=d=>hm(S.start+R.timeAt(P,tl.t,d)),line=stripLine(tl);
  return {...withPlan(()=>nutriPlan(P,clock)),line,review:pvChanged()||'',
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
function hourView(tomas,drink,T,target){
  const h=hourPat(),byId=foodsById(),mins=h.slots.map(s=>s.min),on=it=>byId[it.id]?.on,g=s=>s.items.reduce((n,it)=>n+(on(it)?byId[it.id].hc||0:0)*it.n,0);
  const gap=mins.length>1?Math.min(...mins.map((m,i)=>(mins[(i+1)%mins.length]-m+60)%60||60)):60,use=h.slots.some(s=>s.items.some(on));
  return {terrain:h.terrain,hc:h.slots.reduce((n,s)=>n+g(s),0),drink:drink.hcAt(T)/(T/3600000),close:gap<5,manual:!!fuel().tomas,short:use&&!fuel().tomas&&!tomas.length&&target>0,
    slots:h.slots.map(s=>({min:s.min,hc:g(s),items:s.items.map(it=>({id:it.id,n:it.n,name:byId[it.id]?.name||'Alimento borrado',on:!!on(it)}))})),
    foods:routePantry().filter(f=>f.kind!=='bebida'&&f.on).map(f=>({id:f.id,name:f.name}))};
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
  const mins=v=>[...new Set([...STOP_MIN,v])].sort((a,b)=>a-b);
  const points=[
    ...tomas.map((f,i)=>{
      const caf=f.items.reduce((n,it)=>n+(it.food?.caf||0)*it.n,0),station=f.station===undefined?'':f.station?.name||sts.find(s=>Math.abs(s.d-f.d)<300)?.name||'la parada';
      return {id:'food-'+i,kind:'food',i,d:f.d,grams:f.grams,own:!!F.tomas&&!same(f),station,move:!station,label:f.items.map(it=>(it.n>1?it.n+'× ':'')+(it.food?.name||'Toma')).join(' + ')+' · '+int(f.grams)+' g',
        note:[/kJ/.test(tomaContext(f.d,f.ms,f).text)?'':spentKj(f.d),tomaContext(f.d,f.ms,f).text,caf?int(caf)+' mg de cafeína':''].filter(Boolean).join(' · ')};
    }),
    ...fills.map((r,i)=>{const w=waterPointInfo(r.d);return {id:'water-'+i,kind:'water',i,d:r.d,move:true,own:!r.smart,label:r.font||waterNameAt(r.d)||'Rellenar bidones',note:(w.unavailable?'Marcada sin agua':w.confirmed?'Agua registrada':'Sin confirmar')+' · con '+refillName()};}),
    ...picks.map(b=>({id:'bottle-'+b.k,kind:'bottle',i:b.k,d:b.d,ml:b.ml,move:true,label:'Coger bidón de '+b.ml+' ml',note:[b.name,bottleMix(b)].filter(Boolean).join(' · ')})),
    ...sts.map(s=>{
      const given=tomas.filter(f=>f.station!==undefined&&Math.abs(f.d-s.d)<300).reduce((n,f)=>n+f.grams,0),poi=!!S.wps[s.i].poi;
      return {id:'stop-'+s.i,kind:'stop',d:s.d,move:!poi,label:s.name||(official?'Avituallamiento oficial':'Parada'),
        note:[s.stop?s.stop+' min':'Sin parar',s.water?'agua':'',official?'':FOOD_AT.find(([v])=>v===s.food)[1].toLowerCase(),given?int(given)+' g':''].filter(Boolean).join(' · '),
        stop:{i:s.i,d:s.d,min:s.stop,mins:mins(s.stop),water:s.water,food:s.food,foods:FOOD_AT,move:!poi,exact:official,bring:!official&&s.food==='trae'?bringEditor(s):''}};
    }),
    ...(official?[]:S.wps.map((w,i)=>({w,i})).filter(({w})=>w.stop>0&&w.type!=='oficial'&&w.d<=total).map(({w,i})=>({id:'stop-'+i,kind:'stop',d:w.d,label:w.name||'Parada',note:w.stop+' min'+(w.water?' · agua':''),stop:{plain:true,i,d:w.d,min:w.stop,mins:mins(w.stop)}}))),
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
    water:[fluid.own&&'bebida',na.own&&'sodio',bottles.own&&'bidones',bottles.refillOwn&&'contenido de los rellenos',bottles.mode==='manual'&&'rellenos'].filter(Boolean)};

  // Llevar: las mismas líneas, marcas y bolsillos que el Inventario y el Brífing.
  let pack=null;
  if(feed){
    const inv=invData(),rows=invRows(inv),st=inventoryState(rows),t=inv.totals,bd=R.inventoryBreakdown(t),count={};
    for(const f of tomas)for(const it of f.items)count[it.id]=(count[it.id]||0)+it.n;
    const zone=(k,title,note)=>({title,note,rows:rows.filter(r=>r.zone===k).map(r=>({id:r.id,html:r.text,done:!!st.done[r.id]}))});
    pack={hc:t.hc,objective:t.objective,text:(([name,value,note])=>name+' '+value+': '+note)(inventoryGap(t,bd)),warn:inv.warn||'',progress:briefingProgress(rows,st.done).text,pockets:!!inv.byPocket,only:!!F.onlyStock,habits:habitsSummary(F),
      zones:[zone('bici','En la bici',int(t.bikeLoaded)+' g de hidratos'),...inv.pockets.map(pk=>zone(pk.key,...pk.label.split(' · '))),zone('recarga','Para rellenar','Sobres'),zone('coger','Recoges en ruta','')],
      foods:routePantry().filter(f=>f.kind!=='bebida'&&(f.on||!f.id.startsWith('habit-'))).map(f=>({id:f.id,name:f.name,on:!!f.on,habit:f.id.startsWith('habit-')?true:null,use:count[f.id]||0,stock:+F.stock?.[f.id]||0,
        note:[f.hc?int(f.hc)+' g de hidratos':f.kind==='sales'?int(f.na)+' mg de sodio':f.caf?'':'Sin gramos: no suma',f.caf?int(f.caf)+' mg de cafeína':''].filter(Boolean).join(' · ')}))};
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
    reminders:feed?drinkRemindersFor(mealTimeline()).map(q=>({d:q.d,label:q.label})):[],
    legs:legs.map((l,i)=>({from:l.fromD,to:l.toD,ml:l.ml,hc:l.hc,over:l.ml>cap,until:l.waterUntilD!==l.toD?l.waterUntilD:null,name:(i?l.fromName:'Salida')+' → '+l.toName})),capacity:cap,
    carb,how,drinkOver:feed&&drinkRate>S.gph*1.05?drinkRate:0,fluid,na,sweat:{level:fluidSweat(),levels:Object.entries(WATER_SWEAT),salt:sweatKind()},spread,bottles,work:workView,own,pack,why,stale,feedOnMap:S.feedOnMap,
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
  if(stop>0&&!officialOnly()&&!keepOwn())return false;   // añadir una parada mueve las horas de lo que viene después
  S.wps.push(...ds.map((d,k)=>({d,type:'oficial',name:`Parada ${n0+k+1}`,water:true,food:'no',...(stop>0?{stop}:{})})));
  if(stop>0&&!officialOnly())fuel().tomas=null;
  S.wps.sort((a,b)=>a.d-b.d);
}
/** Al tocar Nutrición o Avituallamientos en el Planner. Si no se puede abrir, queda la vista de siempre. */
function openNutri(from=null,prev=null){
  const back=prev||bookBack();BOOK_BACK=null;
  if(!S.track||!S.tl||S.stage!=='plan')return;
  closeMenu();
  const key=document.activeElement?.dataset?.pv;
  try{
    BOOK={id:S.id,undo:[],data:nutriData,ops:NUTRI_OPS,name:'la pantalla'};nutriTrack();
    BOOK.view=openDetail({faces:[nutriFace,aguaFace],data:nutriData(),from,onChange:bookChange,onLink:(id,at)=>bookLeave(id,at,false,'nutri',back),
      onExit:leaving=>{
        BOOK=null;
        if(leaving)return;
        // Se vuelve a la pantalla desde la que se entró.
        if(back&&back.screen!=='nutri'){BOOK_BACK=back;return bookReturn();}
        if(key)document.querySelector('#top [data-pv="'+key+'"]')?.focus({preventScroll:true});
      }});
    if(!BOOK?.view){BOOK=null;toast('No se pudo abrir la pantalla. Vuelve a cargar la app.',true);}
  }catch(e){BOOK=null;toast('No se pudo abrir la pantalla. '+e.message,true);}
}
/** Sitio de cada apartado de Nutrición y de Avituallamiento en su ventana. */
const NUTRI_AT=Object.fromEntries(Object.entries({'sec-avit':'nutri','f-tomas':'nutri','f-totales':'nutri','f-plan':'nutri','f-hidratos':'nutri:carbs','f-reparto':'nutri:reparto','f-hora':'nutri:hora','f-despensa':'nutri:despensa','f-lista':'nutri:llevar',
  'f-paradas':'agua','f-bidones':'agua:bidones','f-agua':'agua:fuentes','f-serv':'agua:services'}).map(([id,at])=>[id,{face:at.split(':')[0],go:at.split(':')[1]}]));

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
/** Lo propio de la cara Ruta: cómo se mira el recorrido, que no es parte del plan, y sus puntos. */
const RUTA_OPS={
  view:c=>{
    if(!['mode','profAxis','profColor','arrowsKm'].includes(c.key)&&!LAYERS.some(([k])=>k===c.key))return false;
    S[c.key]=c.value;if(c.key==='mode'&&c.value==='superficie'&&!S.surf&&!S.sLoading)void fetchSurface();
    if(c.key==='mapArrows'&&!c.value)S.windAnim=false;
  },
  layers:c=>{for(const [k] of LAYERS)S[k]=!!c.on;if(!c.on)S.windAnim=false;},
  anim:c=>{S.windAnim=!!c.on;if(c.on)S.mapArrows=true;},
  // Tiempo: las gráficas elegidas son las mismas que salen en ruta.
  charts:c=>{S.charts=c.list.filter(k=>Object.hasOwn(CHARTS,k));},
  'wx-mode':c=>{if(!Object.hasOwn(REFERENCES,c.mode))return false;weatherTableMode=c.mode;},
  /** Otra salida, con su día. */
  depart:c=>{if(!(c.st>0)||c.st===S.start)return false;S.start=c.st;},
  /** Un cruce por el que se pasa dos veces deja elegir en cuál de las dos va el giro. */
  put:c=>{const p=R.pointAt(S.track.points,c.d);wpDialog(c.d,c.turn?'cruce':null,-1,c.turn?[...new Set([c.d,...R.junctionPasses(S.track.points,p.lat,p.lon).filter(d=>Math.abs(d-c.d)>50)])]:[c.d]);return false;}
};
/** Color de cada tramo del recorrido, con la misma regla y los mismos colores que el mapa completo. */
function routeCells(){
  const T=S.track.distance,cells=[],put=(from,to,color)=>{if(to>from)cells.push({from,to,color});};
  if(S.mode==='precision')for(const q of precisionFor()?.sectors||[])put(q.a,q.b,precisionColors[q.level]);
  else if(S.mode==='superficie'){const segs=surfSegs();for(const g of segs)put(g.d0,g.d1,surfColor(g.cls));put(segs.at(-1)?.d1||0,T,surfColor(''));}
  else if(S.mode!=='track'){const cuts=S.samples.map(s=>s.d);for(let k=0;k<cuts.length-1;k++)put(cuts[k],cuts[k+1],segColor(S.along?.[k]));}
  return joinCells(cells);
}
function rutaView(){
  const t=S.track,P=t.points,T=t.distance,r1=(xs,f)=>{const v=xs.map(f).filter(Number.isFinite);return v.length?[Math.min(...v),Math.max(...v)]:null;};
  const wx=(S.along||[]).filter(w=>w.wind!==undefined),sh=R.surfaceShare(surfSegs(),T),known=sh.carretera+sh.pista+sh.sendero,q=precisionFor(),kinds=pal(),temp=r1(wx,w=>w.temp),gust=r1(wx,w=>w.gust),h=hardest();
  const cat=c=>catOf(c)?(catOf(c)==='HC'?'Puerto especial':'Puerto de '+catOf(c)+'ª'):c.kind==='puerto'||c.gain>=100?'Puerto':'Repecho',mix=['carretera','pista','sendero'].filter(k=>sh[k]>=.005).sort((a,b)=>sh[b]-sh[a]);
  const modes=[['track','Recorrido','Solo la línea de la ruta',''],['viento','Viento','De cara, lateral o a favor',wx.length?int(headShare()*100)+' % de cara':'Sin previsión'],['rachas','Rachas','A tu hora de paso',gust?'hasta '+int(gust[1])+' km/h':'Sin previsión'],
    ['temp','Temperatura','A tu hora de paso',temp?(int(temp[0])===int(temp[1])?int(temp[0]):int(temp[0])+'–'+int(temp[1]))+' °C':'Sin previsión'],['superficie','Firme','Carretera, pista o sendero',mix.length?int(sh[mix[0]]*100)+' % '+mix[0]:S.sLoading?'Buscando…':'Sin datos'],
    ['precision','Precisión','Calidad de los datos',q?int(q.highCoverage*100)+' % alta':'—']].map(([k,name,what,value])=>({k,name,what,value,on:S.mode===k}));
  const legend={track:[],viento:[[kinds.cara,'De cara'],[kinds.lateral,'Lateral'],[kinds.poco,'Poco'],[kinds.favor,'A favor']],rachas:[[gustColor(0),'0'],[gustColor(30),'30'],[gustColor(60),'60+ km/h']],
    temp:temp?(()=>{const [lo,hi]=tempRange();return [[tempColor(lo),int(lo)+' °C'],[tempColor(hi),int(hi)+' °C']];})():[],superficie:['carretera','pista','sendero',''].map(k=>[surfColor(k),SURF[k]]),precision:Object.entries(precisionColors).map(([k,c])=>[c,k])}[S.mode]||[];
  const marks=[];
  if(S.showKm)for(let d=5000;d<T;d+=5000)marks.push({d,gap:46,html:'<b>'+d/1000+'</b>'});
  if(S.mapArrows)for(let d=S.arrowsKm*500;d<T;d+=S.arrowsKm*1000){const w=wxAt(d);if(w?.windFrom!=null)marks.push({d,gap:52,html:windSign(w)});}
  const count=v=>R.climbFilter(S.climbs,v).length;
  return {range:S.range,full:S.full.distance,gain:t.gain,loss:t.loss,hard:R.difficulty(t),noisy:S.eleSrc==='file'&&S.full?.quality?.noise>=4,known,searching:!!S.sLoading,surfErr:S.sErr||'',share:sh,
    colors:{carretera:surfColor('carretera'),pista:surfColor('pista'),sendero:surfColor('sendero'),none:surfColor('')},view:S.climbView,counts:{todas:count('todas'),medianas:count('medianas'),grandes:count('grandes')},
    hardest:h?(climbName(h)?climbName(h)+', ':'')+km(h.length)+' km al '+pct(h.avg):'',
    climbs:shown().map(c=>{const i=S.climbs.indexOf(c);return {i,no:climbNo(c),name:climbName(c)||'',title:climbName(c)?climbName(c)+' · '+cat(c):cat(c),start:c.start,end:c.end,avg:c.avg,gain:c.gain,ms:at(c.end)-at(c.start),color:catColor(c),ink:catInk(c),watts:ownPower(c)?.w??watts().climb,card:()=>climbCard(i,true)};}),
    climbed:S.climbs.reduce((n,c)=>n+c.gain,0),tech:S.pace.terrain==='road'?null:techGeometry(t),surfAt:S.surf?.at?new Date(S.surf.at).toLocaleDateString('es-ES'):'',
    walls:S.walls.map(w=>({d:w.start,avg:w.avg,length:w.length})),wallsWhy:S.wallsWhy||'',how:CLIMB_HOW,modes,cells:routeCells(),order:S.mode==='viento'?[kinds.cara,kinds.lateral,kinds.poco,kinds.favor]:[],legend,
    layers:LAYERS.map(([k,name])=>({k,name:k==='mapArrows'?'Flechas de viento':k==='mapWps'?'Giros y puntos':name,on:!!S[k],note:''})),arrows:S.mapArrows,arrowsKm:S.arrowsKm,anim:!!S.windAnim,flow:S.windAnim&&S.mapArrows?(S.along||[]).filter(w=>w.wind!==undefined):null,axis:S.profAxis==='horas'?'horas':'km',color:S.profColor,marks,
    points:S.wps.map((w,i)=>({i,d:w.d,name:w.name||wpType(w.type)[2],kind:confirmedTurn(w)?turnLabels[w.turn]:wpType(w.type)[2],turn:w.type==='cruce',edit:w.type==='cruce'})),
    goals:cutoffResults().map(g=>({d:g.d,name:g.goal?'Llegada':g.name,margin:g.margin,at:hm(g.at),eta:hm(g.eta),goal:!!g.goal})),
    pois:[...(S.showFont?fountains().map(f=>({lat:f.lat,lon:f.lon,d:f.d,name:f.name||'Fuente',kind:'water'})):[]),...(S.showServ?services().map(v=>({lat:v.lat,lon:v.lon,d:v.d,name:v.name||'Servicio',kind:'service'})):[])],
    read:d=>{const w=wxAt(d),g=surfSegs().find(g=>d>=g.d0&&d<g.d1);return [w?.wind!=null&&w.rel?int(w.wind)+' km/h '+(KIND_TXT[w.rel.kind]||''):'',S.mode==='rachas'&&w?.gust!=null?'rachas '+int(w.gust):'',w?.temp!=null?int(w.temp)+' °C':'',g?.cls?SURF[g.cls].toLowerCase():''].filter(Boolean).join(' · ');},
    folds:confidenceHtml(true)+precisionHtml()+workSummary()+fitStatusHtml()};
}
/** Colores de Tiempo para lo que no tenía uno en el mapa: un solo tono, más oscuro cuanto más. */
const shadeOf=(h,sat,f)=>`hsl(${h} ${sat}% ${Math.round(90-46*Math.max(0,Math.min(1,f)))}%)`;
const WX_COLOR={viento:w=>w.kind?pal()[w.kind]:pal().poco,temp:w=>tempColor(w.temp),lluvia:w=>shadeOf(221,61,w.pop/80),mm:w=>shadeOf(221,61,w.mm/4),humedad:w=>shadeOf(192,60,w.hum/100),uv:w=>shadeOf(46,80,w.uv/8)};
const windSign=w=>'<svg viewBox="0 0 24 24" style="transform:rotate('+(w.windFrom+180)%360+'deg);color:'+pal()[w.rel.kind]+'"><path d="M12 20.5V4M6 10l6-6 6 6"/><path d="M12 20.5V4M6 10l6-6 6 6"/></svg>';
/** Un punto de la previsión, con lo que enseña Tiempo. */
function wxPoint(w){
  const [glyph,sky]=Number.isFinite(w.code)?R.weatherLabel(w.code):['','—'];
  return {d:w.d,eta:w.eta,t:Number.isFinite(w.eta)?hm(w.eta):'—',out:!!w.outsideForecast,temp:w.temp,feels:w.feels,pop:w.rainProb,mm:w.rain,wind:w.wind,gust:w.gust,dir:Number.isFinite(w.windFrom)?compass(w.windFrom):'',kind:Number.isFinite(w.windFrom)&&w.rel?.kind||'',
    clouds:w.clouds,code:w.code,hum:w.hum,dew:w.dew,uv:w.uv,day:w.isDay,sky,icon:glyph?ic(glyph):''};
}
/** Lo que se ve de un día al elegir la salida: la previsión en el punto de partida, las horas posibles y la que propone el motor. */
function departDay(day){
  const own=day===startOfDay(S.start),response=own?S.wx:WEEK.json,h=(Array.isArray(response)?response[0]:response)?.hourly,row=own?null:weekDays()?.find(r=>r.day===day);
  const name=dayName(day)+', '+new Date(day).toLocaleDateString('es-ES',{day:'numeric',month:'long'});
  const ready=own?dayForecastReady():!!row&&!!h?.time?.length;
  if(!ready)return {day,name,ready:false,why:own?S.wxErr||(S.wxLoading?'Cargando la previsión…':S.wxStale?'La previsión guardada no permite recomendar una hora. Actualízala en «Ropa y luz».':'Sin previsión para este día.'):WEEK.loading?'Mirando los próximos días…':'Todavía no hay previsión para este día.',cands:[]};
  const best=own?bestOfDay(day)?.st:row&&!row.none?row.st:null,limits=R.VERDICT_LIMITS;
  const base=own?windOfReal(S.start):null,pre=base&&best?R.windInsight([base,windOfReal(best)],base):null;
  return {day,name,ready:true,why:'',best:best??null,sun:sunTimes(day+12*3600000),insight:pre?R.windInsight([base,windOfReal(pre.st)],base):null,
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
  const rows=weekRows();if(!rows)return {};
  const cand=rows.map((d,i)=>({d,i})).filter(x=>!x.d.none&&x.i<=4),best=cand.length?cand.reduce((b,x)=>x.d.score<b.d.score?x:b).i:-1;
  return {days:rows.map((d,i)=>({day:d.day,none:!!d.none,label:i===0?'Hoy':i===1?'Mañana':dayShort(d.day),best:i===best,...(d.none?{}:{st:d.st,tmin:d.tmin,tmax:d.tmax,head:d.headShare,wind:d.maxWind,rain:d.rain,dark:d.darkMin,reliability:d.reliability,sky:R.weatherLabel(d.code)[1]||'',icon:R.weatherLabel(d.code)[0]?ic(R.weatherLabel(d.code)[0]):''})}))};
}
const WX_BLANK={wind:undefined,gust:undefined,feels:undefined,air:'—',pop:undefined};
/** Lo que enseña la cara Tiempo, con el horario del Planner. */
function tiempoView(verdict){
  const off=S.sources?.weather===false,f=plannerWeather(),raw=f.rows,good=raw.filter(w=>!w.outsideForecast&&w.wind!==undefined),rows=raw.map(wxPoint),T=S.track.distance,end=S.start+planTotal(),sun=sunTimes(),kinds=pal();
  const max=k=>{const v=good.map(w=>w[k]).filter(Number.isFinite);return v.length?Math.max(...v):undefined;},min=k=>{const v=good.map(w=>w[k]).filter(Number.isFinite);return v.length?Math.min(...v):undefined;};
  const {skyMain,skySub,rainK}=skyRain(raw),wet=good.reduce((b,w)=>Number.isFinite(w.rainProb)&&(!b||w.rainProb>b.rainProb)?w:b,null),fw=R.finalWind(S.track.points,f.tl?.t,S.samples,S.wx,S.start),temps=tempRange();
  const mode=Object.hasOwn(REFERENCES,weatherTableMode)&&referenceTimeline(weatherTableMode)?weatherTableMode:f.key,marks=[];
  for(let d=S.arrowsKm*500;d<T;d+=S.arrowsKm*1000){const w=good.reduce((b,q)=>!b||Math.abs(q.d-d)<Math.abs(b.d-d)?q:b,null);if(w?.windFrom!=null&&w.rel)marks.push({d,gap:52,html:windSign(w)});}
  return {off,loading:!!S.wxLoading,err:S.wxErr||'',name:f.name,key:f.key,mode,modes:Object.entries(REFERENCES).filter(([k])=>referenceTimeline(k)),table:k=>k===f.key?rows:withPlanner(()=>plannerWeather(k).rows.map(wxPoint)),
    stale:S.wxStale?{text:'Guardada el '+wxWhen(S.wxStale),old:Date.now()-S.wxStale>6*3600000}:null,start:S.start,end,today:startOfDay(Date.now()),now:Date.now(),dayOf:startOfDay,dayName:dayShort,hm,
    rows,verdict,kinds,color:(k,w)=>(WX_COLOR[k]||WX_COLOR.viento)(w),stats:good.length?{wind:max('wind'),gust:max('gust'),feels:min('feels'),air:R.weatherStats(good).air,pop:max('rainProb')}:WX_BLANK,
    rain:{main:rainK?.main==='Sin lluvia'?'Sin lluvia prevista':rainK?rainK.main+' como mucho':'Sin datos',sub:wet&&wet.rainProb>=10&&Number.isFinite(wet.eta)?'hacia las '+hm(wet.eta):'',when:!wet?'sin datos':wet.rainProb<10?'sin lluvia':Number.isFinite(wet.eta)?'a las '+hm(wet.eta):'máxima'},
    sky:{main:skyMain,sub:skySub},head:good.length?headShare(good):0,km:good.length?R.windKm(raw.map(w=>w.d),raw,T):{head:0,favor:0},dark:darkMinutes(S.start,end),sun:Number.isFinite(sun?.rise)&&Number.isFinite(sun?.set)?sun:null,lightNote:'con la llegada '+(S.exp?.engine?'de '+engineName():'conservadora'),
    final:{text:Number.isFinite(fw?.head)?Math.round(Math.abs(fw.head))?int(Math.abs(fw.head))+' km/h '+(fw.head>0?'de cara':'a favor'):'Sin viento neto':'Sin datos'},mud:mudChip(),
    clothes:clothTips().map(c=>({title:c.title,d:Math.max(0,c.d||0),t:hm(c.ms),text:c.text,level:c.level})),charts:S.charts,marks:S.mapArrows?marks:[],flow:S.windAnim&&S.mapArrows?good:null,
    legend:k=>k==='viento'?[[kinds.cara,'De cara'],[kinds.lateral,'Lateral'],[kinds.poco,'Poco'],[kinds.favor,'A favor']]:k==='temp'?[[tempColor(temps[0]),int(temps[0])+' °C'],[tempColor(temps[1]),int(temps[1])+' °C']]:({lluvia:[[0,'0 %'],[40,'40 %'],[80,'80 %']].map(([v,t])=>[WX_COLOR.lluvia({pop:v}),t]),mm:[[0,'0'],[2,'2'],[4,'4 mm']].map(([v,t])=>[WX_COLOR.mm({mm:v}),t]),humedad:[[20,'20 %'],[60,'60 %'],[100,'100 %']].map(([v,t])=>[WX_COLOR.humedad({hum:v}),t]),uv:[[0,'UV 0'],[4,'4'],[8,'8']].map(([v,t])=>[WX_COLOR.uv({uv:v}),t])})[k]||[],
    best:off?{s:'error'}:bestHourState(),week:departWeek,day:departDay,check:departCheck,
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
/** Ruta, Ritmo y Tiempo son caras de la misma ventana: comparten los datos del plan. */
function rutaData(){
  const ruta=withPlanner(rutaView),wx=tiempoData();
  // Mientras se arrastra un vataje, cada pantalla provisional sale de la anterior: todas llevan la parte de Ruta y la de Tiempo.
  const both=D=>D&&{...D,ruta,wx,preview:c=>both(D.preview(c))};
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
    const saved=new Map(),known_=c=>saved.get(JSON.stringify(c));
    return {name:S.name,points:P,hasEle:S.track.hasEle,pathKey:S.sources?.surface===false?null:surfKey(),line:stripLine(tl),clock:d=>hm(start+R.timeAt(P,tl.t,d)),at:ms=>hm(start+ms),
      day:dayShort(start),time:localInput(start).slice(11),total:tl.total,moving:tl.moving,seg:tl.seg,wind:!!tl.wind,arrive:{at,day:day?'el '+day.slice(0,-1):'',range:arrive.range},
      pauses:(tl.t.dw||[]).map(x=>({d:x.d,ms:x.ms,water:!S.wps.some(v=>v.stop>0&&Math.abs(v.d-x.d)<1)})),load:R.rideLoad(tl.seg,p.ftp),ftpShown:ftpShown(),limits:PACE_LIMITS,
      pace:planCopy({...p,ok:R.paceOk(p.ok)}),watts:w,base,planned:Object.fromEntries(['flat','climb','down'].map(z=>[z,Math.round(p.ftp*R.INTENTS[base][z])])),climbs:climbsView(),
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
const RUTA_AT={ruta:{},climbs:{},mapcard:{tab:'mapa'},profbox:{},puntos:{tab:'mapa',go:'puntos'},poner:{tab:'mapa',go:'poner'},'!range':{tab:'datos',go:'recorrido'},tiempo:{face:'tiempo'},'wx-chart':{face:'tiempo',go:'graficas'},'wx-table':{face:'tiempo',go:'horas'},'wx-kit':{face:'tiempo',tab:'ropa'},'!best':{face:'tiempo',tab:'salida'}};
function openRitmo(from=null,prev=null){
  const back=prev||bookBack();BOOK_BACK=null;
  if(!S.track||!S.tl||S.stage!=='plan')return;
  closeMenu();
  const key=document.activeElement?.dataset?.pv,again=()=>bookRefresh();
  try{
    BOOK={id:S.id,undo:[],data:rutaData,ops:{...RITMO_OPS,...RUTA_OPS},name:'Ruta',quiet:true};nutriTrack();
    BOOK.view=openDetail({faces:[rutaFace,ritmoFace,tiempoFace],face:'ritmo',data:rutaData(),from,onChange:bookChange,onLink:(id,at)=>/^!(range|reverse)/.test(id)?rutaRemake(id,back):bookLeave(id,at,false,'ritmo',back),
      onExit:leaving=>{
        BOOK=null;dialog.removeEventListener('close',again);
        if(leaving)return;
        if(back&&back.screen!=='ritmo'){BOOK_BACK=back;return bookReturn();}
        if(key)document.querySelector('#top [data-pv="'+key+'"]')?.focus({preventScroll:true});
      }});
    // El garaje y el calendario se abren encima: al cerrarlos, la pantalla enseña lo que hayan cambiado.
    if(!BOOK?.view){BOOK=null;toast('No se pudo abrir Ritmo. Vuelve a cargar la app.',true);}else dialog.addEventListener('close',again);
  }catch(e){BOOK=null;toast('No se pudo abrir Ritmo. '+e.message,true);}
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
    if(previous)return showLibraryCodes(box,previous);
    const route=libraryRoutes().find(r=>r.id===id), settings=recentPlan(id);
    if(!route||settings?.stage!=='plan')throw Error('Falta el plan');
    const snap=firstLibraryRace(route,settings);
    await createRace(snap);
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
function libraryListHtml(){
  const plans=libraryRoutes(),filter=LIB_FILTER,q=LIB_QUERY.toLocaleLowerCase('es');
  const list=plans.filter(r=>{
    const p=recentPlan(r.id);
    return (!q||r.name.toLocaleLowerCase('es').includes(q))&&(filter==='todas'||p?.start>=Date.now());
  });
  const count=`<p class="hint library-count">${list.length===plans.length?plans.length:list.length+' de '+plans.length} ${plans.length===1?'ruta guardada':'rutas guardadas'}</p>`+
    (LIB_LOADING?'<p class="hint" role="status">Cargando biblioteca local…</p>':!LIB_READY||LIB_UNSAVED?'<p class="warn">No se ha podido confirmar toda la biblioteca local. Exporta una copia antes de cerrar.</p>':'');
  return count+(list.length?`<ul class="mini-list recent-list">${list.map(r=>`<li>
    <button class="recent-info recent-open" data-act="open-rec" data-id="${esc(r.id)}" aria-label="Abrir ${esc(r.name)} en Planner">${libraryTrace(r)}<span class="library-route-name"><b>${esc(r.name)}</b><small class="muted num">${new Date(r.at).toLocaleDateString('es-ES')}${Number.isFinite(recentPlan(r.id)?.workKj)?' · '+int(recentPlan(r.id).workKj)+' kJ':''}</small><small class="library-route-state" data-lib-route="${esc(r.id)}">${recentPlan(r.id)?.stage==='plan'?'Plan guardado':'Solo ruta'}</small></span></button>
    <button class="btn library-share-btn" data-act="lib-share" data-id="${esc(r.id)}" aria-label="Compartir ${esc(r.name)}" title="Llevar y compartir">${ic('share')}</button>
    <button class="iconbtn library-more" data-act="lib-options" aria-expanded="false" aria-label="Opciones de ${esc(r.name)}">⋮</button>
    <div class="library-menu" data-id="${esc(r.id)}" role="group" aria-label="Opciones de ${esc(r.name)}" hidden>${(recentPlan(r.id)?.stage==='plan'?[['lib-book','Rutómetro'],['lib-enruta','En ruta']]:[]).concat([['lib-plan','Abrir en Planner'],['lib-rename','Renombrar'],['lib-delete','Eliminar ruta']]).map(([act,label])=>`<button type="button" data-act="${act}" data-id="${esc(r.id)}">${label}</button>`).join('')}</div></li>`).join('')}</ul>` : '<p class="muted">'+(plans.length?'No hay rutas que coincidan.':'Aún no has planificado ninguna ruta en este dispositivo.')+'</p>');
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
function showLibraryShare(id){
  const r=libraryRoutes().find(r=>r.id===id);
  if(!r||LIB_REMOVED.has(id)){libraryShare=null;return showRecent();}
  const p=recentPlan(id),ready=p?.stage==='plan';
  libraryShare={id,previous:null,overlay:null};
  libraryObserver?.disconnect();
  const disable=ready?'':'disabled';
  const action=(what,label,icon,cls='')=>`<button class="btn ${cls}" data-act="lib-run" data-do="${what}" ${disable}>${ic(icon)}<span>${label}</span></button>`;
  dialog.innerHTML=`<div class="dlg library-share-dlg"><h3><button class="linkbtn rd-back" data-act="lib-share-back" aria-label="Volver a Mis rutas">←</button><span>Llevar y compartir</span><button class="linkbtn" data-act="lib-share-back" aria-label="Cerrar">${ic('close')}</button></h3>
    <div class="library-share-head">${libraryTrace(r)}<div><b>${esc(r.name)}</b><small class="num muted">${p?.start?esc(dayShort(p.start))+' · '+hm(p.start):new Date(r.at).toLocaleDateString('es-ES')}</small></div></div>
    ${ready?'':'<p class="hint">Esta ruta aún no tiene un plan guardado.</p><button class="btn primary block" data-act="lib-plan" data-id="'+esc(id)+'">Preparar en Planner</button>'}
    <div class="library-launch">${action('enruta','En ruta','navmenu','primary')}${action('quick','Vista rápida','eyemenu')}</div>
    <h4>Garmin · Race Display</h4><div class="library-garmin"><section class="library-codes" data-lib-route="${esc(id)}" ${ready?'':'hidden'}><p class="hint">Leyendo códigos…</p></section>${action('race','Configurar pantalla','watch','block')}</div>
    <h4>Archivos</h4>${action('fit','Trayecto FIT','downloadmenu','block')}<div class="library-launch">${action('tubo','Chuleta de tubo','clip')}${action('chuleta','Chuleta de ruta','clip')}</div>
    <h4>Compartir con la grupeta</h4><div class="library-group">${action('card','Ficha','image')}${action('link','Enlace','link')}${action('brief','Resumen','clip')}</div>
    </div>`;
  if(ready)void loadLibraryCodes(dialog.querySelector('[data-lib-route]'));
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;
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
  showLibraryShare(ctx.id);
}
async function libraryRun(what,button){
  const ctx=libraryShare;
  if(!ctx||ctx.previous||button.disabled)return;
  if(what==='enruta')return openLibraryMobile(ctx.id);
  const route=libraryRoutes().find(r=>r.id===ctx.id),settings=recentPlan(ctx.id);
  if(!route||settings?.stage!=='plan')return;
  try{
    ctx.previous=S;ctx.previousDisplay={state:displayState,slot:displaySlot,prefs:displayPrefs};ctx.previousRace={paired:pairedSnapshot,snapshot:raceSnapshot,error:raceWriteError};S=initialRouteState();
    openRoute(route.name,route.pts,{...structuredClone(settings),id:route.id,dem:route.dem},{preserveStart:true,raceView:true});
    const wx=savedWx(wxKeyNow());if(wx){S.wx=wx.json;S.wxKey=wxKeyNow();S.wxStale=wx.at;retime();}
    if(what==='quick'){
      ctx.overlay=what;
      dialog.close();
      openQuick(button);
      return;
    }
    if(what==='race'||what==='fit'){
      await openSharedRace(()=>what==='race'?openRace(defaultRaceMode(),false,false,'share',1):openFitMenu());
      if(libraryShare===ctx&&dialog.querySelector('.library-share-dlg'))restoreLibraryShare();
    }else if(what==='tubo')await openTubo();
    else if(what==='chuleta')await openChuleta();
    else if(what==='card')await openCard();
    else if(what==='link'||what==='brief'){
      await (what==='link'?linkAction(true):copyBrief());
      if(libraryShare===ctx)restoreLibraryShare();
    }
  }catch(e){if(libraryShare===ctx)restoreLibraryShare();toast('No se pudo abrir la acción: '+e.message,true);}
}

async function exportBackup(){
  try{
    if(S.track)saveLast();
    const routes=libraryRoutes(),strategies=routes.map(r=>recentPlan(r.id)).filter(Boolean);
    const [plans,reports]=dbAvailable()?await Promise.all([routeDB.all('plans'),routeDB.all('reports')]):[[],[]];
    const x={format:'tactikvelo-backup',version:1,created:Date.now(),routes,strategies,plans,reports,calibration:timeRows()};
    const text=JSON.stringify(x);R.readProjectBackup(text);
    saveBlob('TactikVelo-copia-'+ymd(Date.now())+'.json',new Blob([text],{type:'application/json'}));toast('Copia privada preparada');
  }catch(e){toast('No se pudo crear la copia: '+e.message,true);}
}
async function importBackup(file){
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
    showRecent();if(!S.track)refreshAnalyticsHome();
    toast('Importadas '+routes.length+' rutas y '+reports.length+' actividades. '+(x.routes.length-routes.length)+' rutas ya existían.'+(!calSaved?' No se pudo guardar la calibración.':''));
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
    <div id="library-list"></div>
    <details class="library-backup"><summary>Copia y recuperación</summary><p class="hint">Guarda una copia privada o recupérala en otro dispositivo. No se envía a ningún servidor.</p><div class="library-actions"><button class="btn small" data-act="backup-export">Exportar copia</button><button class="btn small" data-act="backup-import">Importar copia</button><input id="backup-file" type="file" accept=".json,application/json" hidden></div></details>${cloudLibraryEntry()}</div>`;
  refreshLibraryList();
  const menu=[...dialog.querySelectorAll('.library-menu')].find(m=>m.dataset.id===openId);
  if(menu)libraryMenu(menu.parentElement);
  if(backupOpen)dialog.querySelector('.library-backup').open=true;
  if(!dialog.open)dialog.showModal();
}
// ---------- Sincronización privada opcional ----------
// Solo en Inicio, con sesión y consentimiento explícito; nunca durante la salida.
const CLOUD_CONFIG=typeof appConfig!=='undefined'?appConfig.SUPABASE_SYNC:null;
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
  const title=accountTitle(user);
  const label='Mi perfil · '+title+' · Sincronización'+(state.label?' · '+state.label:'');
  button.title=label;
  button.setAttribute('aria-label',label);
  button.dataset.state=state.key;
  button.innerHTML=`${accountAvatar(user)}<span class="account-label">Mi perfil${state.label?`<small>${state.label}</small>`:''}</span>`;
  button.hidden=false;
}
function profileLinks(){
  return `<div class="profile-links"><button class="btn block" data-act="rider-edit">${ic('user')}<span><b>Mis datos</b><small>FTP, peso y forma de bajar</small></span></button><button class="btn block" data-act="garage-open">${ic('route')}<span><b>Mi garaje</b><small>Mis bicicletas</small></span></button><button class="btn block" data-act="habits-edit">${ic('bottle')}<span><b>Bidones y comida</b><small>Bidones de salida, geles y barritas</small></span></button></div>`;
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
    ${user&&!S.track&&SYNC.profileConflict?`<div class="cloud-conflict"><b>Mi perfil y Mi garaje</b><p>Hay dos versiones distintas. No se ha sustituido ninguna.</p><div class="library-actions"><button class="btn small" data-act="cloud-profile-local" ${disabled}>Conservar este equipo</button>${!SYNC.profileConflict.missing?`<button class="btn small" data-act="cloud-profile-remote" ${disabled}>Conservar nube</button>`:''}</div></div>`:''}
    <p role="status" class="${SYNC.error?'warn':'hint'}">${esc(message)}</p>
    ${user&&!store.get(garageConsentKey(user.id),false)&&CLOUD_CONFIG?.pilot!==true?'<p class="hint">Mi perfil y Mi garaje están solo en este dispositivo. Pulsa Sincronizar ahora para autorizar su copia privada.</p>':''}
    ${user?`<div class="cloud-capacity">${cloudUsageHtml()}</div>`:''}
    <details class="cloud-info" ${privacyOpen?'open':''}><summary>Qué se sincroniza</summary>
      <p class="hint">La nube es opcional. Transfiere rutas, estrategias, referencias, informes y calibración. Con tu autorización también guarda Mi perfil, incluidos bidón y geles, y Mi garaje. Los archivos pueden contener ubicaciones y datos de actividad. Solo se comparten con tu cuenta.</p>
      <p class="hint">Las credenciales, las preferencias del dispositivo y la ubicación en directo quedan fuera de la sincronización. Usa un perfil de navegador propio. Al cerrar sesión, los datos locales se conservan.</p>
      <p class="hint">Capacidad de sincronización: ${CLOUD_MAX_MIB} MB por biblioteca.</p>
    </details>
    <div class="cloud-footer"><a href="privacy.html" target="_blank" rel="noopener">Política de privacidad</a>
      ${user?`<button class="linkbtn small" data-act="cloud-logout" ${disabled}>Cerrar sesión</button>`:''}</div>
    ${user?`<details class="cloud-manage"><summary>Mis datos y privacidad</summary>
      <button class="btn block small" data-act="backup-export" ${disabled}>Descargar copia local</button>
      <p class="hint">Si eliminas la copia en la nube, conservarás las rutas de este dispositivo.</p>
      <button class="btn danger small block" data-act="cloud-erase" ${disabled}>Eliminar copia de la nube</button>
      <a href="privacy.html#es" target="_blank" rel="noopener">Privacidad y solicitud de eliminación de cuenta</a>
    </details>`:''}
  </div>`;
  dialog.setAttribute('aria-label','Mi perfil');
  if(!dialog.open)dialog.showModal();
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
async function syncRiderGarage(c,user,{prefer=null,manual=false}={}){
  if(CLOUD_CONFIG?.pilot===true||!store.get(garageConsentKey(user.id),false))return;
  const local=store.get(RIDER_KEY,null),base=store.get(garageBaseKey(user.id),null),remote=await c.readGarage();
  const token=canonical([user.id,local,remote?.revision||null]);
  if(c.who()?.id!==user.id||!cloudMayApply()||canonical(store.get(RIDER_KEY,null))!==canonical(local))throw Error('El perfil cambió durante la sincronización. Vuelve a intentarlo.');
  const validPrefer=manual&&SYNC.profileConflict?.token===token?prefer:null;
  const {action}=decideGarageSync(local,remote,base,validPrefer);
  if(action==='conflict'){
    SYNC.profileConflict={token,missing:!remote};
    throw Error('Mi perfil y Mi garaje tienen versiones distintas. Elige cuál conservar.');
  }
  if(action==='none'){SYNC.profileConflict=null;return;}
  const result=action==='upload'?await c.writeGarage(remote?.revision||null,local):remote;
  if(c.who()?.id!==user.id||!cloudMayApply()||canonical(store.get(RIDER_KEY,null))!==canonical(local))throw Error('El perfil local cambió. Se conserva; vuelve a sincronizar.');
  if(action==='download'&&!store.set(RIDER_KEY,result.garage))throw Error('No se pudo guardar el perfil recuperado en este dispositivo.');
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
    if(SYNC.profileConflict&&confirm('¿Conservar esa versión de Mi perfil y Mi garaje? La otra versión se sustituirá.'))return cloudCycle({manual:true,profilePrefer,restore:SYNC.recovery});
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
    return cloudCycle({manual:true,restore:SYNC.recovery});
  }
  if(act==='cloud-local'||act==='cloud-remote'){
    const prefer=act==='cloud-local'?'local':'cloud';
    if(confirm('¿Conservar esa versión en los registros en conflicto? Las demás versiones incompatibles no se conservarán en la sincronización. Descarga las copias antes si las necesitas.'))return cloudCycle({manual:true,prefer,restore:SYNC.recovery});
    return;
  }
  if(act==='cloud-erase'&&!confirm('¿Eliminar la copia privada de la nube? Tus datos locales no se borran. Pausa también la sincronización en otros dispositivos para evitar que vuelvan a subirla.'))return;
  const email=document.getElementById('cloud-mail')?.value?.trim(),otp=document.getElementById('cloud-otp')?.value;
  SYNC.pending=act==='cloud-code'?'Enviando código…':act==='cloud-verify'?'Verificando código…':'Procesando…';
  SYNC.busy=true;SYNC.error=false;cloudRefresh();
  try{
    if(act==='cloud-code'){if(email!==SYNC.mail)SYNC.sent=false;SYNC.mail=email;await c.sendCode(email);SYNC.sent=true;SYNC.message='Revisa tu correo e introduce el código.';}
    else if(act==='cloud-verify'){const user=await c.verifyCode(email,otp);try{const bound=await routeDB.get('syncmeta','__local_cloud_owner__');if(bound&&bound.owner!==user.id)throw Error('Esta biblioteca pertenece a otra cuenta. Usa otro perfil de navegador. No se ha transferido ningún dato.');}catch(e){await c.logout();throw e;}cloudConsent(false);SYNC.conflict=null;SYNC.remote=null;SYNC.recovery=null;SYNC.last=null;SYNC.sent=false;SYNC.profileConflict=null;SYNC.failures=0;SYNC.retryAt=0;SYNC.usage=null;SYNC.message='Sesión iniciada. La sincronización es opcional.';}
    else if(act==='cloud-renew-test'&&CLOUD_CONFIG?.pilot===true){await c.renewSession();await c.peek();SYNC.message='Renovación de sesión validada.';}
    else if(act==='cloud-logout'){cloudConsent(false);await c.logout();SYNC.conflict=null;SYNC.remote=null;SYNC.recovery=null;SYNC.last=null;SYNC.mail='';SYNC.profileConflict=null;SYNC.failures=0;SYNC.retryAt=0;SYNC.usage=null;SYNC.measure++;SYNC.message='Sesión cerrada. Los datos locales siguen aquí.';}
    else if(act==='cloud-erase'){
      cloudConsent(false);const user=c.who(),row=await c.read();if(row)await c.erase(row);if(user){const profile=await c.readGarage();if(profile)await c.eraseGarage(profile.revision);store.del(garageBaseKey(user.id));store.del(garageConsentKey(user.id));SYNC.profileConflict=null;await routeDB.remove('syncmeta',user.id);}
      SYNC.conflict=null;SYNC.remote=null;SYNC.recovery=null;SYNC.last=null;SYNC.message='Copia de nube eliminada. Biblioteca, perfil y garaje locales conservados.';
    }
  }catch(e){SYNC.error=true;SYNC.message=e.message;}
  finally{
    SYNC.busy=false;SYNC.pending='';cloudRefresh();
    if(act==='cloud-verify'&&c.who()&&dialog.open)void cloudMeasure();
    if(dialog.open&&dialog.querySelector('.cloud-dlg')&&(act==='cloud-code'||act==='cloud-verify')){
      const successfulLogin=act==='cloud-verify'&&!SYNC.error;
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
  const engine=plannerMode(),field=engine==='mtb'?'quality':engine==='motion'||engine==='road'?'detail':'';
  return !!field&&!!S.surf&&(!Array.isArray(S.surf[field])||!!S.surf.lite?.length);
}
function startStepSearches(retry=false){
  if(!S.surfaceAttempted||(retry&&S.sErr))void fetchSurface();
  // Con «Aplicar» también se vuelve a pedir el detalle que falta al motor elegido.
  else if(retry&&!S.sLoading&&S.sources?.surface!==false&&lacksDetail())void fetchSurface(true);
  if(retry&&GUSTS.state==='error'){GUSTS={key:'',members:null,points:[],state:''};askGusts();}
  if(S.view==='completa'){
    if(!S.fountains&&(!S.fErr||retry))void fetchFountains();
    if((!S.services||S.services.partial)&&(!S.svErr||retry))void fetchServices();
  }
}
function stepSnapshot(){
  const {start,pace,bikeChoice,wps,exp,open,feeding,feedMode,view,gph,gphAuto,every,fuel,sources}=S;
  return {start,pace,bikeChoice,wps,exp,open,feeding,feedMode,view,gph,gphAuto,every,fuel,sources};
}
function syncStepSources(){
  if(!S.sources.weather){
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
function enterStrategyStep(){
  if(!S.track||!S.tl||S.stepSession||S.raceView||strategyBusy?.route===S.id)return;
  const editing=S.stage==='plan';
  if(!editing)saveLast();
  const before=stepSnapshot();
  const F=fuel(), saved=riderGarage().habits;
  const fixedBottle=F.bottlesMode==='smart'&&(F.bottleSize!=null||F.habits?.bottleHc!=null);
  const fixedFood=!!F.habits?.gels?.length;
  S.stepSession={editing,before,total:stepTimeline().total,
    personalized:S.pace.intent==='custom'||fixedBottle||fixedFood,
    fixedBottle,fixedFood,autoIntent:S.pace.intent==='custom'?'z2':S.pace.intent,autoFtp:S.pace.ftp,autoFtpOk:S.pace.ok?.ftp,
    bottlePreference:fixedBottle?{ml:F.bottleSize||F.habits?.ml||600,bottleHc:F.habits?.bottleHc??null,count:F.habits?.count}:saved||{ml:600,bottleHc:null,standard:true},
    foodPreference:fixedFood?F.habits.gels:saved?.gels,
    weather:{wx:S.wx,wxKey:S.wxKey,wxStale:S.wxStale,wxErr:S.wxErr},pending:S.pendingSurface};
  Object.assign(S,planCopy(before));
  S.stage='strategy';
  // Se entra con las ventanas cerradas: su fila ya resume lo que hay dentro.
  delete S.open['step-scenarios'];delete S.open['step-confidence'];
  closeWaterMap(true);windAnimStop();planChrome(false);
  if(map){map.remove();map=null;}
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
    if(session.surface){SMART_UNDO.surfaceBefore={surf:session.surface.surf};rememberSurface(surfKey(),S.surf);}
    if(S.sources.surface&&S.sLoading&&S.surf)rememberSurface(surfKey(),S.surf);
    S.newWorkRoute=false;S.stage='plan';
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
  main.querySelector(S.stage==='plan'?'[data-act="step-configure"]':'[data-act="go"]')?.focus({preventScroll:true});
}
function planDiagnostics(){
  const {name,rows}=plannerWeather();
  return Wizard.diagnostics({...S,along:rows,weatherLabel:name,gusts:GUSTS.key===wxKeyNow()?GUSTS:null},rawSurfaceSegments(),timeCal().n,paceQ().allOk);
}
function stepDiagnostics(){
  const engine=plannerMode(),motion=engine==='motion'||engine==='road';
  if(motion&&S.sources?.weather!==false)askGusts();
  return planDiagnostics();
}
/** Datos de esta ruta que explican qué aporta cada motor. */
function engineWhy(key,pace){
  const central=(S.tlCentral||S.tl)?.total;
  if(key==='slow')return S.tlSlow&&central?engineReason(key,{slow:S.tlSlow.total,central}):'';
  const study=key==='mtb'?mtbFor():key==='precision'?precisionFor():key==='motion'||key==='road'?motionFor(key):null;
  return engineReason(key,{study,loading:!!S.sLoading,hasEle:S.track.hasEle,trail:pace.mtbTrail,company:pace.company,
    climbs:S.climbs.filter(c=>c.kind==='puerto').length,wind:!!S.wx&&!S.wxStale&&S.wxKey===wxKeyNow()});
}
/** Horario que tendría el plan con otro motor. Si hay rellenos automáticos, las paradas pueden cambiar con él:
 *  se previsualiza sobre una copia, sin modificar los bidones de la ruta. */
const enginePreviews=new WeakMap();
function engineTimeline(key,pace=S.pace){
  const tl=referenceTimeline(key);
  if(!tl||pace===S.pace&&(S.exp.engine===key||!(S.feeding&&S.pace.refillMin>0&&drinkMode()==='smart')))return tl;
  const saved=enginePreviews.get(tl),stamp=JSON.stringify([S.fuel,S.feeding,S.view]);
  if(saved?.pace===pace&&saved.plan===S.tl&&saved.stamp===stamp)return saved.value;
  const preview=strategyEvaluate(S.start,key,true,pace),value=preview.engine===key?preview.timeline:null;
  enginePreviews.set(tl,{pace,plan:S.tl,stamp,value});
  return value;
}
function stepScenarios(choice=S.pace){
  const models=availableModes().map(key=>{
    const pace=enginePace(key,choice);
    return {key,name:REFERENCES[key],why:engineWhy(key,pace),...stepMetrics(engineTimeline(key,pace))};
  });
  return Wizard.scenariosHtml(models,S.exp.engine||'',adviceNow());
}
const routeGrounds=()=>groundParts(surfSegs(),surfQuality());
/** Motor que mejor encaja con la bici, el terreno y las salidas incluidas. Se mide con el Central para que no dependa del elegido. */
function adviceNow(){
  const own=ownErrors(S.pace,{motion:motionHistory,mtb:mtbHistory});
  return {...recommendEngine({pace:S.pace,...trailTime(S.track.points,S.tlCentral||S.tl,routeGrounds()),loading:!!S.sLoading,own}),own};
}
/** Ventana «Elegir motor»: qué recomienda la app y qué gana o pierde cada motor frente al que usa el plan. */
function stepEngines(){
  const selected=S.exp.engine||'',advice=adviceNow(),open=isOpen('step-scenarios');
  const detail=advice.key===selected?'Es el recomendado para esta ruta':'Recomendado: '+REFERENCES[advice.key];
  if(!open)return {detail};
  const points=S.track.points,grounds=routeGrounds(),plan=stepTimeline(),load=tl=>R.rideLoad(tl.seg,S.pace.ftp);
  const from={key:plannerMode(),tl:plan,load:load(plan),...(selected?{note:'elegido'}:{name:'Automático'})};
  const pick=(key,text)=>`<input type="radio" name="engine" value="${key}" aria-label="${text}"${key===selected?' checked':''}>`;
  const rows=availableModes().map(key=>{
    const tl=engineTimeline(key),active=key===selected;
    if(!tl)return '';
    const lead=active?engineTraits(key,S.pace):engineComparison({points,grounds,from,to:{key,tl,load:load(tl)},pace:S.pace,arrival:mtbClock})+
      `<button type="button" class="tv-action" data-act="step-pick" data-engine="${key}">Usar ${REFERENCES[key]}</button>`;
    const option=!active?'':trailEngine(key)?mtbTrailSelector(S.pace,true):key==='road'?companySelector(S.pace,true):'';
    return `<div class="engine-choice"><label>${pick(key,'Usar '+REFERENCES[key])}</label>
      ${engineRow(key,{tag:active?'Elegido':'',mark:key===advice.key?'Recomendado':'',total:tl.total,base:plan.total,reference:active?'tu plan':'',lead})}${option}</div>`;
  });
  return {detail,open,body:engineAdvice(advice,{pace:S.pace,selected,own:advice.own})+engineGuide(isOpen('engine-guide'))+`
      <p class="hint">Marca el círculo para usar un motor. Abre su fila para ver qué ganas y qué pierdes frente a tu plan.</p>
      <div class="engine-choices" role="radiogroup" aria-label="Motor del plan">
        <label class="engine-choice is-auto">${pick('','Automático')}<span><b>Automático</b><small>Horario del Central, con el margen del Conservador para agua y comida.</small></span></label>
        ${rows.join('')}</div>`};
}
/** Ventana «Confianza»: qué datos hay, qué aporta cada uno y qué falta. La misma lectura sirve en Ruta y en la vista rápida. */
function confidenceNow(d=planDiagnostics()){
  const p=S.pace,cal=timeCal(),engine=plannerMode(),q=paceQ();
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
function pickEngine(key,choice=S.pace){
  if(S.stage!=='strategy')return;
  if(key&&(!availableModes().includes(key)||!referenceTimeline(key)))return toast('Ese motor no está disponible en esta ruta.',true);
  S.pace=enginePace(key,choice);selectEngine(S.exp,key);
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
function applyEngine(key,pace){
  const before=planCopy(stepSnapshot());
  const selected=strategyEvaluate(S.start,key,false,pace);
  if((selected.exp.engine||'')!==key)return false;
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
    editing:session.editing,disabled:!metrics.ready,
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
  for(const selector of ['.step-list','[role="status"]','.step-label + .step-note']){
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
function habitsPanel(){
  if(!S.track||S.raceView||officialOnly()||S.stage!=='plan')return;
  const id=S.id,profile=riderGarage().habits;
  dialog.innerHTML=`<form class="dlg tv-ui step-dialog" data-step-panel="habits">
    <h3>Bidón y geles<button type="button" class="linkbtn" data-act="close" aria-label="Cerrar">${ic('close')}</button></h3>
    <div class="step-body"></div><p role="alert" class="bad" hidden></p>
    <button type="submit" class="tv-action is-primary">Aplicar a esta ruta</button></form>`;
  const form=dialog.querySelector('form');
  const read=renderHabits(form,{fuel:fuel(),profile,products:pantry()});
  form.addEventListener('submit',e=>{
    e.preventDefault();
    if(id!==S.id||S.stage!=='plan'||SYNC.applying||officialOnly())return;
    const value=read();if(!value)return;
    setRouteHabits(S.fuel,value.habits);
    dialog.close();BKEY=null;WMEMO=null;retime();update();
    main.querySelector('[data-act="route-habits"]')?.focus({preventScroll:true});
  });
  dialog.showModal();dialog.scrollTop=0;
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
    direct?stepScenarios()+mtbTrailSelector(S.pace,trailEngine(S.exp.engine))+companySelector(S.pace,S.exp.engine==='road'):editorHtml(kind,S,kind==='nutrition'?mealPreviews():null);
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
      const key=e.submitter?.name==='automatic'?'':data.get('scenario');
      const pace=enginePace(key,{mtbTrail:data.get('mtbTrail'),company:data.get('company')});
      if(key!==''&&(!availableModes().includes(key)||!referenceTimeline(key)))error='Elige un motor disponible.';
      else if(applyEngine(key,pace))return;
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
  dialog.innerHTML=`<div class="dlg tv-ui step-dialog"><h3>Firme de OpenStreetMap<button type="button" class="linkbtn" data-act="close" aria-label="Cerrar">${ic('close')}</button></h3>
    <ul class="step-list">${row('Actual',prev,S.surf)}${row('Con el nuevo firme',next,pending.candidate)}</ul>
    <p class="step-note">${stepDelta(prev.total,next.total)}. Se mantienen tus vatios, la salida y las paradas manuales. ${draft?'El cambio se guarda al actualizar la estrategia.':'Si aplicas el cambio, revisa los códigos de Garmin.'}</p>
    <button class="tv-action is-primary" data-act="step-apply-data">Aplicar nuevo firme</button>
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
  if(action==='compare'||action==='trust')return openStepWindow(action==='compare'?'scenarios':'confidence');
  if(action==='review-data')return reviewSurface();
  if(action==='apply-data'||action==='keep-data')return resolveSurface(action==='apply-data');
  if(S.stage!=='strategy')return;
  if(action==='back'||action==='create')return finishStep(action==='create');
  if(action==='start')return startPickerOpen();
  if(action==='auto'||action==='manual')return stepPlanning(action==='manual');
  if(action==='pick'){
    pickEngine(button.dataset.engine);
    // El botón desaparece al aplicarse: el foco pasa al motor elegido y lo deja a la vista.
    return main.querySelector('[name="engine"]:checked')?.focus();
  }
  if(['sencilla','rapida','completa'].includes(action))return stepMode(action);
  return stepPanel(action==='notice'?'data':action);
}

// Calendar propio: los selectores nativos de fecha/hora de algunos móviles son ruletas.
let START_PICK = null;
const startDayLabel = ms => new Date(ms).toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
const startMonth = ms => {const d=new Date(ms);return new Date(d.getFullYear(),d.getMonth(),1).getTime();};
function startCalendarCells(month) {
  const d=new Date(month), y=d.getFullYear(), m=d.getMonth(), lead=(new Date(y,m,1).getDay()+6)%7, n=new Date(y,m+1,0).getDate();
  return [...Array(lead).fill(null), ...Array.from({length:n},(_,i)=>new Date(y,m,i+1).getTime())];
}
function startPickerHtml(p) {
  const ms=p.month, title=new Date(ms).toLocaleDateString('es-ES',{month:'long',year:'numeric'});
  return `<div class="dlg start-picker"><h3>Fecha y hora de salida <button type="button" class="linkbtn" data-act="close" aria-label="Cerrar">×</button></h3>
    <div class="cal-nav"><button type="button" class="rb" data-act="start-month" data-delta="-1" aria-label="Mes anterior">‹</button><b aria-live="polite">${esc(title)}</b><button type="button" class="rb" data-act="start-month" data-delta="1" aria-label="Mes siguiente">›</button></div>
    <div class="cal-grid" role="group" aria-label="Calendario">${['L','M','X','J','V','S','D'].map((l,i)=>`<span aria-label="${['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'][i]}">${l}</span>`).join('')}
    ${startCalendarCells(ms).map(day=>day===null?'<span></span>':`<button type="button" data-act="start-day" data-day="${day}" aria-pressed="${day===p.day}" aria-label="${esc(startDayLabel(day))}" ${day===startOfDay(Date.now())?'aria-current="date"':''}>${new Date(day).getDate()}</button>`).join('')}</div>
    <div class="cal-selected"><span class="eyebrow">Salida seleccionada</span><b>${esc(startDayLabel(p.day))}</b></div>
    <div class="cal-time"><label>Hora<input id="start-hour" type="text" inputmode="numeric" maxlength="2" value="${esc(p.h)}" autocomplete="off"></label><b>:</b><label>Minutos<input id="start-minute" type="text" inputmode="numeric" maxlength="2" value="${esc(p.min)}" autocomplete="off"></label></div>
    <p id="start-error" class="bad" role="alert" hidden>Introduce una hora válida entre 00:00 y 23:59.</p>
    <button type="button" class="btn go block" data-act="start-apply">Aplicar salida</button></div>`;
}
function startPickerOpen() {
  const d=new Date(S.start);
  START_PICK={month:startMonth(S.start),day:startOfDay(S.start),h:String(d.getHours()).padStart(2,'0'),min:String(d.getMinutes()).padStart(2,'0')};
  dialog.innerHTML=startPickerHtml(START_PICK); if(!dialog.open)dialog.showModal();
}
function readStartPickerTime() {
  if(!START_PICK)return;
  START_PICK.h=document.getElementById('start-hour')?.value??START_PICK.h;
  START_PICK.min=document.getElementById('start-minute')?.value??START_PICK.min;
}
function startPickerMove(delta) {
  if(!START_PICK)return;
  readStartPickerTime();const d=new Date(START_PICK.month);
  START_PICK.month=new Date(d.getFullYear(),d.getMonth()+delta,1).getTime();
  dialog.innerHTML=startPickerHtml(START_PICK);
  dialog.querySelector(`[data-act="start-month"][data-delta="${delta}"]`)?.focus();
}
function startPickerDay(day) {
  if(!START_PICK||!Number.isFinite(day))return;
  readStartPickerTime();START_PICK.day=day;
  dialog.innerHTML=startPickerHtml(START_PICK);
  dialog.querySelector(`[data-day="${day}"]`)?.focus();
}
function startPickerValue(p) {
  if(!p||!/^\d{1,2}$/.test(p.h)||!/^\d{1,2}$/.test(p.min)||+p.h>23||+p.min>59)return null;
  const d=new Date(p.day); d.setHours(+p.h,+p.min,0,0);
  return d.getHours()===+p.h && d.getMinutes()===+p.min ? d.getTime():null;
}
function startPickerApply() {
  readStartPickerTime();const ms=startPickerValue(START_PICK);
  if(ms===null) {document.getElementById('start-error').hidden=false;return;}
  S.start=ms;dialog.close();retime();update();fetchWeather();
}
function salidaHtml() {
  return `<button type="button" class="btn block setup-start" data-act="start-calendar" aria-haspopup="dialog"><span>Fecha y hora de salida</span><b class="num">${esc(new Date(S.start).toLocaleDateString('es-ES'))} · ${hm(S.start)}</b></button>
    <button class="btn block" data-act="best">Buscar mejor hora</button>`;
}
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
  const intentInfo = custom ? 'Tú pones los vatios de llano, subida y bajada.' : `${I.label}: llano al ${pc(I.flat)}, subida al ${pc(I.climb)} y bajada al ${pc(I.down)} del FTP.`;
  const driftInfo = p.drift.on ? ` La deriva baja los vatios un ${p.drift.pct} % pasadas ${p.drift.afterH} h pedaleando o el km ${p.drift.afterKm}, lo que ocurra antes.` : '';
  const additional=`<label class="check"><input type="checkbox" data-drift-on ${p.drift.on ? 'checked' : ''}> Deriva de fatiga: menos vatios al final</label>
    ${p.drift.on ? `<div class="pace-grid pace-3">${dnum('pct', 'Baja', '%', 1, 30)}${dnum('afterH', 'Desde', 'h', 0.5, 24, 0.5)}${dnum('afterKm', 'o km', 'km', 10, 1000)}</div>` : ''}
    <p class="lbl">Paradas</p>
    <div class="pace-grid">${stopSel('refillMin', 'Al rellenar agua', [0, 3, 5, 8, 10])}${stopSel('stopMin', 'Parada manual nueva', [0, 5, 10, 15, 20])}</div>
    <p class="hint info" data-info="ritmo-modo">${esc(intentInfo)} La subida cuenta desde el 3 % de pendiente y la bajada desde el −3 %. Los vatios son medios, no normalizados.${esc(driftInfo)}</p>
    <p class="hint">Calibración de tiempo (motor v45): <span class="num">${timeCal().n}/3</span> actividades mínimas · factor de tiempo <span class="num">${nf1.format(timeFactor()*100)} %</span>. ${Object.keys(timeCal().terrain).length?Object.keys(timeCal().terrain).length+' firmes con ajuste específico. ':''} ${timeRows().length?'<button class="linkbtn" data-act="time-cal-clear">Borrar calibración de tiempo</button>':''}</p>`;
  const advanced=setup?additional:pvSecondary('pv-pace-advanced',p.drift.on?'Fatiga activa, paradas y calibración':'Fatiga, paradas y calibración',additional);
  const effort=`${setup?'':`<label class="pf pf-wide"><span class="pf-l">Intención del día</span><select data-intent aria-describedby="intent-line">${Object.entries(R.INTENTS).map(([k, v]) => `<option value="${k}" ${p.intent === k ? 'selected' : ''}>${v.label}</option>`).join('')}</select></label>`}
    <p class="intent-line num" id="intent-line">Llano ${w.flat} W · subida ${w.climb} W · bajada ${w.down} W<span data-info-anchor="ritmo-modo"></span></p>
    ${(p.climbs||[]).length?`<div class="row"><p class="hint">${p.climbs.length===1?'1 subida tiene':p.climbs.length+' subidas tienen'} su propia potencia. Se cambia en Rutómetro.</p><button type="button" class="btn small" data-act="climbs-reset">Quitar</button></div>`:''}
    ${custom ? `<div class="pace-grid pace-3">${num('pFlat', 'Llano', 'W', 60, 500)}${num('pClimb', 'Subida', 'W', 60, 600)}${num('pDown', 'Bajada', 'W', 20, 400)}</div>` : ''}`;
  return `${setup?paceQualityHtml():effort}
    <p class="lbl">Tu potencia y tu peso</p>
    <div class="pace-grid pace-3">${num('ftp', 'FTP', 'W', 80, 600)}${num('rider', 'Ciclista', 'kg', 30, 150)}${num('bike', 'Bici', 'kg', 5, 30)}</div>
    <p class="lbl">Tu bici</p>
    <div class="seg seg2" role="group" aria-label="Tipo de bici">${Object.entries(R.BIKE_PROFILES).map(([k, v]) => `<button type="button" aria-pressed="${p.profile === k}" data-profile="${k}" class="${p.profile === k ? 'on' : ''}">${v.label}</button>`).join('')}</div>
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
    : S.eleSrc === 'dem' ? 'Modelo del terreno: IGN (25 m) en España y Copernicus (90 m) en el resto. Es uniforme para cualquier track, pero no ve puentes ni túneles (se corrigen solos los saltos de ida y vuelta).'
    : !S.track.hasEle ? 'El archivo no trae altitud.'
    : `La que trae el archivo${q.noise ? ` (ruido ±${nf1.format(q.noise)} m${q.repaired ? `, ${q.repaired} salto${q.repaired > 1 ? 's' : ''} de túnel o puente arreglado${q.repaired > 1 ? 's' : ''}` : ''})` : ''}.`;
}
function eleHtml() {
  const noisy = S.eleSrc === 'file' && S.full?.quality?.noise >= 4, note = eleNote();
  return `<p class="lbl">Altitud<span data-info-anchor="altitud"></span></p>
    <div class="seg"><button data-elesrc="file" class="${S.eleSrc === 'file' ? 'on' : ''}" ${S.track.hasEle ? '' : 'disabled'}>Del archivo</button><button data-elesrc="dem" class="${S.eleSrc === 'dem' ? 'on' : ''}">Del terreno</button></div>
    <p class="hint info" data-info="altitud">${note}</p>
    ${noisy ? '<p class="warn">La altitud de este archivo tiene mucho ruido (suele pasar con el GPS del móvil o del reloj). Prueba con la del terreno: el desnivel y las subidas saldrán más fiables.</p>' : ''}
    ${S.eleSrc === 'dem' && S.dem && !S.demLoading ? '<button type="button" class="btn small" data-act="dem-reload">Actualizar altitud del terreno</button>' : ''}
    ${S.demErr ? `<p class="warn">${esc(S.demErr)}</p>` : ''}`;
}
function riderGarage(){return normalizeGarage(store.get(RIDER_KEY,null))}

function setupOptions(values,selected){return Object.entries(values).map(([k,v])=>`<option value="${esc(k)}" ${selected===k?'selected':''}>${esc(v)}</option>`).join('')}

function setupRiderHtml(){
  const g=riderGarage(),b=S.bikeChoice,p=S.pace,known=g.bikes.find(x=>x.id===b?.id),isCurrent=known&&JSON.stringify(snapshotBike(known))===JSON.stringify(b)&&p.profile===b.profile&&(b.mass==null||p.bike===b.mass);
  return `<section class="setup-card"><div class="setup-head"><h2>Perfil del ciclista</h2><button class="btn small" data-act="rider-edit">Editar perfil</button></div><div class="setup-body"><div class="setup-stats"><div><small>FTP de esta ruta</small><b>${int(p.ftp)} <small>W</small></b></div><div><small>Ciclista</small><b>${nf1.format(p.rider)} <small>kg</small></b></div></div>${p.descent?`<p class="hint">${esc(gearText({profile:p.profile,descent:p.descent}).replace(/^./,c=>c.toUpperCase()))}.</p>`:''}<p class="hint">${g.rider.ftp!=null&&g.rider.mass!=null?'Perfil reutilizable guardado.':'Los valores sin confirmar son estimaciones. Configura tu perfil.'}</p></div></section>
  <section class="setup-card"><div class="setup-head"><h2>Mi garaje</h2><button class="btn small" data-act="garage-open">Gestionar bicis</button></div><div class="setup-body">
  <label class="setup-field">Bicicleta para esta ruta<select data-garage-select><option value="" ${!isCurrent?'selected':''}>${b?esc(b.name)+' (configuración guardada)': 'Configuración de esta ruta'}</option>${g.bikes.map(x=>`<option value="${esc(x.id)}" ${isCurrent&&x.id===b.id?'selected':''}>${esc(x.name)} · ${esc(BIKE_TYPES[x.profile].mode)}</option>`).join('')}</select></label>
  <div class="setup-bike-line"><span><b>${esc(b?.name||BIKE_TYPES[p.profile]?.label||'Bicicleta')}</b><small>${esc(b?.subtype||R.BIKE_PROFILES[p.profile]?.label||'')} · ${nf1.format(p.bike)} kg${gearText({...p,descent:null})?' · '+esc(gearText({...p,descent:null})):''}</small></span>${known?`<button class="btn small" data-act="garage-edit" data-id="${esc(known.id)}">Editar</button>`:''}</div>
  ${!g.bikes.length?'<button class="btn block" data-act="garage-add">+ Añadir bicicleta</button>':''}</div></section>`;
}

function setupIntentHtml(){
  const cfg=outingConfig(S.outing,S.priority,S.pace.intent);
  return `<label class="setup-field">Tipo de salida<select data-setup-outing>${setupOptions(OUTINGS,cfg.type)}</select></label>
    <label class="setup-field">Prioridad de la ruta<select data-setup-priority>${setupOptions(PRIORITIES,cfg.priority)}</select></label>
    <label class="setup-field">Modelo de ritmo<select data-intent>${setupOptions(Object.fromEntries(Object.entries(R.INTENTS).map(([k,v])=>[k,v.label])),S.pace.intent)}</select></label>`;
}

function riderEdit(){
  const g=riderGarage(),active=!!S.track&&S.stage==='setup'&&!S.raceView;
  dialog.innerHTML=`<div class="dlg setup-dialog tv-ui step-dialog"><h3>Mis datos <button class="linkbtn" data-act="close" aria-label="Cerrar">✕</button></h3><form id="rider-profile-form"><div class="setup-form"><p class="hint">Datos de referencia para nuevas rutas. No modifican rutas antiguas.</p><div class="grid2"><label class="setup-field">FTP (W)<input name="ftp" type="number" min="80" max="600" step="1" value="${esc(g.rider.ftp??'')}"></label><label class="setup-field">Masa ciclista (kg)<input name="mass" type="number" min="30" max="150" step="0.1" value="${esc(g.rider.mass??'')}"></label></div>
    <div class="grid2"><label class="setup-field">Cómo bajas en asfalto<select name="descentRoad">${setupOptions(descentOptions(),g.rider.descent?.road||'')}</select></label><label class="setup-field">Cómo bajas en tierra<select name="descentDirt">${setupOptions(descentOptions(),g.rider.descent?.dirt||'')}</select></label></div>
    ${active?'<label class="check"><input name="apply" type="checkbox" checked> Aplicar estos datos a esta ruta</label>':''}<button class="btn primary block" type="submit">Guardar perfil</button><p class="hint" role="status" id="rider-save-msg"></p></div></form></div>`;
  if(!dialog.open)dialog.showModal();
  const form=dialog.querySelector('form');
  form.addEventListener('submit',e=>{
    e.preventDefault();const f=new FormData(form);
    const next=normalizeGarage({...riderGarage(),rider:{ftp:f.get('ftp'),mass:f.get('mass'),descent:riderDescent({road:f.get('descentRoad'),dirt:f.get('descentDirt')})}});
    if(!store.set(RIDER_KEY,next)){dialog.querySelector('#rider-save-msg').textContent='No hay espacio para guardar el perfil.';return;}
    if(active&&S.track&&S.stage==='setup'&&f.has('apply')){S.pace=routeProfile(S.pace,next,S.bikeChoice);retime();update();}
    dialog.close();if(!S.track)renderHome();toast('Perfil guardado');
  });
}

function profileHabits(){
  dialog.innerHTML=`<form class="dlg tv-ui step-dialog" id="profile-habits-form"><h3>Bidones y comida<button type="button" class="linkbtn" data-act="close" aria-label="Cerrar">${ic('close')}</button></h3><div class="step-body"></div><p role="alert" class="bad" hidden></p><button type="submit" class="tv-action is-primary">Guardar</button><p class="hint" role="status"></p></form>`;
  if(!dialog.open)dialog.showModal();
  const form=dialog.querySelector('form'),read=renderHabits(form,{fuel:{habits:riderGarage().habits,bottlesMode:'smart'},products:pantry(),profileEditor:true});
  form.addEventListener('submit',e=>{
    e.preventDefault();const value=read();if(!value)return;
    if(!store.set(RIDER_KEY,normalizeGarage({...riderGarage(),habits:value.habits}))){form.querySelector('[role=status]').textContent='No hay espacio para guardar.';return;}
    dialog.close();if(!S.track)renderHome();toast('Bidones y comida guardados');
  });
  dialog.scrollTop=0;
}

function garageOpen(){
  const g=riderGarage();
  dialog.innerHTML=`<div class="dlg setup-dialog"><h3>Mi garaje <button class="linkbtn" data-act="close" aria-label="Cerrar">✕</button></h3><div class="setup-form">${g.bikes.length?g.bikes.map(b=>`<div class="setup-garage-item"><div><b>${esc(b.name)}</b><p class="hint">${esc(BIKE_TYPES[b.profile].label)} · ${esc(b.subtype)}${b.mass!=null?' · '+nf1.format(b.mass)+' kg':''}${gearText(b)?' · '+esc(gearText(b)):''}${g.defaultId===b.id?' · Predeterminada':''}</p></div><div class="setup-garage-actions"><button class="btn small" data-act="garage-edit" data-id="${esc(b.id)}">Editar</button><button class="btn small" data-act="garage-delete" data-id="${esc(b.id)}">Eliminar</button></div></div>`).join(''):'<p class="hint">Todavía no tienes bicicletas guardadas.</p>'}<button class="btn primary block" data-act="garage-add">+ Añadir bicicleta</button></div></div>`;
  if(!dialog.open)dialog.showModal();
}

function garageEdit(id=''){
  const g=riderGarage(),b=g.bikes.find(x=>x.id===id),profile=b?.profile||'road_endurance';
  const choices=p=>BIKE_SUBTYPES[p].map(t=>`<option ${t===b?.subtype?'selected':''}>${esc(t)}</option>`).join('');
  dialog.innerHTML=`<div class="dlg setup-dialog"><h3>${b?'Editar bicicleta':'Añadir bicicleta'} <button class="linkbtn" data-act="garage-open" aria-label="Volver al garaje">✕</button></h3><form id="garage-bike-form"><div class="setup-form"><label class="setup-field">Nombre<input name="name" maxlength="80" required value="${esc(b?.name||'')}" placeholder="Marca / modelo"></label><div class="grid2"><label class="setup-field">Modalidad / modelo<select name="profile">${setupOptions(Object.fromEntries(Object.entries(BIKE_TYPES).map(([k,v])=>[k,v.label])),profile)}</select></label><label class="setup-field">Tipo de bicicleta<select name="subtype">${choices(profile)}</select></label></div><div class="grid2"><label class="setup-field">Masa bicicleta (kg)<input type="number" name="mass" min="5" max="30" step="0.1" value="${esc(b?.mass??'')}"></label><label class="setup-field">FTP específico (opcional)<input type="number" name="ftp" min="80" max="600" step="1" value="${esc(b?.ftp??'')}" placeholder="Perfil"></label></div><label class="setup-field">Neumáticos<select name="tyre">${setupOptions(tyreOptions(profile),b?.tyre||'')}</select></label><label class="setup-field">Postura habitual<select name="position">${setupOptions(positionOptions(),b?.position||'')}</select></label><p class="hint">Cambian el tiempo previsto. Si dudas, déjalos en normal.</p><label class="setup-field">Modelo y medida del neumático (solo como nota)<input name="tires" maxlength="100" value="${esc(b?.tires||'')}" placeholder="Marca, 700 × 28"></label><label class="check"><input type="checkbox" name="defaultBike" ${!g.bikes.length||g.defaultId===id?'checked':''}> Predeterminada en rutas nuevas</label>${S.track&&S.stage==='setup'?'<label class="check"><input type="checkbox" name="useBike" checked> Usar para esta ruta</label>':''}<button class="btn primary block" type="submit">Guardar bicicleta</button><p class="hint" role="status" id="garage-save-msg"></p></div></form></div>`;
  if(!dialog.open)dialog.showModal();
  const form=dialog.querySelector('form');
  form.elements.profile.addEventListener('change',()=>{form.elements.subtype.innerHTML=choices(form.elements.profile.value);const tyre=form.elements.tyre,v=tyre.value;tyre.innerHTML=setupOptions(tyreOptions(form.elements.profile.value),v);});
  form.addEventListener('submit',e=>{e.preventDefault();const f=new FormData(form),bid=b?.id||'b-'+(globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10)),nextBike={id:bid,name:f.get('name'),profile:f.get('profile'),subtype:f.get('subtype'),mass:f.get('mass'),ftp:f.get('ftp'),tires:f.get('tires'),tyre:f.get('tyre'),position:f.get('position')};
    if(!b&&g.bikes.length>=100){dialog.querySelector('#garage-save-msg').textContent='El garaje admite hasta 100 bicicletas.';return;}
    const next=normalizeGarage({...g,bikes:b?g.bikes.map(x=>x.id===bid?nextBike:x):[...g.bikes,nextBike],defaultId:f.has('defaultBike')?bid:g.defaultId===bid?(g.bikes.find(x=>x.id!==bid)?.id||bid):g.defaultId});
    if(!next.bikes.some(x=>x.id===bid)||!store.set(RIDER_KEY,next)){dialog.querySelector('#garage-save-msg').textContent='Comprueba los datos o el espacio disponible.';return;}
    if(f.has('useBike')&&S.track&&S.stage==='setup')useGarageBike(bid);
    garageOpen();toast('Bicicleta guardada');
  });
}

function useGarageBike(id){
  if(!S.track||S.raceView||S.stage!=='setup')return;
  const g=riderGarage(),b=g.bikes.find(x=>x.id===id);if(!b)return;
  S.bikeChoice=snapshotBike(b);S.pace=routeProfile(S.pace,g,b);
  if(S.newWorkRoute)applyWorkPreference();
  retime();update();
}

function renderSetup(){
  closeWaterMap(true);
  windAnimStop();
  planChrome(false);
  if(S.enruta)enrutaExit({silent:true});
  if(map){map.remove();map=null;}
  const t=S.track;
  main.innerHTML=`<div class="setup-page">
    <div class="setup-title"><h2>Nueva ruta</h2><button class="btn small" data-act="home">Cambiar GPX / FIT</button></div>
    <div class="setup-layout">
      <div class="setup-stack">
        <section class="setup-card"><div class="setup-head"><h2>Ruta</h2></div><div class="setup-body">
          <div class="setup-file"><span class="setup-file-icon">GPX / FIT</span><b>${esc(S.name)}</b></div>
          <div class="setup-stats"><div><small>Distancia</small><b>${km(t.distance)} <small>km</small></b></div><div><small>Desnivel positivo</small><b>${t.hasEle?int(t.gain):'—'} <small>m+</small></b></div></div>
          ${hubProfile(t)}
          <details class="setup-details" data-sec="setup-track" ${S.open['setup-track']?'open':''}><summary>Opciones del track</summary><div>
            <p class="hint info" data-info="sentido">En el sentido del track. Si vas a hacerla al revés, dale la vuelta.</p>
            <div class="info-line"><button class="btn" data-act="reverse">Invertir sentido</button><span data-info-anchor="sentido"></span></div>${eleHtml()}</div></details>
        </div></section>
        <section class="setup-card"><div class="setup-head"><h2>Salida</h2></div><div class="setup-body">${salidaHtml()}</div></section>
        <section class="setup-card"><div class="setup-head"><h2>Configuración de ruta</h2></div><div class="setup-body">${setupIntentHtml()}
          <details class="setup-details" data-sec="setup-advanced" ${S.open['setup-advanced']?'open':''}><summary>Ajustes avanzados del ritmo</summary><div>${ritmoHtml(true)}</div></details>
          </div></section>
      </div>
      <div class="setup-stack">${setupRiderHtml()}
        <section class="setup-card setup-ready"><div class="setup-head"><h2>Resumen previsto</h2></div><div class="setup-body"><div id="arrive">${arriveHtml()}</div><button class="btn go" data-act="go">Continuar a estrategia →</button>${PACING_URL?`<button class="btn block pacing-go" data-act="to-pacing">${svg('bolt')}Vatios y nutrición (Pacing)</button>`:''}</div></section>
      </div>
    </div>${foot()}</div>`;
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
const detailTab = '<span class="ver">Detalles</span>';

function renderPlan() {
  plannerPage = '';
  plannerScroll = 0;
  plannerFocus = '';
  fitted = false;
  closeWaterMap(true);
  pvChecked = S.feeding ? pvTiming() : null;
  planChrome(true);
  windAnimStop();
  if (S.enruta) enrutaExit({ silent: true });
  if (map) { map.remove(); map = null; }
  main.innerHTML = `
    <div id="top"></div>
    <section class="pv-facts" id="sec-resumen" hidden><div id="s1"></div></section>
    <section id="sec-mapa" hidden>
    <details class="card2 sub fsub" id="mapcard" data-sec="submapa" ${isOpen('submapa', true) ? 'open' : ''}>
      <summary class="subhead"><h3>El mapa<small class="fsum" id="mapsum"></small></h3>${detailTab}</summary>
      <div class="subbody">
      <div class="colorby"><span class="lbl">Colorear por</span><div class="seg" id="modes">${[['track', 'Track'], ['viento', 'Viento'], ['rachas', 'Rachas'], ['temp', 'Temp.'], ['superficie', 'Firme'], ['precision', 'Precisión']].map(([k, l]) => `<button data-mode="${k}">${l}</button>`).join('')}</div></div>
      <div id="legend" class="legend"></div>
      <p class="hint" id="surfstatus"></p>
      <div class="chiprow seg mini chips" role="group" aria-label="Capas del mapa">${chipRowHtml()}</div>
      <div class="map-wrap" id="mapwrap"><div id="map"></div><div class="hint-map" id="maphint" hidden><span>Toca el track donde quieras el waypoint</span> · <button class="linkbtn" style="color:inherit" data-act="cancelwp">Cancelar</button></div>
        <div class="windbadge" id="windbadge" role="img" hidden></div></div>
      <div class="cardfoot"><button class="btn small" data-act="add-turn">+ Marcar giro</button><button class="btn small" data-act="addwp">+ Waypoint en el mapa</button></div>
      </div>
    </details>
    <details class="card2 sub fsub" id="profbox" data-sec="subperfil" ${isOpen('subperfil', true) ? 'open' : ''}>
      <summary class="subhead"><h3>El perfil<small class="fsum" id="profsum"></small></h3>${detailTab}</summary>
      <div class="subbody">
      <div id="rangebar"></div>
      <div class="prof-tools"><div class="tg"><span class="lbl">Eje</span><div class="seg mini" id="profaxis"></div></div><div class="tg"><span class="lbl">Color</span><div class="seg mini" id="profcolor"></div></div><button class="btn small icon-only prof-full" data-act="prof-full" aria-label="Perfil a pantalla completa" title="Pantalla completa">${ic('expand')}</button></div>
      <p id="pinfo" class="readout">Toca el perfil para ver la hora, el tiempo y el viento en ese punto.</p>
      <div id="profile"></div>
      <div id="pzoom"></div>
      <p class="hint">Toca para ampliar · arrastra los extremos para quedarte con un tramo.</p>
      </div>
    </details>
    <details class="card2 sub fsub" id="climbs" data-sec="subclimbs" ${isOpen('subclimbs', true) ? 'open' : ''}></details>
    </section>
    <div id="rest"></div>
    ${foot()}`;
  headHeight();
  initMap();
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
  if(S.fuel?.waterAck){const w=waterAssessment();if(w.state==='covered'||w.state==='incomplete'||S.fuel.waterAck!==waterAckKey(w))delete S.fuel.waterAck;}
  if(!S.feeding)pvChecked=null;
  else if(!pvChecked||pvChecked.id!==S.id||pvChecked.official!==officialOnly())pvChecked=pvTiming();
  pruneNoticeReads();
  saveLast();
  if (BEST.open && dialog.open) renderBest();
  else if(dialog.open&&dialog.querySelector('.notice-center'))noticeOpen();
  refreshRaceStatus();
  bookRefresh();
  if (qvLive()) renderQuick();
  if (S.stage !== 'plan') { const ae = document.activeElement, ks = ae && main.contains(ae) ? paceFocusKey(ae) : null; renderSetup(); if (ks) main.querySelector(ks)?.focus(); return; }
  renderTop();
  const facts = document.getElementById('sec-resumen');
  facts.hidden = !['ruta','tiempo'].includes(plannerPage);
  if (!facts.hidden) renderSummary();
  else document.getElementById('s1').replaceChildren();
  const maps=document.getElementById('sec-mapa');
  maps.hidden=!pvMaps.includes(plannerPage);
  for(const node of maps.children){
    node.hidden=node.id!==plannerPage;
    if(!node.hidden) node.open=true;
  }
  renderLegend(); drawMap(); windBadge(); if (S.windAnim) { windAnimToggle(); windCanvasReset(); } renderProfile(); renderClimbs(); renderRest();
  document.querySelectorAll('#modes button').forEach((b) => b.classList.toggle('on', b.dataset.mode === S.mode));
}

/** Frase que se ve con las secciones 1 y 2 cerradas: hora de llegada y una sola alerta, y el tramo elegido. */
function secSums(end, total) {
  const e1 = document.getElementById('s1sum'), e2 = document.getElementById('s2sum');
  if (e1) {
    const v = verdictData(), risks = riskList(), bad = v?.level === 'bad' || risks.some(r=>r.level==='bad'), warn = !bad && (v?.level === 'warn' || risks.length>0);
    const status = bad ? 'NO-GO' : warn ? 'Precaución' : v?.level==='go' ? 'GO' : 'Sin confirmar';
    const count = risks.length ? ` · ${risks.length} aviso${risks.length===1?'':'s'}` : '';
    e1.innerHTML = `<span class="num s1-hours">${hm(S.start)} → ${hm(end)} · ${dur(total)}</span><span class="s1-status">${status}${count}</span>`;
    e1.dataset.lvl = bad?'bad':warn?'warn':'';
  }
  if (e2) e2.textContent = `Mapa, perfil y ${shown().length} subida${shown().length === 1 ? '' : 's'}${S.range ? ` · tramo km ${km(S.range[0])}–${km(S.range[1])}` : ''}`;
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
function waterComparisonHtml(){
  const {data,view}=waterComparison();
  return waterPanel(data,view);
}
// Se comparten los datos con el mapa. Solo «Aplicar» modifica un escenario simulado.
function waterMainControls(m,salts=''){
  const level=fluidSweat(),manual=!!fuel().mlh,naManual=!fuel().naAuto,na=naTargetNow();
  const temp=withPlan(()=>waterWeatherUnavailable()?null:meanTemp());
  const weather=Number.isFinite(temp)?nf1.format(temp)+' °C de media':S.wxLoading?'Actualizando…':'Sin previsión completa';
  return `<section class="wm-autonomy tv-ui tv-panel">
    <div class="pv-priority-line"><h3 class="tv-section">${ic('drop')} Tu sudoración: agua y sales</h3><span class="tv-meta">${weather}</span></div>
    <div class="wm-main-controls">
      <label>Sudoración habitual<select data-water-sweat>${Object.entries(WATER_SWEAT).map(([v,name])=>`<option value="${v}" ${level===v?'selected':''}>${name}</option>`).join('')}</select></label>
      <label>Sal en el sudor<select data-sweat-salt>${[['low','Poca'],['normal','Normal'],['high','Mucha']].map(([v,name])=>`<option value="${v}" ${sweatKind()===v?'selected':''}>${name}</option>`).join('')}</select></label>
      <label>Agua · ${manual?'Manual':'Auto'}<span class="wm-rate"><input type="number" inputmode="numeric" min="200" max="1500" step="1" data-fuel="mlh" value="${Math.round(m.rate)}" aria-label="Consumo en ml/h"><span>ml/h</span></span></label>
      <label>Sodio · ${naManual?'Manual':'Auto'}<span class="wm-rate"><input type="number" inputmode="numeric" min="100" max="2500" step="50" data-fuel="naTarget" value="${na?Math.round(na):''}" placeholder="—" aria-label="Sodio en mg/h"><span>mg/h</span></span></label>
      <button type="button" class="tv-action is-navy" data-act="water-compare" aria-haspopup="dialog">${ic('panel')} Comparar autonomía</button>
    </div>
    ${manual?'<button type="button" class="linkbtn wm-auto" data-act="fluid-auto">Volver al agua automática</button>':''}
    ${naManual?'<button type="button" class="linkbtn wm-auto" data-act="na-auto">Volver al sodio automático</button>':''}
    ${salts}
  </section>`;
}

function profileComparisonRows(){
  return withPlan(()=>waterProfiles({...waterInputs(),points:S.track.points,times:S.tl.t,along:S.along||[],
    start:S.start,temp:meanTemp(),integrate:bottlesSmart()||drinkMode()==='smart',
    stale:waterWeatherUnavailable()}));
}
/** ¿Está el agua en pantalla? En su página o en la ventana de Avituallamiento. */
const waterOpen=()=>BOOK?.ops===NUTRI_OPS;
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
  if(!store.set(K_SWEAT_ML,key))return toast('No se pudo guardar la sudoración en este dispositivo.',true);
  fuel().mlh=null;
  dialog.close();
  update();
  document.querySelector('[data-act="water-compare"]')?.focus({preventScroll:true});
  toast('Sudoración '+WATER_SWEAT[key].toLowerCase()+' · Consumo automático');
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

function waterStatusHtml(edit=false){
  const w=waterAssessment(),cls=w.state==='deficit'?'bad':w.state==='covered'?'':'warn';
  const label=w.state==='deficit'?'NO-GO · Agua insuficiente':w.state==='pending'?'REVISAR · Agua pendiente':w.state==='covered'?'Agua · Calculada':'Agua · Incompleta';
  const points=[...new Map(w.points.filter(p=>p.key).map(p=>[p.key,p])).values()];
  const acknowledged=fuel().waterAck===waterAckKey(w);
  return `<div class="water-v83 ${cls}"><div class="water-v83-head"><b>${label}</b>${w.state==='covered'?'':`<button type="button" class="btn small" data-act="water-ack" ${acknowledged?'disabled':''}>${acknowledged?'Leído':'Marcar leído'}</button>`}</div><p>${esc(waterStatusText(w))}</p>${w.integrated?'<p class="hint">Cobertura contrastada con el clima por tramos.</p>':climateAutoMode()&&!w.climate?'<p class="hint">Clima por tramos pendiente de previsión completa.</p>':''}${w.state==='pending'||w.state==='deficit'?'<p class="hint">Confirma agua potable y suficiente antes de salir. El aviso permanece hasta resolverlo.</p>':''}${edit?`${plannerPage==='f-paradas'?'':'<div class="row"><button class="btn small" data-act="goto" data-to="f-paradas">Editar paradas</button>'+(officialOnly()?'':['f-bidones','f-agua'].includes(plannerPage)?'<button type="button" class="btn small" data-wm="risk">Ver fuentes en el mapa</button>':'<button class="btn small" data-act="goto" data-to="f-agua">Buscar fuentes</button>')+'</div>'}${points.length?`<details class="setup-details"><summary>Estado de los puntos (opcional · ${points.length})</summary>${points.map(p=>`<div class="water-v83-point"><div><b>km ${km(p.d)} · ${esc(p.name||p.font||'Relleno / asistencia')}</b><p class="hint">${p.confirmed?'Disponibilidad registrada':'Provisional'} · verifica potabilidad</p></div><button class="btn small" data-act="water-verify" data-d="${p.d}" data-v="${p.local?'clear':'working'}">${p.local?'Quitar confirmación':p.confirmed?'Confirmar personalmente':'Confirmar disponibilidad'}</button></div>`).join('')}</details>`:''}`:''}</div>`;
}

// El selector de Por km solo cambia la consulta. La referencia de la estrategia
// sigue vigente al salir de la tabla y los avisos comparan todos los horarios.
let weatherTableMode='';
function plannerWeather(mode=plannerMode()){
  const key=Object.hasOwn(REFERENCES,mode)?mode:'central';
  const tl=referenceTimeline(key);
  let rows=key==='central'?(S.alongCentral||S.along):S.alongSlow;
  if(derivedMode(key)){
    const etas=tl&&S.samples?.map(q=>S.start+R.timeAt(S.track.points,tl.t,q.d));
    rows=etas&&S.wx&&S.wxKey===wxKeyNow()?R.weatherAlong(S.samples,etas,S.wx):[];
  }
  return {key,name:REFERENCES[key],tl,rows:S.sources?.weather===false?[]:rows||[]};
}
function forecastVerdict(dry=false){
  return R.planVerdict({
    start:S.start,end:S.start+planTotal(),sun:sunTimes(),dry,stale:!!S.wxStale,
    central:plannerWeather('central').rows,slow:plannerWeather('slow').rows,
    precision:plannerMode()==='precision'?plannerWeather('precision').rows:null,
    mtb:plannerMode()==='mtb'?plannerWeather('mtb').rows:null,
    road:plannerMode()==='road'?plannerWeather('road').rows:null,
    motion:plannerMode()==='motion'?plannerWeather('motion').rows:null,engine:S.exp?.engine,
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
function compactVerdictHtml(v, { quick = false } = {}) {
  if (!v) return '';
  const state = quick ? 'data-qk="verd"' : 'data-sec="dash-verdict"';
  const open = quick ? QVS.verd : S.open['dash-verdict'];
  const first=v.reasons?.[0]?.text||v.line?.split(' · ')[0]||'Sin avisos';
  const note=first.replace('Llegada conservadora de noche','Llegada tras el ocaso')
    .replace('Falta agua en el escenario conservador','Agua insuficiente')
    .replace(/ horario\(s\) fuera del límite conservador/,' fuera de horario');
  const detail=v.reasons?.some(r=>r.weatherEvent)
    ? v.reasons.map(r=>`<p class="vline">${esc(r.text)}${r.weatherEvent&&r.hint?`<small class="wx-evidence">${esc(r.hint)}</small>`:''}</p>`).join('')
    : v.line?`<p class="vline">${esc(v.line)}</p>`:'';
  return `<details class="verdict verdict-compact ${v.level}" ${state} ${open ? 'open' : ''}>
    <summary><b class="vlabel">${esc(v.label)}</b><small class="planner-note">${esc(note)}</small><span class="verdict-more">Detalles</span></summary>
    <div class="verdict-detail">${detail}${mudChip()}</div>
  </details>`;
}
function verdictHtml({ fold = false } = {}) {
  const v = verdictData();
  if (!v) return '';
  if (fold) return compactVerdictHtml(v, { quick: true });
  return compactVerdictHtml(v);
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
  if(dialog.open&&dialog.querySelector('.notice-center'))noticeOpen();
  bookRefresh();
}
const NOTICE_PREF='tv-notice-prefs-v1';
const NOTICE_CATEGORIES={agua:'Bidones y agua',clima:'Tiempo',horarios:'Horarios y luz',avituallamiento:'Comida y sodio',plan:'Ruta'};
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
  const w=waterAssessment();
  if(w.state==='incomplete')risks.push({id:'water-incomplete',category:'agua',level:'info',text:'Agua sin calcular',hint:'Prepara las provisiones y comprueba los puntos disponibles.'});
  return R.noticeRows(R.weatherDigest(risks),S.riskOff||{},store.get(NOTICE_PREF,{}));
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
function noticeButton(rows){
  const n=R.noticeCount(rows),bad=rows.some(r=>r.level==='bad');
  return `<button type="button" class="notice-bell ${bad?'bad':''}" data-act="notice-open" title="Avisos del plan" aria-label="Avisos del plan: ${n} destacados${bad?', incluye avisos críticos':''}" aria-haspopup="dialog" aria-controls="dialog"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 6-2 7-2 9h16c0-2-2-3-2-9M10 21h4"/></svg>${n?'<b class="notice-count">'+n+'</b>':''}</button>`;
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
  const sun=sunTimes(),end=S.start+(f.tl?.total||planTotal()),at=ms=>R.distAtTime(S.track.points,f.tl?.t||planTime(),ms-S.start);
  if(sun?.set<end)add(at(sun.set),T,'bad','De noche');
  if(sun?.rise>S.start)add(0,sun.rise<end?at(sun.rise):T,'warn','Antes del amanecer');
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
const avisosData=()=>({...ritmoData(),avisos:withPlanner(avisosView)});
/** Al tocar la campana. Sin mapa o fuera del Planner queda la lista de siempre. */
function openAvisos(from=null,prev=null){
  const back=prev||bookBack();BOOK_BACK=null;
  if(!S.track||!S.tl||S.stage!=='plan'||!window.L)return noticeOpen();
  closeMenu();
  try{
    BOOK={id:S.id,undo:[],data:avisosData,ops:{},name:'Avisos',quiet:true};nutriTrack();
    BOOK.view=openDetail({faces:[avisosFace],face:'avisos',data:avisosData(),from,onChange:bookChange,onLink:(id,at)=>bookLeave(id,at,false,'avisos',back),
      onExit:leaving=>{
        BOOK=null;if(leaving)return;
        if(back&&back.screen!=='avisos'){BOOK_BACK=back;return bookReturn();}
        document.querySelector('#top [data-act="notice-open"]')?.focus({preventScroll:true});
      }});
    if(!BOOK?.view){BOOK=null;noticeOpen();}
  }catch(e){BOOK=null;document.getElementById('race-mobile')?.remove();noticeOpen();toast('No se pudo abrir el mapa de avisos. '+e.message,true);}
}
function noticeOpen(){
  const settingsOpen=dialog.open&&dialog.querySelector('.notice-settings')?.open;
  const L=noticeEntries(),prefs=store.get(NOTICE_PREF,{})||{};
  const row=r=>{
    const [target,action]=noticeDestination(r);
    return `<li class="notice-item ${r.level}" data-source="${r.source}"${r.weatherEvent?' data-weather-event="'+esc(r.weatherEvent)+'"':''}>
      <div class="notice-line"><b>${NOTICE_SOURCES[r.source]} · ${r.level==='bad'?'Crítico':r.level==='warn'?'Aviso':'Información'}</b><small>${r.read?'Leído · vigente':'Pendiente de leer'}</small></div>
      <p>${esc(r.text)}</p>${r.hint?'<small>'+esc(r.hint)+'</small>':''}
      ${r.weatherDetails?`<details class="notice-weather"><summary>Ver tramos y horas</summary>${r.weatherDetails.map(x=>`<div data-weather-event="${esc(x.weatherEvent||'other')}"><b>${esc(x.text)}</b>${x.hint?`<small class="wx-evidence">${esc(x.hint)}</small>`:''}</div>`).join('')}</details>`:''}
      <div class="row"><button class="btn small" data-act="notice-go" data-to="${target}">${action}</button><button class="btn small" data-act="notice-read" data-key="${esc(r.key)}" ${r.read?'disabled':''}>${r.read?'Leído':'Marcar leído'}</button></div>
    </li>`;
  };
  const critical=L.filter(r=>r.level==='bad').length,unread=L.filter(r=>!r.read).length;
  dialog.innerHTML=`<div class="dlg notice-center"><h3>Centro de avisos <button class="linkbtn" data-act="close" aria-label="Cerrar">×</button></h3>
    <div class="notice-summary"><b>${critical} ${critical===1?'crítico':'críticos'}</b><span>${unread} sin leer · ${L.length} ${L.length===1?'vigente':'vigentes'}</span></div>
    <p class="hint">Leer un aviso no resuelve el riesgo. Los críticos siguen destacados y las alertas vuelven a activarse si cambian.</p>
    ${L.length?'<ul class="notice-list">'+L.map(row).join('')+'</ul>':'<p class="hint">No hay avisos vigentes con los datos disponibles.</p>'}
    <details class="notice-settings"${settingsOpen?' open':''}><summary>Preferencias de avisos</summary><p class="hint">Elige qué avisos no críticos aparecen en el contador. Todos siguen disponibles aquí. Agua y riesgos críticos no se pueden desactivar.</p>${Object.entries(NOTICE_CATEGORIES).map(([k,label])=>`<label class="check"><input type="checkbox" data-act="notice-toggle" data-category="${k}" ${k==='agua'||prefs[k]!==false?'checked':''} ${k==='agua'?'disabled':''}> ${label}</label>`).join('')}</details></div>`;
  if(!dialog.open)dialog.showModal();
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
const pvMaps = ['mapcard','profbox','climbs'];
const pvWeather = ['tiempo','wx-chart','wx-table','wx-kit'];
const pvWater = ['f-bidones','f-paradas','f-agua','f-serv'];
const pvExport = ['sec-export','f-pasa','f-equipo','f-enlace'];
const pvFood = ['sec-avit','f-hidratos','f-despensa','f-tomas','f-lista','f-reparto','f-hora','f-totales','f-plan'];
/** Celda de la rejilla: etiqueta, cifra grande (con la unidad aparte y pequeña) y una nota. */
const kcell = (label, main, unit, sub, cls = '') => `<div class="k${cls}"><span class="eyebrow">${label}</span><b class="num">${main}${unit ? `<small class="u">${unit}</small>` : ''}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;
/** Ventana de Ruta y de la vista rápida. Solo se puede actuar desde el Planner. */
const confidenceHtml=(actions=false)=>confidenceFold(confidenceNow(),actions?'<button type="button" class="btn block" data-act="step-trust">Ver cómo mejorarla</button>':'');
/** La portada usa el mismo plan de avituallamiento que el resto de la app. */
function dashboardTacticHtml() {
  const saved=!!S.strategyRevision;
  const busy=strategyBusy?.route===S.id;
  const label=busy?'Calculando…':saved?'Actualizar estrategia':'Crear estrategia';
  // Sin cambios que recalcular, la acción principal pasa a ser usar el plan.
  const primary=!busy&&strategyUpToDate()
    ?`<button type="button" class="tv-action is-navy dash-tac-btn" data-act="llevar" aria-haspopup="dialog" aria-label="Llevar y compartir">${ic('share')}<span>Llevar y compartir</span></button>`
    :`<button type="button" class="tv-action is-navy dash-tac-btn" data-act="tactica" aria-label="${label}"${busy?' disabled aria-busy="true"':''}>${ic('bolt')}<span>${label}</span></button>`;
  const data=strategyDataNotices();
  const recent=strategyLastCheck;
  const valid=recent&&recent.route===S.id&&recent.stamp===strategyStamp()&&recent.dataKey===strategyDataKey();
  // El proveedor y los motivos completos viven en la campana. El estado
  // nunca forma parte del botón: ni las cargas ni los riesgos alteran su tamaño.
  const loading=data.some(r=>r.loading);
  const critical=valid&&recent.status.level==='conflict';
  const pending=data.some(r=>!r.loading&&r.required);
  const status=critical?'Avisos críticos · consulta la campana':loading?'Actualizando datos de la ruta…':pending?'Datos pendientes · consulta la campana':'';
  return `<div class="dash-tactic">
    <div class="tv-ui tv-strategy-bar">${primary}<button type="button" class="tv-action is-navy tv-strategy-info" data-act="step-configure" aria-label="Configurar estrategia" title="Configurar estrategia" ${busy?'disabled':''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h5m5 0h8M3 17h8m5 0h5"/><circle cx="10.5" cy="7" r="2.5"/><circle cx="13.5" cy="17" r="2.5"/></svg></button><button type="button" class="tv-action is-navy tv-strategy-info" data-act="tactica-info"  aria-haspopup="dialog" aria-label="Información y opciones de Crear tu TactikVelo">i</button></div>
    ${S.pendingSurface?'<button type="button" class="btn block" data-act="step-review-data">Nuevo firme de OpenStreetMap · Comparar</button>':''}
    ${status?`<p class="tv-strategy-status ${critical?'is-error':loading?'':'is-warn'}" role="status">${ic(critical?'warn':loading?'refresh':'warn')}<span>${esc(status)}</span></p>`:''}
  </div>`;
}

/** Las ayudas se abren a demanda; no ocupan una línea en la portada. */
function viewInfoHtml() {
  return `<div class="dlg dashboard-help"><h3>¿Qué TactikVelo quieres? <button type="button" class="linkbtn" data-act="close" aria-label="Cerrar">×</button></h3>
    <dl><dt>Sencilla</dt><dd>Ruta, ritmo, potencia, duración y previsión meteorológica.</dd>
    <dt>Rápida</dt><dd>Añade nutrición básica, bidones, media y trabajo previsto.</dd>
    <dt>Completa</dt><dd>Incluye también paradas, servicios, calibración, horarios objetivo y accesos directos a las gráficas y los datos por kilómetro.</dd></dl>
    <p class="hint">Cambiar de modo solo cambia lo que se muestra. No borra la ruta, los ajustes ni la estrategia.</p></div>`;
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
    ${undoOk() ? '<button type="button" class="btn block" data-act="smart-undo">Deshacer</button>' : ''}
  </section>`;
}
/** Los valores del plan creado y del resumen salen de una sola estrategia. */
function tacticWorkHtml() {
  const config=workConfig(), curve=routeWork();
  const schedule=S.feeding?foodSchedule():null;
  const mode=schedule?(schedule.dynamic?cadenceText(config):'Horario del plan'):cadenceText(config);
  const review=schedule && !officialOnly() ? `<button type="button" class="btn block" data-act="tactica-review-tomas">Ver distribución de tomas</button>` : '';
  return `<section class="tactic-state tactic-work" aria-label="Trabajo y avisos">
    <strong>Trabajo de la ruta · ${curve?int(curve.total)+' kJ previstos':'sin estimación'}</strong>
    <p class="tactic-work-summary hint">Avisos · ${esc(mode)}${schedule?' · '+schedule.count+' tomas previstas':''}</p>
    ${schedule && config.enabled && schedule.reason?'<p class="hint">'+esc(schedule.reason)+'</p>':''}
    <button type="button" class="btn block" data-act="tactica-work-settings">Configurar estrategia y avisos</button>
    ${review}
  </section>`;
}
function tacticInfoHtml() {
  return `<div class="dlg dashboard-help tactic-help"><h3>Crear tu TactikVelo <button type="button" class="linkbtn" data-act="close" aria-label="Cerrar">×</button></h3>
    ${tacticStateHtml()}
    ${tacticWorkHtml()}
    <button type="button" class="btn block" data-act="strategy-details">Detalles de estrategia y horarios</button>
    <p>Crear estrategia calcula y guarda en un toque con los datos disponibles. La salida y los ajustes manuales se mantienen. Consulta los avisos en la campana.</p>
    <dl><dt>Reparto de las tomas</dt><dd>Organiza las tomas según tu despensa y los objetivos que hayas configurado. Intenta situarlas en tramos adecuados del recorrido.</dd>
    <dt>Bidones y agua</dt><dd>Con previsión completa y en automático, comprueba los tramos según las horas de paso, ajusta la reserva de bidones y adelanta recargas si es necesario. Respeta las comprobaciones del plan de referencia, los huecos de la bici y los puntos descartados. Sin previsión completa, conserva el plan de referencia.</dd>
    <dt>Totales e inventario de salida</dt><dd>Actualiza los totales, el material de avituallamiento a llevar y la hoja de ruta. Las tomas quedan disponibles para exportar.</dd>
    <dt>Paradas, puntos de agua y servicios</dt><dd>Conserva las paradas y servicios que hayas añadido, busca fuentes si aún no hay datos y tiene en cuenta las fuentes descartadas. No confirma que estén abiertas ni que tengan agua potable.</dd>
    <dt>Lo que conserva</dt><dd>Conserva el GPX, la bici, el ritmo, la despensa y los ajustes manuales. Solo cambia la hora de salida si aceptas la propuesta. Puedes fijar esa hora. Las opciones de avituallamiento avanzadas continúan disponibles por separado.</dd></dl>
    <p class="hint">Revisa siempre los avisos, las paradas y los puntos de agua antes de salir. La estrategia es una estimación, no una garantía de seguridad.</p></div>`;
}

function trailShareHtml() {
  if (!['mtb','gravel'].includes(S.pace.terrain)) return '';
  const surface = S.tl.surface, share = surface?.senderoShare;
  if (!Number.isFinite(share)) return '<span class="dash-trail"><b>Sendero</b><span>Sin datos</span></span>';
  const estimated = (surface.coverage || 0) < .999;
  return `<span class="dash-trail"><b class="num">${estimated ? '≈ ' : ''}${int(share*100)} % SENDERO</b>${estimated ? '<span>· estimado</span>' : ''}</span>`;
}

function activeCutoffs(){
  if(!S.track||!S.full)return [];
  const off=S.surfOffset||0,total=S.track.distance,full=S.full.distance;
  const active=(S.cutoffs||[]).filter(c=>!!c.reversed===!!S.reversed).map(c=>({...c,d:(S.reversed?full-c.d:c.d)-off})).filter(c=>c.d>=0&&c.d<=total);
  if(Number.isFinite(S.arrivalGoal))active.push({d:total,at:S.arrivalGoal,name:'Meta',goal:true});
  return active;
}
const cutoffResults=()=>R.cutoffRows(S.track.points,planTime(),S.start,activeCutoffs());
const localDateTime=ms=>{const d=new Date(ms);return new Date(ms-d.getTimezoneOffset()*60000).toISOString().slice(0,16);};
let DEADLINE_PICK=null;
function deadlineHtml(){
  const rows=cutoffResults(),neg=rows.filter(r=>r.margin<0);
  return `<div class="dlg deadline-dlg"><h3>Horarios objetivo <button class="linkbtn" data-act="close">Cerrar</button></h3>
    <p class="hint">Calculado sobre la llegada ${S.exp?.engine?'de '+engineName():'conservadora'}, sin acelerar el ritmo ni reducir paradas.</p>
    <label class="deadline-field">Hora límite de llegada<input id="deadline-goal" type="datetime-local" value="${Number.isFinite(S.arrivalGoal)?localDateTime(S.arrivalGoal):''}"></label>
    <div class="library-actions"><button class="btn small" data-act="deadline-goal">Guardar meta</button><button class="btn small" data-act="deadline-clear">Quitar meta</button></div>
    <details class="deadline-entry"><summary>Añadir control horario</summary><label>Nombre<input id="deadline-name" maxlength="60" placeholder="Control"></label><label>Km desde salida<input id="deadline-km" type="number" step=".1" min="0" max="${S.track.distance/1000}"></label><label>Hora de cierre<input id="deadline-time" type="datetime-local" value="${localDateTime(S.start+planTotal())}"></label><button class="btn block" data-act="deadline-add">Añadir control</button></details>
    <ul class="mini-list deadline-list">${rows.map(r=>`<li><div><b>${esc(r.name)} · km ${km(r.d)}</b><small class="num">Límite ${hm(r.at)} · Paso ${hm(r.eta)}</small></div><b class="num ${r.margin<0?'bad':'ok'}">${analyticsDelta(r.margin)}</b>${r.goal?'':`<button class="iconbtn" data-act="deadline-del" data-id="${esc(r.id)}" aria-label="Quitar control">${ic('close')}</button>`}</li>`).join('')}</ul>
    ${neg.length?`<p class="warn">${neg.length} horario(s) fuera del límite · ${logisticsLabel()}.</p>`:''}
    ${rows.length?`<button class="btn primary block" data-act="deadline-find">Buscar última hora de salida compatible</button>`:''}
    ${DEADLINE_PICK?`<div class="k time-target-result"><b class="num">${hm(DEADLINE_PICK.st)}</b><small>${DEADLINE_PICK.verified?'Con previsión y luz · '+logisticsLabel():'Orientativa: falta previsión completa. No es un veredicto GO.'}</small><button class="btn small" data-act="deadline-apply">Aplicar esta hora</button></div>`:''}</div>`;
}
function showDeadlines(reset=true){
  if(reset)DEADLINE_PICK=null;
  dialog.innerHTML=deadlineHtml();if(!dialog.open)dialog.showModal();
}
function deadlineEdit(act,id){
  const read=id=>new Date(document.getElementById(id)?.value||'').getTime();
  if(act==='deadline-goal'){const at=read('deadline-goal');if(!Number.isFinite(at))return toast('Introduce fecha y hora de llegada',true);S.arrivalGoal=at;}
  else if(act==='deadline-clear')S.arrivalGoal=null;
  else if(act==='deadline-add'){
    const el=document.getElementById('deadline-km'),d=Number(el?.value)*1000,at=read('deadline-time');
    if(!el?.value||!(d>0&&d<=S.track.distance)||!Number.isFinite(at)||(S.cutoffs||[]).length>=100)return toast('Revisa el km y la hora del control',true);
    const fullD=d+(S.surfOffset||0);(S.cutoffs||=[]).push({id:'c'+Date.now().toString(36),name:document.getElementById('deadline-name').value.trim().slice(0,60)||'Control',d:S.reversed?S.full.distance-fullD:fullD,at,reversed:S.reversed});
  }else if(act==='deadline-del')S.cutoffs=(S.cutoffs||[]).filter(c=>c.id!==id);
  update();showDeadlines();
}
function findDeadline(){
  const controls=activeCutoffs(),last=Math.min(...controls.map(c=>c.at)),day=startOfDay(S.start),earliest=Math.max(day,Date.now());
  const valid=!!S.wx&&!S.wxStale&&S.wxKey===wxKeyNow()&&S.alongSlow?.length&&S.alongSlow.every(w=>!w.outsideForecast && [w.temp,w.feels,w.wind,w.windFrom,w.gust,w.rainProb,w.code].every(Number.isFinite));
  let result=null;
  if(valid)result=R.latestDeparture({points:S.track.points,earliest,latest:Math.min(last,day+86400000-1),controls,evaluate:departureCandidate});
  else {
    const st=Math.floor(Math.min(...controls.map(c=>c.at-R.timeAt(S.track.points,planTime(),c.d)))/900000)*900000;
    if(st>=earliest&&st<day+86400000)result={st};
  }
  if(!result){DEADLINE_PICK=null;showDeadlines(false);return toast('No se ha encontrado una salida compatible ese día.',true);}
  DEADLINE_PICK={...result,verified:valid};showDeadlines(false);
}
function deadlineCompact(){
  const rows=cutoffResults();if(!rows.length)return '';
  const min=Math.min(...rows.map(r=>r.margin));
  return `<button class="btn block deadline-compact" data-act="deadlines"><span>Horarios objetivo · ${rows.length}</span><b class="num ${min<0?'bad':'ok'}">${analyticsDelta(min)}</b></button>`;
}
function fitStamp(mode){
  const {reference,vpOff,...settings}=S.exp;
  return fingerprint([S.id,S.name,S.start,mode,R.migratePace(S.pace),settings,S.wps,S.fuel,S.gph,S.every,S.feeding,S.cutoffs,S.arrivalGoal,
    S.track.points.map(p=>[p.lat,p.lon,p.d,p.es]),Array.from(referenceTimeline(mode)?.t||[]),exportData().wps]);
}
function fitStatusHtml(){
  const e=S.exported;if(!e||!S.track||!S.tl||((!S.exp.reference||e.mode===S.exp.reference||e.mode==='off')&&e.stamp===fitStamp(e.mode)))return '';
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
function plannerPlot(track) {
  if (!track.hasEle || !track.distance || track.points.length < 2) return 'Ver perfil '+pvArrow;
  const samples = [], p = track.points;
  for (let i=0; i<=140; ++i) {
    const q = p[Math.round(i*(p.length-1)/140)], h = q.es ?? q.ele;
    if (Number.isFinite(h)) samples.push([q.d / track.distance*242,h]);
  }
  if (!samples.length) return 'Ver perfil '+pvArrow;
  const heights = samples.map(a=>a[1]), lo=Math.min(...heights), span=Math.max(1,Math.max(...heights)-lo);
  const pts=samples.map(([x,h])=>x.toFixed(1)+','+(39-35*(h-lo)/span).toFixed(1)).join(' ');
  return `<svg viewBox="0 0 242 42" preserveAspectRatio="none" aria-hidden="true"><polygon points="0,42 ${pts} 242,42" fill="#e1e9ee"/><polyline points="${pts}" fill="none" stroke="#122136" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-width="1.7"/></svg>`;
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
function pvChangedHtml(){
  const change=pvChanged();
  if(!change)return '';
  return '<div class="pv-review-note"><div><b>'+esc(change)+'</b><span>Comprueba '+(officialOnly()?'los consumos por tramo':'las horas y cantidades de las tomas')+' con la nueva duración.</span></div><button type="button" class="pv-btn" data-act="pv-reviewed">Ya lo he revisado</button></div>';
}
function pvStep(n,state,label,to,tip=''){
  return {n,state,label,to,tip};
}
function pvRouteStep(){
  const missed=cutoffResults().filter(r=>r.margin<0).sort((a,b)=>a.margin-b.margin)[0];
  if(missed)return pvStep(1,'bad','Fuera de hora','!deadlines',missed.name+' · '+Math.ceil(-missed.margin/60000)+' min fuera del límite');
  const item=paceQ().items[0];
  if(item){
    const why={watts:'Confirma tus potencias',ftp:'Confirma tu FTP',kg:'Confirma el peso y la bici',profile:'Revisa el tipo de bici',ele:'Revisa la altitud'};
    return pvStep(1,'review','Revisar',item.id==='ele'?'ruta':'pace',why[item.id]||'Revisa el ritmo');
  }
  if(!S.track.hasEle)return pvStep(1,'review','Sin altitud','ruta','Revisa la altitud del track');
  return pvStep(1,'ok','Confirmado','ruta');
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
  const step=(state,label,tip='')=>pvStep(2,state,label,'tiempo',tip);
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
  const water=(state,label,tip='',to='f-bidones')=>pvStep(3,state,label,officialOnly()?'f-paradas':to,tip);
  const food=(state,label,tip='',to='sec-avit')=>pvStep(4,state,label,officialOnly()?'sec-avit':to,tip);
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
function pvNumber(n){
  return '<span class="pv-no"><span class="pv-sr">Paso </span>0'+n+'</span>';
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
  const stages=[pvRouteStep(),pvWeatherStep(RL)];
  if(supply)stages.push(supply.water,supply.food);
  const bad=stages.filter(s=>s.state==='bad');
  const count=stages.filter(s=>s.state==='ok').length;
  const next=bad[0]||stages.find(s=>s.state==='review'&&s.tip)||
    (supply&&!S.feeding&&!officialOnly()?pvStep(3,'none','','sec-avit','Prepara el agua y la comida'):null)||
    stages.find(s=>s.tip);
  const final=pvStep(stages.length+1,bad.length?'bad':count===stages.length?'ok':'review',bad.length?(bad.length===1?'1 conflicto':bad.length+' conflictos'):count===stages.length?'Calculado':'En revisión','roadbook');
  return {stages,supply,next,final,count};
}
function pvSuggestion(flow){
  const step=flow.next;
  if(!step)return '';
  const label=step.state==='bad'?'Conflicto':'Siguiente';
  return plannerButton(step.to,'<b>'+label+'</b><span>'+esc(step.tip)+'</span>'+pvArrow,'pv-next is-'+step.state);
}
function pvFinish(flow){
  const title=pvNumber(flow.stages.length+1)+'<b>Rutómetro</b>'+pvBadge(flow.final);
  const result=plannerButton('roadbook',title+'<span class="pv-open">Abrir '+pvArrow+'</span>','pv-book-launch');
  return '<div class="pv-finish">'+result+'</div>';
}

// ---------- Rutómetro: todo el plan en una sola pantalla de consulta ----------
// Posición elegida en el perfil y puntos de la última hoja dibujada. Solo de la pantalla: no se guarda.
const RB={id:null,d:0,cells:[],marks:[],library:false};
// Tipo, icono y nombre de cada fila: los mismos en la vista rápida y en Rutómetro.
const HOJA_LAB = { eat: 'Comer', water: 'Agua', danger: 'Muro', climb: 'Subida', wind: 'Viento de cara', start: 'Punto', other: 'Punto' };
const hojaTone = (r) => (r.kind === 'out' || r.margin < 0 ? 'danger' : r.kind === 'wind' ? 'wind' : r.kind === 'drink' ? 'water' : r.kind === 'control' ? 'start' : R.qvTone(r));
const hojaIcon = (r) => (r.kind === 'wind' ? 'wind' : r.kind === 'out' ? 'warn' : r.kind === 'finish' || r.kind === 'control' ? 'flag' : r.kind === 'start' ? 'pin' : r.kind.startsWith('climb') ? 'peak' : r.kind === 'wall' ? 'warn' : r.kind === 'pick' ? 'bottle' : hojaTone(r) === 'eat' ? 'fork' : hojaTone(r) === 'water' ? 'drop' : 'pin');
const hojaLabel = (r) => (r.kind === 'finish' ? 'Meta' : r.kind === 'start' ? 'Salida' : r.kind === 'control' ? 'Control' : r.kind === 'out' ? 'Aviso' : HOJA_LAB[hojaTone(r)]);
const hojaBar = (r) => (hojaTone(r) === 'climb' && r.cat ? ` style="--tone-c:${R.CAT_COLOR[r.cat]}"` : '');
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
function rbWindHtml(wind,stage){
  const tl=S.tl, p=S.track.points, total=S.track.distance, time=d=>pvClock(S.start+R.timeAt(p,tl.t,d));
  const name=plannerWeather().name+(S.wxStale?' · Guardada':'');
  const head=pvHead(stage,'tiempo','Tiempo',name);
  if(wind.why)return '<section class="pv-sky">'+head+'<p class="pv-note">'+esc(wind.why)+'</p></section>';
  const {skyMain,rainMain}=skyRain(S.along), partial=wind.unknownM>1, worst=wind.stretches[wind.worst];
  const sum=wind.headM>0?'<div class="pv-values rb-headwind">'+pvStat('tiempo','De cara',km(wind.headM),'km')+pvStat('tiempo','Parte de la ruta',int(100*wind.headM/total),'%')+pvStat('tiempo','Peor tramo',worst?'km '+km(worst.from):'—')+'</div>':
    '<p class="pv-note">'+(partial?'Sin viento de cara donde hay previsión.':'Sin viento de cara.')+' Con menos de 6 km/h cuenta como poco viento.</p>';
  const row=(s,i)=>{
    const climbs=S.climbs.filter(c=>Math.min(c.end,s.to)-Math.max(c.start,s.from)>=Math.min(500,c.length/2)).map(c=>(c.kind==='puerto'?'Subida ':'Repecho ')+climbNo(c));
    return '<li class="rb-gust tone-wind"><div><b>Km '+km(s.from)+' – '+km(s.to)+'</b><small>'+time(s.from)+' – '+time(s.to)+(s.gust===null?'':' · rachas '+int(s.gust)+' km/h')+'</small>'+(climbs.length?'<small>Coincide con '+climbs.join(' y ')+'</small>':'')+
      (i===wind.worst&&wind.stretches.length>1?'<small class="rb-late">Donde más te perjudica</small>':'')+'</div>'+
      '<span><b>'+RB_LEVEL[s.level]+'</b><small>'+int(s.head)+' km/h de frente</small></span></li>';
  };
  // A la vista, los cuatro que más frenan, en el orden en que se encuentran.
  const top=new Set(wind.stretches.map((s,i)=>[s.impact,i]).sort((a,b)=>b[0]-a[0]).slice(0,4).map(x=>x[1]));
  const list=(keep)=>wind.stretches.map((s,i)=>top.has(i)===keep?row(s,i):'').join('');
  const rest=wind.stretches.length-top.size;
  return '<section class="pv-sky">'+head+pvSkyValues(S.along,skyMain,rainMain)+sum+
    (top.size?'<ol class="rb-gusts" aria-label="Tramos con viento de cara">'+list(true)+'</ol>':wind.headM>0?'<p class="pv-note">Son tramos sueltos de menos de 1 km.</p>':'')+
    (rest?'<details class="rb-more"><summary>'+rest+(rest===1?' tramo más':' tramos más')+' con menos impacto</summary><ol class="rb-gusts">'+list(false)+'</ol></details>':'')+
    (partial?'<p class="pv-note">Faltan datos de viento en '+km(wind.unknownM)+' km. Ahí no se descarta que sople de cara.</p>':'')+'</section>';
}
/** El perfil de la app (`profileSvg`) con su franja de viento y su leyenda. El control nativo lo cubre (ratón, dedo y teclado). */
function rbCourse(rows,wind,feeds){
  const total=S.track.distance,pos=Math.round(Math.min(total,RB.d)),narrow=globalThis.innerWidth||PW;
  const W=Math.min(PW,Math.max(340,narrow-24)),H=W<PW?200:PH,scale={};
  const water=rows.filter(r=>['refill','pick'].includes(r.kind)||r.kind==='station'&&r.water).map(r=>r.d);
  const svg=profileSvg({W,H,axis:'km',id:'rb-profile',handles:false,scaleOut:scale,cells:wind.why?[]:wind.cells,water,feeds});
  RB.plot={W,H,...scale};
  const p=pal(), side=100*PAD.l/W, wide=100*(W-PAD.l-PAD.r)/W;
  return '<div class="rb-course"><p class="readout" id="rb-read">'+rbRead(pos)+'</p><div class="rb-plot">'+svg+
    '<div class="rb-slide" style="left:'+side.toFixed(3)+'%;width:'+wide.toFixed(3)+'%;top:'+(100*PAD.t/H).toFixed(3)+'%;bottom:'+(100*PAD.b/H).toFixed(3)+'%"><i id="rb-line" style="'+rbLine(pos)+'"></i>'+
    '<input type="range" id="rb-pos" min="0" max="'+Math.round(total)+'" step="'+Math.max(50,Math.round(total/400))+'" value="'+pos+'" aria-label="Recorrer la ruta por kilómetro" aria-valuetext="Km '+km(pos)+'"></div></div>'+
    catLegend()+(wind.why?'':'<div class="legend"><b>Franja: viento</b>'+sw(p.cara,'De cara')+sw(p.lateral,'Lateral')+sw(p.poco,'Poco viento')+sw(p.favor,'A favor')+(wind.unknownM>1?sw('var(--line)','Sin datos'):'')+'</div>')+'</div>';
}
function rbLine(d){
  const {lo,hi}=RB.plot,h=S.track.hasEle?R.pointAt(S.track.points,d).es:null;
  const top=Number.isFinite(h)?Math.max(0,Math.min(100,100*(1-(h-lo)/(hi-lo||1)))):100;
  return 'left:'+(100*d/S.track.distance).toFixed(2)+'%;--rb-h:'+top.toFixed(2)+'%';
}
/** Qué hay en un km: hora, altitud, viento y lo siguiente. Se llama dentro de withPlan. */
function rbRead(d){
  const total=S.track.distance,p=S.track.points;
  const alt=S.track.hasEle?R.pointAt(p,d).es:null;
  const c=RB.cells.find(c=>d<=c.to);
  const wind=!c||c.kind==='sin'?'viento sin datos':KIND_TXT[c.kind]+(c.kind==='poco'?'':' '+int(c.kind==='lateral'?c.wind:Math.abs(c.head))+' km/h');
  const next=RB.marks.find(m=>m.d>=d-25);
  const gap=next?next.d-d:0;
  return '<b>km '+km(d)+'</b> · <b>'+(d>=total-1?arrivalMax():pvClock(S.start+R.timeAt(p,S.tl.t,d)))+'</b>'+(Number.isFinite(alt)?' · '+int(alt)+' m':'')+' · '+wind+
    '<br>'+(next?'<b>'+(gap<100?'Aquí':'En '+km(gap)+' km')+'</b> '+next.ttl:'Fin del recorrido');
}
function rbMove(input){
  const total=S.track.distance,d=Number(input.max)-Number(input.value)<Number(input.step)?total:Number(input.value);
  RB.d=d;
  document.getElementById('rb-read').innerHTML=withPlanner(()=>rbRead(d));
  document.getElementById('rb-line').style.cssText=rbLine(d);
  input.setAttribute('aria-valuetext',document.getElementById('rb-read').textContent);
}

// Hoja completa de preparación. La vista rápida sigue el reloj y el GPS por separado.
function pvRoadbook(mode,offset) {
  const prior=document.querySelector('#tp-roadbook .rb-book');
  mode=mode??prior?.dataset.rbMode??'all';
  if(!['all','actions','km'].includes(mode))mode='all';
  offset=offset??Number(prior?.dataset.rbOffset);
  const flow=pvFlow(riskList());
  if(RB.id!==S.id){RB.id=S.id;RB.d=0;}
  const ride=plannerTimeline().total, central=pvClock(S.start+Math.round(ride/60000)*60000);
  const p=S.track.points, distance=S.track.distance, official=officialOnly();
  const controls=cutoffResults();
  // Nutrición y agua se leen del Planner antes de fijar el reloj con el que se escriben las horas.
  const food=S.feeding&&!official?foodSchedule():null, drinks=food?drinkRemindersFor(mealTimeline(),food):[];
  const runOut=food?drinkObj().runOut:null, dry=Number.isFinite(runOut)&&runOut>=0&&runOut<planTotal()?R.distAtTime(p,planTime(),runOut):null;
  const supplyHtml=plannerSupply(flow.supply,false);
  return withPlanner(()=>{
    const curve=routeWork(), tl=S.tl, passes=x=>({...x,ms:R.timeAt(p,tl.t,x.d)});
    const schedule=food&&{...food,tomas:food.tomas.map(passes)};
    const input=hojaRutaInput(schedule?.tomas||[]);
    const rows=R.hojaRutaRows({...input,repechos:true});
    for(const c of controls)rows.push({...passes(c),kind:'control'});
    if(schedule){
      for(const q of drinks)rows.push({...passes(q),kind:'drink'});
      if(dry!==null)rows.push(passes({kind:'out',d:dry}));
    }
    const wind=rbWind();
    for(const w of wind.stretches)rows.push({kind:'wind',d:w.from,w});
    const rank=r=>r.kind==='start'?-1:r.kind==='finish'?1:0;
    rows.sort((a,b)=>a.d-b.d||rank(a)-rank(b));
    const actions=['start','finish','control','drink','refill','out','pick','station','toma'];
    const events=mode==='actions'?rows.filter(r=>actions.includes(r.kind)&&R.qvActionable(r)):rows;
    // Mezcla los hitos y los km enteros sin crear una fila DOM por cada km de una ultra.
    const kmCount=mode==='km'?Math.max(0,Math.ceil(distance/1000)-1):0;
    const count=events.length+kmCount, size=48;
    const first=Math.min(Math.floor((count-1)/size)*size,Math.max(0,Math.trunc(offset/size)||0)*size);
    const last=Math.min(count,first+size), page=[];
    let next=1;
    for(const [idx,e] of events.entries()){
      const stop=Math.min(kmCount,Math.floor(e.d/1000));
      const from=next-1+idx;
      if(from>=last)break;
      for(let k=next+Math.max(0,first-from);k<=stop&&from+k-next<last;k++)page.push({kind:'km',d:k*1000});
      if(from+stop-next+1>=first&&from+stop-next+1<last)page.push(e);
      next=stop+1;
    }
    const nav=(key,label)=>'<button type="button" class="pv-btn" data-act="rb-view" data-rb="'+key+'" aria-pressed="'+(mode===key)+'">'+label+'</button>';
    const pageButton=(target,label,disable)=>'<button type="button" class="pv-btn" data-act="rb-view" data-rb="'+mode+'" data-offset="'+target+'"'+(disable?' disabled':'')+'>'+label+'</button>';
    const pages=count<=size?'':'<nav class="rb-pages" aria-label="Páginas del rutómetro">'+pageButton(first-size,'‹ Anterior',first===0)+'<span>'+(first+1)+'–'+last+' de '+count+'</span>'+pageButton(last,'Siguiente ›',last===count)+'</nav>';
    const small=t=>t?'<small>'+t+'</small>':'';
    const text=r=>{
      if(r.kind==='control')return {ttl:esc(r.goal?'Objetivo de llegada':r.name||'Control'),
        det:'Límite '+pvClock(r.at)+' · Margen <strong class="'+(r.margin<0?'rb-late':'rb-ok')+'">'+analyticsDelta(r.margin)+'</strong>'};
      if(r.kind==='km'){
        const alt=S.track.hasEle?R.pointAt(p,r.d).es:null;
        return {ttl:'Paso km '+int(r.d/1000),det:Number.isFinite(alt)?'Altitud '+int(alt)+' m':''};
      }
      if(r.kind==='wind')return {ttl:'Viento de cara hasta el km '+km(r.w.to),det:RB_LEVEL[r.w.level]+' · '+int(r.w.head)+' km/h de frente'+(r.w.gust===null?'':' · rachas '+int(r.w.gust)+' km/h')};
      if(r.kind==='drink')return {ttl:esc(r.label),det:''};
      if(r.kind==='out')return {ttl:'Se agota el agua',det:'Revisa las recargas'};
      let {ttl,det}=hrText(r);
      if(r.kind==='start'&&(official||!S.feeding))det=official?'Solo avituallamientos oficiales':'';
      if(r.kind==='toma'&&!r.items.length){ttl='Toma sin asignar';det='Revisa Nutrición';}
      return {ttl,det};
    };
    const row=r=>{
      const {ttl,det}=text(r), tone=hojaTone(r);
      const elapsed=Number.isFinite(r.ms)?r.ms:R.timeAt(p,tl.t,r.d);
      const time=r.d===distance?central:pvClock(S.start+elapsed);
      const i=R.indexAt(p,r.d), j=p[i]?.d===r.d?i:i-1;
      const w=r.d<distance?tl.seg?.w?.[Math.max(0,j)]:null, kj=workAt(curve,r.d);
      return '<li class="rb-line tone-'+tone+(r.kind==='out'||r.margin<0?' rb-alert':['start','finish'].includes(r.kind)?' rb-edge':'')+'" data-kind="'+r.kind+'"'+hojaBar(r)+'><span>'+km(r.d)+'</span><span>'+time+'</span><span class="qv-ic" role="img" aria-label="'+hojaLabel(r)+'">'+ic(hojaIcon(r))+'</span><div><b>'+ttl+'</b>'+small(det)+'</div><span>'+(Number.isFinite(w)?int(w)+' W':'—')+small(Number.isFinite(kj)?int(kj)+' kJ':'')+'</span></li>';
    };
    RB.cells=wind.cells;
    RB.marks=rows.filter(r=>!['start','climb-top'].includes(r.kind)&&(r.kind.startsWith('climb')||['wall','wind','wp'].includes(r.kind)||R.qvActionable(r))).map(r=>({d:r.d,ttl:text(r).ttl}));
    const has=S.track.hasEle, ports=S.climbs.filter(c=>c.kind==='puerto').length;
    const facts='<div class="pv-values pv-four">'+pvStat('ruta','Distancia',km(distance),'km')+pvStat('profbox','Desnivel',has?'+'+int(S.track.gain):'—',has?'m':'')+
      pvStat('climbs','Puertos',has?ports:'—')+pvStat('ruta','Duración',clockDuration(ride),'h')+'</div>';
    const route='<section class="pv-route">'+pvHead(flow.stages[0],'ruta','Ruta',dayShort(S.start)+(S.range?' · Tramo':''))+facts+rbCourse(rows,wind,schedule?null:[])+'</section>';
    return '<section class="rb-book" aria-label="Hoja de ruta completa" data-rb-mode="'+mode+'" data-rb-offset="'+first+'">'+
      '<div class="rb-card"><div class="rb-name"><b>'+esc(S.name)+'</b><span>'+km(distance)+' km</span></div>'+
      '<div class="rb-clock pv-priority"><span>Salida<b>'+hm(S.start)+'</b></span>'+'<span>Motor<b>'+engineName()+'</b></span><span>Llegada<b>'+central+'</b></span>'+'</div>'+
      '<nav class="rb-tools" aria-label="Usar el rutómetro">'+plannerButton('!llevar','Garmin y compartir')+'<button type="button" class="pv-btn" data-act="qv-open">Vista rápida</button><button type="button" class="pv-btn" data-act="er-open">En ruta '+pvArrow+'</button></nav></div>'+
      '<div class="pv-board">'+route+rbWindHtml(wind,flow.stages[1])+supplyHtml+'</div>'+
      (official?'<details class="rb-card rb-official"><summary>Consumo por tramos oficiales</summary>'+officialLegsHtml()+'</details>':!S.feeding?plannerButton('sec-avit','Configurar nutrición para incluir tomas '+pvArrow,'rb-card rb-enable'):'')+
      '<div class="rb-card rb-sheet"><h3>Paso a paso</h3>'+
      '<div class="rb-filters" role="group" aria-label="Detalle de la hoja de ruta">'+nav('all','Puntos')+nav('actions','Acciones')+nav('km','Km a km')+'</div>'+
      '<p class="rb-note">Los horarios y los kJ acumulados son los del Planner · Motor '+engineName()+'. Los vatios corresponden a cada tramo.</p>'+
      '<div class="rb-line rb-head" aria-hidden="true"><span>Km</span><span></span><span></span><div>Detalle</div><span>W / kJ</span></div>'+
      '<ol class="rb-list" start="'+(first+1)+'">'+page.map(row).join('')+'</ol>'+pages+'</div></section>';
  });
}
function pvRoadbookView(mode,offset=0){
  const el=document.querySelector('#tp-roadbook .rb-book');
  if(!el)return;
  const paging=Number(el.dataset.rbOffset)!==offset&&el.dataset.rbMode===mode;
  el.outerHTML=pvRoadbook(mode,offset);
  const active=document.querySelector('#tp-roadbook .rb-filters [aria-pressed="true"]');
  active?.focus({preventScroll:true});
  if(paging)active?.scrollIntoView({block:'center',behavior:'instant'});
}


function plannerSupply(supply, edit=true) {
  if(!supply)return '';
  const jump=plannerButton;
  const stationsHere=stations().length, official=officialOnly();
  const passes=stations().sort((a,b)=>a.d-b.d).slice(0,2).map(s=>'<span><b>'+pvClock(S.start+s.ms)+'</b> '+esc(s.name||'km '+km(s.d))+'</span>').join('');
  const makeHead=(key,icon,title,sub)=>pvHead(supply[icon],key,title,sub);
  const stops=stationsHere+(stationsHere===1?' parada':' paradas');
  const water=makeHead('f-paradas','water','Avituallamientos',stops);
  const nav = items=>!edit?'':'<div class="pv-links">'+items.map(([id,n])=>jump(id,n)).join('')+'</div>';
  if(official) return '<section>'+water+'<div class="pv-note">Solo cuentan los avituallamientos oficiales. Puedes cambiarlo en Paradas.</div>'+nav([['f-paradas','Editar paradas'],['mapcard','Consultar mapa']])+'</section><section>'+makeHead('sec-avit','food','Nutrición','Por tramos')+'<div class="pv-values">'+pvStat('f-paradas','Objetivo',int(officialGph()),'g/h')+pvStat('sec-avit','Total HC',int(officialGph()*planTotal()/3600000),'g')+pvStat('sec-avit','Bebida',nf1.format(mlPerHour()*planTotal()/3600000000),'L')+'</div>'+nav([['f-paradas','Objetivos'],['sec-avit','Ver tramos']])+'</section>';
  const waterLinks=nav([['f-bidones','Bidones y fuentes'],['f-paradas','Paradas'],['f-serv','Servicios']]);
  const c=workConfig(), mode=!c.enabled?'Del plan':c.mode==='adaptive'?'Adaptativa':c.mode==='time'?'Por tiempo':'Por kJ';
  const actions=nav([['!work-settings','Nutrición'],['f-tomas','Tomas'],['!pantry-edit','Despensa'],['f-lista','Inventario']]);
  if(!S.feeding) return '<section>'+water+'<div class="pv-note">Elige dónde parar o añade puntos desde el mapa.</div>'+waterLinks+'</section><section>'+makeHead('sec-avit','food','Nutrición',mode)+'<div class="pv-note">Crea la estrategia o ajusta el plan a mano.</div>'+nav([['!work-settings','Nutrición'],['!pantry-edit','Despensa'],['sec-avit','Ajustar plan']])+'</section>';
  const {schedule,d,ms,total,liquid}=supply;
  return withPlan(()=>{
    const F=fuel(), tk=schedule.tomas;
    const fills=[...refillsNow(),...stationRefills()].filter(r=>Number.isFinite(r.d)).sort((a,b)=>a.d-b.d);
    const n=F.bottles.filter(b=>!b.pick).length;
    const end=d.runOut==null?'':jump('f-bidones','Falta agua desde el km '+km(R.distAtTime(S.track.points,S.tl.t,d.runOut))+' · Revisar','pv-danger');
    const fuelHead=makeHead('sec-avit','food','Nutrición',mode+' · '+tk.length+(tk.length===1?' toma':' tomas'));
    const split=total>0?jump('f-totales','<span class="pv-bar"><i style="width:'+Math.min(100,Math.max(0,100*(total-liquid)/total)).toFixed(2)+'%"></i></span><span>Comida <b>'+int(total-liquid)+' g</b></span><span>Bebida <b>'+int(liquid)+' g</b></span>','pv-split','Ver totales. Comida '+int(total-liquid)+' g y bebida '+int(liquid)+' g de hidratos'):'';
    return '<section>'+water+'<div class="pv-values">'+pvStat('f-bidones',n===1?'1 bidón':n+' bidones',nf1.format(d.carried/1000),'L')+pvStat('f-paradas','1ª recarga',fills.length?km(fills[0].d):'—',fills.length?'km':'')+pvStat('f-bidones','Previsto',nf1.format(d.need/1000),'L')+'</div>'+end+(!end&&passes&&S.view!=='sencilla'?jump('f-paradas',passes,'pv-passes','Paso previsto por las primeras paradas. Editar paradas'):'')+waterLinks+'</section>'+
    '<section>'+fuelHead+'<div class="pv-values">'+pvStat('f-hidratos','Objetivo',int(S.gph),'g/h')+pvStat('f-totales','Previsto',ms>0?int(total*3600000/ms):'—','g/h')+pvStat('f-totales','Total HC',int(total),'g')+'</div>'+split+actions+'</section>';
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
function pvRide(bpl,I,wt) {
  const jump=plannerButton, p=S.pace, mtb=['mtb','gravel'].includes(p.terrain), custom=p.intent==='custom';
  const surf=S.tl.surface, proportion=surf?.senderoShare;
  const trail=Number.isFinite(proportion)?((surf.coverage??0)<.999?'≈ ':'')+int(proportion*100)+' % sendero':'Sendero sin datos';
  const bike=p.profile==='road_endurance'?'Carretera':p.profile==='road_aero'?'Aero':bpl;
  const intent=I.label+(p.profile==='road_endurance'&&p.intent!=='z2'?' · Fondo':'');
  const ride=jump('pace','<b>'+esc(bike)+'</b><span>'+esc(intent)+'</span>'+(mtb?'<span>'+trail+'</span>':'')+'<small>Ritmo '+pvArrow+'</small>','pv-ride');
  const cell=(title,n,ratio)=>'<span><small>'+title+'</small><strong>'+n+' <em>W</em></strong>'+(ratio?'<i>'+int(ratio*100)+' %</i>':'')+'</span>';
  const power=jump('pace',cell('Llano',wt.flat,I.flat)+cell('Subida',wt.climb,I.climb)+cell('Bajada',wt.down,I.down)+
    (custom?'<span><small>Ritmo</small><strong class="pv-manual">Manual</strong></span>':cell('FTP',p.ftp)),'pv-power');
  const more=[];
  if(!custom && !p.ok?.ftp)more.push('FTP sin confirmar');
  if(p.drift.on)more.push('Deriva −'+p.drift.pct+' % desde '+nf1.format(p.drift.afterH)+' h o el km '+p.drift.afterKm);
  if(S.view==='completa')more.push('Ciclista '+p.rider+' kg · Bici '+p.bike+' kg');
  if(S.view==='completa')more.push('Calibración '+nf1.format(timeFactor()*100)+' %');
  const motor=S.raceView?'':`<button type="button" class="pv-btn pv-engine" data-act="step-engine" aria-haspopup="dialog">
    <span>Motor de estrategia</span><b>${engineName()} ${pvArrow}</b></button>`;
  return '<div class="pv-effort">'+motor+ride+power+(more.length?jump('pace',esc(more.join(' · ')),'pv-caption'):'')+'</div>';
}
function pvSkyValues(rows,skyMain,rainMain){
  const {air,feels,wind,gust}=R.weatherStats(rows);
  const stat=(label,value,unit)=>pvStat('tiempo',label,value,value==='—'?'':unit);
  return '<div class="pv-values pv-weather">'+
    stat('Cielo',skyMain)+stat('Aire',air,'°C')+stat('Viento máx.',wind,'km/h')+
    stat('Lluvia',rainMain)+stat('Sensación mín.',feels,'°C')+stat('Rachas máx.',gust,'km/h')+'</div>';
}
function plannerOverview({end,I,bpl,wt,skyMain,rainMain,forecast,RL,v,bhMain}) {
  const ref=referenceTimeline(plannerMode())||S.tl;
  const t=S.track, jump=plannerButton, has=t.hasEle, mov=ref.moving, work=routeWork(ref)?.total;
  const climbN=S.climbs.filter(c=>c.kind==='puerto').length;
  const arrival=pvArrival(ref===S.tl?end:S.start+Math.round(ref.total/60000)*60000);
  const arr=jump('ruta','<span>Llegada <strong>'+arrival.at+'</strong></span><small>'+arrival.range+'</small>','pv-arrival');
  const stats=pvStat('ruta','Distancia',km(t.distance),'km')+pvStat('profbox','Desnivel',has?'+'+int(t.gain):'—',has?'m':'')+
    pvStat('climbs','Puertos',has?climbN:'—')+pvStat('ruta','Duración',clockDuration(ref.total),'h');
  const aux = ['Media <b>'+(mov>0?nf1.format(t.distance*3600/mov)+' km/h':'—')+'</b>',
    'Paradas <b>'+int(S.timeRange?.stopMinutes??Math.max(0,(S.tl.total-mov)/60000))+' min</b>',
    Number.isFinite(work)?'<b>'+int(work)+' kJ</b>':''];
  const df=R.difficulty(t);
  const flow=pvFlow(RL);
  const mainTitle=pvHead(flow.stages[0],'ruta','Ruta',(ref!==S.tl?REFERENCES[S.exp.reference]+' · ':'')+(S.range?'Tramo · ':'')+(has?df.label+' · '+int(df.points)+' pts':'Sin altitud'));
  const goalLabel=Number.isFinite(S.arrivalGoal)?'Meta '+pvClock(S.arrivalGoal):'Objetivos';
  const head='<div class="pv-route-title">'+mainTitle+jump('!deadlines',plannerIcon('flag')+goalLabel,'pv-goal','Editar horarios objetivo y hora límite de llegada')+'</div>';
  const statsHtml='<div class="pv-figures"><div class="pv-values pv-four">'+stats+'</div>'+
    (S.view==='sencilla'?'':jump('ruta',aux.filter(Boolean).map(s=>'<span>'+s+'</span>').join(''),'pv-aux'))+'</div>';
  const eta='<div class="pv-bottom">'+jump('profbox',plannerPlot(t),'pv-plot','Abrir perfil de la ruta')+arr+'</div>';
  const extra = S.view==='completa' ? '<div class="pv-links pv-extra">'+jump('climbs','Subidas')+jump('profbox','Perfil y tramos')+jump('ruta','Precisión')+'</div>':'';
  const goal = activeCutoffs().length ? deadlineCompact() : '';
  const route='<section class="pv-route">'+head+'<div class="pv-course">'+statsHtml+pvRide(bpl,I,wt)+eta+'</div>'+goal+extra+'</section>';
  const weather=flow.stages[1];
  const data=forecast.rows.some(w=>!w.outsideForecast)&&!S.wxErr;
  const note=data?forecast.name+(S.wxStale?' · Guardada':''):'Previsión';
  const wxHead=pvHead(weather,'tiempo','Tiempo',note);
  const wxValues=data?pvSkyValues(forecast.rows,skyMain,rainMain):'';
  const alert=weather.tip&&weather!==flow.next&&weather.state==='bad'?jump('tiempo',esc(weather.tip),'pv-danger'):'';
  const extras=S.view==='completa'&&data?'<div class="pv-links pv-extra">'+jump('!best','Mejor hora'+(bhMain!=='—'&&bhMain!=='…'?' · '+bhMain:''))+jump('wx-chart','Gráficas')+jump('wx-table','Por km')+jump('wx-kit','Ropa')+'</div>':'';
  const wx='<section class="pv-sky">'+wxHead+wxValues+alert+extras+'</section>';
  const tools='<nav class="pv-links pv-tools" aria-label="Herramientas de la ruta">'+jump('mapcard','Mapa')+jump('briefing','Brífing')+jump('!llevar','Compartir')+'<button type="button" class="pv-btn" data-act="qv-open">Vista rápida</button><button type="button" class="pv-btn" data-act="er-open">En ruta '+ic('expand')+'</button></nav>';
  return '<div class="pv-board">'+pvSuggestion(flow)+route+wx+plannerSupply(flow.supply)+'<div class="pv-end">'+pvFinish(flow)+tools+'</div></div>';
}

const plannerIndex = [
  ['Plan', [['!notices','Avisos del plan','Ruta, tiempo, bidones y comida']]],
  ['Salida y ruta', [['!start-calendar','Fecha y hora de salida','Calendario'],['ruta','Llegada y rango de duración','Precisión, estimación y confianza'],['pace','Bicicleta y ritmo','FTP, potencia, zonas e intensidad'],['!deadlines','Horarios objetivo','Límites de paso y llegada'],['mapcard','Mapa y capas','Firme, servicios y puntos de agua'],['profbox','Perfil de altitud','Seleccionar un tramo'],['climbs','Puertos y repechos','Subidas y pendientes']]],
  ['Tiempo', [['tiempo','Previsión y horas de luz','Cielo, lluvia, temperatura y viento'],['!best','Mejor hora de salida','Comparar horas'],['wx-chart','Gráficas del tiempo','Viento, temperatura, humedad y UV'],['wx-table','Tiempo por kilómetro','Tabla y hora de paso'],['wx-kit','Qué ponerse','Ropa según la previsión']]],
  ['Avituallamientos', [['f-paradas','Paradas y avituallamientos','Minutos, recargas y puntos oficiales'],['f-serv','Servicios','Tiendas, talleres y otros servicios'],['f-bidones','Bidones y fuentes','Capacidad, autonomía, sudoración, sales y mapa de agua']]],
  ['Nutrición', [['!work-settings','Estrategia nutricional y avisos','Tiempo, kJ, adaptativa y bebida'],['f-hidratos','Hidratos por hora','Objetivo y consumo'],['!pantry-edit','Despensa','Productos y cantidades'],['f-despensa','Existencias','Unidades disponibles y selección'],['sec-avit','Plan de nutrición','Resumen, ajustes y deshacer'],['f-hora','Mi hora tipo','Patrón de comida'],['f-reparto','Reparto de las tomas','Plan automático o manual'],['f-tomas','Tus tomas','Ver y editar una por una'],['f-totales','Totales','Hidratos y cafeína'],['f-lista','Inventario de salida','Qué llevar']]],
  ['Rutómetro y salida', [['roadbook','Rutómetro','Pasos, acciones y horarios kilómetro a kilómetro'],['briefing','Brífing','Resumen del plan'],['!llevar','Llevar y compartir','Garmin, Race Display, FIT y chuleta'],['sec-export','Al ciclocomputador','Avisos del trayecto'],['f-equipo','Equipo para la salida','Material y lista de comprobación'],['f-pasa','Grupeta','Compartir una ficha'],['f-enlace','Enlace del plan','Compartir la ruta'],['sec-compare','Después de la salida','Comparar la actividad con el plan']]]
];
function plannerGuide() {
  const links=plannerIndex.map(([title,items])=>'<section><h4>'+title+'</h4>'+items.map(([dest,name,note])=>plannerButton(dest,'<span><b>'+name+'</b><small>'+note+'</small></span>'+pvArrow,'pv-dest')).join('')+'</section>').join('');
  dialog.innerHTML='<div class="dlg pv-guide"><h3>Guía del Planner <button class="linkbtn" type="button" data-act="close" aria-label="Cerrar">×</button></h3>'+
    '<input type="search" id="pv-search" aria-label="Buscar una función" placeholder="Buscar fuentes, hora, FTP…" autocomplete="off">'+
    '<p class="hint">Busca una función para abrirla sin cambiar el modo del plan.</p>'+links+
    '<p id="pv-empty" hidden>Sin resultados. Prueba con otra palabra.</p></div>';
  if (!dialog.open) dialog.showModal();
  const field=document.getElementById('pv-search');
  const norm=t=>t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  field.addEventListener('input',()=>{
    const terms=norm(field.value).trim().split(/\s+/);
    for(const s of dialog.querySelectorAll('.pv-guide section')){
      for(const row of s.querySelectorAll('button')){
        const t=norm(s.querySelector('h4').textContent+' '+Array.from(row.querySelectorAll('b,small'),n=>n.textContent).join(' '));
        row.hidden=terms.some(w=>!t.includes(w));
      }
      s.hidden=!s.querySelector('button:not([hidden])');
    }
    document.getElementById('pv-empty').hidden=!!dialog.querySelector('section:not([hidden])');
  });
}
/** Única puerta a cada apartado del plan: siempre su ventana. Si ya está abierta, va a su sitio sin cerrarla. */
function openAt(id){
  const [screen,at]=NUTRI_AT[id]?['nutri',NUTRI_AT[id]]:id==='pace'?['ritmo',{face:'ritmo'}]:RUTA_AT[id]?['ritmo',{face:'ruta',...RUTA_AT[id]}]:[];
  if(!screen||S.stage!=='plan')return false;
  if(BOOK?.view?.jump)BOOK.view.jump(at)||BOOK.view.leave(id);
  else if(BOOK?.view)BOOK.view.leave(id);
  else SCREENS[screen].open(at);
  return true;
}
function plannerLink(id) {
  // Para pasar de la guía a otro diálogo, sustituir el contenido del diálogo
  // activo. No encadenar un cierre asíncrono que pueda borrar el calendario.
  if(dialog.open){
    const sameDialog=id.startsWith('!')&&!(officialOnly()&&['!pantry-edit','!work-settings'].includes(id));
    if(sameDialog)dialog.scrollTop=0;
    else dialog.close();
  }
  if(id==='roadbook')return openBook();
  if(openAt(id))return;
  if(id==='guide')return plannerGuide();
  if(id==='!notices')return openAvisos();
  if(id==='!strategy')return strategyOpen();
  if(officialOnly()&&['!pantry-edit','!work-settings'].includes(id)){
    toast('Solo avituallamientos oficiales. Revisa esta opción en Paradas.');
    return void openAt('f-paradas');
  }
  if(id==='back'){
    const back=bookBack();
    goTo('top');BOOK_BACK=back;
    return bookReturn();
  }
  if(id==='!start-calendar')return startPickerOpen();
  if(id==='!deadlines')return showDeadlines();
  if(id==='!llevar')return document.getElementById('change')?.click();

  if(id==='!work-settings')return workSettings();
  if(id==='!pantry-edit')return pantrySheet();
  return goTo(id);
}
function plannerIntro(notices) {
  return '<div class="pv-intro"><div><span class="pv-eyebrow">Planner</span><h2>'+esc(S.name)+'</h2></div>'+
    plannerButton('!start-calendar',plannerIcon('cal')+'<span><small>'+esc(dayShort(S.start))+'</small><b>'+hm(S.start)+'</b></span>','pv-date','Cambiar fecha y hora de salida, '+dayShort(S.start)+' '+hm(S.start))+
    noticeButton(notices)+'</div>';
}

function pvGroup(id){
  if (pvWeather.includes(id)) return 'tiempo';
  if (pvMaps.includes(id)) return 'mapa';
  if (pvWater.includes(id)) return 'agua';
  if (pvFood.includes(id)) return 'comida';
  if (pvExport.includes(id)) return 'export';
  return id;
}
// Un resumen por vista. Si el editor ya ofrece cifras, se reutilizan allí.
// Los campos secundarios conservan el estado de apertura que el ciclista eligió.
function pvMetrics(label,entries){
  const cells=entries.map(([key,value])=>`<div><small>${esc(key)}</small><b>${esc(String(value??'—'))}</b></div>`).join('');
  return `<section class="tv-ui tv-panel pv-priority" aria-label="${esc(label)}"><div class="pv-priority-metrics">${cells}</div></section>`;
}
function pvSecondary(key,title,html){
  return `<details class="pv-secondary" data-sec="${key}" ${isOpen(key)?'open':''}><summary>${esc(title)}${ic('chevdn')}</summary><div>${html}</div></details>`;
}
function pvDetailSummary(page,forecast){
  const track=S.track, distance=km(track.distance)+' km', gain=track.hasEle?int(track.gain)+' m+':'—';
  if(page==='mapcard'||page==='profbox'){
    return pvMetrics('Recorrido seleccionado',[['Distancia',distance],['Desnivel',gain],['Duración',durShort(S.tl.total)]]);
  }
  if(page==='climbs'){
    const climbs=shown(),hardest=climbs.reduce((best,c)=>!best||c.gain>best.gain?c:best,null);
    return pvMetrics('Subidas visibles',[['Subidas',track.hasEle?climbs.length:'—'],['Ascenso',track.hasEle?int(climbs.reduce((n,c)=>n+c.gain,0))+' m':'—'],['Mayor subida',hardest?'km '+km(hardest.start):'—']]);
  }
  if(pvWeather.includes(page)&&page!=='tiempo'){
    // Cada detalle utiliza el horario de los datos visibles, incluido el selector por km.
    const wx=page==='wx-chart'?plannerWeather(S.exp?.engine||'central'):page==='wx-table'&&weatherTableMode?plannerWeather(weatherTableMode):forecast;
    if(!wx.rows.some(w=>!w.outsideForecast)||S.wxErr){
      const state=S.sources?.weather===false?'Desactivada':S.wxLoading?'Cargando…':'Sin datos';
      return pvMetrics('Previsión en ruta',[['Salida',hm(S.start)],['Previsión',state]]);
    }
    const {air,wind}=R.weatherStats(wx.rows);
    const value=(n,unit)=>n==null||n==='—'||n==='…'?'—':n+' '+unit;
    return pvMetrics('Previsión en ruta',[['Salida',hm(S.start)],['Aire',value(air,'°C')],['Viento máx.',value(wind,'km/h')]]);
  }
  if(page==='f-paradas'){
    const list=stations();
    return pvMetrics('Paradas previstas',[['Paradas',list.length],['En paradas',int(list.reduce((sum,p)=>sum+(Number(p.stop)||0),0))+' min'],['Rellenos',stationRefills().length]]);
  }
  if(page==='f-serv'){
    const saved=S.wps.filter(w=>w.poi?.category==='service').length;
    return pvMetrics('Servicios del recorrido',[['Guardados',saved],['A menos de 400 m',S.services?services().length:S.svLoading?'…':'—']]);
  }
  if(page==='f-equipo'){
    const {items,st}=gearItems(),checked=items.filter(x=>st.done[x.id]).length;
    return pvMetrics('Equipo de salida',[['Preparado',checked+' / '+items.length],['Pendiente',items.length-checked]]);
  }
  if(['f-pasa','f-enlace','sec-export','sec-compare'].includes(page)){
    return pvMetrics('Ruta seleccionada',[['Distancia',distance],['Desnivel',gain],[S.exp?.engine?engineName():'Tiempo central',durShort(S.tl.total)]]);
  }
  return '';
}

function pvHeading(id) {
  const jump=plannerButton, group=pvGroup(id);
  const title={roadbook:'Rutómetro',ruta:'Ruta',pace:'Bicicleta y ritmo',tiempo:'Tiempo',agua:'Avituallamientos',comida:'Nutrición',briefing:'Brífing',mapa:'Recorrido',export:'Exportar y compartir','sec-compare':'Después de la salida'}[group];
  const items={
    mapa:[['mapcard','Mapa'],['profbox','Perfil'],['climbs','Subidas']],
    tiempo:[['tiempo','Previsión'],['wx-chart','Gráficas'],['wx-table','Por km'],['wx-kit','Ropa']],
    agua:officialOnly()?[]:[['f-bidones','Bidones y fuentes'],['f-paradas','Paradas'],['f-serv','Servicios']],
    comida:officialOnly()||!S.feeding?[]:[['sec-avit','Plan'],['f-hidratos','Objetivo'],['f-tomas','Tomas'],['f-totales','Totales']],
    export:[['sec-export','Trayecto'],['f-equipo','Equipo'],['f-pasa','Grupeta'],['f-enlace','Enlace']]
  }[group];
  const nav=items?.length?'<nav class="pv-links pv-local" aria-label="'+title+'">'+items.map(([dest,label])=>jump(dest,label,dest===id?'pv-on':'').replace('type="button"',dest===id?'type="button" aria-current="page"':'type="button"')).join('')+'</nav>':'';
  return '<div class="pv-pagehead">'+jump('back',pvArrow+' '+(bookBack()?backName(bookBack()):'Planner'),'pv-back',!bookBack()?'Volver al Planner':SCREENS[bookBack().screen]?'Volver a '+backName(bookBack()):'Volver al rutómetro')+'<h2 tabindex="-1">'+esc(title)+'</h2>'+(id==='roadbook'&&RB.library?'<button type="button" class="pv-btn rb-routes" data-act="recent">'+ic('hist')+'Mis rutas</button>':'')+'</div>'+nav;
}
function pvSchedule(end,tl=S.tl){
  const a=pvArrival(end);
  return '<div class="pv-schedule pv-priority">'+plannerButton('!start-calendar',plannerIcon('cal')+'<span><small>'+esc(dayShort(S.start))+'</small><b>'+hm(S.start)+'</b></span>','pv-date','Cambiar fecha y hora de salida')+
    '<span><small>Duración</small><b>'+clockDuration(tl.total)+' h</b></span><span><small>Llegada '+a.at+'</small><b>'+a.range+'</b></span></div>';
}
function renderTop() {
  const t = S.track, end = S.start + Math.round(S.tl.total/60000)*60000, moving = S.tl.moving, tab = plannerPage;
  const forecast=plannerWeather();
  const {skyMain,rainMain}=skyRain(forecast.rows);
  const RL = !tab || tab==='tiempo' || tab==='roadbook' ? riskList() : [];
  const v = !tab ? verdictData() : null;
  const durBig = clockDuration(S.tl.total), durU = 'h';
  const wt = watts(), I = R.INTENTS[S.pace.intent] || R.INTENTS.custom, bpl = (R.BIKE_PROFILES[S.pace.profile] || R.BIKE_PROFILES.road_endurance).label;
  const gridRuta = tab!=='ruta' ? '' : `<div class="kgrid kscan pv-priority" role="group" aria-label="Números de la ruta">
        ${kcell('Distancia', km(t.distance), 'km', S.range ? `tramo de ${km(S.full.distance)} km` : '')}
        ${kcell('Desnivel', t.hasEle?`+${int(t.gain)}`:'—', t.hasEle?'m':'', t.hasEle ? `baja ${int(t.loss)} m` : 'sin altitud')}
        <button type="button" class="k k-edit" data-act="start-calendar" aria-label="Cambiar fecha y hora de salida" aria-haspopup="dialog"><span class="eyebrow">Salida · ${esc(dayShort(S.start))}</span><b class="num">${hm(S.start)}</b></button>
        ${kcell('Llegada', pvArrival(end).at, '', '<span class="num time-range">'+pvArrival(end).range+'</span>', ' k-time')}
        ${kcell('Duración', durBig, durU, durationSub(), ' k-time')}
        ${kcell('Media', moving>0?nf1.format(t.distance / 1000 / (moving / 3600000)):'—', 'km/h', S.tl.wind ? 'con viento previsto' : 'sin previsión de viento')}
      </div>`;
  const pacePanel = tab!=='pace'?'':`${pvSchedule(end)}
    <div class="ritmo dash-pace" data-sec="ritmo3">
      <div class="ritmo-body">${ritmoHtml()}${trailShareHtml()}</div>
    </div>`;
  const panelRuta = tab!=='ruta'?'':`
      ${S.range ? `<p class="hint">Tramo del km ${km(S.range[0])} al ${km(S.range[1])} de ${km(S.full.distance)} km. <button class="linkbtn" data-act="range-off">Volver a la ruta entera</button></p>` : ''}
      ${gridRuta}
      ${pvRide(bpl,I,wt)}
      ${deadlineCompact()}
      <nav class="pv-links pv-explore">${plannerButton('mapcard','Mapa')}${plannerButton('profbox','Perfil')}${plannerButton('climbs','Subidas')}${!activeCutoffs().length?plannerButton('!deadlines','Objetivos'):''}</nav>
      ${confidenceHtml(true)}
      ${precisionHtml()}
      ${workSummary()}
      ${fitStatusHtml()}
      <details class="planner-detail" data-sec="pv-elevation" ${isOpen('pv-elevation')?'open':''}><summary><b>Altitud y sentido</b><small class="planner-note">${S.eleSrc==='dem'?'Del terreno':'Del archivo'}</small><span>Detalles</span></summary>${eleHtml()}<button type="button" class="btn small" data-act="reverse">Invertir sentido</button></details>`;
  const bh = !tab || tab==='tiempo' ? bestHourState() : {s:'loading'};
  const BH_TXT = { loading: ['…', 'calculando con la previsión'], best: [hm(S.start), 'Ya sales a la mejor hora'], out: ['—', 'La previsión aún no llega a ese día'], late: ['—', 'Sin franja libre de avisos'], error: ['—', 'Sin previsión'] };
  const [bhMain, bhSub] = bh.s === 'better' ? [hm(bh.st), 'Alternativa según previsión'] : BH_TXT[bh.s];
  const besth = `<div class="besth" role="group" aria-label="Mejor hora de salida"><span class="bh-t"><span class="eyebrow">Mejor hora</span><b class="num">${bhMain}</b><small>${esc(bhSub)}</small></span><span class="bh-b"><button type="button" class="rb" data-act="best">Ver horas</button>${bh.s === 'better' ? `<button type="button" class="rb ap" data-act="best-apply" data-st="${bh.st}">Aplicar</button>` : ''}</span></div>`;
  const vbtn = (k, l) => `<button type="button" data-view="${k}" class="${S.view === k ? 'on' : ''}" aria-pressed="${S.view === k}">${l}</button>`;
  const topEl = document.getElementById('top'), ae = document.activeElement;
  const keep = ae && topEl.contains(ae) ? (ae.dataset.pv ? `[data-pv="${ae.dataset.pv}"]` : ae.dataset.view ? `[data-view="${ae.dataset.view}"]` : ae.dataset.act ? `[data-act="${ae.dataset.act}"]` : ae.dataset.inv ? `[data-inv="${CSS.escape(ae.dataset.inv)}"]` : paceFocusKey(ae)) : null;
  let content = '';
  if (!tab) content=`<div class="pv-rail">
      ${plannerIntro(noticeEntries(RL,v))}
      <div class="pv-actions">
      <div class="vsel" role="group" aria-labelledby="vsel-t"><div class="vsel-head"><p class="eyebrow" id="vsel-t">¿Qué <strong>Tactik<b>Velo</b></strong> quieres?</p><button type="button" class="info-trigger" data-act="view-info" aria-haspopup="dialog" aria-label="Explicación de los tres modos">i</button></div><div class="seg" id="view">${vbtn('sencilla', 'Sencilla')}${vbtn('rapida', 'Rápida')}${vbtn('completa', 'Completa')}</div></div>
      ${dashboardTacticHtml()}
      </div>
      ${plannerOverview({end,I,bpl,wt,skyMain,rainMain,forecast,RL,v,bhMain})}
    </div>`;
  else {
    let html='';
    if(tab==='pace')html=pacePanel;
    if(tab==='roadbook'){
      const flow=pvFlow(RL);
      html=(flow.next?pvSuggestion(flow):'')+pvRoadbook();
    }
    if(tab==='ruta')html=panelRuta;
    if(tab==='briefing')html=briefingHtml();
    if(tab==='tiempo'){
      const tl=forecast.tl||S.tl;
      html='<p class="eyebrow">Previsión · '+forecast.name+'</p>'+pvSchedule(S.start+Math.round(tl.total/60000)*60000,tl)+
        compactVerdictHtml(weatherVerdict(RL))+(S.sources?.weather===false?'':besth);
    }
    if(tab==='sec-avit' && S.feeding)html=pvChangedHtml()+html;
    content=pvHeading(tab)+pvDetailSummary(tab,forecast)+(html?`<div class="tp" id="tp-${tab}">${html}</div>`:'');
  }
  topEl.innerHTML = `<div class="brief pv-new ${tab?'pv-detail':'pv-overview'}">${content}</div>`;
  if (keep && !dialog.open) (topEl.querySelector(keep) || (keep.includes('best-apply') ? topEl.querySelector('[data-act="best"]') : null))?.focus({preventScroll:true});
}

function hardest() {
  return S.climbs.reduce((b, c) => (!b || c.gain > b.gain ? c : b), null);
}

function finalWindBadge(forecast=plannerWeather()) {
  const w=R.finalWindLabel(forecast.tl===S.tl?S.finalWind:R.finalWind(S.track.points,forecast.tl?.t,S.samples,S.wx,S.start));
  return `<div class="final-wind final-${w.level}" title="Componente longitudinal media por distancia de los últimos 25 km (o toda la ruta si es más corta), a las horas de paso estimadas${S.wxStale?' · previsión guardada':''}">${esc(w.label)}</div>`;
}
function renderSummary() {
  const t = S.track, total = S.tl.total, end = S.start + total;
  const moving = S.tl.moving;
  const forecast=plannerWeather(), rows=forecast.rows.filter(w=>!w.outsideForecast);
  const {air,feels,wind:speed,gust}=R.weatherStats(rows);
  const value=(n,unit)=>n==='—'?'—':`<span class="num">${esc(n)} ${unit}</span>`;
  const wind=value(speed,'km/h')+' · rachas '+value(gust,'km/h');
  const head=rows.length&&rows.length===forecast.rows.length&&rows.every(w=>Number.isFinite(w.windFrom)&&w.rel)?headShare(rows):null;
  const windDetail=head===null?'Dirección parcial.':head>=.005?`De cara el ${int(head*100)} % de la ruta.`:'Sin viento de cara.';
  const temp=value(air,'°C')+' · Sensación mínima '+(feels==='—'?'—':esc(feels)+' °C');
  const {rainK,skyMain,skySub}=skyRain(rows);
  const rain=rainK?.main==='Sin lluvia'?'Sin lluvia prevista':rainK?esc(rainK.main):'Sin datos';
  const rainDetail=rainK?.main!=='Sin lluvia'&&rainK?'Máxima probabilidad '+esc(rainK.sub)+'.':'';
  let light='—',lightDetail='';
  const sun = sunTimes();
  if (Number.isFinite(sun?.rise) && Number.isFinite(sun?.set)) {
    const darkStart = S.start < sun.rise, darkEnd = S.start + planTotal() > sun.set;
    light = darkStart || darkEnd ? `<span class="bad">${darkStart && darkEnd ? 'Salida y llegada de noche' : darkStart ? 'Salida de noche' : 'Llegada de noche'}</span>` : 'Con luz de día';
    lightDetail = `Amanecer ${hm(sun.rise)} · ocaso ${hm(sun.set)}. Se usa la llegada ${S.exp?.engine?'de '+engineName():'conservadora'}.`;
  }
  const h = hardest();
  secSums(end, total);
  const facts=document.getElementById('s1'), weather=plannerPage==='tiempo';
  facts.innerHTML = `
    ${t.hasEle ? '' : '<p class="warn">Este track no trae altitud: los tiempos son como si fuera llano.</p>'}
    ${(() => { const df = R.difficulty(t),tech=S.pace.terrain==='road'?null:techGeometry(t); return `<details class="fact" data-k="dureza"><summary><b>Dureza</b><span class="s1-value">${df.label}, <span class="num">${df.points}</span> puntos</span></summary><p>1 punto por cada 10 m de desnivel, 1 por cada 2 km y 5 más por cada km de rampa por encima del 8 % (aquí ${nf1.format(df.steepKm)} km). Muy suave hasta 40, suave hasta 80, moderada hasta 130, exigente hasta 200, muy exigente hasta 300 y extrema por encima.</p>${tech?`<p>Geometría: <b class="num">${int(tech.turnShare*100)} %</b> con giros cerrados${tech.steepShare===null?'':` · <b class="num">${int(tech.steepShare*100)} %</b> con pendiente ≥12 %`}. No mide obstáculos ni estado del suelo.</p>`:''}</details>`; })()}
    <details class="fact s1-weather" data-k="cielo" data-sec="s1-cielo" ${isOpen('s1-cielo',false)?'open':''}><summary><b>Cielo</b><span class="s1-value">${esc(skyMain)}</span></summary><p>${esc(skySub)}</p></details>
    <details class="fact s1-weather" data-k="viento" data-sec="s1-viento" ${isOpen('s1-viento',false)?'open':''}><summary><b>Viento</b><span class="s1-value">${wind}</span></summary><p>Viento sostenido máximo y racha máxima por hora. Pueden darse en puntos distintos. ${windDetail} A la hora a la que pasas por cada punto y respecto a tu dirección de marcha. «De cara» es si viene a menos de 45° de tu frente; con menos de 6 km/h cuenta como «poco viento». El porcentaje es de la distancia.</p></details>
    ${finalWindBadge(forecast)}
    <details class="fact s1-weather" data-k="temp" data-sec="s1-temp" ${isOpen('s1-temp',false)?'open':''}><summary><b>Temperatura</b><span class="s1-value">${temp}</span></summary><p>El primer valor es la temperatura del aire a 2 m. La sensación térmica de Open-Meteo tiene en cuenta el viento, la humedad y la radiación. Ambas se consultan a tu hora de paso.</p></details>
    <details class="fact s1-weather" data-k="lluvia" data-sec="s1-lluvia" ${isOpen('s1-lluvia',false)?'open':''}><summary><b>Lluvia</b><span class="s1-value">${rain}</span></summary><p>${rainDetail} La probabilidad más alta de precipitación a lo largo de la ruta.</p></details>
    ${(() => {
      if (!S.surf || (S.sLoading && !S.surf.segs.length)) return S.sLoading ? '<details class="fact" data-k="superficie"><summary><b>Superficie</b><span class="s1-value muted">Buscando en OpenStreetMap…</span></summary></details>' : '';
      const sh=R.surfaceShare(surfSegs(),t.distance), known=sh.carretera+sh.pista+sh.sendero;
      const parts=['carretera','pista','sendero'].filter(k=>sh[k]>=.005).map(k=>`<span class="num">${int(sh[k]*100)} %</span> ${k}`);
      const share=S.tl.surface?.senderoShare;
      const coverage=Number.isFinite(share)&&known>0&&known<.999;
      const label=coverage?`${int(known*100)} % identificado · ≈ ${int(share*100)} % sendero`:parts.join(', ')||'Sin datos';
      return `<details class="fact" data-k="superficie"><summary><b>Superficie</b><span class="s1-value">${label}${S.sLoading ? ' <span class="muted">(aún buscando)</span>' : ''}</span></summary><p>${coverage?`El ritmo usa el porcentaje de sendero estimado sobre el firme conocido. Sobre el recorrido completo se han identificado ${parts.join(', ')||'0 % de los tramos'}. `:''}${known<.995?`Queda un ${int(Math.max(0,1-known)*100)} % sin identificar. `:''}Se usa el camino de OpenStreetMap más cercano al track en la misma dirección. Datos del ${new Date(S.surf.at).toLocaleDateString('es-ES')}. ${S.surf.lite?.length ? LITE_NOTE + ' ' : ''}<button class="linkbtn" data-act="surf-reload">Volver a buscar</button></p></details>`;
    })()}
    <details class="fact s1-weather" data-k="luz" data-sec="s1-luz" ${isOpen('s1-luz',false)?'open':''}><summary><b>Luz</b><span class="s1-value">${light}</span></summary><p>${lightDetail} Con la salida y la puesta de sol del día, en el punto de salida; se usa la llegada conservadora.</p></details>
    ${(() => {
      if (!S.climbs.length) return '';
      const byCat = {}; for (const c of S.climbs) { const k = catOf(c); byCat[k] = (byCat[k] || 0) + 1; }
      const order = ['HC', '1', '2', '3', '4'], parts = order.filter((k) => byCat[k]).map((k) => `<span class="num">${byCat[k]}</span> de ${k === 'HC' ? 'especial' : `<span class="num">${k}ª</span>`}`);
      if (byCat['']) parts.push(`<span class="num">${byCat['']}</span> repecho${byCat[''] > 1 ? 's' : ''}`);
      const asc = S.climbs.reduce((a, c) => a + c.gain, 0);
      return `<details class="fact" data-k="puertos"><summary><b>Puertos</b><span class="s1-value">${parts.join(', ')}</span></summary><p>En subidas se acumulan ${int(asc)} m de los ${int(t.gain)} m de desnivel de la ruta. ${S.wallsWhy ? `No se buscan muros: ${S.wallsWhy}.` : S.walls.length ? `Hay ${S.walls.length} muro${S.walls.length > 1 ? 's' : ''} (tramos de más del 12 %), marcados en rojo en el perfil.` : 'No hay muros (tramos de más del 12 %).'} <button type="button" class="linkbtn" data-act="planner-link" data-pv="climbs">Ver todas las subidas</button></p></details>`;
    })()}
    <details class="fact" data-k="subida"><summary><b>Subida más dura</b><span class="s1-value">${h ? `${climbName(h) ? `${esc(climbName(h))}, ` : ''}<span class="num">${km(h.length)} km</span> al <span class="num">${pct(h.avg)}</span>` : 'Ninguna'}</span></summary>
      <p>${h ? `Empieza en el km ${km(h.start)}, la pasas entre las ${hm(at(h.start))} y las ${hm(at(h.end))}. Sube ${int(h.gain)} m, máx. ${pct(h.max)}.` : 'No hay subidas de 40 m o más al 2,5 % o más, ni puertos largos y tendidos.'}</p></details>`;
  // Solo aparecen los datos de este apartado, cada uno en su propio control.
  for(const node of [...(facts.children||[])]){
    if(node.matches('.s1-weather,.final-wind')!==weather || (weather && (!rows.length || S.wxErr) && node.dataset.k!=='luz')) node.remove();
  }
}

// ---------- Mapa ----------
function initMap() {
  map = L.map('map', { zoomControl: true, attributionControl: true });
  // vista inicial para que el mapa esté «cargado» aunque arranque dentro de una sección cerrada (si no, invalidateSize no hace nada)
  { const P0 = S.track.points[0]; map.setView([P0.lat, P0.lon], 12); }
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '© OpenStreetMap' }).addTo(map);
  mapLayer = L.layerGroup().addTo(map);
  arrowLayer = L.layerGroup().addTo(map);
  wallLayer = L.layerGroup().addTo(map);
  kmLayer = L.layerGroup().addTo(map);
  dirLayer = L.layerGroup().addTo(map);
  map.on('zoomend', () => { drawArrows(); drawKm(); drawWallTags(); drawDir(); });
  // En ruta es el único acceso a pantalla completa; localización junto al zoom.
  const Tools = L.Control.extend({ options: { position: 'topleft' }, onAdd() {
    const box = L.DomUtil.create('div', 'leaflet-bar maptools');
    box.innerHTML = `<a href="#" role="button" data-act="map-me" title="Dónde estoy" aria-label="Dónde estoy">${ic('locate')}</a>`;
    L.DomEvent.disableClickPropagation(box);
    return box;
  } });
  new Tools().addTo(map);
  // Acceso compacto a En ruta, con nombre accesible y tooltip.
  new (L.Control.extend({ options: { position: 'topleft' }, onAdd() {
    const box = L.DomUtil.create('div', 'leaflet-bar ertoolbar');
    box.innerHTML = `<a href="#" role="button" data-act="er-open" title="En ruta: mapa y panel" aria-label="Abrir el modo En ruta">${ic('expand')}</a>`;
    L.DomEvent.disableClickPropagation(box);
    return box;
  } }))().addTo(map);
  // «Capas»: todo lo que se dibuja sobre el recorrido y sus ajustes, en un solo sitio (también a pantalla completa)
  const Layers = L.Control.extend({ options: { position: 'topright' }, onAdd() {
    const box = L.DomUtil.create('div', 'leaflet-bar maplayers');
    box.innerHTML = `<a href="#" role="button" data-act="layers" title="Más capas del mapa" aria-label="Más capas del mapa" aria-expanded="false" aria-controls="layerpanel" class="layersbtn">Más ▾<i class="dot" hidden></i></a><div class="layerpanel" id="layerpanel" hidden></div>`;
    L.DomEvent.disableClickPropagation(box); L.DomEvent.disableScrollPropagation(box);
    L.DomEvent.on(box, 'pointerdown touchstart mousedown', L.DomEvent.stopPropagation); // arrastrar el deslizador no mueve el mapa
    return box;
  } });
  new Layers().addTo(map);
  layersUi();
  map.on('click', () => closeLayers(false));
  map.on('locationfound', (e) => {
    meMarker?.remove();
    meMarker = L.circleMarker(e.latlng, { radius: 8, color: '#fff', weight: 3, fillColor: '#1e88e5', fillOpacity: 1 }).bindTooltip('Estás aquí').addTo(map);
    map.setView(e.latlng, Math.max(map.getZoom(), 13));
  });
  map.on('locationerror', () => toast('No se ha podido saber dónde estás (permiso de ubicación)', true));
  map.on('click', (e) => {
    if (!S.addingWp) return;
    const turn = S.addingWp === 'turn';
    const passes = turn ? R.junctionPasses(S.track.points, e.latlng.lat, e.latlng.lng)
      : [R.nearestD(S.track.points, e.latlng.lat, e.latlng.lng)];
    setAdding(false); wpDialog(passes[0], turn ? 'cruce' : null, -1, passes);
  });
}
function setAdding(on) {
  S.addingWp = on;
  const hint = document.getElementById('maphint');
  hint.hidden = !on;
  hint.querySelector('span').textContent = on==='turn' ? 'Toca el cruce en el track' : 'Toca el track donde quieras el waypoint';
  if (on) document.getElementById('map').scrollIntoView({ behavior: 'smooth', block: 'center' });
}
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
const sw = (c, l) => `<span><i style="background:${c}"></i>${l}</span>`;
function renderLegend() {
  const el = document.getElementById('legend');
  const ms = document.getElementById('mapsum'); if (ms) ms.textContent = ({ track: 'Track', viento: 'Viento', rachas: 'Rachas', temp: 'Temperatura', superficie: 'Firme', precision: 'Precisión' })[S.mode] || 'Viento';
  const p = pal();
  const arrows = () => (S.mapArrows ? `<b>Flechas</b>${sw(p.cara, 'De cara')}${sw(p.lateral, 'Lateral')}${sw(p.poco, 'Poco')}${sw(p.favor, 'A favor')}` : '');
  if (S.mode === 'track') {
    el.innerHTML = `<b>Track</b>${sw('#D2FF00', 'Tu ruta')}${arrows()}`;
  } else if (S.mode === 'precision') {
    el.innerHTML = '<b>Calidad de datos</b>'+Object.entries(precisionColors).map(([k,c])=>sw(c,k)).join('');
  } else if (S.mode === 'superficie') {
    el.innerHTML = `<b>Track</b>${['carretera', 'pista', 'sendero', ''].map((k) => sw(surfColor(k), SURF[k])).join('')}`;
  } else if (S.mode === 'temp') {
    const [lo, hi] = tempRange();
    el.innerHTML = `<span>${int(lo)} °C</span><span class="scale" style="background:linear-gradient(90deg,${tempColor(lo)},${tempColor((lo + hi) / 2)},${tempColor(hi)})"></span><span>${int(hi)} °C</span>`;
  } else if (S.mode === 'rachas') el.innerHTML = `<span>0 km/h</span><span class="scale" style="background:linear-gradient(90deg,${gustColor(0)},${gustColor(30)},${gustColor(60)})"></span><span>60+ km/h</span>`;
  else {
    const a = (S.along || []).filter((w) => w.wind !== undefined);
    const lo = a.length ? int(Math.min(...a.map((w) => w.wind))) : 0, hi = a.length ? int(Math.max(...a.map((w) => w.wind))) : 0, rng = a.length ? ` (${lo === hi ? hi : `${lo} a ${hi}`} km/h)` : '';
    el.innerHTML = `<b>Track</b>${sw(p.cara, 'De cara')}${sw(p.lateral, 'Lateral')}${sw(p.poco, 'Poco')}${sw(p.favor, 'A favor')}${rng ? `<span class="num">${rng.trim().slice(1, -1)}</span>` : ''}`;
  }
  surfStatus();
  renderErSurface();
}
/** Recuadro del mapa con el viento en el punto marcado (o al salir). */
function windBadge() {
  const el = document.getElementById('windbadge');
  if (!el) return;
  const d = S.cursorD ?? 0, w = wxAt(d);
  if (!w || w.wind == null || w.windFrom == null || !w.rel) { el.hidden = true; return; }
  el.hidden = false;
  const col = pal()[w.rel.kind], kind = KIND_TXT[w.rel.kind] || '';
  // una línea: flecha hacia dónde sopla (con el norte arriba, como en el mapa), de dónde viene, fuerza y cómo te pilla
  el.innerHTML = `<svg class="wdir" viewBox="0 0 24 24" aria-hidden="true" style="transform:rotate(${(w.windFrom + 180) % 360}deg);color:${col}"><path d="M12 20.5V4M6 10l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg><b>${compass(w.windFrom)} ${int(w.wind)}<small> km/h</small></b><span class="wk" style="--k:${col}"><i></i>${kind}</span>`;
  el.setAttribute('aria-label', `Viento ${int(w.wind)} km/h ${kind}, del ${compass(w.windFrom)}${w.gust != null ? `, rachas ${int(w.gust)} km/h` : ''}`);
  el.title = S.cursorD === null ? 'Viento al salir' : `Viento en el km ${km(d)}`;
}

function drawMap() {
  if (!map) return;
  mapLayer.clearLayers();
  const P = S.track.points;
  if (!fitted && map.getContainer().clientWidth > 0) { map.invalidateSize(); map.fitBounds(L.latLngBounds(P.map((p) => [p.lat, p.lon])), { padding: [16, 16], animate: false }); fitted = true; }
  const cuts = S.samples.map((s) => s.d);
  // borde oscuro bajo el track, en todos los modos: separa la línea del mapa sin filtros que pesen en el móvil
  L.polyline(P.map((p) => [p.lat, p.lon]), { color: '#0B111E', weight: 9, opacity: .9, lineCap: 'round', lineJoin: 'round', interactive: false }).addTo(mapLayer);
  const piece = (d0, d1, color) => { const a = R.indexAt(P, d0), b = R.indexAt(P, d1); L.polyline(P.slice(Math.max(0, a - 1), b + 1).map((p) => [p.lat, p.lon]), { color, weight: 6, opacity: .9 }).addTo(mapLayer); };
  if (S.mode === 'track') {
    // una sola línea en volt con carcasa marino y flechitas de sentido
    L.polyline(P.map((p) => [p.lat, p.lon]), { color: '#D2FF00', weight: 5, opacity: 1, lineCap: 'round', lineJoin: 'round', interactive: false }).addTo(mapLayer);
  } else if (S.mode === 'precision') {
    for (const q of precisionFor()?.sectors||[]) {
      const a=R.pointAt(P,q.a),b=R.pointAt(P,q.b);
      L.polyline([[a.lat,a.lon],...P.slice(R.indexAt(P,q.a),R.indexAt(P,q.b)).map(p=>[p.lat,p.lon]),[b.lat,b.lon]],{color:precisionColors[q.level],weight:6,opacity:.95,interactive:false}).addTo(mapLayer);
    }
  } else if (S.mode === 'superficie' && S.surf) {
    // por firme: tramos de carretera, pista y sendero; lo que aún no se sabe, en gris claro
    const segs = surfSegs(), known = segs.length ? segs[segs.length - 1].d1 : 0;
    for (const g of segs) piece(g.d0, g.d1, surfColor(g.cls));
    if (known < S.track.distance) piece(known, S.track.distance, '#8793A0');
  } else {
    // un tramo por punto de previsión, coloreado con el tiempo de ese punto
    for (let k = 0; k < cuts.length - 1; k++) piece(cuts[k], cuts[k + 1], S.mode === 'superficie' ? '#8793A0' : segColor(S.along?.[k]));
  }
  drawArrows();
  drawKm();
  drawWallTags();
  drawDir();
  if (S.mapClimbs) shown().forEach((c) => {
    const p = R.pointAt(P, c.start), k = catOf(c);
    L.marker([p.lat, p.lon], { icon: L.divIcon({ className: '', iconSize: [24, 24], html: `<div class="cnum" style="background:${catColor(c)};color:${catInk(c)}">${climbNo(c)}</div>` }) })
      .bindPopup(`<b>${climbName(c) ? `${esc(climbName(c))} (${climbNo(c)})` : `Subida ${climbNo(c)}`}</b> · ${R.catLabel(k)}<br>km ${km(c.start)} · ${km(c.length)} km al ${pct(c.avg)}<br>${hm(at(c.start))} → ${hm(at(c.end))}`).addTo(mapLayer);
  });
  if (S.mapWps || S.addingWp) S.wps.forEach((w, i) => {
    const p = w.poi && Number.isFinite(w.poi.lat) && Number.isFinite(w.poi.lon) ? w.poi : R.pointAt(P, w.d);
    L.marker([p.lat, p.lon], { icon: L.divIcon({ className: '', iconSize: [24, 24], html: `<div class="cnum wp" title="${esc(wpType(w.type)[2])}">${w.poi?.category==='water'?ic('drop'):w.poi?.category==='service'?ic('cup'):confirmedTurn(w)?turnLabels[w.turn][0]:wpIc(w.type)}</div>` }) })
      .bindPopup(w.poi ? poiPopup(w.poi.category,poiData(w.poi.category,w.poi.id)) : `<b>${esc(w.name)}${turnSuffix(w)}</b><br>km ${wpKm(w)} · ${hm(at(w.d))}<br>${editTurnButton(w,i)} <button class="linkbtn" data-act="del-wp" data-i="${i}">Quitar</button>`).addTo(mapLayer);
  });
  if (S.feeding && S.mapFood) feeding().forEach((f, i) => {
    const p = R.pointAt(P, f.d);
    L.marker([p.lat, p.lon], { icon: L.divIcon({ className: '', iconSize: [28, 28], html: `<div class="cnum toma" title="Toma ${i + 1} · km ${km(f.d)}">${tomaIcons(f).slice(0, 3).map(ic).join('')}</div>` }) })
      .bindPopup(`<b>Toma ${i + 1} · ${hm(S.start+f.ms)}</b><br>${f.items.map((it) => `${it.n > 1 ? `${it.n}× ` : ''}${esc(it.food?.name || '?')}`).join(' + ')}<br>km ${km(f.d)} · ${int(f.grams)} g<br><button class="linkbtn" data-act="toma-open" data-i="${i}">Cambiar</button>`).addTo(mapLayer);
  });
  if (S.showFont) fountains().forEach((f) => {
    if (S.mapWps && savedPoi('water',f.id)) return;
    L.marker([f.lat, f.lon], { icon: L.divIcon({ className: '', iconSize: [22, 22], html: `<div class="cnum fuente">${ic('drop')}</div>` }) })
      .bindPopup(poiPopup('water',f),{maxWidth:290}).addTo(mapLayer);
  });
  if (S.showServ) services().forEach((v) => {
    if (S.mapWps && savedPoi('service',v.id)) return;
    L.marker([v.lat, v.lon], { icon: L.divIcon({ className: '', iconSize: [14, 14], html: `<div class="svdot k-${v.kind}"></div>` }) })
      .bindPopup(poiPopup('service',v),{maxWidth:290}).addTo(mapLayer);
  });
  const s = P[0], e = P[P.length - 1];
  L.circleMarker([s.lat, s.lon], { radius: 7, color: '#FFFFFF', weight: 3, fillColor: '#0B111E', fillOpacity: 1 }).bindTooltip('Salida').addTo(mapLayer);
  L.circleMarker([e.lat, e.lon], { radius: 7, color: '#0B111E', weight: 3, fillColor: '#FFFFFF', fillOpacity: 1 }).bindTooltip('Llegada').addTo(mapLayer);
  cursorMarker = null;
}

// ---------- Perfil ----------
const PW = 720, PH = 260, PAD = { l: 40, r: 14, t: 26, b: 40 };
const DRAG = { side: null, d: null };
const shown = () => R.climbFilter(S.climbs, S.climbView);
const climbNo = (c) => S.climbs.indexOf(c) + 1;
const catOf = (c) => R.climbCategory(c);
const catColor = (c) => R.CAT_COLOR[catOf(c)];
const catInk = (c) => (['2', '3', '4', ''].includes(catOf(c)) ? '#111' : '#fff');
/** Posición en el perfil: por distancia («por km») o por tiempo de paso («por horas»). */
const frac = (d) => (S.profAxis === 'horas' ? R.timeAt(S.track.points, S.tl.t, d) / (S.tl.total || 1) : d / S.track.distance);
const unfrac = (f) => (S.profAxis === 'horas' ? R.distAtTime(S.track.points, S.tl.t, f * S.tl.total) : f * S.track.distance);
const px = (d) => PAD.l + frac(d) * (PW - PAD.l - PAD.r);
/**
 * Dibujo del perfil entre d0 y d1 (todo el track, o el tramo de la lupa). `zoom`: vista ampliada, con su
 * propia escala de altitud, el % cada 500 m y sin tiradores ni horas arriba.
 */
function profileSvg({ d0 = 0, d1 = S.track.distance, zoom = false, W = PW, H = PH, axis = S.profAxis, id = null, handles = !zoom, detail = zoom, full = false, yr = null, scaleOut = null, feeds: feedsIn = null, cells = null, water = [] } = {}) {
  const bare = !!cells && !S.track.hasEle;   // Rutómetro sin altitud: no se dibuja un relieve a 0 m
  const t = S.track, P = t.points, total = t.distance, span = d1 - d0 || 1;
  const fine = zoom || detail;   // vista de detalle: ventana pequeña (lupa o perfil a pantalla completa ampliado)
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
  if (S.profColor === 'pendiente' || zoom) {
    const seg = zoom ? (span > 6000 ? 250 : 100) : step * 2;
    for (let d = d0; d < d1; d += seg) {
      const e2 = Math.min(d1, d + seg), g = (R.pointAt(P, e2).es - R.pointAt(P, d).es) / (e2 - d || 1);
      fills += area(d, e2, zoom && S.profColor !== 'pendiente' ? (shown().some((c) => d >= c.start && d < c.end) ? R.gradeColor(g) : 'var(--prof-base)') : R.gradeColor(g));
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
  let hl = '';
  if (!zoom) {
    // horas de paso arriba: las de los extremos de lo que se ve y las horas en punto con sitio entre medias
    const tAt = (ms) => R.distAtTime(P, S.tl.t, ms);
    const hours = [[d0, hm(at(d0)), 'start']];
    for (let h = Math.ceil((S.start + t0) / 3600000) * 3600000; h < S.start + t1; h += 3600000) {
      const dd = tAt(h - S.start), xx = x(dd);
      if (xx - L0 > 50 && L1 - xx > 50 && (W >= PW || hours.length < 2 || xx - x(hours.at(-1)[0]) > 44)) hours.push([dd, hm(h), 'middle']);
    }
    hours.push([d1, hm(at(d1)), 'end']);
    hl = hours.map(([d, l, a]) => `<text x="${x(d)}" y="${PAD.t - 10}" text-anchor="${a}" class="hr">${l}</text>`).join('');
  } else {
    hl = `<text x="${L0}" y="${PAD.t - 10}" class="hr">${hm(at(d0))}</text><text x="${L1}" y="${PAD.t - 10}" text-anchor="end" class="hr">${hm(at(d1))}</text>`;
  }
  const numBoxes = [];   // dónde caen los números de subida: las etiquetas de muro se apartan de ellos
  const nums = shown().filter((c) => c.end > d0 && c.start < d1).map((c) => {
    const mid = (Math.max(c.start, d0) + Math.min(c.end, d1)) / 2, nm = fine && (!full || x(Math.min(c.end, d1)) - x(Math.max(c.start, d0)) > 70) ? climbName(c) : '';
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
  // en la lupa: el % de cada tramo de 500 m (o de 250 m si es muy corta)
  let pcts = '';
  if (fine) {
    // en pantalla completa el paso depende de los píxeles: un número cada 34 px como mínimo
    const seg = full ? ([250, 500, 1000, 2000, 5000].find((sg) => (sg / span) * (L1 - L0) >= 34) || 0) : (span > 6000 ? 1000 : span > 2500 ? 500 : 250);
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
  if (cells) {
    let from = d0;
    for (const c of cells) { strip += `<rect x="${x(from)}" y="${base + 22}" width="${x(Math.min(c.to, d1)) - x(from) + .5}" height="6" fill="${pal()[c.kind] || 'var(--line)'}"/>`; from = Math.min(c.to, d1); }
    if (cells.length) strip += `<text x="${L0 - 5}" y="${base + 28}" text-anchor="end" class="sl">Viento</text>`;
  } else if (S.mode === 'precision') {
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
  const feeds = S.feeding && (S.feedOnMap || cells) ? (feedsIn || feeding()).map((fd, i) => (inR(fd.d) ? `<g class="ptoma" data-act="toma-open" data-i="${i}"><circle cx="${x(fd.d)}" cy="${base - 10}" r="9" fill="var(--card)" stroke="var(--tick)" stroke-width="1.5"/>${pIcon(tomaIcons(fd)[0], x(fd.d), base - 10, 'var(--text)')}</g>` : '')).join('') : '';
  const drops = (S.showFont && !cells ? fountains() : []).filter((fo) => inR(fo.d)).map((fo) => pIcon('drop', x(fo.d), base - 16, 'var(--meteo)')).join('') + water.map((d) => pIcon('drop', x(d), base - 28, 'var(--meteo)')).join('');
  const flags = zoom ? '' : stations().filter((st) => inR(st.d)).map((st) => pIcon('flag', x(st.d), base - 16, 'var(--tick)')).join('');
  const pins = fine ? S.wps.filter((w) => inR(w.d)).map((w) => `${pIcon(wpType(w.type)[1], x(w.d), PAD.t + 9, 'var(--text)')}<line x1="${x(w.d)}" x2="${x(w.d)}" y1="${PAD.t + 18}" y2="${base}" stroke="var(--accent)" stroke-dasharray="2 3"/>`).join('') : '';
  // poblaciones arriba, para orientarse: de la más a la menos importante, mientras quepan sin pisarse
  // (en el perfil entero sin aldeas; en la lupa, todas)
  const tw = towns().filter((tn) => inR(tn.d) && (zoom || (detail && span <= 15000) || tn.place !== 'hamlet'));
  const townLbl = R.placeTowns(tw, x, (n) => n.length * 6.3 + 4, { x0: L0, x1: L1 }).map((tn) => {
    const ty = PAD.t + 11, ey = y(R.pointAt(P, tn.d).es);
    return `<g class="town"><line x1="${tn.x.toFixed(1)}" x2="${tn.x.toFixed(1)}" y1="${ty + 4}" y2="${ey.toFixed(1)}" stroke="var(--muted)" stroke-dasharray="1.5 2.5" opacity=".8"/><text x="${tn.cx.toFixed(1)}" y="${ty}" text-anchor="middle">${esc(tn.name)}</text></g>`;
  }).join('');
  let cur = '';
  if (!cells && S.cursorD !== null && inR(S.cursorD)) {
    const cy = y(R.pointAt(P, S.cursorD).es);
    cur = `<line x1="${x(S.cursorD)}" x2="${x(S.cursorD)}" y1="${PAD.t}" y2="${base}" stroke="var(--text)" stroke-dasharray="3 3"/><circle cx="${x(S.cursorD)}" cy="${cy}" r="5" fill="var(--text)" stroke="var(--bg)" stroke-width="2"/>`;
  }
  let extra = '';
  if (handles) {
    // tiradores para planificar solo un tramo
    const da = DRAG.side === 'a' && DRAG.d !== null ? DRAG.d : 0, db = DRAG.side === 'b' && DRAG.d !== null ? DRAG.d : total;
    const dim = `${da > 0 ? `<rect x="${L0}" y="${PAD.t}" width="${x(da) - L0}" height="${base - PAD.t}" fill="var(--bg)" opacity=".7"/>` : ''}${db < total ? `<rect x="${x(db)}" y="${PAD.t}" width="${x(total) - x(db)}" height="${base - PAD.t}" fill="var(--bg)" opacity=".7"/>` : ''}`;
    const handle = (side, d) => `<g data-handle="${side}" class="handle"><rect x="${x(d) - 18}" y="${PAD.t}" width="36" height="${base - PAD.t}" fill="transparent"/>
      <line x1="${x(d)}" x2="${x(d)}" y1="${PAD.t}" y2="${base}" stroke="var(--text)" stroke-width="2"/><rect x="${x(d) - 7}" y="${(PAD.t + base) / 2 - 22}" width="14" height="44" rx="7" fill="var(--card)" stroke="var(--text)" stroke-width="2"/></g>`;
    const dragLbl = DRAG.side && DRAG.d !== null ? `<text x="${x(DRAG.d)}" y="${PAD.t + 14}" text-anchor="${DRAG.side === 'a' ? 'start' : 'end'}" class="drag">km ${km(DRAG.d)}</text>` : '';
    extra = `${dim}${handle('a', da)}${handle('b', db)}${dragLbl}`;
  }
  // un rectángulo de la zona que muestra la lupa, en el perfil completo
  const zbox = !zoom && !full && !cells && S.zoomOn && S.cursorD !== null ? (() => { const [a, b] = zoomRange(); return `<rect x="${x(a)}" y="${PAD.t}" width="${Math.max(2, x(b) - x(a))}" height="${base - PAD.t}" fill="var(--accent)" opacity=".1" stroke="var(--accent)" stroke-opacity=".5"/>`; })() : '';
  return `<svg class="profile${zoom ? ' zoomsvg' : ''}" id="${id || (zoom ? 'zsvg' : 'psvg')}" data-d0="${d0}" data-d1="${d1}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${zoom ? 'Detalle ampliado del perfil' : 'Perfil de elevación'}">
    ${bare ? `<text class="rb-flat" x="${L0 + 8}" y="${PAD.t + 18}">Sin altitud</text><line x1="${L0}" x2="${L1}" y1="${base}" y2="${base}" stroke="var(--prof-line)"/>` : `${yTicks.join('')}${zbox}${fills}<polyline points="${outline}" fill="none" stroke="var(--prof-line)" stroke-width="2" stroke-linejoin="miter" stroke-miterlimit="2"/>${wallLines}${dots}${townLbl}`}${pcts}${nums}${wallTags}${xTicks.join('')}${hl}<text x="${L1}" y="${base + 13}" text-anchor="end">${zoom || full ? '' : 'km'}</text>${strip}${pins}${flags}${feeds}${drops}${cur}${extra}</svg>`;
}
/** Tramo de la lupa: el ancho elegido centrado en el punto marcado, sin salirse del track. */
function zoomRange() {
  if (S.zoomLock) return S.zoomLock;
  const total = S.track.distance, w = Math.min(total, (S.zoomW || 5) * 1000), c = S.cursorD ?? 0;
  const a = Math.max(0, Math.min(total - w, c - w / 2));
  return [a, a + w];
}
/** Aviso del tramo elegido, pegado al perfil: dónde estás dentro de la ruta y cómo volver a la ruta entera. */
function renderRangeBar() {
  const el = document.getElementById('rangebar');
  if (!el) return;
  if (!S.range) { el.innerHTML = ''; return; }
  const [a, b] = S.range, T = S.full.distance;
  el.innerHTML = `<div class="rangebar"><div class="rbtext"><b>Solo el tramo del km ${km(a)} al ${km(b)}</b> <small>(de ${km(T)} km)</small></div>
    <div class="rbtrack"><i style="left:${(a / T) * 100}%;width:${((b - a) / T) * 100}%"></i></div>
    <button class="btn small primary" data-act="range-off">Volver a la ruta entera</button></div>`;
}
function renderProfile() {
  const ps = document.getElementById('profsum'); if (ps) ps.textContent = `Eje ${S.profAxis === 'horas' ? 'horas' : 'km'} · color por ${S.profColor === 'pendiente' ? 'pendiente' : 'subidas'}`;
  document.getElementById('profile').innerHTML = `${profileSvg()}
    ${S.profColor === 'pendiente'
      ? '<div class="legend"><b>Pendiente</b><span><i style="background:var(--g1)"></i>&lt; 3 % y bajadas</span><span><i style="background:var(--g2)"></i>3-6 %</span><span><i style="background:var(--g3)"></i>6-9 %</span><span><i style="background:var(--g4)"></i>9-12 %</span><span><i style="background:var(--g5)"></i>&gt; 12 %</span></div>'
      : catLegend()}
    ${S.mode === 'precision' ? `<div class="legend"><b>Franja: calidad de datos</b>${Object.entries(precisionColors).map(([k,c])=>sw(c,k)).join('')}</div>` : S.mode === 'superficie' ? `<div class="legend"><b>Franja (igual que el mapa): firme</b>${['carretera', 'pista', 'sendero', ''].map((k) => sw(surfColor(k), SURF[k])).join('')}</div>`
      : S.mode === 'temp' || S.mode === 'rachas' ? `<div class="legend"><b>Franja (igual que el mapa): ${S.mode === 'temp' ? 'temperatura' : 'rachas'}</b></div>`
      : S.mode === 'track' ? `<div class="legend"><b>Franja: viento</b>${sw(pal().cara, 'De cara')}${sw(pal().lateral, 'Lateral')}${sw(pal().poco, 'Poco viento')}${sw(pal().favor, 'Favorable')}</div>`
      : `<div class="legend"><b>Franja (igual que el mapa): viento</b>${sw(pal().cara, 'De cara')}${sw(pal().lateral, 'Lateral')}${sw(pal().poco, 'Poco viento')}${sw(pal().favor, 'Favorable')}</div>`}`;
  const pc = document.getElementById('profcolor');
  if (pc) pc.innerHTML = [['subidas', 'Subidas'], ['pendiente', 'Pendiente']].map(([k, l]) => `<button data-profcolor="${k}" class="${S.profColor === k ? 'on' : ''}">${l}</button>`).join('');
  const pa = document.getElementById('profaxis');
  if (pa) pa.innerHTML = [['km', 'Km'], ['horas', 'Horas']].map(([k, l]) => `<button data-act="prof-axis" data-v="${k}" class="${S.profAxis === k ? 'on' : ''}">${l}</button>`).join('');
  renderRangeBar();
  renderZoom();
  if (pfOpen()) drawPfull();
}
/** Lupa: el detalle ampliado de la zona tocada en el perfil. */
function renderZoom() {
  const el = document.getElementById('pzoom');
  if (!el) return;
  if (!S.zoomOn || S.cursorD === null) { el.innerHTML = ''; return; }
  const [a, b] = zoomRange();
  el.innerHTML = `<div class="zoombox">
    <div class="zhead"><b>Detalle · km ${km(a)} a ${km(b)}</b>
      <span class="ztools"><button class="btn small" data-act="zoom-pan" data-n="-1" aria-label="Más atrás">‹</button>
        ${[2, 5, 10].map((w) => `<button class="btn small${(S.zoomW || 5) === w ? ' on' : ''}" data-act="zoom-w" data-w="${w}">${w} km</button>`).join('')}
        <button class="btn small" data-act="zoom-pan" data-n="1" aria-label="Más adelante">›</button>
        <button class="btn small" data-act="zoom-close" aria-label="Cerrar la lupa">✕</button></span></div>
    ${profileSvg({ d0: a, d1: b, zoom: true, H: 300 })}
    <div class="row"><button class="btn small" data-act="wp-here" data-d="${S.cursorD}">+ Waypoint en el km ${km(S.cursorD)}</button>
      <span class="hint">Los números son el % de cada tramo. Toca o arrastra para moverte.</span></div></div>`;
}
// ---------- Animación del viento (partículas que se mueven con el viento previsto) ----------
let FLOW=null,FLOW_MAP=null;
/** El mapa de Leaflet del Planner solo se ve en En ruta. */
const mapShown = () => !!S.enruta;
function windAnimToggle() { if (S.windAnim && S.mapArrows && S.along && map?._loaded && mapShown()) windAnimStart(); else windAnimStop(); }
function windAnimStop() { FLOW?.stop(); }
/** Tras mover el mapa o cambiar la previsión, el viento vuelve a dibujarse donde toca. */
function windCanvasReset() { if (FLOW?.on && map?._loaded) FLOW.start(S.along || []); }
function windAnimStart() {
  if (FLOW_MAP !== map) { FLOW?.stop(); FLOW = windFlow(map); FLOW_MAP = map; }
  if (!FLOW.on) FLOW.start(S.along || []);
}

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
  el.innerHTML = profileSvg({ d0, d1, W, H, axis: 'km', id: 'pfsvg', handles: false, detail: d1 - d0 <= 30000, full: true, yr: PF.yr, scaleOut: out, feeds: PF.feeds });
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
function catLegend() {
  const cats = [...new Set(shown().map(catOf))].sort((a, b) => ['', '4', '3', '2', '1', 'HC'].indexOf(a) - ['', '4', '3', '2', '1', 'HC'].indexOf(b));
  return cats.length ? `<div class="legend">${cats.map((k) => `<span><i style="background:${R.CAT_COLOR[k]}"></i>${R.catLabel(k)}</span>`).join('')}</div>` : '';
}
function dFromEvent(ev) {
  const r = document.getElementById('psvg').getBoundingClientRect();
  const fx = ((ev.clientX - r.left) / r.width) * PW;
  return Math.max(0, Math.min(S.track.distance, unfrac(Math.max(0, Math.min(1, (fx - PAD.l) / (PW - PAD.l - PAD.r))))));
}
function handleMove(ev) {
  const d = dFromEvent(ev), total = S.track.distance, minGap = Math.min(2000, total / 4);
  DRAG.d = DRAG.side === 'a' ? Math.min(d, total - minGap) : Math.max(d, minGap);
  renderProfile();
}
function handleUp() {
  const side = DRAG.side, d = DRAG.d;
  DRAG.side = null; DRAG.d = null;
  if (d === null || (side === 'a' && d < 100) || (side === 'b' && d > S.track.distance - 100)) return renderProfile();
  const off = S.surfOffset||0;
  const a = side === 'a' ? off + d : off, b = side === 'b' ? off + d : off + S.track.distance;
  setRange([a, b]);
}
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
  SMART_UNDO=null;S.cursorD=null;S.tCursor=null;fitted=false;
  build();update();fetchWeather();
  toast(r?`Planificando del km ${km(S.range[0])} al ${km(S.range[1])} · puntos fuera del tramo conservados`:'Planificando toda la ruta');
}
function profilePick(ev) {
  const svg = document.getElementById('psvg');
  if (!svg) return;
  if (!S.zoomOn) { S.zoomOn = true; saveLast(); }
  focusAt(dFromEvent(ev));
}
/** Tocar o arrastrar en la lupa: mueve el punto dentro de su tramo (agrupando los redibujados en un fotograma). */
let zoomRaf = 0;
function zoomPick(ev) {
  const svg = ev.target.closest('#zsvg'); if (!svg) return;
  const r = svg.getBoundingClientRect(), d0 = +svg.dataset.d0, d1 = +svg.dataset.d1;
  const fx = Math.max(0, Math.min(1, (((ev.clientX - r.left) / r.width) * PW - PAD.l) / (PW - PAD.l - PAD.r)));
  const P = S.track.points;
  const d = S.profAxis === 'horas' ? R.distAtTime(P, S.tl.t, R.timeAt(P, S.tl.t, d0) + fx * (R.timeAt(P, S.tl.t, d1) - R.timeAt(P, S.tl.t, d0))) : d0 + fx * (d1 - d0);
  cancelAnimationFrame(zoomRaf);
  zoomRaf = requestAnimationFrame(() => focusAtKeepZoom(d, d0, d1));
}
/** Como focusAt, pero sin mover la ventana de la lupa (para que no «persiga» al dedo). */
function focusAtKeepZoom(d, d0, d1) { S.zoomLock = [d0, d1]; focusAt(d); S.zoomLock = null; }
/**
 * Flechas del viento: una cada «Flechas cada» km como mucho, y nunca más juntas que su tamaño en
 * pantalla (al alejar el mapa se omiten; al acercarlo salen más). Tocar una abre su viento y marca
 * ese punto en el perfil y en las gráficas.
 */
/**
 * Kilómetros sobre el recorrido (y una flechita con el sentido de la marcha entre cada dos). La
 * separación se adapta al zoom (1, 2, 5, 10, 20 o 50 km) para que no se pisen. Tocar uno marca ese
 * punto en el perfil y deja añadir un waypoint justo ahí.
 */
/** Panel de capas del mapa y el punto en el botón cuando hay alguna apagada. */
/** Las 4 capas que importan, siempre a la vista sobre el mapa. El resto de capas queda en «Más». */
const CHIPS = [['showFont', 'Fuentes'], ['showServ', 'Servicios'], ['mapArrows', 'Flechas'], ['mapClimbs', 'Puertos'], ['showKm', 'Km']];
const chipRowHtml = (enruta = false) => CHIPS.map(([k, l]) => enruta && k === 'mapArrows'
  ? `<button type="button" data-chip="surface" aria-pressed="${S.mode === 'superficie'}">Firme</button>`
  : `<button type="button" data-chip="${k}" aria-pressed="${!!S[k]}">${l}</button>`).join('');
const LAYERS = [['mapArrows', 'Flechas'], ['showKm', 'Kilómetros'], ['showFont', 'Fuentes', ' (también en el perfil)'], ['showServ', 'Servicios'], ['mapFood', 'Tomas'], ['mapWps', 'Waypoints'], ['mapClimbs', 'Subidas']];
function layersUi() {
  const lp = document.getElementById('layerpanel');
  if (lp) {
    const act = document.activeElement; // el panel se rehace: guardo el foco para devolverlo
    const had = lp.contains(act) ? (act.dataset.layer ? `[data-layer="${act.dataset.layer}"]` : act.id ? `#${act.id}` : act.dataset.act ? `[data-act="${act.dataset.act}"]` : '') : '';
    const chip = ([k, l, more = '']) => `<label class="lchip${S[k] ? ' on' : ''}"><input type="checkbox" data-layer="${k}" ${S[k] ? 'checked' : ''}><span>${l}</span>${more ? `<span class="vh">${more}</span>` : ''}</label>`;
    lp.innerHTML = `<div class="lgrid">${LAYERS.map(chip).join('')}</div>
      ${S.mapArrows ? `<div class="lsub"><label class="lrange">Una cada <input type="range" id="arrows" min="2" max="10" step="1" value="${S.arrowsKm}"> <span id="arrowsv">${S.arrowsKm} km</span></label>
        <label class="lchip${S.windAnim ? ' on' : ''}"><input type="checkbox" id="windanim" ${S.windAnim ? 'checked' : ''}><span>Animar el viento</span></label></div>` : ''}
      <div class="lfoot"><button type="button" class="linkbtn" data-act="layers-none">Solo el recorrido</button><button type="button" class="linkbtn" data-act="layers-all">Todo</button></div>`;
    if (had) lp.querySelector(had)?.focus({ preventScroll: true });
  }
  document.querySelectorAll('.chiprow [data-chip]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.chip === 'surface' ? S.mode === 'superficie' : !!S[b.dataset.chip])));
  const dot = document.querySelector('.layersbtn .dot');
  if (dot) dot.hidden = LAYERS.every(([k]) => S[k]);
  const btn = document.querySelector('.layersbtn'); if (btn) btn.setAttribute('aria-expanded', String(!!lp && !lp.hidden));
}
function closeLayers(focus) {
  const lp = document.getElementById('layerpanel'); if (!lp || lp.hidden) return;
  lp.hidden = true; document.querySelector('.layersbtn')?.setAttribute('aria-expanded', 'false');
  if (focus) document.querySelector('.layersbtn')?.focus({ preventScroll: true });
}
/** Aplica un cambio de capas: dibuja de nuevo lo que haga falta y sincroniza el panel, la tarjeta de fuentes y el perfil. */
function layersApplied() {
  saveLast(); layersUi();
  if (!S.mapArrows && S.windAnim) { S.windAnim = false; windAnimStop(); }
  drawMap(); renderProfile();
}

/** Flechitas del sentido sobre el track en modo «Track»: separadas unos 90 px, con cualquier zoom. */
function drawDir() {
  if (!dirLayer) return;
  dirLayer.clearLayers();
  if (S.mode !== 'track' || !S.track || !map?._loaded) return;
  const P = S.track.points, total = S.track.distance;
  const a = map.latLngToLayerPoint([P[0].lat, P[0].lon]), pk = R.pointAt(P, Math.min(total, 1000)), b = map.latLngToLayerPoint([pk.lat, pk.lon]);
  const pxPerKm = Math.max(1e-3, a.distanceTo(b) / (Math.min(total, 1000) / 1000));
  const step = [0.5, 1, 2, 5, 10, 20, 50].find((k) => k * pxPerKm >= 90) || 50;
  for (let d = step * 500; d < total; d += step * 1000) {
    const q = R.pointAt(P, d), h = R.headingAt(P, d, Math.min(300, step * 250));
    L.marker([q.lat, q.lon], { interactive: false, keyboard: false, icon: L.divIcon({ className: '', iconSize: [14, 14], iconAnchor: [7, 7], html: `<div class="trkdir" style="transform:rotate(${h}deg)">▲</div>` }) }).addTo(dirLayer);
  }
}
function drawKm() {
  if (!kmLayer) return;
  kmLayer.clearLayers();
  if (!S.showKm || !S.track || !map?._loaded) return;
  const P = S.track.points, total = S.track.distance, off = S.range ? S.range[0] : 0;
  // píxeles por km de recorrido en este zoom: metros por píxel de la proyección a la latitud del centro (no depende de las curvas)
  const mpp = (156543.03392 * Math.cos((map.getCenter().lat * Math.PI) / 180)) / 2 ** map.getZoom();
  const pxPerKm = 1000 / Math.max(0.01, mpp);
  // alejado, una etiqueta cada 40 km (o 80); al acercar salen las demás
  const step = [1, 2, 5, 10, 20, 40, 80, 160].find((k) => k * pxPerKm >= 64) || 160;
  const first = Math.ceil(off / 1000 / step) * step * 1000 - off;
  const placed = [];
  // marcadores que pintan otras capas (puertos, tomas, fuentes, waypoints): la etiqueta se aparta de ellos
  const px = (la, lo) => map.latLngToLayerPoint([la, lo]);
  const others = [];
  if (S.mapClimbs) shown().forEach((c) => { const q = R.pointAt(P, c.start); others.push(px(q.lat, q.lon)); });
  if (S.mapWps || S.addingWp) S.wps.forEach((w) => { const q = R.pointAt(P, w.d); others.push(px(q.lat, q.lon)); });
  if (S.feeding && S.mapFood) feeding().forEach((f) => { const q = R.pointAt(P, f.d); others.push(px(q.lat, q.lon)); });
  if (S.showFont) fountains().forEach((f) => others.push(px(f.lat, f.lon)));
  mapWallItems().forEach((w) => { const q = R.pointAt(P, w.d); others.push(px(q.lat, q.lon)); });   // las etiquetas de muro van por encima del track: el km se aparta
  const free = (c) => !others.some((q) => q.distanceTo(c) < 30) && !placed.some((q) => q.distanceTo(c) < 24);
  for (let d = first; d <= total + 1; d += step * 1000) {
    const p = R.pointAt(P, Math.min(d, total)), kmLabel = Math.round((d + off) / 1000);
    // la etiqueta va a la derecha del sentido de la marcha: en una ida y vuelta, la ida queda a un lado y la vuelta al otro
    const hd = (R.headingAt(P, Math.min(d, total), 200) * Math.PI) / 180, dx = Math.cos(hd) * 17, dy = Math.sin(hd) * 17;
    const base = map.latLngToLayerPoint([p.lat, p.lon]);
    let sx = 1, c = base.add([dx, dy]);
    if (!free(c)) { sx = -1; c = base.add([-dx, -dy]); } // se pasa al otro lado del track antes de quitarla
    if (!free(c)) continue;
    placed.push(c);
    const ax = dx * sx, ay = dy * sx;
    L.marker([p.lat, p.lon], { icon: L.divIcon({ className: '', iconSize: [30, 20], iconAnchor: [15 - ax, 10 - ay], html: `<div class="kmmark">${kmLabel}</div>` }), zIndexOffset: 300, keyboard: false })
      .on('click', () => focusAt(Math.min(d, total)))
      .bindPopup(() => `<div class="wpop"><b>km ${km(d + off)} · ${hm(at(Math.min(d, total)))}</b><br>Elevación ${int(p.es)} m<br><button class="linkbtn" data-act="wp-here" data-d="${Math.min(d, total)}">+ Añadir waypoint aquí</button></div>`)
      .addTo(kmLayer);
    // flechita del sentido, a mitad de camino hasta el siguiente km marcado
    const dm = d + (step * 1000) / 2;
    if (dm < total) {
      const q = R.pointAt(P, dm), h = R.headingAt(P, dm, Math.min(300, step * 250));
      L.marker([q.lat, q.lon], { interactive: false, keyboard: false, icon: L.divIcon({ className: '', iconSize: [16, 16], iconAnchor: [8, 8], html: `<div class="kmdir" style="transform:rotate(${h}deg)">▲</div>` }) }).addTo(kmLayer);
    }
  }
}

function drawArrows() {
  if (!arrowLayer) return;
  arrowLayer.clearLayers();
  if (!S.along || !S.track || !map?._loaded || !S.mapArrows) return;
  const P = S.track.points, placed = [], hit = 40;
  for (let d = S.arrowsKm * 500; d < S.track.distance; d += S.arrowsKm * 1000) {
    const p = R.pointAt(P, d), w = wxAt(d);
    if (!w || w.wind === undefined) continue;
    const px = map.latLngToLayerPoint([p.lat, p.lon]);
    if (placed.some((q) => q.distanceTo(px) < 64)) continue;
    placed.push(px);
    // finas y con el color de cómo te pilla (el de la leyenda); la fuerza y cómo te pilla salen al tocar
    const col = segColor(w);   // el mismo color que el track y la leyenda
    const html = `<div class="warrow${S.mode === 'track' ? ' trk' : ''}"><svg viewBox="0 0 24 24" style="transform:rotate(${(w.windFrom + 180) % 360}deg)"><path d="M12 20.5V4M6 10l6-6 6 6" fill="none" stroke="#0B111E" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 20.5V4M6 10l6-6 6 6" fill="none" stroke="${col}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></div>`;
    L.marker([p.lat, p.lon], { icon: L.divIcon({ className: 'warrow-wrap', iconSize: [hit, hit], iconAnchor: [hit / 2, hit / 2], html }), zIndexOffset: -500, riseOnHover: true, keyboard: false })
      .on('click', () => focusAt(d))
      .bindPopup(() => windPopup(d, w), { offset: [0, -10], autoPanPadding: [20, 20] })
      .addTo(arrowLayer);
  }
}
/** Etiquetas «MURO 14 %» sobre el mapa (las mismas filas que la hoja de ruta de la vista rápida): solo con zoom cercano y apartadas de los números de subida y entre sí. Solo datos. */
function mapWallItems() {
  if (!S.track || S.wallsWhy || !map?._loaded || map.getZoom() < 12) return [];
  const wr = R.wallRows(S.walls, S.climbs.map((c) => ({ start: c.start, end: c.end, cat: catOf(c) })));
  return [...wr.rows, ...(map.getZoom() >= 14 ? [...wr.inner.values()] : [])].sort((a, b) => b.avg - a.avg);
}
function drawWallTags() {
  if (!wallLayer) return;
  wallLayer.clearLayers();
  const items = mapWallItems(), P = S.track?.points;
  if (!items.length) return;
  const px = (d) => { const q = R.pointAt(P, d); return map.latLngToLayerPoint([q.lat, q.lon]); };
  const others = S.mapClimbs ? shown().map((c) => px(c.start)) : [];
  const placed = [];
  for (const w of items) {
    const at0 = px(w.d);
    if (others.some((q) => q.distanceTo(at0) < 30) || placed.some((q) => q.distanceTo(at0) < 64)) continue;
    placed.push(at0);
    const q = R.pointAt(P, w.d), lab = `Muro ${int(w.avg * 100)} % en el km ${km(w.d)}`;
    L.marker([q.lat, q.lon], { icon: L.divIcon({ className: 'mtag-wrap', iconSize: [0, 0], html: `<div class="mtag-map">MURO ${int(w.avg * 100)} %</div>` }), title: lab, keyboard: true, zIndexOffset: -300 })
      .bindPopup(`<div class="wpop"><b>Muro ${pct(w.avg)} · km ${km(w.d)}</b><br>${wallLen(w.length)}${w.max > w.avg + 0.005 ? ` · máx. ${pct(w.max)}` : ''} · ${hm(at(w.d))}</div>`, { offset: [0, -14], autoPanPaddingTopLeft: [70, 20], autoPanPaddingBottomRight: [20, 20] })
      .on('click', () => focusAt(w.d))
      .addTo(wallLayer);
  }
}
const wxValue=(n,u)=>Number.isFinite(n)?esc(R.weatherNumber(n))+' '+u:'—';
/** Viento en una flecha del mapa: de dónde viene, cuánto y cómo te pilla. */
function windPopup(d, w) {
  const r = w.rel;
  const how = r.kind === 'cara' ? `<b class="k-cara">De cara</b>: te frena como ${int(Math.max(0, r.head))} km/h de frente`
    : r.kind === 'favor' ? `<b class="k-favor">A favor</b>: te empuja como ${int(Math.max(0, -r.head))} km/h`
    : `<b class="k-lateral">Cruzado</b> desde la ${r.side}${Math.abs(r.head) >= 3 ? `, algo ${r.head > 0 ? 'de cara' : 'a favor'}` : ''}`;
  return `<div class="wpop"><b>km ${km(d)} · ${hm(at(d))}</b><br>
    ${ic('wind')} ${wxValue(w.wind,'km/h')} del ${compass(w.windFrom)} · rachas ${wxValue(w.gust,'km/h')}<br>${how}<br>
    <small class="muted">Aire ${wxValue(w.temp,'°C')} · sensación ${wxValue(w.feels,'°C')} · lluvia ${wxValue(w.rainProb,'%')}</small></div>`;
}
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
  windBadge();
  S.tCursor = at(d) - S.start;
  const p = R.pointAt(S.track.points, d);
  const txt = cursorInfoHtml(d);
  document.getElementById('pinfo').innerHTML = txt;
  const pfi = document.getElementById('pfull-info'); if (pfi) pfi.innerHTML = cursorInfoHtml(d, true);
  renderProfile();
  if (map) {
    if (!cursorMarker) cursorMarker = L.circleMarker([p.lat, p.lon], { radius: 8, color: '#fff', weight: 3, fillColor: css('--link') || '#00E5FF', fillOpacity: 1 }).addTo(mapLayer);
    else cursorMarker.setLatLng([p.lat, p.lon]);
  }
  if (!chartCursorUpdate()) renderCharts();
  if (S.enruta) erSchedule();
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
  const title = v.name || v.kind || 'Punto de agua', stop = saved?.stop ?? (kind === 'water' ? 0 : (S.pace.stopMin || 10));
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
  stop=Math.max(0,Math.min(120,Math.round(stop)));
  if (water && !stop) stop=Math.max(1,S.pace.refillMin || 5);
  const changed=(!prev ? stop>0 || water : prev.stop!==stop || prev.water!==water);
  if (changed && S.feeding && !keepOwn()) return false;
  const name=v.name || v.kind || 'Punto de agua';
  const w={...(prev||{}),d:v.d,type:'oficial',name,stop,water,food:prev?.food||'no',
    poi:{key:poiKey(kind,id),id:String(id),category:kind,kind:v.kind,lat:v.lat,lon:v.lon,off:v.off,hours:v.hours||'',unsure:!!v.unsure}};
  if (prev) Object.assign(prev,w); else S.wps.push(w);
  if (changed && S.feeding) fuel().tomas=null;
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
function savedPoiRows(kind) {
  const rows=S.wps.filter(w=>w.poi?.category===kind);
  return rows.length ? `<ul class="mini-list poi-saved">${rows.map(w=>`<li><div><b>${esc(w.name)}</b><small>km <span class="num">${km(w.d)}</span> · <span class="num">${hm(at(w.d))}</span> · ${w.stop||0} min${w.water ? (drySourceAt(w.d)?' · recarga no disponible':' · recarga prevista') : ''}</small><small class="poi-added">Añadido a la ruta</small></div><div class="poi-row-actions"><button class="btn small" data-act="poi-edit" data-kind="${kind}" data-id="${esc(w.poi.id)}">Editar</button><button class="btn small ghost" data-act="del-wp" data-i="${S.wps.indexOf(w)}">Quitar</button></div></li>`).join('')}</ul>` : '';
}

/** «Puntos de agua» dentro de Bidones y agua: estado de la búsqueda, y cada fuente con «Rellenar aquí» (o «Quitar relleno» si ya hay uno). */
// Bidones y fuentes comparten una vista. El mapa sólo lee los cálculos del plan.
let WATER_UI=null, WATER_VIEW={route:null,key:null,view:'risk',camera:null,full:false};
function closeWaterMap(reset=false){
  if(WATER_UI){
    const c=WATER_UI.controller?.map;
    if(c&&c._loaded)WATER_VIEW.camera={center:c.getCenter(),zoom:c.getZoom()};
    WATER_UI.controller?.destroy(); WATER_UI=null;
  }
  if(reset){WATER_VIEW={route:null,key:null,view:'risk',camera:null,full:false};}
}
function waterWorkspaceData(){
  return withPlan(()=>{
    const P=S.track.points, active=S.feeding, checks=sourceChecks(), localTowns=towns();
    const assessment=active?waterAssessment():null, climateProfile=assessment?.integrated?waterProfileNow():null;
    const coverage=active?waterMapCoverage({...waterInputs(),points:P,times:S.tl.t,assessment,climateProfile}):null;
    const planned=active?refillsNow():[], st=active?stationRefills():[], picks=active?picksNow():[];
    const rowsById=new Map(fountains().map(f=>[String(f.id),f]));
    for(const w of S.wps.filter(w=>w.poi?.category==='water')){
      const f=poiData('water',w.poi.id);
      if(f)rowsById.set(String(f.id),f);
    }
    const rows=[...rowsById.values()].filter(f=>Number.isFinite(f.d)&&f.d>=0&&f.d<=S.track.distance).map(f=>{
      const check=R.waterVerification(checks[f.id]), matched=planned.findIndex(r=>Math.abs(r.d-f.d)<50);
      const station=st.some(r=>Math.abs(r.d-f.d)<50)||picks.some(r=>Math.abs(r.d-f.d)<50);
      return waterMapSource(P,{key:'source:'+String(f.id),id:String(f.id),kind:f.kind,name:f.name||f.kind||'Fuente',
        d:f.d,lat:f.lat,lon:f.lon,check,unsure:f.unsure,dry:drySourceAt(f.d),verified:waterPointInfo(f.d).confirmed,
        avoid:avoided(f.d),planned:matched>=0||station,refIndex:matched,station,source:true});
    });
    // Los rellenos manuales, puestos oficiales y recambios también aparecen en su km.
    for(const [kind,list] of [['refill',planned],['station',st],['pickup',picks]]){
      for(const [i,p] of list.entries()){
        if(!Number.isFinite(p.d)||p.d<0||p.d>S.track.distance||rows.some(r=>r.planned&&Math.abs(r.d-p.d)<50))continue;
        const info=waterPointInfo(p.d);
        rows.push(waterMapSource(P,{key:kind+':'+Math.round(p.d)+':'+i,name:p.name||p.font||(kind==='pickup'?'Recogida de bidón':'Relleno previsto'),
          kind:kind==='pickup'?'Recogida de bidón':kind==='station'?'Avituallamiento':'Relleno previsto',d:p.d,
          dry:info.unavailable,verified:info.confirmed,planned:true,refIndex:kind==='refill'?i:-1,station:kind!=='refill'}));
      }
    }
    rows.sort((a,b)=>a.d-b.d||a.key.localeCompare(b.key));
    for(const [i,r] of rows.entries()){
      r.number=i+1;r.late=coverage?.cut!=null&&r.d>=coverage.cut-0.01;
      r.time=S.start+R.timeAt(P,S.tl.t,r.d);
      r.place=localTowns.filter(t=>Math.abs(t.d-r.d)<=1000).sort((a,b)=>Math.abs(a.d-r.d)-Math.abs(b.d-r.d))[0]?.name||'';
    }
    const F=fuel(), starts=F.bottles.filter(b=>!b.pick), ml=starts.reduce((n,b)=>n+b.ml,0), rate=active?mlPerHour():null;
    const same=starts.length&&starts.every(b=>b.ml===starts[0].ml);
    return {P,rows,coverage,active,rate,ml,load:starts.length?(same?starts.length+' × '+starts[0].ml+' ml':nf1.format(ml/1000)+' L'):'0 bidones',
      count:starts.length,aut:rate?durShort(initialAutonomyMs(ml,rate,climateProfile)):'—',need:rate?nf1.format(Math.max(rate*S.tl.total/3600000,climateProfile?.need||0)/1000)+' L':'—',climate:!!climateProfile};
  });
}
function waterRowStatus(r){
  return r.dry?'Sin agua':(!r.planned&&r.avoid)?'No usar':r.planned?(r.verified?'Añadido · registrado':'Añadido · provisional'):r.late?'Después del déficit':r.verified?'Con agua (registro)':r.check?.status==='expired'?'Registro antiguo':'Sin verificar';
}
function waterWorkspace(el,settings){
  const m=waterWorkspaceData(),c=m.coverage,rows=m.rows;
  if(WATER_VIEW.route!==S.id)WATER_VIEW={route:S.id,key:null,view:'risk',camera:null,full:false};
  const row=rows.find(r=>r.key===WATER_VIEW.key)||rows.filter(r=>!r.dry&&!r.avoid&&!r.late&&r.verified).at(-1)||rows.filter(r=>!r.dry&&!r.avoid&&!r.late).at(-1)||rows[0];
  WATER_VIEW.key=row?.key||null;
  const level=!c||c.state==='pending'?'warn':c.state==='deficit'?'bad':'';
  const notice=!c?'Plan de agua sin calcular':c.over?'Capacidad insuficiente en la bici':c.cut!=null?(c.state==='pending'?'Sin confirmar: falta agua desde el km ':'Falta agua desde el km ')+km(c.cut):'Cobertura de agua calculada';
  const desc=!c?'Puedes consultar la ubicación de las fuentes igualmente.':c.over?'Revisa los bidones que salen contigo.':c.cut!=null?'Paso · '+logisticsLabel()+' '+hm(S.start+c.ms)+' · '+(c.state==='pending'?'El plan depende de suministros sin verificar.':'Revisa alternativas antes de ese punto.'):'Revisa los rellenos y deja margen para cambios de tiempo o disponibilidad.';
  const metric=(label,value,editor='')=>{
    const field=`<small>${label}${editor?ic('chevronright'):''}</small><b>${esc(value)}</b>`;
    return editor?`<div class="wm-shortcut"><button type="button" data-wm="${editor}">${field}</button></div>`:`<div>${field}</div>`;
  };
  const op=m.active?metric('Salgo con',m.load,'basic')+metric('Sin rellenar',c?.over?'—':m.aut)+metric('Rellenos previstos',String(rows.filter(r=>r.planned).length),'refills')+metric('Total previsto',m.need):metric('Plan de agua','Pendiente')+metric('Fuentes',String(rows.length))+metric('Ruta',km(S.track.distance)+' km')+metric('Duración',durShort(planTotal()));
  const status='<div class="wm-alert '+level+'" role="status">'+ic(level?'warn':'check')+'<div><strong>'+esc(notice)+'</strong><p>'+esc(desc)+'</p></div>'+(c&&c.cut!=null?'<button type="button" class="btn small" data-wm="risk">Ver km '+km(c.cut)+'</button>':'')+'</div>';
  const legend='<div class="wm-legend"><span><i></i>Track</span>'+(c?.cut!=null?'<span class="wm-gap '+(c.state==='pending'?'pending':'')+'"><i></i>'+(c.state==='pending'?'Sin agua confirmada':'Sin agua prevista')+'</span>':'')+'<span class="wm-off"><i></i>En línea recta</span></div>';
  const list=rows.map(r=>'<button type="button" data-wm-source="'+esc(r.key)+'" aria-pressed="'+(r.key===WATER_VIEW.key)+'"><span class="wm-pin '+(r.dry?'dry':r.planned?(r.verified?'used':'pending'):r.late?'late':'')+(r.key===WATER_VIEW.key?' chosen':'')+'">'+r.number+'</span><span><b>'+esc(r.name)+'</b><small>'+esc([r.place,r.off<=5?'Sobre el track':int(r.off)+' m en línea recta'].filter(Boolean).join(' · '))+'</small></span><span class="wm-distance"><b>km '+km(r.d)+'</b><small>'+esc(waterRowStatus(r))+'</small></span></button>').join('');
  const percent=d=>Math.max(0,Math.min(100,d/S.track.distance*100)).toFixed(3);
  const profile=c?'<section class="wm-route"><h3>Agua a lo largo de la ruta</h3><div class="wm-prof">'+(S.track.hasEle?plannerPlot(S.track):'')+c.gaps.map(([a,b])=>'<i class="wm-dry '+(c.state==='pending'?'pending':'')+'" style="left:'+percent(a)+'%;width:'+(Number(percent(b))-Number(percent(a))).toFixed(3)+'%"></i>').join('')+rows.filter(r=>r.planned).map(r=>'<i class="wm-dot '+(r.verified?'used':'')+'" style="left:'+percent(r.d)+'%"></i>').join('')+'</div><div class="wm-axis"><span>Salida</span><span>Meta · '+km(S.track.distance)+' km</span></div></section>':'';
  const panel=(key,title,content)=>'<details class="wm-settings wm-settings-'+key+'" data-sec="wm-settings-'+key+'" '+(isOpen('wm-settings-'+key)?'open':'')+'><summary>'+title+'</summary><div>'+content+'</div></details>';
  const plan=m.active?'<details class="wm-settings wm-plan" data-sec="wm-plan" '+(isOpen('wm-plan')?'open':'')+'><summary>'+ic('check')+'<b>Plan de agua calculado</b><span>Ver plan</span></summary><div>'+settings.analysis+'</div></details>':'';
  el.innerHTML='<section id="sec-avit" class="pv-sheet wm-page"><div class="pv-priority">'+plan+'<div class="wm-metrics">'+op+'</div></div>'+
    (m.active?waterMainControls(m,settings.salts):'')+status+
    '<div class="wm-controls">'+(m.active?panel('basic','Mis bidones',settings.basic):'<button class="btn go block" data-act="feed-on" data-to="f-bidones">Activar plan de agua</button>')+'</div>'+
    '<div class="wm-layout"><section class="wm-map-card"><div class="wm-head"><h3>Fuentes en el recorrido</h3><div class="wm-tools"><button type="button" class="btn small" data-wm="full">Ruta completa</button><button type="button" class="btn small" data-wm="expand" aria-label="Ampliar mapa">'+ic('expand')+'</button></div></div><div class="wm-map" aria-label="Mapa de fuentes y cobertura de agua"></div><p class="wm-tile-error" hidden>Mapa base no disponible. El track y los puntos guardados siguen visibles; comprueba el acceso cuando tengas conexión.</p>'+legend+'</section>'+
    '<section class="wm-sources"><div class="wm-head"><h3>Fuentes y rellenos</h3><button type="button" class="btn small" data-act="fuentes-reload" '+(S.fLoading?'disabled':'')+'>'+(S.fLoading?'Buscando…':S.fountains?'Actualizar':'Buscar')+'</button></div><div class="wm-list">'+(list||'<p class="wm-empty">'+(S.fLoading?'Buscando fuentes…':S.fErr?'No se han podido consultar las fuentes. Reintenta.':'No hay fuentes guardadas cerca del track.')+'</p>')+'</div><div class="wm-detail" aria-live="polite"></div><p class="wm-source-note">'+(S.fountains?rows.length+' puntos · OpenStreetMap y paradas del plan. ':'')+'Comprueba el acceso, la disponibilidad y la potabilidad. Los desvíos no se incluyen en el cálculo.</p></section></div>'+(profile?'<div class="wm-controls">'+panel('profile','Perfil de autonomía',profile)+'</div>':'')+
    '<div class="wm-controls">'+(m.active?panel('refills','Editar rellenos por km',settings.refills):'')+'</div></section>';
  const root=el.querySelector('.wm-page'),layout=root.querySelector('.wm-layout'),detail=root.querySelector('.wm-detail'),mapEl=root.querySelector('.wm-map');
  let chosen=row, controller=null;
  const showDetail=()=>{
    if(!chosen){detail.innerHTML='<p class="wm-empty">Selecciona una fuente cuando haya resultados. Puedes añadir una parada manual desde Paradas.</p>';return;}
    const r=chosen;
    const coord=r.off<=5?'Sobre el track.':int(r.off)+' m en línea recta desde el track. Desvío real por camino sin verificar.';
    const add=!m.active?'':r.refIndex>=0?'<button type="button" class="btn block" data-act="refill-del" data-i="'+r.refIndex+'">Quitar relleno</button>':r.station?'<button type="button" class="btn block" data-act="goto" data-to="f-paradas">Editar parada o recogida</button>':r.dry||r.avoid?'<p class="hint">'+(r.dry?'Punto marcado sin agua.':'Has marcado esta fuente como «No usar».')+'</p>':r.source&&r.d>0&&r.d<S.track.distance?'<button type="button" class="btn go block" data-act="refill-add" data-d="'+r.d+'" data-name="'+esc(r.name)+'">'+'Añadir relleno</button>':'';
    const checks=r.source?'<details class="setup-details"><summary>Opciones de la fuente</summary><div class="row"><button class="btn small" data-act="source-check" data-id="'+esc(r.id)+'" data-v="working">Con agua hoy</button><button class="btn small" data-act="source-check" data-id="'+esc(r.id)+'" data-v="dry">Sin agua</button><button class="btn small" data-act="source-check" data-id="'+esc(r.id)+'" data-v="unknown">Sin comprobar</button></div><div class="row"><button class="linkbtn" data-act="poi-edit" data-kind="water" data-id="'+esc(r.id)+'">'+(savedPoi('water',r.id)?'Editar en ruta':'Guardar como punto')+'</button>'+(r.planned?'':'<button class="linkbtn" data-act="fuente-avoid" data-d="'+r.d+'">'+(r.avoid?'Volver a usar':'No usar')+'</button>')+'</div></details>':'';
    detail.innerHTML='<div class="wm-head" style="padding:0;border:0;min-height:0"><h3>'+esc(r.name)+'</h3><button type="button" class="btn small" data-wm="focus">Ver acceso</button></div><p><b>km '+km(r.d)+'</b> · '+hm(r.time)+(r.place?' · '+esc(r.place):'')+'</p><p>'+esc(coord)+'</p><p class="wm-state">'+esc(waterRowStatus(r))+(r.check?.at?' · '+new Date(r.check.at).toLocaleDateString('es-ES'):'')+(r.unsure?' · Acceso o disponibilidad inciertos':'')+'</p>'+(r.late&&!r.planned?'<p class="hint">El cálculo indica que hace falta agua antes de este punto.</p>':'')+add+checks;
  };
  function choose(key,zoom){
    const r=rows.find(x=>x.key===key);if(!r)return;
    chosen=r;WATER_VIEW.key=r.key;
    for(const b of root.querySelectorAll('[data-wm-source]')){const on=b.dataset.wmSource===key;b.setAttribute('aria-pressed',String(on));b.querySelector('.wm-pin')?.classList.toggle('chosen',on);if(on){const list=b.parentElement;list.scrollTop=Math.max(0,b.offsetTop-list.offsetTop-list.clientHeight/2);}}
    showDetail();controller?.select(r);
    if(zoom){WATER_VIEW.view='focus';controller?.focus(r);if(innerWidth<=720&&!WATER_VIEW.full)detail.scrollIntoView({block:'nearest'});}
  }
  function full(v){
    WATER_VIEW.full=v;layout.classList.toggle('wm-full',v);
    const b=root.querySelector('[data-wm="expand"]');b.setAttribute('aria-label',v?'Cerrar mapa ampliado':'Ampliar mapa');b.innerHTML=v?'Cerrar':ic('expand');
    controller?.resize();
  }
  if(typeof L!=='undefined'){
    controller=createWaterMap(L,mapEl,{points:m.P,rows,coverage:c,onSelect:choose,onTileError:()=>{root.querySelector('.wm-tile-error').hidden=false;}});
    controller.select(chosen);
    if(WATER_VIEW.camera){controller.map.setView(WATER_VIEW.camera.center,WATER_VIEW.camera.zoom,{animate:false});}
    else if(WATER_VIEW.view==='focus'&&chosen)controller.focus(chosen);
    else if(WATER_VIEW.view==='risk')controller.risk();
  }else root.querySelector('.wm-tile-error').hidden=false;
  WATER_UI={controller,collapse:()=>full(false)};
  if(!WATER_VIEW.full&&WATER_VIEW.view==='risk'&&WATER_VIEW.cut!==(c?.cut??null))controller?.risk();
  WATER_VIEW.cut=c?.cut??null;
  full(WATER_VIEW.full);showDetail();
  root.addEventListener('toggle',e=>{
    if(e.target.matches('.wm-settings')&&e.target.open){
      if(e.target.classList.contains('wm-plan'))e.target.querySelector('summary span').textContent='Ocultar';
      for(const other of root.querySelectorAll('.wm-settings[open]'))if(other!==e.target)other.open=false;
    }
    if(e.target.matches('.wm-plan:not([open])'))e.target.querySelector('summary span').textContent='Ver plan';
  },true);
  root.addEventListener('click',e=>{
    const b=e.target.closest('[data-wm],[data-wm-source]');if(!b)return;
    if(b.dataset.wmSource){choose(b.dataset.wmSource,true);return;}
    const act=b.dataset.wm;
    if(act==='basic'||act==='refills'){
      const section=root.querySelector('.wm-settings-'+act);
      if(section){
        section.open=true;
        section.querySelector('summary').focus({preventScroll:true});
        requestAnimationFrame(()=>section.scrollIntoView({block:'start'}));
      }
      return;
    }
    if(act==='expand')full(!WATER_VIEW.full);
    if(act==='risk'){WATER_VIEW.view='risk';controller?.risk();mapEl.focus({preventScroll:true});mapEl.scrollIntoView({block:'nearest'});}
    if(act==='full'){WATER_VIEW.view='all';controller?.full();}
    if(act==='focus'&&chosen){WATER_VIEW.view='focus';controller?.focus(chosen);mapEl.scrollIntoView({block:'nearest'});}
  });
}

function fountainsPickerHtml() {
  const list = S.fountains ? fountains() : [];
  const when = S.fountains ? new Date(S.fountains.at).toLocaleDateString('es-ES') : '';
  const rf = refillsNow();
  const saved = S.wps.filter(w=>w.poi?.category==='water').length;
  const sum = (saved ? saved+' guardado'+(saved===1?'':'s')+' · ' : '') + (S.fountains ? (list.length ? `${list.length} fuente${list.length > 1 ? 's' : ''}` : 'ninguna') : S.fLoading ? 'buscando…' : 'sin buscar');
  const row = (f) => {
    const k = rf.findIndex((r) => Math.abs(r.d - f.d) <= 300), isAv = avoided(f.d);
    const add = `<button class="btn small" data-act="poi-edit" data-kind="water" data-id="${esc(f.id)}">${savedPoi('water',f.id)?'Editar':'+ Añadir a ruta'}</button>`;
    const act = isAv || f.check.status==='dry' ? '' : k >= 0 ? `<button class="btn small" data-act="refill-del" data-i="${k}">Quitar relleno</button>` : `<button class="btn small" data-act="refill-add" data-d="${f.d}">Rellenar aquí</button>`;
    return `<li class="tappable${isAv ? ' avoided' : ''}${k >= 0 ? ' used' : ''}"><button class="sv-item" data-act="fuente-go" data-d="${f.d}"><b>km ${km(f.d)} · ${esc(f.name || f.kind)}</b><small class="muted">${hm(at(f.d))} · ${f.off < 30 ? 'en la ruta' : `a ${int(f.off)} m de la ruta`}${f.name ? ` · ${f.kind.toLowerCase()}` : ''}${f.check.status==='dry'?' · Sin agua':f.check.status==='working'?' · Disponibilidad registrada':' · Sin comprobar'}</small></button>${add}${act}<button type="button" class="chipbtn fav" data-act="fuente-avoid" data-d="${f.d}" aria-pressed="${isAv}">${isAv ? 'Usarla' : 'No usar'}</button><details class="source-check"><summary>Estado de la fuente (opcional)</summary><small class="muted">${f.check.at ? (f.check.status==='dry'?'Sin agua':f.check.status==='expired'?'Comprobación antigua':'Operativa según tu registro')+' · '+new Date(f.check.at).toLocaleDateString('es-ES') : 'Sin comprobar'} · no acredita potabilidad</small><div class="row"><button class="btn small" data-act="source-check" data-id="${f.id}" data-v="working">Operativa hoy</button><button class="btn small" data-act="source-check" data-id="${f.id}" data-v="dry">Sin agua</button><button class="linkbtn" data-act="source-check" data-id="${f.id}" data-v="unknown">Borrar estado</button></div></details></li>`;
  };
  return `<details class="card2 sub fsub" data-sec="f-agua" ${isOpen('f-agua', false) ? 'open' : ''}><summary class="subhead"><h3>Puntos de agua<span data-info-anchor="fuentes-osm"></span><small class="fsum">${sum}</small></h3>${detailTab}</summary><div class="cbody">
    ${savedPoiRows('water')}
    ${S.wps.filter(w=>w.poi?.category==='water').map(w=>{const check=R.waterVerification(sourceChecks()[w.poi.id]);return `<details class="source-check"><summary>Estado de ${esc(w.name)} (opcional)</summary><small class="muted">${esc(w.name)} · ${check.status==='dry'?'Sin agua':check.status==='working'?'Operativa según tu registro':'Sin confirmar'} · no acredita potabilidad</small><div class="row"><button class="btn small" data-act="source-check" data-id="${esc(w.poi.id)}" data-v="working">Operativa hoy</button><button class="btn small" data-act="source-check" data-id="${esc(w.poi.id)}" data-v="dry">Sin agua</button><button class="linkbtn" data-act="source-check" data-id="${esc(w.poi.id)}" data-v="unknown">Borrar estado</button></div></details>`;}).join('')}
    ${S.fLoading ? '<p class="hint">Buscando fuentes de agua en OpenStreetMap… (puede tardar unos segundos por cada 30 km)</p>' : ''}
    ${S.fErr ? `<p class="warn">${esc(S.fErr)}</p><button class="linkbtn" data-act="fuentes-reload">Volver a buscar</button>` : ''}
    ${S.fountains ? `<p>${list.length ? `<b>${list.length}</b> fuente${list.length > 1 ? 's' : ''}` : 'Ninguna fuente'} a menos de 500 m de la ruta <span class="muted">(OpenStreetMap, ${when})</span>. <button class="linkbtn" data-act="fuentes-reload">Buscar las más recientes</button></p>
      ${list.length ? `<ul class="mini-list fuentes" id="fpick">${list.filter(f=>!savedPoi('water',f.id)).map(row).join('')}</ul>
      <p class="hint info" data-info="fuentes-osm">Son las que alguien ha marcado como agua potable en OpenStreetMap: puede faltar alguna o estar cerrada. Las ves en el mapa y el perfil con la capa «Fuentes».</p>` : ''}`
      : (!S.fLoading && !S.fErr ? '<p class="hint">Aún no se han buscado.</p>' : '')}
    </div></details>`;
}

function servicesPickerHtml() {
  const all = services(), q = S.svQ.trim().toLowerCase(), rf = refillsNow();
  const kinds = Object.keys(R.SERVICE_KINDS).filter((k) => all.some((v) => v.kind === k));
  const list = all.filter((v) => S.svKind === 'todos' || v.kind === S.svKind);
  const saved = S.wps.filter(w=>w.poi?.category==='service').length;
  const sum = (saved?saved+' guardado'+(saved===1?'':'s')+' · ':'') + (S.services ? (all.length ? `${all.length} cerca` : 'ninguno') : S.svLoading ? 'buscando…' : 'sin buscar');
  const row = (v) => {
    const k = rf.findIndex(r=>Math.abs(r.d-v.d)<=300);
    const act = `<button class="btn small" data-act="poi-edit" data-kind="service" data-id="${esc(v.id)}">${savedPoi('service',v.id)?'Editar':'+ Añadir'}</button>`;
    const hide = q && !`${v.name} ${R.SERVICE_KINDS[v.kind]}`.toLowerCase().includes(q) ? ' hidden' : '';
    return `<li class="tappable${k >= 0 ? ' used' : ''}"${hide}><button class="sv-item" data-act="fuente-go" data-d="${v.d}"><b>km ${km(v.d)} · ${esc(v.name)}</b><small class="muted">${hm(at(v.d))} · ${v.off < 30 ? 'en la ruta' : `a ${int(v.off)} m de la ruta`} · ${R.SERVICE_KINDS[v.kind].toLowerCase()}${v.hours ? ` · ${esc(v.hours)}` : ''}</small></button>${act}</li>`;
  };
  return `<details class="card2 sub fsub" data-sec="f-serv" ${isOpen('f-serv', false) ? 'open' : ''}><summary class="subhead"><h3>Servicios<span data-info-anchor="servicios-offline"></span><small class="fsum">${sum}</small></h3>${detailTab}</summary><div class="cbody">
    <p id="svstatus" class="hint">${S.svLoading && S.svProg ? `<em>${esc(S.svProg)}</em>` : ''}</p>
    ${S.svErr ? `<p class="warn">${esc(S.svErr)}</p>${S.services?'':'<button class="btn" data-act="serv-reload">Volver a buscar</button>'}` : ''}
    ${!S.services||!all.length?savedPoiRows('service'):''}
    ${S.services ? `<p>${all.length ? `<b>${all.length}</b> sitio${all.length > 1 ? 's' : ''}` : 'Ningún sitio'} a menos de 400 m de la ruta <span class="muted">(OpenStreetMap, ${new Date(S.services.at).toLocaleDateString('es-ES')})</span>. <button class="linkbtn" data-act="serv-reload">Buscar de nuevo</button></p>
      <p class="hint info" data-info="servicios-offline">Se guardan en este móvil: sirven sin conexión. Con la capa «Servicios» los ves en el mapa.</p>
      <div class="info-line"><input id="servq" class="svsearch" type="search" placeholder="Buscar por nombre" value="${esc(S.svQ)}" autocomplete="off"><span data-info-anchor="servicios-bar"></span></div>
      ${all.length ? `<div class="seg tabs3 svkinds">${[['todos', `Todos (${all.length})`], ...kinds.map((k) => [k, `${R.SERVICE_KINDS[k]} (${all.filter((v) => v.kind === k).length})`])].map(([k, l]) => `<button type="button" data-act="serv-kind" data-k="${k}" class="${S.svKind === k ? 'on' : ''}">${l}</button>`).join('')}</div>
      ${savedPoiRows('service')}
      <ul class="mini-list fuentes" id="spick">${list.filter(v=>!savedPoi('service',v.id)).map(row).join('')}</ul>
      <p class="hint info" data-info="servicios-bar">Añade cualquier servicio como punto de ruta. Puedes prever una recarga sin confirmar su estado. Comprueba disponibilidad y potabilidad antes de salir.</p>` : ''}`
      : (!S.svLoading && !S.svErr ? '<button class="btn block" data-act="serv-reload">Buscar servicios cerca de la ruta</button>' : '')}
    </div></details>`;
}

/** Minigráfico del perfil de una subida: una columna por tramo, coloreada por su pendiente. */
function climbMini(c) {
  const P = S.track.points, W = 176, H = 46, n = Math.max(10, Math.min(36, Math.round(c.length / 150))), len = c.end - c.start;
  const es = Array.from({ length: n + 1 }, (_, i) => R.pointAt(P, c.start + (len * i) / n).es);
  const lo = Math.min(...es), hi = Math.max(...es), x = (i) => (i / n) * W, y = (e) => H - 3 - ((e - lo) / (hi - lo || 1)) * (H - 12);
  let cols = '';
  for (let i = 0; i < n; i++) {
    const g = (es[i + 1] - es[i]) / (len / n);
    cols += `<polygon points="${x(i).toFixed(1)},${H} ${x(i).toFixed(1)},${y(es[i]).toFixed(1)} ${x(i + 1).toFixed(1)},${y(es[i + 1]).toFixed(1)} ${x(i + 1).toFixed(1)},${H}" fill="${R.gradeColor(g)}" shape-rendering="crispEdges"/>`;
  }
  const line = es.map((e, i) => `${x(i).toFixed(1)},${y(e).toFixed(1)}`).join(' ');
  return `<svg class="cmini" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${cols}<polyline points="${line}" fill="none" stroke="var(--text)" stroke-width="1.6" stroke-linejoin="round" opacity=".85"/><line x1="${W - 2}" x2="${W - 2}" y1="${(y(es[n]) - 6).toFixed(1)}" y2="${(y(es[n]) + 6).toFixed(1)}" stroke="var(--link)" stroke-width="2.6" stroke-linecap="round"/></svg>`;
}
const KIND_TXT = { cara: 'de cara', lateral: 'lateral', favor: 'a favor', poco: 'poco viento' };
const CLIMB_HOW = `Se buscan en dos escalas. <b>Puertos</b>: sobre el perfil suavizado, de un punto bajo a una cima, aunque por el camino haya bajaditas (hasta 35 m o el 30 % de lo subido, como mucho 80 m); así una subida larga que va «a escalones» cuenta entera. <b>Repechos</b>: las subidas cortas que quedan fuera de los puertos.
      El inicio y el final son los que dan más peso a la subida (desnivel × pendiente): un llano largo delante o detrás queda fuera.
      Cuentan desde 40 m al 2,5 %, los repechos pequeños desde 20 m al 3 % (en «Todas») y los puertos tendidos desde 150 m al 2 % o 200 m al 1,5 %.
      La categoría sale de longitud × pendiente media, como en Strava: 4ª desde 8.000 (p. ej. 2 km al 4 %), 3ª desde 16.000, 2ª desde 32.000, 1ª desde 64.000 y especial desde 80.000.`;
function renderClimbs() {
  const el = document.getElementById('climbs');
  const head = (n, total = n) => `<summary class="subhead"><h3>Subidas<small class="fsum">${n !== total ? `${n} de ${total}` : n} ${total === 1 ? 'subida' : 'subidas'}</small></h3>${detailTab}</summary>`;
  if (!S.climbs.length) { el.innerHTML = `${head(0)}<div class="subbody"><p class="hint">Sin subidas: nada que suba 20 m o más al 3 % o más.</p></div>`; return; }
  const list = shown();
  const n = (w) => R.climbFilter(S.climbs, w).length;
  if (S.climbSel === null || S.climbSel === undefined || !S.climbs[S.climbSel] || !list.includes(S.climbs[S.climbSel])) {
    const h = list.reduce((b, c) => (!b || c.gain > b.gain ? c : b), null);
    S.climbSel = h ? S.climbs.indexOf(h) : null;
  }
  el.innerHTML = `${head(list.length, S.climbs.length)}<div class="subbody">
    <div class="seg tabs3">${[['todas', 'Todas'], ['medianas', 'Medianas y grandes'], ['grandes', 'Solo grandes']].map(([k, l]) => `<button data-climbview="${k}" class="${S.climbView === k ? 'on' : ''}">${l} (${n(k)})</button>`).join('')}</div>
    <details class="more"><summary>Cómo se calculan</summary><p class="hint">${CLIMB_HOW}</p></details>
    ${list.length ? `<div class="climbs-row">${list.map((c) => {
      const w = wxAt(c.end), i = S.climbs.indexOf(c);
      const k = catOf(c), what = c.kind === 'puerto' || c.gain >= 100 ? 'Puerto' : 'Repecho';
      const wind = w && w.wind != null && w.rel ? `<span class="cw"><i style="background:${pal()[w.rel.kind]}"></i>${int(w.wind)} km/h ${KIND_TXT[w.rel.kind] || ''}${w.temp != null ? ` · ${int(w.temp)} °C` : ''}</span>` : '';
      return `<button class="climb${i === S.climbSel ? ' sel' : ''}" data-act="climb-go" data-i="${i}" data-d="${c.start}">
        <span class="ctop"><span class="n" style="background:${catColor(c)};color:${catInk(c)}">${climbNo(c)}</span><span class="cttl">${climbName(c) ? `<b class="cname">${esc(climbName(c))}</b>` : ''}<b>km ${km(c.start)}</b></span><span class="ccat">${k ? (k === 'HC' ? 'HC' : `${k}ª`) : what}</span></span>
        ${climbMini(c)}
        <span class="cnums"><b>${km(c.length)} km</b><b>${pct(c.avg)}</b><b>${int(c.gain)} m</b></span>
        <small>${hm(at(c.start))} → ${hm(at(c.end))} · cima a ${int(c.top)} m</small>${wind}</button>`;
    }).join('')}</div>${climbCard()}` : '<p class="hint">Ninguna con este filtro.</p>'}</div>`;
}
/** Ficha de la subida elegida: datos, tramos más duros y perfil kilómetro a kilómetro con su pendiente. */
function climbCard(sel = S.climbSel, bare = false) {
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
const fluidSweat = () => { const v = store.get(K_SWEAT_ML, 'normal'); return Object.hasOwn(WATER_SWEAT,v) ? v : 'normal'; };
const sweatKind = () => { const v = store.get(K_SWEAT, 'normal'); return v === 'low' || v === 'high' ? v : 'normal'; };
const K_HOUR = 'tv-horatipo';
/** Mi hora tipo (global, en este dispositivo, como la despensa): lo que tomas cada hora. Que se use o no, se guarda en cada ruta (`F.hourOn`). */
const hourPat = () => { const h = store.get(K_HOUR, null) || {}; return { every: 60, terrain: !!h.terrain, slots: Array.isArray(h.slots) ? h.slots.filter((x) => x && Array.isArray(x.items)).map((x) => ({ min: Math.max(0, Math.min(59, Math.round(+x.min) || 0)), items: x.items.filter((i) => i && typeof i.id === 'string').map((i) => ({ id: i.id, n: Math.max(1, Math.min(6, Math.round(+i.n) || 1)) })) })) : [] }; };
const saveHour = (fn) => { const h = hourPat(); fn(h); store.set(K_HOUR, { slots: h.slots, terrain: h.terrain }); };
const FUEL_DEF = () => ({ v: 3, naAuto: true, bottlesMode: 'smart', bottleSize: null, avoid: [], bottles: [{ ml: 600, hc: 36, na: 360, auto: true }, { ml: 600, hc: 36, na: 360, auto: true }], refillWith: 'agua', refillPowder: false, mlh: null, holders: 2, naTarget: null, refills: [], onlyStock: false, stock: {}, tomas: null });
/** Despensa (global, en este dispositivo): alimentos por defecto con tus cambios y los que añadas, y cuáles usas. */
function pantry() {
  const saved = store.get(K_PANTRY, null) || {};
  const edits = saved.edits || {}, own = saved.own || [];
  const list = [...R.FOODS_DEFAULT.map((f) => ({ ...f, ...(edits[f.id] || {}) })), ...own];
  const on = saved.on || { gel: true, gelcaf: true, barrita: true, platano: true, gomi: true, sales: true };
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
const bottleText = (g) => `bidón de ${g.ml} ml · ${g.hc ? `${int(g.hc)} g de hidratos` : 'agua'}${g.na ? ` · ${int(g.na)} mg de sodio` : ''}`;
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
  return fingerprint([S.id,S.start,S.reversed,S.range,paceStamp(),S.sources,S.exp?.engine?['engine',S.exp.engine]:S.exp?.reference,S.priority,S.outing,S.wps,S.cutoffs,S.arrivalGoal,S.track?.distance]);
}
function pacingRevisionCurrent(){
  return !!(S.strategyRevision?.pacingStamp&&S.strategyRevision.pacingStamp===pacingInputStamp())||strategyRevisionCurrent();
}
function strategyStamp(){
  // Identity of the reviewed inputs and resulting schedule; no personal data
  // is sent to any external service, and the hash is not a security token.
  const f=S.fuel?{...S.fuel}:null;if(f)delete f.waterAck;
  return fingerprint([S.id,S.start,S.reversed,S.range,S.pace,S.sources,S.exp?.engine||S.exp?.reference,S.priority,S.outing,S.wps,f,S.gph,S.every,S.feedMode,S.feeding,S.exp?.engine?exportSettings({...S.exp,reference:S.exp.engine}):S.exp,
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
    if(f.strategy?.auto){const {enabled,mode,auto,live,drinkPortion,drinkDisplay,budget,reserve}=f.strategy;f.strategy={enabled,mode,auto,live,drinkPortion,drinkDisplay,budget,reserve};}}
  return fingerprint([S.id,S.start,S.reversed,S.range,paceStamp(),S.sources,S.exp?.engine?['engine',S.exp.engine]:S.exp?.reference,S.wps,f,carbChoice(),S.every,S.feedMode,S.feeding,S.exp.tomas,S.cutoffs,S.arrivalGoal]);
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
function strategyEvaluate(start,engine,preview=false,pace=S.pace){
  const original=S, caches=[WMEMO,BKEY,BWHY,TMEMO,precisionMemo];
  try{
    // Private copy of mutable route settings. The track/forecast are read-only.
    const feeding=original.view!=='sencilla'||original.feeding||officialOnly();
    S={...original,start,pace,evaluating:true,fuel:planCopy(original.fuel||FUEL_DEF()),exp:{...original.exp},feeding,open:{...original.open}};
    if(engine!==undefined)selectEngine(S.exp,engine);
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
function strategyRender(d){
  const {current,selected,status,locked,candidates}=d;
  const changed=selected.start!==current.start, state=status.level;
  const title=status.canSave?(changed?'Horario alternativo propuesto':'Estimación del pacing'):'No se pudo calcular el horario';
  const label=state==='conflict'?'Avisos críticos':state==='review'?'Avisos pendientes':'Sin avisos de revisión';
  const note=state==='ready'?'Los datos disponibles encajan con los límites configurados. Comprueba las condiciones reales antes de salir.':
    !status.canSave?'No hay un horario calculable. Revisa los datos de ruta.':state==='conflict'?'Guardar no resuelve el riesgo ni valida la salida.':'Revisa los avisos y las condiciones reales antes de salir.';
  const margin=x=>x.controls.length?Math.min(...x.controls.map(c=>c.margin)):null;
  const fmtMargin=m=>!Number.isFinite(m)?'—':(m>=0?'+':'−')+(m<0?Math.ceil(Math.abs(m)/60000):Math.floor(m/60000))+' min';
  const old=margin(current),next=margin(selected);
  const rows=[current,...candidates].slice().sort((a,b)=>b.start-a.start);
  const comparison=rows.map(r=>'<tr class="'+(r===selected?'selected':'')+'"><td class="num">'+strategyClock(r.start)+'</td><td class="num">'+strategyArrival(r)+'</td><td class="num">'+(S.exp.engine?clockDuration(r.total):strategyArrival(r,true))+'</td><td>'+fmtMargin(margin(r))+'</td><td>'+esc(strategyStatus(r).level==='ready'?'Revisado':strategyStatus(r).level==='conflict'?'Conflicto':'Revisar')+'</td></tr>').join('');
  const metric=(n,unit)=>Number.isFinite(n)?int(n)+' '+unit:'—';
  const speed=selected.moving>0?S.track.distance/selected.moving*3600:NaN;
  const controls=selected.controls.map(c=>'<li>'+esc(c.name||'Control')+' · '+strategyClock(c.eta)+' / '+strategyClock(c.at)+' · '+fmtMargin(c.margin)+'</li>').join('');
  const water=selected.points.length?'<ul>'+selected.points.map(p=>'<li>km '+km(p.d)+' · '+esc(p.name)+' · '+(p.unavailable?'No disponible':p.confirmed?'Confirmado':'Por verificar')+'</li>').join('')+'</ul>':'<p class="strategy-meta">Sin recargas previstas.</p>';
  const evidence=calibrationEvidence(timeRows(),R.timeCalibrationKey(S.pace));
  const pct=n=>Number.isFinite(n)?nf1.format(100*n)+' %':'—';
  const calibration=evidence.global;
  const validation=calibration.checks>=3?'Error mediano de las predicciones anteriores '+pct(calibration.before)+' · con el ajuste '+pct(calibration.after)+'. '+(calibration.validated?'Mejora observada en pruebas cronológicas.':'No se demuestra mejora suficiente.'):'Hay '+calibration.n+' salidas comparables y '+calibration.checks+' comprobaciones posteriores. Faltan datos para validar el ajuste.';
  dialog.innerHTML='<div class="dlg strategy-dlg tv-ui"><h3>Detalles de estrategia <button type="button" class="linkbtn" data-act="close" aria-label="Cerrar">'+ic('close')+'</button></h3>'+
    '<p class="strategy-meta">'+esc(S.name)+' · '+km(S.track.distance)+' km · '+esc(PRIORITIES[S.priority]||'Ruta')+'</p>'+
    '<div class="strategy-panel"><h4 class="strategy-heading">'+esc(title)+'</h4>'+
    (changed?'<p>Salida inicial '+strategyClock(current.start)+' → '+strategyClock(selected.start)+'. Se conservan el ritmo y las paradas fijadas.</p>':'<p class="strategy-meta">Se conservan el ritmo y las decisiones manuales.</p>')+
    '<div class="strategy-status '+state+'"><b>'+label+'</b><br>'+esc(note)+(status.details.length?'<p>'+esc(status.details[0].text)+'</p>':'')+'</div>'+
    '<label class="strategy-lock"><input type="checkbox" data-strategy-lock '+(locked?'checked':'')+'> Mantener fija la hora de salida</label>'+
    (changed?'<button type="button" class="btn go block" data-act="strategy-apply" '+(status.canSave?'':'disabled')+'>Aplicar horario propuesto</button>':'')+
    '<div class="strategy-kpis"><div><small>Salida</small><b>'+strategyClock(selected.start)+'</b></div><div><small>Llegada</small><b>'+strategyArrival(selected)+'</b></div><div><small>'+(S.exp.engine?'Motor':'Prudente')+'</small><b>'+(S.exp.engine?engineName():strategyArrival(selected,true))+'</b></div><div><small>Paradas</small><b>'+int((selected.total-selected.moving)/60000)+' min</b></div><div><small>Media en marcha</small><b>'+ (Number.isFinite(speed)?nf1.format(speed)+' km/h':'—')+'</b></div><div><small>Trabajo previsto</small><b>'+metric(selected.kj,'kJ')+'</b></div><div><small>Potencia media prevista</small><b>'+metric(selected.avgW,'W')+'</b></div><div><small>NP prevista</small><b>'+metric(selected.np,'W')+'</b></div></div>'+
    (next!==null?'<p class="strategy-meta">Margen mínimo de controles · '+fmtMargin(next)+(changed?' (antes '+fmtMargin(old)+')':'')+'</p>':'')+
    (status.details.length>1?'<ul>'+status.details.slice(1).map(r=>'<li><b>'+ (r.level==='bad'?'Crítico: ':'Revisar: ')+'</b>'+esc(r.text)+'</li>').join('')+'</ul>':'')+
    '</div>'+
    '<details><summary>Comparar horarios · '+rows.length+'</summary><section><table class="strategy-compare"><thead><tr><th>Salida</th><th>Llegada</th><th>'+(S.exp.engine?'Duración':'Prudente')+'</th><th>Margen</th><th>Estado</th></tr></thead><tbody>'+comparison+'</tbody></table><p class="strategy-meta">Mismo recorrido y ritmo. Solo se comparan horas alternativas si hay un límite horario configurado con margen insuficiente y permites cambiar la salida. Los avisos no cambian la hora por sí solos.</p></section></details>'+
    '<details><summary>Agua y paradas · '+selected.bottles+' bidones</summary><section>'+water+(controls?'<ul>'+controls+'</ul>':'')+'<p class="strategy-meta">La disponibilidad de agua debe verificarse. La revisión usa el mismo cálculo de Bidones y las condiciones a la hora de paso.</p></section></details>'+
    '<details><summary>Precisión de las estimaciones</summary><section><p>'+esc(validation)+'</p><p class="strategy-meta">Es un diagnóstico independiente. El horario mantiene el modelo activo de Planner.</p></section></details>'+
    '<p class="strategy-meta">Los parámetros manuales y los avituallamientos oficiales se conservan. Tras guardar, revisa el FIT y los códigos si ya tenías una preparación en Garmin.</p>'+
    '<button type="button" class="btn block" data-act="strategy-existing">Recalcular avituallamiento</button><button type="button" class="btn block" data-act="close">Volver a Planner</button></div>';
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;
}
async function strategyOpen(locked=true){
  if(!S.track||!S.tl)return;
  const job=++strategyJob, route=S.id;
  strategyDraft=null;
  dialog.innerHTML='<div class="dlg strategy-dlg tv-ui"><h3>Detalles de estrategia <button type="button" class="linkbtn" data-act="close" aria-label="Cerrar">'+ic('close')+'</button></h3><p role="status">Calculando el pacing con los datos disponibles…</p></div>';
  if(!dialog.open)dialog.showModal();
  const pause=()=>new Promise(resolve=>setTimeout(resolve,0));
  const fresh=()=>job===strategyJob && dialog.open && S.id===route && dialog.querySelector('.strategy-dlg');
  await pause();if(!fresh())return;
  try{
    let stamp=strategyStamp(), dataKey=strategyDataKey(), inputStamp=pacingInputStamp();
    let current=strategyEvaluate(S.start), candidates=[];
    // Nunca esperar consultas de OSM o clima para poder guardar el cálculo.
    // Una comparación opcional conserva el ritmo y solo responde a horarios límite.
    const starts=departureOptions(current,{earliest:Math.max(startOfDay(S.start),Date.now()),locked,max:S.track.points.length>12000?3:8});
    for(const start of starts){
      const progress=dialog.querySelector('[role="status"]');
      if(progress)progress.textContent='Comprobando horario alternativo '+(candidates.length+1)+' de '+starts.length+'…';
      await pause();if(!fresh())return;
      if(strategyStamp()!==stamp||strategyDataKey()!==dataKey)break;
      candidates.push(strategyEvaluate(start));
      if(selectScenario(current,candidates,{locked}).selected!==current)break;
    }
    if(!fresh())return;
    if(strategyStamp()!==stamp||strategyDataKey()!==dataKey){
      // Si llegan datos durante la comparación, recalcular una sola vez
      // con el horario original y no encadenar nuevas esperas.
      stamp=strategyStamp();dataKey=strategyDataKey();inputStamp=pacingInputStamp();
      current=strategyEvaluate(S.start);candidates=[];
    }
    const result=selectScenario(current,candidates,{locked});
    strategyDraft={route,stamp,dataKey,inputStamp,current,candidates,locked,...result};
    strategyLastCheck={route,stamp,dataKey,status:result.status,reasons:result.selected.reasons};
    strategyRender(strategyDraft);refreshDataNotices();
  }catch(e){if(fresh()){dialog.innerHTML='<div class="dlg strategy-dlg tv-ui"><h3>Crear estrategia <button class="linkbtn" data-act="close">×</button></h3><p class="warn">No se pudo calcular el pacing. Se conserva tu ruta. '+esc(e.message)+'</p><button class="btn block" data-act="close">Volver</button></div>';}}
}
function strategyApply(){
  const d=strategyDraft;
  if(!d)return;
  if(d.route!==S.id||d.inputStamp!==pacingInputStamp())return strategyOpen(d.locked);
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
  strategyLastCheck={route:S.id,stamp:S.strategyRevision.stamp,dataKey:strategyDataKey(),status,reasons:selected.reasons};
  old.applied=strategyUndoStamp();SMART_UNDO=old;SMART_SHOWN=S.id;
  strategyDraft=null;if(closeReview&&dialog.open)dialog.close();update();
  if(S.stage!=='strategy'&&S.feeding&&!S.fountains&&!S.fLoading&&!S.fErr)void fetchFountains();
  if(prevStart!==S.start)void fetchWeather();
  toast(status.level==='ready'?'Estrategia creada.':'Estrategia guardada · revisa la campana.');
  return true;
}

async function tacticaStart(fromHeader = false) {
  if(!S.track||!S.tl||strategyBusy?.route===S.id)return;
  // Un toque es la confirmación de crear/actualizar. No abrir una propuesta
  // ni comparar otros horarios automáticamente.
  const route=S.id, job=++strategyJob;
  strategyBusy={route,job};strategyDraft=null;
  renderTop();
  await new Promise(resolve=>setTimeout(resolve,0));
  try{
    if(S.id!==route||strategyJob!==job)return;
    const selected=strategyEvaluate(S.start), status=strategyStatus(selected);
    if(!status.canSave){toast('Horario no disponible. Revisa los datos de ruta.',true);return;}
    strategyBusy=null;
    return commitStrategy(selected,status,true);
  }catch(e){toast('No se pudo crear la estrategia. Revisa los datos de la ruta.',true);}
  finally{
    if(strategyBusy?.job===job){strategyBusy=null;if(S.track&&S.stage==='plan')renderTop();}
  }
}
function legacyTacticaStart(fromHeader = false) {
  if (!S.track) return;
  if (officialOnly()) { S.feeding=true; S.open.avit=true; retime(); goTo('f-paradas'); return; }
  const own = tacticaOwn(), F = fuel();
  if (!own.length) return tacticaRun('all', fromHeader);
  dialog.innerHTML = `<div class="dlg"><h3>Crear tu TactikVelo <button type="button" class="linkbtn" data-act="close" aria-label="Cerrar">✕</button></h3>
    <p class="tac-lead">Revisa la estrategia de la ruta y los avisos antes de actualizar la planificación.</p>
    ${tacticWorkHtml()}
    <ul class="tac-gen" aria-label="Lo que genera"><li>Tomas</li><li>Agua</li><li>Bidones</li><li>Rellenos</li><li>Sodio</li></ul>
    <p class="tac-own"><span class="eyebrow">Tienes puesto a mano</span><b>${esc(own.join(', '))}</b></p>
    <p class="hint">Respeta tu despensa, tus bidones y las fuentes que descartes. Puedes deshacerlo justo después.</p>
    ${F.tomas ? `<button type="button" class="btn block" data-act="tactica-run" data-m="tomas" data-h="${fromHeader ? 1 : 0}">Solo las tomas<small>Rehace las tomas con tu despensa y mantiene lo demás</small></button>` : ''}
    <button type="button" class="btn go block" data-act="tactica-run" data-m="all" data-h="${fromHeader ? 1 : 0}" style="margin-top:.5rem">Todo<small>Pierdes ${esc(own.join(', '))}</small></button>
    <button type="button" class="btn ghost block" data-act="close" style="margin-top:.5rem">Cancelar</button></div>`;
  dialog.showModal();
}
function tacticaRun(mode, fromHeader = false) {
  if (officialOnly()) return legacyTacticaStart(fromHeader);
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
  F.drinkMode = 'manual';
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
  return [S.exp.engine?scenario(engineName(),S.tl):scenario('Central',S.tl),!S.exp.engine&&S.tlSlow?scenario('Conservador',S.tlSlow):''].filter(Boolean);
}
function workSettings({fromTactic=false}={}) {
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
    if(fromTactic) { dialog.innerHTML=tacticInfoHtml(); dialog.showModal(); }
  }, config=>{
    const drinks=drinkRemindersFor(mealTimeline(),null,config);
    return [...mealSchedules(config,base),config.drinkPortion?drinks.length+' recordatorios de bebida previstos.':''].filter(Boolean).join('\n');
  });
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;
}
const routeWorkCache=new WeakMap();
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
function workSummary(briefing = false) {
  const config = workConfig(), schedule = S.feeding ? foodSchedule() : null;
  const cadence = schedule?.dynamic ? cadenceText({...config, mode:schedule.mode}) : schedule ? 'Horario del plan' : '';
  const meals = schedule?.count ? schedule.count + (schedule.count===1 ? ' toma prevista' : ' tomas previstas') : 'Sin tomas previstas';
  const summary = [config.budget ? 'Objetivo ' + config.budget + ' kJ' : '', cadence,
    schedule && !briefing ? meals : ''].filter(Boolean).join(' · ');
  const controls = `<div class="work-controls">
    ${summary ? '<p>' + esc(summary) + '</p>' : ''}
    <div class="wk-actions"><button class="btn small" type="button" data-act="work-settings">Nutrición</button>
    ${schedule && !officialOnly() ? '<button class="btn small" type="button" data-act="tactica-review-tomas">Ver tomas</button>' : ''}</div>
  </div>`;
  if (briefing) {
    const curve = routeWork();
    return `<details class="planner-detail" data-sec="briefing-work" ${isOpen('briefing-work') ? 'open' : ''}>
      <summary><b>${curve ? '<span class="num">' + int(curve.total) + ' kJ</span> previstos' : 'Trabajo y avisos'}</b><small class="planner-note">${meals}</small><span>Detalles</span></summary>
      ${controls}</details>`;
  }
  return workPlanHtml({points:S.track.points,tl:S.tl,slow:S.tlSlow,engine:S.exp?.engine,pace:paceNow(),climbs:S.climbs,config,controls,open:isOpen('work-plan'),
    options:{...envFor(S.start),surfaces:surfSegs(),timeFactor:timeFactor(),terrainFactors:timeCal().terrain}});
}
// El estudio de precisión no cambia el horario fijado, las tomas ni los códigos.
let precisionMemo=null, precisionA=null;
function precisionFor(){
  if(!S.tl||!S.track)return null;
  const confirmed=paceQ().allOk;
  const central=S.tlCentral||S.tl, weather=S.tlCentral?S.alongCentral:S.along;
  const key=[central,S.tlSlow,S.surf,weather,S.wxStale,confirmed];
  if(precisionMemo?.key.every((v,i)=>v===key[i]))return precisionMemo.value;
  const bp=R.bikePhysics(S.pace);
  const value=precisionStudy({points:S.track.points,tl:central,slow:S.tlSlow,surfaces:surfSegs(),weather:weather||[],hasEle:S.track.hasEle,noise:S.track.quality?.noise||0,stale:!!S.wxStale,confirmed,
    calibration:precisionCalibration(timeRows(),R.timeCalibrationKey(S.pace)),activeCalibration:timeCal(),physics:{mass:S.pace.rider+S.pace.bike,cda:bp.cda,crr:bp.crr}});
  precisionMemo={key,value};return value;
}
// El horario opcional se calcula una sola vez por estudio. Nunca sustituye al
// central del que depende el comparador, ni se aplica dos veces al exportar.
function referenceTimeline(mode) {
  if(mode==='slow')return S.tlSlow;
  if(mode==='mtb')return mtbFor()?.timeline||null;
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
  const tag=S.exp?.engine===key?'Elegido':!S.exp?.engine&&key==='central'?'Automático':'';
  if(key==='mtb')return mtbHtml(tag,row);
  if(key==='motion'||key==='road')return motionHtml(key,tag,row);
  const tl=referenceTimeline(key),base=S.tlCentral||S.tl;
  if(!tl)return '';
  const load=t=>R.rideLoad(t.seg,S.pace.ftp), shared={name:REFERENCES[key],total:tl.total,base:base.total,arrival:mtbClock};
  const info={
    central:'Sigue el ritmo que has elegido, con las pendientes, el firme y el viento previstos.',
    slow:'Mismo recorrido con un margen de tiempo añadido, para no quedarte corto de agua, comida o luz.',
    precision:'Ajusta el Central por tramos, según el viento lateral en asfalto y la calidad de los datos.'
  }[key];
  const p=key==='precision'&&precisionFor();
  const effects=p?`<div class="precision-choice"><b>Qué suma o resta tiempo</b>
        <small>Viento lateral en asfalto: ${p.windMs>=1000?'+'+dur(p.windMs):'sin efecto'}</small></div>`:'';
  return engineFold({...shared,sec:key+'-study',tag,why:engineWhy(key,S.pace),open:isOpen(key+'-study'),...row,
    body:(row.lead??(key==='central'?'':engineTable({...shared,load:load(tl),baseLoad:load(base)})))+effects+'<p class="hint">'+info+'</p>'});
}
function precisionHtml(){
  const p=precisionFor();if(!p)return '';
  const count=p.sectors.reduce((a,q)=>(a[q.level]=(a[q.level]||0)+1,a),{});
  const formatK=n=>n==null?'—':int(n)+' kJ';
  const row=(name,total,work)=>`<tr><th scope="row">${name}</th><td class="num">${total==null?'—':raceClock(total/1000)}</td><td class="num">${formatK(work)}</td></tr>`;
  const c=p.calibration.global;
  const routeKey=precisionRouteKey();
  const frozen=precisionA?.key===routeKey?precisionA:null;
  // El plan automático usa dos horarios: el Central para la hora y el Conservador para agua y comida.
  const models=S.exp?.engine?[S.exp.engine]:['central','slow'];
  const times=models.map(k=>referenceTimeline(k)?.total).filter(x=>x>0).map(ms=>clockDuration(ms));
  const note=engineName()+' · '+(times.length>1&&times[0]!==times[1]?'de '+times[0]+' a '+times[1]:times[0]||'—')+' h';
  return `<details class="planner-detail precision-panel" data-sec="precision-engine" ${isOpen('precision-engine')?'open':''}>
    <summary><b>Motor y precisión</b><small class="planner-note">${note}</small><span>Detalles</span></summary>
    <div class="precision-body">
      ${models.map((k,i)=>engineRow(k,i?{}:{reference:'tu plan'})).join('')}
      <button type="button" class="btn block" data-act="step-compare">Comparar motores</button>
      <h3 class="eyebrow">Calidad de los datos</h3>
      ${frozen?`<table class="precision-table"><thead><tr><th>Referencia</th><th>Tiempo</th><th>Trabajo</th></tr></thead><tbody>
      ${row('Central',p.central,p.work)}${row('Plan A fijado',frozen.total,frozen.work)}
      </tbody></table>`:''}
      <div class="row"><button class="btn small" data-act="precision-pin">Fijar plan A</button>${frozen?'<button class="btn small" data-act="precision-unpin">Quitar comparación</button>':''}</div>
      ${frozen?`<p class="hint">Cambio del plan actual respecto a A: <b class="num">${analyticsDelta(p.central-frozen.total)}</b>. A permanece en esta sesión; no sobrescribe la ruta.</p>`:''}
      <details class="planner-detail"><summary><b>Horquilla orientativa</b><small class="planner-note">${dur(p.lower)} – ${dur(p.upper)}</small><span>Detalles</span></summary>
      <p class="hint">El ${int(p.highCoverage*100)} % del recorrido tiene datos de calidad alta. La horquilla es una estimación, no un intervalo estadístico.</p>
      ${p.physics?`<p class="hint">Sensibilidad física en asfalto confirmado: ${dur(p.physics.ms)} analizados, de los que ${dur(p.physics.passive)} no requieren empuje en el modelo. Trabajo mecánico estimado en esa parte: ${formatK(p.physics.work)}. No extrapolado al resto.</p>`:''}
      ${p.work!=null && p.slowWork!=null?`<p class="hint">El trabajo del escenario lento supone su potencia prevista durante el tiempo adicional. Parte de esa diferencia puede corresponder a incertidumbre del terreno; no se considera trabajo medido.</p>`:''}
      <p class="hint">Validación histórica: ${c.validated?'ajuste experimental con mejora observada en '+c.evaluated+' pruebas cronológicas':c.n<4?'faltan actividades comparables (mínimo 4)':'sin mejora en las pruebas; se conserva el ajuste actual'}.</p>
      </details>
      <div class="legend">${Object.entries(precisionColors).map(([k,color])=>sw(color,k+' · '+(count[k]||0)+' tramos')).join('')}</div>
      <button class="btn small" data-act="precision-map">Ver mapa de precisión</button>
      <details class="planner-detail"><summary><b>Tramos con incertidumbre</b><small class="planner-note">${p.sectors.filter(q=>q.level!=='alta').length} de ${p.sectors.length} tramos</small><span>Detalles</span></summary><ul class="precision-sectors">${p.sectors.filter(q=>q.level!=='alta').slice(0,20).map(q=>`<li><b>km ${km(q.a)}–${km(q.b)}</b> · ${esc(q.reasons.join(' · '))}</li>`).join('')||'<li>Sin incidencias de calidad detectadas.</li>'}</ul></details>
    </div></details>`;
}
function mealSummary() {
  const c=workConfig(), result=foodSchedule();
  const reminders=drinkRemindersFor(mealTimeline(),result,c);
  const text=(result.dynamic?cadenceText(c):'Horario del plan')+(S.exp?.engine?' · '+engineName():S.tlSlow?' · Referencia conservadora':' · Referencia central');
  const first=result.tomas[0];
  return `<details class="planner-detail" data-sec="meal-alerts" ${isOpen('meal-alerts') ? 'open' : ''}>
    <summary><b>Estrategia nutricional</b><small class="planner-note">${c.enabled?c.mode==='adaptive'?'Adaptativa':c.mode==='kj'?'Por kJ':'Por tiempo':'Horario del plan'} · ${reminders.length} avisos de bebida</small><span>Detalles</span></summary>
    <div class="work-controls"><p>${esc(text)}</p><p class="hint">Avisos sin pulsaciones. La comida y la bebida del plan son previsiones.</p>
      ${c.enabled && result.reason ? `<p role="status">${esc(result.reason)}</p>` : ''}
      <p>${first?'Primera comida prevista · '+hm(S.start+first.ms):'Sin tomas previstas'}${c.drinkPortion?' · '+reminders.length+' recordatorios de '+portionName(c.drinkPortion):''}</p>
      ${reminders.length?'<details><summary>Ver avisos de bebida</summary><ul>'+reminders.map(q=>'<li>Km '+km(q.d)+' · '+hm(S.start+q.ms)+' · '+esc(q.label)+'</li>').join('')+'</ul></details>':''}
      <button class="btn small" type="button" data-act="work-settings">Elegir modalidad y avisos</button>
    </div></details>`;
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
    const plan = R.fuelPlan(P, S.tl.t, { maxGapMin: S.exp?.engine === 'mtb' && S.pace.profile === 'mtb' ? R.MTB_FUEL.maxGapMin : null, fullDrinkCredit:F.habits?.bottleHc!=null, gph: S.gph, everyMin: S.every, autoCadence: S.every === 30, smart: S.feedMode === 'smart', terrain: S.pace.terrain, naTarget: naTargetNow(), pattern: fuel().hourOn ? hourPat() : null, foods, stock: F.onlyStock ? F.stock : null, drink: drinkObj(), cafMax: cafMax(), tempC: meanTemp(), stations: stations() });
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
/** Perfil de altitud sobre el eje del tiempo (el mismo que usan las tomas), con subidas, pueblos y paradas. */
function profileStripHtml(T, hrs, pxh) {
  const P = S.track.points, W = hrs * pxh, n = Math.min(600, Math.max(60, Math.round(W / 6)));
  const pr = R.profileByTime(P, S.tl.t, T, n);
  if (pr.length < 3) return '';
  const H = 58, es = pr.map((x) => x.es), lo = Math.min(...es), rng = Math.max(150, Math.max(...es) - lo);
  const X = (i) => ((i / n) * 1000).toFixed(1), Y = (e) => (H - 6 - ((e - lo) / rng) * (H - 14)).toFixed(1);
  const style = (x) => x.stop ? ['var(--line-strong)', .9] : x.g < R.GRADE_DOWN ? ['var(--muted)', .4] : x.g > R.GRADE_UP ? [R.gradeColor(x.g), .85] : ['var(--faint)', .45];
  let polys = '', run = null;
  const flush = (end) => {
    if (!run) return;
    const top = run.pts.map(([i, y]) => `${X(i)},${y}`).join(' L');
    polys += `<path d="M${top} L${(+X(end) + 0.4).toFixed(1)},${H} L${X(run.from)},${H}Z" fill="${run.c}" opacity="${run.o}"${run.c === 'var(--line-strong)' ? ' stroke="var(--line-strong)" stroke-dasharray="3 2"' : ''}/>`;
    run = null;
  };
  for (let i = 1; i <= n; i++) {
    const [c, o] = style(pr[i]), a = [i - 1, Y(pr[i - 1].es)], b = [i, Y(pr[i].es)];
    if (!run || run.c !== c || run.o !== o) { flush(i - 1); run = { c, o, from: i - 1, pts: [a, b] }; } else run.pts.push(b);
  }
  flush(n);
  const line = pr.map((x, i) => `${X(i)},${Y(x.es)}`).join(' ');
  const pc = (ms) => `${Math.max(0, Math.min(100, (ms / T) * 100)).toFixed(2)}%`;
  const bands = S.climbs.map((c) => { const a = R.timeAt(P, S.tl.t, c.start), b = R.timeAt(P, S.tl.t, c.end), col = catColor(c); return `<i class="cb" style="left:${pc(a)};width:${(Math.max(0, b - a) / T * 100).toFixed(2)}%;--cc:${col}"></i>`; }).join('');
  // etiquetas con descarte por choque, cada franja por separado
  const xpx = (ms) => (ms / T) * W, estW = (t) => t.length * 6.2 + 14;
  const lane = (items) => {
    const used = []; let out = '';
    for (const it of items.sort((a, b) => a.prio - b.prio)) {
      const x = xpx(it.ms), w = it.w ?? estW(it.text), l = x < w / 2 ? x : x > W - w / 2 ? x - w : x - w / 2;
      if (used.some(([u0, u1]) => l < u1 + 6 && l + w > u0 - 6)) continue;
      used.push([l, l + w]);
      out += `<span class="lb ${it.cls}" style="left:${(l / W * 100).toFixed(2)}%;max-width:${Math.round(w)}px">${it.html}</span>`;
    }
    return out;
  };
  const top = [];
  for (const st of stations()) if (st.ms > 0 && st.ms < T) top.push({ ms: st.ms, prio: 0, cls: 'fl', text: `  ${st.name}`, html: `${ic('flag')} ${esc(st.name)}` });
  S.climbs.forEach((c, k) => { const a = R.timeAt(P, S.tl.t, c.start), b = R.timeAt(P, S.tl.t, c.end), nm = climbName(c), t = `${climbNo(c)}${nm ? ` ${nm}` : ''}`; top.push({ ms: (a + b) / 2, prio: 1 + k * 0.001, cls: 'cl', text: t, html: `<b style="color:${catColor(c)}">${climbNo(c)}</b>${nm ? ` ${esc(nm)}` : ''}` }); });
  for (const w of S.wps) if (w.type !== 'oficial' && w.d <= S.track.distance) { const ms = R.timeAt(P, S.tl.t, w.d); if (ms > 0 && ms < T) top.push({ ms, prio: 3, cls: 'wp', w: 22, text: '', html: wpIc(w.type) }); }
  const rank = { city: 0, town: 1, village: 2, hamlet: 3 };
  const bot = towns().slice().sort((a, b) => (rank[a.place] ?? 4) - (rank[b.place] ?? 4) || (b.pop || 0) - (a.pop || 0)).slice(0, 60)
    .map((tn, k) => ({ ms: R.timeAt(P, S.tl.t, tn.d), prio: k, cls: 'tw', text: tn.name.slice(0, 16), html: esc(tn.name.slice(0, 16)) })).filter((x) => x.ms > 0 && x.ms < T);
  return `<div class="ftl-top" aria-hidden="true">${lane(top)}</div>
    <div class="ftl-prof" aria-hidden="true"><svg viewBox="0 0 1000 ${H}" preserveAspectRatio="none">${polys}<polyline points="${line}" fill="none" stroke="var(--text)" stroke-opacity=".55" stroke-width="1.2" vector-effect="non-scaling-stroke"/></svg>${bands}</div>
    <div class="ftl-bot" aria-hidden="true">${lane(bot)}</div>`;
}
/** Carril de agua: una barra por bidón con lo que dura, y rayado donde te quedas sin líquido. */
function waterLaneHtml(T, W) {
  if (!fuel().bottles.length) return '';
  const spans = R.bottleSpans(drinkObj(), T);
  if (!spans.length) return '';
  const pc = (ms) => `${Math.max(0, Math.min(100, (ms / T) * 100)).toFixed(2)}%`;
  const bars = spans.map((x) => {
    const w = ((x.ms1 - x.ms0) / T) * W, st = `left:${pc(x.ms0)};width:${(Math.min(T, x.ms1) - x.ms0) / T * 100}%`;
    if (x.dry) return `<i class="wb dry" style="${st}">${w >= 74 ? '<b>sin agua</b>' : ''}</i>`;
    const lab = `${x.ends === 'vacío' ? x.ml : Math.max(10, Math.round(x.used / 10) * 10)} ml · ${durShort(x.ms1 - x.ms0)}`, end = x.ends === 'vacío' && w >= 200 ? `<em>se acaba ${hm(S.start + x.ms1)}</em>` : '';
    return `<i class="wb" style="${st}">${w >= 96 ? `<b>${lab}</b>` : ''}${end}</i>`;
  }).join('');
  return `<div class="ftl-wat" aria-hidden="true">${bars}</div>`;
}
function feedTimelineHtml(tomas, F) {
  const T = S.tl.total, hrs = Math.max(1, T / 3600000);
  const nodos = [
    ...tomas.map((f, i) => ({ ms: f.ms, tipo: 'toma', i, d: f.d, ctx: tomaContext(f.d, f.ms, f), icono: tomaIcons(f).slice(0, 2).map(ic).join(''), g: f.grams, aviso: f.station !== undefined })),
    ...refillsNow().map((r) => ({ ms: r.ms, tipo: 'relleno', d: r.d })),
  ].sort((a, b) => a.ms - b.ms);
  // los avituallamientos con agua también son rellenos, salvo si ya hay una toma o un relleno ahí mismo (se taparían)
  for (const r of stationRefills()) if (!nodos.some((n) => Math.abs(n.ms - r.ms) < 120000 || (n.d !== undefined && Math.abs(n.d - r.d) < 300))) nodos.push({ ms: r.ms, tipo: 'relleno', d: r.d });
  nodos.sort((a, b) => a.ms - b.ms);
  const pos = (ms) => Math.max(0, Math.min(100, (ms / T) * 100)).toFixed(2);
  // escala: 170 px por hora, o más si hay dos nodos muy juntos (cada uno mide 62 px)
  let gap = Infinity;
  for (let k = 1; k < nodos.length; k++) gap = Math.min(gap, Math.max(60000, nodos[k].ms - nodos[k - 1].ms));
  const pxh = Math.round(Math.min(600, Math.max(170, (66 * 3600000) / gap)));
  const horas = Array.from({ length: Math.floor(hrs) }, (_, h) => h + 1).filter((h) => h * 3600000 < T - 600000)
    .map((h) => `<i class="fh" style="left:${pos(h * 3600000)}%"><b>${h} h</b></i>`).join('');
  const xpx = (ms) => (ms / T) * hrs * pxh;
  nodos.forEach((n, q) => { const pr = nodos[q - 1], nx = nodos[q + 1]; n.tight = (pr && xpx(n.ms) - xpx(pr.ms) < 64) || (nx && xpx(nx.ms) - xpx(n.ms) < 64); });
  const html = nodos.map((n) => n.tipo === 'toma'
    ? `<button type="button" class="fn toma${n.aviso ? ' aviso' : ''}${n.tight ? ' tight' : ''}" style="left:${pos(n.ms)}%" data-act="toma-open" data-i="${n.i}" aria-label="Toma a las ${hm(S.start + n.ms)}, km ${km(n.d)}, ${esc(n.ctx.text)}"><span class="fb">${n.icono || ic('fork')}<i class="ar" aria-hidden="true">${n.ctx.arrow}</i></span><span class="fd"></span><b>${hm(S.start + n.ms)}</b><small>km ${km(n.d)}</small>${n.g ? `<small class="g">${int(n.g)} g</small>` : ''}</button>`
    : `<div class="fn relleno" style="left:${pos(n.ms)}%"><span class="fb">${ic('drop')}</span><span class="fd"></span><b>${hm(S.start + n.ms)}</b><small>km ${km(n.d)}</small><small class="g">relleno</small></div>`).join('');
  return `<div class="ftl" role="group" aria-label="Línea de tiempo del avituallamiento">
    <div class="ftl-ends"><span>${ic('flag')} Salida ${hm(S.start)}</span><span>Meta ${hm(S.start + T)} ${ic('flag')}</span></div>
    <div class="ftl-scroll"><div class="ftl-in pf" style="--hrs:${hrs.toFixed(2)};--pxh:${pxh}px"><span class="fline"></span>${horas}${html}${waterLaneHtml(T, hrs * pxh)}${profileStripHtml(T, hrs, pxh)}</div></div>
    <p class="hint ftl-hint">Desliza hacia los lados · toca una toma para cambiarla</p></div>`;
}
const tomaLabel = (f) => R.fuelLabel(f.items, foodsById());
/** Claves de icono de línea de una toma (sin repetir), p. ej. ['bolt','fork']. */
const tomaIcons = (f) => { const k = [...new Set(f.items.filter((it) => it.food).map((it) => R.foodGlyph(it.food)))]; return k.length ? k : ['fork']; };
const foodIc = (f) => ic(R.foodGlyph(f));
/** Pasa a lista propia (la primera vez que se toca una toma), con una copia de cada alimento. */
function own() { const F = fuel(); if (!F.tomas) F.tomas = feeding().map((f) => ({ ms: f.ms, items: f.items.map((it) => ({ id: it.id, n: it.n, food: it.food })), ...(f.station !== undefined ? { station: f.station } : {}) })); return F.tomas; }
/** Si hay tomas propias, pregunta antes de rehacer el plan. */
/** Un alimento propio desaparece: la bebida y el relleno vuelven a los de siempre y se olvidan sus unidades. */
function dropFood(id) { const F = fuel(); if (F.refillWith === id) F.refillWith = F.refillPowder ? 'igual' : 'agua'; if (F.stock) delete F.stock[id]; }
/** Cambia la hora tipo (guardada en el dispositivo) y rehace el plan; si habías tocado tomas a mano, antes pregunta. */
function hourEdit(fn) { if (!keepOwn()) return update(); saveHour(fn); fuel().tomas = null; update(); }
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
const CW = 360, CH = 190, CP = { l: 34, r: 10, t: 24, b: 8 };
// Fondo de viento de las gráficas: el color pleno del mapa (pal()) pintado con un tinte suave, así las líneas
// conservan su contraste en los dos temas. Un solo grupo con opacidad evita costuras entre polígonos.
const WIND_TINT = 0.2;
const windTint = (k) => `color-mix(in srgb, ${pal()[k] || pal().poco} ${Math.round(WIND_TINT * 100 + 15)}%, var(--card))`;
const serCol = (c, si) => `var(${c.col?.[si] || c.col?.[0] || '--k-viento'})`;
function niceTicks(lo, hi, n = 4) {
  const span = hi - lo || 1, raw = span / n, mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((x) => x >= raw);
  const a = Math.floor(lo / step) * step, out = [];
  for (let v = a; ; v += step) { out.push(+v.toFixed(6)); if (v >= hi - step * 1e-6) break; }
  return out;
}
function chartSvg(id, o = {}) {
  const CHh = o.h || CH;
  const c = CHARTS[id], A = S.along.filter((w) => w.wind !== undefined), total = S.tl.total, [w0, w1] = cwin();
  const tx = (ms) => CP.l + ((ms - w0) / (w1 - w0)) * (CW - CP.l - CP.r);
  const vals = c.series.flatMap(([k]) => A.map((w) => w[k]).filter((v) => v !== null && v !== undefined));
  if (!vals.length) return '<p class="hint">Sin datos para esta gráfica.</p>';
  let lo = c.range ? c.range[0] : Math.min(...vals), hi = c.range ? c.range[1] : Math.max(...vals);
  if (c.min0 || id === 'uv' || id === 'viento') lo = 0;
  if (hi - lo < 1) hi = lo + 1;
  const ticks = niceTicks(lo, hi);
  lo = ticks[0]; hi = ticks[ticks.length - 1];
  const y = (v) => CP.t + (1 - (v - lo) / (hi - lo)) * (CHh - CP.t - CP.b);
  const base = CHh - CP.b;
  let g = '';
  // perfil de fondo coloreado por el viento
  {
    const t = S.track, P = t.points, N = 160, eh = (t.maxEle - t.minEle) || 1;
    const ey = (e) => base - ((e - t.minEle) / eh) * (base - CP.t) * 0.85;
    g += `<g style="opacity:${WIND_TINT}">`;
    for (let k = 0; k < N; k++) {
      const d1 = (k / N) * t.distance, d2 = ((k + 1) / N) * t.distance, w = wxAt((d1 + d2) / 2);
      const x1 = tx(R.timeAt(P, S.tl.t, d1)), x2 = tx(R.timeAt(P, S.tl.t, d2));
      g += `<polygon points="${x1.toFixed(1)},${base} ${x1.toFixed(1)},${ey(R.pointAt(P, d1).es).toFixed(1)} ${x2.toFixed(1)},${ey(R.pointAt(P, d2).es).toFixed(1)} ${x2.toFixed(1)},${base}" fill="${pal()[w?.rel?.kind] || pal().poco}" stroke="none"/>`;
    }
    g += '</g>';
  }
  if (c.daylight) A.forEach((w, i) => { if (i < A.length - 1 && w.isDay) g += `<rect x="${tx(w.eta - S.start)}" y="${CP.t - 9}" width="${tx(A[i + 1].eta - S.start) - tx(w.eta - S.start) + .5}" height="5" fill="var(--k-luz)"/>`; });
  const grid = ticks.map((v) => `<line x1="${CP.l}" x2="${CW - CP.r}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${CP.l - 4}" y="${y(v) + 3.5}" text-anchor="end">${nf1.format(v).replace(/,0$/, '')}</text>`).join('');
  // horas arriba: los extremos de lo que se ve y las horas en punto (o cada 30/15 min si se amplía mucho)
  const stepMs = (w1 - w0) > 3 * 3600000 ? 3600000 : (w1 - w0) > 90 * 60000 ? 1800000 : 900000, hours = [[w0, hm(S.start + w0)]];
  for (let h = Math.ceil((S.start + w0) / stepMs) * stepMs; h < S.start + w1; h += stepMs) if (tx(h - S.start) - tx(w0) > 34 && tx(w1) - tx(h - S.start) > 34) hours.push([h - S.start, hm(h)]);
  hours.push([w1, hm(S.start + w1)]);
  const hl = hours.map(([ms, l], i) => `<line x1="${tx(ms)}" x2="${tx(ms)}" y1="${CP.t}" y2="${base}" stroke="var(--line)" stroke-dasharray="2 3"/><text x="${tx(ms)}" y="${CP.t - 12}" text-anchor="${i === hours.length - 1 ? 'end' : i === 0 ? 'start' : 'middle'}">${l}</text>`).join('');
  const lines = c.series.map(([k], si) => {
    const pts = A.filter((w) => w[k] !== null && w[k] !== undefined).map((w) => `${tx(w.eta - S.start).toFixed(1)},${y(w[k]).toFixed(1)}`).join(' ');
    return `<polyline points="${pts}" fill="none" stroke="${serCol(c, si)}" stroke-width="2.2" ${si ? 'stroke-dasharray="5 4"' : ''} stroke-linejoin="round"/>`;
  }).join('');
  const clip = `<clipPath id="cz-${id}"><rect x="${CP.l}" y="0" width="${CW - CP.l - CP.r}" height="${CHh}"/></clipPath>`;
  return `<svg class="wchart" viewBox="0 0 ${CW} ${CHh}" role="img" aria-label="${esc(c.title)}"><defs>${clip}</defs>${grid}<g clip-path="url(#cz-${id})">${g}${lines}</g>${o.hours === false ? '' : hl}</svg>`;
}
/** Valor de una serie en el instante ms (desde la salida), interpolando entre puntos de previsión. */
function valueAt(k, ms) {
  const A = S.along.filter((w) => w[k] !== null && w[k] !== undefined);
  if (!A.length) return null;
  const t = S.start + ms;
  if (t <= A[0].eta) return A[0][k];
  for (let i = 1; i < A.length; i++) if (A[i].eta >= t) { const f = (t - A[i - 1].eta) / (A[i].eta - A[i - 1].eta || 1); return A[i - 1][k] + (A[i][k] - A[i - 1][k]) * f; }
  return A[A.length - 1][k];
}
/** Texto del valor de cada serie de una gráfica en el instante ms (desde la salida). */
function chartValTxt(id, ms) {
  const c = CHARTS[id], fmt = (v, u) => `${u === '°C' || u === 'mm' ? nf1.format(v) : int(v)}${u ? (u === '%' ? ' %' : ' ' + u) : ''}`;
  const parts = c.series.map(([k, l, u], si) => {
    const v = ms === null || ms === undefined ? null : valueAt(k, ms);
    return `<span class="vs"><i class="${si ? 'dash' : ''}" style="${si ? 'color' : 'background'}:${serCol(c, si)}"></i>${c.series.length > 1 ? `${l} ` : ''}<b>${v === null ? '–' : fmt(v, u)}</b></span>`;
  });
  if (c.daylight) parts.push('<span class="vs"><i style="background:var(--k-luz)"></i>Luz del día</span>');
  return parts.join('');
}
const CHART_H = 112; // altura de cada gráfica cuando van apiladas
/** Fracción horizontal (0 a 1, sobre todo el ancho del SVG) de un instante: la misma para todas las gráficas apiladas. */
const chartFx = (ms) => { const [w0, w1] = cwin(); return (CP.l + ((ms - w0) / ((w1 - w0) || 1)) * (CW - CP.l - CP.r)) / CW; };
/** Eje único de kilómetros, bajo la última gráfica visible. */
function chartKmAxis() {
  const total = S.track.distance / 1000, step = [5, 10, 20, 25, 40, 50, 100, 200].find((x) => total / x <= 3.5) || 200;
  const [w0, w1] = cwin(), P = S.track.points, tk = [];
  for (let d = 0; d < total - step * 0.75; d += step) tk.push(d);
  tk.push(total);
  return `<div class="wxaxis num" aria-hidden="true">${tk.map((d, i) => {
    const ms = Math.max(w0, Math.min(w1, R.timeAt(P, S.tl.t, d * 1000))), fx = chartFx(ms) * 100;
    return `<span style="left:${fx.toFixed(2)}%;${i === tk.length - 1 ? 'transform:translateX(-100%)' : i === 0 ? 'transform:none' : ''}">${i === tk.length - 1 ? nf1.format(d).replace(/,0$/, '') : int(d)} km</span>`;
  }).join('')}</div>`;
}
const SKY_COL = { sun: 'var(--k-luz)', cloud: 'var(--line-strong)', night: 'var(--navy)' };
/** Franja fina con el cielo a lo largo de la ruta (sol, nubes, noche), alineada con el eje de las gráficas. */
function chartSkyStrip() {
  const A = (S.along || []).filter((w) => w && Number.isFinite(w.eta));
  if (A.length < 2 || !A.some((w) => Number.isFinite(w.clouds))) return { html: '', kinds: [] };
  const T = S.tl.total, ms = A.map((w) => Math.max(0, Math.min(T, w.eta - S.start)));
  const kind = (w) => (w.isDay === 0 ? 'night' : Number.isFinite(w.clouds) && w.clouds < 50 ? 'sun' : 'cloud');
  const segs = A.map((w, i) => ({ k: kind(w), a: i === 0 ? 0 : (ms[i - 1] + ms[i]) / 2, b: i === A.length - 1 ? T : (ms[i] + ms[i + 1]) / 2 }));
  const merged = segs.reduce((o, g) => { const l = o[o.length - 1]; if (l && l.k === g.k) l.b = g.b; else o.push({ ...g }); return o; }, []);
  const x = (m) => (chartFx(m) * 100).toFixed(2);
  const html = `<div class="wsky" role="img" aria-label="Cielo a lo largo de la ruta: ${[...new Set(merged.map((g) => ({ sun: 'sol', cloud: 'nubes', night: 'noche' })[g.k]))].join(', ')}">${merged.map((g) => `<i style="left:${x(g.a)}%;width:${(x(g.b) - x(g.a)).toFixed(2)}%;background:${SKY_COL[g.k]}"></i>`).join('')}</div>`;
  return { html, kinds: [...new Set(merged.map((g) => g.k))] };
}
function chartsHtml() {
  const ms = S.tCursor ?? null, dAt = (m) => R.distAtTime(S.track.points, S.tl.t, m);
  const blocks = S.charts.map((id, ci) => {
    const c = CHARTS[id];
    return `<div class="wblock stk">
      <div class="whead"><select data-chart="${ci}" aria-label="Cambiar gráfica">${Object.entries(CHARTS).map(([k, v]) => `<option value="${k}" ${k === id ? 'selected' : ''}>${v.title}</option>`).join('')}</select>
        <button class="linkbtn small" data-act="chart-del" data-i="${ci}">Ocultar</button></div>
      <div class="wval num" data-wval="${id}">${chartValTxt(id, ms)}</div>
      ${chartSvg(id, { h: CHART_H, hours: ci === 0 })}</div>`;
  }).join('');
  const left = Object.keys(CHARTS).filter((k) => !S.charts.includes(k));
  const sky = S.charts.length ? chartSkyStrip() : { html: '', kinds: [] };
  const skyLeg = sky.kinds.length ? `<div class="legend wleg"><span class="muted">Cielo:</span>${sky.kinds.map((k) => sw(SKY_COL[k], { sun: 'sol', cloud: 'nubes', night: 'noche' }[k])).join('')}</div>` : '';
  const windLeg = S.charts.length ? `<div class="legend wleg"><span class="muted">Fondo, viento:</span>${['cara', 'lateral', 'poco', 'favor'].map((k) => sw(windTint(k), KIND[k].toLowerCase())).join('')}</div>` : '';
  const more = ['humedad', 'uv'].some((k) => !S.charts.includes(k)) ? '<button type="button" class="btn small ghost" data-act="chart-more">Más datos (humedad, UV)</button> ' : '';
  const info = `<p class="readout num wstackinfo">${ms !== null ? `Km <b>${km(dAt(ms))}</b> · ${hm(S.start + ms)}` : 'Toca o arrastra en las gráficas: una sola línea marca el mismo punto en todas, en el mapa y en el perfil.'}</p>`;
  const cross = ms !== null ? `left:${(chartFx(ms) * 100).toFixed(2)}%` : 'display:none';
  return `<div class="wroot">${windLeg}${skyLeg}${info}<div class="wstack">${sky.html}${blocks}${S.charts.length ? chartKmAxis() : ''}<div class="wcross" style="${cross}"></div></div><div class="row" style="margin-top:.6rem">${more}${left.length ? `<select id="chart-add" aria-label="Añadir un gráfico"><option value="">+ Añadir un gráfico</option>${left.map((k) => `<option value="${k}">${CHARTS[k].title}</option>`).join('')}</select>
    <button class="linkbtn" data-act="chart-all">Ver todos</button>` : ''}</div></div>`;
}
/** Mueve la línea única y los valores sin volver a dibujar los SVG (se llama en cada movimiento del dedo). */
function chartCursorUpdate() {
  const roots = document.querySelectorAll('.wroot'); if (!roots.length || !S.along) return false;
  const ms = S.tCursor ?? null, info = ms !== null ? `Km <b>${km(R.distAtTime(S.track.points, S.tl.t, ms))}</b> · ${hm(S.start + ms)}` : '';
  roots.forEach((root) => {
    const cr = root.querySelector('.wcross');
    if (cr) { if (ms === null) cr.style.display = 'none'; else { cr.style.display = ''; cr.style.left = `${(chartFx(ms) * 100).toFixed(2)}%`; } }
    root.querySelectorAll('[data-wval]').forEach((el) => { el.innerHTML = chartValTxt(el.dataset.wval, ms); });
    const inf = root.querySelector('.wstackinfo'); if (inf && ms !== null) inf.innerHTML = info;
  });
  return true;
}
function renderCharts() {
  if (!S.along) return;
  const el = document.getElementById('wcharts'); if (el) el.innerHTML = chartsHtml();
  const er = document.getElementById('er-charts'); if (er) er.innerHTML = S.charts.length ? chartsHtml() : '<p class="hint">Activa gráficas en Tiempo → Gráficas.</p>';
}
/** Ventana de tiempo común a las gráficas del tiempo: [desde, hasta] en ms desde la salida (toda la ruta si no se amplía). */
const cwin = () => [0, S.tl.total];
function czMsAt(svg, clientX, win = cwin()) {
  const r = svg.getBoundingClientRect(), fx = ((clientX - r.left) / r.width) * CW;
  return Math.max(win[0], Math.min(win[1], win[0] + ((fx - CP.l) / (CW - CP.l - CP.r)) * (win[1] - win[0])));
}
function chartPick(ev) {
  const svg = ev.target.closest('.wchart');
  const ms = czMsAt(svg, ev.clientX);
  // el punto elegido en una gráfica es el mismo que en el mapa y en el perfil
  const d = S.track && S.tl ? R.distAtTime(S.track.points, S.tl.t, ms) : NaN;
  if (Number.isFinite(d)) focusAt(Math.max(0, Math.min(S.track.distance, d)));
  else { S.tCursor = ms; renderCharts(); }
}

/** Sección 4: objetivo, despensa, bidones, plan por toma, totales y lista para llevar. */
/** Bloque plegable dentro de una sección: abre el bloque y cierra el anterior (salvo el primero). */
const FA_INFO = { hidratos:'tactica', paradas:'paradas-vacio paradas-modo', pasa:'ficha', enlace:'enlace' };
const FA = (k, t, def, first = false, sum = '') => `${first ? '' : FZ}<details class="card2 sub fsub" data-sec="f-${k}" ${isOpen(`f-${k}`, def) ? 'open' : ''}><summary class="subhead"><h3>${t}${FA_INFO[k] ? `<span data-info-anchor="${FA_INFO[k]}"></span>` : ''}${sum ? `<small class="fsum">${sum}</small>` : ''}</h3>${detailTab}</summary><div class="subbody">`;
const FZ = '</div></details>';
function fuelGroup(key, title, body, note) {
  return `<details class="planner-detail fgroup" data-sec="${key}" ${isOpen(key) ? 'open' : ''}>
    <summary><b>${title}</b><small class="planner-note">${esc(note)}</small><span>Detalles</span></summary>${body}
  </details>`;
}
function onRouteHtml(bottles = '') {
  const stops = withPlan(routeStopsHtml);
  const count = stations().length;
  if (officialOnly()) return fuelGroup('group-route', 'En la ruta', stops,
    count === 1 ? '1 avituallamiento oficial' : count + ' avituallamientos oficiales');
  const refills = S.feeding ? withPlan(() => refillsNow().length + stationRefills().length) : 0;
  const parts = [];
  if (count) parts.push(count + (count === 1 ? ' parada' : ' paradas'));
  if (refills) parts.push(refills + (refills === 1 ? ' recarga' : ' recargas'));
  // Consultar las opciones de la ruta no activa el plan de comida.
  const bottleCard = bottles || `${FA('bidones', 'Bidones', false, true)}
    <button class="btn small" type="button" data-act="feed-on" data-to="f-bidones">Activar el plan y ajustar bidones</button>${FZ}`;
  return fuelGroup('group-route', 'En la ruta', stops + bottleCard + fountainsPickerHtml() + servicesPickerHtml(),
    parts.join(' · ') || 'Sin paradas previstas');
}
/** Hoja de ruta vertical: subidas, tomas, rellenos, paradas y meta en el orden en que los encuentras, con la hora y el tiempo de cada punto. */
/** Datos de la hoja de ruta, los mismos para la sección 4 y la vista rápida. */
function hojaRutaInput(tomas) {
  const T = S.tl.total;
  return {
    distance: S.track.distance,
    climbs: S.climbs.map((c) => ({ start: c.start, end: c.end, len: c.length, gain: c.gain, avg: c.avg, cat: catOf(c), name: climbName(c) })),
    tomas: tomas.map((f) => ({ d: f.d, grams: f.grams, station: f.station?.name ?? f.station, items: f.items.map((it) => `${it.n > 1 ? `${it.n}× ` : ''}${it.food?.name || '?'}`) })),
    refills: S.feeding ? refillsNow().filter((r) => r.ms > 0 && r.ms < T).map((r) => ({ d: r.d, name: r.font || waterNameAt(r.d) })) : [],
    stations: stations(), picks: picksNow(), wps: S.wps.map((w) => ({ d: w.d, name: w.name, type: w.type })),
    walls: S.wallsWhy ? [] : S.walls || [],
    ele: (d) => R.pointAt(S.track.points, d).es,
  };
}
const KIND_SHORT = (k) => (k === 'cara' ? 'de cara' : k === 'favor' ? 'a favor' : k === 'poco' ? 'poco viento' : 'lateral');
const wallLen = (m) => (m >= 1000 ? `${km(m)} km` : `${int(Math.round(m / 10) * 10)} m`);
/** Título y detalle de una fila de la hoja de ruta (texto ya escapado) y la toma que edita, si la hay. */
function hrText(r) {
  const climb = r.ref !== undefined && r.kind.startsWith('climb') ? S.climbs[r.ref] : null, no = climb ? climbNo(climb) : '', nm = r.name ? ` · ${esc(r.name)}` : '';
  let ttl = '', det = '', edit = null;
  if (r.kind === 'start') { ttl = 'Salida'; det = bottleGroups().map((g) => `${g.n}× ${bottleText(g)}`).join(' + ') || 'Sin bidones'; }
  else if (r.kind === 'climb-start') {
    ttl = `Subida ${no} · ${R.catLabel(r.cat)}${nm}`; det = `${km(r.len)} km al ${pct(r.avg)} · +${int(r.gain)} m`;
    const cw = R.climbWatts(S.track.points, S.tl.seg, climb);
    if (cw !== null) det += ` · <span class="num">${int(cw)} W${ftpShown() && S.pace.ok?.ftp && S.pace.ftp > 0 ? ` · ${int((cw / S.pace.ftp) * 100)} % FTP` : ''}</span>`;
    if (r.wall) det += ` · incluye ${wallLen(r.wall.length)} al ${pct(r.wall.avg)} en el km ${km(r.wall.d)}${r.wall.more > 0 ? ` y ${r.wall.more} tramo${r.wall.more === 1 ? '' : 's'} más` : ''}`;
  }
  else if (r.kind === 'wall') { ttl = `Muro ${pct(r.avg)}`; det = [wallLen(r.length), r.max > r.avg + 0.005 ? `máx. ${pct(r.max)}` : '', r.n > 1 ? `${r.n} tramos` : ''].filter(Boolean).join(' · '); }
  else if (r.kind === 'climb-top') { ttl = `Cima de la subida ${no}`; det = r.ele !== null && r.ele !== undefined ? `${int(r.ele)} m` : ''; }
  else if (r.kind === 'climb') { ttl = `Repecho ${no}`; det = `${km(r.len)} km al ${pct(r.avg)} · +${int(r.gain)} m`; }
  else if (r.kind === 'toma') { ttl = r.items.map(esc).join(' + ') || 'Nada'; det = `${int(r.grams)} g de hidratos`; edit = r.ref; }
  else if (r.kind === 'station') {
    ttl = `Avituallamiento${r.name ? ` · ${esc(r.name)}` : ''}`;
    det = [r.stop > 0 ? `parada de ${r.stop} min` : '', r.water ? 'agua' : '', r.items.length ? `${r.items.map(esc).join(' + ')} · ${int(r.grams)} g` : ''].filter(Boolean).join(' · '); edit = r.tomaRef;
  } else if (r.kind === 'refill') { ttl = 'Rellenar bidones'; det = esc(r.name); }
  else if (r.kind === 'pick') { ttl = 'Coges un bidón'; det = `${r.ml} ml${r.name ? ` en ${esc(r.name)}` : ''}`; }
  else if (r.kind === 'wp') { ttl = esc(r.name || 'Waypoint'); }
  else if (r.kind === 'finish') { ttl = 'Meta'; det = `${km(S.track.distance)} km`; }
  return { ttl, det, edit };
}
function hojaRutaHtml(tomas) {
  // aquí solo las tomas (y las paradas donde se come): lo demás se ve en el perfil y en la barra de arriba
  const P = S.track.points, rows = R.hojaRutaRows(hojaRutaInput(tomas)).filter((r) => r.kind === 'toma' || (r.kind === 'station' && r.grams > 0)).map((r) => ({ ...r, ms: R.timeAt(P, S.tl.t, r.d) }));
  const tot = R.fuelTotals(tomas, foodsById(), S.tl.total, { gph: S.gph, drink: drinkObj() });
  const row = (r) => {
    const { ttl, det, edit } = hrText(r), kindTxt = KIND_SHORT;
    const meteo = '';
    return `<li class="hr-row hr-${r.kind}"><button type="button" class="hr-b" data-act="hr-go" data-d="${Math.round(r.d)}"><span class="hr-km num">KM ${km(r.d)} <i>//</i> ${hm(at(r.d))}${workLabel(routeWork(),r.d)}</span><b class="hr-t">${ttl}</b>${det ? `<small class="hr-d">${det}</small>` : ''}${meteo}</button>${edit !== null && edit !== undefined ? `<button type="button" class="hr-edit" data-act="toma-open" data-i="${edit}">Cambiar</button>` : ''}</li>`;
  };
  const lis = R.hojaRutaHours(rows, tot.hours).map((g) => {
    const sc = Math.max(g.target, g.hc) || 1, pf = Math.round((g.food / sc) * 100), pd = Math.round((g.drink / sc) * 100), pt = Math.round((g.target / sc) * 100);
    const state = !g.tomas ? 'none' : g.low ? 'low' : 'ok';
    const why = !g.tomas ? (g.drink >= 0.8 * g.target && g.target > 0 ? ' · la bebida ya cubre la hora' : ' · sin tomas') : '';
    const head = `<li class="hr-hour ${state}" aria-label="Hora ${g.h + 1}: ${int(g.food)} gramos de comida y ${int(g.drink)} de bebida, objetivo ${int(g.target)}"><span class="hr-hn num">HORA ${g.h + 1} <i>//</i> ${hm(S.start + g.h * 3600000)}</span><span class="hr-bar" aria-hidden="true"><i class="f" style="width:${pf}%"></i><i class="d" style="width:${pd}%"></i><u style="left:${pt}%"></u></span><span class="hr-hg num">${int(g.hc)} / ${int(g.target)} g${why}</span><small class="hr-hs">${int(g.food)} g de comida${g.drink > 0.5 ? ` + ${int(g.drink)} g de bebida` : ''}</small></li>`;
    return head + g.rows.map(row).join('');
  }).join('');
  return `<ol class="hr" aria-label="Hoja de ruta de la salida, hora a hora">${lis}</ol>`;
}
/** Qué ha decidido el plan inteligente: los mismos números que se ven en el resto de la sección, y lo que no ha tocado. */
function planReportHtml(m, { drink, mlh, F, runKm, holders, nB, spans, tC, naDrinkH }) {
  const g = (x) => `${int(x)} g`, li = (t) => `<li>${t}</li>`, go = (to, t) => `<button type="button" class="linkbtn small" data-act="goto" data-to="${to}">${t}</button>`;
  const hcState = { ok: 'justo el objetivo', exceso: 'por encima del objetivo', falta: 'por debajo del objetivo', bebida: `la bebida sola ya pasa del objetivo: baja los gramos de los bidones, o bebe menos` }[m.hc.state];
  const rows = [];
  rows.push(li(`<b>Hidratos:</b> objetivo ${S.gph} g/h; el plan da <b>${int(m.hc.total)} g/h</b> (${int(m.hc.food)} de comida + ${int(m.hc.drink)} de bebida), ${g(m.hc.grams)} en toda la salida: ${hcState}.`));
  const t = m.tomas, mv = t.moved ? `, ${t.moved} movida${t.moved > 1 ? 's' : ''} para no caer en una rampa o una bajada` : '';
  rows.push(li(`<b>Tomas:</b> ${t.n}${t.station ? ` (${t.station} en parada)` : ''}${mv}.${t.first ? ` La primera, en el km ${km(t.first.d)}; la última, en el km ${km(t.last.d)}.` : ''}`));
  const w = m.water, rf = w.refills.map((r) => `km ${km(r.d)}${r.name ? ` (${esc(r.name)})` : ''}`).join(', ');
  const sw = WATER_SWEAT[fluidSweat()].toLowerCase(), startN = F.bottles.filter((b) => !b.pick).length;
  rows.push(li(`<b>Agua:</b> bebes ${int(mlh)} ml/h${drinkEffort() ? ' de media, más en los tramos duros' : ''}${F.mlh ? ' (los tuyos)' : tC !== null ? ` (orientativo: ${int(tC)} °C de media y sudor ${sw})` : ' (sin previsión de temperatura: valor por defecto)'}, así que necesitas ${nf1.format(w.need / 1000)} l.${nB ? ` Bidones: ${spans.length} en total, ${Math.min(startN, spans.length)} al salir${spans.length > startN ? ` y ${spans.length - startN} más en ruta` : ''}${w.refills.length ? `. Los rellenas en ${rf}` : ''}.${w.over > 0 ? ` En la bici caben ${holders}.` : ''}${runKm !== null ? ` <span class="bad">Aun así te quedas sin agua hacia el km ${km(runKm)}${w.refills.length ? '' : ': no ha encontrado dónde rellenar'}.</span>` : ''}` : ' No llevas bidones: añade al menos uno.'}`));
  if (nB && F.bottlesMode === 'smart' && BWHY) rows.push(li(`<b>Bidones:</b> ${startN === 1 ? 'sale 1 contigo' : `salen ${startN} contigo`}, de ${BWHY.ml} ml (a ${int(mlh)} ml/h duran ${durShort(BWHY.durMin * 60000)} cada uno). Cada uno lleva ${int(F.bottles[0].hc)} g de hidratos y ${int(F.bottles[0].na)} mg de sodio${w.refills.length ? (F.refillWith === 'agua' ? '; los rellenos son de agua' : F.refillWith === 'igual' ? `; los rellenos llevan polvo: ${powderSachets()?.n ?? 0} sobres` : '') : ''}. En total la bebida te da ${int(m.hc.drink)} g/h de hidratos y ${int(naDrinkH)} mg/h de sodio; lo demás lo ponen las tomas y las pastillas.`));
  if(climateAutoMode()){const c=waterProfileNow();if(c)rows.push(li(`<b>Logística por clima:</b> ${nf1.format(c.need/1000)} l estimados por tramos. La carga y las recargas automáticas comprueban también el plan de referencia.`));else rows.push(li('<b>Clima:</b> previsión incompleta; logística provisional.'));}
  rows.push(li(`<b>Sodio:</b> ${m.na.target ? `objetivo ${int(m.na.target)} mg/h${F.naAuto ? ' (orientativo)' : ' (el tuyo)'}; el plan da ${int(m.na.perH)} mg/h.` : 'sin objetivo (salida corta o sin previsión); el plan da lo que traen la comida y la bebida.'}`));
  return `${FA('plan', 'Resumen del plan', false, true, `${int(m.hc.total)} g/h · ${m.tomas.n} toma${m.tomas.n === 1 ? '' : 's'} · ${m.water.refills.length} relleno${m.water.refills.length === 1 ? '' : 's'}`)}
    ${pvMetrics('Resumen calculado',[['Hidratos',int(m.hc.total)+' g/h'],['Tomas',m.tomas.n],['Rellenos',m.water.refills.length]])}
    <p class="hint">Ajustar · ${go('f-bidones', 'bidones')} · ${go('f-despensa', 'despensa')} · ${go('f-paradas', 'paradas')} · ${go('f-hidratos', 'objetivo de hidratos')}.</p>
    <ul class="plan-rep">${rows.join('')}</ul>${FZ}`;
}
/** Un único editor de paradas en el apartado 04, con o sin estrategia. */
function routeStopsHtml() {
  const sts = stations(), F = fuel();
  return `${FA('paradas', 'Paradas y avituallamientos', false, true, sts.length ? `${sts.length} parada${sts.length === 1 ? '' : 's'}` : '')}
    ${officialToggleHtml()}
    ${officialOnly() ? officialStopsHtml() : ordinaryStopsHtml(sts, F)}
    ${FZ}`;
}
function ordinaryStopsHtml(sts, F) {
  return `
    <div class="row"><input id="stkm" type="text" inputmode="decimal" placeholder="Km: 42, 85, 131" aria-label="Kilómetros de las paradas" style="flex:1;min-width:8rem"><button class="btn small" data-act="st-add">Añadir</button></div>
    ${sts.length ? `<ul class="mini-list stations">${sts.map((x) => `<li><div><b>${ic('flag')} ${esc(x.name)}</b><small class="muted" data-pv-stop="${x.d}">km ${km(x.d)} · ${hm(S.start + x.ms)}</small>
        <div class="strow"><label class="check"><input type="checkbox" data-stwater="${x.i}" ${x.water ? 'checked' : ''}> ${ic('drop')} Relleno</label>
        <label class="inline">Paro <select data-ststop="${x.i}" aria-label="Minutos que paras en ${esc(x.name)}">${[...new Set([...STOP_MIN, x.stop])].sort((a, b) => a - b).map((m) => `<option value="${m}" ${x.stop === m ? 'selected' : ''}>${m ? `${m} min` : 'sin parar'}</option>`).join('')}</select></label>
        <select data-stfood="${x.i}" aria-label="Comida en ${esc(x.name)}">${FOOD_AT.map(([v, l]) => `<option value="${v}" ${x.food === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
        ${x.food === 'trae' ? bringEditor(x) : ''}</div>
        <button class="btn small ghost" data-act="del-wp" data-i="${x.i}" aria-label="Quitar ${esc(x.name)}">✕</button></li>`).join('')}</ul>`
      : '<p class="hint info" data-info="paradas-vacio">Si vas a parar (un bar, una fuente, el avituallamiento de una carrera), apúntalo: rellenas los bidones allí, comes lo que indiques y el rato que pares se suma a las horas de paso.</p>'}
    ${sts.length ? `<p class="hint info" data-info="paradas-modo">«Como lo mío»: paras y la toma cae allí, con lo que llevas. «Como de lo que dan»: esa toma no sale de tus bolsillos (los gramos son lo que te toca hasta la siguiente toma). «Como otra cosa que indico»: lo que tomas en un bar o lo que te traen (arroz con pollo, un bocadillo…), con sus hidratos. El rato que pares se suma a las horas de paso de lo que viene después.${F.tomas ? ' Con tus propias tomas, los cambios de comida se ven al volver al plan automático.' : ''}</p>` : ''}`;
}
function fuelHtml(tomas) { return withPlan(() => fuelHtmlPlan(tomas)); }
const officialCapacity = () => fuel().officialCapacity ?? fuel().bottles.filter(b=>!b.pick).reduce((a,b)=>a+(+b.ml||0),0);
const officialGph = () => fuel().officialGph ?? S.gph;
function officialLegsHtml() { return withPlan(officialLegsHtmlPlan); }
function officialLegsHtmlPlan() {
  const legs=R.officialLegs(S.track.points,planTime(),planTotal(),stations(),mlPerHour(),officialGph()), cap=officialCapacity();
  const exact=d=>(d/1000).toLocaleString('es-ES',{maximumFractionDigits:3});
  return `<div class="official-legs"><div class="off-leg-head"><span>TRAMO</span><span>LÍQUIDO</span><span>HC</span></div>${legs.map((l,i)=>`<div class="off-leg ${l.ml>cap?'off-deficit':''}"><div><b class="num">${exact(l.fromD)}–${exact(l.toD)} km</b><small>${i===0?'Salida':esc(l.fromName)} → ${esc(l.toName)}</small>${l.waterUntilD!==l.toD?`<small>Agua hasta km <span class="num">${exact(l.waterUntilD)}</span></small>`:''}</div><b class="num">${int(l.ml)} ml</b><b class="num">${int(l.hc)} g</b></div>`).join('')}</div>
    ${legs.some(l=>l.ml>cap)?`<p class="bad">Hay tramos que superan la capacidad indicada de <span class="num">${int(cap)} ml</span>. Comprueba los suministros antes de salir.</p>`:''}
    <p class="hint">Cantidades de logística según los valores configurados y el horario ${S.exp?.engine?'de '+engineName():'conservador'}, incluidas las paradas. Confirma la disponibilidad de comida y agua con la organización.</p>`;
}
const officialToggleHtml = () => `<label class="check official-toggle"><input type="checkbox" data-official-only ${officialOnly()?'checked':''}> <b>Fijar avituallamientos oficiales</b></label>`;
function officialStopsHtml() {
  const exact=d=>String(d/1000);
  return `<div class="official-panel"><p class="hint">Solo cuentan los avituallamientos oficiales sin origen OSM. Las fuentes y recogidas automáticas quedan excluidas; tus ajustes anteriores se conservan.</p>
    <div class="official-settings"><label>Líquido (ml/h)<input type="number" min="1" step="1" data-official-rate="officialMlh" value="${Math.round(mlPerHour())}"></label><label>HC (g/h)<input type="number" min="0" step="1" data-official-rate="officialGph" value="${officialGph()}"></label><label>Capacidad (ml)<input type="number" min="0" step="1" data-official-rate="officialCapacity" value="${officialCapacity()}"></label></div>
    ${plannerPage==='f-paradas'?waterStatusHtml(true):''}
    <div class="row"><input id="stkm" type="text" inputmode="decimal" placeholder="42, 85, 120" aria-label="Kilómetros de avituallamientos oficiales"><button class="btn small" data-act="st-add">Añadir</button></div>
    <p class="hint">Separa los km con punto y coma o coma y espacio. Puedes introducir decimales.</p>
    ${stations().map(x=>`<div class="official-stop"><div class="official-stop-title"><b>${esc(x.name)}</b><button type="button" class="linkbtn" data-act="del-wp" data-i="${x.i}" aria-label="Quitar ${esc(x.name)}">×</button></div><small class="muted" data-pv-stop="${x.d}"></small><div class="official-settings"><label>Km<input type="number" min="0.001" step="0.001" data-official-km="${x.i}" value="${exact(x.d)}"></label><label>Parada (min)<input type="number" min="0" max="180" step="1" data-ststop="${x.i}" value="${x.stop}"></label><label class="check"><input type="checkbox" data-stwater="${x.i}" ${x.water?'checked':''}> Agua</label></div></div>`).join('')}
    </div>
    ${plannerPage==='f-paradas'?waterComparisonHtml():''}`;
}
function officialPanelHtml() {
  const hrs = planTotal() / 3600000;
  return `<div class="score pv-priority" role="group" aria-label="Objetivo y total de la salida"><div class="sc"><span class="eyebrow">Objetivo</span><b class="num">${officialGph()} g/h</b><small>de hidratos</small></div><div class="sc"><span class="eyebrow">Total</span><b class="num">${int(officialGph()*hrs)} g · ${nf1.format(mlPerHour()*hrs/1000)} l</b><small>Modo oficial</small></div></div>
    ${onRouteHtml()}
    ${conservativeNote()}
    ${waterStatusHtml(true)}
    <div class="official-panel"><h4>Inventario por tramos</h4>${officialLegsHtml()}</div>`;
}
function fuelHtmlPlan(tomas) {
  if (officialOnly()) return officialPanelHtml();
  const F = fuel(), byId = foodsById(), T = S.tl.total, P = routePantry();
  const drink = drinkObj(), tot = R.fuelTotals(tomas, byId, T, { gph: S.gph, drink });
  const target = (S.gph * T) / 3600000, pctHc = Math.min(130, Math.round((tot.hc / (target || 1)) * 100));
  const hrs = T / 3600000, mlh = mlPerHour(), tC = meanTemp();
  const runKm = drink.runOut !== null ? R.distAtTime(S.track.points, S.tl.t, drink.runOut) : null;
  const sts = stations(), stRef = stationRefills();
  // el próximo avituallamiento antes de quedarte sin agua en el que no rellenas: se propone marcarlo
  const stNext = runKm !== null ? sts.filter((x) => !x.water && x.d < runKm).pop() : null;
  const used = [...refillsNow(), ...stRef, ...picksNow()].map(r=>r.d);
  const fNext = runKm !== null ? R.refillCandidates(fountains(), avoided, runKm, used).sort((a,b)=>b.d-a.d)[0] : null;
  const opts = [[40, 'Rodaje suave', '40 g/h'], [80, 'Ritmo de marcha', '80 g/h'], [100, 'Competición / Ultra', '100 g/h o más']];
  const drinks = P.filter((f) => f.kind === 'bebida'), eatable = P.filter((f) => f.kind !== 'bebida');
  const onFoods = eatable.filter((f) => f.on);
  const bottleHc = F.bottles.filter((b) => !(b.pick && b.pick.d >= S.track.distance)).reduce((a, b) => a + b.hc, 0), hDrink = mlh > 0 ? drink.capacity / mlh : 0, hcPerH = hDrink > 0 ? bottleHc / hDrink : 0;
  const naH = tot.na / hrs;
  const planOn = SMART_SHOWN === S.id && !F.tomas && !F.hourOn && drinkMode() === 'smart';
  const planHtml = planOn ? planReportHtml(R.planSummary({ gph: S.gph, hrs, totHc: tot.hc, drinkHc: drink.hcAt(T), tomas, need: drink.need, carried: drink.carried, capacity: drink.capacity, over: drink.over, runOut: drink.runOut, refills: [...refillsNow(), ...stRef].map((r) => ({ d: r.d, name: r.font || '' })), naTarget: naTargetNow(), naTotal: tot.na }), { drink, mlh, F, runKm, holders: F.holders || 2, nB: F.bottles.filter((b) => !(b.pick && b.pick.d >= S.track.distance)).length, spans: R.bottleSpans(drink, T).filter((x) => !x.dry), tC, naDrinkH: drink.naAt(T) / hrs }) : '';
  const naRef = tC !== null ? R.sodiumRange(tC, sweatKind(), T / 60000, fluidSweat()) : null;
  const holders = F.holders || 2, b0 = F.bottles.find((b) => !b.pick) || F.bottles[0];
  const nB = F.bottles.filter((b) => !(b.pick && b.pick.d >= S.track.distance)).length, xSug = drink.over > 0 ? suggestWaterKm() : 0;
  const naOn = !!F.naAuto, naAuto = naOn && !!naRef && !naRef.skip, naT = naOn ? (naAuto ? naRef.mid : null) : F.naTarget;
  // tomas propias que aún llevan alimentos que ya no marcas en la despensa
  const stale = F.tomas ? [...new Set(F.tomas.flatMap((x) => x.items).filter((it) => it.id !== R.AVIT_FOOD.id && it.id !== 'gen' && !byId[it.id]?.on).map((it) => it.food?.name || byId[it.id]?.name || 'un alimento'))] : [];
  // lista para llevar: unidades por alimento
  const need = {};
  for (const tk of tomas) for (const it of tk.items) { const k = it.food?.id || it.id; if (k === R.AVIT_FOOD.id) continue; need[k] = need[k] || { f: it.food || byId[it.id], n: 0 }; need[k].n += it.n; }
  const pack = Object.values(need).filter((x) => x.f).sort((a, b) => b.n - a.n);
  const hp = hourPat(), hpOn = !!F.hourOn, hpUse = hpOn && !F.tomas && hp.slots.some((x) => x.items.some((i) => byId[i.id]?.on));
  const hpHc = hp.slots.reduce((a, sl) => a + sl.items.reduce((b, it) => b + (byId[it.id]?.on ? byId[it.id].hc || 0 : 0) * it.n, 0), 0);
  const hpGone = [...new Set(hp.slots.flatMap((x) => x.items).filter((it) => !byId[it.id]?.on).map((it) => byId[it.id]?.name || 'un alimento borrado'))];
  const hourHtml = `${FA('hora', 'Mi hora tipo', false, false, !hpOn ? 'sin usar' : !hpUse ? 'no se aplica' : `${hp.slots.length} toma${hp.slots.length === 1 ? '' : 's'} cada hora`)}
    ${pvMetrics('Patrón por hora',[['Hora tipo',hpUse?'Activa':hpOn?'Sin aplicar':'Inactiva'],['Tomas por hora',hp.slots.length],['HC de comida',int(hpHc)+' g']])}
    <label class="check"><input type="checkbox" data-hour="on" ${hpOn ? 'checked' : ''}> Usar lo que tomo cada hora (se repite toda la salida)</label>
    ${hpOn ? `<div class="info-line"><button class="chipbtn" data-act="hour-add-slot">+ Añadir una toma a la hora</button><span data-info-anchor="hora-min10"></span></div>
      <div class="hslots">${hp.slots.map((sl, k) => `<div class="hslot"><div class="hs-h"><label class="inline">A los <select data-hmin="${k}" aria-label="Minuto de la toma ${k + 1}">${Array.from({ length: 12 }, (_, m) => m * 5).concat(sl.min % 5 ? [sl.min] : []).sort((x, y) => x - y).map((m) => `<option value="${m}" ${sl.min === m ? 'selected' : ''} ${m !== sl.min && hp.slots.some((o) => o.min === m) ? 'disabled' : ''}>${m}${m !== sl.min && hp.slots.some((o) => o.min === m) ? ' (ya usado)' : ''}</option>`).join('')}</select> min</label>
        <button class="chipbtn" data-act="hour-del-slot" data-s="${k}">Quitar esta toma</button></div>
        <ul class="hitems">${sl.items.map((it, i) => `<li><span>${byId[it.id] ? foodIc(byId[it.id]) : ''} ${esc(byId[it.id]?.name || it.id)}${byId[it.id]?.on ? '' : ' <small class="muted">(no lo marcas)</small>'}</span><span class="hstep"><button class="chipbtn" data-act="hour-step" data-s="${k}" data-i="${i}" data-d="-1" aria-label="Una unidad menos">−</button><b>${it.n}</b><button class="chipbtn" data-act="hour-step" data-s="${k}" data-i="${i}" data-d="1" aria-label="Una unidad más">+</button></span></li>`).join('') || '<li class="muted">Elige qué tomas a ese minuto.</li>'}</ul>
        <label>Añadir alimento<select data-hadd="${k}"><option value="">Elige…</option>${onFoods.map((f) => `<option value="${esc(f.id)}">${esc(f.name)}</option>`).join('')}</select></label></div>`).join('')}</div>
      ${(() => { const m = hp.slots.map((x) => x.min).sort((a, b) => a - b); let best = 60; for (let q = 0; q < m.length; q++) { const nx = m[(q + 1) % m.length], d = m.length > 1 ? (q + 1 < m.length ? nx - m[q] : nx + 60 - m[q]) : 60; if (d < best) best = d; } return m.length > 1 && best < 5 ? `<p class="warn-inline">Tienes dos tomas a menos de 5 minutos: en la barra de tomas quedan casi juntas. Sepáralas si quieres comer una detrás de otra con calma.</p>` : ''; })()}
      ${hp.slots.some((x) => x.min < 10) ? '<p class="hint info" data-info="hora-min10">En la primera hora no se pone ninguna toma antes del minuto 10 (acabas de salir); a partir de la segunda hora sí salen. Tampoco se pone ninguna en los últimos 10 minutos.</p>' : ''}
      ${hp.slots.length ? `<p class="hint">Cada hora: <b>${int(hpHc)} g</b> de comida${hcPerH ? ` + unos ${int(hcPerH)} g/h de bebida` : ''} = <b>${int(hpHc + hcPerH)} g</b> de tu objetivo de ${S.gph} g/h.</p>` : '<p class="hint">Añade una toma y los alimentos que sueles tomar a ese minuto de cada hora (por ejemplo, a los 15 min, 2 dátiles).</p>'}
      ${hpGone.length ? `<p class="warn-inline">Tu hora tipo lleva ${esc(hpGone.join(', '))}, que no marcas en la despensa: no se cuenta.</p>` : ''}
      ${F.tomas ? '<p class="warn-inline">Estás usando tus tomas a mano: la hora tipo no se aplica hasta que actualices la estrategia en la portada.</p>' : (hpUse && !tomas.length ? '<p class="warn-inline">Salida corta: tu hora tipo no llega a aplicarse.</p>' : '')}
      <label class="check"><input type="checkbox" data-hour="terrain" ${hp.terrain ? 'checked' : ''}> Mover cada toma hasta 8 min para no caer en una bajada ni en una rampa dura</label>` : '<p class="hint">Si solo llevas dos o tres alimentos, defines una hora y se repite: así sabes qué toca a cada minuto.</p>'}`;
  const repartoFA = `${FA('reparto', 'Reparto de las tomas', false, false, F.tomas ? 'a mano' : hpUse ? 'con tu hora tipo' : S.feedMode === 'smart' ? 'reparto inteligente' : `cada ${S.every} min`)}`;
  const nT = `${tomas.length} toma${tomas.length === 1 ? '' : 's'} · ${int(tot.hc)} g`;
  const fbSt = F.tomas ? `<span class="fb-st edit">Editado a mano: tus cambios de despensa y de objetivo no llegan a las tomas hasta que actualices la estrategia en la portada. Sus horas no se mueven si cambia el tiempo de la ruta (paradas, viento).</span>`
    : TAC_AT[S.id] ? `<span class="fb-st">TactikVelo creado ${hm(TAC_AT[S.id])} · ${nT}</span>` : `<span class="fb-st">Plan al día · ${nT}</span>`;
  const score = `
    <div class="score pv-priority" role="group" aria-label="Objetivo y total de la salida"><div class="sc"><span class="eyebrow">Objetivo</span><b class="num">${S.gph} g/h</b><small>de hidratos</small></div><div class="sc"><span class="eyebrow">Total</span><b class="num">${int(tot.hc)} g · ${nf1.format(drink.need / 1000)} l</b><small>${int(tot.na)} mg de sodio</small></div></div>
    ${conservativeNote()}`;
  const settings = `${mealSummary()}
    ${FA('hidratos', 'Hidratos por hora', false, true, `${S.gph} g/h`)}
    ${pvMetrics('Objetivo de hidratos',[['Objetivo',S.gph+' g/h'],['Plan actual',hrs>0?nf1.format(tot.hc/hrs)+' g/h':'—'],['Total previsto',int(tot.hc)+' g']])}
    <div class="opts">${opts.map(([v, a, b]) => `<button data-gph="${v}" class="${S.gph === v ? 'on' : ''}"><b>${a}</b><small>${b}</small></button>`).join('')}
      <button data-act="gph-manual" class="${![40, 80, 100].includes(S.gph) ? 'on' : ''}"><b>${S.gphAuto && ![40, 80, 100].includes(S.gph) ? 'Según tu ritmo' : 'Manual'}</b><small>${![40, 80, 100].includes(S.gph) ? `${S.gph} g/h` : 'Tu cantidad'}</small></button></div>
    ${carbHtml()}
    <p class="hint info" data-info="tactica">Un toque y el plan se rehace: tomas, bebida y bidones. El sodio sale de la temperatura de la ruta, no de la intensidad.</p>

    ${FA('despensa', 'Tu despensa', false, false, `${onFoods.length} alimento${onFoods.length === 1 ? '' : 's'}`)}
    ${pvMetrics('Existencias',[['Alimentos elegidos',onFoods.length],['Cantidades',F.onlyStock?'Limitadas':'Libres']])}
    <button type="button" class="btn block" data-act="route-habits">Bidón y geles · ${esc(habitsSummary(F))}</button>
    <p><button class="linkbtn small" data-act="pantry-edit">Elegir y editar</button><span data-info-anchor="despensa"></span></p>
    <label class="check"><input type="checkbox" id="onlystock" ${F.onlyStock ? 'checked' : ''}> Planificar solo con las unidades que llevo</label>
    ${eatable.some((f) => f.on)
      ? `<div class="pantry">${eatable.filter((f) => f.on).map((f) => `<div class="food on"><span class="fi">${foodIc(f)}</span><span><b>${esc(f.name)}</b><small>${f.hc ? `${f.hc} g HC` : f.kind === 'sales' ? `${f.na} mg sodio` : f.caf ? `${f.caf} mg cafeína` : 'sin cantidad'}</small></span><button class="food-x" data-act="pantry-toggle" data-id="${esc(f.id)}" aria-label="Quitar ${esc(f.name)} de la despensa">✕</button></div>`).join('')}</div>
        <p class="hint info" data-info="despensa">Solo salen los que llevas. El plan los reparte por ti. Con «Elegir y editar» añades, cambias nombres y gramos, o quitas alimentos.</p>`
      : '<p class="warn-inline">No has elegido ningún alimento: el plan solo repartirá la bebida. Pulsa «Elegir y editar» para escoger lo que llevas.</p>'}
    ${eatable.some((f) => f.on && !f.hc && f.kind !== 'sales' && f.kind !== 'cafeina') ? '<p class="warn-inline">Hay alimentos sin gramos: no suman a tu nutrición. Ponlos en «Elegir y editar».</p>' : ''}
    ${F.onlyStock && hpUse ? (() => { const use = {}; for (const tm of tomas) for (const it of tm.items || []) use[it.id] = (use[it.id] || 0) + it.n; const over = Object.entries(use).filter(([id, n]) => n > (+F.stock?.[id] || 0)).map(([id, n]) => `${esc(byId[id]?.name || 'un alimento borrado')}: ${n} y llevas ${+F.stock?.[id] || 0}`); return over.length ? `<p class="warn-inline">Con tu hora tipo no se limita a lo que llevas. Gastas más de lo que cargas: ${over.join('; ')}.</p>` : ''; })() : ''}
    ${F.onlyStock ? `<div class="stock">${eatable.filter((f) => f.on).map((f) => `<div class="carry"><b>${foodIc(f)} ${esc(f.name)}</b><span class="stepper"><button class="icon-btn" data-act="stock" data-id="${esc(f.id)}" data-n="-1">−</button><b>${F.stock[f.id] || 0}</b><button class="icon-btn" data-act="stock" data-id="${esc(f.id)}" data-n="1">+</button></span></div>`).join('')}</div>` : ''}

    ${hourHtml}
    ${repartoFA}
    ${pvMetrics('Reparto previsto',[['Modo',F.tomas?'Manual':hpUse?'Hora tipo':S.feedMode==='smart'?'Auto':S.every+' min'],['Tomas',tomas.length],['Total',int(tot.hc)+' g']])}
    ${workConfig().enabled?'<p class="hint">El reparto base define el inventario. La modalidad elegida ajusta los avisos conservando las cantidades configuradas.</p>':''}
    ${hpUse ? '<p class="hint">Con tu hora tipo no se usa el reparto automático.</p>' : `    <div class="seg narrow"><button data-feedmode="smart" class="${S.feedMode === 'smart' ? 'on' : ''}">Inteligente</button><button data-feedmode="manual" class="${S.feedMode === 'manual' ? 'on' : ''}">Cada X min</button></div>
    <label style="flex-direction:row;align-items:center;gap:.6rem">Una toma cada <select id="every">${[20, 30, 40, 45, 60].map((m) => `<option value="${m}" ${S.every === m ? 'selected' : ''}>${m} min</option>`).join('')}</select></label>`}
    ${hpUse ? '' : `<details class="more"><summary>Cómo se prepara el inventario</summary><p class="hint">La primera toma a los 25 minutos y después cada ${S.feedMode === 'smart' && S.fuelCad ? S.fuelCad : S.every} minutos${S.feedMode === 'smart' ? (S.fuelCad && S.fuelCad !== S.every ? ` (ajustado a lo que llevas, para repartir unidades enteras; tú tienes puesto ${S.every})` : '') + '. Cada toma va donde mejor sienta: rodando en llano o en una bajada suave, y unos 5 a 30 minutos antes de un puerto largo, para llegar con energía. Se mueve (hasta unos 20 minutos) para no caer en una bajada rápida ni en una rampa dura, y los huecos quedan parejos' : ''}. En cada toma elige hasta dos alimentos distintos de tu despensa (y hasta cuatro unidades, si hace falta repetir) para llegar a ${S.gph} g/h, contando lo que bebes; lo que falte o sobre pasa a la siguiente. Sólidos solo en los primeros dos tercios y en llano (si solo llevas sólidos, también en subida y al final); geles en las subidas y al final; cafeína a partir de la mitad (como mucho ${int(cafMax())} mg); no repite el mismo alimento dos tomas seguidas; si marcas pastillas de sales, las reparte para llegar a tu objetivo de sodio (o, sin objetivo, una cada hora con calor y cada hora y media si no). Valores orientativos: ajústalos a lo que toleras entrenando.</p></details>`}
    ${F.tomas ? '<p class="hint">Estás usando tus propias tomas. <button class="linkbtn" data-act="fuel-auto">Volver al plan automático</button></p>' : ''}
    ${stale.length ? `<p class="warn-inline">Tus tomas aún llevan ${esc(stale.join(', '))}, que ya no marcas en la despensa. Actualiza la estrategia en la portada para rehacerlo, o vuelve a marcarlos en tu despensa. <button class="linkbtn small" data-act="pantry-edit">Elegir y editar</button></p>` : ''}
    ${F.tomas ? '' : `<p class="hint">${onFoods.length ? `Plan montado solo con lo que llevas: ${esc(onFoods.map((f) => f.name).join(', '))}${bottleHc ? ` y ${int(bottleHc)} g en los bidones` : ''}.` : `No has marcado ningún alimento: el plan solo cuenta con ${bottleHc ? `los ${int(bottleHc)} g de los bidones` : 'la bebida'}. Márcalos en tu despensa. <button class="linkbtn small" data-act="pantry-edit">Elegir y editar</button>`}</p>`}
    ${FZ}`;
  const bottles = `${FA('bidones', 'Bidones', false, true, `${F.bottles.length} ${F.bottles.length === 1 ? 'bidón' : 'bidones'} · ${nf1.format(drink.need / 1000)} l`)}
    
    <div class="wm-setting-group" data-wm-setting="basic">
      <div class="wm-basic-mode">${bottlesSmart()? `<label class="inline">Tamaño habitual <select data-fuel="bottleSize" aria-label="Tamaño de tus bidones">${[500,600,750,950].map(v=>`<option value="${v}" ${(F.bottleSize||600)===v?'selected':''}>${v} ml</option>`).join('')}</select></label>`:'<button type="button" class="btn small" data-act="bottles-smart">Volver a bidones automáticos</button>'}
    <label class="inline">Sitios para bidón en la bici <select data-fuel="holders">${[1, 2, 3, 4, 5, 6].map((n) => `<option value="${n}" ${holders === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
    <div class="wm-bottle-list">${F.bottles.map((b, k) => `<div class="wm-bottle"><div class="wm-bottle-main"><b>Bidón ${k + 1}<small>${b.pick?`km ${km(b.pick.d)}`:'Salida'}</small></b>
      <label>Tamaño<select data-bottle="ml" data-i="${k}" aria-label="Tamaño del bidón ${k + 1}">${[...new Set([500, 600, 750, 950, b.ml])].sort((x, y) => x - y).map((v) => `<option value="${v}" ${b.ml === v ? 'selected' : ''}>${v} ml</option>`).join('')}</select></label><button class="chipbtn" data-act="bottle-del" data-i="${k}" aria-label="Quitar el bidón ${k + 1}">Quitar</button></div><details class="setup-details wm-bottle-extra" data-sec="wm-bottle-${k}" ${isOpen(`wm-bottle-${k}`)?'open':''}><summary>Contenido y recogida</summary><div class="wm-bottle-extra-fields">
      <label>Hidratos<span class="unit"><input type="number" data-bottle="hc" data-i="${k}" value="${b.hc}" min="0" max="250" step="1" inputmode="numeric" aria-label="Gramos de hidratos del bidón ${k + 1}"> g</span></label>
      <label>Sodio<span class="unit"><input type="number" data-bottle="na" data-i="${k}" value="${b.na}" min="0" max="3000" step="10" inputmode="numeric" aria-label="Miligramos de sodio del bidón ${k + 1}"> mg</span></label>
      <label class="bpick">Lo llevo<select data-bpick="${k}" aria-label="Cuándo coges el bidón ${k + 1}"><option value="start" ${!b.pick ? 'selected' : ''}>al salir</option>${sts.map((x) => `<option value="st:${Math.round(x.d)}" ${b.pick && Math.abs(b.pick.d - x.d) < 300 ? 'selected' : ''}>lo cojo en ${esc(x.name)} (km ${km(x.d)})</option>`).join('')}<option value="km" ${b.pick && !sts.some((x) => Math.abs(b.pick.d - x.d) < 300) ? 'selected' : ''}>lo cojo en un km que indico</option></select></label>
      ${b.pick && !sts.some((x) => Math.abs(b.pick.d - x.d) < 300) ? `<label class="bpick">Km<span class="unit"><input type="number" data-bpickkm="${k}" value="${(b.pick.d / 1000).toFixed(1)}" min="0.5" max="${(S.track.distance / 1000).toFixed(1)}" step="0.5" inputmode="decimal" aria-label="Km donde coges el bidón ${k + 1}"> km</span></label>` : ''}
      ${b.pick && b.pick.d >= S.track.distance ? '<small class="warn-inline">Ese km está después de la meta: el bidón no cuenta.</small>' : ''}
      <small class="muted bnote">${b.auto === false ? 'Sodio puesto por ti (0 si lo tomas aparte, en cápsulas)' : 'Sodio automático: unos 10 mg por g de hidratos'}</small>
      </div></details></div>`).join('')}</div>
    <div class="row"><button class="chipbtn" data-act="bottle-add" ${F.bottles.length >= 6 ? 'disabled' : ''}>+ Añadir bidón</button></div>
    ${drink.over > 0 ? `<p class="warn-inline">Solo caben ${holders} en la bici y has puesto ${holders + drink.over} al salir. Ajusta los bidones de salida o marca su recogida.</p>
      <div class="row"><button class="btn small" data-act="over-refill">Son rellenos: rellenar en el km ${km(xSug)}</button><button class="btn small ghost" data-act="over-pick">Los cojo en el km ${km(xSug)}</button></div>` : ''}
      <details class="more bsets" data-sec="bsets" ${S.open.bsets ? 'open' : ''}><summary>Contenido común y rellenos<span data-info-anchor="bidon-campos"></span></summary><p class="hint info" data-info="bidon-campos">Abre «Contenido y recogida» en cada bidón si quieres editar sus datos individuales.</p>
    
    ${F.bottles.length ? `<div class="lbl">Los mismos hidratos en todos</div><div class="chipsrow">${[0, 30, 60, 90, 120].map((g) => `<button class="chipbtn" data-act="bottle-all" data-g="${g}">${g} g</button>`).join('')}</div>` : ''}
    <label>Al rellenar, los bidones llevan<select data-fuel="refillWith"><option value="igual" ${F.refillWith === 'igual' ? 'selected' : ''}>Lo mismo que al salir</option><option value="agua" ${F.refillWith === 'agua' ? 'selected' : ''}>Solo agua (lo demás, en las tomas)</option>${drinks.filter((f) => f.id !== 'agua').map((f) => `<option value="${esc(f.id)}" ${F.refillWith === f.id ? 'selected' : ''}>${esc(f.name)}</option>`).join('')}</select></label>
    </details>
    </div>
    <div class="wm-setting-group" data-wm-setting="refills">
      <div class="refadd"><label>Kilómetro de relleno<span class="unit"><input id="refill-km" type="number" min="0.5" max="${(S.track.distance / 1000).toFixed(1)}" step="0.5" inputmode="decimal" placeholder="p. ej. 40" style="width:5rem"> km</span></label>
      <button class="btn small" data-act="refill-pick">+ Añadir relleno</button></div>
      ${(() => {
      const sm = drinkMode() === 'smart', w = sm ? smartWaterNow() : null;
      const warns = !w ? '' : w.warnings.map((x) => x.kind === 'sin-fuente' ? `<li class="warn-inline">Sin punto de agua conocido hacia el km ${km(runKm ?? R.distAtTime(S.track.points, S.tl.t, x.ms))}: busca un pueblo, un bar o una gasolinera${S.fountains ? '' : ', o busca antes las fuentes en el bloque «Fuentes de agua»'}.</li>` : '<li class="warn-inline">Entre rellenos tus bidones no llegan: añade bidones o pon más grandes.</li>').join('');
      return `<div class="smartbar"><div class="info-line"><div class="seg narrow" role="group" aria-label="Cómo se reparte el agua"><button type="button" data-act="drinkmode" data-v="smart" class="${sm ? 'on' : ''}">Automática</button><button type="button" data-act="drinkmode" data-v="manual" class="${sm ? '' : 'on'}">Planificada</button></div><span data-info-anchor="rellenos"></span></div>
      <p class="hint info" data-info="rellenos">${sm ? 'La app busca dónde recargar antes de agotar el agua. Los puntos sin comprobar son provisionales.' : 'Elige dónde recargar y comprueba la disponibilidad.'}</p>${warns ? `<ul class="plain">${warns}</ul>` : ''}</div>`;
    })()}
      
    <ul class="mini-list">${refillsNow().map((r, i) => `<li><div><b>${ic('drop')} ${r.font ? esc(r.font) : 'Relleno'}</b><small class="muted">${hm(S.start + r.ms)} · con ${esc(refillName())}</small></div><span class="unit"><input type="number" data-refkm="${i}" value="${(r.d / 1000).toFixed(1)}" min="0.5" max="${(S.track.distance / 1000).toFixed(1)}" step="0.5" inputmode="decimal" aria-label="Km del relleno ${i + 1}" style="width:5rem"> km</span><button class="btn small ghost" data-act="refill-del" data-i="${i}" aria-label="Quitar el relleno ${i + 1}">✕</button></li>`).join('')}${stRef.map((x) => `<li><div><b>${ic('flag')} ${esc(x.name)}</b><small class="muted">${hm(S.start + x.ms)} · parada en el km ${km(x.d)}: se cuenta como relleno</small></div></li>`).join('')}</ul>
    ${!refillsNow().length && !stRef.length ? `<p class="hint">${drinkMode() === 'smart' ? (drink.runOut!==null?'No se ha encontrado un relleno adecuado antes del déficit.':'Con el plan actual no hace falta rellenar.') : 'Todavía no has marcado dónde rellenas. Añade una fuente o un km y la app calcula dónde se acaba el agua.'}</p>` : ''}
    <p class="hint">Las fuentes de OpenStreetMap no son una garantía de agua disponible. Confirma su estado y potabilidad; los puntos dudosos no se añaden automáticamente.</p>
    </div>
    <div class="wm-setting-group" data-wm-setting="analysis">
      ${waterStatusHtml(true)}
      ${waterLegsHtml()}${failureHtml()}
    </div>
    <div class="wm-setting-group" data-wm-setting="salts">
      <div class="nasum wm-salts">
        <p><b>Llevas ${int(naH)} mg/h de sodio</b> · ${int(tot.na)} mg en la salida${naT && !(naOn && naRef?.skip) ? ` · ${Math.round(100 * tot.na / (naT * hrs))} % del objetivo` : ''}</p>
        <div class="nabar" role="img" aria-label="Reparto del sodio: bebida ${int(tot.naDrink)} mg, comida ${int(tot.naFood)} mg, pastillas ${int(tot.naSalts)} mg">${[['d', tot.naDrink], ['f', tot.naFood], ['s', tot.naSalts]].filter(([, v]) => v > 0).map(([k, v]) => `<i class="${k}" style="flex:${v}"></i>`).join('')}</div>
        <p class="hint nalegend"><span><i class="d"></i>Bebida ${int(tot.naDrink)} mg</span><span><i class="f"></i>Comida ${int(tot.naFood)} mg</span><span><i class="s"></i>Pastillas ${int(tot.naSalts)} mg</span></p>
        <p class="hint">${naRef ? (naRef.skip ? 'En salidas de menos de 90 minutos normalmente no hace falta añadir sal.' : `Referencia con tu sudoración y ${int(tC)} °C de media: <b>${naRef.lo}–${naRef.hi} mg/h</b>${naRef.part ? ' (la parte baja, porque son menos de 3 h)' : ''}.`) : (!S.wxErr && (S.wxLoading || !S.wx) ? 'Cargando la previsión…' : 'Sin previsión de temperatura: pon tú el objetivo de sodio.')}</p>
        ${naAuto && naH < naRef.lo ? '<p class="hint">Vas por debajo de la referencia. Marca pastillas de sales en tu despensa y el plan las reparte, o sube el sodio de los bidones. <button class="linkbtn small" data-act="pantry-edit">Abrir despensa</button></p>' : (!naOn && naT && naH < naT * 0.85 ? '<p class="warn-inline">No llegas al sodio que quieres: súbelo en los bidones o añade pastillas de sales en tu despensa. <button class="linkbtn small" data-act="pantry-edit">Abrir despensa</button></p>' : '')}
        <details class="more"><summary>Cómo se calculan las sales</summary><p class="hint">Dependen de cuánto sudas, de lo salado que es tu sudor, de la temperatura media prevista y de la duración. Si te quedan marcas blancas en el maillot o el sudor te escuece en los ojos, elige «Mucha» sal. Es un punto de partida: pruébalo en salidas largas.</p><p class="hint">Cuenta lo que bebes durante la salida, no lo que comas en los avituallamientos. Si disuelves una pastilla en el bidón, pon su sodio en el bidón y quítala de la despensa para no contarla dos veces.</p></details>
      </div>
    </div>
    ${FZ}`;
  const route = onRouteHtml(bottles);
  const warning = runKm === null ? '' : `<button class="linkbtn bad" data-act="goto" data-to="f-bidones">Falta agua a partir del km ${km(runKm)} · Revisar bidones</button>`;
  if (S.view === 'sencilla' && !pvFood.includes(plannerPage)) return score + warning + route;
  const result = `${FA('totales', 'Totales', false, true, `${int(tot.hc)} g de hidratos`)}
    <div class="fuelsum">
      ${pvMetrics('Totales de la salida',[['Hidratos',int(tot.hc)+' g'],['Cafeína',int(tot.caf)+' mg'],['Tomas',tomas.length]])}
      <div class="hcbar"><i style="width:${Math.min(100, pctHc)}%" class="${pctHc < 85 ? 'lo' : pctHc > 115 ? 'hi' : ''}"></i></div>
      <p><b>${int(tot.hc)} g</b> de hidratos de ${int(target)} g (${pctHc} %) · ${nf1.format(tot.hc / hrs)} g/h</p>
      ${bottleHc ? `<p class="hint">Bebida: ${int(bottleHc)} g en los bidones, unos ${int(hcPerH)} g/h mientras duran (${nf1.format(hDrink)} h).</p>` : ''}
      ${hcPerH > S.gph * 1.05 ? `<p class="warn-inline">Solo con la bebida tomas unos ${int(hcPerH)} g/h, más que tu objetivo de ${S.gph} g/h: baja los gramos de los bidones o bebe más despacio.</p>` : ''}

      <p class="hint">El sodio y las sales están en <button type="button" class="linkbtn small" data-act="goto" data-to="f-bidones">Bidones y fuentes</button></p>
      ${tot.low.length ? `<p class="warn-inline">Te quedas corto en la hora ${tot.low.map((h) => `${h + 1}ª`).join(', ')} (menos del 80 % de lo previsto).</p>` : ''}
      ${tot.caf > cafMax() ? `<p class="warn-inline">Más de ${int(cafMax())} mg de cafeína: mucho para una sola salida.</p>` : ''}
    </div>
    ${FA('tomas', 'Tus tomas, una por una', false, false, `${tomas.length} toma${tomas.length === 1 ? '' : 's'}`)}
    ${pvMetrics('Tomas de la ruta',[['Tomas',tomas.length],['Primera',tomas.length?hm(S.start+tomas[0].ms):'—'],['Última',tomas.length?hm(S.start+tomas.at(-1).ms):'—']])}
    ${feedTimelineHtml(tomas, F)}
    <label class="check"><input type="checkbox" id="feedmap" ${S.feedOnMap ? 'checked' : ''}> Ver las tomas en el perfil (en el mapa, con el botón de capas)</label>
    <button class="btn" data-act="toma-add">+ Añadir una toma</button>
    ${hojaRutaHtml(tomas)}

    ${FA('lista', 'Inventario de salida', false)}
    ${invHtml(invData())}
    <p class="hint info" data-info="guia-alimentos">Guía orientativa: los gramos son los habituales de cada alimento; cámbialos por los de tu marca en «Elegir y editar». El sodio y lo que bebes varían mucho de una persona a otra.</p>
    ${FZ}`;
  return `${score}${warning}
    ${plannerPage==='sec-avit'?'<div class="pv-links pv-explore">'+plannerButton('!work-settings','Nutrición')+plannerButton('f-despensa','Existencias')+plannerButton('f-lista','Inventario')+'</div>':''}
    <div class="fuelbar">${undoOk() ? `<button class="btn small ghost" data-act="smart-undo">Deshacer</button>` : ''}${fbSt}</div>
    ${planHtml}
    ${fuelGroup('group-settings', 'Ajustes del plan', settings, S.gph+' g/h · '+int(mlh)+' ml/h')}
    ${route}
    ${fuelGroup('group-result', 'Resultado', result, tomas.length+(tomas.length===1 ? ' toma' : ' tomas')+' · '+int(tot.hc)+' g de hidratos')}
    <button class="linkbtn" data-act="feed-off">Quitar el avituallamiento</button>`;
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
/** Editor de la despensa: gramos de cada alimento, usarlo o no, añadir los tuyos y volver a los de fábrica. */
function pantrySheet() {
  const keep = dialog.querySelector('.sheet')?.scrollTop || 0;
  dialog.innerHTML = `<div class="dlg sheet"><h3><span>Alimentos y gramos<span data-info-anchor="marca-valores"></span></span> <button class="linkbtn" data-act="close" aria-label="Cerrar">✕</button></h3>
    <p class="hint info" data-info="marca-valores">Pon los valores de tu marca (vienen en el envase). HC = hidratos de carbono por unidad. Los cambios valen para el plan automático; las tomas que ya has cambiado a mano guardan los valores que tenían.</p>
    ${S.fuel?.habits?.gels?.length&&!S.fuel.onlyStock&&!S.fuel.hourOn?'<p class="hint">Esta ruta usa los geles que elegiste en «Bidón y geles». Los cambios de geles en la despensa se aplican cuando quites esos favoritos.</p>':''}
    <div class="pantry-ed">${pantry().map((f) => `<div class="pe"><span class="fi">${foodIc(f)}</span><input class="pe-name" maxlength="30" data-pf="${esc(f.id)}" data-k="name" value="${esc(f.name)}" aria-label="Nombre">
      ${f.kind === 'bebida' ? '' : `<label class="pe-on"><input type="checkbox" data-pon="${esc(f.id)}" ${f.on ? 'checked' : ''}> Lo llevo</label>`}
      <label>HC g<input type="number" min="0" max="150" data-pf="${esc(f.id)}" data-k="hc" value="${f.hc}" inputmode="numeric"></label>
      <label>Sodio mg<input type="number" min="0" max="2000" step="10" data-pf="${esc(f.id)}" data-k="na" value="${f.na}" inputmode="numeric"></label>
      <label>Cafeína mg<input type="number" min="0" max="400" step="5" data-pf="${esc(f.id)}" data-k="caf" value="${f.caf}" inputmode="numeric"></label>
      ${f.kind === 'bebida' ? `<label>ml<input type="number" min="100" max="1000" step="50" data-pf="${esc(f.id)}" data-k="ml" value="${f.ml}" inputmode="numeric"></label>` : ''}
      ${f.id.startsWith('mio-') ? `<button class="linkbtn pe-del" data-act="pantry-del" data-id="${esc(f.id)}">Borrar</button>` : ''}</div>`).join('')}</div>
    <h3>Añadir un alimento tuyo</h3>
    <div class="grid2"><label>Nombre<input id="pn-name" maxlength="30" placeholder="Ej.: Membrillo"></label>
      <label>Tipo<select id="pn-kind"><option value="solido">Sólido</option><option value="gel">Gel o blando</option><option value="bebida">Bebida (bidón)</option><option value="sales">Sales</option></select></label><label>HC g<input id="pn-hc" type="number" min="0" max="150" value="25" inputmode="numeric"></label></div>
    <div class="row"><button class="btn" data-act="pantry-add">Añadir</button><button class="linkbtn" data-act="pantry-reset" style="margin-left:auto">Volver a los valores de fábrica</button></div></div>`;
  if (!dialog.open) dialog.showModal();
  const sh = dialog.querySelector('.sheet'); if (sh) sh.scrollTop = keep;
}

// Los editores se montan por destino. El mapa se conserva porque Leaflet mantiene su estado.
function weatherTableHtml(){
  const {key,rows}=plannerWeather(weatherTableMode||plannerMode());
  const modes=Object.entries(REFERENCES).filter(([mode])=>referenceTimeline(mode));
  const options=modes.map(([mode,label])=>`<option value="${mode}" ${mode===key?'selected':''}>${label}</option>`).join('');
  const n=wxValue;
  const cells=rows.map(w=>{
    const point=`<td><b>${Number.isFinite(w.eta)?pvClock(w.eta):'—'}</b></td><td class="k">${km(w.d)}</td>`;
    if(w.outsideForecast)return `<tr>${point}<td>Sin datos</td>${'<td>—</td>'.repeat(5)}</tr>`;
    const [icon,sky]=Number.isFinite(w.code)?R.weatherLabel(w.code):['','—'];
    const direction=Number.isFinite(w.windFrom)?compass(w.windFrom):'';
    const kind=direction&&w.rel?.kind;
    return `<tr>${point}<td>${icon?ic(icon):''} <small class="muted">${sky}</small></td>
      <td>${n(w.temp,'°C')}</td><td>${n(w.feels,'°C')}</td>
      <td>${n(w.rainProb,'%')}${w.rain>=.1?` <small class="muted">${nf1.format(w.rain)} mm</small>`:''}</td>
      <td>${n(w.wind,'km/h')} ${direction} ${kind?`<span class="pill ${kind}">${KIND[kind]}</span>`:''}</td>
      <td>${n(w.gust,'km/h')}</td></tr>`;
  }).join('');
  return `<label class="row">Horario de paso <select data-weather-table>${options}</select></label>
    <p class="hint">Este horario solo cambia la tabla. Las rachas indican el máximo de la hora que incluye el paso.</p>
    <div class="wrap-x"><table class="wx"><thead><tr>${['Hora','Km','Cielo','Aire','Sensación','Lluvia','Viento','Rachas'].map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead>
    <tbody>${cells}</tbody></table></div>`;
}
function renderRest() { renderRest0(); if (S.enruta) erFill(); }
function finishBottleInput(event){
  const field=event.target;
  queueMicrotask(()=>{if(field.isConnected && S.stage==='plan')renderRest();});
}
function renderRest0() {
  const el=document.getElementById('rest'), page=plannerPage, group=pvGroup(page);
  // Una respuesta de OSM no debe desmontar un bidón a medio editar. El
  // cambio se confirma al salir del campo y vuelve a pintar con el dato nuevo.
  const active=document.activeElement;
  if(active?.matches?.('input[data-fuel],input[data-bottle]')&&el.contains(active)&&
      el.querySelector('.wm-page')&&['f-bidones','f-agua'].includes(page)&&active.value!==active.defaultValue){
    active.addEventListener('blur',finishBottleInput,{once:true});
    return;
  }
  const keepList=document.getElementById('fpick')?.scrollTop;
  const sq=document.activeElement?.id==='servq'?{a:document.activeElement.selectionStart,b:document.activeElement.selectionEnd}:null;
  closeWaterMap();
  if(!['f-bidones','f-agua'].includes(page))WATER_VIEW.full=false;
  el.replaceChildren();
  el.hidden=!['tiempo','agua','comida','export','sec-compare'].includes(group);
  if(el.hidden)return;
  // El modo controla el nivel de información en portada. Un editor pedido de
  // forma explícita siempre conserva todos sus campos, también en Sencilla.
  el.dataset.vista='completa';
  if(group==='tiempo'){
  let wxHtml;
  const forecast=plannerWeather();
  if(S.sources?.weather===false)wxHtml='<p class="hint">Previsión desactivada.</p><button class="btn" data-act="retry">Activar previsión</button>';
  else if(S.wxErr)wxHtml=`<p class="warn">${esc(S.wxErr)}</p><button class="btn" data-act="retry">Reintentar</button>`;
  else if(!S.along?.length)wxHtml=S.wxLoading?'<p class="hint">Cargando la previsión…</p>':'<p class="hint">Sin previsión disponible.</p><button class="btn" data-act="retry">Consultar previsión</button>';
  else if(page==='tiempo')wxHtml=wxStaleNote();
  else if(page==='wx-kit'){
    const tips=forecast.tl&&withTimeline(forecast.tl,forecast.rows.map(w=>w.eta),forecast.rows,clothingHtml);
    wxHtml=wxStaleNote()+'<p class="eyebrow">'+forecast.name+'</p>'+(tips||'<p class="hint">No hay sugerencias de ropa para esta previsión.</p>');
  }
  else if(page==='wx-chart')wxHtml=`${wxStaleNote()}<p class="eyebrow">Horario · ${S.exp?.engine?engineName():'Central'}</p><div id="wcharts">${chartsHtml()}</div>`;
  else wxHtml=wxStaleNote()+weatherTableHtml();
  el.innerHTML=wxHtml?`<section class="pv-sheet" id="sec-tiempo" data-sec="tiempo">${wxHtml}</section>`:'';
  return;
  }
  if(group==='agua'||group==='comida'){
  const tomas = S.feeding ? feeding() : [];
  const avit = S.feeding ? fuelHtml(tomas) : `${onRouteHtml()}${conservativeNote()}<div class="avit-empty pv-priority"><span class="eyebrow">Tu salida dura</span><b class="num">${dur(planTotal())}</b>
      <ol class="steps"><li><span class="num">01</span>Objetivo de hidratos por hora</li><li><span class="num">02</span>Lo que llevas: despensa y bidones</li><li><span class="num">03</span>Qué tomar y cuándo, en la hoja de ruta</li></ol>
      <button class="btn ghost block" data-act="feed-on" style="margin-top:.5rem">Ajustarlo yo primero</button></div>`;

  el.innerHTML=`<section class="pv-sheet" id="sec-avit" data-sec="avit">${avit}</section>`;
  const host=el.firstElementChild;
  if(!officialOnly()&&['f-bidones','f-agua'].includes(page)){
    const editor=host.querySelector('[data-sec="f-bidones"] .subbody');
    const settings=Object.fromEntries(['basic','refills','analysis','salts'].map(key=>[key,editor?.querySelector('[data-wm-setting="'+key+'"]')?.innerHTML||'']));
    waterWorkspace(el,settings);return;
  }
  const selected=host.querySelector(`[data-sec="${page}"]`);
  if(!selected || selected===host){
    host.querySelector('[data-sec="group-route"]')?.remove();
    if(S.feeding && !officialOnly()){
      // Cada función tiene un solo editor, accesible desde el índice o el resumen.
      for(const block of host.querySelectorAll('details.fgroup')){
        const links=[...block.querySelectorAll('details.fsub')].filter(n=>!['f-hidratos','f-tomas','f-totales','f-lista','f-despensa'].includes(n.dataset.sec)).map(node=>{
          const h=node.querySelector('summary h3'), title=h?.firstChild?.textContent?.trim()||'Editar';
          const note=h?.querySelector('.fsum')?.textContent||'';
          return plannerButton(node.dataset.sec,'<span><b>'+esc(title)+'</b><small>'+esc(note)+'</small></span>'+pvArrow,'pv-dest');
        }).join('');
        if(!links){block.remove();continue;}
        const index=document.createElement('div');
        index.className='pv-index'; index.innerHTML='<h3>'+esc(block.querySelector('summary b').textContent)+'</h3>'+links;
        for(const extra of [...block.children]) if(!extra.matches('summary,details.fsub'))index.prepend(extra);
        block.replaceWith(index);
      }
    }
  } else {
    selected.open=true;
    host.replaceChildren(selected);
    // Fuera de withPlan, at(d) vuelve a usar la hora central del plan.
    for(const node of selected.querySelectorAll('[data-pv-stop]')){
      const d=Number(node.dataset.pvStop), expected=at(d);
      const late=S.start+R.timeAt(S.track.points,planTime(),d);
      const time=pvClock;
      node.textContent='km '+km(d)+' · Paso '+time(expected)+(time(expected)!==time(late)?' · Conservador '+time(late):'');
    }
    if(page==='f-tomas'||page==='f-hora'||page==='f-reparto'){
      host.insertAdjacentHTML('beforeend','<div class="pv-links pv-explore">'+[['f-tomas','Tomas'],['f-hora','Mi hora tipo'],['f-reparto','Reparto']].filter(([id])=>id!==page).map(pair=>plannerButton(...pair)).join('')+'</div>');
    }
  }
  if(keepList){const fl=document.getElementById('fpick'); if(fl)fl.scrollTop=keepList;}
  if(sq){const q=document.getElementById('servq');if(q){q.focus({preventScroll:true});try{q.setSelectionRange(sq.a,sq.b);}catch{}}}
  return;
  }
  if(group==='export'){
  const tomas=S.feeding?feeding():[];
  const exportName=S.exp.name || S.name.slice(0,15), usedF=usedFountains();
  el.innerHTML=`<section class="pv-sheet" id="sec-export" data-sec="export">
    <p>Descarga la ruta con tus waypoints para Garmin Connect, Wahoo, Karoo, iGPSport y otros.</p>
    <div class="export" style="margin-top:1rem">
      <label>Nombre de la ruta en el ciclocomputador<input id="expname" maxlength="40" value="${esc(exportName)}"></label>
      ${fitVpHtml()}
      <button class="btn primary" data-act="fit">Descargar .FIT (Garmin / Wahoo)</button>
      <p class="hint" id="fitnote">${fitNote()}</p>
      <button class="btn" data-act="gpx">Descargar .gpx</button>
      <label class="check"><input type="checkbox" data-exp="wps" ${S.exp.wps ? 'checked' : ''}> Tus waypoints (${S.wps.length})</label>
      <label class="check"><input type="checkbox" data-exp="climbs" ${S.exp.climbs ? 'checked' : ''}> Inicio de cada subida (${exportClimbs().length})</label>
      <label class="check"><input type="checkbox" data-exp="walls" ${S.exp.walls && !S.wallsWhy ? 'checked' : ''} ${S.wallsWhy ? 'disabled' : ''}> Avisos de muro: tramos de más del 12 % (${S.walls.length})</label>
      ${S.wallsWhy ? `<p class="hint">Sin avisos de muro: ${esc(S.wallsWhy)}.</p>` : ''}
      <label class="check"><input type="checkbox" data-exp="tomas" ${S.exp.tomas ? 'checked' : ''} ${S.feeding ? '' : 'disabled'}> Tus avisos de avituallamiento (${tomas.length})</label>
      <label class="check"><input type="checkbox" data-exp="bebida" ${S.exp.bebida!==false ? 'checked' : ''} ${S.feeding ? '' : 'disabled'}> Recordatorios de bebida, junto con el avituallamiento</label>
      <label class="check"><input type="checkbox" data-exp="fuentes" ${S.exp.fuentes && usedF.length ? 'checked' : ''} ${usedF.length ? '' : 'disabled'}> Fuentes marcadas para rellenar (${usedF.length})</label>
      ${usedF.length ? '' : `<p class="hint">${S.feeding ? 'Ningún relleno del plan cae en una fuente.' : 'Con el plan de avituallamiento activo, aquí salen las fuentes en las que rellenas.'}</p>`}
      <label class="check"><input type="checkbox" data-exp="times" ${S.exp.times ? 'checked' : ''}> Incluir horas de paso en el GPX (<span data-gpx-reference>${referenceLabel(S.exp.reference||(S.tlSlow?'slow':'central'))}</span>)</label>
      ${simpHtml()}
    </div>
    <button class="btn small" data-act="addwp">+ Añadir waypoint</button>
    ${exportWaypointsHtml()}
    <div class="export">
      ${FA('equipo', 'Equipo para la salida', true, true, (() => { const g = gearItems(); const n = g.items.length, d = g.items.filter((x) => g.st.done[x.id]).length; return n ? `${d}/${n}` : ''; })())}
      ${gearHtml()}
      ${FA('pasa', 'Pásasela a tu grupeta', true)}
      <button class="btn wa" data-act="card">${ic('image')} Crear la ficha para compartir</button>
      <p class="hint info" data-info="ficha">Una ficha en imagen con el mapa del viento, el perfil con las subidas y el tiempo, lista para el grupo de WhatsApp.</p>
      <label class="check"><input type="checkbox" data-exp="cardgpx" ${S.exp.cardgpx ? 'checked' : ''}> Adjuntar también el .gpx</label>
      <button class="btn" data-act="brief" style="margin-top:.5rem">${ic('clip')} Copiar resumen para la grupeta</button>
      <button class="btn" data-act="chuleta" style="margin-top:.5rem">${ic('clip')} Chuleta: puertos y comida para llevar</button>
      <button class="btn" data-act="tubo" style="margin-top:.5rem">${ic('clip')} Chuleta de tubo: qué tomar y dónde</button>
      <button class="btn whatsapp-summary-btn" data-act="wa-summary">${ic('image')} RESUMEN PARA WHATSAPP</button>
      <button class="linkbtn" data-act="whatsapp">Enviar solo el texto por WhatsApp</button>
      ${FA('enlace', 'Enlace del plan', true)}
      <div class="row"><button class="btn" data-act="link-copy">${ic('link')} Copiar enlace</button><button class="btn" data-act="link-share">Compartir enlace</button></div>
      <p class="hint info" data-info="enlace">Quien lo abra ve esta misma ruta con tu hora y tu ritmo, sin subir ningún archivo. No se guarda en ningún servidor: va todo dentro del enlace.</p>
      ${FZ}
    </div></section>`;
  const host=el.firstElementChild;
  if(page==='sec-export') host.querySelectorAll('details.fsub').forEach(n=>n.remove());
  else {
    const node=host.querySelector(`[data-sec="${page}"]`);
    if(node){node.open=true; host.replaceChildren(node);}
  }
  return;
  }
  el.innerHTML=`<section class="pv-sheet" id="sec-compare" data-sec="compare">
      <div class="an-planner-tools"><button class="btn primary" data-act="analytics-open">Abrir Analytics</button><button class="btn" data-act="analytics-save">Guardar referencia</button></div>
      <p class="hint">Analytics compara con la referencia guardada o exportada. Para una ruta antigua, puedes reconstruirla con los ajustes actuales.</p>
      <button class="btn" data-act="analytics-legacy">Reconstruir referencia para Analytics</button>
      <details class="an-legacy" data-sec="pv-legacy" ${isOpen("pv-legacy")||S.cmp?"open":""}><summary>Comparación rápida y registro</summary><p class="hint">Compara el movimiento con la misma referencia y reglas de Analytics.</p>
      <button class="btn" data-act="ride-pick">Subir mi salida (.fit o .gpx)</button>
      <div id="cmpres">${cmpHtml()}</div>
      </details>
    </section>`;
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
function exportWaypointsHtml() {
  if(!S.wps.length)return '';
  const list=`<ul class="mini-list">${S.wps.map((w, i) => `<li><div><b>${wpIc(w.type)} ${esc(w.name)}${turnSuffix(w)}</b><small class="muted">km ${wpKm(w)} · ${hm(at(w.d))}</small>${editTurnButton(w,i)}</div><button class="btn small ghost" data-act="del-wp" data-i="${i}" aria-label="Quitar">✕</button></li>`).join('')}</ul>${wpCleanHtml()}`;
  return S.wps.length<=3 ? list : pvSecondary('pv-waypoints','Waypoints del recorrido · '+S.wps.length,list);
}

/** «Quitar todos los de…»: un botón por tipo de waypoint (sin las paradas oficiales, que son datos del plan: esas se quitan una a una). */
function wpCleanHtml() {
  const by = new Map();
  S.wps.forEach((w) => { if (w.type !== 'oficial') by.set(w.type, (by.get(w.type) || 0) + 1); });
  const total = [...by.values()].reduce((a, b) => a + b, 0);
  if (total < 3) return '';
  return `<div class="wpclean"><small class="muted">Quitar todos los de</small><div class="row">${[...by].map(([id, n]) => `<button class="btn small ghost" data-act="wp-clear-type" data-type="${id}">${wpIc(id)} ${esc(wpType(id)[2])} ×${n} ✕</button>`).join('')}</div></div>`;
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
function exportData(schedule=null, timeline=S.tl) {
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
      const p = pt(f.d), onlyDrink = f.items.length && f.items.every((it) => it.food?.kind === 'bebida');
      const desc = `${hm(schedule?.dynamic ? S.start+f.ms : exportAt(f.d))} · ${f.items.map((it) => `${it.n > 1 ? `${it.n}x ` : ''}${it.food?.name || ''}`).join(' + ')} · ${Math.round(f.grams)} g`.replace(/·/g, '-').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\x20-\x7E]/g, '');
      wps.push({ lat: p.lat, lon: p.lon, d: f.d, ty: onlyDrink ? 'water' : 'food', name: tomaLabel(f), desc, sym: onlyDrink ? 'Drinking Water' : 'Food' });
    });
    for(const q of S.exp.bebida===false?[]:drinkRemindersFor(timeline,schedule)){
      const p=pt(q.d);
      wps.push({lat:p.lat,lon:p.lon,d:q.d,rank:CP_RANK.bebida,ty:'water',name:q.portion===1?'Beber 1/4':'Beber 1/2',desc:q.label+' (previsto)',sym:'Drinking Water'});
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
/** El FIT avisa siempre de todo el plan, también el vinculado: debe bastar si Race Display no funciona.
 * Curso FIT nativo: el track con sus puntos de curso (icono y aviso en «Próximos puntos»). Con las horas de paso activadas, lleva el ritmo previsto. */
function exportFIT(mode = fitMode(), raceId = null, partner = true) {
  const timeline=requireTimeline(mode);
  const meals=S.feeding ? foodSchedule(timeline) : null;
  const { name, wps, base } = exportData(meals,timeline);
  // El piloto conserva el trazado completo para que la simplificación geométrica no descarte cambios de ritmo.
  const {cps, turns, omitted} = plannerCoursePoints(wps, S.track.distance, raceId);
  const schedule = fitPlanSchedule(S.track.points, timeline, S.tlSlow, !partner?'off':derivedMode(mode)?'central':mode, raceId ? null : exportIdx(), cps.map(w=>w.d));
  const navigation = raceId ? {
    points: S.track.points.map(({lat,lon,d})=>({lat,lon,d})), turns,
    excluded: S.wps.filter(confirmedTurn).length - turns.length, enabled: S.exp.wps
  } : null;
  const bytes = buildCourseFit({ name: (raceId ? `TV${raceId} ${name}` : name).slice(0, 15), ...schedule, baseUnixMs: R.pastStart(S.start),
    cps, ascent: S.track.gain });
  return { blob: new Blob([bytes], { type: 'application/octet-stream' }), file: `${base}${raceId ? `-TV${raceId}` : ''}.fit`, stamp:fitStamp(mode), n: cps.length, cut: omitted, navigation };
}
// Congelar el plan antes de que cambie el ritmo, el firme o la previsión.
function analyticsPlan(mode='central',source='guardado',raceId=null) {
  const tl=referenceTimeline(mode);
  if(!S.track||!tl)throw Error('Horario no disponible');
  const baseline=R.timeline(S.track.points,R.paceTimeline(paceNow(),[...dwellsNow(),...JSON.parse(S.stopsKey||'[]')],{...envFor(S.start),surfaces:surfSegs(),timeFactor:1}));
  const baseWeather=S.wx&&S.wxKey===wxKeyNow()?R.weatherAlong(S.samples,S.samples.map(q=>S.start+R.timeAt(S.track.points,baseline.t,q.d)),S.wx):[];
  const calibrationModel=!S.wxStale&&baseWeather.length&&baseWeather.every(w=>!w.outsideForecast&&[w.wind,w.windFrom,w.temp].every(Number.isFinite))?4:0;
  const weather=plannerWeather(mode).rows;
  const valid=weather.filter(w=>Number.isFinite(w.rel?.head));
  const head=valid.length?valid.reduce((sum,w)=>sum+Math.max(0,w.rel.head),0)/valid.length:null;
  return freezePlan({mtb:mtbSnapshot(mtbFor()),motion:motionSnapshot(motionFor(mode==='road'?'road':'motion')),routeId:S.id,name:S.name,start:S.start,mode,points:S.track.points,timeline:tl,baseline,pace:paceNow(),surfaces:surfSegs(),hasEle:S.track.hasEle,
    stops:[...S.wps,...usedWaterNow().map(q=>({d:q.d,name:q.name||'Relleno'}))],
    climbs:S.climbs.map(c=>({name:climbName(c)||'Subida '+climbNo(c),start:c.start,end:c.end})),raceId,source,head,calibrationModel,
    nutrition:S.feeding?{mode:workConfig().enabled?workConfig().mode:'off',meals:foodSchedule(tl).tomas.map(q=>({d:q.d,ms:q.ms})),drinks:drinkRemindersFor(tl).map(({d,ms,portion})=>({d,ms,portion}))}:null});
}
async function keepAnalyticsPlan(mode,source,raceId=null,snapshot=null) {
  if(!analyticsUi)return false;
  try{return await analyticsUi.savePlan(snapshot||analyticsPlan(mode,source,raceId));}
  catch(e){toast('No se pudo guardar la referencia: '+e.message,true);return false;}
}
function analyticsSavePicker(){
  dialog.innerHTML=`<div class="dlg"><h3>Guardar referencia <button class="linkbtn" data-act="close" aria-label="Cerrar">${ic('close')}</button></h3><p class="hint">Guarda una versión del horario antes de salir. Podrás compararla aunque luego cambies los ajustes.</p>
    ${availableModes().filter(mode=>referenceTimeline(mode)).sort((a,b)=>Number(b===plannerMode())-Number(a===plannerMode())).map(mode=>{
      const active=mode===plannerMode(),label=derivedMode(mode)?referenceLabel(mode):'Plan '+referenceLabel(mode).toLowerCase();
      return `<button class="btn ${active?'primary ':''}block" data-act="analytics-save-mode" data-mode="${mode}">${label} · ${analyticsClock(referenceTimeline(mode).total)}${mode===S.exp.engine?' · Elegido':''}</button>`;
    }).join('')}</div>`;
  if(!dialog.open)dialog.showModal();
}
// Instantánea local de Race Display: el código y el FIT se preparan juntos.
let raceSnapshot = null, pairedSnapshot = null;
const DISPLAY_KEY='tv-display-studio-v1';
const displayNames={race:'Race',mtb:'MTB',road:'Road',endurance:'Endurance',personal1:'Personal 1',personal2:'Personal 2',personal3:'Personal 3'};
let {state:displayState,slot:displaySlot,prefs:displayPrefs}=readRaceScreen();
function displaySave(){
  displayState={...displayState,slot:displaySlot,profiles:{...displayState.profiles,[displaySlot]:displayPrefs}};
  if(raceSnapshot?.transfer?.code)persistEvent(raceSnapshot);
  return store.set(DISPLAY_KEY,displayState);
}
const displayFieldLabels=['','PULSO · ppm','CADENCIA · rpm','VELOCIDAD · km/h','ALTITUD · m','RESTANTE · km','TRANSCURRIDO','T. EST. REST.','TOTAL · kJ'];
const studioViews=[
  ['original','Race Original','Principal','Desfase, potencia, objetivo y dos campos opcionales.'],
  ['kj','Race kJ','Principal','Trabajo acumulado y comparación con el plan.'],
  ['climb','Subida','Temporal','Cambia al entrar en una subida y vuelve al coronar.'],
  ['map','Mapa','Banda','Tres datos bajo el mapa nativo Garmin.']
];
let studioView='original';
const primaryStudioView=()=>displayPrefs.layout==='kj'?'kj':'original';
function studioStepperHtml(){
  return `<nav class="rd-wizard" aria-label="Preparar Race Display">
    ${['Elegir pantalla','Personalizar','Compartir'].map((name,i)=>`<button type="button" class="rd-step" data-act="studio-step" data-step="${i+1}"><span>${i+1}</span><b>${name}</b></button>`).join('')}
  </nav>`;
}
function studioCompareHtml(){
  return `<section class="rd-wizard-panel" data-studio-step="1">
    <h4>¿Qué quieres ver en marcha?</h4><p class="hint race-info">Elige una pantalla principal. Subida y mapa funcionan de forma independiente.</p>
    <div class="studio-screens" id="studio-screens">${studioViews.map(([id,name,kind,desc])=>`<article class="studio-choice" data-preview-view="${id}">
      <div class="studio-choice-head"><strong>${name}</strong><span class="studio-kind" data-kind="${id}">${kind}</span></div>
      <div class="studio-card-image" data-studio-canvas="${id}"><small>Preparando vista…</small></div>
      <p>${desc}</p>
      ${id==='climb'?'<button type="button" class="btn small" data-act="studio-toggle-climb"></button>':id==='map'?'<button type="button" class="btn small" data-act="studio-edit-map">Configurar banda</button>':`<button type="button" class="btn small" data-act="studio-choose-layout" data-layout="${id}">Elegir ${name}</button>`}
    </article>`).join('')}</div>
    <p class="hint race-info" id="studio-design-summary"></p>
    <button type="button" class="btn primary block" data-act="studio-step" data-step="2">Personalizar pantalla</button>
  </section>`;
}
function studioFieldsHtml(ids,list,map=false){
  return ids.map((id,i)=>`<label class="studio-field-row" data-slot-row="${i}"><span class="studio-letter">${'ABC'[i]}</span><span>${(map?['Izquierda','Centro','Derecha']:['Campo izquierdo','Campo derecho'])[i]}
    <select ${map?'data-map-field':'data-studio-field'}="${i}">${list.map((f,k)=>!map&&k===5?'':`<option value="${k}" ${k===id?'selected':''}>${f}</option>`).join('')}</select></span></label>`).join('');
}
function displayStudioHtml(){
  return `<section class="rd-wizard-panel display-studio" data-studio-step="2" aria-label="Personalizar pantalla" hidden>
    <h4>Personaliza tu Garmin</h4>
    <p class="hint race-info">Selecciona una vista. Las letras indican dónde aparecerá cada dato.</p>
    <div class="studio-view-tabs" role="group" aria-label="Vista de pantalla">${studioViews.map(([id,name])=>`<button type="button" class="btn small" data-act="studio-view" data-studio-view="${id}" aria-pressed="false">${name}</button>`).join('')}</div>
    <div class="studio-editor">
      <div class="studio-editor-preview">
        <b id="studio-view-title"></b><div class="studio-device-frame"><div id="studio-editor-canvas"></div><div id="studio-overlays"></div></div>
        <p id="studio-editor-note" class="hint race-info" role="status"></p>
      </div>
      <div class="studio-editor-controls">
        <section data-studio-controls="original"><strong>Campos bajo el perfil</strong><p class="hint race-info">Toca A o B para editar. Si ocultas uno, el otro queda centrado.</p>
          ${studioFieldsHtml(displayPrefs.fields,DISPLAY_FIELDS)}
        </section>
        <section data-studio-controls="kj" hidden><strong>Race kJ</strong><p class="hint race-info">Los campos de este diseño son fijos en Garmin v55. Las comparaciones necesitan curva de trabajo y potenciómetro.</p></section>
        <section data-studio-controls="climb" hidden><strong>Cambio durante las subidas</strong><p class="hint race-info">Al entrar en una subida detectada aparece esta vista hasta llegar a la cima. Después vuelve a tu pantalla principal.</p>
          <label class="studio-toggle"><input type="checkbox" id="studio-autoclimb" ${displayPrefs.autoClimb?'checked':''}> Cambiar automáticamente en subidas</label>
          <p class="hint race-info" id="studio-climb-summary"></p>
        </section>
        <section data-studio-controls="map" hidden><strong>Banda inferior del mapa</strong><p class="hint race-info">Elige los tres datos bajo el mapa si tu Garmin admite un campo de ancho completo.</p>
          ${studioFieldsHtml(mapSlots(displayPrefs),MAP_FIELDS,true)}
          <button type="button" class="btn small block" data-act="studio-kj">Usar kJ a la derecha</button>
          <button type="button" class="btn small block" data-act="studio-classic">Banda clásica · v51</button>
        </section>
        <div class="studio-common">
          <div class="studio-options">
            <label>Pantalla principal<select id="studio-layout"><option value="original">Race Original</option><option value="kj">Race kJ</option></select></label>
            <label>Aspecto<select id="studio-theme"><option value="dark">Oscuro</option><option value="light">Claro</option></select></label>
          </div>
          <details class="studio-more"><summary>Más ajustes</summary>
            <label>Perfil de campos guardado<select id="studio-slot">${Object.entries(displayNames).map(([k,v])=>`<option value="${k}" ${k===displaySlot?'selected':''}>${v}</option>`).join('')}</select></label>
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
  dlg.querySelector('#studio-climb-summary').textContent=displayPrefs.autoClimb?(raceSnapshot.displayData.climbRanges?.length?'Activada · '+raceSnapshot.displayData.climbRanges.length+' subidas detectadas.':'Activada · Sin subidas detectadas. Se mantiene la principal.'):'Desactivada · Se mantiene la principal.';
  dlg.querySelector('#studio-main-summary').textContent=displayPrefs.fields.map(x=>DISPLAY_FIELDS[x]).join(' / ');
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
    marker.setAttribute('aria-label','Editar campo '+'ABC'[index]);marker.innerHTML='<span class="studio-letter">'+'ABC'[index]+'</span>';overlay.append(marker);
  }
  const selected=document.activeElement?.closest('[data-slot-row]');
  if(selected)studioHighlight(+selected.dataset.slotRow);
  note.textContent=studioView==='original'?(source.editableSlots?.length?'Pulsa una letra para editar.':'Los campos ocultos dejan espacio al perfil. Selecciona un dato para ver su posición.'):studioView==='map'?(source.editableSlots?.length?'Pulsa una letra para editar.':'La banda muestra información temporal en esta posición.'):studioView==='climb'?'Vista durante una subida.':'Campos fijos de Race kJ.';
}
function studioHighlight(index){
  dialog.querySelectorAll('#studio-overlays .studio-marker').forEach(el=>el.classList.toggle('active',+el.dataset.slot===index));
  dialog.querySelectorAll('[data-studio-controls]:not([hidden]) [data-slot-row]').forEach(el=>el.classList.toggle('active',+el.dataset.slotRow===index));
}
function studioFocusSlot(index){
  studioHighlight(index);
  const attr=studioView==='map'?'data-map-field':'data-studio-field';
  dialog.querySelector(`[${attr}="${index}"]`)?.focus({preventScroll:true});
}
dialog.addEventListener('focusin',event=>{
  const row=event.target.closest('.studio-field-row');
  if(row)studioHighlight(+row.dataset.slotRow);
});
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
  const points=elev.map((n,i)=>`${i*100/23},${38-n*0.84}`).join(' ');
  function profileY(pos){
    const t=Math.max(0,Math.min(23,pos*23/100)), i=Math.min(22,Math.floor(t));
    return 38-(elev[i]+(elev[i+1]-elev[i])*(t-i))*0.84;
  }
  const terrain=displayTerrainAt(display.terrain,d);
  const marker=Math.max(0,Math.min(100,d/plan.distance*100));
  const elapsed=ref.t+delta;
  const avg=d>0&&elapsed>0?nf1.format(d/elapsed*3.6):'—';
  const peaks=elev.length?terrain.summits.map(x=>{
    const pos=Math.max(0,Math.min(100,x/plan.distance*100));
    const y=profileY(pos)-2;
    return `<path d="M${pos-1.6} ${y} L${pos} ${Math.max(0,y-3)} L${pos+1.6} ${y} Z" fill="currentColor"/>`;
  }).join(''):'';

  const metricValues=['','—','—','—','—',km(plan.distance-d),raceClock(ref.t+delta),raceClock(Math.max(0,plan.total-ref.t)),'—'];
  const cues = ['F','Q','H','W'].map(type=>nextDisplayCue(display.cues,type,d)).filter(Boolean);
  const turn = raceSnapshot.fit.navigation?.turns.find(t=>t.d>=d && t.d-d<=200);
  const strip = turn ? `<div class="studio-turn"><span>${turnLabels[turn.dir]}</span><b>${distanceText(turn.d-d)}</b></div>` : '';
  const climb=display.view?.autoClimb?display.view.climbs.find(c=>d>=c.start&&d<c.end):null;
  if(climb||display.view?.layout==='kj'){
    const summit=climb?.end??terrain.summits.find(x=>x>d)??display.view.climbs.find(x=>x.end>d)?.end;
    const planned=workAt(display.work,d);
    const top=summit==null?null:workAt(display.work,summit);
    return `<div class="race-display studio-device ${displayPrefs.theme==='dark'?'studio-dark':'studio-light'}" aria-label="Vista de trabajo estimado">
      <div class="race-brand"><span>${climb?'SUBIDA AUTOMÁTICA':'RACE kJ'}</span><span class="race-target">OBJETIVO <strong>${raceClock(plan.total)}</strong></span></div>
      <div class="race-delta ${v.tone}"><span>DIFERENCIA PLAN · ESTIM.</span><strong>${v.value}</strong><span class="race-state">${v.status}</span></div>
      <div class="race-metrics"><div><small>TOTAL kJ · REAL</small><b>—</b></div><div><small>PLAN kJ · EST.</small><b>${planned==null?'—':int(planned)}</b></div></div>
      <div class="race-metrics"><div><small>POTENCIA · W</small><b>—</b></div><div><small>PLAN TRAMO · W</small><b>${ref.w<0?'—':ref.w}</b></div></div>
      <div class="race-metrics"><div><small>CIMA kJ EST.</small><b>${planned==null||top==null?'—':int(Math.max(0,top-planned))}</b></div><div><small>HASTA CIMA · km</small><b>${summit==null?'—':km(summit-d)}</b></div></div>
      <div class="race-progress"><progress max="${plan.distance}" value="${d}" aria-label="Progreso del recorrido"></progress></div>
      ${strip}
    </div>`;
  }
  return `<div class="race-display studio-device ${displayPrefs.theme==='dark'?'studio-dark':'studio-light'}" aria-label="Simulación del campo Garmin">
    <div class="race-brand"><span>TACTIK<b>VELO</b></span><span class="race-target">OBJETIVO <strong>${raceClock(plan.total)}</strong></span></div>
    <div class="race-delta ${v.tone}"><span>DIFERENCIA PLAN · ESTIM.</span><strong>${v.value}</strong><span class="race-state">${v.status}</span></div>
    <div class="race-metrics"><div><small>POTENCIA 3 s · W</small><b>—</b></div><div><small>PLAN TRAMO · W</small><b>${ref.w<0?'—':ref.w}</b></div></div>
    <div class="race-metrics studio-effort"><div><small>NP ACUMULADA · W</small><b>—</b></div><div><small>VEL. MEDIA · km/h</small><b>${avg}</b></div></div>
    <div class="race-progress${!cues.length && !turn ? ' studio-expanded' : ''}">
      <div class="studio-route-metrics"><div><small>RESTANTE · km</small><b>${km(Math.max(0,plan.distance-d))}</b></div><div><small>DESNIVEL + EST. · m</small><b>${terrain.ascent===null?'—':int(terrain.ascent)}</b></div><div><small>SUBIDAS</small><b>${terrain.ascent===null?'—':terrain.summits.length}</b></div></div>
      ${elev.length?`<svg class="studio-profile" viewBox="-2 0 104 40" preserveAspectRatio="none" role="img" aria-label="Perfil y posición a ${km(d)} km">
        <polygon points="0,39 ${points} 100,39" fill="#2589e8" opacity=".60"/>
        <polygon points="0,39 ${points.split(' ').slice(0,Math.floor(marker*23/100)+1).join(' ')} ${marker},${profileY(marker)} ${marker},39" fill="#b9e536" opacity=".64"/>
        <polyline points="${points}" fill="none" stroke="#62c6ff" stroke-width="2.8" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>
        <polyline points="${points.split(' ').slice(0,Math.floor(marker*23/100)+1).join(' ')} ${marker},${profileY(marker)}" fill="none" stroke="#d2ff00" stroke-width="2.8" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>
        ${peaks}
        <line x1="${marker}" x2="${marker}" y1="0" y2="39" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke"/>
        <ellipse cx="${marker}" cy="${profileY(marker)}" rx="1.5" ry="3" fill="#d2ff00" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke"/>
      </svg>`:''}
      <progress max="${plan.distance}" value="${d}" aria-label="Progreso del recorrido"></progress>
    </div>
    <div class="race-metrics studio-extra">${displayPrefs.fields.map(id=>id&&id!==5?`<div><small>${displayFieldLabels[id]}</small><b>${metricValues[id]}</b></div>`:'').join('')}</div>
    ${cues.length ? `<div class="race-metrics studio-nutrition">${cues.map(c=>`<div data-cue="${c.type}"><small>PRÓX. ${c.type==='F'?'COMIDA':c.type==='Q'?'BEBIDA 1/4':c.type==='H'?'BEBIDA 1/2':'AGUA'}</small><b>${distanceText(c.d-d)}</b></div>`).join('')}</div>` : strip}
    ${!cues.length && !turn && !elev.length ? `<div class="race-metrics studio-remaining"><div><small>TIEMPO RESTANTE</small><b>${raceClock(Math.max(0,plan.total-ref.t))}</b></div></div>` : ''}
    ${cues.length && turn ? strip : `<div class="race-next"><small>${next ? 'CONTROL' : 'META'} · <span>${next ? distanceText(gap) : 'FIN'}</span></small><b>PLAN ${raceClock(next?.t ?? plan.total)}</b></div>`}
  </div>`;
}
function raceWaterSummary(){
  const w=waterAssessment();
  return {state:w.state,text:waterStatusText(w),points:(w.points||[]).map(p=>({d:p.d,status:p.unavailable?'unavailable':p.confirmed?'confirmed':'pending'}))};
}
function currentDisplayData(plan){
  const tl=requireTimeline(raceMode(plan)), config=workConfig();
  const schedule=S.feeding?foodSchedule(tl):null;
  const predicted=routeWork(tl);
  const curve=config.live?predicted:null;
  const last=S.climbs.at(-1);
  const added=curve && last ? Math.max(0,config.reserve-(workAt(curve,last.end)-workAt(curve,last.start))) : 0;
  const budget=config.budget || (added?Math.round(curve.total+added):0);
  // El campo no lleva un contador propio de comida: enseña los mismos puntos que avisa el FIT.
  const work=curve?{...effectiveWorkConfig(config),budget,mode:'off',count:0,samples:curve.samples}:null;
  const cues=S.feeding?[
    ...(S.exp.tomas?schedule.tomas:[]).filter(f=>f.items.length).map(f=>({type:f.items.every(it=>it.food?.kind==='bebida')?'W':'F',d:f.d})),
    // La bebida sale siempre, como en el FIT. Sin la casilla (v56) va en la columna general de agua.
    ...(S.exp.tomas&&S.exp.bebida!==false?drinkRemindersFor(tl,schedule,config).map(q=>({type:config.drinkDisplay?portionTag(q.portion):'W',d:q.d})):[]),
    ...R.confirmedWaterCues([...usedWaterNow(),...picksNow()].map(q=>({...q,...waterPointInfo(q.d)})))
  ]:[];
  return {waterSummary:raceWaterSummary(),profile:displayProfile(S.track.points,S.track.hasEle),cues:displayCues(cues,plan.distance),...(work?{work}:predicted?{viewWork:{...config,mode:'off',count:0,budget:0,samples:predicted.samples}}:{}),climbRanges:(S.climbs||[]).map(c=>({start:c.start,end:c.end})),terrain:displayTerrain(S.track.points,S.track.hasEle,S.climbs||[])};
}
function studioTransfer({plan,displayData,useTerrain},prefs=displayPrefs) {
  const newView=prefs.layout==='kj'||prefs.autoClimb;
  const work=displayData.work||(newView?displayData.viewWork:null);
  const ranges=displayData.climbRanges||[];
  const code=useTerrain?encodeTerrainDisplay(plan,prefs,displayData.profile,displayData.cues,displayData.terrain,work,ranges):encodeDisplay(plan,prefs,displayData.profile,displayData.cues,work,ranges);
  return {code,decoded:decodeDisplay(code,plan)};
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
  return `<label class="studio-toggle"><input type="checkbox" id="studio-terrain-format" ${raceSnapshot.useTerrain?'checked':''} ${raceSnapshot.displayData.terrain?'':'disabled'}> Incluir desnivel y subidas (TD2)</label>
    <p class="hint race-info" id="studio-terrain-note" role="status">${terrainNote()}</p>`;
}
function terrainNote(){
  if(!raceSnapshot.displayData.terrain)return 'Esta ruta no tiene altimetría. Usa TD1 para los campos y avisos.';
  return raceSnapshot.useTerrain?'Pega solo TD2. Si tu versión requiere TD1, desmarca esta opción.':'Pega solo TD1. Marca la opción para añadir desnivel y subidas con TD2.';
}
function studioCodeHtml(){
  const {code,error}=raceSnapshot.transfer;
  if(!code)return `<p class="warn">${esc(error)} El código TV1 sigue disponible.</p>`;
  const format=code.slice(0,3);
  const prefs=raceSnapshot.transfer.decoded;
  const ultra=prefs?.requiredVersion===55?('Código compacto para rutas largas: requiere Race Display v55. '+(prefs.positionResolution===1?'Posiciones al metro. ':'Paso de '+prefs.positionResolution+' m (error máximo '+prefs.positionResolution/2+' m). ')):'';
  const notice=(prefs?.requiredVersion===56?'Los avisos de fracciones en el campo requieren Race Display v56 compatible. Con v55 desactiva esa opción y regenera el FIT. ':'')+ultra+(prefs?.view?((prefs.requiredVersion>=55?'':'Las vistas Race kJ y Subida requieren Race Display v54. ')+'Vuelve a copiar TD1/TD2.'+
    (!prefs.work?' Sin curva de trabajo: solo podrás ver el total medido. Revisa el plan en Planner.':'')+
    (prefs.view.autoClimb&&!prefs.view.climbs.length?' No hay subidas detectadas en esta preparación. La pantalla seleccionada se mantiene.':'')):prefs?.work?'':prefs?.fields?.includes(8)
    ? 'El total de kJ en Race Original requiere Race Display v52.1. Si usas una versión anterior, elige otro campo.'
    : prefs?.mapFields?'La banda personalizada requiere Race Display v52. Para v51 selecciona Banda clásica.':'');
  return `<button class="btn primary block" data-act="studio-copy">${ic('clip')} Copiar pantalla ${format}</button>
    <p id="studio-code-status" role="status" class="hint race-info" hidden></p>
    <details class="race-code-manual"><summary>Ver código ${format}</summary><label class="race-guide-code">Configuración TD1 / TD2 / TD3<textarea id="studio-code" rows="3" readonly>${esc(code)}</textarea></label></details>
    ${notice?`<details class="race-install rd-code-compat"><summary><b>Compatibilidad · revisar</b>${ic('chevronright')}</summary><div class="race-guide-body"><p class="warn">${notice}</p></div></details>`:''}`;
}
function changeMapSlot(index,value){
  const mapFields=mapSlots(displayPrefs);
  const old=mapFields.indexOf(value);
  if(old>=0)mapFields[old]=mapFields[index];
  mapFields[index]=value;
  displayPrefs=normalizeDisplay({...displayPrefs,mapFields});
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
  dialog.querySelector('#studio-terrain-format').checked=raceSnapshot.useTerrain;
  dialog.querySelector('#studio-terrain-note').textContent=terrainNote();
  prepareStudioTransfer();
  if(save)box.querySelector('#studio-save-status').textContent=displaySave()?'Guardado. Vuelve a copiar la pantalla si ha cambiado.':'No se pudo guardar. Los cambios duran esta sesión.';
  dialog.querySelector('#studio-transfer').innerHTML=studioCodeHtml();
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
        <p class="race-guide-state">${storeUrl ? 'Versión pública · Comprueba el modelo y la versión instalada en la ficha de Connect IQ. Las vistas web pueden incluir funciones de prueba.' : '<b>Beta.</b> La ficha pública no está enlazada en esta configuración. Puedes utilizar los códigos compatibles con tu campo instalado.'}</p>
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
        ${storeUrl ? '' : '<p>Si tienes la beta instalada, entra directamente en sus ajustes de Connect IQ. La web todavía no enlaza la ficha pública.</p>'}
        <ol class="race-guide-steps">
          <li>Vincula tu Garmin en <b>Garmin Connect</b>. Consulta los dispositivos compatibles en la ficha de <b>Connect IQ</b>, elige tu dispositivo, pulsa <b>Instalar</b> y sincroniza.</li>
          <li>En el perfil de ciclismo de tu dispositivo, añade una pantalla de un único campo y selecciona <b>Connect IQ → TactikVelo Race Display</b>. Los nombres de los menús pueden variar según el modelo.</li>
          <li>Para cada ruta, ${plan ? `copia el código del plan <b>${id}</b> de esta pantalla` : 'abre <b>Preparar Race Display</b> y copia el código del plan'}. En Connect IQ abre los ajustes del campo, pega el texto en <b>Código del plan TV1</b> y el de Display Studio en <b>Configuración TD1 / TD2 / TD3</b>. TD1 y TD2 son alternativas, no dos campos. TD2 añade desnivel y subidas restantes; si tu versión solo admite TD1, usa TD1. Comprueba los requisitos junto al código. Guarda y sincroniza.</li>
        </ol>
        <p>La beta de pruebas y la versión pública son instalaciones independientes. Los requisitos de versión indicados junto a los códigos se refieren al campo instalado, no a la versión de la web.</p>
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
  // Solo preparaciones guardadas antes de v144: su FIT no lleva la comida.
  if (snap.displayData?.work?.count && !snap.transfer?.code)
    return toast('Falta el código dinámico. Revisa la configuración antes de enviar este FIT.',true);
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
function buildRacePair(mode,includeTerrain=displayState.terrain!==false) {
  const tl=requireTimeline(mode);
  const plan=raceForMode(mode,tl),displayData=currentDisplayData(plan),fit=exportFIT(mode,plan.id);
  let analytics=null;try{analytics=analyticsPlan(mode,'race',plan.id);}catch(e){toast('No se pudo preparar la referencia de Analytics.',true);}
  return {routeId:S.id,strategyReview:S.strategyRevision&&strategyRevisionCurrent()?{...S.strategyRevision}:null,plan,fit,timeline:tl,analytics,files:fitForSharing(fit),displayData,useTerrain:Boolean(includeTerrain&&displayData.terrain)};
}
function prepareRaceScreen(mode,regenerate=false) {
  raceSnapshot=prepareRacePair(mode,regenerate);
  delete raceSnapshot.recopy;
  raceSnapshot.useTerrain=Boolean(displayState.terrain!==false&&raceSnapshot.displayData.terrain);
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
  if(!w)return reviewHtml+'<p class="notice-transfer warn">Preparación anterior a v84: regenera desde Planner para comprobar los puntos de agua.</p>';
  const pending=w.points.filter(p=>p.status!=='confirmed'),confirmed=w.points.length-pending.length;
  return reviewHtml+`<div class="notice-transfer ${w.state==='deficit'?'bad':w.state==='pending'||pending.length?'warn':''}"><b>Agua · ${esc(w.text)}</b><p>${confirmed} puntos confirmados · ${pending.length} sin confirmar o no disponibles.</p>${pending.length?'<p>Sin aviso de relleno en TD1/TD2 para estos puntos: '+pending.map(p=>'km '+km(p.d)+' ('+(p.status==='unavailable'?'no disponible':'por verificar')+')').join(' · ')+'.</p>':''}<small>Las tomas de bebida mantienen sus avisos. Comprueba el agua antes de salir; la confirmación no garantiza la disponibilidad.</small></div>`;
}
function workTransferHtml(snap) {
  const work=snap.displayData?.work,route=snap.route;
  if (!work && !route?.strategy?.enabled && !route?.strategy?.live && !route?.timingNotice) return '';
  const label=work?.count?`Race Display v53 o posterior · ${work.mode==='kj'?'Por kJ':'Por tiempo'}`:
    work?'Race Display v53 o posterior · Curva de trabajo':'Avisos por distancia en Garmin';
  const info=work?.count?`Preparación anterior a v144: su FIT no lleva los ${work.count} avisos de comida. Actualiza el trayecto y vuelve a copiar los códigos.`:
    work?'El FIT avisa de todo el plan. La pantalla muestra el trabajo previsto y la distancia a esos mismos puntos.':
    route?.strategy?.live?'Sin curva de potencia. Se conserva el formato anterior.':'El FIT avisa de todo el plan. Para ver también los kJ previstos en la pantalla, activa v53 en Planner → Nutrición.';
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
      <p>Con el campo <b>Race Display v51 o posterior</b>, elige una celda de ancho completo bajo el mapa si tu perfil de Garmin lo admite. Verás diferencia, potencia de 3 s y km restantes. En v53 puedes elegir Trabajo en la banda para ver los kJ y su diferencia con el plan. Conserva otra página con Race Display a pantalla completa.</p>
      <p>Si el mapa no admite el campo, alterna entre las dos páginas. Sin tomas ni giros próximos se amplía el perfil. El giro aparece a 200 m o menos solo si el Edge comunica el nombre y la distancia del próximo punto. Sigue el mapa de Garmin si falta el aviso.</p>
    </div></details>`;
}
/** Qué avisos lleva el FIT, elegidos en el mismo sitio donde se descarga. El recordatorio solo sale al llegar al límite. */
function fitAlertsHtml(open=false) {
  let wps;
  try { wps=exportData().wps; } catch { return ''; }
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
    ${row('walls','Muros',walls)}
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
  if(nav?.enabled&&nav.excluded)items.push([nav.excluded===1?'1 giro sin incluir':nav.excluded+' giros sin incluir','sec-export']);
  return items.length?`<button type="button" class="linkbtn fit-pending" data-act="planner-link" data-pv="${items[0][1]}">${ic('warn')} Por revisar en el Planner: ${items.map(x=>x[0]).join(', ')}</button>`:'';
}
/** Un solo archivo: el vinculado sirve con y sin Race Display y lleva los mismos avisos. */
function openFitMenu(regenerate=false,mode=defaultRaceMode()) {
  let files=null,pending='';
  try {
    raceSnapshot=prepareRacePair(mode,regenerate);
    if(!raceSnapshot.route)prepareStudioTransfer();
    files=raceSnapshot.files;pending=fitPendingHtml(raceSnapshot);
  } catch(e) { raceSnapshot=null;pending=`<p class="hint">Este FIT no se puede vincular a Race Display: ${esc(e.message)}</p>`; }
  dialog.innerHTML=`<div class="dlg fit-dlg" data-fit-planner><h3>Trayecto FIT <button class="linkbtn" data-act="close" aria-label="Cerrar">${ic('close')}</button></h3>
    ${fitVpHtml()}${fitAlertsHtml()}
    <p data-rd-storage class="warn" role="status" hidden></p>
    <p class="hint race-update" role="status" hidden>El plan ha cambiado. Si usas Race Display, vuelve a copiar los dos códigos después de descargar.</p>
    <button class="btn primary block" data-act="${raceSnapshot?'race-fit':'fit'}">${ic('downloadmenu')} Descargar FIT</button>
    ${files?`<button class="btn block" data-act="race-share">${ic('sharemenu')} Compartir FIT</button>`:''}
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
    if(fitMode()==='off'){fit=exportFIT(raceMode(raceSnapshot.plan),raceSnapshot.plan.id,false);files=fitForSharing(fit);}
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
    same=plannerRaceMode()===mode && sameRoute && raceSnapshot.fit.stamp===fitStamp(mode) && JSON.stringify(currentDisplayData(plan))===JSON.stringify(raceSnapshot.displayData) && sameStrategyReview(currentRaceReview(),raceSnapshot.strategyReview);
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
      <p><b>Garmin · Race Display v50 o posterior</b><br>Prueba el plan ${esc('TV'+plan.id)} en el Garmin sin ir a la salida ni activar la navegación.</p>
      <ol class="race-guide-steps">
        <li>En el móvil abre <b>Connect IQ → TactikVelo Race Display → Configuración</b>. En <b>Modo de uso</b> elige <b>Simulación · Mi plan</b>.</li>
        <li>Si ya tienes este plan, conserva los códigos. Si cambias de ruta, copia abajo el <b>TV1</b> en «Código del plan TV1» y el <b>TD</b> del mismo plan en «Configuración TD1 / TD2 / TD3» para ver el perfil y los avisos disponibles.</li>
        <li>En <b>Escenario de prueba</b> elige En tiempo, Adelantado o Retrasado. Para empezar, selecciona <b>En tiempo</b> y <b>60×</b> en Velocidad de simulación. Guarda y sincroniza.</li>
        <li>Abre el campo en el Garmin con el cronómetro a cero. <b>No pulses START.</b> Busca <b>SIM 60X</b>. Los vatios son simulados y la NP tarda unos 10 segundos en aparecer a esa velocidad.</li>
      </ol>
      <b>Duración aproximada en «En tiempo»</b>
      <dl class="race-replay-times">${times}</dl>
      <p class="race-return">Antes de salir, vuelve a <b>Real · GPS</b> en Connect IQ, guarda y sincroniza.</p>
      <details class="race-guide-part"><summary>¿Solo ves las dos casillas de códigos?</summary>
        <p>Cierra Connect IQ por completo y vuelve a abrirla. Si faltan los selectores, comprueba que has actualizado el campo a v50 o posterior y sincroniza el Garmin.</p>
      </details>
      <p>Para practicar sin usar tus códigos elige <b>Demostración · Ruta ficticia</b>.</p>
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
    const options={planCode:plan.code,displayCode:transfer.code,route:raceSnapshot.route,navigation:raceSnapshot.fit?.navigation};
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
        state=sim.render(second,{layout,map:layout==='map'});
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
      <section class="rd-wizard-panel" data-studio-step="3" hidden><h4>Copiar códigos</h4><div class="rd-prep-grid">
        <div class="rd-prep-codes">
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
          <p class="hint race-info">El plan incluye la ubicación aproximada de salida.</p>
          ${raceShareDetailsHtml(raceSnapshot)}
          <div id="rd-share-manual" hidden>
            <label>Selecciona y copia el mensaje para compartirlo.<textarea rows="5" readonly></textarea></label>
          </div>
        </div>
        <div class="rd-prep-screen">
          <div class="rd-start-view"><div id="rd-start-image"></div>
            <div><span class="rd-section">Vista de salida</span><b>Edge 850</b>
              <p class="hint race-info" id="rd-start-caption" role="status">Cargando vista previa…</p>
              <button class="btn block rd-web" data-act="race-sim">${ic('play')} Simular en la web</button>
            </div>
          </div>
          <button class="btn block" data-act="rd-pin">Fijar para la carrera</button>
          <div class="studio-review"><b id="studio-final-summary"></b><p><small>Campos Original</small><span id="studio-main-summary"></span></p><p><small>Banda del mapa</small><span id="studio-map-summary"></span></p></div>
          <details class="race-install rd-formats"><summary><b>¿TD1 o TD2?</b>${ic('chevronright')}</summary>
            <div class="race-guide-body">
              <p>Pega el plan TV1 y un único código de pantalla, TD1 o TD2.</p>
              <p><b>TD2 · Completo (recomendado)</b><br>Incluye campos, avisos y perfil. Añade desnivel y subidas restantes.</p>
              <p><b>TD1 · Compatible</b><br>Conserva campos, avisos y perfil si hay alturas. Úsalo con versiones antiguas o rutas sin altimetría.</p>
              <p>En Connect IQ la segunda casilla se llama «Configuración TD1 / TD2 / TD3». TD3 se usa en la demostración.</p>
            </div>
          </details>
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
  const text=[title,'Connect IQ → TactikVelo Race Display → Configuración',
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
async function copyBrief() {
  let text;
  try { text = briefText(); } catch (e) { toast(e.message, true); return; }
  try { await navigator.clipboard.writeText(text); toast('Resumen copiado: pégalo en el grupo'); return; } catch { /* sigue con el respaldo */ }
  try { const ta = document.createElement('textarea'); ta.value = text; ta.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); if (ok) { toast('Resumen copiado: pégalo en el grupo'); return; } } catch { /* nada */ }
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
function cmpHtml() {
  const X=S.cmp;
  if(!X)return '';
  const c=X.calibrationReport, registration=timeRegistration(X);
  const diff=c.moving-c.reference;
  return `<div class="cmp">
    <p><b>${esc(X.name)}</b> · ${dayShort(c.at)} · ${km(c.distance)} km reconocidos</p>
    <p class="hint">${X.calibrationPlan.source==='reconstruido'?'Referencia reconstruida: puede aportar datos por firme, no al tiempo global.':'Referencia del plan actual con previsión a la hora de paso.'}</p>
    <div class="facts"><div><small>Plan común</small><b>${dur(c.reference)}</b></div><div><small>Real en movimiento</small><b>${dur(c.moving)}</b></div><div><small>Desfase</small><b>${analyticsDelta(diff)}</b></div></div>
    <p class="hint">Paradas reconocidas: <b>${dur(c.stopped)}</b> · Sin clasificar: <b>${dur(c.unknown)}</b></p>
    ${c.warn.map(w=>`<p class="warn">${esc(w)}</p>`).join('')}
    <label class="check"><input type="checkbox" id="cmpcomparable" ${X.comparable?'checked':''}> Misma bicicleta y esfuerzo comparable; actividad sin ayudas externas</label>
    <label class="check"><input type="checkbox" id="cmpgroup" ${X.group?'checked':''}> Fue en grupo</label>
    <div class="time-registration">
      <p class="hint">Calibra el tiempo con el mismo método que Analytics. No modifica FTP ni vatios.</p>
      <p class="time-registration-state ${registration.saved?'ok':registration.reason?'muted':''}" role="status">${registration.saved?'Actividad registrada':registration.reason?esc(registration.reason):'Actividad lista para registrar'} · <span class="num">${R.timeCalibration(timeRows(),X.baselinePace).n}/3</span></p>
      <button type="button" class="btn small ${registration.sample&&!registration.saved?'primary':''}" data-act="time-cal-save" ${registration.saved?'disabled':''}>${registration.saved?'Registrada':'Registrar para calibrar tiempo'}</button>
    </div></div>`;
}
async function readRide(file) {
  if(S.stage!=='plan'||!S.track) return;
  const track=S.track, routeId=S.id;
  try {
    const isFit = /\.fit$/i.test(file.name);
    const ride = isFit ? R.parseRideFIT(await file.arrayBuffer()) : R.parseRideGPX(await file.text());
    if(S.track!==track||S.id!==routeId||S.stage!=='plan') return toast('La ruta ha cambiado. Vuelve a seleccionar la actividad.',true);
    if (ride.length < 10) throw new Error(isFit ? 'el archivo no trae puntos con posición y hora' : 'el archivo no trae horas: es una ruta, no una actividad grabada');
    const sameDay=startOfDay(ride[0].t)===startOfDay(S.start);
    const comparableTime=sameDay&&Math.abs(ride[0].t-S.start)<=900000;
    const calibrationPlan=analyticsPlan('central',comparableTime?'guardado':'reconstruido');
    const name=file.name.replace(/\.(fit|gpx)$/i,'');
    const calibrationReport=analyzeRide(calibrationPlan,ride,{name,replayMtb:true});
    const c=calibrationReport.c,head=calibrationPlan.head;
    S.cmp={c,calibrationPlan,calibrationReport,head,baselinePace:JSON.parse(JSON.stringify(S.pace)),comparable:false,name,group:false};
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
  tubo: { title: 'Chuleta de tubo', file: 'tubo', alt: 'Chuleta de tubo: qué tomar y dónde, por kilómetro', build: (data) => buildTubeSheet(data),
    hint: 'Comida, bebida y avituallamientos marcados, por kilómetro. Sin puertos.' },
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
function chuletaDataPlan(tomas) {
  const P = S.track.points;
  const puertos = R.climbFilter(S.climbs, 'medianas').map((c) => ({
    n: climbNo(c), name: climbName(c) || `Subida ${climbNo(c)}`, km0: c.start / 1000, km1: c.end / 1000, len: c.length, avg: c.avg, gain: c.gain, t0: at(c.start), t1: at(c.end), color: catColor(c),
    walls: S.walls.filter((w) => w.start < c.end && w.end > c.start).map((w) => `km ${km(w.start)} (${Math.round(w.avg * 100)} %)`) }));
  const items = [];
  for (const f of tomas) items.push({ km: f.d, ms: S.start+f.ms, title: f.items.map((it) => `${it.n > 1 ? `${it.n}× ` : ''}${it.food?.name || '?'}`).join(' + ') || 'Comer', sub: `${int(f.grams)} g de hidratos` });
  const water = usedWaterNow();
  for (const w of water) items.push({ km: w.d, ms: S.start + w.ms, title: w.src === 'parada' ? `${w.name}: rellenar agua` : (w.name === 'Rellenar bidones' ? w.name : `Rellenar: ${w.name}`), sub: officialOnly()?'avituallamiento oficial':`con ${refillName()}` });
  for (const x of picksNow()) items.push({ km: x.d, ms: S.start + x.ms, title: `Coger bidón de ${x.ml} ml`, sub: x.name || 'por el camino' });
  if (S.feeding) {
    const dr = drinkObj();
    if (dr.runOut !== null) { const d = R.distAtTime(P, S.tl.t, dr.runOut), nx = (officialOnly()?[]:R.refillCandidates(fountains(), avoided)).find((f) => f.d > d); items.push({ km: d, ms: at(d), title: 'Aquí se te acaba el agua', sub: nx ? `la siguiente fuente: km ${km(nx.d)}` : officialOnly()?'revisa capacidad y paradas oficiales':'busca dónde rellenar' }); }
  }
  items.sort((a, b) => a.km - b.km);
  return { name: S.name, start: S.start, total: S.tl.total, track: S.track, tl: S.tl, puertos, items,
    marks: { tomas: tomas.map((f) => f.d), aguas: water.map((w) => w.d), muros: S.walls.map((w) => [w.start, w.end]) },
    footer: `Planificada con TactikVelo${sharedReferenceSuffix()} · ${new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })}` };
}
function tuboData() { return shareSheetData(tuboDataPlan); }
function tuboDataPlan(meals) {
  const water = usedWaterNow();
  const tomas = meals.map((f) => ({ d: f.d, ms: f.ms, text: tomaText(f), grams: f.grams, ...(f.station !== undefined ? { station: f.station } : {}) }));
  const stops = stations().map((x) => ({ d: x.d, ms: x.ms, name: x.name, stop: x.stop, water: x.water }));
  const picks = picksNow().map((x) => ({ d: x.d, ms: x.ms, name: x.name, ml: x.ml }));
  const rows = R.tubeRows({ tomas, stops, water: water.map((w) => ({ ...w })), picks });
  return { name: S.name + sharedReferenceSuffix(), km: S.track.distance, track: S.track, rows };
}
async function openSheet(kind) {
  const sh = SHEETS[kind], head = `<h3>${sh.title} <button class="linkbtn" data-act="close" aria-label="Cerrar">✕</button></h3>`;
  dialog.innerHTML = `<div class="dlg">${head}<p class="hint">Preparando la imagen…</p></div>`;
  if (!dialog.open) dialog.showModal();
  try {
    const data = kind === 'tubo' ? tuboData() : null;
    const { blob } = await sh.build(data);
    const c = CHU[kind]; c.data = data;
    if (c.url) URL.revokeObjectURL(c.url);
    c.blob = blob; c.url = URL.createObjectURL(blob);
    if (!dialog.open) return;
    dialog.innerHTML = `<div class="dlg cardlg">${head}
      <p class="hint">${sh.hint}</p>
      <div class="cardprev"><img src="${c.url}" alt="${sh.alt}"></div>
      <button class="btn primary block" data-act="chu-share" data-k="${kind}">Compartir</button>
      ${kind === 'tubo' ? `<label class="tube-size">Formato de impresión<select id="tubeheight"><option value="150">35 × 150 mm</option><option value="200" selected>35 × 200 mm</option></select></label><button class="btn block" data-act="tubo-pdf" ${data.rows.length ? '' : 'disabled'}>Descargar PDF a tamaño real</button><button class="btn block whatsapp-summary-btn" data-act="wa-summary">RESUMEN PARA WHATSAPP</button><p class="hint">Imprime al 100 %. Si no cabe, se divide en tiras numeradas. Comprueba la regla de 5 cm.</p>` : ''}
      <button class="btn block" data-act="chu-save" data-k="${kind}">Descargar la imagen</button></div>`;
  } catch (e) { dialog.innerHTML = `<div class="dlg">${head}<p class="warn">No se ha podido crear la imagen (${esc(e.message)}).</p></div>`; }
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
  for(const max of [...new Set([5000,2000,1000,500,250].map(n=>Math.min(n,S.full.points.length)))]){
    try{
      const code=await R.encodePlan(plan,S.full.points,{max});
      const decoded=await R.decodePlan(code);
      const full=R.buildTrack(decoded.points.map(([lat,lon,ele])=>({lat,lon,ele}))),dist=S.full.distance;
      if(Math.abs(full.distance/dist-1)>.01)continue;
      const offset=S.surfOffset||0,to=decoded.range?.[0]||0;
      const anchors=[...(S.range||[]).map(d=>({original:d,shared:d*full.distance/dist})),
        ...S.wps.map((w,i)=>({original:w.d+offset,shared:decoded.wps[i]?.d+to})),
        ...refills.map((w,i)=>({original:w.d+offset,shared:decoded.fuel.refills[i]?.d+to}))];
      if(anchors.some(({original,shared})=>{
        if(!Number.isFinite(shared))return true;
        const a=R.pointAt(S.full.points,original),b=R.pointAt(full.points,shared);
        return R.haversine(a.lat,a.lon,b.lat,b.lon)>50;
      }))continue;
      return `${location.href.split('#')[0]}#p=${code}`;
    }catch(e){if(!/tamaño|grande|límite/i.test(e.message))throw e;}
  }
  throw Error('El trazado no cabe con precisión suficiente en el enlace; exporta el archivo en su lugar');
}
async function linkAction(share) {
  try {
    // Los enlaces v1 solo incluyen los ajustes. El horario del remitente es orientativo.
    const ref = S.exp.reference ? withSharePlan(() => `${referenceLabel(S.exp.reference)} · ${dur(S.tl.total)} · llegada ${hm(S.start + S.tl.total)}`) : '';
    const url = await planLink(), kb = (url.length / 1000).toFixed(1).replace('.', ',');
    const note = url.length > 2600 ? ` Es largo (${kb} KB): si WhatsApp lo corta, comparte mejor el .gpx.` : ` (${kb} KB)`;
    if (share && navigator.share) {
      const text = ref ? `${S.name}\n${ref}\nAl abrir el enlace se recalcula el horario.` : `Plan de ruta: ${S.name}`;
      try { await navigator.share({ title: S.name, text, url }); } catch (e) { if (e.name !== 'AbortError') throw e; }
    } else {
      await navigator.clipboard.writeText(ref?`${ref}\nAl abrir el enlace se recalcula el horario.\n${url}`:url);
      toast(ref ? `Enlace copiado. El horario se recalcula al abrirlo.${note}` : `Enlace copiado.${note}`);
    }
  } catch (e) { toast(`No se ha podido crear el enlace (${e.message})`, true); }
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
  try {
    const { blob, tiles } = await buildCard(withSharePlan(cardForTimeline));
    if (CARD.url) URL.revokeObjectURL(CARD.url);
    CARD.blob = blob; CARD.url = URL.createObjectURL(blob);
    if (!dialog.open) return;
    dialog.innerHTML = `<div class="dlg cardlg"><h3>Ficha para compartir <button class="linkbtn" data-act="close" aria-label="Cerrar">✕</button></h3>
      ${tiles ? '' : '<p class="hint">No se ha podido cargar el fondo del mapa (sin conexión con OpenStreetMap): la ruta sale sobre fondo liso.</p>'}
      <div class="cardprev"><img src="${CARD.url}" alt="Ficha de la ruta: mapa con el viento, perfil y tiempo"></div>
      <button class="btn primary block" data-act="card-share">Compartir${S.exp.cardgpx ? ' con el .gpx' : ''}</button>
      <button class="btn block" data-act="card-save">Descargar la imagen</button>
      <button class="btn block" data-act="chuleta">${ic('clip')} Chuleta: puertos y comida para llevar</button>
      <button class="btn block" data-act="tubo">${ic('clip')} Chuleta de tubo: qué tomar y dónde</button>
      <button class="btn block" data-act="link-share">${ic('link')} Compartir el enlace del plan</button></div>`;
  } catch (e) {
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
const MENU_SUBS = { mapcard: 'submapa', profbox: 'subperfil', climbs: 'subclimbs', fountains: 'f-fuentes' };
/** La tarjeta usa solo el historial comparable de esta bici/ritmo, sin valores de ejemplo. */
function menuCalibrationHtml() {
  const c=timeCal(), key=R.timeCalibrationKey(S.pace), active=c.n>=3;
  const unique=new Map();
  for(const r of timeRows()) if(r?.key===key && typeof r.id==='string' && Number.isFinite(r.ratio) && r.ratio>=.6 && r.ratio<=1.8) unique.set(r.id,r);
  const recent=[...unique.values()].slice(-5);
  const dates=recent.map(r=>Number(r.id)).filter(t=>Number.isFinite(t)&&t>0&&Number.isFinite(new Date(t).getTime()));
  const last=dates.length?new Date(Math.max(...dates)).toLocaleDateString('es-ES',{day:'numeric',month:'short'}):'';
  const factor=new Intl.NumberFormat('es-ES',{minimumFractionDigits:2,maximumFractionDigits:2}).format(c.factor);
  const pct=Math.round((c.factor-1)*100);
  return `<section class="menu-cal" aria-label="Calibración de tiempo">
    <div class="menu-cal-head"><h3>Calibración de tiempo</h3><span class="menu-cal-status ${active?'active':''}">${active?'ACTIVA':c.n?'EN CURSO':'PENDIENTE'}</span></div>
    <div class="menu-cal-factor"><span>Factor <b class="num">${factor}</b></span><b class="num">${pct>0?'+':''}${pct} %</b></div>
    <p class="menu-cal-note">${c.n} actividad${c.n===1?'':'es'} comparable${c.n===1?'':'s'}${active?(last?' · Última: '+esc(last):''):' · Mínimo 3'}</p>
    <button type="button" class="mi menu-cal-register" data-act="ride-pick"><span>Registrar actividad</span>${ic('chevronright')}</button>
  </section>`;
}
function menuHtml() {
  const act = (a,t,i,extra='',cls='') => `<button type="button" class="mi ${cls}" data-act="${a}" ${extra}><span>${t}</span>${ic(i)}</button>`;
  return `<div class="menu-top"><button type="button" class="brandbtn" data-act="menu-close" aria-label="Cerrar el menú"><span class="burger x" aria-hidden="true"><i></i><i></i><i></i></span><img class="mark" src="icons/mark.svg" alt=""><span class="word">TACTIK<b>VELO</b></span></button>${versionHtml()}</div>
    <div class="menu-actions"><div class="mh">Acciones</div>
    ${act('er-open','En ruta','navmenu')}
    ${act('qv-open','Vista rápida','eyemenu')}
    ${act('llevar','Llevar y compartir','sharemenu','','mi-main')}
    ${act('fit','Descargar FIT','downloadmenu')}
    ${act('best','Mejor hora de salida','clockmenu')}
    ${act('deadlines','Horarios objetivo','clockmenu')}
    ${act('reverse','Invertir el sentido','reverse')}
    ${act('change-route','Cambiar de ruta','route')}
    </div>
    ${menuCalibrationHtml()}
    <div class="menu-settings"><div class="mh">Ajustes</div>
    ${act('planner-link','Guía del Planner','unfoldmenu','data-pv="guide"')}
    ${plannerPage ? act('sec-all','Plegar detalles del panel','foldmenu','data-v="0"')+act('sec-all','Abrir detalles del panel','unfoldmenu','data-v="1"') : ''}
    ${isStandalone()?'':act('install','Instalar la app','phone')}
    ${PACING_URL?act('to-pacing','Vatios y nutrición (Pacing)','bolt'):''}</div>`;
}
const menuOpen = () => !document.getElementById('menu').hidden;
function openMenu() {
  const m = document.getElementById('menu');
  m.innerHTML = menuHtml(); m.hidden = false; document.getElementById('menuscrim').hidden = false;
  document.getElementById('menubtn').setAttribute('aria-expanded', 'true'); document.body.classList.add('menuopen');
  m.scrollTop = 0; m.querySelector('.mi')?.focus({ preventScroll: true });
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
  if (!on) closeMenu();
}
/** Un cambio de panel sustituye el contenido en el mismo sitio. La vuelta
 * recupera la posición de lectura y conserva el modo y los cálculos. */
function goTo(id) {
  if (S.enruta) enrutaExit();
  closeMenu();
  if(id==='roadbook')return openBook();
  if(openAt(id))return;
  let target=id==='top'?'':id;
  if(!plannerPage && target){
    plannerScroll=window.scrollY;
    plannerFocus=document.activeElement?.dataset?.pv||id;
  }
  if(!['','briefing','sec-compare',...pvExport].includes(target))target='';
  if (plannerPage!==target) {
    closePfull();
    const full=document.querySelector('.map-wrap.full');
    if(full){full.classList.remove('full');document.body.classList.remove('noscroll');}
  }
  plannerPage=target;
  if(!target)BOOK_BACK=null;
  update();
  const focus=target ? document.querySelector('.pv-pagehead h2') :
    [...document.querySelectorAll('#top [data-pv]')].find(e=>e.dataset.pv===plannerFocus);
  focus?.focus({preventScroll:true});
  window.scrollTo({top:target?0:plannerScroll,behavior:'instant'});
}


// ---------- Vista rápida ----------
const QV = { open: false, all: false, timer: null, lock: null, from: null };
const qvOpen = () => QV.open && !!document.getElementById('qv')?.open;
/** ¿Se está viendo la hoja de ruta (diálogo o panel «En ruta» desplegado)? Mantiene vivos el reloj, el GPS y la pantalla encendida. */
const qvLive = () => qvOpen() || (S.enruta && S.sheet === 'expanded');
const WAKE_OK = () => 'wakeLock' in navigator;
function livePredictionHtml(){
  const G=QV.gps;
  if(!G?.want||!S.tl||!S.tlSlow)return '';
  if(!G.on||G.out||G.d==null||(S.pace.profile==='mtb'&&Date.now()-G.t>30000))return '<div class="live-prediction hint">Llegada estimada: sin posición fiable</div>';
  const now=Date.now(),args={controls:activeCutoffs(),fixAt:G.t};
  const a=R.progressForecast(S.track.points,S.tl.t,S.start,G.d,now,args);
  const b=R.progressForecast(S.track.points,S.tlSlow.t,S.start,G.d,now,args);
  if(!a||!b)return '<div class="live-prediction hint">Llegada estimada: esperando GPS</div>';
  return `<div class="live-prediction"><span class="eyebrow">Llegada estimada · desde posición actual</span><b class="num">${hm(a.eta)} – ${hm(Math.max(a.eta,b.eta))}</b>${b.next?`<small>${esc(b.next.name)} · margen conservador <b class="num">${analyticsDelta(b.next.margin)}</b></small>`:''}</div>`;
}
async function qvWake() {
  if (!S.enruta || !WAKE_OK() || !store.get('tv-wake', false) || QV.lock) return;
  QV.lock = 'pidiendo'; // evita pedir dos bloqueos a la vez
  try {
    const lock = await navigator.wakeLock.request('screen');
    if (!qvLive()) { lock.release().catch(() => {}); QV.lock = null; return; }
    QV.lock = lock; lock.addEventListener('release', () => { if (QV.lock === lock) QV.lock = null; });
  }
  catch { QV.lock = null; toast('El móvil no deja mantener la pantalla encendida ahora', true); store.set('tv-wake', false); renderQuick(); }
}
function qvRelease() { try { if (QV.lock && QV.lock !== 'pidiendo') QV.lock.release(); } catch { /* ya liberada */ } QV.lock = null; }
function ensureQuick() {
  let dlg = document.getElementById('qv');
  if (dlg) return dlg;
  dlg = document.createElement('dialog'); dlg.id = 'qv'; dlg.className = 'qv'; dlg.setAttribute('aria-labelledby', 'qv-title');
  document.body.appendChild(dlg);
  dlg.addEventListener('toggle', (e) => { const k = e.target.dataset?.qk; if (k) QVS[k] = e.target.open; }, true);
  dlg.addEventListener('close', () => {
    QV.open = false; clearInterval(QV.timer); QV.timer = null; qvRelease(); qvGpsStop(true);
    if(libraryShare?.overlay==='quick'){libraryShare.overlay=null;restoreLibraryShare();return;}
    if (S.enruta) return; // el modo En ruta conserva el bloqueo de scroll y su propio foco
    if (!document.querySelector('dialog.pfull[open], .map-wrap.full')) document.body.classList.remove('noscroll');
    (QV.from?.isConnected ? QV.from : document.querySelector('.pv-board [data-act="qv-open"]') || document.getElementById('menubtn'))?.focus?.({ preventScroll: true });
  });
  return dlg;
}
function openQuick(from) {
  if (!S.track || !S.tl) return;
  closeMenu();
  const dlg = ensureQuick(); QV.from = from || null; QV.open = true; QV.all = false; QV.jump = true;
  renderQuick();
  if (!dlg.open) dlg.showModal();
  document.body.classList.add('noscroll');
  dlg.querySelector('#qv-title')?.focus({ preventScroll: true });
  clearInterval(QV.timer); QV.timer = setInterval(() => { if (qvLive() && document.visibilityState === 'visible') renderQuick(); }, 60000);
}
/** El punto elegido en el mapa, el perfil o las gráficas: la fila visible más cercana queda marcada; al abrir, se baja hasta ella. */
function qvPick(dlg, body, mode) {
  dlg.querySelectorAll('.qv-row.pick').forEach((x) => x.classList.remove('pick'));
  if (S.cursorD === null || S.cursorD === undefined || mode === 'during' || mode === 'after') { QV.jump = false; return; }
  let best = null, bd = Infinity;
  dlg.querySelectorAll('.qv-row[data-d]').forEach((li) => { const dd = Math.abs(+li.dataset.d - S.cursorD); if (dd < bd) { bd = dd; best = li; } });
  if (!best) { QV.jump = false; return; }
  best.classList.add('pick'); best.setAttribute('data-pick', `Punto elegido · km ${km(S.cursorD)}`);
  if (QV.jump && body) { QV.jump = false; body.scrollTop = Math.max(0, best.offsetTop - body.clientHeight / 3); }
}
const QVS = { wx: false, pack: false, cloth: false, risk: false, verd: false, all: false }; // plegables abiertos: se conservan al repintar
function renderQuick() { if (!S.tl) return; const central = S.tl; const result=withPlan(() => renderQuickPlan(central)); if(libraryShare?.overlay)document.querySelectorAll('#qv [data-act="qv-edit"]').forEach(el=>el.hidden=true); return result; }
function renderQuickPlan(central) {
  const dlg = ensureQuick();
  if (!S.track || !S.tl) return;
  const T = S.tl.total, end = S.start + T, now = Date.now(), P = S.track.points, tAt = (d) => R.timeAt(P, S.tl.t, d);
  const tomas = S.feeding ? feeding() : [];
  const drink = S.feeding ? drinkObj() : null;
  const rows = R.hojaRutaRows(hojaRutaInput(tomas)).map((r) => ({ ...r, ms: at(r.d) - S.start }));
  const G = QV.gps;
  const stale=S.pace.profile==='mtb'&&G?.want&&G.d!=null&&now-G.t>30000;
  const held=S.pace.profile==='mtb'&&G?.want&&G.d!=null&&(G.out||stale);
  const gpsD=G?.on&&G.d!=null&&!G.out&&!stale&&now-(G.t||0)<120000?G.d:null;
  const qv = R.quickView({ rows, now, start: S.start, total: T, posD: held?G.d:gpsD });
  const when = (d) => (gpsD !== null ? now + (tAt(d) - tAt(gpsD)) : at(d)); // hora de paso: con GPS, contada desde donde estás
  const tot = S.feeding && !officialOnly() ? R.fuelTotals(tomas, foodsById(), T, { gph: S.gph, drink }) : null;
  const risks=R.weatherDigest(riskList());
  const alerts=R.rideAlerts({start:S.start,end,sun:sunTimes(),along:S.along||[]}).filter(a=>!/^lluvia|^frío/.test(a));
  const edit = (to, label, k) => `<button type="button" class="linkbtn qv-edit" data-act="qv-edit" data-k="${k}" data-to="${to}" aria-label="Editar ${label}">Editar</button>`;
  const rowHtml = (r) => {
    const { ttl, det } = hrText(r), tone = hojaTone(r);
    return `<li class="qv-row tone-${tone}${r.next ? ' next' : ''} qv-${r.kind}" data-d="${r.d}"${hojaBar(r)}><span class="qv-km num"><b><span class="qv-vh">Kilómetro </span>${km(r.d)}</b><small><span class="qv-vh">, a las </span>${hm(when(r.d))}</small></span><span class="qv-pt num"${r.kind === 'start' ? ' aria-hidden="true"' : ''}>${r.kind === 'start' ? '–' : `<span class="qv-vh">Parcial </span>${km(r.part || 0)}`}</span><span class="qv-ic" role="img" aria-label="${hojaLabel(r)}">${ic(hojaIcon(r))}</span><div class="qv-t"><b>${ttl}</b>${det ? `<small>${det}</small>` : ''}${r.next ? '<em class="qv-nx">Siguiente</em>' : ''}</div></li>`;
  };

  // cabecera en una línea y el resumen de puertos
  const ports = S.climbs.filter((c) => catOf(c)), portGain = ports.reduce((x, c) => x + c.gain, 0);
  const head = `<p class="qv-name"><b>${esc(S.name)}</b></p>
    <div class="kgrid kscan qv-time-grid" role="group" aria-label="Duración y llegada estimadas">
      ${kcell('Duración', clockDuration(central.total), 'h', durationSub())}
      ${kcell('Llegada', hm(S.start+central.total), '', S.exp.engine?'':'<span class="num time-range">Máx. est.: '+arrivalMax()+'</span>')}
    </div>
    <p class="hint">Hoja de ruta y avituallamiento · ${logisticsLabel()}.</p>${confidenceHtml()}
    <p class="qv-line num">${km(S.track.distance)} km · +${int(S.track.gain)} m${ports.length ? ` · ${ports.length} puerto${ports.length === 1 ? '' : 's'} · ${int(portGain)} m en subida` : ''}</p>
    ${(() => {
      const bad = risks.filter((r) => r.level === 'bad').length, warn = risks.length - bad;
      const chips = `${bad ? `<b class="rc bad">${bad} peligro${bad === 1 ? '' : 's'}</b>` : ''}${warn ? `<b class="rc warn">${warn} aviso${warn === 1 ? '' : 's'}</b>` : ''}`;
      const tags = alerts.length ? `<ul class="qv-alerts">${alerts.map((a) => `<li>${esc(a)}</li>`).join('')}</ul>` : '';
      const box = risks.length ? `<details class="riskbar qv-risk" data-qk="risk" data-lvl="${bad ? 'bad' : 'warn'}" ${QVS.risk ? 'open' : ''}><summary aria-label="Avisos de seguridad"><span class="rchips">${chips}</span><span class="rtop">${esc(risks[0].text)}</span></summary><ul class="risks">${risks.map((r) => `<li class="risk ${r.level}"><span class="rl"><b>${r.level === 'bad' ? 'Peligro' : 'Aviso'}</b> ${esc(r.text)}</span>${r.hint ? `<small>${esc(r.hint)}</small>` : ''}${r.weatherDetails?`<small class="wx-evidence">${esc(r.weatherDetails.map(x=>x.hint||x.text).join('\n'))}</small>`:''}</li>`).join('')}</ul></details>` : '';
      return box + tags;
    })()}`;
  const banner = wxStaleNote() + (qv.mode === 'during' && gpsD === null && !held ? '<p class="qv-ban">En marcha · según el plan, no por GPS</p>' : qv.mode === 'after' ? '<p class="qv-ban">La salida ya ha terminado</p>' : '');
  const gpsMsg = !G ? '' : G.err ? `<p class="warn">${esc(G.err)}</p>` : !G.want ? ''
    : G.doubt ? `<p class="warn">Posición MTB dudosa. ${held?'Se conserva el último punto fiable.':'Esperando señal fiable.'}</p>`
    : G.out ? `<p class="warn">${S.range ? 'Estás fuera del tramo elegido' : 'Estás fuera de la ruta'} (a ${int(G.offM)} m). ${held?'Se conserva el último punto fiable.':'Mientras, se sigue por el reloj.'}</p>`
    : stale ? '<p class="warn">Sin señal GPS reciente. Se conserva el último punto fiable.</p>'
    : gpsD !== null ? `<p class="qv-gps num">Vas por el km ${km(gpsD)} · te quedan ${km(Math.max(0, S.track.distance - gpsD))} km · llegas hacia las ${hm(when(S.track.distance))}</p>`
    : '<p class="hint">Buscando la señal del GPS…</p>';

  // «Ahora»: lo próximo que toca (solo con la salida en marcha, con GPS o si empieza en menos de 3 h)
  const upNext = qv.mode !== 'after' && (qv.mode === 'during' || gpsD !== null || S.start - now < 3 * 3600000) ? R.nextUp(qv.rest) : [];
  const LAB = { toma: 'Comer', agua: 'Agua', subida: 'Subida' };
  const inMin = (d) => { const m = Math.round((when(d) - now) / 60000); return m <= 0 ? 'ahora' : m < 90 ? `en ${m} min` : `a las ${hm(when(d))}`; };
  const nowCard = upNext.length ? `<section class="qv-now" aria-label="Lo próximo"><h3>Ahora</h3><ul>${upNext.map(({ type, row }) => `<li class="qv-n-${type}"><span class="qv-nl">${LAB[type]}</span><b>${hrText(row).ttl}</b><span class="num">km ${km(row.d)} · ${inMin(row.d)}</span></li>`).join('')}</ul></section>` : '';

  // totales y agua, en pocas líneas
  let totals = officialOnly()?officialLegsHtml():'', water = '';
  if (tot) {
    const hrs = T / 3600000, bg = bottleGroups().map((g) => `${g.n}× ${bottleText(g)}`).join(' + ') || 'sin bidones', ua = usedWaterNow();
    const runKm = drink.runOut !== null ? R.distAtTime(P, S.tl.t, drink.runOut) : null;
    totals = `<div class="qv-nums qv-tot"><div><span>Hidratos</span><b class="num">${int(tot.hc)}<small> g</small></b></div><div><span>Por hora</span><b class="num">${int(tot.hc / hrs)}<small> / ${int(S.gph)} g</small></b></div><div><span>Sodio</span><b class="num">${int(tot.na)}<small> mg</small></b></div>${tot.caf > 0 ? `<div><span>Cafeína</span><b class="num">${int(tot.caf)}<small> mg</small></b></div>` : ''}</div>
      ${tot.low.length ? `<p class="warn-inline">Se quedan flojas las horas ${tot.low.map((h) => h + 1).join(', ')}: menos del 80 % del objetivo.</p>` : ''}`;
    water = `<p class="qv-line num">Agua prevista: ${nf1.format(drink.need/1000)} l</p><p class="qv-line">${esc(bg)}${ua.length ? ` · rellenas en ${ua.slice(0, 4).map((u) => `km ${km(u.d)}${u.name ? ` ${esc(u.name)}` : ''}`).join(', ')}${ua.length > 4 ? '…' : ''}` : ''}</p>
      ${runKm !== null ? `<p class="bad">Te quedas sin agua hacia el km ${km(runKm)} (${hm(S.start + drink.runOut)}).</p>` : ''}`;
  }

  // hoja de ruta completa, por horas de marcha
  const hiddenN = qv.rest.filter((r) => !R.qvActionable(r)).length, showAll = QVS.all || !hiddenN;
  let groups = R.qvHours(qv.rest, tot ? tot.hours : []);
  if (!showAll) {   // se agrupa con todo (la hora floja se sigue viendo) y después se esconde lo que no pide nada
    let needNext = qv.rest.some((r) => r.next) && !qv.rest.some((r) => r.next && R.qvActionable(r));
    groups = groups.map((g) => ({ ...g, rows: g.rows.filter(R.qvActionable).map((r) => (needNext ? (needNext = false, { ...r, next: true }) : r)) }));
  }
  const flat = R.qvPartial(groups.flatMap((g) => g.rows), { from: qv.from });   // parcial entre las filas que se ven, no entre las ocultas
  let kk = 0; groups = groups.map((g) => ({ ...g, rows: g.rows.map(() => flat[kk++]) }));
  const hourHtml = groups.map((g) => { const a0 = S.start + g.h * 3600000, bz = tot && g.hc !== null ? `<span class="qv-hq num${(tot.hours[g.h] || {}).low ? ' low' : ''}">${int(g.hc)} / ${int(g.target)} g</span>` : ''; return `<li class="qv-hour"><div class="qv-hh"><b>Hora ${g.h + 1}</b><span class="num">${hm(a0)}–${hm(Math.min(end, a0 + 3600000))}</span>${bz}</div><ol class="qv-rows">${g.rows.length ? g.rows.map(rowHtml).join('') : '<li class="qv-quiet">Nada que hacer</li>'}</ol></li>`; }).join('');
  const road = `<div class="qv-head"><h3>Hoja de ruta</h3>${edit(S.feeding ? 'f-tomas' : 'sec-avit', 'las tomas', 'road')}</div>
    ${S.feeding ? '' : `<p class="qv-line">Plan de comida apagado. <button type="button" class="linkbtn" data-act="qv-edit" data-k="cfg" data-to="sec-avit">Configurar</button></p>`}
    <label class="check qv-hide"><input type="checkbox" data-qv-hide data-k="hide" ${QVS.all ? '' : 'checked'} ${hiddenN ? '' : 'disabled'}> Ocultar tramos sin acción${hiddenN ? ` (${hiddenN})` : ''}</label>
    ${S.wallsWhy ? `<p class="qv-line">Sin avisos de muro: ${esc(S.wallsWhy)}.</p>` : ''}
    ${qv.done ? `<p class="qv-done">${qv.done} ya pasad${qv.done === 1 ? 'a' : 'as'}</p>` : ''}
    <div class="qv-table"><div class="qv-th" aria-hidden="true"><span>Km total</span><span>Parc.</span><span></span><span>Detalle / nutrición / pacing</span></div>
    <ol class="qv-hours" aria-label="Hoja de ruta por horas">${hourHtml || '<li class="qv-none">Nada pendiente</li>'}</ol></div>`;

  // el tiempo, en segundo plano
  const hh=R.hourlyRows(S.along), stats=R.weatherStats(S.along);
  const number=(n,u)=>n==='—'?'—':esc(n)+' '+u;
  const q=skyRain();
  const wxGrid=hh.length?`<p class="eyebrow">Tiempo · ${logisticsLabel()}</p><div class="qv-nums qv-wxn" role="group" aria-label="Resumen del tiempo">
        <div><span>Cielo</span><b>${esc(q.skyMain)}</b><small>${esc(q.skySub)}</small></div>
        <div><span>Lluvia</span><b>${esc(q.rainMain)}</b><small>${esc(q.rainSub)}</small></div>
        <div><span>Aire</span><b class="num">${number(stats.air,'°C')}</b><small>Sensación mín. ${number(stats.feels,'°C')}</small></div>
        <div><span>Viento máx.</span><b class="num">${number(stats.wind,'km/h')}</b><small>Rachas ${number(stats.gust,'km/h')}</small></div></div>`:'';
  const wxHtml=hh.length
    ? `<details class="qv-d" data-qk="wx" ${QVS.wx?'open':''}><summary>Hora a hora</summary><div class="wrap-x"><table class="qv-wx"><thead><tr><th scope="col">Hora</th><th scope="col">Aire</th><th scope="col">Sensación</th><th scope="col">Viento</th><th scope="col">Rachas</th><th scope="col">Lluvia</th></tr></thead><tbody>${hh.map(w=>`<tr><th scope="row" class="num">${pvClock(w.eta)}</th>${[['temp','°C'],['feels','°C'],['wind','km/h'],['gust','km/h'],['rainProb','%']].map(([key,u])=>`<td class="num">${number(R.weatherNumber(w[key]),u)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`
    : `<p class="qv-line">${S.sources?.weather===false?'Previsión desactivada.':S.wxErr?esc(S.wxErr):'Sin previsión todavía.'}</p>`;
  const invQ = S.feeding && !officialOnly() ? invData() : null, cl = clothTips();
  const gk = gearItems(), gearKey = gk.meteo.filter((x) => x.crit && !gk.st.done[x.id]);
  const gearHtmlQ = gearKey.length ? `<p class="qv-line qv-gear"><b>Equipo clave</b> · ${gearKey.map((x) => esc(x.label)).join(' · ')} <button type="button" class="linkbtn" data-act="gear-go">Ver la lista</button></p>` : '';
  const briefHtml = cl.length || gearHtmlQ ? `<section class="qv-brief" aria-label="Qué ponerse">${cl.length ? clothingHtml() : ''}${gearHtmlQ}</section>` : '';
  const packHtml = invQ && (invQ.pockets.length || invQ.bike.bottles.length) ? `<details class="qv-d" data-qk="pack" ${QVS.pack ? 'open' : ''}><summary>Qué llevas</summary>${invHtml(invQ, true)}${tot ? water : ''}</details>` : '';

  const keep = dlg.querySelector('.qv-body')?.scrollTop || 0;
  const fe = document.activeElement, erR0 = document.getElementById('er-road'), focused = dlg.contains(fe) || erR0?.contains(fe) ? (fe.dataset?.k || fe.dataset?.act) : null; // para no perder el sitio al repintar
  const wake = store.get('tv-wake', false), geo = 'geolocation' in navigator && qv.mode !== 'after';
  const barH = `<div class="qv-bar"><h2 id="qv-title" tabindex="-1">Vista rápida</h2><button type="button" class="iconbtn" data-act="qv-close" aria-label="Cerrar la vista rápida">${ic('close')}</button></div>
`, bodyH = `    <div class="qv-body">
      ${head}
      ${verdictHtml({ fold: true })}
      ${wxGrid}
      ${briefHtml}
      ${banner}${gpsMsg}
      ${livePredictionHtml()}
      ${nowCard}
      ${totals}
      ${S.feeding ? `<div class="qv-head"><h3>Agua</h3>${edit('f-bidones', 'el agua', 'water')}</div>${water}` : ''}
      ${road}
      <div class="qv-head"><h3>Tiempo</h3>${edit('sec-tiempo', 'el tiempo', 'wx')}</div>
      ${wxHtml}
      ${packHtml}
    </div>
`, wakeH = `    ${geo || WAKE_OK() ? `<div class="qv-wakebar">
      ${geo ? `<button type="button" class="btn qv-gpsb" data-act="qv-gps" data-k="gps" aria-pressed="${!!(G && G.want)}">${G && G.want ? 'Dejar de seguir' : 'Ver dónde voy'}</button>` : ''}
      ${WAKE_OK() ? `<button type="button" class="btn qv-wake" data-act="qv-wake" data-k="wake" aria-pressed="${wake}">${geo ? 'Pantalla encendida' : 'Mantener pantalla encendida'} <b class="num">[${wake ? 'ON' : 'OFF'}]</b></button>` : ''}
    </div>` : ''}
`;
  const erRoad = S.enruta && S.sheet === 'expanded' ? document.getElementById('er-road') : null;
  if (dlg.open || !erRoad) {
    dlg.innerHTML = barH + bodyH + `<div class="qv-wakebar qv-mapbar"><button type="button" class="btn" data-act="er-open">${ic('map')} En ruta · Abrir mapa ${ic('chevronright')}</button></div>`;
    const nb = dlg.querySelector('.qv-body'); if (nb) nb.scrollTop = keep;
    qvPick(dlg, nb, qv.mode);
    if (focused) dlg.querySelector(`[data-k="${focused}"], [data-act="${focused}"]`)?.focus({ preventScroll: true });
  }
  if (erRoad) {   // el mismo contenido, sin la barra del diálogo, dentro del panel
    const k2 = erRoad.querySelector('.qv-body')?.scrollTop || 0;
    erRoad.innerHTML = bodyH + wakeH;
    if (geo) erRoad.querySelector('.qv-body').insertAdjacentHTML('beforeend', '<div class="qv-foot"><p class="hint">Tu posición no sale del móvil ni se guarda.</p></div>');
    const nb2 = erRoad.querySelector('.qv-body'); if (nb2) nb2.scrollTop = k2;
    qvPick(erRoad, nb2, qv.mode); ER.qvMode = qv.mode;
    if (focused) erRoad.querySelector(`[data-k="${focused}"], [data-act="${focused}"]`)?.focus({ preventScroll: true });
  }
}
// ---------- Modo «En ruta»: el mapa a pantalla completa y un panel inferior de tres alturas ----------
// Es una pantalla aparte: la página de secciones no cambia. El mapa y su control se MUEVEN aquí y vuelven a su sitio al salir;
// las gráficas y la hoja de ruta se pintan de nuevo dentro del panel (no se mueven, para no duplicar ids).
const ER = { ph: null, from: null, h: null, drag: null, prof: null, raf: 0, follow: false };
const ER_STATES = ['collapsed', 'half', 'expanded'];
function renderErSurface() {
  const box = document.getElementById('er-surface-legend');
  if (!box) return;
  const on = S.mode === 'superficie', changed = box.hidden === on;
  box.hidden = !on;
  if (on) box.innerHTML = ['carretera','pista','sendero',''].map(k => sw(surfColor(k), SURF[k])).join('');
  document.querySelectorAll('[data-chip="surface"]').forEach(b=>b.setAttribute('aria-pressed',String(on)));
  if (changed) erLayout();
}
function erHeights() {
  const root = document.getElementById('enruta'); if (!root) return null;
  const H = root.clientHeight, top = root.querySelector('.er-top')?.offsetHeight || 0;
  const collapsed = 136, expanded = Math.max(collapsed + 120, Math.min(Math.round(H * 0.9), H - top));
  return { collapsed, half: Math.max(collapsed + 80, Math.min(Math.round(H * 0.5), expanded - 60)), expanded };
}
/** Mientras el modo está abierto, la página de debajo no recibe foco ni la lee el lector de pantalla. */
function erInert(on) { for (const el of [document.querySelector('header.top'), document.getElementById('main')]) if (el) el.toggleAttribute('inert', on); }
function erLayout() {
  const root = document.getElementById('enruta'), sh = document.getElementById('er-sheet'); if (!root || !sh) return;
  ER.h = erHeights();
  const em = root.querySelector('.er-map'); em.style.bottom = `${ER.h.collapsed}px`; em.style.top = `${root.querySelector('.er-top')?.offsetHeight || 0}px`;
  sh.style.height = `${ER.h[S.sheet]}px`;
  map?.invalidateSize(); windCanvasReset();
}
/** Centra el mapa en un punto dejándolo visible por encima del panel (el mapa ocupa lo que deja libre el panel colapsado). */
function mapCenterOn(lat, lon) {
  if (!map?._loaded) return;
  const delta = S.enruta && ER.h ? (ER.h[S.sheet] - ER.h.collapsed) / 2 : 0, z = map.getZoom();
  map.panTo(map.unproject(map.project([lat, lon], z).add([0, delta]), z), { animate: false });
}
function erMiniHtml() {
  const t = S.track, N = 120;
  if (!ER.prof || ER.prof.t !== t) { const ys = []; for (let k = 0; k <= N; k++) ys.push(R.pointAt(t.points, (k / N) * t.distance).es); ER.prof = { t, ys }; }
  const ys = ER.prof.ys, lo = Math.min(...ys), span = Math.max(1, Math.max(...ys) - lo);
  const pts = ys.map((e, k) => `${((k / N) * 360).toFixed(1)},${(40 - ((e - lo) / span) * 34).toFixed(1)}`).join(' ');
  return `<svg viewBox="0 0 360 44" preserveAspectRatio="none" role="img" aria-label="Perfil de la ruta: arrastra para elegir un punto"><polygon points="0,44 ${pts} 360,44" class="er-mfill"/><polyline points="${pts}" class="er-mline"/><line id="er-mcur" x1="0" x2="0" y1="0" y2="44" class="er-mcur"/></svg>`;
}
function erUpdate() {
  if (!S.enruta || !S.track) return;
  const d = S.cursorD ?? 0, w = wxAt(d), q = R.pointAt(S.track.points, d);
  const kpi = document.getElementById('er-kpi');
  if (kpi) kpi.textContent = R.kpiLine({ km: d / 1000, ele: q.es, wind: w?.wind ?? undefined, from: w?.windFrom != null ? compass(w.windFrom) : undefined });
  const cur = document.getElementById('er-mcur');
  if (cur) { const x = (d / (S.track.distance || 1)) * 360; cur.setAttribute('x1', x); cur.setAttribute('x2', x); }
  const road = document.getElementById('er-road'); if (road && S.sheet === 'expanded') qvPick(road, null, ER.qvMode || 'before');
  if (ER.follow) { ER.follow = false; mapCenterOn(q.lat, q.lon); }
}
function erSchedule() { if (!ER.raf) ER.raf = requestAnimationFrame(() => { ER.raf = 0; erUpdate(); }); }
function erFill() {
  if (!S.enruta) return;
  const ch = document.getElementById('er-charts'), rd = document.getElementById('er-road');
  if (ch) { if (S.sheet !== 'half') ch.innerHTML = ''; else if (!S.along) ch.innerHTML = '<p class="hint">Cargando la previsión…</p>'; else renderCharts(); }
  if (S.sheet === 'expanded') renderQuick(); else if (rd) rd.innerHTML = '';
  erUpdate();
}
function erSet(state) {
  const sh = document.getElementById('er-sheet'); if (!S.enruta || !sh || !ER_STATES.includes(state)) return;
  S.sheet = state; sh.dataset.state = state; sh.classList.remove('dragging');
  if (ER.h) sh.style.height = `${ER.h[state]}px`;
  const hd = sh.querySelector('.er-handle'); hd?.setAttribute('aria-valuetext', { collapsed: 'Cerrado', half: 'A la mitad', expanded: 'Abierto' }[state]);
  erFill();
  if (state === 'expanded') { clearInterval(QV.timer); QV.timer = setInterval(() => { if (qvLive() && document.visibilityState === 'visible') renderQuick(); }, 60000); qvWake(); }
  else if (!qvOpen()) { clearInterval(QV.timer); QV.timer = null; qvRelease(); }   // el GPS sigue mientras estás en el modo
}
function erDragBind(hd, sh) {
  hd.addEventListener('pointerdown', (e) => {
    if (e.target.closest('a')) return;
    e.preventDefault(); hd.setPointerCapture?.(e.pointerId);
    ER.drag = { y: e.clientY, h: sh.getBoundingClientRect().height, ly: e.clientY, lt: performance.now(), vy: 0, moved: 0 };
    sh.classList.add('dragging');
  });
  hd.addEventListener('pointermove', (e) => {
    const g = ER.drag; if (!g || !ER.h) return;
    const now = performance.now(), dt = Math.max(1, now - g.lt);
    g.vy = 0.6 * g.vy + 0.4 * ((e.clientY - g.ly) / dt); g.ly = e.clientY; g.lt = now; g.moved = Math.max(g.moved, Math.abs(e.clientY - g.y));
    sh.style.height = `${Math.max(ER.h.collapsed, Math.min(ER.h.expanded, g.h - (e.clientY - g.y)))}px`;
  });
  const end = () => { const g = ER.drag; if (!g) return; ER.drag = null; erSet(g.moved < 6 ? R.sheetNext(S.sheet) : R.sheetSnap(sh.getBoundingClientRect().height, ER.h, g.vy)); };
  hd.addEventListener('pointerup', end); hd.addEventListener('pointercancel', end);
  hd.addEventListener('keydown', (e) => {
    const i = ER_STATES.indexOf(S.sheet);
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); erSet(R.sheetNext(S.sheet)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); erSet(ER_STATES[Math.min(2, i + 1)]); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); erSet(ER_STATES[Math.max(0, i - 1)]); }
  });
}
function enrutaEnter(from) {
  const wrap = document.getElementById('mapwrap');
  if (S.enruta || !S.track || !S.tl || S.stage !== 'plan' || !map || !wrap) return;
  closeMenu(); const q = document.getElementById('qv'), fromQuick = !!q?.open; if (fromQuick) q.close();
  ER.from = (fromQuick ? QV.from : from) || null; ER.prof = null; ER.firmPrev = 'track';
  const root = document.createElement('div'); root.id = 'enruta'; root.className = 'enruta'; root.setAttribute('role', 'region'); root.setAttribute('aria-label', 'En ruta');
  root.innerHTML = `<div class="er-top"><button type="button" class="erexit" data-act="er-exit" aria-label="Salir del modo En ruta">${ic('close')}<span>Salir</span></button><b class="er-name">${esc(S.name)}</b>
      <div class="chiprow seg mini chips er-chips" role="group" aria-label="Capas del mapa">${chipRowHtml(true)}</div><div class="legend er-surface-legend" id="er-surface-legend" aria-label="Leyenda del firme" hidden></div></div>
    <div class="er-map" id="er-map"></div>
    <section class="er-sheet" id="er-sheet" data-state="collapsed" aria-label="Datos del punto elegido">
      <div class="er-handle" role="separator" aria-orientation="horizontal" tabindex="0" aria-label="Panel: arrastra o pulsa Intro para cambiar su altura" aria-valuetext="Cerrado"><i></i><a class="er-osm" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a></div>
      <div class="er-kpi num" id="er-kpi" aria-live="off"></div>
      <div class="er-mini" id="er-mini">${erMiniHtml()}</div>
      <div class="er-body"><div id="er-charts"></div><div id="er-road"></div></div>
    </section>`;
  document.body.appendChild(root);
  ER.ph = document.createComment('mapwrap'); wrap.parentNode.insertBefore(ER.ph, wrap);
  document.getElementById('er-map').appendChild(wrap);
  S.enruta = true; S.sheet = 'collapsed';
  erInert(true);
  document.body.classList.add('noscroll');
  try { history.pushState({ enruta: 1 }, ''); } catch { /* sin historial: se sale con el botón */ }
  erDragBind(root.querySelector('.er-handle'), document.getElementById('er-sheet'));
  document.getElementById('er-road').addEventListener('toggle', (e) => { const k = e.target.dataset?.qk; if (k) QVS[k] = e.target.open; }, true);
  renderErSurface(); erLayout(); erSet('collapsed');
  if (!fitted) drawMap();
  layersUi(); windAnimToggle(); windCanvasReset();
  root.querySelector('.erexit').focus({ preventScroll: true });
}
function enrutaExit(o = {}) {
  if (!S.enruta) return;
  const root = document.getElementById('enruta'), wrap = document.getElementById('mapwrap');
  if (wrap && ER.ph?.parentNode) { ER.ph.parentNode.insertBefore(wrap, ER.ph); }
  ER.ph?.remove(); ER.ph = null; S.enruta = false; S.sheet = null; ER.h = null; ER.drag = null;
  erInert(false);
  if (o.silent && history.state?.enruta) { try { history.replaceState(null, '', location.href); } catch { /* sin historial */ } }
  if (!qvOpen()) { clearInterval(QV.timer); QV.timer = null; qvRelease(); qvGpsStop(true); }
  root?.remove();
  if (!document.querySelector('dialog.pfull[open], .map-wrap.full, dialog#qv[open]')) document.body.classList.remove('noscroll');
  if (o.silent) return;
  if(libraryShare?.overlay==='enruta'){libraryShare.overlay=null;restoreLibraryShare();return;}
  map?.invalidateSize(); windAnimToggle(); windCanvasReset(); layersUi();
  (ER.from?.isConnected ? ER.from : document.querySelector('.pv-board [data-act="er-open"]') || document.getElementById('menubtn'))?.focus?.({ preventScroll: true });
}
/** Sale con el botón o con Escape: si hay una entrada de historial puesta al entrar, se retira con «atrás». */
function erLeave() { if (history.state?.enruta) history.back(); else enrutaExit(); }
window.addEventListener('popstate', () => { if (S.enruta) enrutaExit(); });
window.addEventListener('resize', () => { if (S.enruta) erLayout(); });
window.visualViewport?.addEventListener('resize', () => { if (S.enruta) erLayout(); });
function erMiniPick(e) {
  const svg = e.target.closest('#er-mini')?.querySelector('svg'); if (!svg || !S.track) return;
  const r = svg.getBoundingClientRect(), f = Math.max(0, Math.min(1, (e.clientX - r.left) / (r.width || 1)));
  ER.follow = true; focusAt(f * S.track.distance);
}

// ---- GPS: dónde voy (solo si lo pides; la posición no sale del móvil ni se guarda) ----
function qvGpsFix(pos) {
  const G = QV.gps; if (!G || !G.want || !S.track || !S.tl) return;
  const { latitude: lat, longitude: lon, accuracy } = pos.coords;
  if (accuracy > 100) {
    if(S.pace.profile==='mtb'&&!G.doubt){
      G.doubt=true; G.out=true;
      if(qvLive())renderQuick();
    }
    return;
  }
  const now = Date.now(), P = S.track.points;
  const rp = R.routePos(P, lat, lon, { prevD: G.d ?? null, dtMs: G.t ? now - G.t : 0, expectD: R.distAtTime(P, S.tl.t, Math.max(0, now - S.start)) });
  if (!rp) return;
  const wasOut = G.out; G.on = true; G.err = '';
  G.doubt=S.pace.profile==='mtb'&&!rp.outside&&(!mtbPositionOK(P,pos.coords,rp,G.d,G.t?now-G.t:0)||now-pos.timestamp>30000);
  if (rp.outside||G.doubt) { G.out = true; G.offM = rp.off; } else { G.out = false; G.d = rp.d; G.t = now; }
  if (Math.abs(rp.d - (G.paintD ?? -1e9)) > 50 || now - (G.paintT || 0) > 15000 || wasOut !== G.out) { G.paintD = rp.d; G.paintT = now; if (qvLive()) renderQuick(); }
}
function qvGpsStart() {
  const G = QV.gps || (QV.gps = { want: false, on: false, id: null });
  G.want = true; G.err = '';
  if (!('geolocation' in navigator)) { G.err = 'Este móvil no da la ubicación.'; G.want = false; return; }
  if (G.id !== null) return;
  G.id = navigator.geolocation.watchPosition(qvGpsFix, (e) => {
    G.err = e.code === 1 ? 'Has negado la ubicación. Actívala en los ajustes del navegador para ver dónde vas.' : 'No se ha podido saber dónde estás ahora mismo.';
    if (e.code === 1) qvGpsStop(true);
    if (qvLive()) renderQuick();
  }, { enableHighAccuracy: true, maximumAge: 10000, timeout: 30000 });
}
/** Para de escuchar el GPS. Con `forget` además olvida que lo querías y dónde ibas. */
function qvGpsStop(forget) {
  const G = QV.gps; if (!G) return;
  if (G.id !== null) { try { navigator.geolocation.clearWatch(G.id); } catch { /* sin GPS */ } G.id = null; }
  if (forget) { G.want = false; G.on = false; G.d = null; G.t = null; G.out = false; G.doubt=false; }
}
document.addEventListener('visibilitychange', () => {
  const G = QV.gps;
  if (document.visibilityState === 'hidden') qvGpsStop(false);
  else if (qvLive() && G && G.want) qvGpsStart();
  if (document.visibilityState === 'visible' && qvLive()) { renderQuick(); qvWake(); } });

// ---------- Sin conexión: la app se guarda para poder abrirla sin cobertura ----------
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  window.addEventListener('load', () => {
    setupAppUpdates({ version: APP_VERSION, beforeReload: async () => {
      if(S.stage==='strategy')return 'Guarda o cancela la estrategia antes de actualizar la aplicación.';
      if (S.enruta || S.raceView || document.querySelector('dialog[open]')) return 'Sal de la vista en ruta o cierra la ventana antes de actualizar.';
      if (SYNC.busy || LIB_LOADING) return 'Espera a que termine la sincronización o la carga de rutas.';
      if (LIB_UNSAVED) return 'Hay cambios sin guardar. Exporta una copia antes de actualizar.';
      if (S.id && !saveLast()) return 'No se pudo guardar la estrategia. Exporta una copia antes de actualizar.';
      await Promise.all([...LIB_PENDING]);
      if (LIB_UNSAVED || SYNC.busy || S.enruta || S.raceView || document.querySelector('dialog[open]')) return 'Termina la operación actual antes de actualizar.';
      return null;
    } });
  });
}

// ---------- Eventos ----------
document.getElementById('menubtn').addEventListener('click', () => (menuOpen() ? closeMenu() : openMenu()));
document.getElementById('menuscrim').addEventListener('click', closeMenu);
document.addEventListener('keydown', (e) => {
  if(e.key==='Escape' && WATER_VIEW.full && !dialog.open){e.preventDefault(); WATER_UI?.collapse(); return;}
  if (e.key === 'Escape' && S.enruta && !menuOpen() && !document.querySelector('dialog[open]')) erLeave();
  else if (e.key === 'Escape' && menuOpen()) { closeMenu(); document.getElementById('menubtn').focus(); }
  else if (e.key === 'Escape' && document.getElementById('layerpanel') && !document.getElementById('layerpanel').hidden) closeLayers(true);
  else if (e.key === ' ' && e.target.classList?.contains('layersbtn')) { e.preventDefault(); e.target.click(); }
});
window.addEventListener('resize', () => { if (menuOpen()) closeMenu(); });
dialog.addEventListener('close', () => { BEST.open = false; BEST.previewDay=null; START_PICK = null; if (!dialog.open) {libraryObserver?.disconnect();raceSnapshot=null;++raceLoad;if(libraryShare){if(libraryShare.overlay)return;if(libraryShare.previous){restoreLibraryShare();return;}libraryShare=null;return;}if(S.raceView&&S.track){dialog.innerHTML='';returnHome();}} });
document.addEventListener('toggle', (e) => {
  const d = e.target, k = d?.dataset?.sec;
  if (!k) return;
  if (S.open[k] !== d.open) {
    S.open[k] = d.open; saveLast(); if(!S.raceView)store.set('tv-open', S.open);   // y se recuerda para las próximas rutas
    // Las ventanas de la configuración se calculan al abrirse; la duda del viento se pide al consultar su motor.
    if(d.open&&S.stage==='strategy'){if(d.matches('.ss-fold'))renderStrategyStep();else if(k==='motion-study'||k==='road-study')askGusts();}
  }
  // al abrir lo que contiene el mapa, Leaflet recalcula su tamaño y encuadra si aún no lo había hecho
  if (map && (d.contains(document.getElementById('map')))) {
    if (d.open && mapShown()) { map.invalidateSize(); if (!fitted) drawMap(); windAnimToggle(); windCanvasReset(); } else windAnimToggle();
  }
}, true);

document.addEventListener('keydown', e=>{
  if(e.key==='Escape' && !e.defaultPrevented && S.stage==='plan' && plannerPage && !S.enruta &&
    !menuOpen() && !document.querySelector('dialog[open],.map-wrap.full') && !e.target.matches('input,select,textarea')){
    // Hace lo mismo que el botón de volver. Sin esto, la misma tecla cerraría la ventana que se acaba de abrir.
    e.preventDefault();plannerLink('back');
  }
});
document.addEventListener('click', async (e) => {
  { // tocar una fila de la vista rápida fija ese km también en el mapa, el perfil y las gráficas
    const row = e.target.closest('.qv-row[data-d]');
    if (row && !e.target.closest('button, a, input, select, summary') && S.track) {
      const d = +row.dataset.d;
      if (Number.isFinite(d)) {
        const dd0 = Math.max(0, Math.min(S.track.distance, d));
        focusAt(dd0);
        if (map?._loaded) { const q = R.pointAt(S.track.points, dd0); mapCenterOn(q.lat, q.lon); } // al cerrar la vista rápida (o con el panel «En ruta») el mapa ya está en ese punto
        document.querySelectorAll('.qv-row.pick').forEach((x) => { x.classList.remove('pick'); x.removeAttribute('data-pick'); });
        row.classList.add('pick'); row.setAttribute('data-pick', `Punto elegido · km ${km(d)}`);
      }
    }
  }
  const chip = e.target.closest('[data-chip]');
  if (chip?.dataset.chip === 'surface') {
    if (S.mode === 'superficie') S.mode = ER.firmPrev || 'track';
    else { ER.firmPrev = S.mode; S.mode = 'superficie'; if (!S.surf && !S.sLoading) fetchSurface(); }
    return update();
  }
  if (chip && LAYERS.some(([k]) => k === chip.dataset.chip)) { S[chip.dataset.chip] = !S[chip.dataset.chip]; layersApplied(); return; }
  const mode = e.target.closest('#modes [data-mode]'); // «Guardar referencia» también usa data-mode
  if (mode) { S.mode = mode.dataset.mode; return update(); }

  const view = e.target.closest('[data-view]');
  if (view) { S.view = view.dataset.view; startStepSearches(); return update(); }
  const prf = e.target.closest('[data-profile]');
  if (prf && paceProfile(prf.dataset.profile)) { retime(); return update(); }
  const es_ = e.target.closest('[data-elesrc]');
  if (es_ && !es_.disabled) { S.eleSrc = es_.dataset.elesrc; if (S.eleSrc === 'dem' && !S.dem) return fetchDem(); build(); return update(); }
  const cv = e.target.closest('[data-climbview]');
  if (cv) { S.climbView = cv.dataset.climbview; return update(); }
  const pc = e.target.closest('[data-profcolor]');
  if (pc) { S.profColor = pc.dataset.profcolor; saveLast(); return renderProfile(); }
  const fm = e.target.closest('[data-feedmode]');
  if (fm) { if (!keepOwn()) return; S.feedMode = fm.dataset.feedmode; fuel().tomas = null; return update(); }
  const gph = e.target.closest('[data-gph]');
  if (gph) { if (!keepOwn()) return; S.gph = +gph.dataset.gph; S.gphAuto = false; fuel().tomas = null; return update(); }
  const b = e.target.closest('[data-act]') || e.target.closest('[data-water-row]')?.querySelector('[data-act="water-preview"]');
  if (!b) return;
  const act = b.dataset.act;
  if(SYNC.applying&&act!=='cloud-open'&&act!=='close'){toast('Guardando cambios sincronizados…');return;}
  if(act.startsWith('step-'))return strategyStepAction(act.slice(5),b);
  if(act.startsWith('cloud-')){void cloudAction(act).catch(e=>{SYNC.error=true;SYNC.message=e.message;cloudRefresh();});return;}
  if (b.closest('#menu') && act !== 'goto') closeMenu();
  if (act === "planner-link") return plannerLink(b.dataset.pv);
  if (act==='rb-view') return pvRoadbookView(b.dataset.rb, Number(b.dataset.offset)||0);
  if (act==='pv-reviewed') { pvChecked=pvTiming();return goTo('top'); }
  if(act==='rider-edit')return riderEdit();
  if(act==='habits-edit')return profileHabits();
  if(act==='garage-open')return garageOpen();
  if(act==='garage-add'||act==='garage-edit')return garageEdit(act==='garage-edit'?b.dataset.id:'');
  if(act==='garage-delete'){
    const g=riderGarage();if(!confirm('¿Eliminar esta bicicleta de tu garaje? Las rutas guardadas conservarán sus parámetros.'))return;
    if(!store.set(RIDER_KEY,normalizeGarage({...g,bikes:g.bikes.filter(x=>x.id!==b.dataset.id)})))return toast('No se pudo guardar el cambio.',true);
    if(S.track&&S.stage==='setup')renderSetup();return garageOpen();
  }
  if (act === 'work-settings') return workSettings();
  if (act === 'tactica-work-settings') return workSettings({fromTactic:true});
  if (act === 'tactica-create-configured') { dialog.close(); return tacticaStart(); }
  if (act === 'tactica-review-tomas') { if (dialog.open) dialog.close(); return goTo('f-tomas'); }
  if (act === 'file') document.getElementById('file').click();
  else if (act === 'install') installApp();
  else if (act === 'install-copy') { try { await navigator.clipboard.writeText(APP_URL()); toast('Enlace copiado'); } catch { toast('No se ha podido copiar', true); } }
  else if (act === 'recent') showRecent();
  else if(act==='lib-enruta')openLibraryMobile(b.dataset.id);
  else if(act==='lib-share')showLibraryShare(b.dataset.id);
  else if(act==='lib-share-back'){if(libraryShare?.previous)restoreLibraryShare();else showRecent();}
  else if(act==='lib-options')libraryMenu(b.parentElement);
  else if(act==='lib-delete'){if(confirm('¿Eliminar esta ruta y su preparación local?'))await libraryDelete(b.dataset.id);}
  else if(act==='lib-plan'){libraryShare=null;const r=libraryRoutes().find(r=>r.id===b.dataset.id);if(r){dialog.close();openRoute(r.name,r.pts,{...(recentPlan(r.id)||{id:r.id}),dem:r.dem});}}
  else if(act==='lib-book')openLibraryBook(b.dataset.id);
  else if(act==='lib-run')await libraryRun(b.dataset.do,b);
  else if (act === 'lib-copy-plan' || act === 'lib-copy-display') await copyLibraryCode(b,act==='lib-copy-plan');
  else if (act === 'lib-prepare') await prepareLibraryCodes(b);
  else if (act === 'hub-race' || act === 'hub-analytics') hubChoose(act === 'hub-race' ? 'race' : 'analytics');
  else if (act === 'rd-return')hubChoose('race');
  else if (act === 'hub-routes') hubChoose('race',true);
  else if (act === 'hub-open') hubOpen(b.dataset.id,b.dataset.module,b.dataset.codes==='1');
  else if (act === 'analytics-report') analyticsUi?.openReport(b.dataset.id);
  else if (act === 'analytics-open') analyticsUi?.open();
  else if (act === 'analytics-save') analyticsSavePicker();
  else if (act === 'precision-pin') { const p=precisionFor();if(p){precisionA={key:precisionRouteKey(),total:p.central,work:p.work};S.open['precision-engine']=true;renderTop();} }
  else if (act === 'precision-unpin') { precisionA=null;S.open['precision-engine']=true;renderTop(); }
  else if (act === 'precision-map') { S.mode='precision'; goTo('mapcard'); }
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
  else if (act === 'close') {if(libraryShare?.previous&&!libraryShare.overlay)restoreLibraryShare();else dialog.close();}
  else if (act === 'example') {
    try { const res = await fetch('ejemplo.gpx'); const g = R.parseGPX(await res.text()); openRoute(g.name, g.points,CLOUD_CONFIG?.pilot===true?{id:'tv-pilot-v48-example'}:null); }
    catch { toast('No se ha podido cargar la ruta de ejemplo', true); }
  } else if (act === 'resume' || act === 'open-rec') {
    const last = store.get(K_LAST, null);
    const id = act === 'resume' ? last?.id : b.dataset.id;
    const r = libraryRoutes().find((x) => x.id === id);
    if (dialog.open) dialog.close();
    if (r) openRoute(r.name, r.pts, { ...(recentPlan(r.id) || {id:r.id}), dem:r.dem });
  } else if (act === 'forget') { store.del(K_LAST); renderHome(); }
  else if(act==='del-rec'){await libraryDelete(b.dataset.id);}
  else if(act==='lib-rename'){const r=libraryRoutes().find(r=>r.id===b.dataset.id);if(r){const name=prompt('Nombre de la ruta',r.name)?.trim().slice(0,120);if(name){libraryMeta(r.id,{name});if(S.id===r.id)S.name=name;showRecent();}}}
  else if(act==='backup-export')await exportBackup();
  else if(act==='backup-import')document.getElementById('backup-file')?.click();
  else if(act==='deadlines')showDeadlines();
  else if(['deadline-goal','deadline-clear','deadline-add','deadline-del'].includes(act))deadlineEdit(act,b.dataset.id);
  else if(act==='deadline-find')findDeadline();
  else if(act==='deadline-apply'&&DEADLINE_PICK){S.start=DEADLINE_PICK.st;DEADLINE_PICK=null;dialog.close();retime();update();fetchWeather();}
  else if (act === 'start-calendar') startPickerOpen();
  else if (act === 'start-month') startPickerMove(+b.dataset.delta);
  else if (act === 'start-day') startPickerDay(+b.dataset.day);
  else if (act === 'start-apply') startPickerApply();
  else if (act === 'best') openBest();
  else if (act === 'best-enable') { S.sources.weather=true; void fetchWeather(); void fetchWeek(); }
  else if (act === 'best-close') dialog.close();
  else if (act === 'best-pick') { BEST.sel = +b.dataset.st; renderBest(); }
  else if (act === 'week-retry') { WEEK.json = null; fetchWeek(); }
  else if (act === 'best-day') { const d=new Date(BEST.previewDay??startOfDay(S.start));d.setDate(d.getDate()+ +b.dataset.n);BEST.previewDay=d.getTime();BEST.sel=null;renderBest();fetchWeek(); }
  else if (act === 'best-apply') { S.start = +b.dataset.st; dialog.close(); retime(); update(); fetchWeather(); toast(`Salida a las ${hm(S.start)}`); }
  else if (act === 'go') return enterStrategyStep();
  else if (act === 'home') returnHome();
  else if (act === 'range-off') { setRange(null); }
  else if (act === 'fuentes-reload') fetchFountains(true);
  else if (act === 'poi-edit') editPoi(b.dataset.kind,b.dataset.id);
  else if (act === 'poi-save') {
    const box=b.closest('.poi-popup');
    if (savePoi(b.dataset.kind,b.dataset.id,box?.querySelector('[data-poi-stop]')?.value,box?.querySelector('[data-poi-water]')?.checked)) {
      if (dialog.open && dialog.querySelector('.poi-popup')) dialog.close();
      map?.closePopup(); toast('Punto guardado en la ruta');
    }
  }
  else if (act === 'serv-reload') fetchServices(true);
  else if (act === 'serv-kind') { S.svKind = b.dataset.k; renderRest(); }
  else if (act === 'dem-reload') fetchDem();
  else if (act === 'surf-reload') { SURF_CTL?.abort(); S.sLoading = false; S.sProg = ''; fetchSurface(true); }
  else if (act === 'menu-close') document.getElementById('menubtn').focus({ preventScroll: true });
  else if (act === 'goto') goTo(b.dataset.to);
  else if (act === 'notice-open') openAvisos();
  else if (act === 'notice-go') plannerLink(b.dataset.to);
  else if (act === 'notice-read') { if(noticeMark([b.dataset.key],true))noticeOpen(); }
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
  else if (act === 'qv-open') openQuick(b);
  else if (act === 'er-open') { e.preventDefault(); openPlannerMobile(b); }
  else if (act === 'gph-suggest') { const v = +b.dataset.v; if (v > 0 && v <= 200 && keepOwn()) { S.gph = v; S.gphAuto = false; fuel().tomas = null; update(); } }
  else if (act === 'er-exit') erLeave();
  else if (act === 'qv-close') document.getElementById('qv')?.close();
  else if (act === 'qv-gps') { if (QV.gps && QV.gps.want) qvGpsStop(true); else qvGpsStart(); renderQuick(); }
  else if (act === 'qv-edit') { document.getElementById('qv')?.close(); if(!libraryShare)goTo(b.dataset.to); }
  else if (act === 'qv-wake') { const on = !store.get('tv-wake', false); store.set('tv-wake', on); if (on) await qvWake(); else qvRelease(); renderQuick(); }
  else if (act === 'change-route') returnHome();
  else if (act === 'race-open') await openSharedRace(()=>openRace());
  else if (act === 'race-sim' || act === 'race-demo') simulateRace(act === 'race-demo');
  else if (act === 'race-replay') showRaceGuide(false);
  else if (act === 'race-demo-guide') { const fromMenu=!!dialog.querySelector('.race-actions'); if(!fromMenu)raceSnapshot=null; showRaceGuide(true,60,fromMenu?'menu':'picker'); }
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
  else if(act==='studio-edit-map'&&raceSnapshot){studioView='map';studioSetStep(2);}
  else if(act==='studio-view'&&raceSnapshot)studioShowView(b.dataset.studioView);
  else if(act==='studio-focus-slot'&&raceSnapshot)studioFocusSlot(+b.dataset.slot);
  else if(act==='studio-kj' && raceSnapshot)changeMapSlot(2,3);
  else if(act==='studio-classic' && raceSnapshot){displayPrefs=normalizeDisplay({...displayPrefs,mapFields:null});studioRefresh();}
  else if (act === 'studio-reset' && raceSnapshot) {displayPrefs=normalizeDisplay(DISPLAY_PRESETS[displaySlot]||DISPLAY_PRESETS.race);displayState.terrain=true;raceSnapshot.useTerrain=Boolean(raceSnapshot.displayData.terrain);studioRefresh();}
  else if (act === 'studio-copy' && raceSnapshot) await copyRaceField('#studio-code','#studio-code-status','Configuración TD1 / TD2 / TD3');
  else if (act === 'rd-share-codes' && raceSnapshot) await shareRaceCodes();
  else if ((act === 'race-fit' || act === 'race-share') && raceSnapshot) await (dialog.querySelector('[data-fit-planner]') ? sendPlannerFit(act === 'race-share') : transferRaceFit(raceSnapshot, act === 'race-share'));
  else if (act === 'race-copy') { const snap=raceSnapshot; if(snap?.analytics)void keepAnalyticsPlan(raceMode(snap.plan),'race',snap.plan.id,snap.analytics); await copyRacePlan(); }
  else if (act === 'race-back' || act === 'llevar') {
    if(libraryShare?.previous)return restoreLibraryShare();
    if(act==='race-back' && dialog.querySelector('.race-dlg[data-origin="hub-list"]')){returnHome();if(!S.track){raceSnapshot=null;hubChoose('race',true);}return;}
    if(act==='race-back' && dialog.querySelector('.race-dlg[data-origin="guide"]')) return showRaceGuide(rdGuideDemo,rdGuideRate,rdGuideReturn);
    raceSnapshot=null;
    if (act === 'race-back' && dialog.querySelector('.race-dlg[data-origin="hub"]')) return showRaceActions();
    dialog.innerHTML = `<div class="dlg sheet"><h3>Llevar y compartir <button class="linkbtn" data-act="close" aria-label="Cerrar">${ic('close')}</button></h3>
      <div class="sheetgrid share-list">
        <button class="sheetbtn go" data-act="fit-menu">${ic('downloadmenu')}<span class="share-text"><b>Trayecto FIT</b><small>Descargar o enviar al Garmin</small></span>${ic('chevronright')}</button>
        <button class="sheetbtn" data-act="race-open">${ic('watch')}<span class="share-text"><b>Preparar Race Display</b><small>Elegir pantalla · Personalizar · Compartir</small></span>${ic('chevronright')}</button>
        <button class="sheetbtn" data-act="llevar-go" data-do="tubo">${ic('clip')}<span class="share-text"><b>Chuleta de tubo</b><small>Comida, bebida y recargas</small></span>${ic('chevronright')}</button>
        <button class="sheetbtn" data-act="llevar-go" data-do="chuleta">${ic('clip')}<span class="share-text"><b>Chuleta de ruta</b><small>Puertos y avituallamientos</small></span>${ic('chevronright')}</button>
        <button class="sheetbtn" data-act="llevar-go" data-do="card">${ic('image')}<span class="share-text"><b>Ficha</b><small>Imagen para compartir</small></span>${ic('chevronright')}</button>
        <button class="sheetbtn" data-act="llevar-go" data-do="link">${ic('link')}<span class="share-text"><b>Enlace</b><small>El plan, sin archivo</small></span>${ic('chevronright')}</button>
        <button class="sheetbtn" data-act="brief">${ic('clip')}<span class="share-text"><b>Resumen para la grupeta</b><small>Texto para WhatsApp</small></span>${ic('chevronright')}</button>
      </div></div>`;
    if(!dialog.open)dialog.showModal();
    dialog.scrollTop=0;
  }
  else if (act === 'llevar-go') {
    const what = b.dataset.do; dialog.close();
    if (what === 'export') goTo('sec-export');
    else if (what === 'card') openCard();
    else if (what === 'chuleta') openChuleta();
    else if (what === 'tubo') openTubo();
    else if (what === 'link') linkAction(true);
  }
  else if (act === 'prof-axis') { S.profAxis = b.dataset.v; saveLast(); renderProfile(); }
  else if (act === 'sec-close') goTo('top');
  else if (act === 'sec-all') {
    const open=b.dataset.v==='1';
    if (!plannerPage) return open?plannerGuide():window.scrollTo(0,0);
    for(const d of main.querySelectorAll('details')){
      if(d.closest('[hidden]')||d.matches('details.fsub')) continue;
      d.open=open;
      if(d.dataset.sec)S.open[d.dataset.sec]=open;
    }
    saveLast(); if(!S.raceView)store.set('tv-open',S.open);
    if(!open)window.scrollTo(0,0);
  }
  else if (act === 'prof-full') openPfull();
  else if (act === 'map-full') { e.preventDefault(); document.getElementById('mapwrap').classList.toggle('full'); document.body.classList.toggle('noscroll'); setTimeout(() => map.invalidateSize(), 50); }
  else if (act === 'wp-here') { map?.closePopup(); wpDialog(+b.dataset.d); }
  else if (act === 'map-me') { e.preventDefault(); map.locate({ enableHighAccuracy: true, timeout: 10000 }); }
  else if (act === 'layers') { e.preventDefault(); const lp = document.getElementById('layerpanel'); if (lp) { lp.hidden = !lp.hidden; layersUi(); if (!lp.hidden) lp.querySelector('input')?.focus({ preventScroll: true }); } }
  else if (act === 'hr-go') { focusAt(+b.dataset.d); document.querySelectorAll('.hr-row.on').forEach((x) => x.classList.remove('on')); b.closest('.hr-row')?.classList.add('on'); }
  else if (act === 'layers-none') { for (const [k] of LAYERS) S[k] = false; layersApplied(); }
  else if (act === 'layers-all') { for (const [k] of LAYERS) S[k] = true; layersApplied(); }
  else if (act === 'zoom-w') { S.zoomW = +b.dataset.w; saveLast(); renderProfile(); }
  else if (act === 'zoom-pan') { const w = (S.zoomW || 5) * 1000; focusAt(Math.max(0, Math.min(S.track.distance, (S.cursorD ?? 0) + +b.dataset.n * w * 0.8))); }
  else if (act === 'zoom-close') { S.zoomOn = false; saveLast(); renderProfile(); }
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
  else if (act === 'brief') copyBrief();
  else if (act === 'gear-add') {
    const inp = document.getElementById('gearnew'), label = (inp?.value || '').trim().slice(0, 40); if (!label) { inp?.focus(); return; }
    const { st } = gearItems(); st.manual.push({ id: `m${Date.now().toString(36)}`, label }); saveGear(st); update(); document.getElementById('gearnew')?.focus();
  }
  else if (act === 'gear-del') { const { st } = gearItems(); st.manual = st.manual.filter((m) => m.id !== b.dataset.id); delete st.done[b.dataset.id]; saveGear(st); update(); }
  else if (act === 'gear-hide') { const h = store.get(K_GEARB, {}).hidden || []; store.set(K_GEARB, { hidden: [...new Set([...h, b.dataset.id])] }); update(); }
  else if (act === 'gear-show') { store.set(K_GEARB, { hidden: [] }); update(); }
  else if (act === 'gear-clear') { const { st } = gearItems(); st.done = {}; saveGear(st); update(); }
  else if (act === 'gear-go') { document.getElementById('qv')?.close(); goTo('f-equipo'); }
  else if (act === 'link-copy') linkAction(false);
  else if (act === 'link-share') linkAction(true);
  else if (act === 'shared-open') openShared();
  else if (act === 'climb-rename') {
    const c = S.climbs[+b.dataset.i]; if (!c) return;
    const v = prompt('Nombre de esta subida (déjalo vacío para usar el de OpenStreetMap)', climbName(c));
    if (v === null) return;
    climbRename(+b.dataset.i, v);
    saveLast(); update();
  }
  else if (act === 'climb-go') { S.climbSel = +b.dataset.i; renderClimbs(); focusAt(+b.dataset.d); document.querySelector('.climbcard')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
  else if (act === 'shift') { S.start += +b.dataset.min * 60000; retime(); update(); fetchWeather(); }
  else if (act === 'to-pacing' && PACING_URL) {   // pasa el track (ya limpio, en su sentido y solo el tramo elegido) a Pacing: vatios, tiempo y nutrición
    try { localStorage.setItem('pacing-route', JSON.stringify({ name: S.name || 'Mi ruta', pts: R.decimate(S.track.points, 3500) })); } catch { return toast('No se pudo pasar la ruta a Pacing'); }
    location.href = `${PACING_URL}?de=ruta`;
  }
  else if (act === 'reverse') { if (S.range && !confirm('Invertir el sentido quita el tramo que has elegido. ¿Seguir?')) return; SMART_UNDO = null; if(S.range){restoreRangeSettings(null);S.surfOffset=0;} S.rangeArchive=null; const off = 0, flip = (d) => S.full.distance - (d + off); SURF_CTL?.abort(); S.sLoading = false; S.sProg = ''; S.surf = null; S.pendingSurface=null; S.surfaceAttempted=false; setTimeout(() => S.stage === 'plan' && fetchSurface(), 0); S.range = null; S.cursorD = null; S.tCursor = null; S.reversed = !S.reversed; if (S.fuel?.avoid) S.fuel.avoid = S.fuel.avoid.map(flip); for (const bb of S.fuel?.bottles || []) if (bb.pick) { if (bb.pick.d >= S.track.distance) delete bb.pick; else bb.pick = { d: Math.max(1, flip(bb.pick.d)) }; } if (S.fuel?.refills) S.fuel.refills = S.fuel.refills.filter((r) => r.d != null).map((r) => ({ d: flip(r.d), ...(r.font ? { font: waterNameAt(flip(r.d)) || r.font || undefined } : {}) })).reverse(); const hadTurns=S.wps.some(confirmedTurn); S.wps = S.wps.map((w) => reverseWaypoint(w,flip(w.d))).sort((a, c) => a.d - c.d); fitted = true; build(); update(); fetchWeather(); toast(hadTurns ? 'Sentido cambiado. Vuelve a confirmar los giros.' : S.reversed ? 'Ruta en sentido contrario' : 'Ruta en su sentido original'); }
  else if (act === 'addwp' || act === 'add-turn') {
    if (S.raceView) {
      hubOpenPlanner();
      if (S.raceView || !S.track) return;
    } else if (dialog.open) dialog.close();
    openAt('poner');
  }
  else if (act === 'edit-turn') {
    const i=+b.dataset.i, w=S.wps[i];
    if (w?.type==='cruce' && !w.poi) { map?.closePopup(); wpDialog(w.d, 'cruce', i); }
  }
  else if (act === 'cancelwp') setAdding(false);
  else if (act === 'st-water') { const w = S.wps[+b.dataset.i]; if (w) { w.water = true; update(); toast('Relleno previsto en ese avituallamiento'); } }
  else if (act === 'st-add') {
    const inp = document.getElementById('stkm'), ds = (officialOnly()?R.parseOfficialKmList(inp?.value,S.track.distance):R.parseKmList(inp?.value,S.track.distance)).filter((d) => !S.wps.some((w) => w.type === 'oficial' && (!officialOnly() || !w.poi) && Math.abs(w.d - d) < (officialOnly()?1:300)));
    if (!ds.length) return toast('Escribe los km de los avituallamientos, por ejemplo «42, 85, 131»', true);
    if (addStops(ds) === false) return;
    retime(); update();
    toast(`${ds.length} parada${ds.length > 1 ? 's' : ''} añadida${ds.length > 1 ? 's' : ''}`);
  }
  else if (act === 'del-wp') {
    const w = S.wps[+b.dataset.i];
    if (!officialOnly() && w?.type === 'oficial' && (w.stop > 0 || (w.food && w.food !== 'no')) && !keepOwn()) return;   // quitar una parada mueve las horas de lo que viene después
    if (!officialOnly() && w?.type === 'oficial' && (w.stop > 0 || (w.food && w.food !== 'no'))) fuel().tomas = null;
    S.wps.splice(+b.dataset.i, 1); map?.closePopup(); retime(); update();
  }
  else if (act === 'wp-clear-type') {
    const ty = b.dataset.type, n = S.wps.filter((w) => w.type === ty && w.type !== 'oficial').length;
    if (!n || !confirm(`¿Quitar los ${n} waypoints de «${wpType(ty)[2]}»?`)) return;
    S.wps = S.wps.filter((w) => w.type !== ty); map?.closePopup(); retime(); update(); toast(`Quitados ${n} waypoints`);
  }
  else if (act === 'chart-del') { S.charts.splice(+b.dataset.i, 1); saveLast(); renderCharts(); }
  else if (act === 'chart-more') { for (const k of ['humedad', 'uv']) if (!S.charts.includes(k)) S.charts.push(k); saveLast(); renderCharts(); }
  else if (act === 'chart-all') { S.charts = Object.keys(CHARTS); saveLast(); renderCharts(); }
  else if (act === 'retry') { if(S.sources)S.sources.weather=true; S.wxKey = ''; fetchWeather(); }
  else if (act === 'feed-on') {
    S.feeding = true;
    S.exp.tomas = true;
    if (b.dataset.to === 'f-bidones') return goTo('f-bidones');
    goTo('f-hidratos');
  }
  else if (act === 'na-auto') { const F = fuel(); F.naAuto = true; F.naTarget = null; update(); }
  else if (act === 'fuel-auto') { if (confirm('¿Volver al plan automático? Se pierden los cambios que has hecho en las tomas.')) { fuel().tomas = null; update(); } }
  else if (act === 'climbs-reset') { S.pace={...S.pace};delete S.pace.climbs;retime();update(); }
  else if (act === 'toma-open') { map?.closePopup(); tomaSheet(+b.dataset.i); }
  else if (act === 'toma-del') { own().splice(+b.dataset.i, 1); dialog.close(); update(); }
  else if (act === 'toma-item') {
    const c = own(), tk = c[+b.dataset.i], it = tk.items[+b.dataset.j];
    it.n += +b.dataset.n; if (it.n <= 0) tk.items.splice(+b.dataset.j, 1);
    update(); tomaSheet(+b.dataset.i);
  }
  else if (act === 'toma-add') {
    const c = own(), last = c.length ? c[c.length - 1].ms : 0, ms = Math.min(planTotal() - 5 * 60000, last + S.every * 60000);
    const items=routePantry();
    const g=items.find(f=>f.on&&f.kind==='gel')||items.find(f=>f.on&&f.kind==='solido')||pantry()[0];
    c.push({ ms, items: [{ id: g.id, n: 1, food: { ...g } }] }); c.sort((x, y) => x.ms - y.ms);
    update(); tomaSheet(c.findIndex((x) => x.ms === ms));
  }
  else if (act === 'route-habits') habitsPanel();
  else if (act === 'pantry-edit') pantrySheet();
  else if (act === 'pantry-toggle' && b.dataset.id.startsWith('habit-')) {
    if(!keepOwn())return;
    const product=fuel().habits?.gels[Number(b.dataset.id.slice(6))];
    if(product){product.on=false;fuel().tomas=null;update();}
  }
  else if (act === 'pantry-toggle') { if (!keepOwn()) return; const id = b.dataset.id; savePantry((sv) => { sv.on = sv.on || Object.fromEntries(pantry().filter((f) => f.on).map((f) => [f.id, true])); sv.on[id] = !sv.on[id]; }); fuel().tomas = null; update(); }
  else if (act === 'pantry-add') {
    const name = document.getElementById('pn-name').value.trim();
    if (!name) return toast('Pon un nombre al alimento', true);
    const kind = document.getElementById('pn-kind').value, hc = Math.max(0, Math.min(150, parseInt(document.getElementById('pn-hc').value, 10) || 0));
    const id = `mio-${Date.now().toString(36)}`;
    savePantry((sv) => { sv.own = [...(sv.own || []), { id, name, abbr: name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]/g, '').slice(0, 6) || 'Mio', kind, hc, na: kind === 'sales' ? 250 : 0, caf: 0, ml: kind === 'bebida' ? 500 : 0 }];
      sv.on = sv.on || Object.fromEntries(pantry().filter((f) => f.on).map((f) => [f.id, true])); sv.on[id] = true; });
    toast(`${name} añadido a tu despensa`); pantrySheet(); update();
  }
  else if (act === 'pantry-del') {
    const id = b.dataset.id, f = foodsById()[id];
    if (!f || !id.startsWith('mio-') || !confirm(`¿Borrar «${f.name}» de tu despensa?`)) return;
    savePantry((sv) => { sv.own = (sv.own || []).filter((x) => x.id !== id); if (sv.on) delete sv.on[id]; });
    dropFood(id); pantrySheet(); update();
  }
  else if (act === 'pantry-reset') { if (confirm('¿Volver a los gramos de fábrica? Se borran tus alimentos propios.')) { const own = pantry().filter((f) => f.id.startsWith('mio-')).map((f) => f.id); store.del(K_PANTRY); own.forEach(dropFood); pantrySheet(); update(); } }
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
  else if (act === 'refill-pick') {
    const kmTxt = document.getElementById('refill-km')?.value, d = Math.round(parseFloat(String(kmTxt).replace(',', '.')) * 1000);
    if (!Number.isFinite(d) || d <= 0 || d > S.track.distance) return toast('Pon un km dentro de la ruta', true);
    const undo = manualTry();
    if (!addRefillAt(d)) { undo(); return toast('Ahí ya tienes un relleno, una parada o un bidón', true); }
    update(); toast('Relleno añadido. Comprueba disponibilidad y potabilidad antes de salir.');
  }
  else if (act === 'bottle-del') { bottlesManual(); fuel().bottles.splice(+b.dataset.i, 1); update(); }
  else if (act === 'bottle-all') { bottlesManual(); const g = +b.dataset.g; for (const x of fuel().bottles) { x.hc = g; if (x.auto !== false) x.na = R.autoNa(g); } update(); }
  else if (act === 'hour-add-slot') hourEdit((h) => { const used = new Set(h.slots.map((x) => x.min)); h.slots.push({ min: [15, 45, 0, 30, 5, 10, 20, 25, 35, 40, 50, 55].find((m) => !used.has(m)) ?? 0, items: [] }); h.slots.sort((x, y) => x.min - y.min); });
  else if (act === 'hour-del-slot') hourEdit((h) => { h.slots.splice(+b.dataset.s, 1); });
  else if (act === 'hour-step') hourEdit((h) => { const sl = h.slots[+b.dataset.s], it = sl?.items[+b.dataset.i]; if (!it) return; it.n += +b.dataset.d; if (it.n < 1) sl.items.splice(+b.dataset.i, 1); else it.n = Math.min(6, it.n); });
  else if (act === 'view-info' || act === 'tactica-info') {
    dialog.innerHTML = act === 'view-info' ? viewInfoHtml() : tacticInfoHtml();
    dialog.showModal();
  }
  else if (act === 'tactica') tacticaStart();
  else if (act === 'smart-all'||act==='strategy-existing') { if(dialog.open)dialog.close();legacyTacticaStart(); }
  else if (act === 'strategy-details') strategyOpen();
  else if (act === 'strategy-apply') strategyApply();
  else if (act === 'tactica-run') { dialog.close(); tacticaRun(b.dataset.m, b.dataset.h === '1'); }
  else if (act === 'smart-undo') {
    if (dialog.open && dialog.querySelector('.tactic-help')) dialog.close();
    if (!undoOk()) { SMART_UNDO = null; return update(); }
    if(SMART_UNDO.what==='strategy'&&SMART_UNDO.applied!==strategyUndoStamp())return toast('La ruta ha cambiado después de revisar la estrategia. Conserva los cambios actuales.',true);
    if(SMART_UNDO.what==='strategy'){S.start=SMART_UNDO.start;S.strategyRevision=SMART_UNDO.revision;S.strategyLock=SMART_UNDO.lock;}
    SMART_SHOWN = null;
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
    const w = S.wps[+b.dataset.w]; if (!w || !keepOwn()) return;
    w.bring = R.cleanBring(w.bring);
    if (act === 'bring-add') { if (w.bring.length < 6) w.bring.push({ name: '', g: 0, hc: 0, na: 0 }); } else w.bring.splice(+b.dataset.k, 1);
    fuel().tomas = null; update();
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
    const out = [`Inventario de salida · ${S.name}`, `Bebida al salir · ${briefingVolume(water.load)}`, `Consumo previsto en ruta · ${briefingEstimate(water.need)} · ${inv.totals.hc} g de hidratos · ${inv.totals.na} mg de sodio`];
    for (const z of ['bici', ...inv.pockets.map((pk) => pk.key), 'recarga', 'coger']) {
      const l = rows.filter((r) => r.zone === z); if (!l.length) continue;
      const pk = inv.pockets.find((q) => q.key === z); out.push(`${pk ? pk.label : zn[z]}:`, ...l.map((r) => `- ${strip(r.text)}`));
    }
    const txt = out.join('\n');
    try { await navigator.clipboard.writeText(txt); toast('Lista copiada'); } catch { toast('No se ha podido copiar', true); }
  }
  else if (act === 'feed-off') { if (officialOnly()) return; S.feeding = false; S.exp.tomas = false; goTo('top'); }
  else if (act === 'gph-manual') {
    const v = parseInt(prompt('Gramos de hidratos por hora', String(S.gph)) || '', 10);
    if (v > 0 && v <= 200) { S.gph = v; S.gphAuto = false; update(); }
  } else if (act === 'gpx') {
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
  else if (act === 'whatsapp') {
    try {window.open(`https://wa.me/?text=${encodeURIComponent(shareText())}`, '_blank', 'noopener');}
    catch(e){toast(e.message,true);}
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
    if(t.name==='mtbTrail'||t.name==='company')return pickEngine(S.exp.engine,{...S.pace,[t.name]:t.value});
  }
  if(t.hasAttribute('data-weather-table')){
    weatherTableMode=t.value;
    renderTop();
    renderRest();
    document.querySelector('[data-weather-table]')?.focus({preventScroll:true});
    return;
  }
  if(t.hasAttribute('data-strategy-lock'))return strategyOpen(t.checked);
  if(t.hasAttribute('data-water-sweat')&&Object.hasOwn(WATER_SWEAT,t.value)){
    if(!store.set(K_SWEAT_ML,t.value))toast('No se pudo guardar la sudoración en este dispositivo.',true);
    update();
    document.querySelector('[data-water-sweat]')?.focus({preventScroll:true});
    return;
  }
  if(t.hasAttribute('data-sweat-salt')&&['low','normal','high'].includes(t.value)){
    if(!store.set(K_SWEAT,t.value))toast('No se pudo guardar la sal del sudor en este dispositivo.',true);
    update();
    document.querySelector('[data-sweat-salt]')?.focus({preventScroll:true});
    return;
  }
  if(t.hasAttribute('data-garage-select')){
    if(t.value)useGarageBike(t.value);else{S.bikeChoice=null;update();}return;
  }
  if(t.hasAttribute('data-setup-outing')&&Object.hasOwn(OUTINGS,t.value)){S.outing=t.value;S.priority=PREFERRED_PRIORITY[t.value];update();return;}
  if(t.hasAttribute('data-setup-priority')&&Object.hasOwn(PRIORITIES,t.value)){S.priority=t.value;update();return;}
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
    w.d=ds[0]; S.wps.sort((a,b)=>a.d-b.d); retime(); update();
  }
  else if (t.dataset.qvHide !== undefined) { QVS.all = !t.checked; renderQuick(); }
  else if (t.id === 'cmpcomparable') { if(S.cmp) {S.cmp.comparable=t.checked; document.getElementById('cmpres').innerHTML=cmpHtml();} }
  else if (t.id === 'cmpgroup') { if (S.cmp) { S.cmp.group = t.checked; document.getElementById('cmpres').innerHTML = cmpHtml(); } }
  else if (t.dataset.stopsel) {
    const k = t.dataset.stopsel, v = Math.max(0, Math.min(60, parseInt(t.value, 10) || 0));
    if (k === 'refillMin' && S.feeding) { if (!keepOwn()) { t.value = String(S.pace.refillMin); return; } fuel().tomas = null; }   // cambia las horas de lo que viene después
    S.pace[k] = v; if (k === 'refillMin') retime(); update();
  }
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
    if (!officialOnly() && !keepOwn()) { t.value = String(w.stop || 0); return; }
    w.stop = Math.max(0, Math.min(180, parseInt(t.value, 10) || 0)); if (!officialOnly()) fuel().tomas = null; retime(); update();
  }
  else if (t.dataset.stwater !== undefined) { const w = S.wps[+t.dataset.stwater]; if (w) { if (w.poi && t.checked && !poiWaterAllowed(w.poi.category,poiData(w.poi.category,w.poi.id))) { t.checked=false; return; } w.water=t.checked; if(w.poi && w.water && !w.stop) { if(!keepOwn()){w.water=false;t.checked=false;return;} w.stop=Math.max(1,S.pace.refillMin||5); fuel().tomas=null; retime(); } } update(); }
  else if (t.dataset.stfood !== undefined) {
    const w = S.wps[+t.dataset.stfood]; if (!w) return;
    if (!keepOwn()) { t.value = w.food || 'no'; return; }
    w.food = t.value; if (w.food === 'trae' && !(w.bring || []).length) w.bring = [{ name: '', g: 0, hc: 0, na: 0 }];
    if (w.food === 'trae' && !w.stop) { w.stop = 10; retime(); }   // te traen algo: lo normal es parar unos minutos
    fuel().tomas = null; update();
  }
  else if (t.dataset.bring) {
    const w = S.wps[+t.dataset.w]; if (!w) return;
    if (!keepOwn()) { update(); return; }
    w.bring = R.cleanBring(w.bring);
    const b = w.bring[+t.dataset.k], k = t.dataset.bring, v = Math.round(+t.value);
    if (!b) return;
    if (k === 'name') b.name = t.value.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 20);
    else if (k === 'g') { b.g = Number.isFinite(v) ? Math.max(0, Math.min(2000, v)) : 0; if (b.p !== undefined) b.hc = Math.round(b.g * b.p / 100); }
    else if (k === 'hc') { b.hc = Number.isFinite(v) ? Math.max(0, Math.min(300, v)) : 0; delete b.p; }
    else if (k === 'na') b.na = Number.isFinite(v) ? Math.max(0, Math.min(3000, v)) : 0;
    fuel().tomas = null; update();
  }
  else if (t.dataset.bringpre !== undefined && t.value) {
    const w = S.wps[+t.dataset.bringpre], q = R.BRING_PRESETS.find((x) => x.id === t.value); if (!w || !q || !keepOwn()) { update(); return; }
    w.bring = R.cleanBring(w.bring).filter((b) => b.name || b.g || b.hc);
    if (w.bring.length < 6) w.bring.push({ name: q.name.replace(/ \(.*$/, '').replace(/,.*$/, '').slice(0, 20), g: 150, hc: Math.round(150 * q.p / 100), na: 0, p: q.p });
    fuel().tomas = null; update();
  }
  else if (t.id === 'onlystock') { if (!keepOwn()) { t.checked = !t.checked; return; } fuel().onlyStock = t.checked; fuel().tomas = null; update(); }
  else if (t.dataset.pon) {
    if (!keepOwn()) { t.checked = !t.checked; return; }
    const id = t.dataset.pon;
    savePantry((sv) => { sv.on = sv.on || Object.fromEntries(pantry().filter((f) => f.on).map((f) => [f.id, true])); sv.on[id] = t.checked; });
    fuel().tomas = null; update();
  }
  else if (t.dataset.pf && t.dataset.k === 'name') {
    const id = t.dataset.pf, v = t.value.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 30), own = id.startsWith('mio-');
    if (!v) { if (!own) savePantry((sv) => { if (sv.edits?.[id]) delete sv.edits[id].name; }); t.value = foodsById()[id]?.name || ''; update(); return; } // vacío: vuelve al nombre de antes (o al de fábrica)
    savePantry((sv) => { if (own) { const f = (sv.own || []).find((x) => x.id === id); if (f) { f.name = v; f.abbr = v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]/g, '').slice(0, 6) || 'Mio'; } } else { sv.edits = sv.edits || {}; sv.edits[id] = { ...(sv.edits[id] || {}), name: v }; } });
    update();
  }
  else if (t.dataset.pf) {
    const id = t.dataset.pf, k = t.dataset.k, v = Math.max(0, parseInt(t.value, 10) || 0);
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
  else if (t.id==='studio-slot'&&Object.hasOwn(displayNames,t.value)){
    displaySlot=t.value;displayPrefs=normalizeDisplay(displayState.profiles?.[displaySlot]||DISPLAY_PRESETS[displaySlot]||DISPLAY_PRESETS.race);studioRefresh();
  }
  else if(t.hasAttribute('data-rd-tick')&&raceSnapshot){
    const checks=raceSnapshot.checks;
    checks[Number(t.dataset.rdTick)]=t.checked;
    dialog.querySelector('[data-rd-count]').textContent=checks.filter(Boolean).length+' / 3';
    dialog.querySelector('[data-rd-finish]').textContent=checks.every(Boolean)?'Terminar':'Revisar luego';
    persistEvent(raceSnapshot);
  }
  else if(t.id==='studio-terrain-format'&&raceSnapshot){raceSnapshot.useTerrain=Boolean(t.checked&&raceSnapshot.displayData.terrain);displayState.terrain=raceSnapshot.useTerrain;studioRefresh();}
  else if(t.id==='studio-theme'){displayPrefs=normalizeDisplay({...displayPrefs,theme:t.value});studioRefresh();}
  else if(t.id==='studio-layout'){displayPrefs=normalizeDisplay({...displayPrefs,layout:t.value});studioRefresh();}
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
  else if (t.dataset.expn) { S.exp[t.dataset.expn] = +t.value; update(); }
  else if (t.dataset.layer) { S[t.dataset.layer] = t.checked; layersApplied(); }
  else if (t.id === 'windanim') { S.windAnim = t.checked; t.closest('.lchip')?.classList.toggle('on', t.checked); saveLast(); windAnimToggle(); }
  else if (t.dataset.chart !== undefined) { S.charts[+t.dataset.chart] = t.value; saveLast(); renderCharts(); }
  else if (t.id === 'chart-add' && t.value) { S.charts.push(t.value); saveLast(); renderCharts(); }
});
document.addEventListener('input', (e) => {
  if(e.target.id==='rb-pos')return rbMove(e.target);
  if(e.target.id==='lib-search'){LIB_QUERY=e.target.value;refreshLibraryList();return;}
  if (['race-pos','race-delay'].includes(e.target.id)) updateRacePreview();
  else if (e.target.id === 'expname') { S.exp.name = e.target.value; saveLast(); }
  else if (e.target.id === 'servq') { // el filtro solo oculta filas: no se rehace la lista para no perder el foco del teclado
    S.svQ = e.target.value; const q = S.svQ.trim().toLowerCase(), vs = services().filter((v) => (S.svKind === 'todos' || v.kind === S.svKind) && !savedPoi('service',v.id));
    document.querySelectorAll('#spick li').forEach((li, i) => { const v = vs[i]; li.hidden = !!(q && v && !`${v.name} ${R.SERVICE_KINDS[v.kind]}`.toLowerCase().includes(q)); });
  }
  if (e.target.id === 'arrows') { S.arrowsKm = +e.target.value; document.getElementById('arrowsv').textContent = `${S.arrowsKm} km`; drawArrows(); saveLast(); } // sin rehacer el panel: así el dedo no pierde el deslizador
});
document.addEventListener('pointerdown', (e) => {
  const hd = e.target.closest('[data-handle]');
  if (hd) { e.preventDefault(); DRAG.side = hd.dataset.handle; DRAG.d = null; hd.setPointerCapture?.(e.pointerId); return; }
  if (e.target.closest('#zsvg')) zoomPick(e); else if (e.target.closest('#psvg')) profilePick(e); else if (e.target.closest('.wchart')) chartPick(e); else if (e.target.closest('#daychart')) dayPick(e); else if (e.target.closest('#er-mini')) erMiniPick(e);
});
document.addEventListener('pointermove', (e) => {
  if (DRAG.side) { e.preventDefault(); return handleMove(e); }
  if (!e.buttons) return;
  if (e.target.closest('#zsvg')) zoomPick(e); else if (e.target.closest('#psvg')) profilePick(e); else if (e.target.closest('.wchart')) chartPick(e); else if (e.target.closest('#daychart')) dayPick(e); else if (e.target.closest('#er-mini')) erMiniPick(e);
});
document.addEventListener('pointerup', () => { if (DRAG.side) handleUp(); });
document.addEventListener('pointercancel', () => { DRAG.side = null; renderProfile(); });

// Arrastrar un .gpx o .fit sobre la página (ordenador)
document.addEventListener('dragover', (e) => e.preventDefault());
document.addEventListener('drop', (e) => { e.preventDefault(); const f = e.dataTransfer?.files?.[0]; if (f) readFile(f); });

// Si se vuelve a abrir con la última ruta a medias, se sigue en el mismo paso
renderHome();
sharedFromHash();
analyticsUi=createAnalyticsUI({dialog,toast,ic,version:APP_VERSION,recentRoutes:()=>libraryRoutes(),calRows:timeRows,
  onMtb:refreshMtbHistory,onReportDelete:(r,p)=>{if(p?.routeId)store.set(K_ANALYTICS,hubAnalytics().filter(x=>x.id!==p.routeId||x.at!==r.at));if(S.cmp?.calibrationReport?.id===r.id)S.cmp=null;},writeCal:rows=>store.set(K_TIME_CAL,rows),onCal:()=>{if(['plan','strategy'].includes(S.stage)&&S.track){retime();update();}void refreshMtbHistory();},homeRefresh:refreshAnalyticsHome});
refreshAnalyticsHome();
void refreshMtbHistory();
const libraryReady=libraryInit();
void libraryReady.then(cloudBoot);
window.addEventListener('hashchange', sharedFromHash); // enlace pegado en la misma pestaña
