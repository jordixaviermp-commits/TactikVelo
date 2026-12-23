import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildTrack,predictScenarios,readProjectBackup} from '../logic.js';
import {groundCode,matchGround,motionStudy,motionSnapshot,powerAtGrade} from '../motion-engine.js';
import {motionComparison,motionLearning,validMotionSnapshot} from '../motion-learning.js';
import {learningNotice,parallelMotion} from '../motion-planner.js';
import {freezePlan} from '../analytics.js';
import {approvedMotion,motionState} from '../analytics-learning.js';

// Recorrido sintético hacia el norte: 3 km al 5 %, 3 llanos, 3 de bajada y 3 llanos.
const start=Date.UTC(2026,4,1,8),unit=180/Math.PI/6371008.8;
const height=d=>300+(d<3000?d*.05:d<6000?150:d<9000?150-(d-6000)*.05:0);
const track=buildTrack(Array.from({length:1201},(_,i)=>({lat:41+i*10*unit,lon:1,ele:height(i*10)})));
const {points}=track,end=points.at(-1).d;
const pace={profile:'mtb',terrain:'mtb',intent:'z2',ftp:250,rider:72,bike:12};
const all=cls=>[{d0:0,d1:end+1,cls}];
const study=(more={})=>motionStudy({points,pace,start,surfaces:all('pista'),...more});
const air=from=>({samples:[{d:0},{d:end}],response:[0,1].map(()=>({hourly:{time:Array.from({length:24},(_,i)=>start/1000+(i-2)*3600),
  wind_speed_10m:Array(24).fill(25),wind_direction_10m:Array(24).fill(from),temperature_2m:Array(24).fill(15)}}))});

test('la línea de tiempos cumple el formato del Planner y conserva las paradas exactas',()=>{
  const {timeline:tl}=study({stops:[{d:4000,ms:180000}]});
  assert.equal(tl.t[0],0);
  assert.equal(tl.t.length,points.length);
  assert.equal(tl.t.at(-1),tl.total);
  assert.ok(Math.abs(tl.total-tl.moving-180000)<1e-6);
  assert.ok(Math.abs(tl.seg.dt.reduce((a,b)=>a+b,0)-tl.moving)<1e-3);
  assert.ok(tl.t.every((v,i)=>!i||v>tl.t[i-1]));
  assert.equal(tl.t.dw[0].ms,180000);
  assert.equal(motionStudy({points:[],pace}),null);
});

test('el viento, el firme y las curvas mueven el tiempo en el sentido físico',()=>{
  const calm=study().timeline.moving,head=study(air(0)).timeline.moving,tail=study(air(180)).timeline.moving;
  assert.ok(head>calm&&calm>tail);
  const ground=k=>study({ground:[{d0:0,d1:end,k}]}).timeline.moving;
  assert.ok(ground('a')<ground('2')&&ground('2')<ground('4'));
  assert.ok(study({pace:{...pace,ftp:300}}).timeline.moving<calm);
});

test('los vatios propios no se superan y el objetivo automático crece en las rampas',()=>{
  const w={flat:200,climb:250,down:100};
  assert.equal(powerAtGrade(w,.12,{exact:true}),250);
  assert.ok(powerAtGrade(w,.12)>250);
  assert.equal(powerAtGrade(w,0),200);
});

test('el firme detallado sale de las etiquetas y no confunde un cruce con el camino',()=>{
  assert.equal(groundCode({highway:'track',tracktype:'grade4'}),'4');
  assert.equal(groundCode({highway:'path','mtb:scale':'2'}),'d');
  assert.equal(groundCode({highway:'track',surface:'asphalt'}),'a');
  const lat=d=>41+d*unit,geometry=[{lat:lat(-50),lon:1},{lat:lat(2050),lon:1}];
  const cross={tags:{highway:'primary',surface:'asphalt'},geometry:[{lat:lat(1000),lon:.999},{lat:lat(1000),lon:1.001}]};
  assert.deepEqual(matchGround(points,[{tags:{highway:'track',tracktype:'grade2'},geometry},cross],0,2000),[{d0:0,d1:2000,k:'2'}]);
});

test('lo que falta en el mapa no cuenta como identificado ni convierte en sendero una ruta que no sigue el mapa',()=>{
  const run=x=>study({surfaces:[],ground:[{d0:0,d1:end*x,k:'x'},{d0:end*x,d1:end,k:'2'}]});
  const some=run(.2),most=run(.8),unknown=study({surfaces:[],ground:[{d0:end*.8,d1:end,k:'2'}]});
  assert.ok(Math.abs(some.coverage-.8)<.01);
  assert.ok(some.timeline.moving>study({surfaces:[],ground:[{d0:end*.2,d1:end,k:'2'}]}).timeline.moving);
  assert.ok(Math.abs(most.coverage-.2)<.01);
  assert.equal(most.timeline.moving,unknown.timeline.moving);
  assert.equal(study({pace:{...pace,profile:'gravel'},surfaces:[],ground:[{d0:0,d1:end,k:'x'}]}).coverage,0);
});

