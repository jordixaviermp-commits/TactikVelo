import test from 'node:test';
import assert from 'node:assert/strict';
import {effortBlocks,effortDemand,effortTime,effortAt,delayEffort} from '../drink-effort.js';
import {drinkPlan,smartRefills,waterLegRequirements,bottleSpans} from '../logic.js';
import {weatherDemandProfile,climateStockRunOut,initialAutonomyMs} from '../water-comparison.js';

const min=60000,H=60*min;
// Un segmento por cada 5 min de marcha con esa potencia.
function clock(watts){
  const dt=watts.map(()=>5*min),t=[0];
  for(const ms of dt)t.push(t.at(-1)+ms);
  return {t,total:t.at(-1),seg:{dt,w:watts}};
}
const hours=(...ws)=>ws.flatMap(w=>Array(12).fill(w));
const climb=clock(hours(240,110,110)),flip=clock(hours(110,110,240)),even=clock(hours(150,150,150));
const near=(a,b,e=1)=>assert.ok(Math.abs(a-b)<=e,a+' / '+b);
const bottles=()=>[600,600].map(ml=>({ml,ml0:ml,hc:30,na:300}));

test('se reparte según el esfuerzo sin cambiar el total ni pasar de los límites',()=>{
  for(const tl of [climb,flip]){
    const b=effortBlocks(tl);
    near(effortDemand(b,600,0,tl.total),1800);
    assert.ok(b.every(x=>x.f>=.75-1e-9&&x.f<=1.3+1e-9));
    near(b.at(-1).to,tl.total);
  }
  const b=effortBlocks(climb);
  assert.ok(effortDemand(b,600,0,H)>700);
  assert.ok(effortDemand(effortBlocks(flip),600,0,H)<580);
  assert.equal(effortBlocks(even),null);
  near(effortTime(b,600,effortDemand(b,600,0,80*min)),80*min,10);
  assert.equal(effortTime(null,600,600),H);
});

test('sin potencia prevista o en salidas muy cortas el consumo es constante',()=>{
  assert.equal(effortBlocks({...climb,seg:{dt:climb.seg.dt}}),null);
  assert.equal(effortBlocks(clock([200,100])),null);
  assert.equal(effortBlocks(clock(hours(0,0))),null);
  assert.equal(effortAt(null,5),1);
});

test('una parada larga cuenta al ritmo medio',()=>{
  const tl=clock(hours(260,200,140)),t=tl.t.map((ms,i)=>ms+(i>12?H:0));
  const b=effortBlocks({...tl,t,total:t.at(-1)});
  near(effortDemand(b,600,0,t.at(-1)),2400);
  assert.ok(b.every(x=>Number.isFinite(x.f)));
});

test('con la subida al principio el primer bidón se acaba antes y se recarga antes',()=>{
  const total=climb.total,plan=effort=>drinkPlan(total,{mlh:600,bottles:bottles(),effort});
  const flat=plan(null),hard=plan(effortBlocks(climb)),late=plan(effortBlocks(flip));
  assert.equal(flat.runOut,2*H);
  assert.ok(hard.runOut<flat.runOut&&late.runOut>flat.runOut);
  assert.equal(hard.need,flat.need);
  near(hard.hcAt(total),flat.hcAt(total),.01);
  const spans=d=>bottleSpans(d,total).filter(s=>!s.dry);
  assert.equal(spans(hard).length,2);
  assert.ok(spans(hard)[0].ms1<spans(flat)[0].ms1);
  near(spans(hard)[0].used,600,.1);
  const spots=[60,75,90,100,110].map(m=>({ms:m*min,d:m*300,name:'F'+m}));
  const refill=effort=>smartRefills(total,{mlh:600,bottles:bottles(),spots,effort,allowVirtual:false}).refills[0].ms;
  assert.ok(refill(effortBlocks(climb))<refill(null));
});

test('los tramos entre paradas suman lo mismo que el total',()=>{
  const effort=effortBlocks(climb),drink=drinkPlan(climb.total,{mlh:600,bottles:bottles(),refills:[H],effort});
  const legs=waterLegRequirements(climb.total,600,[{ms:H,d:1}],drink,600,effort);
  near(legs.reduce((a,l)=>a+l.needMl,0),1800);
  assert.ok(legs[0].needMl>700);
  near(legs.reduce((a,l)=>a+l.missingMl,0),0);
});

test('las paradas para rellenar desplazan los tramos sin perder ninguno',()=>{
  const b=effortBlocks(climb),d=delayEffort(b,[20*min,70*min],5*min);
  near(d.at(-1).to,climb.total+10*min);
  d.slice(1).forEach((x,i)=>near(x.from,d[i].to,1e-6));
  near(effortDemand(d,600,0,d.at(-1).to),1900);
  assert.equal(delayEffort(b,[],5*min),b);
});

test('el calor decide el total y el esfuerzo lo reparte',()=>{
  const start=Date.UTC(2026,6,1,8),effort=effortBlocks(climb);
  const along=[0,1,2,3].map(h=>({eta:start+h*H,temp:18+h*5}));
  const base=weatherDemandProfile({total:climb.total,along,start}),own=weatherDemandProfile({total:climb.total,along,start,effort});
  near(own.need,base.need,.01);
  const options={mlh:600,bottles:bottles(),effort};
  assert.ok(climateStockRunOut(own,options)<climateStockRunOut(base,options));
  assert.ok(initialAutonomyMs(600,600,null,effort)<H);
});
