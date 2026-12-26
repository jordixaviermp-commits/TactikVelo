import test from 'node:test';
import assert from 'node:assert/strict';
import {astraStudy} from '../astra-engine.js';
import {buildTrack,paceTimeline,rideLoad,timeline} from '../logic.js';

const pace={profile:'mtb',terrain:'mtb',intent:'z2',ftp:265,rider:68,bike:12};
const walls=(d,len=64)=>Math.min(d%(2*len),2*len-d%(2*len))*.15;
const close=(a,b,tol=.001)=>assert.ok(Math.abs(a-b)<tol,a+' frente a '+b);
function fixture(step=4,elevation=walls,keep=()=>true){
  const raw=Array.from({length:1920/step+1},(_,i)=>i*step).filter(keep)
    .map(d=>({lat:d/111195,lon:0,ele:600+elevation(d)}));
  const {points,distance,quality}=buildTrack(raw);
  const surfaces=[{d0:0,d1:distance,cls:'sendero'}];
  const tl=timeline(points,paceTimeline(pace,[],{surfaces}));
  return {points,tl,pace,surfaces,noise:quality.noise};
}

test('Astra MTB recupera las rampas cortas cuando el propio sube-baja eleva el ruido general',()=>{
  const data=fixture(),before=structuredClone(data);
  // Quince muros de 64 m al 15 % y sus descensos, sin ruido instrumental.
  const automatic=astraStudy(data),clean=astraStudy({...data,noise:0});
  assert.ok(data.noise>3);
  assert.ok(automatic.climbM>960*.65&&automatic.climbM<=960);
  close(automatic.timeline.moving/clean.timeline.moving,1,.02);
  close(rideLoad(automatic.timeline.seg).kJ/rideLoad(clean.timeline.seg).kJ,1,.02);
  assert.deepEqual(data,before);
  const fixed=astraStudy({...data,pace:{...pace,efforts:[{d0:0,d1:2000,w:176}]}});
  assert.ok(fixed.timeline.seg.w.every(w=>w<=176.01));
});

test('La estimación del relieve se mantiene al cambiar la densidad de muestras útiles',()=>{
  const study=step=>astraStudy(fixture(step,d=>walls(d,80)));
  const dense=study(2);
  for(const step of [4,5,8,10]){
    const ride=study(step);
    close(ride.climbM,dense.climbM,25);
    close(ride.timeline.moving/dense.timeline.moving,1,.02);
    close(rideLoad(ride.timeline.seg).kJ/rideLoad(dense.timeline.seg).kJ,1,.02);
  }
});

test('Una ladera larga, un muro aislado y un solo cambio de rasante conservan el filtro general',()=>{
  for(const elevation of [
    d=>.14*Math.max(0,Math.min(1440,d-240)),
    d=>.15*Math.max(0,Math.min(64,d-480)),
    d=>.15*Math.max(0,Math.min(d-640,768-d)),
    d=>walls(d,240)
  ]){
    const data={...fixture(4,elevation),noise:4.5};
    // Las mismas cotas sin muestras crudas usan siempre la ventana general.
    const points=data.points.map(({ele,...p})=>({...p,es:ele}));
    const general=astraStudy({...data,points}),real=astraStudy(data);
    assert.deepEqual(real.timeline,general.timeline);
    close(real.climbM,general.climbM);
  }
});

test('Picos, escalones del GPS y oscilaciones rápidas en llano no dibujan muros',()=>{
  for(const elevation of [
    d=>d%32===0?10:0,
    d=>Math.floor(d/96)%2?6:0,
    d=>4*Math.sin(d*1.72),
    d=>d%8?3:-3
  ])assert.equal(astraStudy(fixture(4,elevation)).climbM,0);
  assert.equal(astraStudy({...fixture(),hasEle:false}).climbM,0);
});

test('Los huecos y las cotas dispersas no se validan con alturas interpoladas',()=>{
  const sparse=astraStudy(fixture(32));
  const gap=astraStudy(fixture(4,walls,d=>d<=640||d>=1280||d%32===0));
  const full=astraStudy(fixture());
  assert.ok(sparse.climbM<50);
  assert.ok(gap.climbM>full.climbM*.5&&gap.climbM<full.climbM*.8);
  const series=fixture(4,d=>walls(d,80));
  assert.ok(series.noise>=4);
  const quality=[{d0:0,d1:2000,q:'flow',uphill:'technical'}];
  const ride=astraStudy({...series,quality});
  assert.ok(ride.uphillGradeM>700&&ride.uphillGradeM<1000);
  close(ride.uphillGradeM,ride.roughM);
  close(ride.gradedTrailM,ride.trailM);
  const missing=astraStudy({...series,quality,hasEle:false});
  assert.equal(missing.uphillGradeM,0);
});

test('El resumen de sendero cuenta solo los grados y materiales usados en ese sentido',()=>{
  const ground=[
    {d0:0,d1:101,k:'s'},
    {d0:101,d1:180,k:'d'},
    {d0:180,d1:303,k:'s',q:'',material:'rock'},
    {d0:303,d1:411,k:'s',q:'normal',uphill:'technical',material:'mud'},
    {d0:411,d1:550,k:'e',q:'veryTechnical',uphill:''},
    {d0:550,d1:2000,k:'a'}
  ];
  const up=fixture(4,d=>d*.06),down=fixture(4,d=>-d*.06);
  const ride=astraStudy({...up,ground}),reverse=astraStudy({...down,ground});
  close(ride.trailM,550);
  close(ride.gradedTrailM,79+108);
  close(ride.uphillGradeM,108);
  close(ride.materialTrailM,123);
  close(reverse.gradedTrailM,79+108+139);
  close(reverse.uphillGradeM,0);
  close(reverse.materialTrailM,123);
  const manual=astraStudy({...up,ground,pace:{...pace,mtbTrail:'flow'}});
  close(manual.trailM,550);
  for(const k of ['gradedTrailM','uphillGradeM','materialTrailM'])assert.equal(manual[k],0);
});
