import test from 'node:test';
import assert from 'node:assert/strict';
import {profileFoodDistance} from '../lib/edge850-v50.js';

// Filas TV1 en metros y segundos. Las paradas de 150 s y 600 s no se pedalean.
const rows=[[0,0,0],[1000,100,150],[3000,350,0],[5000,750,600],[9000,1550,0]];
const work={samples:[{d:0,kj:0},{d:1000,kj:30},{d:3000,kj:30},{d:5000,kj:90},{d:9000,kj:190}]};
const at=(d,remainingSec,remainingKj,age)=>profileFoodDistance(rows,d,work,{remainingSec,remainingKj},age);

test('Perfil v59 · el tiempo de marcha excluye las paradas incluso al reanudar en un control',()=>{
  assert.equal(at(0,200,null,0),3000);
  assert.equal(at(1000,50,null,0),2000);
  assert.equal(at(4000,300,null,10),7000);
});

test('Perfil v59 · la toma dinámica respeta el mínimo y cruza los tramos sin trabajo',()=>{
  assert.equal(at(0,1000,60,0),5000);
  assert.equal(at(0,1000,60,300),4000);
  assert.equal(at(1200,1000,15,700),3500);
});

test('Perfil v59 · el reloj limita la espera si el trabajo no alcanza el umbral',()=>{
  assert.equal(at(3500,100,180,800),4000);
  assert.equal(at(4000,300,999,10),7000);
  assert.equal(at(4000,0,0,900),4000);
});

test('Perfil v59 · sin marcas en meta, tras la última toma o fuera del recorrido',()=>{
  assert.equal(at(8500,100,999,900),null);
  assert.equal(at(8500,100,2,900),8580);
  assert.equal(at(8500,null,null,600),null);
  assert.equal(at(8500,25,null,600),null);
});
