import test from 'node:test';
import assert from 'node:assert/strict';
import {trailDetails,trailLevel,trailRolling} from '../logic.js';
import {buildTrack,matchSurface,predictScenarios} from '../logic.js';
import {matchGround,motionStudy} from '../motion-engine.js';
import {astraStudy} from '../astra-engine.js';
import {mtbStudy} from '../mtb-engine.js';
const pace={profile:'mtb',terrain:'mtb',intent:'z2',ftp:270,rider:66,bike:12};
const unit=180/Math.PI/6371008.8;
function track(grade,tags,mtbTrail='auto',reverse=false){
  const t=buildTrack(Array.from({length:201},(_,i)=>({lat:41+(reverse?200-i:i)*5*unit,lon:1,ele:600+(reverse?200-i:i)*5*grade})));
  const ways=[{tags:{highway:'path', ...tags},geometry:[{lat:41,lon:1},{lat:41+1000*unit,lon:1}]}];
  const quality=[],surfaces=matchSurface(t.points,ways,0,t.distance,{quality}),ground=matchGround(t.points,ways,0,t.distance);
  return {points:t.points,pace:{...pace,mtbTrail},surfaces,ground,quality,noise:t.quality.noise,tl:predictScenarios(t.points,pace,{surfaces}).tl};
}

const engines=[astraStudy,motionStudy,mtbStudy];
const moving=(study,input)=>study(input).timeline.moving;
test('El material no declara un grado técnico y dos materiales no se fusionan',()=>{
  const {points}=track(0,{});
  const ways=['rock','mud','gravel','compacted','gravel'].map((surface,i)=>({
    tags:{highway:'path',surface},geometry:[0,1].map(j=>({lat:41+200*(j+i)*unit,lon:1}))
  }));
  const quality=[],surfaces=matchSurface(points,ways,0,1000,{quality});
  assert.deepEqual(surfaces,[{d0:0,d1:1000,cls:'sendero'}]);
  assert.deepEqual(quality.map(x=>[x.material,x.d0,x.d1,x.q]),ways.map(({tags},i)=>[tags.surface,i*200,(i+1)*200,'']));
  assert.deepEqual(matchGround(points,ways,0,1000),quality.map(x=>({...x,k:'s'})));
  assert.equal(trailDetails({highway:'path',surface:'unknown'}),null);
  assert.equal(trailRolling('unknown'),0);
  assert.equal(trailDetails({highway:'track',surface:'mud'}),null);
  assert.equal(trailDetails({highway:'path',surface:'asphalt'}),null);
});

test('Variación acotada de rodadura en senderos sin grado y sin duplicar la dificultad',()=>{
  const routes=['compacted','gravel','rock','mud'].map(surface=>track(0,{surface}));
  const plain=track(0,{}), graded=track(0,{'mtb:scale':'2'}),rock=track(0,{'mtb:scale':'2',surface:'rock'});
  for(const study of engines){
    const t=routes.map(input=>moving(study,input)),base=moving(study,plain);
    assert.ok(t.every((ms,i)=>Math.abs(ms/base-1)<.04&&(!i||ms>t[i-1])),study.name);
    assert.equal(moving(study,graded),moving(study,rock));
  }
  for(const profile of ['gravel','road_endurance']){
    const ride=r=>moving(motionStudy,{...r,pace:{...r.pace,profile,terrain:profile==='gravel'?'gravel':'road'}});
    assert.equal(ride(routes[0]),ride(routes[3]));
  }
});

test('La escala de subida se aplica en su sentido, sin el grado de bajada ni el material',()=>{
  const tags={highway:'path','mtb:scale':'0','mtb:scale:uphill':'1;3+',surface:'mud'};
  const hard=trailDetails(tags);
  assert.equal(trailLevel(hard,.09),'veryTechnical');
  assert.equal(trailLevel(hard,-.09),'flow');
  assert.equal(trailLevel(hard,.005),'flow');
  assert.equal(trailLevel(trailDetails({...tags,'mtb:scale:uphill':'6'}),.09),'');
  assert.equal(trailLevel(trailDetails({...tags,'mtb:scale:uphill':'bad',smoothness:'horrible'}),.08),'technical');
  assert.equal(trailLevel({q:'technical'},.08),'technical','calidad histórica');
  const up=track(.08,tags), down=track(.08,tags,'auto',true);
  const ascentOnly=track(.08,{'mtb:scale:uphill':'3'}),downOnly=track(.08,{'mtb:scale':'0'},'auto',true);
  for(const study of engines){
    assert.equal(moving(study,down),moving(study,downOnly));
    assert.equal(moving(study,up),moving(study,ascentOnly));
  }
  assert.ok(astraStudy(up).roughM>990);
  assert.equal(astraStudy(down).roughM,0);
  assert.ok(mtbStudy(up).osm.levels.veryTechnical>990);
  assert.ok(mtbStudy(down).osm.levels.flow>990);
  assert.equal(astraStudy({...up,hasEle:false}).roughM,0);
  assert.equal(astraStudy({...up,noise:5}).roughM,0);
});

test('La elección del ciclista prevalece sobre material y sentido',()=>{
  const a=track(.06,{'mtb:scale':'3','mtb:scale:uphill':'4',surface:'rock'},'flow');
  const b=track(.06,{surface:'compacted'},'flow'),plain=track(.06,{},'flow');
  for(const study of engines){
    assert.equal(moving(study,a),moving(study,b),study.name);
    assert.equal(moving(study,a),moving(study,plain),study.name);
  }
});
