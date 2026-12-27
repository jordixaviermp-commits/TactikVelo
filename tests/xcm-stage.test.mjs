import test from 'node:test';
import assert from 'node:assert/strict';
import {isXcm,compareImport,stagePlan,keyAscent,technicalPass,stageHtml,splitWork} from '../xcm-stage.js';

const climbs=[{start:0,end:2000,gain:190},{start:3000,end:6000,gain:140}];
const work={total:701.4,samples:[{d:0,kj:0},{d:2000,kj:180},{d:3000,kj:195.6},{d:6000,kj:600.2},{d:7000,kj:701.4}]};
const base={total:7000,hasEle:true,climbs,work};
const render=extra=>stageHtml({...base,format:'GPX',clock:d=>'09:'+(10+d/1000),hm:()=> '10:00',
  climbName:()=>'',watts:()=>245,ride:()=>900000,duration:()=> '15 min',...extra});

test('XCM requiere la bici MTB y un propósito o intensidad de carrera',()=>{
  assert.ok(isXcm({profile:'mtb',goal:'competir',intent:'custom'}));
  assert.ok(isXcm({profile:'mtb',intent:'race'}));
  for(const profile of ['gravel','road_endurance','road_aero'])assert.equal(isXcm({profile,goal:'competir',intent:'race'}),false);
  assert.equal(isXcm({profile:'mtb',intent:'z2'}),false);
});
test('No se compara por nombre, distancia ni solo por extremos',()=>{
  const raw=[[1,1,1],[2,2,2],[3,3,3]];
  assert.equal(compareImport(raw,null),'');
  assert.equal(compareImport(raw,structuredClone(raw)),'same');
  assert.equal(compareImport(raw,[raw[0],[2,2,3],raw[2]]),'elevation');
  assert.equal(compareImport(raw,[raw[0],[2,-2,2],raw[2]]),'samples');
  assert.equal(compareImport(raw,raw.slice(1)),'samples');
});
test('Se elige por kJ incluso cuando otra subida tiene más desnivel. Se conserva el total del Planner',()=>{
  const a=keyAscent(base);
  assert.equal(a.segment,climbs[1]);
  assert.ok(Math.abs(a.kj-404.6)<.00001);
  assert.deepEqual(splitWork(a,work.total),[196,404,101]);
  assert.equal(splitWork(a,work.total).reduce((a,b)=>a+b),Math.round(work.total));
  assert.match(render(),/58 % del total/);
  assert.equal(keyAscent({...base,work:null}).segment,climbs[0]);
  assert.doesNotMatch(render({work:null}),/kJ|% del total/);
});
test('Una etapa llana o sin cotas no inventa la subida. Si solo hay un muro, se usa su longitud y pendiente',()=>{
  assert.match(render({climbs:[]}),/Sin subidas/);
  assert.match(render({hasEle:false}),/Falta el perfil/);
  assert.doesNotMatch(render({hasEle:false}),/W de media|xcm-split/);
  const walls=[{start:1000,end:1200,avg:.15}];
  assert.equal(keyAscent({...base,walls,climbs:[]}).segment.gain,30);
  assert.match(render({walls,climbs:[]}),/Muro · \+30 m/);
  assert.match(render({climbs:[{start:0,end:7000,gain:160}]}),/Salida–km 7,0[\s\S]*coincide con la meta/);
});
test('El último puesto antes del esfuerzo y el peor margen se eligen dentro del tramo sin alterar las listas',()=>{
  const waypoints=[4100,3000,2500,0,8000,7000].map(d=>({d,type:'oficial'}));
  const controls=[{d:900,margin:4000},{d:6500,margin:-70000},{d:9000,margin:-90000},{d:7100}];
  const result=stagePlan({...base,waypoints,controls});
  assert.equal(result.before.d,3000);
  assert.equal(result.posts.length,3);
  assert.equal(result.limit.d,6500);
  assert.equal(waypoints[0].d,4100);
  assert.equal(controls[0].d,900);
  assert.match(render({waypoints,controls}),/2 min tarde/);
  assert.match(render({controls:[{d:7000,goal:true,margin:0}]}),/Meta · sin margen/);
  assert.match(render({controls:[{d:7000,goal:true,margin:15000}]}),/menos de 1 min de margen/);
  assert.match(render(),/Sin puntos de avituallamiento marcados/);
});
test('Distingue puntos de ruta, paradas del plan y puestos del GPX. Nunca presenta una fuente del mapa como puesto',()=>{
  const waypoints=[{type:'oficial',d:2000,file:true},{type:'avit',d:2100},{type:'oficial',d:2200,poi:{}}];
  assert.equal(stagePlan({...base,waypoints}).posts.length,2);
  assert.match(render({waypoints}),/Del plan/);
  assert.match(render({waypoints,official:true}),/Del archivo/);
  assert.equal(stagePlan({...base,waypoints,official:true}).posts.length,1);
  assert.match(render({format:'FIT'}),/Del FIT se lee el trazado/);
});
test('Los senderos técnicos respetan sentido y datos de OSM. No se inventan con pendiente, terreno roto o grado ausente',()=>{
  const P=[{d:0,es:0},{d:200,es:20},{d:400,es:0}];
  const row={q:'veryTechnical',uphill:'',d0:0,d1:150};
  assert.equal(technicalPass(P,[row],400,true),null);
  assert.equal(technicalPass(P,[row],400,false),null);
  assert.equal(technicalPass(P,[{...row,q:'broken',uphill:'rough'}],400,true),null);
  const downhill={...row,d0:220,d1:400};
  assert.equal(technicalPass(P,[row,downhill],400,true).d0,220);
  assert.equal(technicalPass(P,[{...row,uphill:'technical'},downhill],400,true).q,'veryTechnical');
});
test('No se interpreta como HTML ningún texto del archivo ni del plan',()=>{
  const text='<img src=x onerror=alert(1)>';
  const html=render({climbName:()=>text,controls:[{d:50,margin:-5,name:text}],waypoints:[{d:100,type:'oficial',name:text}]});
  assert.doesNotMatch(html,/<img/);
  assert.equal(html.match(/&#60;img/g).length,3);
});
