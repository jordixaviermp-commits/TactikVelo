// Cálculo MTB derivado del central. Conserva viento, desgaste y calibración.
// Puede compararse o elegirse como motor para esta ruta.
// Distancias en metros, tiempos en ms. La incertidumbre nunca genera trabajo.
import { SURFACE_PHYSICS, bearing, buildTrack, cleanElevation, gradeAt, haversine, pointAt, powerFor, speedFor,
  limitLearning, setLearningBase, surfaceModel, timeAt, windingFactors } from './lib/track.js';
import { BIKE_PROFILES, INTENTS, paceWatts, trailLevel, trailRolling } from './logic.js';
import { gearEffect } from './bike-setup.js';
import { mtbLabels as labels, mtbTrailKey } from './mtb-history.js';

const finite = Number.isFinite;
// Márgenes de sensibilidad, sin interpretación estadística.
const margin = {alta:.04,media:.11,baja:.2};
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
function median(values) {
  values.sort((a,b) => a-b);
  return (values[(values.length-1)>>1] + values[values.length>>1]) / 2;
}

// Segunda escala sobre muestras reales. No estimar una pared a partir de dos
// cotas aisladas ni de la interpolación de un archivo muy espaciado.
function shortProfile(points, usable) {
  const total = points.at(-1).d, ramps = [];
  if (!usable || total < 40 || total > 2e6 || !points.every(p => finite(p.ele))) return {ramps};
  const samples = [];
  for (const p of points) {
    // Acotar el trabajo por ventana incluso en tracks muy densos.
    if (!samples.length || p.d - samples.at(-1).d >= 1.99999) samples.push(p);
  }
  if (samples.length < 5) return {ramps};
  const heights = cleanElevation(samples);
  const local = new Float32Array(Math.floor(total / 5)+1).fill(NaN);
  let lo=0, hi=0, run=[], count=0;
  function close() {
    if (run.length >= 3) {
      // Los centros de las ventanas caen dentro de la rampa.
      const a = run[0].d - 10, b = run.at(-1).d + 10;
      ramps.push({a, b, grade: median(run.map(q => q.g))*100});
    }
    if (run.length) run = [];
  }
  for (let d=15; d<=total-15+1e-6; d+=5) {
    while (hi < samples.length && samples[hi].d <= d+15.00001) hi++;
    while (lo < hi && samples[lo].d < d-15.00001) lo++;
    const slopes = [];
    if (hi-lo >= 5 && samples[hi-1].d-samples[lo].d >= 19.99999) {
      for (let i=lo; i<hi-1; i++) for (let j=i+1; j<hi; j++) {
        const length = samples[j].d - samples[i].d;
        if (length >= 9.99999) slopes.push((heights[j]-heights[i]) / length);
      }
    }
    if (!slopes.length) { close(); continue; }
    const g = median(slopes);
    // Una dispersión excesiva entre pares indica una pendiente dudosa.
    // Filtra escalones aislados y dientes de sierra antes de exigir persistencia.
    if (Math.abs(g) > .35 || median(slopes.map(s => Math.abs(s-g))) > .045) {
      close(); continue;
    }
    local[d/5] = g;
    count++;
    if (g >= .12-1e-8) run.push({d,g});
    else close();
  }
  close();
  return {ramps, local, reliable: count >= 3 && count >= (local.length-6)*.6};
}

// Repartir los mismos metros de ascenso del modelo largo dentro de cada
// entorno de rampas. Nunca añadir la pendiente corta a la larga. Una cota
// inconsistente no da derecho a modificar la marcha de todo el recorrido.
function redistribute(points, grades, {ramps,local}) {
  const zones=[], out=grades.slice();
  for (const {a,b} of ramps) {
    const last=zones.at(-1);
    if (last && last.b>=a-180) last.b=b+180;
    else zones.push({a:a-180,b:b+180});
  }
  let i=0;
  for (const zone of zones) {
    while (i<grades.length && points[i+1].d<=zone.a) i++;
    let longRise=0, shortRise=0;
    const candidates=[];
    for (;i<grades.length && points[i].d<zone.b;i++) {
      const length=points[i+1].d-points[i].d;
      const slope=local[Math.round((points[i].d+length/2)/5)];
      if (!finite(slope) || grades[i]<0 || length>15) continue;
      const g = slope>.015 ? slope : 0;
      candidates.push({i,g});
      longRise+=grades[i]*length;
      shortRise+=g*length;
    }
    const ratio=longRise/shortRise;
    if (ratio>=.55 && ratio<=1.35) {
      for (const q of candidates) out[q.i]=q.g*ratio;
    }
  }
  return out;
}

