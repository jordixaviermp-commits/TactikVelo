import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTrack, gradeAt, paceTimeline, predictScenarios, rideLoad, timeAt, distAtTime, timeline,paceWatts} from '../logic.js';
import { fitPlanSchedule } from '../fit.js';
import { buildRacePlan } from '../race-plan.js';
import { mtbReplay, mtbStudy } from '../mtb-engine.js';
import { analyzeRide, freezePlan } from '../analytics.js';

const pace={profile:'mtb',terrain:'mtb',intent:'z2',ftp:305,rider:70,bike:12};
const unit=180/Math.PI/6371008.8;
function example({spacing=5,length=1000,ramp=0,grade=.15,jitter=0,spike=0,zig=false,missing=false,
  settings=pace,cls='pista',dwells=[],surfaces=[{d0:0,d1:length,cls}]}={}) {
  let x=0,y=0;
  const raw=Array.from({length:1+length/spacing},(_,i)=>{
    const angle=zig?(Math.floor((i-1)/5)%2?1:-1)*Math.PI/4:0;
    if (i) {x+=Math.cos(angle)*spacing;y+=Math.sin(angle)*spacing;}
    const rise=grade*Math.max(0,Math.min(ramp,i*spacing-300));
    return {lat:y*unit,lon:x*unit,ele:missing?null:100+rise+jitter*Math.sin(i*2.7)+(i*spacing===325?spike:0)};
  });
  const {points,quality,hasEle}=buildTrack(raw);
  const {tl}=predictScenarios(points,settings,{dwells,surfaces});
  return {points,tl,pace:settings,surfaces,hasEle,noise:quality.noise};
}
const close=(a,b,tol=1e-5)=>assert.ok(Math.abs(a-b)<tol,`${a} vs ${b}`);

test('MTB solo compara el central y deja carretera, gravel y planes inválidos intactos',()=>{
  const input=example();
  for (const profile of ['road_endurance','road_aero','gravel']) {
    assert.equal(mtbStudy({...input,pace:{...pace,profile}}),null);
  }
  assert.equal(mtbStudy(),null);
  assert.equal(mtbStudy({...input,points:input.points.slice(1)}),null);
  const before=JSON.stringify(input);
  const study=mtbStudy(input);
  assert.equal(JSON.stringify(input),before);
  assert.equal(mtbStudy({...input,tl:study.timeline}),null);
  assert.equal(study.timeline.total,input.tl.total);
  assert.equal(study.timeline.moving,input.tl.moving);
  assert.deepEqual(study.timeline.seg,input.tl.seg);
  assert.equal(study.sectors.length,1);
  assert.equal(study.sectors[0].kind,'pista');
  assert.equal(study.windingM,0);
  assert.equal(study.uncertaintyMs>0,true);
  for(const field of ['t','seg','surface']) assert.notEqual(input.tl[field],study.timeline[field]);
  for(const field of ['dt','w','tired']) assert.notEqual(input.tl.seg[field],study.timeline.seg[field]);
});

test('MTB recupera rampas cortas sobre muestras reales, sin modificar altitud ni sumar ascenso',()=>{
  for (const ramp of [30,50,80]) {
    const input=example({ramp});
    const snapshot=JSON.stringify(input);
    close(gradeAt(input.points,300+ramp/2,100)*100,ramp*.15/2);
    const study=mtbStudy(input);
    assert.equal(study.gradeReliable,true);
    assert.equal(study.ramps.length,1);
    const detected=study.ramps[0];
    close(detected.grade,15);
    close(detected.a,300);close(detected.b,300+ramp);
    assert.ok(study.sectors.some(q=>q.kind==='subida'));
    const output=study.timeline;
    assert.ok(Math.max(...output.seg.w)>Math.max(...input.tl.seg.w));
    assert.ok(Math.max(...output.seg.w)<=pace.ftp*1.1);
    assert.ok(output.moving>input.tl.moving);
    assert.ok(output.moving<input.tl.moving*1.1);
    // El tramo llano antes de la rampa deja de pagar el esfuerzo de la subida.
    assert.ok(output.seg.dt[50]<input.tl.seg.dt[50]);
    assert.equal(JSON.stringify(input),snapshot);
  }
  const noisy=mtbStudy(example({ramp:50,jitter:.35}));
  assert.equal(noisy.ramps.length,1);
  close(noisy.ramps[0].grade,15,1);
});

