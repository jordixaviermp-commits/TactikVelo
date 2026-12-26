// Altitud del terreno en España: MDT de 5 y 25 m del Instituto Geográfico Nacional (CC BY 4.0, scne.es).
// Se piden cuadros fijos del mapa, no el recorrido. Fuera de España no hay datos y se usa Open-Meteo.
import { pointAt } from './lib/track.js';

// La cobertura WCS de 5 m ocupa unos 395 kB por cuadro de 0,02°.
// Limitar también el total para no multiplicar la espera en rutas largas.
const FINE={step:5,side:50,max:32}, STANDARD={step:25,side:20,max:120};
const AREAS=[[35.1,-9.5,43.9,4.5],[27.5,-18.3,29.5,-13.3]]; // península, Baleares, Ceuta y Melilla; Canarias
const inside=p=>AREAS.some(([s,w,n,e])=>p.lat>=s&&p.lat<=n&&p.lon>=w&&p.lon<=e);
const keyAt=(p,side)=>Math.floor(p.lat*side)+','+Math.floor(p.lon*side);

export function ignUrl(key,grid=STANDARD) {
  const [lat,lon]=key.split(',').map(Number),f=x=>(x/grid.side).toFixed(2);
  return 'https://servicios.idee.es/wcs-inspire/mdt?SERVICE=WCS&VERSION=2.0.1&REQUEST=GetCoverage&COVERAGEID=Elevacion4258_'+grid.step+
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
      if(!size[type]||count>buffer.byteLength/size[type])continue;
      const from=size[type]*count<=4?o+8:b.getUint32(o+8,true);
      tags.set(b.getUint16(o,true),Array.from({length:count},(_,k)=>get[type](from+k*size[type])));
    }
    const one=t=>tags.get(t)?.[0],w=one(256),h=one(257),scale=tags.get(33550),tie=tags.get(33922),strips=tags.get(273);
    if(!(w>1&&h>1)||w*h>buffer.byteLength/2||one(258)!==16||(one(259)??1)!==1||
       !(scale?.[0]>0&&scale[1]>0)||!(tie?.length>=6)||!strips)return null;
    const rows=one(278)||h,z=new Int16Array(w*h);
    if(strips.length<Math.ceil(h/rows))return null;
    for(let r=0;r<h;r++)for(let c=0;c<w;c++)z[r*w+c]=b.getInt16(strips[Math.floor(r/rows)]+((r%rows)*w+c)*2,true);
    return {w,h,z,x0:tie[3]-tie[0]*scale[0],y0:tie[4]+tie[1]*scale[1],dx:scale[0],dy:scale[1]};
  }catch{return null;}
}

const between=(x,a,b)=>Math.max(a,Math.min(b,x));
/** Altitud interpolada. Donde no hay datos el servicio devuelve 0: un 0 junto a terreno alto no es el mar. */
export function terrainAt(t,{lat,lon}) {
  const x=(lon-t.x0)/t.dx-.5,y=(t.y0-lat)/t.dy-.5;
  if(!(x>=-1&&x<=t.w&&y>=-1&&y<=t.h))return null;
  const c=between(Math.floor(x),0,t.w-2),r=between(Math.floor(y),0,t.h-2),f=between(x-c,0,1),g=between(y-r,0,1);
  const q=[t.z[r*t.w+c],t.z[r*t.w+c+1],t.z[(r+1)*t.w+c],t.z[(r+1)*t.w+c+1]];
  if(q.includes(0)&&Math.max(...q)>30||Math.min(...q)<-100||Math.max(...q)>4000)return null;
  return (q[0]*(1-f)+q[1]*f)*(1-g)+(q[2]*(1-f)+q[3]*f)*g;
}

/**
 * Una sola cobertura para el recorrido. Si falta un cuadro o tarda demasiado,
 * se desecha el perfil fino entero antes de probar el estándar.
 * No se mezclan dos modelos: el escalón entre ambos parecería una subida.
 */
export async function ignElevation(points,{signal,fetcher=fetch,timeout=12000,mtb=false}={}) {
  if(!points?.length||signal?.aborted)return null;
  if(mtb&&points.at(-1).d<=150000){
    const fine=await coverage(points,FINE,signal,fetcher,timeout);
    if(fine||signal?.aborted)return fine;
  }
  return coverage(points,STANDARD,signal,fetcher,timeout);
}