// Localizar las curvas dentro de las zonas de ratoneo que ya conoce el
// Planner. Un cambio de rumbo no identifica un cruce ni una pérdida.
function apexes(points) {
  const turns=[];
  let prev=pointAt(points,0), middle=pointAt(points,10);
  for (let d=10; d<=points.at(-1).d-10; d+=10) {
    const next=pointAt(points,d+10);
    if (haversine(prev.lat,prev.lon,middle.lat,middle.lon)>5 &&
        haversine(middle.lat,middle.lon,next.lat,next.lon)>5) {
      const h1=bearing(prev.lat,prev.lon,middle.lat,middle.lon);
      const h2=bearing(middle.lat,middle.lon,next.lat,next.lon);
      const angle=Math.abs(((h2-h1+540)%360)-180);
      if (angle>=40) {
        const last=turns.at(-1);
        if (last && d-last.d<=10 && last.angle+angle<=150) {
          last.d=(last.d+d)/2;
          last.angle+=angle;
        } else turns.push({d,angle});
      }
    }
    prev=middle; middle=next;
  }
  return turns;
}

// Modelo orientativo de frenada y relanzamiento. Se retira primero el ajuste
// antiguo de la curva. La fase de salida solo recupera energía cinética si ya
// se pedaleaba y la pendiente no permite rodar por inercia.
function corner(turn, offset, speed, watts, grade, mass, burst) {
  const loss=clamp(.52*turn.angle/90, .22, .62)*clamp(speed/4, .25, 1);
  const shape=1-Math.abs(offset)/13;
  const factor=1-loss*shape;
  if (offset<=0) return {factor,watts:watts*Math.max(0,1-1.6*shape)};
  if (!burst || !watts || grade<-.01) return {factor,watts};
  const energy=mass*speed**2*(1-(1-loss)**2)/2;
  const seconds=13/(speed*(1-loss/2));
  return {factor,watts:watts+Math.min(burst,watts*.35,energy/seconds*2*shape)};
}

// La pendiente de 200 m oculta parte de los repechos. Cuando no se puede
// resolver una rampa de 30 m, contrastar las cotas suavizadas en dos escalas.
// No se crea una rampa local, ni se vuelve a sumar desnivel al perfil.
function effortGrade(points,i,g,oldG,mid) {
  if (g!==oldG) return g;
  if (g<.04 || points[i+1].d-points[i].d>90) return 0;
  const left=points[i-1],right=points[i+2];
  const support=left && points[i].d-left.d<=90 && finite(left.ele) ||
    right && right.d-points[i+1].d<=90 && finite(right.ele);
  if (!support || !finite(points[i].ele) || !finite(points[i+1].ele)) return 0;
  const slope=gradeAt(points,mid,50);
  return slope>=.04 && slope<=.35 ? Math.min(slope,g+.05) : 0;
}

// Esfuerzo estimado. Los primeros segundos de un muro admiten más potencia
// que una subida sostenida. El alivio entre repechos recupera margen poco a
// poco. La respuesta se expresa respecto al FTP, sin guardar vatios del FIT.
function surge(watts,ftp,grade,seconds) {
  const intensity=clamp((grade-.04)/.09,0,1);
  const duration=1/(1+(seconds/100)**2);
  return Math.max(0,1.1*ftp-watts)*Math.sqrt(intensity)*duration;
}

