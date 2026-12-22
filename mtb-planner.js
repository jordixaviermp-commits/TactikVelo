// Cálculo auxiliar. El horario que consumen FIT, TV1, tomas y agua sigue
// siendo el que haya seleccionado el ciclista en la estrategia.
import { rideLoad } from './logic.js';
import { mtbStudy } from './mtb-engine.js';
import { mtbProfile } from './mtb-history.js';
import { fingerprint, clock, delta } from './analytics.js';

const trackIds=new WeakMap();
const studies=new WeakMap();
const km=d=>(d/1000).toLocaleString('es-ES',{maximumFractionDigits:2});
const n=x=>Math.round(x).toLocaleString('es-ES');
const plus=ms=>ms>0&&ms<60000?'&lt;1 min':'+'+Math.ceil(ms/60000)+' min';
const peak=values=>values.reduce((a,b)=>a>b?a:b,0);

export function parallelMtb({track,tl,pace,start,surfaces,reports}){
  if(pace?.profile!=='mtb'||!tl||!track)return null;
  const cached=studies.get(tl);
  if(cached?.reports===reports&&cached.start===start)return cached.study;
  if(!trackIds.has(track))trackIds.set(track,fingerprint(track.points.map(q=>[q.lat,q.lon,q.d])));
  const profile=mtbProfile(reports,pace,{before:Math.min(start,Date.now()),distance:track.distance,trackId:trackIds.get(track)});
  const study=mtbStudy({points:track.points,tl,pace,surfaces,hasEle:track.hasEle,noise:track.quality?.noise,factors:profile.factors});
  if(!study)return null;
  study.profile=profile;
  study.load=rideLoad(study.timeline.seg,pace.ftp);
  study.baseLoad=rideLoad(tl.seg,pace.ftp);
  study.base=tl;
  study.manual=pace.intent==='custom';
  study.margin=study.uncertaintyMs+(profile.navMs||0);
  studies.set(tl,{reports,start,study});
  return study;
}

// Solo agregados por sector. El plan puede contener una referencia distinta
// de la central. La comparación A/B conserva la central generada al mismo tiempo.
export function mtbSnapshot(study){
  if(!study)return null;
  return {version:1,sectors:study.sectors.map(({a,b,kind,level,baseMs,rawMs,predictedMs,uncertaintyMs})=>
    ({a,b,kind,level,baseMs,rawMs,predictedMs,uncertaintyMs}))};
}
export function mtbStep(study,arrival){
  if(!study)return '';
  return `<div class="step-stat" data-mtb-compare><span><b>MTB · en prueba</b><small>Llegada ${arrival(study.timeline.total)} · ${n(study.load.kJ)} kJ</small></span><strong>${clock(study.timeline.total)}</strong></div>
    <p class="step-note">Comparación disponible en Ruta. Se mantiene el horario elegido.</p>`;
}

export function mtbPanel(study,{arrival,open,junctions=[],marked=0}){
  if(!study)return '';
  const {sectors,profile,ramps,base,timeline,baseLoad,load,margin}=study;
  const diff=timeline.total-base.total;
  const peakRamp=ramps.reduce((best,q)=>!best||q.grade>best.grade?q:best,null);
  const local=sectors.reduce((best,q)=>q.uncertaintyMs>best.uncertaintyMs?q:best);
  const applied=Object.keys(study.appliedFactors);
  const sample=profile.n===1?'1 salida comparable':profile.n?profile.n+' salidas comparables':'Sin salidas comparables';
  const kinds=new Map();
  for(const s of sectors){
    if(!kinds.has(s.kind))kinds.set(s.kind,{label:s.label,metres:0,ms:0});
    const row=kinds.get(s.kind);row.metres+=s.b-s.a;row.ms+=s.predictedMs;
  }
  const stat=(label,a,b)=>`<tr><th scope="row">${label}</th><td class="num">${a}</td><td class="num">${b}</td></tr>`;
  const terrain=peakRamp?`Rampa al ${n(peakRamp.grade)} % hacia el km ${km(peakRamp.a)}`:
    study.windingM>=100?`${km(study.windingM)} km de curvas enlazadas`:study.gradeReliable?'Sin rampas breves destacadas':'Pendiente local incierta';
  const location=`Km ${km(local.a)}–${km(local.b)} · ${local.label}`;
  const navigation=profile.navMs==null?'Sin margen de navegación fiable':`Navegación ${plus(profile.navMs)} · ${profile.navN} salidas similares`;
  return `<details class="planner-detail" data-sec="mtb-study" ${open?'open':''}>
    <summary><b>Motor MTB · en prueba</b><small class="planner-note">${arrival(timeline.total)} · ${terrain}</small><span>Detalles</span></summary>
    <div class="precision-body">
      <table class="precision-table"><thead><tr><th>Estimación</th><th>Central</th><th>MTB</th></tr></thead><tbody>
      ${stat('Duración',clock(base.total),clock(timeline.total))}
      ${stat('Llegada',arrival(base.total),arrival(timeline.total))}
      ${stat('Trabajo',n(baseLoad.kJ)+' kJ',n(load.kJ)+' kJ')}
      ${stat('Potencia NP',n(baseLoad.np)+' W',n(load.np)+' W')}
      </tbody></table>
      <p class="hint">${Math.round(diff/1000)===0?'Misma duración':delta(diff)+' frente al central'}. Se conserva el plan elegido para Garmin y las tomas.</p>
      <div class="precision-choice"><b>Con margen · ${arrival(timeline.total+margin)}</b>
      <small>Terreno ${plus(study.uncertaintyMs)} · ${navigation}</small>
      <small>Mayor margen local · ${location}</small>
      <small>${junctions.length?junctions.length+(junctions.length===1?' posible bifurcación en el mapa':' posibles bifurcaciones en el mapa'):'Sin bifurcaciones verificadas'}${marked?' · '+marked+(marked===1?' giro marcado':' giros marcados'):''}</small></div>
      <details class="planner-detail"><summary><b>Terreno y potencia</b><small class="planner-note">${ramps.length} ${ramps.length===1?'rampa':'rampas'} · ${km(study.windingM)} km de curvas enlazadas</small><span>Detalles</span></summary>
      <table class="precision-table"><thead><tr><th>Tramo</th><th>km</th><th>Marcha</th></tr></thead><tbody>
      ${[...kinds.values()].map(q=>stat(q.label,km(q.metres),clock(q.ms))).join('')}</tbody></table>
      ${ramps.length?`<ul class="precision-sectors">${[...ramps].sort((a,b)=>b.grade-a.grade).slice(0,5).sort((a,b)=>a.a-b.a).map(q=>`<li>Km ${km(q.a)} · ${n(q.b-q.a)} m al ${n(q.grade)} % aprox.</li>`).join('')}</ul>`:''}
      <p class="hint">${study.gradeReliable?'':'Altitud o muestreo insuficientes para leer todas las rampas. '}Pico estimado ${n(peak(timeline.seg.w))} W. ${study.manual?'Se respetan los vatios manuales.':'Simulación de esfuerzos breves, frenadas y relanzamientos.'}</p>
      <p class="hint">${sample}. ${applied.length?'Ajuste validado en '+applied.map(k=>kinds.get(k)?.label).filter(Boolean).join(', ')+'.':'Sin ajuste personal validado.'} Guarda la referencia antes de salir para comparar en Analytics.</p></details>
    </div></details>`;
}
