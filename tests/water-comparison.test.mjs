import test from 'node:test';
import assert from 'node:assert/strict';
import {fluidRange,waterCoverage,drinkPlan} from '../logic.js';
import {WATER_SWEAT,waterScenarios,waterPanel} from '../water-comparison.js';

const h=3600000, bottle=(ml0,pickMs=null)=>({ml0,hc:0,na:0,pickMs});
const options={mlh:500,bottles:[bottle(500),bottle(500)],holders:2};
const base={total:3*h,points:[{d:0},{d:10000},{d:30000}],times:[0,2*h,3*h],options,temp:15};
const active=data=>data.rows.find(r=>r.mlh===data.rate);

test('cinco perfiles interpolados conservan los anteriores',()=>{
  assert.equal(Object.keys(WATER_SWEAT).length,5);
  assert.deepEqual(fluidRange(15),{lo:400,mid:500,hi:600});
  for(const temp of [3,15,20,28,40]){
    const rates=Object.keys(WATER_SWEAT).map(s=>fluidRange(temp,s).mid);
    assert.deepEqual(rates,[...rates].sort((a,b)=>a-b));
  }
  assert.deepEqual(waterScenarios(base).rows.map(r=>r.mlh),[400,450,500,550,600]);
});

test('la hora del corte se proyecta en el track real, sin promediar km/h',()=>{
  const data=waterScenarios(base),r=active(data);
  assert.equal(r.need,1500);assert.equal(r.initialMs,2*h);
  assert.equal(r.confirmed.d,10000);assert.equal(r.state,'deficit');
  assert.equal(waterScenarios({...base,total:0}),null);
});

test('la comparación conserva el itinerario y el plan, con y sin recargas verificadas',()=>{
  const refill={d:7500,ms:1.5*h,confirmed:false};
  for(const point of [refill,{...refill,confirmed:true},{...refill,unavailable:true},{...refill,ms:2.5*h,confirmed:true}]){
    const fixture={...base,refills:[point]}, before=structuredClone(fixture);
    const data=waterScenarios(fixture);
    for(const row of data.rows){
      const c=waterCoverage(base.total,{...options,mlh:row.mlh},[point]);
      assert.equal(row.state,c.state);assert.equal(row.confirmed?.ms??null,c.confirmedRunOut);
      assert.equal(row.planned?.ms??null,c.runOut);
    }
    assert.deepEqual(fixture,before);
  }
  const pending=waterScenarios({...base,refills:[refill]});
  assert.equal(active(pending).state,'pending');assert.equal(active(pending).confirmed.d,10000);
  assert.match(waterPanel(pending),/Con pendientes/);
  assert.match(waterPanel(pending),/Revisa el km 7,5/);
  assert.equal(active(waterScenarios({...base,refills:[{...refill,confirmed:true}]})).confirmed,null);
});

test('una recogida no aumenta la carga de salida, un hueco de capacidad no se simula como dos',()=>{
  const opts={mlh:500,holders:1,bottles:[bottle(750),bottle(750,1.5*h)]};
  const data=waterScenarios({...base,options:opts,picks:[{ms:1.5*h,d:7500,confirmed:false}]});
  assert.equal(data.start,750);assert.equal(active(data).state,'pending');
  assert.equal(active(data).confirmed.ms,1.5*h);
  assert.match(waterPanel(waterScenarios({...base,options:{...options,holders:1}})),/Capacidad superada/);
  assert.match(waterPanel(waterScenarios({...base,options:{...options,bottles:[]}})),/Sin agua al salir/);
});

test('sin previsión no se fabrican recomendaciones ni se cambia el plan',()=>{
  const data=waterScenarios({...base,temp:null});
  assert.equal(data.range,null);assert.deepEqual(data.rows.map(r=>r.mlh),[500,550,600]);
  assert.doesNotMatch(waterPanel(data,{selected:550}),/water-apply/);
  assert.match(waterPanel(data,{selected:550}),/Simulación/);
  assert.match(waterPanel(waterScenarios(base),{selected:550}),/water-apply/);
  assert.equal(data.rate,500);
});

test('igualdad de volumen, sin holgura ficticia ni falsos déficits',()=>{
  const opts={mlh:750,bottles:[bottle(800)]};
  assert.equal(drinkPlan(3840000,opts).runOut,null);
  assert.notEqual(drinkPlan(3840001,opts).runOut,null);
});

test('un ritmo manual fuera del intervalo se conserva y el peor escenario sigue visible',()=>{
  const data=waterScenarios({...base,options:{...options,mlh:310}});
  assert.equal(data.rows.length,6);assert.equal(active(data).state,'covered');
  assert.match(waterPanel(data),/600 ml\/h, el agua confirmada/);
});

test('un recambio más pequeño puede acortar la autonomía y nunca queda marcado como cubierto',()=>{
  const data=waterScenarios({...base,options:{mlh:500,holders:1,bottles:[bottle(1600),bottle(200,h)]},picks:[{ms:h,d:5000,confirmed:false}]});
  assert.equal(active(data).state,'deficit');
  assert.equal(active(data).confirmed,null);
  assert.match(waterPanel(data),/Falta agua en el km/);
});
test('cuando el agua llega justa sin recargar, se muestra la falta de margen',()=>{
  const data=waterScenarios({...base,options:{...options,bottles:[bottle(750),bottle(750)]}});
  assert.equal(active(data).state,'covered');
  assert.match(waterPanel(data),/Llegada sin margen/);
});