// Las curvas aisladas también afectan a la marcha. Tomar vértices reales
// separados al menos 10 m. Un hueco de señal no acredita que exista un giro.
function cornerSpeeds(points,mass) {
  const speed=new Float64Array(points.length).fill(Infinity);
  const turns=[];
  let a=0,b=0;
  for(let c=1;c<points.length;c++){
    const length=points[c].d-points[b].d;
    if(length<10)continue;
    if(a!==b && length<=90 && points[b].d-points[a].d<=90){
      const p=points[a],q=points[b],r=points[c];
      const incoming=bearing(p.lat,p.lon,q.lat,q.lon),outgoing=bearing(q.lat,q.lon,r.lat,r.lon);
      const angle=Math.abs(((outgoing-incoming+540)%360)-180);
      if(angle>=15 && haversine(p.lat,p.lon,q.lat,q.lon)>=6 && haversine(q.lat,q.lon,r.lat,r.lon)>=6){
        turns.push({d:q.d,angle});
        // Radio orientativo de un arco de 10 m. Limitar el cálculo a la
        // vecindad del vértice, sin imponer esa velocidad a todo el tramo.
        if(angle>=40)speed[b]=Math.sqrt(2.5*10/(angle*Math.PI/180));
      }
    }
    a=b;b=c;
  }
  // Propagar los límites a ambos lados según v² = v0² + 2 a d.
  const accel=clamp(60/mass,.45,1),brake=1.6;
  for(let i=1;i<points.length;i++){
    speed[i]=Math.min(speed[i],Math.sqrt(speed[i-1]**2+2*accel*(points[i].d-points[i-1].d)));
  }
  for(let i=points.length-2;i>=0;i--){
    speed[i]=Math.min(speed[i],Math.sqrt(speed[i+1]**2+2*brake*(points[i+1].d-points[i].d)));
  }
  // Cambios seguidos de dirección impiden recuperar la velocidad de crucero,
  // incluso sin una etiqueta de firme. Una horquilla aislada no basta.
  const cruising=new Float64Array(points.length-1).fill(Infinity);
  let lo=0,hi=0,angle=0;
  for(let i=0;i<cruising.length;i++){
    const mid=(points[i].d+points[i+1].d)/2;
    while(hi<turns.length && turns[hi].d<=mid+75)angle+=turns[hi++].angle;
    while(lo<hi && turns[lo].d<mid-75)angle-=turns[lo++].angle;
    if(hi-lo>=3 && angle>=90 && points[i+1].d-points[i].d<=90){
      cruising[i]=(32-14*clamp((angle-90)/135,0,1))/3.6;
    }
  }
  return {speed,accel,brake,cruising};
}

// Dos fases y un posible tramo a velocidad libre entre ellas. Si se solapan,
// resolver el punto donde termina el relanzamiento y empieza la frenada.
function cornerTime(curve,i,len,ms) {
  const {speed,accel,brake}=curve;
  const v=len*1000/ms, entry=Math.min(v,speed[i]),exit=Math.min(v,speed[i+1]);
  if(entry===v && exit===v)return null;
  const top=Math.min(v,Math.sqrt((2*len*accel*brake+entry**2*brake+exit**2*accel)/(accel+brake)));
  const up=Math.max(0,(top-entry)/accel),down=Math.max(0,(top-exit)/brake);
  const cruise=Math.max(0,len-(entry+top)*up/2-(exit+top)*down/2)/v;
  return {seconds:up+down+cruise,up,down,top,entry};
}

// El selector solo actúa en metros identificados como sendero. La dificultad
// declarada afecta al control de la bajada. Una subida lenta no recibe otra
// penalización y un sendero fluido solo facilita rodar si no hay ratoneo.
function trailLimit(trail,g,winding) {
  if (!winding && g>=-.02) return Infinity;
  const steep=clamp((-g-.02)/.10,0,1);
  if (trail==='veryTechnical') return (21-5*steep-(winding?2:0))/3.6;
  if (trail==='technical') return (22-3*steep-(winding?1:0))/3.6;
  return Infinity;
}

function sectorType(surface, g, winding, broad, reliable, graded) {
  const kind=g>=.08 ? 'subida' : g<=-.08 ? 'bajada' : winding ? 'ratonero'
    : surface==='sendero' ? 'fluido' : surface || 'desconocido';
  const reasons=[];
  if (!surface) reasons.push('Firme sin confirmar');
  if (!reliable) reasons.push('Pendiente local sin confirmar');
  // Un punto cada 10–20 m todavía permite comparar el tipo de pista
  // aunque no baste para afirmar que hay una rampa breve.
  const level=!surface || !broad ? 'baja' :
    (!reliable||surface==='sendero'||winding||Math.abs(g)>=.08) ? 'media' : 'alta';
  if (winding) reasons.push('Curvas enlazadas');
  if (Math.abs(g)>=.08) reasons.push('Pendiente pronunciada');
  if (surface==='sendero' && !graded) reasons.push('Dificultad del sendero sin verificar');
  return {kind, label:labels[kind], level, reasons};
}

