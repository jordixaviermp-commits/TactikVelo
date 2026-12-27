// GPT 6.3 Astra Mountain Bike. Cálculo por distancia en SI. El plan central aporta las
// paradas y sirve de referencia para la interfaz. Ninguna velocidad, potencia
// ni corrección temporal de otro motor interviene en la simulación.
import { airEnv, FOREST_WIND, bikePhysics, cleanElevation, indexAt, INTENTS, paceWatts, trailLevel, trailRolling } from './logic.js';
import { mtbTrailKey } from './mtb-history.js';

const G=9.81, ETA=.97, RAD=Math.PI/180;
const finite=Number.isFinite;
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const unit=v=>clamp(v,0,1);
const bounded=(v,lo,hi,def)=>finite(v)?clamp(v,lo,hi):def;
const mix=(a,b,f)=>a+(b-a)*f;

// Valores iniciales de rodadura adicional, velocidad libre (km/h),
// aceleración lateral (m/s²) y frenada (m/s²). Son hipótesis de partida.
const FLOOR={
  a:[0,59,3.8,3.3], b:[.001,54,3.6,3],
  1:[.002,48,3.3,2.7], 2:[.004,44,3.1,2.5], t:[.005,41,2.9,2.4],
  3:[.009,35,2.6,2.2], 4:[.014,30,2.3,2], 5:[.019,25,2,1.8],
  flow:[.008,34,2.8,2.2], normal:[.012,28,2.4,1.9],
  technical:[.015,25,2.1,1.65], veryTechnical:[.019,22,1.8,1.45],
  m:[.008,34,2.6,2.1]
};
const TRAIL={f:'flow',s:'normal',d:'technical',e:'veryTechnical'};
const TRAIL_TYPES=Object.values(TRAIL);

function terrain(cls,k,q,override) {
  const fine=Object.hasOwn(TRAIL,k)?TRAIL[k]:'';
  if(fine||cls==='sendero'&&!['a','b'].includes(k)){
    return override||(TRAIL_TYPES.includes(q)?q:fine||'normal');
  }
  if(k==='a'||k==='b')return k;
  if(['1','2','3','4','5','t'].includes(k)||cls==='pista'){
    if(q==='broken')return '5';
    if(q==='rough'&&k!=='5')return '4';
    return ['1','2','3','4','5'].includes(k)?k:'t';
  }
  return cls==='carretera'?'a':'m';
}

function slopeAt(z,step,i,radius){
  const grade=r=>{
    const a=Math.max(0,i+1-r),b=Math.min(z.length-1,i+r);
    return (z[b]-z[a])/((b-a)*step);
  };
  return mix(grade(radius),grade(2*radius),.25);
}

