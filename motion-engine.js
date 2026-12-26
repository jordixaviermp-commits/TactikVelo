// Motor Opus 5.6. Simula la marcha cada 10 m: inercia, frenada antes de las curvas,
// firme detallado de OpenStreetMap y el aire de cada hora. El mismo cálculo vale
// para carretera, gravel y MTB. Parte del ritmo elegido y no encadena ni modifica
// los demás motores. Distancias en m. El simulador trabaja en segundos y la
// línea de tiempos sale en ms, con el mismo formato que `timeline`.
import { gearEffect } from './bike-setup.js';
import { airDensity, paceWatts, INTENTS, WIND_AT_RIDER as RIDER_WIND, windExposure, trailDetails, trailLevel, trailRolling } from './logic.js';
import { limitLearning, setLearningBase } from './lib/track.js';

const G=9.81, RAD=Math.PI/180, KX=111320, KY=110540;
const STEP=10, MAX_CELLS=60000;
const finite=Number.isFinite;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));

// Los motores comparten el viento a la altura del ciclista (WIND_AT_RIDER, en logic.js).
export { RIDER_WIND };
const ETA=.975;       // transmisión
const KIT=3;          // ropa, casco, zapatillas y bidones: el perfil pide la masa de ciclista y bici
const VMIN=1.2;       // empujando la bici se sigue avanzando

// ---------- Firme ----------
/** Códigos de firme. `extra`: rodadura que se suma a la del neumático. `tier`: grupo de
 *  velocidad de `BIKES.top`. `pace`: dificultad del sendero (mtb:scale), si consta. */
export const GROUND=Object.freeze({
  a:{label:'Asfalto',group:'firme',tier:0,extra:0},
  b:{label:'Vía sin firme etiquetado',group:'firme',tier:0,extra:0},
  1:{label:'Pista compacta',group:'pista',tier:1,extra:.0010},
  2:{label:'Pista en buen estado',group:'pista',tier:2,extra:.0032},
  t:{label:'Pista sin clasificar',group:'pista',tier:2,extra:.0042},
  3:{label:'Pista irregular',group:'pista',tier:3,extra:.0078},
  4:{label:'Pista blanda',group:'pista',tier:3,extra:.0155},
  5:{label:'Pista muy blanda',group:'pista',tier:3,extra:.0175},
  f:{label:'Sendero fluido',group:'sendero',tier:4,extra:.0125,pace:1.1},
  s:{label:'Sendero',group:'sendero',tier:4,extra:.0137,pace:1},
  d:{label:'Sendero técnico',group:'sendero',tier:4,extra:.0150,pace:.85},
  e:{label:'Sendero muy técnico',group:'sendero',tier:4,extra:.0165,pace:.65},
  x:{label:'Sin vía en el mapa',group:'sendero',tier:5,extra:.0167},
  m:{label:'Firme sin confirmar',group:'',tier:6,extra:.0060}
});
const CODES=Object.keys(GROUND);
const PAVED=new Set(['asphalt','paved','concrete','concrete:plates','concrete:lanes','paving_stones','sett','chipseal','metal','cobblestone']);
const PATHS=new Set(['path','footway','bridleway','steps']);
const SMOOTH={excellent:'1',good:'1',intermediate:'2',bad:'t',very_bad:'3',horrible:'4',very_horrible:'5',impassable:'5'};
const LOOSE={compacted:'2',fine_gravel:'2',grass:'3',rock:'3',pebblestone:'3',sand:'5',mud:'5'};

/** Código de firme de una vía de OpenStreetMap. Aprovecha las etiquetas que ya llegan en la consulta del firme. */
export function groundCode(tags={}) {
  const way=tags.highway||'', surface=(tags.surface||'').split(';')[0];
  if(PAVED.has(surface))return 'a';
  if(PATHS.has(way)){
    const scale=parseInt(tags['mtb:scale'],10);
    return scale>=3?'e':scale===2?'d':scale===0||scale===1?'f':'s';
  }
  if(way==='track'||surface){
    const grade=/^grade([1-5])$/.exec(tags.tracktype||'')?.[1];
    return grade||SMOOTH[tags.smoothness]||LOOSE[surface]||'t';
  }
  return 'b';
}

/** Firme detallado entre d0 y d1. Mismo criterio de emparejamiento que `matchSurface`: la vía más
 *  cercana a menos de 25 m que lleve la dirección de la ruta. Conserva el
 *  código k original junto a los atributos MTB opcionales del sendero. */