function addTimes(target, q) {
  target.b=q.b;
  target.baseMs+=q.baseMs;
  target.rawMs+=q.rawMs;
  target.predictedMs+=q.predictedMs;
  target.uncertaintyMs+=q.uncertaintyMs;
}

// No guardar miles de pasajes diminutos en un plan de bikepacking. Los
// grupos heterogéneos conservan sus sumas pero no sirven para aprender.
function compact(sectors) {
  if (sectors.length<=1500) return sectors;
  const stride=Math.ceil(sectors.length/1500), result=[];
  for (let i=0;i<sectors.length;i+=stride) {
    const q=sectors[i];
    for (let j=i+1;j<Math.min(i+stride,sectors.length);j++) {
      const next=sectors[j];
      if (next.kind!==q.kind || next.level!==q.level) {
        Object.assign(q,{kind:'desconocido',label:'Tramo mixto',level:'baja',reasons:['Varios tipos de terreno']});
      }
      addTimes(q,next);
    }
    result.push(q);
  }
  return result;
}

// Rodadura orientativa de una pista blanda o rota. Queda entre la pista normal
// (0,009) y el sendero (0,018) del modelo; no procede de medidas propias.
const TRACK_CRR=Object.freeze({rough:.012,broken:.016});
// Una cubierta de MTB rueda peor en asfalto que la de carretera del modelo común
// (0,0045), y no se baja a 60 km/h por caminos asfaltados estrechos.
const MTB_ROAD=Object.freeze({crr:.0105,speedMultiplier:.97,vmax:45});
const TRAIL_LEVELS=['flow','normal','technical','veryTechnical'];

