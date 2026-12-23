import {readFileSync} from 'node:fs';
import {bookEvents} from '../book.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../logic.js';
import { mtbStudy } from '../mtb-engine.js';
import { motionStudy, motionSnapshot } from '../motion-engine.js';
import { mobilePlan } from '../en-ruta-plan.js';

// 5 km llanos, 4 km al 6 %, 3 km de bajada y otros 3 km al 5 %.
const track=(()=>{
  const pts=[];let ele=100;
  for(let d=0;d<=15000;d+=25){
    pts.push({lat:41+d/111200,lon:1,ele});
    ele+=25*(d<5000?0:d<9000?.06:d<12000?-.05:.05);
  }
  return R.buildTrack(pts);
})();
const P=track.points,pace=R.migratePace({intent:'z2',ftp:250,profile:'road_endurance'});
const run=(p,opts={})=>R.timeline(P,R.paceTimeline(p,[],opts));
const mean=(tl,start,end)=>R.climbWatts(P,tl.seg,{start,end});

test('una subida con potencia propia solo cambia esa subida',()=>{
  const climbs=[{d0:5000,d1:9000,k:'sweet'}],base=run(pace),own=run(R.resolveClimbs({...pace,climbs}));
  assert.ok(Math.abs(mean(own,5200,8800)-225)<1.5);
  assert.ok(Math.abs(mean(own,12300,14900)-mean(base,12300,14900))<.01);
  assert.ok(own.total<base.total);
  assert.ok(Math.abs(R.timeAt(P,own.t,4950)-R.timeAt(P,base.t,4950))<1);
  assert.deepEqual(run(R.resolveClimbs(pace)).t,base.t);
});
test('la zona sigue al FTP y los vatios fijos no; la fatiga no los rebaja',()=>{
  const zone=R.resolveClimbs({...pace,ftp:300,climbs:[{d0:1,d1:2,k:'tempo'},{d0:3,d1:4,w:240}]}).efforts;
  assert.deepEqual(zone.map(e=>e.w),[252,240]);
  const tired={...pace,drift:{on:true,pct:20,afterH:.5,afterKm:10},climbs:[{d0:12000,d1:15000,w:240}]};
  assert.ok(Math.abs(mean(run(R.resolveClimbs(tired)),12300,14900)-240)<1);
});
test('el sentido y el tramo sitúan cada subida; lo inválido se descarta',()=>{
  const p={...pace,climbs:[{d0:5000,d1:9000,k:'z2'}]};
  assert.equal(R.resolveClimbs(p,{rev:true}),p);
  assert.deepEqual(R.resolveClimbs(p,{off:4000}).efforts,[{d0:1000,d1:5000,w:185}]);
  assert.deepEqual(R.climbPower([{d0:5,d1:1,w:200},{d0:0,d1:9,k:'custom'},{d0:0,d1:9,k:'constructor'},null,{d0:0,d1:9,w:9999}]),[{d0:0,d1:9,rev:false,w:600}]);
  assert.deepEqual(R.migratePace(p).climbs,[{d0:5000,d1:9000,rev:false,k:'z2'}]);
  assert.equal('climbs' in R.migratePace(pace),false);
});
test('el motor de celdas respeta los vatios elegidos, sin fatiga ni ajuste aprendido',()=>{
  const drift={on:true,pct:20,afterH:.1,afterKm:1};
  for(const profile of ['road_endurance','mtb']){
    const base={...pace,profile,drift},study=p=>motionStudy({points:P,pace:R.resolveClimbs(p),learning:{effort:{climb:.8}}});
    const plain=study(base),own=study({...base,climbs:[{d0:5000,d1:9000,w:240}]});
    const watts=s=>{const ds=s.track.ds,a=Math.round(5300/ds),b=Math.round(8700/ds);return (s.run.J[b]-s.run.J[a])/(s.run.T[b]-s.run.T[a])};
    assert.ok(Math.abs(watts(own)-240)<1,profile+' '+watts(own));
    assert.ok(watts(plain)<200);
    assert.ok(own.timeline.total<plain.timeline.total);
    assert.ok(motionSnapshot(own).elasticity.up<0);
  }
});
test('los horarios central, conservador y MTB respetan los vatios elegidos',()=>{
  const p=R.resolveClimbs({...pace,profile:'mtb',terrain:'mtb',climbs:[{d0:5000,d1:9000,w:230}]});
  const s=R.predictScenarios(P,p,{start:0});
  for(const tl of [s.tl,s.slow])assert.ok(Math.abs(mean(tl,5200,8800)-230)<1.5);
  const study=mtbStudy({points:P,tl:s.tl,pace:p,surfaces:[],hasEle:true,noise:0});
  assert.ok(Math.abs(mean(study.timeline,5200,8800)-230)<3);
});
test('el enlace compartido conserva la potencia de cada subida',async()=>{
  const code=await R.encodePlan({name:'X',start:0,pace:{...pace,climbs:[{d0:5000,d1:9000,rev:false,k:'sweet'}]}},P);
  const [c]=(await R.decodePlan(code)).pace.climbs;
  assert.equal(c.k,'sweet');assert.ok(Math.abs(c.d0-5000)<60&&Math.abs(c.d1-9000)<60);
});
test('Mi roadbook añade subidas, muros y viento a los puntos de En ruta, sin cambiarlos',()=>{
  const meals=[{i:0,d:3000,items:[{kind:'gel',name:'Gel',n:1,hc:50}]},{i:1,d:3000,items:[{kind:'bebida',name:'Agua',n:1}]}];
  const book={climbs:[{i:0,start:5000,end:9000,name:'Coll'}],walls:[{i:0,start:6000,end:6300,name:'Muro'}],wind:{stretches:[{from:1000,to:4000}]}};
  const route={points:P,mobileMeals:meals,book};
  assert.deepEqual(mobilePlan(route).map(p=>p.kind),['start','food','drink','finish']);
  const events=bookEvents(route);
  assert.deepEqual(events.map(p=>p.kind),['start','wind','food','drink','climb','wall','finish']);
  // Cada toma sabe cuál es en el plan, aunque dos coincidan en el mismo km.
  assert.deepEqual(events.filter(p=>p.i!==undefined).map(p=>[p.kind,p.i]),[['food',0],['drink',1]]);
});
test('En ruta no depende de Mi roadbook',()=>{
  for(const f of ['race-mobile.js','en-ruta-view.js','en-ruta-map.js','en-ruta-plan.js','en-ruta-nav.js','en-ruta-paths.js','css/race-mobile.css']){
    const src=readFileSync(new URL('../'+f,import.meta.url),'utf8');
    assert.doesNotMatch(src,/\bbook\b|book[-.]/i,f+' es la pantalla de respaldo en marcha: los cambios de Mi roadbook van en book*.js');
  }
});
