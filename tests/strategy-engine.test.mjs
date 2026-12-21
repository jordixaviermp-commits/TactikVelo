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
test('invalid timelines rejected',()=>assert.equal(strategyStatus(sample({slow:0})).level,'conflict'));
test('keeps current plan even if an earlier candidate also fits',()=>{const current=sample();assert.equal(selectScenario(current,[sample({start:start-15*M})]).selected,current);});
test('chooses latest compatible alternative, never later or unverified',()=>{const current=sample({controls:[{margin:-5*M}]});const r=sample({start:start-30*M});assert.equal(selectScenario(current,[sample({start:start+M}),sample({start:start-15*M,water:'pending'}),sample({start:start-10*M,weather:false}),r,sample({start:start-45*M})]).selected,r);});
test('locked start and unresolved conflicts preserve original',()=>{const current=sample({water:'deficit'}), alternative=sample({start:start-15*M});assert.equal(selectScenario(current,[alternative],{locked:true}).selected,current);assert.equal(selectScenario(current,[sample({start:start-10*M,water:'deficit'})]).selected,current);});
test('start options are bounded, earlier, same constraint and forecast required',()=>{const current=sample({controls:[{margin:-22*M}]});const result=departureOptions(current,{earliest:start-120*M,max:4});assert.ok(result.length<=4&&result.every(t=>t<start&&t>=start-120*M));assert.deepEqual(departureOptions(current,{earliest:start-120*M,locked:true}),[]);assert.deepEqual(departureOptions({...current,weather:false},{earliest:0}),[]);assert.deepEqual(departureOptions(current,{earliest:start}),[]);});
test('chronological calibration compares held-out rides and will not use unrelated data',()=>{const key='a',rows=Array.from({length:6},(_,i)=>({key,id:String(1000+i),ratio:1.15,terrain:{pista:1.12}}));const r=calibrationEvidence([{key:'b',id:'1',ratio:0.6},...rows.reverse(),rows[0]],key);assert.equal(r.global.n,6);assert.equal(r.global.checks,3);assert.equal(r.global.validated,true);assert.equal(r.terrain.pista.validated,true);assert.equal(r.terrain.sendero.validated,false);assert.equal(calibrationEvidence(rows.slice(0,4),key).global.validated,false);});
test('unstable chronological estimates are not validated',()=>{const rows=[1.25,1.25,1.25,0.8,0.8,1].map((ratio,i)=>({key:'a',id:String(i+1),ratio}));assert.equal(calibrationEvidence(rows,'a').global.validated,false);});
test('all views load central engine, offline assets and version match',()=>{const file=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');const app=file('app.js'),sw=file('sw.js'),html=file('index.html');assert.match(app,/function tacticaStart\(fromHeader = false\) \{ return strategyOpen\(\); \}/);assert.match(app,/strategyReview:S\.strategyRevision/);assert.match(app,/if\(SMART_UNDO\.what==='strategy'&&SMART_UNDO\.applied!==strategyUndoStamp\(\)\)/);assert.ok(sw.includes("'strategy-engine.js', 'css/strategy.css'"));assert.ok(html.includes('css/strategy.css'));assert.equal(app.match(/APP_VERSION = '(v\d+)'/)[1],sw.match(/CACHE = 'tv-(v\d+)'/)[1]);});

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
