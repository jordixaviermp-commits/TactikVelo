// Reparto de la bebida según el esfuerzo. No cambia cuánto se bebe en total: mueve parte
// de los tramos suaves a los duros. Es una estimación: el margen (±25–30 %) es prudente
// a propósito y la temperatura y el sudor siguen decidiendo los ml por hora.
const BLOCK=15*60000, HOUR=3600000, LOW=.75, HIGH=1.3, SHARE=.5;
const cache=new WeakMap();

/** Tramos de unos 15 min [{from,to,f}] en ms de reloj; `f` multiplica los ml/h y su media es 1.
 * null si falta la potencia prevista o la salida es demasiado corta: consumo constante. */
export function effortBlocks(tl) {
  if(!tl?.t||!tl.seg)return null;
  if(!cache.has(tl))cache.set(tl,build(tl));
  return cache.get(tl);
}
function build({t,seg}) {
  const total=t.at(-1),{dt,w}=seg,n=Math.min(240,Math.floor(total/BLOCK));
  if(!(n>=2)||!Number.isFinite(total)||dt?.length!==t.length-1||w?.length!==dt.length)return null;
  const size=total/n,moving=new Float64Array(n),work=new Float64Array(n);
  for(let i=0;i<dt.length;i++){
    const span=t[i+1]-t[i];
    if(!(span>0))continue;
    if(!(dt[i]>=0)||!(w[i]>=0)||!Number.isFinite(w[i]))return null;
    for(let k=Math.min(n-1,Math.floor(t[i]/size));k<n&&k*size<t[i+1];k++){
      const part=Math.max(0,Math.min(t[i+1],(k+1)*size)-Math.max(t[i],k*size))/span*dt[i];
      moving[k]+=part;work[k]+=part*w[i];
    }
  }
  const mean=work.reduce((a,b)=>a+b,0)/moving.reduce((a,b)=>a+b,0);
  if(!(mean>0))return null;
  // Parado se bebe al ritmo medio.
  const rel=Array.from(moving,(m,k)=>{const share=Math.min(1,m/size);return share?SHARE*share*(work[k]/m/mean-1):0;});
  const factors=c=>rel.map(r=>Math.max(LOW,Math.min(HIGH,c+r)));
  let lo=.5,hi=1.5;
  for(let i=0;i<40;i++){const c=(lo+hi)/2;if(factors(c).reduce((a,b)=>a+b,0)>n)hi=c;else lo=c;}
  const found=factors((lo+hi)/2);
  // Un esfuerzo casi parejo no justifica mover la bebida.
  if(found.every(f=>Math.abs(f-1)<.03))return null;
  return found.map((f,k)=>({from:k*size,to:k===n-1?total:(k+1)*size,f}));
}

export const effortAt=(blocks,ms)=>blocks?.find(b=>ms<b.to)?.f??blocks?.at(-1)?.f??1;

// En el Brífing la demanda se presenta al ml superior y el sobrante al
// inferior. Descontar solo el ruido numérico al sumar tramos de esfuerzo.
export const demandMl=ml=>Math.max(0,Math.ceil(ml-1e-8));

/** ml previstos entre dos momentos. */
export function effortDemand(blocks,mlh,from,to) {
  // De punta a punta la media es 1: evita que un redondeo enseñe 1,01 L en lugar de 1 L.
  if(!blocks||from<=0&&to>=blocks.at(-1).to)return Math.max(0,to-from)*mlh/HOUR;
  return blocks.reduce((sum,b)=>sum+Math.max(0,Math.min(to,b.to)-Math.max(from,b.from))*b.f,0)*mlh/HOUR;
}
/** Cuánto dura esa cantidad desde la salida; si sobra en meta, sigue al ritmo medio. */
export function effortTime(blocks,mlh,ml) {
  let left=ml*HOUR/mlh;
  for(const b of blocks||[]){
    const need=(b.to-b.from)*b.f;
    if(left<=need)return b.from+left/b.f;
    left-=need;
  }
  return (blocks?.at(-1)?.to||0)+left;
}
/** Los mismos tramos con una parada de `delay` en cada momento de `stops`. */
export function delayEffort(blocks,stops=[],delay=0) {
  if(!blocks||!delay||!stops.length)return blocks;
  const at=[...stops].sort((a,b)=>a-b),out=[];
  let shift=0,k=0;
  for(const b of blocks){
    let from=b.from;
    while(k<at.length&&at[k]<b.to){
      const stop=Math.max(from,at[k++]);
      if(stop>from)out.push({from:from+shift,to:stop+shift,f:b.f});
      out.push({from:stop+shift,to:stop+shift+delay,f:1});
      shift+=delay;from=stop;
    }
    if(b.to>from)out.push({from:from+shift,to:b.to+shift,f:b.f});
  }
  return out;
}
