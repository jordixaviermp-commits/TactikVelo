import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../logic.js';
import {fitPlanSchedule} from '../fit.js';
import {freezePlan,analyzeRide,calibrationCandidate} from '../analytics.js';

const pace=R.migratePace({ftp:250,intent:'z2',profile:'mtb',rider:72,bike:10});
const track=(km,spacing=50,grade=0)=>R.buildTrack(Array.from({length:Math.round(km*1000/spacing)+1},(_,i)=>({lat:41+i*spacing/111195,lon:0,ele:300+i*spacing*grade})));
const H=3600000, start=Date.UTC(2030,0,1,8);
const surfaces=t=>[{d0:0,d1:t.distance,cls:'pista'}];
function forecast(t){
  const samples=R.samplePoints(t.points), time=Array.from({length:24},(_,i)=>start/1000+i*3600);
  const fill=v=>time.map(()=>v);
  const response=samples.map(()=>({hourly:{time,wind_speed_10m:time.map((_,i)=>Math.min(10+5*i,45)),wind_direction_10m:fill(0),wind_gusts_10m:fill(30),temperature_2m:fill(15),weather_code:fill(0),precipitation_probability:fill(0)},daily:{sunrise:[start/1000-3600],sunset:[start/1000+10*3600]}}));
  return {samples,response,start};
}
test('Potencia por pendiente: la transición no genera un salto al pasar por el 3 %',()=>{
  const grades=[.029,.03,.031].map(g=>track(20,50,g));
  const times=grades.map(t=>R.timeline(t.points,R.paceTimeline(pace,[],{surfaces:surfaces(t)})).moving);
  assert.ok(times.slice(1).every((v,i)=>Math.abs(v/times[i]-1)<.02),times.join(','));
});
test('Horario conservador resuelve su propio viento y mantiene la reserva tramo a tramo',()=>{
  const t=track(80,100), dwells=[{d:40350,min:7}], options={dwells,surfaces:surfaces(t),...forecast(t)};
  const result=R.predictScenarios(t.points,pace,options), staticRange=R.paceRange(result.tl,'mtb',result.a);
  assert.ok(result.slow.total>staticRange.slowTotalMs+60000);
  assert.equal(result.range.slowTotalMs,result.slow.total);
  assert.ok(Math.abs(result.slow.total-result.slow.moving-7*60000)<.001);
  assert.equal(result.slow.t.dw[0].ms,420000);
  assert.ok(result.slow.seg.dt.every((dt,i)=>dt>=result.tl.seg.dt[i]*staticRange.slowFactor-.001));
  assert.ok(result.sa.at(-1).wind>result.a.at(-1).wind);
});
test('Calibración máxima y margen conservador son factores separados',()=>{
  const t=track(10),r=R.predictScenarios(t.points,pace,{surfaces:surfaces(t),timeFactor:1.25});
  assert.ok(r.slow.moving/r.tl.moving>=1.15-1e-10);
  assert.equal(r.slow.seg.dt.length,r.tl.seg.dt.length);
});
test('Recortar, editar y restaurar mantiene los puntos fuera de tramo y nuevos cambios',()=>{
  const original={wps:[{d:1000,stop:4},{d:7500,stop:8}],fuel:{refills:[{d:3500},{d:8100,font:'Fuente'}],avoid:[8000],bottles:[{pick:{d:8200}},{pick:{d:2000}}]}};
  const crop=R.moveRangeSettings(original,0,500,4500);
  assert.equal(crop.wps.length,1);
  assert.equal(crop.fuel.bottles[0].pick,undefined);
  crop.wps[0].stop=6;
  crop.wps.push({d:2000,stop:3});
  const restored=R.moveRangeSettings(crop,500,0,10000);
  assert.deepEqual(restored.wps.map(w=>[w.d,w.stop]),[[1000,6],[2500,3],[7500,8]]);
  assert.deepEqual(restored.fuel.refills.map(w=>w.d),[3500,8100]);
  assert.deepEqual(restored.fuel.avoid,[8000]);
  assert.equal(restored.fuel.bottles[0].pick.d,8200);
});
test('Enlace: oficiales no se confunden con servicios, preserva paradas y rellenos',async()=>{
  const t=track(10);
  const plan={name:'Ruta prueba',pace,feeding:true,fuel:{officialOnly:true,drinkMode:'manual',refills:[{d:5000,font:'Fuente'}]},
    wps:[{d:2000,type:'oficial',name:'Oficial',stop:5,water:true},
      {d:4000,type:'oficial',name:'Bar',stop:17,poi:{id:'17',category:'service',kind:'cafe',lat:41,lon:0}},
      {d:7000,type:'agua',name:'Agua',stop:4,water:false}]};
  const back=await R.decodePlan(await R.encodePlan(plan,t.points,{max:5000}));
  assert.equal(back.fuel.officialOnly,true);
  assert.equal(back.fuel.drinkMode,'manual');
  assert.equal(back.feeding,true);
  assert.equal(back.wps[1].poi.category,'service');
  assert.equal(back.wps[1].poi.key,'service:17');
  assert.deepEqual(back.wps.map(w=>w.stop),[5,17,4]);
  assert.equal(back.wps.filter(w=>w.type==='oficial'&&!w.poi).reduce((a,w)=>a+w.stop,0),5);
  assert.ok(Math.abs(back.fuel.refills[0].d-5000)<2);
});
test('Reconocimiento de actividad en segmentos de 500 m con GPS cada 5 m',()=>{
  const sparse=track(10,500),dense=track(10,5);
  const tl=R.timeline(sparse.points,R.paceTimeline(pace,[],{surfaces:surfaces(sparse)}));
  const p=freezePlan({calibrationModel:4,routeId:'r',name:'Prueba',start,mode:'central',points:sparse.points,timeline:tl,baseline:tl,pace});
  const ride=dense.points.map(q=>({...q,t:start+Math.round(R.timeAt(sparse.points,tl.t,Math.min(q.d,sparse.distance)))}));
  const r=analyzeRide(p,ride);
  assert.ok(r.coverage>.99);
  assert.equal(r.offFrac,0);
  assert.equal(r.unknown,0);
  assert.ok(Math.abs(r.moving-r.reference)<2000);
  assert.ok(calibrationCandidate(r,p,{comparable:true}));
  assert.equal(calibrationCandidate(r,{...p,calibrationModel:2},{comparable:true}),null);
});
test('FIT simplificado incorpora quiebros temporales aunque el trazado sea recto',()=>{
  const t=track(5,100), points=t.points;
  const times=Float64Array.from(points.map((p,i)=>i<=25?i*4000:100000+(i-25)*16000));
  const tl={t:times,total:times.at(-1)};
  const out=fitPlanSchedule(points,tl,tl,'central',[0,points.length-1]);
  assert.ok(out.points.length>2);
  assert.ok(out.points.some(p=>p.d===points[25].d));
  for(let i=0;i<points.length;i++){
    const reconstructed=R.timeAt(out.points,Float64Array.from(out.tSec.map(s=>s*1000)),points[i].d);
    assert.ok(Math.abs(reconstructed-times[i])<=10000.001);
  }
});

test('Analytics limita al 10 % el efecto conjunto del ajuste global y el firme sin recortar el dato real',()=>{
  const key=R.timeCalibrationKey(pace);
  for(const [ratio,cap] of [[.65,.9],[1.6,1.1]]){
    const rows=[1,2,3].map(id=>({id:String(id),key,ratio,terrain:{pista:ratio}}));
    const fit=R.timeCalibration(rows,pace);
    assert.equal(fit.factor,cap);
    assert.ok(Math.abs(fit.factor*fit.terrain.pista-cap)<1e-9);
    assert.equal(fit.accuracy.bias,ratio-1);
    assert.equal(rows[0].ratio,ratio);
  }
});
