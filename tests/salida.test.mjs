import test from 'node:test';
import assert from 'node:assert/strict';
import {monthCells,monthOf,startValue,quickDays,startNotes,FORECAST_DAYS} from '../salida.js';
import {detailsHtml} from '../estrategias.js';
import {foodIssues} from '../nutri.js';
const at=(...d)=>new Date(...d).getTime(),day=at(2028,1,29);
test('El mes empieza en lunes y la hora escrita se comprueba',()=>{
  const cells=monthCells(monthOf(day));
  assert.equal(cells[0],null);assert.equal(cells.filter(x=>x!==null).length,29);
  assert.equal(startValue({day,h:'07',min:'45'}),at(2028,1,29,7,45));
  for(const p of [{h:'24',min:'00'},{h:'09',min:'60'},{h:'',min:'10'},{h:'-1',min:'10'}])assert.equal(startValue({day,...p}),null);
});
test('Los días a un toque no se repiten y siempre miran adelante',()=>{
  for(let i=0;i<7;i++){const now=at(2028,1,21+i,18),q=quickDays(now),days=q.map(x=>x[1]);
    assert.equal(new Set(days).size,days.length);assert.equal(q[0][0],'Hoy');assert.ok(days.every(d=>d>=at(2028,1,21+i)&&d<=at(2028,1,28+i)));
    assert.ok(days.some(d=>new Date(d).getDay()===6)&&days.some(d=>new Date(d).getDay()===0));}
});
test('La salida elegida dice cuándo llegas, si hay luz y si habrá previsión',()=>{
  const now=at(2028,1,1,12),D={now,total:3*36e5,weather:true,dark:()=>0},said=(ms,x={})=>startNotes(ms,{...D,...x}).notes.map(n=>n[1]).join(' | ');
  assert.equal(startNotes(at(2028,1,2,9),D).arrive,'12:00');assert.match(startNotes(at(2028,1,2,23),D).arrive,/^02:00 del /);
  assert.equal(said(at(2028,1,2,9)),'Con luz en toda la ruta');assert.match(said(at(2028,1,2,9),{dark:()=>95}),/1 h 35 sin luz/);assert.match(said(at(2028,1,1,9)),/ya ha pasado/);
  assert.doesNotMatch(said(at(2028,1,FORECAST_DAYS,9)),/previsión/);assert.match(said(at(2028,1,1+FORECAST_DAYS,9)),/Aún no hay previsión/);assert.doesNotMatch(said(at(2028,1,25,9),{weather:false}),/previsión/);
  assert.equal(said(at(2028,1,2,9),{dark:()=>null}),'');
});
const V={title:'T',note:'N',intent:'Z2',locked:true,issues:[{text:'<b>x',bad:true,kind:'water',go:'f-bidones'},{text:'Altitud',kind:'alert',go:''}],offer:null,facts:[['Salida','09:00']],third:'Duración',hours:[{on:true,cells:['09:00','12:00','3 h','—','Bien']}],waterNote:'2 bidones',water:[],controls:[],precision:'P',redo:[{op:'todo',name:'Todo',note:'Pierdes tus <tomas>'}]};
test('Los detalles escapan los textos y solo ofrecen otra hora si la hay',()=>{
  const h=detailsHtml(V);assert.doesNotMatch(h,/<b><b>x|<tomas>|data-es="apply"/);assert.match(h,/data-es-go="f-bidones"/);assert.match(h,/data-es-lock[^>]* checked/);
  assert.match(detailsHtml({...V,offer:{from:'09:00',to:'08:30',ok:true}}),/08:30[\s\S]*Aplicar horario propuesto/);
});
test('Comida: faltan hidratos por debajo del 85 % y sobra cafeína por encima del límite',()=>{
  const x=(pct,caf)=>foodIssues({target:200,hc:pct*2,pct,caf,cafMax:200}).map(i=>i.id);
  assert.deepEqual(x(84,200),['hidratos']);assert.deepEqual(x(85,201),['cafeina']);assert.deepEqual(foodIssues({target:0,hc:0,pct:NaN,caf:0,cafMax:200}),[]);
});
