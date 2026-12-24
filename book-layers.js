// Rutómetro: capas del mapa (viento, firme y pendiente). Datos puros: tramos con su color y su nombre.
import {pointAt} from './lib/track.js';

/** Une los tramos seguidos del mismo tipo. */
export function joinCells(cells){
  const out=[];
  for(const c of cells){
    const last=out.at(-1);
    if(last&&last.key===c.key&&c.from-last.to<1)last.to=c.to;
    else out.push({...c});
  }
  return out;
}
/** Todo el recorrido cubierto: lo que falta entre tramos queda como «Sin datos». */
export function fillCells(cells,total,none){
  const out=[];let at=0;
  for(const c of [...cells].sort((a,b)=>a.from-b.from)){
    const from=Math.max(at,c.from),to=Math.min(total,c.to);
    if(to<=from)continue;
    if(from-at>=1)out.push({...none,from:at,to:from});
    out.push({...c,from:from-at<1?at:from,to});at=to;
  }
  if(total-at>=1)out.push({...none,from:at,to:total});
  return joinCells(out);
}
/** Tramos de firme para la lista: un cambio más corto que `min` no la parte en trozos. El mapa sí lo dibuja. */
export function longCells(cells,min=200){
  const kept=cells.filter(c=>c.to-c.from>=min).map(c=>({...c}));
  for(let i=1;i<kept.length;i++)if(kept[i].key===kept[i-1].key)kept[i].from=kept[i-1].to;
  return joinCells(kept);
}
const GRADES=[[-Infinity,'down','Bajada','var(--w-poco)'],[-.03,'g1','Hasta 3 %','var(--g1)'],[.03,'g2','3–6 %','var(--g2)'],
  [.06,'g3','6–9 %','var(--g3)'],[.09,'g4','9–12 %','var(--g4)'],[.12,'g5','Más del 12 %','var(--g5)']];
/** Pendiente en trozos de unos 100 m, con los mismos cortes y colores que el perfil. */
export function gradeCells(points,step=100){
  const total=points.at(-1).d,n=Math.max(1,Math.round(total/step)),out=[];
  let a=pointAt(points,0).es;
  for(let i=1;i<=n;i++){
    const from=total*(i-1)/n,to=total*i/n,b=pointAt(points,to).es,g=(b-a)/(to-from);
    const [,key,label,color]=GRADES.findLast(([min])=>g>=min);
    out.push({from,to,key,label,color});a=b;
  }
  return joinCells(out);
}
/** Cuántos metros hay de cada tipo, en el orden pedido. */
export function legendOf(cells,order=[]){
  const sum=new Map();
  for(const c of cells){const s=sum.get(c.key)||{key:c.key,label:c.name||c.label,color:c.color,m:0};s.m+=c.to-c.from;sum.set(c.key,s)}
  const rank=k=>{const i=order.indexOf(k);return i<0?order.length:i};
  return [...sum.values()].sort((a,b)=>rank(a.key)-rank(b.key));
}
export const GRADE_ORDER=['g5','g4','g3','g2','g1','down'];
export const cellAt=(cells,d)=>cells.find(c=>d>=c.from&&d<=c.to);
/** Pasos del recorrido junto al punto tocado, de menor a mayor km: en ida y vuelta puede haber varios. */
export function passesAt(line,tap,reach=30){
  const hits=[];
  for(let i=1;i<line.length;i++){
    const a=line[i-1],b=line[i],dx=b.x-a.x,dy=b.y-a.y,len=dx*dx+dy*dy;
    const f=len?Math.max(0,Math.min(1,((tap.x-a.x)*dx+(tap.y-a.y)*dy)/len)):0;
    const off=Math.hypot(tap.x-a.x-f*dx,tap.y-a.y-f*dy);
    if(off>reach)continue;
    const d=a.d+f*(b.d-a.d),last=hits.at(-1);
    if(last&&d-last.end<300){last.end=d;if(off<last.off){last.off=off;last.d=d}}
    else hits.push({d,off,end:d});
  }
  const best=Math.min(...hits.map(h=>h.off));
  return hits.filter(h=>h.off<=best+6).map(h=>h.d);
}
