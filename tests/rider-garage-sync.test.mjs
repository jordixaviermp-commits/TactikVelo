import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeGarage, decideGarageSync } from '../rider-profile.js';
const g=normalizeGarage({rider:{ftp:250,mass:70},bikes:[{id:'b-road',name:'Road',profile:'road_endurance',mass:8}]});
const empty=normalizeGarage(null);
const row={revision:'a',garage:g};
test('new install restores profile and garage; first device uploads legacy data',()=>{
 assert.equal(decideGarageSync(null,row,null).action,'download');
 assert.equal(decideGarageSync(g,null,null).action,'upload');
 assert.equal(decideGarageSync(empty,row,null).action,'download');
});
test('unchanged cloud accepts deliberate local edits and empty garage',()=>{
 assert.equal(decideGarageSync(empty,row,row).action,'upload');
 assert.equal(decideGarageSync(g,{revision:'b',garage:empty},row).action,'download');
});
test('conflicting edits need a deliberate selection; deleted cloud cannot silently reappear',()=>{
 const remote={revision:'b',garage:normalizeGarage({...g,rider:{ftp:280,mass:70}})};
 assert.equal(decideGarageSync(empty,remote,row).action,'conflict');
 assert.equal(decideGarageSync(empty,remote,row,'cloud').action,'download');
 assert.equal(decideGarageSync(empty,remote,row,'local').action,'upload');
 assert.equal(decideGarageSync(g,null,row).action,'conflict');
 assert.equal(decideGarageSync(g,null,row,'local').action,'upload');
});
