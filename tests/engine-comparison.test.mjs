import test from 'node:test';
import assert from 'node:assert/strict';
import {analyzeRide,freezePlan} from '../analytics.js';
import {readProjectBackup} from '../logic.js';

const start=Date.UTC(2026,11,26,10);
const points=Array.from({length:201},(_,i)=>({lat:0,lon:i*10/111195,d:i*10,es:250}));
const close=(v,n)=>assert.ok(Math.abs(v-n)<.001,v+' frente a '+n);
function model(ms,pause=false){
  const t=points.map((_,i)=>i*ms+(pause&&i>30?120000:0));
  if(pause)t.dw=[{d:300,j:30,ms:120000}];
  return {t,total:t.at(-1),seg:{w:points.slice(1).map((_,i)=>i<80?200:250)}};
}
function input(profile='mtb',kind='mtb-technical'){
  const motion=model(2200,true),astra=model(2000,true);
  return {routeId:'r',name:'Circuito',start,points,mode:'motion',timeline:motion,baseline:model(2050),
    pace:{profile,intent:'z2',ftp:300},contest:{kind,timelines:{
      astra,motion,mtb:model(2300),mtb2:model(2100),road:model(1800),precision:model(1950),
      slow:model(2800),central:model(2050)}}};
}
const ride=points.map((p,i)=>({...p,t:start+i*2000,w:i<=80?270:170}));
const restore=(plan,report)=>readProjectBackup(JSON.stringify({version:1,format:'tactikvelo-backup',
  plans:[plan],reports:[report],routes:[],strategies:[],calibration:[]}));

test('misma marcha fiable en un 60 % del plan, sin el hueco, la pausa ni los tiempos de parada previstos',()=>{
  const args=input(),plan=freezePlan(args);
  assert.deepEqual(plan.contest.rows.find(q=>q.key==='motion'),{key:'motion'});
  assert.equal(JSON.stringify(plan.contest).includes('lat'),false);
  args.contest.timelines.astra.t.fill(0);
  const partial=ride.flatMap((p,i)=>{
    if(i>80&&i<120||i>160)return [];
    if(i===50)return [p,...Array.from({length:20},(_,j)=>({...p,t:p.t+2000*(j+1),w:0}))];
    return [{...p,t:p.t+(i>50?40000:0),w:i>120?null:p.w}];
  });
  const r=analyzeRide(plan,partial),c=r.contest;
  close(r.coverage,.6);close(r.stopped,40000);
  close(c.distance,1200);close(c.realMs,240000);
  assert.deepEqual(c.rows.map(q=>q.key),['astra','mtb2','motion','mtb']);
  c.rows.forEach((q,i)=>{close(q.predictedMs,240000+i*12000);close(q.error,5*i);});
  close(c.powerMs,160000);close(c.watts,270);close(c.plannedWatts,200);
  assert.deepEqual(restore(plan,r).reports[0].contest,c);
});

test('la precisión GPS afecta al mismo intervalo en todos los motores y modalidades',()=>{
  for(const [profile,kind,keys] of [['road_aero','road',['motion','precision','road']],
    ['road_endurance','road',['motion','precision','road']],['gravel','gravel',['motion','precision']],
    ['mtb','mtb-track',['astra','motion','mtb','mtb2']]]){
    const plan=freezePlan(input(profile,kind));
    const data=ride.map((r,i)=>({...r,w:null,accuracy:i===80?100:4}));
    const {contest:c}=analyzeRide(plan,data);
    assert.deepEqual(c.rows.map(q=>q.key).sort(),keys);
    close(c.distance,1980);close(c.realMs,396000);
    close(c.rows.find(q=>q.key==='motion').predictedMs,435600);
    assert.equal(c.powerMs,0);assert.equal(c.watts,null);assert.equal(c.plannedWatts,null);
    assert.equal(analyzeRide(plan,ride.map(r=>({...r,accuracy:999}))).contest,undefined);
  }
});

test('una salida del trazado y vuelta al cruce no cuenta como tiempo ni potencia comparables',()=>{
  const plan=freezePlan(input());
  const extra=Array.from({length:24},(_,j)=>({...ride[100],lat:(12-Math.abs(11-j))*10/111195,w:600}));
  const data=[...ride.slice(0,101),...extra,...ride.slice(101)].map((q,i)=>({...q,t:start+2000*i}));
  const r=analyzeRide(plan,data);
  assert.equal(r.navigation.detourMs,48000);
  assert.deepEqual(r.contest,analyzeRide(plan,ride).contest);
});

test('los vatios aportan contexto, sin recalcular el tiempo ni rellenar huecos del sensor',()=>{
  const plan=freezePlan(input());
  const a=analyzeRide(plan,ride).contest;
  const b=analyzeRide(plan,ride.map(r=>({...r,w:0}))).contest;
  assert.deepEqual(a.rows,b.rows);
  close(a.plannedWatts,230);close(a.watts,210);close(b.watts,0);
  const records=ride.map((r,i)=>({...r,t:r.t+(i>=20?7000:0),w:i===20?2900:200}));
  const c=analyzeRide(plan,records).contest;
  close(c.powerMs,398000);close(c.watts,200);
});

test('la comparación conserva los tiempos por tramo aunque el total coincida',()=>{
  const args=input();
  args.contest.timelines.astra=model(2200);
  args.contest.timelines.astra.t=points.map((p,i)=>i<=100?i*2000:200000+(i-100)*2400);
  const plan=freezePlan(args);
  const partial=analyzeRide(plan,ride.slice(0,101)).contest;
  close(partial.rows.find(q=>q.key==='astra').predictedMs,200000);
  close(partial.rows.find(q=>q.key==='motion').predictedMs,220000);
  const full=analyzeRide(plan,ride).contest;
  close(full.rows.find(q=>q.key==='astra').predictedMs,440000);
});

test('las referencias anteriores o reconstruidas no generan resultados inventados',()=>{
  const args=input();
  const original=freezePlan({...args,contest:null});
  const old=analyzeRide(original,ride);
  assert.equal(old.contest,undefined);
  assert.equal(restore(original,old).plans[0].contest,undefined);
  assert.equal(freezePlan({...args,source:'reconstruido'}).contest,undefined);
  args.contest.timelines={motion:args.timeline,astra:model(2100)};
  args.contest.timelines.astra.t[20]=-10;
  assert.equal(freezePlan(args).contest,undefined);
});

test('restaurar rechaza motores incompatibles, duplicados y resultados incoherentes',()=>{
  const plan=freezePlan(input()),r=analyzeRide(plan,ride);
  for(const change of [
    (s,c)=>{s.rows[0].key='road';},
    (s,c)=>{s.rows[0].dt.pop();},
    (s,c)=>{s.rows[0].dt[0]=-1;},
    (s,c)=>{c.rows[1]=c.rows[0];},
    (s,c)=>{c.distance++;},
    (s,c)=>{c.rows[0].error++;},
    (s,c)=>{c.rows[0].predictedMs=0;},
    (s,c)=>{c.kind='mtb-mixed';},
    (s,c)=>{c.powerMs++;},
    (s,c)=>{c.watts=-3;}
  ]){
    const [p,q]=structuredClone([plan,r]);
    change(p.contest,q.contest);
    assert.throws(()=>restore(p,q),/motores/);
  }
});