// El ruido general mide las desviaciones respecto a una media de ±100 m.
// En un sube-baja puede medir el propio relieve. Para usar la ventana corta
// exigimos una rampa coherente en las cotas originales ya depuradas. Nunca
// contamos las alturas interpoladas de la malla como muestras independientes.
function supportedRamps(points,ele,z,step,radius,short){
  const n=z.length-1,active=new Uint8Array(n),ramps=[];
  let a=0,b=0;
  for(let i=0;i<n;i++){
    while(a<points.length&&points[a].d<i*step)a++;
    if(a>=points.length)break;
    // Al menos cinco cotas sobre 32–48 m. Un hueco superior a 12 m
    // impide validar incluso si sus extremos dibujan una subida perfecta.
    const start=points[a].d;
    b=Math.max(b,a+4);
    while(b<points.length&&points[b].d-start<31.99)b++;
    if(b>=points.length)break;
    const span=points[b].d-start,rise=ele[b]-ele[a];
    const tilt=Math.abs(rise)/span;
    if(span>48.1||tilt<.1-1e-9||tilt>.35)continue;
    let ok=true;
    for(let k=a+1;k<=b;k++){
      const gap=points[k].d-points[k-1].d;
      const residual=ele[k]-ele[a]-rise*(points[k].d-start)/span;
      if(gap>12.1||Math.abs(residual)>.5+.04*Math.abs(rise)){ok=false;break;}
    }
    if(!ok)continue;
    const first=Math.round(start/step),end=Math.round(points[b].d/step),sign=Math.sign(rise);
    const prev=ramps.at(-1);
    if(prev?.sign===sign&&prev.end>=first)prev.end=end;
    else ramps.push({first,end,sign});
  }
  // Solo recuperar rampas cortas cuya pendiente central cruce el umbral
  // del muro y pierda al menos 2,5 puntos al aplicar el suavizado general.
  for(const ramp of ramps){
    const {first,end,sign}=ramp,mid=Math.floor((first+end)/2);
    const local=sign*slopeAt(z,step,mid,short),wide=sign*slopeAt(z,step,mid,radius);
    ramp.lost=(end-first)*step<=120&&local>=.1-1e-9&&wide<.1-1e-9&&local-wide>=.025;
  }
  // Dos cambios de signo consecutivos. Conservar los huecos entre las
  // rampas, las laderas largas y las subidas o bajadas aisladas tal cual.
  for(let i=2;i<ramps.length;i++){
    const x=ramps[i-2],y=ramps[i-1],z=ramps[i];
    if(!x.lost||!y.lost||!z.lost||x.sign===y.sign||y.sign===z.sign)continue;
    if((y.first-x.end)*step>32||(z.first-y.end)*step>32)continue;
    for(const ramp of [x,y,z])active.fill(1,ramp.first,ramp.end);
  }
  return active;
}

// Geometría en una malla uniforme. Así una curva muestreada con 50 puntos
// pesa lo mismo que esa misma curva con un punto cada pocos metros.
function profile(points,total,hasEle,noise,elevationProfile) {
  const n=clamp(Math.ceil(total/8),2,80000), step=total/n;
  const x=new Float64Array(n+1),y=new Float64Array(n+1),z=new Float64Array(n+1);
  const base=points[0], kx=111195*Math.cos(base.lat*RAD);
  // Altura y geometría tienen ejes independientes. Una cota intermedia
  // del IGN no crea una curva, un punto de exportación ni una parada.
  const dense=hasEle&&Array.isArray(elevationProfile)&&elevationProfile.length>=2&&
    elevationProfile[0].d===0&&elevationProfile.at(-1).d===total&&
    elevationProfile.every((p,i)=>finite(p.ele)&&finite(p.d)&&(!i||p.d>elevationProfile[i-1].d));
  const heights=dense?elevationProfile:points;
  const measured=hasEle&&heights.every(p=>finite(p.ele));
  const ele=measured?cleanElevation(heights):
    heights.map(p=>finite(p.es)?p.es:finite(p.ele)?p.ele:0);
  let j=0,k=0;
  for(let i=0;i<=n;i++){
    const d=i*step;
    while(j<points.length-2&&points[j+1].d<d)j++;
    const p=points[j],q=points[j+1],f=(d-p.d)/(q.d-p.d);
    x[i]=(mix(p.lon,q.lon,f)-base.lon)*kx;
    y[i]=(mix(p.lat,q.lat,f)-base.lat)*111195;
    if(dense){
      while(k<heights.length-2&&heights[k+1].d<d)k++;
      z[i]=mix(ele[k],ele[k+1],(d-heights[k].d)/(heights[k+1].d-heights[k].d));
    }else z[i]=hasEle?mix(ele[j],ele[j+1],f):0;
  }
  const head=(a,b)=>Math.atan2(x[b]-x[a],y[b]-y[a]);
  const radius=clamp(Math.round((19+bounded(noise,0,10,0)*9)/step),1,16);
  const short=clamp(Math.round(19/step),1,16);
  const supported=measured&&short<radius?supportedRamps(heights,ele,z,step,radius,short):null;
  const slope=new Float64Array(n),heading=new Float64Array(n),bend=new Float64Array(n+1);
  const turns=new Float64Array(n+1),relief=new Float64Array(n+1);
  for(let i=0;i<n;i++){
    // Dos escalas de pendiente. Con ruido crece la ventana de ambas.
    slope[i]=clamp(slopeAt(z,step,i,supported?.[i]?short:radius),-.4,.4);
    heading[i]=head(Math.max(0,i-1),Math.min(n,i+2))/RAD;
    if(i>0){
      const r=Math.min(i,n-i,2),angle=head(i,i+r)-head(i-r,i);
      const change=Math.abs(Math.atan2(Math.sin(angle),Math.cos(angle)));
      bend[i]=Math.max(0,change-.055)/(r*step);
    }
    relief[i+1]=relief[i]+Math.abs(slope[i]);
    turns[i+1]=turns[i]+bend[i]*step;
  }
  return {n,step,slope,heading,bend,turns,relief,z,supported};
}

