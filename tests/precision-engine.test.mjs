import test from 'node:test';
import assert from 'node:assert/strict';
import {precisionCalibration,precisionStudy,precisionTimeline,lateralDrag,arrivalForecast} from '../precision-engine.js';
import {predictScenarios} from '../logic.js';
import {timeline, timeAt, distAtTime} from '../lib/track.js';
import {fitPlanSchedule} from '../fit.js';
import {buildRacePlan} from '../race-plan.js';
import {workCurve} from '../work-plan.js';
const points=Array.from({length:101},(_,i)=>({d:i*100,lat:41+i*.001,lon:2,es:100}));
const pace={profile:'mtb',terrain:'mtb',ftp:245,intent:'tempo'};
const surface=[{d0:0,d1:5000,cls:'carretera'},{d0:5000,d1:10000,cls:'sendero'}];
const {tl,slow}=predictScenarios(points,pace,{surfaces:surface,dwells:[{d:4500,min:5}]});
const weather=[{d:0,wind:25,windFrom:90,gust:30,rainProb:0,rel:{head:0,cross:25}},{d:10000,wind:25,windFrom:90,gust:30,rainProb:0,rel:{head:0,cross:25}}];
test('calibración cronológica, desduplicación y rechazo sin mejora',()=>{
 const rows=Array.from({length:5},(_,i)=>({key:'x',id:String(i+1),ratio:1.15,terrain:{carretera:1.1}}));
 const a=precisionCalibration([...rows,rows[0]],'x');
 assert.equal(a.global.n,5);assert.equal(a.global.evaluated,2);assert.ok(a.global.validated);assert.equal(a.global.factor,1.1);
 assert.equal(precisionCalibration(rows.slice(0,3),'x').global.validated,false);
 assert.equal(precisionCalibration(rows.map((r,i)=>({...r,ratio:i<3?1.2:1})),'x').global.validated,false);
 assert.equal(a.terrain.carretera.validated,true);
});
test('viento transversal aumenta resistencia longitudinal sin dirección preferida',()=>{
 assert.equal(lateralDrag(8,0,0),.5*1.225*.32*8**3);
 assert.ok(lateralDrag(8,0,5)>lateralDrag(8,0,0));assert.equal(lateralDrag(8,0,-5),lateralDrag(8,0,5));
});
test('estudio por sectores acotado y sin modificar líneas de tiempo',()=>{
 const before=JSON.stringify(tl),calibration=precisionCalibration([],'x');
 const r=precisionStudy({points,tl,slow,surfaces:surface,weather,hasEle:true,confirmed:true,calibration});
 assert.equal(JSON.stringify(tl),before);assert.equal(r.central,tl.total);assert.equal(r.slow,slow.total);
 assert.ok(r.windMs>0);assert.ok(r.physics.ms>0);assert.ok(r.upper>=r.refined&&r.lower<=r.refined);
 assert.equal(r.sectors.at(-1).b,10000);assert.ok(r.sectors.every(q=>q.level==='media'));
 const missing=precisionStudy({points,tl,slow,surfaces:[],weather:[],hasEle:false,calibration});
 assert.ok(missing.sectors.every(q=>q.level==='baja'));assert.equal(missing.windMs,0);assert.equal(missing.physics,null);
 const mixed=precisionStudy({points,tl,slow,surfaces:[{d0:0,d1:1800,cls:'carretera'}],weather,hasEle:true,confirmed:true,calibration});
 assert.equal(mixed.physics,null,'No extrapolar asfalto conocido a una parte de sector sin confirmar');
});
test('ETA sin extrapolar paradas y sin señal caducada',()=>{
 const t=Object.assign(points.map(p=>p.d*1000+(p.d>4500?300000:0)),{dw:[{d:4500,ms:300000,j:45}]});
 const now=1000000,observations=Array.from({length:6},(_,i)=>({d:1000+200*i,t:now-150000+30000*i}));
 const f=arrivalForecast(points,t,2000,now,observations);
 assert.ok(f.adapted);assert.equal(f.ratio,.85);assert.equal(f.eta,now+300000+8000000*.85);
 assert.equal(arrivalForecast(points,t,2000,now,[],now-31000),null);
 assert.equal(arrivalForecast(null,null,0,now),null);
 const paused=arrivalForecast(points,t,2000,now,[{d:2000,t:now-30000},{d:2000,t:now}]);
 assert.equal(paused.adapted,false);assert.equal(paused.eta,now+8300000);
 assert.equal(arrivalForecast(points,t,2000,now+90000,observations).adapted,false);
});

