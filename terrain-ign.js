// Altitud del terreno en España: MDT de 25 m del Instituto Geográfico Nacional (CC BY 4.0, scne.es).
// Se piden cuadros fijos del mapa, no el recorrido. Fuera de España no hay datos y se usa Open-Meteo.
import { pointAt } from './lib/track.js';

const SIDE=20, MAX_TILES=120; // 20 cuadros por grado: 0,05°, unos 5 km y 100 kB cada uno
const AREAS=[[35.1,-9.5,43.9,4.5],[27.5,-18.3,29.5,-13.3]]; // península, Baleares, Ceuta y Melilla; Canarias
const inside=p=>AREAS.some(([s,w,n,e])=>p.lat>=s&&p.lat<=n&&p.lon>=w&&p.lon<=e);
const keyAt=p=>Math.floor(p.lat*SIDE)+','+Math.floor(p.lon*SIDE);

export function ignUrl(key) {
  const [lat,lon]=key.split(',').map(Number),f=x=>(x/SIDE).toFixed(2);
  return 'https://servicios.idee.es/wcs-inspire/mdt?SERVICE=WCS&VERSION=2.0.1&REQUEST=GetCoverage&COVERAGEID=Elevacion4258_25'+
    `&SUBSET=Lat(${f(lat)},${f(lat+1)})&SUBSET=Long(${f(lon)},${f(lon+1)})&FORMAT=image/tiff`;
}

/** GeoTIFF de enteros de 16 bits sin comprimir, el que devuelve el servicio. `null` si es otra cosa. */
export function readTerrain(buffer) {
  try{
    const b=new DataView(buffer);
    if(b.getUint32(0,true)!==0x002A4949)return null;
    const size={3:2,4:4,12:8},get={3:o=>b.getUint16(o,true),4:o=>b.getUint32(o,true),12:o=>b.getFloat64(o,true)},tags=new Map();
    const at=b.getUint32(4,true);
    for(let i=0,n=b.getUint16(at,true);i<n;i++){
      const o=at+2+i*12,type=b.getUint16(o+2,true),count=b.getUint32(o+4,true);
      if(!size[type])continue;
      const from=size[type]*count<=4?o+8:b.getUint32(o+8,true);
      tags.set(b.getUint16(o,true),Array.from({length:count},(_,k)=>get[type](from+k*size[type])));
    }
    const one=t=>tags.get(t)?.[0],w=one(256),h=one(257),scale=tags.get(33550),tie=tags.get(33922),strips=tags.get(273);
    if(!(w>1&&h>1)||one(258)!==16||(one(259)??1)!==1||!scale||!tie||!strips)return null;
    const rows=one(278)||h,z=new Int16Array(w*h);
    for(let r=0;r<h;r++)for(let c=0;c<w;c++)z[r*w+c]=b.getInt16(strips[Math.floor(r/rows)]+((r%rows)*w+c)*2,true);
    return {w,h,z,x0:tie[3]-tie[0]*scale[0],y0:tie[4]+tie[1]*scale[1],dx:scale[0],dy:scale[1]};
  }catch{return null;}
}

const between=(x,a,b)=>Math.max(a,Math.min(b,x));
/** Altitud interpolada. Donde no hay datos el servicio devuelve 0: un 0 junto a terreno alto no es el mar. */
export function terrainAt(t,{lat,lon}) {
  const x=(lon-t.x0)/t.dx-.5,y=(t.y0-lat)/t.dy-.5;
  const c=between(Math.floor(x),0,t.w-2),r=between(Math.floor(y),0,t.h-2),f=between(x-c,0,1),g=between(y-r,0,1);
  const q=[t.z[r*t.w+c],t.z[r*t.w+c+1],t.z[(r+1)*t.w+c],t.z[(r+1)*t.w+c+1]];
  if(q.includes(0)&&Math.max(...q)>30||Math.min(...q)<-100)return null;
  return (q[0]*(1-f)+q[1]*f)*(1-g)+(q[2]*(1-f)+q[3]*f)*g;
}

/**
 * Altitud cada 25 m del recorrido: { samples, elevs }, o `null` si algún tramo queda sin datos.
 * No se mezclan dos modelos: el escalón entre ambos parecería una subida.
 */
export async function ignElevation(points,{signal,fetcher=fetch,timeout=12000}={}) {
  const total=points.at(-1).d,samples=[];
  for(let d=0;d<total;d+=25)samples.push(pointAt(points,d));
  samples.push(points.at(-1));
  if(!samples.every(inside))return null;
  const keys=[...new Set(samples.map(keyAt))],tiles=new Map(),stop=new AbortController();
  if(keys.length>MAX_TILES)return null;
  const cancel=()=>stop.abort();
  signal?.addEventListener('abort',cancel,{once:true});
  if(signal?.aborted)cancel();
  const work=async()=>{
    while(keys.length&&!stop.signal.aborted){
      const key=keys.pop(),limit=AbortSignal.timeout(timeout),one=new AbortController(),end=()=>one.abort();
      stop.signal.addEventListener('abort',end,{once:true});limit.addEventListener('abort',end,{once:true});
      try{
        const res=await fetcher(ignUrl(key),{signal:one.signal}),tile=res.ok?readTerrain(await res.arrayBuffer()):null;
        if(!tile)throw Error('sin datos');
        tiles.set(key,tile);
      }catch{stop.abort();}
      finally{stop.signal.removeEventListener('abort',end);}
    }
  };
  await Promise.all([work(),work(),work()]);
  signal?.removeEventListener('abort',cancel);
  if(stop.signal.aborted)return null;
  const elevs=samples.map(p=>terrainAt(tiles.get(keyAt(p)),p));
  if(elevs.includes(null)||elevs.every(z=>z===0)||elevs.some((z,i)=>i&&(z===0)!==(elevs[i-1]===0)&&Math.abs(z-elevs[i-1])>30))return null;
  return {samples,elevs};
}
