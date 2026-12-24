import test from 'node:test';
import assert from 'node:assert/strict';
import {readProjectBackup} from '../logic.js';
import {defaults,strategyFor,workPreference,cadenceText} from '../work-settings.js';

const kj={...defaults,enabled:true,live:true,budget:1600,reserve:400};

test('se conservan avisos anteriores y las preferencias de bici excluyen objetivos de otra ruta',()=>{
  assert.equal(strategyFor().enabled,false);
  assert.equal(strategyFor().live,false);
  assert.deepEqual(strategyFor(kj),kj);
  assert.deepEqual(workPreference(kj),{...kj,budget:0,reserve:0});
  assert.match(cadenceText(kj),/240 kJ.*300 kJ/);
  assert.match(cadenceText({...kj,mode:'time'}),/25 min.*30 min/);
  assert.equal(cadenceText({...kj,firstKj:300}),'Cada 300 kJ');
  for (const value of [{mode:'kj',live:true},{...kj,everyMin:181},{...kj,firstKj:0},{...kj,mode:'extra'}]) {
    assert.equal(strategyFor(value).enabled,false);
    assert.equal(strategyFor(value).live,false);
  }
});

test('la copia restaura las preferencias de trabajo y rechaza valores fuera de rango',()=>{
  const strategy={id:'a',stage:'plan',start:1,pace:{},wps:[],workKj:1357.1,
    fuel:{bottles:[],refills:[],avoid:[],strategy:kj}};
  const data={format:'tactikvelo-backup',version:1,routes:[{id:'a',name:'Ruta',at:1,pts:[[41,1],[42,1]]}],
    strategies:[strategy],plans:[],reports:[],calibration:[]};
  const restore=()=>readProjectBackup(JSON.stringify(data));
  assert.deepEqual(restore(),data);
  strategy.fuel.strategy={...kj,backupMin:5};
  assert.throws(restore,/estrategia/);
  strategy.fuel.strategy={...kj,auto:true};
  assert.deepEqual(restore(),data);
  assert.equal(strategyFor(strategy.fuel.strategy).auto,true);
  delete strategy.fuel.strategy;
  assert.deepEqual(restore(),data);
});
