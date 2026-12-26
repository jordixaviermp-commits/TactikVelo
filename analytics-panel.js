import { esc, km } from './analytics-report.js';
import { gearText } from './bike-setup.js';
import { BIKE_PROFILES, INTENTS, paceWatts, STRATEGY_ENGINES } from './logic.js';
import { mtbLabels } from './mtb-history.js';
import { learningText, learningNotice } from './motion-planner.js';
import { learningProgress, motionState } from './analytics-learning.js';

const percent=n=>Math.round(n*100)+' %';
const badge=(label,cls='')=>'<span class="tv-state '+cls+'">'+esc(label)+'</span>';
const factor=n=>Number.isFinite(n)?n.toFixed(3).replace('.',','):'—';
const timeLabel=plan=>plan?.pace?.profile==='mtb'?'Tiempo de Planner':'Tiempo y '+STRATEGY_ENGINES.precision;
const validationLabel=plan=>plan?.pace?.profile==='mtb'?'Validación del ajuste de tiempo':STRATEGY_ENGINES.precision;
const meter=(n,target)=>'<progress max="'+target+'" value="'+Math.min(n,target)+'" aria-label="'+n+' de '+target+' muestras"></progress>';
const profileLabel=p=>{
  const w=paceWatts(p);
  return [BIKE_PROFILES[p.profile]?.label||p.profile,INTENTS[p.intent]?.short||p.intent,w.flat+'/'+w.climb+'/'+w.down+' W',p.rider+' + '+p.bike+' kg',...(p.profile==='mtb'?[({flow:'Fluido',technical:'Técnico',veryTechnical:'Muy técnico'})[p.mtbTrail]||'Dificultad auto']:[]),...(gearText(p)?[gearText(p)]:[]),...(p.drift?.on?['Deriva '+p.drift.pct+' %']:[])].join(' · ');
};
function validationRow(label,v){
  const n=v?.n||0;
  return '<div class="an-learn-row"><span><b>'+esc(label)+'</b><small>'+n+' muestras · '+(n<4?'Faltan '+(4-n)+' para probar':v.evaluated+' pruebas · '+percent(v.before)+' → '+percent(v.after))+'</small></span>'+badge(v?.validated?'Validado':n<4?'Aprendiendo':'Sin mejora',v?.validated?'is-ok':'')+'</div>';
}
export function activityStatus(e){
  if(e.copy)return badge('Posible duplicado','is-warn');
  if(e.saved||e.r.mtb?.approved)return badge(e.saved&&!e.sample.key.startsWith('terrain:')?'Incluida':'Incluida por tramos','is-ok');
  if(e.canSave||e.canApprove)return badge('Pendiente de confirmar','is-warn');
  return badge('Solo análisis');
}
export function activityReasons(e){
  const isMtb=e.plan?.pace?.profile==='mtb';
  const label=timeLabel(e.plan)+(isMtb?' · ':': ');
  const terrain=isMtb?'Firmes registrados en Planner · ajuste general excluido':'Firmes: registrados para Planner y '+STRATEGY_ENGINES.precision+' · general excluido';
  const general=e.saved?(e.sample.key.startsWith('terrain:')?terrain:label+'registrada'):e.canSave?(e.review.bySurface?'Firmes: pendientes de confirmar':label+'pendiente de confirmar'):'Tiempo: '+(e.issues[0]||'No comparable.');
  const mtb=isMtb?(e.r.mtb?.approved?'MTB: incluida':e.canApprove?'MTB: pendiente de confirmar':'MTB: '+(e.mtbIssues[0]||'No comparable.')):'';
  const motion=e.r.motion?{in:'Opus 5.6: incluida',wait:'Opus 5.6: pendiente de confirmar',out:'Opus 5.6: no incluida'}[motionState(e)]:'';
  return [general,mtb,motion].filter(Boolean).join(' · ');
}
function motionContribution(e){
  if(!e.r.motion)return '';
  const state=motionState(e),metres=e.r.motion.rows.reduce((acc,v)=>acc+v.distance,0);
  const text=state==='in'?'Registrada · '+km(metres)+' km comparables':state==='wait'?km(metres)+' km comparables. Se añade al confirmar la salida.':
    e.r.notes?.activityGroup==='yes'?'Actividad en grupo: no ajusta el perfil individual.':e.copy?'Otra copia representa esta salida.':'Se usa solo para comparar.';
  return '<div class="an-learn-row"><span><b>Motor Opus 5.6</b><small>'+esc(text)+'</small></span>'+
    badge({in:'Registrada',wait:'Pendiente',out:'Excluida'}[state],{in:'is-ok',wait:'is-warn',out:''}[state])+'</div>';
}
export function progressPanel(history,selected,{focus=null,overview=false}={}){
  const {profiles,unique,rides,pending,entries}=history;
  const p=learningProgress(history,selected,focus);
  const copies=rides.length-unique.length;
  const registered=new Set([...entries.values()].filter(e=>e.saved||e.r.mtb?.approved).map(e=>e.primary.id)).size;
  const header='<div class="an-head"><h3>Estado de la calibración</h3>'+badge(p?.current.n>=3?'Ajuste de tiempo activo':Object.keys(p?.current.terrain||{}).length?'Ajuste por firme activo':registered?'Aprendiendo':'Recogiendo datos',p?.current.n>=3||Object.keys(p?.current.terrain||{}).length?'is-ok':'')+'</div>';
  const counters=overview?'<div class="an-learning-counts">'+[
    ['Informes',rides.length],['Salidas distintas',unique.length],['Posibles copias',copies],['Incluidas',registered],['Por confirmar',pending.length]
  ].map(([label,n])=>'<div><small>'+label+'</small><b class="tv-value">'+n+'</b></div>').join('')+'</div>':'';
  if(!p)return '<section class="an-card tv-ui" data-learning>'+header+counters+'<p class="hint">Importa una actividad y una referencia de su recorrido para iniciar el aprendizaje.</p></section>';
  const {current,terrain,validation,mtb,motion,energy,plan}=p;
  const learned=learningText(motion);
  const selector=overview?'<label class="an-select">Perfil de aprendizaje<select id="an-profile">'+[...profiles].map(([key,v])=>'<option value="'+esc(key)+'" '+(key===selected?'selected':'')+'>'+esc(profileLabel(v.plan.pace))+'</option>').join('')+'</select></label>':'<p class="hint">'+esc(profileLabel(plan.pace))+'</p>';
  const navigation=mtb?'<div class="an-learn-row"><span><b>Navegación</b><small>'+mtb.navN+' salidas de longitud similar · requiere 3 y al menos 2 con desvíos</small></span>'+badge(mtb.navMs!=null?'Margen estimado '+Math.ceil(mtb.navMs/60000)+' min':'En observación',mtb.navMs!=null?'is-ok':'')+'</div>':'';
  return '<section class="an-card tv-ui" data-learning>'+header+counters+selector+
    '<p class="hint">Los datos se agrupan por perfil de bicicleta, ritmo, potencia, pesos, deriva y dificultad MTB. Importar permite analizar. Solo las salidas confirmadas y fiables calibran próximas estrategias.</p>'+
    '<div class="an-learning-grid"><div class="an-learning-module"><h4>Tiempo · Planner</h4><div class="an-learn-value"><b class="tv-value">'+current.n+'/3</b>'+badge(current.n>=3?'Activo':'Recogiendo muestras',current.n>=3?'is-ok':'')+'</div>'+meter(current.n,3)+'<p class="hint">Factor '+factor(current.factor)+' · '+(current.n>=3?'Mediana de hasta 5 salidas':'Faltan '+(3-current.n)+' salidas comparables')+'</p>'+
    Object.entries(terrain).map(([k,n])=>'<div class="an-learn-row"><span>'+esc(k)+'<small>'+n+'/3 muestras</small></span>'+badge(current.terrain[k]!=null?'Con el general · '+factor(current.factor*current.terrain[k]):'Pendiente',current.terrain[k]!=null?'is-ok':'')+'</div>').join('')+'</div>'+
    '<div class="an-learning-module"><h4>'+validationLabel(plan)+'</h4><div class="an-learn-value"><b class="tv-value">'+validation.global.n+'/4</b>'+badge(validation.global.validated?'Validado':'En observación',validation.global.validated?'is-ok':'')+'</div>'+meter(validation.global.n,4)+'<p class="hint">Desde 4 muestras por serie (general o firme) se compara el error con salidas anteriores. El ajuste exige una mejora observada.</p>'+validationRow('General',validation.global)+Object.entries(validation.terrain).map(([k,v])=>validationRow(k,v)).join('')+'</div>'+
    (mtb?'<div class="an-learning-module"><h4>Motor MTB</h4><div class="an-learn-value"><b class="tv-value">'+mtb.n+'</b>'+badge(Object.keys(mtb.factors).length?'Ajuste por terreno activo':'En observación',Object.keys(mtb.factors).length?'is-ok':'')+'</div><p class="hint">Salidas incluidas. Cada terreno necesita al menos 3 pruebas con 3 salidas previas de otros trazados.</p>'+
    Object.entries(mtbLabels).filter(([k])=>k!=='desconocido').map(([k,label])=>{
      const v=mtb.checks[k],checks=v?.checks||0;
      return '<div class="an-learn-row"><span><b>'+esc(label)+'</b><small>'+(v?.n||0)+' muestras · '+checks+'/3 pruebas'+(checks?' · '+percent(v.before)+' → '+percent(v.after):'')+'</small></span>'+badge(v?.validated?'Factor '+factor(mtb.factors[k]):checks>=3?'Sin mejora':'Pendiente',v?.validated?'is-ok':'')+'</div>';
    }).join('')+navigation+'</div>':'')+
    '<div class="an-learning-module"><h4>Motor Opus 5.6</h4><div class="an-learn-value"><b class="tv-value">'+(motion?.n||0)+'</b>'+badge(learned.length?'Ajuste personal activo':'En observación',learned.length?'is-ok':'')+'</div><p class="hint">Salidas incluidas con esta clase de bici. '+(learned.length?esc(learned.join(' · '))+'.':'Aprende cuántos vatios das y cuánto tardas con ellos en subidas, llano y bajadas.')+'</p>'+(learningNotice(motion)?'<p class="warn">'+esc(learningNotice(motion))+'</p>':'')+'</div></div>'+
    (energy!=null?'<p class="hint"><b>Factor general de kJ · '+factor(energy)+'</b> antes de combinarlo con el cálculo del motor. Se necesitan tres salidas MTB comparables con potencia.</p>':'')+
    '<p class="hint">El factor 1,000 mantiene la base. Cada motor limita los ajustes combinados del tiempo de marcha y de los kJ a ±10 % de su valor base, por separado. Se conservan las mediciones y los errores reales.</p></section>';
}
export function contributionPanel(e,progress){
  if(!e)return '';
  const row=e.saved?e.sample:null;
  const active=row&&progress?.recent.includes(row),tested=row&&progress?.tested.includes(row);
  const mtb=e.plan?.pace?.profile==='mtb';
  const terrain=mtb?'Registrada por firme · sin muestra general':'Registrada por firme en ambos motores · no aporta muestra general';
  const validation=mtb?'de validación':STRATEGY_ENGINES.precision;
  const detail=row?(row.key.startsWith('terrain:')?terrain:'Registrada · tiempo real / base '+factor(row.ratio)+
    (active?' · ventana de Planner':' · fuera de la ventana de Planner')+(tested?' · ventana ':' · fuera de la ventana ')+validation):
    e.canSave?(e.review.bySurface?'Tramos fiables. Confirma para calibrar cada firme. El ajuste general queda excluido.':'Datos compatibles. Confirma la salida para incorporarla.'):e.issues.join(' ');
  return '<section class="an-card tv-ui"><h3>Aportación de esta salida</h3>'+activityStatus(e)+
    (e.copy?'<p class="hint">Posible copia de '+esc(e.primary.routeName)+'. Se conserva el informe completo y se evita registrar dos veces la misma salida.</p>':'')+
    '<div class="an-learn-row"><span><b>'+timeLabel(e.plan)+'</b><small>'+esc(detail)+'</small></span>'+badge(row?'Registrada':e.canSave?'Pendiente':'Excluida',row?'is-ok':e.canSave?'is-warn':'')+'</div>'+
    (row?'<p class="hint">Firmes con datos válidos: '+esc(Object.keys(row.terrain||{}).join(', ')||'ninguno')+'.</p>':'')+
    (e.plan?.pace?.profile==='mtb'?'<div class="an-learn-row"><span><b>Motor MTB</b><small>'+esc(e.r.mtb?.approved?(progress?.used.has(e.r.at)?'Incluida en el historial':'Registrada · fuera de la ventana o copia'):e.canApprove?'Sectores aptos pendientes de confirmar.':e.mtbIssues.join(' '))+'</small></span>'+badge(e.r.mtb?.approved?'Registrada':e.canApprove?'Pendiente':'Excluida',e.r.mtb?.approved?'is-ok':e.canApprove?'is-warn':'')+'</div><p class="hint">Sectores comparables: '+esc(e.mtbKinds.map(k=>mtbLabels[k]).join(', ')||'ninguno')+' · '+km(e.r.mtb?.rows.filter(v=>e.mtbKinds.includes(v.kind)).reduce((acc,v)=>acc+v.distance,0)||0)+' km · Navegación '+(e.r.mtb?.navEligible?'comparable':'sin datos suficientes')+'.</p>':'')+motionContribution(e)+'</section>';
}
