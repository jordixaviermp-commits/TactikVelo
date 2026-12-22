// Señales complementarias para MTB. Sin nuevas peticiones ni retardos por giro.
import { pointAt, timeAt } from './lib/track.js';

// Un nodo compartido con tres ramas es candidato. Un simple cruce de
// geometrías (p. ej. un puente), una curva o una vía paralela no lo son.
export function mtbJunctions(points, ways, d0=0, d1=points.at(-1).d) {
  const vertices=new Map(), buckets=new Map(), result=[];
  const scale=111320*Math.cos(points[0].lat*Math.PI/180);
  for(const w of ways){
    if(!w?.tags?.highway||!w.nodes?.length||w.geometry?.length!==w.nodes.length||
       ['no','private'].includes(w.tags.bicycle??w.tags.access)||
       ['construction','proposed','motorway'].includes(w.tags.highway))continue;
    w.nodes.forEach((id,i)=>{
      const p=w.geometry[i];
      if(!Number.isFinite(p?.lat)||!Number.isFinite(p?.lon))return;
      let v=vertices.get(id);
      if(!v){v={x:p.lon*scale,y:p.lat*111320,arms:new Set()};vertices.set(id,v);}
      if(i)v.arms.add(w.nodes[i-1]);
      if(i+1<w.nodes.length)v.arms.add(w.nodes[i+1]);
    });
  }
  for(const v of vertices.values()){
    if(v.arms.size<3)continue;
    const key=Math.floor(v.x/40)+','+Math.floor(v.y/40);
    if(!buckets.has(key))buckets.set(key,[]);
    buckets.get(key).push(v);
  }
  if(!buckets.size)return result;
  // Muestreo acotado por la longitud del trozo OSM. Comprobar también
  // que coinciden las dos ramas recorridas, no solo el punto más cercano.
  for(let d=d0;d<d1;d+=10){
    const p=pointAt(points,d),x=p.lon*scale,y=p.lat*111320;
    if(d<20||d>points.at(-1).d-20||d-result.at(-1)<35)continue;
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      const vs=buckets.get((Math.floor(x/40)+i)+','+(Math.floor(y/40)+j));
      if(!vs)continue;
      for(const v of vs){
        if(Math.hypot(x-v.x,y-v.y)>12||d-result.at(-1)<35)continue;
        const [back,ahead]=[d-20,d+20].map(t=>{
          const q=pointAt(points,t),dx=q.lon*scale-x,dy=q.lat*111320-y;
          return [...v.arms].filter(id=>{
            const end=vertices.get(id);
            if(!end)return false;
            const a=end.x-v.x,b=end.y-v.y;
            return a*dx+b*dy>.82*Math.hypot(a,b)*Math.hypot(dx,dy);
          });
        });
        if(back.some(b=>ahead.some(a=>a!==b)))result.push(d);
      }
    }
  }
  return result;
}

// ETA orientativa sobre el horario elegido. Un cambio de ritmo observado
// se propaga solo a sectores de la misma clase. No se toca el plan ni los kJ.
export function mtbArrival(points,t,sectors,d,now,observations=[],fixedAt=now){
  if(!sectors?.length||!Number.isFinite(now)||!Number.isFinite(fixedAt)||now<fixedAt||now-fixedAt>30000||
     !Number.isFinite(d)||d<0||d>points.at(-1).d||t?.length!==points.length)return null;
  const stops=t.dw||[], stats=new Map();
  const elapsed=x=>timeAt(points,t,x);
  const known=s=>s.kind!=='desconocido'&&s.level!=='baja';
  const afterStop=(a,b)=>stops.some(q=>q.d>=a&&q.d<=b);
  for(let i=1;i<observations.length;i++){
    const a=observations[i-1],b=observations[i],dt=b.t-a.t,dd=b.d-a.d;
    if(!(a.t>=now-600000&&b.t<=now&&dt>0&&dt<=45000&&dd>10&&dd/dt<.035)||afterStop(a.d,b.d))continue;
    const s=sectors.find(s=>s.a<=a.d&&b.d<=s.b);
    if(!s||!known(s))continue;
    const r=stats.get(s.kind)||{dd:0,planned:0,actual:0};
    r.dd+=dd;r.actual+=dt;r.planned+=elapsed(b.d)-elapsed(a.d);stats.set(s.kind,r);
  }
  let adjustment=0,adapted=false,margin=0,consumed=0;
  // El GPS puede caer a ambos lados de la parada. Solo ajustar la ETA si
  // hay lecturas estacionarias consecutivas, sin mover el punto del mapa.
  const nearest=stops.reduce((best,q)=>Math.abs(q.d-d)<Math.abs((best?.d??Infinity)-d)?q:best,null);
  if(nearest&&Math.abs(nearest.d-d)<=20&&now-observations.at(-1)?.t<=30000){
    for(let i=observations.length-1;i>0;i--){
      const a=observations[i-1],b=observations[i];
      if(b.t<=a.t||b.t-a.t>30000||Math.abs(a.d-d)>12||Math.abs(b.d-d)>12||
         Math.abs(a.d-nearest.d)>20||Math.abs(b.d-nearest.d)>20)break;
      consumed+=b.t-a.t;
    }
    if(consumed>=20000||d===nearest.d){
      d=nearest.d;
      consumed=Math.min(consumed,stops.reduce((n,q)=>n+(q.d===d?q.ms:0),0));
    }else consumed=0;
  }
  const remaining=Math.max(0,t.at(-1)-elapsed(d));
  for(const s of sectors){
    if(s.b<=d||s.b<=s.a)continue;
    const a=Math.max(s.a,d);
    margin+=(s.uncertaintyMs||0)*(s.b-a)/(s.b-s.a);
    const r=stats.get(s.kind);
    if(!known(s)||!r||r.actual<120000||r.dd<1000||r.planned<=0||now-observations.at(-1).t>45000)continue;
    const pauses=stops.reduce((n,q)=>n+(q.d>=a&&q.d<s.b?q.ms:0),0);
    const moving=Math.max(0,elapsed(s.b)-elapsed(a)-pauses);
    adjustment+=moving*(Math.max(.85,Math.min(1.25,r.actual/r.planned))-1);
    adapted=true;
  }
  const eta=now+Math.max(0,remaining-consumed+adjustment);
  return {eta,lower:Math.max(now,eta-margin),upper:eta+margin,adapted};
}
