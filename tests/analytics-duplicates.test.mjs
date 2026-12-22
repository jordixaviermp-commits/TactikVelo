import test from 'node:test';
import assert from 'node:assert/strict';
import {duplicateGroups,sameRide} from '../analytics-duplicates.js';

const minute=60000,at=Date.UTC(2026,1,1,9);
const gpx={id:'a',planId:'p1',at,elapsed:315*minute,routeName:'Circular',
  distance:155400,coverage:.99,unknown:60000,work:{trackId:'traza',realKj:null,coverage:0}};
const fit={...gpx,id:'b',at:at+21000,elapsed:310*minute,routeName:'Ruta renombrada',
  distance:156600,coverage:1,unknown:30000,work:{trackId:'traza',realKj:3755,coverage:.93}};

test('dos exportaciones con distintos cortes cuentan como una sola salida y conservan ambos informes',()=>{
  const other={...fit,id:'c',at:at+86400000};
  const reports=[gpx,other,fit],before=structuredClone(reports);
  const groups=duplicateGroups(reports);
  assert.equal(groups.size,3);
  assert.equal(groups.get('a'),groups.get('b'));
  assert.equal(groups.get('a').primary,fit);
  assert.deepEqual(groups.get('a').members,[fit,gpx]);
  assert.deepEqual(groups.get('c'),{primary:other,members:[other]});
  assert.deepEqual(reports,before);
  assert.equal(duplicateGroups([gpx]).get('a').primary,gpx);
  assert.equal(duplicateGroups([]).size,0);
});

test('el mismo archivo, los planes revisados y las referencias antiguas mantienen la coincidencia',()=>{
  assert.ok(sameRide(gpx,{id:gpx.id,planId:'otra'}));
  assert.ok(sameRide(fit,{...gpx,planId:'otro',at:at-10000,elapsed:316*minute}));
  assert.ok(sameRide(fit,{...gpx,work:undefined}));
  const otherPlan={...gpx,planId:'otro',work:undefined,at:fit.at,elapsed:fit.elapsed+1000};
  assert.ok(sameRide(fit,otherPlan));
  assert.ok(!sameRide(fit,{...otherPlan,at:fit.at+30000}));
  assert.ok(!sameRide(fit,{...otherPlan,elapsed:fit.elapsed+minute}));
});

test('coincidir en el nombre o la hora de inicio no basta para agrupar salidas',()=>{
  for(const changes of [{at:at+120000},{distance:63000},{elapsed:150*minute},
    {at:null},{elapsed:NaN},{distance:undefined},{elapsed:0},{distance:0}]){
    const r={...gpx,id:'otra',...changes};
    assert.equal(sameRide(gpx,r),false);
    assert.equal(sameRide(r,gpx),false);
  }
  assert.equal(sameRide(null,null),false);
  assert.equal(sameRide({},{}),false);
});

test('se respeta primero el registro general y luego la confirmación MTB y los tramos sin cortes',()=>{
  const approved={...gpx,mtb:{approved:true}};
  const clean={...gpx,unknown:0};
  assert.equal(duplicateGroups([fit,clean]).get('b').primary,clean);
  assert.equal(duplicateGroups([fit,approved]).get('b').primary,approved);
  assert.equal(duplicateGroups([fit,approved],r=>r===fit).get('a').primary,fit);
  assert.equal(duplicateGroups([fit,gpx],r=>r===gpx).get('b').primary,gpx);
});

test('sin agrupación transitiva ni dependencia del orden de lectura de la base',()=>{
  const middle={...gpx,id:'medio',at:at+45000};
  const late={...gpx,id:'tarde',at:at+90000};
  assert.ok(sameRide(gpx,middle)&&sameRide(middle,late));
  for(const rows of [[middle,gpx,late],[late,middle,gpx]]){
    const groups=duplicateGroups(rows);
    assert.equal(groups.get('a'),groups.get('medio'));
    assert.notEqual(groups.get('a'),groups.get('tarde'));
    assert.equal(groups.get('medio').primary,gpx);
  }
});
