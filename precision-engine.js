// El estudio es informativo hasta que se elige su horario explícitamente.
// Todos los tiempos están en ms, las distancias en m. No modifica ningún plan.
import { calibrationWindow, terrainEvidenceWindow, WIND_AT_RIDER, windExposure, windRelative } from './logic.js';
import { limitLearning, setLearningBase, timeAt, gradeAt, headingAt, powerFor, windingFactors } from './lib/track.js';
const finite=Number.isFinite;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const median=a=>{ const x=[...a].sort((a,b)=>a-b); return x.length?(x[Math.floor((x.length-1)/2)]+x[Math.ceil((x.length-1)/2)])/2:null; };
const kinds=['carretera','pista','sendero'];
export const precisionColors={alta:'#23764c',media:'#bd7900',baja:'#b12d35'};

// Validación cronológica: cada salida de prueba se predice exclusivamente con
// salidas anteriores. Los ajustes sin mejora observada no se aplican.
export function precisionCalibration(rows,key) {
  const recent=calibrationWindow(rows,key,true);
  function fit(values) {
    if(values.length<4)return {n:values.length,factor:1,validated:false,before:null,after:null};
    const before=[],after=[];
    for(let i=3;i<values.length;i++) {
      const expected=limitLearning(median(values.slice(0,i)));
      before.push(Math.abs(values[i]-1));after.push(Math.abs(values[i]-expected));
    }
    const a=median(before),b=median(after),validated=b<a;
    return {n:values.length,factor:validated?limitLearning(median(values)):1,validated,before:a,after:b,evaluated:after.length};
  }
  return {global:fit(recent.map(r=>r.ratio)),terrain:Object.fromEntries(kinds.map(k=>[k,{...fit(terrainEvidenceWindow(rows,key,k).map(r=>r.ratio)),absolute:true}]))};
}

// Componente longitudinal de resistencia del aire aparente. Solo se usa
// como sensibilidad, no como una predicción de seguridad o velocidad real.
export function lateralDrag(v,head,cross,rho=1.225,cda=.32) {
  const forward=v+head;
  return .5*rho*cda*Math.hypot(forward,cross)*forward*v;
}
// El Central conserva el viento original. Solo Astra resuelve, a igual
// potencia, la diferencia por abrigo y por resistencia lateral combinadas.
function windTimeFactor(v,head,cross,grade,physics,baseHead) {
  // El coseno de 90° no es exactamente cero. Un viento solo lateral no
  // debe activar el abrigo longitudinal en una pista.
  const change=Math.abs(head-baseHead)>1e-8;
  if(v<2||(!change&&Math.abs(cross)<.5)||v+head<=0||grade<-.015)return 1;
  const baseline=powerFor(v,grade,{...physics,wind:baseHead});
  if(!(baseline>0))return 1;
  const required=s=>powerFor(s,grade,{...physics,wind:head})+
    lateralDrag(s,head,cross,physics.rho,physics.cda)-lateralDrag(s,head,0,physics.rho,physics.cda);
  const floor=change ? .9 : 1;
  let lo=v/1.15,hi=v/floor;
  for(let i=0;i<20;i++){const m=(lo+hi)/2;if(required(m)>baseline)hi=m;else lo=m;}
  return clamp(v/((lo+hi)/2),floor,1.15);
}
function surfaceCoverage(segs,a,b) {
  const length={carretera:0,pista:0,sendero:0};let last=a;
  for(const s of segs) {
    if(s.d1<=a)continue;if(s.d0>=b)break;
    if(!kinds.includes(s.cls))continue;
    const start=Math.max(a,last,s.d0),end=Math.min(b,s.d1);
    if(end>start){length[s.cls]+=end-start;last=end;}
  }
  const known=Object.values(length).reduce((x,y)=>x+y,0)/(b-a);
  const dominant=kinds.reduce((x,k)=>length[k]>length[x]?k:x,'carretera');
  return {known,dominant:known>=.9&&length[dominant]/(b-a)>=.85?dominant:null,asphalt:length.carretera/(b-a)>.999,trail:length.sendero/(b-a)};
}

// Las fronteras de previsión, firme y bosque no tienen por qué coincidir
// con un punto del GPX. Se recorren una sola vez, en orden de distancia.
function windBands(total,meteo,segments,forest,stale){
  if(stale||!meteo.length)return [{to:total}];
  const cuts=new Set([total]);
  function cut(d){if(d>0&&d<total)cuts.add(d);}
  for(let i=1;i<meteo.length;i++)cut((meteo[i-1].d+meteo[i].d)/2);
  for(const rows of [segments,forest||[]])for(const g of rows){cut(g.d0);cut(g.d1);}
  let wi=0,si=0,from=0;
  return [...cuts].sort((a,b)=>a-b).map(to=>{
    const d=(from+to)/2;
    from=to;
    while(wi+1<meteo.length&&(meteo[wi].d+meteo[wi+1].d)/2<=d)wi++;
    while(si<segments.length&&segments[si].d1<=d)si++;
    const w=meteo[wi],cls=segments[si]?.d0<=d?segments[si].cls:null;
    // Conservar la zona de cada muestra ausente. Nunca rellenarla con la vecina.
    const valid=!w.outsideForecast&&w.wind>=0&&[w.wind,w.windFrom,w.gust,w.rainProb,w.rel?.head,w.rel?.cross].every(finite);
    return {to,cls,exposure:windExposure(forest,d),weather:valid?w:null};
  });
}

