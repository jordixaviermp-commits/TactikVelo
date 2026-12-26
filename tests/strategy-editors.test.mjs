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
  assert.match(editorHtml('manual',s),/name="pFlat"[^>]*value="137"/);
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

test('Elegir modalidad basta: el motor pone los intervalos y se respeta el resto',()=>{
  const s=route(), original=structuredClone(s.fuel.bottles);
  s.fuel.strategy={...strategyFor(),budget:3400,reserve:200,live:true};
  const html=editorHtml('nutrition',s,{kj:{count:'5 tomas',detail:'Cada 240 kJ.'}});
  assert.equal(html.match(/name="mode"/g).length,4);
  assert.doesNotMatch(html,/type="(number|text)"|<select|undefined/);
  assert.match(html,/value="off" checked/);
  assert.match(html,/5 tomas[\s\S]+Cada 240 kJ/);
  invalid('nutrition',s,{});
  invalid('nutrition',s,{mode:'manual'});
  for(const mode of ['kj','adaptive','time']) {
    assert.equal(apply('nutrition',s,{mode}),null);
    const cfg=strategyFor(s.fuel.strategy);
    assert.deepEqual([cfg.enabled,cfg.mode,cfg.auto,cfg.budget,cfg.reserve,cfg.live],[true,mode,true,3400,200,true]);
    assert.deepEqual(s.fuel.bottles,original);
    assert.match(editorHtml('nutrition',s),new RegExp('value="'+mode+'" checked'));
  }
  assert.equal(apply('nutrition',s,{mode:'off'}),null);
  assert.equal(strategyFor(s.fuel.strategy).enabled,false);
  assert.equal('auto' in s.fuel.strategy,false);
});

test('Las tomas y los intervalos propios se conservan salvo que se elija otra opción',()=>{
  const s=route();
  s.fuel.strategy={...strategyFor(),enabled:true,mode:'kj',firstKj:260,everyKj:170};
  assert.match(editorHtml('nutrition',s),/value="keep" checked[\s\S]+Primera a 260 kJ · cada 170 kJ/);
  let previous=structuredClone(s);
  assert.equal(apply('nutrition',s,{mode:'keep'}),null);
  assert.deepEqual(s,previous);
  s.fuel.tomas=[{ms:360000,items:[{id:'comida',n:1}]}];
  assert.match(editorHtml('nutrition',s),/se sustituyen las tomas que has puesto tú/);
  previous=structuredClone(s);
  assert.equal(apply('nutrition',s,{mode:'keep'}),null);
  assert.deepEqual(s,previous);
  assert.equal(apply('nutrition',s,{mode:'time'}),null);
  assert.equal(s.fuel.tomas,null);
  assert.equal(s.feedMode,'smart');
});

test('El editor explica las recargas y pausas del horario sin tratarlas como paradas que se puedan borrar',()=>{
  const s=route();
  s.feeding=true;
  s.stopsKey=JSON.stringify([{d:1500,min:5}]);
  s.goalStops=[{d:4500,min:2}];
  const html=editorHtml('logistics',s);
  assert.match(html,/El horario ya incluye 5 min de recarga \+ 2 min de pausas estimadas/);
  assert.doesNotMatch(html,/Sin paradas|name="remove"/);
  s.fuel.officialOnly=true;
  s.wps=[{d:0,stop:3,type:'oficial'},{d:5000,stop:4,type:'oficial'},{d:6000,stop:7,type:'otro'}];
  const official=editorHtml('logistics',s);
  assert.match(official,/4 min/);
  assert.match(official,/2 min de pausas estimadas/);
  assert.doesNotMatch(official,/recarga|3 min|7 min|Nueva parada/);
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
