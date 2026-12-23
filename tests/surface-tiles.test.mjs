import test from 'node:test';
import assert from 'node:assert/strict';
import {readSurfaceTile,surfaceTiles,surfaceTileUrl} from '../surface-tiles.js';
import {matchSurface} from '../logic.js';
import {matchGround} from '../motion-engine.js';

// Tesela vectorial mínima, codificada a mano.
const vi=n=>{const o=[];do{o.push(n%128+(n>127?128:0));n=Math.floor(n/128);}while(n);return o;};
const part=(n,b)=>[...vi(n*8+2),...vi(b.length),...b],text=s=>[...new TextEncoder().encode(s)],zig=n=>n<0?-2*n-1:2*n;
function tile(ways,layer='streets'){
  const keys=['kind','surface','tracktype'],values=[],features=[];
  for(const w of ways){
    const tags=keys.flatMap((k,i)=>w[k]===undefined?[]:[i,values.push(w[k])-1]);
    let x=0,y=0;const shape=[];
    w.line.forEach(([a,b],i)=>{if(i===0)shape.push(9);if(i===1)shape.push((w.line.length-1)*8+2);shape.push(zig(a-x),zig(b-y));x=a;y=b;});
    features.push(...part(2,[...part(2,tags.flatMap(vi)),...vi(24),...vi(2),...part(4,shape.flatMap(vi))]));
  }
  const b=part(3,[...part(1,text(layer)),...features,...keys.flatMap(k=>part(3,text(k))),...values.flatMap(v=>part(4,part(1,text(v)))),...vi(40),...vi(4096)]);
  return new Uint8Array(b).buffer;
}
const KEY='8222/6084',N=2**14,lat=y=>Math.atan(Math.sinh(Math.PI*(1-2*(6084+y/4096)/N)))*180/Math.PI,lon=x=>(8222+x/4096)/N*360-180;
const route=(x0,x1,y)=>{const m=(x1-x0)/4096*360/N*111320*Math.cos(lat(y)*Math.PI/180);return Array.from({length:41},(_,i)=>({lat:lat(y),lon:lon(x0+(x1-x0)*i/40),d:m*i/40}));};
const ways=[{kind:'track',tracktype:'grade4',line:[[-60,2000],[2000,2000]]},{kind:'path',line:[[2000,2000],[4150,2000]]},
  {kind:'residential',surface:'asphalt',line:[[100,100],[900,100]]},{kind:'rail',line:[[0,2010],[4096,2010]]}];

test('lee vías, etiquetas y coordenadas de la tesela',()=>{
  const got=readSurfaceTile(tile(ways),KEY);
  assert.deepEqual(got.map(w=>w.tags),[{highway:'track',tracktype:'grade4'},{highway:'path'},{highway:'residential',surface:'asphalt'}]);
  assert.ok(Math.abs(got[0].geometry[1].lat-lat(2000))<1e-9&&Math.abs(got[0].geometry[1].lon-lon(2000))<1e-9);
  assert.deepEqual(readSurfaceTile(tile(ways,'buildings'),KEY),[]);
});

test('da el mismo firme con el emparejamiento de siempre y solo pide cuadros',async()=>{
  const P=route(400,3600,2000),D=P.at(-1).d,asked=[];
  const j=await surfaceTiles(P,0,D,{fetcher:async u=>{asked.push(u);return {ok:true,arrayBuffer:async()=>tile(ways)};}});
  assert.deepEqual(asked,[surfaceTileUrl(KEY)]);
  assert.equal(j.elements.length,2,'la calle lejana se descarta');
  assert.deepEqual(matchSurface(P,j.elements,0,D).map(g=>g.cls),['pista','sendero']);
  assert.deepEqual(matchGround(P,j.elements,0,D).map(g=>g.k),['4','s']);
});

test('si falta un cuadro o los datos están cortados devuelve null',async()=>{
  const P=route(400,3600,2000),D=P.at(-1).d,go=fetcher=>surfaceTiles(P,0,D,{fetcher});
  assert.equal(await go(async()=>({ok:false})),null);
  assert.equal(await go(async()=>{throw Error('sin red');}),null);
  assert.equal(await go(async()=>({ok:true,arrayBuffer:async()=>tile(ways).slice(0,60)})),null);
  const c=new AbortController();c.abort();
  assert.equal(await surfaceTiles(P,0,D,{signal:c.signal,fetcher:()=>assert.fail('cancelada')}),null);
});
