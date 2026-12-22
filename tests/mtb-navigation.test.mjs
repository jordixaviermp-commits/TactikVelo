import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTrack, matchRide, routePos } from '../logic.js';
import { analyzeRide, calibrationCandidate, freezePlan } from '../analytics.js';
import { mtbDeviations, mtbPositionOK } from '../mtb-navigation.js';

const start = Date.UTC(2026, 11, 22, 8);
const deg = 180 / Math.PI / 6371008.8;
const pt = (x,y=0) => ({lat:y*deg,lon:x*deg,ele:200});
const points = buildTrack(Array.from({length:361},(_,i)=>pt(i*25))).points;
const samples = rows => rows.map((p,i)=>({...p,t:start+i*5000,w:189}));
const outBack = (m,dx=0) => Array.from({length:24},(_,j)=>
  pt(4500+dx*(j+1)/24,m*(1-Math.abs(11-j)/12)));
const rideWith = extra => samples([...points.slice(0,181), ...extra, ...points.slice(181)]);

for (const metres of [120,240]) {
  test('ida y vuelta de dos minutos con separación máxima de '+metres+' m',()=>{
    const ride=rideWith(outBack(metres)), copy=structuredClone(ride);
    const matched=matchRide(points,ride);
    const r=mtbDeviations(points,ride,{matched});
    assert.deepEqual(r,mtbDeviations(points,ride));
    assert.deepEqual(ride,copy);
    assert.equal(r.events.length,1);
    const [e]=r.events;
    assert.equal(e.type,'detour');
    assert.ok(Math.abs(e.d-4500)<.01);
    assert.equal(e.start,start+900000);
    assert.equal(e.end,start+1020000);
    assert.equal(e.ms,120000);
    assert.equal(r.detourMs,120000);
    assert.equal(r.uncertainMs,0);
    assert.equal(r.workMs,120000);
    assert.equal(r.workKj,22.68);
    assert.equal(ride.at(-1).t-start-r.detourMs,1800000);
  });
}

test('tramos sin potencia, inmóviles y muestras parciales no crean trabajo',()=>{
  const ride=rideWith(outBack(120));
  for (const p of ride) p.w=null;
  assert.equal(mtbDeviations(points,ride).workKj,null);
  ride[181].w=200; ride[182].w=0; ride[183].w=500;
  const stationary=new Uint8Array(ride.length);
  stationary[183]=1;
  const r=mtbDeviations(points,ride,{stationary});
  assert.equal(r.workMs,10000);
  assert.equal(r.workKj,1);
  assert.equal(mtbDeviations(points,ride,{powerWindowMs:3000}).workKj,null);
});

test('parada en el trazado, ruido leve y dos cruces consecutivos',()=>{
  const pause=Array.from({length:50},(_,i)=>pt(4500,4*Math.sin(i)));
  assert.deepEqual(mtbDeviations(points,rideWith(pause)).events,[]);
  const r=mtbDeviations(points,rideWith([...outBack(120),...pause,...outBack(240)]));
  assert.equal(r.events.length,2);
  assert.ok(r.events[0].end<r.events[1].start);
  assert.equal(r.detourMs,240000);
  assert.equal(r.workKj,45.36);
});

test('saltos, mala precisión y registro incompleto se excluyen sin atribuirles desvíos',()=>{
  const poor=rideWith(outBack(120)); poor[188].accuracy=72;
  const gap=rideWith(outBack(120)); gap.splice(187,5);
  const gapOnly=rideWith([]); gapOnly.splice(100,50);
  const jump=rideWith([pt(4500,120)]);
  const drift=rideWith([...Array.from({length:12},(_,i)=>pt(4500,90+5*Math.sin(i))),pt(4500)]);
  const open=rideWith(outBack(120)).slice(0,193);
  const other=rideWith(outBack(120,120));
  for (const ride of [poor,gap,gapOnly,jump,drift,open,other]) {
    const r=mtbDeviations(points,ride);
    assert.equal(r.detourMs,0);
    assert.equal(r.workKj,null);
    assert.ok(r.uncertainMs>0);
    assert.ok(r.events.every((e,i)=>e.type==='uncertain' && e.ms===e.end-e.start && (!i||r.events[i-1].end<=e.start)));
  }
});

