import test from 'node:test';
import assert from 'node:assert/strict';
import {headwinds,firstRain,moments,packText,headMs} from '../briefing.js';
import {heroHtml,untilText} from '../home.js';

const row=(d,kind,wind=20,x={})=>({d,kind,wind,gust:wind+10,...x});
test('El viento de cara se junta por tramos y se queda con los más largos',()=>{
  const rows=[row(0,'cara'),row(5000,'cara',28),row(10000,'favor'),row(11000,'cara'),row(20000,'lateral'),row(30000,'cara',15),row(31000,'poco')];
  const out=headwinds(rows,40000);
  assert.deepEqual(out.map(s=>[s.from,s.to,s.wind]),[[0,20000,28]],'el respiro de 1 km no lo parte y el kilómetro suelto no se cuenta');
  assert.equal(headwinds([row(0,'cara'),row(1000,'favor')],9000).length,1,'si solo hay tramos cortos, se enseñan');
  assert.equal(headwinds([],9000).length,0);
});
test('La lluvia avisa donde empieza y con lo máximo que alcanza',()=>{
  assert.deepEqual(firstRain([row(0,'poco',5,{pop:10}),row(5000,'poco',5,{pop:45,mm:.4}),row(9000,'poco',5,{pop:70,mm:1})]),{d:5000,pop:70,mm:1});
  assert.equal(firstRain([row(0,'poco',5,{pop:39})]),null);
});
test('Lo que pasa en ruta sale por orden de paso, con lo grave delante si coincide',()=>{
  const list=moments({rows:[row(0,'poco'),row(10000,'cara'),row(20000,'favor')],total:40000,clock:d=>'k'+d/1000,night:35000,
    stops:[{d:30000,kind:'water',title:'Fuente',note:''}],dry:[{from:30000,to:40000}],climbs:[1,2,3,4].map(i=>({name:'S'+i,d0:i*1000,d1:i*1000+900,gain:i*10,avg:.05}))});
  assert.deepEqual(list.map(m=>m.title),['S2','S3','S4','Viento de cara','Sin agua','Fuente','Se hace de noche']);
  assert.equal(list[3].until,'k20');assert.equal(list[4].note,'Hasta la meta');
});
test('La cuenta atrás va por días de calendario',()=>{
  const at=(d,h)=>new Date(2026,11,d,h).getTime();
  assert.equal(untilText(at(26,9),at(25,23)),'Sales mañana');assert.equal(untilText(at(25,18),at(25,9)),'Sales hoy');
  assert.equal(untilText(at(25,8),at(25,9)),'Hoy');assert.equal(untilText(at(20,9),at(25,9)),'Ya pasó');assert.equal(untilText(at(31,1),at(25,23)),'Faltan 6 días');
});
test('La chuleta junta lo que va en el maillot y suma el rato de cara',()=>{
  assert.equal(packText([{name:'Gel',n:1},{name:'Plátano',n:1},{name:'Gel',n:1}]),'2 × gel, plátano');
  assert.equal(packText('ABCDEFG'.split('').map(name=>({name,n:1})),4),'A, b, c y 4 más');assert.equal(packText([]),'');
  assert.equal(headMs([row(0,'cara'),row(5000,'poco'),row(9000,'cara')],10000,d=>d*2),12000);
});
test('Inicio destaca Compartir solo con plan, sea cual sea el día de la salida',t=>{
  const at=(d,h)=>new Date(2026,11,d,h).getTime();
  const summary={total:3*3600000,marginTotal:4*3600000};
  const card=(start,ready=true)=>heroHtml({id:'ruta-1',name:'Serra del Vent',ready,when:'',facts:[],trace:'',close:'',start,summary});
  t.mock.method(Date,'now',()=>at(26,1));
  assert.match(card(at(25,22)),/Horario en curso/);
  for(const start of [null,at(23,9),at(25,22),at(26,9),at(27,8),at(29,8)]){
    const html=card(start);
    assert.match(html,/data-act="lib-share"[^>]+data-id="ruta-1"[^>]+data-next[^>]*>Compartir<\/button>/);
    assert.equal(html.match(/data-next/g)?.length,1);
    assert.doesNotMatch(html,/Compara|sec-compare/);
    assert.match(html,/data-home-garmin="ruta-1"/);
    assert.doesNotMatch(card(start,false),/lib-share|data-next|data-home-garmin/);
  }
});
