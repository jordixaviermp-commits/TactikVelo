import test from 'node:test';
import assert from 'node:assert/strict';
import {buildTrack,parseRideFIT,readProjectBackup,timeline} from '../logic.js';
import {analyzeRide,calibrationReview,freezePlan} from '../analytics.js';
import {canAddDynamics} from '../analytics-store.js';

function fit({little=true,type=0x88,size=4}={}){
  const fields=[[253,4,0x86],[0,4,0x85],[1,4,0x85],[114,size,type],[115,4,0x88]];
  const def=[0x40,0,+!little,...(little?[20,0]:[0,20]),fields.length,...fields.flat()];
  const data=[...def];
  for(const [i,[grit,flow]] of [[0,2.25],[3.5,0],[NaN,-1],[-1,Infinity]].entries()){
    const bytes=new Uint8Array(17+size),v=new DataView(bytes.buffer);
    v.setUint32(1,100+i,little);
    if(size===4)v.setFloat32(13,grit,little);
    v.setFloat32(13+size,flow,little);
    data.push(...bytes);
  }
  const bytes=new Uint8Array(14+data.length+2);
  bytes.set([14,0x20,0,0,0,0,0,0,46,70,73,84]);
  new DataView(bytes.buffer).setUint32(4,data.length,true);
  bytes.set(data,14);
  return bytes;
}

test('FIT record 114/115 acepta float32 en ambos órdenes y conserva el cero sin arrastrar lecturas',()=>{
  for(const little of [true,false]){
    const rows=parseRideFIT(fit({little}));
    assert.deepEqual(rows.map(({grit,flow})=>[grit,flow]),[[0,2.25],[3.5,0],[undefined,undefined],[undefined,undefined]]);
    assert.ok(!('flow' in rows[2])&&!('grit' in rows[3]));
  }
  for(const bad of [{type:0x86},{size:2}]){
    const rows=parseRideFIT(fit(bad));
    assert.ok(rows.every(q=>!('grit' in q)));
    assert.equal(rows[0].flow,2.25);
  }
});

const start=Date.UTC(2026,0,1),deg=180/Math.PI/6371008.8;
const point=(x,y=0)=>({lat:y*deg,lon:x*deg,ele:250});
const {points,distance}=buildTrack(Array.from({length:301},(_,i)=>point(i*10)));
const tl=timeline(points,{mode:'speed',flatKmh:36});
const plan=freezePlan({timeline:tl,baseline:tl,name:'Sintética',start,points,mode:'central',calibrationModel:4,
  pace:{profile:'mtb',ftp:270,intent:'z2',rider:75,bike:11},surfaces:[{d0:0,d1:distance,cls:'pista'}],
  climbs:[{name:'Subida',start:(points[45].d+points[46].d)/2,end:points[72].d}]});
const timed=rows=>rows.map((p,i)=>({...p,t:start+i*1000,w:180}));
const plain=timed(points);
const samples=plain.map(p=>({...p,grit:3,flow:1.75}));
const backup=(r,p=plan)=>JSON.stringify({format:'tactikvelo-backup',version:1,routes:[],strategies:[],plans:[p],reports:[r],calibration:[]});

test('las medias ponderan por tiempo, dividen una muestra entre dos parciales y admiten sensores independientes',()=>{
  const data=plain.slice(0,200).map((p,i)=>({...p,t:p.t+(i>=46?1000:0)}));
  data[0].grit=100; // sin intervalo previo
  data[45].grit=0;
  data[46].grit=9;
  data[75].flow=0;
  const r=analyzeRide(plan,data);
  assert.ok(r.coverage<.7);
  assert.deepEqual(r.dynamics,{grit:6,gritMs:3000,flow:0,flowMs:1000});
  const [a,b,c]=r.splits;
  assert.ok(Math.abs(a.dynamics.gritMs-2000)<.01&&Math.abs(a.dynamics.grit-4.5)<.001);
  assert.ok(Math.abs(b.dynamics.gritMs-1000)<.01&&b.dynamics.grit===9);
  assert.equal(a.dynamics.flow,null);
  assert.equal(b.dynamics.flowMs,0);
  assert.deepEqual(c.dynamics,{grit:null,gritMs:0,flow:0,flowMs:1000});
  assert.equal(r.splits.at(-1).dynamics,undefined);
  assert.deepEqual(readProjectBackup(backup(r)).reports[0].dynamics,r.dynamics);
});

test('se excluyen pausas, desvíos, GPS dudoso y huecos sin extrapolar una lectura al corte',()=>{
  const pause=Array.from({length:32},()=>point(500));
  const off=Array.from({length:24},(_,j)=>point(1400,120*(1-Math.abs(11-j)/12)));
  const data=timed([...points.slice(0,51),...pause,...points.slice(51,141),...off,...points.slice(141)])
    .map((p,i)=>({...p,grit:2,flow:1,t:p.t+(i>=265?15000:0)+(i>=288?90000:0)}));
  data[216].accuracy=90;
  for(const i of [60,182,216,265,288])Object.assign(data[i],{grit:99,flow:99});
  const r=analyzeRide(plan,data);
  assert.ok(r.stopped>=30000&&r.unknown>=90000&&r.navigation.detourMs>0&&r.navigation.uncertainMs>0);
  assert.equal(r.dynamics.grit,2);
  assert.equal(r.dynamics.flow,1);
  assert.ok(r.dynamics.flowMs<r.moving-15000);
});

test('sin MTB o sin señales válidas no aparece el campo, y medirlas no cambia identidad, datos ni aprendizaje',()=>{
  const old=analyzeRide(plan,plain),r=analyzeRide(plan,samples);
  const gravel=analyzeRide({...plan,pace:{...plan.pace,profile:'gravel'}},samples);
  const bad=analyzeRide(plan,plain.map(p=>({...p,grit:-1,flow:NaN})));
  for(const x of [old,gravel,bad])assert.ok(!('dynamics' in x)&&x.splits.every(s=>!('dynamics' in s)));
  const sample=x=>{
    const {at,...saved}=calibrationReview(x,plan,{comparable:true}).sample;
    return saved;
  };
  assert.deepEqual(sample(old),sample(r));
  const {dynamics,splits,...base}=r;
  assert.deepEqual({...base,createdAt:old.createdAt,splits:splits.map(({dynamics,...s})=>s)},old);
  assert.ok(canAddDynamics(old,r));
  assert.equal(canAddDynamics(r,r),false);
  assert.equal(canAddDynamics({...old,planId:'otro'},r),false);
  assert.equal(canAddDynamics({...old,id:'otro'},r),false);
  const changed=structuredClone(old);
  changed.splits[0].end-=1;
  assert.equal(canAddDynamics(changed,r),false);
});

test('restaurar rechaza medias incoherentes, tiempos imposibles o trazas añadidas al agregado',()=>{
  const r=analyzeRide(plan,samples);
  for(const edit of [
    x=>x.dynamics.grit=-1,
    x=>x.dynamics.flow='1.75',
    x=>x.dynamics.gritMs=x.moving+100,
    x=>x.dynamics.flowMs=0,
    x=>x.dynamics.samples=[1,2],
    x=>x.splits[0].dynamics.grit+=1,
    x=>delete x.dynamics
  ]){
    const copy=structuredClone(r);
    edit(copy);
    assert.throws(()=>readProjectBackup(backup(copy)),/Dinámica MTB/);
  }
  assert.throws(()=>readProjectBackup(backup(r,{...plan,pace:{...plan.pace,profile:'gravel'}})),/Dinámica MTB/);
});
