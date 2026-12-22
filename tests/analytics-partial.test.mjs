import test from 'node:test';
import assert from 'node:assert/strict';
import {analyzeRide,calibrationCandidate,calibrationReview,freezePlan} from '../analytics.js';
import {buildTrack,timeline,timeCalibration,timeCalibrationKey,terrainCalibrationKey,readProjectBackup} from '../logic.js';
import {precisionCalibration} from '../precision-engine.js';
import {calibrationEvidence} from '../strategy-engine.js';

const start=Date.UTC(2026,1,1,13), pace={profile:'mtb',terrain:'mtb',ftp:270,intent:'z2',rider:71,bike:11};
const ok={comparable:true},unit=180/Math.PI/6371008.8;
function fixture(){
  const {points,distance}=buildTrack(Array.from({length:2001},(_,i)=>({lat:0,lon:i*unit*10,ele:200})));
  const base=timeline(points,{mode:'speed',flatKmh:18});
  const surfaces=[{cls:'pista',d0:0,d1:6000},{cls:'sendero',d0:9000,d1:13000}];
  const plan=freezePlan({routeId:'track',name:'Parcial',start,mode:'central',points,timeline:base,baseline:base,
    pace,surfaces,calibrationModel:4,head:7});
  const ride=points.flatMap((p,i)=>{
    if((i>600&&i<900)||i>1500)return [];
    const t=start+Math.round(1.1*base.t[i])+(i>600?300000:0)+(i>300?60000:0);
    const q={...p,t,w:180};
    return i===300?[q,...Array.from({length:12},(_,k)=>({...q,t:t+(k+1)*5000,w:0}))]:[q];
  });
  const report=analyzeRide(plan,ride);
  return {plan,ride,report,distance};
}
test('60 % común: mide sólo pista y sendero válidos, conserva la pausa y excluye 2 km sin firme',()=>{
  const {plan,report:r}=fixture();
  assert.ok(Math.abs(r.coverage-.6)<.00001);
  assert.ok(r.unknown>0&&r.stopped>0);
  assert.equal(calibrationCandidate(r,plan,ok),null);
  const review=calibrationReview(r,plan,ok);
  assert.ok(review.bySurface);
  assert.ok(Math.abs(review.distance-10000)<1);
  assert.deepEqual(review.rows.map(x=>x.cls),['pista','sendero']);
  assert.ok(Math.abs(review.sample.terrain.sendero-1.1)<.001);
  assert.ok(Math.abs(review.sample.terrain.pista-1.1)<.005);
  assert.equal(review.sample.key,terrainCalibrationKey(pace));
  const backup={format:'tactikvelo-backup',version:1,routes:[],strategies:[],plans:[plan],reports:[r],calibration:[review.sample]};
  assert.deepEqual(readProjectBackup(JSON.stringify(backup)).calibration,[review.sample]);
  const invalid=structuredClone(backup);
  invalid.reports[0].reliableSurfaces[0].distance=40000;
  assert.throws(()=>readProjectBackup(JSON.stringify(invalid)),/firme/);
});
test('filtra la duda dentro de un firme y permite recuperar informes anteriores sin extrapolar',()=>{
  const {plan,report:r,ride}=fixture();
  const bad=analyzeRide(plan,ride.map(q=>q.d>500&&q.d<1500?{...q,accuracy:80}:q));
  const review=calibrationReview(bad,plan,ok);
  assert.ok(review.distance<9100&&review.distance>8900);
  assert.deepEqual(review.rows.map(q=>q.cls),['pista','sendero']);
  assert.ok(bad.surfaceRows[0].distance>bad.reliableSurfaces[0].distance);
  delete bad.reliableSurfaces;
  assert.equal(calibrationReview(bad,plan,ok).sample,null);
  assert.ok(calibrationReview(bad,plan,ok).needsFile);
  delete r.reliableSurfaces;delete r.navigation;
  assert.ok(calibrationReview(r,plan,ok).sample);
  r.surfaceRows[0].base=599999;
  assert.deepEqual(calibrationReview(r,plan,ok).rows.map(q=>q.cls),['sendero']);
  r.surfaceRows[1].distance=1999;
  assert.equal(calibrationReview(r,plan,ok).sample,null);
});
test('los parciales no sustituyen muestras generales, ni cuentan varias veces, ni afectan a otro perfil o firme',()=>{
  const {plan,report:r}=fixture(),row=calibrationReview(r,plan,ok).sample;
  const partial=Array.from({length:8},(_,i)=>({...row,id:String(start+i+1)}));
  const key=timeCalibrationKey(pace);
  assert.equal(timeCalibration([partial[0],partial[0],partial[1]],pace).terrain.pista,undefined);
  const c=timeCalibration(partial,pace);
  assert.equal(c.factor,1);assert.equal(c.n,0);assert.equal(c.accuracy,null);
  assert.equal(c.terrain.carretera,undefined);assert.equal(c.terrainCounts.pista,5);
  assert.ok(Math.abs(c.terrain.sendero-1.05)<.001);
  assert.deepEqual(timeCalibration(partial,{...pace,ftp:280}).terrain,{});
  assert.equal(precisionCalibration(partial,key).global.n,0);
  assert.equal(calibrationEvidence(partial,key).global.n,0);
  const full=[1,2,3].map(id=>({id:String(id),key,ratio:1.1,terrain:{}}));
  const together=timeCalibration([...full,...partial],pace);
  assert.equal(together.factor,1.1);assert.equal(together.n,3);
  assert.ok(Math.abs(together.terrain.sendero-1)<.001);
  assert.ok(together.terrain.pista<1.002);
});
test('admite horarios y meteorología distintos, mantiene autorización y descarta muestras anómalas',()=>{
  const {plan:p,report:r}=fixture();
  for(const opt of [{},{group:true,comparable:true}])assert.equal(calibrationReview(r,p,opt).sample,null);
  for(const patch of [{source:'reconstruido'},{calibrationModel:0},{head:16},{start:start-7200000}]){
    assert.equal(calibrationReview(r,{...p,...patch},ok).sample.key,terrainCalibrationKey(pace));
  }
  assert.equal(calibrationReview(r,{...p,id:'otro'},ok).sample,null);
  const late=start+1859000;
  assert.ok(calibrationReview({...r,at:late,c:{...r.c,t0:late}},p,ok).sample);
  assert.equal(calibrationReview({...r,reliableSurfaces:r.reliableSurfaces.map(q=>({...q,real:2*q.base}))},p,ok).sample,null);
  const clean=analyzeRide(p,p.points.map((q,i)=>({...q,t:start+Math.round(p.base[i])})));
  assert.equal(calibrationReview(clean,p,ok).sample.key,timeCalibrationKey(pace));
  assert.equal(calibrationReview(clean,p,ok).bySurface,false);
  assert.equal(calibrationReview(clean,{...p,start:start-7200000},ok).sample.key,timeCalibrationKey(pace));
  for(const patch of [{source:'reconstruido'},{calibrationModel:0},{head:16}]){
    assert.equal(calibrationReview(clean,{...p,...patch},ok).sample.key,terrainCalibrationKey(pace));
  }
});

