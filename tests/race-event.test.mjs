import test from 'node:test';
import assert from 'node:assert/strict';
import { asRecord, fromRecord, courseStops, sameStrategyReview } from '../race-event.js';
import { timeAt } from '../lib/track.js';
import { buildRacePlan } from '../race-plan.js';
import { encodeDisplay } from '../display-studio.js';

function example() {
  const points=[0,1000,2000].map((d,i)=>({lat:41+i*.009,lon:1,d,es:220}));
  const t=new Float64Array([0,240000,420000]);
  t.dw=[{d:500,ms:60000,j:0}];
  const timeline={t,total:t.at(-1),dw:t.dw};
  const plan=buildRacePlan(points,timeline);
  const fit={stamp:'fixture',file:'ejemplo.fit',blob:new Blob(['course'])};
  const transfer={code:encodeDisplay(plan,{fields:[0,0]},[],[])};
  return {routeId:'a',route:{points,timeline},plan,fit,transfer,checks:[true,true,false]};
}
test('La versión guardada conserva la parada exacta, el plan, la pantalla y el FIT', async()=>{
  const snap=example();
  const copy=fromRecord(structuredClone(asRecord(snap)),'a');
  assert.equal(copy.plan.code,snap.plan.code);
  assert.equal(copy.transfer.code,snap.transfer.code);
  assert.equal(await copy.fit.blob.text(),'course');
  assert.deepEqual(copy.checks,snap.checks);
  assert.equal(timeAt(copy.route.points,copy.timeline.t,500),90000);
  assert.equal(timeAt(copy.route.points,copy.timeline.t,750),195000);
});
test('Una ruta o una configuración que no coincide no sustituye al plan seleccionado',()=>{
  const saved=asRecord(example());
  assert.throws(()=>fromRecord(saved,'b'));
  assert.throws(()=>fromRecord({...saved,displayCode:saved.displayCode.slice(1)},'a'));
  assert.throws(()=>fromRecord({...saved,fit:{...saved.fit,blob:null}},'a'));
  assert.equal(fromRecord(null,'a'),null);
});
test('Rutómetro ordenado sin duplicar la misma fuente ni los extremos',()=>{
  const stops=courseStops(3000,[{end:2500,name:'Puerto'}],[{d:900,water:true,name:'Fuente'}],
    [{d:900,name:'Agua'},{d:0},{d:3000}],[{d:900,stop:60},{d:1500,stop:70}]);
  assert.deepEqual(stops.map(x=>[x.name,x.kind]),[['Fuente','water'],['Parada','stop'],['Puerto','climb']]);
});

 test('La revisión queda unida a la preparación y los registros antiguos no se anuncian como revisados',()=>{
 const snap=example(), review={stamp:'abc0123456789def',at:123,state:'review'};
 const saved=asRecord({...snap,strategyReview:review});
 const loaded=fromRecord(structuredClone(saved),'a');
 assert.deepEqual(loaded.strategyReview,review);
 assert.equal(loaded.plan.code,snap.plan.code);
 assert.equal(loaded.transfer.code,snap.transfer.code);
 assert.equal(sameStrategyReview(loaded.strategyReview,review),true);
 assert.equal(sameStrategyReview(review,{...review,state:'conflict'}),false);
 assert.equal(sameStrategyReview(review,null),false);
 assert.equal(fromRecord({...saved,strategyReview:undefined},'a').strategyReview,null);
 assert.equal(fromRecord({...saved,strategyReview:{stamp:'bad',at:0,state:'ready'}},'a').strategyReview,null);
 });