// La intensidad interpolada como vector puede ser inferior a la velocidad
// escalar horaria. Solo cambia el rumbo de la bici, no el viento atmosférico.
function localWind(w,heading){
  if(!finite(heading))return w.rel;
  return windRelative(heading,w.windFrom,Math.hypot(w.rel.head,w.rel.cross));
}
// Las correcciones pertenecen a la ruta y el horario que originaron el estudio.
// No se serializan con el plan ni se pueden volver a aplicar al resultado.
const adjustments = new WeakMap();
export function precisionStudy({points,tl,slow,surfaces=[],forest,weather=[],hasEle=false,noise=0,stale=false,confirmed=false,calibration,activeCalibration,physics={}}) {
  const total=points?.at(-1)?.d;
  if(!(total>0&&tl?.seg?.dt?.length===points.length-1))return null;
  const step=Math.max(2000,total/150),segments=[...surfaces].filter(s=>finite(s.d0)&&finite(s.d1)&&s.d1>s.d0&&kinds.includes(s.cls)).sort((a,b)=>a.d0-b.d0);
  const meteo=[...weather].filter(w=>finite(w.d)).sort((a,b)=>a.d-b.d);
  const bands=windBands(total,meteo,segments,forest,stale);
  const opts={mass:finite(physics.mass)?physics.mass:80,crr:finite(physics.crr)?physics.crr:.0045,cda:finite(physics.cda)?physics.cda:.32,rho:1.225};
  const baseWork=tl.seg.dt.reduce((sum,ms,i)=>sum+(finite(tl.seg.w?.[i])?ms*tl.seg.w[i]/1e6:0),0);
  const slowWork=slow?.seg?.dt?.length===points.length-1?slow.seg.dt.reduce((sum,ms,i)=>sum+(finite(slow.seg.w?.[i])?ms*slow.seg.w[i]/1e6:0),0):null;
  const hasWork=tl.seg.w?.length===points.length-1&&tl.seg.w.every(x=>finite(x)&&x>=0);
  const delta = new Float64Array(points.length-1);
  const neutral=tl.seg.unlearnedDt??tl.seg.dt, neutralDt=neutral.slice();
  let learning=!!tl.seg.unlearnedDt;
  const bend= windingFactors(points), sectors=[],sheltered=[];let i=0,wi=0,extra=0,crossM=0,physicsMs=0,physicsWork=0,passiveMs=0;
  let weighted=0;
  for(let a=0;a<total;a+=step){
    const b=Math.min(total,a+step),s=surfaceCoverage(segments,a,b);
    let validWeather=true;
    const reasons=[];
    if(s.known<.9)reasons.push('Firme incompleto');
    if(!hasEle||noise>=4)reasons.push('Altitud insuficiente');
    if(!confirmed)reasons.push('Ritmo sin confirmar');
    const trained=calibration?.global?.validated;
    if(!trained)reasons.push('Sin validación histórica');
    const local=calibration?.terrain?.[s.dominant];
    // Descontar la calibración que el horario central ya lleva aplicada.
    const desired=limitLearning(local?.validated&&local.absolute?local.factor:
      (trained?calibration.global.factor:activeCalibration?.factor||1)*(local?.validated?local.factor:activeCalibration?.terrain?.[s.dominant]||1));
    const applied=limitLearning((activeCalibration?.factor||1)*(activeCalibration?.terrain?.[s.dominant]||1));
    const residual=limitLearning(desired/applied);
    let drive=0,slowDrive=0,windMs=0,turnMs=0,personalMs=0;
    while(i<points.length-1&&points[i+1].d<=a)i++;
    for(let j=i;j<points.length-1&&points[j].d<b;j++){
      const len=points[j+1].d-points[j].d;
      if(len<=0)continue;
      const frac=Math.max(0,Math.min(b,points[j+1].d)-Math.max(a,points[j].d))/len;
      const ms=tl.seg.dt[j]*frac;
      if(!finite(ms)||ms<0)continue;
      // Si un segmento cruza varios sectores se acumula solo la fracción de cada uno.
      // El central puede haber agotado el margen en un segmento pero no
      // en el siguiente (mezcla de firmes o tope de descenso).
      const inherited=limitLearning(tl.seg.dt[j]/neutral[j]);
      const adjust=limitLearning(inherited*residual)/inherited;
      if(adjust!==1)learning=true;
      const correction=ms*(adjust-1);
      delta[j]+=correction;
      personalMs+=correction;
      drive+=ms;slowDrive+=(slow?.seg?.dt?.[j]??tl.seg.dt[j])*frac;
      // La resistencia lateral pertenece a la física de Astra. Se calcula
      // en el horario sin ajuste para que no consuma el margen personal.
      const speed=len/(neutral[j]/1000);
      if(bend[j]<1)turnMs+=ms;
      // En pista fiable se ajusta únicamente la componente longitudinal.
      // El lateral se sigue estimando exclusivamente en asfalto.
      const end=Math.min(b,points[j+1].d),mid=(points[j].d+points[j+1].d)/2;
      let d1=Math.max(a,points[j].d),g,heading;
      while(d1<end){
        const d0=d1;
        while(wi+1<bands.length&&bands[wi].to<=d0)wi++;
        const {to,cls,exposure,weather:w}=bands[wi];
        d1=Math.min(end,to);
        if(!w){validWeather=false;continue;}
        const asphalt=s.asphalt&&cls==='carretera';
        const path=exposure<1&&cls==='pista'&&s.dominant==='pista'&&s.trail===0;
        if(!(asphalt||path)||!hasEle||bend[j]!==1||!(speed>0))continue;
        if(g===undefined){
          g=gradeAt(points,mid,100);
          heading=headingAt(points,mid,100);
        }
        const rel=localWind(w,heading),part=(d1-d0)/len;
        const partMs=tl.seg.dt[j]*part,neutralMs=neutral[j]*part;
        const baseHead=rel.head*WIND_AT_RIDER/3.6;
        const head=baseHead*exposure,cross=asphalt?rel.cross*WIND_AT_RIDER/3.6*exposure:0;
        const power=powerFor(speed,g,{...opts,wind:head})+lateralDrag(speed,head,cross,opts.rho,opts.cda)-lateralDrag(speed,head,0,opts.rho,opts.cda);
        physicsMs+=partMs;physicsWork+=Math.max(0,power/.97)*partMs/1e6;
        if(power<=0)passiveMs+=partMs;
        const windDelay=neutralMs*(windTimeFactor(speed,head,cross,g,opts,baseHead)-1);
        if(exposure<1&&windDelay!==0){
          const last=sheltered.at(-1);
          if(last?.d1===d0)last.d1=d1;else sheltered.push({d0,d1,wooded:true});
        }
        neutralDt[j]+=windDelay;
        windMs+=windDelay;
        if(Math.abs(cross)>=.5&&windDelay>partMs*.005)crossM+=d1-d0;
        // Si el abrigo reduce el tiempo, el límite de Analytics se mide
        // también sobre la nueva referencia física, no sobre la anterior.
        const baselineMs=neutralMs+windDelay, adjustedMs=partMs*adjust+windDelay;
        const bound=windDelay<0?clamp(adjustedMs,.9*baselineMs,1.1*baselineMs)-adjustedMs:0;
        delta[j]+=windDelay+bound;
        personalMs+=bound;
      }
    }
    if(!validWeather)reasons.push('Meteo sin confirmar');
    if(turnMs>drive*.1&&s.trail>.1)reasons.push('Geometría sinuosa; dificultad real desconocida');
    const level=!hasEle||s.known<.5||!validWeather?'baja':reasons.length?'media':'alta';
    const refined=drive+personalMs+windMs;
    const uncertainty=Math.max(slowDrive-drive,drive*(level==='alta'?.06:level==='media'?.12:.22));
    extra+=uncertainty;weighted+=(b-a)*(level==='alta'?1:0);
    sectors.push({a,b,known:s.known,dominant:s.dominant,level,reasons,drive,refined,uncertainty,windMs,turnMs});
  }
  const refined=tl.total+delta.reduce((sum,ms)=>sum+ms,0);
  const refinedWork=hasWork?delta.reduce((sum,ms,j)=>sum+(tl.seg.dt[j]+ms)*tl.seg.w[j]/1e6,0):null;
  const study={sectors,sheltered,central:tl.total,slow:slow?.total??null,refined,refinedWork,lower:Math.max(tl.total-tl.moving,refined-extra),upper:refined+extra,highCoverage:weighted/total,crossM,
    windMs:sectors.reduce((a,s)=>a+s.windMs,0),physics:physicsMs>0?{ms:physicsMs,work:physicsWork,passive:passiveMs}:null,work:hasWork?baseWork:null,slowWork:hasWork?slowWork:null,calibration};
  adjustments.set(study,{points,tl,delta,neutralDt:learning?neutralDt:null});
  return study;
}

