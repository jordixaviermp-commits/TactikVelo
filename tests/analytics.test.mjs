import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../logic.js';
import {freezePlan,analyzeRide,calibrationCandidate,clock,delta,stopScenario} from '../analytics.js';
import {buildCourseFit,fitPlanSchedule} from '../fit.js';
const start=Date.UTC(2026,0,1);
function fixture(){
  const raw=Array.from({length:501},(_,i)=>({lat:41+i*.00018,lon:1,ele:200+i/5}));
  const track=R.buildTrack(raw),points=track.points,mid=points[250].d;
  const pace={profile:'mtb',intent:'z2',ftp:250,rider:72,bike:8},base=R.timeline(points,{mode:'speed',flatKmh:20}),tl=R.timeline(points,{mode:'speed',flatKmh:20,dwells:[{d:mid,min:2}]});
  const args={calibrationModel:4,routeId:'r',name:'MTB',start,mode:'central',points,timeline:tl,baseline:base,pace,surfaces:[{d0:0,d1:mid,cls:'pista'},{d0:mid,d1:track.distance,cls:'sendero'}],stops:[{d:mid,name:'Fuente'}],climbs:[{name:'Subida',start:mid,end:track.distance}]};
  const plan=freezePlan(args);
  function ride({ratio=1,stop=180,limit=points.length,gap=false}={}){
    const rows=[];
    for(let i=0;i<limit;i++){
      const p=points[i],t=start+Math.round(base.t[i]*ratio)+(i>250?stop*1000:0);
      if(gap&&i>100&&i<180)continue;
      rows.push({...p,t,w:150});
      if(i===250&&stop)for(let k=1;k<=stop/5;k++)rows.push({...p,t:t+k*5000,w:0});
    }
    return rows;
  }
  return {args,plan,ride,base,tl,points};
}
test('congela plan incluso tras editar el ritmo; versiones distintas y deduplicación',()=>{
  const {args,plan,points,tl}=fixture();
  assert.equal(freezePlan(args).id,plan.id);
  assert.equal(plan.stops[0].ms,120000);
  assert.ok(Math.abs(plan.moving.at(-1)+120000-tl.total)<1);
  args.pace.ftp=300;points[0].lat+=.003;
  assert.equal(plan.pace.ftp,250);assert.notEqual(plan.points[0].lat,points[0].lat);
  assert.notEqual(freezePlan(args).id,plan.id);
});
test('desglose movimiento y pausa y simulación de paradas en el mismo tramo',()=>{
  const {plan,ride}=fixture(),r=analyzeRide(plan,ride({ratio:.95}));
  assert.ok(r.coverage>.98);
  assert.ok(Math.abs(r.stopped-180000)<10000,JSON.stringify(r.stopRows));
  assert.ok(Math.abs(r.plannedStop-120000)<1);
  assert.equal(r.unknown,0);
  assert.ok(Math.abs(r.elapsed-r.moving-r.stopped-r.unknown)<1);
  assert.ok(r.moving-r.reference<0);
  assert.equal(r.stopRows[0].name,'Fuente');
  assert.ok(r.stopRows[0].actual>165000);
  assert.ok(r.surfaceRows.every(s=>s.real>0));
  assert.ok(Math.abs(r.surfaceRows.reduce((n,s)=>n+s.distance,0)-r.distance)<1);
  assert.ok(calibrationCandidate(r,plan,{comparable:true}));
  assert.equal(calibrationCandidate(r,plan,{comparable:true,group:true}),null);
  assert.equal(calibrationCandidate(r,{...plan,source:'reconstruido'},{comparable:true}),null);
  assert.equal(analyzeRide(plan,ride({ratio:.95}),{name:'renombrada'}).id,r.id);
});
test('recorrido parcial y huecos: no calibran ni se atribuye tiempo sin señal a una pausa',()=>{
  const {plan,ride}=fixture();
  const r=analyzeRide(plan,ride({gap:true,limit:350,stop:0}));
  assert.ok(r.coverage<.7&&r.coverage>.35,`${r.coverage}`);
  assert.ok(r.unknown>0);
  assert.ok(r.graph.some(q=>q.gap));
  assert.equal(r.stopped,0);
  assert.equal(calibrationCandidate(r,plan,{comparable:true}),null);
  assert.ok(Math.abs(r.elapsed-r.moving-r.stopped-r.unknown)<1);
});
test('pausa automática larga sin muestras queda sin clasificar',()=>{
  const {plan,ride}=fixture(),r=analyzeRide(plan,ride({stop:0}).map((p,i)=>({...p,t:p.t+(i>250?900000:0)})));
  assert.ok(r.unknown>900000);
  assert.equal(r.stopped,0);
  assert.equal(calibrationCandidate(r,plan,{comparable:true}),null);
});
test('archivo FIT de trayecto y GPX exportado no cuentan como actividad',()=>{
  const {points,tl}=fixture(),fit=buildCourseFit({name:'Curso',...fitPlanSchedule(points,tl,tl,'central')});
  assert.throws(()=>R.parseRideFIT(fit),/trayecto.+actividad grabada/);
  assert.throws(()=>R.parseRideGPX(R.toGPX('Curso',points,[],{startMs:start,t:tl.t})),/plan de TactikVelo.+actividad grabada/);
});
test('tiempos y deltas legibles con segundos y más de 24 horas',()=>{
  assert.equal(clock(90061000),'25:01:01');assert.equal(delta(-121000),'−00:02:01');
});
test('registro sintético de 12 h: cobertura completa, sin sensor, gráfica acotada',()=>{
  const points=R.buildTrack(Array.from({length:4000},(_,i)=>({lat:40+i*.00048,lon:1+.025*Math.sin(i/90),ele:150+120*Math.sin(i/18)}))).points;
  const tl=R.timeline(points,{mode:'speed',flatKmh:22}),duration=43200000,pace={profile:'mtb',ftp:250,intent:'z2',rider:72,bike:8};
  const plan=freezePlan({routeId:'long',name:'Sintética',start,mode:'slow',points,timeline:tl,baseline:tl,pace});
  const data=[];for(let t=0;t<=duration;t+=5000)data.push({...R.pointAt(points,points.at(-1).d*t/duration),t:start+t,w:null});
  const r=analyzeRide(plan,data);
  assert.ok(r.coverage>.99); assert.equal(r.moving,duration); assert.equal(r.unknown,0);
  assert.equal(r.stopped,0); assert.equal(r.watts,null); assert.ok(r.graph.length<=401);
});

