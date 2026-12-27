import test from 'node:test';
import assert from 'node:assert/strict';
import {headwinds,firstRain,moments,packText,headMs,briefingWind,bottleText,briefingCarbs,briefingMarks,briefingProfile,supplyPoints} from '../briefing.js';
import {heroHtml,untilText} from '../home.js';

const row=(d,kind,wind=20,x={})=>({d,kind,wind,gust:wind+10,...x});
test('El viento de cara se junta por tramos y se queda con los más largos',()=>{
  const rows=[row(0,'cara'),row(5000,'cara',28),row(10000,'favor'),row(11000,'cara'),row(20000,'lateral'),row(30000,'cara',15),row(31000,'poco')];
  const out=headwinds(rows,40000);
  assert.deepEqual(out.map(s=>[s.from,s.to,s.wind]),[[0,20000,28]],'el respiro de 1 km no lo parte y el kilómetro suelto no se cuenta');
  assert.equal(headwinds([row(0,'cara'),row(1000,'favor')],9000).length,1,'si solo hay tramos cortos, se enseñan');
  assert.equal(headwinds([],9000).length,0);
});
test('El viento de cara termina en el primer km sin previsión y el porcentaje solo incluye la distancia cubierta',()=>{
  const rows=[row(0,'lateral'),row(20000,'cara',28),{d:40000,out:true},{d:300000,out:true}];
  const w=briefingWind(rows,300000,d=>d/20000*3600000,{cara:'c',lateral:'l'});
  assert.equal(w.partial,true);
  assert.equal(w.against,3600000);
  assert.equal(w.share,.5);
  assert.deepEqual(w.cuts,[{from:0,to:20000,color:'l'},{from:20000,to:40000,color:'c'}]);
  const list=moments({rows,total:300000,clock:d=>'km '+d/1000});
  assert.deepEqual(list.map(m=>[m.at,m.until]),[['km 20','km 40']]);
});
test('Un hueco breve de previsión separa los tramos de viento y no equivale a calma',()=>{
  const rows=[row(0,'cara'),row(5000,'cara',32,{out:true,pop:90}),row(5500,'cara'),row(10000,'favor')];
  assert.deepEqual(headwinds(rows,10000).map(s=>[s.from,s.to]),[[0,5000],[5500,10000]]);
  assert.equal(firstRain(rows),null);
  const wind=r=>briefingWind(r,10000,d=>d,{cara:'c',favor:'f'});
  assert.equal(wind(rows).against,9500);
  assert.equal(wind(rows).share,1);
  assert.deepEqual(wind([{d:0,kind:'cara',wind:null},{d:5000,kind:'',wind:21}]),{cuts:[],partial:false,share:null,against:0});
  const full=wind([row(0,'favor'),row(3000,'cara')]);
  assert.equal(full.partial,false);
  assert.equal(full.share,.7);
});
test('La lluvia avisa donde empieza y con lo máximo que alcanza',()=>{
  assert.deepEqual(firstRain([row(0,'poco',5,{pop:10}),row(5000,'poco',5,{pop:45,mm:.4}),row(9000,'poco',5,{pop:70,mm:1})]),{d:5000,pop:70,mm:1});
  assert.equal(firstRain([row(0,'poco',5,{pop:39})]),null);
});
test('Lo que pasa en ruta sale por orden de paso, con lo grave delante si coincide',()=>{
  const list=moments({rows:[row(0,'poco'),row(10000,'cara'),row(20000,'favor')],total:40000,clock:d=>'k'+d/1000,sunsets:[{d:35000,at:'19:47'}],
    stops:[{d:30000,kind:'water',title:'Fuente',note:''}],dry:[{from:30000,to:40000}],climbs:[1,2,3,4].map(i=>({name:'S'+i,d0:i*1000,d1:i*1000+900,gain:i*10,avg:.05}))});
  assert.deepEqual(list.map(m=>m.title),['S2','S3','S4','Viento de cara','Sin agua','Fuente','Se hace de noche']);
  assert.equal(list[3].until,'k20');assert.equal(list[4].note,'Hasta la meta');
});
test('Cada ocaso usa su hora real aunque coincida con una parada',()=>{
  const sunsets=[{d:10000,at:'19:10'},{d:270000,at:'19:11 +1'}];
  const list=moments({rows:[],total:300000,clock:()=> '18:50',stops:[{d:10000,kind:'stop'}],sunsets});
  assert.deepEqual(list.filter(m=>m.kind==='moon').map(m=>m.at),['19:10','19:11 +1']);
  assert.equal(list.find(m=>m.kind==='stop').at,'18:50');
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

test('Los bidones conservan la mezcla individual, incluso con el mismo volumen',()=>{
  assert.equal(bottleText([{n:2,ml:600,hc:60}]),'2 × 600 ml\n60 g HC por bidón');
  assert.equal(bottleText([{n:1,ml:600,hc:0},{n:1,ml:600,hc:60}]),'600 ml · Solo agua\n600 ml · 60 g HC');
  assert.match(bottleText([{n:1,ml:500,hc:0,na:200}]),/Sales · 0 g HC/);
});

test('El polvo ya sale en el maillot, el bidón recogido se cuenta lleno y solo se consume una parte',()=>{
  const bike={bottles:[{n:1,hc:30},{n:1,hc:51}],sachets:{n:2,hc:41}};
  const totals={bikeLoaded:81,pocketHc:40,stopHc:25,hc:180,pickHc:30,refillHc:45,objective:210};
  const supply={events:[{kind:'pick',ml:600,hc:60},{kind:'refill',ml:900,hc:65}]};
  const {start,collect,total,notes}=briefingCarbs({bike,totals},supply);
  assert.deepEqual([start,collect,total],[202,85,205]);
  assert.match(notes.join(' '),/2 sobres al salir \(81 g\)/);
  assert.equal(briefingCarbs({bike:{...bike,sachets:null},totals},supply).collect,150);
});

test('El perfil mantiene comida, bebida, puesto, recarga y recogida con kilómetros y horas',()=>{
  const total=40000,d=18000,clock=x=>x===d?'00:44 +1':'00:12 +1';
  const items=[{n:1,food:{kind:'gel',name:'Gel <prueba>',hc:30}},{n:1,food:{kind:'bebida',name:'Isotónica',hc:20}}];
  const points=supplyPoints([{d,ms:100},{d,ms:100,ml:600,hc:40}],{events:[
    {kind:'refill',ms:100,ml:500,hc:0},{kind:'pick',ms:100,ml:600,hc:40,leftMl:200,leftHc:12}
  ]},'agua',new Map([[d,4]]));
  const marks=briefingMarks({total,clock,meals:[{d,items},{d:500,items:[]}],progress:{marks:[{d:8000,bottle:1,quarter:1,totalMl:150}]},
    points,stops:[{kind:'stop',d,title:'Puesto A'}]});
  assert.deepEqual(marks.map(m=>m.kind),['drink','stop','water','bottle','food','drink']);
  assert.equal(marks[0].label,'Bidón 1 · ¼ · 150 ml acumulados');
  assert.match(marks[2].label,/Rellena 500 ml · agua · 4 min/);
  assert.match(marks[3].label,/200 ml \(12 g HC\).*600 ml · 40 g HC/);
  assert.equal(marks[4].at,'00:44 +1');
  const graph=briefingProfile({id:'trial',track:{distance:total,points:[]},marks,read:()=>'',dry:[],arrival:'01:00 +1'});
  assert.match(graph.plot,/gl-axis/);
  assert.match(graph.plot,/km 18,0 · 00:44 \+1 · Gel &#60;prueba&#62; · 30 g/);
  assert.doesNotMatch(graph.plot+graph.steps,/<prueba>|undefined|NaN/);
  assert.equal(graph.steps.match(/<li>/g).length,6);
});

test('La ultra agrupa símbolos sin perder pasos ni alterar el recuento',()=>{
  const marks=Array.from({length:80},(_,i)=>({d:i*2000,kind:'food',at:'09:45',label:'Barrita '+i}));
  const {steps,plot}=briefingProfile({id:'ultra',track:{distance:160000,points:[]},marks,read:()=>'',dry:[],arrival:'23:55'});
  assert.equal(steps.match(/<li>/g).length,80);
  assert.match(steps,/Barrita 79/);
  assert.match(plot,/80 tomas/);
  assert.ok(plot.match(/class="gl-pin /g).length<20);
});
