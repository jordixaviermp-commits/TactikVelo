import test from 'node:test';
import assert from 'node:assert/strict';
import { FOREST_WIND, paceTimeline, timeline } from '../logic.js';
import { motionStudy, windDoubt } from '../motion-engine.js';
import { parallelMotion } from '../motion-planner.js';
import { astraStudy } from '../astra-engine.js';
import { mtb2Study } from '../mtb2-engine.js';
import { precisionStudy, precisionTimeline } from '../precision-engine.js';

// Recta llana hacia el norte y una sola previsión para los cuatro kilómetros.
const points=Array.from({length:201},(_,i)=>({d:i*20,lat:i*20/111195,lon:0,ele:200,es:200}));
const pace={profile:'mtb',terrain:'mtb',intent:'z2',ftp:260,rider:70,bike:12};
const surfaces=[{d0:0,d1:4000,cls:'carretera'}],tl=timeline(points,paceTimeline(pace,[],{surfaces}));
const start=Date.UTC(2026,1,1,8),samples=[{d:0}],base={points,pace,tl,surfaces,start,samples,hasEle:true};
const woods=[{d0:0,d1:4000,wooded:true}],last=[{d0:2000,d1:4000,wooded:true}];
const forecast=(speed,from=0)=>({hourly:{time:[start/1000,start/1000+3600],
  wind_speed_10m:[speed,speed],wind_direction_10m:[from,from],temperature_2m:[15,15]}});
const close=(a,b,tol=1e-5)=>assert.ok(Math.abs(a-b)<tol,a+' vs '+b);

test('Opus y MTB 2.0 mantienen su física con viento frontal, de cola o lateral aunque reciban bosque',()=>{
  for(const from of [0,180,90]){
    const response=forecast(24,from);
    for(const engine of [motionStudy,mtb2Study]){
      const run=forest=>engine({...base,response,forest}),open=run();
      assert.notEqual(open.timeline.moving,engine({...base,response:forecast(0)}).timeline.moving);
      for(const forest of [woods,last]){
        const study=run(forest);
        assert.deepEqual(study.timeline,open.timeline);
        assert.deepEqual((study.opus??study).effects(),(open.opus??open).effects());
      }
    }
    assert.deepEqual(response,forecast(24,from));
  }
});

test('Astra MTB usa el abrigo una sola vez donde hay bosque y conserva la marcha en calma',()=>{
  for(const from of [0,180]){
    const run=(speed,forest)=>astraStudy({...base,response:forecast(speed,from),forest}).timeline;
    const open=run(20),half=run(20,last),all=run(20,woods);
    assert.equal(open.t[100],half.t[100]);
    const [a,b,c]=[open,half,all].map(t=>t.moving);
    assert.ok(from===180?a<b&&b<c:a>b&&b>c);
    close(all.moving,run(20*FOREST_WIND).moving);
    assert.deepEqual(run(0),run(0,woods));
  }
  assert.deepEqual(astraStudy(base).timeline,astraStudy({...base,forest:woods}).timeline);
});

test('Road 2.0 conserva su marcha y sus efectos cuando el Planner recalcula con bosque',()=>{
  const input={track:{points,hasEle:true},tl,pace:{...pace,profile:'road_endurance',terrain:'road'},
    engine:'road',samples,start,response:forecast(20),surfaces:()=>surfaces,ground:()=>null};
  const run=forest=>parallelMotion({...input,forest,deps:[forest]});
  const open=run(),half=run(last);
  assert.notEqual(half,open);
  assert.equal(half,run(last));
  assert.deepEqual(half.timeline,open.timeline);
  assert.deepEqual(half.effects(),open.effects());
});

