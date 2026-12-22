import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTrack, migratePace, predictScenarios, terrainCalibrationKey, timeCalibrationKey, timeCalibration } from '../logic.js';
import { mtbStudy } from '../mtb-engine.js';
import { withMtbTrail } from '../mtb-planner.js';

// Geometrías sintéticas en metros. Se conservan las pendientes al cambiar la
// frecuencia de muestreo. Ni los umbrales de potencia ni el recorrido dependen
// de una actividad concreta.
const pace={profile:'mtb',terrain:'mtb',intent:'z2',ftp:270,rider:66,bike:12};
const unit=180/Math.PI/6371008.8;
function track({step=25,count=80,slope=()=>0,heading=()=>0,cls='pista',sections,profile=pace}={}){
  let x=0,y=0,z=300;
  const raw=Array.from({length:count+1},(_,i)=>{
    if(i){
      const theta=heading(i)*Math.PI/180;
      x+=step*Math.cos(theta);y+=step*Math.sin(theta);z+=step*slope(i);
    }
    return {lat:y*unit,lon:x*unit,ele:z};
  });
  const {points,distance,quality}=buildTrack(raw);
  const surfaces=sections??[{d0:0,d1:distance,cls}];
  const {tl}=predictScenarios(points,profile,{surfaces});
  return {points,tl,pace:profile,surfaces,noise:quality.noise};
}
const study=(input,trail='auto',options={})=>mtbStudy({...input,pace:withMtbTrail(input.pace,trail),...options});
const close=(a,b,tol=.001)=>assert.ok(Math.abs(a-b)<tol,a+' vs '+b);

test('Un repecho con tres o más cotas aporta esfuerzo incluso en un track espaciado',()=>{
  const slopes=[.06,.10,.14].map(g=>track({slope:i=>i>10&&i<=18?g:0}));
  const runs=slopes.map(input=>study(input));
  const peaks=runs.map(q=>Math.max(...q.timeline.seg.w));
  assert.ok(peaks[0]>slopes[0].tl.seg.w[13]);
  assert.ok(peaks[0]<peaks[1] && peaks[1]<peaks[2] && peaks[2]<=1.1*pace.ftp);
  assert.equal(runs[2].ramps.length,0);
  assert.equal(runs[2].gradeReliable,false);
  assert.ok(runs[2].walls.metres>0 && runs[2].walls.ms>0);
  assert.ok(runs[2].walls.watts>slopes[2].tl.seg.w[13]);
  assert.equal(runs[0].walls.metres,0);
  assert.equal(study(slopes[2],'auto',{noise:9}).walls.metres,0);
  assert.equal(study(track({step:150,slope:()=>.13})).walls.metres,0);
  const plain=track({slope:()=>.12,profile:{...pace,ftp:null}});
  assert.deepEqual(study(plain).timeline.seg.w,plain.tl.seg.w);
});

test('El esfuerzo extra cae en una subida larga y reaparece tras el descanso',()=>{
  const input=track({step:20,count:140,slope:i=>i<61 || i>105 ? .115 : 0});
  const result=study(input),w=result.timeline.seg.w;
  assert.ok(w[5]>w[48]+20);
  assert.ok(w[110]>w[48]+20);
  const mild=study(track({profile:{...pace,ftp:210},step:20,count:140,slope:i=>i<61 || i>105 ? .115 : 0}));
  assert.ok(mild.timeline.seg.w[5]<w[5]);
  assert.equal(result.timeline.moving,result.timeline.seg.dt.reduce((a,b)=>a+b,0));
});