function sections(list) {
  const rows=(Array.isArray(list)?list:[]).filter(s=>finite(s?.d0)&&finite(s.d1)&&s.d1>s.d0)
    .sort((a,b)=>a.d0-b.d0);
  let i=0;
  return {rows,at(d){
    while(i<rows.length&&d>=rows[i].d1)i++;
    return rows[i]?.d0<=d?rows[i]:null;
  }};
}

// Sin información del firme, una bajada sostenida con pocos giros suele
// admitir una marcha más fluida que el resto de la ladera. Acumulamos el
// giro absoluto, sin descontar el ruido como en el cálculo de las curvas.
// Dos giros en sentidos opuestos cuentan aunque el rumbo final coincida.
function openDescents(heading,z,step){
  const n=heading.length,r=Math.round(100/step);
  const turns=new Float64Array(n+1),open=new Uint8Array(n);
  for(let i=1;i<n;i++){
    turns[i+1]=turns[i]+Math.abs((heading[i]-heading[i-1]+540)%360-180);
  }
  for(let i=0;i<n;i++){
    const a=Math.max(0,i-r),b=Math.min(n,i+1+r),length=(b-a)*step;
    if(length>=180&&(z[b]-z[a])/length<=-.03&&
        (turns[b]-turns[a+1])*100/length<35)open[i]=1;
  }
  return open;
}

