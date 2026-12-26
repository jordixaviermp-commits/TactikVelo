// Por qué elegir cada motor en esta ruta. Solo resume lo que ya ha calculado su estudio:
// no recomienda ninguno (eso es de engine-compare.js) ni cambia horarios. Si falta un dato se dice, no se estima.
import { GROUND, COMPANY, motionGround } from './motion-engine.js';

const km=m=>(m/1000).toLocaleString('es-ES',{maximumFractionDigits:m<9950?1:0})+' km';
const pct=x=>Math.round(x*100)+' %';
const list=a=>a.length>1?a.slice(0,-1).join(', ')+' y '+a.at(-1):a[0]||'';
const sentence=t=>t?t[0].toUpperCase()+t.slice(1)+'.':'';
const groups=Object.fromEntries(Object.values(GROUND).map(g=>[g.label,g.group]));
const names={firme:'carretera',pista:'pista',sendero:'sendero'};

/** Reparto del firme confirmado, sobre toda la ruta. Lo que no tiene vía en el mapa no se da por sendero. */
function groundShares(study) {
  const share={firme:0,pista:0,sendero:0};
  let total=0;
  for(const {label,metres} of motionGround(study)){
    total+=metres;
    if(groups[label]&&label!==GROUND.x.label)share[groups[label]]+=metres;
  }
  for(const k in share)share[k]=total?share[k]/total:0;
  return {...share,known:share.firme+share.pista+share.sendero};
}
const missingGround=loading=>loading?'firme aún en búsqueda':'firme sin confirmar';

function mtbReason({study,trail,loading,hasEle}) {
  const parts=[],metres=study.trail.metres,levels=study.osm?.levels||{};
  if(metres>=100){
    const hard=(levels.technical||0)+(levels.veryTechnical||0);
    parts.push(km(metres)+' de sendero'+(trail&&trail!=='auto'?', con la dificultad que has elegido':hard>=100?', '+km(hard)+' técnicos':''));
  }else if(loading)parts.push('senderos aún en búsqueda');
  const steep=Math.max(0,...study.ramps.map(r=>r.grade));
  if(hasEle&&study.gradeReliable)parts.push(steep?'rampas al '+Math.round(steep)+' %':'sin rampas breves destacadas');
  else parts.push('rampas sin confirmar por la altitud');
  if(study.windingM>=100)parts.push(km(study.windingM)+' de curvas enlazadas');
  return sentence(list(parts));
}
function roadReason({study,company,climbs,loading,hasEle}) {
  const {firme,known}=groundShares(study),parts=known>=.1?[pct(firme)+' de carretera confirmada']:[];
  if(hasEle)parts.push(climbs?climbs+(climbs===1?' puerto':' puertos'):'sin puertos');
  const who=company&&company!=='solo'&&COMPANY[company]?.label;
  return [known>=.1?'':sentence(missingGround(loading)),sentence(list(parts))].filter(Boolean).join(' ')+(who?' '+who+'.':'');
}
function motionReason({study,loading}) {
  const share=groundShares(study),mix=['firme','pista','sendero'].filter(k=>share[k]>=.05).sort((a,b)=>share[b]-share[a]);
  const ground=share.known>=.1?list(mix.map(k=>pct(share[k])+' '+names[k]))+(share.known<.9?', con '+pct(1-share.known)+' sin confirmar':''):missingGround(loading);
  const wind=(study.cost??=study.effects()).wind,min=Math.round(Math.abs(wind)/60000);
  return sentence(ground)+' '+(wind===null?'Sin previsión de viento.':min?`El viento ${wind>0?'suma':'resta'} ${min} min.`:'El viento casi no influye.');
}
function precisionReason({study,loading,wind}) {
  const diff=Math.round(Math.abs(study.refined-study.central)/60000);
  const change=diff?` ${study.refined>study.central?'Suma':'Resta'} ${diff} min al Central.`:' Queda igual que el Central.';
  if(!wind)return 'Sin previsión de viento.'+change;
  if(study.crossM>=100)return 'Viento lateral en '+km(study.crossM)+' de asfalto.'+change;
  return (study.physics?'Sin viento lateral destacable en asfalto.':loading?'Firme aún en búsqueda.':'Sin tramos largos de asfalto confirmado para medir el viento lateral.')+change;
}
function slowReason({slow,central,name='Central'}) {
  const min=Math.round((slow-central)/60000);
  return min>0?`Suma ${min} min al ${name}.`:'';
}
function astraReason({study,loading,hasEle}) {
  const {trailM,trailMs,roughM,technicalMs,climbM,uncertainM}=study,parts=[];
  const time=ms=>ms>0?' ('+(ms<60000?'menos de 1':Math.round(ms/60000))+' min)':'';
  if(trailM>=100){
    const allTechnical=trailM-roughM<.01;
    const trail=km(trailM)+' de sendero'+(allTechnical?' técnico':'')+time(trailMs||(allTechnical?technicalMs:0));
    const rough=!allTechnical&&roughM>=100?', con '+km(roughM)+' de terreno técnico'+time(technicalMs):'';
    parts.push(trail+rough);
  }
  if(hasEle&&climbM>=100)parts.push(km(climbM)+' con pendiente del 10 % o más');
  if(!hasEle)parts.push('pendientes sin confirmar');
  if(loading)parts.push('firme aún en búsqueda');
  else if(uncertainM>=100)parts.push(km(uncertainM)+' de firme sin confirmar');
  return sentence(list(parts))||'Velocidad estimada según el firme y las curvas.';
}
function mtb2Reason({study,loading}) {
  const diff=Math.round((study.timeline.moving-study.opus.timeline.moving)/60000);
  return (loading?'Firme aún en búsqueda. ':'')+(study.competing?'Como en competición. ':'')+(diff?`${diff>0?'Suma':'Resta'} ${Math.abs(diff)} min en marcha al Opus 5.6.`:'En marcha, igual que el Opus 5.6.');
}
const reasons={astra:astraReason,mtb2:mtb2Reason,mtb:mtbReason,road:roadReason,motion:motionReason,precision:precisionReason,slow:slowReason};

export function engineReason(key,data) {
  if(!reasons[key]||key!=='slow'&&!data?.study)return '';
  return reasons[key](data);
}
