import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildCourseFit,plannerCoursePoints} from '../fit.js';
import {buildRacePlan} from '../race-plan.js';
import {asRecord,fromRecord} from '../race-event.js';
import {displayTerrain} from '../display-studio.js';
import {edgeMode,isEdgePreparation,edgeData,edgeTransfer,linkedPoints,intakePoint} from '../edge63.js';
import {GARMIN_STORE_ID} from '../config.js';
import {storeListing} from '../garmin-transfer.js';

const points=[0,1000,2000,3000,4000].map((d,i)=>({d,lat:42+i*.009,lon:1,es:[300,320,450,360,301][i]}));
const t=new Float64Array([0,200000,550000,750000,850000]);
const timeline={t,total:t.at(-1)},track={points,hasEle:true,distance:4000};
const plan=buildRacePlan(points,timeline),climbs=[{start:500,end:2000}];
const meal=(grams,...kinds)=>intakePoint({items:kinds.map(kind=>({food:{kind}})),grams});
const events=[
  {d:550,ty:'food',name:'Gel 30',intake:meal(30,'gel')},
  {d:700,ty:'water',name:'Beber 1/4',intake:{type:'Q'}},
  {d:1100,type:'cruce',turn:'IZQ',name:'Cruce'},
  {d:1300,ty:'water',name:'Fuente'},
  {d:1500,ty:'water',name:'Puesto 1'},
  {d:1510,ty:'water',name:'Coger bidón'},
  {d:1990,ty:'water',name:'Bebida',intake:meal(20,'bebida')},
  {d:2400,ty:'water',name:'Beber 1/2',intake:{type:'H'}},
  {d:3500,ty:'food',name:'Sólido',intake:meal(45,'solido')},
];
const waypoints=[{d:1500,type:'oficial'},{d:3700,type:'avit',stop:3},{d:2100,type:'otro',stop:1},
  {d:1850,type:'cruce'},{d:0,type:'avit'},{d:4000,type:'oficial'}];
const water=[{d:1300,confirmed:true},{d:1500,confirmed:true},{d:2200},{d:2500,unavailable:true}];
const prepare=(owner,custom={})=>edgeData(plan,{track,waypoints,events,water,owner,...custom});
const send=(data,terrain=displayTerrain(points,true,climbs))=>edgeTransfer(plan,{autoClimb:true},data,terrain,null,climbs);

