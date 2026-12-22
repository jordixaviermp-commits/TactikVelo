import test from 'node:test';
import assert from 'node:assert/strict';
import {surfaceQuery} from '../logic.js';
import {mtbJunctions,mtbArrival} from '../mtb-route.js';
import {stopScenario} from '../analytics.js';
import {rideComparison} from '../analytics-report.js';

const xy=(x,y=0)=>({lat:y/111320,lon:x/111320});
const points=Array.from({length:41},(_,i)=>({...xy(i*100),d:i*100,es:0}));
const way=(nodes,geometry,tags={})=>({nodes,geometry,tags:{highway:'track',...tags}});
const road=way([1,2,3],points.slice(0,3));
const fork=way([2,4],[xy(100),xy(100,80)]);

test('solo MTB solicita los nodos a OSM y solo cuenta bifurcaciones conectadas en el recorrido',()=>{
  assert.match(surfaceQuery(points,0,200),/out tags geom;/);
  assert.match(surfaceQuery(points,0,200,true),/out body geom;/);
  const hits=mtbJunctions(points,[road,fork,fork],0,200);
  assert.equal(hits.length,1);
  assert.ok(Math.abs(hits[0]-100)<=12);
  for (const other of [
    {...fork,nodes:[7,4]},
    {...fork,tags:{highway:'path',bicycle:'no'}},
    {...fork,tags:{highway:'path',access:'private'}},
    {...fork,geometry:[]}
  ])assert.deepEqual(mtbJunctions(points,[road,other]),[]);
  assert.deepEqual(mtbJunctions(points,[road,fork],120,200),[]);
  assert.deepEqual(mtbJunctions(points,[road]),[]);
  const parallel=points.map(p=>({...p,lat:50/111320}));
  assert.deepEqual(mtbJunctions(parallel,[road,fork]),[]);
});

const time=(d=2500,ms=60000)=>Object.assign(points.map(p=>p.d*200+(p.d>d?ms:0)),
  {dw:[{d,ms,j:Math.floor(d/100)}]});
const sectors=['pista','ratonero','pista','ratonero'].map((kind,i)=>({
  a:i*1000,b:(i+1)*1000,kind,level:'media',uncertaintyMs:20000
}));
const obs=Array.from({length:11},(_,i)=>({t:i*25000,d:i*100}));
test('ETA MTB adapta solo la pista futura y mantiene la pausa sin multiplicarla',()=>{
  const t=time(),copy=structuredClone(t);
  const now=250000,eta=now+660000+50000;
  assert.deepEqual(mtbArrival(points,t,sectors,1000,now,obs),{eta,lower:eta-60000,upper:eta+60000,adapted:true});
  assert.deepEqual(t,copy);
  assert.equal(mtbArrival(points,t,sectors,4000,950000,[]).eta,950000);
});

test('la ETA no extrapola cortes, posiciones antiguas, tramos inciertos ni paradas',()=>{
  assert.equal(mtbArrival(points,time(),sectors,1000,290000,obs,250000),null);
  for (const data of [obs.slice(1),[obs[0],obs.at(-1)],obs.map(q=>({...q,d:0})),[]]){
    const f=mtbArrival(points,time(),sectors,1000,250000,data);
    assert.equal(f.adapted,false);
    assert.equal(f.eta,910000);
  }
  assert.equal(mtbArrival(points,time(),sectors,1000,320000,obs).adapted,false);
  assert.equal(mtbArrival(points,time(),sectors.map(q=>({...q,level:'baja'})),1000,250000,obs).adapted,false);
  assert.equal(mtbArrival(points,time(550),sectors,1000,250000,obs).adapted,false);
});
test('descuenta la pausa observada también entre vértices, con deriva GPS o más de 10 min',()=>{
  const now=900000,t=time(2505,1200000);
  const stationary=Array.from({length:91},(_,i)=>({d:i%2?2504:2500,t:i*10000}));
  for(const d of [2500,2505,2510]){
    assert.equal(mtbArrival(points,t,sectors,d,now,stationary).eta,now+300000+1495*200);
  }
  assert.equal(mtbArrival(points,time(),sectors,2500,now,stationary).eta,now+300000);
  assert.equal(mtbArrival(points,t,sectors,2500,now,[stationary[0],stationary.at(-1)]).eta,now+1500000);
});

test('al simular paradas y comparar actividades, el tiempo total incluye los desvíos una vez',()=>{
  const x={at:1,stopped:30000,moving:1800000,plannedStop:60000,reference:1800000,work:{realKj:340}};
  const y={...x,navigation:{detourMs:120000}};
  assert.deepEqual(stopScenario(y),{recorded:1950000,simulated:1980000,difference:120000});
  assert.match(rideComparison(y,x),/[+]02:00/);
});
