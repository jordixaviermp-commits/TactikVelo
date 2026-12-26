import test from 'node:test';
import assert from 'node:assert/strict';
import {forestCover} from '../forest-cover.js';
import {surfaceTiles} from '../surface-tiles.js';

// Tesela MVT inventada. Una unidad de dibujo corresponde a un metro de
// la distancia ficticia del track, para comprobar los intervalos exactos.
const bytes=n=>{const a=[];do{a.push(n%128+(n>127?128:0));n=Math.floor(n/128);}while(n);return a;};
const field=(n,b)=>[8*n+2,...bytes(b.length),...b],text=s=>new TextEncoder().encode(s);
const zig=n=>n<0?-2*n-1:2*n;
const box=(x0,x1,y0=100,y1=900)=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];
function tile(features,layer='land'){
  const elements=features.flatMap(({rings,kind='forest',cut=false},j)=>{
    let x=0,y=0;
    const shape=[];
    for(const ring of rings){
      ring.forEach(([u,v],k)=>{
        if(k===0)shape.push(9);
        if(k===1)shape.push((ring.length-1)*8+2);
        shape.push(zig(u-x),zig(v-y));x=u;y=v;
      });
      if(!cut)shape.push(15);
    }
    return field(2,[...field(2,[0,j]),24,3,...field(4,shape.flatMap(bytes))]);
  });
  return new Uint8Array(field(3,[...field(1,text(layer)),...elements,...field(3,text('kind')),
    ...features.flatMap(({kind='forest'})=>field(4,field(1,text(kind)))),40,...bytes(1000)])).buffer;
}

const X=1010,Y=800,N=2**11;
const point=(x,d)=>({lat:Math.atan(Math.sinh(Math.PI*(1-2*(Y+.5)/N)))*180/Math.PI,lon:(X+x/1000)/N*360-180,d});
const line=(from,to)=>[point(from,0),point(to,Math.abs(to-from))];
const forest=tile([{rings:[box(-20,1010)]}]);
const serve=data=>({ok:true,arrayBuffer:async()=>data});
const part=(d0,d1,wooded)=>({d0,d1,wooded});

test('lee polígonos, claros y solapamientos, sin confundir parque, huerto o matorral con bosque',async()=>{
  const data=tile([
    {kind:'park',rings:[box(0,1000)]},
    {rings:[box(100,600),box(200,500).reverse(),box(700,800)]},
    {rings:[box(300,400),box(550,650)]},
    {kind:'orchard',rings:[box(0,100)]},
    {kind:'scrub',rings:[box(800,1000)]}
  ]);
  const urls=[],out=await forestCover(line(0,983),{fetcher:async u=>{urls.push(u);return serve(data);}});
  assert.deepEqual(urls,['https://tiles.versatiles.org/tiles/osm-vector/11/1010/800']);
  assert.deepEqual(out,[part(0,100,false),part(100,200,true),part(200,300,false),part(300,400,true),
    part(400,500,false),part(500,650,true),part(650,700,false),part(700,800,true),part(800,983,false)]);
});

test('mismo cuadro al ir y volver, distancia en el sentido del recorrido',async()=>{
  let count=0;
  const data=tile([{rings:[box(100,300)]}]);
  const out=await forestCover([point(0,0),point(1000,1000),point(0,2000)],{fetcher:async()=>{count++;return serve(data);}});
  assert.equal(count,1);
  assert.deepEqual(out,[part(0,100,false),part(100,300,true),part(300,1700,false),part(1700,1900,true),part(1900,2000,false)]);
});

test('una tesela sin datos no confirma terreno abierto ni junta dos bosques separados',async()=>{
  for(const missing of [()=>({ok:false,status:404}),()=>{throw Error('sin conexión')},
    ()=>serve(tile([{rings:[box(0,900)]}],'buildings')),()=>serve(tile([{rings:[box(0,900)],cut:true}])),
    ()=>serve(forest.slice(0,-3)),()=>serve(new ArrayBuffer(0))]){
    const fetcher=async url=>url.endsWith('1011/800')?missing():serve(forest);
    assert.deepEqual(await forestCover(line(0,3000),{fetcher}),[part(0,1000,true),part(2000,3000,true)]);
  }
  assert.deepEqual(await forestCover(line(0,3000),{fetcher:async()=>serve(forest)}),[part(0,3000,true)]);
});

test('límite de dos consultas simultáneas y de cuadros para rutas largas',async()=>{
  let busy=0,max=0,calls=0;
  const fetcher=async()=>{calls++;max=Math.max(max,++busy);await new Promise(r=>setTimeout(r,5));busy--;return serve(forest);};
  assert.deepEqual(await forestCover(line(0,19000),{fetcher}),[]);
  assert.deepEqual(await forestCover([],{fetcher}),[]);
  assert.equal(calls,0);
  assert.deepEqual(await forestCover(line(0,5000),{fetcher}),[part(0,5000,true)]);
  assert.equal(max,2);
  assert.equal(calls,5);
});

test('cancelación de la ruta descarta resultados y el límite de tiempo conserva lo ya leído',async()=>{
  const stop=new AbortController();
  let requests=0;
  const fetcher=async(url,{signal})=>{
    requests++;
    if(url.endsWith('1011/800'))return serve(forest);
    return new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(Error('fin')),{once:true}));
  };
  const path=line(0,2000);
  assert.deepEqual(await forestCover(path,{fetcher,timeout:25}),[part(1000,2000,true)]);
  const pending=forestCover(path,{fetcher,signal:stop.signal});
  setTimeout(()=>stop.abort(),10);
  assert.deepEqual(await pending,[]);
  assert.deepEqual(await forestCover(path,{fetcher,signal:stop.signal}),[]);
  assert.equal(requests,4);
});

test('un 429 detiene también el respaldo de firme hasta el plazo de Retry-After',async()=>{
  let requests=0;
  const fetcher=async()=>{requests++;return {ok:false,status:429,headers:{get:()=> '120'}};};
  const path=line(0,200);
  assert.deepEqual(await forestCover(path,{fetcher}),[]);
  assert.deepEqual(await forestCover(path,{fetcher}),[]);
  assert.equal(await surfaceTiles(path,0,200,{fetcher}),null);
  assert.equal(requests,1);
});