test('circular iniciada a mitad del track: rescata sólo la vuelta fiable anterior al primer metro comparado',()=>{
  const {points,distance}=buildTrack(Array.from({length:1201},(_,i)=>{
    const x=i<300?i:i<600?300:i<900?900-i:0;
    const y=i<300?0:i<600?i-300:i<900?300:1200-i;
    return {lat:y*10*unit,lon:x*10*unit,ele:200};
  }));
  const base=timeline(points,{mode:'speed',flatKmh:18});
  const plan=freezePlan({routeId:'circular',name:'Circular',start,mode:'central',points,timeline:base,baseline:base,
    pace,surfaces:[{cls:'pista',d0:0,d1:distance}],calibrationModel:4,head:7});
  const records=[...points.slice(400),...points.slice(1,406)].map((q,i)=>({...q,t:start+i*2000}));
  const r=analyzeRide(plan,records),c=calibrationReview(r,plan,ok);
  assert.ok(c.returned>3700&&c.returned<=4000);
  assert.ok(c.distance>11500&&c.distance<=distance);
  assert.ok(r.distance<8010&&r.unknown>0);
  assert.ok(Math.abs(c.sample.terrain.pista-1)<.001);
  assert.equal(r.elapsed,r.moving+r.stopped+r.unknown);
  assert.equal(calibrationCandidate(r,plan,ok),null);
  const backup={format:'tactikvelo-backup',version:1,routes:[],strategies:[],plans:[plan],reports:[r],calibration:[c.sample]};
  assert.deepEqual(readProjectBackup(JSON.stringify(backup)).reports[0].returnSurfaces,r.returnSurfaces);
  const poor=records.map((q,i)=>i>800?{...q,accuracy:80}:q);
  assert.equal(analyzeRide(plan,poor).returnSurfaces,undefined);
  assert.equal(analyzeRide(plan,records.slice(0,-95)).returnSurfaces,undefined);
  const repeated=[...records,...points.slice(406,601)].map((q,i)=>({...q,t:start+i*2000}));
  assert.equal(analyzeRide(plan,repeated).returnSurfaces,undefined);
  r.returnSurfaces[0].distance=5000;
  assert.throws(()=>readProjectBackup(JSON.stringify(backup)),/firme/);
});
