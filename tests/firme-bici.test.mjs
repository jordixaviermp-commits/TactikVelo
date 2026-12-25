// La tierra no frena igual a todas las bicis: pesa el ancho del neumático (v152).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../logic.js';
import {GROUND_LOAD,SURFACE_PHYSICS,groundPhysics,surfaceModel,windingFactors} from '../lib/track.js';
const track=(km,ele=()=>300)=>R.buildTrack(Array.from({length:km*20+1},(_,i)=>({lat:41+i*50/111195,lon:0,ele:ele(i/20)})));
const pace=(profile,more={})=>({...R.migratePace({}),profile,terrain:R.BIKE_PROFILES[profile].terrain,...more});
const ride=(tr,profile,cls,more)=>R.timeline(tr.points,R.paceTimeline(pace(profile,more),[],{surfaces:cls?[{d0:0,d1:tr.distance,cls}]:[]}));
const zigzag=()=>{let lat=41,lon=0;const p=[{lat,lon,ele:300}];for(let i=0;i<200;i++){if(i%2)lat+=.00025;else lon+=.00033;p.push({lat,lon,ele:300});}return R.buildTrack(p);};

test('los recargos salen de las medidas de campo: exponentes 0,25, 0,51 y 1,00 según lo rota que esté la grava',()=>{
  const law=(mm,e)=>(57/mm)**e;
  for(const [terrain,mm] of [['road',28],['gravel',42]]){
    const {pista,sendero}=GROUND_LOAD[terrain];
    assert.ok(Math.abs(pista.drag-(law(mm,.25)+law(mm,.51))/2)<.03,terrain+' en pista');
    assert.ok(Math.abs(sendero.drag-law(mm,1))<.05,terrain+' en sendero');
  }
});
test('MTB es la referencia y en asfalto ninguna bici cambia',()=>{
  assert.equal(GROUND_LOAD.mtb,undefined);
  for(const [cls,q] of Object.entries(SURFACE_PHYSICS))assert.deepEqual(groundPhysics('mtb')[cls],{...q,grip:1,loose:cls==='carretera'?0:1});
  for(const terrain of ['road','gravel'])assert.deepEqual(groundPhysics(terrain).carretera,{...SURFACE_PHYSICS.carretera,grip:1,loose:0});
});
test('con los mismos vatios, la tierra cuesta más a la de carretera que a la Gravel, y a la Gravel más que a la MTB',()=>{
  const tr=track(20,k=>300+40*Math.sin(k));
  const same={intent:'custom',pFlat:160,pClimb:200,pDown:70};
  const ride=(t,profile,cls)=>R.timeline(t.points,R.paceTimeline(pace(profile,same),[],{surfaces:[{d0:0,d1:t.distance,cls}]}));
  for(const cls of ['pista','sendero']){
    const cost=k=>ride(tr,k,cls).moving/ride(tr,k,'carretera').moving;
    const [aero,road,gravel,mtb]=['road_aero','road_endurance','gravel','mtb'].map(cost);
    assert.ok(aero>gravel&&road>gravel&&gravel>mtb,cls+': '+[aero,road,gravel,mtb].map(x=>x.toFixed(3)).join(' · '));
  }
  // La aerodinámica ya no basta para ganar en tierra.
  assert.ok(ride(tr,'road_endurance','sendero').moving>ride(tr,'gravel','sendero').moving);
  assert.ok(ride(tr,'gravel','sendero').moving>ride(tr,'mtb','sendero').moving);
});
test('el neumático elegido se suma al recargo del firme',()=>{
  const tr=track(5),t=tyre=>ride(tr,'road_endurance','pista',tyre?{tyre}:{}).moving;
  assert.ok(t('fast')<t()&&t()<t('slow'));
});
test('bajando por tierra el tope baja poco a poco y en falso llano manda la potencia',()=>{
  const kmh=(k,g)=>{const tr=track(4,x=>1000-x*1000*g),t=ride(tr,k,'pista');return tr.distance*3600/t.moving;};
  const cap=SURFACE_PHYSICS.pista.vmax;
  assert.ok(Math.abs(kmh('road_endurance',.08)-cap*.72)<.6);
  assert.ok(Math.abs(kmh('gravel',.08)-cap*.9)<.6);
  assert.ok(Math.abs(kmh('mtb',.08)-cap)<.6);
  assert.ok(kmh('road_endurance',.03)>kmh('road_endurance',.08),'a mitad de pendiente aún no se aplica entero');
  assert.ok(kmh('road_endurance',.01)>kmh('road_endurance',0));
});
test('en curvas enlazadas de tierra la bici de carretera también pierde; en asfalto, no',()=>{
  const tr=zigzag();
  assert.ok([...windingFactors(tr.points)].some(x=>x<1));
  const straight=k=>track(Math.round(tr.distance/1000));
  const loss=cls=>{const a=ride(tr,'road_endurance',cls),b=ride(straight(),'road_endurance',cls);return (a.moving/tr.distance)/(b.moving/straight().distance);};
  assert.ok(loss('carretera')<1.02,'asfalto '+loss('carretera'));
  assert.ok(loss('pista')>1.15,'pista '+loss('pista'));
});
test('un tramo a medias entre asfalto y pista queda entre los dos, y sin firme conocido la de carretera sigue en asfalto',()=>{
  const m=surfaceModel(100,[{d0:0,d1:50,cls:'carretera'},{d0:50,d1:100,cls:'pista'}],'road');
  const {crr,loose,grip}=m.at(0,100),q=groundPhysics('road');
  assert.ok(Math.abs(crr-(q.carretera.crr+q.pista.crr)/2)<1e-12&&loose===.5&&Math.abs(grip-.86)<1e-12);
  const tr=track(5);
  assert.equal(ride(tr,'road_endurance',null).total,ride(tr,'road_endurance','carretera').total);
});