test('La selección previa es compatible y la ficha de tienda es la pública',()=>{
  assert.equal(edgeMode(undefined),'fit');
  assert.equal(edgeMode('legacy'),'fit');
  assert.equal(edgeMode('other'),'fit');
  assert.equal(storeListing(GARMIN_STORE_ID),'https://apps.garmin.com/apps/f030a7ea-f528-4350-86db-d3f24d58a42a');
  assert.equal(linkedPoints(events,null,plan),events);
});
test('La pantalla v63 comparte plan, puntos y subidas con el FIT y se vuelve a abrir con la ruta', async()=>{
  const data=prepare('fit'),transfer=send(data),td=transfer.decoded;
  assert.equal(td.edge63.fitAlerts,true);
  assert.ok(td.edge63.relief>140&&td.edge63.relief<=150);
  assert.ok(td.profile.length>24);
  assert.deepEqual(td.view.climbs,climbs);
  assert.deepEqual(td.stops.map(x=>[x.type,x.d]),[['R',1300],['U',1500],['S',2100],['P',2200],['X',2500],['U',3700]]);
  assert.deepEqual(td.cues.map(x=>x.type),['F','Q','W','W','W','H','F']);
  assert.deepEqual(td.portions,[{kind:'gel',grams:30},{kind:'solid',grams:45}]);
  assert.equal(linkedPoints(events,data,plan),events);
  const {cps}=plannerCoursePoints(events,4000,plan.id);
  const bytes=buildCourseFit({name:'TV'+plan.id,points,cps,tSec:[0,200,550,750,850]});
  const fit={stamp:'test',blob:new Blob([bytes])};
  const snap={routeId:'id',route:{points,timeline},plan,fit,transfer,screen:{edgeMode:'fit'},displayData:{edge63:data}};
  const copy=fromRecord(structuredClone(asRecord(snap)),'id');
  assert.equal(copy.transfer.code,transfer.code);
  assert.equal(copy.screen.edgeMode,'fit');
  assert.equal(isEdgePreparation({...copy,displayData:{...copy.displayData,terrain:copy.transfer.decoded.terrain}}),true);
  assert.equal(isEdgePreparation({...copy,screen:{edgeMode:'display'}}),false);
  assert.equal(isEdgePreparation({...copy,transfer:{decoded:{}}}),false);
  assert.equal(isEdgePreparation(null),false);
  assert.deepEqual(copy.displayData.edge63,data);
  assert.deepEqual(new Uint8Array(await copy.fit.blob.arrayBuffer()),new Uint8Array(bytes));
});
test('Avisos en el campo solo elimina tomas identificadas del FIT vinculado antes del límite',()=>{
  const data=prepare('display'),td=send(data).decoded;
  assert.equal(td.edge63.fitAlerts,false);
  const kept=linkedPoints(events,data,plan);
  assert.deepEqual(kept.map(x=>x.name),['Cruce','Fuente','Puesto 1','Coger bidón']);
  assert.equal(events.length,9);
  const {cps,turns}=plannerCoursePoints(kept,4000,plan.id);
  assert.equal(cps[0].name,'TV'+plan.id+'-IZQ');
  assert.equal(turns.length,1);
  const bytes=Buffer.from(buildCourseFit({name:'TV'+plan.id,points,cps,tSec:[0,200,550,750,850]}));
  assert.ok(bytes.includes('Fuente')&&bytes.includes('Puesto 1'));
  assert.ok(!bytes.includes('Gel 30')&&!bytes.includes('Beber 1/4'));
});
test('Una bebida en una parada W queda en el FIT y dos productos coincidentes suman una toma',()=>{
  const extra=[...events,{d:1500,ty:'water',intake:{type:'W'}},{d:550.2,intake:meal(12,'solido')},
    {d:4000,ty:'food',intake:meal(10,'gel')}];
  const data=prepare('display',{events:extra});
  assert.deepEqual(send(data).decoded.portions[0],{kind:'mixed',grams:42});
  const kept=linkedPoints(extra,data,plan);
  assert.ok(kept.includes(extra.at(-1))&&kept.includes(extra.at(-3)));
  assert.equal(kept.filter(x=>x.intake).length,2);
});
test('En una ruta sin cotas se genera TD1 con avituallamientos y sin pendientes inventadas',()=>{
  const data=prepare('fit',{track:{...track,hasEle:false},events:[],water:[]});
  const {code,decoded}=edgeTransfer(plan,{autoClimb:true},data,null,null,[]);
  assert.ok(code.startsWith('TD1'+plan.id));
  assert.equal(decoded.edge63.relief,0);
  assert.equal(decoded.profile.length,0);
  assert.deepEqual(decoded.view.climbs,[]);
  assert.equal(decoded.stops.filter(s=>s.type==='U').length,2);
});
test('Una toma descartada por el límite del FIT jamás se silencia sin avisar',()=>{
  const many=Array.from({length:200},(_,i)=>({d:i+1,type:'cruce',turn:'DER'})).concat(events[0]);
  assert.throws(()=>send(prepare('fit',{events:many})),/FIT deja fuera 1/);
  const data=prepare('display',{events:many});
  assert.equal(send(data).decoded.cues[0].type,'F');
  assert.equal(linkedPoints(many,data,plan).length,200);
  const atStation=many.concat({d:1500,ty:'water',intake:{type:'W'}});
  assert.throws(()=>send(prepare('display',{events:atStation})),/Reduce puntos en Trayecto FIT/);
});
