import test from 'node:test';
import assert from 'node:assert/strict';
import {buildRacePlan,decodeRacePlan,raceReference,raceDeltaLabel,raceChecksum} from '../race-plan.js';
import {fitPlanSchedule,buildCourseFit,fitCrc} from '../fit.js';
import {timeline,timeAt} from '../lib/track.js';
import {paceRange,conservativeTimeline} from '../logic.js';
const points=[{d:0,lat:41,lon:0,es:200},{d:10000,lat:41.09,lon:0,es:400},{d:20000,lat:41.18,lon:0,es:200}];
const tl={t:Float64Array.from([0,2400000,3600000]),total:3600000};
test('la carrera utiliza el tiempo local, con signo y tolerancia',()=>{
  const p=buildRacePlan(points,tl);
  assert.equal(p.distance,20000); assert.equal(p.total,3600);assert.equal(p.rows.length,3);
  assert.equal(raceReference(p,10000).t,2400);
  assert.deepEqual(raceDeltaLabel(39*60+18-raceReference(p,10000).t),{value:'−00:42',status:'ADELANTADO',tone:'ahead'});
  assert.equal(39*60+18+90-raceReference(p,10000).t,48);
  assert.equal(raceDeltaLabel(48).status,'RETRASADO');assert.equal(raceDeltaLabel(10).status,'EN TIEMPO');assert.equal(raceDeltaLabel(-10).status,'EN TIEMPO');assert.equal(raceDeltaLabel(null).status,'SIN REFERENCIA');
  assert.equal(raceDeltaLabel(3601).value,'+1:00:01');
});
test('las paradas se conservan incluso entre muestras y solo se acreditan una vez',()=>{
  const t=Float64Array.from([0,2460000,3660000]);t.dw=[{d:5000,ms:60000,j:0}];
  const p=buildRacePlan(points,{t,total:3660000});const idx=p.rows.findIndex(r=>r.d===5000);
  assert.ok(idx>0);assert.equal(p.rows[idx].stop,60);
  const arrival=raceReference(p,5000).t;
  assert.equal(raceReference(p,5000,0,idx).t,arrival);
  assert.equal(raceReference(p,5000,30,idx).t,arrival+30);
  assert.equal(raceReference(p,5000,90,idx).t,arrival+60);
  assert.equal(arrival-42+90-raceReference(p,5000,90,idx).t,-12);
  assert.ok(raceReference(p,5001).t>arrival+60);
  assert.equal(p.total,3660);
});
test('código TV1 acotado, íntegro y determinista con referencia identificada',()=>{
  const p=buildRacePlan(points,tl);const b=decodeRacePlan(p.code);
  assert.equal(b.id,p.id);assert.equal(b.mode,'central');assert.equal(b.lat,41);assert.equal(b.lon,0);assert.deepEqual(b.rows,p.rows);
  assert.equal(buildRacePlan(points,tl).code,p.code);
  assert.throws(()=>decodeRacePlan(p.code.slice(0,-1)),/inválido/);
  assert.throws(()=>decodeRacePlan(p.code.replace('TV1','TV2')),/inválido/);
  const corrupted=p.code.slice(0,20)+(p.code[20]==='A'?'B':'A')+p.code.slice(21);assert.throws(()=>decodeRacePlan(corrupted),/inválido/);
  const header=p.code.slice(0,15);const invalid=header+'0001000000000'+p.code.slice(28,-3);assert.throws(()=>decodeRacePlan(invalid+raceChecksum(invalid)),/Puntos/);
  const slower=buildRacePlan(points,{t:Float64Array.from([0,2640000,3960000]),total:3960000},'slow');assert.notEqual(slower.id,p.id);assert.equal(slower.mode,'slow');
});
test('TV1 conserva paradas antes y después de una muestra situada en el mismo metro',()=>{
  for(const d of [9999.8,10000.2]){
    const central=timeline(points,{mode:'power',dwells:[{d,min:2}]});
    const slow=conservativeTimeline(central,paceRange(central,'gravel'));
    for (const [mode,reference] of [['central',central],['slow',slow]]) {
      const p=buildRacePlan(points,reference,mode);
      const fit=fitPlanSchedule(points,central,slow,mode);
      const i=fit.points.findIndex(q=>q.d===d);
      const atStop=p.rows.findIndex(q=>q.d===10000);
      assert.equal(p.rows[atStop].t,Math.round(fit.tSec[i]));
      assert.equal(p.rows[atStop].stop,120);
      assert.equal(raceReference(p,10000,120,atStop).t,Math.round(fit.tSec[i+1]));
      assert.equal(p.total,Math.round(fit.tSec.at(-1)));
    }
  }
});
test('TV1 agrupa paradas del mismo metro sin duplicar tiempos y avisa si coincide con un extremo',()=>{
  const schedule=timeline(points,{dwells:[{d:9999.8,min:2},{d:10000.2,min:1}]});
  const p=buildRacePlan(points,schedule);
  assert.deepEqual(p.rows.filter(r=>r.stop).map(r=>[r.d,r.stop]),[[10000,180]]);
  assert.equal(p.total,Math.round(schedule.total/1000));
  for (const d of [.2,19999.8]) {
    assert.throws(()=>buildRacePlan(points,timeline(points,{dwells:[{d,min:2}]})),/salida o la meta/);
  }
});
test('compresión adaptativa con límites y error medido; conservando la meta',()=>{
  const ps=Array.from({length:501},(_,i)=>({d:i*100,lat:41+i*.0008,lon:0,es:200+60*Math.sin(i/15)}));
  const t=timeline(ps,{mode:'power',dwells:[{d:12345,min:1},{d:43210,min:2}]});
  const p=buildRacePlan(ps,t,'central',{maxRows:20});assert.ok(p.rows.length<=20);assert.ok(p.rows.some(x=>x.d===12345&&x.stop===60));assert.ok(p.rows.some(x=>x.d===43210&&x.stop===120));assert.equal(p.total,Math.round(t.total/1000));
  const max=Math.max(...ps.map(x=>Math.abs(raceReference(p,x.d).t-timeAt(ps,t.t,x.d)/1000)));
  assert.ok(max<=p.maxError+0.01,`${max} > ${p.maxError}`);
  assert.ok(p.code.length<=967);
  assert.throws(()=>buildRacePlan(ps,t,'central',{maxRows:3}),/paradas/);
});
test('el FIT con identificador utiliza el mismo horario y mantiene los CRC',()=>{
  const p=buildRacePlan(points,tl);const schedule=fitPlanSchedule(points,tl,null,'central');
  const fit=buildCourseFit({name:'TV'+p.id,...schedule});
  assert.equal(schedule.tSec.at(-1),p.total);assert.equal(new DataView(fit.buffer).getUint16(fit.length-2,true),fitCrc(fit,0,0,fit.length-2));
  assert.ok(Buffer.from(fit).includes(Buffer.from('TV'+p.id)));
});