function prepare(input,total,stops,gear) {
  const {points,pace,surfaces,ground,quality,hasEle=true,noise=0}=input;
  const {n,step,slope,heading,bend,turns,relief,z,supported}=profile(points,total,hasEle,noise,input.elevationProfile);
  const surface=sections(surfaces),detail=sections(ground),qualityAt=sections(quality);
  const efforts=sections(pace.efforts),override=mtbTrailKey(pace);
  // Solo en Z2 o competición automáticas y sin mapa. El objetivo puede
  // persistir tras cambiar el ritmo. Si discrepan en competición, no inferir.
  const raceOpen=pace.intent==='race'&&(!pace.goal||pace.goal==='competir');
  const inferOpen=((pace.intent==='z2'&&pace.goal!=='competir')||raceOpen)&&override===''&&
    !pace.descent?.dirt&&!efforts.rows.length&&!surface.rows.length&&
    !detail.rows.length&&!qualityAt.rows.length&&hasEle&&noise<4&&
    points.every((p,i)=>finite(p.ele)&&(!i||p.d-points[i-1].d<=30));
  const clear=inferOpen?openDescents(heading,z,step):null;
  // Cortes exactos incluso si una parada o un cambio de firme cae entre dos puntos.
  const cuts=new Set([0,total]);
  for(let i=1;i<n;i++)cuts.add(i*step);
  for(const s of stops)cuts.add(s.d);
  for(const {rows} of [surface,detail,qualityAt,efforts]){
    for(const s of rows){
      if(s.d0>0&&s.d0<total)cuts.add(s.d0);
      if(s.d1>0&&s.d1<total)cuts.add(s.d1);
    }
  }
  // Un hueco aislado del mapa entre caminos sí aporta una pista de
  // irregularidad. Si falta todo el mapa, esa evidencia desaparece.
  const lengthKnown=surface.rows.reduce((m,s)=>m+(s.cls?Math.max(0,Math.min(s.d1,total)-Math.max(0,s.d0)):0),0);
  const partial=unit((lengthKnown/total-.25)/.45);
  const dist=[...cuts].sort((a,b)=>a-b),cells=[];
  const cap=new Float64Array(dist.length).fill(Infinity);
  let gradedTrailM=0,uphillGradeM=0,materialTrailM=0;
  for(let i=0;i<dist.length-1;i++){
    const a=dist[i],b=dist[i+1],d=(a+b)/2,ds=b-a,j=Math.min(n-1,Math.floor(d/step));
    const grade=slope[j],fine=detail.at(d),general=qualityAt.at(d);
    const cls=surface.at(d)?.cls,isTrail=Object.hasOwn(TRAIL,fine?.k);
    // El detalle se muestrea cada 25 m. La etiqueta de los 50 m puede
    // corresponder al camino vecino. Un sendero sin grado en el mapa
    // actual también es información. Los mapas antiguos solo guardaban k.
    const localTrail=isTrail&&(input.trailDetailsCurrent||fine.q!=null||fine.uphill!=null||fine.material!=null);
    const localTrack=input.trailDetailsCurrent&&cls==='sendero'&&['1','2','3','4','5','t'].includes(fine?.k);
    const info=(localTrail||localTrack)?fine:(general??fine);
    const localGrade=hasEle&&(noise<4||supported?.[j])?grade:0;
    const level=trailLevel(info,localGrade);
    // Un descenso graduado no implica el mismo grado en la subida.
    const code=(localTrail||(isTrail&&info?.uphill!=null))?'s':fine?.k;
    const key=terrain(localTrack?'pista':cls,code,level,override);
    const [extra,top,lat,brake]=FLOOR[key];
    const trail=TRAIL_TYPES.includes(key),rough=key==='technical'||key==='veryTechnical';
    const road=key==='a'||key==='b',unknown=key==='m';
    // Suma de giros en unos 100 m. En una ese los dos sentidos cuentan.
    const lo=Math.max(0,j-6),hi=Math.min(n,j+7);
    const linked=unit(((turns[hi]-turns[lo])-.55)/2.8);
    // Si falta el mapa, el relieve y la repetición de giros alrededor del
    // tramo distinguen una bajada de montaña de una recta en el valle. Un
    // único giro no convierte toda la zona en un camino difícil.
    const left=Math.max(0,j-30),right=Math.min(n,j+31);
    const steep=unit(((relief[right]-relief[left])/(right-left)-.025)/.06);
    const turnsPer100=(turns[right]-turns[left])*100/Math.max(100,(right-left)*step);
    const dense=unit((turnsPer100-.45)/1.35);
    const terrainRisk=unknown?(1-partial)*steep*(.3+.7*dense):0;
    const down=unit(-grade/.045),style=road?gear.ride?.road:gear.ride?.dirt;
    // Al bajar disminuye el campo de visión útil cuando se enlazan curvas.
    // Una pista sin datos de calidad deja más incertidumbre que una compacta.
    const blind=down*unit((-grade-.015)/.07);
    const open=(unknown?mix(top,24,partial)-15*terrainRisk:top)*(1-blind*(key==='t' ? .17:unknown ? .13:road ? .045:.03));
    const grip=1-down*(road ? .24:rough ? .12:.29);
    // Factor de tiempo de la calibración. Solo modula la velocidad libre
    // hasta el techo del terreno. Curvas, frenada e inercia se calculan después.
    const cruising=unknown&&clear?.[j]&&grade<=-.03?Math.min(top,open/.935211):open;
    const free=cruising/3.6*(1+down*((style??1)-1))*(1-linked*(road ? .06:trail ? .24:.18))
      *(1-unit((-grade-.06)/.15)*(rough ? .30:trail ? .22:road?0:.1));
    const corner=v=>Math.min(free,Math.sqrt(grip*lat/Math.max(.0001,v))*(1+down*((style??1)-1)));
    cap[i]=Math.min(cap[i],corner(bend[j]));
    cap[i+1]=Math.min(cap[i+1],corner(bend[j+1]));
    // Pérdidas por tracción en rampas y por deformación del firme.
    // La rugosidad se estima sólo en los caminos sin detalle.
    const soft=unknown?partial+terrainRisk:trail?1:key==='t' ? .45:0;
    const uphill=unit(grade/.04);
    const traction=road?0:unit((grade-.01)/.08)*(.006+extra*.3);
    // El material solo matiza la rodadura si no hay ni grado ni elección
    // manual. No añade una segunda penalización por frenadas o tracción.
    const material=trail&&!override&&!level ? trailRolling(info?.material) : 0;
    // Los mapas antiguos codifican parte de los grados en k. «s» sin
    // etiqueta significa sendero genérico, sin dificultad declarada.
    if(trail&&!override&&(TRAIL_TYPES.includes(level)||(code!=='s'&&Object.hasOwn(TRAIL,code)))){
      gradedTrailM+=ds;
      if(localGrade>=.02&&TRAIL_TYPES.includes(info?.uphill))uphillGradeM+=ds;
    }
    if(material)materialTrailM+=ds;
    const crr=gear.crr+extra+material+traction+linked*(road?0:.005)+(unknown ? .004*partial:0)
      +(unknown?(1-uphill)*.011*terrainRisk-.002*(1-partial)*(1-steep):0);
    // Frenadas y aceleraciones entre obstáculos más pequeños que la malla.
    // La energía perdida por metro es proporcional a la energía cinética.
    const loss=road ? .0004:.001+.002*soft+.002*linked+blind*(.001+.003*soft);
    const fixed=efforts.at(d)?.w;
    cells.push({a,b,d,ds,grade,linked,brake,crr,loss,terrainRisk,rough,trail,unknown,road,
      fixed:finite(fixed)&&fixed>0?fixed:0,ele:z[j],heading:heading[j]});
  }
  // Propagar los límites hacia atrás. La gravedad dificulta frenar bajando.
  const dwell=new Map();
  for(const s of stops)dwell.set(s.d,(dwell.get(s.d)||0)+s.ms);
  for(let i=cells.length-1;i>=0;i--){
    const c=cells[i];
    c.pause=dwell.get(c.a)||0;
    const decel=Math.max(.65,c.brake*.8+G*c.grade);
    cap[i]=c.pause?0:Math.min(cap[i],Math.sqrt(cap[i+1]**2+2*decel*c.ds));
  }
  return {cells,cap,gradedTrailM,uphillGradeM,materialTrailM};
}

