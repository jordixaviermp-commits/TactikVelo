import test from 'node:test';
import assert from 'node:assert/strict';
import {ensemblePoints,ensembleUrl,ensembleMembers} from '../wind-ensemble.js';
import {motionStudy,windDoubt} from '../motion-engine.js';
import {arrivalMargin,motionPanel} from '../motion-planner.js';
import {buildTrack,timeline,paceTimeline} from '../logic.js';

const DAY=864e5,start=Date.UTC(2026,5,10,8),unit=180/Math.PI/6371008.8;
const pace={profile:'road_endurance',terrain:'road',intent:'z2',ftp:220,pFlat:140,pClimb:170,pDown:60,rider:72,bike:9,ok:{},drift:{on:false}};
const north=buildTrack(Array.from({length:601},(_,i)=>({lat:41+i*100*unit,lon:1,ele:200}))),P=north.points;
const back=buildTrack(Array.from({length:601},(_,i)=>({lat:41+(300-Math.abs(i-300))*100*unit,lon:1+(i>300?.0001:0),ele:200})));
const time=Array.from({length:48},(_,i)=>start/1000-8*3600+i*3600);
const wind=(speed,from)=>({hourly:{time,wind_speed_10m:time.map(()=>speed),wind_direction_10m:time.map(()=>from),temperature_2m:time.map(()=>18)}});
const ends=t=>[{d:0},{d:t.points.at(-1).d}];
const study=(t,w)=>motionStudy({points:t.points,pace,surfaces:[{d0:0,d1:1e9,cls:'carretera'}],samples:ends(t),response:w?[w,w]:null,start});
const group=f=>Array.from({length:40},(_,i)=>{const w=f(i);return [w,w];});

test('pide pocos puntos y elige modelo según los días que faltan',()=>{
  const all=Array.from({length:40},(_,i)=>({lat:41,lon:i/100,d:i}));
  const pts=ensemblePoints(all);
  assert.deepEqual([pts.length,pts[0].d,pts.at(-1).d],[8,0,39]);
  const url=days=>ensembleUrl(pts,start+days*DAY,4*36e5,start);
  assert.match(url(2),/models=icon_seamless/);
  assert.match(url(9),/models=ecmwf_ifs025/);
  assert.equal(url(15),'');
  assert.equal(url(-2),'');
});

test('separa las previsiones y descarta respuestas incompletas',()=>{
  const hourly={time};
  for(let i=0;i<40;i++){const s=i?'_member'+String(i).padStart(2,'0'):'';hourly['wind_speed_10m'+s]=time.map(()=>i);hourly['wind_direction_10m'+s]=time.map(()=>0);}
  const m=ensembleMembers([{hourly},{hourly}]);
  assert.deepEqual([m.length,m[7].length,m[7][1].hourly.wind_speed_10m[0]],[40,2,7]);
  assert.equal(ensembleMembers({error:true}),null);
  assert.equal(ensembleMembers({hourly:{time,wind_speed_10m:time,wind_direction_10m:time}}),null);
});

test('la duda coincide con repetir la simulación y crece con el desacuerdo',()=>{
  const s=study(north,wind(12,0)),o={points:ends(north),start,lead:1};
  const calm=windDoubt(s,{...o,members:group(()=>wind(12,0))}),wide=windDoubt(s,{...o,members:group(i=>wind(6+i*12/39,0))});
  assert.equal(calm.count,40);
  assert.ok(wide.ms>calm.ms*1.3);
  const full=Array.from({length:40},(_,i)=>study(north,wind(6+i*12/39,0)).timeline.moving),mean=full.reduce((a,b)=>a+b)/40;
  const sd=Math.sqrt(full.reduce((a,b)=>a+(b-mean)**2,0)/39),direct=Math.sqrt((wide.ms/1.28)**2-(calm.ms/1.28)**2);
  assert.ok(Math.abs(direct/sd-1)<.1,direct+' / '+sd);
});

test('sin conjunto crece con los días que faltan y la ida y vuelta duda menos',()=>{
  const one=study(north,wind(12,0)),two=study(back,wind(12,0)),at=(s,lead)=>windDoubt(s,{lead}).ms;
  assert.ok(at(one,6)>at(one,1)*2);
  assert.ok(at(two,1)<at(one,1)*.5);
  assert.equal(windDoubt(study(north,null),{lead:3}),null);
});

test('el margen solo se amplía y el panel dice de dónde sale',()=>{
  const s=study(north,wind(12,0));
  Object.assign(s,{base:timeline(P,paceTimeline(pace,[])),load:{kJ:1,np:1},baseLoad:{kJ:1,np:1},learning:null});
  assert.equal(arrivalMargin(s,null),s.margin);
  const doubt={ms:s.margin,count:40};
  assert.ok(Math.abs(arrivalMargin(s,doubt)/s.margin-Math.SQRT2)<1e-9);
  const html=d=>motionPanel(s,{arrival:String,doubt:d});
  assert.match(html(doubt),/Duda del viento: ±\d+ min, según 40 previsiones/);
  assert.match(html({ms:3e5,count:0}),/según los días que faltan/);
  assert.doesNotMatch(html(null),/Duda del viento/);
});
