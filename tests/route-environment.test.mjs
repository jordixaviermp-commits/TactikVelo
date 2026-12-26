import test from 'node:test';
import assert from 'node:assert/strict';
import {airEnv,forestInRange,mergeForest,routeEnvironment,WIND_AT_RIDER,FOREST_WIND} from '../logic.js';

const woods=(d0,d1,wooded=true)=>({d0,d1,wooded});
const surfaces=[{d0:0,d1:455,cls:'carretera'},{d0:455,d1:495,cls:'sendero'},{d0:495,d1:1000,cls:'pista'}];
const weather=[{d:0,soil:.33,rain6h:1.2,wind:20,windFrom:0},{d:1000,soil:.19,rain6h:0,wind:0,windFrom:190}];

test('La humedad conserva incluso un sendero corto entre muestras. La carretera y las zonas sin mapa se distinguen',()=>{
  const e=routeEnvironment(weather,surfaces,[woods(0,460,false),woods(470,600)],1000);
  assert.equal(e.totalM,1000);
  assert.equal(e.offroadM,545);
  assert.equal(e.soilM,545);
  assert.equal(e.mappedM,590);
  assert.equal(e.woodedM,130);
  assert.equal(e.windUsedM,30);
  assert.equal(e.at(454).soil,null);
  assert.equal(e.at(454).wooded,false);
  assert.equal(e.at(460).wooded,null);
  assert.equal(e.at(470).wooded,true);
  assert.equal(e.at(470).riderWind,20*WIND_AT_RIDER*FOREST_WIND);
  assert.equal(e.wettest.ground,'sendero');
  assert.equal(e.wettest.possibleMud,true);
  assert.equal(e.at(999).soil,.19);
  assert.equal(e.at(1000).riderWind,0);
  assert.equal(weather[0].wind,20);
});
test('Una muestra fuera del horizonte no rellena huecos de viento ni de suelo y el mapa parcial conserva lo conocido',()=>{
  const e=routeEnvironment([weather[0],{...weather[1],outsideForecast:true}],surfaces,[woods(450,900)],1000);
  assert.equal(e.soilM,45);
  assert.equal(e.at(510).soil,null);
  assert.equal(e.at(510).riderWind,null);
  assert.equal(e.at(510).wooded,true);
  assert.equal(routeEnvironment([],[],[],100).wettest,null);
  const old=[woods(0,300),woods(300,600,false),woods(900,1000)];
  const all=mergeForest(old,[woods(250,320,false),woods(590,655)]);
  assert.deepEqual(all,[woods(0,250),woods(250,590,false),woods(590,655),woods(900,1000)]);
  assert.deepEqual(forestInRange(all,210,405),[woods(0,40),woods(40,380,false),woods(380,405)]);
  assert.equal(old[0].d1,300);
});
test('El mismo instante y rumbo se recalculan al cruzar el bosque, tanto de cara como a favor',()=>{
  const response={hourly:{time:[0,3600],temperature_2m:[15,15],wind_direction_10m:[0,0],wind_speed_10m:[36,36]}};
  const normal=airEnv([{d:0}],response,0),local=airEnv([{d:0}],response,0,[woods(10,30)]);
  for(const heading of [0,180]){
    const query=(f,d)=>f(d,300000,heading,100);
    const base=query(normal,0);
    assert.ok(Math.abs(base.wind)>0);
    assert.deepEqual(query(local,0),base);
    assert.deepEqual(query(local,10),{...base,wind:base.wind*FOREST_WIND});
    assert.deepEqual(query(local,30),base);
  }
});