test('Sin inventar rampas con ruido, puntos lejanos o saltos de altura',()=>{
  for (const opt of [{spike:7.5},{jitter:.35},{ramp:50,spacing:25},{missing:true}]) {
    const input=example(opt), result=mtbStudy(input);
    assert.deepEqual(result.ramps,[]);
    assert.equal(result.timeline.moving,input.tl.moving);
    if (opt.missing || opt.spacing) {
      assert.equal(result.gradeReliable,false);
      assert.ok(result.sectors.every(q=>q.level==='baja'));
    }
  }
  const rough=mtbStudy({...example({ramp:50}),noise:8});
  assert.equal(rough.gradeReliable,false);
  assert.deepEqual(rough.ramps,[]);
  const noSurface=mtbStudy(example({surfaces:[],ramp:50}));
  assert.equal(noSurface.ramps.length,1,'la geometría no espera a OpenStreetMap');
  assert.ok(noSurface.sectors.every(q=>q.level==='baja'));
  assert.ok(noSurface.sectors.some(q=>q.kind==='desconocido'));
});

test('Zigzag de 90° cada 25 m, frenadas y relanzamientos sin aplicar dos veces las curvas',()=>{
  const input=example({zig:true,cls:'sendero'});
  const straight=mtbStudy(example({cls:'sendero'}));
  const result=mtbStudy(input);
  assert.ok(result.windingM>900);
  assert.ok(result.timeline.moving>straight.timeline.moving);
  assert.ok(result.timeline.moving<input.tl.moving*1.1);
  assert.ok(result.sectors.some(q=>q.kind==='ratonero'));
  assert.equal(Math.min(...result.timeline.seg.w),0);
  assert.ok(Math.max(...result.timeline.seg.w)>paceWatts(pace).flat);
  assert.ok(Math.max(...result.timeline.seg.w)<pace.ftp);
  const load=rideLoad(result.timeline.seg,pace.ftp);
  assert.ok(load.kJ<rideLoad(input.tl.seg).kJ && load.kJ>0);
  assert.ok(load.np>0 && load.np<Math.max(...result.timeline.seg.w));
  assert.equal(straight.sectors[0].kind,'fluido');
});

test('Los valores manuales no se superan ni en rampas ni en curvas',()=>{
  const settings={...pace,intent:'custom',pFlat:160,pClimb:215,pDown:40};
  const input=example({zig:true,ramp:50,settings});
  const result=mtbStudy(input);
  assert.ok(result.timeline.seg.w.every((w,i)=>w>=0 && w<=input.tl.seg.w[i]));
  assert.equal(result.ramps.length,1);
  assert.ok(result.windingM>900);
});

test('Ajustes residuales acotados por clase y sin aplicarlos cuando falta evidencia',()=>{
  const surfaces=[{cls:'pista',d0:0,d1:500},{cls:'sendero',d0:500,d1:1000}];
  const input=example({surfaces});
  const factors={fluido:1.75,pista:.6};
  const result=mtbStudy({...input,factors});
  assert.deepEqual(result.appliedFactors,{pista:.9,fluido:1.1});
  assert.equal(result.sectors.length,2);
  for (const q of result.sectors) {
    close(q.rawMs,q.baseMs);
    close(q.rawMs*result.appliedFactors[q.kind],q.predictedMs);
  }
  assert.deepEqual(mtbStudy({...input,hasEle:false,factors}).appliedFactors,{});
  assert.deepEqual(mtbStudy({...input,factors:{fluido:Infinity,pista:0}}).appliedFactors,{});
});

