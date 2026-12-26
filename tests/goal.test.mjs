import test from 'node:test';
import assert from 'node:assert/strict';
import {GOALS,applyGoal,goalStops} from '../logic.js';

const pace={profile:'mtb',terrain:'mtb',intent:'z2',drift:{on:false,pct:5}};

test('cada intención rellena intensidad, bajadas y fatiga',()=>{
  const a=applyGoal(pace,'rodar');
  assert.deepEqual([a.intent,a.descent.dirt,a.drift.on,a.goal],['z2','careful',true,'rodar']);
  const b=applyGoal(a,'competir');
  assert.deepEqual([b.intent,b.descent.dirt,b.drift.on,b.goal],['race','fast',false,'competir']);
  const c=applyGoal(b,'');
  assert.deepEqual([c.intent,c.descent,c.drift.on,c.goal],['race',undefined,false,undefined]);
});

test('no pisa lo puesto a mano',()=>{
  const own={...pace,intent:'custom',descent:{dirt:'fast'},drift:{on:true,pct:8}};
  const a=applyGoal(own,'rodar');
  assert.deepEqual([a.intent,a.descent.dirt,a.drift.on],['custom','fast',true]);
  const b=applyGoal({...applyGoal(pace,'rodar'),descent:{dirt:'fast',road:'careful'}},'competir');
  assert.deepEqual(b.descent,{dirt:'fast',road:'careful'});
});

test('las paradas salen del tiempo en marcha y descuentan las del plan',()=>{
  const p=applyGoal(pace,'rodar'),o={movingMs:6*3600000,distance:90000};
  const total=l=>Math.round(l.reduce((a,w)=>a+w.min,0));
  assert.equal(total(goalStops(p,o)),Math.round(6*GOALS.rodar.stopsPerHour));
  assert.equal(total(goalStops(p,{...o,plannedMin:30})),12);
  assert.ok(goalStops(p,o).every(w=>w.d>0&&w.d<o.distance));
  assert.deepEqual(goalStops(p,{...o,plannedMin:60}),[]);
  assert.deepEqual(goalStops(applyGoal(pace,'competir'),o),[]);
  assert.deepEqual(goalStops({...p,profile:'road'},o),[]);
  assert.deepEqual(goalStops(pace,o),[]);
});

test('la elección se conserva al volver a abrir el plan',async()=>{
  const {migratePace}=await import('../logic.js');
  const p=migratePace(applyGoal({...pace,ftp:300,rider:70,bike:13},'rodar'));
  assert.deepEqual([p.goal,p.goalFill,p.descent.dirt],['rodar',{dirt:'careful',drift:true},'careful']);
  assert.equal(migratePace({...p,profile:'road_endurance'}).goal,undefined);
});
