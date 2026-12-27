import test from 'node:test';
import assert from 'node:assert/strict';
import {repeatStart,repeatPlan} from '../salida.js';

test('repetir propone otro día a la hora local del plan incluso en un cambio de año',()=>{
  const now=new Date(2026,11,31,20).getTime(),old=new Date(2026,5,1,7,45).getTime();
  const tomorrow=new Date(2027,0,1,7,45).getTime();
  assert.equal(repeatStart(old,now),tomorrow);
  assert.equal(repeatStart(tomorrow,now),new Date(2027,0,2,7,45).getTime());
  assert.equal(repeatStart(null,now),new Date(2027,0,1,9).getTime());
});

test('la copia conserva la configuración y separa fechas, referencias, historial y exportación',()=>{
  const p={id:'a',start:100,stage:'plan',exp:{engine:'mtb2',name:'FIT',reference:'slow',tomas:true},
    strategyRevision:{analyticsId:'TV1'},strategyLock:true,exported:{stamp:'viejo'},strategyName:'A',
    history:[{k:'new'}],versions:[{id:'e3'}],arrivalGoal:300,cutoffs:[{at:240,d:2500}],riskOff:{a:true},
    range:[200,3800],reversed:true,pace:{ftp:290},wps:[{d:1000,stop:5}],fuel:{waterAck:'ok',bottles:[{ml:500}]}};
  const before=structuredClone(p),copy=repeatPlan(p,900,'b');
  assert.equal(copy.start,900);assert.equal(copy.id,'b');
  assert.deepEqual(copy.exp,{engine:'mtb2',tomas:true});
  for(const key of ['stage','range','reversed','pace','wps'])assert.deepEqual(copy[key],p[key],key);
  for(const key of ['strategyRevision','strategyLock','exported','history','versions','strategyName','arrivalGoal','cutoffs','riskOff'])
    assert.ok(!(key in copy),key);
  assert.equal(copy.fuel.waterAck,undefined);
  copy.wps[0].stop=15;copy.fuel.bottles[0].ml=750;copy.pace.ftp=310;
  assert.deepEqual(p,before);
});

test('repetir una salida conserva las paradas manuales y requiere volver a activar las pausas estimadas',()=>{
  const plan={id:'a',pace:{profile:'mtb',goal:'rodar',estimatedPauses:true},
    wps:[{d:1000,stop:0,water:true},{d:5000,stop:7,type:'oficial'}]};
  const before=structuredClone(plan),copy=repeatPlan(plan,900,'b');
  assert.deepEqual(copy.pace,{profile:'mtb',goal:'rodar'});
  assert.deepEqual(copy.wps,plan.wps);
  assert.deepEqual(plan,before);
});
