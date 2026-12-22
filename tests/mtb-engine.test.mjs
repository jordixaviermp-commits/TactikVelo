import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTrack, gradeAt, paceTimeline, predictScenarios, rideLoad, timeAt, distAtTime, timeline } from '../logic.js';
import { fitPlanSchedule } from '../fit.js';
import { buildRacePlan } from '../race-plan.js';
import { mtbStudy } from '../mtb-engine.js';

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
  assert.ok(Math.max(...result.timeline.seg.w)>189);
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
