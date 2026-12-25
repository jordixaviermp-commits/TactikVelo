import test from 'node:test';
import assert from 'node:assert/strict';
import { predictScenarios, rideLoad } from '../logic.js';
import { workStudy } from '../work-plan.js';
import { stress, effortName, workHtml, trustHtml } from '../analisis.js';

const points = Array.from({length:101},(_,i) => ({d:i*100, lat:40+i/1000, lon:2, es:Math.min(Math.max(0,i-60),20)*4}));
const pace = {ftp:245,intent:'tempo'}, climbs = [{start:6000,end:8000}];
const {tl,slow} = predictScenarios(points,pace,{});
const load = rideLoad(tl.seg,pace.ftp);
const show = (config={},more={},sel) => workHtml({total:tl.total,load,study:workStudy({points,tl,slow,pace,climbs,options:{},config}),config:{budget:0,reserve:0,...config},ftp:pace.ftp,ftpSure:true,meals:'',...more},{total:10000,sel});

test('la carga es horas por IF al cuadrado: una hora al FTP son 100',()=>{
  assert.equal(stress({if:1,movingMs:3600000}),100);
  assert.equal(stress({if:.5,movingMs:7200000}),50);
  assert.equal(stress({if:null,movingMs:3600000}),null);
  assert.equal(effortName(.6),'suave');assert.equal(effortName(1),'de umbral');
});
test('Análisis enseña kJ, IF, NP y carga, y dice si el objetivo alcanza',()=>{
  const total=workStudy({points,tl,slow,pace,climbs,options:{}}).curve.total;
  const html=show();
  for(const text of ['kJ de trabajo','intensidad (IF)','normalizada (NP)','como el TSS','Variabilidad','Trabajo por km','Última subida','Objetivo y reserva','Si cambias el ritmo'])assert.ok(html.includes(text),text);
  assert.doesNotMatch(html,/undefined|NaN|Infinity/);
  assert.match(show({budget:10000}),/El Conservador también encaja/);
  assert.match(show({budget:total/2}),/nt-bad">Faltan/);
});
test('sin FTP no se inventan IF ni carga; sin potencia se dice',()=>{
  const html=show({},{ftp:null});
  assert.match(html,/<b>—<\/b><small>intensidad/);assert.doesNotMatch(html,/como el TSS/);assert.match(html,/Sin él no hay IF ni carga/);
  assert.match(workHtml({load,study:null},{total:1}),/Trabajo sin estimar/);
});
test('cada tramo se abre con su parte del total',()=>{
  assert.match(show({},{},'s0'),/Parte del total/);assert.doesNotMatch(show(),/Parte del total/);
});
test('la confianza cuenta los datos listos y lleva a arreglar cada uno que falta',()=>{
  const item=(key,ok)=>({key,ok,name:key,state:'x',have:'',gives:''});
  const html=trustHtml({trust:{level:'BAJA',path:'',items:['surface','elevation','weather','pace','rides'].map((k,i)=>item(k,i===1))}});
  assert.match(html,/1 de 5 datos listos/);
  assert.equal((html.match(/aria-label="(?:Revisar|Añadir)/g)||[]).length,4);
  assert.match(html,/data-nt-cross="tiempo:horas"/);
});