export function matchGround(points,ways,d0,d1,{step=25,maxDist=25}={}) {
  const kx=KX*Math.cos(points[0].lat*RAD), cell=100, index=new Map(), wanted=new Set();
  const total=points.at(-1).d;
  const key=(x,y)=>x+'|'+y;
  let j=0;
  const at=d=>{
    while(j<points.length-2&&points[j+1].d<d)j++;
    while(j>0&&points[j].d>d)j--;
    const a=points[j],b=points[j+1],f=b.d>a.d?(d-a.d)/(b.d-a.d):0;
    return [(a.lon+(b.lon-a.lon)*f)*kx,(a.lat+(b.lat-a.lat)*f)*KY];
  };
  const probes=[];
  for(let a=d0;a<d1-1e-6;a+=step){
    const b=Math.min(d1,a+step),mid=(a+b)/2,[x1,y1]=at(Math.max(0,mid-20)),[x2,y2]=at(Math.min(total,mid+20)),[x,y]=at(mid);
    const cx=Math.floor(x/cell),cy=Math.floor(y/cell);
    probes.push({a,b,x,y,cx,cy,head:Math.atan2(x2-x1,y2-y1)});
    wanted.add(key(cx,cy));
  }
  for(const way of ways||[]){
    const g=way.geometry||[],k=groundCode(way.tags),trail=trailDetails(way.tags);
    for(let i=1;i<g.length;i++){
      const ax=g[i-1].lon*kx,ay=g[i-1].lat*KY,bx=g[i].lon*kx,by=g[i].lat*KY;
      const x0=Math.floor((Math.min(ax,bx)-maxDist)/cell),x1=Math.floor((Math.max(ax,bx)+maxDist)/cell);
      const y0=Math.floor((Math.min(ay,by)-maxDist)/cell),y1=Math.floor((Math.max(ay,by)+maxDist)/cell);
      if(!((x1-x0+1)*(y1-y0+1)<=2500))continue;
      const seg={ax,ay,bx,by,k,trail,angle:Math.atan2(bx-ax,by-ay)};
      for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++){
        const q=key(x,y);
        if(!wanted.has(q))continue;
        if(!index.has(q))index.set(q,[]);
        index.get(q).push(seg);
      }
    }
  }
  const out=[];
  for(const p of probes){
    let best='x',near=maxDist,trail=null;
    for(const s of index.get(key(p.cx,p.cy))||[]){
      const vx=s.bx-s.ax,vy=s.by-s.ay,f=clamp(((p.x-s.ax)*vx+(p.y-s.ay)*vy)/(vx*vx+vy*vy||1),0,1);
      let dist=Math.hypot(p.x-s.ax-f*vx,p.y-s.ay-f*vy);
      const turn=Math.abs((s.angle-p.head+3*Math.PI)%(2*Math.PI)-Math.PI);
      if(Math.min(turn,Math.PI-turn)>.6)dist+=40; // un cruce, no el camino que se sigue
      if(dist<=near){near=dist;best=s.k;trail=s.trail;}
    }
    const last=out.at(-1);
    if(last?.k===best&&last.q===trail?.q&&last.uphill===trail?.uphill&&last.material===trail?.material)last.d1=p.b;
    else out.push({d0:p.a,d1:p.b,k:best,...trail});
  }
  return out;
}

// ---------- Bicicletas ----------
// Carretera y MTB, ajustadas con 25 salidas reales con potenciómetro (16 y 9). Otras 8 de MTB de montaña
// quedaron fuera del ajuste para comprobarlo. Gravel se interpola entre ambas: no hay medidas.
// top: km/h bajando por grupo de firme [asfalto, compacta, buena, irregular, sendero, sin vía, sin confirmar].
// steep: parte de ese tope que se pierde en una bajada del 15 %. side: aceleración lateral en curva (asfalto, tierra).
// vary: tiempo de más en llano por pedalear a golpes. La velocidad crece menos que los vatios, así que con la
// misma media se tarda más que a potencia constante.
// thin: tiempo que se pierde de vista por cada 100 m sin puntos en el archivo (repechos y curvas que no constan).
// margin: error total que no superaron 8 de cada 10 de esas 33 salidas. En gravel es una suposición.
const TOP=[60,46,41,31,24.5,21.5,33], STEEP=[0,0,.35,.6,.33,.4,.4];
const top=f=>TOP.map((v,i)=>i<2?v:v*f);
export const BIKES=Object.freeze({
  road_aero:{cda:.28,crr:.0053,rough:1.6,top:top(.72),side:[2.5,.9],brake:1,vary:1.005,thin:.007,margin:.05,fallback:'a',half:20},
  road_endurance:{cda:.30,crr:.0055,rough:1.6,top:top(.72),side:[2.5,.9],brake:1,vary:1.005,thin:.007,margin:.05,fallback:'a',half:20},
  gravel:{cda:.36,crr:.0080,rough:1.25,top:top(.9),side:[2.2,1.1],brake:.85,vary:1.015,thin:.017,margin:.08,fallback:'t',half:20},
  mtb:{cda:.41,crr:.0123,rough:1,top:top(1),side:[1.8,1.2],brake:.7,vary:1.03,thin:.027,margin:.08,fallback:'m',half:15}
});
// ---------- Motor Road 2.0 ----------
// El mismo simulador con el asfalto ajustado aparte: 29 salidas de zonas distintas (llano, Prelitoral, Prepirineo y
// Pirineo). `steep`: parte del tope de velocidad que se pierde en una bajada del 15 %. Otras 8 salidas quedaron fuera.
export const ROAD=Object.freeze({crr:.0005,steep:.1});
/** Con quién se rueda. `drag`: resistencia del aire respecto a ir solo. Medido en dos salidas de equipo y una marcha:
 *  es una media, incluidos los relevos. `margin`: margen que se suma, porque cada grupo rueda distinto. */
export const COMPANY=Object.freeze({
  solo:{label:'Solo',drag:1,margin:0,when:'También para grupetas y salidas con relevos'},
  group:{label:'En grupo',drag:.85,margin:.02,when:'A rueda buena parte del tiempo. Se amplía el margen de llegada'},
  pack:{label:'Pelotón o marcha',drag:.65,margin:.04,when:'Marcha grande, con cientos de ciclistas. Si te descuelgas tardarás más'}
});
export const isRoad=pace=>String(pace?.profile).startsWith('road');
const TRAIL={flow:1.1,technical:.85,veryTechnical:.65};