test('la simulación de paradas es hipotética, conserva el movimiento y no incluye huecos',()=>{
  const r={moving:3600000,stopped:180000,reference:3500000,plannedStop:120000,unknown:60000};
  const before=JSON.stringify(r);
  assert.deepEqual(stopScenario(r),{recorded:3780000,simulated:3720000,difference:100000});
  assert.equal(JSON.stringify(r),before);
  assert.equal(stopScenario({...r,plannedStop:0}),null);
});

test('copia de una referencia e informe reales, con calibración y anotaciones',()=>{
  const {plan,ride,points,args}=fixture();
  const report=analyzeRide(plan,ride({ratio:.95}));
  report.notes={'0':'Font d\'en Pere, "oberta"'};
  const sample=calibrationCandidate(report,plan,{comparable:true});
  const backup={format:'tactikvelo-backup',version:1,routes:[{id:'r',name:"Ruta d'en Pere",at:start,pts:points.map(p=>[p.lat,p.lon,p.es])}],strategies:[{id:'r',stage:'plan',start,pace:args.pace,wps:[],fuel:{bottles:[{ml:600,hc:0,na:0}],refills:[],avoid:[],tomas:null}}],plans:[plan],reports:[report],calibration:[sample]};
  const serialized=JSON.stringify(backup);
  assert.deepEqual(R.readProjectBackup(serialized),JSON.parse(serialized));
  const invalid=structuredClone(backup);invalid.strategies[0].fuel.bottles[0].ml='abc';
  assert.throws(()=>R.readProjectBackup(JSON.stringify(invalid)));
  const invalid2=structuredClone(backup);invalid2.strategies[0].gph='1"><img src=x>';
  assert.throws(()=>R.readProjectBackup(JSON.stringify(invalid2)));
  assert.throws(()=>R.readProjectBackup(JSON.stringify({...backup,strategies:backup.strategies.concat(backup.strategies)})));
});

test('potencia comparable usa solo intervalos con datos y conserva los ceros',()=>{
  const {plan,ride}=fixture();
  const p={...plan,watts:plan.points.slice(1).map((_,i)=>i<250?200:300)};
  const firstHalf=ride({stop:0}).map((q,i)=>({...q,w:i<=250?0:null}));
  const r=analyzeRide(p,firstHalf);
  assert.equal(r.powerComparison.measured,0);
  assert.ok(Math.abs(r.powerComparison.planned-200)<1e-8);
  assert.ok(r.powerComparison.coverage>.4&&r.powerComparison.coverage<.6);
  assert.ok(r.powerComparison.matchedMs>0);
  assert.equal(r.sections[0].powerComparison.measured,null);
  const none=analyzeRide(p,firstHalf.map(q=>({...q,w:null})));
  assert.deepEqual(none.powerComparison,{measured:null,planned:null,coverage:0,matchedMs:0});
  assert.equal(analyzeRide({...p,watts:[]},firstHalf).powerComparison.planned,null);
});
test('subida parcialmente recorrida compara solo la potencia de su parte reconocida',()=>{
  const {plan,ride}=fixture();
  const p={...plan,watts:plan.points.slice(1).map((_,i)=>i<350?200:350)};
  const r=analyzeRide(p,ride({stop:0,limit:340}));
  const q=r.sections[0].powerComparison;
  assert.equal(q.measured,150);assert.ok(Math.abs(q.planned-200)<1e-8);
  assert.ok(q.coverage>.95);assert.ok(r.coverage<.75);
});