// El esfuerzo automático se reparte entre marcha sostenida y aceleraciones.
// La reserva limita el trabajo extra en muros consecutivos. Es un presupuesto
// del modelo, no una medición de capacidad anaeróbica del ciclista.
function powerPlan(pace) {
  const watts=paceWatts(pace),ftp=bounded(pace.ftp,80,600,250);
  const auto=Object.hasOwn(INTENTS,pace.intent)&&pace.intent!=='custom';
  const drift=pace.drift?.on?pace.drift:null;
  const afterMs=bounded(drift?.afterH,.5,24,4)*3600000,afterM=bounded(drift?.afterKm,10,1000,100)*1000;
  const capacity=ftp*42;
  let reserve=capacity;
  return {
    flat:watts.flat,
    target(c,ms,v,limit){
      if(c.fixed)return c.fixed;
      const g=c.grade,up=unit(g/.035),down=unit(-g/.04);
      let base=mix(mix(watts.flat,watts.climb,up),watts.down,down);
      const loss=drift?unit(Math.max((ms-afterMs)/3600000,(c.a-afterM)/20000))*bounded(drift.pct,1,30,5)/100:0;
      c.tired=loss>0;
      if(!auto)return base*(1-loss);
      const launch=unit((limit-v)/2)*unit((6-v)/3);
      const rolling=(1-up)*(1-down)*(c.road ? .09:.14+.045*c.linked);
      const wall=unit((g-.03)/.095);
      base+=ftp*(rolling-.09*c.terrainRisk*(1-up)*(1-down)+.06*wall+.17*down);
      const boost=ftp*(.25*wall+.13*launch*(1-up))*(reserve/capacity);
      c.steady=base*(1-loss);
      return Math.min(1.25*ftp,base+boost)*(1-loss);
    },
    update(c,power,seconds) {
      if(!auto)return;
      const used=Math.max(0,power-(c.steady??watts.climb))*seconds;
      const recovery=unit((.77*ftp-power)/(.48*ftp));
      reserve=clamp(reserve-used+(capacity-reserve)*(1-Math.exp(-seconds*recovery/105)),0,capacity);
    },
    rest(ms){reserve=capacity-(capacity-reserve)*Math.exp(-ms/90000);}
  };
}