/** Horario del Motor GPT-6.3 Astra para el recorrido y la referencia central estudiados.
 * La diferencia acumulada es de marcha. Las pausas del reloj original quedan
 * intactas, incluida la ubicación exacta de las paradas entre muestras GPS.
 */
export function precisionTimeline(points,tl,study) {
  const source=adjustments.get(study);
  if(!source || source.points!==points || source.tl!==tl || study.central!==tl.total ||
     !finite(study.refined) || !finite(study.refinedWork) || !(tl.moving>0) ||
     points[0].d!==0 || tl.t?.length!==points.length || tl.t[0]!==0 || tl.t.at(-1)!==tl.total ||
     tl.seg?.dt?.length!==points.length-1 || tl.seg.w?.length!==points.length-1) return null;
  const {delta}=source;
  const t=new Float64Array(points.length), dt=new Float64Array(delta.length);
  const movingAt=tl.movingAt ? new Float64Array(points.length) : null;
  const stops=tl.t.dw??[], tolerance=0.001; // Milésima de milisegundo por redondeo acumulado.
  if(!Array.isArray(stops))return null;
  let shift=0, moving=0, nextStop=0;
  for(let j=0;j<dt.length;j++){
    const length=points[j+1].d-points[j].d;
    dt[j]=tl.seg.dt[j]+delta[j];
    if(!finite(length)||length<0||!finite(dt[j])||dt[j]<0||(dt[j]===0)!==(length===0))return null;
    shift+=delta[j];
    moving+=dt[j];
    t[j+1]=tl.t[j+1]+shift;
    if(!finite(t[j+1])||t[j+1]<t[j])return null;
    let pause=0;
    while(stops[nextStop]?.j===j){
      const {d,ms}=stops[nextStop++];
      if(!(d>0 && points[j].d<=d && d<points[j+1].d && ms>0 && finite(ms)))return null;
      pause+=ms;
    }
    // Los descansos repartidos por hora o distancia se reflejan solo en el reloj.
    const rest=t[j+1]-t[j]-dt[j]-pause;
    if(rest < -tolerance || (!movingAt && rest>tolerance))return null;
    if(movingAt)movingAt[j+1]=moving;
  }
  if(nextStop!==stops.length || t.at(-1)!==study.refined || !(moving>0) ||
     Math.abs(moving-(tl.moving+shift))>tolerance)return null;
  if(tl.t.dw)t.dw=stops.map(w=>({...w}));
  const seg={...tl.seg,dt,w:tl.seg.w.slice()};
  if(source.neutralDt)setLearningBase(seg,source.neutralDt,tl.seg.unlearnedW);
  if(seg.tired)seg.tired=seg.tired.slice();
  return {...tl,t,seg,total:study.refined,moving,
    ...(movingAt?{movingAt}:{}),...(tl.surface?{surface:{...tl.surface}}:{})};
}