// ---------- Reparto de la potencia ----------
// Con un objetivo de vatios nadie pasa de golpe de llano a subida. Esta es la forma medida: los vatios de
// subida del plan se alcanzan al 4 %, siguen creciendo en las rampas y se dejan de dar bajando fuerte.
// Con vatios propios no se pasa de los que ha escrito el usuario, salvo lo justo para no caerse (`UPRIGHT`).
const UP=[[0,0],[.01,.16],[.02,.56],[.03,.85],[.04,1],[.055,1.12],[.07,1.22],[.09,1.35],[.12,1.55],[.16,1.65]];
const DOWN=[[0,0],[.01,.13],[.02,.36],[.035,.68],[.05,1],[.07,1.27],[.09,1.5],[.13,1.7]];
function ramp(nodes,x) {
  if(x<=0)return 0;
  for(let i=1;i<nodes.length;i++){
    if(x<=nodes[i][0]){
      const [x0,y0]=nodes[i-1],[x1,y1]=nodes[i];
      return y0+(y1-y0)*(x-x0)/(x1-x0);
    }
  }
  return nodes.at(-1)[1];
}
/** Vatios de pedal en la pendiente g para los tres anclajes del ritmo. `exact`: sin pasar de los anclajes. */
export function powerAtGrade(w,g,{limit=Infinity,exact=false}={}) {
  const share=g>=0?ramp(UP,g):ramp(DOWN,-g),anchor=g>=0?w.climb:w.down;
  // `ref` es el llano con el que se calibraron las rampas fuertes: bajar el llano de montaña no las endurece.
  const s=exact?Math.min(1,share):share,over=g>=0&&s>1;
  return clamp(over?anchor+(anchor-(w.ref??w.flat))*(s-1):w.flat+(anchor-w.flat)*s,0,limit);
}

// ---------- Trazado ----------
const tracks=new WeakMap();
function smooth(values,half,step) {
  const k=Math.round(half/step),n=values.length;
  if(!k)return values;
  // Dos medias seguidas: equivale a un filtro triangular, sin escalones en la pendiente.
  let out=values;
  for(let pass=0;pass<2;pass++){
    const sum=new Float64Array(n+1),next=new Float64Array(n);
    for(let i=0;i<n;i++)sum[i+1]=sum[i]+out[i];
    for(let i=0;i<n;i++){const q=Math.min(k,i,n-1-i);next[i]=(sum[i+q+1]-sum[i-q])/(2*q+1);}
    out=next;
  }
  return out;
}
/** Trazado uniforme de la ruta: pendiente, rumbo y curvatura por celda. Se calcula una vez por trazado y bici. */
export function motionTrack(points,{half=20,hasEle=true,noise=0}={}) {
  const id=half+'|'+hasEle+'|'+noise;
  let saved=tracks.get(points);
  if(!saved)tracks.set(points,saved=new Map());
  if(saved.has(id))return saved.get(id);
  const total=points.at(-1).d,n=clamp(Math.round(total/STEP),1,MAX_CELLS),ds=total/n;
  const X=new Float64Array(n+1),Y=new Float64Array(n+1),H=new Float64Array(n+1),gap=new Float64Array(n+1);
  const kx=KX*Math.cos(points[0].lat*RAD),lat0=points[0].lat,lon0=points[0].lon;
  // Con altitud ruidosa cuenta cada vez más la que el Planner ya ha suavizado.
  const raw=points.every(p=>finite(p.ele)),soft=clamp((noise-1.6)/.8,0,1);
  const height=p=>!hasEle?0:!finite(p.es)?raw?p.ele:0:raw?p.ele+(p.es-p.ele)*soft:p.es;
  for(let i=0,j=0;i<=n;i++){
    const d=Math.min(total,i*ds);
    while(j<points.length-2&&points[j+1].d<d)j++;
    const a=points[j],b=points[j+1],len=b.d-a.d,f=len>0?clamp((d-a.d)/len,0,1):0;
    X[i]=(a.lon+(b.lon-a.lon)*f-lon0)*kx;Y[i]=(a.lat+(b.lat-a.lat)*f-lat0)*KY;
    H[i]=height(a)+(height(b)-height(a))*f;gap[i]=len;
  }
  const h=smooth(H,half,ds),wide=smooth(H,Math.max(40,half),ds),x=smooth(X,10,ds),y=smooth(Y,10,ds);
  const g=new Float64Array(n),effort=new Float64Array(n),head=new Float64Array(n),ele=new Float64Array(n),bend=new Float64Array(n);
  for(let i=0;i<n;i++){
    g[i]=clamp((h[i+1]-h[i])/ds,-.4,.4);
    effort[i]=clamp((wide[i+1]-wide[i])/ds,-.4,.4);
    head[i]=Math.atan2(x[i+1]-x[i],y[i+1]-y[i]);
    ele[i]=(h[i]+h[i+1])/2;
  }
  for(let i=0;i<n;i++){
    // En un archivo con pocos puntos todo el giro cae en un vértice. Se reparte en la separación real.
    const w=Math.max(1,Math.round(clamp(gap[i]/2,15,60)/ds)),a=Math.max(0,i-w),b=Math.min(n-1,i+w);
    let turn=0;
    for(let q=a;q<b;q++){
      let d=head[q+1]-head[q];
      if(d>Math.PI)d-=2*Math.PI;else if(d<-Math.PI)d+=2*Math.PI;
      turn+=d;
    }
    bend[i]=b>a?Math.abs(turn)/((b-a)*ds):0;
  }
  const track={n,ds,total,g,effort,head,ele,bend,gap};
  saved.set(id,track);
  return track;
}