test('La dificultad solo restringe las bajadas de sendero y mantiene los vatios manuales',()=>{
  const profile={...pace,intent:'custom',pFlat:160,pClimb:210,pDown:45};
  const input=track({cls:'sendero',slope:i=>i<30 ? .12 : i>50 ? -.10 : 0,profile});
  const original=JSON.stringify(input);
  const [normal,technical,rough]=['auto','technical','veryTechnical'].map(d=>study(input,d));
  const seg=rough.timeline.seg;
  assert.ok(seg.w.every((w,i)=>w<=input.tl.seg.w[i] && w>=0));
  close(normal.timeline.seg.dt[12],seg.dt[12]);
  close(normal.timeline.seg.dt[40],seg.dt[40]);
  assert.ok(normal.timeline.seg.dt[65]<technical.timeline.seg.dt[65]);
  assert.ok(technical.timeline.seg.dt[65]<seg.dt[65]);
  close(rough.trail.metres,input.points.at(-1).d);
  close(rough.trail.ms,rough.timeline.moving);
  assert.equal(JSON.stringify(input),original);
  for(const cls of ['carretera','pista','']){
    const other=track({cls,slope:()=>-.11});
    assert.deepEqual(study(other,'veryTechnical').timeline,study(other).timeline);
    assert.equal(study(other).trail.metres,0);
  }
});

test('Los bordes de sendero entre puntos y las superposiciones no suman dos veces',()=>{
  const input=track({step:25,count:40,sections:[
    {d0:0,d1:212,cls:'pista'}, {d0:205,d1:612,cls:'sendero'},
    {d0:600,d1:715,cls:'sendero'}, {d0:815,d1:881,cls:'sendero'}
  ]});
  const normal=study(input);
  close(normal.trail.metres,569);
  let ms=0;
  for(let i=0;i<40;i++){
    const metres=[...Array(25).keys()].filter(j=>{const x=i*25+j;return x>=212&&x<715 || x>=815&&x<881;}).length;
    ms+=metres/25*normal.timeline.seg.dt[i];
  }
  close(ms,normal.trail.ms,.01);
  const flow=study(input,'flow');
  assert.ok(flow.trail.ms<normal.trail.ms);
  assert.ok(flow.trail.ms<=flow.timeline.moving);
});

test('La geometría distingue curvas aisladas y enlazadas incluso sin etiquetas de firme',()=>{
  const heading=i=>Math.floor(i/2)%2?26:-26;
  const straight=track({sections:[],slope:()=>-.06});
  const one=track({sections:[],slope:()=>-.06,heading:i=>i>40?90:0});
  const winding=track({sections:[],slope:()=>-.06,heading});
  const slow=study(winding),single=study(one);
  assert.ok(single.timeline.moving>study(straight).timeline.moving);
  assert.ok(slow.timeline.moving>single.timeline.moving && slow.windingM>0);
  assert.equal(single.windingM,0);
  assert.equal(slow.trail.metres,0);
  assert.ok(slow.sectors.every(s=>s.level==='baja'));
  assert.ok(slow.timeline.seg.w.every(w=>w>=0 && w<=1.1*pace.ftp));
  const roll=study(track({sections:[],slope:()=>-.18,heading}));
  assert.equal(Math.max(...roll.timeline.seg.w),0);
});

test('La elección se conserva por ruta. Auto, gravel y carretera mantienen las claves anteriores',()=>{
  const key=timeCalibrationKey(pace);
  const hard={...pace,mtbTrail:'veryTechnical'};
  const samples=[1,2,3].map(i=>({id:String(i),key:terrainCalibrationKey(hard),ratio:1.10,terrain:{sendero:1.10}}));
  assert.equal(migratePace(hard).mtbTrail,'veryTechnical');
  close(timeCalibration(samples,hard).terrain.sendero,1.05);
  assert.deepEqual(timeCalibration(samples,pace).terrain,{});
  assert.equal(timeCalibrationKey({...pace,mtbTrail:'auto'}),key);
  assert.equal(migratePace({...pace,mtbTrail:'?' }).mtbTrail,undefined);
  for(const profile of ['road_endurance','gravel']){
    const p={...pace,profile,terrain:profile==='gravel'?'gravel':'road'};
    assert.equal(migratePace({...p,mtbTrail:'technical'}).mtbTrail,undefined);
    assert.equal(timeCalibrationKey({...p,mtbTrail:'technical'}),timeCalibrationKey(p));
    const {points,surfaces}=track({profile:p});
    assert.deepEqual(predictScenarios(points,p,{surfaces}),predictScenarios(points,{...p,mtbTrail:'technical'},{surfaces}));
  }
});
