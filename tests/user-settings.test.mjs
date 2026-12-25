import test from 'node:test';
import assert from 'node:assert/strict';
import {readSettings,writeSettings,normalizeSettings,mergeSettings,joinPantry,planRestore,sameSettings,SETTINGS} from '../user-settings.js';
import {readProjectBackup} from '../logic.js';
import {firstChoice} from '../work-settings.js';
import {normalizeGarage,decideGarageSync} from '../rider-profile.js';
const box=o=>{const m=new Map(Object.entries(o||{}));return {m,get:(k,d)=>m.has(k)?structuredClone(m.get(k)):d,set:(k,v)=>(m.set(k,structuredClone(v)),true),del:k=>m.delete(k)}};
const food=(id,name='Mi gel')=>({id:'mio-'+id,name,abbr:'MiGel',kind:'gel',hc:45,na:120,caf:30,ml:0});
const full={'tv-despensa':{edits:{gel:{hc:40,name:'Gel "30" d\'aquí'}},own:[food('a')],on:{gel:true,'mio-a':true}},'tv-horatipo':{slots:[{min:20,items:[{id:'gel',n:1}]}],terrain:true},
  'tv-sudor':'high','tv-sudor-ml':'high','tv-equipo-base':{hidden:['bomba']},'tv-bolsillos':true,'tv-work-profile-road':{...firstChoice(),budget:0,reserve:0}};
test('ida y vuelta: lo que se guarda se recupera igual en otro dispositivo',()=>{
  const a=box(full),b=box(),s=readSettings(a);
  assert.deepEqual(Object.keys(s).sort(),['hour','kit','pantry','pockets','sweat','sweatMl','workRoad']);
  // Comillas en un nombre: el archivo se tiene que poder leer.
  const file=readProjectBackup(JSON.stringify({format:'tactikvelo-backup',version:1,routes:[],strategies:[],plans:[],reports:[],calibration:[],settings:{garage:normalizeGarage({rider:{ftp:250},bikes:[{id:'b-1',name:'X',profile:'gravel',tires:'28" sin cámara'}]}),settings:s}}));
  const plan=planRestore({garage:null,settings:{}},file.settings);
  assert.deepEqual(plan.differ,[]);assert.deepEqual(writeSettings(b,plan.keep.settings),[]);
  assert.ok(sameSettings(readSettings(b),s));assert.equal(plan.keep.garage.bikes[0].tires,'28" sin cámara');assert.equal(plan.keep.garage.rider.ftp,250);
});
test('las copias antiguas, sin ajustes, siguen valiendo y no tocan nada',()=>{
  const x=readProjectBackup(JSON.stringify({format:'tactikvelo-backup',version:1,routes:[],strategies:[],plans:[],reports:[],calibration:[]}));assert.equal(x.settings,undefined);
  const mine={garage:normalizeGarage({rider:{ftp:200}}),settings:readSettings(box(full))},p=planRestore(mine,{});
  assert.deepEqual(p.differ,[]);assert.ok(sameSettings(p.keep.settings,mine.settings));assert.deepEqual(p.keep.garage,mine.garage);
});
test('lo que no es válido se descarta; lo de fábrica cuenta como sin tocar',()=>{
  assert.deepEqual(normalizeSettings({pantry:{own:[{id:'x"><img',name:'a',kind:'gel'},{...food('b'),kind:'otro'}],edits:{'"':{hc:1}}},hour:{slots:'no'},sweat:'normal',sweatMl:'<b>',kit:{hidden:['"']},pockets:'si',workRoad:{mode:'x'}}),{});
  assert.deepEqual(normalizeSettings({pantry:{on:{}}}),{pantry:{on:{}}},'desmarcarlo todo es una elección');
  assert.equal(normalizeSettings({pantry:{own:[{...food('c'),name:'<img src=x>'}]}}).pantry.own[0].name,'img src=x');
});
test('nube: cada ajuste se combina por separado',()=>{
  const base=normalizeSettings({sweat:'high',hour:{slots:[],terrain:true}}),l={...base,sweatMl:'high'},r={...base,sweat:'low'};
  assert.deepEqual(mergeSettings(l,r,base),{value:{...r,sweatMl:'high'},conflicts:[]});
  assert.deepEqual(mergeSettings({...base,sweat:'low'},{hour:base.hour},base).conflicts,['sweat']);
  assert.equal(mergeSettings({...base,sweat:'low'},{hour:base.hour},base,'cloud').value.sweat,undefined);
  assert.deepEqual(mergeSettings(base,{hour:base.hour},base).value,{hour:base.hour},'borrado en otro equipo');
});
test('nube: un dispositivo nuevo recibe y nunca borra; una versión antigua no hace perder nada',()=>{
  const s=readSettings(box(full));
  assert.ok(sameSettings(mergeSettings({},s,undefined).value,s));assert.ok(sameSettings(mergeSettings(s,{},undefined).value,s));
  // La v160 reescribe el perfil sin estos ajustes: no equivale a borrarlos.
  assert.ok(sameSettings(mergeSettings(s,undefined,s).value,s));assert.ok(sameSettings(mergeSettings({},undefined,s).conflicts,[]));
});
test('despensa: los alimentos propios de las dos partes se conservan al elegir',()=>{
  const a={edits:{gel:{hc:40}},own:[food('a')]},b={edits:{gel:{hc:30}},own:[food('b','Otro')],on:{'mio-b':true}};
  const j=joinPantry(a,b);assert.deepEqual(j.own.map(f=>f.id),['mio-a','mio-b']);assert.equal(j.edits.gel.hc,40);assert.ok(j.on['mio-b']&&j.on.gel,'sigue marcado lo de fábrica');
  assert.deepEqual(mergeSettings({pantry:a},{pantry:b},undefined,'cloud').value.pantry.own.map(f=>f.id),['mio-b','mio-a']);
});
test('archivo: pregunta solo por lo que difiere y suma las bicis',()=>{
  const bike=(id,mass)=>({id:'b-'+id,name:id,profile:'gravel',mass});
  const mine={garage:normalizeGarage({rider:{ftp:250},bikes:[bike('1',8)]}),settings:{sweat:'high',sweatMl:'high'}};
  const same=planRestore(mine,{garage:{rider:{mass:70},bikes:[bike('1',8),bike('2',9)]},settings:{sweat:'high'}});
  assert.deepEqual(same.differ,[]);assert.equal(same.keep.garage.bikes.length,2);assert.equal(same.keep.garage.rider.mass,70);
  const p=planRestore(mine,{garage:{rider:{ftp:300},bikes:[bike('2',9)]},settings:{sweat:'low'}});
  assert.deepEqual(p.differ,['Mis datos y Mi garaje','Sal del sudor']);assert.equal(p.keep.garage.rider.ftp,250);assert.equal(p.take.garage.rider.ftp,300);
  assert.equal(p.take.garage.bikes.length,2);assert.equal(p.take.settings.sweatMl,'high');
});
test('cada clave está una vez y un garaje vacío en la nube no crea conflicto',()=>{
  const keys=Object.values(SETTINGS).map(x=>x[0]);assert.equal(new Set(keys).size,keys.length);
  const g=normalizeGarage({rider:{ftp:250}});assert.equal(decideGarageSync(g,{revision:'a',garage:normalizeGarage(null)},null).action,'upload');
});
