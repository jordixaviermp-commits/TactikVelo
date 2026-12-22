import test from 'node:test';
import assert from 'node:assert/strict';
import {mtbComparison,mtbProfile,validMtbSnapshot,validMtbComparison} from '../mtb-history.js';

const start=Date.UTC(2026,0,1), day=86400000;
const pace={profile:'mtb',terrain:'mtb',intent:'z2',ftp:305,rider:70,bike:12};
const sectors=['pista','ratonero','fluido'].map((kind,i)=>({
  a:i*1000,b:(i+1)*1000,kind,baseMs:180000,rawMs:200000,predictedMs:210000,level:'media'
}));
const plan={pace,points:[{d:0},{d:3000}],mtb:{version:1,sectors},calibrationModel:4,start,head:8,source:'guardado'};
const base={at:start,coverage:1,elapsed:630000,unknown:0};
function ride(ratios=[1,1.08,1]){
  let t=start;
  return Array.from({length:30},(_,i)=>{
    const ms=20000*ratios[Math.floor(i/10)],t0=t;
    t+=ms;
    return {a:i*100,b:(i+1)*100,ms,stop:0,t0,t1:t};
  });
}
function sample(i,{track=i,ratio=1.08,detourMs=0,approved=true}={}){
  const events=detourMs?[{type:'detour',start:start+base.elapsed,end:start+base.elapsed+detourMs}]:[];
  const result=mtbComparison(plan,base,ride([1,ratio,1]),{events,detourMs});
  return {at:start+i*day,work:{trackId:String(track)},elapsed:result.realMs+detourMs,mtb:{...result,approved}};
}
const opts={distance:3000,before:start+15*day};

