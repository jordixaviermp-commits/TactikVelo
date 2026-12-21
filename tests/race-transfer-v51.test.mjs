import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
const source=readFileSync(new URL('../app.js',import.meta.url),'utf8');
const code=source.slice(source.indexOf('function defaultRaceMode()'),source.indexOf('async function copyRacePlan()'));
function fixture(){
  let generation=0;
  const dialog={innerHTML:'',open:false,querySelector:()=>null,showModal(){this.open=true}};
  const S={id:'a',track:{distance:100,points:[]},tl:{total:60},tlSlow:{total:90}};
  const ctx={S,dialog,FIT_VP:'central',pairedSnapshot:null,raceSnapshot:null,displayState:{},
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
  assert.ok(c.dialog.innerHTML.includes('Codigo del plan TV1'));
  assert.ok(c.dialog.innerHTML.includes('Personalizar pantalla'));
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
test('se muestra la imagen v49 y existe en la caché sin conexión',()=>{
  assert.match(source,/src="icons\/race-display-v49\.png"/);
  assert.match(readFileSync(new URL('../sw.js',import.meta.url),'utf8'),/'icons\/race-display-v49\.png'/);
  const png=readFileSync(new URL('../icons/race-display-v49.png',import.meta.url));
  assert.equal(png.readUInt32BE(16),420);
  assert.equal(png.readUInt32BE(20),600);
});

test('TD2 por defecto, TD1 explícito conserva compatibilidad y ruta sin altimetría no genera TD2',()=>{
  const c=fixture();
  c.openRace();
  assert.equal(c.raceSnapshot.useTerrain,true);
  c.displayState.terrain=false;
  c.openRace();
  assert.equal(c.raceSnapshot.useTerrain,false);
  c.displayState.terrain=true;
  c.currentDisplayData=()=>({terrain:null});
  c.openRace('central',true);
  assert.equal(c.raceSnapshot.useTerrain,false);
  assert.equal(c.displayState.terrain,true);
  c.currentDisplayData=()=>({terrain:{}});
  c.openRace('central',true);
  assert.equal(c.raceSnapshot.useTerrain,true);
});