// `quality`: dificultad que declara OpenStreetMap por tramo ({d0,d1,q}). En Auto
// se usa donde existe. La dificultad elegida a mano manda en todos los senderos.
export function mtbStudy({points,tl,pace,surfaces=[],quality=[],hasEle=true,noise=0,factors={}}={}) {
  const n=points?.length-1, distance=points?.at(-1)?.d;
  if ((pace?.profile || pace?.terrain)!=='mtb' || (pace.terrain && pace.terrain!=='mtb') || !(n>0) || !(distance>0) ||
      !finite(distance) || points[0].d!==0 || tl?.seg?.dt?.length!==n ||
      tl.seg.w?.length!==n || tl.t?.length!==n+1 || tl.t[0]!==0 ||
      tl.t[n]!==tl.total || !finite(tl.total) || !(tl.moving>0) || tl.mtb ||
      points.some((p,i)=>![p.lat,p.lon,p.d].every(finite) || (i && p.d<points[i-1].d))) return null;

  const usable=hasEle && finite(noise) && noise<4 && points.every(p=>finite(p.es));
  const profile=shortProfile(points,usable);
  const grades=new Float64Array(n);
  if (usable) for (let i=0;i<n;i++) grades[i]=gradeAt(points,(points[i].d+points[i+1].d)/2,100);
  const local=redistribute(points,grades,profile);
  // Evitar bucles proporcionales a una distancia desmesurada al importar
  // trazados fragmentados. Fuera de escala se conserva la curva central.
  const bends=distance<=2e6 ? windingFactors(points) : new Float64Array(n).fill(1);
  const turns=bends.some(b=>b<1)?apexes(points):[];
  const known=(surfaces || []).filter(s=>s && ['pista','carretera','sendero'].includes(s.cls) &&
    finite(s.d0) && finite(s.d1) && s.d1>s.d0).sort((a,b)=>a.d0-b.d0);
  // Igual que surfaceModel: una etiqueta solapada no puede contar dos veces.
  let edge=0;
  for(let i=0;i<known.length;i++){
    const s=known[i];
    known[i]={...s,d0:Math.max(edge,s.d0)};
    edge=Math.max(edge,s.d1);
  }
  const ride=gearEffect(pace),cda=BIKE_PROFILES.mtb.cda*(ride?.cda??1);
  const tyred=q=>ride?{...q,crr:Math.max(.002,q.crr+ride.crr)}:q;
  const ROAD=tyred(MTB_ROAD),TRAIL=tyred(SURFACE_PHYSICS.sendero);
  const model=surfaceModel(distance,known,'mtb',null,null,ride);
  const chosen=mtbTrailKey(pace);
  const graded=(quality || []).filter(s=>s && finite(s.d0) && finite(s.d1) && s.d1>s.d0 &&
    (s.q==='unmapped' || Object.hasOwn(TRACK_CRR,s.q) || TRAIL_LEVELS.includes(s.q) ||
      TRAIL_LEVELS.includes(s.uphill) || trailRolling(s.material))).sort((a,b)=>a.d0-b.d0);
  const osm={trail:0,levels:{},track:0,unmapped:0};
  const trail={metres:0,ms:0},walls={metres:0,ms:0,watts:0};
  const power=paceWatts(pace);
  // Los vatios fijados en una subida son una decisión: no se retocan por la rampa.
  const ownPower=mid=>(pace.efforts||[]).some(e=>mid>=e.d0&&mid<e.d1);
  const mass=clamp(pace.rider || 72,30,150)+clamp(pace.bike || 8,5,30);
  const ftp=clamp(pace.ftp || 250,80,600);
  const auto=pace.intent!=='custom' && Object.hasOwn(INTENTS,pace.intent);
  const curves=cornerSpeeds(points,mass);
  const canSurge=auto && finite(pace.ftp) && pace.ftp>=80 && pace.ftp<=600;
  let uphillSeconds=0,wallWork=0;
  const target=g=>power.flat+(power.climb-power.flat)*clamp((g-.005)/.035,0,1);
  const t=new Float64Array(n+1), dt=new Float64Array(n), w=new Float32Array(n);
  const movingAt=tl.movingAt?new Float64Array(n+1):null;
  const sectors=[], appliedFactors={};
  const learning=!!tl.seg.unlearnedDt||Object.values(factors||{}).some(v=>limitLearning(v)!==1);
  const neutralDt=learning?new Float64Array(n):null,neutralW=learning?new Float32Array(n):null;
  let moving=0, reference=0, windingM=0, uncertaintyMs=0, si=0, ti=0, ri=0, qi=0;

  for (let i=0;i<n;i++) {
    const a=points[i].d, b=points[i+1].d, mid=(a+b)/2, len=b-a;
    const baseMs=tl.seg.dt[i], baseW=tl.seg.unlearnedW?.[i]??tl.seg.w[i];
    const neutral=tl.seg.unlearnedDt?.[i]??baseMs;
    if (!finite(baseMs) || baseMs<0 || (baseMs===0)!==(len===0) ||
        !finite(baseW) || baseW<0) return null;
    if (!len) {t[i+1]=tl.t[i+1]+moving-reference; if (movingAt) movingAt[i+1]=moving; continue;}
    while (si<known.length && known[si].d1<=a+1e-5) si++;
    while (qi<graded.length && graded[qi].d1<=mid) qi++;
    while (ti+1<turns.length && Math.abs(turns[ti+1].d-mid)<Math.abs(turns[ti].d-mid)) ti++;
    while (ri<profile.ramps.length && profile.ramps[ri].b<=mid) ri++;
    const surface=known[si]?.d0<=a+1e-5 && known[si].d1>=b-1e-5 ? known[si].cls : '';
    // Recortar en los límites del firme aunque caigan entre dos puntos.
    let trailM=0;
    for(let j=si;j<known.length && known[j].d0<b;j++){
      if(known[j].cls==='sendero')trailM+=Math.max(0,Math.min(b,known[j].d1)-Math.max(a,known[j].d0));
    }
    const info=graded[qi]?.d0<=mid ? graded[qi] : null;
    const declared=trailLevel(info,usable?local[i]:0);
    // OSM respondió y no hay camino cerca: en MTB suele ser un sendero nuevo.
    const unmapped=!surface && !trailM && declared==='unmapped';
    if(unmapped){
      trailM=len;
      osm.unmapped+=len;
    }
    const level=trailM && TRAIL_LEVELS.includes(declared) ? declared : '';
    const difficulty=chosen || level;
    if(level){
      osm.trail+=trailM;
      osm.levels[level]=(osm.levels[level]||0)+trailM;
    }
    const reliable=!!profile.local && len<=15 &&
      finite(profile.local[clamp(Math.round(mid/5),3,profile.local.length-4)]);
    const g=local[i], oldG=grades[i], ramp=profile.ramps[ri], winding=bends[i]<1;
    // Resolver las curvas, la tracción y el esfuerzo del mismo MTB sin
    // aprendizaje. La marcha personal se incorpora tras resolver la física.
    let watts=baseW, rawMs=neutral;
    const common=model.at(a,b);
    const physics=!usable ? common : surface==='carretera' ? ROAD : unmapped ? TRAIL : common;
    // Forma de bajar: solo cambia los topes de velocidad en bajada.
    const descend=ride&&g<-.01?(surface==='carretera'?ride.road:ride.dirt):1;
    if(physics!==common && baseW>0){
      const roll=q=>Math.min(q.vmax/3.6,Math.max(5/3.6,speedFor(.97*baseW,oldG,{mass,cda,crr:q.crr})))*q.speedMultiplier;
      rawMs*=roll(common)/roll(physics);
    }
    const linked=surface!=='carretera' && finite(curves.cruising[i]);
    const maxSpeed=physics.vmax*descend/3.6;
    const cruiseSpeed=linked ? Math.min(maxSpeed,curves.cruising[i]*descend) : maxSpeed;
    const uphill=usable ? effortGrade(points,i,g,oldG,mid) : 0;
    const exposure=neutral/1000;
    const fixed=!!pace.efforts && ownPower(mid);
    const extraW=canSurge && !fixed && surface!=='carretera' && uphill>.04 && baseW>0 ?
      surge(baseW,ftp,uphill,uphillSeconds+exposure/2) : 0;
    // Tras una subida larga también se puede volver a acelerar. Acotar la
    // memoria del repecho y disiparla durante el alivio, sin borrar la deriva.
    uphillSeconds=uphill>.04 ? Math.min(300,uphillSeconds+exposure) : uphillSeconds*Math.exp(-exposure/60);

    if (usable && (g!==oldG || extraW || (ramp && mid>=ramp.a && g>=.10))) {
      // Cociente de velocidades para conservar viento y fatiga
      // ya presentes en el tramo. En muros se admite avanzar a menos de 5 km/h.
      const options={mass,cda,crr:physics.crr};
      const speed=(p,slope,min)=>Math.min(maxSpeed,Math.max(min,speedFor(.97*p,slope,options))*physics.speedMultiplier);
      const effort=fixed?1:target(g)/target(oldG);
      watts*=auto?effort:Math.min(1,effort);
      const steady=watts;
      if (auto) watts=Math.min(watts+extraW,ftp*1.1);
      // Parte del esfuerzo en firme irregular se dedica a la tracción y
      // los cambios de ritmo. Solo una fracción mejora la velocidad media.
      const drive=steady+(watts-steady)*(surface==='sendero' ? .25 : .4);
      rawMs*=speed(baseW,oldG,5/3.6)/speed(drive,g,2.5/3.6);
    }
    const softCrr=surface==='pista' && TRACK_CRR[declared] ? TRACK_CRR[declared]+(ride?.crr??0) : undefined;
    const material=surface==='sendero'&&!difficulty?trailRolling(info?.material):0;
    if (softCrr||material){
      if(softCrr)osm.track+=len;
      // Solo cambia la rodadura. Un cociente conserva viento y fatiga.
      const roll=crr=>Math.min(maxSpeed,Math.max(2.5/3.6,speedFor(.97*watts,g,{mass,cda,crr})));
      const ratio=roll(physics.crr)/roll(softCrr||physics.crr+material);
      rawMs*=softCrr?Math.max(1,ratio):ratio;
    }
    // En rampa manda la gravedad: recortar un 30 % la velocidad equivaldría a
    // perder casi un tercio de los vatios. El recorte se retira al empinarse.
    const climbing=trailM && usable ? .30*clamp((g-.015)/.075,0,1) : 0;
    const flowing=difficulty==='flow' && trailM && usable && !winding && !linked && g>-.03 ? .08 : 0;
    rawMs*=1-(trailM/len)*Math.max(climbing,flowing);
    if (winding) {
      windingM+=len;
      const turn=turns[ti];
      if (turn && len<=15 && Math.abs(mid-turn.d)<13) {
        const freeMs=rawMs*(tl.surface?bends[i]:1);
        const phase=corner(turn,mid-turn.d,len*1000/freeMs,watts,g,mass,auto ? .18*ftp : 0);
        rawMs=freeMs/phase.factor;
        watts=phase.watts;
      }
    }
    if (surface!=='carretera' && (!winding || len>15)){
      // El central ya penaliza las curvas enlazadas. Comparar ambos tiempos
      // sobre la marcha libre y conservar solo la restricción dominante.
      const phase=cornerTime(curves,i,len,rawMs*(tl.surface?bends[i]:1));
      if(phase && phase.seconds*1000>rawMs){
        const {seconds,up,down,top,entry}=phase;
        // El pedaleo al salir depende de la energía que falta tras descontar
        // gravedad e inercia. En pendiente favorable puede bastar con rodar.
        let launch=watts;
        if(canSurge && usable && up>0){
          const peak=Math.min(top,cruiseSpeed,trailM===len?trailLimit(difficulty,g,winding||linked)*descend:Infinity);
          const mean=(entry+peak)/2;
          const resistance=powerFor(mean,g,{mass,cda,crr:physics.crr});
          const need=(resistance+mass*curves.accel*mean)/.97;
          const fraction=clamp((peak-entry)/(top-entry),0,1);
          launch+=fraction*(clamp(need,watts,Math.max(watts,.95*ftp))-watts);
        }
        watts=(watts*Math.max(0,seconds-down-up)+launch*up)/seconds;
        rawMs=seconds*1000;
      }
    }
    if(linked && !winding)windingM+=len;
    const type=sectorType(surface,g,winding || linked,usable && len<=20.00001,reliable,!!level);
    // Las frenadas ya incluidas cuentan para el límite. Un ajuste histórico
    // tampoco puede eludirlo. El prorrateo conserva los metros mixtos.
    const freeMs=Math.max(rawMs,len*1000/cruiseSpeed);
    if(freeMs>rawMs && g<-.02)watts*=rawMs/freeMs;
    const capMs=1000/(trailLimit(difficulty,g,winding || linked)*descend);
    const extraTrail=ms=>trailM*Math.max(0,capMs-ms/len);
    const powerCap=auto?Math.max(baseW,ftp*1.1):baseW;
    if(learning){
      neutralDt[i]=freeMs+extraTrail(freeMs);
      neutralW[i]=Math.min(g<-.02?watts*(freeMs/neutralDt[i]):watts,powerCap);
    }
    // El residual MTB solo dispone del margen que queda tras el ajuste
    // global y por firme. Reaplicar los topes de bajada y de sendero.
    const inherited=limitLearning(baseMs/neutral);
    const inheritedMs=Math.max(rawMs*inherited,len*1000/cruiseSpeed);
    rawMs=inheritedMs+extraTrail(inheritedMs);
    const learned=factors?.[type.kind];
    const residual=type.level!=='baja' && finite(learned) && learned>0 ? limitLearning(learned) : 1;
    const factor=limitLearning(inherited*residual)/inherited;
    const adjusted=Math.max(inheritedMs*factor,len*1000/cruiseSpeed);
    const trailDelay=extraTrail(adjusted);
    dt[i]=adjusted+trailDelay;
    if(trailDelay && g<-.02) watts*=adjusted/dt[i];
    if (factor!==1 && dt[i]!==rawMs) appliedFactors[type.kind]=factor;
    w[i]=Math.min(watts,powerCap);
    if(trailM>0 && !unmapped){
      trail.metres+=trailM;
      trail.ms+=trailDelay+adjusted*trailM/len;
    }
    if(uphill>=.10){
      walls.metres+=len;walls.ms+=dt[i];wallWork+=w[i]*dt[i];
    }
    reference+=baseMs;
    moving+=dt[i];
    // Mantiene pausas exactas y minutos repartidos, fuera de seg.dt.
    t[i+1]=tl.t[i+1]+(moving-reference);
    if (movingAt) movingAt[i+1]=moving;
    if (!finite(t[i+1]) || t[i+1]<t[i] || !finite(w[i])) return null;
    const extra=dt[i]*margin[type.level];
    uncertaintyMs+=extra;
    const q={a,b,...type,baseMs,rawMs,predictedMs:dt[i],uncertaintyMs:extra};
    const last=sectors.at(-1);
    if (last && last.kind===q.kind && last.level===q.level && b-last.a<=1000.00001) addTimes(last,q);
    else sectors.push(q);
  }
  if (Math.abs(reference-tl.moving)>.001) return null;
  if (tl.t.dw) t.dw=tl.t.dw.map(s=>({...s}));
  const timeline={...tl,mtb:true,t,total:t[n],moving,seg:{...tl.seg,dt,w},
    ...(movingAt?{movingAt}:{}),...(tl.surface?{surface:{...tl.surface}}:{})};
  if(learning)setLearningBase(timeline.seg,neutralDt,neutralW);
  if (tl.seg.tired) timeline.seg.tired=tl.seg.tired.slice();
  if(walls.ms>0)walls.watts=wallWork/walls.ms;
  return {timeline,trail,osm,walls,sectors:compact(sectors),ramps:profile.ramps,gradeReliable:!!profile.reliable,
    windingM,uncertaintyMs,appliedFactors};
}

