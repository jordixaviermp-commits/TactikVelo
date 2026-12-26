import test from 'node:test';
import assert from 'node:assert/strict';
import { routeTurns, turnAt, courseAt, zoomFor, matchFix } from '../en-ruta-nav.js';
import { rideBackAction } from '../race-mobile.js';

test('Atrás cierra una sola capa y protege el GPS hasta confirmar',()=>{
  for(const tracking of [false,true]){
    const state={settings:true,expanded:true,inspecting:true,tracking,armed:false};
    assert.equal(rideBackAction(state),'settings');
    state.settings=false;
    assert.equal(rideBackAction(state),'sheet');
    state.expanded=false;
    assert.equal(rideBackAction(state),'locate');
    state.inspecting=false;
    assert.equal(rideBackAction(state),tracking?'confirm':'exit');
    state.armed=true;
    assert.equal(rideBackAction(state),'exit');
    state.settings=true;
    assert.equal(rideBackAction(state),'settings');
  }
});

const xy = (x,y) => ({lon:x/111195,lat:y/111195});
function track(...rows) {
  let d=0;
  return rows.map(([x,y],i) => {
    if (i) d += Math.hypot(x-rows[i-1][0],y-rows[i-1][1]);
    return {...xy(x,y),d};
  });
}
const around = (x,y) => assert.ok(Math.abs(x-y)<0.1, x+' ≠ '+y);

test('las dos curvas respetan el sentido del trazado y desaparecen al pasarlas', () => {
  const p = track([0,0],[0,410],[100,410],[100,610]);
  const turns = routeTurns(p);
  assert.deepEqual(turns,[{d:410,side:'right',angle:90},{d:510,side:'left',angle:90}]);
  assert.equal(turnAt(turns,109),null);
  assert.equal(turnAt(turns,110),turns[0]);
  assert.equal(turnAt(turns,410),turns[0]);
  assert.equal(turnAt(turns,411),turns[1]);
  assert.equal(turnAt(turns,511),null);
  around(courseAt(p,0),0);
  around(courseAt(p,450),90);
  around(courseAt(p,610),0);
  around(courseAt(track([100,0],[0,0]),20),270);
});

test('descarta el ruido, el paso por el norte, una inversión exacta y los avisos encadenados', () => {
  const noise = track(...Array.from({length:100},(_,i)=>[i%2?2:-2,i*4]));
  assert.deepEqual(routeTurns(noise),[]);
  assert.deepEqual(routeTurns(track([2,0],[0,100],[2,200])),[]);
  assert.deepEqual(routeTurns(track([0,0],[1000,0],[0,0])),[]);
  assert.equal(routeTurns(track([0,0],[0,100],[40,100],[40,200])).length,1);
  assert.deepEqual(routeTurns([]),[]);
  assert.equal(turnAt([],0),null);
});

test('zoom de navegación adaptado a la velocidad en m/s y a la curva más próxima',()=>{
  assert.equal(zoomFor(14,20),18);
  assert.ok(zoomFor(12,120)>zoomFor(12,null));
  assert.ok(zoomFor(3,null)>zoomFor(12,null));
  for (const speed of [null,NaN,-1,2.4,8,17,30]) {
    const z=zoomFor(speed,undefined);
    assert.ok(Number.isInteger(z)&&z>=14&&z<=18);
  }
});

test('proyecta en un segmento largo, incluso con vértices repetidos',()=>{
  const p=track([0,0],[0,0],[1000,0]);
  const {lat,lon}=xy(411,7);
  const fix=matchFix(p,{latitude:lat,longitude:lon,accuracy:5});
  around(fix.d,411);
  around(fix.off,7);
  assert.ok(!fix.ambiguous&&!fix.outside);
  around(matchFix(p,xy(1012,0)).d,1000);
  assert.equal(matchFix(p,{lat:NaN,lon:123}),null);
  assert.equal(matchFix([],xy(1,2)),null);
});

test('una posición fuera del trazado no avanza el plan ni inventa una salida',()=>{
  const p=track([0,0],[1000,0]);
  const fix=matchFix(p,xy(900,130),{prevD:511});
  assert.equal(fix.outside,true);
  around(fix.off,130);
  around(fix.nearestD,900); // Solo para encuadrar, no para avanzar la chuleta.
  assert.equal(fix.d,511);
  assert.equal(matchFix(p,xy(600,150)).d,null);
});

test('en una ida y vuelta no adivina la rama, salvo posición anterior o km elegido',()=>{
  const p=track([0,0],[1000,0],[0,0]);
  const fix=xy(300,0);
  const first=matchFix(p,fix);
  assert.equal(first.ambiguous,true);
  assert.equal(first.d,null);
  around(matchFix(p,fix,{hintD:0}).d,300);
  around(matchFix(p,fix,{hintD:1600}).d,1700);
  around(matchFix(p,fix,{prevD:295,dtMs:1000,hintD:1600}).d,300);
  around(matchFix(p,fix,{prevD:1694,dtMs:1000}).d,1700);
  assert.equal(matchFix(p,fix,{prevD:295,dtMs:120000}).ambiguous,true);
});

test('un cruce con dos pasadas y una lectura espuria no consumen kilómetros del plan',()=>{
  const p=track([-500,0],[500,0],[500,500],[0,500],[0,-500]);
  assert.equal(matchFix(p,xy(0,0)).ambiguous,true);
  around(matchFix(p,xy(0,0),{prevD:2490,dtMs:2000}).d,2500);
  const jump=matchFix(p,xy(0,-200),{prevD:510,dtMs:2000});
  assert.equal(jump.ambiguous,true);
  assert.equal(jump.d,510);
  const resumed=matchFix(p,xy(0,-200),{prevD:510,dtMs:360000});
  assert.equal(resumed.ambiguous,false);
  around(resumed.d,2700);
});

test('en una misma pista de ida y vuelta distingue el regreso por el rumbo en movimiento',()=>{
  const p=track([0,0],[1000,0],[0,0]);
  const fix=xy(300,0);
  assert.equal(matchFix(p,{...fix,speed:0,heading:90}).ambiguous,true);
  around(matchFix(p,{...fix,speed:6,heading:90}).d,300);
  around(matchFix(p,{...fix,speed:6,heading:270}).d,1700);
  around(matchFix(p,xy(990,0),{prevD:1000,dtMs:2000}).d,1010);
  around(matchFix(p,xy(950,0),{prevD:1000,dtMs:5000}).d,1050);
});

test('la ruta de ejemplo avanza por las dos pasadas sin perder la vuelta', async()=>{
  const {parseGPX,haversine} = await import('../lib/track.js');
  const {readFileSync} = await import('node:fs');
  const points=parseGPX(readFileSync(new URL('../ejemplo.gpx',import.meta.url),'utf8')).points;
  let previous=points[0],distance=0;
  for (const p of points) {
    distance+=haversine(previous.lat,previous.lon,p.lat,p.lon);
    p.d=distance;
    previous=p;
  }
  let prevD=0;
  for (const p of points) {
    const fix=matchFix(points,p,{prevD,dtMs:5000});
    assert.ok(!fix.ambiguous&&!fix.outside);
    around(fix.d,p.d);
    prevD=fix.d;
  }
});
