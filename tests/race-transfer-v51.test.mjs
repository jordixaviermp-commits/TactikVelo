import * as R from '../logic.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { isRoad } from '../motion-engine.js';
import { withCompany } from '../motion-planner.js';
const source=readFileSync(new URL('../app.js',import.meta.url),'utf8');
const block=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)));
const code=[
  block('const REFERENCES =','function fitVpHtml()'),
  block('function referenceTimeline(mode)','function precisionRouteKey()'),
  block('function requestedRaceMode(plan)','function compareEvent('),
  block('const studioViews=','function studioFieldsHtml'),
  block('function defaultRaceMode()','async function copyRacePlan()'),
  block('async function transferRaceFit(','\n}\n')+'\n}'
].join('\n');
function fixture(){
  let generation=0;
  const wizard={dataset:{},querySelector:()=>null};
  const dialog={innerHTML:'',open:false,querySelector(sel){
    if(!this.innerHTML.includes('class="dlg race-dlg"'))return null;
    if(sel==='.race-dlg')return wizard;
    if(sel==='#studio-layout'||sel==='#studio-theme')return {value:''};
    return null;
  },showModal(){this.open=true}};
  const S={id:'a',exp:{},track:{distance:100,points:[]},tl:{total:60},tlSlow:{total:90}};
  const ctx={R,S,isRoad,withCompany,dialog,FIT_VP:'central',pairedSnapshot:null,raceSnapshot:null,displayState:{},displayPrefs:{layout:'original',theme:'dark'},
    studioUpdateSelections:()=>{},studioSetStep:()=>{},
    precisionFor:()=>({refined:72}),precisionMemo:{},precisionTimeline:()=>({total:72}),motionFor:()=>null,
    buildRacePlan:(points,tl,mode)=>({id:String(++generation),mode,total:tl.total,distance:100,rows:[{},{}],code:'TV1'+generation,maxError:1}),
    exportFIT:(mode,id)=>({file:'route-TV'+id+'.fit',stamp:'stamp'+id,blob:{},cut:0}),currentDisplayData:()=>({terrain:{}}),
    analyticsPlan:()=>null,fitForSharing:()=>null,toast:()=>{},fitStamp:()=>'',storeListing:()=>null,GARMIN_STORE_ID:null,
    fitVpHtml:()=>'<select data-fit-vp></select>',fitInstructions:()=>'<details class="garmin-steps"></details>',raceDeltaLabel:()=>({value:'0'}),
    prepareStudioTransfer:()=>{},raceInstallGuide:()=>'<section class="garmin-field"></section>',displayStudioHtml:()=>'<section class="display-studio"></section>',
    studioTerrainHtml:()=>'<label>Incluir desnivel y subidas (TD2)</label>',studioCodeHtml:()=>'<button data-act="studio-copy">Copiar TD1</button>',racePreviewHtml:()=>'<div class="race-display"></div>',
    raceClock:x=>String(x),km:x=>String(x),esc:x=>x,ic:()=>''};
  runInNewContext(code,ctx);
  return ctx;
}
test('Race Display y Trayecto FIT comparten instantánea y conservan el código tras recalcular',()=>{
  const c=fixture();
  c.openRace();
  const first=c.raceSnapshot;
  assert.equal(first.useTerrain,true);
  assert.ok(c.dialog.innerHTML.includes('Código del plan TV1'));
  assert.ok(c.dialog.innerHTML.includes('Personalizar pantalla'));
  assert.match(c.dialog.innerHTML,/data-studio-step="1"/);
  assert.match(c.dialog.innerHTML,/data-studio-step="3" hidden/);
  assert.doesNotMatch(c.dialog.innerHTML,/data-act="(?:race-fit|race-share|fit|race-code|studio-download)"|garmin-steps/);
  c.S.tl={total:80};
  c.openFitMenu();
  assert.equal(c.raceSnapshot,first);
  assert.match(c.dialog.innerHTML,/Descargar FIT · TV1/);
  assert.doesNotMatch(c.dialog.innerHTML,/race-copy|studio-copy/);
  c.openRace();
  assert.equal(c.raceSnapshot,first);
  c.openRace('central',true);
  assert.notEqual(c.raceSnapshot,first);
  assert.equal(c.raceSnapshot.plan.total,80);
  const updated=c.raceSnapshot;
  c.openFitMenu();
  assert.equal(c.raceSnapshot,updated);
  c.S.id='other';
  c.openRace();
  assert.notEqual(c.raceSnapshot,updated);
});
test('el modo conservador vinculado no modifica la descarga normal ni la preferencia TD2',()=>{
  const c=fixture();
  c.FIT_VP='off';
  c.displayState.terrain=true;
  c.openRace('slow');
  assert.equal(c.raceSnapshot.plan.mode,'slow');
  assert.equal(c.raceSnapshot.useTerrain,true);
  c.openFitMenu();
  assert.equal(c.raceSnapshot.plan.mode,'slow');
  assert.equal(c.FIT_VP,'off');
  c.openRace();
  assert.equal(c.raceSnapshot.useTerrain,true);
  assert.equal(c.raceSnapshot.plan.mode,'slow');
});
test('Motor GPT-6.3 Astra comparte la preparación guardada y requiere confirmar el cambio de referencia',()=>{
  const c=fixture();
  c.S.exp.reference='precision';
  c.openRace();
  const first=c.raceSnapshot;
  assert.equal(first.plan.reference,'precision');
  assert.equal(first.plan.total,72);
  assert.equal(first.plan.mode,'central');
  assert.equal(c.FIT_VP,'central');
  c.openFitMenu();
  assert.equal(c.raceSnapshot,first);
  assert.match(c.dialog.innerHTML,/Referencia Motor GPT-6\.3 Astra · 72/);
  c.S.exp.reference='slow';
  c.openRace();
  assert.equal(c.raceSnapshot,first);
  assert.equal(c.plannerRaceMode(),'slow');
  c.openFitMenu(true,'slow');
  assert.equal(c.raceSnapshot.plan.total,90);
});
test('la guía dibuja una vista previa del simulador vigente y los recursos están en caché',()=>{
  assert.match(source,/data-guide-plan=/);
  assert.match(source,/image\.src=canvas\.toDataURL\('image\/png'\)/);
  assert.match(source,/createEdge850\(canvas,demo\?\{demo:true\}:/);
  assert.doesNotMatch(source,/src="icons\/race-display-v53\.png"/);
  const sw=readFileSync(new URL('../sw.js',import.meta.url),'utf8');
  assert.match(sw,/'lib\/edge850-v50\.js'/);
  assert.match(sw,/'lib\/edge850-fonts\.js'/);
});

test('la guía v50 calcula el tiempo de cada plan y conserva sus códigos',()=>{
  const c=fixture();
  const panel=c.raceReplayGuide({id:'G20',total:18877},true);
  assert.match(panel,/race-replay" open/);
  for(const item of ['TVG20','Simulación · Mi plan','No pulses START','SIM 60X','Real · GPS','31 min 28 s','10 min 29 s','5 min 15 s','2 min 37 s'])assert.ok(panel.includes(item),item);
  c.openRace();
  const plan=c.raceSnapshot.plan;
  assert.match(c.dialog.innerHTML,/race-replay" >/);
  c.openRace('central',false,true);
  assert.equal(c.raceSnapshot.plan,plan);
  assert.match(c.dialog.innerHTML,/race-replay" open/);
  assert.doesNotMatch(c.dialog.innerHTML,/Descargar FIT/);
});

test('TD2 por defecto, TD1 explícito conserva compatibilidad y ruta sin altimetría no genera TD2',()=>{
  const c=fixture();
  c.openRace(); assert.equal(c.raceSnapshot.useTerrain,true);
  c.displayState.terrain=false; c.openRace(); assert.equal(c.raceSnapshot.useTerrain,false);
  c.displayState.terrain=true; c.currentDisplayData=()=>({terrain:null});
  c.openRace('central',true); assert.equal(c.raceSnapshot.useTerrain,false);
  assert.equal(c.displayState.terrain,true);
  c.currentDisplayData=()=>({terrain:{}}); c.openRace('central',true); assert.equal(c.raceSnapshot.useTerrain,true);
});

test('La descarga normal advierte si repetiría avisos del campo y el FIT vinculado exige su código',async()=>{
  const c=fixture(),messages=[],saved=[];
  c.toast=m=>messages.push(m);c.saveBlob=file=>saved.push(file);
  const menu=data=>{c.currentDisplayData=()=>data;c.openFitMenu(true);return c.dialog.innerHTML};
  assert.doesNotMatch(menu({cues:[{type:'F',d:10},{type:'W',d:20}]}),/data-fit-duplicate/);
  assert.match(menu({work:{count:3},cues:[]}),/avisos de comida que Race Display/);
  assert.match(menu({work:{count:3},cues:[{type:'Q',d:10}]}),/avisos de comida y bebida que/);
  assert.match(menu({cues:[{type:'H',d:10}]}),/avisos de bebida que/);
  // Solo bebida en el campo y sin código: el FIT tampoco la lleva, así que no se entrega.
  c.raceSnapshot.transfer={error:'demasiado largo'};
  await c.transferRaceFit(c.raceSnapshot,false);
  assert.equal(saved.length,0);
  assert.match(messages[0],/Falta el código dinámico/);
  c.raceSnapshot.transfer={code:'TD1'};
  c.fitNextStep=()=>{};c.S.raceView=true;
  await c.transferRaceFit(c.raceSnapshot,false);
  assert.equal(saved.length,1);
});
