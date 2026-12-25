import test from 'node:test';
import assert from 'node:assert/strict';
import { paceTimeline, predictScenarios, timeline } from '../logic.js';
import { workCurve, workAt, workStudy } from '../work-plan.js';

const close = (a,b) => assert.ok(Math.abs(a-b) < .00001, a + ' ≠ ' + b);
const points = Array.from({length:101},(_,i) => ({
  d:i*100, lat:40+i/1000, lon:2, es:Math.min(Math.max(0,i-60),20)*4
}));
const pace = {ftp:245,intent:'tempo'};
const climbs = [{start:6000,end:8000}];
const options = { dwells:[{d:3456,min:8}], surfaces:[{d0:2000,d1:4000,cls:'sendero'}] };
const {tl,slow} = predictScenarios(points,pace,options);
const input = { points, tl, slow, pace, options, climbs };

test('kJ acumulados sin intervalos parados ni potencia inventada', () => {
  const p = [0,100,100,500,700].map(d=>({d}));
  const v = {seg:{dt:[1000,0,200000,60000],w:[200,0,100,0]}};
  const curve = workCurve(p,v);
  assert.deepEqual(curve.samples.map(s=>s.d), [0,100,500,700]);
  close(curve.total,20.2);
  close(workAt(curve,200),5.2);
  close(workAt(curve,-12),0);
  close(workAt(curve,900),20.2);
  assert.equal(workAt(null,0),null);
  for (const w of [[],[1,2],[-1,0,1,1],[1,1,null,1],[1,1,1,Infinity],[1,NaN,1,1]]) {
    assert.equal(workCurve(p,{seg:{...v.seg,w}}),null);
  }
  assert.equal(workCurve(p,{seg:{w:v.seg.w,dt:[1,0,NaN,6000]}}),null);
  assert.equal(workCurve(p.reverse(),v),null);
  assert.equal(workCurve(points,{}),null);
});

test('paradas entre puntos, escenarios reales y conservación del trabajo', () => {
  const noStop = timeline(points,paceTimeline(pace,[],options));
  const result = workStudy(input);
  close(tl.total-noStop.total,480000);
  close(workCurve(points,noStop).total,result.curve.total);
  close(result.sectors.reduce((a,s)=>a+s.kj,0),result.curve.total);
  close(result.sectors.reduce((a,s)=>a+s.ms,0),tl.total);
  assert.ok(result.long.total > result.curve.total);
  assert.ok(result.faster.total < tl.total && result.saving.total > tl.total);
  assert.ok(result.faster.curve.total > result.curve.total && result.saving.curve.total < result.curve.total);
  assert.ok(result.best && !result.best.protected);
  for (const s of result.sectors.filter(s=>s.protected || s.a === 2000)) {
    close(s.faster.ms,0);
    close(s.saving.kj,0);
  }
});

test('protección de subida sin duplicar coste y sin reservas ficticias', () => {
  const a = workStudy(input);
  close(a.margin,0);
  close(a.reserve,a.finalCost);
  assert.ok(a.finalCost > 0);
  const config = {budget:a.curve.total+10,reserve:a.reserve+15};
  close(workStudy({...input,config}).margin,-5);
  close(workStudy({...input,config,climbs:[]}).margin,10);
});

test('no aconseja ganar tiempo en bajadas ni simula más vatios sin FTP', () => {
  const down = points.map((p,i)=>({...p, es:600-i*5}));
  const r = workStudy({points:down,pace,...predictScenarios(down,pace)});
  assert.equal(r.best, undefined);
  assert.ok(!r.faster);
  assert.ok(!workStudy({...input,pace:{...pace,ftp:null}}).faster);
});

test('cada referencia aplica su propia reserva de trabajo en la última subida', () => {
  const config={budget:316,reserve:113};
  const r=workStudy({...input,config});
  const slowCost=workAt(r.long,climbs[0].end)-workAt(r.long,climbs[0].start);
  close(r.slowProtection,Math.max(0,config.reserve-slowCost));
  close(workStudy(input).slowProtection,0);
});
