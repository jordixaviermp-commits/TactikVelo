import test from 'node:test';
import assert from 'node:assert/strict';
import { gearEffect, gearKey, gearText, bikeGear, tyreOptions } from '../bike-setup.js';
import { normalizeGarage, routeProfile, snapshotBike, decideGarageSync } from '../rider-profile.js';
import { buildTrack, migratePace, paceTimeline, timeline, bikePhysics, BIKE_PROFILES, timeCalibrationKey } from '../logic.js';
import { motionStudy } from '../motion-engine.js';
import { mtbStudy } from '../mtb-engine.js';
import { mtbProfileKey } from '../mtb-history.js';
import { motionLearning } from '../motion-learning.js';

// Llano, subida y bajada, con curvas y los tres firmes.
const raw=[];let e=300;
for(let d=0;d<=24000;d+=20){const x=d%12000,g=x<4000?0:x<8000?.06:-.06;raw.push({lat:41+d/111195,lon:2+.0004*Math.sin(d/90),ele:e});e+=g*20;}
const track=buildTrack(raw),D=track.distance;
const surfaces=['carretera','pista','sendero','pista'].map((cls,i)=>({d0:D*i/4,d1:D*(i+1)/4,cls}));
const paceOf=(profile,more={})=>migratePace({intent:'z2',ftp:250,rider:72,bike:10,profile,...more});
const times=pace=>{
  const tl=timeline(track.points,paceTimeline(pace,[],{surfaces}));
  const out={central:tl.moving,sinFirme:timeline(track.points,paceTimeline(pace)).moving,motion:motionStudy({points:track.points,pace,surfaces}).timeline.moving};
  out.road=motionStudy({points:track.points,pace,surfaces,road:true}).timeline.moving;
  if(pace.profile==='mtb')out.mtb=mtbStudy({points:track.points,tl,pace,surfaces}).timeline.moving;
  return out;
};

test('sin elegir nada, el ritmo, las claves y la física son los de siempre',()=>{
  for(const profile of Object.keys(BIKE_PROFILES)){
    const p=paceOf(profile),bp=BIKE_PROFILES[profile];
    assert.equal(gearEffect(p),null);assert.equal(gearKey(p),'');assert.equal(gearText(p),'');
    assert.ok(!('tyre' in p)&&!('position' in p)&&!('descent' in p));
    assert.ok(!('ride' in paceTimeline(p)));
    assert.deepEqual([bikePhysics(p).cda,bikePhysics(p).crr],[bp.cda,bp.crr]);
    // Un valor desconocido equivale a «Normal».
    assert.deepEqual(times({...p,tyre:'x',position:'constructor',descent:{road:'toString'}}),times(p));
  }
  assert.ok(!timeCalibrationKey(paceOf('mtb')).includes('t.'));
});

test('cada opción mueve en el sentido esperado los motores de todas las bicis',()=>{
  for(const profile of Object.keys(BIKE_PROFILES)){
    const base=times(paceOf(profile));
    const compare=(more,sign)=>{
      const t=times(paceOf(profile,more));
      for(const k of Object.keys(base)){
        const change=(t[k]/base[k]-1)*sign;
        assert.ok(change>0&&change<.15,`${profile} ${k} ${JSON.stringify(more)} ${change}`);
      }
    };
    compare({tyre:'fast'},-1);compare({tyre:'slow'},1);
    compare({position:'upright'},1);compare({position:'low'},-1);compare({position:'aero'},-1);
    compare({descent:{road:'careful',dirt:'careful'}},1);
  }
});

test('la forma de bajar solo cambia las bajadas y distingue asfalto y tierra',()=>{
  const flat=buildTrack(raw.map(p=>({...p,ele:300}))),all=cls=>[{d0:0,d1:flat.distance,cls}];
  const go=(t,pace,cls)=>[timeline(t.points,paceTimeline(pace,[],{surfaces:all(cls)})).moving,motionStudy({points:t.points,pace,surfaces:all(cls)}).timeline.moving];
  const normal=paceOf('gravel'),dirt=paceOf('gravel',{descent:{dirt:'careful'}});
  assert.deepEqual(go(flat,dirt,'pista'),go(flat,normal,'pista'));
  assert.deepEqual(go(track,dirt,'carretera'),go(track,normal,'carretera'));
  go(track,dirt,'pista').forEach((ms,i)=>assert.ok(ms>go(track,normal,'pista')[i]));
});

