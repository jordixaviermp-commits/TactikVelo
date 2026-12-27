import test from 'node:test';
import assert from 'node:assert/strict';
import {GOALS,applyGoal,goalStops,goalPauseMinutes,migratePace} from '../logic.js';

const pace={profile:'mtb',terrain:'mtb',intent:'z2',drift:{on:false,pct:5}};

test('cada intención rellena intensidad, bajadas y fatiga',()=>{
  const a=applyGoal(pace,'rodar');
  assert.deepEqual([a.intent,a.descent.dirt,a.drift.on,a.goal],['z2','careful',true,'rodar']);
  const b=applyGoal(a,'competir');
  assert.deepEqual([b.intent,b.descent,b.drift.on,b.goal],['race',undefined,false,'competir']);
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
  const p={...applyGoal(pace,'rodar'),estimatedPauses:true},o={movingMs:6*3600000,distance:90000};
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
  const p=migratePace(applyGoal({...pace,ftp:300,rider:70,bike:13},'rodar'));
  assert.deepEqual([p.goal,p.goalFill,p.descent.dirt],['rodar',{dirt:'careful',drift:true},'careful']);
  assert.equal(migratePace({...p,profile:'road_endurance'}).goal,undefined);
});

test('17 minutos de propuesta no entran en la llegada hasta aceptarlos para este plan',()=>{
  const p=applyGoal(pace,'rodar'),o={movingMs:145*60000,distance:52000};
  const on={...p,estimatedPauses:true};
  assert.equal(goalPauseMinutes(p,o),17);
  for(const flag of [undefined,false,1,'true']){
    const legacy={...p,estimatedPauses:flag};
    assert.deepEqual(goalStops(legacy,o),[]);
    assert.deepEqual(goalStops(migratePace(legacy),o),[]);
  }
  assert.equal(goalStops(migratePace(on),o).reduce((s,w)=>s+w.min,0),17);
  assert.equal(goalPauseMinutes(p,{...o,plannedMin:4}),13);
  assert.equal(goalPauseMinutes(p,{...o,plannedMin:18}),0);
  assert.equal(goalPauseMinutes(p,{...o,movingMs:Infinity}),0);
  for(const key of ['ritmo','competir','']){
    const next=applyGoal(on,key);
    assert.deepEqual(goalStops(next,o),[]);
    assert.equal(next.estimatedPauses,undefined);
    assert.equal(applyGoal(next,'rodar').estimatedPauses,undefined);
  }
  assert.deepEqual(goalStops(migratePace({...on,profile:'gravel'}),o),[]);
  assert.equal(goalPauseMinutes(applyGoal(p,'ritmo'),o),8);
  assert.equal(goalPauseMinutes(applyGoal(p,'competir'),o),0);
  const dw=goalStops(on,{...o,movingMs:3*3600000,plannedMin:4});
  assert.equal(dw.reduce((s,w)=>s+Math.round(w.min*60000),0),17*60000);
});
