import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {strategyStatus, departureOptions, selectScenario, calibrationEvidence} from '../strategy-engine.js';
const M=60000, start=12*60*M;
const sample=(over={})=>({start,total:60*M,slow:75*M,stable:true,weather:true,elevation:true,water:'covered',verdict:'go',controls:[{margin:10*M}],...over});
test('a complete, compatible estimate is reviewed only',()=>assert.equal(strategyStatus(sample()).level,'ready'));
test('missing data remain provisional',()=>{ for(const data of [{weather:false},{stable:false},{elevation:false},{water:'pending'},{water:'incomplete'},{waterReview:true},{verdict:'warn'},{controls:[{margin:4*M}]}])assert.equal(strategyStatus(sample(data)).level,'review'); });
test('deficit, adverse forecast, missed intermediate control are conflicts',()=>{for(const data of [{water:'deficit'},{verdict:'bad'},{controls:[{margin:-1},{margin:20*M}]}])assert.equal(strategyStatus(sample(data)).level,'conflict');});
test('data acquisition issues never certify a plan or hide a real conflict',()=>{const issue='OpenStreetMap: fuentes y puntos de agua · descargando datos';assert.equal(strategyStatus(sample({dataIssues:[issue]})).level,'review');const r=strategyStatus(sample({water:'deficit',dataIssues:[issue]}));assert.equal(r.level,'conflict');assert.ok(r.issues.includes(issue));});
test('invalid conservative estimate is flagged but a valid central pacing remains savable',()=>{const r=strategyStatus(sample({slow:0}));assert.equal(r.level,'conflict');assert.equal(r.canSave,true);assert.equal(strategyStatus(sample({total:0})).canSave,false);});
test('keeps current plan even if an earlier candidate also fits',()=>{const current=sample();assert.equal(selectScenario(current,[sample({start:start-15*M})]).selected,current);});
test('compares only real time limits; water does not veto an alternative and its warning is preserved',()=>{
 const current=sample({controls:[{margin:-5*M}]});
 const r=sample({start:start-15*M,water:'deficit',verdict:'bad'});
 const selected=selectScenario(current,[sample({start:start+M}),r,sample({start:start-10*M,weather:false}),sample({start:start-30*M})]);
 assert.equal(selected.selected,r);assert.equal(selected.status.level,'conflict');assert.equal(selected.status.canSave,true);
});
test('locked start and unresolved conflicts preserve original',()=>{const current=sample({water:'deficit'}), alternative=sample({start:start-15*M});assert.equal(selectScenario(current,[alternative],{locked:true}).selected,current);assert.equal(selectScenario(current,[sample({start:start-10*M,water:'deficit'})]).selected,current);});
test('start options are bounded, earlier, same constraint and forecast required',()=>{const current=sample({controls:[{margin:-22*M}]});const result=departureOptions(current,{earliest:start-120*M,max:4});assert.ok(result.length<=4&&result.every(t=>t<start&&t>=start-120*M));assert.deepEqual(departureOptions(current,{earliest:start-120*M,locked:true}),[]);assert.deepEqual(departureOptions({...current,weather:false},{earliest:0}),[]);assert.deepEqual(departureOptions(current,{earliest:start}),[]);});
test('chronological calibration compares held-out rides and will not use unrelated data',()=>{const key='a',rows=Array.from({length:6},(_,i)=>({key,id:String(1000+i),ratio:1.15,terrain:{pista:1.12}}));const r=calibrationEvidence([{key:'b',id:'1',ratio:0.6},...rows.reverse(),rows[0]],key);assert.equal(r.global.n,6);assert.equal(r.global.checks,3);assert.equal(r.global.validated,true);assert.equal(r.terrain.pista.validated,true);assert.equal(r.terrain.sendero.validated,false);assert.equal(calibrationEvidence(rows.slice(0,4),key).global.validated,false);});
test('unstable chronological estimates are not validated',()=>{const rows=[1.25,1.25,1.25,0.8,0.8,1].map((ratio,i)=>({key:'a',id:String(i+1),ratio}));assert.equal(calibrationEvidence(rows,'a').global.validated,false);});
test('el diagnóstico limita la previsión personal a ±10 % sin recortar ratios ni errores reales',()=>{
  for(const [ratio,limit] of [[.6,.9],[1.8,1.1],[1.07,1.07]]){
    const rows=Array.from({length:6},(_,i)=>({id:String(i+1),key:'a',ratio,terrain:{pista:1}}));
    const evidence=calibrationEvidence(rows,'a');
    for(const result of [evidence.global,evidence.terrain.pista]){
      assert.equal(result.checks,3);
      assert.ok(Math.abs(result.before-Math.abs(ratio-1))<1e-10);
      assert.ok(Math.abs(result.after-Math.abs(ratio-limit))<1e-10);
    }
    assert.ok(rows.every(r=>r.ratio===ratio));
  }
});
test('all views load central engine, offline assets and version match',()=>{const file=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');const app=file('app.js'),sw=file('sw.js'),html=file('index.html');assert.match(app,/async function tacticaStart\(fromHeader = false\)/);assert.match(app,/strategyReview:S\.strategyRevision/);assert.match(app,/if\(SMART_UNDO\.what==='strategy'&&SMART_UNDO\.applied!==strategyUndoStamp\(\)\)/);assert.ok(sw.includes("'strategy-engine.js', 'salida.js', 'mejor-hora.js', 'css/salida.css'"));assert.ok(html.includes('css/salida.css'));assert.equal(app.match(/APP_VERSION = '(v\d+)'/)[1],sw.match(/CACHE = 'tv-(v\d+)'/)[1]);});

test('La propuesta diferencia el déficit real y el aviso meteorológico sin duplicar la causa',()=>{
 const r=strategyStatus(sample({water:'deficit',verdict:'bad',verdictReasons:[
  {level:'bad',text:'Falta agua en el escenario conservador',category:'agua'},
  {level:'warn',text:'Sensación mín. 1 °C hacia el km 38',category:'clima'}
 ]}));
 assert.equal(r.level,'conflict');
 assert.deepEqual(r.details,[{level:'bad',text:'Agua insuficiente según el cálculo',category:'agua'},
 {level:'warn',text:'Sensación mín. 1 °C hacia el km 38',category:'clima'}]);
});
test('Un límite incumplido no se oculta tras otro control pendiente',()=>{
 const r=strategyStatus(sample({controls:[{margin:NaN},{margin:-1}]}));
 assert.equal(r.level,'conflict');
 assert.ok(r.details.some(x=>x.category==='horarios'&&x.level==='bad'));
 assert.ok(r.details.some(x=>x.category==='horarios'&&x.level==='warn'));
});

test('Water, weather and missing OSM data never prevent saving a valid pacing calculation',()=>{
 for(const data of [{water:'deficit',verdict:'bad'},{water:'incomplete',dataIssues:['OSM pendiente']},{weather:false},{stable:false},{controls:[{margin:-1}]}]){
   const s=sample(data), r=strategyStatus(s);
   assert.equal(r.canSave,true);assert.notEqual(r.level,'ready');
 }
 assert.equal(strategyStatus(sample({total:0})).canSave,false);
 assert.equal(strategyStatus(null).canSave,false);
});
test('Warnings alone never shift the selected departure time or launch alternatives',()=>{
 for(const data of [{water:'deficit',verdict:'bad'},{water:'pending'},{verdict:'bad'},{weather:false},{dataIssues:['OSM pendiente']} ]){
   const current=sample(data);
   assert.deepEqual(departureOptions(current,{earliest:start-120*M,priority:'time'}),[]);
   assert.equal(selectScenario(current,[sample({start:start-30*M})]).selected,current);
 }
});
test('Planner saves immediately with available data; advanced review remains optional',()=>{
 const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');
 const open=app.slice(app.indexOf('async function strategyCheck('),app.indexOf('async function tacticaStart('));
 const direct=app.slice(app.indexOf('async function tacticaStart('),app.indexOf('function tacticaRun('));
 assert.match(open,/strategyCheck\(locked=true/);
 assert.doesNotMatch(open,/while\(!provisional\)|return strategyCheck\(locked,provisional\)/);
 assert.match(open,/if\(!status.canSave\)/);
 assert.match(direct,/strategyEvaluate\(S.start\)/);assert.match(direct,/commitStrategy\(selected,status,true\)/);assert.doesNotMatch(direct,/strategyCheck\(|dialog\.showModal\(|departureOptions\(/);
 assert.match(app,/pacingStamp:pacingInputStamp\(\)/);
 assert.match(app,/const label=state==='ready'\?'Pacing revisado':state==='conflict'\?'Pacing guardado · avisos críticos'/);
});