test('separa marcha, pausa y navegación sin contar el mismo segundo dos veces',()=>{
  const intervals=ride();
  const t=intervals[10].t0;
  intervals.slice(10).forEach(it=>{it.t0+=150000;it.t1+=150000;});
  intervals.splice(10,0,{a:1000,b:1000,t0:t,t1:t+30000,ms:0,stop:30000},
    {a:1000,b:1000,t0:t+30000,t1:t+150000,ms:120000,stop:0});
  const deviations={events:[{type:'detour',start:t+30000,end:t+150000}],detourMs:120000};
  const r=mtbComparison(plan,{...base,elapsed:766000},intervals,deviations);
  assert.deepEqual(r.rows.map(x=>[x.kind,x.realMs]),[['pista',200000],['ratonero',216000],['fluido',200000]]);
  assert.equal(r.distance,3000);assert.equal(r.realMs,616000);assert.equal(r.baseMs,540000);
  assert.equal(r.predictedMs,630000);assert.equal(r.rawMs,600000);
  assert.equal(r.detourMs,120000);assert.equal(r.detourCount,1);assert.equal(r.unknownMs,0);
  assert.equal(r.approved,false);assert.equal(r.eligible,true);assert.equal(r.navEligible,true);
  assert.ok(validMtbComparison(JSON.parse(JSON.stringify(r))));
  assert.doesNotMatch(r.key,/["<>']/);
});

test('excluye sectores incompletos sin perder los demás y distingue tiempo dudoso de un corte ya descontado',()=>{
  const intervals=ride();
  const [cut]=intervals.splice(2,1),doubt=intervals[15];
  const events=[cut,doubt].map(it=>({type:'uncertain',start:it.t0,end:it.t1}));
  const r=mtbComparison(plan,{...base,unknown:cut.ms},intervals,{events});
  assert.equal(r.unknownMs,cut.ms+doubt.ms);assert.equal(r.navEligible,false);
  assert.equal(r.eligible,true);assert.equal(r.distance,1000);assert.equal(r.rows[0].kind,'fluido');
  const low=sectors.map((q,i)=>i===0?{...q,level:'baja'}:i===1?{...q,kind:'desconocido'}:q);
  const study=mtbComparison({...plan,mtb:{version:1,sectors:low}},base,ride());
  assert.deepEqual(study.rows.map(r=>r.kind),['fluido']);
});

test('reparte una observación que cruza dos sectores sin duplicar tiempos',()=>{
  const intervals=ride([1,1,1]);
  const first=intervals[9],last=intervals[10];
  intervals.splice(9,2,{...first,b:last.b,t1:last.t1,ms:first.ms+last.ms});
  const r=mtbComparison(plan,base,intervals);
  assert.deepEqual(r.rows.map(row=>row.realMs),[200000,200000,200000]);
});

test('sólo optan referencias MTB comparables y anteriores, incluidas las abiertas sin previsión como diagnóstico',()=>{
  assert.equal(mtbComparison({...plan,mtb:undefined},base,ride()),null);
  assert.equal(mtbComparison({...plan,pace:{profile:'gravel'}},base,ride()),null);
  for(const p of [{source:'reconstruido'},{calibrationModel:0},{start:start-1800001},{head:16}]){
    const r=mtbComparison({...plan,...p},base,ride());
    assert.equal(r.eligible,false);assert.equal(r.navEligible,false);assert.equal(r.rows.length,3);
  }
  assert.equal(mtbComparison(plan,{...base,coverage:.79},ride()).eligible,false);
  assert.equal(mtbComparison({...plan,pace:{profile:'mtb'}},base,ride()).eligible,false);
  assert.equal(mtbProfile([sample(0,{approved:false})],pace,opts).n,0);
});

test('valida por subconjuntos cronológicos y sólo corrige la clase con mejora, usando la previsión sin ajuste personal',()=>{
  const history=Array.from({length:6},(_,i)=>sample(i)).reverse();
  const before=JSON.stringify(history);
  const p=mtbProfile([...history,history[0]],pace,opts);
  assert.equal(p.n,6);assert.deepEqual(p.factors,{ratonero:1.08});
  assert.equal(p.checks.ratonero.checks,3);assert.equal(p.checks.ratonero.after,0);
  assert.equal(p.navMs,null);
  assert.equal(JSON.stringify(history),before);
  // Excluir incluso una salida iniciada antes del corte pero aún en marcha.
  const early=mtbProfile(history,pace,{before:start+day*5+5000});
  assert.equal(early.n,5);assert.deepEqual(early.factors,{});
  assert.equal(mtbProfile(history,{...pace,bike:9},opts).n,0);
  assert.equal(mtbProfile(history,{...pace,intent:'tempo'},opts).n,0);
  assert.equal(mtbProfile(history,{...pace,profile:'gravel'},opts).n,0);
  assert.equal(mtbProfile(history,{...pace,terrain:'road'},opts).n,0);
});

test('no aprende del mismo trayecto repetido, de un deterioro extremo ni de una muestra aislada',()=>{
  const rows=Array.from({length:6},(_,i)=>sample(i,{track:'mismo'}));
  assert.deepEqual(mtbProfile(rows,pace,opts).factors,{});
  const conflicting=Array.from({length:6},(_,i)=>sample(i,{ratio:i===5?.91:1.08}));
  assert.deepEqual(mtbProfile(conflicting,pace,opts).factors,{});
  const high=Array.from({length:6},(_,i)=>sample(i,{ratio:1.4}));
  assert.deepEqual(mtbProfile(high,pace,opts).factors,{ratonero:1.1});
});

test('la navegación requiere desvíos repetidos y recorridos de longitud similar, con prioridad para rutas conocidas',()=>{
  const rows=[sample(0),sample(1),sample(2,{detourMs:120000})];
  assert.equal(mtbProfile(rows,pace,opts).navMs,null);
  rows.push(sample(3,{detourMs:180000}));
  const p=mtbProfile(rows,pace,opts);
  assert.equal(p.navN,4);assert.equal(p.navMs,120000);assert.deepEqual(p.factors,{});
  assert.equal(mtbProfile(rows,pace,{...opts,distance:2500}).navMs,100000);
  assert.equal(mtbProfile(rows,pace,{...opts,distance:12000}).navMs,null);
  const past=rows.concat([4,5,6].map(i=>sample(i,{track:'casa'})));
  const home=mtbProfile(past,pace,{...opts,trackId:'casa'});
  assert.equal(home.navMs,null);assert.equal(home.navN,3);
});

test('validadores aceptan versiones anteriores y rechazan agregados imposibles o sectores solapados',()=>{
  assert.ok(validMtbComparison(null));assert.ok(validMtbSnapshot(undefined));
  const m=sample(1).mtb;
  assert.ok(validMtbComparison(m));assert.ok(validMtbSnapshot(plan.mtb,3000));
  assert.equal(validMtbComparison(m,m.realMs-1),false);
  for(const patch of [{rows:[...m.rows,m.rows[0]]},{rows:[{kind:'__proto__'}]},{approved:'true'},{realMs:NaN},{eligible:false},{navEligible:true,unknownMs:1},{distance:50000}]){
    assert.equal(validMtbComparison({...m,...patch}),false);
  }
  assert.equal(validMtbSnapshot({version:1,sectors:[sectors[0],sectors[0]]},3000),false);
  assert.equal(validMtbSnapshot({version:1,sectors:[{...sectors[0],kind:'constructor'}]},3000),false);
});

test('9 km con regreso al mismo cruce a 120 o 240 m conserva las mismas muestras de marcha incluso al restaurar la copia',async()=>{
  const {mtbStudy}=await import('../mtb-engine.js');
  const {freezePlan,analyzeRide,calibrationCandidate}=await import('../analytics.js');
  const {buildTrack,predictScenarios,readProjectBackup}=await import('../logic.js');
  const unit=180/Math.PI/6371008.8;
  const points=buildTrack(Array.from({length:1801},(_,i)=>({lat:0,lon:i*unit*5,ele:200}))).points;
  const surfaces=[{cls:'sendero',d0:0,d1:9000}];
  const tl=predictScenarios(points,pace,{surfaces}).tl;
  const mtb={version:1,sectors:mtbStudy({points,tl,pace,surfaces}).sectors};
  const frozen=freezePlan({timeline:tl,baseline:tl,name:'Prueba',start,points,source:'guardado',pace,calibrationModel:4,surfaces,mtb});
  function run(metres){
    const records=[];
    const append=(lon,lat=0)=>records.push({lon,lat,t:start+5000*records.length,w:195});
    for(let i=0;i<points.length;i+=5){
      const q=points[i];
      append(q.lon);
      if(metres && i===900)for(let k=1;k<=24;k++)append(q.lon,unit*metres*(1-Math.abs(12-k)/12));
    }
    return analyzeRide(frozen,records);
  }
  const clean=run(0);
  assert.equal(clean.mtb.realMs,1800000);assert.equal(clean.mtb.rows.length,1);
  for(const metres of [120,240]){
    const report=run(metres);
    assert.deepEqual(report.mtb.rows,clean.mtb.rows);
    assert.equal(report.mtb.detourMs,120000);assert.equal(report.mtb.unknownMs,0);
    assert.equal(report.elapsed,1920000);assert.equal(report.navigation.workKj,23.4);
    assert.equal(report.mtb.eligible,true);assert.equal(report.mtb.approved,false);
    assert.equal(calibrationCandidate(report,frozen,{comparable:true}),null);
    const backup={format:'tactikvelo-backup',version:1,routes:[],strategies:[],plans:[frozen],reports:[report],calibration:[]};
    assert.deepEqual(readProjectBackup(JSON.stringify(backup)).reports[0].mtb,report.mtb);
    report.mtb.rows[0].realMs+=1;
    assert.throws(()=>readProjectBackup(JSON.stringify(backup)),/MTB/);
  }
});
