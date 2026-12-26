import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import * as R from '../logic.js';

const H=3600000,point={lat:0,lon:0,d:0,heading:90};
const time=Array.from({length:8},(_,i)=>i*3600);
function wx(changes={}){
  return {hourly:{time,soil_moisture_0_to_1cm:[.1,.2,.3,.2,.4,.3,.5,.5],
    precipitation:[11,.5,.1,.4,0,.2,18,4],temperature_2m:time.map(()=>12),...changes}};
}
const at=(t,changes)=>R.weatherAlong([point],[t*H],wx(changes))[0];

test('La humedad del primer centímetro llega en la previsión normal sin nuevas coordenadas',()=>{
  const params=soil=>new URL(R.forecastUrl([point],H,6*H,{soil})).searchParams;
  const full=params(),base=params(false);
  assert.equal(full.get('hourly'),base.get('hourly')+',soil_moisture_0_to_1cm');
  full.delete('hourly');base.delete('hourly');
  assert.equal(full.toString(),base.toString());
});

test('Humedad en la hora de paso y precipitación de las seis horas completas previas',()=>{
  const r=at(5.5);
  assert.equal(r.soil,.4);
  assert.equal(r.rain6h,12.2,'sin anticipar la precipitación de la sexta hora');
  assert.equal(at(6).rain6h,19.2);
  assert.equal(at(4.99).rain6h,null);
  assert.equal(at(6.99).rain6h,19.2);
  assert.equal(at(6,{precipitation:time.map(()=>0)}).rain6h,0);
  assert.equal(at(6,{precipitation:[0,0,0,0,null,0,1]}).rain6h,null);
  assert.equal(at(6,{time:[0,1,2,3.5,4,5,6,7].map(h=>h*3600)}).rain6h,null);
  const rows=R.weatherAlong([point,{...point,d:2000}],[6*H,6*H],[wx(),wx({soil_moisture_0_to_1cm:time.map(()=>.2)})]);
  assert.deepEqual(rows.map(w=>w.soil),[.5,.2]);
});

test('Nada de humedad inventada al cambiar el modelo, acabar la previsión o faltar muestras',()=>{
  for(const bad of [null,NaN,Infinity,-.2,1.1,'0']){
    const changes={soil_moisture_0_to_1cm:[0,bad,1]};
    assert.equal(at(0,changes).soil,0);
    assert.equal(at(.5,changes).soil,null);
    assert.equal(at(1,changes).soil,null);
    assert.equal(at(2,changes).soil,1);
  }
  assert.equal(at(6,{soil_moisture_0_to_1cm:undefined}).soil,null);
  assert.equal(at(6,{soil_moisture_0_to_1cm:undefined}).temp,12);
  assert.equal(at(5,{time:[0,4*3600,6*3600]}).soil,null);
  for(const eta of [-.01,7.1,NaN])assert.equal(R.soilAt(at(eta),'pista'),null);
});

test('El indicio de barro requiere humedad, precipitación local y firme sin asfaltar',()=>{
  const w={soil:.3,rain6h:1,temp:12};
  for(const cls of ['pista','sendero']){
    assert.deepEqual(R.soilAt(w,cls),{soil:.3,rain6h:1,possibleMud:true});
    for(const change of [{soil:0},{rain6h:0},{rain6h:null},{rain6h:-1},{temp:-1},{code:71}]){
      assert.equal(R.soilAt({...w,...change},cls).possibleMud,false);
    }
    assert.equal(R.soilAt({...w,soil:null},cls),null);
    assert.equal(R.soilAt({...w,outsideForecast:true},cls),null);
  }
  for(const cls of ['carretera','','unmapped',undefined])assert.equal(R.soilAt(w,cls),null);
  assert.equal(R.mudRisk(12).level,'medio','se conserva el cálculo de tres días');
});

// Ejecutar el mismo ciclo de consulta que la app, sin red ni credenciales.
const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');
const code=app.slice(app.indexOf('async function fetchWeather('),app.indexOf('/** Qué ponerse en salidas largas'));
async function forecast(first){
  const S={track:{},start:Date.now(),samples:[point],sources:{weather:true}},calls=[],controller=new AbortController();
  const env={S,R,weatherCtl:null,ROUTE_CTL:controller,childCtl:()=>controller,startOfDay:t=>t,planTotal:()=>H,wxKeyNow:()=>'sample',
    savedWx:()=>null,retime(){},update(){},K_PREV:'prev',store:{get(){},set(){}},navigator:{onLine:true},
    fetchArome:async()=>null,withArome:j=>j,
    fetch:async url=>{
      calls.push(new URL(url).searchParams);
      if(calls.length===1)return first(controller);
      return {ok:true,status:200,json:async()=>wx({soil_moisture_0_to_1cm:undefined})};
    }};
  await vm.runInNewContext(code+';fetchWeather()',env);
  return {S,calls};
}
test('Si el modelo rechaza la humedad se recupera el resto, sin reintentar límites ni peticiones canceladas',async()=>{
  const reject=status=>({ok:false,status,json:async()=>({error:true,reason:'Invalid variable soil_moisture_0_to_1cm'})});
  const {S,calls}=await forecast(()=>reject(400));
  assert.equal(calls.length,2);
  assert.ok(calls[0].get('hourly').includes('soil_moisture_0_to_1cm'));
  assert.ok(!calls[1].get('hourly').includes('soil_moisture_0_to_1cm'));
  assert.equal(calls[1].get('daily'),'sunrise,sunset');
  assert.equal(S.wx.hourly.temperature_2m[0],12);
  assert.equal(S.wxErr,'');
  for(const fn of [()=>reject(429),c=>{c.abort();return reject(400)},()=>({ok:true,status:200,json:async()=>wx()})]){
    assert.equal((await forecast(fn)).calls.length,1);
  }
});
