import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTrack, matchSurface, predictScenarios, wayDifficulty } from '../logic.js';
import { mtbStudy } from '../mtb-engine.js';
import { withMtbTrail } from '../mtb-planner.js';

const pace={profile:'mtb',terrain:'mtb',intent:'z2',ftp:270,rider:66,bike:12};
const unit=180/Math.PI/6371008.8;
function track(slope,cls){
  let ele=900;
  const t=buildTrack(Array.from({length:201},(_,i)=>({lat:41+i*10*unit,lon:1,ele:ele+=i?10*slope:0})));
  const surfaces=[{d0:0,d1:t.distance,cls}];
  return {points:t.points,pace,surfaces,noise:t.quality.noise,tl:predictScenarios(t.points,pace,{surfaces}).tl};
}
const run=(input,quality,trail='auto')=>mtbStudy({...input,quality,pace:withMtbTrail(pace,trail)});

test('Lee la dificultad MTB de OpenStreetMap sin inventar la que falta',()=>{
  const path=t=>wayDifficulty({highway:'path',...t}), road=t=>wayDifficulty({highway:'track',...t});
  assert.deepEqual(['0','1','2','3','6'].map(v=>path({'mtb:scale':v})),['flow','normal','technical','veryTechnical','veryTechnical']);
  assert.equal(path({'mtb:scale':'0+'}),'flow');
  assert.equal(path({'mtb:scale':'1;2'}),'technical');
  assert.equal(path({'mtb:scale':'1',smoothness:'horrible'}),'normal');
  assert.equal(path({smoothness:'horrible'}),'technical');
  for(const t of [{},{'mtb:scale':'yes'},{sac_scale:'demanding_mountain_hiking'},{smoothness:'bad'}])assert.equal(path(t),'');
  assert.deepEqual(['grade2','grade3','grade4','grade5'].map(tracktype=>road({tracktype})),['','','rough','broken']);
  assert.equal(road({tracktype:'grade5',smoothness:'intermediate'}),'');
  assert.equal(road({tracktype:'grade2',smoothness:'very_bad'}),'rough');
  assert.equal(wayDifficulty({highway:'residential',smoothness:'horrible'}),'');
});

test('La dificultad se recoge aparte y no parte ni cambia los tramos de firme',()=>{
  const {points}=track(0,'sendero'),end=points.at(-1).d;
  const way=(a,b,scale)=>({tags:{highway:'path',...(scale?{'mtb:scale':scale}:{})},geometry:[a,b].map(d=>({lat:41+d*unit,lon:1}))});
  const ways=[way(0,500,'0'),way(500,1000,'3'),way(1000,2000)];
  const quality=[],segs=matchSurface(points,ways,0,end,{quality});
  assert.deepEqual(segs,matchSurface(points,ways,0,end));
  assert.equal(segs.length,1);
  assert.deepEqual(quality.map(s=>[Math.round(s.d0),Math.round(s.d1),s.q]),[[0,500,'flow'],[500,1000,'veryTechnical']]);
});

test('Auto aplica la dificultad solo en sus metros y la elección manual manda',()=>{
  const input=track(-.10,'sendero'),end=input.points.at(-1).d,original=JSON.stringify(input);
  const plain=run(input,[]),half=run(input,[{d0:0,d1:end/2,q:'veryTechnical'}]),hard=run(input,[],'veryTechnical');
  assert.equal(half.timeline.seg.dt[40],hard.timeline.seg.dt[40]);
  assert.ok(half.timeline.seg.dt[40]>plain.timeline.seg.dt[40]);
  assert.equal(half.timeline.seg.dt[160],plain.timeline.seg.dt[160]);
  assert.ok(Math.abs(half.osm.trail-end/2)<11);
  assert.deepEqual(run(input,[{d0:0,d1:end,q:'normal'}]).timeline,plain.timeline);
  assert.deepEqual(run(input,[{d0:0,d1:end,q:'veryTechnical'}],'flow').timeline,run(input,[],'flow').timeline);
  assert.deepEqual(run(input,[{d0:0,d1:end,q:'rough'},{d0:5,d1:9,q:'x'},null]).timeline,plain.timeline);
  assert.equal(JSON.stringify(input),original);
});

test('Una pista blanda o rota rueda peor sin gastar más vatios ni afectar al asfalto',()=>{
  for(const slope of [0,.06]){
    const input=track(slope,'pista'),end=input.points.at(-1).d;
    const [normal,rough,broken]=['','rough','broken'].map(q=>run(input,[{d0:0,d1:end,q}]));
    assert.ok(normal.timeline.moving<rough.timeline.moving && rough.timeline.moving<broken.timeline.moving);
    assert.ok(broken.timeline.moving<normal.timeline.moving*1.2);
    assert.deepEqual(broken.timeline.seg.w,normal.timeline.seg.w);
    assert.ok(Math.abs(broken.osm.track-end)<.01);
  }
  const road=track(0,'carretera');
  assert.deepEqual(run(road,[{d0:0,d1:2000,q:'broken'}]).timeline,run(road,[]).timeline);
});

test('Sin camino en el mapa se calcula como sendero, sin declararlo sendero ni aprender',()=>{
  const input=track(-.10,''),end=input.points.at(-1).d,gap=[{d0:0,d1:end,q:'unmapped'}];
  const unknown=run(input,[]),open=run(input,gap),trail=run(track(-.10,'sendero'),[]);
  assert.ok(open.timeline.moving>unknown.timeline.moving);
  assert.ok(Math.abs(open.timeline.moving/trail.timeline.moving-1)<.03);
  assert.ok(run(input,gap,'veryTechnical').timeline.moving>open.timeline.moving);
  assert.equal(open.trail.metres,0);
  assert.ok(Math.abs(open.osm.unmapped-end)<.01);
  assert.ok(open.sectors.every(s=>s.level==='baja'));
  const known=track(-.10,'pista');
  assert.deepEqual(run(known,gap).timeline,run(known,[]).timeline);
});

test('En MTB el asfalto rueda peor que en carretera y mejor que la pista',()=>{
  for(const slope of [0,.06]){
    const road=track(slope,'carretera'),study=run(road,[]);
    assert.ok(study.timeline.moving>road.tl.moving);
    assert.ok(study.timeline.moving<run(track(slope,'pista'),[]).timeline.moving);
  }
});

test('La rampa por sendero no arrastra el recorte de velocidad del llano',()=>{
  const ratio=slope=>run(track(slope,'sendero'),[]).timeline.moving/run(track(slope,'pista'),[]).timeline.moving;
  assert.ok(ratio(.12)<1.15);
  assert.ok(ratio(.12)<ratio(.05) && ratio(.05)<ratio(0));
});