test('El bosque no cambia la sensibilidad al viento de Opus, Road ni MTB 2.0',()=>{
  const members=Array.from({length:15},(_,i)=>[forecast(13+i)]);
  const road=input=>motionStudy({...input,road:true,pace:{...pace,profile:'road_endurance',terrain:'road'}});
  for(const engine of [motionStudy,road,input=>mtb2Study(input).opus]){
    const run=forest=>engine({...base,response:forecast(20),forest});
    const open=run(),all=run(woods);
    for(const options of [{lead:5},{start,points:samples,members}]){
      const doubt=windDoubt(open,options);
      assert.ok(doubt.ms>0);
      assert.equal(doubt.count,options.members?.length??0);
      assert.deepEqual(windDoubt(all,options),doubt);
    }
  }
});

test('Astra en asfalto calcula el trabajo y la resistencia lateral según el bosque de cada segmento',()=>{
  const run=(scale,forest)=>precisionStudy({...base,forest,weather:[{d:0,wind:24*scale,windFrom:90,gust:40,
    rainProb:0,rel:{head:0,cross:24*scale}}]});
  const open=run(1),all=run(1,woods),equivalent=run(FOREST_WIND);
  assert.ok(all.windMs>0&&all.windMs<open.windMs);
  assert.ok(all.crossM>0);
  close(all.windMs,equivalent.windMs);
  close(all.physics.work,equivalent.physics.work);
  const part=run(1,[{d0:1000,d1:2000,wooded:true}]);
  assert.equal(part.sectors[1].windMs,open.sectors[1].windMs);
  assert.ok(part.sectors[0].windMs>all.sectors[0].windMs&&part.sectors[0].windMs<open.sectors[0].windMs);
});

test('Astra en asfalto corrige el viento frontal o de cola sin aplicar el abrigo al horario central',()=>{
  for(const head of [18,-18]){
    const run=(scale,forest)=>precisionStudy({...base,forest,weather:[{d:0,wind:Math.abs(head)*scale,
      windFrom:head>0?0:180,gust:30,rainProb:0,rel:{head:head*scale,cross:0}}]});
    const open=run(1),all=run(1,woods),half=run(1,last);
    assert.equal(open.windMs,0);
    assert.ok(head>0?all.windMs<0:all.windMs>0);
    assert.equal(all.crossM,0,'El abrigo con viento de cola no implica viento lateral');
    assert.equal(half.sectors[0].windMs,0);
    assert.equal(half.sectors[1].windMs,all.sectors[1].windMs);
    assert.equal(all.central,tl.total);
    close(all.physics.work,run(FOREST_WIND).physics.work);
  }
});

test('Astra usa solo el viento longitudinal en pista identificada, sin extrapolarlo a senderos ni a huecos',()=>{
  const run=(cls,from=0,stale=false)=>precisionStudy({...base,forest:last,stale,
    surfaces:cls?[{d0:0,d1:4000,cls}]:[],weather:[{d:0,wind:24,windFrom:from,gust:32,rainProb:0,
      rel:from===0?{head:24,cross:0}:{head:0,cross:24}}]});
  const path=run('pista');
  assert.ok(path.windMs<0);
  assert.deepEqual(path.sheltered,last);
  for(const study of [run('pista',90),run('sendero'),run(null),run('pista',0,true)]){
    assert.equal(study.windMs,0);
    assert.equal(study.crossM,0);
    assert.deepEqual(study.sheltered,[]);
  }
});

test('El 10 % personal de Astra se mide sobre la simulación con abrigo, también al recortar tiempo',()=>{
  const weather=[{d:0,wind:32,windFrom:0,gust:40,rainProb:0,rel:{head:32,cross:0}}];
  const run=calibration=>{
    const study=precisionStudy({...base,forest:last,weather,calibration});
    return precisionTimeline(points,tl,study);
  };
  const clean=run();
  assert.ok(clean.moving<tl.moving);
  for(const factor of [.75,1.25]){
    const learned=run({global:{validated:true,factor}}),limit=factor<1?.9:1.1;
    assert.deepEqual(learned.seg.unlearnedDt,clean.seg.dt);
    for(let i=0;i<clean.seg.dt.length;i++)close(learned.seg.dt[i]/clean.seg.dt[i],limit);
    close(learned.seg.personalWorkRatio,limit);
  }
});