test('horquillas y bucles previstos se distinguen de retrocesos sobre la misma vía',()=>{
  const hairpin=[pt(0),pt(400),pt(400,30),pt(100,30),pt(0,30),pt(0)];
  const p=buildTrack(hairpin).points;
  const ride=p.map((q,i)=>({...q,t:start+i*25000}));
  assert.equal(mtbDeviations(p,ride).detourMs,0);
  const reverse=outBack(120).map(q=>pt(4500-q.lat/deg));
  const result=mtbDeviations(points,rideWith(reverse));
  assert.equal(result.detourMs,0);
  assert.ok(result.uncertainMs>0);
});

test('doble trazado con un ramal paralelo cercano no confirma un desvío',()=>{
  const p=buildTrack([...points,pt(9000,120),pt(0,120)]).points;
  const r=mtbDeviations(p,rideWith(outBack(120)));
  assert.equal(r.detourMs,0);
  assert.ok(r.uncertainMs>0);
});

test('el filtro móvil conserva tramo y sentido con señal fiable',()=>{
  function valid(x,y=0,extra={},prev=4500) {
    const {lat,lon}=pt(x,y);
    const pos=routePos(points,lat,lon,{prevD:prev,dtMs:5000,maxOff:100});
    return mtbPositionOK(points,{latitude:lat,longitude:lon,accuracy:6,speed:5,heading:90,...extra},pos,prev,5000);
  }
  assert.equal(valid(4525),true);
  assert.equal(valid(4525,5,{heading:270}),false);
  assert.equal(valid(4525,2,{heading:270,speed:0}),true);
  assert.equal(valid(4525,5,{accuracy:80}),false);
  assert.equal(valid(4525,45),false);
  assert.equal(valid(4525,120),false);
  assert.equal(valid(4425),false);
  assert.equal(valid(5250),false);
  assert.equal(valid(5250,0,{},null),true);
});


test('Analytics conserva el reloj, las paradas y los kJ sin contaminar la calibración MTB',()=>{
  const pace={profile:'mtb',terrain:'mtb',intent:'z2',ftp:305,rider:70,bike:12};
  const timeline={t:points.map((_,i)=>5000*i),total:1800000,seg:{w:points.slice(1).map(()=>189)}};
  const plan=freezePlan({routeId:'mtb',name:'MTB',start,mode:'central',points,timeline,
    baseline:timeline,pace,calibrationModel:4,head:0});
  const clean=analyzeRide(plan,rideWith([]));
  assert.equal(calibrationCandidate(clean,plan,{comparable:true}).ratio,1);
  for (const metres of [120,240]) {
    const ride=rideWith(outBack(metres));
    const r=analyzeRide(plan,ride);
    assert.equal(r.elapsed,1920000);
    assert.equal(r.unknown,0);
    assert.equal(r.stopped,0);
    assert.equal(r.moving,1800000);
    assert.equal(r.work.realKj,clean.work.realKj);
    assert.equal(r.navigation.workKj,22.68);
    assert.equal(r.navigation.detourMs,120000);
    assert.equal(r.elapsed,r.moving+r.stopped+r.navigation.detourMs+r.unknown);
    assert.equal(calibrationCandidate(r,plan,{comparable:true}),null);
    for (const profile of ['gravel','road_endurance']) {
      const other=analyzeRide({...plan,pace:{...pace,profile,terrain:profile==='gravel'?'gravel':'road'}},ride);
      assert.equal(other.navigation,undefined);
      assert.equal(other.elapsed,other.moving+other.stopped+other.unknown);
    }
  }
  const pause=Array.from({length:12},()=>pt(4500));
  const stopped=analyzeRide(plan,rideWith([...pause,...outBack(120)]));
  assert.equal(stopped.stopped,60000);
  assert.equal(stopped.navigation.detourMs,120000);
  assert.equal(stopped.moving,1800000);
});