test('el plan guardado y la copia conservan la previsión sin tocar el horario central',()=>{
  const {tl}=predictScenarios(points,pace,{surfaces:all('pista'),dwells:[]}),before=JSON.stringify(tl);
  const input={track,tl,pace,start,samples:[],response:null,surfaces:()=>all('pista'),ground:()=>null};
  const s=parallelMotion(input),motion=motionSnapshot(s);
  assert.equal(parallelMotion(input),s);
  assert.equal(JSON.stringify(tl),before);
  assert.ok(validMotionSnapshot(motion,end));
  const plan=freezePlan({routeId:'r',name:'Prueba',start,points,mode:'motion',pace,timeline:s.timeline,baseline:tl,motion,surfaces:all('pista')});
  const backup={format:'tactikvelo-backup',version:1,routes:[{id:'r',at:start,name:'Prueba',pts:points.map(p=>[p.lat,p.lon,p.es])}],
    strategies:[{id:'r',stage:'plan',start,pace,wps:[],exp:{engine:'motion',reference:'motion'}}],plans:[plan],reports:[],calibration:[]};
  assert.deepEqual(readProjectBackup(JSON.stringify(backup)).plans[0].motion,motion);
  const broken=structuredClone(backup);broken.plans[0].motion.sectors[0].rawMs=-1;
  assert.throws(()=>readProjectBackup(JSON.stringify(broken)));
});

test('aprende con prudencia, solo de la misma clase de bici y sin cambiar los vatios propios',()=>{
  const s=study(),{raw,track:cells}=s,plan={motion:motionSnapshot(s),points,pace};
  let clock=0;
  const intervals=Array.from({length:cells.n},(_,i)=>{
    const ms=(raw.T[i+1]-raw.T[i])*1080,t0=clock;clock+=ms;
    return {a:i*cells.ds,b:(i+1)*cells.ds,t0,t1:clock,ms,w:(raw.J[i+1]-raw.J[i])/(raw.T[i+1]-raw.T[i]),powerOK:true,uncertain:false};
  });
  const m=motionComparison(plan,intervals,[],()=>1000);
  assert.ok(m.rows.length>=2);
  const rides=[1,2,3,4,5,6].map(i=>({at:start+i*864e5,end:start+i*864e5+clock,m}));
  const learned=motionLearning(rides,pace);
  assert.ok(learned.time.flat>1.02&&learned.time.flat<1.08);
  assert.equal(learned.n,6);
  assert.equal(motionLearning(rides,{...pace,profile:'road_aero'}),null);
  assert.equal(motionLearning(rides,pace,{before:start}),null);
  assert.deepEqual(motionLearning(rides,{...pace,intent:'custom'}).effort,{flat:1,climb:1,down:1});
});

test('con vatios propios se aprieta solo lo justo para no caerse en una rampa dura',()=>{
  const ramp=g=>buildTrack(Array.from({length:261},(_,i)=>({lat:41+i*10*unit,lon:1,ele:300+Math.max(0,Math.min(600,i*10-1000))*g}))).points;
  const at=(g,ftp=250)=>{
    const s=motionStudy({points:ramp(g),pace:{...pace,ftp,intent:'custom',pFlat:150,pClimb:180,pDown:50},surfaces:all('pista')}),{T,J}=s.raw;
    return {w:(J[131]-J[130])/(T[131]-T[130]),kmh:36/(T[131]-T[130])};
  };
  assert.ok(at(.08).w<181);
  assert.ok(at(.2).w>181&&Math.abs(at(.2).kmh-5)<.1);
  assert.ok(at(.3).w<=300.5&&at(.3).kmh<5);
});

test('las salidas propias mueven la base un 10 % como mucho y avisan al llegar al tope',()=>{
  const ride=(i,k)=>({at:start-(i+1)*864e5,end:start-(i+1)*864e5+7.2e6,m:{version:1,profile:'mtb',intent:'z2',ftp:250,kg:84,routeMs:7.2e6,
    rows:['up','flat','down'].map(kind=>({kind,distance:9000,realMs:2.4e6*k,rawMs:2.4e6,predictedMs:2.4e6,baseMs:2.4e6,rawW:200,realW:200,elasticity:-.5}))}});
  const far=motionLearning(Array.from({length:12},(_,i)=>ride(i,1.3)),pace,{before:start,ms:7.2e6});
  assert.ok(far,'las salidas de prueba son válidas');
  assert.equal(far.time.up,1.1);
  assert.equal(far.capped,true);
  assert.match(learningNotice(far),/FTP.*peso/);
  const near=motionLearning(Array.from({length:12},(_,i)=>ride(i,1.04)),pace,{before:start,ms:7.2e6});
  assert.ok(near.time.up<1.1&&!near.capped);
  assert.equal(learningNotice(near),'');
});

test('solo enseñan las salidas que el ciclista incluye, una vez aunque tengan copias',()=>{
  const entry=(id,more={},r={})=>({r:{id,at:start,elapsed:10,motion:{rows:[]},...r},primary:{id},copy:false,...more});
  assert.equal(motionState(entry('a',{canSave:true})),'wait');
  assert.equal(motionState(entry('a',{saved:true})),'in');
  assert.equal(motionState(entry('a',{},{mtb:{approved:true}})),'in');
  assert.equal(motionState(entry('a',{saved:true},{notes:{activityGroup:'yes'}})),'out');
  assert.equal(motionState(entry('a',{saved:true},{motion:undefined})),'out');
  assert.equal(motionState(entry('b',{copy:true,canSave:true,primary:{id:'a'}})),'out');
  const list=[entry('a',{saved:true}),entry('b',{copy:true,primary:{id:'a'}},{mtb:{approved:true}}),entry('c',{canSave:true})];
  assert.equal(approvedMotion({entries:new Map(list.map(e=>[e.r.id,e]))}).length,1);
});

test('«Guardar referencia» no choca con el selector de color del mapa, que también usa data-mode',()=>{
  const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');
  assert.match(app,/data-act="analytics-save-mode" data-mode=/);
  assert.match(app,/closest\('#modes \[data-mode\]'\)/);
  assert.doesNotMatch(app,/closest\('\[data-mode\]'\)/);
});
