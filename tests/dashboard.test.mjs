import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as R from '../logic.js';
import { normalizeDisplay, DISPLAY_PRESETS } from "../display-studio.js";

// Render real de la portada sin arrancar mapa, geolocalización ni peticiones de red.
function dashboard() {
  const node = { addEventListener(){}, classList:{add(){},remove(){},toggle(){}}, style:{}, dataset:{},
    querySelector(){return null}, querySelectorAll(){return []}, showModal(){this.open=true} };
  const dialog = {...node};
  const document = { ...node, getElementById(id){return id === 'dialog' ? dialog : node}, documentElement:node };
  const location = {search:'',hash:''}, mem = new Map();
  const source = fs.readFileSync(new URL('../app.js',import.meta.url),'utf8')
    .replace(/^import .*$/gm,'').split('\nrenderHome();\nsharedFromHash();')[0];
  const api = vm.runInNewContext(source+'\n;update = () => {syncBottles(); retime(); saveLast(); renderTop()}; toast = () => {}; fetchFountains = () => {}; ({S,build,renderTop,tacticaStart,fuel,store,savePoi,poiPopup,poiData,stationRefills,refillsNow,saveLast,recentPlan,trailShareHtml,dwellsNow,savedPoiRows,fountainsPickerHtml,servicesPickerHtml,viewInfoHtml,tacticInfoHtml,briefingHtml,invRows,invData,startCalendarCells,startPickerValue,startPickerHtml,menuHtml,menuCalibrationHtml,timeRegistration,registerTimeActivity,secSums,renderSummary,briefingTotalsHtml})', {
    R, normalizeDisplay, DISPLAY_PRESETS, navigator:{}, matchMedia:()=>({matches:true}), AbortController, document, location, window:{addEventListener(){},location}, URLSearchParams, PACING_URL:'',
    MutationObserver:class {observe(){}}, localStorage:{getItem(k){return mem.get(k)??null},setItem(k,v){mem.set(k,v)},removeItem(k){mem.delete(k)}}
  }, {filename:'app.js'});
  const {S} = api;
  S.id='test';
  S.name='Ruta de montaña';
  S.raw=Array.from({length:201},(_,i)=>[41+i*.00045,0,300]);
  api.build();
  return {S,api,dialog, render(){api.renderTop(); return node.innerHTML}, summary(){api.renderSummary();return node.innerHTML}, sectionStatus(){api.secSums(S.start+S.tl.total,S.tl.total);return node.innerHTML}};
}

test('Portada: modo antes del ritmo, potencia explícita y confianza compacta',()=>{
  const {S,render}=dashboard();
  for (const mode of ['sencilla','rapida','completa']) {
    S.view=mode;
    const html=render();
    assert.match(html,new RegExp('data-view="'+mode+'" class="on" aria-pressed="true"'));
    assert.equal(html.match(/data-sec="ritmo3"/g)?.length,1);
    assert.ok(html.indexOf('id="view"') < html.indexOf('data-sec="ritmo3"'));
    assert.match(html,/<\/strong> W llano.*<\/strong> W subida/);
    const confidence=html.match(/<details class="confidence">([\s\S]*?)<\/details>/)[1];
    assert.match(confidence,/<summary><b>Confianza BAJA<\/b><span>Detalles<\/span><\/summary>/);
    assert.match(confidence,/Firme sin confirmar/);
    assert.ok(!confidence.includes('verdict-compact'));
    assert.doesNotMatch(html,/vsel-d/);
    assert.match(html,/data-act="view-info"/);
    assert.doesNotMatch(html,/Tiempo y avisos/);
    assert.match(html,/id="tt-tiempo"[^>]*>Tiempo/);
  }
});

test('NO-GO conserva su nivel en el resumen y despliega los motivos tras las métricas y confianza',()=>{
  const {S,render}=dashboard();
  S.start=Date.UTC(2026,11,19,22);
  S.open.ritmo3=true;
  S.pace.drift={on:true,pct:8};
  const html=render();
  const risk=html.indexOf('Llegada conservadora de noche');
  assert.ok(risk>=0 && risk>html.indexOf('class="confidence"'));
  const verdict=html.match(/<details class="verdict verdict-compact bad"[^>]*>([\s\S]*?)<\/details>/)[1];
  assert.match(verdict,/<summary><b class="vlabel">NO-GO \/\/ RIESGO<\/b>/);
  assert.doesNotMatch(verdict.match(/<summary>(.*?)<\/summary>/)[1],/Llegada conservadora de noche/);
  assert.match(verdict,/class="vline">[^<]*Llegada conservadora de noche/);
  assert.match(html,/Deriva <strong class="num">−8 %/);
});


test('La acción superior está disponible en ambos tabs y todos los modos',()=>{
  const {S,render,api}=dashboard();
  for (const tab of ['ruta','tiempo','briefing']) {
    api.store.set('tv-toptab',tab);
    for (const mode of ['sencilla','rapida','completa']) {
      S.view=mode;
      const html=render();
      assert.match(html,/data-act="tactica" aria-label="Crear tu TactikVelo"/);
      assert.ok(html.indexOf('data-sec="ritmo3"') < html.indexOf('class="dash-tactic"'));
      assert.ok(html.indexOf('class="dash-tactic"') < html.indexOf('role="tablist"'));
    }
  }
});

