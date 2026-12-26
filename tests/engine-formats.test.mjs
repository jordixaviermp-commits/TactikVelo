import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildTrack,parseFIT,predictScenarios,readProjectBackup,planVerdict,STRATEGY_ENGINES
} from '../logic.js';
import {mtbStudy} from '../mtb-engine.js';
import {mtbSnapshot} from '../mtb-planner.js';
import {freezePlan} from '../analytics.js';
import {buildCourseFit,fitPlanSchedule} from '../fit.js';
import {buildRacePlan,decodeRacePlan} from '../race-plan.js';
import {workStudy,workCurve} from '../work-plan.js';

const start=Date.UTC(2026,1,1,9);
const pace={profile:'mtb',terrain:'mtb',intent:'z2',ftp:305,rider:70,bike:12};
const unit=180/Math.PI/6371008.8;
const {points}=buildTrack(Array.from({length:801},(_,i)=>({
  lat:41+i*5*unit,lon:1,ele:200+Math.max(0,Math.min(10,i-160))*.75
})));
const options={surfaces:[{d0:0,d1:4001,cls:'pista'}],dwells:[{d:1273,min:3}]};
const {tl,slow}=predictScenarios(points,pace,options);
const study=mtbStudy({points,tl,pace,...options});
const input={routeId:'r',name:'Montaña',start,points,mode:'mtb',pace,timeline:study.timeline,
  baseline:tl,mtb:mtbSnapshot(study),surfaces:options.surfaces};
const plan=freezePlan(input);
const strategy={id:'r',stage:'plan',start,pace,wps:[],exp:{engine:'mtb',reference:'mtb'}};
const backup={format:'tactikvelo-backup',version:1,routes:[{id:'r',at:start,name:input.name,pts:points.map(p=>[p.lat,p.lon,p.es])}],
  strategies:[strategy],plans:[plan],reports:[],calibration:[]};
const restore=x=>readProjectBackup(JSON.stringify(x));
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-4,a+' frente a '+b);

test('el horario MTB y sus vatios se conservan en Analytics, la copia, FIT y TV1C',()=>{
  const {timeline}=input;
  const saved=restore(backup);
  assert.deepEqual(saved.strategies[0].exp,strategy.exp);
  assert.equal(saved.plans[0].mode,'mtb');
  assert.equal(plan.total,timeline.total);
  close(plan.moving.at(-1),timeline.moving);
  assert.deepEqual(plan.watts,Array.from(timeline.seg.w));
  assert.notDeepEqual(plan.watts,Array.from(tl.seg.w));
  assert.notEqual(freezePlan({...input,mode:'central',timeline:tl}).id,plan.id);
  const fit=fitPlanSchedule(points,timeline,slow,'central');
  const bytes=buildCourseFit({...fit,name:input.name,baseUnixMs:start});
  const track=parseFIT(bytes);
  const garmin=decodeRacePlan(buildRacePlan(points,timeline,'central').code);
  assert.equal(garmin.mode,'central');
  assert.equal(garmin.rows.find(q=>q.d===1273).stop,180);
  assert.equal(garmin.total,Math.round(plan.total/1000));
  assert.equal(track.points.length,fit.points.length);
  assert.equal(Math.round(fit.tSec.at(-1)),garmin.total);
});

test('la copia admite estrategias antiguas y todos los motores, MTB y Carretera solo con su bici',()=>{
  for(const exp of [undefined,{reference:'slow'},{engine:'slow',marginBase:'astra'},...Object.keys(STRATEGY_ENGINES).map(engine=>({engine,reference:engine}))]){
    const own=exp?.engine==='road'?{pace:{profile:'road_aero'}}:{};
    const result=restore({...backup,strategies:[{...strategy,...own,exp}]});
    assert.deepEqual(result.strategies[0].exp,exp);
  }
  for(const exp of [{engine:'slow',marginBase:'astra'},{engine:'motion',marginBase:'precision'},{engine:'beta'},{engine:'mtb'},{reference:'mtb'},{engine:'astra'},{reference:'astra'},{engine:'road'},{reference:'road'},{engine:['central']}]){
    assert.throws(()=>restore({...backup,strategies:[{...strategy,exp,pace:{profile:'gravel'}}]}),/estrategia/);
  }
  assert.throws(()=>freezePlan({...input,pace:{profile:'gravel'}}),/MTB/);
  assert.throws(()=>freezePlan({...input,timeline:tl}),/MTB/);
  assert.throws(()=>restore({...backup,plans:[{...plan,mtb:null}]}),/MTB/);
  assert.throws(()=>restore({...backup,plans:[{...plan,mode:'astra',pace:{profile:'gravel'}}]}),/MTB/);
  const changed=structuredClone(backup);
  changed.plans[0].mtb.sectors[0].predictedMs+=1000;
  assert.throws(()=>restore(changed),/MTB/);
});

test('trabajo, margen y variantes se calculan sobre el motor elegido sin borrar sus ajustes de marcha',()=>{
  for(const [engine,active] of [['central',tl],['slow',slow],['mtb',study.timeline]]){
    const args={engine,points,tl:active,slow,pace,options,config:{budget:900}};
    const result=workStudy(args);
    const total=workCurve(points,active).total;
    close(result.curve.total,total);
    close(result.margin,900-total);
    close(result.sectors.reduce((n,q)=>n+q.ms,0),active.total);
    assert.ok(result.saving.total>active.total && result.faster.total<active.total);
    assert.equal(result.long===null,engine==='slow');
    assert.equal(result.label,STRATEGY_ENGINES[engine]);
    assert.equal(/central/i.test(result.plan),engine==='central','el texto nombra el plan que se usa');
  }
});

test('los avisos del horario MTB identifican el motor sin duplicar un mismo fenómeno',()=>{
  const hour=3600000;
  const w={d:2000,eta:9*hour,wind:15,windFrom:90,gust:30,temp:12,feels:10,code:1,rainProb:0};
  for(const engine of ['mtb','astra']){
    const v=planVerdict({start:8*hour,end:11*hour,sun:{rise:6*hour,set:20*hour},central:[w],
      slow:[{...w,gust:52}],[engine]:[{...w,gust:82}],dry:true,engine});
    const gust=v.reasons.filter(r=>r.weatherEvent==='gust');
    assert.equal(gust.length,1);
    assert.equal(gust[0].scenario,STRATEGY_ENGINES[engine]);
    assert.ok(v.line.includes('Falta agua · '+STRATEGY_ENGINES[engine]));
  }
});