async function coverage(points,grid,signal,fetcher,timeout){
  const total=points.at(-1).d,samples=[];
  for(let d=0;d<total;d+=grid.step)samples.push(pointAt(points,d));
  samples.push(points.at(-1));
  if(!samples.every(inside))return null;
  const positions=samples.map(p=>keyAt(p,grid.side)),keys=[...new Set(positions)],tiles=new Map(),stop=new AbortController();
  if(keys.length>grid.max)return null;
  const cancel=()=>stop.abort();
  const budget=grid===FINE?setTimeout(cancel,timeout):null;
  signal?.addEventListener('abort',cancel,{once:true});
  if(signal?.aborted)cancel();
  const work=async()=>{
    while(keys.length&&!stop.signal.aborted){
      const key=keys.pop(),limit=AbortSignal.timeout(timeout),one=new AbortController(),end=()=>one.abort();
      stop.signal.addEventListener('abort',end,{once:true});limit.addEventListener('abort',end,{once:true});
      try{
        const res=await fetcher(ignUrl(key,grid),{signal:one.signal}),tile=res.ok?readTerrain(await res.arrayBuffer()):null;
        if(!tile||grid===FINE&&Math.max(tile.dx,tile.dy)>.00006)throw Error('sin datos');
        tiles.set(key,tile);
      }catch{stop.abort();}
      finally{stop.signal.removeEventListener('abort',end);}
    }
  };
  await Promise.all([work(),work(),work()]);
  clearTimeout(budget);
  signal?.removeEventListener('abort',cancel);
  if(stop.signal.aborted)return null;
  const elevs=samples.map((p,i)=>terrainAt(tiles.get(positions[i]),p));
  if(elevs.includes(null)||elevs.every(z=>z===0)||elevs.some((z,i)=>i&&(z===0)!==(elevs[i-1]===0)&&Math.abs(z-elevs[i-1])>30))return null;
  return {samples,elevs,source:grid===FINE?'ign5':'ign'};
}

// El DEM histórico tiene una altura por punto del archivo. Para Astra MTB
// se guardan aparte las diferencias de cota en decímetros cada 5 m, sin
// duplicar la geometría ni cambiar los puntos que usan los demás motores.
export function packAstraGrid(result){
  if(result?.source!=='ign5')return null;
  const {samples,elevs}=result,length=samples?.at(-1)?.d;
  if(!(length>0&&length<=150000)||!Array.isArray(elevs)||samples.length!==elevs.length||
    elevs.length!==Math.ceil(length/FINE.step)+1)return null;
  const dh=[];
  let prev=0;
  for(let i=0;i<elevs.length;i++){
    if(!Number.isFinite(elevs[i])||samples[i].d!==Math.min(i*FINE.step,length))return null;
    const h=Math.round(10*elevs[i]);
    if(h< -5000||h>90000)return null;
    dh.push(h-prev);prev=h;
  }
  return {length,dh};
}

// Verificar que la malla coincide con las cotas del track activo. Una
// copia antigua, truncada o procedente de otra ruta usa el DEM ordinario.
export function astraElevations(grid,full,offset,total,reversed){
  const length=grid?.length,dh=grid?.dh,step=FINE.step;
  if(!Number.isFinite(length)||length<=0||length>150000||!Array.isArray(dh)||dh.length!==Math.ceil(length/step)+1||
    !Number.isFinite(full?.distance)||Math.abs(full.distance-length)>.001||!Number.isFinite(offset)||offset<0||
    !(total>0&&total+offset<=length+.001))return null;
  let h=0;
  const heights=new Float64Array(dh.length);
  for(let i=0;i<dh.length;i++){
    if(!Number.isSafeInteger(dh[i]))return null;
    h+=dh[i];
    if(h< -5000||h>90000)return null;
    heights[i]=h/10;
  }
  const along=d=>{
    const x=Math.min(length,Math.max(0,reversed?length-d:d));
    const i=Math.min(heights.length-2,Math.floor(x/step)),span=Math.min(step,length-i*step);
    return heights[i]+(heights[i+1]-heights[i])*(x-i*step)/span;
  };
  if(!full.points.every(p=>Number.isFinite(p.ele)&&Math.abs(p.ele-along(p.d))<.11))return null;
  const out=[{d:0,ele:along(offset)}];
  // En sentido inverso el intervalo corto final pasa a ser el primero.
  for(let j=1;j<heights.length-1;j++){
    const i=reversed?heights.length-1-j:j,d=(reversed?length-i*step:i*step)-offset;
    if(d>.001&&d<total-.001)out.push({d,ele:heights[i]});
  }
  out.push({d:total,ele:along(offset+total)});
  return out;
}
