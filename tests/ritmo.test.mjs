// Bicicleta y ritmo: lo que la ventana deduce del plan antes de pintarlo.
import test from 'node:test';
import assert from 'node:assert/strict';
import {paceTodo,paceOwn,paceMeans,paceSections} from '../ritmo.js';
import {routeTodo,joinCells} from '../ruta.js';
import * as R from '../logic.js';

const WATTS={flat:155,climb:185,down:63};
const plan=(pace={},{facts,...more}={})=>{
  const p={intent:'z2',ftp:250,rider:72,bike:8,profile:'road_endurance',ok:{},drift:{on:false},...pace};
  return {pace:p,watts:WATTS,planned:WATTS,climbs:[],unpaved:null,quality:R.paceQuality({pace:p,...facts}),...more};
};
const sure={ftp:true,pFlat:true,pClimb:true,rider:true,bike:true,profile:true};

test('lo que falta por confirmar lleva a su pestaña, y sin nada pendiente no hay aviso',()=>{
  const todo=paceTodo(plan());
  assert.deepEqual(todo.map(t=>[t.tab,t.go]),[['ritmo','vatios'],['bici','peso'],['bici','tipo']]);
  assert.equal(todo[0].text,'FTP sin confirmar: 250 W');
  assert.match(todo[1].ok,/72 kg y bici de 8 kg/);
  assert.deepEqual(paceTodo(plan({ok:sure})),[]);
});
test('una bici de carretera por mucha pista va antes que todo y ofrece el cambio',()=>{
  const [first]=paceTodo(plan({ok:sure},{unpaved:42,facts:{unpavedPct:42}}));
  assert.equal(first.level,'bad');assert.equal(first.text,'42 % de pista: ¿otra bici?');
  assert.deepEqual(first.fix,['Poner Gravel',{'data-profile':'gravel'}]);
  assert.deepEqual(paceTodo(plan({ok:sure,profile:'gravel'},{unpaved:42,facts:{unpavedPct:42}})),[],'con Gravel no avisa');
});
test('la altitud ruidosa avisa en Ruta, no en Ritmo',()=>{
  assert.deepEqual(paceTodo(plan({ok:sure},{facts:{eleNoise:8}})),[]);
  const ruta={goals:[],range:null,noisy:true,known:1,searching:false};
  assert.deepEqual(routeTodo({hasEle:true,ruta}).map(t=>t.go),['altitud']);
});
test('en Ruta manda llegar fuera de hora, y luego el tramo y el firme',()=>{
  const ruta={goals:[{name:'Control',margin:-600000},{name:'Llegada',margin:-60000}],range:[0,40000],full:69600,noisy:false,known:.2,searching:false};
  const list=routeTodo({hasEle:true,ruta});
  assert.deepEqual(list.map(t=>t.go),['objetivos','recorrido','firme']);assert.match(list[0].text,/^Control: llegas 10 min tarde$/);
  assert.deepEqual(routeTodo({hasEle:true,ruta:{...ruta,goals:[],range:null,searching:true}}),[],'mientras busca el firme no avisa');
});
test('los tramos seguidos del mismo color son uno',()=>{
  assert.deepEqual(joinCells([{from:0,to:5,color:'a'},{from:5,to:9,color:'a'},{from:9,to:12,color:'b'},{from:20,to:22,color:'b'}]),[{from:0,to:9,color:'a'},{from:9,to:12,color:'b'},{from:20,to:22,color:'b'}]);
});
test('solo cuenta como decisión tuya lo que se aparta del motor',()=>{
  assert.deepEqual(paceOwn(plan()),[]);
  assert.deepEqual(paceOwn(plan({intent:'custom'},{watts:{...WATTS,climb:210}})),['Subida']);
  assert.deepEqual(paceOwn(plan({intent:'custom'})),['Vatios fijos'],'personalizado con los mismos vatios');
  assert.deepEqual(paceOwn(plan({drift:{on:true}},{climbs:[{name:'Subida 1',own:true},{name:'Subida 2'}]})),['Subida 1','Fatiga']);
});

// Un punto cada 100 m: llano, 3 km al 6 %, 2 km de bajada al 5 % y llano.
const points=Array.from({length:121},(_,i)=>{const d=i*100;return {d,es:d<4000?100:d<7000?100+(d-4000)*.06:d<9000?280-(d-7000)*.05:180}});
const seg={dt:points.slice(1).map(p=>p.d<=4000||p.d>9000?12000:p.d<=7000?30000:7000),w:points.slice(1).map(p=>p.d<=4000||p.d>9000?155:p.d<=7000?200:50)};

test('las medias de un tramo salen del tiempo, no del número de puntos',()=>{
  const mean=paceMeans(points,seg),near=(a,b,m)=>assert.ok(Math.abs(a-b)<1e-6,`${m}: ${a} y no ${b}`);
  near(mean(0,4000).w,155,'vatios en llano');near(mean(0,4000).v,30,'velocidad en llano');near(mean(4000,7000).ms,900000,'tiempo de la subida');
  const m=mean(3000,5000);
  near(m.ms,10*12000+10*30000,'tiempo a caballo de dos tramos');near(m.w,(10*12000*155+10*30000*200)/m.ms,'vatios a caballo de dos tramos');
  near(mean(4050,4080).ms,9000,'un trozo entre dos puntos');
  assert.deepEqual(mean(5000,5000),{ms:0,w:0,v:0});
});
test('la ruta queda partida en tramos seguidos, sin huecos ni trozos sueltos',()=>{
  const climbs=[{i:0,name:'Subida 1',start:4000,end:7000}],list=paceSections(points,climbs);
  assert.equal(list[0].d0,0);assert.equal(list.at(-1).d1,12000);
  for(let i=1;i<list.length;i++)assert.equal(list[i].d0,list[i-1].d1,'cada tramo empieza donde acaba el anterior');
  assert.deepEqual(list.map(s=>s.kind),['flat','climb','down','flat']);
  assert.deepEqual([list[1].id,list[1].name,list[1].c],['c0','Subida 1',climbs[0]]);
  assert.ok(list.filter(s=>s.kind!=='climb').every(s=>s.d1-s.d0>=900));
});
test('una ruta sin subidas ni bajadas es un solo tramo',()=>{
  const list=paceSections(points.map(p=>({d:p.d,es:100})),[]);
  assert.deepEqual(list.map(s=>[s.kind,s.d0,s.d1]),[['flat',0,12000]]);
});
test('dos subidas pegadas siguen siendo dos',()=>{
  const list=paceSections(points,[{i:0,name:'A',start:4000,end:5500},{i:1,name:'B',start:5500,end:7000}]);
  assert.deepEqual(list.filter(s=>s.kind==='climb').map(s=>s.name),['A','B']);
});
