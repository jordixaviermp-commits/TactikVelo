import test from 'node:test';
import assert from 'node:assert/strict';
import {ignElevation,ignUrl,readTerrain,terrainAt,packAstraGrid,astraElevations} from '../terrain-ign.js';
import {applyDem,buildTrack,findWalls,wallsUnavailable} from '../logic.js';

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
const server=(height,n5=444)=>{const asked=[];return {asked,fetcher:async url=>{
  const [,s,n,w]=/Lat\(([-\d.]+),([-\d.]+)\)&SUBSET=Long\(([-\d.]+),/.exec(url).map(Number);
  asked.push(url);return {ok:true,arrayBuffer:async()=>tiff(w,n,n-s,height,url.includes('4258_5&')?n5:50)};}};};

test('lee la altitud del IGN con las coordenadas en su sitio',()=>{
  const t=readTerrain(tiff(0,42.05,.05,plane));
  assert.ok(Math.abs(terrainAt(t,{lat:42.02,lon:.03})-570)<1);
  assert.equal(readTerrain(new ArrayBuffer(8)),null);
  assert.match(ignUrl('840,-3'),/Lat\(42\.00,42\.05\)&SUBSET=Long\(-0\.15,-0\.10\)/);
});

test('pide cuadros del mapa y no el recorrido',async()=>{
  const s=server(plane),r=await ignElevation(line(42.0213,.0117,.1123),{fetcher:s.fetcher});
  assert.equal(s.asked.length,3);
  assert.equal(r.source,'ign');
  assert.ok(s.asked.every(url=>url.includes('Elevacion4258_25&')));
  assert.ok(s.asked.every(u=>!/0213|0117/.test(u)));
  assert.equal(r.samples.length,r.elevs.length);
  assert.ok(Math.abs(r.elevs.at(-1)-655)<2);
});

test('MTB obtiene una sola malla IGN de 5 m y recupera un muro del terreno',async()=>{
  const pts=buildTrack(Array.from({length:151},(_,i)=>({lat:42.005+i*.00006,lon:.0123,ele:null}))).points;
  const s=server(lat=>Math.round(600+Math.min(50,Math.max(0,(lat-42.008)*20000))));
  const r=await ignElevation(pts,{fetcher:s.fetcher,mtb:true});
  assert.equal(s.asked.length,1);
  assert.match(s.asked[0],/Elevacion4258_5&SUBSET=Lat\(42\.00,42\.02\)&SUBSET=Long\(0\.00,0\.02\)/);
  assert.equal(r.source,'ign5');
  assert.equal(r.samples[1].d,5);
  const z=applyDem(pts,r.samples,r.elevs);
  const track=buildTrack(pts.map((p,i)=>({...p,ele:z[i]})));
  assert.equal(wallsUnavailable(track,'dem',r.source),'');
  for(const from of ['ign','om',null])assert.match(wallsUnavailable(track,'dem',from),/terreno/);
  assert.match(wallsUnavailable({...track,quality:{noise:5}},'dem','ign5'),/ruido/);
  assert.equal(findWalls(track.points,{maxGap:50}).length,1);
  assert.deepEqual(findWalls(track.points.filter(p=>p.d<400||p.d>550),{maxGap:50}),[]);
});

test('MTB descarta la malla fina completa si falla un cuadro o no tiene la resolución declarada',async()=>{
  const path=line(42.011,.0101,.036);
  for(const bad of [false,true]){
    const high=server(()=>975,bad?50:444),low=server(()=>300);
    const fetcher=async url=>{
      if(url.includes('4258_25&'))return low.fetcher(url);
      if(!bad&&url.includes('Long(0.02,'))return {ok:false};
      return high.fetcher(url);
    };
    const r=await ignElevation(path,{mtb:true,fetcher});
    assert.ok(high.asked.length>0);
    assert.equal(r.source,'ign');
    assert.ok(r.elevs.every(z=>Math.abs(z-300)<.01));
  }
});

test('límite de descarga y cancelación al cambiar de ruta en MTB',async()=>{
  const s=server(()=>300),long=line(42.011,.01,1.08);
  assert.equal((await ignElevation(long,{mtb:true,fetcher:s.fetcher})).source,'ign');
  assert.ok(s.asked.every(url=>url.includes('4258_25&')));
  const route=new AbortController(),path=line(42.011,.01,.03);
  const fetcher=async url=>{assert.ok(url.includes('4258_5&'));route.abort();return {ok:false}};
  assert.equal(await ignElevation(path,{mtb:true,signal:route.signal,fetcher}),null);
  const delayed=(url,{signal})=>url.includes('4258_5&')
    ? new Promise(done=>signal.addEventListener('abort',()=>done({ok:false}),{once:true})):s.fetcher(url);
  assert.equal((await ignElevation(path,{mtb:true,fetcher:delayed,timeout:15})).source,'ign');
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

test('El perfil de Astra conserva el último intervalo incompleto al invertir o recortar y rechaza mallas incompatibles',()=>{
  const samples=[0,5,10,15,20,23].map(d=>({d})),elevs=[20,21,21.5,20,20.5,21];
  const grid=packAstraGrid({samples,elevs,source:'ign5'});
  assert.equal(packAstraGrid({samples,elevs,source:'ign'}),null);
  assert.equal(packAstraGrid({samples,elevs:elevs.slice(1),source:'ign5'}),null);
  const full={distance:23,points:[{d:0,ele:20},{d:23,ele:21}]};
  const rev={...full,points:[{d:0,ele:21},{d:23,ele:20}]};
  assert.deepEqual(astraElevations(grid,full,0,23,false).map(p=>p.ele),elevs);
  assert.deepEqual(astraElevations(grid,rev,0,23,true).map(p=>p.d),[0,3,8,13,18,23]);
  assert.deepEqual(astraElevations(grid,rev,0,23,true).map(p=>p.ele),elevs.slice().reverse());
  assert.deepEqual(astraElevations(grid,rev,4,10,true),[
    {d:0,ele:20.4},{d:4,ele:20},{d:9,ele:21.5},{d:10,ele:21.4}]);
  for(const copy of [null,{...grid,dh:[1]}, {...grid,dh:[...grid.dh.slice(0,-1),null]},{...grid,length:22}])
    assert.equal(astraElevations(copy,full,0,23,false),null);
  assert.equal(astraElevations(grid,rev,0,23,false),null);
});