const garage={rider:{ftp:245,mass:68.5,descent:{road:'careful',dirt:'fast'}},defaultId:'b-a',bikes:[
  {id:'b-a',name:'Carretera',profile:'road_aero',mass:8,tyre:'fast',position:'aero'},{id:'b-b',name:'Montaña',profile:'mtb',mass:11}]};
test('el garaje guarda los datos, la ruta los copia y cambiar de bici no arrastra los de la anterior',()=>{
  const g=normalizeGarage(garage);
  assert.deepEqual(normalizeGarage(JSON.parse(JSON.stringify(g))),g);
  const road=routeProfile(migratePace({}),g,g.bikes[0]);
  assert.deepEqual([road.tyre,road.position,road.descent],['fast','aero',{road:'careful',dirt:'fast'}]);
  assert.deepEqual(bikeGear(snapshotBike(g.bikes[0])),{tyre:'fast',position:'aero'});
  const reopened=migratePace(JSON.parse(JSON.stringify(road)));
  assert.deepEqual([reopened.tyre,reopened.position,reopened.descent],[road.tyre,road.position,road.descent]);
  const mtb=routeProfile(road,g,g.bikes[1]);
  assert.ok(!('tyre' in mtb)&&!('position' in mtb));assert.ok(mtb.descent);
  assert.ok(!('descent' in routeProfile(road,normalizeGarage({...garage,rider:{ftp:245}}),g.bikes[1])));
});
test('un perfil sin estos datos sigue igual al guardado en la nube',()=>{
  const old={rider:{ftp:245,mass:68},bikes:[{id:'b-a',name:'A',profile:'mtb',subtype:'Trail',mass:12,ftp:null,tires:''}],defaultId:'b-a'};
  assert.equal(JSON.stringify(normalizeGarage(old)),JSON.stringify(old));
  assert.equal(JSON.stringify(normalizeGarage({...old,rider:{...old.rider,descent:{road:'x'}},bikes:[{...old.bikes[0],tyre:'x',position:7}]})),JSON.stringify(old));
  assert.equal(decideGarageSync(normalizeGarage(old),{revision:'a',garage:normalizeGarage(old)},null).action,'download');
});

test('el aprendizaje no mezcla tiempos de otra configuración',()=>{
  const p=paceOf('mtb'),q=paceOf('mtb',{tyre:'fast',descent:{dirt:'careful'}});
  assert.notEqual(timeCalibrationKey(p),timeCalibrationKey(q));
  assert.equal(mtbProfileKey(q),mtbProfileKey(p)+':t.fast:d.careful');
  assert.match(mtbProfileKey(q),/^[a-z0-9:.]{1,160}$/);
  const ride=(at,realW)=>({at,end:at+1,m:{version:1,preset:2,profile:'mtb',intent:'z2',ftp:250,kg:82,routeMs:3.6e6,
    rows:[{kind:'flat',distance:9000,realMs:2e6,rawMs:1.8e6,predictedMs:1.8e6,baseMs:1.8e6,rawW:155,realW,elasticity:-.4}]}});
  const blind=[1,2,3,4,5].map(i=>ride(i,null)),power=[1,2,3,4,5].map(i=>ride(i,170));
  assert.ok(motionLearning(blind,p).time.flat>1);
  assert.equal(motionLearning(blind,q),null);
  assert.ok(motionLearning(power,p).time.flat>1);
  const other=motionLearning(power,q);
  assert.equal(other.time.flat,1);assert.ok(other.effort.flat>1);
  const old=list=>list.map(r=>({...r,m:{...r.m,preset:undefined}}));
  assert.equal(motionLearning(old(blind),p).time.flat,1);
  assert.equal(motionLearning(old(power),p).effort.flat,1);
});
test('las opciones de neumático dependen de la bici',()=>{
  assert.deepEqual(Object.keys(tyreOptions('mtb')),['','fast','slow']);
  assert.notEqual(tyreOptions('mtb').slow,tyreOptions('road_aero').slow);
});
