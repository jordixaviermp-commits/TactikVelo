// Segundo cálculo, solo para comparar. Reutiliza el horario central (incluidos
// viento, desgaste y calibración), sin tocar el plan elegido ni los avisos.
// Distancias en metros, tiempos en ms. La incertidumbre nunca genera trabajo.
import { bearing, cleanElevation, gradeAt, haversine, pointAt, speedFor,
  surfaceModel, windingFactors } from './lib/track.js';
import { BIKE_PROFILES, INTENTS, paceWatts } from './logic.js';
import { mtbLabels as labels } from './mtb-history.js';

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

function sectorType(surface, g, winding, broad, reliable) {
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
  if (surface==='sendero') reasons.push('Dificultad del sendero sin verificar');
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

export function mtbStudy({points,tl,pace,surfaces=[],hasEle=true,noise=0,factors={}}={}) {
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
  const model=surfaceModel(distance,known,'mtb');
  const power=paceWatts(pace);
  const mass=clamp(pace.rider || 72,30,150)+clamp(pace.bike || 8,5,30);
  const ftp=clamp(pace.ftp || 250,80,600);
  const auto=pace.intent!=='custom' && Object.hasOwn(INTENTS,pace.intent);
  const target=g=>power.flat+(power.climb-power.flat)*clamp((g-.005)/.035,0,1);
  const t=new Float64Array(n+1), dt=new Float64Array(n), w=new Float32Array(n);
  const movingAt=tl.movingAt?new Float64Array(n+1):null;
  const sectors=[], appliedFactors={};
  let moving=0, reference=0, windingM=0, uncertaintyMs=0, si=0, ti=0, ri=0;

  for (let i=0;i<n;i++) {
    const a=points[i].d, b=points[i+1].d, mid=(a+b)/2, len=b-a;
    const baseMs=tl.seg.dt[i], baseW=tl.seg.w[i];
    if (!finite(baseMs) || baseMs<0 || (baseMs===0)!==(len===0) ||
        !finite(baseW) || baseW<0) return null;
    if (!len) {t[i+1]=tl.t[i+1]+moving-reference; if (movingAt) movingAt[i+1]=moving; continue;}
    while (si<known.length && known[si].d1<=mid) si++;
    while (ti+1<turns.length && Math.abs(turns[ti+1].d-mid)<Math.abs(turns[ti].d-mid)) ti++;
    while (ri<profile.ramps.length && profile.ramps[ri].b<=mid) ri++;
    const surface=known[si]?.d0<=a+1e-5 && known[si].d1>=b-1e-5 ? known[si].cls : '';
    const reliable=!!profile.local && len<=15 &&
      finite(profile.local[clamp(Math.round(mid/5),3,profile.local.length-4)]);
    const g=local[i], oldG=grades[i], ramp=profile.ramps[ri], winding=bends[i]<1;
    let watts=baseW, rawMs=baseMs;
    const physics=model.at(a,b);
    const maxSpeed=physics.vmax/3.6;
    if (usable && (g!==oldG || (ramp && mid>=ramp.a && g>=.10))) {
      // Cociente de velocidades para conservar viento, fatiga y calibración
      // ya presentes en el tramo. En muros se admite avanzar a menos de 5 km/h.
      const options={mass,cda:BIKE_PROFILES.mtb.cda,crr:physics.crr};
      const speed=(p,slope,min)=>Math.min(maxSpeed,Math.max(min,speedFor(.97*p,slope,options))*physics.speedMultiplier);
      const effort=target(g)/target(oldG);
      watts*=auto?effort:Math.min(1,effort);
      if (auto && ramp && mid>=ramp.a && g>=.10) {
        // Hipótesis de un esfuerzo breve que decae con la longitud.
        // No se prescribe una zona ni se cambia el ritmo guardado.
        const duration=clamp(120/(ramp.b-ramp.a),.15,1);
        watts+=Math.min(.16*ftp,watts*.25)*duration*clamp((g-.10)/.05,0,1);
      }
      if (auto) watts=Math.min(watts,ftp*1.1);
      rawMs*=speed(baseW,oldG,5/3.6)/speed(watts,g,2.5/3.6);
    }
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
    const type=sectorType(surface,g,winding,usable && len<=20.00001,reliable);
    rawMs=Math.max(rawMs, len*1000/maxSpeed);
    // Solo factores residuales validados fuera de este módulo.
    const learned=factors?.[type.kind];
    const factor=type.level!=='baja' && finite(learned) && learned>0 ? clamp(learned,.9,1.1) : 1;
    dt[i]=Math.max(rawMs*factor,len*1000/maxSpeed);
    if (factor!==1 && dt[i]!==rawMs) appliedFactors[type.kind]=factor;
    w[i]=auto ? Math.min(watts, Math.max(baseW,ftp*1.1)) : Math.min(watts,baseW);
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
  if (tl.seg.tired) timeline.seg.tired=tl.seg.tired.slice();
  return {timeline,sectors:compact(sectors),ramps:profile.ramps,gradeReliable:!!profile.reliable,
    windingM,uncertaintyMs,appliedFactors};
}
