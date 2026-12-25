import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeStrategies,nextName,compareStrategies,STRATEGIES_MAX} from '../estrategias.js';
import {readProjectBackup} from '../logic.js';
const plan={start:1e12,pace:{ftp:250},wps:[]};
test('Las estrategias guardadas llegan limpias',()=>{
  assert.deepEqual(normalizeStrategies(undefined),[]);
  assert.equal(normalizeStrategies([{id:'a',plan},{id:'a',plan},{id:'b'},null,{id:'<x>',plan}]).length,1);
  assert.equal(normalizeStrategies(Array.from({length:20},(_,i)=>({id:'e'+i,plan}))).length,STRATEGIES_MAX);
  assert.equal(nextName(['Estrategia 1','Tranquila','Estrategia 3']),'Estrategia 2');
});
test('La comparación dice qué cambia y cuánto',()=>{
  const rows=compareStrategies({total:7200000,kj:1500,intent:'Z2'},{total:9000000,kj:1500,intent:'Tempo'}),by=n=>rows.find(r=>r.name===n);
  assert.equal(by('Duración').diff,'+30 min');assert.ok(by('Trabajo').same);assert.equal(by('Intensidad').same,false);assert.equal(by('Tomas'),undefined);
});
test('La copia de seguridad acepta las estrategias guardadas y rechaza las rotas',()=>{
  const copy=versions=>JSON.stringify({format:'tactikvelo-backup',version:1,created:1,routes:[{id:'r1',name:'Ruta',at:1,pts:[[42,0],[42.1,0]]}],strategies:[{id:'r1',stage:'plan',...plan,strategyName:'La "buena"',versions}],plans:[],reports:[],calibration:[]});
  const v={id:'e1',name:'Otra',at:1,plan,facts:{total:1}};
  assert.equal(readProjectBackup(copy([v])).strategies[0].versions.length,1);
  assert.throws(()=>readProjectBackup(copy([{...v,plan:{...plan,wps:'no'}}])),/estrategia no válida/);
  assert.throws(()=>readProjectBackup(copy(Array(9).fill(v))),/estrategia no válida/);
});
