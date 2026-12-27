import test from 'node:test';
import assert from 'node:assert/strict';
import {fluidRange,waterCoverage,drinkPlan,smartRefills} from '../logic.js';
import {WATER_SWEAT,sweatAdvice,waterProfiles,waterScenarios,waterPanel,weatherWaterScenario,weatherWaterNotice,weatherDemandProfile,delayWeatherProfile,climateStockRunOut,mergeClimateCoverage,briefingDrySpans} from '../water-comparison.js';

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

test('el panel de autonomía identifica el horario elegido al comparar consumos y conserva los planes anteriores',()=>{
  const data=waterScenarios(base);
  for(const [engine,name] of [['central','Central'],['slow','Conservador'],['precision','Motor GPT-6.3 Astra'],['mtb','Motor MTB'],['astra','GPT 6.3 Astra Mountain Bike'],['mtb2','MTB 2.0 Opus']]){
    for(const view of [{},{compareOnly:true,selected:550},{official:true}]){
      const html=waterPanel(data,{...view,engine});
      assert.ok(html.includes('el horario elegido ('+name+') y las paradas actuales'));
      assert.doesNotMatch(html,/tiempo conservador/);
    }
  }
  assert.match(waterPanel(data),/el tiempo conservador/);
  assert.equal(waterPanel(data,{engine:'<img>'}),waterPanel(data));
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

const forecast=(temps)=>temps.map(([hours,temp])=>({eta:hours*h,temp}));
const climateBase={...base,start:0,along:forecast([[0,15],[3,15]])};
test('clima constante reproduce existencias, total, y km del modelo existente',()=>{
  const r=weatherWaterScenario(climateBase);
  assert.equal(r.need,1500);assert.equal(r.confirmed.ms,2*h);assert.equal(r.confirmed.d,10000);
  assert.equal(r.state,'deficit');assert.equal(r.worse,false);assert.equal(r.rows.length,3);
  assert.equal(weatherWaterNotice(r),null);
});
test('el calor al principio adelanta el corte antes de una recarga confirmada',()=>{
  const input={...climateBase,along:forecast([[0,35],[1,35],[2,15],[3,15]]),refills:[{ms:1.75*h,d:8750,confirmed:true}]};
  const before=structuredClone(input),r=weatherWaterScenario(input);
  assert.equal(waterCoverage(input.total,input.options,input.refills).state,'covered');
  assert.equal(r.state,'deficit');assert.ok(r.confirmed.ms<1.75*h);assert.equal(r.worse,true);
  assert.deepEqual(briefingDrySpans(input),[],'El escenario manual conserva su autonomía');
  assert.deepEqual(briefingDrySpans(input,weatherDemandProfile(input)),[{from:r.planned.d,to:8750}]);
  assert.match(weatherWaterNotice(r).text,/por tramos/);
  assert.match(waterPanel(waterScenarios({...input,climate:r})),/Agua por tramos/);
  assert.deepEqual(input,before);
});
test('El Brífing une déficits solapados y conserva la recarga entre dos tramos secos',()=>{
  const input={...climateBase,options:{...options,bottles:[bottle(500)]},
    along:forecast([[0,35],[1,35],[2,15],[3,15]]),refills:[{ms:1.75*h,d:8750,confirmed:true}]};
  const before=structuredClone(input),hot=weatherDemandProfile(input);
  const spans=briefingDrySpans(input,hot);
  assert.deepEqual(spans,[{from:weatherWaterScenario(input).planned.d,to:8750},{from:23000,to:30000}]);
  const cold=weatherDemandProfile({...input,along:forecast([[0,5],[3,5]])});
  assert.deepEqual(briefingDrySpans(input,cold),briefingDrySpans(input));
  assert.deepEqual(input,before);
});
test('El Brífing diferencia agua pendiente de agua no disponible y contempla la salida sin bidones',()=>{
  const pending={...climateBase,refills:[{ms:1.5*h,d:7500,confirmed:false}]};
  assert.deepEqual(briefingDrySpans(pending,weatherDemandProfile(pending)),[]);
  const missing={...pending,refills:[{...pending.refills[0],unavailable:true}]};
  assert.deepEqual(briefingDrySpans(missing,weatherDemandProfile(missing)),[{from:10000,to:30000}]);
  const none={...climateBase,options:{...options,bottles:[]}};
  assert.deepEqual(briefingDrySpans(none),[{from:0,to:30000}]);
});
test('el orden térmico importa aunque las temperaturas sean las mismas',()=>{
  const hot=weatherWaterScenario({...climateBase,along:forecast([[0,35],[1,35],[2,15],[3,15]])});
  const cool=weatherWaterScenario({...climateBase,along:forecast([[0,15],[1,15],[2,35],[3,35]])});
  assert.equal(hot.need,cool.need);assert.ok(hot.confirmed.ms<cool.confirmed.ms);
});
test('no extrapola, ni reutiliza previsión caducada o incompleta',()=>{
  for(const input of [{stale:true},{along:[]},{along:forecast([[0,15],[2,15]])},{along:[{eta:0,temp:15},{eta:3*h,temp:15,outsideForecast:true}]}])
    assert.equal(weatherWaterScenario({...climateBase,...input}),null);
});
test('última hora parcial y recogidas mantienen tiempos y confirmaciones',()=>{
  const input={...climateBase,total:2.5*h,times:[0,2*h,2.5*h],along:forecast([[0,15],[2.5,15]]),
    options:{mlh:500,holders:1,bottles:[bottle(750),bottle(750,1.5*h)]},picks:[{ms:1.5*h,d:7500,confirmed:false}]};
  const r=weatherWaterScenario(input);
  assert.equal(r.confirmed.ms,1.5*h);assert.equal(r.planned,null);assert.equal(r.state,'pending');
  assert.equal(r.rows.at(-1).need,250);assert.equal(r.rows.at(-1).to,2.5*h);
});

test('v88 · el motor de estrategia selecciona una recarga anterior por clima',()=>{
  const profile=weatherDemandProfile({total:3*h,start:0,along:forecast([[0,35],[1,35],[2,15],[3,15]])});
  const candidates=[{ms:0.75*h,d:3000,name:'Temprana'},{ms:1.75*h,d:8750,name:'Tardía'},{ms:2.5*h,d:20000,name:'Final'}];
  const params={mlh:500,bottles:[bottle(500),bottle(500)],holders:2,spots:candidates,allowVirtual:false};
  const fixed=smartRefills(3*h,params);
  assert.equal(fixed.refills[0].name,'Tardía');
  const dynamic=smartRefills(3*h,{...params,climateCheck:(opts,stops)=>climateStockRunOut(delayWeatherProfile(profile,stops,0),opts)});
  assert.equal(dynamic.refills[0].name,'Temprana');
  assert.equal(dynamic.refills[0].d,3000);
  assert.ok(dynamic.refills.length>0);
});
test('v88 · una previsión más favorable no elimina un déficit de referencia',()=>{
  const profile=weatherDemandProfile({total:3*h,start:0,along:forecast([[0,5],[3,5]])});
  const input={mlh:1000,bottles:[bottle(1000)],allowVirtual:false};
  const r=smartRefills(3*h,{...input,climateCheck:opts=>climateStockRunOut(profile,opts)});
  assert.equal(r.plan.runOut,h);assert.ok(r.warnings.length);
});
test('v88 · el tiempo de recarga se contabiliza sin desplazar o perder recambios',()=>{
  const profile=weatherDemandProfile({total:3*h,start:0,along:forecast([[0,15],[3,15]])});
  const shifted=delayWeatherProfile(profile,[h,2*h],600000);
  assert.equal(shifted.total,3*h+1200000);
  assert.ok(Math.abs(shifted.need-500*shifted.total/h)<1e-8);
  const bottles=[bottle(600),bottle(1000,1.5*h+600000)];
  const opts={mlh:500,bottles,holders:1,refills:[h,2*h+600000]};
  assert.equal(climateStockRunOut(shifted,opts),drinkPlan(shifted.total,opts).runOut);
});
test('v88 · combina el peor corte y conserva la diferencia entre déficit y punto pendiente',()=>{
  const baseline={state:'covered',runOut:null,confirmedRunOut:null,over:0,pending:[]};
  const climate={state:'pending',planned:null,confirmed:{ms:h,d:5000},over:0};
  assert.equal(mergeClimateCoverage(baseline,climate).state,'pending');
  assert.equal(mergeClimateCoverage(baseline,climate).confirmedRunOut,h);
  const deficit={...climate,state:'deficit',planned:{ms:2*h,d:10000}};
  assert.equal(mergeClimateCoverage(baseline,deficit).state,'deficit');
  assert.equal(mergeClimateCoverage(baseline,deficit).runOut,2*h);
  const baseDeficit={...baseline,state:'deficit',runOut:h/2,confirmedRunOut:h/2};
  assert.equal(mergeClimateCoverage(baseDeficit,deficit).runOut,h/2);
});
test('v88 · la interfaz distingue el plan de referencia y el clima integrado',()=>{
  const data=waterScenarios({...climateBase,climate:weatherWaterScenario(climateBase)});
  assert.match(waterPanel(data,{climateIntegrated:true}),/estrategia automática/);
  assert.match(waterPanel(data,{climateIntegrated:true}),/Plan de referencia/);
  assert.match(waterPanel(data),/No modifica tu plan/);
});

test('Los cinco perfiles mantienen la carga y las paradas hasta aplicar',()=>{
  const ex={total:3.5*h,points:[{d:0},{d:32000},{d:54000}],times:[0,2*h,3.5*h],
    temp:20,options:{mlh:615,bottles:[bottle(600),bottle(600)],holders:2}};
  const before=structuredClone(ex), profiles=waterProfiles(ex);
  assert.deepEqual(profiles.map(r=>r.key),Object.keys(WATER_SWEAT));
  assert.deepEqual(profiles.map(r=>r.mlh),[500,550,600,700,750]);
  assert.equal(profiles[2].cut,32000);
  assert.ok(Math.abs(profiles[4].cut-25600)<0.01);
  assert.equal(profiles[2].need,2100);
  assert.deepEqual(ex,before);
  const refill={d:26000,ms:1.625*h,confirmed:true};
  const withStop=waterProfiles({...ex,refills:[refill]});
  assert.equal(withStop[2].cut,null);
  assert.ok(withStop[4].cut<refill.d);
  const provisional=waterProfiles({...ex,refills:[{...refill,confirmed:false}]});
  assert.equal(provisional[2].state,'pending');
  assert.equal(provisional[2].cut,32000);
  assert.deepEqual(waterProfiles({...ex,stale:true}),[]);
  assert.deepEqual(waterProfiles({...ex,temp:null}),[]);
});
test('El clima más exigente no alarga artificialmente la cobertura comparada',()=>{
  const input={...base,start:0,along:[{eta:0,temp:15},{eta:3*h,temp:35}]};
  const steady=waterProfiles(input),mixed=waterProfiles({...input,integrate:true});
  assert.ok(mixed[2].need>steady[2].need);
  assert.ok(mixed[2].cut<steady[2].cut);
  assert.ok(mixed[2].initialMs<steady[2].initialMs);
  assert.ok(Math.abs(mixed[2].initialMs/(2*h)*10000-mixed[2].cut)<0.01);
  assert.equal(waterProfiles({...base,options:{...options,holders:1}})[2].over,1);
});

test('con frío, quien suda de más se acerca a la media y nadie sube',()=>{
  assert.deepEqual([4,14,18,30].map(t=>sweatAdvice(t,'high')),['normal','mediumHigh','high','high']);
  assert.equal(sweatAdvice(4,'mediumHigh'),'normal');
  for(const k of ['low','mediumLow','normal'])assert.equal(sweatAdvice(-3,k),k);
  assert.equal(sweatAdvice(null,'high'),'high','sin previsión cuenta la habitual');assert.equal(sweatAdvice(4,'otro'),'normal');
});