test('Motor GPT-6.3 Astra lleva al FIT y al Race Display los mismos cambios por tramo y las paradas exactas',()=>{
  const dwells=[{d:4525,min:5},{d:4500,min:2},{d:4550,min:1}];
  const central=predictScenarios(points,pace,{surfaces:surface,dwells}).tl;
  const before=JSON.stringify(central);
  const study=precisionStudy({points,tl:central,surfaces:surface,weather,hasEle:true});
  const result=precisionTimeline(points,central,study);
  assert.ok(result.total>central.total);
  assert.equal(result.total,study.refined);
  assert.equal(result.t.at(-1),result.total);
  assert.equal(result.seg.dt.reduce((a,b)=>a+b,0),result.moving);
  assert.ok(Math.abs(result.total-result.moving-480000)<1e-6);
  assert.ok(result.seg.dt[0]>central.seg.dt[0]);
  assert.deepEqual(result.seg.dt.slice(40),central.seg.dt.slice(40),'sin viento extrapolado al firme mixto o sendero');
  assert.equal(workCurve(points,result).total,study.refinedWork);
  for(const field of ['t','seg','surface'])assert.notEqual(result[field],central[field]);
  for(const field of ['dt','w','tired'])assert.notEqual(result.seg[field],central.seg[field]);
  assert.deepEqual(result.seg.w,central.seg.w);
  assert.deepEqual(result.seg.tired,central.seg.tired);
  assert.deepEqual(result.surface,central.surface);
  assert.equal(result.power,central.power);
  assert.deepEqual(result.t.dw,central.t.dw);
  assert.notEqual(result.t.dw[0],central.t.dw[0]);
  const fit=fitPlanSchedule(points,result,null,'central');
  const race=buildRacePlan(points,result);
  assert.equal(race.total,Math.round(study.refined/1000));
  assert.equal(fit.tSec.at(-1),study.refined/1000);
  for(const {d,min} of dwells){
    const arrival=timeAt(points,result.t,d);
    assert.ok(arrival>timeAt(points,central.t,d));
    assert.equal(distAtTime(points,result.t,arrival+min*30000),d);
    const i=fit.points.findIndex(q=>q.d===d);
    assert.equal(fit.tSec[i],arrival/1000);
    assert.equal(fit.tSec[i+1],(arrival+min*60000)/1000);
    const row=race.rows.find(q=>q.d===d);
    assert.equal(row.t,Math.round(arrival/1000));
    assert.equal(row.stop,min*60);
  }
  assert.equal(JSON.stringify(central),before);
  assert.equal(precisionTimeline(points,result,study),null,'no volver a aplicar el ajuste');
  assert.equal(precisionTimeline(points.slice(),central,study),null,'el estudio pertenece al recorrido original');
  assert.equal(precisionTimeline(points,central,null),null);
});

test('Motor GPT-6.3 Astra pondera los sectores que cruza cada segmento y preserva los descansos repartidos',()=>{
  const track=[0,1000,3000,4000].map(d=>({d,lat:41+d/100000,lon:2,es:100}));
  const surfaces=[{d0:0,d1:2000,cls:'carretera'},{d0:2000,d1:4000,cls:'pista'}];
  const central=timeline(track,{mode:'power',stopsMin:3,stopsPerHour:4,dwells:[{d:2325,min:3}]});
  const calibration={global:{validated:true,factor:1.04},terrain:{carretera:{validated:true,factor:1.08}}};
  const activeCalibration={factor:1.04};
  const study=precisionStudy({points:track,tl:central,surfaces,calibration,activeCalibration});
  const result=precisionTimeline(track,central,study);
  assert.ok(result.movingAt instanceof Float64Array);
  assert.equal(result.movingAt.at(-1),result.moving);
  const first=1.1/1.04; // El 4 % del global y el 8 % del firme comparten un solo tope.
  for(const [j,factor] of [first,(1+first)/2,1].entries()){
    assert.ok(Math.abs(result.seg.dt[j]-central.seg.dt[j]*factor)<1e-6);
    const rest=(t)=>t.t[j+1]-t.movingAt[j+1];
    assert.ok(Math.abs(rest(result)-rest(central))<1e-6);
  }
  const plain=precisionStudy({points:track,tl:central});
  assert.deepEqual(precisionTimeline(track,central,plain),central,'sin correcciones se conserva la referencia');
  central.t.dw[0].j=0;
  assert.equal(precisionTimeline(track,central,study),null,'parada desplazada de segmento');
});

