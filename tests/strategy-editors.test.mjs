import test from 'node:test';
import assert from 'node:assert/strict';
import { editorHtml, applyEditor } from '../strategy-editors.js';
import { strategyFor } from '../work-settings.js';

const route=()=>({
  pace:{intent:'z2',ftp:305,rider:70,bike:11,profile:'mtb',terrain:'mtb',ok:{}},
  bikeChoice:{id:'b-a',profile:'mtb'}, wps:[],gph:80,feedMode:'smart',
  fuel:{tomas:null,bottles:[{ml:600,hc:36,na:360},{ml:500,hc:0,na:0,pick:{d:3200}}],holders:2,bottlesMode:'manual',refills:[],avoid:[]},
  track:{distance:10000,points:[{d:0},{d:10000}]},tlSlow:{t:[0,3600000]}
});
const apply=(kind,s,values)=>applyEditor(kind,s,new URLSearchParams(values));
function invalid(kind,s,values) {
  const prior=structuredClone(s);
  assert.ok(apply(kind,s,values));
  assert.deepEqual(s,prior);
}

test('El ritmo manual parte de los vatios previstos y conserva el resto del plan',()=>{
  const s=route(), orig=structuredClone(s);
  assert.match(editorHtml('manual',s),/name="pFlat"[^>]*value="189"/);
  invalid('manual',s,{pFlat:170,pClimb:210,pDown:0});
  assert.equal(apply('manual',s,{pFlat:170,pClimb:210,pDown:60}),null);
  assert.deepEqual(s,{...orig,pace:{...orig.pace,intent:'custom',pFlat:170,pClimb:210,pDown:60,ok:{pFlat:true,pClimb:true,pDown:true}}});
  assert.match(editorHtml('pace',s),/name="pDown"[^>]*value="60"/);
  assert.equal(apply('auto',s,{intent:'tempo'}),null);
  assert.equal(s.pace.intent,'tempo');
});

test('El cambio de perfil solo desvincula una bicicleta incompatible',()=>{
  const s=route(), rider={ftp:290,rider:68.5,bike:10.3,profile:'mtb'};
  invalid('rider',s,{...rider,profile:'inexistente'});
  assert.equal(apply('rider',s,rider),null);
  assert.equal(s.bikeChoice.id,'b-a');
  assert.equal(apply('rider',s,{...rider,profile:'gravel'}),null);
  assert.equal(s.pace.terrain,'gravel');
  assert.equal(s.bikeChoice,null);
});

test('Los tres métodos automáticos mantienen el inventario y los objetivos de la ruta',()=>{
  const s=route(), original=structuredClone(s.fuel.bottles);
  s.fuel.strategy={...strategyFor(),budget:3400,reserve:200};
  for(const mode of ['kj','adaptive','time']) {
    const params={mode,gph:80,bottleMode:'keep',firstMin:20,everyMin:27};
    if(mode!=='time')Object.assign(params,{firstKj:200,everyKj:270,backupMin:40});
    invalid('nutrition',s,{...params,everyMin:0});
    assert.equal(apply('nutrition',s,params),null);
    const cfg=strategyFor(s.fuel.strategy);
    assert.ok(cfg.enabled);
    assert.equal(cfg.mode,mode);
    assert.equal(cfg.budget,3400);
    assert.equal(cfg.reserve,200);
    assert.deepEqual(s.fuel.bottles,original);
  }
});

test('Las tomas por km conservan el contenido y requieren confirmación para pasar a automáticas',()=>{
  const s=route(), items=[{id:'comida',n:1}], params={mode:'manual',gph:85,meals:'1 2,5 4',bottleMode:'keep'};
  s.fuel.tomas=[{ms:360000,items}];
  for(const meals of ['1 1','2 1','10','0','1 foo'])invalid('nutrition',s,{...params,meals});
  assert.equal(apply('nutrition',s,params),null);
  assert.deepEqual(s.fuel.tomas.map(t=>[t.stepDistance,t.ms]),[[1000,360000],[2500,900000],[4000,1440000]]);
  assert.deepEqual(s.fuel.tomas[0].items,items);
  assert.match(editorHtml('nutrition',s),/value="1 2,5 4"/);
  invalid('nutrition',s,{...params,meals:'1 2'});
  const auto={mode:'time',gph:80,firstMin:20,everyMin:25};
  invalid('nutrition',s,auto);
  invalid('nutrition',s,{...auto,replaceMeals:'on',bottleMode:'fixed',count:0,ml:600});
  assert.equal(apply('nutrition',s,{...auto,replaceMeals:'on'}),null);
  assert.equal(s.fuel.tomas,null);
});

test('Fijar bidones conserva recogidas, hidratos y tomas',()=>{
  const s=route(), pickup=structuredClone(s.fuel.bottles[1]);
  s.fuel.tomas=[{ms:30000,items:[]}];
  assert.equal(apply('nutrition',s,{mode:'keep',gph:80,bottleMode:'fixed',count:2,ml:750}),null);
  assert.deepEqual(s.fuel.bottles,[{ml:750,hc:36,na:360,auto:false},{ml:750,hc:0,na:0,auto:false},pickup]);
  assert.deepEqual(s.fuel.tomas,[{ms:30000,items:[]}]);
});

test('Se puede retirar la parada añadida sin borrar las del GPX ni alterar el modo oficial',()=>{
  const s=route(), add={add:'yes',distance:2.5,stop:7}, original={d:5000,name:'<ruta>',stop:10};
  s.wps=[original];
  assert.match(editorHtml('logistics',s),/&lt;ruta&gt;/);
  assert.equal(apply('logistics',s,add),null);
  assert.equal(s.wps[0].d,2500);
  invalid('logistics',s,add);
  assert.equal(applyEditor('logistics',s,new URLSearchParams('remove=0&remove=1')),null);
  assert.deepEqual(s.wps,[original]);
  s.fuel.officialOnly=true;
  const previous=structuredClone(s);
  assert.equal(apply('logistics',s,add),null);
  assert.equal(apply('nutrition',s,{mode:'off',gph:60}),null);
  assert.deepEqual(s,previous);
});
