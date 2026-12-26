import test from 'node:test';
import assert from 'node:assert/strict';
import {engineReason} from '../engine-reasons.js';
import {motionStudy} from '../motion-engine.js';
import {mtbStudy} from '../mtb-engine.js';
import {precisionStudy} from '../precision-engine.js';
import {buildTrack,predictScenarios} from '../logic.js';
import {scenariosHtml} from '../strategy-config.js';

const unit=180/Math.PI/6371008.8;
const pace={profile:'road_endurance',terrain:'road',intent:'z2',ftp:240,rider:72,bike:8,ok:{},drift:{on:false}};
const track=buildTrack(Array.from({length:401},(_,i)=>({lat:41+i*50*unit,lon:1,ele:200})));
const total=track.distance,half=total/2;
const motion=(surfaces,p={})=>motionStudy({points:track.points,pace:{...pace,...p},surfaces});
const road=[{d0:0,d1:total,cls:'carretera'}],mixed=[{d0:0,d1:half,cls:'carretera'},{d0:half,d1:total,cls:'pista'}];

test('Road 2.0 explica el asfalto, los puertos y la compañía',()=>{
  const study=motion(road);
  assert.equal(engineReason('road',{study,company:'group',climbs:3,hasEle:true}),'100 % de carretera confirmada y 3 puertos. En grupo.');
  assert.equal(engineReason('road',{study,company:'solo',climbs:0,hasEle:true}),'100 % de carretera confirmada y sin puertos.');
  assert.doesNotMatch(engineReason('road',{study,climbs:0,hasEle:false}),/puerto/);
  assert.equal(engineReason('road',{study:motion([]),loading:true,climbs:1,hasEle:true}),'Firme aún en búsqueda. 1 puerto.');
});

test('Opus 5.6 reparte el firme y no inventa lo que falta',()=>{
  assert.match(engineReason('motion',{study:motion(mixed)}),/^50 % (carretera|pista) y 50 % (pista|carretera)\. Sin previsión de viento\.$/);
  assert.match(engineReason('motion',{study:motion(mixed.slice(0,1))}),/^50 % carretera, con 50 % sin confirmar\./);
  assert.match(engineReason('motion',{study:motion([]),loading:true}),/^Firme aún en búsqueda\./);
  assert.match(engineReason('motion',{study:motion([])}),/^Firme sin confirmar\./);
  const study=motion(road);
  for(const [wind,text] of [[240000,'El viento suma 4 min.'],[-120000,'El viento resta 2 min.'],[5000,'El viento casi no influye.']]){
    study.cost={wind};
    assert.ok(engineReason('motion',{study}).endsWith(text));
  }
});

test('MTB explica sendero, dificultad y rampas, también con el estudio real',()=>{
  const study={trail:{metres:8000},osm:{levels:{technical:2000,veryTechnical:1000}},ramps:[{grade:12},{grade:18.2}],gradeReliable:true,windingM:0};
  assert.equal(engineReason('mtb',{study,hasEle:true}),'8 km de sendero, 3 km técnicos y rampas al 18 %.');
  assert.match(engineReason('mtb',{study,hasEle:true,trail:'flow'}),/con la dificultad que has elegido/);
  assert.match(engineReason('mtb',{study:{...study,gradeReliable:false},hasEle:true}),/rampas sin confirmar por la altitud/);
  const p={...pace,profile:'mtb',terrain:'mtb'},surfaces=[{d0:0,d1:half,cls:'sendero'}];
  const {tl}=predictScenarios(track.points,p,{surfaces});
  const text=engineReason('mtb',{study:mtbStudy({points:track.points,tl,pace:p,surfaces}),hasEle:true});
  assert.match(text,/^10 km de sendero/);
  assert.doesNotMatch(text,/undefined|NaN/);
});

test('GPT-6.3 Astra cuenta el asfalto con viento lateral y lo que cambia frente al Central',()=>{
  const {tl,slow}=predictScenarios(track.points,pace,{surfaces:road});
  const weather=cross=>[0,total].map(d=>({d,wind:cross,windFrom:90,gust:cross,rainProb:0,rel:{head:0,cross}}));
  const make=(cross,surfaces=road)=>precisionStudy({points:track.points,tl,slow,surfaces,weather:weather(cross),hasEle:true});
  const windy=make(40);
  assert.ok(windy.crossM>total*.8&&windy.crossM<=total+1,String(windy.crossM));
  assert.match(engineReason('precision',{study:windy,wind:true}),/^Viento lateral en \d+ km de asfalto\. Suma \d+ min al Central\.$/);
  assert.equal(engineReason('precision',{study:make(0),wind:true}),'Sin viento lateral destacable en asfalto. Queda igual que el Central.');
  assert.match(engineReason('precision',{study:make(40,[]),wind:true}),/^Sin tramos largos de asfalto confirmado/);
  assert.match(engineReason('precision',{study:make(40,[]),wind:false}),/^Sin previsión de viento/);
});

test('La lista muestra el motivo escapado y lo omite si no lo hay',()=>{
  assert.equal(engineReason('central',{study:{}}),'');
  assert.equal(engineReason('road',{study:null}),'');
  assert.equal(engineReason('slow',{slow:7200000,central:6600000}),'Suma 10 min al Central.');
  const model={key:'motion',name:'Motor Opus 5.6',ready:true,duration:'1 h',arrival:'10:00'};
  assert.match(scenariosHtml([{...model,why:'<b>'}],''),/En esta ruta:<\/b> &lt;b&gt;/);
  assert.doesNotMatch(scenariosHtml([model],''),/En esta ruta/);
});

test('Astra MTB distingue la parte técnica y su tiempo sin convertir el firme desconocido en sendero',()=>{
  const study={trailM:5000,trailMs:722000,roughM:2500,technicalMs:486000,climbM:1500,uncertainM:3000};
  const why=engineReason('astra',{study,hasEle:true});
  assert.match(why,/5 km de sendero \(12 min\), con 2,5 km de terreno técnico \(8 min\)/);
  assert.equal(engineReason('astra',{study:{trailM:5000,trailMs:722000,roughM:5000,technicalMs:722000},hasEle:true}),
    '5 km de sendero técnico (12 min).');
  assert.equal(engineReason('astra',{study:{trailM:150,trailMs:41000,roughM:0},hasEle:true}),
    '0,2 km de sendero (menos de 1 min).');
  assert.match(why,/1,5 km con pendiente del 10 % o más y 3 km de firme sin confirmar/);
  assert.equal(engineReason('astra',{study:{uncertainM:3000},hasEle:false}),'Pendientes sin confirmar y 3 km de firme sin confirmar.');
  assert.equal(engineReason('astra',{study:{uncertainM:3000},hasEle:true,loading:true}),'Firme aún en búsqueda.');
});