// ---------- Aire ----------
/** Previsión por celda: entre las dos muestras más próximas y a la hora de paso. `null` sin datos utilizables. */
function airField(track,samples,response,start,forest) {
  if(!response||!samples?.length)return null;
  const list=Array.isArray(response)?response:[response],rows=[];
  samples.forEach((s,i)=>{
    const h=list[i]?.hourly,times=h?.time;
    if(!finite(s.d)||!(times?.length>1)||times[1]-times[0]!==3600)return;
    const size=times.length,u=new Float64Array(size),v=new Float64Array(size),temp=new Float64Array(size);
    let last=null;
    for(let k=0;k<size;k++){
      const speed=h.wind_speed_10m?.[k],from=h.wind_direction_10m?.[k],ok=finite(speed)&&speed>=0&&finite(from);
      // Hacia dónde sopla no hace falta: con la dirección de procedencia, positivo es de cara.
      u[k]=ok?speed/3.6*Math.sin(from*RAD)*RIDER_WIND:NaN;
      v[k]=ok?speed/3.6*Math.cos(from*RAD)*RIDER_WIND:NaN;
      temp[k]=finite(h.temperature_2m?.[k])?h.temperature_2m[k]:NaN;
      if(ok)last=k;
    }
    if(last!==null)rows.push({d:s.d,t0:times[0],size,u,v,temp});
  });
  if(!rows.length)return null;
  rows.sort((a,b)=>a.d-b.d);
  const at=new Uint16Array(track.n),mix=new Float32Array(track.n);
  const exposure=forest?.length?new Float64Array(track.n):null;
  for(let i=0,j=0;i<track.n;i++){
    const d=(i+.5)*track.ds;
    if(exposure)exposure[i]=windExposure(forest,d);
    while(j<rows.length-1&&rows[j+1].d<=d)j++;
    at[i]=j;
    const next=rows[j+1];
    mix[i]=next&&next.d>rows[j].d?clamp((d-rows[j].d)/(next.d-rows[j].d),0,1):0;
  }
  return {rows,at,mix,start:start/1000,exposure};
}

/** Viento de cara (m/s) en la celda i a los `sec` segundos de la salida. NaN si no hay previsión a esa hora. */
function headwind(air,track,i,sec) {
  const at=row=>{
    const x=(air.start+sec-row.t0)/3600;
    if(!(x>=0&&x<=row.size-1))return NaN;
    const k=Math.min(row.size-2,Math.floor(x)),z=x-k,s=Math.sin(track.head[i]),c=Math.cos(track.head[i]);
    return (row.u[k]+(row.u[k+1]-row.u[k])*z)*s+(row.v[k]+(row.v[k+1]-row.v[k])*z)*c;
  };
  const a=at(air.rows[air.at[i]]),f=air.mix[i];
  return f>0?a+(at(air.rows[air.at[i]+1])-a)*f:a;
}
// Error típico del viento previsto (m/s). Medido con 60 días de previsiones pasadas en 5 rutas genéricas:
// crece con la antelación. A pocos días las previsiones del conjunto se parecen demasiado y se quedan cortas,
// así que su dispersión se suma al error de un día en vez de sustituirlo.
const WIND_ERROR={day:.9,more:.3,max:3};
/**
 * Duda de la llegada por el viento: { ms, count }, con el error que no superan 8 de cada 10 días.
 * `members`: respuestas de `ensembleMembers` en `points`. Sin ellas se usa el error típico según `lead` (días).
 */
export function windDoubt(study,{members=null,points=[],start=0,lead=1}={}) {
  const {track,raw}=study,{n}=track;
  if(!study.air)return null;
  // La simulación aplica a esta variación la exposición de cada celda.
  // El coste ya incluye el bosque tanto para el error típico como para el conjunto.
  const more=study.simulate({gust:.5}),less=study.simulate({gust:-.5}),cost=new Float64Array(n);
  let east=0,north=0;
  for(let i=0;i<n;i++){
    cost[i]=(more.T[i+1]-more.T[i])-(less.T[i+1]-less.T[i]);
    east+=cost[i]*Math.sin(track.head[i])*RIDER_WIND;north+=cost[i]*Math.cos(track.head[i])*RIDER_WIND;
  }
  const sense=Math.hypot(east,north),sums=[];
  for(const m of members||[]){
    const air=airField(track,points,m,start);
    if(!air||air.rows.length<points.length)continue;
    let s=0;
    for(let i=0;i<n;i+=5){let c=0;for(let k=i;k<Math.min(n,i+5);k++)c+=cost[k];s+=c*headwind(air,track,i,raw.T[i]+(study.stopSum?study.stopSum[i]:0));}
    if(finite(s))sums.push(s);
  }
  const far=clamp(lead,1,16)-1;
  if(sums.length<10)return {ms:1280*sense*Math.min(WIND_ERROR.max,WIND_ERROR.day+WIND_ERROR.more*far),count:0};
  const mean=sums.reduce((a,b)=>a+b,0)/sums.length,spread=Math.sqrt(sums.reduce((a,b)=>a+(b-mean)**2,0)/(sums.length-1));
  return {ms:1280*Math.hypot(sense*WIND_ERROR.day,spread),count:sums.length};
}

