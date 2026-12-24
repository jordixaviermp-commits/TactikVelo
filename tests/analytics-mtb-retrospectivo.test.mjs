import test from 'node:test';
import assert from 'node:assert/strict';
import {analyzeRide,freezePlan,calibrationReview} from '../analytics.js';
import {buildTrack,predictScenarios,timeCalibrationKey,terrainCalibrationKey,readProjectBackup} from '../logic.js';
import {validMtbComparison,reviewMtb,mtbProfile,usableMtbRow} from '../mtb-history.js';
import {canAddMtb} from '../analytics-store.js';
import {learningHistory,learningProgress} from '../analytics-learning.js';
import {precisionCalibration} from '../precision-engine.js';
import {calibrationEvidence} from '../strategy-engine.js';

const start=Date.UTC(2026,0,1), unit=180/Math.PI/6371008.8;
const pace={profile:'mtb',terrain:'mtb',ftp:305,intent:'z2',rider:70,bike:12};
test('plan previo de otro motor: exactamente la misma salida añade MTB sin cambiar el informe ni el plan',()=>{
  const {points,distance}=buildTrack(Array.from({length:2001},(_,i)=>({lat:0,lon:i*unit*10,ele:200})));
  const surfaces=[{cls:'pista',d0:0,d1:distance/2},{cls:'sendero',d0:distance/2,d1:distance}];
  const tl=predictScenarios(points,pace,{surfaces}).tl;
  const plan=freezePlan({timeline:tl,baseline:tl,name:'Prueba',start,points,source:'guardado',pace,mode:'precision',calibrationModel:4,surfaces});
  const data=points.slice(0,1201).map((q,i)=>({...q,t:start+Math.round(plan.base[i]*1.05),w:170}));
  const old=analyzeRide(plan,data),before=JSON.stringify(plan);
  assert.equal(old.mtb,undefined);
  const updated=analyzeRide(plan,data,{replayMtb:true});
  assert.equal(JSON.stringify(plan),before);
  assert.equal(updated.id,old.id);
  assert.equal(updated.planId,old.planId);
  assert.equal(updated.mtb.retrospective,true);
  assert.ok(validMtbComparison(updated.mtb,updated.elapsed));
  assert.equal(updated.mtb.navEligible,false);
  assert.ok(updated.mtb.eligible);
  assert.ok(updated.mtb.rows.some(usableMtbRow));
  assert.ok(updated.mtb.distance<=updated.distance+.01);
  assert.deepEqual({...updated,mtb:undefined,createdAt:old.createdAt},{...old,mtb:undefined});
  assert.ok(canAddMtb(old,updated));
  assert.equal(canAddMtb(updated,updated),false);
  assert.equal(canAddMtb(old,{...updated,id:'otra'}),false);
  assert.equal(reviewMtb(updated,plan).mtb.eligible,true);
  assert.equal(reviewMtb(updated,{...plan,id:'otra'}).mtb.eligible,false);
  const approved={...updated,mtb:{...updated.mtb,approved:true}};
  assert.equal(mtbProfile([approved],pace,{before:start+86400000}).n,1);
  assert.equal(mtbProfile([approved],pace,{before:start+86400000,distance}).navN,0);
  assert.equal(reviewMtb({...approved,notes:{activityGroup:'yes'}},plan).mtb.approved,false);
  const sample=calibrationReview(old,plan,{comparable:true}).sample;
  const history=learningHistory([plan],[approved],[sample]);
  const progress=learningProgress(history,history.profiles.keys().next().value);
  assert.equal(progress.current.n,0);
  assert.equal(progress.terrain.pista,1);
  assert.equal(progress.validation.terrain.pista.n,1);
  assert.equal(progress.validation.global.n,0);
  assert.equal(progress.mtb.n,1);
  const backup={format:'tactikvelo-backup',version:1,routes:[],strategies:[],plans:[plan],reports:[approved],calibration:[sample]};
  assert.deepEqual(readProjectBackup(JSON.stringify(backup)).reports[0].mtb,approved.mtb);
});

test('Motor GPT-6.3 Astra usa firmes parciales y completos en escala absoluta sin duplicar ni aprender del global parcial',()=>{
  const key=timeCalibrationKey(pace),partial=terrainCalibrationKey(pace);
  const rows=[{key,id:'1',ratio:1.1,terrain:{pista:1.05}},...Array.from({length:4},(_,i)=>({key:partial,id:String(i+2),ratio:1.15,terrain:{pista:1.155}})),
    {key:partial,id:'1',ratio:1.7,terrain:{pista:1.7}}];
  const c=precisionCalibration(rows,key);
  assert.equal(c.global.n,1);
  assert.equal(c.terrain.pista.n,5);
  assert.equal(c.terrain.sendero.n,0);
  assert.ok(c.terrain.pista.validated);
  assert.ok(Math.abs(c.terrain.pista.factor-1.155)<1e-8);
  assert.equal(calibrationEvidence(rows,key).terrain.pista.n,5);
});

test('la recuperación circular puede aportar terreno adicional sin inventar tiempo ni navegación',()=>{
  const {points,distance}=buildTrack(Array.from({length:1201},(_,i)=>{
    const x=i<300?i:i<600?300:i<900?900-i:0;
    const y=i<300?0:i<600?i-300:i<900?300:1200-i;
    return {lat:y*10*unit,lon:x*10*unit,ele:200};
  }));
  const surfaces=[{cls:'pista',d0:0,d1:distance}];
  const tl=predictScenarios(points,pace,{surfaces}).tl;
  const plan=freezePlan({timeline:tl,baseline:tl,name:'Circular',start,points,source:'guardado',pace,mode:'precision',calibrationModel:4,surfaces});
  const data=[...points.slice(400),...points.slice(1,406)].map((q,i)=>({...q,t:start+i*2000}));
  const r=analyzeRide(plan,data,{replayMtb:true});
  assert.ok(r.returnSurfaces[0].distance>3700);
  assert.ok(r.mtb.distance>r.distance,'el retorno añade metros no solapados');
  assert.ok(r.mtb.distance<=distance+.01);
  assert.ok(validMtbComparison(r.mtb,r.elapsed));
  assert.equal(r.mtb.navEligible,false);
});
