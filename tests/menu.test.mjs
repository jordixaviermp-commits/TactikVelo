import test from 'node:test';
import assert from 'node:assert/strict';
import {MENU_INDEX,menuMatch,rideHtml} from '../menu.js';
const find=q=>MENU_INDEX.flatMap(([t,items])=>items.filter(([,n,d,k])=>menuMatch(t+' '+n+' '+d+' '+k,q)).map(([to])=>to));
test('el buscador encuentra por lo que se escribe, no solo por el nombre',()=>{
  assert.ok(find('sodio').includes('f-despensa'));assert.ok(find('GARMIN').includes('!fit'));assert.ok(find('invertir').includes('!range'));
  assert.ok(find('ftp').includes('pace'));assert.ok(find('sudoracion').includes('f-bidones'),'sin acento');assert.ok(find('hora limite').includes('!deadlines'));
  assert.deepEqual(find('zzz'),[]);
});
test('todo lo que estaba en el menú anterior se puede buscar',()=>{
  const all=MENU_INDEX.flatMap(([,i])=>i.map(([to])=>to));assert.equal(new Set(all).size,all.length,'sin repetir');
  for(const to of ['@er-open','briefing','!llevar','!fit','!best','!deadlines','!range','@change-route','sec-compare','!notices','!start-calendar','ruta','pace','mapcard','profbox','climbs','tiempo','wx-chart','wx-table','wx-kit','f-paradas','f-serv','f-bidones','f-avisos','f-hidratos','f-despensa','sec-avit','f-hora','f-reparto','f-lista','roadbook','f-equipo'])assert.ok(all.includes(to),to);
});
test('el resultado de la salida se lee en una frase',()=>{
  const r={name:'<b>',day:'hoy',km:'69',plan:'2:28',real:'2:32',delta:'+4',diffMin:4,diffText:'4 min',stopped:'0',unknown:'0',warn:[],count:0};
  assert.match(rideHtml(r),/4 min más lento que el plan/);assert.match(rideHtml({...r,diffMin:-4}),/más rápido/);assert.match(rideHtml({...r,diffMin:0}),/Clavado/);assert.doesNotMatch(rideHtml(r),/<p><b>/);
});
