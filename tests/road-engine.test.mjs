import test from 'node:test';
import assert from 'node:assert/strict';
import {motionStudy,motionSnapshot,COMPANY} from '../motion-engine.js';
import {parallelMotion,companySelector,withCompany,motionPanel} from '../motion-planner.js';
import {validMotionSnapshot} from '../motion-learning.js';
import {buildTrack,migratePace,timeline,paceTimeline,planVerdict} from '../logic.js';

const unit=180/Math.PI/6371008.8;
const pace={profile:'road_endurance',terrain:'road',intent:'z2',ftp:240,pFlat:150,pClimb:180,pDown:60,rider:72,bike:8,ok:{},drift:{on:false}};
// 60 km: llano, un puerto al 7 % y su bajada
const height=d=>d<20000?200:d<30000?200+(d-20000)*.07:d<40000?900-(d-30000)*.07:200;
const track=buildTrack(Array.from({length:1201},(_,i)=>({lat:41+i*50*unit,lon:1,ele:height(i*50)})));
const run=(o={},p={})=>motionStudy({points:track.points,pace:{...pace,...p},surfaces:[{d0:0,d1:1e9,cls:'carretera'}],...o});

test('el Motor Carretera cambia el asfalto y no toca el Opus 5.6 ni otras bicis',()=>{
  const opus=run(),road=run({road:true}),change=road.timeline.moving/opus.timeline.moving-1;
  assert.ok(change>0&&change<.02,String(change));
  assert.equal(run({},{company:'pack'}).timeline.moving,opus.timeline.moving);
  for(const profile of ['gravel','mtb'])
    assert.equal(run({road:true},{profile,company:'pack'}).timeline.moving,run({},{profile}).timeline.moving);
});

test('a rueda se tarda menos en llano, apenas en el puerto, y el margen crece',()=>{
  const [solo,group,pack]=['solo','group','pack'].map(company=>run({road:true},{company}));
  const span=(s,a,b)=>s.raw.T[Math.round(b/s.track.ds)]-s.raw.T[Math.round(a/s.track.ds)];
  assert.ok(span(pack,2000,18000)<span(group,2000,18000)&&span(group,2000,18000)<span(solo,2000,18000)*.97);
  assert.ok(Math.abs(span(pack,21000,29000)/span(solo,21000,29000)-1)<.005);
  assert.ok(group.margin/group.timeline.moving>solo.margin/solo.timeline.moving+.019);
  assert.equal(solo.effects().company,null);
  assert.ok(pack.effects().company<0);
});

test('la compañía es de la ruta y solo existe en carretera',()=>{
  const group=withCompany(pace,'group');
  assert.equal(group.company,'group');
  assert.equal('company' in withCompany(group,'solo'),false);
  assert.equal(withCompany(pace,'solo'),pace);
  assert.equal(withCompany(pace,'nadie'),pace);
  assert.equal(migratePace(group).company,'group');
  assert.equal('company' in migratePace({...group,profile:'mtb'}),false);
  assert.equal('company' in migratePace({...pace,company:'otro'}),false);
  assert.equal(companySelector({...pace,profile:'mtb'},true),'');
  for(const {label} of Object.values(COMPANY))assert.ok(companySelector(group,true).includes(label));
  assert.match(companySelector(group,true),/value="group" selected/);
});

test('cada motor guarda su estudio, su nombre y su origen',()=>{
  const tl=timeline(track.points,paceTimeline(pace,[]));
  const args={track,tl,pace,start:Date.UTC(2026,5,1,8),surfaces:()=>[{d0:0,d1:1e9,cls:'carretera'}],ground:()=>null};
  const road=parallelMotion({...args,engine:'road'}),opus=parallelMotion(args);
  assert.notEqual(road.timeline.moving,opus.timeline.moving);
  assert.equal(parallelMotion({...args,engine:'road'}),road);
  assert.equal(parallelMotion({...args,engine:'road',pace:{...pace,profile:'mtb'}}),null);
  assert.match(motionPanel(road,{arrival:String}),/<b>Motor Carretera · en prueba/);
  assert.match(motionPanel(opus,{arrival:String}),/<b>Motor Opus 5.6 · en prueba/);
  assert.equal(motionSnapshot(road).engine,'road');
  assert.equal('engine' in motionSnapshot(opus),false);
  assert.ok(validMotionSnapshot(motionSnapshot(road),track.points.at(-1).d));
});

test('el veredicto del tiempo nombra el Motor Carretera',()=>{
  assert.match(planVerdict({engine:'road',dry:true,climbs:[],fmt:String}).line,/Falta agua · Motor Carretera/);
});