test('Se conservan paradas entre muestras, trabajo, margen y horarios de FIT y TV1',()=>{
  const dwells=[{d:323,min:5},{d:538,min:2}];
  const input=example({ramp:50,dwells});
  const before=JSON.stringify(input);
  const result=mtbStudy(input), out=result.timeline;
  const nonstop=mtbStudy(example({ramp:50}));
  close(out.total-out.moving,420000);
  assert.equal(out.moving,nonstop.timeline.moving);
  assert.deepEqual(rideLoad(out.seg),rideLoad(nonstop.timeline.seg));
  assert.equal(result.uncertaintyMs,nonstop.uncertaintyMs);
  assert.notEqual(out.t.dw,input.tl.t.dw);
  assert.deepEqual(out.t.dw,input.tl.t.dw);
  assert.equal(out.t.at(-1),out.total);
  assert.equal(out.seg.dt.reduce((a,b)=>a+b),out.moving);
  const fit=fitPlanSchedule(input.points,out,null,'central'), race=buildRacePlan(input.points,out);
  assert.equal(race.total,Math.round(out.total/1000));
  close(fit.tSec.at(-1),out.total/1000);
  for(const {d,min} of dwells){
    const t=timeAt(input.points,out.t,d);
    assert.equal(distAtTime(input.points,out.t,t+min*30000),d);
    const i=fit.points.findIndex(q=>q.d===d);
    close(fit.tSec[i],t/1000);
    close(fit.tSec[i+1],t/1000+min*60);
    assert.equal(race.rows.find(q=>q.d===d).stop,min*60);
  }
  for(const [key,value] of [['baseMs',input.tl.moving],['predictedMs',out.moving],['uncertaintyMs',result.uncertaintyMs]]) {
    close(result.sectors.reduce((s,q)=>s+q[key],0),value);
  }
  assert.equal(JSON.stringify(input),before);
  const tl=timeline(input.points,{...paceTimeline(pace,dwells,{surfaces:input.surfaces}),stopsMin:3,stopsPerHour:4});
  const mixed=mtbStudy({...input,tl}).timeline;
  for(let i=0;i<tl.t.length;i++) close(mixed.t[i]-mixed.movingAt[i],tl.t[i]-tl.movingAt[i]);
});

test('Una pista con puntos cada 10 m permite contrastar su ritmo sin atribuir rampas locales',()=>{
  const input=example({spacing:10});
  const result=mtbStudy({...input,factors:{pista:1.04}});
  assert.equal(result.gradeReliable,false);
  assert.deepEqual(result.ramps,[]);
  assert.ok(result.sectors.every(q=>q.kind==='pista' && q.level==='media'));
  close(result.timeline.moving,1.04*input.tl.moving);
});

test('El historial de tipos muy fragmentados cabe en la referencia sin perder metros ni tiempos',()=>{
  const surfaces=Array.from({length:2000},(_,i)=>({d0:i*5,d1:(i+1)*5,cls:i%2?'pista':'sendero'}));
  const result=mtbStudy(example({length:10000,surfaces}));
  assert.ok(result.sectors.length<=1500);
  assert.ok(result.sectors.every(q=>q.level==='baja' && q.kind==='desconocido'));
  close(result.sectors.reduce((n,q)=>n+q.b-q.a,0),10000);
  close(result.sectors.reduce((n,q)=>n+q.predictedMs,0),result.timeline.moving);
});

function historicalRide() {
  const input=example({ramp:50,zig:true,dwells:[{d:323,min:4}]});
  const {points,tl,surfaces}=input;
  const start=Date.UTC(2026,0,1);
  const route={id:'previa',pts:points.map(p=>[p.lat,p.lon,p.ele])};
  // El plan elegido y la base de marcha pueden ser diferentes.
  const chosen=timeline(points,{...paceTimeline(pace,[{d:323,min:4}],{surfaces,timeFactor:1.04})});
  const plan=freezePlan({points,pace,surfaces,start,routeId:route.id,mode:'precision',timeline:chosen,baseline:tl});
  const activity=points.filter((_,i)=>i<=80 || i>=160).map((p,i)=>({
    lat:p.lat,lon:p.lon,t:start+i*1000+(i>80?90000:0)
  }));
  const report=analyzeRide(plan,activity);
  return {input,route,plan,report};
}

