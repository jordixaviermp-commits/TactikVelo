// Bosque cartografiado por OpenStreetMap. Shortbread «land / forest» reúne
// natural=wood y landuse=forest. No mide ni densidad de copa ni viento.
// https://shortbread-tiles.org/schema/1.0/ · https://versatiles.org/terms/
import {pointAt} from './lib/track.js';
import {fetchOsmTile,readVectorLayer} from './surface-tiles.js';

const ZOOM=11, SIDE=2**ZOOM, STEP=50, MAX_TILES=16;
const delta=v=>(v>>>1)^-(v&1);

// Regla par/impar por objeto MVT. Los anillos interiores dejan claros y
// los polígonos de objetos distintos se unen sin borrar los solapamientos.
// Solo se prueban las muestras a la altura de cada lado del polígono.
function polygon(shape,extent,probes){
  const inside=new Set();
  function edge(x,y,u,v){
    if(y===v)return;
    const low=Math.min(y,v)/extent,high=Math.max(y,v)/extent;
    let a=0,b=probes.length;
    while(a<b){const m=(a+b)>>1;if(probes[m].y<low)a=m+1;else b=m;}
    for(;a<probes.length&&probes[a].y<high;a++){
      const p=probes[a];
      if(p.x*extent<x+(p.y*extent-y)*(u-x)/(v-y)){
        if(!inside.delete(p.i))inside.add(p.i);
      }
    }
  }
  let x=0,y=0;
  // MoveTo(1), LineTo(2 o más), ClosePath(1). El cierre no mueve el cursor.
  for(let i=0;i<shape.length;){
    if(shape[i++]!==9||i+3>shape.length)throw Error('anillo incompleto');
    x+=delta(shape[i++]);y+=delta(shape[i++]);
    const x0=x,y0=y;
    const line=shape[i++],count=line>>>3;
    if((line&7)!==2||count<2||i+count*2>=shape.length)throw Error('polígono incompleto');
    for(let k=0;k<count;k++){
      const u=x+delta(shape[i++]),v=y+delta(shape[i++]);
      edge(x,y,u,v);x=u;y=v;
    }
    if(shape[i++]!==15)throw Error('anillo abierto');
    edge(x,y,x0,y0);
  }
  return inside;
}

function classify(buffer,probes,cells){
  if(buffer.byteLength>2*1024*1024)return;
  const woods=new Set();
  let land=false;
  probes.sort((a,b)=>a.y-b.y);
  readVectorLayer(buffer,'land',(type,tags,shape,extent)=>{
    if(type!==3||!tags.kind||!shape.length)return;
    land=true;
    if(tags.kind==='forest')for(const i of polygon(shape,extent,probes))woods.add(i);
  });
  // Solo confirmar el cuadro una vez leído entero. Un error no equivale a campo abierto.
  if(land)for(const p of probes)cells[p.i]=woods.has(p.i)?2:1;
}

/** Intervalos {d0,d1,wooded}, en metros. false = sin bosque dibujado.
 * Si falta un cuadro, sus metros quedan fuera. Sin red, [] es válido.
 * Se solicitan solo cuadros atravesados (unos 15 km en España), sin la
 * traza ni identificadores. Se respeta la caché HTTP del servidor. */
export async function forestCover(points,{signal,fetcher=fetch,timeout=8000}={}){
  const total=points?.at(-1)?.d;
  if(signal?.aborted||!(total>0&&total<=500000)||points.length<2||points[0].d!==0)return [];
  if(points.some((p,i)=>!Number.isFinite(p.d)||!Number.isFinite(p.lat)||!Number.isFinite(p.lon)||
    Math.abs(p.lat)>85.051128||Math.abs(p.lon)>=180||i&&(p.d<points[i-1].d||Math.abs(p.lon-points[i-1].lon)>180)))return [];
  const tiles=new Map(),cells=new Uint8Array(Math.ceil(total/STEP));
  for(let i=0;i<cells.length;i++){
    const d0=i*STEP,d1=Math.min(total,d0+STEP);
    const {lon,lat}=pointAt(points,(d0+d1)/2);
    const x=(lon+180)/360*SIDE,y=(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2*SIDE;
    const tx=Math.floor(x),ty=Math.floor(y),key=tx+'/'+ty;
    if(!tiles.has(key))tiles.set(key,[]);
    if(tiles.size>MAX_TILES)return [];
    tiles.get(key).push({i,x:x-tx,y:y-ty});
  }
  const keys=[...tiles.keys()].sort(),stop=new AbortController(),cancel=()=>stop.abort();
  const timer=setTimeout(cancel,timeout);
  signal?.addEventListener('abort',cancel,{once:true});
  async function work(){
    while(keys.length&&!stop.signal.aborted){
      const key=keys.pop();
      try{
        const res=await fetchOsmTile(`https://tiles.versatiles.org/tiles/osm-vector/${ZOOM}/${key}`,fetcher,stop.signal);
        const data=await res.arrayBuffer();
        if(!stop.signal.aborted)classify(data,tiles.get(key),cells);
      }catch{ /* Conservar los cuadros válidos si el servidor falla en uno. */ }
    }
  }
  try{await Promise.all([work(),work()]);}
  finally{clearTimeout(timer);signal?.removeEventListener('abort',cancel);}
  if(signal?.aborted)return [];
  const out=[];
  for(let i=0;i<cells.length;i++){
    if(!cells[i])continue;
    const d0=i*STEP,d1=Math.min(total,d0+STEP),wooded=cells[i]===2,last=out.at(-1);
    if(last?.d1===d0&&last.wooded===wooded)last.d1=d1;
    else out.push({d0,d1,wooded});
  }
  return out;
}