// ---------- Simulador ----------
const UPRIGHT=5/3.6; // m/s: por debajo cuesta mantener el equilibrio subiendo
function simulate(track,o) {
  const {n,ds,g,head,ele}=track,{mass,cda,crr,limit,watts,brake,air,calm,factor,drift,stopSum,upright,chosen,hard,shelter}=o;
  const cap=new Float64Array(n+1),T=new Float64Array(n+1),J=new Float64Array(n+1),tired=drift?new Uint8Array(n):null;
  // Velocidad máxima al entrar en cada celda para poder frenar antes de lo que viene.
  cap[n]=limit[n-1];
  for(let i=n-1;i>=0;i--)cap[i]=Math.min(limit[i],Math.sqrt(cap[i+1]**2+2*brake*ds));
  const inertia=mass*1.0175/2; // incluye las ruedas girando
  let v=2,t=0,joules=0,rho=0,sin=0,cos=0,braked=0,capped=false;
  for(let i=0;i<n;i++){
    let wind=0,cross=0,warm=NaN;
    if(air){
      const s=air.start+t+(stopSum?stopSum[i]:0),a=air.rows[air.at[i]],f=air.mix[i];
      const x=clamp((s-a.t0)/3600,0,a.size-1),k=Math.min(a.size-2,Math.floor(x)),z=x-k;
      let u=a.u[k]+(a.u[k+1]-a.u[k])*z,w=a.v[k]+(a.v[k+1]-a.v[k])*z;
      warm=a.temp[k]+(a.temp[k+1]-a.temp[k])*z;
      if(f>0){
        const b=air.rows[air.at[i]+1],x2=clamp((s-b.t0)/3600,0,b.size-1),k2=Math.min(b.size-2,Math.floor(x2)),z2=x2-k2;
        const u2=b.u[k2]+(b.u[k2+1]-b.u[k2])*z2,w2=b.v[k2]+(b.v[k2+1]-b.v[k2])*z2,t2=b.temp[k2]+(b.temp[k2+1]-b.temp[k2])*z2;
        if(finite(u2)&&finite(w2)){u=finite(u)?u+(u2-u)*f:u2;w=finite(w)?w+(w2-w)*f:w2;}
        if(finite(t2))warm=finite(warm)?warm+(t2-warm)*f:t2;
      }
      if(!calm&&finite(u)&&finite(w)){sin=Math.sin(head[i]);cos=Math.cos(head[i]);wind=u*sin+w*cos;cross=u*cos-w*sin;}
    }
    if(o.gust)wind+=o.gust;
    if(air?.exposure){wind*=air.exposure[i];cross*=air.exposure[i];}
    if(!(i&15))rho=airDensity(ele[i],warm); // cambia muy despacio
    const slope=g[i],grip=mass*G/Math.sqrt(1+slope*slope)*(slope+crr[i]),drag=.5*rho*cda*(shelter?shelter[i]:1);
    let power=watts[i];
    if(drift&&!chosen?.[i]){
      const f=clamp(Math.max(drift.afterMs>0?(t*1000-drift.afterMs)/3600000:0,drift.afterM>0?(i*ds-drift.afterM)/20000:0),0,1);
      if(f>0){power*=1-(1-drift.f)*f;tired[i]=1;}
    }
    const push=power*ETA;
    // Paso implícito: velocidad al final de la celda con el balance de energía de esos metros.
    let u=Math.max(v,1.5);
    for(let k=0;k<8;k++){
      const rel=u+wind,abs=Math.sqrt(rel*rel+cross*cross)||1e-9;
      const f=inertia*(u*u-v*v)-(push/u-grip-drag*rel*abs)*ds;
      const df=2*inertia*u+(push/(u*u)+drag*(abs+rel*rel/abs))*ds;
      const next=Math.max(VMIN,u-f/df);
      if(Math.abs(next-u)<1e-4){u=next;break;}
      u=next;
    }
    if(u>cap[i+1]){
      u=cap[i+1];
      const rel=u+wind,abs=Math.sqrt(rel*rel+cross*cross);
      // Si el límite manda, se pedalea solo lo que haga falta para mantenerlo.
      const need=(inertia*(u*u-v*v)/ds+grip+drag*rel*abs)*u/ETA;
      if(need<power)power=Math.max(0,need);
      braked+=2*ds/(u+v);
    }
    // Rampa que no se puede subir con los vatios escritos: se aprieta lo justo para no caerse, hasta `upright` W.
    // Si ni así alcanza, se sube más despacio, como a pie.
    const most=chosen?.[i]?hard:upright; // los vatios de una subida también son vatios escritos
    if(most>power&&slope>0&&u<UPRIGHT&&u<cap[i+1]){
      const aim=Math.min(UPRIGHT,cap[i+1]),rel=aim+wind,abs=Math.sqrt(rel*rel+cross*cross);
      const need=(inertia*Math.max(0,aim*aim-v*v)/ds+grip+drag*rel*abs)*aim/ETA;
      if(need>power){
        power=Math.min(need,most);
        u=power===need?aim:Math.max(u,power*ETA/need*aim);
      }
    }
    if(u<VMIN)u=VMIN;
    let dt=2*ds/(u+v)*(factor?factor[i]:1);
    // Los vatios aprendidos y el factor de tiempo comparten un solo límite.
    // Se compara contra idéntica celda sin aprendizaje, antes de las pausas.
    if(o.reference){
      const span=o.reference[i+1]-o.reference[i];
      const bounded=span*limitLearning(dt/span);
      if(Math.abs(bounded-dt)>1e-9)capped=true;
      dt=bounded;
    }
    t+=dt;joules+=power*dt;T[i+1]=t;J[i+1]=joules;v=u;
  }
  return {T,J,tired,braked,capped};
}