// ETA independiente: se conserva el horario y las paradas restantes. Los
// intervalos GPS demasiado cortos, inmóviles, discontinuos o invertidos no
// sirven para inferir ritmo. El intervalo mostrado es orientativo, no probabilístico.
export function arrivalForecast(points,t,d,now,observations=[],fixedAt=now){
  if(!(points?.length>1)||!t||points.length!==t.length||!finite(now)||!finite(fixedAt)||now<fixedAt||now-fixedAt>30000||!finite(d)||d<0||d>points.at(-1).d)return null;
  const total=points.at(-1).d,planned=timeAt(points,t,d),remaining=Math.max(0,t.at(-1)-planned);
  const dw=t.dw||[],stops=dw.filter(s=>s.d>=d).reduce((a,s)=>a+s.ms,0);
  const moving=Math.max(0,remaining-stops);
  if(!finite(moving)||!finite(stops))return null;
  let actual=0,expected=0,metres=0;
  for(let i=1;i<observations.length;i++){
    const a=observations[i-1],b=observations[i],dt=b.t-a.t,dd=b.d-a.d;
    if(!(a.t>=now-600000&&b.t<=now&&dt>0&&dt<=45000&&dd>10&&dd/dt<.035&&a.d>=0&&b.d<=total)||dw.some(s=>s.d>=a.d&&s.d<=b.d))continue;
    const p=timeAt(points,t,b.d)-timeAt(points,t,a.d);
    if(!(p>0))continue;
    actual+=dt;expected+=p;metres+=dd;
  }
  const adapted=metres>=1000&&actual>=120000&&expected>0&&now-observations.at(-1)?.t<=45000;
  const ratio=adapted?clamp(actual/expected,.85,1.25):1;
  const spread=adapted?.12:.20;
  const eta=now+stops+moving*ratio;
  return {eta,lower:now+stops+moving*Math.max(.7,ratio-spread),upper:now+stops+moving*(ratio+spread),adapted,ratio};
}
