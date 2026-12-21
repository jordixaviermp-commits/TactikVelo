import test from 'node:test';
import assert from 'node:assert/strict';
import {analyzeRide,freezePlan,planPower} from '../analytics.js';

const start=Date.UTC(2026,0,1);
const close=(a,b)=>assert.ok(Math.abs(a-b)<.001,`${a} frente a ${b}`);

// 20 km, 200 metros por intervalo. El salto de potencia del km 10 permite
// comprobar la ponderación correcta al cortar una subida o perder el GPS.
function fixture({profile='mtb',climbs=[],pause=false,hasEle=true}={}){
  const points=Array.from({length:101},(_,i)=>({d:i*200,lat:41+i*.0018,lon:1,es:i<50?100+i*5:600-i*5}));
  const base=points.map((_,i)=>i*20000);
  const t=base.map((ms,i)=>ms+(pause&&i>50?120000:0));
  if(pause)t.dw=[{d:10000,ms:120000,j:50}];
  const timeline={t,total:t.at(-1),seg:{w:points.slice(1).map((_,i)=>i<50?250:140)}};
  const surfaces=[{cls:'pista',d0:0,d1:6100},{cls:'sendero',d0:6100,d1:10000},{cls:'carretera',d0:10000,d1:15000}];
  const plan=freezePlan({routeId:'parciales',name:'Ruta',start,mode:'central',points,timeline,baseline:{t:base},pace:{profile},climbs,surfaces,hasEle});
  const ride=points.map((p,i)=>({...p,t:start+i*22000,w:i<=50?233:156}));
  return {plan,ride};
}
function reconcile(r){
  const sum=key=>r.splits.reduce((s,q)=>s+q[key],0);
  for(const key of ['moving','reference','stopped','plannedStop','distance'])close(sum(key),r[key]);
  close(sum('plan'),r.reference+r.plannedStop);
  close(sum('real'),r.moving+r.stopped);
  close(r.graph.at(-1).real,sum('real'));
  close(r.graph.at(-1).plan,sum('plan'));
  close(r.graph.at(-1).total,sum('real')-sum('plan'));
  close(r.elapsed,sum('real')+r.unknown);
  for(const [i,s] of r.splits.entries()){
    if(i>0)assert.ok(r.splits[i-1].end<=s.start);
    close(s.distance,s.end-s.start);
    close(s.real,s.moving+s.stopped);
    close(s.plan,s.reference+s.plannedStop);
    for(const d of [s.start,s.end])assert.ok(r.graph.some(q=>!q.gap&&q.d===d));
  }
}

test('parciales de MTB, firme mayoritario, tipo de tramo y potencia ponderada',()=>{
  const {plan,ride}=fixture();
  const r=analyzeRide(plan,ride);
  assert.deepEqual(r.splits.map(q=>q.end),[5000,10000,15000,20000]);
  assert.deepEqual(r.splits.map(q=>q.cls),['pista','sendero','carretera','']);
  assert.deepEqual(r.splits.map(q=>q.type),['subida','subida','bajada','bajada']);
  assert.deepEqual(r.splits.map(q=>q.planWatts),[250,250,140,140]);
  assert.deepEqual(r.splits.map(q=>q.watts),[233,233,156,156]);
  assert.deepEqual(r.graph[0],{d:0,plan:0,real:0,moving:0,total:0});
  assert.equal(r.surfaceRows.find(q=>q.cls==='sendero').firstD,6100);
  reconcile(r);
});

test('la cima entre dos muestras corta el parcial, incluso con un plan de ritmo variable',()=>{
  const {plan,ride}=fixture({climbs:[{name:'Puerto',start:6980,end:10050}]});
  // En el km 10 cambia la velocidad prevista, entre muestras del GPS real.
  plan.moving=plan.moving.map((m,i)=>m+Math.max(0,i-50)*10000);
  ride.splice(50,1);
  const r=analyzeRide(plan,ride),c=r.sections[0],s=r.splits.find(q=>q.name==='Puerto');
  close(s.reference,3020*100+50*150);
  close(s.moving,3070*110);
  close(c.plan,s.reference);
  close(c.real,s.moving);
  close(s.planWatts,(3020*100*250+50*150*140)/(3020*100+50*150));
  close(c.planWatts,s.planWatts);
  reconcile(r);
});