test('MTB retrospectivo suma únicamente los tramos comunes, incluso con huecos y una referencia distinta',()=>{
  const {input,route,plan,report}=historicalRide();
  close(report.coverage,.6);
  assert.equal(report.ranges.length,2);
  assert.ok(report.plannedStop>0 && report.unknown>0);
  assert.notEqual(report.reference,report.c.planMoving);
  const before=JSON.stringify({route,plan,report});
  const replay=mtbReplay(plan,report,route);
  const direct=mtbStudy({...input,tl:predictScenarios(input.points,pace,{surfaces:input.surfaces}).tl});
  const common=t=>report.ranges.reduce((n,{a,b})=>n+timeAt(input.points,t,b)-timeAt(input.points,t,a),0);
  assert.equal(replay.gradeReliable,true);
  close(replay.distance,600);
  close(replay.baseMs,report.c.planMoving);
  close(replay.movingMs,common(direct.timeline.t));
  assert.notEqual(replay.movingMs,report.reference);
  assert.equal(JSON.stringify({route,plan,report}),before);

  // Los bordes de la traza observada pueden caer entre vértices del plan.
  const ranges=[{a:3.2,b:314.6},{a:641.1,b:909.7}];
  const subtotal=t=>ranges.reduce((n,{a,b})=>n+timeAt(input.points,t,b)-timeAt(input.points,t,a),0);
  const partial={...report,ranges,distance:ranges.reduce((n,q)=>n+q.b-q.a,0),
    reference:subtotal(plan.moving),c:{planMoving:subtotal(plan.base)}};
  close(mtbReplay(plan,partial,route).movingMs,subtotal(direct.timeline.t));
});

test('No atribuye rampas a cotas suavizadas, alteradas o de otro trazado',()=>{
  const {input,route,plan,report}=historicalRide();
  const fallback=mtbReplay(plan,report);
  assert.equal(fallback.gradeReliable,false);
  assert.notEqual(fallback.movingMs,mtbReplay(plan,report,route).movingMs);
  for (const patch of [{id:'otra'},{pts:route.pts.slice(1)},
    {pts:route.pts.map(([lat,lon,ele])=>[lat+.01,lon,ele])},
    {pts:route.pts.map(([lat,lon,ele])=>[lat,lon,ele+3])},
    {pts:route.pts.map(([lat,lon])=>[lat,lon,null])}]) {
    assert.deepEqual(mtbReplay(plan,report,{...route,...patch}),fallback);
  }
  assert.deepEqual(mtbReplay({...plan,points:input.points},report),fallback);
});

test('La simulación MTB rechaza referencias y tiempos incompatibles, intervalos duplicados y datos insuficientes',()=>{
  const {plan,report,route}=historicalRide();
  assert.equal(mtbReplay(),null);
  for (const patch of [{mtb:{version:1}},{pace:{profile:'gravel'}},{base:[]},{points:[]},{watts:[]},
    {watts:plan.watts.map(()=>NaN)},{moving:plan.moving.map(x=>x*1.1)},{base:plan.base.map(x=>x*1.1)}]) {
    assert.equal(mtbReplay({...plan,...patch},report,route),null);
  }
  for (const patch of [{planId:'otra'},{reference:report.reference+1},{distance:report.distance+1},
    {ranges:[]},{ranges:[{a:0,b:1001}]},{ranges:[{a:0,b:300},{a:200,b:500}]},
    {ranges:[{a:0,b:NaN}]},{ranges:[null]},{moving:0}]) {
    assert.equal(mtbReplay(plan,{...report,...patch},route),null);
  }
});

test('global, firme y residual MTB comparten el mismo 10 % respecto al MTB sin aprendizaje',()=>{
  const dwells=[{d:523,min:2}];
  const work=tl=>tl.seg.dt.reduce((sum,ms,i)=>sum+ms*tl.seg.w[i],0);
  for(const terrain of [{},{zig:true,ramp:50},{cls:'sendero',ramp:100,grade:-.12}]){
    const input=example({...terrain,dwells});
    const clean=mtbStudy(input);
    for(const f of [.93,1.07]){
      const x=f>1?1.1:.9;
      const factors=Object.fromEntries(clean.sectors.map(s=>[s.kind,x]));
      const tl=timeline(input.points,paceTimeline(pace,dwells,{surfaces:input.surfaces,timeFactor:f,terrainFactors:{pista:f,sendero:f}}));
      const out=mtbStudy({...input,tl,factors}).timeline;
      if(!terrain.zig&&!terrain.ramp)close(out.moving,clean.timeline.moving*x);
      close(out.total-out.moving,120000);
      close(out.seg.personalWorkRatio,work(out)/work(clean.timeline));
      assert.ok(out.seg.dt.every((ms,i)=>ms>=.9*clean.timeline.seg.dt[i]-1e-7&&ms<=1.1*clean.timeline.seg.dt[i]+1e-7));
      assert.deepEqual(out.seg.unlearnedDt,clean.timeline.seg.dt);
      assert.deepEqual(out.seg.unlearnedW,clean.timeline.seg.w);
    }
  }
});