// ---------- Estudio ----------
export const motionKinds=Object.freeze({up:'Subidas',flat:'Llano',down:'Bajadas'});
export const kindAt=g=>g>.025?'up':g<-.025?'down':'flat';
/** Factor de tiempo por celda, con transición continua alrededor del 2,5 % de pendiente. */
const timeFactor=(track,time,bike)=>Float64Array.from(track.effort,(g,i)=>{
  const flat=time.flat*bike.vary,f=clamp((Math.abs(g)-.015)/.02,0,1);
  return (flat+((g>0?time.up:time.down)-flat)*f)*(1+bike.thin*clamp((track.gap[i]-15)/100,0,1.5));
});
const NEUTRAL={effort:{flat:1,climb:1,down:1},time:{up:1,flat:1,down:1}};
function learnedFactors(input,neutral,strength){
  return Object.fromEntries(Object.keys(neutral).map(k=>{
    const value=limitLearning(input?.[k]);
    return [k,1+strength*(value-1)];
  }));
}

const TRAIL_CODE={flow:'f',normal:'s',technical:'d',veryTechnical:'e'};
function groundCells(track,bike,ground,surfaces,mtb,manual,reliable) {
  const {n,ds}=track,codes=new Uint8Array(n).fill(CODES.indexOf(bike.fallback)),known=new Uint8Array(n);
  const rolling=mtb?new Float64Array(n):null;
  const paint=(rows,code)=>{
    for(const r of rows||[]){
      const k=code(r);
      if(!k||!finite(r.d0)||!finite(r.d1)||!(r.d1>r.d0))continue;
      const a=clamp(Math.round(r.d0/ds),0,n),b=clamp(Math.round(r.d1/ds),0,n);
      for(let i=a;i<b;i++){
        let surface=k;
        if(mtb){
          rolling[i]=0;
          if(k!=='x'&&GROUND[k].group==='sendero'&&r.q!=null){
            // Las clases antiguas no contienen q. En las nuevas, q vacío
            // identifica un sendero cuyo material no declara la dificultad.
            // En manual el selector ya fija el límite de velocidad y
            // conserva la rodadura de un sendero sin grado declarado.
            const level=trailLevel(r,reliable?track.g[i]:0);
            surface=!manual&&Object.hasOwn(TRAIL_CODE,level)?TRAIL_CODE[level]:'s';
            if(!manual&&!level)rolling[i]=trailRolling(r.material);
          }
        }
        codes[i]=CODES.indexOf(surface);known[i]=1;
      }
    }
  };
  // Las tres clases del Planner cubren las consultas guardadas antes de este motor.
  paint(surfaces,r=>({carretera:'a',pista:'t',sendero:'s'})[r.cls]);
  // Sin una vía a menos de 25 m solo se supone un sendero en MTB. Si falta en más de un tercio de lo consultado
  // (en las salidas de validación, un 14 % como mucho), el trazado no sigue el mapa y no se supone nada.
  const metres=rows=>rows.reduce((a,r)=>a+r.d1-r.d0,0),asked=ground||[];
  const trail=bike.fallback==='m'&&!(metres(asked.filter(r=>r.k==='x'))>metres(asked)/3);
  paint(ground,r=>!Object.hasOwn(GROUND,r.k)||r.k==='x'&&!trail?null:r.k);
  const unmapped=CODES.indexOf('x');
  let covered=0;for(let i=0;i<n;i++)if(known[i]&&codes[i]!==unmapped)covered++;
  return {codes,known,rolling,coverage:covered/n};
}

/**
 * Estudio del recorrido con el Motor Opus 5.6.
 * `stops`: [{ d, ms }] ya decididas por el Planner; se conservan exactas. `surfaces`: tramos del Planner (tres clases).
 * `ground`: tramos con el firme detallado de `matchGround`. `samples` y `response`: los de la previsión.
 * `learning`: { effort, time } de tus salidas. `road`: usa el ajuste del Motor Road 2.0 si la bici es de carretera. Devuelve `null` si faltan datos para simular.
 */
