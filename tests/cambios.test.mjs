import test from 'node:test';
import assert from 'node:assert/strict';
import {diffPoints,changesHtml,changeRuns,countChanges} from '../cambios.js';
const p=(km,label='1× Gel')=>({d:km*1000,label});
const kinds=(a,b)=>diffPoints(a,b).map(x=>x.kind);
test('lo que sigue en su sitio no cuenta como cambio',()=>assert.deepEqual(kinds([p(10.01),p(30)],[p(10),p(30)]),[]));
test('distingue añadida, quitada, movida y cambiada',()=>{
  assert.deepEqual(kinds([p(10),p(20)],[p(10)]),['added']);
  assert.deepEqual(kinds([p(10)],[p(10),p(20)]),['missing']);
  assert.deepEqual(kinds([p(14)],[p(10)]),['moved']);
  assert.deepEqual(kinds([p(10,'2× Barrita')],[p(10,'1× Barrita')]),['changed']);
});
test('una toma añadida al lado de otra igual no se confunde con ella',()=>{
  const [x,...rest]=diffPoints([p(10),p(10.5)],[p(10)]);assert.equal(x.kind,'added');assert.equal(x.mine.d,10500);assert.equal(rest.length,0);
});
test('los botones y sus funciones van en el mismo orden, y los textos se escapan',()=>{
  const a=()=>1,b=()=>2,C={engine:'Central',groups:[{name:'Ritmo',rows:[{name:'<b>',mine:'1',motor:'2',to:'x',run:a}]},{name:'Agua',rows:[{name:'n',mine:'1',motor:'2',to:'x'},{name:'m',mine:'1',motor:'2',to:'x',run:b}]}]};
  assert.deepEqual(changeRuns(C),[a,b]);assert.equal(countChanges(C.groups),3);
  const h=changesHtml(C);assert.equal(h.match(/data-cb-back/g).length,2);assert.ok(!h.includes('<b><b>'));
});