// Las referencias antiguas guardan la altitud suavizada. Para recuperar las
// rampas cortas deben coincidir el trazado y el suavizado de las cotas originales.
function originalProfile(plan,route) {
  const {points}=plan;
  if (!Array.isArray(route?.pts) || (route.id!=null && route.id!==plan.routeId)) return null;
  const raw=[];
  for (const q of route.pts) {
    if (!Array.isArray(q) || !finite(q[2])) return null;
    const [lat,lon,ele]=q, prev=raw.at(-1);
    if (prev && prev.lat===lat && prev.lon===lon) continue;
    raw.push({lat,lon,ele});
  }
  if (raw.length!==points.length) return null;
  const samePoint=(q,i)=>q.lat===points[i].lat && q.lon===points[i].lon;
  if (!raw.every(samePoint) && !raw.reverse().every(samePoint)) return null;
  const track=buildTrack(raw);
  return track.points.every((q,i)=>finite(points[i].es) && Math.abs(q.es-points[i].es)<.001 &&
    Math.abs(q.d-points[i].d)<.001) ? track : null;
}

// Simulación retrospectiva sobre los metros comunes, sin pausas ni factores
// aprendidos después de la salida. No crea una referencia ni muestras de ajuste.
export function mtbReplayStudy(plan,report,route) {
  if (!plan?.id || plan.id!==report?.planId || plan.mtb!=null || plan.pace?.profile!=='mtb') return null;
  const {points,base,moving,watts,surfaces,pace}=plan, {ranges,distance,reference}=report;
  if (![points,base,moving,watts,surfaces,ranges].every(Array.isArray) || !ranges.length ||
      points.length<2 || base.length!==points.length || moving.length!==points.length ||
      watts.length!==points.length-1 || base[0]!==0 || moving[0]!==0 || points[0]?.d!==0 ||
      ![distance,reference,report.moving].every(x=>finite(x) && x>0) ||
      !points.every((p,i)=>p && [p.lat,p.lon,p.d,base[i],moving[i]].every(finite) &&
        (!i || (p.d>points[i-1].d && base[i]>base[i-1] && moving[i]>moving[i-1])))) return null;
  let end=0, metres=0;
  for (const q of ranges) {
    if (!finite(q?.a) || !finite(q.b) || q.a<end || q.b<q.a || q.b>points.at(-1).d) return null;
    metres+=q.b-q.a;
    end=q.b;
  }
  const common=t=>ranges.reduce((ms,{a,b})=>ms+(timeAt(points,t,b)-timeAt(points,t,a)),0);
  const baseMs=common(base);
  if (Math.abs(metres-distance)>.001 || Math.abs(common(moving)-reference)>.01 ||
      (report.c?.planMoving!=null && (!finite(report.c.planMoving) || Math.abs(baseMs-report.c.planMoving)>.01))) return null;

  const track=originalProfile(plan,route);
  const profile=points.map(({lat,lon,d,es},i)=>({lat,lon,d,es,ele:track?.points[i].ele}));
  // La base del Planner ya incluye la penalización de las curvas. La
  // presencia de surface indica a mtbStudy que debe sustituirla una sola vez.
  const tl={t:base,total:base.at(-1),moving:base.at(-1),surface:{},
    seg:{dt:base.slice(1).map((v,i)=>v-base[i]),w:watts}};
  const study=mtbStudy({points:profile,tl,pace,surfaces,hasEle:profile.every(p=>finite(p.es)),noise:track?.quality.noise});
  if (!study) return null;
  const movingMs=common(study.timeline.t);
  return finite(movingMs) && movingMs>0 ? {movingMs,gradeReliable:study.gradeReliable,baseMs,distance,sectors:study.sectors} : null;
}

// La vista de simulación conserva su formato; la importación usa los sectores
// del mismo cálculo para comparar únicamente observaciones fiables.
export function mtbReplay(plan,report,route){
  const study=mtbReplayStudy(plan,report,route);
  if(!study)return null;
  const {sectors,...summary}=study;
  return summary;
}
