import test from 'node:test';
import assert from 'node:assert/strict';
import {aromePoints,aromeUrl,withArome,aromeShare,fetchArome} from '../wind-arome.js';
import {weatherAlong} from '../logic.js';

const HOUR=3600000, NOW=Date.UTC(2026,4,1,6), T0=NOW/1000;
const sevilla={lat:37.4,lon:-6,d:3,heading:0}, lisboa={lat:38.7,lon:-9.2,d:4,heading:0}, lleida={lat:41.5,lon:.6,d:0,heading:0}, sort={lat:42.41,lon:1.13,d:1,heading:0}, berlin={lat:52.5,lon:13.4,d:2,heading:0};
const time=Array.from({length:12},(_,k)=>T0+k*3600), fill=v=>time.map(()=>v);
const base=(speed=10,dir=0,gust=20)=>({hourly:{time,temperature_2m:fill(15),wind_speed_10m:fill(speed),wind_direction_10m:fill(dir),wind_gusts_10m:fill(gust)}});

test('Solo se consulta AROME donde la previsión general no lo lleva y a la fecha que alcanza',()=>{
  assert.deepEqual(aromePoints([berlin,lleida,sort,sevilla,lisboa]),[1]);
  assert.equal(aromeUrl([sort,berlin],NOW,NOW+HOUR,NOW),'');
  assert.equal(aromeUrl([lleida],NOW+60*HOUR,NOW+65*HOUR,NOW),'');
  assert.equal(aromeUrl([lleida],NOW-48*HOUR,NOW-24*HOUR,NOW),'');
  const q=new URL(aromeUrl([lleida,sort],NOW,NOW+5*HOUR,NOW)).searchParams;
  assert.equal(q.get('models'),'meteofrance_arome_france');
  assert.equal(q.get('latitude'),'41.500');
  assert.equal(q.get('wind_speed_unit'),'kmh');
});

test('Cambia solo el viento del punto cubierto y no toca la previsión original',()=>{
  const json=[base(),base()],copy=structuredClone(json);
  const out=withArome(json,base(30,90,45),[lleida,sort]);
  assert.deepEqual(json,copy);
  assert.equal(out[1],json[1]);
  assert.deepEqual(out[0].hourly.wind_speed_10m,fill(30));
  assert.deepEqual(out[0].hourly.wind_direction_10m,fill(90));
  assert.deepEqual(out[0].hourly.wind_gusts_10m,fill(45));
  assert.deepEqual(out[0].hourly.temperature_2m,fill(15));
  const rows=weatherAlong([lleida,sort],[NOW+HOUR,NOW+HOUR],out);
  assert.ok(Math.abs(rows[0].wind-30)<1e-9&&Math.abs(rows[1].wind-10)<1e-9);
  assert.equal(aromeShare(out,rows),.5);
  assert.equal(aromeShare(json,rows),0);
});

test('Donde AROME se acaba pasa a la previsión general sin salto ni giro por el sur',()=>{
  const extra=base(20,10,30);
  for(const k of ['wind_speed_10m','wind_direction_10m','wind_gusts_10m'])for(let i=8;i<12;i++)extra.hourly[k][i]=null;
  const h=withArome(base(10,350,20),extra,[lleida]).hourly;
  assert.deepEqual(h.arome,[1,1,1,1,1,.75,.5,.25,0,0,0,0]);
  assert.equal(h.wind_speed_10m[4],20);
  assert.equal(h.wind_speed_10m[8],10);
  for(let i=5;i<8;i++){
    assert.ok(h.wind_speed_10m[i]<h.wind_speed_10m[i-1]);
    assert.ok(h.wind_direction_10m[i]<=10||h.wind_direction_10m[i]>=350);
  }
});

test('Las rachas nunca quedan por debajo del viento medio',()=>{
  const extra=base(40,0,null),h=withArome(base(10,0,20),extra,[lleida]).hourly;
  assert.ok(h.wind_gusts_10m.every((g,i)=>g>=h.wind_speed_10m[i]));
});

test('Una respuesta vacía, incompleta o con error deja la previsión como estaba',()=>{
  const json=base();
  for(const extra of [null,{error:true},{hourly:{time:[]}},{hourly:{time,wind_speed_10m:fill(null),wind_direction_10m:fill(null)}},[base(),base()]])
    assert.equal(withArome(json,extra,[lleida]),json);
});

test('Si AROME falla o tarda, no bloquea la previsión',async t=>{
  const real=globalThis.fetch;t.after(()=>{globalThis.fetch=real;});
  const now=Date.now();
  globalThis.fetch=async()=>{throw new Error('sin red');};
  assert.equal(await fetchArome([lleida],now,now+HOUR),null);
  globalThis.fetch=async()=>({ok:false});
  assert.equal(await fetchArome([lleida],now,now+HOUR),null);
  globalThis.fetch=()=>new Promise(()=>{});
  assert.equal(await fetchArome([lleida],now,now+HOUR,{wait:20}),null);
});