test('la pausa en la cima se asigna una vez y el gráfico conserva llegada y salida',()=>{
  const {plan,ride}=fixture({pause:true,climbs:[{name:'Puerto',start:6000,end:10000}]});
  const pause=Array.from({length:120},(_,i)=>({...ride[50],w:0,t:ride[50].t+(i+1)*1000}));
  for(const p of ride.slice(51))p.t+=120000;
  ride.splice(51,0,...pause);
  const r=analyzeRide(plan,ride);
  const after=r.splits.find(q=>q.start===10000),before=r.splits.find(q=>q.end===10000);
  assert.equal(before.stopped,0);
  assert.equal(before.plannedStop,0);
  assert.equal(after.stopped,120000);
  assert.equal(after.plannedStop,120000);
  assert.equal(after.watts,156);
  const stops=r.graph.filter(q=>q.d===10000);
  assert.equal(stops.length,2);
  assert.equal(stops[1].total,stops[0].total);
  assert.equal(stops[1].real-stops[0].real,120000);
  reconcile(r);
});

test('hueco en una subida parcial: excluir el plan y los vatios sin correspondencia',()=>{
  const {plan,ride}=fixture({pause:true,climbs:[{name:'Puerto',start:0,end:20000}]});
  const sample=ride.filter((q,i)=>i>=10&&(i<=40||i>=55)&&i<=75);
  const r=analyzeRide(plan,sample);
  assert.deepEqual(r.ranges,[{a:2000,b:8000},{a:11000,b:15000}]);
  assert.equal(r.unknown,15*22000);
  assert.equal(r.plannedStop,0);
  assert.equal(r.stopRows[0].covered,false);
  const c=r.sections[0];
  assert.equal(c.firstD,2000);assert.equal(c.lastD,15000);
  assert.equal(c.distance,10000);
  close(c.planWatts,(250*6+140*4)/10);
  close(c.watts,(233*6+156*4)/10);
  assert.notEqual(c.planWatts,planPower(plan,0,20000));
  const gap=r.graph.findIndex(q=>q.gap);
  assert.equal(r.graph[gap-1].d,8000);assert.equal(r.graph[gap+1].d,11000);
  reconcile(r);
});

test('una pausa aislada entre cortes y una inmovilidad breve no pierden segundos',()=>{
  const {plan,ride}=fixture();
  const parked=Array.from({length:7},(_,i)=>({...ride[50],w:0,t:ride[50].t+120000+i*5000}));
  const next=ride.slice(51).map(p=>({...p,t:p.t+240000}));
  const short=[{...next[0],t:next[0].t+1000}];
  const r=analyzeRide(plan,[...ride.slice(0,51),...parked,next[0],...short,...next.slice(1)]);
  assert.equal(r.stopped,30000);
  assert.equal(r.splits.find(q=>q.start===q.end).stopped,30000);
  assert.equal(r.graph.filter(q=>q.gap).length,2);
  reconcile(r);
});

test('sin elevación ni vatios medidos no se inventan los datos. La sesión FIT es opcional',()=>{
  const {plan,ride}=fixture({profile:'road_aero',hasEle:false});
  for(const q of ride)q.w=null;
  plan.watts=[];
  ride.session={cadence:84};
  const r=analyzeRide(plan,ride);
  assert.ok(r.splits.every(q=>q.type==='tramo'&&q.watts===null&&q.planWatts===null));
  assert.deepEqual(r.session,ride.session);
  delete ride.session;
  const again=analyzeRide(plan,ride);
  assert.ok(!('session' in again));
  assert.equal(again.id,r.id);
  reconcile(r);
});

test('la reducción del gráfico conserva una pausa de tres horas sin guardar cada segundo',()=>{
  const {plan,ride}=fixture({pause:true});
  for(let i=1;i<=10800;i++)ride.push({...ride[100],t:ride[100].t+i*1000,w:0});
  const r=analyzeRide(plan,ride);
  assert.ok(r.graph.length<=401);
  assert.equal(r.stopped,10800000);
  assert.equal(r.splits.at(-1).stopped,10800000);
  reconcile(r);
});

test('repeticiones de posición a baja velocidad no eliminan la curva ni fabrican pausas',()=>{
  const {plan}=fixture();
  const ride=Array.from({length:20001},(_,i)=>{
    const d=Math.floor(i/2)*2;
    return {lat:41+d*.0018/200,lon:1,t:start+i*1000};
  });
  const r=analyzeRide(plan,ride);
  assert.equal(r.stopped,0);
  assert.ok(r.graph.length<=401&&r.graph.length>100);
  assert.equal(r.graph.some(q=>q.gap),false);
  assert.equal(r.unknown,0);
  reconcile(r);
});
