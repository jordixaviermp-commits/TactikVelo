import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const source=readFileSync(new URL('../app.js',import.meta.url),'utf8');
const read=(start,end)=>source.slice(source.indexOf(start),source.indexOf(end,source.indexOf(start)));
const modes=read('function normalizePlannerMode','/** Celda de la rejilla');
const flow=read('function pvFlow(RL)','function pvSuggestion(flow)');
const api=Function(modes+`
let S={view:'sencilla',feeding:false};
const pvRouteStep=()=>({state:'ok'}),pvWeatherStep=()=>({state:'ok'}),
pvSupplySteps=()=>({water:{state:'ok'},food:{state:'ok'}}),officialOnly=()=>false,
pvStep=(n,state,label,to,tip)=>({n,state,label,to,tip});
`+flow+`
return {normalizePlannerMode,strategyUsesSupplies,setView:v=>S.view=v,plannerVisibleDestination,pvFlow};
`)();

test('new tracks default to Sencilla and saved valid modes are restored',()=>{
  assert.equal(api.normalizePlannerMode(undefined),'sencilla');
  assert.equal(api.normalizePlannerMode('completa'),'completa');
  assert.equal(api.normalizePlannerMode('rapida'),'rapida');
  assert.match(source,/stage: 'setup', view: 'sencilla', wps:/);
  assert.match(source,/S\.view=normalizePlannerMode\(S\.view\)/);
});
test('Sencilla only exposes route and weather; Rápida exposes basic supplies; Completa exposes all',()=>{
  api.setView('sencilla');
  assert.equal(api.pvFlow([]).stages.length,2);
  assert.equal(api.plannerVisibleDestination('sec-avit'),false);
  assert.equal(api.plannerVisibleDestination('tiempo'),true);
  api.setView('rapida');
  assert.equal(api.pvFlow([]).stages.length,4);
  assert.equal(api.plannerVisibleDestination('sec-avit'),true);
  assert.equal(api.plannerVisibleDestination('f-despensa'),false);
  api.setView('completa');
  assert.equal(api.plannerVisibleDestination('f-despensa'),true);
});
test('strategy does not create supplies in Sencilla but keeps existing and official plans',()=>{
  assert.equal(api.strategyUsesSupplies('sencilla',false,false),false);
  assert.equal(api.strategyUsesSupplies('sencilla',true,false),true);
  assert.equal(api.strategyUsesSupplies('sencilla',false,true),true);
  assert.equal(api.strategyUsesSupplies('rapida',false,false),true);
  assert.equal(api.strategyUsesSupplies('completa',false,false),true);
  assert.ok(source.includes('feeding:strategyUsesSupplies(original.view,original.feeding,officialOnly())'));
  assert.ok(source.includes('S.feeding=selected.feeding'));
});
test('mode changes invalidate previous strategy revision and safety notices remain',()=>{
  assert.ok(source.includes('fingerprint([S.id,S.view,S.start,S.reversed,S.range,S.pace,S.priority'));
  assert.ok(source.includes('plannerIntro(noticeEntries(RL,v))'));
  assert.ok(source.includes('Agua sin calcular'));
});
