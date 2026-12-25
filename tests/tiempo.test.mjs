import test from 'node:test';
import assert from 'node:assert/strict';
import {peaks,hourGroups} from '../tiempo.js';
import {noticeThemes,pending} from '../avisos.js';
import * as R from '../logic.js';

const at=(h,m=0)=>new Date(2026,5,1,h,m).getTime();
const row=(d,eta,o={})=>({d,eta,t:'',wind:10,gust:20,feels:15,temp:18,pop:0,mm:0,code:1,kind:'poco',...o});

test('Lo que más se nota: racha, frío, calor y lluvia solo si pasan de lo normal, y luz solo dentro de la ruta',()=>{
  const rows=[row(0,at(8)),row(20000,at(9),{gust:55,feels:4}),row(40000,at(10),{temp:31,pop:60})],start=at(8),total=3*3600000;
  const all=peaks(rows,{sun:{rise:at(8,30),set:at(21)},start,total,at:ms=>ms/total*40000});
  assert.deepEqual(all.map(p=>p.id).sort(),['cold','gust','hot','rain','rise']);
  assert.equal(all.find(p=>p.id==='gust').d,20000);assert.equal(all.find(p=>p.id==='rain').d,40000);
  assert.ok(all.every((p,i)=>!i||p.d>=all[i-1].d),'en orden de paso');
  const calm=peaks([row(0,at(10)),row(30000,at(11))],{sun:{rise:at(7),set:at(21)},start:at(10),total:3600000,at:()=>0}).map(p=>p.id);
  for(const id of ['hot','rain','rise','set'])assert.ok(!calm.includes(id),id);
});
test('Las horas de reloj agrupan los puntos de paso y dicen lo peor de cada una',()=>{
  const g=hourGroups([row(0,at(8,10)),row(8000,at(8,50),{pop:40,mm:1,code:61,kind:'cara'}),row(9000,at(8,55),{kind:'cara'}),row(20000,at(9,20),{out:true})]);
  assert.deepEqual(g.map(x=>[x.h,x.rows.length,x.out]),[[8,3,false],[9,1,true]]);
  assert.equal(g[0].pop,40);assert.equal(g[0].kind,'cara');assert.equal(g[0].worst.code,61);
});
test('Los avisos van por temas, lo más grave delante y las descargas juntas al final',()=>{
  const n=(id,level,category,o={})=>({id,key:id,level,category,text:id,badge:true,...o});
  const rows=[n('data-weather','warn','clima',{data:{}}),n('viento','warn','clima'),n('sal','warn','avituallamiento',{d:9}),n('gel','warn','avituallamiento',{d:3}),n('agua-1','bad','agua'),n('raro','info','otra')];
  assert.deepEqual(noticeThemes(rows).map(t=>t.key),['agua','clima','avituallamiento','plan','datos']);
  assert.deepEqual(noticeThemes(rows).find(t=>t.key==='avituallamiento').rows.map(r=>r.id),['gel','sal'],'por orden de paso');
  assert.ok(pending({level:'bad',badge:false}),'un crítico leído sigue pendiente');assert.ok(!pending({level:'warn',badge:false}));
});
test('La campana cuenta las descargas fallidas una vez y no cuenta las que están en marcha',()=>{
  const n=(id,level='warn',badge=true)=>({id,level,badge});
  assert.equal(R.noticeCount([]),0);
  assert.equal(R.noticeCount([n('agua-1','bad'),n('data-weather'),n('data-elevation'),n('data-osm-water')]),2);
  assert.equal(R.noticeCount([n('data-weather','info'),n('viento')]),1);
  assert.equal(R.noticeCount([n('viento','warn',false)]),0);
});