export function motionStudy({points,pace,stops=[],surfaces=[],ground=null,forest,samples=[],response=null,start=0,hasEle=true,noise=0,learning=null,road=false}={}) {
  const total=points?.at?.(-1)?.d;
  if(!(points?.length>1)||!(total>0)||!finite(total)||points[0].d!==0||!pace||
     points.some((p,i)=>!finite(p.lat)||!finite(p.lon)||!finite(p.d)||i&&p.d<points[i-1].d))return null;
  const own=road&&(isRoad(pace)||!BIKES[pace.profile]),frame=BIKES[pace.profile]||BIKES.road_endurance;
  const bike=own?{...frame,crr:frame.crr+ROAD.crr}:frame,company=own&&COMPANY[pace.company]||COMPANY.solo;
  const track=motionTrack(points,{half:bike.half,hasEle:!!hasEle,noise:finite(noise)?noise:0}),{n,ds}=track;
  const trail=pace.profile==='mtb'?TRAIL[pace.mtbTrail]:null;
  const {codes,known,coverage,rolling:material}=groundCells(track,bike,ground,surfaces,pace.profile==='mtb',trail?pace.mtbTrail:null,hasEle&&noise<4);
  const ride=gearEffect(pace),rolling=ride?Math.max(.002,bike.crr+ride.crr):bike.crr;
  const crr=Float64Array.from(codes,(k,i)=>rolling+(GROUND[CODES[k]].extra+(material?.[i]||0))*bike.rough);
  /** Velocidad que admite cada celda por firme, bajada y curva. */
  const speeds=({paved=false,straight=false}={})=>{
    const limit=new Float64Array(n);
    for(let i=0;i<n;i++){
      const q=GROUND[paved?'a':CODES[codes[i]]],g=track.effort[i],tier=q.tier;
      const steep=clamp((-g-.03)/.12,0,1);
      let max=bike.top[tier]*(1-(own&&!tier?ROAD.steep:STEEP[tier])*steep);
      if(q.group==='sendero')max*=trail??q.pace??1;
      // En llano o subiendo por pista manda la potencia, no la prudencia.
      if(g>=-.01&&q.group!=='sendero')max=Math.max(max,40);
      // La forma de bajar cambia lo que se deja correr la bici y la velocidad de sus curvas.
      const down=ride&&g<-.01?(tier===0?ride.road:ride.dirt):1;
      const bend=down*(straight?Infinity:Math.sqrt(bike.side[tier===0?0:1]/Math.max(track.bend[i],1e-4)));
      limit[i]=Math.max(1.5,Math.min(max*down/3.6,bend));
    }
    // Detenerse y volver a arrancar en cada parada prevista.
    for(const s of list)limit[clamp(Math.floor(s.d/ds),0,n-1)]=1.5;
    return limit;
  };
  const list=[];
  for(const s of stops||[]){
    if(!(s?.ms>0)||!(s.d>0)||s.d>=total)continue;
    let j=0;for(let i=1;i<points.length;i++)if(points[i].d<=s.d)j=i;else break;
    list.push({d:s.d,ms:s.ms,j});
  }
  list.sort((a,b)=>a.d-b.d);
  const limit=speeds();
  let stopSum=null;
  if(list.length){
    stopSum=new Float64Array(n);
    let k=0,sum=0;
    for(let i=0;i<n;i++){while(k<list.length&&list[k].d<=i*ds)sum+=list[k++].ms/1000;stopSum[i]=sum;}
  }
  const plan=paceWatts(pace),auto=pace.intent!=='custom'&&Object.hasOwn(INTENTS,pace.intent);
  const hard=1.2*clamp(finite(pace.ftp)?pace.ftp:250,80,600),shape=auto?{limit:hard}:{exact:true};
  if(auto)plan.ref=Math.round(clamp(finite(pace.ftp)?pace.ftp:250,80,600)*INTENTS[pace.intent].flat);
  // Los vatios fijados en una subida son una decisión: ni se reparten por la rampa ni los cambian la fatiga o lo aprendido.
  const fixed=(pace.efforts||[]).filter(e=>e.w>0&&e.d1>e.d0);
  const chosen=fixed.length?Float64Array.from(track.effort,(_,i)=>{const d=(i+.5)*ds;return fixed.find(e=>d>=e.d0&&d<e.d1)?.w||0;}):null;
  const profile=w=>Float64Array.from(track.effort,(g,i)=>chosen?.[i]||powerAtGrade(w,g,shape));
  const watts=profile(plan);
  const d=pace.drift?.on?pace.drift:null;
  const between=(x,a,b,z)=>finite(x)?clamp(x,a,b):z;
  const drift=d?{f:1-between(d.pct,1,30,5)/100,afterMs:between(d.afterH,.5,24,4)*3600000,afterM:between(d.afterKm,10,1000,100)*1000}:null;
  const mass=between(pace.rider,30,150,72)+between(pace.bike,5,30,8)+KIT;
  const air=airField(track,samples,response,start,forest);
  // A rueda se ahorra aire. Subiendo fuerte se va despacio y cada uno a su paso: ahí no se cuenta.
  const shelter=company.drag<1?Float64Array.from(track.effort,g=>1-(1-company.drag)*clamp((.06-g)/.03,0,1)):null;
  const base={mass,shelter,cda:bike.cda*(ride?.cda??1),crr,limit,brake:bike.brake,air,drift,stopSum,chosen,upright:auto?0:hard,hard,factor:timeFactor(track,NEUTRAL.time,bike)};
  const raw=simulate(track,{...base,watts});
  let run=raw,learned=null,appliedLearning=learning;
  if(learning&&(learning.effort||learning.time)){
    // Solo si los cambios combinados también desvían el trabajo más del 10 %
    // se atenúa el aprendizaje y se simula de nuevo. Sin retocar los vatios
    // de los tramos manuales ni ajustar los julios a posteriori.
    let strength=1;
    for(let pass=0;pass<4;pass++){
      const effort=learnedFactors(learning.effort,NEUTRAL.effort,auto?strength:0);
      const time=learnedFactors(learning.time,NEUTRAL.time,strength);
      learned={effort,time};
      const mine={flat:plan.flat*effort.flat,climb:plan.climb*effort.climb,down:plan.down*effort.down,ref:plan.ref&&plan.ref*effort.flat};
      const target=profile(mine);
      // La extrapolación en muros puede amplificar la diferencia entre dos anclajes.
      for(let i=0;i<n;i++)target[i]=watts[i]*limitLearning(target[i]/watts[i]);
      run=simulate(track,{...base,watts:target,factor:timeFactor(track,time,bike),reference:raw.T});
      const deviation=Math.abs(run.J[n]-raw.J[n]);
      if(deviation<=.1*raw.J[n])break;
      if(pass===3||!raw.J[n]){strength=0;run=raw;learned=NEUTRAL;break;}
      strength*=.098*raw.J[n]/deviation;
    }
    if(strength<1||run.capped){
      const changes=(learning.changes||[]).map(c=>({...c,factor:1+strength*(c.factor-1)})).filter(c=>Math.abs(c.factor-1)>=.01);
      appliedLearning={...learning,...learned,capped:true,changes};
    }
  }
  const project=r=>stitch(points,track,r,list,{flat:plan.flat,air,coverage,codes});
  const timeline=project(run);
  if(run!==raw){
    // El factor de kJ se aplica tras redondear los vatios de cada tramo.
    // Comparar en la misma representación que usarán Planner y Analytics.
    const neutral=project(raw).seg;
    setLearningBase(timeline.seg,neutral.dt,neutral.w);
  }
  const again=change=>simulate(track,{...base,watts,...change});
  const spared=change=>(raw.T[n]-again(change).T[n])*1000;
  return {timeline,track,raw,run,company,stopSum,codes,known,coverage,learned,appliedLearning,air:!!air,plan,watts,shape,mass,simulate:again,
    // Sin confirmar el firme o el viento el margen crece.
    margin:timeline.moving*(bike.margin+company.margin+(1-coverage)*.03+(air?0:.015)),
    /** ms que añade cada cosa, repitiendo la simulación sin ella. */
    effects:()=>({wind:air?spared({calm:true}):null,ground:spared({crr:new Float64Array(n).fill(rolling),limit:speeds({paved:true})}),
      bends:spared({limit:speeds({straight:true})}),
      company:shelter?spared({shelter:null}):null})};
}
/**
 * Previsión del Motor Opus 5.6 que viaja con el plan guardado: tiempo y trabajo por sector, sin ajuste personal
 * (`rawMs`) y con él (`predictedMs`). `elasticity`: cuánto baja el tiempo si suben los vatios.
 */
