import test from 'node:test';
import assert from 'node:assert/strict';
import {joinCells,fillCells,longCells,gradeCells,legendOf,passesAt,GRADE_ORDER} from '../book-layers.js';

const c=(from,to,key)=>({from,to,key,label:key,color:key});
test('Las capas cubren todo el recorrido y dejan ver lo que falta', () => {
  assert.deepEqual(joinCells([c(0,5,'a'),c(5,9,'a'),c(9,12,'b')]).map(x=>[x.from,x.to,x.key]),[[0,5,'a'],[5,9,'a'],[9,12,'b']].reduce((o,x)=>o.at(-1)?.[2]===x[2]?(o.at(-1)[1]=x[1],o):[...o,x],[]));
  const full=fillCells([c(100,300,'pista'),c(300,500,'carretera')],900,{key:'',label:'Sin datos',color:'gris'});
  assert.deepEqual(full.map(x=>[x.from,x.to,x.key]),[[0,100,''],[100,300,'pista'],[300,500,'carretera'],[500,900,'']]);
  assert.equal(legendOf(full).reduce((s,x)=>s+x.m,0),900);
});
test('La lista de firme no se parte por un cambio corto', () => {
  assert.deepEqual(longCells([c(0,1000,'pista'),c(1000,1050,'carretera'),c(1050,3000,'pista')]).map(x=>[x.from,x.to,x.key]),[[0,3000,'pista']]);
});
test('La pendiente usa los cortes del perfil y distingue la bajada', () => {
  const pts=[{d:0,es:0},{d:1000,es:80},{d:2000,es:80},{d:3000,es:20}].map(p=>({lat:0,lon:0,...p}));
  const cells=gradeCells(pts);
  assert.deepEqual(cells.map(x=>x.key),['g3','g1','down']);
  assert.deepEqual(legendOf(cells,GRADE_ORDER).map(x=>x.key),['g3','g1','down']);
});
test('En ida y vuelta un toque encuentra los dos pasos', () => {
  const line=[{x:0,y:0,d:0},{x:100,y:0,d:5000},{x:0,y:0,d:10000}];
  assert.deepEqual(passesAt(line,{x:20,y:4}).map(Math.round),[1000,9000]);
  assert.deepEqual(passesAt(line,{x:20,y:80}),[]);
});
