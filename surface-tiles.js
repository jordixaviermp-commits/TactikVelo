// Respaldo del firme cuando no contesta ningún servidor de Overpass: teselas vectoriales de OpenStreetMap
// de VersaTiles (esquema Shortbread). Se piden cuadros del mapa de unos 2 km, no el recorrido.
// Traen tipo de vía, superficie y tracktype. No traen smoothness ni mtb:scale.
import { pointAt } from './lib/track.js';

const ZOOM=14, N=2**ZOOM, MAX_TILES=80, CELL=.0008; // CELL: unos 90 m
const KINDS=new Set(['motorway','trunk','primary','secondary','tertiary','unclassified','residential','living_street',
  'pedestrian','service','track','footway','steps','path','cycleway','bridleway','busway']);
const tileX=lon=>(lon+180)/360*N;
const tileY=lat=>(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2*N;
const lonAt=x=>x/N*360-180;
const latAt=y=>Math.atan(Math.sinh(Math.PI*(1-2*y/N)))*180/Math.PI;

export const surfaceTileUrl=key=>`https://tiles.versatiles.org/tiles/osm/${ZOOM}/${key}`;

/** Campos de un mensaje protobuf: llama a `each(número, valor)`; los de longitud llegan como subarray. */
function fields(b,each) {
  let p=0;
  const varint=()=>{let r=0,s=1,c;do{if(p>=b.length||s>2**63)throw Error('tesela cortada');c=b[p++];r+=(c&127)*s;s*=128;}while(c&128);return r;};
  while(p<b.length){
    const key=varint(),type=key&7;
    if(type===0)each(key>>>3,varint());
    else if(type===2){const n=varint();if(p+n>b.length)throw Error('tesela cortada');each(key>>>3,b.subarray(p,p+=n));}
    else if(type===5||type===1){p+=type===5?4:8;if(p>b.length)throw Error('tesela cortada');}
    else throw Error('tesela no válida');
  }
}
function numbers(b) {
  const out=[];
  for(let p=0;p<b.length;){let r=0,s=1,c;do{if(p>=b.length||s>2**28)throw Error('entero no válido');c=b[p++];r+=(c&127)*s;s*=128;}while(c&128);out.push(r);}
  return out;
}

// Tanto el firme como el bosque usan el servidor de demostración. Si pide
// una pausa, no iniciar más consultas ni reintentar en segundo plano.
const resumeAt=new WeakMap();
export async function fetchOsmTile(url,fetcher,signal){
  if(signal.aborted||(resumeAt.get(fetcher)||0)>Date.now())throw Error('consulta suspendida');
  const res=await fetcher(url,{signal,referrerPolicy:'origin',credentials:'omit'});
  if(res.status===429){
    const header=res.headers?.get?.('Retry-After');
    const until=/^\d+$/.test(header)?Date.now()+Number(header)*1000:Date.parse(header);
    resumeAt.set(fetcher,Math.max(resumeAt.get(fetcher)||0,until||Date.now()+60000));
    throw Error('límite de consultas');
  }
  if(!res.ok)throw Error('sin datos');
  return res;
}

/** Lee solo la capa MVT solicitada. La geometría sigue en unidades de tesela. */
export function readVectorLayer(buffer,wanted,visit){
  const text=new TextDecoder();
  fields(new Uint8Array(buffer),(n,layer)=>{
    if(n!==3)return;
    let name='',extent=4096;const keys=[],values=[],features=[];
    fields(layer,(k,v)=>{
      if(k===1)name=text.decode(v);
      else if(k===2)features.push(v);
      else if(k===3)keys.push(v);
      else if(k===4)values.push(v);
      else if(k===5)extent=v;
    });
    if(name!==wanted)return;
    if(!Number.isInteger(extent)||extent<=0)throw Error('escala de tesela no válida');
    // Los diccionarios de las demás capas no necesitan descodificación.
    for(let i=0;i<keys.length;i++)keys[i]=text.decode(keys[i]);
    for(let i=0;i<values.length;i++){
      let x=null;
      fields(values[i],(t,y)=>{x=t===1?text.decode(y):y;});
      values[i]=x;
    }
    for(const f of features){
      let raw=[],type=0,shape=[];
      fields(f,(k,v)=>{if(k===2)raw=numbers(v);else if(k===3)type=v;else if(k===4)shape=numbers(v);});
      const p=Object.create(null);
      for(let i=0;i<raw.length;i+=2){
        if(i+1===raw.length||raw[i]>=keys.length||raw[i+1]>=values.length)throw Error('etiqueta de tesela no válida');
        p[keys[raw[i]]]=values[raw[i+1]];
      }
      visit(type,p,shape,extent);
    }
  });
}

/** Vías de una tesela, con la misma forma que las de Overpass: [{ type, tags, geometry }]. */
export function readSurfaceTile(buffer,key) {
  const [tx,ty]=key.split('/').map(Number),ways=[];
  readVectorLayer(buffer,'streets',(type,p,shape,extent)=>{
    if(type!==2||!KINDS.has(p.kind))return;
    const tags={highway:p.kind};
    for(const t of ['surface','tracktype'])if(typeof p[t]==='string'&&p[t])tags[t]=p[t];
    let x=0,y=0,line=null;
    const add=()=>line.push({lat:latAt(ty+y/extent),lon:lonAt(tx+x/extent)});
    for(let i=0;i<shape.length;){
      const cmd=shape[i]&7,count=shape[i]>>>3;i++;
      if(cmd!==1&&cmd!==2)break;
      if(count*2>shape.length-i)throw Error('línea cortada');
      for(let k=0;k<count;k++,i+=2){
        const a=shape[i],b=shape[i+1];
        x+=a&1?-(a+1)/2:a/2;y+=b&1?-(b+1)/2:b/2;
        if(cmd===1){line=[];ways.push({type:'way',tags,geometry:line});}
        if(line)add();
      }
    }
  });
  return ways.filter(w=>w.geometry.length>1);
}

/** Vías cerca de la ruta entre d0 y d1: { elements }, o `null` si falta algún cuadro. */
export async function surfaceTiles(points,d0,d1,{signal,fetcher=fetch,timeout=12000}={}) {
  const keys=new Set(),near=new Set(),cell=p=>Math.floor(p.lat/CELL)+','+Math.floor(p.lon/CELL);
  for(let d=d0;;d=Math.min(d1,d+25)){
    const p=pointAt(points,d);
    // El margen de 40 m evita perder la vía cuando la ruta va pegada al borde de un cuadro.
    for(const a of [-.0004,.0004])for(const b of [-.0005,.0005])keys.add(Math.floor(tileX(p.lon+b))+'/'+Math.floor(tileY(p.lat+a)));
    for(const a of [-CELL,0,CELL])for(const b of [-CELL,0,CELL])near.add(cell({lat:p.lat+a,lon:p.lon+b}));
    if(d>=d1)break;
  }
  if(keys.size>MAX_TILES)return null;
  const queue=[...keys],elements=[],stop=new AbortController(),cancel=()=>stop.abort();
  signal?.addEventListener('abort',cancel,{once:true});
  if(signal?.aborted)cancel();
  const touches=(a,b)=>{
    const n=Math.ceil(Math.max(Math.abs(b.lat-a.lat),Math.abs(b.lon-a.lon))/CELL)||1;
    for(let k=0;k<=n;k++)if(near.has(cell({lat:a.lat+(b.lat-a.lat)*k/n,lon:a.lon+(b.lon-a.lon)*k/n})))return true;
    return false;
  };
  const work=async()=>{
    while(queue.length&&!stop.signal.aborted){
      const key=queue.pop(),one=new AbortController(),end=()=>one.abort(),timer=setTimeout(end,timeout);
      stop.signal.addEventListener('abort',end,{once:true});
      try{
        const res=await fetchOsmTile(surfaceTileUrl(key),fetcher,one.signal);
        for(const way of readSurfaceTile(await res.arrayBuffer(),key)){
          // Solo los trozos cercanos: el resto de la tesela no hace falta.
          let run=[];
          const flush=()=>{if(run.length>1)elements.push({...way,geometry:run});run=[];};
          way.geometry.forEach((p,i,g)=>{if(!i)return;if(touches(g[i-1],p)){if(!run.length)run.push(g[i-1]);run.push(p);}else flush();});
          flush();
        }
      }catch{stop.abort();}
      finally{clearTimeout(timer);stop.signal.removeEventListener('abort',end);}
    }
  };
  await Promise.all([work(),work(),work(),work()]);
  signal?.removeEventListener('abort',cancel);
  return stop.signal.aborted?null:{elements};
}