export function motionSnapshot(study) {
  if(!study)return null;
  const {track,raw,run}=study,{n,ds}=track,least=Math.max(150,track.total/1000),kinds=Object.keys(motionKinds);
  const round=(x,k)=>Math.round(x*k)/k,sectors=[];
  for(let i=0;i<n;i++){
    const kind=kindAt(track.effort[i]),last=sectors.at(-1);
    if(last&&(last.kind===kind||last.to*ds-last.from*ds<least))last.to=i+1;
    else sectors.push({kind,from:i,to:i+1});
  }
  const more=study.simulate({watts:study.watts.map(w=>1.1*w)});
  const time=Object.fromEntries(kinds.map(k=>[k,[0,0]]));
  for(let i=0;i<n;i++){
    const t=time[kindAt(track.effort[i])];
    t[0]+=raw.T[i+1]-raw.T[i];t[1]+=more.T[i+1]-more.T[i];
  }
  const elasticity=Object.fromEntries(kinds.map(k=>[k,time[k][0]>0?clamp(Math.log(time[k][1]/time[k][0])/Math.log(1.1),-1.2,0):0]));
  return {version:1,preset:2,...(study.engine==='road'?{engine:'road'}:{}),elasticity,sectors:sectors.map(({kind,from,to})=>({kind,
    a:round(from*ds,1000),b:to===n?track.total:round(to*ds,1000),rawMs:round((raw.T[to]-raw.T[from])*1000,10),
    rawJ:Math.round(raw.J[to]-raw.J[from]),predictedMs:round((run.T[to]-run.T[from])*1000,10)}))};
}

/** Reparto por pendiente: metros, tiempo en marcha y vatios medios. */
export function motionShare({track,run}) {
  const rows={up:{metres:0,ms:0,joules:0},flat:{metres:0,ms:0,joules:0},down:{metres:0,ms:0,joules:0}};
  for(let i=0;i<track.n;i++){
    const row=rows[kindAt(track.effort[i])];
    row.metres+=track.ds;row.ms+=(run.T[i+1]-run.T[i])*1000;row.joules+=run.J[i+1]-run.J[i];
  }
  return Object.entries(rows).filter(([,r])=>r.metres>0).map(([kind,r])=>({kind,label:motionKinds[kind],...r,watts:r.joules/r.ms*1000,kmh:r.metres/r.ms*3600}));
}
/** Metros por tipo de firme, de más a menos. */
export function motionGround({track,codes,known}) {
  const rows=new Map();
  for(let i=0;i<track.n;i++){
    const label=known[i]?GROUND[CODES[codes[i]]].label:GROUND.m.label;
    rows.set(label,(rows.get(label)||0)+track.ds);
  }
  return [...rows].map(([label,metres])=>({label,metres})).sort((a,b)=>b.metres-a.metres);
}

// De las celdas a los puntos de la ruta, con las paradas en su sitio exacto.
function stitch(points,track,run,stops,{flat,air,coverage,codes}) {
  const N=points.length,{n,ds}=track,{T,J,tired}=run;
  const t=new Float64Array(N),dt=new Float64Array(N-1),w=new Float32Array(N-1),flags=new Uint8Array(N-1);
  let before=0,energy=0,stopped=0,k=0;
  for(let i=1;i<N;i++){
    const x=Math.min(n,points[i].d/ds),c=Math.min(n-1,Math.floor(x)),f=x-c;
    const now=i===N-1?T[n]:T[c]+(T[c+1]-T[c])*f,joules=i===N-1?J[n]:J[c]+(J[c+1]-J[c])*f;
    const span=now-before;
    dt[i-1]=span*1000;
    w[i-1]=span>0?Math.max(0,(joules-energy)/span):0;
    if(tired)flags[i-1]=tired[Math.min(n-1,Math.floor(points[i-1].d/ds))];
    while(k<stops.length&&stops[k].j<i)stopped+=stops[k++].ms;
    t[i]=now*1000+stopped;
    before=now;energy=joules;
  }
  if(stops.length)t.dw=stops.map(({d,ms,j})=>({d,ms,j}));
  let trail=0;for(let i=0;i<n;i++)if(GROUND[CODES[codes[i]]].group==='sendero')trail++;
  return {t,total:t[N-1],moving:T[n]*1000,power:flat,wind:!!air,surface:{coverage,senderoShare:trail/n},seg:{dt,w,tired:flags},motion:true};
}
