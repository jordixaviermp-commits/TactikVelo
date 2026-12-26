import test from 'node:test';
import assert from 'node:assert/strict';
import {rideLoad} from '../logic.js';
import {workCurve} from '../work-plan.js';
import {energyFactor} from '../motion-learning.js';

const pace={profile:'mtb',intent:'z2',ftp:300,rider:70,bike:12};
const row={kind:'up',distance:5000,realMs:1000000,rawMs:1000000,predictedMs:1000000,baseMs:1000000,rawW:200,realW:220,elasticity:-.8};
const ride=(at,more={},r={})=>({at,end:at+1,m:{version:1,profile:'mtb',intent:'z2',ftp:300,kg:82,routeMs:3600000,rows:[{...row,...r}],...more}});

test('el factor sale de tus salidas con potencia y es prudente',()=>{
  const three=[ride(1),ride(10),ride(20)];
  assert.ok(Math.abs(energyFactor(three,pace)-1.1)<1e-9);
  assert.equal(energyFactor(three.slice(1),pace),1);
  assert.equal(energyFactor(three,{...pace,intent:'custom'}),1);
  assert.equal(energyFactor(three,{...pace,intent:'race'}),1);
  assert.equal(energyFactor(three.map(x=>ride(x.at,{},{realW:null})),pace),1);
  assert.equal(energyFactor(three.map(x=>ride(x.at,{},{realW:400})),pace),1.1);
  assert.equal(energyFactor(three.map(x=>ride(x.at,{},{realW:100})),pace),.9);
  assert.equal(energyFactor(three,pace,{before:15}),1);
  assert.equal(energyFactor(three.map(x=>ride(x.at,{profile:'road_aero'})),{...pace,profile:'road_aero'}),1);
});

test('el ajuste del gasto comparte el 10 % con el esfuerzo y el tiempo del mismo motor',()=>{
  for(const realW of [100,210,400]){
    const rides=[1,10,20].map(at=>ride(at,{},{realW}));
    for(const workRatio of [.9,.95,1,1.05,1.1]){
      const factor=energyFactor(rides,pace,{workRatio});
      assert.ok(factor>=.9&&factor<=1.1);
      assert.ok(factor*workRatio>=.9-1e-10&&factor*workRatio<=1.1+1e-10);
      if(realW===400&&workRatio===1.1||realW===100&&workRatio===.9)assert.equal(factor,1);
    }
    assert.equal(rides[0].m.rows[0].realW,realW);
  }
});

test('el límite nuevo no reescribe los kJ de referencias antiguas',()=>{
  const seg={dt:Float64Array.of(600000),w:Float32Array.of(200)};
  for(const energy of [.85,1.2]){
    assert.ok(Math.abs(rideLoad({...seg,energy},300).kJ-120*energy)<1e-9);
    assert.ok(Math.abs(workCurve([{d:0},{d:1000}],{seg:{...seg,energy}}).total-120*energy)<1e-9);
  }
});

test('solo mueve los kJ, no los vatios ni el tiempo',()=>{
  const seg={dt:Float64Array.of(600000,600000),w:Float32Array.of(200,200)},more={...seg,energy:1.1};
  const a=rideLoad(seg,300),b=rideLoad(more,300);
  assert.ok(Math.abs(b.kJ-a.kJ*1.1)<1e-9);
  assert.deepEqual([b.avgW,b.np,b.movingMs,b.energy],[a.avgW,a.np,a.movingMs,1.1]);
  const points=[{d:0},{d:1000},{d:2000}];
  assert.ok(Math.abs(workCurve(points,{seg:more}).total-workCurve(points,{seg}).total*1.1)<1e-9);
});
