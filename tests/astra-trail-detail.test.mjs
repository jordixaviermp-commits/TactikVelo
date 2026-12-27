import test from 'node:test';
import assert from 'node:assert/strict';
import {matchSurface,paceTimeline,timeline} from '../logic.js';
import {matchGround} from '../motion-engine.js';
import {astraStudy} from '../astra-engine.js';

// Dos vías contiguas. La muestra del primer bloque de 50 m cae en
// la segunda, pero el primer bloque de 25 m todavía sigue la primera.
function paths(first,second,grade=-.08){
  const point=d=>({lat:d/111195,lon:0,d,ele:200+grade*d,es:200+grade*d});
  const points=Array.from({length:101},(_,i)=>point(i));
  const way=(a,b,tags)=>({geometry:[point(a),point(b)],tags:{highway:'path',...tags}});
  const ways=[way(0,20,first),way(20,100,second)];
  const quality=[],surfaces=matchSurface(points,ways,0,100,{quality});
  const ground=matchGround(points,ways,0,100);
  const pace={profile:'mtb',terrain:'mtb',intent:'z2',ftp:270,rider:66,bike:12};
  const tl=timeline(points,paceTimeline(pace,[],{surfaces}));
  return {pace,points,tl,surfaces,ground,quality,trailDetailsCurrent:true,hasEle:true,noise:0};
}

const hard={'mtb:scale':3},easy={'mtb:scale':0};
const metres=(actual,want)=>assert.ok(Math.abs(actual-want)<.001,`${actual} ≠ ${want}`);

test('Astra MTB conserva el paso técnico corto sin prolongarlo por el sendero fácil',()=>{
  const route=paths(hard,easy),result=astraStudy(route);
  assert.equal(route.quality[0].q,'flow');
  metres(result.roughM,25);
  metres(result.gradedTrailM,100);
  assert.ok(result.timeline.moving>astraStudy(paths(easy,easy)).timeline.moving);
  assert.equal(result.timeline.moving,astraStudy({...route,quality:[]}).timeline.moving);
  metres(astraStudy(paths(easy,hard)).roughM,75);
});

test('El grado de la vía vecina no tapa la roca ni rellena huecos del detalle actual',()=>{
  const rock=paths({surface:'rock'},hard),s=astraStudy(rock);
  metres(s.materialTrailM,25);
  metres(s.gradedTrailM,75);
  metres(s.roughM,75);
  const missing=paths({},hard);
  metres(astraStudy(missing).gradedTrailM,75);
  metres(astraStudy(paths({'mtb:scale':'9'},hard)).gradedTrailM,75);
  // El formato anterior solo guardaba k y necesitaba la calidad general.
  metres(astraStudy({...missing,trailDetailsCurrent:false}).gradedTrailM,100);
  metres(astraStudy({...rock,trailDetailsCurrent:false}).materialTrailM,25);
});

test('El grado de subida es local y se respeta la selección manual',()=>{
  const input=paths({'mtb:scale:uphill':3},easy,.08);
  const s=astraStudy(input);
  metres(s.uphillGradeM,25);
  metres(s.roughM,25);
  metres(s.gradedTrailM,25);
  const manual=astraStudy({...input,pace:{...input.pace,mtbTrail:'flow'}});
  for(const key of ['gradedTrailM','uphillGradeM','materialTrailM','roughM'])metres(manual[key],0);
});

test('La pista junto al sendero no hereda sus metros de dificultad',()=>{
  const result=astraStudy(paths({highway:'track',tracktype:'grade2'},hard));
  for(const key of ['trailM','roughM','gradedTrailM'])metres(result[key],75);
});
