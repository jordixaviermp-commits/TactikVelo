import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../logic.js';

const H=3600000;
test('motor MTB: la banda de hidratos sube fuera de asfalto solo en salidas de 2,5 h o más',()=>{
  const mid=(intent,trail)=>R.carbSuggest({intent},null,trail).mid;
  assert.equal(mid('z2'),55);
  assert.equal(mid('z2',{share:1,movingMs:2.4*H}),55);
  assert.equal(mid('z2',{share:1,movingMs:3.5*H}),70);
  assert.equal(mid('tempo',{share:1,movingMs:3.5*H}),85);
  assert.equal(mid('race',{share:1,movingMs:3.5*H}),95,'competición ya estaba en el rango alto');
  assert.equal(mid('z2',{share:0,movingMs:3.5*H}),55,'todo asfalto no suma');
  assert.equal(mid('z2',{share:.5,movingMs:3.5*H}),65);
  const own=R.carbSuggest({intent:'custom',ok:{ftp:true}},{if:.6},{share:1,movingMs:4*H});
  assert.deepEqual([own.lo,own.mid,own.hi],[65,70,75]);
});
test('parte sin asfalto: ignora lo desconocido y supone todo fuera de asfalto si no hay datos',()=>{
  assert.equal(R.offroadShare([]),1);
  assert.equal(R.offroadShare([{d0:0,d1:100,cls:'carretera'},{d0:100,d1:200,cls:'pista'},{d0:200,d1:900,cls:''}]),.5);
});
test('motor MTB: dos bidones cargados no dejan casi dos horas sin comer y el total no cambia',()=>{
  const n=700,total=3.5*H,points=Array.from({length:n+1},(_,i)=>({d:i*100,es:300,ele:300,lat:41,lon:1+i*.001}));
  const t=Array.from({length:n+1},(_,i)=>total*i/n),foods=R.FOODS_DEFAULT.filter(f=>f.id==='datil');
  const drink=R.drinkPlan(total,{bottles:R.bottlesFrom([{ml:600,hc:60},{ml:600,hc:60}]),mlh:500});
  const run=maxGapMin=>R.fuelPlan(points,t,{gph:60,foods,drink,terrain:'mtb',fullDrinkCredit:true,maxGapMin});
  const gap=p=>Math.max(p[0].ms,...p.slice(1).map((x,i)=>x.ms-p[i].ms),total-p.at(-1).ms)/60000;
  const units=p=>p.flatMap(x=>x.items).reduce((a,x)=>a+x.n,0);
  const before=run(null),after=run(60);
  assert.ok(gap(before)>100,'el caso reproduce el hueco');
  assert.ok(gap(after)<=75,'hueco de '+gap(after)+' min');
  assert.equal(units(after),units(before));
});