// Balance de trabajo en la rueda. Para una velocidad final u, la fuerza
// necesaria suma desnivel, rodadura, aire y variación de energía cinética.
// La potencia de pedal sólo paga el trabajo positivo hasta el límite elegido.
function advance(c,v,limit,power,mass,cda,{wind,rho},wooded) {
  const force=mass*G*(c.grade+c.crr)/Math.hypot(1,c.grade);
  const inertia=.5*(mass+1.6)/c.ds; // incluye la inercia de las ruedas
  const drag=.5*rho*cda;
  function need(u){
    const mean=(v+u)/2,air=mean+wind;
    let resistance=drag*air*Math.abs(air);
    // Ponderar la fuerza por metros. Partir la celda para cada árbol
    // introduciría aceleraciones artificiales hasta con viento en calma.
    if(wooded>0){
      const under=mean+wind*FOREST_WIND;
      resistance=mix(resistance,drag*under*Math.abs(under),wooded);
    }
    return (force+resistance+inertia*(u*u-v*v)+.5*mass*c.loss*mean*mean)*mean/ETA;
  }
  let u=limit,watts=power;
  if(need(limit)>power){
    let lo=0,hi=limit;
    for(let i=0;i<16;i++){
      const m=(lo+hi)/2;
      if(need(m)>power)hi=m;
      else lo=m;
    }
    u=(lo+hi)/2;
    // Si hay que empujar la bici no se atribuyen vatios adicionales al pedal.
    if(u<.82&&v<1.6&&c.grade>.12){u=Math.min(limit,.82);watts=0;}
  }else watts=clamp(need(limit),0,power);
  // Dos paradas dentro de una misma celda pueden dejar ambos extremos a cero.
  const seconds=v+u>1e-5?2*c.ds/(v+u):2*Math.sqrt(c.ds/.8);
  return {u,watts,seconds};
}

function simulate(input,cells,cap,gear) {
  const {pace,samples=[],response,start=0}=input;
  const mass=bounded(pace.rider,30,150,72)+bounded(pace.bike,5,30,12)+3;
  const env=airEnv(samples||[],response,start,{strict:true}),plan=powerPlan(pace);
  const forest=input.stale?[]:input.forest||[],sheltered=[];
  let fi=0,windKnown=false;
  let speed=0,moving=0,paused=0,trailMs=0,technicalMs=0,trailM=0,roughM=0,climbM=0,uncertainM=0;
  for(let i=0;i<cells.length;i++){
    const c=cells[i];
    if(c.pause){paused+=c.pause;plan.rest(c.pause);}
    const air=env(c.d,moving+paused,c.heading,c.ele);
    if(air.validWind)windKnown=true;
    // Solo el viento longitudinal interviene. El coseno de 90° no es
    // exactamente cero. Conservar para el panel los metros de uso real.
    let covered=0;
    if(Math.abs(air.wind)>1e-8){
      while(fi<forest.length&&forest[fi].d1<=c.a)fi++;
      for(let f=fi;f<forest.length&&forest[f].d0<c.b;f++){
        const g=forest[f];
        if(g.wooded!==true)continue;
        const d0=Math.max(g.d0,c.a),d1=Math.min(g.d1,c.b),last=sheltered.at(-1);
        if(!(d1>d0))continue;
        covered+=d1-d0;
        if(last?.d1===d0)last.d1=d1;else sheltered.push({d0,d1,wooded:true});
      }
    }
    const power=plan.target(c,moving,speed,cap[i+1]);
    const {u,watts,seconds}=advance(c,speed,cap[i+1],power,mass,gear.cda,air,unit(covered/c.ds));
    speed=u;
    plan.update(c,watts,seconds);
    c.ms=seconds*1000;
    c.watts=watts;
    moving+=c.ms;
    if(c.trail){trailM+=c.ds;trailMs+=c.ms;}
    if(c.rough){roughM+=c.ds;technicalMs+=c.ms;}
    if(c.grade>=.1-1e-9)climbM+=c.ds;
    if(c.unknown)uncertainM+=c.ds;
  }
  return {trailM,trailMs,roughM,climbM,uncertainM,technicalMs,flat:plan.flat,sheltered,windKnown};
}

