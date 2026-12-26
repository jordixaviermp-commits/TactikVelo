import test from 'node:test';
import assert from 'node:assert/strict';
import { FOREST_WIND, paceTimeline, timeline } from '../logic.js';
import { motionStudy, windDoubt } from '../motion-engine.js';
import { parallelMotion } from '../motion-planner.js';
import { astraStudy } from '../astra-engine.js';
import { mtb2Study } from '../mtb2-engine.js';
import { precisionStudy } from '../precision-engine.js';

// Recta llana hacia el norte y una sola previsión para los cuatro kilómetros.
const points=Array.from({length:201},(_,i)=>({d:i*20,lat:i*20/111195,lon:0,ele:200,es:200}));
const pace={profile:'mtb',terrain:'mtb',intent:'z2',ftp:260,rider:70,bike:12};
const surfaces=[{d0:0,d1:4000,cls:'carretera'}],tl=timeline(points,paceTimeline(pace,[],{surfaces}));
const start=Date.UTC(2026,1,1,8),samples=[{d:0}],base={points,pace,tl,surfaces,start,samples,hasEle:true};
const woods=[{d0:0,d1:4000,wooded:true}],last=[{d0:2000,d1:4000,wooded:true}];
const forecast=(speed,from=0)=>({hourly:{time:[start/1000,start/1000+3600],
  wind_speed_10m:[speed,speed],wind_direction_10m:[from,from],temperature_2m:[15,15]}});
const close=(a,b,tol=1e-5)=>assert.ok(Math.abs(a-b)<tol,a+' vs '+b);

test('Opus aplica el abrigo por celda al viento frontal, de cola y lateral, sin cambiar la previsión',()=>{
  for(const from of [0,180,90]){
    const response=forecast(24,from);
    const run=forest=>motionStudy({...base,response,forest});
    const open=run(),all=run(woods),half=run(last);
    const equivalent=motionStudy({...base,response:forecast(24*FOREST_WIND,from)});
    close(all.timeline.moving,equivalent.timeline.moving);
    close(all.effects().wind,equivalent.effects().wind);
    assert.equal(open.timeline.t[100],half.timeline.t[100]);
    const [a,b,c]=[open,half,all].map(s=>s.timeline.moving);
    assert.ok(from===180?a<b&&b<c:a>b&&b>c);
    assert.equal(run([{d0:0,d1:4000,wooded:false}]).timeline.moving,a);
    assert.deepEqual(response,forecast(24,from));
  }
});

test('Astra MTB y MTB 2.0 aplican el abrigo al viento una sola vez y conservan la marcha en calma',()=>{
  for(const engine of [astraStudy,mtb2Study]){
    const run=(speed,forest)=>engine({...base,response:forecast(speed),forest}).timeline.moving;
    assert.ok(run(20)>run(20,woods));
    close(run(20,woods),run(20*FOREST_WIND));
    assert.equal(run(0),run(0,woods));
    assert.equal(engine(base).timeline.moving,engine({...base,forest:woods}).timeline.moving);
  }
});

test('Road 2.0 recibe los tramos de bosque del Planner y mantiene la caché del estudio',()=>{
  const input={track:{points,hasEle:true},tl,pace:{...pace,profile:'road_endurance',terrain:'road'},
    engine:'road',samples,start,response:forecast(20),surfaces:()=>surfaces,ground:()=>null};
  const run=forest=>parallelMotion({...input,forest,deps:[forest]});
  const open=run(),half=run(last);
  assert.equal(half,run(last));
  assert.equal(open.timeline.t[100],half.timeline.t[100]);
  assert.ok(open.timeline.moving>half.timeline.moving);
});

test('windDoubt recoge el abrigo tanto con el error típico como con la dispersión de las previsiones',()=>{
  const run=(speed,forest)=>motionStudy({...base,response:forecast(speed),forest});
  const open=run(18),all=run(20,woods);
  const members=Array.from({length:15},(_,i)=>[forecast(13+i)]);
  for(const options of [{lead:5},{start,points:samples,members}]){
    const a=windDoubt(open,options),b=windDoubt(all,options);
    assert.equal(b.count,options.members?.length??0);
    close(b.ms/a.ms,FOREST_WIND,.005);
  }
});

test('Astra en asfalto calcula el trabajo y la resistencia lateral según el bosque de cada segmento',()=>{
  const run=(scale,forest)=>precisionStudy({...base,forest,weather:[{d:0,wind:30*scale,windFrom:53,gust:40,
    rainProb:0,rel:{head:18*scale,cross:24*scale}}]});
  const open=run(1),all=run(1,woods),equivalent=run(FOREST_WIND);
  assert.ok(all.windMs>0&&all.windMs<open.windMs);
  close(all.windMs,equivalent.windMs);
  close(all.physics.work,equivalent.physics.work);
  const part=run(1,[{d0:1000,d1:2000,wooded:true}]);
  assert.equal(part.sectors[1].windMs,open.sectors[1].windMs);
  assert.ok(part.sectors[0].windMs>all.sectors[0].windMs&&part.sectors[0].windMs<open.sectors[0].windMs);
});
