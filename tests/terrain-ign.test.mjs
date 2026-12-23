import test from 'node:test';
import assert from 'node:assert/strict';
import {ignElevation,ignUrl,readTerrain,terrainAt} from '../terrain-ign.js';

// GeoTIFF sintético como los del servicio: 16 bits, una tira por fila.
function tiff(x0,y0,side,height,n=50){
  const strips=200,data=strips+n*4,b=new DataView(new ArrayBuffer(data+n*n*2)),d=side/n;
  b.setUint32(0,0x002A4949,true);b.setUint32(4,8,true);
  const tags=[[256,3,1,n],[257,3,1,n],[258,3,1,16],[259,3,1,1],[273,4,n,strips],[278,3,1,1],[33550,12,3,120],[33922,12,6,144]];
  b.setUint16(8,tags.length,true);
  tags.forEach(([t,type,count,v],i)=>{const o=10+i*12;b.setUint16(o,t,true);b.setUint16(o+2,type,true);b.setUint32(o+4,count,true);b.setUint32(o+8,v,true);});
  [d,d,0,0,0,0,x0,y0].forEach((v,i)=>b.setFloat64(120+i*8,v,true));
  for(let r=0;r<n;r++){b.setUint32(strips+r*4,data+r*n*2,true);for(let c=0;c<n;c++)b.setInt16(data+(r*n+c)*2,height(y0-(r+.5)*d,x0+(c+.5)*d),true);}
  return b.buffer;
}
const plane=(lat,lon)=>Math.round(500+(lat-42)*2000+lon*1000);
const line=(lat,lon0,lon1)=>Array.from({length:101},(_,i)=>({lat,lon:lon0+(lon1-lon0)*i/100,d:i*100}));
const server=height=>{const asked=[];return {asked,fetcher:async url=>{
  const [,s,n,w]=/Lat\(([-\d.]+),([-\d.]+)\)&SUBSET=Long\(([-\d.]+),/.exec(url).map(Number);
  asked.push(url);return {ok:true,arrayBuffer:async()=>tiff(w,n,n-s,height)};}};};

test('lee la altitud del IGN con las coordenadas en su sitio',()=>{
  const t=readTerrain(tiff(0,42.05,.05,plane));
  assert.ok(Math.abs(terrainAt(t,{lat:42.02,lon:.03})-570)<1);
  assert.equal(readTerrain(new ArrayBuffer(8)),null);
  assert.match(ignUrl('840,-3'),/Lat\(42\.00,42\.05\)&SUBSET=Long\(-0\.15,-0\.10\)/);
});

test('pide cuadros del mapa y no el recorrido',async()=>{
  const s=server(plane),r=await ignElevation(line(42.0213,.0117,.1123),{fetcher:s.fetcher});
  assert.equal(s.asked.length,3);
  assert.ok(s.asked.every(u=>!/0213|0117/.test(u)));
  assert.equal(r.samples.length,r.elevs.length);
  assert.ok(Math.abs(r.elevs.at(-1)-655)<2);
});

test('sin datos completos devuelve null para no mezclar dos modelos',async()=>{
  const go=(points,fetcher)=>ignElevation(points,{fetcher}),route=line(42.02,.01,.11);
  assert.equal(await go(line(48,2,2.1),()=>assert.fail('fuera de España no se consulta')),null);
  assert.equal(await go(route,server(()=>0).fetcher),null);
  assert.equal(await go(route,server((lat,lon)=>lon>.07?0:900).fetcher),null);
  assert.equal(await go(route,async()=>({ok:false})),null);
  assert.equal(await go(route,async()=>{throw Error('sin red');}),null);
  const coast=await go(route,server((lat,lon)=>lon>.07?0:4).fetcher);
  assert.equal(coast.elevs.at(-1),0);
});