// Repartir tiempo y trabajo, no la media aritmética de vatios. Los saltos
// de reloj sólo se añaden a t. seg y los kJ siempre son en movimiento.
function project(points,cells,stops) {
  const n=points.length-1,dt=new Float64Array(n),w=new Float32Array(n),tired=new Uint8Array(n);
  const t=new Float64Array(n+1);
  let j=0,k=0,moving=0,paused=0;
  for(let i=0;i<n;i++){
    const a=points[i].d,b=points[i+1].d;
    let work=0;
    while(j<cells.length&&cells[j].a<b){
      const c=cells[j],span=c.ms*(Math.min(b,c.b)-Math.max(a,c.a))/c.ds;
      dt[i]+=span;
      work+=span*c.watts;
      if(c.tired)tired[i]=1;
      if(c.b>b)break;
      j++;
    }
    w[i]=work/dt[i];
    moving+=dt[i];
    while(k<stops.length&&stops[k].j===i)paused+=stops[k++].ms;
    t[i+1]=moving+paused;
  }
  if(stops.length)t.dw=stops;
  return {t,total:t[n],moving,seg:{dt,w,tired}};
}

export function astraStudy(input={}) {
  if(!input)return null;
  const {pace,points,tl,stops:raw=tl?.t?.dw}=input;
  if(pace?.profile!=='mtb'||pace.terrain&&pace.terrain!=='mtb'||!Array.isArray(points)||
    points.length<2||points[0]?.d!==0||!tl?.t||tl.t.length!==points.length)return null;
  if(points.some((p,i)=>!finite(p?.d)||i&&p.d<=points[i-1].d||!finite(p.lat)||!finite(p.lon)))return null;
  const hasEle=input.hasEle!==false&&points.some(p=>finite(p.ele)||finite(p.es));
  const total=points.at(-1).d,gear=bikePhysics(pace);
  const stops=(Array.isArray(raw)?raw:[]).filter(s=>finite(s?.d)&&s.d>0&&s.d<total&&finite(s.ms??s.min)&&((s.ms??s.min)>0))
    .map(({d,ms,min})=>{
      const i=indexAt(points,d);
      return {d,ms:ms??min*60000,j:points[i].d===d?i:i-1};
    }).sort((a,b)=>a.d-b.d);
  const {cells,cap,...used}=prepare({...input,hasEle},total,stops,gear);
  const {flat,windKnown,...stats}=simulate(input,cells,cap,gear);
  const timeline=project(points,cells,stops);
  if(!finite(timeline.total)||timeline.moving<=0)return null;
  const coverage=unit(1-stats.uncertainM/total);
  timeline.power=flat;
  timeline.astra=true;
  timeline.wind=windKnown;
  timeline.surface={coverage,senderoShare:stats.trailM/total};
  // Margen orientativo para los escenarios, pendiente de validación externa.
  const margin=timeline.moving*(.075+.05*(1-coverage)+.05*stats.trailM/total+(hasEle?0:.1)+(timeline.wind?0:.015));
  return {timeline,base:tl,...stats,...used,margin,competing:pace.goal?pace.goal==='competir':pace.intent==='race'};
}
