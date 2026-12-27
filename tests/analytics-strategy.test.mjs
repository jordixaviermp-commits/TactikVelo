import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {groupedHistory,referenceChoice} from '../analytics-menu.js';
import {confirmedPlan,waitForPlan} from '../analytics-store.js';
import {rideHtml} from '../menu.js';
import {parseGPX,pointAt} from '../logic.js';

// Se ejecutan commitStrategy, readRide, los motores y el lector GPX de la app
// sin arrancar la portada, las consultas externas ni un navegador.
async function planner(){
  const element={style:{},classList:{add(){},remove(){},toggle(){}},addEventListener(){},setAttribute(){},querySelector(){return null},querySelectorAll(){return []},matches(){return false},contains(){return false},focus(){},hidden:true,dataset:{}};
  globalThis.document={...element,documentElement:element,body:element,getElementById:()=>element,createElement:()=>element};
  globalThis.location=new URL('http://localhost');
  globalThis.matchMedia=()=>({matches:false,addEventListener(){}});
  globalThis.window={...element,location,matchMedia};
  const items=new Map();
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:k=>items.get(k)??null,setItem:(k,v)=>items.set(k,String(v)),removeItem:k=>items.delete(k)}});
  globalThis.MutationObserver=globalThis.ResizeObserver=class{observe(){}};
  const url=new URL('../app.js',import.meta.url),src=await readFile(url,'utf8');
  const end=src.indexOf('\nrenderHome();');
  assert.ok(end>0);
  const module=src.slice(0,end).replace(/from\s*'\.\//g,"from '"+new URL('./',url).href)+`
    goTo=toast=update=fetchWeather=fetchFountains=()=>{};
    export {S,build,loadRouteInputs,plannerMode,readRide,rideView,commitStrategy,strategyVersion,saveLast,recentPlan,applyEngine,withLibraryStrategy,mobileRoute,retime,settleRefills};
    export function reset(){S=initialRouteState()}
  `;
  return import('data:text/javascript;base64,'+Buffer.from(module).toString('base64'));
}

const start=Date.UTC(2026,1,1,8);
const track=Array.from({length:401},(_,i)=>({lat:41+i*.00045,lon:1,ele:100+Math.min(i,400-i)}));
const activity=offset=>({name:'Prueba.gpx',text:async()=>'<gpx version="1.1"><trk><trkseg>'+track.map((p,i)=>
  '<trkpt lat="'+p.lat+'" lon="'+p.lon+'"><ele>'+p.ele+'</ele><time>'+new Date(start+offset+i*9685).toISOString()+'</time></trkpt>').join('')+'</trkseg></trk></gpx>'});
function fitActivity(){
  const fields=[0x40,0,0,20,0,3,253,4,0x86,0,4,0x85,1,4,0x85];
  const bytes=Buffer.alloc(14+fields.length+track.length*13);
  bytes[0]=14;bytes[1]=0x20;bytes.writeUInt32LE(bytes.length-14,4);bytes.write('.FIT',8);bytes.set(fields,14);
  const semi=x=>Math.round(x/180*2**31);
  track.forEach((p,i)=>{
    const at=14+fields.length+13*i;
    bytes.writeUInt32LE(Math.round((start+i*9685)/1000)-631065600,at+1);
    bytes.writeInt32LE(semi(p.lat),at+5);bytes.writeInt32LE(semi(p.lon),at+9);
  });
  return {name:'Actividad.fit',arrayBuffer:async()=>bytes.buffer};
}
const id='prueba-mtb';
function load(app,engine,settings={}){
  app.reset();
  const exp=engine?{engine,reference:engine}:{};
  app.loadRouteInputs('Coll de prova',track,{id,stage:'plan',start,pace:{...app.S.pace,profile:'mtb'},exp,...settings},true,false);
  app.build();
}
test('Subir mi salida conserva la estrategia MTB 2.0 y sus tiempos al cambiar de motor, sin IndexedDB',async()=>{
  const app=await planner();
  load(app,'mtb2');
  assert.equal(app.commitStrategy({...app.S,reasons:[]},{level:'ready',canSave:true}),true);
  const revision=app.S.strategyRevision;
  assert.equal(revision.analyticsMode,'mtb2');
  assert.equal(revision.analyticsStart,start);
  assert.equal(await waitForPlan(revision.analyticsId),false);
  const plan=await confirmedPlan(revision.analyticsId,id);
  assert.equal(await confirmedPlan(revision.analyticsId,'otra-ruta'),null);
  assert.equal(Math.round(plan.total/1000),3824);
  const version=app.strategyVersion();
  app.saveLast();
  assert.equal(app.recentPlan(id).strategyRevision.analyticsId,plan.id);
  assert.equal(app.applyEngine('motion',app.S.pace),true);
  assert.notEqual(app.S.strategyRevision.analyticsId,plan.id);
  assert.equal(app.S.strategyRevision.analyticsMode,'motion');
  assert.equal(version.plan.strategyRevision.analyticsId,plan.id);
  load(app,'mtb2',version.plan);
  // Un recálculo posterior no sustituye la copia. La actividad salió una hora más tarde.
  app.S.pace.ftp=300;
  app.build();
  await app.readRide(activity(3600000));
  const result=app.rideView();
  assert.equal(app.S.cmp.calibrationPlan.id,plan.id);
  assert.equal(app.S.cmp.baselinePace.ftp,plan.pace.ftp);
  assert.equal(result.rebuilt,false);
  assert.equal(result.delta,'+00:00:50');
  assert.match(rideHtml(result),/50 s más lento/);
  assert.match(rideHtml(result),/MTB 2.0 Opus/);
  app.S.cmp=null;
  await app.readRide(fitActivity());
  assert.equal(app.S.cmp.calibrationPlan.id,plan.id);
  assert.equal(app.rideView().delta,'+00:00:50');
  load(app,'mtb2',{strategyRevision:{...revision,analyticsId:'0000000000000000'}});
  await app.readRide(activity(0));
  assert.equal(app.rideView().rebuilt,true);
  assert.equal(app.S.cmp.calibrationPlan.mode,'mtb2');
  assert.equal(app.rideView().delta,'+00:00:50');
  load(app,'');
  await app.readRide(activity(0));
  assert.equal(app.S.cmp.calibrationPlan.mode,app.plannerMode());
});
test('Analytics preselecciona la versión confirmada, permite elegir otra y no suplanta una copia borrada',()=>{
  const newer={id:'nueva',routeId:'otra'},correct={id:'correcta',routeId:id},plans=[newer,correct];
  const current={stage:'plan',id,strategyRevision:{analyticsId:correct.id}};
  assert.equal(referenceChoice(plans,current),correct);
  assert.equal(referenceChoice(plans,current,newer.id),newer);
  assert.equal(referenceChoice([newer],current),undefined);
  assert.equal(referenceChoice(plans,{...current,id:'otra'}),undefined);
});
test('Una única Última salida al agrupar varios informes',()=>{
  const reports=[{id:'a',at:10},{id:'c',at:30},{id:'b',at:20}];
  const history={entries:new Map(reports.map(r=>[r.id,{primary:r}]))};
  const html=groupedHistory(history,reports,(rows,latest)=>rows.map(r=>r.id===latest?'Última salida '+r.id:r.id).join(''));
  assert.equal(html,'Última salida cba');
});

test('En ruta recupera las dos recargas de una ruta guardada antes de la v178 sin consultar la red',async()=>{
  const app=await planner(),route=parseGPX(await readFile(new URL('../ejemplo.gpx',import.meta.url),'utf8'));
  app.reset();
  const id='agua-ejemplo';
  app.loadRouteInputs(route.name,route.points,{id,start,stage:'plan',pace:{...app.S.pace,profile:'mtb',terrain:'mtb'},exp:{}});
  app.build();
  const S=app.S;
  S.fountains={at:start,elements:[12,22,32,42,52,62].map((km,i)=>({type:'node',id:100+i,
    ...pointAt(S.track.points,km*1000),tags:{amenity:'drinking_water',name:'Fuente '+km}}))};
  S.feeding=true;S.view='completa';app.retime();app.settleRefills();
  localStorage.setItem('tv-osm3',JSON.stringify({[id]:S.fountains}));
  app.saveLast();
  const saved=structuredClone(app.recentPlan(id)),original=app.mobileRoute();
  delete saved.summary.marginTotal;
  const open=settings=>app.withLibraryStrategy({id,name:route.name,pts:S.raw},settings,()=>app.mobileRoute());
  const recovered=open(saved);
  assert.equal(original.mobileWater.length,2);
  assert.deepEqual(recovered.mobileWater,original.mobileWater);
  assert.equal(recovered.timeline.total,original.timeline.total);
  assert.equal(recovered.timeline.marginTotal,original.timeline.marginTotal);
  const off=open({...saved,sources:{...saved.sources,water:false}});
  assert.equal(off.mobileWater.length,0);
  assert.equal(recovered.timeline.total,off.timeline.total,'Las dos recargas sin tiempo elegido añaden cero minutos');
  const legacy=open({...saved,pace:{...saved.pace,refillMin:5,stopMin:10}});
  assert.equal(legacy.timeline.total,off.timeline.total);
  const timed=open({...saved,pace:{...saved.pace,refillMin:5,manualStopTimes:true}});
  assert.equal(timed.mobileWater.length,2);
  assert.equal(Math.round((timed.timeline.total-off.timeline.total)/60000),10);
  localStorage.setItem('tv-osm3',JSON.stringify({otra:S.fountains}));
  assert.equal(open(saved).mobileWater.length,0);
});
