import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTrack,timeline,timeCalibrationKey,terrainCalibrationKey } from '../logic.js';
import { freezePlan,analyzeRide,calibrationReview } from '../analytics.js';
import { learningHistory,learningProgress } from '../analytics-learning.js';
import { routeBalance } from '../analytics-report.js';
const start=Date.UTC(2026,1,1,9);
const pace={profile:'mtb',ftp:300,intent:'z2',rider:70,bike:11};
function fixture(){
  const {points,distance}=buildTrack(Array.from({length:501},(_,i)=>({lat:41+i*.00018,lon:1,ele:200+Math.sin(i/40)*30})));
  const base=timeline(points,{mode:'speed',flatKmh:18});
  const plan=freezePlan({routeId:'fixture',name:'Circuito',mode:'central',start,points,timeline:base,baseline:base,pace,calibrationModel:4,surfaces:[{d0:0,d1:distance,cls:'pista'}]});
  const data=points.map((q,i)=>({...q,t:start+Math.round(base.t[i]*1.05),w:170}));
  return {plan,full:analyzeRide(plan,data),copy:analyzeRide(plan,data.filter((_,i)=>!(i%2)).map(q=>({...q,w:null}))),partial:analyzeRide(plan,data.slice(0,301).map(q=>({...q,t:q.t+600000})))};
}
test('incluir solo una copia, distinguir las muestras parciales y mantener el factor general',()=>{
  const {plan,full,copy,partial}=fixture();
  const a=calibrationReview(full,plan,{comparable:true}).sample;
  const b=calibrationReview(partial,plan,{comparable:true}).sample;
  assert.equal(a.key,timeCalibrationKey(pace));
  assert.equal(b.key,terrainCalibrationKey(pace));
  const pending=learningHistory([plan],[full,copy,partial],[]);
  assert.equal(pending.unique.length,2);
  assert.equal(pending.pending.length,2);
  const history=learningHistory([plan],[full,copy,partial],[a,b]);
  assert.equal(history.entries.get(full.id).saved,true);
  assert.equal(history.entries.get(copy.id).canSave,false);
  assert.equal(history.entries.get(copy.id).linked,false);
  assert.equal(history.entries.get(partial.id).saved,true);
  assert.equal(history.pending.length,0);
  const p=learningProgress(history,history.profiles.keys().next().value);
  assert.equal(p.current.n,1);
  assert.equal(p.validation.global.n,1);
  assert.equal(p.current.factor,1);
  assert.equal(p.terrain.pista,2);
});
test('el desglose del informe identifica los firmes y no inventa pendientes en el histórico',()=>{
  const {full}=fixture();
  const html=routeBalance(full);
  assert.match(html,/Balance de rendimiento/);
  assert.match(html,/Llano|Subidas|Bajadas/);
  assert.match(html,/Pista/);
  assert.match(routeBalance({...full,splits:undefined}),/Sin datos reconocidos suficientes/);
});

test('revisa el histórico con una salida fuera de hora, sin previsión y marcada en grupo',()=>{
  const {plan,partial}=fixture();
  const oldPlan={...plan,calibrationModel:0,start:plan.start-7200000};
  const history=learningHistory([oldPlan],[partial],[]);
  const entry=history.entries.get(partial.id);
  assert.equal(entry.canSave,true);
  assert.equal(entry.candidate.key,terrainCalibrationKey(pace));
  const registered=learningHistory([oldPlan],[partial],[entry.candidate]);
  const progress=learningProgress(registered,entry.profile);
  assert.equal(progress.current.n,0);
  assert.equal(progress.terrain.pista,1);
  const group={...partial,notes:{activityGroup:'yes'}};
  const excluded=learningHistory([oldPlan],[group],[]);
  assert.equal(excluded.entries.get(group.id).canSave,false);
  assert.match(excluded.entries.get(group.id).issues[0],/grupo/);
});
