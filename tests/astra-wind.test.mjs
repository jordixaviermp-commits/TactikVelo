import test from 'node:test';
import assert from 'node:assert/strict';
import {astraStudy} from '../astra-engine.js';
import {airEnv,paceTimeline,routeEnvironment,timeline,weatherAlong} from '../logic.js';

const start=7200000;
const points=Array.from({length:201},(_,i)=>({d:i*20,lat:i*20/111195,lon:0,ele:200,es:200}));
const pace={profile:'mtb',terrain:'mtb',intent:'z2',ftp:260,rider:70,bike:12};
const surfaces=[{d0:0,d1:4000,cls:'pista'}],tl=timeline(points,paceTimeline(pace,[],{surfaces}));
const samples=[{d:0,heading:0}],woods=[{d0:0,d1:4000,wooded:true}];
const forecast=(time=[7200,10800],from=0,speed=24)=>({hourly:{time,
  wind_speed_10m:time.map(()=>speed),wind_direction_10m:time.map(()=>from),temperature_2m:time.map(()=>15)}});
function run(response,opts={}){
  const input={points,pace,tl,surfaces,samples,start,hasEle:true,response,forest:woods,...opts};
  const study=astraStudy(input);
  const rows=weatherAlong(input.samples,input.samples.map(()=>input.start),response);
  const panel=routeEnvironment(rows,surfaces,input.forest,4000,true,study.sheltered);
  return {study,panel};
}

test('Astra MTB respeta los límites y huecos horarios de la previsión sin cambiar los demás motores',()=>{
  const calm=run(null).study.timeline;
  for(const time of [[0,3600],[8300,11900],[0,10800]]){
    const response=forecast(time);
    const {study,panel}=run(response);
    assert.deepEqual(study.timeline,calm);
    assert.deepEqual(study.sheltered,[]);
    assert.equal(panel.windUsedM,0);
    assert.equal(panel.at(0).riderWind,null);
    // Los motores que conservan los extremos siguen recibiendo el viento.
    assert.ok(airEnv(samples,response,start)(0,0,0,200).wind>0);
  }
});

test('Astra MTB admite la hora exacta aun faltando la siguiente. Un milisegundo después ya no la prolonga',()=>{
  for(const time of [[3600,7200],[7200,14400]]){
    const response=forecast(time);
    const {study,panel}=run(response);
    assert.equal(study.timeline.wind,true);
    assert.deepEqual(study.sheltered,[{d0:0,d1:8,wooded:true}]);
    assert.equal(panel.windUsedM,8);
    assert.equal(run(response,{start:start+1}).study.timeline.wind,false);
  }
  const response=forecast([7200,10800]);
  response.hourly.wind_direction_10m[1]=null;
  assert.equal(run(response).panel.windUsedM,8);
  assert.equal(run(response,{start:start+1}).study.timeline.wind,false);
});

test('Astra MTB solo declara bosque aplicado si hay componente longitudinal y previsión actualizada',()=>{
  for(const [response,opts] of [[forecast(undefined,90),{}],[forecast(undefined,0,0),{}],[forecast(),{stale:true}]]){
    const {study,panel}=run(response,opts);
    assert.equal(study.timeline.wind,true);
    assert.deepEqual(study.timeline,run(response,{forest:[]}).study.timeline);
    assert.deepEqual(study.sheltered,[]);
    assert.equal(panel.woodedM,4000);
    assert.equal(panel.windUsedM,0);
    assert.equal(panel.at(0).sheltered,false);
  }
});

test('Una franja de bosque dentro de una celda cuenta exactamente sus metros y respeta los claros',()=>{
  const forest=[{d0:1,d1:3,wooded:true},{d0:3,d1:5,wooded:false},{d0:5,d1:7,wooded:true}];
  const response=forecast(),{study,panel}=run(response,{forest});
  assert.deepEqual(study.sheltered,[forest[0],forest[2]]);
  assert.equal(panel.windUsedM,4);
  assert.equal(panel.at(2).sheltered,true);
  assert.equal(panel.at(4).sheltered,false);
  assert.ok(study.timeline.moving<run(response,{forest:[]}).study.timeline.moving);
  assert.ok(study.timeline.moving>run(response,{forest:[{d0:0,d1:8,wooded:true}]}).study.timeline.moving);
});

test('Una parada puede dejar la segunda mitad fuera de vigencia',()=>{
  const {study,panel}=run(forecast(),{stops:[{d:2000,ms:3600000}]});
  assert.deepEqual(study.sheltered,[{d0:0,d1:2000,wooded:true}]);
  assert.equal(panel.windUsedM,2000);
});