test('un factor absoluto por firme no se multiplica de nuevo por la calibración ya aplicada',()=>{
  const allPista=[{d0:0,d1:10000,cls:'pista'}];
  const base=predictScenarios(points,pace,{surfaces:allPista}).tl;
  const local=precisionStudy({points,tl:base,surfaces:allPista,hasEle:true,
    calibration:{global:{validated:true,factor:1.1},terrain:{pista:{validated:true,factor:1.155,absolute:true}}},
    activeCalibration:{factor:1.1,terrain:{pista:1.05}}});
  assert.ok(Math.abs(local.refined-base.total)<.001);
});

test('Todos los motores reducen igual el viento de la previsión',async()=>{
  const {WIND_AT_RIDER,buildTrack}=await import('../logic.js'),{RIDER_WIND}=await import('../motion-engine.js'),{powerFor}=await import('../lib/track.js');
  assert.equal(WIND_AT_RIDER,.45);
  assert.equal(RIDER_WIND,WIND_AT_RIDER);
  // Astra: el trabajo que calcula en un llano con 36 km/h de cara es el de 36 × 0,45.
  const flat=buildTrack(Array.from({length:201},(_,i)=>({lat:41+i*50/111195,lon:1,ele:0}))),v=8,rows=flat.points;
  const dt=rows.slice(1).map((p,i)=>(p.d-rows[i].d)/v*1000),total=dt.reduce((a,b)=>a+b,0);
  const tl={total,moving:total,t:[0],seg:{dt,w:dt.map(()=>200)}},physics={mass:80,crr:.0045,cda:.32};
  const weather=[0,flat.distance].map(d=>({d,wind:36,windFrom:0,gust:36,rainProb:0,rel:{head:36,cross:0}}));
  const study=precisionStudy({points:rows,tl,surfaces:[{d0:0,d1:flat.distance,cls:'carretera'}],weather,hasEle:true,physics});
  assert.ok(study.physics);
  const watts=study.physics.work*1e6/study.physics.ms;
  assert.ok(Math.abs(watts-powerFor(v,0,{...physics,rho:1.225,wind:10*WIND_AT_RIDER})/.97)<1,String(watts));
});

test('el margen de Astra incluye la corrección heredada y conserva el viento lateral y la parada',()=>{
  const surfaces=[{d0:0,d1:10000,cls:'carretera'}],dwells=[{d:3125,min:4}];
  const study=(f,learned)=>{
    const activeCalibration={factor:f,terrain:{carretera:f}};
    const source=predictScenarios(points,pace,{surfaces,dwells,timeFactor:f,terrainFactors:activeCalibration.terrain}).tl;
    const calibration={global:{validated:true,factor:learned},terrain:{carretera:{validated:true,factor:learned}}};
    const analysis=precisionStudy({points,tl:source,weather,surfaces,hasEle:true,activeCalibration,calibration});
    return {analysis,tl:precisionTimeline(points,source,analysis)};
  };
  const clean=study(1,1);
  assert.ok(clean.analysis.windMs>0);
  for(const [f,learned] of [[1.03,1.24],[.97,.80],[1.10,1.25],[.90,.85]]){
    const {analysis,tl}=study(f,learned);
    assert.equal(analysis.windMs,clean.analysis.windMs);
    assert.ok(Math.abs(tl.total-tl.moving-240000)<1e-5);
    assert.ok(tl.seg.dt.every((ms,i)=>ms>=.9*clean.tl.seg.dt[i]-1e-7&&ms<=1.1*clean.tl.seg.dt[i]+1e-7));
    assert.ok(tl.seg.unlearnedDt.every((ms,i)=>Math.abs(ms-clean.tl.seg.dt[i])<1e-7));
    assert.ok(Math.abs(tl.seg.personalWorkRatio-analysis.refinedWork/clean.analysis.refinedWork)<1e-7);
  }
});