test('Crear desde portada activa el plan, conserva el modo y ofrece deshacer',()=>{
  const {S,render,api}=dashboard();
  S.view='sencilla';
  assert.doesNotMatch(render(),/Estrategia pendiente de crear/);
  assert.match(render(),/data-act="tactica-info"/);
  api.tacticaStart();
  assert.equal(S.feeding,true);
  assert.equal(S.view,'sencilla');
  const html=render();
  assert.match(html,/Estrategia creada/);
  assert.doesNotMatch(html,/data-act="smart-undo"|dash-tac-summary|dash-tac-status|Fuentes pendientes/);
  const info=api.tacticInfoHtml();
  assert.match(info,/data-act="smart-undo"/);
  assert.match(info,/class="tactic-state-summary"/);
  assert.match(info,/Fuentes pendientes/);
  for (const mode of ['sencilla','rapida','completa']) {
    S.view=mode;
    const bar=render().match(/<div class="dash-tactic">([\s\S]*?)<div class="toptabs"/)[1];
    assert.doesNotMatch(bar,/smart-undo|tactic-state|Fuentes pendientes|Avituallamiento|dash-tac-status/);
  }
});

test('Una estrategia restaurada muestra el estado activo; los ajustes manuales requieren confirmación',()=>{
  const {S,render,api,dialog}=dashboard();
  S.feeding=true;
  const F=api.fuel();
  F.bottlesMode='manual';
  const before=JSON.stringify(F);
  assert.match(api.tacticInfoHtml(),/Ajustes manuales activos/);
  api.tacticaStart();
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

test('Brífing utiliza exactamente el inventario de la estrategia y no genera otra',()=>{
  const {S,api,render}=dashboard();
  api.store.set('tv-toptab','briefing');
  assert.match(render(),/id="tp-briefing"/);
  assert.match(render(),/Crea tu TactikVelo arriba/);
  assert.equal(S.feeding,false);
  api.tacticaStart();
  const inv=api.invRows(api.invData()), html=render();
  assert.ok(inv.length>0);
  assert.match(html,/data-briefing-progress/);
  for(const item of inv) assert.ok(html.includes('data-inv="'+item.id+'"'),item.id);
  assert.equal((html.match(/data-inv="/g)||[]).length,inv.length);
  api.store.set('tv-toptab','ruta');
  assert.doesNotMatch(render(),/data-briefing-progress/);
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
  assert.deepEqual(acts,['menu-close','er-open','qv-open','llevar','fit','best','reverse','change-route','ride-pick','sec-all','sec-all']);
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
  const {S,summary,sectionStatus}=dashboard();
  S.start=Date.UTC(2026,11,19,23);
  S.along=S.alongCentral=S.alongSlow=[{wind:42,gust:63,temp:2,feels:-4,rainProb:85,code:95,d:0,eta:S.start,rel:{kind:'cara'},outsideForecast:false}];
  const status=sectionStatus();
  assert.match(status,/NO-GO/);
  assert.doesNotMatch(status,/Llegada conservadora de noche|Sensación mín|Lluvia 85/);
  const html=summary();
  assert.match(html,/42 km\/h.*rachas.*63 km\/h/);
  assert.match(html,/85 %/);
  assert.match(html,/Sensación mínima -4 °C/);
  assert.doesNotMatch(html.match(/data-k="temp"[^>]*><summary>(.*?)<\/summary>/)[1],/Sensación/);
  S.wxErr='Error de previsión de prueba';
  assert.equal((summary().match(/Error de previsión de prueba/g)||[]).length,1);
});

test('Brífing: cantidades existentes y desglose de inventario sin modificar ninguna configuración',()=>{
  const {api}=dashboard(), inv={totals:{hc:95,na:200,bikeHc:30,pocketHc:65,stopHc:20,objective:150,rest:35}};
  const before=JSON.stringify(inv), html=api.briefingTotalsHtml(inv);
  assert.match(html,/95 <small>g/);
  assert.match(html,/200 <small>mg/);
  assert.match(html,/En la bici.*30 g/);
  assert.match(html,/En el maillot.*65 g/);
  assert.match(html,/En paradas.*20 g/);
  assert.equal(JSON.stringify(inv),before);
});

test('El veredicto no se repite en Brífing; se conserva en Ruta y Tiempo',()=>{
  const {S,api,render}=dashboard();
  S.start=Date.UTC(2026,11,19,23);
  for(const tab of ['ruta','tiempo','briefing']){
    api.store.set('tv-toptab',tab);
    const html=render();
    assert.equal(html.includes('verdict-compact bad'),tab!=='briefing');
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
  S.cmp=X;
  assert.match(api.timeRegistration(X).reason,/Confirma/);
  assert.equal(api.registerTimeActivity(),false);
  X.comparable=true;
  X.group=true;assert.match(api.timeRegistration(X).reason,/grupo/);X.group=false;
  X.c.coverage=.85;assert.match(api.timeRegistration(X).reason,/90 %/);X.c.coverage=1;
  X.head=20;assert.match(api.timeRegistration(X).reason,/viento/);X.head=null;
  assert.ok(api.timeRegistration(X).sample);
  assert.equal(api.registerTimeActivity(),true);
  assert.equal(api.timeRegistration(X).saved,true);
  assert.equal(api.registerTimeActivity(),false);
  assert.equal(api.store.get('tv-tiempo-cal-v1',[]).length,1);
});
